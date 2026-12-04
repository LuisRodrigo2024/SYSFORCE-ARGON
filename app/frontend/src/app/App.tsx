import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { OperationsCenter } from '../pages/OperationsCenter';
import { ProvisionalPage } from '../pages/ProvisionalPage';
import { NotFound } from '../pages/NotFound';
import { futureScreens } from '../config/navigation';

function RouteEffects() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    const screen = futureScreens[pathname as keyof typeof futureScreens];
    document.title = `ARGON · ${pathname === '/' ? 'Centro de operaciones' : screen?.title ?? 'Ruta no encontrada'}`;
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.getElementById('main-content')?.focus({ preventScroll: true });
  }, [pathname, search]);
  return null;
}

export function App() {
  return <BrowserRouter><RouteEffects/><Routes><Route element={<AppLayout/>}><Route index element={<OperationsCenter/>}/>{Object.keys(futureScreens).map(path => <Route key={path} path={path} element={<ProvisionalPage/>}/>)}<Route path="*" element={<NotFound/>}/></Route></Routes></BrowserRouter>;
}
