import axios from 'axios';

const getBaseUrl = () => {
  // 1. Production Mode: Prioritize real cloud API URL or relative '/api/v1' for same-origin Express hosting
  if (import.meta.env.PROD) {
    const prodApi = import.meta.env.VITE_API_URL;
    if (
      prodApi &&
      !prodApi.includes('localhost') &&
      !prodApi.includes('127.0.0.1') &&
      !prodApi.includes('10.') &&
      !prodApi.includes('192.168.')
    ) {
      return prodApi;
    }
    // When served by Express in production or behind reverse proxy
    return '/api/v1';
  }

  // 2. Development Mode: Adapt for localhost or local mobile WiFi IP testing
  if (import.meta.env.VITE_API_URL) {
    if (
      typeof window !== 'undefined' &&
      window.location.hostname &&
      window.location.hostname !== 'localhost' &&
      window.location.hostname !== '127.0.0.1' &&
      (import.meta.env.VITE_API_URL.includes('localhost') || import.meta.env.VITE_API_URL.includes('127.0.0.1'))
    ) {
      return import.meta.env.VITE_API_URL
        .replace('localhost', window.location.hostname)
        .replace('127.0.0.1', window.location.hostname);
    }
    return import.meta.env.VITE_API_URL;
  }

  if (typeof window !== 'undefined' && window.location.hostname) {
    return `http://${window.location.hostname}:5050/api/v1`;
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

    if (customError.message?.toLowerCase().includes('suspended')) {
      const savedGym = localStorage.getItem('fitcore_gym');
      if (savedGym) {
        try {
          const parsed = JSON.parse(savedGym);
          parsed.status = 'suspended';
          localStorage.setItem('fitcore_gym', JSON.stringify(parsed));
        } catch (e) {}
      }
    }

    return Promise.reject(customError);
  }
);

export default apiClient;
