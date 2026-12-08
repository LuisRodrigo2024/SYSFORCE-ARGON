import { useState } from 'react';
import { Check, FlaskConical, PencilLine, RotateCcw } from 'lucide-react';
import { usePlanning } from '../app/planning-context';
import { useEvaluationAction } from '../hooks/use-evaluation-action';
import { ActionLink, Badge, Button } from '../components/ui/primitives';
import {
  DataProvenance,
  Field,
  Notice,
  PageHeading,
  Panel,
  ReadingTransition,
  Value,
} from '../components/ui/Operational';
import { Feedback } from '../components/feedback/Feedback';
import { StageTable } from '../components/weather/StageTable';
import { EvolutionChart } from '../components/weather/EvolutionChart';
import { dataLabels, operationalLabels, preferenceLabels } from '../config/weather';
import { formatDuration, formatLimaDate } from '../lib/format';
import { localParts } from '../lib/time';

export function Evaluation() {
  const { evaluation, selectedId, setSelectedId, draft } = usePlanning();
  const action = useEvaluationAction();
  const [variable, setVariable] = useState<'temperature' | 'humidity' | 'wind'>('temperature');
  const [chartMode, setChartMode] = useState('all');
  if (!evaluation)
    return (
      <div className="page operational-page evaluation-page">
        <PageHeading
          id="S04"
          title="Evaluación y comparador"
          description="Compara las condiciones por etapa y hora de paso."
        />
        <div className="empty-workspace">
          <RotateCcw size={34} aria-hidden="true" />
          <h2>Todavía no hay una evaluación.</h2>
          <p>
            Configura una o varias alternativas en el planificador. Si recargaste la página, vuelve
            a evaluarlas: la sesión no se guarda de forma permanente.
          </p>
          <ActionLink to="/planificar">Configurar alternativas</ActionLink>
        </div>
      </div>
    );
  const { response } = evaluation;
  const selected =
    response.alternatives.find((a) => a.id === selectedId) ?? response.alternatives[0];
  const selectedIndex = response.alternatives.indexOf(selected);
  const comparing = response.alternatives.length > 1;
  const sampled = localParts(selected.stages[0].metadata.validAt);
  return (
    <div className="page operational-page evaluation-page">
      <PageHeading
        id="S04"
        title="Evaluación y comparador"
        description="Una lectura de cada recorrido, en el momento en que el grupo pasa por sus etapas."
        actions={
          <>
            <ActionLink to="/planificar" secondary>
              <PencilLine size={15} aria-hidden="true" />
              Editar configuración
            </ActionLink>
            <Button onClick={() => void action.evaluate()} disabled={action.loading}>
              <RotateCcw size={15} aria-hidden="true" />
              {action.loading ? 'Reevaluando…' : 'Reevaluar'}
            </Button>
          </>
        }
      />
      <DataProvenance metadata={response.metadata} />
      {evaluation.draftSnapshot !== JSON.stringify(draft) && (
        <Notice warning>
          La configuración cambió. Estos resultados pertenecen a la evaluación anterior; reevalúa
          para aplicar las nuevas entradas.
        </Notice>
      )}
      {action.error && (
        <Feedback
          kind="error"
          message={action.error.message}
          onRetry={action.error.retryable ? () => void action.evaluate() : undefined}
        />
      )}
      {Object.keys(action.errors).length > 0 && (
        <Notice warning>
          La configuración actual necesita correcciones. Vuelve al planificador para revisar los
          campos.
        </Notice>
      )}
      <section className="comparison-overview" aria-labelledby="comparison-overview-title">
        <div className="reading-section-heading">
          <h2 id="comparison-overview-title">
            {comparing ? 'Alternativas comparadas' : 'Salida evaluada'}
          </h2>
          <p>
            {comparing
              ? 'Elige una alternativa para revisar sus etapas y restricciones.'
              : 'Consulta las condiciones por etapa y revisa si la salida encaja en el horario declarado.'}
          </p>
        </div>
        <div className="comparison-cards">
          {response.alternatives.map((a, index) => (
            <button
              type="button"
              className={`comparison-card ${selected.id === a.id ? 'selected' : ''}`}
              key={a.id}
              aria-pressed={selected.id === a.id}
              aria-label={`Seleccionar alternativa ${index + 1}`}
              aria-describedby={`${a.id}-route ${a.id}-metrics ${a.id}-status`}
              onClick={() => setSelectedId(a.id)}
            >
              <div className="comparison-card-title">
                <span className="comparison-choice">
                  <span className="alternative-letter">{String.fromCharCode(65 + index)}</span>
                  {selected.id === a.id ? (
                    <>
                      <Check size={14} aria-hidden="true" />
                      Detalle abierto
                    </>
                  ) : (
                    'Ver etapas'
                  )}
                </span>
                <Badge tone={a.dataState === 'complete' ? 'info' : 'demo'}>
                  {dataLabels[a.dataState]}
                </Badge>
              </div>
              <h2 id={`${a.id}-route`}>{a.itineraryName}</h2>
              <p>
                {formatLimaDate(a.departureAt)} · {formatDuration(a.durationMinutes)}
              </p>
              <dl id={`${a.id}-metrics`} className="weather-metrics">
                <div>
                  <dt>Temperatura mín.</dt>
                  <dd>
                    <Value value={a.summary.minTemperatureC} unit="°C" />
                  </dd>
                </div>
                <div>
                  <dt>Viento máx. muestreado</dt>
                  <dd>
                    <Value value={a.summary.maxWindKmh} unit="km/h" />
                  </dd>
                </div>
                <div>
                  <dt>Humedad media</dt>
                  <dd>
                    <Value value={a.summary.meanHumidityPct} unit="%" />
                  </dd>
                </div>
              </dl>
              <div className="coverage-count">
                <strong>
                  {a.summary.evaluatedStages}/{a.summary.totalStages}
                </strong>{' '}
                etapas evaluadas · {a.summary.missingStages} sin información
              </div>
              <p id={`${a.id}-status`} className="comparison-status">
                {preferenceLabels[a.summary.preference]}
                {a.summary.preference !== 'not_configured' && (
                  <small>
                    {a.summary.meetingStages}/{a.summary.evaluatedStages} muestras disponibles
                    cumplen.
                  </small>
                )}
              </p>
              <p
                className={`operational-status ${a.operational.state === 'incompatible' ? 'status-attention' : ''}`}
              >
                {operationalLabels[a.operational.state]}
              </p>
            </button>
          ))}
        </div>
      </section>
      <ReadingTransition key={selected.id} className="evaluation-detail">
        <div className="criteria-grid">
          <Panel
            title="Preferencias meteorológicas"
            subtitle="Los mismos límites de preferencia se revisan en cada etapa, con el clima estimado para su punto y hora."
          >
            <dl className="compact-dl">
              <div>
                <dt>Temperatura mínima deseada</dt>
                <dd>
                  {response.request.preferences.minTemperatureC === null ? (
                    'Sin configurar'
                  ) : (
                    <Value value={response.request.preferences.minTemperatureC} unit="°C" />
                  )}
                </dd>
              </div>
              <div>
                <dt>Viento máximo deseado</dt>
                <dd>
                  {response.request.preferences.maxWindKmh === null ? (
                    'Sin configurar'
                  ) : (
                    <Value value={response.request.preferences.maxWindKmh} unit="km/h" />
                  )}
                </dd>
              </div>
            </dl>
          </Panel>
          <Panel
            title={
              comparing
                ? `Restricciones · Alternativa ${String.fromCharCode(65 + selectedIndex)}`
                : 'Restricciones de la salida'
            }
            subtitle={operationalLabels[selected.operational.state]}
          >
            <ul className="reason-list">
              {selected.operational.reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          </Panel>
        </div>
        <Panel
          title={
            comparing
              ? `Detalle por etapas · Alternativa ${String.fromCharCode(65 + selectedIndex)}`
              : 'Detalle por etapas'
          }
          subtitle={`${selected.itineraryName} · Inicio ${formatLimaDate(selected.departureAt)} · Fin ${formatLimaDate(selected.finishAt)}`}
          actions={<Badge>{selected.stages.length} etapas</Badge>}
        >
          <StageTable stages={selected.stages} />
          <p className="muted sampling-note">
            Muestreo provisional: hora completa anterior, sin interpolación. Las celdas son
            sintéticas y la cobertura geográfica no está verificada.
          </p>
        </Panel>
      </ReadingTransition>
      <Panel
        className="comparison-chart-panel"
        title="Evolución durante el recorrido"
        subtitle="Compara variables y horarios sin equiparar etapas geográficamente distintas."
      >
        <div className="chart-controls">
          <Field label="Variable del gráfico" htmlFor="chart-variable">
            <select
              id="chart-variable"
              value={variable}
              onChange={(event) => setVariable(event.target.value as typeof variable)}
            >
              <option value="temperature">Temperatura · °C</option>
              <option value="humidity">Humedad relativa · %</option>
              <option value="wind">Velocidad del viento · km/h</option>
            </select>
          </Field>
          <Field label="Series visibles" htmlFor="chart-mode">
            <select
              id="chart-mode"
              value={chartMode}
              onChange={(event) => setChartMode(event.target.value)}
            >
              <option value="all">Todas las alternativas</option>
              <option value="selected">Solo la alternativa seleccionada</option>
            </select>
          </Field>
        </div>
        <EvolutionChart
          key={`${response.id}-${variable}-${chartMode}-${selected.id}`}
          alternatives={chartMode === 'all' ? response.alternatives : [selected]}
          variable={variable}
          labels={Object.fromEntries(
            response.alternatives.map((a, i) => [a.id, String.fromCharCode(65 + i)]),
          )}
        />
      </Panel>
      <Notice>
        No se elige un ganador automático. Compara datos disponibles, preferencias y restricciones
        por separado. Viento máximo entre muestras no equivale a ráfagas; cumplir preferencias no
        expresa probabilidad de seguridad.
      </Notice>
      <div className="bottom-actions">
        <ActionLink to={`/laboratorio?fecha=${sampled.date}&hora=${sampled.time}`} secondary>
          <FlaskConical size={16} aria-hidden="true" />
          Revisar grillas del modelo
        </ActionLink>
        <ActionLink to="/ficha">Preparar ficha de salida</ActionLink>
      </div>
    </div>
  );
}
