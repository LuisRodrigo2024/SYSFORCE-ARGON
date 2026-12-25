import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FlaskConical, Layers3 } from 'lucide-react';
import { usePlanning } from '../app/planning-context';
import { useQuery } from '../hooks/use-query';
import { productService } from '../services/product-service';
import {
  DataProvenance,
  Field,
  Notice,
  PageHeading,
  Panel,
  ReadingTransition,
} from '../components/ui/Operational';
import { Feedback } from '../components/feedback/Feedback';
import { GridPanel } from '../components/weather/GridPanel';
import { Badge } from '../components/ui/primitives';
import type { WeatherVariable } from '../types/domain';
import { variableInfo } from '../config/weather';
import {
  availableTimesForDate,
  forecastDateBounds,
  hasForecastAvailability,
} from '../lib/availability';
import { formatLimaDate } from '../lib/format';

const loadInformation = (signal: AbortSignal) => productService.getModelInformation(signal);
export function Laboratory() {
  const [params] = useSearchParams();
  const { data, retryCatalog, retryAvailability } = usePlanning();
  const [date, setDate] = useState(params.get('fecha') ?? '');
  const [time, setTime] = useState(params.get('hora') ?? '09:00');
  const [variable, setVariable] = useState<WeatherVariable>('temperature');
  const availability = data.status === 'ready' ? data.availability : null;
  const forecastAvailable = availability ? hasForecastAvailability(availability) : false;
  const dateBounds = availability ? forecastDateBounds(availability) : null;
  const selectedDate = date || (forecastAvailable ? (availability?.suggestedDate ?? '') : '');
  const validTimes =
    availability && forecastAvailable ? availableTimesForDate(availability, selectedDate) : [];
  const selectedTime = validTimes.includes(time) ? time : (validTimes[0] ?? '');
  const loader = useCallback(
    (signal: AbortSignal) => {
      const timeOptions =
        availability && forecastAvailable ? availableTimesForDate(availability, selectedDate) : [];
      const requestedTime = timeOptions.includes(time) ? time : timeOptions[0];
      return forecastAvailable && selectedDate && requestedTime
        ? productService.getGrids({ variable, date: selectedDate, time: requestedTime }, signal)
        : Promise.resolve(null);
    },
    [availability, forecastAvailable, variable, selectedDate, time],
  );
  const query = useQuery(loader);
  const information = useQuery(loadInformation);
  const gridResponse = query.state.status === 'ready' ? query.state.value : null;
  const info = variableInfo[variable];
  const isDemo = gridResponse?.isDemo ?? availability?.isDemo !== false;
  return (
    <div className="page operational-page laboratory-page">
      <PageHeading
        id="S06"
        title="Laboratorio del modelo"
        description="Compara el detalle de dos grillas relacionadas para una misma variable y hora válida."
        actions={
          <Badge tone={isDemo ? 'demo' : 'info'}>
            {availability?.geographicCoverage === 'verified'
              ? 'Grillas georreferenciadas · 27 km → 3 km'
              : 'Matrices 27 km → 3 km · Cobertura sintética'}
          </Badge>
        }
      />
      {data.status === 'loading' && (
        <Feedback kind="loading" message="Consultando disponibilidad de grillas…" />
      )}
      {data.status === 'error' && (
        <Feedback kind="error" message={data.error.message} onRetry={retryCatalog} />
      )}
      {data.status === 'ready' && (
        <>
          <Panel
            className="lab-query-panel"
            title="Explorar el escenario meteorológico"
            subtitle="Los controles actualizan ambas matrices y mantienen una escala común."
          >
            <div className="lab-controls">
              <Field label="Variable meteorológica" htmlFor="grid-variable">
                <select
                  id="grid-variable"
                  value={variable}
                  onChange={(event) => setVariable(event.target.value as WeatherVariable)}
                >
                  {Object.entries(variableInfo).map(([key, value]) => (
                    <option key={key} value={key}>
                      {value.label} · {value.unit}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Fecha de consulta · Perú" htmlFor="grid-date">
                <input
                  id="grid-date"
                  type="date"
                  disabled={!forecastAvailable}
                  min={dateBounds?.min}
                  max={dateBounds?.max}
                  value={selectedDate}
                  onChange={(event) => setDate(event.target.value)}
                />
              </Field>
              <Field label="Hora válida · Perú" htmlFor="grid-time">
                <select
                  id="grid-time"
                  value={selectedTime}
                  disabled={!forecastAvailable}
                  onChange={(event) => setTime(event.target.value)}
                >
                  {validTimes.map((validTime) => (
                    <option key={validTime} value={validTime}>
                      {validTime}
                    </option>
                  ))}
                  {!validTimes.length && <option value="">Sin horas disponibles</option>}
                </select>
              </Field>
            </div>
          </Panel>
          {!forecastAvailable && (
            <Notice warning>
              Pronóstico no disponible. Las grillas dependen de una salida meteorológica válida; no
              se muestran valores de reemplazo. El resto de la aplicación y su catálogo siguen
              activos.
              <div>
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={retryAvailability}
                >
                  Reintentar disponibilidad
                </button>
              </div>
            </Notice>
          )}
          {query.state.status === 'loading' && forecastAvailable && (
            <Feedback kind="loading" message="Preparando matrices comparables…" />
          )}
          {query.state.status === 'error' && (
            <Feedback
              kind="error"
              message={query.state.error.message}
              onRetry={query.state.error.retryable ? query.retry : undefined}
            />
          )}
          {gridResponse && (
            <section className="lab-result-workspace" aria-label="Comparación de grillas">
              <ReadingTransition className="grid-comparison-stamp">
                <h2>
                  {info.label} <span>· {info.unit}</span>
                </h2>
                <span>
                  Hora válida: <strong>{formatLimaDate(gridResponse.metadata.validAt)}</strong> ·
                  Perú
                </span>
              </ReadingTransition>
              <div id="grid-scale" className="grid-legend">
                <strong>Escala compartida · {info.unit}</strong>
                <span>
                  {gridResponse.scale.min} {info.unit}
                </span>
                <div
                  className="color-legend-bar"
                  role="img"
                  aria-label={`Escala compartida de ${gridResponse.scale.min} a ${gridResponse.scale.max} ${info.unit}`}
                />
                <span>
                  {gridResponse.scale.max} {info.unit}
                </span>
                <span className="missing-key">
                  <i />
                  Sin datos
                </span>
              </div>
              <div className="grid-comparison">
                {gridResponse.grids.map((grid) => (
                  <GridPanel
                    key={grid.kind}
                    grid={grid}
                    scale={gridResponse.scale}
                    unit={info.unit}
                    isDemo={gridResponse.isDemo}
                  />
                ))}
              </div>
              <div className="lab-result-notes">
                <DataProvenance metadata={gridResponse.metadata} />
                <p className="muted">
                  Escala compartida y fija para la variable. Valores fuera del rango se saturan
                  visualmente; el valor exacto se conserva en la consulta de celda. Matrices
                  adaptadas al panel, sin proporciones de mapa.
                </p>
              </div>
            </section>
          )}
          <div className="lab-explanation">
            <Panel
              title="Del pronóstico global al detalle local"
              subtitle="Downscaling: transformar información de una grilla amplia a una de mayor resolución."
            >
              <div className="model-facts">
                <span>
                  <Layers3 size={21} aria-hidden="true" />
                  <strong>17 × 13 → 70 × 35</strong>Dimensiones del reto
                </span>
                <span>
                  <FlaskConical size={21} aria-hidden="true" />
                  <strong>≈ 27 km → ≈ 3 km</strong>Resolución espacial nominal
                </span>
              </div>
              <p className="muted">
                {isDemo
                  ? 'El motor activo genera una grilla de desarrollo para validar el flujo completo sin requerir los pesos PyTorch en memoria.'
                  : 'El ensamble neuronal transforma la grilla GFS en campos regionales de 3 km utilizando el relieve del dominio.'}
              </p>
            </Panel>
            <Panel title="Trazabilidad y límites">
              <dl className="compact-dl">
                <div>
                  <dt>Coordenadas oficiales</dt>
                  <dd>
                    {availability?.geographicCoverage === 'verified'
                      ? 'Verificadas (static.npz)'
                      : 'Pendientes de static.npz'}
                  </dd>
                </div>
                <div>
                  <dt>Emisión GFS</dt>
                  <dd>
                    {availability?.issuedAt
                      ? formatLimaDate(availability.issuedAt)
                      : 'No disponible'}
                  </dd>
                </div>
                <div>
                  <dt>Versión del modelo</dt>
                  <dd>
                    {information.state.status === 'ready'
                      ? (information.state.value.modelVersion ?? 'Sin conectar')
                      : 'No disponible'}
                  </dd>
                </div>
                <div>
                  <dt>Huella / métricas</dt>
                  <dd>
                    {information.state.status === 'ready' && information.state.value.weightsSha256
                      ? `${information.state.value.weightsSha256.slice(0, 12)}…`
                      : information.state.status === 'ready' && information.state.value.metrics
                        ? 'Disponibles'
                        : 'No disponibles'}
                  </dd>
                </div>
              </dl>
            </Panel>
          </div>
          <Notice warning>
            Mayor resolución espacial no garantiza mayor exactitud.{' '}
            {isDemo
              ? 'El modo actual utiliza un motor de demostración.'
              : 'Consulta siempre los metadatos de emisión y cobertura de cada corrida.'}
          </Notice>
        </>
      )}
    </div>
  );
}
