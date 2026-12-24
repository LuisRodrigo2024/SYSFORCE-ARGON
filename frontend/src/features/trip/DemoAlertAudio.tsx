import { useEffect, useRef, useState } from 'react';

export function DemoAlertAudio() {
  const audio = useRef<HTMLAudioElement>(null);
  const [state, setState] = useState<'ready' | 'loading' | 'playing' | 'error'>('ready');

  useEffect(() => {
    const player = audio.current;
    return () => player?.pause();
  }, []);

  async function play() {
    const player = audio.current;
    if (!player) return;
    setState('loading');
    if (player.error) player.load();
    try {
      await player.play();
      setState('playing');
    } catch {
      setState('error');
    }
  }

  return (
    <div className="trip-alert-audio">
      <audio
        ref={audio}
        src="/api/demo-alert-audio"
        preload="none"
        onEnded={() => setState('ready')}
        onError={() => setState('error')}
      />
      <button
        className="button"
        type="button"
        disabled={state === 'loading' || state === 'playing'}
        onClick={() => void play()}
      >
        Escuchar aviso
      </button>
      <p role="status">
        {state === 'loading' && 'Preparando audio…'}
        {state === 'playing' && 'Reproduciendo aviso simulado.'}
        {state === 'error' && 'El audio no está disponible ahora. Puedes leer el aviso arriba.'}
      </p>
    </div>
  );
}
