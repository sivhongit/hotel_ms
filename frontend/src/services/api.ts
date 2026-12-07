import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
});

interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

type RetryableRequest = InternalAxiosRequestConfig & { _retry?: boolean };

let refreshRequest: Promise<AuthTokens | null> | null = null;

const refreshAuthTokens = () => {
  if (!refreshRequest) {
    const refreshToken = localStorage.getItem('hostel_refresh_token');
    if (!refreshToken) return Promise.resolve(null);

    refreshRequest = axios
      .post<AuthTokens>(`${api.defaults.baseURL}/auth/refresh`, { refreshToken })
      .then(({ data }) => {
        if (!data.accessToken || !data.refreshToken) {
          throw new Error('Invalid session refresh response');
        }
        localStorage.setItem('hostel_token', data.accessToken);
        localStorage.setItem('hostel_refresh_token', data.refreshToken);
        return data;
      })
      .catch(() => null)
      .finally(() => {
        refreshRequest = null;
      });
  }
  return refreshRequest;
};

const clearSession = () => {
  localStorage.removeItem('hostel_token');
  localStorage.removeItem('hostel_refresh_token');
  localStorage.removeItem('hostel_user');
};

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('hostel_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const request = (error as AxiosError).config as RetryableRequest | undefined;
    const endpoint = request?.url?.split('?')[0] ?? '';
    const isAuthEndpoint = /^\/auth\/(login|register|refresh|logout|password)$/.test(endpoint);

    if (
      error.response?.status !== 401 ||
      !request ||
      isAuthEndpoint ||
      request._retry
    ) {
      return Promise.reject(error);
    }

    request._retry = true;
    const tokens = await refreshAuthTokens();
    if (tokens) {
      request.headers.Authorization = `Bearer ${tokens.accessToken}`;
      return api(request);
    }

    clearSession();
    if (window.location.pathname !== '/login') {
      window.location.href = '/login';
    }
    return Promise.reject(error);
  },
);

export default api;
