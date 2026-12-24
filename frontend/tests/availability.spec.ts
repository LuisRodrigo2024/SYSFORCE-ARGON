import { test, expect } from './fixtures';
import type { Route } from '@playwright/test';
import { normalizeAvailability, normalizeLocalWeather } from '../src/services/weather-demo-http';
import { demoCatalog } from '../src/mocks/catalog';
import { addMinutes, localParts, sampleHour } from '../src/lib/time';
import { hasForecastAvailability } from '../src/lib/availability';

const renderUnavailable = {
  state: 'unavailable',
  isDemo: true,
  source: null,
  issuedAt: null,
  generatedAt: null,
  modelVersion: null,
  validFrom: null,
  validTo: null,
  timeZone: 'America/Lima',
  suggestedDate: '2026-12-08',
  availableTimes: [],
  samplingPolicy: 'previous-full-hour',
  geographicCoverage: 'unverified',
  issuedAgeHours: null,
  warnings: [],
};

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function fulfillJson(route: Route, body: unknown) {
  return route.fulfill({
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

test('Render unavailable payload reproduces the old RangeError and now normalizes safely', async () => {
  const previousLocalParts = (value: string | null) =>
    new Date(Date.parse(value as string) - 5 * 60 * 60 * 1000).toISOString();

  expect(() => previousLocalParts(renderUnavailable.validFrom)).toThrow(RangeError);
  const availability = normalizeAvailability(renderUnavailable);
  expect(availability.state).toBe('unavailable');
  expect(availability.isDemo).toBe(true);
  expect(availability.validFrom).toBeNull();
  expect(availability.validTo).toBeNull();
  expect(availability.availableTimes).toEqual([]);
  expect(hasForecastAvailability(availability)).toBe(false);
  expect(localParts(null)).toEqual({ date: '', time: '' });
  expect(localParts(undefined)).toEqual({ date: '', time: '' });
  expect(localParts('not-a-date')).toEqual({ date: '', time: '' });
  expect(addMinutes('not-a-date', 60)).toBe('');
  expect(sampleHour('not-a-date')).toBe('');

  const malformed = normalizeAvailability({
    state: 'available',
    isDemo: false,
    validFrom: 'invalid',
    validTo: 'also-invalid',
    availableTimes: ['invalid', null],
  });
  expect(malformed.state).toBe('unavailable');
  expect(malformed.availableTimes).toEqual([]);
  const malformedCalendar = normalizeAvailability({
    state: 'available',
    validFrom: '2026-02-30T12:00:00Z',
    validTo: '2026-03-01T12:00:00Z',
    availableTimes: ['2026-02-30T12:00:00Z'],
  });
  expect(malformedCalendar.state).toBe('unavailable');
  expect(malformedCalendar.validFrom).toBeNull();
});

test('real forecast response keeps isDemo false and model provenance', async () => {
  const response = normalizeLocalWeather({
    isDemo: false,
    itineraryId: 'route-real',
    stageId: 'stage-real',
    estimatedAt: '2026-12-09T14:00:00.000Z',
    dataState: 'available',
    reason: null,
    syntheticCell: null,
    condition: {
      temperatureC: 8.5,
      humidityPct: 62.7,
      windKmh: 13.4,
      uMps: 2,
      vMps: 1,
      windDirectionDegrees: 63,
    },
    metadata: {
      isDemo: false,
      source: 'ARGON model',
      issuedAt: '2026-12-09T10:00:00.000Z',
      generatedAt: '2026-12-09T10:05:00.000Z',
      modelVersion: 'model-1',
      validAt: '2026-12-09T14:00:00.000Z',
      samplingPolicy: 'nearest-valid-hour',
      spatialReference: 'geographic-grid',
    },
  });
  expect(response.isDemo).toBe(false);
  expect(response.syntheticCell).toBeNull();
  expect(response.metadata.source).toBe('ARGON model');
  expect(response.metadata.modelVersion).toBe('model-1');
  expect(response.metadata.samplingPolicy).toBe('nearest-valid-hour');
  expect(response.metadata.spatialReference).toBe('geographic-grid');
});

test('simulated live-style forecast keeps its demo provenance', async () => {
  const availability = normalizeAvailability({
    state: 'available',
    isDemo: true,
    source: 'ARGON demonstration engine',
    validFrom: '2026-12-09T00:00:00.000Z',
    validTo: '2026-12-10T00:00:00.000Z',
    availableTimes: ['2026-12-09T14:00:00.000Z'],
  });
  expect(availability.state).toBe('available');
  expect(availability.isDemo).toBe(true);
  expect(hasForecastAvailability(availability)).toBe(true);

  const weather = normalizeLocalWeather({
    isDemo: false,
    itineraryId: 'route-demo',
    stageId: 'stage-demo',
    estimatedAt: '2026-12-09T14:00:00.000Z',
    dataState: 'available',
    condition: {
      temperatureC: 8,
      humidityPct: 60,
      windKmh: 12,
      uMps: 2,
      vMps: 1,
      windDirectionDegrees: 63,
    },
    metadata: {
      isDemo: true,
      source: 'ARGON demonstration engine',
      validAt: '2026-12-09T14:00:00.000Z',
    },
  });
  expect(weather.isDemo).toBe(true);
  expect(weather.metadata.isDemo).toBe(true);
});

test('available catalog stays navigable while forecast is unavailable', async ({ page }) => {
  test.skip(process.env.ARGON_API_FIXTURE !== '1', 'Run with ARGON_API_FIXTURE=1.');
  const apiOrigin = new URL(process.env.VITE_ARGON_DEMO_API_URL ?? 'http://argon.test').origin;
  let weatherRequests = 0;
  await page.route(apiOrigin + '/api/itinerarios', (route) => fulfillJson(route, demoCatalog));
  await page.route(apiOrigin + '/api/disponibilidad', (route) =>
    fulfillJson(route, renderUnavailable),
  );
  await page.route(apiOrigin + '/api/clima-puntual', async (route) => {
    weatherRequests++;
    await route.fulfill({ status: 500, headers: corsHeaders, body: '' });
  });

  await page.goto('/explorar');
  await expect(page.getByRole('heading', { name: 'Explorador de itinerarios' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Sendero de las cumbres/ })).toBeVisible();
  await expect(page.locator('.stage-timeline li')).toHaveCount(5);
  await expect(page.locator('.route-terrain')).toBeVisible();
  await expect(page.getByText(/El pronóstico meteorológico no está disponible/)).toBeVisible();
  await expect(page.getByLabel('Fecha · Perú')).toBeDisabled();
  await expect(page.locator('#weather-time')).toBeDisabled();
  await page.locator('.stage-timeline button').nth(1).click();
  await expect(page.locator('.route-terrain')).toBeVisible();
  expect(weatherRequests).toBe(0);

  await page.getByRole('button', { name: 'Planificar este itinerario' }).click();
  await expect(page).toHaveURL('/planificar');
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await page.getByRole('button', { name: 'Revisar evaluación', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Evaluar alternativa' })).toBeDisabled();
});

test('availability retry recovers into a real forecast without losing provenance', async ({
  page,
}) => {
  test.skip(process.env.ARGON_API_FIXTURE !== '1', 'Run with ARGON_API_FIXTURE=1.');
  const apiOrigin = new URL(process.env.VITE_ARGON_DEMO_API_URL ?? 'http://argon.test').origin;
  let availabilityReads = 0;
  await page.route(apiOrigin + '/api/itinerarios', (route) => fulfillJson(route, demoCatalog));
  await page.route(apiOrigin + '/api/disponibilidad', (route) => {
    availabilityReads++;
    return fulfillJson(
      route,
      availabilityReads <= 2
        ? renderUnavailable
        : {
            state: 'available',
            isDemo: false,
            source: 'ARGON model',
            issuedAt: '2026-12-09T10:00:00.000Z',
            modelVersion: 'model-1',
            validFrom: '2026-12-09T11:00:00.000Z',
            validTo: '2026-12-10T02:00:00.000Z',
            timeZone: 'America/Lima',
            suggestedDate: '2026-12-09',
            availableTimes: ['2026-12-09T14:00:00.000Z'],
            samplingPolicy: 'nearest-valid-hour',
            geographicCoverage: 'verified',
          },
    );
  });
  await page.route(apiOrigin + '/api/clima-puntual', async (route) => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: corsHeaders, body: '' });
      return;
    }
    await fulfillJson(route, {
      isDemo: false,
      itineraryId: 'demo-ridge',
      stageId: 'r1',
      estimatedAt: '2026-12-09T14:00:00.000Z',
      dataState: 'available',
      reason: null,
      syntheticCell: null,
      condition: {
        temperatureC: 8.5,
        humidityPct: 62.7,
        windKmh: 13.4,
        uMps: 2,
        vMps: 1,
        windDirectionDegrees: 63,
      },
      metadata: {
        isDemo: false,
        source: 'ARGON model',
        issuedAt: '2026-12-09T10:00:00.000Z',
        generatedAt: '2026-12-09T10:05:00.000Z',
        modelVersion: 'model-1',
        validAt: '2026-12-09T14:00:00.000Z',
        samplingPolicy: 'nearest-valid-hour',
        spatialReference: 'geographic-grid',
      },
    });
  });

  await page.goto('/explorar');
  await expect(page.getByRole('button', { name: 'Reintentar disponibilidad' })).toBeVisible();
  await page.getByRole('button', { name: 'Reintentar disponibilidad' }).click();
  await expect(page.getByLabel('Fecha · Perú')).toBeEnabled();
  await expect(page.locator('.local-weather-result')).toContainText(/8[.,]5/);
  await page.locator('.stage-reading-source summary').click();
  await expect(page.getByText('Datos de fuente real')).toBeVisible();
  await expect(page.locator('.stage-reading-source')).toContainText('ARGON model');
});

test('all six direct screens load and survive reload with unavailable forecast', async ({
  page,
}) => {
  test.skip(process.env.ARGON_API_FIXTURE !== '1', 'Run with ARGON_API_FIXTURE=1.');
  const apiOrigin = new URL(process.env.VITE_ARGON_DEMO_API_URL ?? 'http://argon.test').origin;
  await page.route(apiOrigin + '/api/itinerarios', (route) => fulfillJson(route, demoCatalog));
  await page.route(apiOrigin + '/api/disponibilidad', (route) =>
    fulfillJson(route, renderUnavailable),
  );

  for (const path of [
    '/',
    '/explorar',
    '/planificar',
    '/comparar',
    '/ficha',
    '/acompanante-demo',
  ]) {
    await page.goto(path);
    await expect(page.locator('#main-content')).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'ARGON tuvo un problema al mostrar esta pantalla' }),
    ).toHaveCount(0);
    await page.reload();
    await expect(page.locator('#main-content')).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'ARGON tuvo un problema al mostrar esta pantalla' }),
    ).toHaveCount(0);
  }
});
