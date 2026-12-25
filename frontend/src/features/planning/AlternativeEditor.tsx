import { Route, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { Field } from '../../components/ui/Operational';
import { Button } from '../../components/ui/primitives';
import { TimeField } from '../../components/ui/TimeField';
import { formatDuration, formatLimaDate } from '../../lib/format';
import { addMinutes, localToIso } from '../../lib/time';
import type { Declaration, Itinerary, PlanningAlternative } from '../../types/domain';

export function DeclarationOptions() {
  return (
    <>
      <option value="" disabled>
        Selecciona un itinerario
      </option>
      <option value="unknown">Desconocido / por confirmar</option>
      <option value="confirmed">Disponibilidad confirmada por operador</option>
      <option value="unavailable">No disponible, según operador</option>
    </>
  );
}

export function AlternativeEditor({
  alternative,
  index,
  canDelete,
  catalog,
  dateBounds,
  errors,
  reducedMotion,
  isDemo,
  onSelectItinerary,
  onUpdate,
  onRemove,
}: {
  alternative: PlanningAlternative;
  index: number;
  canDelete: boolean;
  catalog: Itinerary[];
  dateBounds: { min: string; max: string } | null;
  errors: [string, string][];
  reducedMotion: boolean | null;
  isDemo: boolean;
  onSelectItinerary: (itineraryId: string) => void;
  onUpdate: (changes: Partial<PlanningAlternative>) => void;
  onRemove: () => void;
}) {
  const itinerary = catalog.find((item) => item.id === alternative.itineraryId);
  const departure = localToIso(alternative.date, alternative.time);
  const invalid = (keys: string[]) =>
    errors.some(([key]) => keys.some((suffix) => key.endsWith(`.${suffix}`))) || undefined;
  const routeInvalid = invalid(['itineraryId', 'coverage']);
  const departureInvalid = invalid(['departure', 'horizon', 'duplicate']);
  const declarationInvalid = invalid(['declaration']);
  const errorId = `errors-${alternative.id}`;

  return (
    <motion.section
      layout={reducedMotion ? false : 'position'}
      initial={reducedMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: 'easeOut' }}
      className="alternative-editor"
      aria-label={`Alternativa ${index + 1}`}
    >
      <div className="alternative-top">
        <h3>
          <span className="alternative-letter">{String.fromCharCode(65 + index)}</span>
          Alternativa {index + 1}
        </h3>
        <Button
          onClick={onRemove}
          disabled={!canDelete}
          aria-label={`Eliminar alternativa ${index + 1}`}
        >
          <Trash2 size={15} aria-hidden="true" />
          Eliminar
        </Button>
      </div>
      <div className="alternative-form">
        <Field label="Itinerario" htmlFor={`route-${alternative.id}`}>
          <select
            id={`route-${alternative.id}`}
            aria-invalid={routeInvalid}
            aria-describedby={routeInvalid ? errorId : undefined}
            value={alternative.itineraryId}
            onChange={(event) => onSelectItinerary(event.target.value)}
          >
            <option value="">Selecciona un itinerario</option>
            {catalog.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Fecha de salida" htmlFor={`date-${alternative.id}`}>
          <input
            id={`date-${alternative.id}`}
            aria-invalid={departureInvalid}
            aria-describedby={departureInvalid ? errorId : undefined}
            type="date"
            disabled={!itinerary}
            min={dateBounds?.min}
            max={dateBounds?.max}
            value={alternative.date}
            onChange={(event) => onUpdate({ date: event.target.value })}
          />
        </Field>
        <TimeField
          id={`time-${alternative.id}`}
          label="Hora de salida · Perú"
          value={alternative.time}
          disabled={!itinerary}
          invalid={departureInvalid}
          describedBy={departureInvalid ? errorId : undefined}
          onChange={(time) => onUpdate({ time })}
        />
      </div>
      <div className="alternative-info">
        <span>
          <Route size={14} aria-hidden="true" />
          {itinerary
            ? `${formatDuration(itinerary.durationMinutes)} estimadas`
            : 'Duración no disponible'}
        </span>
        <span>
          Fin:{' '}
          {departure && itinerary
            ? formatLimaDate(addMinutes(departure, itinerary.durationMinutes))
            : 'Por configurar'}
        </span>
        {itinerary && (
          <span>
            {itinerary.coverage === 'verified'
              ? 'Cobertura verificada'
              : isDemo
                ? 'Cobertura por verificar · Ejemplo de referencia'
                : 'Cobertura pendiente de static.npz'}
          </span>
        )}
      </div>
      <div className="field-pair">
        <Field
          label="Recursos declarados"
          htmlFor={`resources-${alternative.id}`}
          hint="Guía, equipo o transporte para esta salida."
        >
          <select
            id={`resources-${alternative.id}`}
            aria-invalid={declarationInvalid}
            aria-describedby={declarationInvalid ? errorId : undefined}
            disabled={!itinerary}
            value={itinerary ? alternative.resources : ''}
            onChange={(event) => onUpdate({ resources: event.target.value as Declaration })}
          >
            <DeclarationOptions />
          </select>
        </Field>
        <Field
          label="Acceso declarado"
          htmlFor={`access-${alternative.id}`}
          hint="Permiso de ingreso y apertura del recorrido."
        >
          <select
            id={`access-${alternative.id}`}
            aria-invalid={declarationInvalid}
            aria-describedby={declarationInvalid ? errorId : undefined}
            disabled={!itinerary}
            value={itinerary ? alternative.access : ''}
            onChange={(event) => onUpdate({ access: event.target.value as Declaration })}
          >
            <DeclarationOptions />
          </select>
        </Field>
      </div>
      {errors.length > 0 && (
        <ul id={errorId} className="validation-errors" role="alert">
          {errors.map(([key, value]) => (
            <li key={key}>{value}</li>
          ))}
        </ul>
      )}
    </motion.section>
  );
}
