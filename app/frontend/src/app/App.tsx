import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { OperationsCenter } from '../pages/OperationsCenter';
import { NotFound } from '../pages/NotFound';
import { screenInfo } from '../config/navigation';
import { PlanningProvider } from './PlanningProvider';
import { ErrorBoundary } from './ErrorBoundary';
import { Planner } from '../pages/Planner';
import { Evaluation } from '../pages/Evaluation';
import { Explorer } from '../pages/Explorer';
import { DepartureSheet } from '../pages/DepartureSheet';
import { CompanionDemo } from '../pages/CompanionDemo';
function RouteEffects() {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title = `ARGON · ${screenInfo[pathname]?.title ?? 'Ruta no encontrada'}`;
  }, [pathname]);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.getElementById('main-content')?.focus({ preventScroll: true });
  }, [pathname]);
  return null;
}
export function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <PlanningProvider>
          <RouteEffects />
          <Routes>
            <Route element={<AppLayout />}>
              <Route index element={<OperationsCenter />} />
              <Route path="/planificar" element={<Planner />} />
              <Route path="/comparar" element={<Evaluation />} />
              {/* Ruta /laboratorio oculta temporalmente del frontend; conservar src/pages/Laboratory.tsx */}
              <Route path="/explorar" element={<Explorer />} />
              <Route path="/ficha" element={<DepartureSheet />} />
              <Route path="/acompanante-demo" element={<CompanionDemo />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </PlanningProvider>
      </ErrorBoundary>
    </BrowserRouter>
  );
}
