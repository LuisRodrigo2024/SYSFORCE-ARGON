import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ClipboardCheck,
  CloudSun,
  Plus,
  SlidersHorizontal,
} from 'lucide-react';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { usePlanning } from '../app/planning-context';
import { Feedback } from '../components/feedback/Feedback';
import { Notice, PageHeading, Panel } from '../components/ui/Operational';
import { Badge, Button } from '../components/ui/primitives';
import { AlternativeEditor } from '../features/planning/AlternativeEditor';
import { OperationalRestrictionsStep } from '../features/planning/OperationalRestrictionsStep';
import { PlanningSummaryStep } from '../features/planning/PlanningSummaryStep';
import { WeatherPreferencesStep } from '../features/planning/WeatherPreferencesStep';
import { useEvaluationAction } from '../hooks/use-evaluation-action';
import { forecastDateBounds, hasForecastAvailability } from '../lib/availability';
import { formatLimaDate } from '../lib/format';
import type { PlanningAlternative } from '../types/domain';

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
  const { data, draft, setDraft, retryCatalog, retryAvailability } = usePlanning();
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

  if (data.status === 'loading') {
    return (
      <div className="page">
        <Feedback kind="loading" message="Preparando catálogo y horizonte…" />
      </div>
    );
  }
  if (data.status === 'error') {
    return (
      <div className="page">
        <Feedback kind="error" message={data.error.message} onRetry={retryCatalog} />
      </div>
    );
  }

  const { catalog, availability } = data;
  const forecastAvailable = hasForecastAvailability(availability);
  const dateBounds = forecastDateBounds(availability);
  const isDemo = availability.isDemo !== false;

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

  const updateField = (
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
        alternatives: [...previous.alternatives, { ...emptyDeparture, id: `alternative-${next}` }],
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
                  {draft.alternatives.map((alternative, index) => (
                    <AlternativeEditor
                      key={alternative.id}
                      alternative={alternative}
                      index={index}
                      canDelete={draft.alternatives.length > 1}
                      catalog={catalog}
                      dateBounds={dateBounds}
                      errors={Object.entries(action.errors).filter(([key]) =>
                        key.startsWith(`alternative.${index}.`),
                      )}
                      reducedMotion={reducedMotion}
                      isDemo={isDemo}
                      onSelectItinerary={(itineraryId) => selectItinerary(index, itineraryId)}
                      onUpdate={(changes) => updateAlternative(index, changes)}
                      onRemove={() =>
                        setDraft((previous) => ({
                          ...previous,
                          alternatives: previous.alternatives.filter((_, i) => i !== index),
                        }))
                      }
                    />
                  ))}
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
              <WeatherPreferencesStep
                sectionId={planningSections[1].id}
                draft={draft}
                errors={action.errors}
                stepStart={stepStart}
                stepTransition={stepTransition}
                onUpdate={updateField}
              />
            )}
            {view.step === 2 && (
              <OperationalRestrictionsStep
                sectionId={planningSections[2].id}
                draft={draft}
                errors={action.errors}
                stepStart={stepStart}
                stepTransition={stepTransition}
                onUpdate={updateField}
              />
            )}
          </fieldset>
          {view.step === 3 && (
            <PlanningSummaryStep
              sectionId={planningSections[3].id}
              draft={draft}
              catalog={catalog}
              isDemo={isDemo}
              forecastAvailable={forecastAvailable}
              loading={action.loading}
              error={action.error}
              errors={action.errors}
              reducedMotion={reducedMotion}
              stepStart={stepStart}
              stepTransition={stepTransition}
              onRetryEvaluate={() => void action.evaluate()}
            />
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
