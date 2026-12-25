import { CheckCircle2, Play, RefreshCw, Shield, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { usePlanning } from '../app/planning-context';
import { Feedback } from '../components/feedback/Feedback';
import { Notice, PageHeading, Panel } from '../components/ui/Operational';
import { Badge, Button } from '../components/ui/primitives';
import { IS_HTTP_BACKEND_ENABLED } from '../config/env';
import { formatLimaDate } from '../lib/format';
import { authService } from '../services/auth-service';
import { serviceError } from '../services/errors';
import type { AuthUser, ForecastRunSummary } from '../types/domain';

export function AdminPanel() {
  const { data, retryCatalog, retryAvailability } = usePlanning();
  const [runs, setRuns] = useState<ForecastRunSummary[]>([]);
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [loading, setLoading] = useState(IS_HTTP_BACKEND_ENABLED);
  const [refreshTick, setRefreshTick] = useState(0);
  const [publishing, setPublishing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!IS_HTTP_BACKEND_ENABLED) return;
    let cancelled = false;
    Promise.all([authService.listRuns(15), authService.listUsers()])
      .then(([runsRes, usersRes]) => {
        if (cancelled) return;
        setRuns(runsRes);
        setUsers(usersRes);
        setErrorMessage(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setErrorMessage(serviceError(err).message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshTick]);

  function reload() {
    if (!IS_HTTP_BACKEND_ENABLED) return;
    setLoading(true);
    setErrorMessage(null);
    setRefreshTick((n) => n + 1);
  }

  async function triggerRun() {
    setPublishing(true);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const res = await authService.publishForecastRun();
      setStatusMessage(
        `Corrida #${res.corridaId} publicada (${res.horas} horas, motor ${res.motor}, versión ${res.versionModelo}).`,
      );
      reload();
      retryAvailability();
    } catch (err) {
      setErrorMessage(serviceError(err).message);
    } finally {
      setPublishing(false);
    }
  }

  async function toggleVerification(itineraryId: string, verified: boolean) {
    setErrorMessage(null);
    try {
      await authService.setItineraryVerification(itineraryId, !verified);
      retryCatalog();
      setStatusMessage(`Estado de verificación actualizado para ${itineraryId}.`);
    } catch (err) {
      setErrorMessage(serviceError(err).message);
    }
  }

  return (
    <div className="page operational-page admin-page">
      <PageHeading
        id="ADM"
        title="Administración operativa"
        description="Gestión de corridas GFS/ARGON, verificación de rutas y auditoría de cuentas."
        actions={
          <>
            <Button onClick={reload} disabled={loading}>
              <RefreshCw size={15} aria-hidden="true" /> Actualizar
            </Button>
            {IS_HTTP_BACKEND_ENABLED && (
              <button
                type="button"
                className="button button-primary"
                disabled={publishing}
                onClick={() => void triggerRun()}
              >
                <Play size={15} aria-hidden="true" />
                {publishing ? 'Ejecutando corrida GFS…' : 'Publicar nueva corrida'}
              </button>
            )}
          </>
        }
      />

      {!IS_HTTP_BACKEND_ENABLED && (
        <Notice warning>
          Estás ejecutando el frontend en modo offline sin backend HTTP conectado. Conecta{' '}
          <code>VITE_API_BASE_URL</code> para administrar corridas reales en PostgreSQL/FastAPI.
        </Notice>
      )}

      {statusMessage && <Notice>{statusMessage}</Notice>}
      {errorMessage && <Feedback kind="error" message={errorMessage} />}

      {loading ? (
        <Feedback kind="loading" message="Cargando panel administrativo…" />
      ) : (
        <div className="admin-grid">
          <Panel
            title="Historial de corridas publicadas"
            subtitle="Registro inmutable de emisiones GFS, versión del modelo y huella SHA-256."
            actions={<Badge>{runs.length} corridas</Badge>}
          >
            {runs.length === 0 ? (
              <p className="muted">No hay corridas registradas todavía.</p>
            ) : (
              <div className="table-scroll">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Motor / Versión</th>
                      <th>Emisión GFS (Perú)</th>
                      <th>Horas</th>
                      <th>SHA-256</th>
                    </tr>
                  </thead>
                  <tbody>
                    {runs.map((run) => (
                      <tr key={run.id}>
                        <td>#{run.id}</td>
                        <td>
                          <strong>{run.engine}</strong> · {run.versionModelo}
                        </td>
                        <td>{formatLimaDate(run.gfsIssuedAt)}</td>
                        <td>{run.hoursCount}</td>
                        <td>
                          <code>{run.weightsSha256.slice(0, 12)}…</code>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          <Panel
            title="Cuentas y control de acceso (RBAC)"
            subtitle="Usuarios registrados en base de datos con contraseñas protegidas por bcrypt."
            actions={
              <Badge>
                <Users size={13} aria-hidden="true" /> {users.length}
              </Badge>
            }
          >
            {users.length === 0 ? (
              <p className="muted">Sin registros cargados.</p>
            ) : (
              <ul className="admin-list">
                {users.map((u) => (
                  <li key={u.id}>
                    <div>
                      <strong>{u.fullName}</strong>
                      <small>{u.email}</small>
                    </div>
                    <Badge tone={u.role === 'admin' ? 'info' : 'demo'}>
                      <Shield size={12} aria-hidden="true" /> {u.role}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          {data.status === 'ready' && (
            <Panel
              title="Verificación del catálogo"
              subtitle="Alterna el estado verificado de cada itinerario compartido."
            >
              <ul className="admin-list">
                {data.catalog.map((route) => {
                  const verified = Boolean(route.routeVerified ?? route.coverage === 'verified');
                  return (
                    <li key={route.id}>
                      <div>
                        <strong>{route.name}</strong>
                        <small>
                          {route.id} · {route.stages.length} etapas · cobertura {route.coverage}
                        </small>
                      </div>
                      <Button
                        onClick={() => void toggleVerification(route.id, verified)}
                        disabled={!IS_HTTP_BACKEND_ENABLED}
                      >
                        <CheckCircle2 size={14} aria-hidden="true" />
                        {verified ? 'Verificada' : 'Marcar verificada'}
                      </Button>
                    </li>
                  );
                })}
              </ul>
            </Panel>
          )}
        </div>
      )}
    </div>
  );
}
