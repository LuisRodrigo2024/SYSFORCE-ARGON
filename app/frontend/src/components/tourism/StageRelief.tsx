import { Clock3, Flag } from 'lucide-react';
import { formatDuration } from '../../lib/format';

export function StageTiming({
  name,
  elapsedMinutes,
  nextElapsedMinutes,
  durationMinutes,
  index,
  total,
}: {
  name: string;
  elapsedMinutes: number;
  nextElapsedMinutes?: number;
  durationMinutes: number;
  index: number;
  total: number;
}) {
  const progress =
    durationMinutes > 0 ? Math.min(100, (100 * elapsedMinutes) / durationMinutes) : 0;
  const remaining = Math.max(0, durationMinutes - elapsedMinutes);

  return (
    <section className="stage-timing" aria-labelledby="stage-timing-name">
      <div className="stage-timing-heading">
        <h3 id="stage-timing-name">{name}</h3>
        <span>
          Etapa {index + 1} de {total}
        </span>
      </div>
      <div className="stage-timing-rail" aria-hidden="true">
        <span style={{ width: progress + '%' }} />
      </div>
      <dl className="stage-timing-metrics">
        <div>
          <dt>
            <Clock3 size={16} aria-hidden="true" /> Desde la salida
          </dt>
          <dd>{formatDuration(elapsedMinutes)}</dd>
        </div>
        {nextElapsedMinutes !== undefined && (
          <div>
            <dt>Hasta la siguiente etapa</dt>
            <dd>{formatDuration(nextElapsedMinutes - elapsedMinutes)}</dd>
          </div>
        )}
        <div>
          <dt>
            <Flag size={16} aria-hidden="true" /> Hasta el final
          </dt>
          <dd>{formatDuration(remaining)}</dd>
        </div>
      </dl>
    </section>
  );
}
