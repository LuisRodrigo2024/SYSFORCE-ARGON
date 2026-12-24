import { useState } from 'react';
import type { CSSProperties, ReactNode, RefObject } from 'react';
import { ArrowUpRight, MapPin, ScanLine } from 'lucide-react';
import { Value } from '../ui/Operational';
import { Badge } from '../ui/primitives';
import type { StagePlace } from './panorama-pilot';
import bounds from './pilot-terrain.json';
import '../../styles/route-panorama.css';

const images = import.meta.env.BASE_URL + 'images/';
const worldTiles = 2 ** bounds.zoom;
const radians = Math.PI / 180;
const centerLatitude = Math.atan(
  Math.sinh(Math.PI * (1 - (bounds.north + bounds.south) / worldTiles)),
);
const mapWidthMeters =
  ((bounds.east - bounds.west) / worldTiles) * 2 * Math.PI * 6378137 * Math.cos(centerLatitude);

function markerPosition(latitude: number, longitude: number) {
  // XYZ tile coordinates use Web Mercator, the same projection as the terrain raster.
  const x = ((longitude + 180) / 360) * worldTiles;
  const y = ((1 - Math.asinh(Math.tan(latitude * radians)) / Math.PI) / 2) * worldTiles;
  return {
    x: (x - bounds.west) / (bounds.east - bounds.west),
    y: (y - bounds.north) / (bounds.south - bounds.north),
  };
}

export function RouteTerrain({
  panelRef,
  point,
  stageNumber,
  reading,
  provenance,
}: {
  panelRef: RefObject<HTMLElement | null>;
  point: StagePlace;
  stageNumber: number;
  reading: ReactNode;
  provenance: ReactNode;
}) {
  const [view, setView] = useState<'photo' | 'map'>('photo');
  const { latitude, longitude, sourceUrl } = point.coordinates;
  const marker = markerPosition(latitude, longitude);
  const coordQuery = new URLSearchParams({ api: '1', query: [latitude, longitude].join(',') });
  const mapUrl = 'https://www.google.com/maps/search/?' + coordQuery;
  const panoramaUrl = 'https://www.360cities.net/en/image/' + point.panorama.slug;
  const licenseUrl =
    point.photo.license === 'CC BY 2.0'
      ? 'https://creativecommons.org/licenses/by/2.0/'
      : 'https://creativecommons.org/licenses/by-sa/4.0/';

  return (
    <section
      className="route-terrain"
      id="terreno"
      ref={panelRef}
      aria-label="Mapa, panorama y condiciones de la etapa"
    >
      <div className="terrain-view-switch" role="group" aria-label="Vista de la etapa">
        <button type="button" aria-pressed={view === 'photo'} onClick={() => setView('photo')}>
          Foto y clima
        </button>
        <button type="button" aria-pressed={view === 'map'} onClick={() => setView('map')}>
          Mapa
        </button>
      </div>
      <div className="terrain-grid" data-view={view}>
        <figure className="terrain-figure terrain-map-card">
          <h3>
            <MapPin size={17} aria-hidden="true" /> <span aria-live="polite">{point.name}</span>
          </h3>
          <div
            className="terrain-map"
            style={{ '--map-x': marker.x, '--map-y': marker.y } as CSSProperties}
          >
            <div className="terrain-map-sheet">
              <img
                src={images + 'llanganuco-relief.webp'}
                width="920"
                height="870"
                loading="lazy"
                alt={'Mapa de relieve con la ubicación de referencia de ' + point.name}
              />
              <span
                className="terrain-pin"
                style={{ left: marker.x * 100 + '%', top: marker.y * 100 + '%' }}
                aria-hidden="true"
              >
                {stageNumber}
              </span>
            </div>
            <span className="terrain-north" aria-hidden="true">
              ↑ N
            </span>
            <span
              className="terrain-scale"
              style={{ width: 'calc(var(--map-sheet-width) * ' + 1000 / mapWidthMeters + ')' }}
            >
              1 km
            </span>
          </div>
          <figcaption>
            <span>
              <Value value={point.elevation.meters} unit="m s. n. m." digits={0} />
            </span>
            <a
              className="terrain-action"
              href={mapUrl}
              target="_blank"
              rel="noreferrer"
              aria-label="Ubicar en Google Maps"
            >
              Google Maps <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </figcaption>
        </figure>
        <figure className="terrain-figure terrain-photo-card">
          <div className="terrain-photo-heading">
            <h3>
              <ScanLine size={18} aria-hidden="true" /> Foto y panorama
            </h3>
            <Badge tone="demo">Datos simulados</Badge>
          </div>
          <div className="stage-panorama-image">
            <img
              key={point.photo.file}
              src={images + point.photo.file}
              width="920"
              height="870"
              loading="lazy"
              alt={'Fotografía de referencia de ' + point.name}
            />
            {reading}
          </div>
          <figcaption>
            <a
              className="terrain-action"
              href={panoramaUrl}
              target="_blank"
              rel="noreferrer"
              aria-label={
                point.panorama.coverage === 'place'
                  ? 'Abrir panorama 360°'
                  : 'Abrir panorama 360° de la zona'
              }
            >
              {point.panorama.coverage === 'place' ? 'Ver 360°' : 'Ver 360° de la zona'}
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </figcaption>
        </figure>
      </div>
      <details className="stage-reading-source">
        <summary>Fuentes y créditos</summary>
        <ul>
          <li>
            <a href={sourceUrl} target="_blank" rel="noreferrer">
              Fuente de coordenadas
            </a>
            {' · '}
            <a href={point.elevation.sourceUrl} target="_blank" rel="noreferrer">
              Fuente de altitud
            </a>
          </li>
          <li>
            Curvas cada 200 m ·{' '}
            <a
              href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md"
              target="_blank"
              rel="noreferrer"
            >
              Mapzen/SRTM, cortesía del USGS
            </a>
          </li>
          <li>
            Foto de{' '}
            <a href={point.photo.sourceUrl} target="_blank" rel="noreferrer">
              {point.photo.credit}
            </a>
            {' · '}
            <a href={licenseUrl} target="_blank" rel="noreferrer">
              {point.photo.license}
            </a>
            {' · '}Adaptada al formato del visor
          </li>
          {point.panorama.coverage === 'area' && (
            <li>Panorama de la zona de Llanganuco. Captura exacta pendiente.</li>
          )}
        </ul>
        {provenance}
      </details>
    </section>
  );
}
