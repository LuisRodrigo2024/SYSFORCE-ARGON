import { useEffect, useRef, useState, type ReactNode } from 'react';
import { PlanningContext, type SavedEvaluation, type SessionData } from './planning-context';
import type { PlanningDraft } from '../types/domain';
import { productService, usesWeatherDemoApi } from '../services/product-service';
import { firstDemoDeparture } from '../features/planning/demo-departure';
import { serviceError } from '../services/errors';
import { hasForecastAvailability, unavailableServiceStatus } from '../lib/availability';

export function PlanningProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<SessionData>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const initialized = useRef(false);
  const availabilityRetry = useRef<AbortController | null>(null);
  const [draft, setDraft] = useState<PlanningDraft>({
    alternatives: [
      {
        id: 'alternative-1',
        itineraryId: '',
        date: '',
        time: '05:00',
        resources: 'unknown',
        access: 'unknown',
      },
    ],
    minTemperature: '',
    maxWind: '',
    maxDuration: '6',
    allowedStart: '',
    allowedEnd: '',
    operatorNotes: '',
  });
  const [evaluation, setEvaluation] = useState<SavedEvaluation | null>(null);
  const [selectedId, setSelectedId] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    Promise.allSettled([
      productService.getItineraries(controller.signal),
      productService.getAvailability(controller.signal),
    ]).then(([catalogResult, availabilityResult]) => {
      if (controller.signal.aborted) return;
      if (catalogResult.status === 'rejected') {
        setData({ status: 'error', error: serviceError(catalogResult.reason) });
        return;
      }
      const catalog = catalogResult.value;
      const availability =
        availabilityResult.status === 'fulfilled'
          ? availabilityResult.value
          : unavailableServiceStatus();
      const forecastAvailable = hasForecastAvailability(availability);
      setData({ status: 'ready', catalog, availability });
      if (initialized.current) return;
      initialized.current = true;
      setDraft((previous) => ({
        ...previous,
        alternatives: previous.alternatives.map((a) => ({
          ...a,
          itineraryId: a.itineraryId || catalog[0]?.id || '',
          date: a.date || (forecastAvailable ? availability.suggestedDate : ''),
          ...(!a.date && usesWeatherDemoApi && catalog[0] && forecastAvailable
            ? firstDemoDeparture(availability, catalog[0].durationMinutes)
            : null),
        })),
      }));
    });
    return () => controller.abort();
  }, [attempt]);
  function retryAvailability() {
    if (data.status !== 'ready') return;
    availabilityRetry.current?.abort();
    const controller = new AbortController();
    availabilityRetry.current = controller;
    productService
      .getAvailability(controller.signal)
      .then((availability) => {
        if (controller.signal.aborted) return;
        setData((current) => (current.status === 'ready' ? { ...current, availability } : current));
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setData((current) =>
          current.status === 'ready'
            ? {
                ...current,
                availability: unavailableServiceStatus(
                  current.availability.isDemo,
                  current.availability,
                ),
              }
            : current,
        );
      });
  }
  useEffect(() => () => availabilityRetry.current?.abort(), []);
  return (
    <PlanningContext.Provider
      value={{
        data,
        draft,
        setDraft,
        evaluation,
        setEvaluation,
        selectedId,
        setSelectedId,
        retryCatalog: () => {
          setData({ status: 'loading' });
          setAttempt((a) => a + 1);
        },
        retryAvailability,
        planItinerary: (id, departure) =>
          setDraft((previous) => ({
            ...previous,
            alternatives: previous.alternatives.map((a, index) =>
              index === 0 ? { ...a, itineraryId: id, ...departure } : a,
            ),
          })),
      }}
    >
      {children}
    </PlanningContext.Provider>
  );
}
