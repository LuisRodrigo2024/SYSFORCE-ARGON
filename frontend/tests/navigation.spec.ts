import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';
const alternative = (page: Page, number: number) =>
  page.getByRole('region', { name: `Alternativa ${number}`, exact: true });
async function plan(page: Page) {
  await page.goto('/planificar');
  await expect(
    page.getByRole('button', { name: 'Evaluar 2 alternativas', exact: true }),
  ).toBeEnabled();
}
async function evaluate(page: Page) {
  await page.getByRole('button', { name: /^Evaluar (2 alternativas|alternativa)$/ }).click();
  await expect(
    page.getByRole('heading', { name: 'Evaluación y comparador', exact: true }),
  ).toBeVisible();
}

// Encargo 01 regression coverage, updated for functional screens.
test('S01 actions, provenance and selected itinerary', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Cada etapa cuenta');
  await expect(page.getByText('Modo demostración — Datos simulados')).toBeVisible();
  await expect(page.getByText('Aún no se ha consultado un pronóstico real.')).toBeVisible();
  await expect(page.getByText('Cobertura por verificar', { exact: true })).toHaveCount(2);
  await page.getByRole('link', { name: 'Planificar operación', exact: true }).click();
  await expect(page).toHaveURL('/planificar');
  await expect(page.getByRole('heading', { name: 'Planificador de operaciones' })).toBeVisible();
  await page.goBack();
  await page.getByRole('link', { name: 'Explorar itinerarios', exact: true }).click();
  await expect(page).toHaveURL('/explorar');
  await page.goBack();
  await page.getByRole('link', { name: 'Conocer el modelo', exact: true }).click();
  await expect(page).toHaveURL('/laboratorio');
  await page.goBack();
  await page.getByRole('link', { name: 'Sendero de las cumbres', exact: true }).click();
  await expect(page).toHaveURL('/explorar?itinerario=demo-ridge');
  await expect(
    page.getByRole('heading', { name: 'Sendero de las cumbres', exact: true }),
  ).toBeVisible();
});

test('six direct routes, reload, overflow and 404', async ({ page }) => {
  for (const [path, title] of [
    ['/', 'Cada etapa cuenta'],
    ['/explorar', 'Explorador de itinerarios'],
    ['/planificar', 'Planificador de operaciones'],
    ['/comparar', 'Evaluación y comparador'],
    ['/ficha', 'Ficha para guías y visitantes'],
    ['/laboratorio', 'Laboratorio del modelo'],
  ]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(title);
    await page.evaluate(() => document.fonts.ready);
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toContainText(title);
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  }
  await page.goto('/ruta-inexistente');
  await expect(page.getByRole('heading', { name: 'Este camino aún no existe.' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.getByRole('link', { name: 'Volver al inicio' }).click();
  await expect(page).toHaveURL('/');
});

test('keyboard navigation and active section', async ({ page }, testInfo) => {
  await page.goto('/');
  if (testInfo.project.name === 'mobile') {
    await page.getByRole('button', { name: 'Abrir navegación' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Cerrar navegación' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  }
  const explore = page
    .getByRole('navigation', { name: 'Navegación principal' })
    .getByRole('link', { name: 'Explorar', exact: true });
  await explore.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/explorar');
  if (testInfo.project.name === 'mobile')
    await page.getByRole('button', { name: 'Abrir navegación' }).click();
  await expect(explore).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('navigation', { name: 'Ruta de navegación' })).toContainText(
    'Explorador de itinerarios',
  );
});

test('unknown itinerary is explicit', async ({ page }) => {
  await page.goto('/explorar?itinerario=no-existe');
  await expect(
    page.getByText('La referencia seleccionada no existe en el catálogo de demostración.'),
  ).toBeVisible();
});

test('visual review artifacts', async ({ page }, testInfo) => {
  async function capture(name: string) {
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      window.scrollTo(0, 0);
    });
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(name + '.png'), fullPage: true });
  }
  await page.goto('/');
  await expect(page.getByText('Aún no se ha consultado un pronóstico real.')).toBeVisible();
  await capture('S01');
  await page.goto('/explorar');
  await expect(
    page.getByRole('button', { name: 'Consultar condiciones', exact: true }),
  ).toBeEnabled();
  await page.getByRole('button', { name: 'Consultar condiciones', exact: true }).click();
  await expect(page.locator('.local-weather-result')).toBeVisible();
  await capture('S02');
  await page.getByRole('button', { name: 'Planificar este itinerario' }).click();
  await page.getByLabel('Temperatura mínima deseada · °C', { exact: true }).fill('5');
  await page
    .getByLabel('Indicaciones del operador · opcional', { exact: true })
    .fill('Confirmar recursos y acceso antes de organizar una salida real.');
  await capture('S03');
  await evaluate(page);
  await capture('S04');
  await page.getByRole('link', { name: /Preparar ficha de salida/ }).click();
  await expect(page.getByLabel('Resumen de la ficha')).toBeVisible();
  await capture('S05');
  await page.getByRole('link', { name: 'Volver a la evaluación' }).click();
  await page.getByRole('link', { name: /Revisar grillas del modelo/ }).click();
  await expect(page.locator('canvas')).toHaveCount(2);
  await capture('S06');
});

test('explorer search, localized weather and selected route flow to S03', async ({ page }) => {
  await page.goto('/explorar');
  await page.getByLabel('Buscar itinerarios', { exact: true }).fill('no-existe');
  await expect(page.getByText('No hay itinerarios que coincidan con tu búsqueda.')).toBeVisible();
  await page.getByLabel('Buscar itinerarios', { exact: true }).fill('valle');
  await page.getByRole('button', { name: /Travesía del valle/ }).click();
  await page.getByLabel('Etapa a consultar', { exact: true }).selectOption('v2');
  await page.getByLabel('Hora de consulta · Perú', { exact: true }).fill('11:15');
  await page.getByRole('button', { name: 'Consultar condiciones', exact: true }).click();
  await expect(page.locator('.local-weather-result')).toContainText('11:00');
  await expect(page.locator('.local-weather-result')).toContainText('11:15');
  await page.getByRole('button', { name: 'Planificar este itinerario' }).click();
  await expect(alternative(page, 1).getByLabel('Itinerario', { exact: true })).toHaveValue(
    'demo-valley',
  );
  await evaluate(page);
  await expect(page.locator('.comparison-card').first()).toContainText('Travesía del valle');
});

test('planner add, modify, remove, duplicate and horizon validation', async ({ page }) => {
  await plan(page);
  await page.getByRole('button', { name: 'Agregar alternativa' }).click();
  await expect(alternative(page, 3)).toBeVisible();
  await alternative(page, 3).getByLabel('Hora de salida · Perú', { exact: true }).fill('14:00');
  await page.getByRole('button', { name: 'Eliminar alternativa 3' }).click();
  await expect(alternative(page, 3)).toHaveCount(0);
  await alternative(page, 2).getByLabel('Hora de salida · Perú', { exact: true }).fill('05:00');
  await page.getByRole('button', { name: 'Evaluar 2 alternativas', exact: true }).click();
  await expect(
    page.getByText('Alternativa duplicada: cambia itinerario, fecha u hora.'),
  ).toBeVisible();
  await alternative(page, 2).getByLabel('Hora de salida · Perú', { exact: true }).fill('09:00');
  await alternative(page, 1).getByLabel('Fecha de salida', { exact: true }).fill('2026-12-12');
  await alternative(page, 1).getByLabel('Hora de salida · Perú', { exact: true }).fill('20:00');
  await page.getByRole('button', { name: 'Evaluar 2 alternativas', exact: true }).click();
  await expect(
    page.getByText(
      'La salida y el recorrido completo deben estar dentro del horizonte de demostración.',
    ),
  ).toBeVisible();
});

test('evaluate, inspect stages, edit preferences and retain inputs', async ({ page }, testInfo) => {
  await plan(page);
  await page.getByLabel('Temperatura mínima deseada · °C', { exact: true }).fill('5');
  await evaluate(page);
  await expect(page.locator('.comparison-card').first()).toContainText('Fuera de preferencias');
  await expect(page.locator('.comparison-card').nth(1)).toContainText('Cumple preferencias');
  const stages = page.locator(
    testInfo.project.name === 'mobile' ? '.mobile-stage-list' : '.desktop-stage-table',
  );
  await expect(stages).toContainText('06:15');
  await expect(stages).toContainText('06:00');
  await page.getByRole('link', { name: 'Editar configuración', exact: true }).click();
  await expect(page.getByLabel('Temperatura mínima deseada · °C', { exact: true })).toHaveValue(
    '5',
  );
  await expect(
    alternative(page, 2).getByLabel('Hora de salida · Perú', { exact: true }),
  ).toHaveValue('09:00');
  await page.getByLabel('Temperatura mínima deseada · °C', { exact: true }).fill('50');
  await page.getByLabel('Duración máxima disponible · h', { exact: true }).fill('3');
  await evaluate(page);
  await expect(page.locator('.comparison-card').nth(1)).toContainText('Fuera de preferencias');
  await expect(page.locator('.comparison-card').first()).toContainText(
    'Restricciones incompatibles',
  );
  await page.getByLabel('Variable del gráfico', { exact: true }).selectOption('humidity');
  await expect(page.locator('.evolution-chart')).toContainText('%');
});

test('missing data are explicit and break chart segments', async ({ page }, testInfo) => {
  await plan(page);
  for (const n of [1, 2])
    await alternative(page, n).getByLabel('Fecha de salida', { exact: true }).fill('2026-12-06');
  await evaluate(page);
  await expect(page.getByText('Datos parciales', { exact: true })).toHaveCount(2);
  await expect(page.locator('.comparison-card').first()).toContainText('1 sin información');
  const stages = page.locator(
    testInfo.project.name === 'mobile' ? '.mobile-stage-list' : '.desktop-stage-table',
  );
  await expect(stages).toContainText('Muestra ausente en el escenario sintético');
  await expect(page.locator('.chart-series figure').first().locator('polyline')).toHaveCount(2);
  await page.screenshot({ path: testInfo.outputPath('S04-parcial.png'), fullPage: true });
});

test('recoverable service error preserves entries and retry works', async ({ page }) => {
  await plan(page);
  for (const n of [1, 2])
    await alternative(page, n).getByLabel('Fecha de salida', { exact: true }).fill('2026-12-07');
  await page.getByRole('button', { name: 'Evaluar 2 alternativas', exact: true }).click();
  await expect(
    page.getByText(/El servicio de demostración tuvo una interrupción temporal/),
  ).toBeVisible();
  await expect(alternative(page, 1).getByLabel('Fecha de salida', { exact: true })).toHaveValue(
    '2026-12-07',
  );
  await page.getByRole('button', { name: 'Reintentar', exact: true }).click();
  await expect(page).toHaveURL('/comparar');
});

test('grid variable, hour, cell and keyboard update coherent matrices', async ({ page }) => {
  await page.goto('/laboratorio');
  await expect(page.locator('canvas')).toHaveCount(2);
  const value = page.getByTestId('argon-cell-value');
  const initial = await value.textContent();
  await page.getByLabel('Variable meteorológica', { exact: true }).selectOption('humidity');
  await expect(value).toContainText('%');
  await expect(value).not.toHaveText(initial ?? '');
  await page.getByLabel('Hora válida · Perú', { exact: true }).selectOption('10:00');
  await page.getByLabel('Hora válida · Perú', { exact: true }).selectOption('14:00');
  await expect(page.locator('.grid-comparison-stamp')).toContainText('14:00');
  await page.getByLabel('Fila · ARGON', { exact: true }).fill('32');
  await page.getByLabel('Columna · ARGON', { exact: true }).fill('15');
  await page.locator('canvas').nth(1).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByLabel('Columna · ARGON', { exact: true })).toHaveValue('16');
  await expect(page.getByText('17 × 13 celdas · ≈ 27 km')).toBeVisible();
  await expect(page.getByText('70 × 35 celdas · ≈ 3 km')).toBeVisible();
});

test('single alternative and departure sheet reuse evaluated selection', async ({ page }) => {
  await plan(page);
  await page.getByRole('button', { name: 'Eliminar alternativa 2' }).click();
  await page
    .getByLabel('Indicaciones del operador · opcional', { exact: true })
    .fill('Confirmar recursos antes de salir.');
  await evaluate(page);
  await expect(page.locator('.comparison-card')).toHaveCount(1);
  await page.getByRole('link', { name: /Preparar ficha de salida/ }).click();
  await expect(page.getByLabel('Resumen de la ficha')).toHaveValue(
    /Confirmar recursos antes de salir/,
  );
  await expect(page.getByLabel('Resumen de la ficha')).toHaveValue(/DATOS SIMULADOS/);
  await page.getByRole('button', { name: 'Copiar resumen', exact: true }).click();
  await expect(page.getByRole('status')).toContainText(/Resumen copiado|Selecciona el resumen/);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.sidebar')).toBeHidden();
  await page.emulateMedia({ media: 'screen' });
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Primero necesitas una evaluación.' }),
  ).toBeVisible();
});
