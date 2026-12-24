/** Editorial landscape, not itinerary geography, a map or a weather forecast. */
export function TerrainArt({
  variant = 'ridge',
  hero = false,
}: {
  variant?: 'ridge' | 'valley';
  hero?: boolean;
}) {
  return (
    <div
      className={`terrain-art terrain-photo terrain-${variant} ${hero ? 'terrain-hero' : ''}`}
      role="img"
      aria-label="Paisaje de referencia; no representa el itinerario ni un pronóstico"
    >
      <img
        src="/images/cordillera-editorial.jpg"
        alt=""
        loading="lazy"
        width="2000"
        height="1125"
      />
      <span className="terrain-photo-shade" aria-hidden="true" />
      <svg
        className="terrain-contours"
        viewBox="0 0 720 480"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {[0, 1, 2, 3].map((i) => (
          <path
            key={i}
            d={`M-30 ${390 + i * 24}Q150 ${200 + i * 22} 340 ${330 + i * 23}T760 ${250 + i * 25}`}
            fill="none"
            stroke="white"
            strokeOpacity=".22"
          />
        ))}
      </svg>
    </div>
  );
}
