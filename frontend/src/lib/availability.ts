import type { ServiceStatus } from '../types/domain';
import { localParts } from './time';

export function forecastDateBounds(
  availability: Pick<ServiceStatus, 'state' | 'validFrom' | 'validTo'>,
) {
  if (availability.state !== 'available') return null;
  const from = localParts(availability.validFrom);
  const to = localParts(availability.validTo);
  if (!from.date || !to.date || from.date > to.date) return null;
  return { min: from.date, max: to.date };
}

export function hasForecastAvailability(availability: ServiceStatus) {
  const bounds = forecastDateBounds(availability);
  if (!bounds || !Array.isArray(availability.availableTimes)) return false;
  return availability.availableTimes.some((value) => {
    const part = localParts(value);
    return Boolean(
      part.date &&
      part.time &&
      part.date >= bounds.min &&
      part.date <= bounds.max &&
      (availability.validFrom === null ||
        Date.parse(value) >= Date.parse(availability.validFrom)) &&
      (availability.validTo === null || Date.parse(value) <= Date.parse(availability.validTo)),
    );
  });
}

export function availableTimesForDate(availability: ServiceStatus, date: string) {
  if (!hasForecastAvailability(availability) || !date) return [];
  return availability.availableTimes
    .map(localParts)
    .filter((part) => part.date === date && part.time)
    .map((part) => part.time);
}

export function unavailableServiceStatus(
  isDemo: boolean | null = null,
  previous?: Pick<ServiceStatus, 'source' | 'issuedAt' | 'modelVersion' | 'warnings'>,
): ServiceStatus {
  return {
    state: 'unavailable',
    source: previous?.source ?? null,
    issuedAt: previous?.issuedAt ?? null,
    validFrom: null,
    validTo: null,
    modelVersion: previous?.modelVersion ?? null,
    isDemo: isDemo ?? null,
    timeZone: 'America/Lima',
    suggestedDate: '',
    availableTimes: [],
    samplingPolicy: null,
    geographicCoverage: 'unverified',
    warnings: previous?.warnings ?? [],
  };
}
