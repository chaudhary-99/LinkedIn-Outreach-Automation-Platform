import axios from 'axios';

const API_BASE_URL = 'http://localhost:8080/api';
// const API_BASE_URL = 'https://linkedinscrap-e4dpdhcuc7fgd7fk.eastasia-01.azurewebsites.net/api';

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

// Function to handle logout
const handleLogout = () => {
  // Clear all stored data
  localStorage.removeItem('token');
  localStorage.removeItem('username');
  localStorage.removeItem('isAdmin');
  localStorage.removeItem('loginTime');
  localStorage.removeItem('action');
  // Redirect to home (LoginPage is shown when unauthenticated)
  window.location.href = '/';
};

// Add request interceptor to include JWT token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Enhanced response interceptor to handle token expiration
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error.response?.data || error.message);
    // Check for authentication/authorization errors
    if (error.response?.status === 401 || error.response?.status === 403) {
      const errorMessage = error.response.data?.error?.toLowerCase() || '';
      // Check for specific token-related error messages from backend
      const tokenExpiredKeywords = [
        'invalid or expired token',
        'token missing or invalid',
        'authorization header missing',
        'invalid authorization format',
        'jwt expired',
        'token expired',
        'unauthorized',
        'invalid token'
      ];

      const isTokenExpired = tokenExpiredKeywords.some(keyword =>
        errorMessage.includes(keyword)
      );

      if (isTokenExpired || error.response.status === 401 || error.response.status === 403) {
        console.warn('🔒 Token expired or invalid - logging out user');
        // Show a brief notification before logout (optional)
        if (window.confirm) {
          setTimeout(() => {
            alert('Your session has expired. Please log in again.');
          }, 100);
        }
        // Handle logout immediately
        handleLogout();
      }
    }
    return Promise.reject(error);
  }
);

// API functions
export const api = {
  // Authentication
  register: (userData) => apiClient.post('/register', userData),
  login: (credentials) => apiClient.post('/login', credentials),
  logout: () => {
    // Clear local storage
    handleLogout();
    return Promise.resolve();
  },

  // Profiles
  getProfiles: (filterUsername = null) => {
    const params = {};
    if (filterUsername) {
      params.username = filterUsername;
    }
    return apiClient.get('/profiles', { params });
  },
  createProfile: (profileData) => apiClient.post('/profiles', profileData),
  getProfileById: (profileId) => apiClient.get(`/profiles/${profileId}`),
  deleteProfile: (profileId, password) =>
    apiClient.delete(`/profiles/${profileId}`, { data: { password } }),

  // Users (Admin only)
  getUsers: () => apiClient.get('/users'),

  // Stats
  getStats: (filterUsername = null) => {
    const params = {};
    if (filterUsername) {
      params.username = filterUsername;
    }
    return apiClient.get('/stats', { params });
  },

  // Email functions
  sendSingleEmail: (emailData) => apiClient.post('/send-email', emailData),
  sendBulkEmails: (emailData) => apiClient.post('/send-bulk-email', emailData),

  // Health check
  getHealth: () => apiClient.get('/health'),

  // Personal email info (profile-level email settings)
  getPersonalEmailInfo: () => apiClient.get('/me/email-info'),
  savePersonalEmailInfo: (info) => apiClient.post('/me/email-info', info),
  
  // New function for updating sender credentials only
  updateSenderCredentials: (credentials) => apiClient.put('/me/sender-credentials', credentials),
};

export default api;
