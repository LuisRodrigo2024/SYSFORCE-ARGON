import { test, expect } from './fixtures';

test('localized result identifies pending stage, date and time changes', async ({ page }) => {
  await page.goto('/explorar');
  const consult = page.getByRole('button', { name: 'Consultar condiciones', exact: true });
  const warning = page.getByText(
    /Los campos cambiaron\. El resultado corresponde a la consulta anterior/,
  );
  await consult.click();
  await expect(page.locator('.local-weather-result')).toContainText('09:00');
  await page.getByLabel('Hora de consulta · Perú', { exact: true }).fill('14:00');
  await expect(warning).toBeVisible();
  await expect(page.locator('.local-weather-result')).toContainText('09:00');
  await consult.click();
  await expect(page.locator('.local-weather-result')).toContainText('14:00');
  await expect(warning).toHaveCount(0);
  await page.getByLabel('Etapa a consultar', { exact: true }).selectOption('r-ascent');
  await expect(warning).toBeVisible();
  await consult.click();
  await expect(page.locator('.local-weather-result h3')).toHaveText('Ladera de ascenso');
  await expect(warning).toHaveCount(0);
  await page.getByLabel('Fecha de consulta', { exact: true }).fill('2026-12-06');
  await expect(warning).toBeVisible();
});

test('invalid configuration focuses and describes the affected control', async ({ page }) => {
  await page.goto('/planificar');
  const second = page.getByRole('region', { name: 'Alternativa 2', exact: true });
  const date = second.getByLabel('Fecha de salida', { exact: true });
  const time = second.getByLabel('Hora de salida · Perú', { exact: true });
  await time.fill('05:00');
  const submit = page.getByRole('button', { name: 'Evaluar 2 alternativas', exact: true });
  await submit.click();
  await expect(date).toBeFocused();
  await expect(date).toHaveAttribute('aria-invalid', 'true');
  await expect(date).toHaveAttribute('aria-describedby', 'errors-alternative-2');
  await expect(page.locator('#errors-alternative-2')).toContainText('Alternativa duplicada');
  await time.fill('09:00');
  const wind = page.getByLabel('Viento máximo deseado · km/h', { exact: true });
  await wind.fill('-1');
  await submit.click();
  await expect(wind).toBeFocused();
  await expect(wind).toHaveAttribute('aria-invalid', 'true');
  await expect(wind).toHaveAttribute('aria-describedby', 'max-wind-error');
  await wind.fill('');
  await page.getByLabel('Horario habilitado · desde', { exact: true }).fill('08:00');
  await submit.click();
  await expect(page.locator('#allowed-start')).toBeFocused();
  await expect(page.locator('#allowed-start')).toHaveAttribute(
    'aria-describedby',
    'allowed-hours-error',
  );
  await page.getByLabel('Hasta', { exact: true }).fill('18:00');
  await submit.click();
  await expect(page).toHaveURL('/comparar');
});

test('copied sheet retains previous-evaluation warning and selected results', async ({
  page,
}, info) => {
  await page.goto('/planificar');
  await page.getByRole('button', { name: 'Evaluar 2 alternativas', exact: true }).click();
  await page.getByRole('button', { name: 'Seleccionar alternativa 2', exact: true }).click();
  await page.getByRole('link', { name: 'Editar configuración', exact: true }).click();
  await page.getByLabel('Temperatura mínima deseada · °C', { exact: true }).fill('10');
  if (info.project.name === 'mobile')
    await page.getByRole('button', { name: 'Abrir navegación' }).click();
  await page
    .getByRole('navigation', { name: 'Navegación principal' })
    .getByRole('link', { name: /Ficha de salida/ })
    .click();
  await expect(page.getByLabel('Resumen de la ficha')).toHaveValue(/EVALUACIÓN ANTERIOR/);
  await expect(page.getByLabel('Resumen de la ficha')).toHaveValue(/09:00/);
  await expect(page.getByLabel('Resumen de la ficha')).toHaveValue(/DATOS SIMULADOS/);
  await expect(page.getByLabel('Resumen de la ficha')).toHaveValue(/No aplica · Sin preferencias/);
  await page.getByRole('link', { name: 'Volver a la evaluación' }).click();
  await page.getByRole('button', { name: 'Reevaluar', exact: true }).click();
  await expect(page.getByText(/Estos resultados pertenecen a la evaluación anterior/)).toHaveCount(
    0,
  );
  await page.getByRole('link', { name: /Preparar ficha de salida/ }).click();
  await expect(page.getByLabel('Resumen de la ficha')).not.toHaveValue(/EVALUACIÓN ANTERIOR/);
});

test('selected alternative remains identifiable in cards, details and chart', async ({ page }) => {
  await page.goto('/planificar');
  await page.getByRole('button', { name: 'Evaluar 2 alternativas', exact: true }).click();
  const second = page.getByRole('button', { name: 'Seleccionar alternativa 2', exact: true });
  await second.click();
  await expect(second).toHaveAttribute('aria-pressed', 'true');
  await expect(second).toContainText('Detalle abierto');
  await expect(
    page.getByRole('heading', { name: 'Detalle por etapas · Alternativa B' }),
  ).toBeVisible();
  await expect(page.locator('.chart-series figcaption').nth(1)).toContainText('Alternativa B');
  await page.getByLabel('Series visibles', { exact: true }).selectOption('selected');
  await expect(page.locator('.chart-series figcaption')).toContainText('Alternativa B');
  const point = page.locator('.chart-series circle').first();
  await point.focus();
  await expect(point).toHaveAttribute('aria-label', /Paso .*09:00.*Muestra .*09:00/);
  await expect(page.locator('.chart-tooltip')).toContainText('Punto de partida');
});

test('laboratory shares scale before grids and recovers from absent data and horizon errors', async ({
  page,
}, info) => {
  await page.goto('/laboratorio');
  await expect(page.locator('canvas')).toHaveCount(2);
  expect(
    await page
      .locator('.grid-legend')
      .evaluate(
        (e) =>
          !!(
            e.compareDocumentPosition(document.querySelector('canvas')!) &
            Node.DOCUMENT_POSITION_FOLLOWING
          ),
      ),
  ).toBe(true);
  for (const [variable, unit] of [
    ['humidity', '%'],
    ['u', 'm/s'],
    ['v', 'm/s'],
    ['wind', 'km/h'],
    ['temperature', '°C'],
  ]) {
    await page.getByLabel('Variable meteorológica', { exact: true }).selectOption(variable);
    await expect(page.getByTestId('argon-cell-value')).toContainText(unit);
    await expect(page.locator('.grid-legend')).toContainText(`Escala compartida · ${unit}`);
  }
  const date = page.getByLabel('Fecha de consulta · Perú', { exact: true });
  await date.fill('2026-12-06');
  await expect(page.locator('#argon-availability')).toContainText('sin datos');
  await date.fill('2026-12-08');
  await expect(page.locator('#argon-availability')).toContainText('2450 de 2450 celdas sin datos');
  await expect(page.getByTestId('argon-cell-value')).toHaveText('Sin datos');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: info.outputPath('S06-sin-datos.png'), fullPage: true });
  await date.fill('2026-12-13');
  await expect(page.getByText(/Consulta fuera del horizonte de demostración/)).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
  await date.fill('2026-12-05');
  await expect(page.locator('canvas')).toHaveCount(2);
  await expect(page.locator('#argon-availability')).toContainText(
    '2450 celdas con datos simulados',
  );
});

test('planner summarizes restrictions and evaluates an unavailable scenario without invented values', async ({
  page,
}, info) => {
  await page.goto('/planificar');
  for (const n of [1, 2]) {
    const a = page.getByRole('region', { name: `Alternativa ${n}`, exact: true });
    await a.getByLabel('Fecha de salida', { exact: true }).fill('2026-12-08');
  }
  await page.getByLabel('Duración máxima disponible · h', { exact: true }).fill('3');
  await page
    .getByRole('region', { name: 'Alternativa 1', exact: true })
    .getByLabel('Recursos declarados', { exact: true })
    .selectOption('unavailable');
  const jump = page.getByRole('link', { name: 'Revisar resumen y evaluar ↓', exact: true });
  if (info.project.name === 'mobile' || info.project.name === 'tablet') {
    await jump.click();
    await expect(page.locator('#planning-summary')).toBeInViewport();
  }
  await expect(page.locator('.planning-summary')).toContainText('Recursos: no disponible');
  await expect(page.locator('.planning-summary')).toContainText('3 h');
  await page.getByRole('button', { name: 'Evaluar 2 alternativas', exact: true }).click();
  await expect(page.locator('.comparison-card').first()).toContainText(
    'Restricciones incompatibles',
  );
  await expect(page.locator('.comparison-card').first().locator('.weather-metrics')).toContainText(
    'Sin datos',
  );
  await expect(page.locator('.evolution-chart')).toContainText(
    'No hay muestras disponibles para graficar.',
  );
  await expect(page.locator('.chart-series polyline')).toHaveCount(0);
  await page.getByRole('link', { name: /Preparar ficha de salida/ }).click();
  await expect(page.getByLabel('Resumen de la ficha')).toHaveValue(/sin datos/);
});
