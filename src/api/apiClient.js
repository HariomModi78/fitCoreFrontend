import axios from 'axios';

const getBaseUrl = () => {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  if (typeof window !== 'undefined' && window.location.port !== '5050') {
    return 'http://localhost:5050/api/v1';
  }
  return '/api/v1';
};

const apiClient = axios.create({
  baseURL: getBaseUrl(),
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach token & current gymId header if available
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('fitcore_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    const currentGymId = localStorage.getItem('fitcore_gym_id');
    if (currentGymId) {
      config.headers['X-Gym-Id'] = currentGymId;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for centralized error handling and auth expiry
apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const customError = {
      message: error.response?.data?.message || error.message || 'Something went wrong',
      statusCode: error.response?.status || 500,
      errors: error.response?.data?.errors || [],
    };

    if (customError.statusCode === 401 && !window.location.pathname.includes('/login')) {
      localStorage.removeItem('fitcore_token');
      localStorage.removeItem('fitcore_user');
      // Do not hard reload if on landing page or public route
    }

    return Promise.reject(customError);
  }
);

export default apiClient;
