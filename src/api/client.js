import axios from 'axios';
import { API_BASE_URL, TOKEN_KEY, USER_KEY } from './config';

const client = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

client.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      const path = window.location.pathname || '';
      if (!path.includes('/login')) {
        // Prefer SPA navigation so hosts without rewrites still recover after soft routes
        try {
          window.history.replaceState(null, '', '/login');
          window.dispatchEvent(new PopStateEvent('popstate'));
        } catch {
          window.location.assign(`${window.location.origin}/login`);
        }
      }
    }
    const message =
      err.response?.data?.message ||
      err.response?.data?.error ||
      err.message ||
      'Request failed';
    return Promise.reject(new Error(message));
  }
);

export default client;
