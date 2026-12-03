import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem('citypulse_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // ignore storage access issues
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isCancel(error) || error.name === 'CanceledError' || error.code === 'ERR_CANCELED') {
      return Promise.reject(error);
    }

    const serverMsg = error.response?.data?.message || error.response?.data?.error;
    const status = error.response?.status;

    if (status === 401) {
      try {
        localStorage.removeItem('citypulse_token');
      } catch {
        // ignore
      }
    }

    const friendly =
      serverMsg ||
      (error.code === 'ECONNABORTED'
        ? 'Request timed out. Please try again.'
        : !error.response
          ? 'Unable to reach CityPulse API server. Make sure the backend server is running.'
          : `Request failed (${status}).`);

    const err = new Error(friendly);
    err.status = status;
    err.details = error.response?.data?.errors;
    return Promise.reject(err);
  }
);

export function getApiBaseUrl() {
  return API_BASE_URL;
}
