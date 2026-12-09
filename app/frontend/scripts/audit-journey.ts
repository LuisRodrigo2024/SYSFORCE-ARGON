import { chromium, expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { attachBuiltSite } from '../tests/offline-site.ts';

const root = 'test-results/argon-audit/complete-journey';
await mkdir(root);
const browser = await chromium.launch();
const completed: string[] = [];
const errors: string[] = [];
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    locale: 'es-PE',
    timezoneId: 'America/Lima',
  });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('requestfailed', (r) => errors.push(`${r.url()}: ${r.failure()?.errorText}`));
  await attachBuiltSite(page);
  const step = async (name: string, action: () => Promise<unknown>) => {
    await action();
    completed.push(name);
  };
  const a = (n: number) => page.getByRole('region', { name: `Alternativa ${n}`, exact: true });
  const capture = async (name: string) => {
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: `${root}/${name}.png`, fullPage: true });
  };
  await step('01 Abrir S01', async () => {
    await page.goto('http://argon.test/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Cada etapa cuenta');
  });
  await step('02 Acceder a S02', () =>
    page.getByRole('link', { name: 'Explorar itinerarios', exact: true }).click(),
  );
  await step('03 Buscar itinerario', () =>
    page.getByLabel('Buscar itinerarios', { exact: true }).fill('cumbres'),
  );
  await step('04 Consultar etapas', async () => {
    await page.getByRole('button', { name: /Sendero de las cumbres/ }).click();
    await expect(page.locator('.stage-timeline li')).toHaveCount(5);
  });
  await step('05 Consultar meteorología localizada', async () => {
    await page.getByLabel('Etapa a consultar', { exact: true }).selectOption('r-ascent');
    await page.getByLabel('Hora de consulta · Perú', { exact: true }).fill('06:15');
    await page.getByRole('button', { name: 'Consultar condiciones', exact: true }).click();
    await expect(page.locator('.local-weather-result')).toContainText('06:00');
  });
  await step('06 Seleccionar para planificación', () =>
    page.getByRole('button', { name: 'Planificar este itinerario' }).click(),
  );
  await step('07 Verificar selección conservada en S03', () =>
    expect(a(1).getByLabel('Itinerario', { exact: true })).toHaveValue('demo-ridge'),
  );
  await step('08 Configurar dos horarios', async () => {
    await a(1).getByLabel('Hora de salida · Perú', { exact: true }).fill('05:00');
    await a(2).getByLabel('Hora de salida · Perú', { exact: true }).fill('09:00');
  });
  await step('09 Configurar preferencias', () =>
    page.getByLabel('Temperatura mínima deseada · °C', { exact: true }).fill('5'),
  );
  await step('10 Declarar restricciones', async () => {
    await a(1).getByLabel('Recursos declarados', { exact: true }).selectOption('confirmed');
    await a(1).getByLabel('Acceso declarado', { exact: true }).selectOption('confirmed');
    await page.getByLabel('Duración máxima disponible · h', { exact: true }).fill('8');
  });
  await step('11 Ejecutar evaluación', () =>
    page.getByRole('button', { name: 'Evaluar 2 alternativas', exact: true }).click(),
  );
  await step('12 Abrir S04', () => expect(page).toHaveURL('http://argon.test/comparar'));
  await step('13 Comparar alternativas', async () => {
    await expect(page.locator('.comparison-card').first()).toContainText('Fuera de preferencias');
    await expect(page.locator('.comparison-card').nth(1)).toContainText('Cumple preferencias');
  });
  await step('14 Revisar horas de etapa y muestra', async () => {
    await expect(page.locator('.desktop-stage-table')).toContainText('06:15');
    await expect(page.locator('.desktop-stage-table')).toContainText('06:00');
  });
  await step('15 Seleccionar alternativa B', async () => {
    await page.getByRole('button', { name: 'Seleccionar alternativa 2', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Detalle por etapas · Alternativa B' }),
    ).toBeVisible();
  });
  await step('16 Regresar a S03', () =>
    page.getByRole('link', { name: 'Editar configuración', exact: true }).click(),
  );
  await step('17 Modificar una entrada', () =>
    a(1).getByLabel('Hora de salida · Perú', { exact: true }).fill('06:00'),
  );
  await step('18 Reevaluar', async () => {
    await page.getByRole('button', { name: 'Evaluar 2 alternativas', exact: true }).click();
    await expect(page.locator('.comparison-card').first()).toContainText('06:00');
    await page.getByRole('button', { name: 'Seleccionar alternativa 2', exact: true }).click();
    await capture('S04-reevaluada');
  });
  await step('19 Generar ficha S05 de B', async () => {
    await page.getByRole('link', { name: /Preparar ficha de salida/ }).click();
    await expect(page.getByLabel('Resumen de la ficha')).toHaveValue(/09:00/);
    await expect(page.getByLabel('Resumen de la ficha')).toHaveValue(/DATOS SIMULADOS/);
    await capture('S05-alternativa-B');
  });
  await step('20 Consultar S06 y cambiar variable/hora', async () => {
    await page.getByRole('link', { name: 'Volver a la evaluación' }).click();
    await page.getByRole('link', { name: /Revisar grillas del modelo/ }).click();
    await page.getByLabel('Variable meteorológica', { exact: true }).selectOption('humidity');
    await page.getByLabel('Hora válida · Perú', { exact: true }).selectOption('14:00');
    await expect(page.getByTestId('argon-cell-value')).toContainText('%');
    await expect(page.locator('.grid-comparison-stamp')).toContainText('14:00');
    await capture('S06-humedad-14h');
  });
  expect(errors).toEqual([]);
} finally {
  await browser.close();
  await writeFile(
    `${root}/result.json`,
    JSON.stringify({ mode: 'intercepted-production-build', completed, errors }, null, 2),
  );
}
console.log(`${completed.length}/20 pasos completados. ${errors.length} errores de ejecución.`);
