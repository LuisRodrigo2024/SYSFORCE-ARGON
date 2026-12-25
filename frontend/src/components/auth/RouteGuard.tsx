import { ShieldAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../app/auth-context';
import { Feedback } from '../feedback/Feedback';
import { ActionLink } from '../ui/primitives';
import type { UserRole } from '../../types/domain';

export function RequireAuth({ children, roles }: { children: ReactNode; roles?: UserRole[] }) {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="page operational-page">
        <Feedback kind="loading" message="Verificando sesión y permisos…" />
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="page operational-page">
        <div className="empty-workspace">
          <ShieldAlert size={36} aria-hidden="true" />
          <h1>Acceso restringido</h1>
          <p>
            Tu sesión actual tiene rol <strong>{user.role}</strong>. Esta sección requiere permisos
            de <strong>{roles.join(' o ')}</strong>.
          </p>
          <ActionLink to="/">Volver al centro de operaciones</ActionLink>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
