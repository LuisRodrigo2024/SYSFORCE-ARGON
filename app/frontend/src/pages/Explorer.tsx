import { useCallback, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Clock3, MapPin, Search } from 'lucide-react';
import { usePlanning } from '../app/planning-context';
import { useQuery } from '../hooks/use-query';
import { productService } from '../services/product-service';
import {
  Field,
  Notice,
  PageHeading,
  Panel,
  Value,
  DataProvenance,
} from '../components/ui/Operational';
import { Badge } from '../components/ui/primitives';
import { TerrainArt } from '../components/tourism/TerrainArt';
import { Feedback } from '../components/feedback/Feedback';
import { formatDuration, formatLimaDate } from '../lib/format';
import { localParts } from '../lib/time';
import type { LocalWeatherRequest } from '../types/domain';

export function Explorer() {
  const { data, retryCatalog, planItinerary } = usePlanning();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [kind, setKind] = useState('all');
  const [stageId, setStageId] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('09:00');
  const [request, setRequest] = useState<LocalWeatherRequest | null>(null);
  const selectedId =
    params.get('itinerario') ?? (data.status === 'ready' ? data.catalog[0]?.id : '');
  const selected =
    data.status === 'ready' ? data.catalog.find((item) => item.id === selectedId) : undefined;
  const currentStage =
    selected?.stages.find((stage) => stage.id === stageId) ?? selected?.stages[0];
  const selectedDate = date || (data.status === 'ready' ? data.availability.suggestedDate : '');
  const loader = useCallback(
    (signal: AbortSignal) =>
      request && request.itineraryId === selectedId
        ? productService.getLocalWeather(request, signal)
        : Promise.resolve(null),
    [request, selectedId],
  );
  const weather = useQuery(loader);
  const result = weather.state.status === 'ready' ? weather.state.value : null;
  const queryChanged =
    request?.itineraryId === selectedId &&
    (request.stageId !== currentStage?.id ||
      request.date !== selectedDate ||
      request.time !== time);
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
  return (
    <div className="page operational-page">
      <PageHeading
        id="S02"
        title="Explorador de itinerarios"
        description="Conoce el recorrido, revisa sus etapas y consulta condiciones antes de configurar una salida."
      />
      <Notice>
        Catálogo de demostración. Los nombres, etapas y tiempos son ficticios; la cobertura,
        elevación, coordenadas y acceso reales no se han verificado.
      </Notice>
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
          <div className="catalog-options">
            {filtered.map((item) => (
              <button
                type="button"
                key={item.id}
                className={`catalog-option ${item.id === selectedId ? 'selected' : ''}`}
                aria-pressed={item.id === selectedId}
                onClick={() => {
                  setParams({ itinerario: item.id });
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
                  <Badge tone="demo">Ejemplo ficticio seleccionado</Badge>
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
                    onClick={() => {
                      planItinerary(selected.id);
                      navigate('/planificar');
                    }}
                  >
                    Planificar este itinerario
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </div>
              </section>
              <Panel
                title="Etapas del recorrido"
                subtitle="Secuencia esquemática, no una geometría geográfica. Selecciona una etapa para consultarla."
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
                <p className="muted">
                  {selected.source} Elevación y coordenadas oficiales: no disponibles. Cobertura por
                  verificar.
                </p>
              </Panel>
              <Panel
                title="Meteorología localizada"
                subtitle="Consulta una etapa a una fecha y hora específicas; usa la misma fuente sintética que el comparador."
              >
                <form
                  noValidate
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (currentStage)
                      setRequest({
                        itineraryId: selected.id,
                        stageId: currentStage.id,
                        date: selectedDate,
                        time,
                      });
                  }}
                >
                  <div className="local-query-fields">
                    <Field label="Etapa a consultar" htmlFor="weather-stage">
                      <select
                        id="weather-stage"
                        value={currentStage?.id ?? ''}
                        onChange={(event) => setStageId(event.target.value)}
                      >
                        {selected.stages.map((stage) => (
                          <option key={stage.id} value={stage.id}>
                            {stage.name}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Fecha de consulta" htmlFor="weather-date">
                      <input
                        id="weather-date"
                        type="date"
                        min={localParts(data.availability.validFrom!).date}
                        max={localParts(data.availability.validTo!).date}
                        value={selectedDate}
                        onChange={(event) => setDate(event.target.value)}
                      />
                    </Field>
                    <Field label="Hora de consulta · Perú" htmlFor="weather-time">
                      <input
                        id="weather-time"
                        type="time"
                        value={time}
                        onChange={(event) => setTime(event.target.value)}
                      />
                    </Field>
                  </div>
                  <button
                    type="submit"
                    className="button button-primary"
                    disabled={weather.state.status === 'loading'}
                  >
                    Consultar condiciones
                  </button>
                </form>
                {queryChanged && (
                  <Notice warning>
                    Los campos cambiaron. El resultado corresponde a la consulta anterior; consulta
                    de nuevo para actualizarlos.
                  </Notice>
                )}
                {weather.state.status === 'loading' && (
                  <Feedback kind="loading" message="Consultando muestra de la etapa…" />
                )}
                {weather.state.status === 'error' && (
                  <Feedback
                    kind="error"
                    message={weather.state.error.message}
                    onRetry={weather.state.error.retryable ? weather.retry : undefined}
                  />
                )}
                {weather.state.status === 'ready' && !weather.state.value && (
                  <p className="muted initial-query">
                    Selecciona una etapa y consulta para ver las condiciones. Todavía no hay una
                    consulta puntual.
                  </p>
                )}
                {weather.state.status === 'ready' && weather.state.value && (
                  <div className="local-weather-result">
                    <h3>{selected.stages.find((stage) => stage.id === result?.stageId)?.name}</h3>
                    <p>
                      Consulta: {formatLimaDate(weather.state.value.estimatedAt)} · Muestra:{' '}
                      {formatLimaDate(weather.state.value.metadata.validAt)} · Perú
                    </p>
                    {weather.state.value.condition ? (
                      <>
                        <dl className="weather-metrics">
                          <div>
                            <dt>Temperatura</dt>
                            <dd>
                              <Value value={weather.state.value.condition.temperatureC} unit="°C" />
                            </dd>
                          </div>
                          <div>
                            <dt>Humedad relativa</dt>
                            <dd>
                              <Value value={weather.state.value.condition.humidityPct} unit="%" />
                            </dd>
                          </div>
                          <div>
                            <dt>Viento</dt>
                            <dd>
                              <Value value={weather.state.value.condition.windKmh} unit="km/h" />
                            </dd>
                          </div>
                        </dl>
                        <p>
                          Viento desde{' '}
                          {Math.round(weather.state.value.condition.windDirectionDegrees)}° · Sin
                          información de ráfagas.
                        </p>
                      </>
                    ) : (
                      <Notice warning>{weather.state.value.reason}</Notice>
                    )}
                    <DataProvenance metadata={weather.state.value.metadata} />
                    <p className="muted">
                      Hora completa anterior, sin interpolación. No se infieren precipitaciones,
                      cierres ni condiciones de seguridad.
                    </p>
                  </div>
                )}
              </Panel>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
