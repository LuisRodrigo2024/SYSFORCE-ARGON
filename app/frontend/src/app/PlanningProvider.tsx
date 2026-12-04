import { useEffect, useState, type ReactNode } from 'react';
import { PlanningContext, type SavedEvaluation, type SessionData } from './planning-context';
import type { PlanningDraft } from '../types/domain';
import { productService } from '../services/product-service';
import { serviceError } from '../services/errors';

export function PlanningProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<SessionData>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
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
      {
        id: 'alternative-2',
        itineraryId: '',
        date: '',
        time: '09:00',
        resources: 'unknown',
        access: 'unknown',
      },
    ],
    minTemperature: '',
    maxWind: '',
    maxDuration: '',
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
        setDraft((previous) => ({
          ...previous,
          alternatives: previous.alternatives.map((a) => ({
            ...a,
            itineraryId: a.itineraryId || catalog[0]?.id || '',
            date: a.date || availability.suggestedDate,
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
        planItinerary: (id) =>
          setDraft((previous) => ({
            ...previous,
            alternatives: previous.alternatives.map((a, index) =>
              index === 0 ? { ...a, itineraryId: id } : a,
            ),
          })),
      }}
    >
      {children}
    </PlanningContext.Provider>
  );
}
