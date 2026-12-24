import {
  ArrowRight,
  ArrowUpRight,
  Compass,
  GitCompareArrows,
  MapPin,
  Clock3,
  SlidersHorizontal,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { formatDuration } from '../lib/format';
import { Link } from 'react-router-dom';
import { ActionLink, SectionHeading } from '../components/ui/primitives';
import { ItineraryCard } from '../components/tourism/ItineraryCard';
import { ResolutionStory } from '../components/weather/ResolutionStory';
import { ForecastProvenance } from '../components/weather/ForecastProvenance';
import { Feedback } from '../components/feedback/Feedback';
import { useOperationCenter } from '../hooks/use-operation-center';

export function OperationsCenter() {
  const { state, retry } = useOperationCenter();
  const reducedMotion = useReducedMotion();
  const reveal =
    reducedMotion || !('IntersectionObserver' in window)
      ? { initial: false as const }
      : {
          initial: { opacity: 0.78, y: 14 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: false, amount: 0.12 },
          transition: { duration: 0.42, ease: 'easeOut' as const },
        };
  const [routeIndex, setRouteIndex] = useState(0);
  const routes = state.status === 'ready' ? state.itineraries : [];
  const route = routes[routeIndex] ?? routes[0];
  return (
    <div className="page home-page">
      <section className="expedition-hero" aria-labelledby="hero-title">
        <div className="expedition-image" aria-hidden="true">
          <img
            src="/images/cordillera-editorial.jpg"
            alt=""
            fetchPriority="high"
            width="2000"
            height="1125"
          />
        </div>
        <div className="expedition-topline">
          <span>
            <span className="hero-status-dot" /> Perspectiva meteorológica
          </span>
          <span>
            <MapPin size={14} aria-hidden="true" /> Cordillera Blanca, Perú
          </span>
        </div>
        <div className="expedition-content">
          <h1 id="hero-title">
            Planifica tu salida
            <br />
            <em>a la cordillera.</em>
          </h1>
          <p className="expedition-description">
            Compara horarios de salida y consulta temperatura, humedad y viento a la hora de paso
            por cada etapa.
          </p>
          <div className="hero-actions">
            <ActionLink to="/planificar">Planificar operación</ActionLink>
            <ActionLink to="/explorar" secondary>
              Explorar itinerarios
            </ActionLink>
            <ActionLink to="/acompanante-demo" secondary>
              Probar acompañante
            </ActionLink>
          </div>
        </div>
        {route && (
          <aside className="trail-console" aria-label="Vista previa del itinerario">
            <header>
              <span>Itinerarios de muestra</span>
              <Compass size={19} aria-hidden="true" />
            </header>
            <div className="trail-switch">
              {routes.map((item, index) => (
                <button
                  key={item.id}
                  aria-pressed={item.id === route.id}
                  aria-label={item.name}
                  onClick={() => setRouteIndex(index)}
                >
                  {item.kind}
                </button>
              ))}
            </div>
            <motion.div
              key={route.id}
              initial={reducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24 }}
              className="trail-reading"
              aria-live="polite"
            >
              <h2>{route.name}</h2>
              <p>
                <Clock3 size={15} /> {formatDuration(route.durationMinutes)} estimadas ·{' '}
                {route.stages.length} etapas
              </p>
              <ol>
                {route.stages.map((stage) => (
                  <li key={stage.id}>
                    <span>{stage.name}</span>
                    <time>+{formatDuration(stage.elapsedMinutes)}</time>
                  </li>
                ))}
              </ol>
            </motion.div>
            <Link to={`/explorar?itinerario=${route.id}`}>
              Consultar etapas <ArrowUpRight size={17} />
            </Link>
          </aside>
        )}
      </section>
      <motion.section
        className="workflow-strip home-reveal"
        aria-label="Capacidades del producto"
        {...reveal}
      >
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
      </motion.section>
      <motion.section
        className="catalog-section home-reveal"
        id="itinerarios"
        aria-labelledby="catalog-title"
        {...reveal}
      >
        <SectionHeading
          eyebrow="Catálogo de demostración"
          title="Recorridos de la Cordillera Blanca"
        >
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
      </motion.section>
      <motion.div className="home-reveal" {...reveal}>
        <ResolutionStory />
      </motion.div>
      {state.status === 'ready' && <ForecastProvenance availability={state.availability} />}
      <p className="editorial-credit">
        Paisaje de referencia, no asociado a los itinerarios ficticios.{' '}
        <a href="https://unsplash.com/photos/N97jniAtnpk" target="_blank" rel="noreferrer">
          Fotografía: Unsplash
        </a>
      </p>
    </div>
  );
}
