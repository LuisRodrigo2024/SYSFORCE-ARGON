import { useState } from 'react';
import type { AlternativeEvaluation } from '../../types/domain';
import { variableInfo } from '../../config/weather';
import { formatLimaDate } from '../../lib/format';
import { Value } from '../ui/Operational';

export function EvolutionChart({
  alternatives,
  variable,
  labels,
}: {
  alternatives: AlternativeEvaluation[];
  variable: 'temperature' | 'humidity' | 'wind';
  labels: Record<string, string>;
}) {
  const [tooltip, setTooltip] = useState<string | null>(null);
  const info = variableInfo[variable];
  const valueOf = (index: number, stageIndex: number) => {
    const condition = alternatives[index].stages[stageIndex].condition;
    return condition
      ? {
          temperature: condition.temperatureC,
          humidity: condition.humidityPct,
          wind: condition.windKmh,
        }[variable]
      : null;
  };
  const values = alternatives.flatMap((a, i) =>
    a.stages.flatMap((_, j) => {
      const value = valueOf(i, j);
      return value === null ? [] : [value];
    }),
  );
  const min = values.length ? Math.floor(Math.min(...values) - 1) : 0;
  const max = values.length ? Math.ceil(Math.max(...values) + 1) : 1;
  const maxMinutes = Math.max(...alternatives.map((a) => a.durationMinutes), 1);
  return (
    <div className="evolution-chart">
      <div className="chart-series">
        {alternatives.map((alternative, index) => {
          const segments: string[][] = [[]];
          const points = alternative.stages.map((stage, stageIndex) => {
            const value = valueOf(index, stageIndex);
            if (value === null) {
              if (segments[segments.length - 1].length) segments.push([]);
              return null;
            }
            const x = 48 + (stage.elapsedMinutes / maxMinutes) * 440;
            const y = 165 - ((value - min) / (max - min)) * 130;
            segments[segments.length - 1].push(`${x},${y}`);
            return { x, y, value, stage };
          });
          return (
            <figure key={alternative.id}>
              <figcaption>
                <span className="series-dot" />
                <strong>Alternativa {labels[alternative.id]}</strong> · {alternative.itineraryName}{' '}
                · {formatLimaDate(alternative.departureAt)}
              </figcaption>
              <svg
                viewBox="0 0 520 220"
                role="group"
                aria-label={`${info.label} por tiempo transcurrido: ${alternative.itineraryName}`}
              >
                {[0, 0.5, 1].map((fraction) => (
                  <g key={fraction}>
                    <path
                      d={`M48 ${165 - fraction * 130}H488`}
                      stroke="#e5e5e5"
                      strokeDasharray="3 4"
                    />
                    <text x="39" y={169 - fraction * 130} textAnchor="end" className="chart-axis">
                      {(min + (max - min) * fraction).toFixed(0)}
                    </text>
                  </g>
                ))}
                {[0, 0.5, 1].map((fraction) => (
                  <text
                    key={fraction}
                    x={48 + fraction * 440}
                    y="185"
                    textAnchor="middle"
                    className="chart-axis"
                  >
                    {((maxMinutes * fraction) / 60).toFixed(1)} h
                  </text>
                ))}
                <text x="48" y="19" className="chart-axis">
                  {info.unit}
                </text>
                <text x="268" y="209" textAnchor="middle" className="chart-axis">
                  Tiempo transcurrido desde la salida
                </text>
                {segments
                  .filter((segment) => segment.length > 1)
                  .map((segment, i) => (
                    <polyline
                      key={i}
                      points={segment.join(' ')}
                      stroke="#202020"
                      strokeWidth="2.5"
                      fill="none"
                    />
                  ))}
                {points.map(
                  (point, i) =>
                    point && (
                      <circle
                        key={i}
                        cx={point.x}
                        cy={point.y}
                        r="5"
                        fill="#202020"
                        stroke="#fff"
                        strokeWidth="2"
                        tabIndex={0}
                        role="img"
                        aria-label={`${point.stage.name}: ${point.value.toFixed(1)} ${info.unit}. Paso ${formatLimaDate(point.stage.estimatedAt)}. Muestra ${formatLimaDate(point.stage.metadata.validAt)}.`}
                        onMouseEnter={() =>
                          setTooltip(
                            `${point.stage.name} · ${formatLimaDate(point.stage.estimatedAt)} · ${point.value.toFixed(1)} ${info.unit}`,
                          )
                        }
                        onFocus={() =>
                          setTooltip(
                            `${point.stage.name} · ${formatLimaDate(point.stage.estimatedAt)} · ${point.value.toFixed(1)} ${info.unit}`,
                          )
                        }
                      >
                        <title>
                          {point.stage.name}: {point.value.toFixed(1)} {info.unit}
                        </title>
                      </circle>
                    ),
                )}
              </svg>
            </figure>
          );
        })}
      </div>
      <p className="chart-tooltip" role="status">
        {tooltip ?? 'Pasa el cursor o enfoca un punto para consultar etapa, hora y valor.'}
      </p>
      <p className="muted">
        Las series usan el mismo eje de tiempo transcurrido y escala de valores. Los huecos
        corresponden a muestras ausentes; no se interpolan.
      </p>
      {values.length === 0 && (
        <p className="field-error">No hay muestras disponibles para graficar.</p>
      )}
      <span className="sr-only">
        Mínimo de escala: <Value value={min} unit={info.unit} />. Máximo:{' '}
        <Value value={max} unit={info.unit} />. Datos completos accesibles en la tabla de etapas.
      </span>
    </div>
  );
}
