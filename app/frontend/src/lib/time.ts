const HOUR = 3_600_000;
const MAX_DATE_MS = 8.64e15;

function safeIso(milliseconds: number): string | null {
  if (!Number.isFinite(milliseconds) || Math.abs(milliseconds) > MAX_DATE_MS) return null;
  try {
    return new Date(milliseconds).toISOString();
  } catch {
    return null;
  }
}

export function localToIso(date: string, time: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  const expected = date + 'T' + time;
  const milliseconds = Date.parse(expected + ':00-05:00');
  const local = safeIso(milliseconds - 5 * HOUR);
  if (!local || local.slice(0, 16) !== expected) return null;
  return safeIso(milliseconds);
}

export function addMinutes(iso: string, minutes: number) {
  const milliseconds = Date.parse(iso);
  if (!Number.isFinite(milliseconds) || !Number.isFinite(minutes)) return '';
  return safeIso(milliseconds + minutes * 60_000) ?? '';
}

export function sampleHour(iso: string) {
  const milliseconds = Date.parse(iso);
  if (!Number.isFinite(milliseconds)) return '';
  return safeIso(Math.floor(milliseconds / HOUR) * HOUR) ?? '';
}

export function localParts(iso: string | null | undefined) {
  if (typeof iso !== 'string' || !iso.trim()) return { date: '', time: '' };
  const milliseconds = Date.parse(iso);
  if (!Number.isFinite(milliseconds)) return { date: '', time: '' };
  const localDate = new Date(milliseconds - 5 * HOUR);
  if (!Number.isFinite(localDate.getTime())) return { date: '', time: '' };
  try {
    const local = localDate.toISOString();
    return { date: local.slice(0, 10), time: local.slice(11, 16) };
  } catch {
    return { date: '', time: '' };
  }
}

export function isLimaDate(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    localToIso(value, '12:00') !== null
  );
}

export function timeMinutes(value: string) {
  const [h, m] = value.split(':').map(Number);
  return h * 60 + m;
}

export function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return (
    [hours ? hours + ' h' : '', rest ? rest + ' min' : ''].filter(Boolean).join(' ') || '0 min'
  );
}
