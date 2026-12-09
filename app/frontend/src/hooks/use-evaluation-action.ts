import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePlanning } from '../app/planning-context';
import { requestFromDraft, validateRequest } from '../features/planning/validation';
import { productService } from '../services/product-service';
import { serviceError } from '../services/errors';
import { hasForecastAvailability } from '../lib/availability';
import type { ServiceError } from '../types/domain';

export function useEvaluationAction() {
  const { draft, data, setEvaluation, setSelectedId } = usePlanning();
  const navigate = useNavigate();
  const active = useRef<AbortController | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ServiceError | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  useEffect(() => () => active.current?.abort(), []);
  async function evaluate() {
    if (data.status !== 'ready') return;
    if (!hasForecastAvailability(data.availability)) {
      setError({
        category: 'unavailable',
        message: 'La evaluación requiere un pronóstico meteorológico con fechas válidas.',
        retryable: false,
      });
      setLoading(false);
      return;
    }
    active.current?.abort();
    const request = requestFromDraft(draft);
    const invalid = validateRequest(request, data.catalog, data.availability);
    setErrors(invalid);
    setError(null);
    if (Object.keys(invalid).length) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    active.current = controller;
    const draftSnapshot = JSON.stringify(draft);
    setLoading(true);
    try {
      const response = await productService.evaluate(request, controller.signal);
      if (controller.signal.aborted || active.current !== controller) return;
      setEvaluation({ response, draftSnapshot });
      setSelectedId(response.alternatives[0]?.id ?? '');
      navigate('/comparar');
    } catch (failure) {
      if (!controller.signal.aborted && active.current === controller) {
        const detail = serviceError(failure);
        setError(detail);
        setErrors(detail.fieldErrors ?? {});
      }
    } finally {
      if (!controller.signal.aborted && active.current === controller) setLoading(false);
    }
  }
  return { evaluate, loading, error, errors };
}
