import { API_BASE_URL, IS_HTTP_BACKEND_ENABLED } from '../config/env.ts';
import { createMockProvider } from '../mocks/mock-provider.ts';
import { createArgonHttpProvider } from './argon-http-provider.ts';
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

export const usesHttpBackend = IS_HTTP_BACKEND_ENABLED;
export const usesWeatherDemoApi = IS_HTTP_BACKEND_ENABLED;

export const productService: ProductService = IS_HTTP_BACKEND_ENABLED
  ? createArgonHttpProvider(API_BASE_URL)
  : createMockProvider();
