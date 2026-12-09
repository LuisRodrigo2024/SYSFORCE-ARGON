import { addMinutes, localParts } from '../../lib/time';
import type { ServiceStatus } from '../../types/domain';

export function firstDemoDeparture(availability: ServiceStatus, durationMinutes: number) {
  const end = availability.validTo;
  if (!end) return null;
  const options = availability.availableTimes.filter((hour) => {
    const finish = addMinutes(hour, durationMinutes);
    return Boolean(finish && finish <= end);
  });
  const now = new Date().toISOString();
  const hour = options.find((option) => option >= now) ?? options[0];
  return hour ? localParts(hour) : null;
}
