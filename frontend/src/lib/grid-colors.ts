export function gridColor(value: number | null, min: number, max: number) {
  if (value === null) return '#d8d7d1';
  const t = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const a = t < 0.5 ? [33, 91, 112] : [155, 204, 201];
  const b = t < 0.5 ? [155, 204, 201] : [222, 175, 93];
  const f = t < 0.5 ? t * 2 : (t - 0.5) * 2;
  return `rgb(${a.map((n, i) => Math.round(n + (b[i] - n) * f)).join(',')})`;
}
