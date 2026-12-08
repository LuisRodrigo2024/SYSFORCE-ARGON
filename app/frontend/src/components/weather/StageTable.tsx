import type { StageEvaluation } from '../../types/domain';
import { formatDuration, formatLimaDate } from '../../lib/format';
import { preferenceLabels } from '../../config/weather';
import { Value } from '../ui/Operational';

export function StageTable({ stages }: { stages: StageEvaluation[] }) {
  return (
    <>
      <div
        className="table-scroll desktop-stage-table"
        tabIndex={0}
        role="region"
        aria-label="Tabla de condiciones por etapa"
      >
        <table className="weather-table">
          <caption>Hora estimada de paso y muestra horaria utilizada · America/Lima</caption>
          <thead>
            <tr>
              <th scope="col">Etapa / avance</th>
              <th scope="col">Paso previsto</th>
              <th scope="col">Hora válida</th>
              <th scope="col">Temp. °C</th>
              <th scope="col">RH %</th>
              <th scope="col">Viento km/h</th>
              <th scope="col">Datos / preferencias</th>
            </tr>
          </thead>
          <tbody>
            {stages.map((stage) => (
              <tr key={stage.stageId} className={stage.condition ? '' : 'missing-row'}>
                <th scope="row">
                  {stage.name}
                  <small>
                    + {formatDuration(stage.elapsedMinutes)}
                    {stage.syntheticCell && (
                      <>
                        {' '}
                        · celda de grilla {stage.syntheticCell.row}, {stage.syntheticCell.column}
                      </>
                    )}
                  </small>
                </th>
                <td>{formatLimaDate(stage.estimatedAt)}</td>
                <td>{formatLimaDate(stage.metadata.validAt)}</td>
                <td>
                  <Value value={stage.condition?.temperatureC ?? null} />
                </td>
                <td>
                  <Value value={stage.condition?.humidityPct ?? null} />
                </td>
                <td>
                  <Value value={stage.condition?.windKmh ?? null} />
                  {stage.condition && (
                    <small>Desde {Math.round(stage.condition.windDirectionDegrees)}°</small>
                  )}
                </td>
                <td>
                  <span
                    className={`status-text ${stage.preference === 'outside' ? 'status-attention' : ''}`}
                  >
                    {stage.condition ? preferenceLabels[stage.preference] : 'Sin información'}
                  </span>
                  <small>{stage.reason ?? stage.preferenceReasons.join(' ')}</small>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mobile-stage-list">
        {stages.map((stage) => (
          <article key={stage.stageId}>
            <h3>
              {stage.name}
              <span>+ {formatDuration(stage.elapsedMinutes)}</span>
            </h3>
            <p>Paso: {formatLimaDate(stage.estimatedAt)}</p>
            <p>Muestra: {formatLimaDate(stage.metadata.validAt)}</p>
            <div className="mobile-weather-values">
              <span>
                <Value value={stage.condition?.temperatureC ?? null} unit="°C" />
              </span>
              <span>
                <Value value={stage.condition?.humidityPct ?? null} unit="%" />
              </span>
              <span>
                <Value value={stage.condition?.windKmh ?? null} unit="km/h" />
              </span>
            </div>
            <p className="status-text">
              {stage.condition ? preferenceLabels[stage.preference] : 'Sin información'}
            </p>
            {stage.reason && <p>{stage.reason}</p>}
            {stage.preferenceReasons.length > 0 && <p>{stage.preferenceReasons.join(' ')}</p>}
          </article>
        ))}
      </div>
    </>
  );
}
