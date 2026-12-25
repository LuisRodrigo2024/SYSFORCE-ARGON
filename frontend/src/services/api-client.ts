import { API_BASE_URL, AUTH_TOKEN_STORAGE_KEY, buildApiUrl } from '../config/env.ts';
import type { ServiceError } from '../types/domain.ts';
import { ProductServiceFailure } from './errors.ts';

type UnauthorizedListener = () => void;

let authToken: string | null = null;
const unauthorizedListeners = new Set<UnauthorizedListener>();

export function setStoredAuthToken(token: string | null): void {
  authToken = token;
  try {
    if (typeof localStorage !== 'undefined') {
      if (token) localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
      else localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage unavailability (SSR/Node tests)
  }
}

export function getStoredAuthToken(): string | null {
  if (authToken) return authToken;
  try {
    if (typeof localStorage !== 'undefined') {
      authToken = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
      return authToken;
    }
  } catch {
    return null;
  }
  return null;
}

export function onUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener);
  return () => unauthorizedListeners.delete(listener);
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
  baseUrl?: string;
  headers?: Record<string, string>;
  skipAuth?: boolean;
  timeoutMs?: number;
}

function defaultErrorForStatus(status: number): ServiceError {
  if (status === 401) {
    return {
      category: 'auth',
      code: 'UNAUTHORIZED',
      message: 'Tu sesión expiró o requiere iniciar sesión nuevamente.',
      retryable: false,
    };
  }
  if (status === 403) {
    return {
      category: 'auth',
      code: 'FORBIDDEN',
      message: 'No tienes permisos suficientes para realizar esta operación.',
      retryable: false,
    };
  }
  if (status === 404) {
    return {
      category: 'validation',
      code: 'NOT_FOUND',
      message: 'El recurso solicitado no existe.',
      retryable: false,
    };
  }
  if (status >= 500) {
    return {
      category: 'unavailable',
      code: 'SERVER_ERROR',
      message: 'El servicio de pronóstico no está disponible temporalmente.',
      retryable: true,
    };
  }
  return {
    category: 'unknown',
    code: 'HTTP_ERROR',
    message: 'El servicio respondió con un error inesperado.',
    retryable: true,
  };
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const {
    method = options.body !== undefined ? 'POST' : 'GET',
    body,
    signal,
    baseUrl = API_BASE_URL,
    headers = {},
    skipAuth = false,
    timeoutMs = 30_000,
  } = options;

  const requestHeaders: Record<string, string> = {
    Accept: 'application/json',
    ...headers,
  };
  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
  }
  if (!skipAuth) {
    const token = getStoredAuthToken();
    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`;
    }
  }

  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), timeoutMs);
  const combinedSignal = signal
    ? AbortSignal.any([signal, timeoutController.signal])
    : timeoutController.signal;

  let response: Response;
  try {
    response = await fetch(buildApiUrl(baseUrl, path), {
      method,
      headers: requestHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: combinedSignal,
    });
  } catch (error) {
    clearTimeout(timeoutId);
    if (signal?.aborted) throw error;
    throw new ProductServiceFailure({
      category: 'network',
      code: 'NETWORK_ERROR',
      message:
        'No pudimos conectar con el servicio ARGON. Verifica tu conexión y vuelve a intentarlo.',
      retryable: true,
    });
  } finally {
    clearTimeout(timeoutId);
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && !skipAuth) {
      setStoredAuthToken(null);
      unauthorizedListeners.forEach((listener) => listener());
    }
    const detail: ServiceError =
      payload && typeof payload.category === 'string' && typeof payload.message === 'string'
        ? (payload as ServiceError)
        : defaultErrorForStatus(response.status);
    throw new ProductServiceFailure(detail);
  }

  return payload as T;
}
