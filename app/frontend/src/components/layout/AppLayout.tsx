import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ArrowUpRight, CircleHelp, ClipboardList, Menu, Mountain, Scale, X } from 'lucide-react';
import { mainNavigation, screenInfo } from '../../config/navigation';
import { ArgonMark } from '../ui/ArgonMark';
import { GuideTour } from './GuideTour';

const navigation = [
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
    // La guía también se puede cerrar si el navegador bloquea el almacenamiento.
  }
}

export function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const [guideOpen, setGuideOpen] = useState(() => location.pathname === '/' && !hasSeenGuide());
  const reducedMotion = useReducedMotion();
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
          <p>
            Cada recorrido es distinto.
            <br />
            Cada hora también.
          </p>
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
            Modo demostración — Datos simulados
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
          <Link to="/laboratorio">
            Acerca del modelo <ArrowUpRight size={13} aria-hidden="true" />
          </Link>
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
