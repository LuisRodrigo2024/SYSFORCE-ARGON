/** Modelos de dominio, autenticación y contratos compartidos con el backend ARGON. */
export type Coverage = 'pending' | 'verified' | 'outside';
export type UserRole = 'admin' | 'operator';

export interface AuthUser {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

export interface AuthTokenResponse {
  accessToken: string;
  tokenType: 'bearer';
  expiresIn: number;
  user: AuthUser;
}

export interface ForecastRunSummary {
  id: number;
  versionModelo: string;
  weightsSha256: string;
  gfsIssuedAt: string;
  generatedAt: string;
  issuedSource: string;
  engine: string;
  hoursCount: number;
}

export interface ForecastRunPublishResponse {
  status: string;
  corridaId: number;
  horas: number;
  desde: string;
  hasta: string;
  gfsEmitidoEnUtc: string;
  fuenteEmision: string;
  versionModelo: string;
  motor: string;
}

export interface StageCell {
  row: number;
  column: number;
  latitude: number;
  longitude: number;
  distanceKm: number;
  elevationMeters: number;
}

export interface Stage {
  id: string;
  name: string;
  elapsedMinutes: number;
  coordinates: { latitude: number; longitude: number } | null;
  elevationMeters: number | null;
  syntheticCell: { row: number; column: number } | null;
  cell?: StageCell | null;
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
  routeVerified?: boolean;
}

export interface ForecastAvailability {
  state: 'not_queried' | 'available' | 'unavailable';
  source: string | null;
  issuedAt: string | null;
  validFrom: string | null;
  validTo: string | null;
  modelVersion: string | null;
  isDemo: boolean | null;
}

export interface ServiceError {
  category: 'network' | 'unavailable' | 'unknown' | 'validation' | 'horizon' | 'coverage' | 'auth';
  message: string;
  retryable: boolean;
  code?: string;
  fieldErrors?: Record<string, string>;
}

export type Declaration = 'confirmed' | 'unavailable' | 'unknown';
export type WeatherVariable = 'temperature' | 'humidity' | 'u' | 'v' | 'wind';

export interface ServiceStatus extends ForecastAvailability {
  timeZone: string;
  suggestedDate: string;
  availableTimes: string[];
  samplingPolicy: string | null;
  geographicCoverage: string | null;
  issuedAgeHours?: number | null;
  warnings?: string[];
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
  samplingPolicy: string;
  spatialReference: string | null;
  issuedAgeHours?: number | null;
  warnings?: string[];
}

export interface WeatherCondition {
  temperatureC: number;
  humidityPct: number;
  windKmh: number;
  uMps: number;
  vMps: number;
  windDirectionDegrees: number;
  windMps?: number;
}

export interface WeatherAlert {
  code: string;
  label: string;
  note: string;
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
  syntheticCell: { row: number; column: number } | null;
  cell?: StageCell | null;
  condition: WeatherCondition | null;
  alerts?: WeatherAlert[];
  windChillIndexC?: number | null;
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
    alertCount?: number;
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

export interface WeatherGridCoordinates {
  latitudes: number[];
  longitudes: number[];
  crs: string;
}

export interface WeatherGrid {
  kind: 'gfs' | 'argon';
  rows: number;
  columns: number;
  resolutionKm: number;
  rowZero: 'north' | 'south';
  columnZero: 'west';
  coordinates: WeatherGridCoordinates | null;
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
  weightsSha256?: string | null;
  metrics: { name: string; value: number; dataset: string; source: string }[] | null;
  officialNotices: 'not_consulted';
  explanation: string;
}
