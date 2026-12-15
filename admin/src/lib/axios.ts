import type { AxiosError, AxiosRequestConfig, InternalAxiosRequestConfig } from 'axios';

import axios from 'axios';

import { CONFIG } from 'src/global-config';
import { coreEndpoints } from 'src/lib/endpoints';
import { paths } from 'src/routes/paths';
import { JWT_STORAGE_KEY, REFRESH_STORAGE_KEY } from 'src/auth/context/jwt/constant';

// ----------------------------------------------------------------------

export type ApiError = {
  status: number;
  /** Mã lỗi máy đọc được nếu backend trả (vd: "TOO_LATE"). */
  code?: string;
  message: string;
  errors?: Record<string, string[]>;
};

/**
 * Tiền tố header Authorization. Mặc định "Bearer ".
 * Backend kiểu dicar nhận token trần thì đặt VITE_AUTH_HEADER_PREFIX="" trong .env.
 */
const AUTH_PREFIX = import.meta.env.VITE_AUTH_HEADER_PREFIX ?? 'Bearer ';

export const authHeader = (token: string) => `${AUTH_PREFIX}${token}`;

const axiosInstance = axios.create({
  baseURL: CONFIG.serverUrl,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

axiosInstance.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = sessionStorage.getItem(JWT_STORAGE_KEY);
  if (token) config.headers.Authorization = authHeader(token);
  return config;
});

function goToSignIn() {
  sessionStorage.removeItem(JWT_STORAGE_KEY);
  sessionStorage.removeItem(REFRESH_STORAGE_KEY);
  const returnTo = window.location.pathname + window.location.search;
  window.location.href = `${paths.auth.jwt.signIn}?${new URLSearchParams({ returnTo })}`;
}

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as
      (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    const isSignIn = original?.url?.includes(coreEndpoints.auth.signIn);

    // 401 ngoài trang đăng nhập: thử refresh (nếu backend có), không thì về trang đăng nhập.
    if (error.response?.status === 401 && original && !isSignIn && !original._retry) {
      original._retry = true;
      const refreshToken = sessionStorage.getItem(REFRESH_STORAGE_KEY);
      const refreshUrl = coreEndpoints.auth.refresh;

      if (!refreshToken || !refreshUrl) {
        goToSignIn();
        return Promise.reject(toApiError(error));
      }

      try {
        const res = await axios.post(`${CONFIG.serverUrl}${refreshUrl}`, { refreshToken });
        const { accessToken } = res.data;
        sessionStorage.setItem(JWT_STORAGE_KEY, accessToken);
        original.headers.Authorization = authHeader(accessToken);
        return axiosInstance(original);
      } catch {
        goToSignIn();
        return Promise.reject(toApiError(error));
      }
    }

    return Promise.reject(toApiError(error));
  }
);

function toApiError(error: AxiosError): ApiError {
  const data = (error.response?.data as Record<string, any>) || {};
  const code = typeof data.error === 'string' ? data.error : data.code;
  return {
    status: error.response?.status ?? 0,
    code,
    message: data.message || code || error.message || 'Something went wrong',
    errors: data.errors,
  };
}

export default axiosInstance;

// ----------------------------------------------------------------------

export const fetcher = async <T = any>(args: string | [string, AxiosRequestConfig]): Promise<T> => {
  const [url, config] = Array.isArray(args) ? args : [args];
  const res = await axiosInstance.get<T>(url, { ...config });
  return res.data;
};
