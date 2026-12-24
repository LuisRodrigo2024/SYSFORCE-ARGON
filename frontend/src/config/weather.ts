import type { WeatherVariable } from '../types/domain';
export const variableInfo: Record<
  WeatherVariable,
  { label: string; unit: string; min: number; max: number }
> = {
  temperature: { label: 'Temperatura', unit: '°C', min: -8, max: 22 },
  humidity: { label: 'Humedad relativa', unit: '%', min: 20, max: 100 },
  u: { label: 'Componente U', unit: 'm/s', min: -5, max: 8 },
  v: { label: 'Componente V', unit: 'm/s', min: -5, max: 8 },
  wind: { label: 'Velocidad del viento', unit: 'km/h', min: 0, max: 35 },
};
export const preferenceLabels = {
  not_configured: 'No aplica · Sin preferencias',
  meets: 'Cumple preferencias',
  outside: 'Fuera de preferencias',
  unavailable: 'Información insuficiente',
};
export const operationalLabels = {
  compatible: 'Compatible con lo declarado',
  incompatible: 'Restricciones incompatibles',
  unknown: 'Restricciones por confirmar',
};
export const dataLabels = {
  complete: 'Datos completos',
  partial: 'Datos parciales',
  unavailable: 'Sin información',
};
