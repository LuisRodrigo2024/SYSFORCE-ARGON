import { useEffect, useRef, useState } from 'react';
import type { AlternativeEvaluation } from '../../types/domain';
import { createTripImage, reviewInterval, reviewWeather } from './trip-weather';
import './trip-companion.css';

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
  const [image, setImage] = useState<{ file: File; url: string } | null>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');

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

  async function generate() {
    setBusy(true);
    setStatus('');
    try {
      const blob = await createTripImage(trip, photo, isDemo);
      const file = new File([blob], 'argon-ruta-planificada.png', { type: 'image/png' });
      setImage({ file, url: URL.createObjectURL(file) });
      setStatus('Imagen lista para compartir.');
    } catch {
      setStatus('No se pudo preparar la imagen. Prueba con otra foto o genérala sin foto.');
    } finally {
      setBusy(false);
    }
  }

  const shareable = image && navigator.canShare?.({ files: [image.file] });

  async function share() {
    if (!image) return;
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
              void generate();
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
          <label className="trip-photo">
            Tomar o elegir una foto de fondo (opcional)
            <input
              ref={photoInput}
              type="file"
              accept="image/*"
              capture="environment"
              disabled={busy}
              onChange={(event) => {
                const file = event.target.files?.[0] ?? null;
                if (file && file.size > 25 * 1024 * 1024) {
                  event.target.value = '';
                  setPhoto(null);
                  setImage(null);
                  setStatus('Elige una foto de hasta 25 MB.');
                  return;
                }
                setPhoto(file);
                setImage(null);
                setStatus('');
              }}
            />
          </label>
          {photo && (
            <button
              className="button"
              type="button"
              disabled={busy}
              onClick={() => {
                setPhoto(null);
                if (photoInput.current) photoInput.current.value = '';
                setImage(null);
                setStatus('');
              }}
            >
              Quitar foto
            </button>
          )}
          <button
            className="button button-primary"
            type="button"
            disabled={busy}
            onClick={() => void generate()}
          >
            {busy ? 'Generando imagen…' : 'Generar imagen'}
          </button>
          {image && (
            <div className="trip-image-result">
              <img src={image.url} alt={`Imagen para compartir de ${trip.itineraryName}`} />
              {shareable && (
                <button
                  className="button button-primary"
                  type="button"
                  onClick={() => void share()}
                >
                  Compartir imagen
                </button>
              )}
              <a className="button" href={image.url} download={image.file.name}>
                Descargar PNG
              </a>
            </div>
          )}
          <p role="status">{status}</p>
        </>
      )}
    </section>
  );
}
