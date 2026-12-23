import axios, {
  AxiosHeaders,
  type AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios';
import { appConfig, withBasePath } from '@/config/env';
import { refreshAccessToken } from '@/api/auth';
import { useAuthStore } from '@/stores/auth-store';
import type { ApiResult } from '@/types/api';

export class ApiError extends Error {
  readonly code?: string;
  readonly status?: number;
  readonly details?: unknown;

  constructor(message: string, code?: string, status?: number, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

interface RetryRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
  skipAuthRefresh?: boolean;
}

interface RequestOptions extends AxiosRequestConfig {
  skipAuthRefresh?: boolean;
}

const http: AxiosInstance = axios.create({
  baseURL: appConfig.apiBaseUrl,
  timeout: 20000,
});

function isApiEnvelope(value: unknown): value is ApiResult<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    ('succeed' in value || 'requestId' in value || 'code' in value)
  );
}

function extractErrorMessage(data: unknown, status?: number): string {
  if (data && typeof data === 'object') {
    const envelope = data as Partial<ApiResult<Record<string, unknown>>>;
    if (typeof envelope.message === 'string' && envelope.message) {
      return envelope.message;
    }
    if (envelope.data && typeof envelope.data === 'object') {
      const firstValue = Object.values(envelope.data)[0];
      if (Array.isArray(firstValue) && typeof firstValue[0] === 'string') {
        return firstValue[0];
      }
    }
    const oauth = data as { error_description?: string; error?: string };
    if (typeof oauth.error_description === 'string' && oauth.error_description) {
      return oauth.error_description;
    }
  }
  if (status === 400) return '请求参数有误';
  if (status === 401) return '登录状态已失效，请重新登录';
  if (status === 403) return '没有权限执行该操作';
  if (status === 404) return '请求的资源不存在';
  if (status === 429) return '操作过于频繁，请稍后重试';
  if (status && status >= 500) return '服务暂时不可用，请稍后重试';
  return '网络异常，请稍后重试';
}

function stripBasePath(pathname: string): string {
  const { basePath } = appConfig;
  if (!basePath) return pathname;
  if (pathname === basePath) return '/';
  return pathname.startsWith(`${basePath}/`)
    ? pathname.slice(basePath.length)
    : pathname;
}

function redirectToLogin(): void {
  const { pathname, search } = window.location;
  const appPathname = stripBasePath(pathname);
  if (
    appPathname === '/login' ||
    appPathname === '/register' ||
    appPathname === '/callback'
  ) {
    return;
  }
  const next = encodeURIComponent(appPathname + search);
  window.location.assign(`${withBasePath('/login')}?next=${next}`);
}

let refreshPromise: Promise<string | null> | null = null;

export function refreshSession(): Promise<string | null> {
  if (!refreshPromise) {
    const current = useAuthStore.getState().session;
    refreshPromise = (
      current?.refreshToken
        ? refreshAccessToken(current.refreshToken, current.profile)
            .then(next => {
              useAuthStore.getState().setSession(next);
              return next.accessToken;
            })
            .catch(() => {
              useAuthStore.getState().clearSession();
              return null;
            })
        : Promise.resolve(null)
    ).finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

http.interceptors.request.use(config => {
  const token = useAuthStore.getState().session?.accessToken;
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  config.headers.set('Accept', 'application/json');
  return config;
});

http.interceptors.response.use(
  response => response,
  async (error: AxiosError) => {
    const config = error.config as RetryRequestConfig | undefined;
    const status = error.response?.status;

    if (status === 401 && config && !config._retry && !config.skipAuthRefresh) {
      config._retry = true;
      const token = await refreshSession();
      if (token) {
        config.headers = AxiosHeaders.from(config.headers);
        config.headers.set('Authorization', `Bearer ${token}`);
        return http.request(config);
      }
      redirectToLogin();
    }
    return Promise.reject(error);
  },
);

function unwrap<T>(body: unknown): T {
  if (isApiEnvelope(body)) {
    if (body.succeed === false || (body.code && body.code.length > 0)) {
      throw new ApiError(
        body.message || '请求失败',
        body.code,
        undefined,
        body.data,
      );
    }
    return body.data as T;
  }
  return body as T;
}

async function request<T>(config: RequestOptions): Promise<T> {
  try {
    const response = await http.request<ApiResult<T> | T>(config);
    return unwrap<T>(response.data);
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (axios.isAxiosError(error)) {
      const data = error.response?.data;
      const status = error.response?.status;
      const code = isApiEnvelope(data) ? data.code : undefined;
      throw new ApiError(
        error.code === 'ECONNABORTED'
          ? '请求超时，请稍后重试'
          : extractErrorMessage(data, status),
        code,
        status,
        data,
      );
    }
    throw error;
  }
}

export const api = {
  get<T>(url: string, params?: object, options?: RequestOptions) {
    return request<T>({ ...options, method: 'GET', url, params });
  },
  post<T>(url: string, data?: unknown, options?: RequestOptions) {
    return request<T>({ ...options, method: 'POST', url, data });
  },
  put<T>(url: string, data?: unknown, options?: RequestOptions) {
    return request<T>({ ...options, method: 'PUT', url, data });
  },
  delete<T>(url: string, params?: object, options?: RequestOptions) {
    return request<T>({ ...options, method: 'DELETE', url, params });
  },
  request<T>(config: RequestOptions) {
    return request<T>(config);
  },
};

export default http;
