import type { ForecastAvailability, Itinerary } from '../types/domain';

export const demoCatalog: Itinerary[] = [
  {
    id: 'demo-ridge', name: 'Sendero de las cumbres',
    description: 'Un recorrido de referencia con ascenso y paso por una zona de altura.',
    durationMinutes: 360, kind: 'Caminata de altura', coverage: 'pending',
    source: 'Ejemplo ficticio para diseño de interfaz; no es una ruta operativa.', isDemo: true,
    illustration: 'ridge',
    stages: [
      { id: 'r1', name: 'Punto de partida', elapsedMinutes: 0, coordinates: null },
      { id: 'r2', name: 'Paso de altura', elapsedMinutes: 180, coordinates: null },
      { id: 'r3', name: 'Retorno', elapsedMinutes: 360, coordinates: null },
    ],
  },
  {
    id: 'demo-valley', name: 'Travesía del valle',
    description: 'Una alternativa de referencia entre el valle y un mirador de montaña.',
    durationMinutes: 270, kind: 'Recorrido de naturaleza', coverage: 'pending',
    source: 'Ejemplo ficticio para diseño de interfaz; no es una ruta operativa.', isDemo: true,
    illustration: 'valley',
    stages: [
      { id: 'v1', name: 'Inicio del valle', elapsedMinutes: 0, coordinates: null },
      { id: 'v2', name: 'Mirador', elapsedMinutes: 135, coordinates: null },
      { id: 'v3', name: 'Retorno', elapsedMinutes: 270, coordinates: null },
    ],
  },
];

export const demoAvailability: ForecastAvailability = {
  state: 'not_queried', source: null, issuedAt: null, validFrom: null, validTo: null,
  modelVersion: null, isDemo: true,
};
