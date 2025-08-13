// src/services/api.js
import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // Add auth token
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Add request timestamp
    config.metadata = { startTime: new Date() };
    
    // Log request in development
    if (process.env.NODE_ENV === 'development') {
      console.log(`🚀 API Request: ${config.method?.toUpperCase()} ${config.url}`);
    }

    return config;
  },
  (error) => {
    console.error('Request interceptor error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    // Calculate response time
    const responseTime = new Date() - response.config.metadata.startTime;
    
    if (process.env.NODE_ENV === 'development') {
      console.log(`✅ API Response: ${response.config.method?.toUpperCase()} ${response.config.url} (${responseTime}ms)`);
    }

    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    // Handle 401 Unauthorized
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('refreshToken');
        if (refreshToken) {
          const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
            refreshToken
          });
          
          const { token } = response.data;
          localStorage.setItem('authToken', token);
          
          // Retry original request with new token
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        }
      } catch (refreshError) {
        console.error('Token refresh failed:', refreshError);
        localStorage.removeItem('authToken');
        localStorage.removeItem('refreshToken');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    // Handle other errors
    console.error('API Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

// API service methods
export const apiService = {
  // Generic methods
  get: (url, config = {}) => api.get(url, config),
  post: (url, data = {}, config = {}) => api.post(url, data, config),
  put: (url, data = {}, config = {}) => api.put(url, data, config),
  patch: (url, data = {}, config = {}) => api.patch(url, data, config),
  delete: (url, config = {}) => api.delete(url, config),

  // File upload
  uploadFile: (url, file, onProgress = null) => {
    const formData = new FormData();
    formData.append('file', file);

    return api.post(url, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress) {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          onProgress(percentCompleted);
        }
      },
    });
  },

  // Download file
  downloadFile: async (url, filename) => {
    const response = await api.get(url, {
      responseType: 'blob',
    });
    
    const blob = new Blob([response.data]);
    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(downloadUrl);
  },

  // Health check
  healthCheck: () => api.get('/health'),

  // Batch requests
  batch: (requests) => Promise.all(requests.map(req => api(req))),
};

// Specific API endpoints
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  logout: () => api.post('/auth/logout'),
  refreshToken: (refreshToken) => api.post('/auth/refresh', { refreshToken }),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => api.post('/auth/reset-password', { token, password }),
  changePassword: (passwordData) => api.post('/auth/change-password', passwordData),
  verifyToken: () => api.get('/auth/verify-token'),
  getUserProfile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.put('/auth/profile', data),
};

export const studentAPI = {
  // Profile management
  getProfile: (id) => api.get(`/students/${id}/profile`),
  updateProfile: (id, data) => api.put(`/students/${id}/profile`, data),
  
  // Academic data
  getCourses: (id) => api.get(`/students/${id}/courses`),
  getGrades: (id) => api.get(`/students/${id}/grades`),
  getAttendance: (id) => api.get(`/students/${id}/attendance`),
  getSchedule: (id) => api.get(`/students/${id}/schedule`),
  
  // Risk prediction
  getRiskPrediction: (id) => api.get(`/students/${id}/risk-prediction`),
  getRiskHistory: (id) => api.get(`/students/${id}/risk-history`),
  
  // Notifications & communication
  getNotifications: (id) => api.get(`/students/${id}/notifications`),
  markNotificationRead: (notificationId) => api.patch(`/notifications/${notificationId}/read`),
  
  // Achievements & progress
  getAchievements: (id) => api.get(`/students/${id}/achievements`),
  getProgressReport: (id) => api.get(`/students/${id}/progress-report`),
  
  // Counselor interactions
  getCounselorRecommendations: (id) => api.get(`/students/${id}/counselor-recommendations`),
  requestCounseling: (id, data) => api.post(`/students/${id}/counseling-request`, data),
};

export const teacherAPI = {
  // Class management
  getClasses: (id) => api.get(`/teachers/${id}/classes`),
  getClassDetails: (classId) => api.get(`/classes/${classId}`),
  
  // Student management
  getStudents: (id) => api.get(`/teachers/${id}/students`),
  getStudentDetails: (studentId) => api.get(`/students/${studentId}`),
  getAtRiskStudents: (id) => api.get(`/teachers/${id}/at-risk-students`),
  
  // Grade management
  updateGrade: (data) => api.post('/grades', data),
  getGradeDistribution: (id) => api.get(`/teachers/${id}/grade-distribution`),
  bulkUpdateGrades: (data) => api.post('/grades/bulk-update', data),
  
  // Attendance management
  updateAttendance: (data) => api.post('/attendance', data),
  getAttendanceStats: (id) => api.get(`/teachers/${id}/attendance-stats`),
  bulkUpdateAttendance: (data) => api.post('/attendance/bulk-update', data),
  
  // Reports & analytics
  getPerformanceReport: (id) => api.get(`/teachers/${id}/performance-report`),
  getRecentActivities: (id) => api.get(`/teachers/${id}/recent-activities`),
  getUpcomingDeadlines: (id) => api.get(`/teachers/${id}/upcoming-deadlines`),
  
  // Communication
  sendNotification: (data) => api.post('/notifications', data),
  scheduleParentMeeting: (data) => api.post('/parent-meetings', data),
};

export const counselorAPI = {
  // Student management
  getStudentsAtRisk: (id) => api.get(`/counselors/${id}/students-at-risk`),
  getStudentCaseload: (id) => api.get(`/counselors/${id}/caseload`),
  
  // Intervention plans
  getInterventionPlans: (id) => api.get(`/counselors/${id}/intervention-plans`),
  createInterventionPlan: (data) => api.post('/intervention-plans', data),
  updateInterventionPlan: (id, data) => api.put(`/intervention-plans/${id}`, data),
  deleteInterventionPlan: (id) => api.delete(`/intervention-plans/${id}`),
  
  // Appointments & sessions
  getAppointments: (id) => api.get(`/counselors/${id}/appointments`),
  scheduleAppointment: (data) => api.post('/appointments', data),
  updateAppointment: (id, data) => api.put(`/appointments/${id}`, data),
  cancelAppointment: (id) => api.delete(`/appointments/${id}`),
  
  // Session notes
  getSessionNotes: (studentId) => api.get(`/session-notes/${studentId}`),
  createSessionNote: (data) => api.post('/session-notes', data),
  updateSessionNote: (id, data) => api.put(`/session-notes/${id}`, data),
  
  // Emergency cases
  getEmergencyCases: (id) => api.get(`/counselors/${id}/emergency-cases`),
  reportEmergency: (data) => api.post('/emergency-cases', data),
  updateEmergencyStatus: (id, data) => api.patch(`/emergency-cases/${id}`, data),
  
  // Success metrics
  getSuccessMetrics: (id) => api.get(`/counselors/${id}/success-metrics`),
  getResourceRecommendations: (id) => api.get(`/counselors/${id}/resource-recommendations`),
};

export const hodAPI = {
  // Department management
  getDepartmentStats: (id) => api.get(`/hod/${id}/department-stats`),
  getDepartmentRanking: (id) => api.get(`/hod/${id}/department-ranking`),
  
  // Faculty management
  getFacultyPerformance: (id) => api.get(`/hod/${id}/faculty-performance`),
  getFacultyList: (id) => api.get(`/hod/${id}/faculty`),
  updateFacultyAssignment: (data) => api.post('/faculty-assignments', data),
  
  // Student analytics
  getStudentAnalytics: (id, params) => api.get(`/hod/${id}/student-analytics`, { params }),
  getDropoutPredictions: (id) => api.get(`/hod/${id}/dropout-predictions`),
  
  // Resource management
  getResourceAllocation: (id) => api.get(`/hod/${id}/resource-allocation`),
  getBudgetOverview: (id) => api.get(`/hod/${id}/budget-overview`),
  updateResourceAllocation: (data) => api.put('/resource-allocation', data),
  
  // Course management
  getCoursesOffered: (id) => api.get(`/hod/${id}/courses-offered`),
  updateCourseAssignment: (data) => api.post('/course-assignments', data),
  
  // Reports
  generateReport: (data) => api.post('/hod/generate-report', data),
  getPerformanceTrends: (id) => api.get(`/hod/${id}/performance-trends`),
  
  // Events & activities
  getUpcomingEvents: (id) => api.get(`/hod/${id}/upcoming-events`),
  createEvent: (data) => api.post('/events', data),
  updateEvent: (id, data) => api.put(`/events/${id}`, data),
};

export const adminAPI = {
  // System management
  getSystemStats: () => api.get('/admin/system-stats'),
  getSystemHealth: () => api.get('/admin/system-health'),
  getPerformanceMetrics: () => api.get('/admin/performance-metrics'),
  
  // User management
  getUsers: (params) => api.get('/admin/users', { params }),
  createUser: (data) => api.post('/admin/users', data),
  updateUser: (id, data) => api.put(`/admin/users/${id}`, data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  suspendUser: (id) => api.patch(`/admin/users/${id}/suspend`),
  activateUser: (id) => api.patch(`/admin/users/${id}/activate`),
  
  // Security & audit
  getAuditLogs: (params) => api.get('/admin/audit-logs', { params }),
  getSecurityAlerts: () => api.get('/admin/security-alerts'),
  getLoginHistory: (params) => api.get('/admin/login-history', { params }),
  
  // Backup & maintenance
  getBackupStatus: () => api.get('/admin/backup-status'),
  initiateBackup: () => api.post('/admin/backup'),
  getMaintenanceSchedule: () => api.get('/admin/maintenance-schedule'),
  scheduleMaintenenance: (data) => api.post('/admin/maintenance-schedule', data),
  
  // Integration management
  getIntegrationStatus: () => api.get('/admin/integration-status'),
  testIntegration: (service) => api.post(`/admin/test-integration/${service}`),
  
  // License & billing
  getLicenseInfo: () => api.get('/admin/license-info'),
  updateLicense: (data) => api.put('/admin/license', data),
  
  // System configuration
  getSystemConfig: () => api.get('/admin/system-config'),
  updateSystemConfig: (data) => api.put('/admin/system-config', data),
};

// ML/AI specific endpoints
export const aiAPI = {
  // Model training
  trainModel: (data) => api.post('/ai/train-model', data),
  getTrainingStatus: (jobId) => api.get(`/ai/training-status/${jobId}`),
  
  // Predictions
  predictDropoutRisk: (studentData) => api.post('/ai/predict-dropout', studentData),
  batchPredictions: (studentsData) => api.post('/ai/batch-predictions', studentsData),
  
  // Model management
  getModelInfo: () => api.get('/ai/model-info'),
  getModelMetrics: () => api.get('/ai/model-metrics'),
  deployModel: (modelId) => api.post(`/ai/deploy-model/${modelId}`),
  
  // Feature analysis
  getFeatureImportance: () => api.get('/ai/feature-importance'),
  analyzeStudent: (studentId) => api.post(`/ai/analyze-student/${studentId}`),
};

export default api;
