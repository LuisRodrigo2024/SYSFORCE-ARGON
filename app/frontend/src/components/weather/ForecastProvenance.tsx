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
            {availability.state === 'unavailable'
              ? availability.isDemo === true
                ? 'Pronóstico no disponible en el escenario de demostración.'
                : 'Pronóstico no disponible en este momento.'
              : availability.state === 'not_queried'
                ? availability.isDemo === true
                  ? 'Aún no se ha consultado un pronóstico real.'
                  : 'Todavía no se ha consultado el pronóstico.'
                : availability.isDemo === true
                  ? 'Pronóstico de demostración disponible.'
                  : availability.isDemo === false
                    ? 'Pronóstico real disponible.'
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
