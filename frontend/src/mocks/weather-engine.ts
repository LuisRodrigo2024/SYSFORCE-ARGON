import type {
  ForecastMetadata,
  ServiceStatus,
  WeatherCondition,
  WeatherVariable,
} from '../types/domain.ts';
import { localParts, sampleHour } from '../lib/time.ts';

const start = '2026-12-04T05:00:00.000Z';
const end = '2026-12-13T04:00:00.000Z';
export const demoServiceStatus: ServiceStatus = {
  state: 'available',
  isDemo: true,
  source: 'Escenario sintético ARGON; no es un pronóstico real',
  issuedAt: null,
  modelVersion: null,
  validFrom: start,
  validTo: end,
  timeZone: 'America/Lima',
  suggestedDate: '2026-12-05',
  samplingPolicy: 'previous-full-hour',
  geographicCoverage: 'unverified',
  availableTimes: Array.from(
    { length: (Date.parse(end) - Date.parse(start)) / 3_600_000 + 1 },
    (_, i) => new Date(Date.parse(start) + i * 3_600_000).toISOString(),
  ),
};

export function metadata(validAt: string): ForecastMetadata {
  return {
    isDemo: true,
    source: demoServiceStatus.source!,
    issuedAt: null,
    generatedAt: null,
    modelVersion: null,
    validAt,
    samplingPolicy: 'previous-full-hour',
    spatialReference: 'synthetic-grid',
  };
}
export { variableInfo } from '../config/weather.ts';

export function syntheticMissing(x: number, y: number, iso: string) {
  const { date } = localParts(iso);
  return date === '2026-12-08' || (date === '2026-12-06' && x > 0.6 && y > 0.75);
}

/** x west→east, y south→north in an abstract unit square, without geographic coordinates. */
export function sampleField(x: number, y: number, iso: string): WeatherCondition {
  const { date, time } = localParts(sampleHour(iso));
  const day = (Date.parse(date) - Date.parse('2026-12-04')) / 86_400_000;
  const hour = Number(time.slice(0, 2));
  const cycle = Math.sin(((hour - 8) / 24) * Math.PI * 2);
  const temperatureKelvin =
    273.15 +
    8 +
    6 * cycle -
    6 * y +
    1.8 * Math.cos(5 * x) +
    day * 0.25 +
    0.7 * Math.sin(12 * x + 7 * y);
  const humidityPct = Math.max(
    20,
    Math.min(100, 58 - 16 * cycle + 12 * y + 6 * Math.sin(5 * x + y) + day * 0.3),
  );
  const uMps = 2 + 1.8 * Math.sin((hour / 24) * Math.PI * 2) + 1.2 * x + day * 0.1;
  const vMps = 1.2 + 2 * y + Math.cos(x * 4 + hour * 0.2);
  return {
    temperatureC: temperatureKelvin - 273.15,
    humidityPct,
    uMps,
    vMps,
    windKmh: Math.hypot(uMps, vMps) * 3.6,
    windDirectionDegrees: ((Math.atan2(-uMps, -vMps) * 180) / Math.PI + 360) % 360,
  };
}
export function variableValue(condition: WeatherCondition, variable: WeatherVariable) {
  return {
    temperature: condition.temperatureC,
    humidity: condition.humidityPct,
    u: condition.uMps,
    v: condition.vMps,
    wind: condition.windKmh,
  }[variable];
}
