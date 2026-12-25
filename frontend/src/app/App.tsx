import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { RequireAuth } from '../components/auth/RouteGuard';
import { screenInfo } from '../config/navigation';
import { AdminPanel } from '../pages/AdminPanel';
import { CompanionDemo } from '../pages/CompanionDemo';
import { DepartureSheet } from '../pages/DepartureSheet';
import { Evaluation } from '../pages/Evaluation';
import { Explorer } from '../pages/Explorer';
import { Laboratory } from '../pages/Laboratory';
import { Login } from '../pages/Login';
import { NotFound } from '../pages/NotFound';
import { OperationsCenter } from '../pages/OperationsCenter';
import { Planner } from '../pages/Planner';
import { AuthProvider } from './AuthProvider';
import { ErrorBoundary } from './ErrorBoundary';
import { PlanningProvider } from './PlanningProvider';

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
        <AuthProvider>
          <PlanningProvider>
            <RouteEffects />
            <Routes>
              <Route element={<AppLayout />}>
                <Route index element={<OperationsCenter />} />
                <Route path="/explorar" element={<Explorer />} />
                <Route path="/login" element={<Login />} />
                <Route
                  path="/planificar"
                  element={
                    <RequireAuth roles={['operator', 'admin']}>
                      <Planner />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/comparar"
                  element={
                    <RequireAuth roles={['operator', 'admin']}>
                      <Evaluation />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/ficha"
                  element={
                    <RequireAuth roles={['operator', 'admin']}>
                      <DepartureSheet />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/laboratorio"
                  element={
                    <RequireAuth roles={['operator', 'admin']}>
                      <Laboratory />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/acompanante-demo"
                  element={
                    <RequireAuth roles={['operator', 'admin']}>
                      <CompanionDemo />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <RequireAuth roles={['admin']}>
                      <AdminPanel />
                    </RequireAuth>
                  }
                />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </PlanningProvider>
        </AuthProvider>
      </ErrorBoundary>
    </BrowserRouter>
  );
}
