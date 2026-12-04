import { ArrowLeft, ArrowRight, CircleDashed, Layers3 } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { futureScreens } from '../config/navigation';
import { ActionLink, Badge } from '../components/ui/primitives';
import { ResolutionStory } from '../components/weather/ResolutionStory';
import { useOperationCenter } from '../hooks/use-operation-center';
import { Feedback } from '../components/feedback/Feedback';

export function ProvisionalPage() {
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const { state, retry } = useOperationCenter();
  const screen = futureScreens[pathname as keyof typeof futureScreens];
  const selectedId = params.get('itinerario');
  const selected = state.status === 'ready' ? state.itineraries.find(item => item.id === selectedId) : undefined;
  return <div className="page provisional-page"><Link to="/" className="text-link back-link"><ArrowLeft size={16} aria-hidden="true"/>Centro de operaciones</Link>
    <div className="provisional-heading"><p className="eyebrow">{screen.id} / ESPACIO DE TRABAJO</p><Badge tone="demo">Vista provisional · En desarrollo</Badge><h1>{screen.title}</h1><p>{screen.intro}</p></div>
    <section className="provisional-content"><div className="provisional-icon"><Layers3 size={31} strokeWidth={1.4} aria-hidden="true"/></div><h2>La base está lista.<br/>El siguiente paso es darle funcionalidad.</h2><p>Esta vista reserva el espacio para el siguiente encargo. Aún no realiza consultas meteorológicas, evaluaciones ni comparaciones.</p>
      <ul className="planned-capabilities">{screen.needs.map(need => <li key={need}><CircleDashed size={17} aria-hidden="true"/>{need}</li>)}</ul>
      {selectedId && state.status === 'loading' && <Feedback kind="loading" message="Consultando referencia seleccionada…"/>}
      {selectedId && state.status === 'error' && <Feedback kind="error" message={state.error.message} onRetry={retry}/>}
      {selected && <aside className="selected-reference"><Badge tone="demo">Ejemplo ficticio seleccionado</Badge><h3>{selected.name}</h3><p>{selected.description}</p><p>{selected.source}</p><span>Cobertura por verificar · Coordenadas no disponibles</span></aside>}
      {selectedId && state.status === 'ready' && !selected && <Feedback kind="empty" message="La referencia seleccionada no existe en el catálogo de demostración."/>}
      <ActionLink to={screen.next}>{screen.nextLabel}</ActionLink>
    </section>
    {pathname === '/laboratorio' && <ResolutionStory/>}
    <details className="team-notes"><summary>Notas de integración para el equipo</summary><p>Requerimientos: {screen.rf}.</p><p>Operaciones lógicas: {screen.operations}. No representan endpoints acordados.</p><Link className="text-link" to="/planificar">Revisar el flujo de planificación <ArrowRight size={15} aria-hidden="true"/></Link></details>
  </div>;
}
