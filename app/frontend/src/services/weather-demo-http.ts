import type { ProductService } from './product-service';
import { ProductServiceFailure } from './errors';
import type { LocalWeatherResponse, ServiceStatus, WeatherCondition } from '../types/domain';
import { isLimaDate, localParts } from '../lib/time';

type JsonRecord = Record<string, unknown>;

function asRecord(value: unknown): JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as JsonRecord)
    : {};
}

function nullableText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null;
}

function validTimestamp(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const match =
    /^(\d{4})-(\d{2})-(\d{2})T([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,9})?)?(?:Z|[+-](?:0\d|1\d|2[0-3]):[0-5]\d)$/.exec(
      value,
    );
  if (!match) return null;
  const [, year, month, day] = match;
  const monthNumber = Number(month);
  const yearNumber = Number(year);
  const leapYear = yearNumber % 4 === 0 && (yearNumber % 100 !== 0 || yearNumber % 400 === 0);
  const daysInMonth = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][
    monthNumber - 1
  ];
  if (Number(day) < 1 || Number(day) > daysInMonth) return null;
  const parts = localParts(value);
  return parts.date && parts.time ? value : null;
}

export function normalizeAvailability(value: unknown): ServiceStatus {
  const raw = asRecord(value);
  const state =
    raw.state === 'available' || raw.state === 'not_queried' || raw.state === 'unavailable'
      ? raw.state
      : 'unavailable';
  const validFrom = validTimestamp(raw.validFrom);
  const validTo = validTimestamp(raw.validTo);
  const hasOrderedRange =
    validFrom !== null && validTo !== null && Date.parse(validFrom) <= Date.parse(validTo);
  const safeTimes = Array.isArray(raw.availableTimes)
    ? raw.availableTimes.map(validTimestamp).filter((time): time is string => time !== null)
    : [];
  const availableTimes =
    state === 'available' && hasOrderedRange
      ? safeTimes.filter(
          (time) =>
            Date.parse(time) >= Date.parse(validFrom) && Date.parse(time) <= Date.parse(validTo),
        )
      : [];
  const isAvailable = state === 'available' && hasOrderedRange && availableTimes.length > 0;
  const suggestedDateCandidate = isLimaDate(raw.suggestedDate)
    ? raw.suggestedDate
    : availableTimes.length
      ? localParts(availableTimes[0]).date
      : '';
  const suggestedDate =
    isAvailable &&
    suggestedDateCandidate >= localParts(validFrom).date &&
    suggestedDateCandidate <= localParts(validTo).date
      ? suggestedDateCandidate
      : isAvailable
        ? localParts(availableTimes[0]).date
        : '';
  return {
    state: isAvailable ? 'available' : state === 'not_queried' ? 'not_queried' : 'unavailable',
    isDemo: typeof raw.isDemo === 'boolean' ? raw.isDemo : null,
    source: nullableText(raw.source),
    issuedAt: validTimestamp(raw.issuedAt),
    validFrom: hasOrderedRange ? validFrom : null,
    validTo: hasOrderedRange ? validTo : null,
    modelVersion: nullableText(raw.modelVersion),
    timeZone: nullableText(raw.timeZone) ?? 'America/Lima',
    suggestedDate,
    availableTimes,
    samplingPolicy: nullableText(raw.samplingPolicy),
    geographicCoverage: nullableText(raw.geographicCoverage),
    warnings: Array.isArray(raw.warnings)
      ? raw.warnings.filter((warning): warning is string => typeof warning === 'string')
      : [],
  };
}

function validCell(value: unknown): { row: number; column: number } | null {
  const cell = asRecord(value);
  return Number.isInteger(cell.row) && Number.isInteger(cell.column)
    ? { row: cell.row as number, column: cell.column as number }
    : null;
}

export function normalizeLocalWeather(value: unknown): LocalWeatherResponse {
  const raw = asRecord(value);
  const metadata = asRecord(raw.metadata);
  const rawCondition = asRecord(raw.condition);
  const numericKeys = [
    'temperatureC',
    'humidityPct',
    'windKmh',
    'uMps',
    'vMps',
    'windDirectionDegrees',
  ] as const;
  const completeCondition = numericKeys.every(
    (key) => typeof rawCondition[key] === 'number' && Number.isFinite(rawCondition[key]),
  );
  const condition: WeatherCondition | null = completeCondition
    ? {
        temperatureC: rawCondition.temperatureC as number,
        humidityPct: rawCondition.humidityPct as number,
        windKmh: rawCondition.windKmh as number,
        uMps: rawCondition.uMps as number,
        vMps: rawCondition.vMps as number,
        windDirectionDegrees: rawCondition.windDirectionDegrees as number,
      }
    : null;
  const validAt = validTimestamp(metadata.validAt) ?? validTimestamp(raw.estimatedAt);
  if (!validAt) {
    throw new ProductServiceFailure({
      category: 'unavailable',
      message: 'El backend devolvió una respuesta meteorológica sin hora válida.',
      retryable: false,
    });
  }
  const isDemo = raw.isDemo === true || metadata.isDemo === true;
  const dataState = raw.dataState === 'available' && condition ? 'available' : 'missing';
  return {
    isDemo,
    itineraryId: nullableText(raw.itineraryId) ?? '',
    stageId: nullableText(raw.stageId) ?? '',
    estimatedAt: validTimestamp(raw.estimatedAt) ?? validAt,
    dataState,
    reason:
      dataState === 'available'
        ? null
        : (nullableText(raw.reason) ??
          'El backend no proporcionó una lectura meteorológica completa.'),
    syntheticCell: validCell(raw.syntheticCell),
    condition: dataState === 'available' ? condition : null,
    metadata: {
      isDemo,
      source: nullableText(metadata.source) ?? 'Fuente no especificada',
      issuedAt: validTimestamp(metadata.issuedAt),
      generatedAt: validTimestamp(metadata.generatedAt),
      modelVersion: nullableText(metadata.modelVersion),
      validAt,
      samplingPolicy: nullableText(metadata.samplingPolicy) ?? 'No especificada',
      spatialReference: nullableText(metadata.spatialReference),
    },
  };
}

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
    if (path === 'disponibilidad') return normalizeAvailability(data) as T;
    if (path !== 'itinerarios' && typeof asRecord(data).isDemo !== 'boolean') {
      throw new ProductServiceFailure({
        category: 'unavailable',
        message: 'El backend no indicó si la respuesta es real o de demostración.',
        retryable: false,
      });
    }
    if (path === 'clima-puntual') return normalizeLocalWeather(data) as T;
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
