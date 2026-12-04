import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ArrowUpRight, Menu, Mountain, X } from 'lucide-react';
import { mainNavigation, screenInfo } from '../../config/navigation';

export function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  return (
    <div className="app-shell">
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
            <Mountain size={25} strokeWidth={1.6} />
          </span>
          <span>
            ARGON<small>INTELIGENCIA METEOROLÓGICA</small>
          </span>
        </Link>
        <button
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
          <p className="nav-caption">ESPACIO DE TRABAJO</p>
          {mainNavigation.map(({ path, label, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end={path === '/'}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) => (isActive ? 'nav-item active' : 'nav-item')}
            >
              <Icon size={19} strokeWidth={1.6} aria-hidden="true" />
              {label}
              <span className="nav-indicator" />
            </NavLink>
          ))}
          <div className="nav-secondary">
            <p className="nav-caption">EVALUACIÓN Y SALIDA</p>
            <NavLink to="/comparar" className="nav-item" onClick={() => setMenuOpen(false)}>
              Evaluación y comparador <span className="nav-pill">S04</span>
            </NavLink>
            <NavLink to="/ficha" className="nav-item" onClick={() => setMenuOpen(false)}>
              Ficha de salida <span className="nav-pill">S05</span>
            </NavLink>
          </div>
        </nav>
        <div className="sidebar-bottom">
          <div className="region-mark">
            <Mountain size={26} aria-hidden="true" />
            <span>
              Cordillera Blanca<small>ÁNCASH, PERÚ</small>
            </span>
          </div>
          <p>
            El territorio como punto de partida.
            <br />
            La información como guía.
          </p>
          <div className="project-credit">
            SYSFORCE <span>×</span> HACKATHON IA PUCP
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
        <main id="main-content" tabIndex={-1}>
          <Outlet />
        </main>
        <footer className="footer">
          <span>
            ARGON <span className="footer-divider">/</span> Inteligencia para cada etapa.
          </span>
          <Link to="/laboratorio">
            Acerca del modelo <ArrowUpRight size={13} aria-hidden="true" />
          </Link>
          <span>Hora de Perú · America/Lima</span>
        </footer>
      </div>
    </div>
  );
}
