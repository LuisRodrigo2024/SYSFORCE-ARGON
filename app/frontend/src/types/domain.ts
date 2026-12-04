/** Internal presentation models; not an agreed API contract. */
export type Coverage = 'pending' | 'verified' | 'outside';
export interface Stage {
  id: string;
  name: string;
  elapsedMinutes: number;
  coordinates: { latitude: number; longitude: number } | null;
}
export interface Itinerary {
  id: string;
  name: string;
  description: string;
  durationMinutes: number;
  kind: string;
  coverage: Coverage;
  source: string;
  isDemo: boolean;
  stages: Stage[];
  illustration: 'ridge' | 'valley';
}
export interface ForecastAvailability {
  state: 'not_queried' | 'available' | 'unavailable';
  source: string | null;
  issuedAt: string | null;
  validFrom: string | null;
  validTo: string | null;
  modelVersion: string | null;
  isDemo: boolean;
}
export interface ServiceError {
  category: 'network' | 'unavailable' | 'unknown';
  message: string;
  retryable: boolean;
}
