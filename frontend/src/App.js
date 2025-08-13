// src/app.js
import React, { useEffect, useState } from 'react';
import { AuthProvider } from './contexts/authcontext';
import { GlobalProvider } from './context';
import { authService } from './services';
import LoadingSpinner from './components/ui/LoadingSpinner';
import ErrorBoundary from './components/ui/ErrorBoundary';

// App configuration
export const appConfig = {
  name: 'Student Dropout Prediction System',
  version: '1.0.0',
  apiUrl: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api',
  wsUrl: process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8000/ws',
  environment: process.env.NODE_ENV || 'development',
};

// Theme configuration
export const themeConfig = {
  colors: {
    primary: '#1976d2',
    secondary: '#dc004e',
    success: '#4caf50',
    warning: '#ff9800',
    error: '#f44336',
    info: '#2196f3',
  },
  breakpoints: {
    xs: 0,
    sm: 600,
    md: 960,
    lg: 1280,
    xl: 1920,
  },
};

// Route configuration
export const routes = {
  public: ['/login', '/register', '/forgot-password', '/reset-password'],
  protected: {
    student: '/student',
    teacher: '/teacher',
    hod: '/hod',
    counselor: '/counselor',
    admin: '/admin',
  },
  redirects: {
    afterLogin: {
      student: '/student',
      teacher: '/teacher',
      hod: '/hod',
      counselor: '/counselor',
      admin: '/admin',
      default: '/dashboard',
    },
    afterLogout: '/login',
    unauthorized: '/login',
  },
};

// App initialization
export const initializeApp = async () => {
  try {
    // Check if user is already logged in
    const token = localStorage.getItem('token');
    if (token) {
      // Verify token validity
      const user = await authService.getCurrentUser();
      return { user, isAuthenticated: true };
    }
    return { user: null, isAuthenticated: false };
  } catch (error) {
    // Token is invalid, clear it
    localStorage.removeItem('token');
    return { user: null, isAuthenticated: false };
  }
};

// Error handler
export const handleGlobalError = (error, errorInfo) => {
  console.error('Global error caught:', error, errorInfo);
  
  // Send error to monitoring service (e.g., Sentry)
  if (process.env.NODE_ENV === 'production') {
    // Example: Sentry.captureException(error, { extra: errorInfo });
  }
};

// App wrapper component
const AppWrapper = ({ children }) => {
  const [isInitializing, setIsInitializing] = useState(true);
  const [initializationError, setInitializationError] = useState(null);

  useEffect(() => {
    const initialize = async () => {
      try {
        await initializeApp();
      } catch (error) {
        setInitializationError(error.message);
      } finally {
        setIsInitializing(false);
      }
    };

    initialize();
  }, []);

  if (isInitializing) {
    return <LoadingSpinner fullscreen message="Initializing application..." />;
  }

  if (initializationError) {
    return (
      <div className="initialization-error">
        <h2>Application Initialization Failed</h2>
        <p>{initializationError}</p>
        <button onClick={() => window.location.reload()}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <ErrorBoundary onError={handleGlobalError}>
      <GlobalProvider>
        <AuthProvider>
          {children}
        </AuthProvider>
      </GlobalProvider>
    </ErrorBoundary>
  );
};

// Utility functions
export const utils = {
  // Format date
  formatDate: (date, options = {}) => {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      ...options,
    }).format(new Date(date));
  },

  // Format percentage
  formatPercentage: (value, decimals = 1) => {
    return `${Number(value).toFixed(decimals)}%`;
  },

  // Get risk level color
  getRiskColor: (score) => {
    if (score < 30) return themeConfig.colors.success;
    if (score < 70) return themeConfig.colors.warning;
    return themeConfig.colors.error;
  },

  // Debounce function
  debounce: (func, wait) => {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  },

  // Generate unique ID
  generateId: () => {
    return Math.random().toString(36).substr(2, 9);
  },

  // Validate email
  isValidEmail: (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },

  // Get user role display name
  getRoleDisplayName: (role) => {
    const roleNames = {
      student: 'Student',
      teacher: 'Teacher',
      hod: 'Head of Department',
      counselor: 'Counselor',
      admin: 'Administrator',
    };
    return roleNames[role] || role;
  },

  // Check if route is protected
  isProtectedRoute: (pathname) => {
    return !routes.public.includes(pathname);
  },

  // Get redirect path after login
  getRedirectPath: (userRole) => {
    return routes.redirects.afterLogin[userRole] || routes.redirects.afterLogin.default;
  },

  // Format file size
  formatFileSize: (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  },

  // Handle API errors
  handleApiError: (error) => {
    if (error.response) {
      // Server responded with error status
      const { status, data } = error.response;
      
      switch (status) {
        case 400:
          return data.message || 'Bad request. Please check your input.';
        case 401:
          return 'Unauthorized. Please login again.';
        case 403:
          return 'Forbidden. You don\'t have permission for this action.';
        case 404:
          return 'Resource not found.';
        case 422:
          return data.message || 'Validation error.';
        case 500:
          return 'Internal server error. Please try again later.';
        default:
          return data.message || 'An error occurred.';
      }
    } else if (error.request) {
      // Network error
      return 'Network error. Please check your internet connection.';
    } else {
      // Other error
      return error.message || 'An unexpected error occurred.';
    }
  },

  // Local storage helpers
  storage: {
    get: (key, defaultValue = null) => {
      try {
        const item = localStorage.getItem(key);
        return item ? JSON.parse(item) : defaultValue;
      } catch (error) {
        console.error('Error reading from localStorage:', error);
        return defaultValue;
      }
    },
    set: (key, value) => {
      try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
      } catch (error) {
        console.error('Error writing to localStorage:', error);
        return false;
      }
    },
    remove: (key) => {
      try {
        localStorage.removeItem(key);
        return true;
      } catch (error) {
        console.error('Error removing from localStorage:', error);
        return false;
      }
    },
  },
};

// Constants
export const constants = {
  // Risk levels
  RISK_LEVELS: {
    LOW: { min: 0, max: 30, label: 'Low Risk', color: themeConfig.colors.success },
    MEDIUM: { min: 31, max: 70, label: 'Medium Risk', color: themeConfig.colors.warning },
    HIGH: { min: 71, max: 100, label: 'High Risk', color: themeConfig.colors.error },
  },

  // User roles
  USER_ROLES: {
    STUDENT: 'student',
    TEACHER: 'teacher',
    HOD: 'hod',
    COUNSELOR: 'counselor',
    ADMIN: 'admin',
  },

  // API endpoints
  API_ENDPOINTS: {
    AUTH: '/auth',
    STUDENTS: '/students',
    TEACHERS: '/teachers',
    HOD: '/hod',
    COUNSELORS: '/counselors',
    ADMIN: '/admin',
    AI: '/ai',
    UPLOAD: '/upload',
    NOTIFICATIONS: '/notifications',
  },

  // Event types
  EVENT_TYPES: {
    USER_LOGIN: 'user_login',
    USER_LOGOUT: 'user_logout',
    GRADE_UPDATE: 'grade_update',
    ATTENDANCE_UPDATE: 'attendance_update',
    RISK_PREDICTION: 'risk_prediction',
    INTERVENTION_CREATED: 'intervention_created',
  },

  // File upload
  UPLOAD_LIMITS: {
    MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
    ALLOWED_TYPES: ['image/jpeg', 'image/png', 'application/pdf', 'text/csv'],
  },
};

export { AppWrapper };
export default appConfig;
