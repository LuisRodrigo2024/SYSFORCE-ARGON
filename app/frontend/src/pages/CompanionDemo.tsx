import { ActionLink, Button } from '../components/ui/primitives';
import { TripCompanion } from '../features/trip/TripCompanion';
import { useQuery } from '../hooks/use-query';
import { productService, usesWeatherDemoApi } from '../services/product-service';
import { ProductServiceFailure } from '../services/errors';
import { firstDemoDeparture } from '../features/planning/demo-departure';

async function loadExample(signal: AbortSignal) {
  const [catalog, availability] = await Promise.all([
    productService.getItineraries(signal),
    productService.getAvailability(signal),
  ]);
  const itinerary =
    catalog.find((route) => route.id === 'demo-ridge') ??
    catalog.find((route) => route.coverage !== 'outside' && route.stages.length > 0);
  const departure =
    usesWeatherDemoApi && itinerary
      ? firstDemoDeparture(availability, itinerary.durationMinutes)
      : { date: availability.suggestedDate, time: '05:00' };
  if (!itinerary || !departure) {
    throw new ProductServiceFailure({
      category: 'unavailable',
      message: 'El backend aún no tiene una corrida de prueba vigente para esta ruta.',
      retryable: true,
    });
  }
  return productService.evaluate(
    {
      alternatives: [
        {
          id: 'companion-example',
          itineraryId: itinerary.id,
          ...departure,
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
          <p role="alert">{state.error.message}</p>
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
