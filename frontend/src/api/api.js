import axios from 'axios';

// Base API URL — empty string means no backend (Cloudflare Pages without Railway)
// Set VITE_API_BASE_URL=https://your-railway-app.up.railway.app/api in Cloudflare env vars
// In production: set VITE_API_BASE_URL in Cloudflare env vars to your backend URL
// In development: proxied to localhost:5000 via vite.config.js proxy
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 8000,
});

// Request interceptor to attach JWT auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('learnnova_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for unified response handling
api.interceptors.response.use(
  (response) => {
    // If an SPA fallback served index.html for a missing /api route, treat as offline mode
    if (typeof response.data === 'string' && response.data.trim().startsWith('<')) {
      console.info('[API] Received HTML instead of JSON — using offline fallback');
      return { success: false, data: [], count: 0, offline: true, message: 'Offline mode' };
    }
    return response.data;
  },
  (error) => {
    const status = error?.response?.status;
    console.warn('[API Client Warning]', error.message, 'status:', status);

    // On network/server errors (no backend), resolve with empty safe payload
    // so individual pages can render with their own fallback/demo data
    if (!error.response || status >= 500 || error.code === 'ERR_NETWORK' || error.code === 'ECONNABORTED') {
      console.info('[API] Backend unreachable — using offline fallback');
      return Promise.resolve({ success: false, data: [], count: 0, offline: true, message: 'Offline mode' });
    }

    // 401 / 403 auth errors — still reject so login pages work correctly
    return Promise.reject(error.response?.data || error);
  }
);

// Auth Service
export const authService = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  getMe: () => api.get('/auth/me'),
};

// Courses Service
export const courseService = {
  getCourses: (params) => api.get('/courses', { params }),
  getCourseById: (id) => api.get(`/courses/${id}`),
  enroll: (id) => api.post(`/courses/${id}/enroll`),
};

// Assignments Service
export const assignmentService = {
  getAssignments: (params) => api.get('/assignments', { params }),
  submitAssignment: (id, payload) => api.post(`/assignments/${id}/submit`, payload),
};

// Quizzes Service
export const quizService = {
  getQuizzes: () => api.get('/quizzes'),
  getQuizById: (id) => api.get(`/quizzes/${id}`),
  submitQuiz: (id, answers) => api.post(`/quizzes/${id}/submit`, { answers }),
};

// Lectures / Keynotes Service
export const lectureService = {
  getLectures: (params) => api.get('/lectures', { params }),
  registerLecture: (id) => api.post(`/lectures/${id}/register`),
};

// Study Materials Service
export const materialService = {
  getMaterials: (params) => api.get('/materials', { params }),
  uploadMaterial: (payload) => api.post('/materials/upload', payload),
  downloadMaterial: (id) => api.post(`/materials/${id}/download`),
};

// Dashboard Service
export const dashboardService = {
  getOverview: () => api.get('/dashboard/overview'),
  getTimetable: () => api.get('/dashboard/timetable'),
};

// AI Study Assistant Service
export const aiService = {
  ask: (question) => api.post('/ai/ask', { question }),
};
