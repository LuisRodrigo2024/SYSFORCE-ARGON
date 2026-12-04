import { chromium, expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { attachBuiltSite } from '../tests/offline-site.ts';

// Supplemental evidence, kept outside Playwright's automatically cleaned output directory.
const phase = process.argv[2];
if (!phase || !/^(baseline|iteration-\d{2}|final)(-\d{8}T\d{6})?$/.test(phase)) {
  throw new Error('Use baseline, iteration-01 or final; append -YYYYMMDDTHHMMSS for a new review.');
}
const root = `test-results/argon-audit/${phase}-probes`;
await mkdir(root); // Refuse to overwrite an existing observation.
const browser = await chromium.launch();
const observations = [];
try {
  for (const [name, width, height] of [
    ['desktop', 1440, 900],
    ['mobile', 390, 844],
  ] as const) {
    const context = await browser.newContext({
      viewport: { width, height },
      locale: 'es-PE',
      timezoneId: 'America/Lima',
      isMobile: name === 'mobile',
      hasTouch: name === 'mobile',
    });
    const page = await context.newPage();
    const runtimeErrors: string[] = [];
    page.on('pageerror', (e) => runtimeErrors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') runtimeErrors.push(m.text());
    });
    page.on('requestfailed', (r) => runtimeErrors.push(`${r.url()}: ${r.failure()?.errorText}`));
    await attachBuiltSite(page);
    const capture = async (file: string) => {
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => {
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        window.scrollTo(0, 0);
      });
      await page.screenshot({ path: `${root}/${name}-${file}.png`, fullPage: true });
    };
    const a = (n: number) => page.getByRole('region', { name: `Alternativa ${n}`, exact: true });
    const evaluate = async () => {
      await page.getByRole('button', { name: 'Evaluar 2 alternativas', exact: true }).click();
      await expect(page).toHaveURL('http://argon.test/comparar');
    };
    await page.goto('http://argon.test/explorar');
    await page.getByRole('button', { name: 'Consultar condiciones', exact: true }).click();
    await expect(page.locator('.local-weather-result')).toBeVisible();
    await page.getByLabel('Hora de consulta · Perú', { exact: true }).fill('14:00');
    const staleNotice = await page
      .getByText(
        'Los campos cambiaron. El resultado corresponde a la consulta anterior; consulta de nuevo para actualizarlos.',
      )
      .count();
    await capture('S02-query-changed');
    await page.getByRole('button', { name: 'Planificar este itinerario' }).click();
    await a(2).getByLabel('Hora de salida · Perú', { exact: true }).fill('05:00');
    await page.getByRole('button', { name: 'Evaluar 2 alternativas', exact: true }).click();
    await expect(
      page.getByText('Alternativa duplicada: cambia itinerario, fecha u hora.'),
    ).toBeVisible();
    const validation = await page.evaluate(() => ({
      focused: document.activeElement?.id ?? '',
      invalid: document.querySelectorAll('[aria-invalid="true"]').length,
    }));
    await capture('S03-invalid');
    await a(2).getByLabel('Hora de salida · Perú', { exact: true }).fill('09:00');
    await page.getByLabel('Temperatura mínima deseada · °C', { exact: true }).fill('5');
    await evaluate();
    await page.getByRole('button', { name: 'Seleccionar alternativa 2', exact: true }).click();
    await capture('S04-selected-B');
    const chartLabel = await page.locator('.chart-series figcaption').first().innerText();
    const metrics = await page
      .locator('.comparison-card .weather-metrics dd')
      .first()
      .evaluate((e) => {
        const tops = [...e.closest('dl')!.querySelectorAll('dd')].map(
          (value) => value.getBoundingClientRect().top,
        );
        return {
          font: getComputedStyle(e).fontSize,
          text: e.textContent,
          aligned: Math.max(...tops) - Math.min(...tops) < 1,
        };
      });
    await page.getByRole('link', { name: 'Editar configuración', exact: true }).click();
    await page.getByLabel('Temperatura mínima deseada · °C', { exact: true }).fill('10');
    if (name === 'mobile') {
      await page.getByRole('button', { name: 'Abrir navegación' }).click();
    }
    await page
      .getByRole('navigation', { name: 'Navegación principal' })
      .getByRole('link', { name: /Ficha de salida/ })
      .click();
    await expect(
      page.getByText(
        'La configuración cambió. Esta ficha conserva los resultados anteriores; reevalúa antes de utilizarla.',
      ),
    ).toBeVisible();
    const copyText = await page.getByLabel('Resumen de la ficha').inputValue();
    await capture('S05-stale');
    await page.goto('http://argon.test/laboratorio');
    await expect(page.locator('canvas')).toHaveCount(2);
    const legendBeforeMatrices = await page
      .locator('.grid-legend')
      .evaluate(
        (e) =>
          !!(
            e.compareDocumentPosition(document.querySelector('canvas')!) &
            Node.DOCUMENT_POSITION_FOLLOWING
          ),
      );
    await page.getByLabel('Fecha de consulta · Perú', { exact: true }).fill('2026-12-08');
    await expect(page.getByTestId('argon-cell-value')).toContainText('Sin datos');
    await capture('S06-missing');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    observations.push({
      viewport: name,
      width,
      height,
      mode: 'intercepted-production-build',
      staleNotice: !!staleNotice,
      validation,
      staleWarningInCopy: copyText.includes('EVALUACIÓN ANTERIOR'),
      chartLabel,
      metrics,
      legendBeforeMatrices,
      missingGridOverflow: overflow,
      runtimeErrors,
    });
    await context.close();
  }
} finally {
  await browser.close();
}
await writeFile(`${root}/observations.json`, JSON.stringify(observations, null, 2));
console.log(JSON.stringify(observations, null, 2));
