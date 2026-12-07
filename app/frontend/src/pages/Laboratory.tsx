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
import { localParts } from '../lib/time';
import { formatLimaDate } from '../lib/format';

const loadInformation = (signal: AbortSignal) => productService.getModelInformation(signal);
export function Laboratory() {
  const [params] = useSearchParams();
  const { data, retryCatalog } = usePlanning();
  const [date, setDate] = useState(params.get('fecha') ?? '');
  const [time, setTime] = useState(params.get('hora') ?? '09:00');
  const [variable, setVariable] = useState<WeatherVariable>('temperature');
  const selectedDate = date || (data.status === 'ready' ? data.availability.suggestedDate : '');
  const loader = useCallback(
    (signal: AbortSignal) =>
      productService.getGrids({ variable, date: selectedDate, time }, signal),
    [variable, selectedDate, time],
  );
  const query = useQuery(loader);
  const information = useQuery(loadInformation);
  const info = variableInfo[variable];
  return (
    <div className="page operational-page laboratory-page">
      <PageHeading
        id="S06"
        title="Laboratorio del modelo"
        description="Compara el detalle de dos grillas relacionadas para una misma variable y hora válida."
        actions={<Badge tone="demo">Matrices sintéticas · Sin georreferenciación</Badge>}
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
                  min={localParts(data.availability.validFrom!).date}
                  max={localParts(data.availability.validTo!).date}
                  value={selectedDate}
                  onChange={(event) => setDate(event.target.value)}
                />
              </Field>
              <Field label="Hora válida · Perú" htmlFor="grid-time">
                <select
                  id="grid-time"
                  value={time}
                  onChange={(event) => setTime(event.target.value)}
                >
                  {data.availability.availableTimes
                    .map(localParts)
                    .filter((part) => part.date === selectedDate)
                    .map((part) => (
                      <option key={part.time} value={part.time}>
                        {part.time}
                      </option>
                    ))}
                </select>
              </Field>
            </div>
          </Panel>
          {query.state.status === 'loading' && (
            <Feedback kind="loading" message="Preparando matrices comparables…" />
          )}
          {query.state.status === 'error' && (
            <Feedback
              kind="error"
              message={query.state.error.message}
              onRetry={query.state.error.retryable ? query.retry : undefined}
            />
          )}
          {query.state.status === 'ready' && (
            <section className="lab-result-workspace" aria-label="Comparación de grillas">
              <ReadingTransition className="grid-comparison-stamp">
                <h2>
                  {info.label} <span>· {info.unit}</span>
                </h2>
                <span>
                  Hora válida: <strong>{formatLimaDate(query.state.value.metadata.validAt)}</strong>{' '}
                  · Perú
                </span>
              </ReadingTransition>
              <div id="grid-scale" className="grid-legend">
                <strong>Escala compartida · {info.unit}</strong>
                <span>
                  {query.state.value.scale.min} {info.unit}
                </span>
                <div
                  className="color-legend-bar"
                  role="img"
                  aria-label={`Escala compartida de ${query.state.value.scale.min} a ${query.state.value.scale.max} ${info.unit}`}
                />
                <span>
                  {query.state.value.scale.max} {info.unit}
                </span>
                <span className="missing-key">
                  <i />
                  Sin datos
                </span>
              </div>
              <div className="grid-comparison">
                {query.state.value.grids.map((grid) => (
                  <GridPanel
                    key={grid.kind}
                    grid={grid}
                    scale={
                      query.state.status === 'ready' ? query.state.value.scale : { min: 0, max: 1 }
                    }
                    unit={info.unit}
                  />
                ))}
              </div>
              <div className="lab-result-notes">
                <DataProvenance metadata={query.state.value.metadata} />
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
                La entrada simulada promedia muestras del mismo campo sintético que genera la
                salida. No son dos imágenes aleatorias y no demuestran mejora de precisión del
                modelo real.
              </p>
            </Panel>
            <Panel title="Trazabilidad y límites">
              <dl className="compact-dl">
                <div>
                  <dt>Coordenadas oficiales</dt>
                  <dd>Pendientes de verificar</dd>
                </div>
                <div>
                  <dt>Emisión / generación real</dt>
                  <dd>No disponible</dd>
                </div>
                <div>
                  <dt>Versión del modelo real</dt>
                  <dd>
                    {information.state.status === 'ready'
                      ? (information.state.value.modelVersion ?? 'Sin conectar')
                      : 'No disponible'}
                  </dd>
                </div>
                <div>
                  <dt>Métricas reales</dt>
                  <dd>
                    {information.state.status === 'ready' && information.state.value.metrics
                      ? 'Disponibles'
                      : 'No disponibles'}
                  </dd>
                </div>
              </dl>
            </Panel>
          </div>
          <Notice warning>
            Mayor resolución espacial no garantiza mayor exactitud. Esta demostración no representa
            resultados del modelo de Kaggle ni una cobertura geográfica validada.
          </Notice>
        </>
      )}
    </div>
  );
}
