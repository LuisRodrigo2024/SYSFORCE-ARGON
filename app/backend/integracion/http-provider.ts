/**
 * Proveedor HTTP de ARGON para el frontend (copiar a app/frontend/src/services/http-provider.ts).
 *
 * Uso en app/frontend/src/services/product-service.ts:
 *
 *   import { createHttpProvider } from './http-provider.ts';
 *   const apiUrl = import.meta.env.VITE_ARGON_API_URL;
 *   export const productService: ProductService = apiUrl ? createHttpProvider(apiUrl) : createMockProvider();
 *
 * Y en Vercel: Settings → Environment Variables → VITE_ARGON_API_URL = https://<backend>.onrender.com
 *
 * El backend responde con los mismos nombres de campo que domain.ts y agrega campos opcionales
 * (alerts, windChillIndexC, cell, warnings, issuedAgeHours…). Los errores ya vienen con la forma
 * de ServiceError: {category, code, message, retryable, fieldErrors?}.
 */
import type { ProductService } from './product-service.ts';
import { ProductServiceFailure } from './errors.ts';
import type { ServiceError } from '../types/domain.ts';

export function createHttpProvider(baseUrl: string): ProductService {
  const root = baseUrl.replace(/\/+$/, '');

  async function call<T>(path: string, init: RequestInit = {}, signal?: AbortSignal): Promise<T> {
    let response: Response;
    try {
      response = await fetch(`${root}${path}`, {
        ...init,
        signal,
        headers: { Accept: 'application/json', ...(init.body ? { 'Content-Type': 'application/json' } : {}) },
      });
    } catch (error) {
      if (signal?.aborted) throw error; // cancelación: no es un error de negocio
      throw new ProductServiceFailure({
        category: 'network',
        message: 'No pudimos conectar con el servicio de pronóstico. Revisa tu conexión y vuelve a intentarlo.',
        retryable: true,
      });
    }
    const body = await response.json().catch(() => null);
    if (!response.ok) {
      const detail: ServiceError =
        body && typeof body.category === 'string' && typeof body.message === 'string'
          ? body
          : { category: 'unknown', message: 'El servicio respondió con un error inesperado.', retryable: true };
      throw new ProductServiceFailure(detail);
    }
    return body as T;
  }

  return {
    getItineraries: (signal) => call('/api/itinerarios', {}, signal),
    getAvailability: (signal) => call('/api/disponibilidad', {}, signal),
    getLocalWeather: (request, signal) =>
      call('/api/clima-puntual', { method: 'POST', body: JSON.stringify(request) }, signal),
    evaluate: (request, signal) =>
      call('/api/evaluaciones', { method: 'POST', body: JSON.stringify(request) }, signal),
    getGrids: (request, signal) =>
      call(`/api/grillas?${new URLSearchParams({ ...request })}`, {}, signal),
    getModelInformation: (signal) => call('/api/modelo', {}, signal),
  };
}
