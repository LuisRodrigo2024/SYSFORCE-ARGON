import { LoaderCircle } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Feedback } from '../../components/feedback/Feedback';
import { Panel } from '../../components/ui/Operational';
import { formatLimaDate } from '../../lib/format';
import { localToIso } from '../../lib/time';
import type { Declaration, Itinerary, PlanningDraft, ServiceError } from '../../types/domain';

const declarationText: Record<Declaration, string> = {
  confirmed: 'confirmado por operador',
  unavailable: 'no disponible',
  unknown: 'por confirmar',
};

export function PlanningSummaryStep({
  sectionId,
  draft,
  catalog,
  isDemo,
  forecastAvailable,
  loading,
  error,
  errors,
  reducedMotion,
  stepStart,
  stepTransition,
  onRetryEvaluate,
}: {
  sectionId: string;
  draft: PlanningDraft;
  catalog: Itinerary[];
  isDemo: boolean;
  forecastAvailable: boolean;
  loading: boolean;
  error: ServiceError | null;
  errors: Record<string, string>;
  reducedMotion: boolean | null;
  stepStart: false | { opacity: number; x: number };
  stepTransition: { duration: number };
  onRetryEvaluate: () => void;
}) {
  return (
    <motion.section
      className="planning-summary"
      id={sectionId}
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
                  Recursos: {declarationText[a.resources]} · Acceso: {declarationText[a.access]}
                </span>
              </div>
            </li>
          ))}
        </ol>
        <dl className="compact-dl">
          <div>
            <dt>Temperatura mínima deseada</dt>
            <dd>{draft.minTemperature ? `${draft.minTemperature} °C` : 'Sin configurar'}</dd>
          </div>
          <div>
            <dt>Viento máximo deseado</dt>
            <dd>{draft.maxWind ? `${draft.maxWind} km/h` : 'Sin configurar'}</dd>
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
            <dd>{isDemo ? 'Escenario de demostración' : 'Pronóstico GFS + modelo ARGON'}</dd>
          </div>
        </dl>
        {Object.keys(errors).length > 0 && (
          <p className="field-error" role="alert">
            Revisa los campos señalados antes de evaluar.
          </p>
        )}
        <button
          type="submit"
          className="button button-primary evaluate-button"
          data-guide-target="evaluate-plan"
          disabled={loading || !forecastAvailable}
        >
          <AnimatePresence initial={false}>
            {loading && (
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
          {loading
            ? 'Evaluando alternativas…'
            : draft.alternatives.length === 1
              ? 'Evaluar alternativa'
              : `Evaluar ${draft.alternatives.length} alternativas`}
        </button>
        {!forecastAvailable && (
          <p className="summary-footnote" role="status">
            La evaluación está pausada mientras no haya pronósticos válidos. Tu configuración se
            conserva y podrás retomarla cuando el servicio se recupere.
          </p>
        )}
        <p className="summary-footnote">
          No confirma reservas, accesos ni seguridad. Tu configuración se conserva mientras navegas.
        </p>
      </Panel>
      {error && (
        <Feedback
          kind="error"
          message={error.message}
          onRetry={error.retryable ? onRetryEvaluate : undefined}
        />
      )}
    </motion.section>
  );
}
