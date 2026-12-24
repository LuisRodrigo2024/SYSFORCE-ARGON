import type { Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

/** Serve the actual production build via interception; no network or substitute UI. */
export async function attachBuiltSite(page: Page) {
  const root = path.resolve(import.meta.dirname, '../dist');
  await page.route('http://argon.test/**', async (route) => {
    try {
      const pathname = decodeURIComponent(new URL(route.request().url()).pathname);
      const file = path.resolve(root, '.' + pathname);
      if (file !== root && !file.startsWith(root + path.sep)) {
        await route.fulfill({ status: 403, body: 'Forbidden' });
        return;
      }
      if (route.request().resourceType() === 'document') {
        await route.fulfill({
          status: 200,
          contentType: 'text/html; charset=utf-8',
          body: await readFile(path.join(root, 'index.html')),
        });
      } else {
        await route.fulfill({ path: file });
      }
    } catch {
      await route.fulfill({ status: 404, body: 'Not found' });
    }
  });
}
