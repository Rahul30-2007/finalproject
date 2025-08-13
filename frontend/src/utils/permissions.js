// src/utils/permissions.js
import { ROLES } from './constants';

export const PERMISSIONS = {
  // Student permissions
  VIEW_OWN_DATA: 'view_own_data',
  UPDATE_PROFILE: 'update_profile',
  
  // Teacher permissions
  VIEW_STUDENTS: 'view_students',
  MANAGE_GRADES: 'manage_grades',
  MANAGE_ATTENDANCE: 'manage_attendance',
  
  // Counselor permissions
  VIEW_AT_RISK_STUDENTS: 'view_at_risk_students',
  CREATE_INTERVENTION_PLANS: 'create_intervention_plans',
  MANAGE_SESSIONS: 'manage_sessions',
  
  // HOD permissions
  VIEW_DEPARTMENT_DATA: 'view_department_data',
  MANAGE_FACULTY: 'manage_faculty',
  GENERATE_REPORTS: 'generate_reports',
  
  // Admin permissions
  MANAGE_USERS: 'manage_users',
  SYSTEM_CONFIG: 'system_config',
  VIEW_AUDIT_LOGS: 'view_audit_logs'
};

export const ROLE_PERMISSIONS = {
  [ROLES.STUDENT]: [
    PERMISSIONS.VIEW_OWN_DATA,
    PERMISSIONS.UPDATE_PROFILE
  ],
  [ROLES.TEACHER]: [
    PERMISSIONS.VIEW_STUDENTS,
    PERMISSIONS.MANAGE_GRADES,
    PERMISSIONS.MANAGE_ATTENDANCE,
    PERMISSIONS.UPDATE_PROFILE
  ],
  [ROLES.COUNSELOR]: [
    PERMISSIONS.VIEW_AT_RISK_STUDENTS,
    PERMISSIONS.CREATE_INTERVENTION_PLANS,
    PERMISSIONS.MANAGE_SESSIONS,
    PERMISSIONS.UPDATE_PROFILE
  ],
  [ROLES.HOD]: [
    PERMISSIONS.VIEW_DEPARTMENT_DATA,
    PERMISSIONS.MANAGE_FACULTY,
    PERMISSIONS.GENERATE_REPORTS,
    PERMISSIONS.VIEW_STUDENTS,
    PERMISSIONS.UPDATE_PROFILE
  ],
  [ROLES.ADMIN]: Object.values(PERMISSIONS)
};

export const hasPermission = (userRole, permission) => {
  const rolePermissions = ROLE_PERMISSIONS[userRole] || [];
  return rolePermissions.includes(permission);
};

export const hasAnyPermission = (userRole, permissions) => {
  return permissions.some(permission => hasPermission(userRole, permission));
};
