/**
 * Configuración centralizada de entorno para el cliente frontend.
 *
 * Prioridad de variables:
 *   1. VITE_API_BASE_URL (estándar)
 *   2. VITE_ARGON_API_URL / VITE_ARGON_DEMO_API_URL (compatibilidad retroactiva)
 */
const metaEnv: Record<string, string | undefined> =
  typeof import.meta !== 'undefined' && import.meta.env
    ? (import.meta.env as Record<string, string | undefined>)
    : {};

export function resolveApiBaseUrl(env: Record<string, string | undefined> = metaEnv): string {
  const candidate =
    env.VITE_API_BASE_URL ?? env.VITE_ARGON_API_URL ?? env.VITE_ARGON_DEMO_API_URL ?? '';
  return String(candidate).trim().replace(/\/+$/, '');
}

/**
 * Resuelve la URL final evitando duplicar el prefijo `/api` cuando `API_BASE_URL` es `/api`.
 */
export function buildApiUrl(baseUrl: string, path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const cleanBase = baseUrl.replace(/\/+$/, '');
  if (!cleanBase) return normalizedPath;
  if (cleanBase.endsWith('/api') && normalizedPath.startsWith('/api/')) {
    return `${cleanBase}${normalizedPath.slice(4)}`;
  }
  if (cleanBase.endsWith('/api') && normalizedPath === '/api') {
    return cleanBase;
  }
  return `${cleanBase}${normalizedPath}`;
}

export const API_BASE_URL = resolveApiBaseUrl();
export const IS_HTTP_BACKEND_ENABLED = Boolean(API_BASE_URL);
export const AUTH_TOKEN_STORAGE_KEY = 'argon_auth_token';
export const AUTH_USER_STORAGE_KEY = 'argon_auth_user';
