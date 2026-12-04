import { Compass, FlaskConical, House, Route, type LucideIcon } from 'lucide-react';

export const mainNavigation: { path: string; label: string; icon: LucideIcon }[] = [
  { path: '/', label: 'Inicio', icon: House },
  { path: '/explorar', label: 'Explorar', icon: Compass },
  { path: '/planificar', label: 'Planificar', icon: Route },
  { path: '/laboratorio', label: 'Laboratorio de IA', icon: FlaskConical },
];

export const futureScreens = {
  '/explorar': { id: 'S02', title: 'Explorador de itinerarios', intro: 'Un lugar para conocer el recorrido antes de planificar la salida.', next: '/planificar', nextLabel: 'Ir al planificador', needs: ['Catálogo de itinerarios y etapas', 'Duración, coordenadas y cobertura', 'Consulta meteorológica por lugar y hora'], rf: 'RF01 · RF02 · RF08 · RF10', operations: 'OP01 · OP02' },
  '/planificar': { id: 'S03', title: 'Planificador de operaciones', intro: 'Cada alternativa comienza con una ruta, una fecha y una hora de salida.', next: '/comparar', nextLabel: 'Ver estructura del comparador', needs: ['Itinerarios y horarios de salida', 'Preferencias meteorológicas opcionales', 'Restricciones operativas declaradas'], rf: 'RF03 · RF04 · RF10', operations: 'OP01 · OP05' },
  '/comparar': { id: 'S04', title: 'Evaluación y comparador', intro: 'Las condiciones de cada etapa, en el momento en que el grupo estará allí.', next: '/ficha', nextLabel: 'Ver estructura de la ficha', needs: ['Condiciones por etapa y hora de paso', 'Preferencias y restricciones por separado', 'Muestras disponibles, fuente y vigencia'], rf: 'RF05 · RF06 · RF07 · RF08 · RF10', operations: 'OP03 · OP05' },
  '/ficha': { id: 'S05', title: 'Ficha para guías y visitantes', intro: 'La información de una salida, preparada para acompañar al grupo.', next: '/comparar', nextLabel: 'Volver al comparador', needs: ['Resumen de una alternativa evaluada', 'Etapas e indicaciones del operador', 'Fuentes, vigencia y límites de interpretación'], rf: 'RF13 · RF14 · RF15 (P1)', operations: 'Resultados de OP03 · OP06 opcional' },
  '/laboratorio': { id: 'S06', title: 'Laboratorio del modelo', intro: 'Comprende cómo la inteligencia artificial aporta detalle al pronóstico.', next: '/planificar', nextLabel: 'Ir al planificador', needs: ['Grillas GFS y modelo para la misma hora', 'Variable, unidades, orientación y escala común', 'Fuente, versión y métricas reales disponibles'], rf: 'RF09 · RF08 · RF10', operations: 'OP04 · OP05 · OP06 (P1)' },
} as const;
