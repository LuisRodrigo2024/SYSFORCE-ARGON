import { Plus, Route, Trash2 } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { usePlanning } from '../app/planning-context';
import { useEvaluationAction } from '../hooks/use-evaluation-action';
import { Feedback } from '../components/feedback/Feedback';
import { Field, Notice, PageHeading, Panel } from '../components/ui/Operational';
import { Badge, Button } from '../components/ui/primitives';
import type { Declaration, PlanningAlternative } from '../types/domain';
import { addMinutes, localParts, localToIso } from '../lib/time';
import { formatDuration, formatLimaDate } from '../lib/format';

export function Planner() {
  const { data, draft, setDraft } = usePlanning();
  const action = useEvaluationAction();
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (Object.keys(action.errors).length)
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [action.errors]);
  if (data.status === 'loading')
    return (
      <div className="page">
        <Feedback kind="loading" message="Preparando catálogo y horizonte…" />
      </div>
    );
  if (data.status === 'error') return <PlannerLoadError />;
  const { catalog, availability } = data;
  function updateAlternative(index: number, changes: Partial<PlanningAlternative>) {
    setDraft((previous) => ({
      ...previous,
      alternatives: previous.alternatives.map((a, i) => (i === index ? { ...a, ...changes } : a)),
    }));
  }
  const update = (
    key:
      | 'minTemperature'
      | 'maxWind'
      | 'maxDuration'
      | 'allowedStart'
      | 'allowedEnd'
      | 'operatorNotes',
    value: string,
  ) => setDraft((previous) => ({ ...previous, [key]: value }));
  const addAlternative = () =>
    setDraft((previous) => {
      let next = 1;
      while (previous.alternatives.some((a) => a.id === `alternative-${next}`)) next++;
      return {
        ...previous,
        alternatives: [
          ...previous.alternatives,
          {
            ...previous.alternatives[previous.alternatives.length - 1],
            id: `alternative-${next}`,
            time: '13:00',
          },
        ],
      };
    });
  return (
    <div className="page operational-page">
      <PageHeading
        id="S03"
        title="Planificador de operaciones"
        description="Configura salidas y compara las condiciones que encontrará el grupo en cada etapa."
      />
      <div className="workflow-progress" aria-label="Proceso de evaluación">
        <strong>
          <span>1</span>Configura alternativas
        </strong>
        <span>2 · Evalúa por etapa</span>
        <span>3 · Compara y prepara</span>
        <a className="planner-summary-jump" href="#planning-summary">
          Revisar resumen y evaluar ↓
        </a>
      </div>
      <Notice>
        Horizonte simulado:{' '}
        <strong>
          {formatLimaDate(availability.validFrom)} — {formatLimaDate(availability.validTo)}
        </strong>
        , hora de Perú. Cobertura geográfica por verificar; la demostración utiliza celdas
        sintéticas.
      </Notice>
      <form
        ref={formRef}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void action.evaluate();
        }}
        className="planner-grid"
      >
        <fieldset disabled={action.loading} className="planner-fields">
          <Panel
            title="01 · Alternativas de salida"
            subtitle="Evalúa una salida o compara dos o más opciones distintas."
            actions={<Badge>{draft.alternatives.length} alternativas</Badge>}
          >
            {draft.alternatives.map((a, index) => {
              const itinerary = catalog.find((item) => item.id === a.itineraryId);
              const departure = localToIso(a.date, a.time);
              const errors = Object.entries(action.errors).filter(([key]) =>
                key.startsWith(`alternative.${index}.`),
              );
              const invalid = (keys: string[]) =>
                errors.some(([key]) => keys.some((suffix) => key.endsWith(`.${suffix}`))) ||
                undefined;
              const routeInvalid = invalid(['itineraryId', 'coverage']);
              const departureInvalid = invalid(['departure', 'horizon', 'duplicate']);
              const declarationInvalid = invalid(['declaration']);
              const errorId = `errors-${a.id}`;
              return (
                <section
                  className="alternative-editor"
                  key={a.id}
                  aria-label={`Alternativa ${index + 1}`}
                >
                  <div className="alternative-top">
                    <h3>
                      <span className="alternative-letter">{String.fromCharCode(65 + index)}</span>
                      Alternativa {index + 1}
                    </h3>
                    <Button
                      onClick={() =>
                        setDraft((previous) => ({
                          ...previous,
                          alternatives: previous.alternatives.filter((_, i) => i !== index),
                        }))
                      }
                      disabled={draft.alternatives.length === 1}
                      aria-label={`Eliminar alternativa ${index + 1}`}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                      Eliminar
                    </Button>
                  </div>
                  <div className="alternative-form">
                    <Field label="Itinerario" htmlFor={`route-${a.id}`}>
                      <select
                        id={`route-${a.id}`}
                        aria-invalid={routeInvalid}
                        aria-describedby={routeInvalid ? errorId : undefined}
                        value={a.itineraryId}
                        onChange={(event) =>
                          updateAlternative(index, { itineraryId: event.target.value })
                        }
                      >
                        <option value="">Selecciona un itinerario</option>
                        {catalog.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Fecha de salida" htmlFor={`date-${a.id}`}>
                      <input
                        id={`date-${a.id}`}
                        aria-invalid={departureInvalid}
                        aria-describedby={departureInvalid ? errorId : undefined}
                        type="date"
                        min={localParts(availability.validFrom!).date}
                        max={localParts(availability.validTo!).date}
                        value={a.date}
                        onChange={(event) => updateAlternative(index, { date: event.target.value })}
                      />
                    </Field>
                    <Field label="Hora de salida · Perú" htmlFor={`time-${a.id}`}>
                      <input
                        id={`time-${a.id}`}
                        aria-invalid={departureInvalid}
                        aria-describedby={departureInvalid ? errorId : undefined}
                        type="time"
                        value={a.time}
                        onChange={(event) => updateAlternative(index, { time: event.target.value })}
                      />
                    </Field>
                  </div>
                  <div className="alternative-info">
                    <span>
                      <Route size={14} aria-hidden="true" />
                      {itinerary
                        ? formatDuration(itinerary.durationMinutes) + ' estimadas'
                        : 'Duración no disponible'}
                    </span>
                    <span>
                      Fin:{' '}
                      {departure && itinerary
                        ? formatLimaDate(addMinutes(departure, itinerary.durationMinutes))
                        : 'Por configurar'}
                    </span>
                    <span>Cobertura por verificar · Ejemplo ficticio</span>
                  </div>
                  <div className="field-pair">
                    <Field label="Recursos declarados" htmlFor={`resources-${a.id}`}>
                      <select
                        id={`resources-${a.id}`}
                        aria-invalid={declarationInvalid}
                        aria-describedby={declarationInvalid ? errorId : undefined}
                        value={a.resources}
                        onChange={(event) =>
                          updateAlternative(index, { resources: event.target.value as Declaration })
                        }
                      >
                        <DeclarationOptions />
                      </select>
                    </Field>
                    <Field label="Acceso declarado" htmlFor={`access-${a.id}`}>
                      <select
                        id={`access-${a.id}`}
                        aria-invalid={declarationInvalid}
                        aria-describedby={declarationInvalid ? errorId : undefined}
                        value={a.access}
                        onChange={(event) =>
                          updateAlternative(index, { access: event.target.value as Declaration })
                        }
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
                </section>
              );
            })}
            <Button onClick={addAlternative} className="add-alternative">
              <Plus size={17} aria-hidden="true" />
              Agregar alternativa
            </Button>
          </Panel>
          <Panel
            title="02 · Preferencias meteorológicas"
            subtitle="Opcionales y definidas por ti. No son estándares oficiales de seguridad."
          >
            <div className="field-pair">
              <Field
                label="Temperatura mínima deseada · °C"
                htmlFor="min-temperature"
                error={action.errors.minTemperature}
              >
                <input
                  id="min-temperature"
                  type="number"
                  step="0.5"
                  placeholder="Sin preferencia"
                  value={draft.minTemperature}
                  onChange={(event) => update('minTemperature', event.target.value)}
                />
              </Field>
              <Field
                label="Viento máximo deseado · km/h"
                htmlFor="max-wind"
                error={action.errors.maxWind}
              >
                <input
                  id="max-wind"
                  type="number"
                  min="0"
                  step="1"
                  placeholder="Sin preferencia"
                  value={draft.maxWind}
                  onChange={(event) => update('maxWind', event.target.value)}
                />
              </Field>
            </div>
          </Panel>
          <Panel
            title="03 · Restricciones de la operación"
            subtitle="Solo se consideran las condiciones declaradas. Lo desconocido no se asume disponible."
          >
            <div className="field-pair">
              <Field
                label="Duración máxima disponible · h"
                htmlFor="max-duration"
                error={action.errors.maxDuration}
              >
                <input
                  id="max-duration"
                  type="number"
                  min="0.25"
                  step="0.25"
                  placeholder="Sin límite declarado"
                  value={draft.maxDuration}
                  onChange={(event) => update('maxDuration', event.target.value)}
                />
              </Field>
              <div className="window-fields">
                <Field label="Horario habilitado · desde" htmlFor="allowed-start">
                  <input
                    id="allowed-start"
                    aria-invalid={!!action.errors.allowedHours || undefined}
                    aria-describedby={
                      action.errors.allowedHours ? 'allowed-hours-error' : undefined
                    }
                    type="time"
                    value={draft.allowedStart}
                    onChange={(event) => update('allowedStart', event.target.value)}
                  />
                </Field>
                <Field label="Hasta" htmlFor="allowed-end">
                  <input
                    id="allowed-end"
                    aria-invalid={!!action.errors.allowedHours || undefined}
                    aria-describedby={
                      action.errors.allowedHours ? 'allowed-hours-error' : undefined
                    }
                    type="time"
                    value={draft.allowedEnd}
                    onChange={(event) => update('allowedEnd', event.target.value)}
                  />
                </Field>
              </div>
            </div>
            {action.errors.allowedHours && (
              <p id="allowed-hours-error" role="alert" className="field-error">
                {action.errors.allowedHours}
              </p>
            )}
            <Field
              label="Indicaciones del operador · opcional"
              htmlFor="operator-notes"
              hint="Se incluirán en la ficha de salida. No se envían mensajes automáticamente."
            >
              <textarea
                id="operator-notes"
                rows={2}
                value={draft.operatorNotes}
                onChange={(event) => update('operatorNotes', event.target.value)}
                placeholder="Añade indicaciones para guías y visitantes"
              />
            </Field>
          </Panel>
        </fieldset>
        <aside className="planning-summary" id="planning-summary" tabIndex={-1}>
          <Panel
            title="Resumen de evaluación"
            subtitle="Las condiciones se consultan a la hora de paso por cada etapa."
          >
            <ol>
              {draft.alternatives.map((a, i) => (
                <li key={a.id}>
                  <span className="alternative-letter">{String.fromCharCode(65 + i)}</span>
                  <div>
                    <strong>
                      {catalog.find((item) => item.id === a.itineraryId)?.name ??
                        'Selecciona itinerario'}
                    </strong>
                    <span>
                      {localToIso(a.date, a.time)
                        ? formatLimaDate(localToIso(a.date, a.time))
                        : 'Fecha y hora por configurar'}{' '}
                      · Perú
                    </span>
                    <span>
                      Recursos: {declarationText[a.resources]} · Acceso: {declarationText[a.access]}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
            <dl className="compact-dl">
              <div>
                <dt>Temperatura mínima deseada</dt>
                <dd>{draft.minTemperature ? draft.minTemperature + ' °C' : 'Sin configurar'}</dd>
              </div>
              <div>
                <dt>Viento máximo deseado</dt>
                <dd>{draft.maxWind ? draft.maxWind + ' km/h' : 'Sin configurar'}</dd>
              </div>
              <div>
                <dt>Duración máxima</dt>
                <dd>{draft.maxDuration ? `${draft.maxDuration} h` : 'Sin límite declarado'}</dd>
              </div>
              <div>
                <dt>Horario habilitado</dt>
                <dd>
                  {draft.allowedStart || draft.allowedEnd
                    ? `${draft.allowedStart || '…'} — ${draft.allowedEnd || '…'}`
                    : 'Sin configurar'}
                </dd>
              </div>
              <div>
                <dt>Base de información</dt>
                <dd>Escenario de demostración</dd>
              </div>
            </dl>
            {Object.keys(action.errors).length > 0 && (
              <p className="field-error" role="alert">
                Revisa los campos señalados antes de evaluar.
              </p>
            )}
            <button
              type="submit"
              className="button button-primary evaluate-button"
              disabled={action.loading}
            >
              {action.loading
                ? 'Evaluando alternativas…'
                : draft.alternatives.length === 1
                  ? 'Evaluar alternativa'
                  : `Evaluar ${draft.alternatives.length} alternativas`}
            </button>
            <p className="summary-footnote">
              No confirma reservas, accesos ni seguridad. Tu configuración se conserva mientras
              navegas.
            </p>
          </Panel>
          {action.error && (
            <Feedback
              kind="error"
              message={action.error.message}
              onRetry={action.error.retryable ? () => void action.evaluate() : undefined}
            />
          )}
        </aside>
      </form>
    </div>
  );
}
const declarationText: Record<Declaration, string> = {
  confirmed: 'confirmado por operador',
  unavailable: 'no disponible',
  unknown: 'por confirmar',
};
function DeclarationOptions() {
  return (
    <>
      <option value="unknown">Desconocido / por confirmar</option>
      <option value="confirmed">Disponibilidad confirmada por operador</option>
      <option value="unavailable">No disponible, según operador</option>
    </>
  );
}
function PlannerLoadError() {
  const { data, retryCatalog } = usePlanning();
  return (
    <div className="page">
      <Feedback
        kind="error"
        message={data.status === 'error' ? data.error.message : 'Catálogo no disponible.'}
        onRetry={retryCatalog}
      />
    </div>
  );
}
