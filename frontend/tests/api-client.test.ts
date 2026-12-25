import test from 'node:test';
import assert from 'node:assert/strict';
import { buildApiUrl, resolveApiBaseUrl } from '../src/config/env.ts';
import { apiRequest, setStoredAuthToken } from '../src/services/api-client.ts';
import { ProductServiceFailure } from '../src/services/errors.ts';
import {
  normalizeAvailability,
  normalizeLocalWeather,
} from '../src/services/argon-http-provider.ts';

test('resolveApiBaseUrl prioritizes VITE_API_BASE_URL and strips trailing slashes', () => {
  assert.equal(
    resolveApiBaseUrl({ VITE_API_BASE_URL: 'http://localhost:8000///' }),
    'http://localhost:8000',
  );
  assert.equal(
    resolveApiBaseUrl({ VITE_ARGON_API_URL: 'https://api.argon.pe/' }),
    'https://api.argon.pe',
  );
  assert.equal(resolveApiBaseUrl({}), '');
});

test('buildApiUrl avoids duplicating /api prefix when baseUrl is /api', () => {
  assert.equal(buildApiUrl('/api', '/api/itinerarios'), '/api/itinerarios');
  assert.equal(
    buildApiUrl('http://localhost:8000', '/api/itinerarios'),
    'http://localhost:8000/api/itinerarios',
  );
  assert.equal(buildApiUrl('', '/api/salud'), '/api/salud');
});

test('apiRequest injects Bearer token and normalizes API errors', async () => {
  const originalFetch = globalThis.fetch;
  let capturedAuth: string | undefined;
  setStoredAuthToken('jwt-token-demo');

  try {
    globalThis.fetch = (async (_url, init) => {
      const headers = init?.headers as Record<string, string>;
      capturedAuth = headers?.Authorization;
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const ok = await apiRequest<{ ok: boolean }>('/api/salud', {
      baseUrl: 'http://localhost:8000',
    });
    assert.equal(ok.ok, true);
    assert.equal(capturedAuth, 'Bearer jwt-token-demo');

    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          category: 'auth',
          code: 'FORBIDDEN',
          message: 'No tienes permisos suficientes.',
          retryable: false,
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } },
      )) as typeof fetch;

    await assert.rejects(
      apiRequest('/api/admin/corridas', { baseUrl: 'http://localhost:8000' }),
      (err) => err instanceof ProductServiceFailure && err.detail.code === 'FORBIDDEN',
    );
  } finally {
    setStoredAuthToken(null);
    globalThis.fetch = originalFetch;
  }
});

test('normalizers preserve availability bounds and local weather metadata safely', () => {
  const unavailable = normalizeAvailability({
    state: 'unavailable',
    isDemo: true,
    availableTimes: [],
  });
  assert.equal(unavailable.state, 'unavailable');
  assert.equal(unavailable.availableTimes.length, 0);

  const weather = normalizeLocalWeather({
    isDemo: false,
    itineraryId: 'demo-ridge',
    stageId: 'r1',
    estimatedAt: '2026-12-25T14:00:00.000Z',
    dataState: 'available',
    condition: {
      temperatureC: 6.4,
      humidityPct: 71.2,
      windKmh: 12.1,
      uMps: 2.0,
      vMps: 2.7,
      windDirectionDegrees: 215,
    },
    metadata: {
      isDemo: false,
      source: 'ARGON model',
      validAt: '2026-12-25T14:00:00.000Z',
      modelVersion: 'argon-v2',
    },
  });
  assert.equal(weather.isDemo, false);
  assert.equal(weather.metadata.modelVersion, 'argon-v2');
});
