import type { AlternativeEvaluation } from '../../types/domain';
import { formatLimaDate } from '../../lib/format';

export const reviewInterval = 15_000;

export type PhotoFrame = { zoom: number; x: number; y: number };
export const centeredFrame: PhotoFrame = { zoom: 1, x: 0, y: 0 };

export function reviewWeather(trip: AlternativeEvaluation) {
  const stage = trip.stages.find(({ condition }) => condition !== null);
  if (!stage?.condition) return null;
  const baseline = stage.condition;
  const updated = {
    temperatureC: baseline.temperatureC - 6,
    humidityPct: Math.min(100, baseline.humidityPct + 25),
    windKmh: baseline.windKmh + 22,
  };
  const humidityChange = updated.humidityPct - baseline.humidityPct;
  return {
    stage: stage.name,
    time: formatLimaDate(stage.estimatedAt),
    changes: [
      `Temperatura: ${baseline.temperatureC.toFixed(1)} → ${updated.temperatureC.toFixed(1)} °C`,
      `Viento: ${baseline.windKmh.toFixed(1)} → ${updated.windKmh.toFixed(1)} km/h`,
      ...(humidityChange >= 20
        ? [`Humedad: ${baseline.humidityPct.toFixed(1)} → ${updated.humidityPct.toFixed(1)} %`]
        : []),
    ],
  };
}

function metric(value: number | null, unit: string) {
  return value === null ? 'Sin datos' : `${value.toFixed(1)} ${unit}`;
}

export async function createTripImage(
  trip: AlternativeEvaluation,
  photo: File | null,
  isDemo: boolean,
  frame: PhotoFrame = centeredFrame,
) {
  const canvas = document.createElement('canvas');
  const width = 1080;
  const margin = 64;
  const photoHeight = photo ? 480 : 0;
  canvas.width = width;
  canvas.height = 490 + photoHeight + 54 * trip.stages.length;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  ctx.fillStyle = '#0e2134';
  ctx.fillRect(0, 0, width, canvas.height);

  if (photo) {
    const url = URL.createObjectURL(photo);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const height = canvas.height;
      const scale = Math.max(width / image.width, height / image.height) * frame.zoom;
      const sw = width / scale;
      const sh = height / scale;
      ctx.drawImage(
        image,
        Math.max(0, image.width - sw) * ((1 - frame.x) / 2),
        Math.max(0, image.height - sh) * ((1 - frame.y) / 2),
        sw,
        sh,
        0,
        0,
        width,
        height,
      );
      const shade = ctx.createLinearGradient(0, 0, 0, height);
      shade.addColorStop(0, 'rgba(7, 19, 31, .83)');
      shade.addColorStop(190 / height, 'rgba(7, 19, 31, .78)');
      shade.addColorStop(320 / height, 'rgba(7, 19, 31, .08)');
      shade.addColorStop(540 / height, 'rgba(7, 19, 31, .08)');
      shade.addColorStop(680 / height, 'rgba(7, 19, 31, .84)');
      shade.addColorStop(1, 'rgba(7, 19, 31, .91)');
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, width, height);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  ctx.fillStyle = '#98e5cf';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText('ARGON · RUTA PLANIFICADA', margin, 62);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText(trip.itineraryName, margin, 132, width - 2 * margin);
  ctx.font = '28px system-ui, sans-serif';
  ctx.fillText(`Salida prevista · ${formatLimaDate(trip.departureAt)} · Perú`, margin, 181);

  const top = 245 + photoHeight;
  const metrics = [
    ['Temperatura mínima', metric(trip.summary.minTemperatureC, '°C')],
    ['Humedad media', metric(trip.summary.meanHumidityPct, '%')],
    ['Viento máx. muestreado', metric(trip.summary.maxWindKmh, 'km/h')],
  ];
  metrics.forEach(([label, value], index) => {
    const x = margin + index * 320;
    ctx.fillStyle = '#b7cbdc';
    ctx.font = '25px system-ui, sans-serif';
    ctx.fillText(label, x, top, 300);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 43px system-ui, sans-serif';
    ctx.fillText(value, x, top + 56, 300);
  });

  ctx.fillStyle = '#98e5cf';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText('RECORRIDO · ESQUEMA POR ETAPAS', margin, top + 114);
  if (trip.stages.length > 1) {
    ctx.strokeStyle = '#98e5cf';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(margin + 13, top + 153);
    ctx.lineTo(margin + 13, top + 153 + 54 * (trip.stages.length - 1));
    ctx.stroke();
  }
  trip.stages.forEach((stage, index) => {
    const y = top + 153 + 54 * index;
    ctx.fillStyle = '#98e5cf';
    ctx.beginPath();
    ctx.arc(margin + 13, y, 9, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '30px system-ui, sans-serif';
    ctx.fillText(
      `${index + 1}. ${stage.name} · ${stage.elapsedMinutes} min`,
      margin + 43,
      y + 10,
      900,
    );
  });
  ctx.fillStyle = '#b7cbdc';
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillText(
    isDemo
      ? 'Datos simulados de la evaluación · Horas en Perú'
      : 'Pronóstico de la evaluación · Horas en Perú',
    margin,
    canvas.height - 35,
  );
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Image unavailable'));
    }, 'image/png');
  });
}
