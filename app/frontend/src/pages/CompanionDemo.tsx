import { ActionLink, Button } from '../components/ui/primitives';
import { TripCompanion } from '../features/trip/TripCompanion';
import { useQuery } from '../hooks/use-query';
import { createMockProvider } from '../mocks/mock-provider';
import { demoServiceStatus } from '../mocks/weather-engine';

const demo = createMockProvider();

function loadExample(signal: AbortSignal) {
  return demo.evaluate(
    {
      alternatives: [
        {
          id: 'companion-example',
          itineraryId: 'demo-ridge',
          date: demoServiceStatus.suggestedDate,
          time: '05:00',
          resources: 'unknown',
          access: 'unknown',
        },
      ],
      preferences: { minTemperatureC: null, maxWindKmh: null },
      restrictions: { maxDurationMinutes: null, allowedHours: null },
      operatorNotes: '',
    },
    signal,
  );
}

export function CompanionDemo() {
  const { state, retry } = useQuery(loadExample);

  return (
    <div className="page operational-page">
      <header className="op-heading">
        <div>
          <h1>Prueba el acompañante</h1>
          <p>
            Espera el aviso simulado. Al finalizar, puedes elegir una foto de fondo y compartir tu
            imagen.
          </p>
        </div>
      </header>
      {state.status === 'loading' && <p role="status">Cargando ruta de ejemplo…</p>}
      {state.status === 'error' && (
        <>
          <p role="alert">No pudimos cargar la ruta de ejemplo.</p>
          <Button onClick={retry}>Reintentar</Button>
        </>
      )}
      {state.status === 'ready' && (
        <>
          <h2>{state.value.alternatives[0].itineraryName}</h2>
          <TripCompanion trip={state.value.alternatives[0]} isDemo startImmediately />
        </>
      )}
      <ActionLink to="/" secondary>
        Volver al inicio
      </ActionLink>
    </div>
  );
}
