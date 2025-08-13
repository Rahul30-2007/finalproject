// src/utils/constants.js
export const ROLES = {
  STUDENT: 'student',
  TEACHER: 'teacher',
  HOD: 'hod',
  COUNSELOR: 'counselor',
  ADMIN: 'admin'
};

export const RISK_LEVELS = {
  LOW: { min: 0, max: 30, label: 'Low Risk', color: '#4caf50' },
  MEDIUM: { min: 31, max: 70, label: 'Medium Risk', color: '#ff9800' },
  HIGH: { min: 71, max: 100, label: 'High Risk', color: '#f44336' }
};

export const NOTIFICATION_TYPES = {
  INFO: 'info',
  WARNING: 'warning',
  ERROR: 'error',
  SUCCESS: 'success'
};

export const API_ENDPOINTS = {
  AUTH: '/auth',
  STUDENTS: '/students',
  TEACHERS: '/teachers',
  HOD: '/hod',
  COUNSELORS: '/counselors',
  ADMIN: '/admin',
  AI: '/ai'
};

export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  STUDENT: '/student',
  TEACHER: '/teacher',
  HOD: '/hod',
  COUNSELOR: '/counselor',
  ADMIN: '/admin'
};

export const THEME_COLORS = {
  primary: '#1976d2',
  secondary: '#dc004e',
  success: '#4caf50',
  warning: '#ff9800',
  error: '#f44336',
  info: '#2196f3'
};
