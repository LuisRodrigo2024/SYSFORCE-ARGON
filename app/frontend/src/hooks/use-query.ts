import { useEffect, useState } from 'react';
import type { ServiceError } from '../types/domain';
import { serviceError } from '../services/errors';

export type QueryState<T> =
  { status: 'loading' } | { status: 'ready'; value: T } | { status: 'error'; error: ServiceError };
export function useQuery<T>(loader: (signal: AbortSignal) => Promise<T>) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ loader: typeof loader; result: QueryState<T> }>({
    loader,
    result: { status: 'loading' },
  });
  useEffect(() => {
    const controller = new AbortController();
    Promise.resolve()
      .then(() => {
        if (controller.signal.aborted) return;
        setState({ loader, result: { status: 'loading' } });
        return loader(controller.signal).then((value) => {
          if (!controller.signal.aborted) setState({ loader, result: { status: 'ready', value } });
        });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setState({ loader, result: { status: 'error', error: serviceError(error) } });
      });
    return () => controller.abort();
  }, [loader, attempt]);
  return {
    state: state.loader === loader ? state.result : ({ status: 'loading' } as QueryState<T>),
    retry: () => setAttempt((a) => a + 1),
  };
}
