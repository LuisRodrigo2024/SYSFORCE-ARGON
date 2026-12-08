import { useEffect, useRef, useState, type ChangeEvent, type PointerEvent } from 'react';
import type { AlternativeEvaluation } from '../../types/domain';
import {
  centeredFrame,
  createTripImage,
  reviewInterval,
  reviewWeather,
  type PhotoFrame,
} from './trip-weather';
import './trip-companion.css';
import { DemoAlertAudio } from './DemoAlertAudio';

export function TripCompanion({
  trip,
  isDemo,
  startImmediately = false,
}: {
  trip: AlternativeEvaluation;
  isDemo: boolean;
  startImmediately?: boolean;
}) {
  const [phase, setPhase] = useState<'ready' | 'active' | 'finished'>(
    startImmediately ? 'active' : 'ready',
  );
  const [review, setReview] = useState<ReturnType<typeof reviewWeather>>(null);
  const [checked, setChecked] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [frame, setFrame] = useState(centeredFrame);
  const [image, setImage] = useState<{ file: File; url: string } | null>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const generation = useRef(0);
  const timer = useRef<number | undefined>(undefined);
  const drag = useRef<{ id: number; x: number; y: number; frame: PhotoFrame } | null>(null);

  useEffect(() => {
    if (phase !== 'active' || !isDemo || checked) return;
    const timer = window.setTimeout(() => {
      setReview(reviewWeather(trip));
      setChecked(true);
    }, reviewInterval);
    return () => window.clearTimeout(timer);
  }, [phase, isDemo, trip, checked]);

  useEffect(() => {
    if (!image) return;
    return () => URL.revokeObjectURL(image.url);
  }, [image]);

  useEffect(
    () => () => {
      generation.current += 1;
      window.clearTimeout(timer.current);
    },
    [],
  );

  function generate(background: File | null, crop = centeredFrame, adjusting = false) {
    const version = ++generation.current;
    window.clearTimeout(timer.current);
    setBusy(true);
    if (!adjusting) setImage(null);
    setStatus(adjusting ? 'Actualizando el encuadre…' : 'Preparando la imagen…');

    async function render() {
      try {
        const blob = await createTripImage(trip, background, isDemo, crop);
        if (version !== generation.current) return;
        const file = new File([blob], 'argon-ruta-planificada.png', { type: 'image/png' });
        setImage({ file, url: URL.createObjectURL(file) });
        setStatus('Imagen lista para compartir.');
      } catch {
        if (version !== generation.current) return;
        setImage(null);
        setStatus('No se pudo preparar la imagen. Puedes reintentar, elegir otra foto o quitarla.');
      } finally {
        if (version === generation.current) setBusy(false);
      }
    }

    if (adjusting) timer.current = window.setTimeout(() => void render(), 140);
    else void render();
  }

  const shareable = image && navigator.canShare?.({ files: [image.file] });

  function selectPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      setStatus('Elige una foto de hasta 25 MB.');
      return;
    }
    setPhoto(file);
    setFrame(centeredFrame);
    generate(file);
  }

  function adjustFrame(next: PhotoFrame) {
    setFrame(next);
    generate(photo, next, true);
  }

  function startDrag(event: PointerEvent<HTMLImageElement>) {
    if (!photo || !event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, frame };
  }

  function moveDrag(event: PointerEvent<HTMLImageElement>) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    const { width, height } = event.currentTarget.getBoundingClientRect();
    const clamp = (value: number) => Math.max(-1, Math.min(1, value));
    adjustFrame({
      zoom: start.frame.zoom,
      x: clamp(start.frame.x + (2 * (event.clientX - start.x)) / width),
      y: clamp(start.frame.y + (2 * (event.clientY - start.y)) / height),
    });
  }

  async function share() {
    if (!image || busy) return;
    try {
      await navigator.share({ files: [image.file], title: trip.itineraryName });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        setStatus('No se pudo abrir el menú para compartir. Puedes descargar la imagen.');
      }
    }
  }

  return (
    <section
      className="trip-companion sheet-screen-controls"
      aria-labelledby="trip-companion-title"
    >
      <h2 id="trip-companion-title">Acompañante de viaje</h2>
      {isDemo && (
        <p>Demostración meteorológica. Mantén esta ficha abierta para recibir el aviso simulado.</p>
      )}
      {!isDemo && (
        <p>Puedes crear la imagen de la ruta. Los avisos en vivo aún no están conectados.</p>
      )}
      {phase === 'ready' && (
        <button className="button button-primary" type="button" onClick={() => setPhase('active')}>
          Iniciar acompañamiento
        </button>
      )}
      {phase === 'active' && (
        <>
          {isDemo && (
            <div aria-live="polite" aria-atomic="true">
              {review ? (
                <div className="trip-companion-alert">
                  <strong>Cambio meteorológico fuerte · simulado</strong>
                  <p>
                    {review.stage} · paso previsto {review.time} (Perú)
                  </p>
                  <ul>
                    {review.changes.map((change) => (
                      <li key={change}>{change}</li>
                    ))}
                  </ul>
                  <DemoAlertAudio />
                </div>
              ) : (
                <p>
                  {checked
                    ? 'No hay datos de etapa para comparar.'
                    : 'Esperando la actualización de prueba…'}
                </p>
              )}
            </div>
          )}
          <button
            className="button button-primary"
            type="button"
            onClick={() => {
              setPhase('finished');
              generate(null);
            }}
          >
            Finalizar recorrido
          </button>
        </>
      )}
      {phase === 'finished' && (
        <>
          <h3>Imagen para compartir</h3>
          <p>
            Incluye las etapas planificadas y el resumen de temperatura, humedad y viento de la
            evaluación.
          </p>
          <div className="trip-photo-actions" role="group" aria-label="Foto de fondo opcional">
            <button
              className="button"
              type="button"
              disabled={busy}
              onClick={() => cameraInput.current?.click()}
            >
              Tomar foto
            </button>
            <input
              ref={cameraInput}
              type="file"
              accept="image/*"
              capture="environment"
              disabled={busy}
              hidden
              onChange={selectPhoto}
            />
            <button
              className="button"
              type="button"
              disabled={busy}
              onClick={() => galleryInput.current?.click()}
            >
              Elegir de la galería
            </button>
            <input
              ref={galleryInput}
              type="file"
              accept="image/*"
              disabled={busy}
              hidden
              onChange={selectPhoto}
            />
          </div>
          {photo && (
            <button
              className="button"
              type="button"
              disabled={busy}
              onClick={() => {
                setPhoto(null);
                setFrame(centeredFrame);
                generate(null);
              }}
            >
              Quitar foto
            </button>
          )}
          {photo && image && (
            <fieldset className="trip-frame">
              <legend>Ajustar foto de fondo</legend>
              <p>Arrastra la foto en la vista previa o usa estos controles.</p>
              <label>
                Zoom · {Math.round(frame.zoom * 100)} %
                <input
                  aria-label="Zoom"
                  type="range"
                  min="100"
                  max="300"
                  step="5"
                  value={Math.round(frame.zoom * 100)}
                  onChange={(event) =>
                    adjustFrame({ ...frame, zoom: Number(event.target.value) / 100 })
                  }
                />
              </label>
              <label>
                Posición horizontal
                <input
                  type="range"
                  min="-100"
                  max="100"
                  value={Math.round(frame.x * 100)}
                  onChange={(event) =>
                    adjustFrame({ ...frame, x: Number(event.target.value) / 100 })
                  }
                />
              </label>
              <label>
                Posición vertical
                <input
                  type="range"
                  min="-100"
                  max="100"
                  value={Math.round(frame.y * 100)}
                  onChange={(event) =>
                    adjustFrame({ ...frame, y: Number(event.target.value) / 100 })
                  }
                />
              </label>
              <button className="button" type="button" onClick={() => adjustFrame(centeredFrame)}>
                Centrar foto
              </button>
            </fieldset>
          )}
          {!image && !busy && (
            <button
              className="button button-primary"
              type="button"
              onClick={() => generate(photo, frame)}
            >
              Reintentar imagen
            </button>
          )}
          {image && (
            <div className="trip-image-result">
              <img
                className={photo ? 'trip-frame-preview' : undefined}
                src={image.url}
                alt={`Imagen para compartir de ${trip.itineraryName}`}
                draggable={false}
                onPointerDown={startDrag}
                onPointerMove={moveDrag}
                onLostPointerCapture={() => {
                  drag.current = null;
                }}
              />
              {!busy && shareable && (
                <button
                  className="button button-primary"
                  type="button"
                  onClick={() => void share()}
                >
                  Compartir imagen
                </button>
              )}
              {!busy && (
                <a className="button" href={image.url} download={image.file.name}>
                  Descargar PNG
                </a>
              )}
            </div>
          )}
          <p role="status">{status}</p>
        </>
      )}
    </section>
  );
}
