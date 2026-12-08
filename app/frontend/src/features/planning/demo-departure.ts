import { addMinutes, localParts } from '../../lib/time';
import type { ServiceStatus } from '../../types/domain';

export function firstDemoDeparture(availability: ServiceStatus, durationMinutes: number) {
  const end = availability.validTo;
  if (!end) return null;
  const options = availability.availableTimes.filter(
    (hour) => addMinutes(hour, durationMinutes) <= end,
  );
  const now = new Date().toISOString();
  const hour = options.find((option) => option >= now) ?? options[0];
  return hour ? localParts(hour) : null;
}
