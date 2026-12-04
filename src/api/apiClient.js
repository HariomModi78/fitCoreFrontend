import axios from 'axios';

const getBaseUrl = () => {
  const envUrl = import.meta.env.VITE_API_URL;

  // 1. If explicit API URL is provided via environment variable
  if (envUrl && typeof envUrl === 'string' && envUrl.trim()) {
    let cleanUrl = envUrl.trim().replace(/\/+$/, '');

    // In dev mode with mobile/network testing, adjust localhost to actual hostname
    if (
      !import.meta.env.PROD &&
      typeof window !== 'undefined' &&
      window.location.hostname &&
      window.location.hostname !== 'localhost' &&
      window.location.hostname !== '127.0.0.1' &&
      (cleanUrl.includes('localhost') || cleanUrl.includes('127.0.0.1'))
    ) {
      cleanUrl = cleanUrl
        .replace('localhost', window.location.hostname)
        .replace('127.0.0.1', window.location.hostname);
    }

    // Auto-normalize: Ensure it ends with /api/v1 so endpoints like /auth/login work seamlessly
    if (!cleanUrl.endsWith('/api/v1')) {
      if (cleanUrl.endsWith('/api')) {
        cleanUrl = `${cleanUrl}/v1`;
      } else {
        cleanUrl = `${cleanUrl}/api/v1`;
      }
    }
    return cleanUrl;
  }

  // 2. Production fallback: If no VITE_API_URL is set, assume same-origin Express proxy
  if (import.meta.env.PROD) {
    return '/api/v1';
  }

  // 3. Local dev fallback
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
    const isOffline =
      !error.response && typeof navigator !== 'undefined' && navigator.onLine === false;
    const isNetworkError = !error.response && error.code === 'ERR_NETWORK';

    const customError = {
      message: isOffline
        ? 'No internet connection — your submission was not saved. Please reconnect and retry.'
        : error.response?.data?.message ||
          (isNetworkError
            ? 'Network error — could not reach the server. Please check your connection and retry.'
            : error.message || 'Something went wrong'),
      statusCode: error.response?.status || (isOffline || isNetworkError ? 0 : 500),
      errors: error.response?.data?.errors || [],
      isOffline: isOffline || isNetworkError,
    };

    if (customError.statusCode === 401 && !window.location.pathname.includes('/login')) {
      localStorage.removeItem('fitcore_token');
      localStorage.removeItem('fitcore_user');
      // Do not hard reload if on landing page or public route
    }

    if (customError.statusCode === 402) {
      const payload = error.response?.data?.data;
      const savedGym = localStorage.getItem('fitcore_gym');
      if (savedGym) {
        try {
          const parsed = JSON.parse(savedGym);
          parsed.saasStatus = 'expired';
          if (payload?.saasExpiresAt) parsed.saasExpiresAt = payload.saasExpiresAt;
          localStorage.setItem('fitcore_gym', JSON.stringify(parsed));
        } catch (e) {}
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('fitcore:saas-expired', { detail: payload }));
      }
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
