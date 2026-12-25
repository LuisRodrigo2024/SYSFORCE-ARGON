import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Clock3, Droplet, MapPin, Search, Thermometer, Wind } from 'lucide-react';
import { usePlanning } from '../app/planning-context';
import { useQuery } from '../hooks/use-query';
import { productService, usesWeatherDemoApi } from '../services/product-service';
import { firstDemoDeparture } from '../features/planning/demo-departure';
import {
  Field,
  Notice,
  PageHeading,
  Panel,
  Value,
  DataProvenance,
  ReadingTransition,
} from '../components/ui/Operational';
import { Badge } from '../components/ui/primitives';
import { TimeField } from '../components/ui/TimeField';
import { TerrainArt } from '../components/tourism/TerrainArt';
import { StageTiming } from '../components/tourism/StageRelief';
import { RouteTerrain } from '../components/tourism/RoutePanorama';
import { getStagePlace } from '../components/tourism/panorama-pilot';
import { Feedback } from '../components/feedback/Feedback';
import { formatDuration } from '../lib/format';
import { localToIso } from '../lib/time';
import { forecastDateBounds, hasForecastAvailability } from '../lib/availability';

const windDirections = [
  'norte',
  'noreste',
  'este',
  'sureste',
  'sur',
  'suroeste',
  'oeste',
  'noroeste',
];

export function Explorer() {
  const { data, retryCatalog, retryAvailability, planItinerary } = usePlanning();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const showTerrain = params.get('vista') === '360';
  const terrainPanel = useRef<HTMLElement>(null);
  const [search, setSearch] = useState('');
  const [kind, setKind] = useState('all');
  const [stageId, setStageId] = useState('');
  const [date, setDate] = useState('');
  const [chosenTime, setTime] = useState('');
  const selectedId =
    params.get('itinerario') ?? (data.status === 'ready' ? data.catalog[0]?.id : '');
  const selected =
    data.status === 'ready' ? data.catalog.find((item) => item.id === selectedId) : undefined;
  const currentStage =
    selected?.stages.find((stage) => stage.id === stageId) ?? selected?.stages[0];
  const stagePlace = selected && currentStage && getStagePlace(selected.id, currentStage.id);
  const currentIndex = selected?.stages.findIndex((stage) => stage.id === currentStage?.id) ?? -1;
  const availability = data.status === 'ready' ? data.availability : null;
  const forecastAvailable = availability ? hasForecastAvailability(availability) : false;
  const dateBounds = availability ? forecastDateBounds(availability) : null;
  const departure =
    usesWeatherDemoApi && selected && availability && forecastAvailable
      ? firstDemoDeparture(availability, selected.durationMinutes)
      : null;
  const selectedDate =
    date || departure?.date || (forecastAvailable ? (availability?.suggestedDate ?? '') : '');
  const time = chosenTime || departure?.time || '09:00';
  const loader = useCallback(
    (signal: AbortSignal) =>
      forecastAvailable && selected && currentStage && localToIso(selectedDate, time)
        ? productService.getLocalWeather(
            { itineraryId: selected.id, stageId: currentStage.id, date: selectedDate, time },
            signal,
          )
        : Promise.resolve(null),
    [forecastAvailable, selected, currentStage, selectedDate, time],
  );
  const weather = useQuery(loader);
  useEffect(() => {
    if (showTerrain) terrainPanel.current?.scrollIntoView({ block: 'start' });
  }, [showTerrain, data.status]);
  if (data.status === 'loading')
    return (
      <div className="page">
        <Feedback kind="loading" message="Cargando itinerarios…" />
      </div>
    );
  if (data.status === 'error')
    return (
      <div className="page">
        <Feedback kind="error" message={data.error.message} onRetry={retryCatalog} />
      </div>
    );
  const filtered = data.catalog.filter(
    (item) =>
      item.name.toLocaleLowerCase('es').includes(search.toLocaleLowerCase('es')) &&
      (kind === 'all' || item.kind === kind),
  );
  const sample = weather.state.status === 'ready' ? weather.state.value : null;
  const condition = sample?.condition;
  const windSource =
    condition && condition.windKmh > 0 && Number.isFinite(condition.windDirectionDegrees)
      ? windDirections[Math.round(condition.windDirectionDegrees / 45) % 8]
      : undefined;
  const pointReading = (
    <div
      className="point-reading"
      aria-live="polite"
      aria-busy={weather.state.status === 'loading'}
    >
      {weather.state.status === 'loading' && (
        <p className="panorama-weather-status">Actualizando…</p>
      )}
      {weather.state.status === 'error' && (
        <Feedback
          kind="error"
          message={weather.state.error.message}
          onRetry={weather.state.error.retryable ? weather.retry : undefined}
        />
      )}

      {condition && (
        <ReadingTransition className="local-weather-result">
          <dl className="panorama-weather-values">
            <div title="Temperatura estimada">
              <dt className="sr-only">Temperatura estimada</dt>
              <dd>
                <Thermometer size={15} aria-hidden="true" />
                <span>
                  <Value value={condition.temperatureC} unit="°C" />
                </span>
              </dd>
            </div>
            <div title="Humedad relativa">
              <dt className="sr-only">Humedad relativa</dt>
              <dd>
                <Droplet size={15} aria-hidden="true" />
                <span>
                  <Value value={condition.humidityPct} unit="%" />
                </span>
              </dd>
            </div>
            <div title={windSource ? 'Viento del ' + windSource : 'Velocidad del viento'}>
              <dt className="sr-only">{windSource ? 'Viento del ' + windSource : 'Viento'}</dt>
              <dd>
                <Wind size={15} aria-hidden="true" />
                <span>
                  <Value value={condition.windKmh} unit="km/h" />
                </span>
              </dd>
            </div>
          </dl>
          {!stagePlace && sample && <DataProvenance metadata={sample.metadata} />}
        </ReadingTransition>
      )}
      {weather.state.status === 'ready' &&
        weather.state.value &&
        !weather.state.value.condition && <Notice warning>{weather.state.value.reason}</Notice>}
    </div>
  );
  return (
    <div className="page operational-page explorer-page">
      <PageHeading
        id="S02"
        title="Explorador de itinerarios"
        description="Conoce el recorrido, revisa sus etapas y consulta condiciones antes de configurar una salida."
      />
      <Notice>
        Catálogo de itinerarios de referencia. Consulta las marcas de procedencia para distinguir
        información de demostración y datos meteorológicos reales; el acceso de cada recorrido queda
        por verificar.
      </Notice>
      {!forecastAvailable && (
        <Notice warning>
          El pronóstico meteorológico no está disponible. Puedes seguir revisando el catálogo, las
          etapas y los panoramas. Los datos no se sustituyen por valores inventados.
          <div>
            <button type="button" className="button button-secondary" onClick={retryAvailability}>
              Reintentar disponibilidad
            </button>
          </div>
        </Notice>
      )}
      <div className="explorer-grid">
        <aside className="catalog-sidebar">
          <Panel title="Buscar un recorrido">
            <Field label="Buscar itinerarios" htmlFor="catalog-search">
              <div className="search-input">
                <Search size={17} aria-hidden="true" />
                <input
                  id="catalog-search"
                  type="search"
                  placeholder="Nombre del itinerario"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
            </Field>
            <Field label="Tipo de itinerario" htmlFor="catalog-kind">
              <select
                id="catalog-kind"
                value={kind}
                onChange={(event) => setKind(event.target.value)}
              >
                <option value="all">Todos los tipos</option>
                {[...new Set(data.catalog.map((item) => item.kind))].map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </Field>
            <p className="muted">{filtered.length} itinerarios encontrados</p>
          </Panel>
          <div className="catalog-options" data-guide-target="choose-itinerary">
            {filtered.map((item) => (
              <button
                type="button"
                key={item.id}
                className={`catalog-option ${item.id === selectedId ? 'selected' : ''}`}
                aria-pressed={item.id === selectedId}
                data-guide-choice={item.name}
                onClick={() => {
                  setParams({ itinerario: item.id }, { replace: true });
                }}
              >
                <span>{item.kind}</span>
                <strong>{item.name}</strong>
                <p>{item.description}</p>
                <div>
                  <Clock3 size={14} aria-hidden="true" />
                  {formatDuration(item.durationMinutes)} · {item.stages.length} etapas
                </div>
                <small>Cobertura por verificar</small>
              </button>
            ))}
          </div>
          {!filtered.length && (
            <Feedback kind="empty" message="No hay itinerarios que coincidan con tu búsqueda." />
          )}
        </aside>
        <div className="itinerary-detail">
          {!selected ? (
            <Feedback
              kind="empty"
              message="La referencia seleccionada no existe en el catálogo de demostración."
            />
          ) : (
            <>
              <section className="itinerary-detail-hero">
                <div className="detail-terrain">
                  <TerrainArt variant={selected.illustration} />
                </div>
                <div>
                  <Badge tone={selected.coverage === 'verified' ? 'info' : 'demo'}>
                    {selected.coverage === 'verified'
                      ? 'Itinerario verificado'
                      : 'Itinerario de referencia'}
                  </Badge>
                  <h2>{selected.name}</h2>
                  <p>{selected.description}</p>
                  <span>
                    <Clock3 size={15} aria-hidden="true" />
                    {formatDuration(selected.durationMinutes)} estimadas · {selected.stages.length}{' '}
                    etapas
                  </span>
                  <button
                    type="button"
                    className="button button-primary"
                    data-guide-target="plan-itinerary"
                    onClick={() => {
                      planItinerary(selected.id, { date: selectedDate, time });
                      navigate('/planificar');
                    }}
                  >
                    Planificar este itinerario
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </div>
              </section>
              <Panel
                className="explorer-query-toolbar"
                title="Fecha y hora de consulta"
                subtitle="Selecciona cuándo quieres consultar las condiciones en cada punto. Hora de Perú."
              >
                <div className="explorer-time-fields">
                  <Field label="Fecha · Perú" htmlFor="weather-date">
                    <input
                      id="weather-date"
                      type="date"
                      disabled={!forecastAvailable}
                      min={dateBounds?.min}
                      max={dateBounds?.max}
                      value={selectedDate}
                      onChange={(event) => setDate(event.target.value)}
                    />
                  </Field>
                  <TimeField
                    id="weather-time"
                    label="Hora · Perú"
                    value={time}
                    disabled={!forecastAvailable}
                    onChange={setTime}
                  />
                </div>
              </Panel>
              <div className="stage-workspace">
                <Panel
                  className="stage-navigation-panel"
                  title="Etapas del recorrido"
                  subtitle="Selecciona un punto para actualizar la vista."
                >
                  <ol className="stage-timeline">
                    {selected.stages.map((stage, index) => (
                      <li key={stage.id}>
                        <button
                          type="button"
                          onClick={() => setStageId(stage.id)}
                          aria-pressed={currentStage?.id === stage.id}
                        >
                          <span className="stage-index">{index + 1}</span>
                          <span>
                            <strong>{stage.name}</strong>
                            <small>+ {formatDuration(stage.elapsedMinutes)} desde la salida</small>
                          </span>
                          <MapPin size={16} aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ol>
                  <p className="muted">{selected.source} Cobertura por verificar.</p>
                </Panel>
                <Panel className="stage-conditions-panel" title="Detalle de la etapa">
                  {currentStage && (
                    <StageTiming
                      name={currentStage.name}
                      elapsedMinutes={currentStage.elapsedMinutes}
                      nextElapsedMinutes={selected.stages[currentIndex + 1]?.elapsedMinutes}
                      durationMinutes={selected.durationMinutes}
                      index={currentIndex}
                      total={selected.stages.length}
                    />
                  )}
                  {currentStage && stagePlace ? (
                    <RouteTerrain
                      panelRef={terrainPanel}
                      point={stagePlace}
                      stageNumber={currentIndex + 1}
                      reading={pointReading}
                      provenance={
                        sample?.condition && <DataProvenance metadata={sample.metadata} />
                      }
                    />
                  ) : (
                    pointReading
                  )}
                </Panel>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
