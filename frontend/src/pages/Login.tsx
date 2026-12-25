import { KeyRound, LogIn, ShieldCheck, UserPlus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../app/auth-context';
import { Feedback } from '../components/feedback/Feedback';
import { Field, Notice, PageHeading, Panel } from '../components/ui/Operational';
import { Button } from '../components/ui/primitives';
import { serviceError } from '../services/errors';

export function Login() {
  const { login, register, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from || '/planificar';

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErrorMessage(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(email, fullName, password);
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const detail = err instanceof Error ? err.message : serviceError(err).message;
      setErrorMessage(detail);
    } finally {
      setLoading(false);
    }
  }

  async function quickLogin(demoEmail: string, demoPassword: string, target?: string) {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setErrorMessage(null);
    setLoading(true);
    try {
      await login(demoEmail, demoPassword);
      navigate(target ?? redirectTo, { replace: true });
    } catch (err) {
      const detail = err instanceof Error ? err.message : serviceError(err).message;
      setErrorMessage(detail);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page operational-page auth-page">
      <PageHeading
        id="AUTH"
        title={mode === 'login' ? 'Iniciar sesión operativa' : 'Registrar operador'}
        description="Accede al planificador de alternativas, evaluación meteorológica y laboratorio de grillas mediante JWT."
      />

      {isAuthenticated && user && (
        <Notice>
          Sesión activa como <strong>{user.fullName}</strong> ({user.role}). Puedes navegar a las
          secciones protegidas o cambiar de cuenta abajo.
        </Notice>
      )}

      <div className="auth-grid">
        <Panel
          title={mode === 'login' ? 'Credenciales de acceso' : 'Crear cuenta de operador'}
          subtitle={
            mode === 'login'
              ? 'Usa tu correo registrado o las credenciales demo de evaluación.'
              : 'Las cuentas nuevas se crean con rol operator.'
          }
          actions={
            <div className="auth-mode-switch" role="tablist" aria-label="Modo de acceso">
              <Button
                onClick={() => {
                  setMode('login');
                  setErrorMessage(null);
                }}
                aria-pressed={mode === 'login'}
              >
                <LogIn size={15} aria-hidden="true" /> Ingresar
              </Button>
              <Button
                onClick={() => {
                  setMode('register');
                  setErrorMessage(null);
                }}
                aria-pressed={mode === 'register'}
              >
                <UserPlus size={15} aria-hidden="true" /> Registrarse
              </Button>
            </div>
          }
        >
          <form onSubmit={(event) => void handleSubmit(event)} className="auth-form">
            {mode === 'register' && (
              <Field label="Nombre completo" htmlFor="auth-name">
                <input
                  id="auth-name"
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Guía o responsable de operaciones"
                />
              </Field>
            )}
            <Field label="Correo electrónico" htmlFor="auth-email">
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="operador@argon.pe"
              />
            </Field>
            <Field
              label="Contraseña"
              htmlFor="auth-password"
              hint={mode === 'register' ? 'Mínimo 8 caracteres.' : undefined}
            >
              <input
                id="auth-password"
                type="password"
                required
                minLength={mode === 'register' ? 8 : 6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
              />
            </Field>
            {errorMessage && <Feedback kind="error" message={errorMessage} />}
            <button type="submit" className="button button-primary" disabled={loading}>
              <KeyRound size={16} aria-hidden="true" />
              {loading
                ? 'Validando…'
                : mode === 'login'
                  ? 'Iniciar sesión'
                  : 'Crear cuenta e ingresar'}
            </button>
          </form>
        </Panel>

        <Panel
          title="Acceso rápido de demostración (Portafolio)"
          subtitle="Cuentas demo presembradas con hash bcrypt y permisos diferenciados por rol."
        >
          <div className="demo-accounts-list">
            <div className="demo-account-card">
              <div>
                <strong>Rol Operador</strong>
                <p className="muted">
                  <code>operador@argon.pe</code> · <code>ArgonOperador#2026</code>
                </p>
                <small>Acceso a Planificar, Evaluación, Ficha y Laboratorio de grillas.</small>
              </div>
              <Button
                disabled={loading}
                onClick={() => void quickLogin('operador@argon.pe', 'ArgonOperador#2026')}
              >
                Entrar como Operador
              </Button>
            </div>
            <div className="demo-account-card">
              <div>
                <strong>
                  <ShieldCheck size={15} aria-hidden="true" /> Rol Administrador
                </strong>
                <p className="muted">
                  <code>admin@argon.pe</code> · <code>ArgonAdmin#2026</code>
                </p>
                <small>
                  Incluye panel de corridas GFS, gestión de rutas y auditoría de usuarios.
                </small>
              </div>
              <Button
                disabled={loading}
                onClick={() => void quickLogin('admin@argon.pe', 'ArgonAdmin#2026', '/admin')}
              >
                Entrar como Admin
              </Button>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}
