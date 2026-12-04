import { ArrowUpRight, Clock3, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Itinerary } from '../../types/domain';
import { formatDuration } from '../../lib/format';
import { Badge } from '../ui/primitives';
import { TerrainArt } from './TerrainArt';

const coverageLabels = {
  pending: 'Cobertura por verificar',
  verified: 'Cobertura verificada',
  outside: 'Fuera de cobertura',
};

export function ItineraryCard({ itinerary }: { itinerary: Itinerary }) {
  return (
    <article className="itinerary-card">
      <div className="itinerary-art">
        <TerrainArt variant={itinerary.illustration} />
        <span className="art-label">Ilustración conceptual</span>
      </div>
      <div className="itinerary-body">
        <div className="itinerary-meta">
          <span>{itinerary.kind}</span>
          {itinerary.isDemo && <Badge tone="demo">Ejemplo ficticio</Badge>}
        </div>
        <h3>
          <Link to={`/explorar?itinerario=${itinerary.id}`}>
            {itinerary.name}
            <ArrowUpRight size={19} aria-hidden="true" />
          </Link>
        </h3>
        <p>{itinerary.description}</p>
        <div className="itinerary-facts">
          <span>
            <Clock3 size={14} aria-hidden="true" />
            {formatDuration(itinerary.durationMinutes)} estimadas
          </span>
          <span>
            <MapPin size={14} aria-hidden="true" />
            {coverageLabels[itinerary.coverage]}
          </span>
        </div>
      </div>
    </article>
  );
}
