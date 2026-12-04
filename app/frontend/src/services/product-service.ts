import { createMockProvider } from '../mocks/mock-provider.ts';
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

// Provider boundary: replace only after agreeing transport and mapping with backend.
export const productService: ProductService = createMockProvider();
