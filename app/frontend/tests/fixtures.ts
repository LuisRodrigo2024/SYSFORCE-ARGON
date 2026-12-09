import { test as base, expect } from '@playwright/test';
import { attachBuiltSite } from './offline-site';
export const test = base.extend<{ runtimeAudit: void }>({
  page: async ({ page }, provide) => {
    if (process.env.ARGON_OFFLINE_TESTS === '1') await attachBuiltSite(page);
    await provide(page);
  },
  runtimeAudit: [
    async ({ page }, provide) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      page.on('requestfailed', (request) => {
        if (request.failure()?.errorText === 'net::ERR_ABORTED') return;
        errors.push(request.url() + ': ' + request.failure()?.errorText);
      });
      await provide();
      expect(errors, 'No runtime errors or broken resources').toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };
