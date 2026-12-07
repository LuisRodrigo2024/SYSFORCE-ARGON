import { motion, useReducedMotion } from 'motion/react';
import { Compass, Mountain } from 'lucide-react';

/** Conceptual relief only. The demo catalogue has no verified geographic geometry. */
export function StageRelief({
  name,
  elapsedMinutes,
  index,
  total,
}: {
  name: string;
  elapsedMinutes: number;
  index: number;
  total: number;
}) {
  const reducedMotion = useReducedMotion();
  const points = [
    [28, 140],
    [84, 118],
    [140, 131],
    [198, 78],
    [252, 96],
    [312, 40],
  ];
  const progress = total > 1 ? index / (total - 1) : 0;
  const pointIndex = progress * (points.length - 1);
  const leftIndex = Math.floor(pointIndex);
  const fraction = pointIndex - leftIndex;
  const x =
    points[leftIndex][0] +
    (points[Math.min(leftIndex + 1, points.length - 1)][0] - points[leftIndex][0]) * fraction;
  const y =
    points[leftIndex][1] +
    (points[Math.min(leftIndex + 1, points.length - 1)][1] - points[leftIndex][1]) * fraction;

  return (
    <motion.section
      className="stage-relief"
      aria-labelledby="stage-relief-title"
      initial={reducedMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
    >
      <div className="relief-copy">
        <p className="relief-kicker">
          <Mountain size={15} /> Vista de la etapa{' '}
          <span>
            {index + 1} / {total}
          </span>
        </p>
        <h3 id="stage-relief-title">{name}</h3>
        <p className="relief-elapsed">
          {elapsedMinutes === 0
            ? 'Inicio del recorrido'
            : `A ${Math.floor(elapsedMinutes / 60)} h ${String(elapsedMinutes % 60).padStart(2, '0')} min de la salida`}
        </p>
        <p className="relief-note">
          <Compass size={14} /> Esquema de relieve ilustrativo. El mapa y la elevación reales están
          por verificar.
        </p>
      </div>
      <div className="relief-visual">
        <svg
          viewBox="0 0 340 220"
          role="img"
          aria-label={`Relieve esquemático y ubicación secuencial de ${name}`}
        >
          <defs>
            <linearGradient id="relief-slope" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#d4d4d8" />
              <stop offset="1" stopColor="#707077" />
            </linearGradient>
            <linearGradient id="relief-shadow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#62626a" stopOpacity=".05" />
              <stop offset="1" stopColor="#303036" stopOpacity=".48" />
            </linearGradient>
          </defs>
          <ellipse cx="174" cy="194" rx="151" ry="15" fill="#38383e" opacity=".16" />
          <path
            d="M0 146 45 125 76 133 122 101 159 115 208 64 239 85 282 35 340 20v155l-66 37L0 198Z"
            fill="#64646b"
          />
          <path
            d="M0 146 45 125 76 133 122 101 159 115 208 64 239 85 282 35 340 20v170H0Z"
            fill="url(#relief-slope)"
          />
          <path
            d="M0 146 45 125 76 133 122 101 159 115 208 64 239 85 282 35 340 20v170H0Z"
            fill="url(#relief-shadow)"
          />
          <path d="m122 101 37 14 49-51-22 68-27 29Z" fill="#eeedf0" opacity=".22" />
          <path d="m208 64 31 21 43-50-29 99-14-21Z" fill="#35353d" opacity=".25" />
          <path d="m282 35 58-15-29 69Z" fill="#f5f5f6" opacity=".35" />
          <path d="M0 190h340l-66 22L0 198Z" fill="#3e3e45" opacity=".65" />
          {[0, 1, 2, 3].map((line) => (
            <path
              key={line}
              d={`M${-5 + line * 3} ${161 + line * 4} Q85 ${116 + line * 4} 158 ${135 + line * 3} T350 ${62 + line * 7}`}
              fill="none"
              stroke="#f7f7f8"
              strokeOpacity=".52"
              strokeWidth="1.1"
            />
          ))}
          <path
            d="M28 165 84 143 140 156 198 103 252 121 312 65"
            fill="none"
            stroke="#fff"
            strokeWidth="2.5"
            strokeDasharray="5 5"
          />
          <motion.circle
            cx={x}
            cy={y + 25}
            r="12"
            fill="#222226"
            animate={{ cx: x, cy: y + 25 }}
            transition={{ duration: reducedMotion ? 0 : 0.5, ease: 'easeInOut' }}
          />
          <motion.circle
            cx={x}
            cy={y + 25}
            r="4"
            fill="#fafafa"
            animate={{ cx: x, cy: y + 25 }}
            transition={{ duration: reducedMotion ? 0 : 0.5, ease: 'easeInOut' }}
          />
        </svg>
        <div className="relief-endpoints" aria-hidden="true">
          <span>Salida</span>
          <span>Fin del recorrido</span>
        </div>
      </div>
    </motion.section>
  );
}
