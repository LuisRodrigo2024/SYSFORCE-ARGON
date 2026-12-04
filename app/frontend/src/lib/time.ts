const HOUR = 3_600_000;
export function localToIso(date: string, time: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  const milliseconds = Date.parse(`${date}T${time}:00-05:00`);
  if (!Number.isFinite(milliseconds)) return null;
  if (new Date(milliseconds - 5 * HOUR).toISOString().slice(0, 16) !== `${date}T${time}`)
    return null;
  return new Date(milliseconds).toISOString();
}
export function addMinutes(iso: string, minutes: number) {
  return new Date(Date.parse(iso) + minutes * 60_000).toISOString();
}
export function sampleHour(iso: string) {
  return new Date(Math.floor(Date.parse(iso) / HOUR) * HOUR).toISOString();
}
export function localParts(iso: string) {
  const local = new Date(Date.parse(iso) - 5 * HOUR).toISOString();
  return { date: local.slice(0, 10), time: local.slice(11, 16) };
}
export function timeMinutes(value: string) {
  const [h, m] = value.split(':').map(Number);
  return h * 60 + m;
}
