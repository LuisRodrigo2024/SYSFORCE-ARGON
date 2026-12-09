import { useEffect, useState } from 'react';
import { productService } from '../services/product-service';
import type { ForecastAvailability, Itinerary, ServiceError } from '../types/domain';
import { unavailableServiceStatus } from '../lib/availability';

type CenterState =
  | { status: 'loading' }
  | { status: 'error'; error: ServiceError }
  | { status: 'ready'; itineraries: Itinerary[]; availability: ForecastAvailability };

export function useOperationCenter() {
  const [state, setState] = useState<CenterState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    Promise.allSettled([
      productService.getItineraries(controller.signal),
      productService.getAvailability(controller.signal),
    ]).then(([itinerariesResult, availabilityResult]) => {
      if (controller.signal.aborted) return;
      if (itinerariesResult.status === 'rejected') {
        setState({
          status: 'error',
          error: {
            category: 'unavailable',
            message: 'No pudimos cargar el catálogo de referencia.',
            retryable: true,
          },
        });
        return;
      }
      setState({
        status: 'ready',
        itineraries: itinerariesResult.value,
        availability:
          availabilityResult.status === 'fulfilled'
            ? availabilityResult.value
            : unavailableServiceStatus(),
      });
    });
    return () => controller.abort();
  }, [attempt]);
  return {
    state,
    retry: () => {
      setState({ status: 'loading' });
      setAttempt((value) => value + 1);
    },
  };
}
