import {
  ArrowRight,
  ArrowUpRight,
  Compass,
  GitCompareArrows,
  MapPin,
  Route,
  SlidersHorizontal,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ActionLink, SectionHeading } from '../components/ui/primitives';
import { TerrainArt } from '../components/tourism/TerrainArt';
import { ItineraryCard } from '../components/tourism/ItineraryCard';
import { ResolutionStory } from '../components/weather/ResolutionStory';
import { ForecastProvenance } from '../components/weather/ForecastProvenance';
import { Feedback } from '../components/feedback/Feedback';
import { useOperationCenter } from '../hooks/use-operation-center';

export function OperationsCenter() {
  const { state, retry } = useOperationCenter();
  return (
    <div className="page home-page">
      <div className="page-context">
        <span>
          <span className="context-dot" />
          CENTRO DE OPERACIONES
        </span>
        <span>
          <MapPin size={13} aria-hidden="true" /> Cordillera Blanca, Perú
        </span>
      </div>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow">UNA MEJOR PERSPECTIVA PARA TU PRÓXIMA SALIDA</p>
          <h1 id="hero-title">
            Cada etapa cuenta.
            <br />
            <span>
              Planifica con
              <br />
              inteligencia meteorológica.
            </span>
          </h1>
          <p className="hero-description">
            Explora las condiciones previstas a lo largo de un itinerario y compara alternativas de
            salida, con el detalle que necesita tu operación.
          </p>
          <div className="hero-actions">
            <ActionLink to="/planificar">Planificar operación</ActionLink>
            <ActionLink to="/explorar" secondary>
              Explorar itinerarios
            </ActionLink>
          </div>
          <p className="hero-footnote">
            Ubicación y hora de paso. Una perspectiva para cada etapa.
          </p>
        </div>
        <div className="hero-art">
          <TerrainArt hero />
          <div className="art-heading">
            <span>UNA MIRADA AL TERRITORIO</span>
            <span>01 / ARGON</span>
          </div>
          <div className="art-callout">
            <Route size={18} aria-hidden="true" />
            <div>
              <strong>
                El recorrido cambia.
                <br />
                Las condiciones también.
              </strong>
              <span>Evalúa por etapa y hora de paso.</span>
            </div>
          </div>
          <span className="terrain-caption">Territorio · Tiempo · Decisión</span>
          <span className="hero-art-caption">
            Ilustración conceptual · No es un mapa ni un pronóstico
          </span>
        </div>
      </section>
      <section className="workflow-strip" aria-label="Capacidades del producto">
        {[
          {
            icon: Compass,
            title: 'Explora el territorio',
            text: 'Conoce itinerarios y etapas.',
            to: '/explorar',
          },
          {
            icon: SlidersHorizontal,
            title: 'Define tu operación',
            text: 'Configura horarios y preferencias.',
            to: '/planificar',
          },
          {
            icon: GitCompareArrows,
            title: 'Compara perspectivas',
            text: 'Revisa alternativas por etapa.',
            to: '/comparar',
          },
        ].map(({ icon: Icon, title, text, to }, index) => (
          <Link to={to} key={to}>
            <span className="workflow-number">0{index + 1}</span>
            <Icon size={23} strokeWidth={1.5} aria-hidden="true" />
            <span>
              <strong>{title}</strong>
              <small>{text}</small>
            </span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        ))}
      </section>
      <section className="catalog-section" aria-labelledby="catalog-title">
        <SectionHeading eyebrow="EL RECORRIDO EMPIEZA AQUÍ" title="Itinerarios de referencia">
          <Link to="/explorar" className="text-link">
            Explorar catálogo <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </SectionHeading>
        <p id="catalog-title" className="section-description">
          Ejemplos ficticios para explorar la experiencia. La cobertura y los tiempos aún no están
          verificados.
        </p>
        {state.status === 'loading' && (
          <Feedback kind="loading" message="Cargando catálogo de demostración…" />
        )}
        {state.status === 'error' && (
          <Feedback kind="error" message={state.error.message} onRetry={retry} />
        )}
        {state.status === 'ready' &&
          (state.itineraries.length ? (
            <div className="itinerary-grid">
              {state.itineraries.map((itinerary) => (
                <ItineraryCard key={itinerary.id} itinerary={itinerary} />
              ))}
            </div>
          ) : (
            <Feedback kind="empty" message="No hay itinerarios disponibles en el catálogo." />
          ))}
      </section>
      <ResolutionStory />
      {state.status === 'ready' && <ForecastProvenance availability={state.availability} />}
    </div>
  );
}
