import { useId } from 'react';

/** Original abstract landscape: no real geography, map or forecast is represented. */
export function TerrainArt({
  variant = 'ridge',
  hero = false,
}: {
  variant?: 'ridge' | 'valley';
  hero?: boolean;
}) {
  const id = useId().replaceAll(':', '');
  return (
    <svg
      viewBox="0 0 720 480"
      preserveAspectRatio="xMidYMid slice"
      className={`terrain-art ${hero ? 'terrain-hero' : ''}`}
      role="img"
      aria-label="Ilustración conceptual de montañas y recorrido; no representa una ruta real"
    >
      <defs>
        <pattern id={`${id}-grid`} width="36" height="36" patternUnits="userSpaceOnUse">
          <path d="M36 0H0V36" fill="none" stroke="#87b5b5" strokeOpacity=".16" />
        </pattern>
        <linearGradient id={`${id}-sky`} x2="0" y2="1">
          <stop stopColor="#cce4e6" />
          <stop offset="1" stopColor="#e7eddf" />
        </linearGradient>
        <linearGradient id={`${id}-land`} x2=".3" y2="1">
          <stop stopColor="#42696c" />
          <stop offset="1" stopColor="#153b45" />
        </linearGradient>
      </defs>
      <rect width="720" height="480" fill={`url(#${id}-sky)`} />
      <circle cx="558" cy="102" r="43" fill="#f4f2d9" opacity=".8" />
      <path
        d="M-30 342 95 209 158 251 280 93 368 205 431 137 574 282 644 198 750 318V480H-30Z"
        fill="#8caeae"
      />
      <path d="m158 251 122-158 88 112-69-39-17 30-29-30-57 75Z" fill="#f5f9f3" />
      <path d="m378 220 53-83 66 88-49-34-19 16-18-17Z" fill="#e7f0e9" />
      <path
        d={
          variant === 'ridge'
            ? 'M-20 393 165 267 246 325 377 206 507 341 592 279 750 373V480H-20Z'
            : 'M-20 270 135 311 254 400 386 350 540 241 750 291V480H-20Z'
        }
        fill="#5f8a87"
      />
      <path
        d="M-20 440 108 383 241 410 388 324 483 360 621 308 750 352V490H-20Z"
        fill={`url(#${id}-land)`}
      />
      <g fill="none" stroke="#afd0bf" strokeOpacity=".24" strokeWidth="1.3">
        {Array.from({ length: 7 }, (_, i) => (
          <path
            key={i}
            d={`M-30 ${420 + i * 13}Q120 ${335 + i * 14} 235 ${430 + i * 11}T470 ${390 + i * 13}T760 ${350 + i * 14}`}
          />
        ))}
      </g>
      <rect width="720" height="480" fill={`url(#${id}-grid)`} />
      {hero && (
        <>
          <path
            d="M115 402Q245 388 269 333T381 269T456 209"
            fill="none"
            stroke="#e1d39f"
            strokeWidth="2"
            strokeDasharray="5 7"
          />
          {[
            { x: 115, y: 402 },
            { x: 296, y: 301 },
            { x: 456, y: 209 },
          ].map((p, i) => (
            <g key={i}>
              <circle cx={p.x} cy={p.y} r="10" fill="#102c3c" stroke="#e1d39f" strokeWidth="2" />
              <circle cx={p.x} cy={p.y} r="3" fill="#e1d39f" />
            </g>
          ))}
          <g fill="#eff5eb" fontFamily="Inter, sans-serif" fontSize="11" letterSpacing="2">
            <text x="477" y="205">
              ETAPA 03
            </text>
          </g>
          <path d="M663 49v41m-7-30 7-11 7 11" fill="none" stroke="#31595e" strokeWidth="1.5" />
          <text x="658" y="39" fill="#31595e" fontSize="11">
            N
          </text>
        </>
      )}
    </svg>
  );
}
