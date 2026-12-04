import { defineConfig } from '@playwright/test';
const offline = process.env.ARGON_OFFLINE_TESTS === '1';
const port = Number(process.env.ARGON_TEST_PORT ?? 5173);
const baseURL = offline ? 'http://argon.test' : `http://127.0.0.1:${port}`;
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  workers: 4,
  outputDir: 'test-results/encargo-02',
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report/encargo-02' }]],
  use: { baseURL, trace: 'retain-on-failure', locale: 'es-PE', timezoneId: 'America/Lima' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'laptop', use: { viewport: { width: 1280, height: 800 } } },
    { name: 'tablet', use: { viewport: { width: 768, height: 1024 } } },
    {
      name: 'mobile',
      use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
    },
  ],
  webServer: offline
    ? undefined
    : {
        command: `npm run dev -- --port ${port} --strictPort`,
        url: baseURL,
        reuseExistingServer: false,
      },
});
