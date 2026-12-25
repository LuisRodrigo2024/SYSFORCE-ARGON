import { useEffect, useState } from 'react';

const noticeText =
  'Aviso meteorológico de ARGON. En la ruta evaluada, la temperatura descendió y el viento aumentó respecto al pronóstico inicial.';

export function DemoAlertAudio() {
  const [state, setState] = useState<'ready' | 'playing' | 'unsupported'>(() =>
    typeof window !== 'undefined' && 'speechSynthesis' in window ? 'ready' : 'unsupported',
  );

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function play() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setState('unsupported');
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(noticeText);
    utterance.lang = 'es-PE';
    utterance.onend = () => setState('ready');
    utterance.onerror = () => setState('ready');
    setState('playing');
    window.speechSynthesis.speak(utterance);
  }

  return (
    <div className="trip-alert-audio">
      <button
        className="button"
        type="button"
        disabled={state === 'playing' || state === 'unsupported'}
        onClick={play}
      >
        Escuchar aviso
      </button>
      <p role="status">
        {state === 'playing' && 'Reproduciendo aviso por voz del navegador.'}
        {state === 'unsupported' && 'Lectura de voz no disponible en este navegador.'}
      </p>
    </div>
  );
}
