import { createContext, useContext, type Dispatch, type SetStateAction } from 'react';
import type {
  EvaluationResponse,
  Itinerary,
  PlanningAlternative,
  PlanningDraft,
  ServiceError,
  ServiceStatus,
} from '../types/domain';
export type SessionData =
  | { status: 'loading' }
  | { status: 'error'; error: ServiceError }
  | { status: 'ready'; catalog: Itinerary[]; availability: ServiceStatus };
export interface SavedEvaluation {
  response: EvaluationResponse;
  draftSnapshot: string;
}
export interface PlanningSession {
  data: SessionData;
  retryCatalog: () => void;
  retryAvailability: () => void;
  draft: PlanningDraft;
  setDraft: Dispatch<SetStateAction<PlanningDraft>>;
  evaluation: SavedEvaluation | null;
  setEvaluation: Dispatch<SetStateAction<SavedEvaluation | null>>;
  selectedId: string;
  setSelectedId: Dispatch<SetStateAction<string>>;
  planItinerary: (id: string, departure: Pick<PlanningAlternative, 'date' | 'time'>) => void;
}
export const PlanningContext = createContext<PlanningSession | null>(null);
export function usePlanning() {
  const value = useContext(PlanningContext);
  if (!value) throw new Error('PlanningProvider no disponible');
  return value;
}
