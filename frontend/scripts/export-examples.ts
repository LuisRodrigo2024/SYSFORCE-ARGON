import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createMockProvider } from '../src/mocks/mock-provider.ts';
import { serviceError } from '../src/services/errors.ts';
import type { EvaluationRequest } from '../src/types/domain.ts';

const service = createMockProvider(0);
const root = path.resolve(import.meta.dirname, '../docs/examples');
await mkdir(root, { recursive: true });
async function save(name: string, operation: string, payload: unknown) {
  await writeFile(
    path.join(root, name + '.json'),
    JSON.stringify(
      {
        isDemo: true,
        provisional: true,
        operation,
        note: 'Ejemplo del prototipo, no contrato API definitivo. Sin endpoints acordados.',
        payload,
      },
      null,
      2,
    ) + '\n',
  );
}
const request: EvaluationRequest = {
  alternatives: [
    {
      id: 'alternative-1',
      itineraryId: 'demo-ridge',
      date: '2026-12-05',
      time: '05:00',
      resources: 'unknown',
      access: 'unknown',
    },
    {
      id: 'alternative-2',
      itineraryId: 'demo-ridge',
      date: '2026-12-05',
      time: '09:00',
      resources: 'confirmed',
      access: 'confirmed',
    },
  ],
  preferences: { minTemperatureC: 5, maxWindKmh: null },
  restrictions: { maxDurationMinutes: null, allowedHours: null },
  operatorNotes: 'Confirmar recursos y acceso antes de organizar una salida real.',
};
await save('catalog', 'OP01', { itineraries: await service.getItineraries() });
const localRequest = {
  itineraryId: 'demo-ridge',
  stageId: 'r-ascent',
  date: '2026-12-05',
  time: '06:15',
};
await save('localized-weather', 'OP02', {
  request: localRequest,
  response: await service.getLocalWeather(localRequest),
});
await save('evaluation-request', 'OP03', request);
await save('evaluation-response', 'OP03', await service.evaluate(request));
const partial = structuredClone(request);
partial.alternatives.forEach((a) => {
  a.date = '2026-12-06';
});
await save('evaluation-partial', 'OP03', {
  request: partial,
  response: await service.evaluate(partial),
});
const gridRequest = { variable: 'temperature' as const, date: '2026-12-05', time: '06:00' };
const gridResponse = await service.getGrids(gridRequest);
await save('grids', 'OP04', {
  request: gridRequest,
  responseMetadata: { ...gridResponse, grids: undefined },
  storage: 'values[row][column]; row-major; null = muestra ausente; UI orienta norte arriba',
  fullMatrixIncluded: false,
  grids: gridResponse.grids.map(({ values, ...meta }) => ({
    ...meta,
    fullMatrixShape: [meta.rows, meta.columns],
    sampleOnly: true,
    omittedValues: meta.rows * meta.columns - 6,
    cellsExcerpt: [0, 1].flatMap((row) =>
      [0, 1, 2].map((column) => ({ row, column, value: values[row][column] })),
    ),
  })),
});
await save('service-status', 'OP05', await service.getAvailability());
await save('model-information', 'OP06', await service.getModelInformation());
const failing = structuredClone(request);
failing.alternatives.forEach((a) => {
  a.date = '2026-12-07';
});
try {
  await service.evaluate(failing);
} catch (error) {
  await save('service-error', 'OP03', {
    request: failing,
    error: serviceError(error),
    recovery: 'Reintentar exactamente la misma solicitud en esta sesión.',
  });
}
console.log('Exportados 9 ejemplos desde ProductService simulado.');
