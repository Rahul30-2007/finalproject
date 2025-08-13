// src/contexts/AuthContext.js
import React, { createContext, useState, useEffect, useCallback, useReducer } from 'react';
import { useRouter } from 'next/router';
import api from '../services/api';

// Auth action types
const AUTH_ACTIONS = {
  SET_LOADING: 'SET_LOADING',
  SET_USER: 'SET_USER',
  SET_ERROR: 'SET_ERROR',
  CLEAR_ERROR: 'CLEAR_ERROR',
  LOGOUT: 'LOGOUT',
  UPDATE_USER: 'UPDATE_USER',
  SET_PERMISSIONS: 'SET_PERMISSIONS'
};

// Auth reducer
const authReducer = (state, action) => {
  switch (action.type) {
    case AUTH_ACTIONS.SET_LOADING:
      return { ...state, loading: action.payload };
    case AUTH_ACTIONS.SET_USER:
      return { ...state, user: action.payload, loading: false, error: null };
    case AUTH_ACTIONS.SET_ERROR:
      return { ...state, error: action.payload, loading: false };
    case AUTH_ACTIONS.CLEAR_ERROR:
      return { ...state, error: null };
    case AUTH_ACTIONS.LOGOUT:
      return { ...state, user: null, error: null, loading: false };
    case AUTH_ACTIONS.UPDATE_USER:
      return { ...state, user: { ...state.user, ...action.payload } };
    case AUTH_ACTIONS.SET_PERMISSIONS:
      return { ...state, permissions: action.payload };
    default:
      return state;
  }
};

// Initial state
const initialState = {
  user: null,
  loading: true,
  error: null,
  permissions: []
};

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);
  const router = useRouter();

  // Session timeout management
  const [sessionTimeout, setSessionTimeout] = useState(null);
  const [lastActivity, setLastActivity] = useState(Date.now());

  // Login function
  const login = useCallback(async (credentials, rememberMe = false) => {
    dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: true });
    dispatch({ type: AUTH_ACTIONS.CLEAR_ERROR });

    try {
      const response = await api.post('/auth/login', {
        ...credentials,
        rememberMe
      });

      const { user, token, refreshToken, permissions } = response.data;

      // Store authentication data
      localStorage.setItem('authToken', token);
      localStorage.setItem('refreshToken', refreshToken);
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('permissions', JSON.stringify(permissions));
      
      if (rememberMe) {
        localStorage.setItem('rememberMe', 'true');
      }

      dispatch({ type: AUTH_ACTIONS.SET_USER, payload: user });
      dispatch({ type: AUTH_ACTIONS.SET_PERMISSIONS, payload: permissions });

      // Track login activity
      await trackUserActivity('login', 'User logged in successfully');

      // Set session timeout
      setupSessionTimeout();

      // Redirect based on role
      const dashboardRoutes = {
        student: '/student',
        teacher: '/teacher',
        hod: '/hod',
        counselor: '/counselor',
        admin: '/admin'
      };

      const redirectPath = dashboardRoutes[user.role] || '/dashboard';
      await router.push(redirectPath);

      return { success: true, user };
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Login failed. Please try again.';
      dispatch({ type: AUTH_ACTIONS.SET_ERROR, payload: errorMessage });
      
      // Track failed login
      await trackUserActivity('login_failed', `Login failed: ${errorMessage}`);
      
      return { success: false, error: errorMessage };
    }
  }, [router]);

  // Register function
  const register = useCallback(async (userData) => {
    dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: true });
    dispatch({ type: AUTH_ACTIONS.CLEAR_ERROR });

    try {
      const response = await api.post('/auth/register', userData);
      const { user, token, refreshToken, permissions } = response.data;

      localStorage.setItem('authToken', token);
      localStorage.setItem('refreshToken', refreshToken);
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('permissions', JSON.stringify(permissions));

      dispatch({ type: AUTH_ACTIONS.SET_USER, payload: user });
      dispatch({ type: AUTH_ACTIONS.SET_PERMISSIONS, payload: permissions });

      await trackUserActivity('register', 'User registered successfully');
      setupSessionTimeout();

      return { success: true, user };
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Registration failed. Please try again.';
      dispatch({ type: AUTH_ACTIONS.SET_ERROR, payload: errorMessage });
      return { success: false, error: errorMessage };
    }
  }, []);

  // Logout function
  const logout = useCallback(async (reason = 'user_initiated') => {
    try {
      await api.post('/auth/logout');
      await trackUserActivity('logout', `User logged out: ${reason}`);
    } catch (error) {
      console.error('Logout API call failed:', error);
    }

    // Clear all stored data
    localStorage.removeItem('authToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    localStorage.removeItem('permissions');
    localStorage.removeItem('rememberMe');

    dispatch({ type: AUTH_ACTIONS.LOGOUT });
    
    if (sessionTimeout) {
      clearTimeout(sessionTimeout);
      setSessionTimeout(null);
    }

    await router.push('/login');
  }, [router, sessionTimeout]);

  // Refresh token function
  const refreshAuthToken = useCallback(async () => {
    try {
      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) {
        throw new Error('No refresh token available');
      }

      const response = await api.post('/auth/refresh', { refreshToken });
      const { token, user, permissions } = response.data;

      localStorage.setItem('authToken', token);
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('permissions', JSON.stringify(permissions));

      dispatch({ type: AUTH_ACTIONS.SET_USER, payload: user });
      dispatch({ type: AUTH_ACTIONS.SET_PERMISSIONS, payload: permissions });

      return token;
    } catch (error) {
      console.error('Token refresh failed:', error);
      await logout('token_refresh_failed');
      throw error;
    }
  }, [logout]);

  // Update user function
  const updateUser = useCallback(async (userData) => {
    try {
      const response = await api.put(`/users/${state.user.id}`, userData);
      const updatedUser = response.data;

      localStorage.setItem('user', JSON.stringify(updatedUser));
      dispatch({ type: AUTH_ACTIONS.UPDATE_USER, payload: updatedUser });

      await trackUserActivity('profile_update', 'User profile updated');
      return { success: true, user: updatedUser };
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Profile update failed';
      dispatch({ type: AUTH_ACTIONS.SET_ERROR, payload: errorMessage });
      return { success: false, error: errorMessage };
    }
  }, [state.user?.id]);

  // Change password function
  const changePassword = useCallback(async (passwordData) => {
    try {
      await api.post('/auth/change-password', {
        ...passwordData,
        userId: state.user.id
      });

      await trackUserActivity('password_change', 'Password changed successfully');
      return { success: true };
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Password change failed';
      return { success: false, error: errorMessage };
    }
  }, [state.user?.id]);

  // Forgot password function
  const forgotPassword = useCallback(async (email) => {
    try {
      await api.post('/auth/forgot-password', { email });
      return { success: true, message: 'Password reset email sent' };
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Password reset request failed';
      return { success: false, error: errorMessage };
    }
  }, []);

  // Reset password function
  const resetPassword = useCallback(async (token, newPassword) => {
    try {
      await api.post('/auth/reset-password', { token, password: newPassword });
      return { success: true, message: 'Password reset successful' };
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Password reset failed';
      return { success: false, error: errorMessage };
    }
  }, []);

  // Track user activity
  const trackUserActivity = useCallback(async (action, details) => {
    try {
      await api.post('/auth/activity', {
        userId: state.user?.id,
        action,
        details,
        timestamp: new Date().toISOString(),
        ipAddress: await getUserIP(),
        userAgent: navigator.userAgent
      });
    } catch (error) {
      console.error('Failed to track user activity:', error);
    }
  }, [state.user?.id]);

  // Get user IP address
  const getUserIP = async () => {
    try {
      const response = await fetch('https://api.ipify.org?format=json');
      const data = await response.json();
      return data.ip;
    } catch (error) {
      return 'unknown';
    }
  };

  // Setup session timeout
  const setupSessionTimeout = useCallback(() => {
    const timeoutDuration = 30 * 60 * 1000; // 30 minutes
    
    if (sessionTimeout) {
      clearTimeout(sessionTimeout);
    }

    const timeout = setTimeout(() => {
      logout('session_timeout');
    }, timeoutDuration);

    setSessionTimeout(timeout);
  }, [logout, sessionTimeout]);

  // Reset session timeout on activity
  const resetSessionTimeout = useCallback(() => {
    setLastActivity(Date.now());
    setupSessionTimeout();
  }, [setupSessionTimeout]);

  // Check authentication status
  const checkAuthStatus = useCallback(async () => {
    const token = localStorage.getItem('authToken');
    const savedUser = localStorage.getItem('user');
    const savedPermissions = localStorage.getItem('permissions');

    if (token && savedUser) {
      try {
        const user = JSON.parse(savedUser);
        const permissions = savedPermissions ? JSON.parse(savedPermissions) : [];

        // Verify token is still valid
        const response = await api.get('/auth/verify-token');
        
        dispatch({ type: AUTH_ACTIONS.SET_USER, payload: user });
        dispatch({ type: AUTH_ACTIONS.SET_PERMISSIONS, payload: permissions });
        
        setupSessionTimeout();
      } catch (error) {
        console.error('Token verification failed:', error);
        await logout('token_invalid');
      }
    } else {
      dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: false });
    }
  }, [logout, setupSessionTimeout]);

  // Permission checking functions
  const hasPermission = useCallback((permission) => {
    if (!state.permissions || !Array.isArray(state.permissions)) return false;
    return state.permissions.includes(permission);
  }, [state.permissions]);

  const hasRole = useCallback((roles) => {
    if (!state.user) return false;
    if (typeof roles === 'string') return state.user.role === roles;
    if (Array.isArray(roles)) return roles.includes(state.user.role);
    return false;
  }, [state.user]);

  const hasAnyRole = useCallback((roles) => {
    if (!state.user) return false;
    return roles.some(role => state.user.role === role);
  }, [state.user]);

  // Clear error function
  const clearError = useCallback(() => {
    dispatch({ type: AUTH_ACTIONS.CLEAR_ERROR });
  }, []);

  // Initialize authentication
  useEffect(() => {
    checkAuthStatus();
  }, [checkAuthStatus]);

  // Auto-refresh token
  useEffect(() => {
    if (state.user) {
      const refreshInterval = setInterval(() => {
        refreshAuthToken().catch(console.error);
      }, 14 * 60 * 1000); // Refresh every 14 minutes

      return () => clearInterval(refreshInterval);
    }
  }, [state.user, refreshAuthToken]);

  // Activity tracking
  useEffect(() => {
    const handleActivity = () => {
      if (state.user) {
        resetSessionTimeout();
      }
    };

    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
    events.forEach(event => {
      document.addEventListener(event, handleActivity, true);
    });

    return () => {
      events.forEach(event => {
        document.removeEventListener(event, handleActivity, true);
      });
    };
  }, [state.user, resetSessionTimeout]);

  // Context value
  const value = {
    // State
    user: state.user,
    loading: state.loading,
    error: state.error,
    permissions: state.permissions,
    lastActivity,

    // Authentication functions
    login,
    register,
    logout,
    updateUser,
    changePassword,
    forgotPassword,
    resetPassword,
    refreshAuthToken,
    clearError,

    // Permission functions
    hasPermission,
    hasRole,
    hasAnyRole,

    // Utility functions
    trackUserActivity,
    resetSessionTimeout,

    // Boolean states
    isAuthenticated: !!state.user,
    isStudent: state.user?.role === 'student',
    isTeacher: state.user?.role === 'teacher',
    isHOD: state.user?.role === 'hod',
    isCounselor: state.user?.role === 'counselor',
    isAdmin: state.user?.role === 'admin',

    // Role checking
    canManageUsers: hasRole(['admin', 'hod']),
    canViewReports: hasRole(['admin', 'hod', 'counselor']),
    canManageStudents: hasRole(['teacher', 'hod', 'counselor', 'admin']),
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook for using auth context
export const useAuth = () => {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
