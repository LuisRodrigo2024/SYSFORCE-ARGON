import type { ProductService } from './product-service';
import { ProductServiceFailure } from './errors';

export function createWeatherDemoHttp(base: string): ProductService {
  const root = base.replace(/\/+$/, '');

  async function call<T>(path: string, signal?: AbortSignal, body?: unknown): Promise<T> {
    let response: Response;
    try {
      response = await fetch(`${root}/api/${path}`, {
        signal,
        ...(body === undefined
          ? {}
          : {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(body),
            }),
      });
    } catch (error) {
      if (signal?.aborted) throw error;
      throw new ProductServiceFailure({
        category: 'network',
        message: 'No pudimos conectar con el backend meteorológico de prueba.',
        retryable: true,
      });
    }
    const data = await response.json().catch(() => null);
    if (!response.ok || !data) {
      throw new ProductServiceFailure(
        data && typeof data.category === 'string' && typeof data.message === 'string'
          ? data
          : {
              category: 'unavailable',
              message: 'El backend meteorológico de prueba no está disponible.',
              retryable: true,
            },
      );
    }
    if (
      path !== 'itinerarios' &&
      !(path === 'disponibilidad' && data.state === 'unavailable') &&
      data.isDemo !== true
    ) {
      throw new ProductServiceFailure({
        category: 'unavailable',
        message: 'El backend no confirmó que los datos sean de demostración.',
        retryable: false,
      });
    }
    return data as T;
  }

  return {
    getItineraries: (signal) => call('itinerarios', signal),
    getAvailability: (signal) => call('disponibilidad', signal),
    getLocalWeather: (request, signal) => call('clima-puntual', signal, request),
    evaluate: (request, signal) => call('evaluaciones', signal, request),
    getGrids: (request, signal) => call(`grillas?${new URLSearchParams({ ...request })}`, signal),
    getModelInformation: (signal) => call('modelo', signal),
  };
}
