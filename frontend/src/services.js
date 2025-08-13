// src/services.js
import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

// Create axios instance
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Authentication Services
export const authService = {
  login: async (credentials) => {
    const response = await apiClient.post('/auth/login', credentials);
    if (response.data.token) {
      localStorage.setItem('token', response.data.token);
    }
    return response.data;
  },

  register: async (userData) => {
    const response = await apiClient.post('/auth/register', userData);
    return response.data;
  },

  logout: async () => {
    try {
      await apiClient.post('/auth/logout');
    } finally {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
  },

  getCurrentUser: async () => {
    const response = await apiClient.get('/auth/me');
    return response.data;
  },

  refreshToken: async () => {
    const response = await apiClient.post('/auth/refresh');
    if (response.data.token) {
      localStorage.setItem('token', response.data.token);
    }
    return response.data;
  },
};

// Student Services
export const studentService = {
  getProfile: async (studentId) => {
    const response = await apiClient.get(`/students/${studentId}`);
    return response.data;
  },

  updateProfile: async (studentId, profileData) => {
    const response = await apiClient.put(`/students/${studentId}`, profileData);
    return response.data;
  },

  getCourses: async (studentId) => {
    const response = await apiClient.get(`/students/${studentId}/courses`);
    return response.data;
  },

  getGrades: async (studentId) => {
    const response = await apiClient.get(`/students/${studentId}/grades`);
    return response.data;
  },

  getAttendance: async (studentId) => {
    const response = await apiClient.get(`/students/${studentId}/attendance`);
    return response.data;
  },

  getRiskPrediction: async (studentId) => {
    const response = await apiClient.get(`/students/${studentId}/risk-prediction`);
    return response.data;
  },

  getNotifications: async (studentId) => {
    const response = await apiClient.get(`/students/${studentId}/notifications`);
    return response.data;
  },

  markNotificationRead: async (notificationId) => {
    const response = await apiClient.patch(`/notifications/${notificationId}/read`);
    return response.data;
  },
};

// Teacher Services
export const teacherService = {
  getClasses: async (teacherId) => {
    const response = await apiClient.get(`/teachers/${teacherId}/classes`);
    return response.data;
  },

  getStudents: async (teacherId) => {
    const response = await apiClient.get(`/teachers/${teacherId}/students`);
    return response.data;
  },

  getAtRiskStudents: async (teacherId) => {
    const response = await apiClient.get(`/teachers/${teacherId}/at-risk-students`);
    return response.data;
  },

  updateGrade: async (gradeData) => {
    const response = await apiClient.post('/grades', gradeData);
    return response.data;
  },

  updateAttendance: async (attendanceData) => {
    const response = await apiClient.post('/attendance', attendanceData);
    return response.data;
  },

  getGradeDistribution: async (teacherId) => {
    const response = await apiClient.get(`/teachers/${teacherId}/grade-distribution`);
    return response.data;
  },

  getAttendanceStats: async (teacherId) => {
    const response = await apiClient.get(`/teachers/${teacherId}/attendance-stats`);
    return response.data;
  },
};

// HOD Services
export const hodService = {
  getDepartmentStats: async (hodId) => {
    const response = await apiClient.get(`/hod/${hodId}/department-stats`);
    return response.data;
  },

  getFacultyPerformance: async (hodId) => {
    const response = await apiClient.get(`/hod/${hodId}/faculty-performance`);
    return response.data;
  },

  getStudentAnalytics: async (hodId, timeframe = 'semester') => {
    const response = await apiClient.get(`/hod/${hodId}/student-analytics?timeframe=${timeframe}`);
    return response.data;
  },

  getResourceAllocation: async (hodId) => {
    const response = await apiClient.get(`/hod/${hodId}/resource-allocation`);
    return response.data;
  },

  generateReport: async (reportData) => {
    const response = await apiClient.post('/hod/generate-report', reportData);
    return response.data;
  },
};

// Counselor Services
export const counselorService = {
  getStudentsAtRisk: async (counselorId) => {
    const response = await apiClient.get(`/counselors/${counselorId}/students-at-risk`);
    return response.data;
  },

  getInterventionPlans: async (counselorId) => {
    const response = await apiClient.get(`/counselors/${counselorId}/intervention-plans`);
    return response.data;
  },

  createInterventionPlan: async (planData) => {
    const response = await apiClient.post('/intervention-plans', planData);
    return response.data;
  },

  updateInterventionPlan: async (planId, planData) => {
    const response = await apiClient.put(`/intervention-plans/${planId}`, planData);
    return response.data;
  },

  getAppointments: async (counselorId) => {
    const response = await apiClient.get(`/counselors/${counselorId}/appointments`);
    return response.data;
  },

  scheduleAppointment: async (appointmentData) => {
    const response = await apiClient.post('/appointments', appointmentData);
    return response.data;
  },

  getSuccessMetrics: async (counselorId) => {
    const response = await apiClient.get(`/counselors/${counselorId}/success-metrics`);
    return response.data;
  },
};

// Admin Services
export const adminService = {
  getSystemStats: async () => {
    const response = await apiClient.get('/admin/system-stats');
    return response.data;
  },

  getUsers: async (filters = {}) => {
    const params = new URLSearchParams(filters).toString();
    const response = await apiClient.get(`/admin/users?${params}`);
    return response.data;
  },

  createUser: async (userData) => {
    const response = await apiClient.post('/admin/users', userData);
    return response.data;
  },

  updateUser: async (userId, userData) => {
    const response = await apiClient.put(`/admin/users/${userId}`, userData);
    return response.data;
  },

  deleteUser: async (userId) => {
    const response = await apiClient.delete(`/admin/users/${userId}`);
    return response.data;
  },

  getSystemHealth: async () => {
    const response = await apiClient.get('/admin/system-health');
    return response.data;
  },

  getAuditLogs: async (filters = {}) => {
    const params = new URLSearchParams(filters).toString();
    const response = await apiClient.get(`/admin/audit-logs?${params}`);
    return response.data;
  },

  getSecurityAlerts: async () => {
    const response = await apiClient.get('/admin/security-alerts');
    return response.data;
  },

  getBackupStatus: async () => {
    const response = await apiClient.get('/admin/backup-status');
    return response.data;
  },

  initiateBackup: async () => {
    const response = await apiClient.post('/admin/backup');
    return response.data;
  },
};

// Common Services
export const commonService = {
  uploadFile: async (file, onProgress) => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await apiClient.post('/upload', formData, {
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

    return response.data;
  },

  downloadFile: async (fileUrl, fileName) => {
    const response = await apiClient.get(fileUrl, {
      responseType: 'blob',
    });

    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },

  searchUsers: async (query, role = '') => {
    const params = new URLSearchParams({ query, role }).toString();
    const response = await apiClient.get(`/search/users?${params}`);
    return response.data;
  },

  getNotifications: async (userId) => {
    const response = await apiClient.get(`/notifications/${userId}`);
    return response.data;
  },

  markAllNotificationsRead: async (userId) => {
    const response = await apiClient.patch(`/notifications/${userId}/mark-all-read`);
    return response.data;
  },
};

// ML/AI Services
export const aiService = {
  predictDropoutRisk: async (studentData) => {
    const response = await apiClient.post('/ai/predict-dropout', studentData);
    return response.data;
  },

  getModelMetrics: async () => {
    const response = await apiClient.get('/ai/model-metrics');
    return response.data;
  },

  trainModel: async (trainingData) => {
    const response = await apiClient.post('/ai/train-model', trainingData);
    return response.data;
  },

  getTrainingStatus: async (jobId) => {
    const response = await apiClient.get(`/ai/training-status/${jobId}`);
    return response.data;
  },

  getFeatureImportance: async () => {
    const response = await apiClient.get('/ai/feature-importance');
    return response.data;
  },

  batchPredict: async (studentsData) => {
    const response = await apiClient.post('/ai/batch-predict', studentsData);
    return response.data;
  },
};

// Export the API client for direct use if needed
export default apiClient;
