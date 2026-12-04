/** Internal presentation models; not an agreed API contract. */
export type Coverage = 'pending' | 'verified' | 'outside';
export interface Stage {
  id: string;
  name: string;
  elapsedMinutes: number;
  coordinates: { latitude: number; longitude: number } | null;
  elevationMeters: number | null;
  syntheticCell: { row: number; column: number };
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
  category: 'network' | 'unavailable' | 'unknown' | 'validation' | 'horizon' | 'coverage';
  message: string;
  retryable: boolean;
  code?: string;
  fieldErrors?: Record<string, string>;
}

export type Declaration = 'confirmed' | 'unavailable' | 'unknown';
export type WeatherVariable = 'temperature' | 'humidity' | 'u' | 'v' | 'wind';
export interface ServiceStatus extends ForecastAvailability {
  timeZone: 'America/Lima';
  suggestedDate: string;
  availableTimes: string[];
  samplingPolicy: 'previous-full-hour';
  geographicCoverage: 'unverified';
}
export interface WeatherPreferences {
  minTemperatureC: number | null;
  maxWindKmh: number | null;
}
export interface OperationalRestrictions {
  maxDurationMinutes: number | null;
  allowedHours: { start: string; end: string } | null;
}
export interface PlanningAlternative {
  id: string;
  itineraryId: string;
  date: string;
  time: string;
  resources: Declaration;
  access: Declaration;
}
export interface EvaluationRequest {
  alternatives: PlanningAlternative[];
  preferences: WeatherPreferences;
  restrictions: OperationalRestrictions;
  operatorNotes: string;
}
export interface PlanningDraft {
  alternatives: PlanningAlternative[];
  minTemperature: string;
  maxWind: string;
  maxDuration: string;
  allowedStart: string;
  allowedEnd: string;
  operatorNotes: string;
}
export interface ForecastMetadata {
  isDemo: boolean;
  source: string;
  issuedAt: string | null;
  generatedAt: string | null;
  modelVersion: string | null;
  validAt: string;
  samplingPolicy: 'previous-full-hour';
  spatialReference: 'synthetic-grid' | 'geographic-grid';
}
export interface WeatherCondition {
  temperatureC: number;
  humidityPct: number;
  windKmh: number;
  uMps: number;
  vMps: number;
  windDirectionDegrees: number;
}
export type PreferenceState = 'not_configured' | 'meets' | 'outside' | 'unavailable';
export interface LocalWeatherRequest {
  itineraryId: string;
  stageId: string;
  date: string;
  time: string;
}
export interface LocalWeatherResponse {
  isDemo: boolean;
  itineraryId: string;
  stageId: string;
  estimatedAt: string;
  dataState: 'available' | 'missing';
  reason: string | null;
  syntheticCell: { row: number; column: number };
  condition: WeatherCondition | null;
  metadata: ForecastMetadata;
}
export interface StageEvaluation extends LocalWeatherResponse {
  name: string;
  elapsedMinutes: number;
  preference: PreferenceState;
  preferenceReasons: string[];
}
export interface AlternativeEvaluation {
  id: string;
  itineraryId: string;
  itineraryName: string;
  departureAt: string;
  finishAt: string;
  durationMinutes: number;
  dataState: 'complete' | 'partial' | 'unavailable';
  stages: StageEvaluation[];
  summary: {
    minTemperatureC: number | null;
    maxWindKmh: number | null;
    meanHumidityPct: number | null;
    totalStages: number;
    evaluatedStages: number;
    missingStages: number;
    preference: PreferenceState;
    meetingStages: number;
  };
  operational: { state: 'compatible' | 'incompatible' | 'unknown'; reasons: string[] };
}
export interface EvaluationResponse {
  isDemo: boolean;
  id: string;
  request: EvaluationRequest;
  alternatives: AlternativeEvaluation[];
  metadata: ForecastMetadata;
}
export interface GridRequest {
  variable: WeatherVariable;
  date: string;
  time: string;
}
export interface WeatherGrid {
  kind: 'gfs' | 'argon';
  rows: number;
  columns: number;
  resolutionKm: number;
  rowZero: 'north' | 'south';
  columnZero: 'west';
  coordinates: null;
  values: (number | null)[][];
}
export interface GridResponse {
  isDemo: boolean;
  variable: WeatherVariable;
  unit: string;
  metadata: ForecastMetadata;
  scale: { min: number; max: number };
  grids: [WeatherGrid, WeatherGrid];
}
export interface ModelInformation {
  isDemo: boolean;
  modelVersion: string | null;
  metrics: { name: string; value: number; dataset: string; source: string }[] | null;
  officialNotices: 'not_consulted';
  explanation: string;
}
