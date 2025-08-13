// middleware.js
import { NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

// Configuration object (renamed to avoid conflict)
const middlewareConfig = {
  jwtSecret: process.env.JWT_SECRET || 'your-secret-key',
  sessionTimeout: 30 * 60 * 1000, // 30 minutes
  maxFailedAttempts: 5,
  rateLimitWindow: 15 * 60 * 1000,
}

// Public routes that don't require authentication
const publicRoutes = [
  '/',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/about',
  '/contact',
  '/privacy',
  '/terms',
  '/api/health',
  '/_next',
  '/favicon.ico',
  '/logo.png'
];

// Role-based route access
const roleRoutes = {
  student: {
    allowed: ['/student'],
    redirect: '/student',
    permissions: ['view_own_data', 'update_profile']
  },
  teacher: {
    allowed: ['/teacher'],
    redirect: '/teacher',
    permissions: ['view_students', 'manage_grades', 'manage_attendance']
  },
  hod: {
    allowed: ['/hod', '/teacher'], // HOD can also access teacher routes
    redirect: '/hod',
    permissions: ['view_department_data', 'manage_faculty', 'generate_reports']
  },
  counselor: {
    allowed: ['/counselor'],
    redirect: '/counselor',
    permissions: ['view_at_risk_students', 'create_intervention_plans']
  },
  admin: {
    allowed: ['/admin', '/student', '/teacher', '/hod', '/counselor'], // Admin can access all
    redirect: '/admin',
    permissions: ['*'] // All permissions
  }
};

// API routes that require specific permissions
const apiPermissions = {
  '/api/admin': ['manage_users', 'system_config'],
  '/api/students': ['view_students', 'view_own_data'],
  '/api/teachers': ['manage_grades', 'view_students'],
  '/api/counselors': ['view_at_risk_students'],
  '/api/hod': ['view_department_data'],
  '/api/ai': ['admin', 'hod'], // Special AI endpoints
};

// Rate limiting storage (in production, use Redis)
const rateLimitStore = new Map();
const failedAttemptsStore = new Map();

class MiddlewareSecurityService {
  // Rate limiting
  static checkRateLimit(ip, route) {
    const key = `${ip}-${route}`;
    const now = Date.now();
    const windowStart = now - middlewareConfig.rateLimitWindow;
    
    if (!rateLimitStore.has(key)) {
      rateLimitStore.set(key, []);
    }
    
    const requests = rateLimitStore.get(key);
    const recentRequests = requests.filter(timestamp => timestamp > windowStart);
    
    // Different limits for different routes
    const limits = {
      '/api/auth/login': 5, // 5 login attempts per 15 minutes
      '/api/auth/register': 3, // 3 registration attempts per 15 minutes
      '/api/': 100, // 100 API requests per 15 minutes
      default: 200 // 200 requests per 15 minutes for pages
    };
    
    const limit = Object.keys(limits).find(pattern => 
      route.startsWith(pattern)
    ) ? limits[Object.keys(limits).find(pattern => route.startsWith(pattern))] : limits.default;
    
    if (recentRequests.length >= limit) {
      return false;
    }
    
    recentRequests.push(now);
    rateLimitStore.set(key, recentRequests);
    return true;
  }
  
  // Failed login attempts tracking
  static checkFailedAttempts(ip) {
    const now = Date.now();
    const windowStart = now - middlewareConfig.rateLimitWindow;
    
    if (!failedAttemptsStore.has(ip)) {
      failedAttemptsStore.set(ip, []);
    }
    
    const attempts = failedAttemptsStore.get(ip);
    const recentAttempts = attempts.filter(timestamp => timestamp > windowStart);
    
    failedAttemptsStore.set(ip, recentAttempts);
    return recentAttempts.length < middlewareConfig.maxFailedAttempts;
  }
  
  // Log failed attempt
  static logFailedAttempt(ip) {
    if (!failedAttemptsStore.has(ip)) {
      failedAttemptsStore.set(ip, []);
    }
    failedAttemptsStore.get(ip).push(Date.now());
  }
  
  // Security headers
  static getSecurityHeaders() {
    return {
      'X-Frame-Options': 'DENY',
      'X-Content-Type-Options': 'nosniff',
      'X-XSS-Protection': '1; mode=block',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'geolocation=(), microphone=(), camera=()',
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
      'Content-Security-Policy': `
        default-src 'self';
        script-src 'self' 'unsafe-inline' 'unsafe-eval';
        style-src 'self' 'unsafe-inline';
        img-src 'self' data: https:;
        font-src 'self' https://fonts.gstatic.com;
        connect-src 'self' ws: wss:;
      `.replace(/\s+/g, ' ').trim()
    };
  }
  
  // JWT token verification with enhanced checks
  static async verifyToken(token, request) {
    try {
      const secret = new TextEncoder().encode(middlewareConfig.jwtSecret);
      const { payload } = await jwtVerify(token, secret);
      
      // Check token expiration with buffer
      const now = Math.floor(Date.now() / 1000);
      const tokenExp = payload.exp;
      const bufferTime = 5 * 60; // 5 minutes buffer
      
      if (tokenExp && (now + bufferTime) >= tokenExp) {
        return { valid: false, reason: 'token_expiring_soon', payload };
      }
      
      // Check session timeout
      const lastActivity = payload.lastActivity;
      if (lastActivity && (now - lastActivity) > (middlewareConfig.sessionTimeout / 1000)) {
        return { valid: false, reason: 'session_timeout', payload };
      }
      
      // Check if user is still active (in production, check database)
      if (payload.status && payload.status !== 'active') {
        return { valid: false, reason: 'user_inactive', payload };
      }
      
      return { valid: true, payload };
    } catch (error) {
      return { valid: false, reason: 'token_invalid', error: error.message };
    }
  }
  
  // Permission checking
  static hasPermission(userRole, userPermissions, requiredPermission) {
    // Admin has all permissions
    if (userRole === 'admin') return true;
    
    // Check if user has specific permission
    if (userPermissions && userPermissions.includes(requiredPermission)) {
      return true;
    }
    
    // Check role-based permissions
    const roleConfig = roleRoutes[userRole];
    if (roleConfig && roleConfig.permissions.includes('*')) {
      return true;
    }
    
    return roleConfig?.permissions.includes(requiredPermission) || false;
  }
}

export async function middleware(request) {
  const { pathname, origin } = request.nextUrl;
  const ip = request.ip || request.headers.get('x-forwarded-for') || 'unknown';
  const userAgent = request.headers.get('user-agent') || '';
  
  // Create response with security headers
  const response = NextResponse.next();
  const securityHeaders = MiddlewareSecurityService.getSecurityHeaders();
  
  Object.entries(securityHeaders).forEach(([key, value]) => {
    response.headers.set(key, value);
  });
  
  // Bot detection (basic)
  const suspiciousBots = ['bot', 'crawler', 'spider', 'scraper'];
  const isSuspiciousBot = suspiciousBots.some(bot => 
    userAgent.toLowerCase().includes(bot)
  ) && !userAgent.includes('Googlebot');
  
  if (isSuspiciousBot && !pathname.startsWith('/api/')) {
    console.warn(`Suspicious bot detected: ${userAgent} from ${ip}`);
    return new NextResponse('Access Denied', { status: 403 });
  }
  
  // Rate limiting
  if (!MiddlewareSecurityService.checkRateLimit(ip, pathname)) {
    console.warn(`Rate limit exceeded for ${ip} on ${pathname}`);
    return new NextResponse(
      JSON.stringify({ error: 'Too many requests. Please try again later.' }), 
      { 
        status: 429,
        headers: {
          'Content-Type': 'application/json',
          'Retry-After': '900' // 15 minutes
        }
      }
    );
  }
  
  // Check for suspicious activity patterns
  const suspiciousPatterns = [
    '/admin/config',
    '/wp-admin',
    '/.env',
    '/config/',
    '/../',
    '/etc/passwd'
  ];
  
  if (suspiciousPatterns.some(pattern => pathname.includes(pattern))) {
    console.error(`Suspicious access attempt: ${pathname} from ${ip}`);
    MiddlewareSecurityService.logFailedAttempt(ip);
    return new NextResponse('Not Found', { status: 404 });
  }
  
  // Allow public routes
  if (publicRoutes.some(route => pathname.startsWith(route))) {
    return response;
  }
  
  // Get authentication tokens
  const authToken = request.cookies.get('authToken')?.value || 
                   request.headers.get('authorization')?.replace('Bearer ', '');
  
  // Check for authentication on protected routes
  if (!authToken) {
    console.log(`Unauthenticated access attempt to ${pathname} from ${ip}`);
    
    if (pathname.startsWith('/api/')) {
      return new NextResponse(
        JSON.stringify({ error: 'Authentication required' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }
    
    return NextResponse.redirect(new URL('/login', origin));
  }
  
  // Verify JWT token
  const tokenVerification = await MiddlewareSecurityService.verifyToken(authToken, request);
  
  if (!tokenVerification.valid) {
    console.log(`Invalid token access: ${tokenVerification.reason} for ${pathname} from ${ip}`);
    
    // Clear invalid tokens
    const redirectResponse = NextResponse.redirect(new URL('/login', origin));
    redirectResponse.cookies.delete('authToken');
    redirectResponse.cookies.delete('refreshToken');
    
    if (pathname.startsWith('/api/')) {
      return new NextResponse(
        JSON.stringify({ 
          error: 'Token invalid', 
          reason: tokenVerification.reason 
        }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }
    
    return redirectResponse;
  }
  
  const { payload } = tokenVerification;
  const userRole = payload.role;
  const userPermissions = payload.permissions || [];
  const userId = payload.sub || payload.userId;
  
  // Enhanced logging for audit trail
  if (process.env.NODE_ENV === 'production') {
    console.log(`Access: ${userId} (${userRole}) -> ${pathname} from ${ip}`);
  }
  
  // API endpoint permission checking
  if (pathname.startsWith('/api/')) {
    const apiEndpoint = Object.keys(apiPermissions).find(endpoint => 
      pathname.startsWith(endpoint)
    );
    
    if (apiEndpoint) {
      const requiredPermissions = apiPermissions[apiEndpoint];
      const hasAccess = requiredPermissions.some(permission => 
        MiddlewareSecurityService.hasPermission(userRole, userPermissions, permission)
      );
      
      if (!hasAccess) {
        console.warn(`Insufficient permissions: ${userId} tried to access ${pathname}`);
        return new NextResponse(
          JSON.stringify({ error: 'Insufficient permissions' }),
          { status: 403, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }
    
    // Add user context to API requests
    response.headers.set('X-User-ID', userId);
    response.headers.set('X-User-Role', userRole);
    response.headers.set('X-User-Permissions', JSON.stringify(userPermissions));
    
    return response;
  }
  
  // Page-based role checking
  const roleConfig = roleRoutes[userRole];
  if (!roleConfig) {
    console.error(`Unknown role: ${userRole} for user ${userId}`);
    return NextResponse.redirect(new URL('/login', origin));
  }
  
  const hasPageAccess = roleConfig.allowed.some(route => pathname.startsWith(route));
  
  if (!hasPageAccess) {
    console.warn(`Role-based access denied: ${userRole} -> ${pathname}`);
    return NextResponse.redirect(new URL(roleConfig.redirect, origin));
  }
  
  // Check for failed attempts and suspicious behavior
  if (!MiddlewareSecurityService.checkFailedAttempts(ip)) {
    console.error(`Too many failed attempts from ${ip}`);
    return new NextResponse(
      'Too many failed attempts. Please try again later.',
      { status: 429 }
    );
  }
  
  // Add user context headers for pages
  response.headers.set('X-User-ID', userId);
  response.headers.set('X-User-Role', userRole);
  response.headers.set('X-Timestamp', Date.now().toString());
  
  // Session activity update (set cookie for frontend to handle)
  response.cookies.set('lastActivity', Date.now().toString(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: middlewareConfig.sessionTimeout / 1000
  });
  
  return response;
}

// Middleware matcher configuration
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|logo.png).*)'
  ],
};
