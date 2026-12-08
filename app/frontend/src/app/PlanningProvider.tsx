import { useEffect, useRef, useState, type ReactNode } from 'react';
import { PlanningContext, type SavedEvaluation, type SessionData } from './planning-context';
import type { PlanningDraft } from '../types/domain';
import { productService, usesWeatherDemoApi } from '../services/product-service';
import { firstDemoDeparture } from '../features/planning/demo-departure';
import { serviceError } from '../services/errors';

export function PlanningProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<SessionData>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const initialized = useRef(false);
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
    Promise.all([
      productService.getItineraries(controller.signal),
      productService.getAvailability(controller.signal),
    ])
      .then(([catalog, availability]) => {
        if (controller.signal.aborted) return;
        setData({ status: 'ready', catalog, availability });
        if (initialized.current) return;
        initialized.current = true;
        setDraft((previous) => ({
          ...previous,
          alternatives: previous.alternatives.map((a) => ({
            ...a,
            itineraryId: a.itineraryId || catalog[0]?.id || '',
            date: a.date || availability.suggestedDate,
            ...(!a.date && usesWeatherDemoApi && catalog[0]
              ? firstDemoDeparture(availability, catalog[0].durationMinutes)
              : null),
          })),
        }));
      })
      .catch((error) => {
        if (!controller.signal.aborted) setData({ status: 'error', error: serviceError(error) });
      });
    return () => controller.abort();
  }, [attempt]);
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
