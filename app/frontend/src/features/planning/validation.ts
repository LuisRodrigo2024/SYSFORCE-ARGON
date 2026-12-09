import type {
  EvaluationRequest,
  Itinerary,
  PlanningDraft,
  ServiceStatus,
} from '../../types/domain.ts';
import { addMinutes, localToIso, timeMinutes } from '../../lib/time.ts';

export function validateRequest(
  request: EvaluationRequest,
  catalog: Itinerary[],
  status: ServiceStatus,
) {
  const errors: Record<string, string> = {};
  const seen = new Set<string>();
  if (!request.alternatives.length) errors.alternatives = 'Agrega al menos una alternativa.';
  request.alternatives.forEach((a, index) => {
    const key = `alternative.${index}`;
    const itinerary = catalog.find((item) => item.id === a.itineraryId);
    const departure = localToIso(a.date, a.time);
    if (!itinerary) errors[`${key}.itineraryId`] = 'Selecciona un itinerario del catálogo.';
    if (!departure) errors[`${key}.departure`] = 'Indica una fecha y hora válidas en Perú.';
    if (
      !['confirmed', 'unavailable', 'unknown'].includes(a.resources) ||
      !['confirmed', 'unavailable', 'unknown'].includes(a.access)
    )
      errors[`${key}.declaration`] = 'Revisa las declaraciones de recursos y acceso.';
    if (itinerary && departure) {
      if (itinerary.coverage === 'outside')
        errors[`${key}.coverage`] = 'Itinerario fuera de cobertura; no se extrapolan datos.';
      if (
        itinerary.stages.length === 0 ||
        itinerary.stages.some(
          (stage) =>
            !Number.isFinite(stage.elapsedMinutes) || (!stage.syntheticCell && !stage.coordinates),
        )
      )
        errors[`${key}.coverage`] =
          'El itinerario no dispone de etapas suficientes para la demostración.';
      const finish = addMinutes(departure, itinerary.durationMinutes);
      if (
        !status.validFrom ||
        !status.validTo ||
        departure < status.validFrom ||
        finish > status.validTo
      )
        errors[`${key}.horizon`] =
          'La salida y el recorrido completo deben estar dentro del horizonte de demostración.';
    }
    const fingerprint = `${a.itineraryId}|${departure}`;
    if (seen.has(fingerprint))
      errors[`${key}.duplicate`] = 'Alternativa duplicada: cambia itinerario, fecha u hora.';
    seen.add(fingerprint);
    if (request.alternatives.some((other, i) => i !== index && other.id === a.id))
      errors[`${key}.id`] = 'Cada alternativa debe tener un identificador distinto.';
  });
  const { minTemperatureC, maxWindKmh } = request.preferences;
  if (
    minTemperatureC !== null &&
    (!Number.isFinite(minTemperatureC) || minTemperatureC < -100 || minTemperatureC > 60)
  )
    errors.minTemperature = 'Indica una temperatura entre −100 y 60 °C, o deja el campo vacío.';
  if (maxWindKmh !== null && (!Number.isFinite(maxWindKmh) || maxWindKmh < 0 || maxWindKmh > 500))
    errors.maxWind = 'Indica un viento entre 0 y 500 km/h, o deja el campo vacío.';
  const { maxDurationMinutes, allowedHours } = request.restrictions;
  if (
    maxDurationMinutes !== null &&
    (!Number.isFinite(maxDurationMinutes) || maxDurationMinutes <= 0)
  )
    errors.maxDuration = 'La duración máxima debe ser mayor que cero.';
  if (
    allowedHours &&
    (!localToIso('2026-12-05', allowedHours.start) ||
      !localToIso('2026-12-05', allowedHours.end) ||
      timeMinutes(allowedHours.start) >= timeMinutes(allowedHours.end))
  )
    errors.allowedHours = 'Completa una ventana de inicio a fin dentro del mismo día.';
  return errors;
}

export function requestFromDraft(draft: PlanningDraft): EvaluationRequest {
  const numberOrNull = (value: string) => (value.trim() === '' ? null : Number(value));
  return {
    alternatives: structuredClone(draft.alternatives),
    preferences: {
      minTemperatureC: numberOrNull(draft.minTemperature),
      maxWindKmh: numberOrNull(draft.maxWind),
    },
    restrictions: {
      maxDurationMinutes: draft.maxDuration.trim() === '' ? null : Number(draft.maxDuration) * 60,
      allowedHours:
        draft.allowedStart || draft.allowedEnd
          ? { start: draft.allowedStart, end: draft.allowedEnd }
          : null,
    },
    operatorNotes: draft.operatorNotes,
  };
}
