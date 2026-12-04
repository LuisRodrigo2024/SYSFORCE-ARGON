import { Database, Info } from 'lucide-react';
import type { ForecastAvailability } from '../../types/domain';
import { formatLimaDate } from '../../lib/format';

export function ForecastProvenance({ availability }: { availability: ForecastAvailability }) {
  return (
    <section className="provenance" aria-labelledby="data-title">
      <div className="provenance-title">
        <Database size={20} aria-hidden="true" />
        <div>
          <h2 id="data-title">Estado de la información</h2>
          <p>
            {availability.isDemo || availability.state === 'not_queried'
              ? 'Aún no se ha consultado un pronóstico real.'
              : availability.state === 'unavailable'
                ? 'Pronóstico no disponible.'
                : 'Pronóstico disponible.'}
          </p>
        </div>
      </div>
      <dl>
        <div>
          <dt>Fuente meteorológica</dt>
          <dd>{availability.source ?? 'Sin conectar'}</dd>
        </div>
        <div>
          <dt>Última emisión</dt>
          <dd>{formatLimaDate(availability.issuedAt)}</dd>
        </div>
        <div>
          <dt>Hora de la interfaz</dt>
          <dd>Perú · UTC−5</dd>
        </div>
      </dl>
      <p className="provenance-note">
        <Info size={15} aria-hidden="true" />
        La información apoya la planificación; no certifica la seguridad ni el acceso a una ruta.
      </p>
    </section>
  );
}
