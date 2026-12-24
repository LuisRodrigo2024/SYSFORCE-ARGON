import { ActionLink } from '../components/ui/primitives';

export function NotFound() {
  return (
    <div className="page not-found">
      <p className="eyebrow">404 / RUTA NO ENCONTRADA</p>
      <h1>Este camino aún no existe.</h1>
      <p>Vuelve al centro de operaciones para continuar explorando ARGON.</p>
      <ActionLink to="/">Volver al inicio</ActionLink>
    </div>
  );
}
