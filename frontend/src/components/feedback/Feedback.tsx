import { CircleAlert, LoaderCircle, Route } from 'lucide-react';
import { Button } from '../ui/primitives';

export function Feedback({
  kind,
  message,
  onRetry,
}: {
  kind: 'loading' | 'error' | 'empty';
  message: string;
  onRetry?: () => void;
}) {
  const Icon = kind === 'loading' ? LoaderCircle : kind === 'error' ? CircleAlert : Route;
  return (
    <div className={`feedback feedback-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      <Icon size={24} aria-hidden="true" className={kind === 'loading' ? 'animate-spin' : ''} />
      <p>{message}</p>
      {onRetry && <Button onClick={onRetry}>Reintentar</Button>}
    </div>
  );
}
