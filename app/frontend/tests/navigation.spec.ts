import { test, expect } from '@playwright/test';

test('S01 actions, provenance and selected itinerary', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('requestfailed', request => errors.push(request.url()));
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Cada etapa cuenta');
  await expect(page.getByText('Modo demostración — Datos simulados')).toBeVisible();
  await expect(page.getByText('Aún no se ha consultado un pronóstico real.')).toBeVisible();
  await expect(page.getByText('Cobertura por verificar', { exact: true })).toHaveCount(2);
  await page.getByRole('link', { name: 'Planificar operación', exact: true }).click();
  await expect(page).toHaveURL('/planificar');
  await expect(page.getByText('Vista provisional · En desarrollo')).toBeVisible();
  await page.goBack();
  await page.getByRole('link', { name: 'Explorar itinerarios', exact: true }).click();
  await expect(page).toHaveURL('/explorar');
  await page.goBack();
  await page.getByRole('link', { name: 'Conocer el modelo', exact: true }).click();
  await expect(page).toHaveURL('/laboratorio');
  await page.goBack();
  await page.getByRole('link', { name: 'Sendero de las cumbres', exact: true }).click();
  await expect(page).toHaveURL('/explorar?itinerario=demo-ridge');
  await expect(page.getByRole('heading', { name: 'Sendero de las cumbres' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('six direct routes, reload, overflow and 404', async ({ page }) => {
  for (const [path, title] of [
    ['/', 'Cada etapa cuenta'], ['/explorar', 'Explorador de itinerarios'],
    ['/planificar', 'Planificador de operaciones'], ['/comparar', 'Evaluación y comparador'],
    ['/ficha', 'Ficha para guías y visitantes'], ['/laboratorio', 'Laboratorio del modelo'],
  ]) {
    await page.goto(path);
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toContainText(title);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    if (path !== '/') await expect(page.getByText('Vista provisional · En desarrollo')).toBeVisible();
  }
  await page.goto('/ruta-inexistente');
  await expect(page.getByRole('heading', { name: 'Este camino aún no existe.' })).toBeVisible();
  await page.getByRole('link', { name: 'Volver al inicio' }).click();
  await expect(page).toHaveURL('/');
});

test('keyboard navigation and active section', async ({ page }, testInfo) => {
  await page.goto('/');
  if (testInfo.project.name === 'mobile') {
    await page.getByRole('button', { name: 'Abrir navegación' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Cerrar navegación' })).toHaveAttribute('aria-expanded', 'true');
  }
  const explore = page.getByRole('navigation').getByRole('link', { name: 'Explorar', exact: true });
  await explore.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/explorar');
  if (testInfo.project.name === 'mobile') await page.getByRole('button', { name: 'Abrir navegación' }).click();
  await expect(explore).toHaveAttribute('aria-current', 'page');
});

test('unknown itinerary is explicit', async ({ page }) => {
  await page.goto('/explorar?itinerario=no-existe');
  await expect(page.getByText('La referencia seleccionada no existe en el catálogo de demostración.')).toBeVisible();
});

test('visual review artifacts', async ({ page }, testInfo) => {
  await page.goto('/');
  await expect(page.getByText('Aún no se ha consultado un pronóstico real.')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: testInfo.outputPath('S01.png'), fullPage: true });
  await page.goto('/planificar');
  await page.screenshot({ path: testInfo.outputPath('S03-provisional.png'), fullPage: true });
});
