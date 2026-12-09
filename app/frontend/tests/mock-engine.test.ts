import test from 'node:test';
import assert from 'node:assert/strict';
import { createMockProvider } from '../src/mocks/mock-provider.ts';
import { ProductServiceFailure } from '../src/services/errors.ts';
import { localToIso, sampleHour } from '../src/lib/time.ts';
import type { EvaluationRequest } from '../src/types/domain.ts';

function request(date = '2026-12-05'): EvaluationRequest {
  return {
    alternatives: [
      {
        id: 'a',
        itineraryId: 'demo-ridge',
        date,
        time: '05:00',
        resources: 'unknown',
        access: 'unknown',
      },
      {
        id: 'b',
        itineraryId: 'demo-ridge',
        date,
        time: '09:00',
        resources: 'unknown',
        access: 'unknown',
      },
    ],
    preferences: { minTemperatureC: null, maxWindKmh: null },
    restrictions: { maxDurationMinutes: null, allowedHours: null },
    operatorNotes: '',
  };
}

test('same request is deterministic, with distinct hourly samples and no assumed restrictions', async () => {
  const service = createMockProvider(0),
    input = request();
  const first = await service.evaluate(input);
  assert.deepEqual(first, await service.evaluate(input));
  assert.equal(first.alternatives[0].summary.evaluatedStages, 5);
  assert.equal(first.alternatives[0].summary.preference, 'not_configured');
  assert.equal(first.alternatives[0].operational.state, 'unknown');
  assert.notEqual(
    first.alternatives[0].summary.minTemperatureC,
    first.alternatives[1].summary.minTemperatureC,
  );
  assert.equal(first.alternatives[0].stages[1].estimatedAt, '2026-12-05T11:15:00.000Z');
  assert.equal(first.alternatives[0].stages[1].metadata.validAt, '2026-12-05T11:00:00.000Z');
  assert.equal(first.metadata.issuedAt, null);
  assert.equal(first.metadata.modelVersion, null);
});

test('OP02, OP03 and the fine OP04 cell share the same source', async () => {
  const service = createMockProvider(0);
  const result = await service.evaluate(request());
  const stage = result.alternatives[0].stages[1];
  const localized = await service.getLocalWeather({
    itineraryId: 'demo-ridge',
    stageId: stage.stageId,
    date: '2026-12-05',
    time: '06:15',
  });
  assert.deepEqual(localized.condition, stage.condition);
  const grids = await service.getGrids({
    variable: 'temperature',
    date: '2026-12-05',
    time: '06:00',
  });
  assert.equal(
    grids.grids[1].values[stage.syntheticCell!.row][stage.syntheticCell!.column],
    localized.condition!.temperatureC,
  );
  assert.equal(grids.grids[0].rowZero, 'north');
  assert.equal(grids.grids[1].rowZero, 'south');
  assert.deepEqual(
    grids.grids.map((g) => [g.values.length, g.values[0].length]),
    [
      [17, 13],
      [70, 35],
    ],
  );
});

test('preferences update independently of operational feasibility', async () => {
  const input = request();
  input.preferences.minTemperatureC = 5;
  const result = await createMockProvider(0).evaluate(input);
  assert.equal(result.alternatives[0].summary.preference, 'outside');
  assert.equal(result.alternatives[1].summary.preference, 'meets');
  assert.equal(result.alternatives[1].operational.state, 'unknown');
  input.alternatives[1].resources = 'unavailable';
  const restricted = await createMockProvider(0).evaluate(input);
  assert.equal(restricted.alternatives[1].summary.preference, 'meets');
  assert.equal(restricted.alternatives[1].operational.state, 'incompatible');
});

test('different routes, declared duration and daily time window are respected', async () => {
  const input = request();
  input.alternatives[1].itineraryId = 'demo-valley';
  input.alternatives.forEach((a) => {
    a.resources = 'confirmed';
    a.access = 'confirmed';
  });
  input.restrictions = { maxDurationMinutes: 300, allowedHours: { start: '08:00', end: '18:00' } };
  const result = await createMockProvider(0).evaluate(input);
  assert.equal(result.alternatives[0].operational.state, 'incompatible');
  assert.equal(result.alternatives[1].operational.state, 'compatible');
  assert.equal(result.alternatives[1].stages[2].elapsedMinutes, 135);
});

test('partial and unavailable data stay null and do not inflate indicators', async () => {
  const service = createMockProvider(0);
  const partial = await service.evaluate(request('2026-12-06'));
  const a = partial.alternatives[0];
  assert.equal(a.dataState, 'partial');
  assert.equal(a.summary.missingStages, 1);
  assert.equal(a.stages[2].condition, null);
  const valid = a.stages.flatMap((s) => (s.condition ? [s.condition] : []));
  assert.equal(a.summary.minTemperatureC, Math.min(...valid.map((v) => v.temperatureC)));
  const unavailable = await service.evaluate(request('2026-12-08'));
  assert.equal(unavailable.alternatives[0].dataState, 'unavailable');
  assert.equal(unavailable.alternatives[0].summary.minTemperatureC, null);
  assert.equal(unavailable.alternatives[0].summary.maxWindKmh, null);
  assert.equal(unavailable.alternatives[0].summary.meanHumidityPct, null);
  const grids = await service.getGrids({ variable: 'humidity', date: '2026-12-06', time: '08:00' });
  assert.equal(grids.grids[1].values[58][25], null);
});

test('invalid date, duplicate, full-route horizon and malformed criteria are rejected', async () => {
  const service = createMockProvider(0);
  const duplicated = request();
  duplicated.alternatives[1].time = '05:00';
  await assert.rejects(
    service.evaluate(duplicated),
    (e) =>
      e instanceof ProductServiceFailure && !!e.detail.fieldErrors?.['alternative.1.duplicate'],
  );
  const outside = request('2026-12-12');
  outside.alternatives[0].time = '20:00';
  await assert.rejects(
    service.evaluate(outside),
    (e) => e instanceof ProductServiceFailure && !!e.detail.fieldErrors?.['alternative.0.horizon'],
  );
  assert.equal(localToIso('2026-02-30', '05:00'), null);
  assert.equal(localToIso('2026-12-05', '25:00'), null);
  const invalid = request();
  invalid.preferences.maxWindKmh = -1;
  await assert.rejects(service.evaluate(invalid));
  await assert.rejects(
    service.getLocalWeather({
      itineraryId: 'demo-ridge',
      stageId: 'r1',
      date: '2026-12-20',
      time: '05:00',
    }),
    (e) => e instanceof ProductServiceFailure && e.detail.category === 'horizon',
  );
});

test('recoverable demo interruption fails once and the same request can be retried', async () => {
  const service = createMockProvider(0),
    input = request('2026-12-07');
  await assert.rejects(
    service.evaluate(input),
    (e) =>
      e instanceof ProductServiceFailure &&
      e.detail.code === 'DEMO_RECOVERABLE' &&
      e.detail.retryable,
  );
  assert.equal((await service.evaluate(input)).alternatives[0].dataState, 'complete');
});

test('changing variable or hour changes grids; repeating either preserves exact values', async () => {
  const service = createMockProvider(0);
  const temp = await service.getGrids({
    variable: 'temperature',
    date: '2026-12-05',
    time: '09:00',
  });
  const humidity = await service.getGrids({
    variable: 'humidity',
    date: '2026-12-05',
    time: '09:00',
  });
  const later = await service.getGrids({
    variable: 'temperature',
    date: '2026-12-05',
    time: '10:00',
  });
  assert.notDeepEqual(temp.grids[1].values, humidity.grids[1].values);
  assert.notDeepEqual(temp.grids[1].values, later.grids[1].values);
  assert.deepEqual(
    temp,
    await service.getGrids({ variable: 'temperature', date: '2026-12-05', time: '09:00' }),
  );
  assert.equal(temp.unit, '°C');
  assert.equal(humidity.unit, '%');
  assert.equal(sampleHour('2026-12-05T14:59:00.000Z'), '2026-12-05T14:00:00.000Z');
});

test('pending queries honor cancellation', async () => {
  const controller = new AbortController();
  const promise = createMockProvider(30).getGrids(
    { variable: 'wind', date: '2026-12-05', time: '09:00' },
    controller.signal,
  );
  controller.abort();
  await assert.rejects(promise, (e) => e instanceof DOMException && e.name === 'AbortError');
});
