import type {
  AlternativeEvaluation,
  EvaluationRequest,
  GridResponse,
  LocalWeatherResponse,
  PreferenceState,
  StageEvaluation,
} from '../types/domain.ts';
import type { ProductService } from '../services/product-service.ts';
import { ProductServiceFailure } from '../services/errors.ts';
import { addMinutes, localParts, localToIso, sampleHour, timeMinutes } from '../lib/time.ts';
import { validateRequest } from '../features/planning/validation.ts';
import { demoCatalog } from './catalog.ts';
import {
  demoServiceStatus,
  metadata,
  sampleField,
  syntheticMissing,
  variableInfo,
  variableValue,
} from './weather-engine.ts';

function fail(
  category: 'validation' | 'horizon' | 'coverage',
  message: string,
  fieldErrors?: Record<string, string>,
): never {
  throw new ProductServiceFailure({
    category,
    code: category.toUpperCase(),
    message,
    retryable: false,
    fieldErrors,
  });
}
function checkTime(date: string, time: string) {
  const iso = localToIso(date, time);
  if (!iso) return fail('validation', 'Fecha u hora inválida. Usa la hora de Perú.');
  const validFrom = demoServiceStatus.validFrom;
  const validTo = demoServiceStatus.validTo;
  if (!validFrom || !validTo || iso < validFrom || iso > validTo)
    return fail(
      'horizon',
      'Consulta fuera del horizonte de demostración: 4–12 de diciembre de 2026.',
    );
  return iso;
}
function localWeather(
  itineraryId: string,
  stageId: string,
  estimatedAt: string,
): LocalWeatherResponse {
  const itinerary = demoCatalog.find((item) => item.id === itineraryId);
  const stage = itinerary?.stages.find((item) => item.id === stageId);
  if (!itinerary || !stage) return fail('validation', 'El itinerario o la etapa no existe.');
  if (itinerary.coverage === 'outside')
    return fail('coverage', 'No se extrapolan datos fuera de cobertura.');
  if (!stage.syntheticCell)
    return fail('coverage', 'La etapa no tiene una celda de demostración asociada.');
  const validAt = sampleHour(estimatedAt);
  const { row, column } = stage.syntheticCell;
  const x = column / 34,
    y = row / 69;
  const missing = syntheticMissing(x, y, validAt);
  return {
    isDemo: true,
    itineraryId,
    stageId,
    estimatedAt,
    syntheticCell: { row, column },
    dataState: missing ? 'missing' : 'available',
    reason: missing ? 'Muestra ausente en el escenario sintético; no se interpola.' : null,
    condition: missing ? null : sampleField(x, y, validAt),
    metadata: metadata(validAt),
  };
}

function evaluateAlternative(
  request: EvaluationRequest,
  alternativeIndex: number,
): AlternativeEvaluation {
  const alternative = request.alternatives[alternativeIndex];
  const itinerary = demoCatalog.find((item) => item.id === alternative.itineraryId)!;
  const departureAt = localToIso(alternative.date, alternative.time)!;
  const finishAt = addMinutes(departureAt, itinerary.durationMinutes);
  const preferencesConfigured =
    request.preferences.minTemperatureC !== null || request.preferences.maxWindKmh !== null;
  const stages: StageEvaluation[] = itinerary.stages.map((stage) => {
    const weather = localWeather(
      itinerary.id,
      stage.id,
      addMinutes(departureAt, stage.elapsedMinutes),
    );
    const reasons: string[] = [];
    if (
      weather.condition &&
      request.preferences.minTemperatureC !== null &&
      weather.condition.temperatureC < request.preferences.minTemperatureC
    )
      reasons.push('Temperatura inferior a la preferencia.');
    if (
      weather.condition &&
      request.preferences.maxWindKmh !== null &&
      weather.condition.windKmh > request.preferences.maxWindKmh
    )
      reasons.push('Viento superior a la preferencia.');
    const preference: PreferenceState = !preferencesConfigured
      ? 'not_configured'
      : !weather.condition
        ? 'unavailable'
        : reasons.length
          ? 'outside'
          : 'meets';
    return {
      ...weather,
      name: stage.name,
      elapsedMinutes: stage.elapsedMinutes,
      preference,
      preferenceReasons: reasons,
    };
  });
  const valid = stages.flatMap((stage) => (stage.condition ? [stage.condition] : []));
  const missing = stages.length - valid.length;
  const dataState = missing === 0 ? 'complete' : valid.length ? 'partial' : 'unavailable';
  const reasons: string[] = [];
  if (
    request.restrictions.maxDurationMinutes !== null &&
    itinerary.durationMinutes > request.restrictions.maxDurationMinutes
  )
    reasons.push('El recorrido supera la duración máxima declarada.');
  if (alternative.resources === 'unavailable') reasons.push('Recursos declarados no disponibles.');
  if (alternative.access === 'unavailable')
    reasons.push('Acceso declarado no disponible por el operador; no es un cierre oficial.');
  if (request.restrictions.allowedHours) {
    const { start, end } = request.restrictions.allowedHours;
    const first = localParts(departureAt),
      last = localParts(finishAt);
    if (
      first.date !== last.date ||
      timeMinutes(first.time) < timeMinutes(start) ||
      timeMinutes(last.time) > timeMinutes(end)
    )
      reasons.push('El recorrido no cabe en la ventana horaria declarada.');
  }
  const incompatible = reasons.length > 0;
  if (alternative.resources === 'unknown') reasons.push('Disponibilidad de recursos desconocida.');
  if (alternative.access === 'unknown') reasons.push('Estado de acceso desconocido.');
  return {
    id: alternative.id,
    itineraryId: itinerary.id,
    itineraryName: itinerary.name,
    departureAt,
    finishAt,
    durationMinutes: itinerary.durationMinutes,
    dataState,
    stages,
    summary: {
      minTemperatureC: valid.length ? Math.min(...valid.map((value) => value.temperatureC)) : null,
      maxWindKmh: valid.length ? Math.max(...valid.map((value) => value.windKmh)) : null,
      meanHumidityPct: valid.length
        ? valid.reduce((sum, value) => sum + value.humidityPct, 0) / valid.length
        : null,
      totalStages: stages.length,
      evaluatedStages: valid.length,
      missingStages: missing,
      preference: !preferencesConfigured
        ? 'not_configured'
        : valid.length === 0
          ? 'unavailable'
          : stages.some((stage) => stage.preference === 'outside')
            ? 'outside'
            : missing
              ? 'unavailable'
              : 'meets',
      meetingStages: stages.filter((stage) => stage.preference === 'meets').length,
    },
    operational: {
      state: incompatible
        ? 'incompatible'
        : alternative.resources === 'unknown' || alternative.access === 'unknown'
          ? 'unknown'
          : 'compatible',
      reasons: reasons.length
        ? reasons
        : ['Cumple las restricciones declaradas; no equivale a una autorización oficial.'],
    },
  };
}

async function wait(signal: AbortSignal | undefined, delay: number) {
  signal?.throwIfAborted();
  if (!delay) return;
  await new Promise<void>((resolve, reject) => {
    const abort = () => {
      clearTimeout(timer);
      reject(new DOMException('Consulta cancelada', 'AbortError'));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', abort);
      resolve();
    }, delay);
    signal?.addEventListener('abort', abort, { once: true });
  });
}

/** Fresh instance isolates recoverable failure scenarios between sessions/tests. */
export function createMockProvider(delay = 160): ProductService {
  const recovered = new Set<string>();
  return {
    async getItineraries(signal) {
      await wait(signal, delay);
      return structuredClone(demoCatalog);
    },
    async getAvailability(signal) {
      await wait(signal, delay);
      return structuredClone(demoServiceStatus);
    },
    async getLocalWeather(request, signal) {
      await wait(signal, delay);
      return localWeather(
        request.itineraryId,
        request.stageId,
        checkTime(request.date, request.time),
      );
    },
    async evaluate(request, signal) {
      const snapshot = structuredClone(request);
      await wait(signal, delay * 2);
      const errors = validateRequest(snapshot, demoCatalog, demoServiceStatus);
      if (Object.keys(errors).length)
        return fail('validation', 'Revisa la configuración antes de evaluar.', errors);
      if (snapshot.alternatives.some((a) => a.date === '2026-12-07')) {
        const key = JSON.stringify(snapshot);
        if (!recovered.has(key)) {
          recovered.add(key);
          throw new ProductServiceFailure({
            category: 'unavailable',
            code: 'DEMO_RECOVERABLE',
            message:
              'El servicio de demostración tuvo una interrupción temporal. Tus entradas se conservan; vuelve a intentarlo.',
            retryable: true,
          });
        }
      }
      const alternatives = snapshot.alternatives.map((_, index) =>
        evaluateAlternative(snapshot, index),
      );
      return {
        isDemo: true,
        id: `demo-${snapshot.alternatives.map((a) => a.id + '-' + a.date + '-' + a.time).join('_')}`,
        request: snapshot,
        alternatives,
        metadata: metadata(sampleHour(alternatives[0].departureAt)),
      };
    },
    async getGrids(request, signal) {
      await wait(signal, delay);
      const validAt = sampleHour(checkTime(request.date, request.time));
      const info = variableInfo[request.variable];
      if (!info) return fail('validation', 'Variable meteorológica no disponible.');
      const grids: GridResponse['grids'] = [
        {
          kind: 'gfs',
          rows: 17,
          columns: 13,
          resolutionKm: 27,
          rowZero: 'north',
          columnZero: 'west',
          coordinates: null,
          values: [],
        },
        {
          kind: 'argon',
          rows: 70,
          columns: 35,
          resolutionKm: 3,
          rowZero: 'south',
          columnZero: 'west',
          coordinates: null,
          values: [],
        },
      ];
      for (const grid of grids) {
        grid.values = Array.from({ length: grid.rows }, (_, row) =>
          Array.from({ length: grid.columns }, (_, column) => {
            const x = column / (grid.columns - 1),
              y = grid.rowZero === 'south' ? row / (grid.rows - 1) : 1 - row / (grid.rows - 1);
            if (syntheticMissing(x, y, validAt)) return null;
            if (grid.kind === 'argon')
              return variableValue(sampleField(x, y, validAt), request.variable);
            const samples = [-0.33, 0, 0.33].flatMap((dx) =>
              [-0.33, 0, 0.33].map((dy) =>
                variableValue(
                  sampleField(
                    Math.max(0, Math.min(1, x + dx / 12)),
                    Math.max(0, Math.min(1, y + dy / 16)),
                    validAt,
                  ),
                  request.variable,
                ),
              ),
            );
            return samples.reduce((sum, value) => sum + value, 0) / samples.length;
          }),
        );
      }
      return {
        isDemo: true,
        variable: request.variable,
        unit: info.unit,
        metadata: metadata(validAt),
        scale: { min: info.min, max: info.max },
        grids,
      };
    },
    async getModelInformation(signal) {
      await wait(signal, delay);
      return {
        isDemo: true,
        modelVersion: null,
        metrics: null,
        officialNotices: 'not_consulted',
        explanation:
          'Grillas relacionadas de un campo matemático sintético. No son salidas del modelo real ni una demostración de precisión.',
      };
    },
  };
}
