import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ClipboardCheck,
  CloudSun,
  LoaderCircle,
  Plus,
  Route,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { usePlanning } from '../app/planning-context';
import { useEvaluationAction } from '../hooks/use-evaluation-action';
import { Feedback } from '../components/feedback/Feedback';
import { Field, Notice, PageHeading, Panel } from '../components/ui/Operational';
import { Badge, Button } from '../components/ui/primitives';
import { TimeField } from '../components/ui/TimeField';
import type { Declaration, PlanningAlternative } from '../types/domain';
import { addMinutes, localToIso } from '../lib/time';
import { formatDuration, formatLimaDate } from '../lib/format';
import { forecastDateBounds, hasForecastAvailability } from '../lib/availability';

const planningSections = [
  { id: 'planning-alternatives', label: 'Salidas', icon: CalendarDays },
  { id: 'planning-weather', label: 'Preferencias', icon: CloudSun },
  { id: 'planning-constraints', label: 'Restricciones', icon: SlidersHorizontal },
  { id: 'planning-summary', label: 'Revisión', icon: ClipboardCheck },
] as const;

const emptyDeparture = {
  itineraryId: '',
  date: '',
  time: '',
  resources: 'unknown',
  access: 'unknown',
} as const;

export function Planner() {
  const { data, draft, setDraft, retryAvailability } = usePlanning();
  const action = useEvaluationAction();
  const reducedMotion = useReducedMotion();
  const [view, setView] = useState({
    step: 0,
    direction: 1,
    errors: action.errors,
    focus: false,
    invalid: false,
  });
  const current = planningSections[view.step];
  if (view.errors !== action.errors) {
    const keys = Object.keys(action.errors);
    const invalidStep = keys.some((key) => key.startsWith('alternative'))
      ? 0
      : keys.some((key) => key === 'minTemperature' || key === 'maxWind')
        ? 1
        : keys.some((key) => key === 'maxDuration' || key === 'allowedHours')
          ? 2
          : view.step;
    setView({
      ...view,
      errors: action.errors,
      step: invalidStep,
      direction: invalidStep < view.step ? -1 : 1,
      focus: keys.length > 0,
      invalid: keys.length > 0,
    });
  }
  useEffect(() => {
    if (!view.focus) return;
    const section = document.getElementById(current.id);
    const field = view.invalid
      ? section?.querySelector<HTMLElement>('[aria-invalid="true"]')
      : null;
    const target = field ?? section;
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: 'nearest' });
  }, [current.id, view]);
  function goTo(step: number) {
    if (step === view.step) return;
    setView({ ...view, step, direction: step < view.step ? -1 : 1, focus: true, invalid: false });
  }
  const stepStart = reducedMotion ? false : { opacity: 0, x: view.direction * 18 };
  const stepTransition = { duration: reducedMotion ? 0 : 0.24 };
  if (data.status === 'loading')
    return (
      <div className="page">
        <Feedback kind="loading" message="Preparando catálogo y horizonte…" />
      </div>
    );
  if (data.status === 'error') return <PlannerLoadError />;
  const { catalog, availability } = data;
  const forecastAvailable = hasForecastAvailability(availability);
  const dateBounds = forecastDateBounds(availability);
  function updateAlternative(index: number, changes: Partial<PlanningAlternative>) {
    setDraft((previous) => ({
      ...previous,
      alternatives: previous.alternatives.map((a, i) => (i === index ? { ...a, ...changes } : a)),
    }));
  }
  function selectItinerary(index: number, itineraryId: string) {
    setDraft((previous) => {
      const alternative = previous.alternatives[index];
      const date =
        alternative.date ||
        previous.alternatives[0]?.date ||
        (forecastAvailable ? availability.suggestedDate : '');
      const times = new Set(
        previous.alternatives
          .filter(
            (other, i) => i !== index && other.itineraryId === itineraryId && other.date === date,
          )
          .map((other) => other.time),
      );
      const selection = itineraryId
        ? {
            itineraryId,
            date,
            time:
              alternative.time ||
              (['09:00', '13:00', '05:00'].find((time) => !times.has(time)) ?? ''),
          }
        : emptyDeparture;
      return {
        ...previous,
        alternatives: previous.alternatives.map((item, i) =>
          i === index ? { ...item, ...selection } : item,
        ),
      };
    });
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
            ...emptyDeparture,
            id: `alternative-${next}`,
          },
        ],
      };
    });
  return (
    <div className="page operational-page planner-page">
      <PageHeading
        id="S03"
        title="Planificador de operaciones"
        description="Configura salidas y compara las condiciones que encontrará el grupo en cada etapa."
      />
      {forecastAvailable ? (
        <Notice>
          Horizonte meteorológico disponible:{' '}
          <strong>
            {formatLimaDate(availability.validFrom)} - {formatLimaDate(availability.validTo)}
          </strong>
          , hora de Perú. La cobertura geográfica y el acceso de cada ruta deben verificarse.
          {availability.isDemo === true && ' Los valores se identifican como datos simulados.'}
        </Notice>
      ) : (
        <Notice warning>
          El pronóstico meteorológico no está disponible. Puedes revisar y configurar itinerarios,
          fechas, recursos, preferencias y restricciones; la evaluación se habilitará cuando el
          servicio publique datos válidos.
          <div>
            <button type="button" className="button button-secondary" onClick={retryAvailability}>
              Reintentar disponibilidad
            </button>
          </div>
        </Notice>
      )}
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (view.step < 3) goTo(view.step + 1);
          else void action.evaluate();
        }}
        className="planner-grid"
      >
        <LayoutGroup id="planning-sections">
          <nav className="planning-section-nav" aria-label="Secciones del formulario">
            {planningSections.map(({ label, icon: Icon }, step) => (
              <button
                key={label}
                type="button"
                disabled={action.loading}
                aria-current={view.step === step ? 'step' : undefined}
                onClick={() => goTo(step)}
              >
                {view.step === step && (
                  <motion.span
                    className="planning-section-marker"
                    aria-hidden="true"
                    layoutId={reducedMotion ? undefined : 'current'}
                    transition={{ type: 'spring', stiffness: 430, damping: 36 }}
                  />
                )}
                <Icon size={18} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </nav>
        </LayoutGroup>
        <div className="planner-workspace">
          <p className="planner-step-count">
            Paso {view.step + 1} de {planningSections.length}
          </p>
          <fieldset disabled={action.loading} className="planner-fields" hidden={view.step === 3}>
            {view.step === 0 && (
              <motion.section
                id={planningSections[0].id}
                tabIndex={-1}
                className="planning-form-section"
                initial={stepStart}
                animate={{ opacity: 1, x: 0 }}
                transition={stepTransition}
              >
                <Panel
                  title="Alternativas de salida"
                  subtitle="Si ya tienes una salida en mente, evalúala sola. Agrega otra para comparar un horario, fecha o itinerario distinto."
                  actions={
                    <Badge>
                      {draft.alternatives.length === 1
                        ? '1 salida'
                        : `${draft.alternatives.length} alternativas`}
                    </Badge>
                  }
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
                      <motion.section
                        layout={reducedMotion ? false : 'position'}
                        initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.24, ease: 'easeOut' }}
                        className="alternative-editor"
                        key={a.id}
                        aria-label={`Alternativa ${index + 1}`}
                      >
                        <div className="alternative-top">
                          <h3>
                            <span className="alternative-letter">
                              {String.fromCharCode(65 + index)}
                            </span>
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
                              onChange={(event) => selectItinerary(index, event.target.value)}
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
                              disabled={!itinerary}
                              min={dateBounds?.min}
                              max={dateBounds?.max}
                              value={a.date}
                              onChange={(event) =>
                                updateAlternative(index, { date: event.target.value })
                              }
                            />
                          </Field>
                          <TimeField
                            id={`time-${a.id}`}
                            label="Hora de salida · Perú"
                            value={a.time}
                            disabled={!itinerary}
                            invalid={departureInvalid}
                            describedBy={departureInvalid ? errorId : undefined}
                            onChange={(time) => updateAlternative(index, { time })}
                          />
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
                          {itinerary && <span>Cobertura por verificar · Ejemplo ficticio</span>}
                        </div>
                        <div className="field-pair">
                          <Field
                            label="Recursos declarados"
                            htmlFor={`resources-${a.id}`}
                            hint="Guía, equipo o transporte para esta salida."
                          >
                            <select
                              id={`resources-${a.id}`}
                              aria-invalid={declarationInvalid}
                              aria-describedby={declarationInvalid ? errorId : undefined}
                              disabled={!itinerary}
                              value={itinerary ? a.resources : ''}
                              onChange={(event) =>
                                updateAlternative(index, {
                                  resources: event.target.value as Declaration,
                                })
                              }
                            >
                              <DeclarationOptions />
                            </select>
                          </Field>
                          <Field
                            label="Acceso declarado"
                            htmlFor={`access-${a.id}`}
                            hint="Permiso de ingreso y apertura del recorrido."
                          >
                            <select
                              id={`access-${a.id}`}
                              aria-invalid={declarationInvalid}
                              aria-describedby={declarationInvalid ? errorId : undefined}
                              disabled={!itinerary}
                              value={itinerary ? a.access : ''}
                              onChange={(event) =>
                                updateAlternative(index, {
                                  access: event.target.value as Declaration,
                                })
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
                      </motion.section>
                    );
                  })}
                  <Button onClick={addAlternative} className="add-alternative">
                    <Plus size={17} aria-hidden="true" />
                    {draft.alternatives.length === 1
                      ? 'Comparar con otra salida'
                      : 'Agregar alternativa'}
                  </Button>
                </Panel>
              </motion.section>
            )}
            {view.step === 1 && (
              <motion.section
                id={planningSections[1].id}
                tabIndex={-1}
                className="planning-form-section"
                initial={stepStart}
                animate={{ opacity: 1, x: 0 }}
                transition={stepTransition}
              >
                <Panel
                  title="Preferencias meteorológicas"
                  subtitle="El clima cambia por punto y hora. Puedes usar los mismos límites de preferencia para revisar cada etapa de todas tus salidas."
                >
                  <div className="field-pair">
                    <Field
                      label="Temperatura mínima deseada · °C"
                      htmlFor="min-temperature"
                      error={action.errors.minTemperature}
                      hint="Por ejemplo, 5 °C marca las etapas con una temperatura menor. Puedes dejarlo vacío."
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
                      hint="Por ejemplo, 30 km/h marca las etapas con un viento mayor. Puedes dejarlo vacío."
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
              </motion.section>
            )}
            {view.step === 2 && (
              <motion.section
                id={planningSections[2].id}
                tabIndex={-1}
                className="planning-form-section"
                initial={stepStart}
                animate={{ opacity: 1, x: 0 }}
                transition={stepTransition}
              >
                <Panel
                  title="Restricciones de la operación"
                  subtitle="Aquí defines cuánto tiempo tienes y dentro de qué horario debe caber la salida completa."
                >
                  <div className="field-pair">
                    <Field
                      label="Duración máxima disponible · h"
                      htmlFor="max-duration"
                      error={action.errors.maxDuration}
                      hint="Empieza en 6 h. Ajusta el valor a tu salida o bórralo si no tienes un límite."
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
                      <TimeField
                        id="allowed-start"
                        label="Horario habilitado · desde"
                        value={draft.allowedStart}
                        invalid={!!action.errors.allowedHours || undefined}
                        describedBy={action.errors.allowedHours ? 'allowed-hours-error' : undefined}
                        onChange={(time) => update('allowedStart', time)}
                      />
                      <TimeField
                        id="allowed-end"
                        label="Hasta"
                        value={draft.allowedEnd}
                        invalid={!!action.errors.allowedHours || undefined}
                        describedBy={action.errors.allowedHours ? 'allowed-hours-error' : undefined}
                        onChange={(time) => update('allowedEnd', time)}
                      />
                    </div>
                  </div>
                  <p className="muted">
                    Ejemplo en hora de Perú: de 10:00 a 16:00. La salida y el fin del recorrido
                    deben quedar dentro de ese horario.
                  </p>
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
              </motion.section>
            )}
          </fieldset>
          {view.step === 3 && (
            <motion.section
              className="planning-summary"
              id="planning-summary"
              tabIndex={-1}
              initial={stepStart}
              animate={{ opacity: 1, x: 0 }}
              transition={stepTransition}
            >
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
                          Recursos: {declarationText[a.resources]} · Acceso:{' '}
                          {declarationText[a.access]}
                        </span>
                      </div>
                    </li>
                  ))}
                </ol>
                <dl className="compact-dl">
                  <div>
                    <dt>Temperatura mínima deseada</dt>
                    <dd>
                      {draft.minTemperature ? draft.minTemperature + ' °C' : 'Sin configurar'}
                    </dd>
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
                  data-guide-target="evaluate-plan"
                  disabled={action.loading || !forecastAvailable}
                >
                  <AnimatePresence initial={false}>
                    {action.loading && (
                      <motion.span
                        className="evaluate-spinner"
                        aria-hidden="true"
                        initial={reducedMotion ? false : { opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: reducedMotion ? 0 : 0.16 }}
                      >
                        <LoaderCircle size={17} />
                      </motion.span>
                    )}
                  </AnimatePresence>
                  {action.loading
                    ? 'Evaluando alternativas…'
                    : draft.alternatives.length === 1
                      ? 'Evaluar alternativa'
                      : `Evaluar ${draft.alternatives.length} alternativas`}
                </button>
                {!forecastAvailable && (
                  <p className="summary-footnote" role="status">
                    La evaluación está pausada mientras no haya pronósticos válidos. Tu
                    configuración se conserva y podrás retomarla cuando el servicio se recupere.
                  </p>
                )}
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
            </motion.section>
          )}
          <div className="planner-step-actions">
            {view.step > 0 && (
              <Button onClick={() => goTo(view.step - 1)} disabled={action.loading}>
                <ArrowLeft size={17} aria-hidden="true" /> Atrás
              </Button>
            )}
            {view.step < 3 && (
              <button
                type="button"
                className="button button-primary"
                data-guide-target={`planner-next-${view.step}`}
                onClick={() => goTo(view.step + 1)}
              >
                {view.step === 2 ? 'Revisar evaluación' : 'Continuar'}{' '}
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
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
      <option value="" disabled>
        Selecciona un itinerario
      </option>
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
