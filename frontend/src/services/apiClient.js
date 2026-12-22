import axios from 'axios';
import { AUTH_STORAGE_KEY } from '../utils/constants';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
});

// Keep credentials in this tab's memory and remove any session from older builds.
let session = null;
try {
  localStorage.removeItem(AUTH_STORAGE_KEY);
} catch {
  // Browser storage may be disabled.
}

function readTokens() {
  return session;
}

function saveTokens(tokens) {
  session = tokens;
}

apiClient.interceptors.request.use((config) => {
  const auth = readTokens();
  if (auth?.access) {
    config.headers.Authorization = `Bearer ${auth.access}`;
  }
  return config;
});

let isRefreshing = false;
let failedQueue = [];

function processQueue(error, token = null) {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(token);
  });
  failedQueue = [];
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (
      error.response?.status !== 401 ||
      original?._retry ||
      original?.url?.includes('/auth/login/') ||
      original?.url?.includes('/auth/refresh/') ||
      original?.url?.includes('/auth/register/')
    ) {
      return Promise.reject(error);
    }

    const auth = readTokens();
    if (!auth?.refresh) {
      saveTokens(null);
      window.dispatchEvent(new Event('issp:logout'));
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then((newToken) => {
        original.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(original);
      });
    }

    original._retry = true;
    isRefreshing = true;

    try {
      const { data } = await axios.post(`${API_BASE_URL}/auth/refresh/`, {
        refresh: auth.refresh,
      });
      if (readTokens()?.refresh !== auth.refresh) throw new Error('Session changed');
      const updated = { ...auth, access: data.access, refresh: data.refresh || auth.refresh };
      saveTokens(updated);
      processQueue(null, data.access);
      original.headers.Authorization = `Bearer ${data.access}`;
      return apiClient(original);
    } catch (refreshErr) {
      processQueue(refreshErr, null);
      if (readTokens()?.refresh !== auth.refresh) return Promise.reject(refreshErr);
      saveTokens(null);
      window.dispatchEvent(new Event('issp:logout'));
      return Promise.reject(refreshErr);
    } finally {
      isRefreshing = false;
    }
  }
);

export { apiClient, readTokens, saveTokens };
