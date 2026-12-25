import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  CircleHelp,
  ClipboardList,
  LogIn,
  LogOut,
  Menu,
  Mountain,
  Scale,
  Shield,
  X,
} from 'lucide-react';
import { useAuth } from '../../app/auth-context';
import { usePlanning } from '../../app/planning-context';
import { mainNavigation, screenInfo } from '../../config/navigation';
import { IS_HTTP_BACKEND_ENABLED } from '../../config/env';
import { ArgonMark } from '../ui/ArgonMark';
import { GuideTour } from './GuideTour';

const baseNavigation = [
  ...mainNavigation,
  { path: '/comparar', label: 'Evaluación', icon: Scale },
  { path: '/ficha', label: 'Ficha de salida', icon: ClipboardList },
];

const storageKey = 'argon-guide-v1-seen';

function hasSeenGuide() {
  try {
    return localStorage.getItem(storageKey) === '1';
  } catch {
    return false;
  }
}

function markGuideSeen() {
  try {
    localStorage.setItem(storageKey, '1');
  } catch {
    // Ignore storage unavailability
  }
}

export function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout, hasRole } = useAuth();
  const { data } = usePlanning();
  const [guideOpen, setGuideOpen] = useState(() => location.pathname === '/' && !hasSeenGuide());
  const reducedMotion = useReducedMotion();

  const navigation = hasRole('admin')
    ? [...baseNavigation, { path: '/admin', label: 'Administración', icon: Shield }]
    : baseNavigation;

  const isDemo =
    data.status === 'ready' ? data.availability.isDemo !== false : !IS_HTTP_BACKEND_ENABLED;

  function closeGuide(skipped: boolean) {
    markGuideSeen();
    setGuideOpen(false);
    if (skipped) {
      requestAnimationFrame(() => {
        document.getElementById('main-content')?.focus({ preventScroll: true });
      });
    }
  }

  return (
    <div className={`app-shell${guideOpen ? ' guide-active' : ''}`}>
      <a className="skip-link" href="#main-content">
        Saltar al contenido
      </a>
      <aside className="sidebar">
        <Link
          to="/"
          className="brand"
          aria-label="ARGON, inicio"
          onClick={() => setMenuOpen(false)}
        >
          <span className="brand-mark">
            <ArgonMark />
          </span>
          <span>
            ARGON<small>Planea con perspectiva</small>
          </span>
        </Link>
        <button
          type="button"
          className="mobile-menu"
          aria-label={menuOpen ? 'Cerrar navegación' : 'Abrir navegación'}
          aria-expanded={menuOpen}
          aria-controls="primary-nav"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>
        <nav
          id="primary-nav"
          aria-label="Navegación principal"
          className={menuOpen ? 'nav-open' : ''}
        >
          <LayoutGroup id="argon-navigation">
            {navigation.map(({ path, label, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                end
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) => (isActive ? 'nav-item active' : 'nav-item')}
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        className="nav-selection"
                        layoutId={reducedMotion ? undefined : 'current'}
                        transition={{ type: 'spring', stiffness: 460, damping: 37 }}
                        aria-hidden="true"
                      />
                    )}
                    <Icon size={19} strokeWidth={1.6} aria-hidden="true" />
                    <span className="nav-label">{label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </LayoutGroup>
        </nav>
        <div className="sidebar-bottom">
          <div className="region-mark">
            <Mountain size={26} aria-hidden="true" />
            <span>
              Cordillera Blanca<small>ÁNCASH, PERÚ</small>
            </span>
          </div>
          <div className="session-box">
            {isAuthenticated && user ? (
              <>
                <div className="session-user">
                  <strong>{user.fullName}</strong>
                  <small>{user.role}</small>
                </div>
                <button
                  type="button"
                  className="session-action"
                  onClick={() => {
                    logout();
                    setMenuOpen(false);
                    navigate('/');
                  }}
                >
                  <LogOut size={14} aria-hidden="true" /> Cerrar sesión
                </button>
              </>
            ) : (
              <Link to="/login" className="session-action" onClick={() => setMenuOpen(false)}>
                <LogIn size={14} aria-hidden="true" /> Iniciar sesión
              </Link>
            )}
          </div>
          <div className="project-credit">
            SYSFORCE <span>/</span> ARGON 2026
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <nav className="breadcrumb" aria-label="Ruta de navegación">
            <Link to="/">ARGON</Link>
            <span>/</span>
            <span aria-current="page">
              {screenInfo[location.pathname]?.title ?? 'Ruta no encontrada'}
            </span>
          </nav>
          <span className="demo-indicator">
            <span />
            {IS_HTTP_BACKEND_ENABLED
              ? isDemo
                ? 'Backend conectado · Motor demo'
                : 'Backend operativo · Modelo ARGON'
              : 'Modo offline — Datos simulados'}
          </span>
        </header>
        <main
          id="main-content"
          tabIndex={-1}
          data-view={location.pathname === '/' ? 'home' : 'workspace'}
        >
          <motion.div
            key={location.pathname}
            initial={reducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.26, ease: 'easeOut' }}
          >
            <Outlet />
          </motion.div>
        </main>
        <footer className="footer">
          <span>
            ARGON <span className="footer-divider">/</span> Perspectiva para cada etapa.
          </span>
          <button
            type="button"
            className="guide-reopen"
            onClick={() => {
              setMenuOpen(false);
              if (location.pathname !== '/') navigate('/');
              setGuideOpen(true);
            }}
          >
            <CircleHelp size={16} aria-hidden="true" /> Ver guía
          </button>
          <span>Hora de Perú · America/Lima</span>
        </footer>
      </div>
      {guideOpen && <GuideTour onClose={closeGuide} />}
    </div>
  );
}
