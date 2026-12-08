import { createMockProvider } from '../mocks/mock-provider.ts';
import { createWeatherDemoHttp } from './weather-demo-http.ts';
import type {
  EvaluationRequest,
  EvaluationResponse,
  GridRequest,
  GridResponse,
  Itinerary,
  LocalWeatherRequest,
  LocalWeatherResponse,
  ModelInformation,
  ServiceStatus,
} from '../types/domain.ts';

export interface ProductService {
  getItineraries(signal?: AbortSignal): Promise<Itinerary[]>;
  getAvailability(signal?: AbortSignal): Promise<ServiceStatus>;
  getLocalWeather(
    request: LocalWeatherRequest,
    signal?: AbortSignal,
  ): Promise<LocalWeatherResponse>;
  evaluate(request: EvaluationRequest, signal?: AbortSignal): Promise<EvaluationResponse>;
  getGrids(request: GridRequest, signal?: AbortSignal): Promise<GridResponse>;
  getModelInformation(signal?: AbortSignal): Promise<ModelInformation>;
}

const demoApiUrl = String(import.meta.env.VITE_ARGON_DEMO_API_URL ?? '').trim();
export const usesWeatherDemoApi = Boolean(demoApiUrl);
export const productService: ProductService = demoApiUrl
  ? createWeatherDemoHttp(demoApiUrl)
  : createMockProvider();
