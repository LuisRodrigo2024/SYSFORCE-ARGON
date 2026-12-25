import { Compass, FlaskConical, House, Route, type LucideIcon } from 'lucide-react';

export const mainNavigation: { path: string; label: string; icon: LucideIcon }[] = [
  { path: '/', label: 'Inicio', icon: House },
  { path: '/explorar', label: 'Explorar', icon: Compass },
  { path: '/planificar', label: 'Planificar', icon: Route },
  { path: '/laboratorio', label: 'Laboratorio', icon: FlaskConical },
];

export const screenInfo: Record<string, { id: string; title: string }> = {
  '/': { id: 'S01', title: 'Centro de operaciones' },
  '/explorar': { id: 'S02', title: 'Explorador de itinerarios' },
  '/planificar': { id: 'S03', title: 'Planificador de operaciones' },
  '/comparar': { id: 'S04', title: 'Evaluación y comparador' },
  '/ficha': { id: 'S05', title: 'Ficha para guías y visitantes' },
  '/laboratorio': { id: 'S06', title: 'Laboratorio del modelo' },
  '/acompanante-demo': { id: 'Demo', title: 'Prueba el acompañante' },
  '/login': { id: 'AUTH', title: 'Acceso operativo' },
  '/admin': { id: 'ADM', title: 'Administración' },
};
