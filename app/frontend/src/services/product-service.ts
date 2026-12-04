import { demoAvailability, demoCatalog } from '../mocks/catalog';
import type { ForecastAvailability, Itinerary } from '../types/domain';

export interface ProductService {
  /** OP01: catalog, including unverified coverage and provenance. */
  getItineraries(signal?: AbortSignal): Promise<Itinerary[]>;
  /** OP05: absence of a query is distinct from a service failure. */
  getAvailability(signal?: AbortSignal): Promise<ForecastAvailability>;
}

const mockProvider: ProductService = {
  async getItineraries(signal) {
    signal?.throwIfAborted();
    return structuredClone(demoCatalog);
  },
  async getAvailability(signal) {
    signal?.throwIfAborted();
    return structuredClone(demoAvailability);
  },
};

// Replace the provider here once the team agrees the API and mapping policy.
export const productService: ProductService = mockProvider;
