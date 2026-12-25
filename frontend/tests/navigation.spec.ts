import { test, expect } from './fixtures';

test('S01 home loads, route guards redirect to /login, and operator login unlocks S03-S06', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Planifica tu salida');
  await expect(page.getByText('Modo offline — Datos simulados')).toBeVisible();

  await page.getByRole('link', { name: 'Planificar operación', exact: true }).click();
  await expect(page).toHaveURL('/login');
  await expect(page.getByRole('heading', { name: 'Iniciar sesión operativa' })).toBeVisible();

  await page.getByRole('button', { name: 'Entrar como Operador' }).click();
  await expect(page).toHaveURL('/planificar');
  await expect(page.getByRole('heading', { name: 'Planificador de operaciones' })).toBeVisible();

  await page.goto('/laboratorio');
  await expect(page.getByRole('heading', { name: 'Laboratorio del modelo' })).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(2);

  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'Acceso restringido' })).toBeVisible();
});

test('public routes, reload, overflow, and 404 recovery work properly', async ({ page }) => {
  for (const [path, title] of [
    ['/', 'Planifica tu salida'],
    ['/explorar', 'Explorador de itinerarios'],
    ['/login', 'Iniciar sesión operativa'],
  ]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(title);
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toContainText(title);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  }
  await page.goto('/ruta-inexistente');
  await expect(page.getByRole('heading', { name: 'Este camino aún no existe.' })).toBeVisible();
  await page.getByRole('link', { name: 'Volver al inicio' }).click();
  await expect(page).toHaveURL('/');
});

test('admin quick login opens /admin operational dashboard', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Entrar como Admin' }).click();
  await expect(page).toHaveURL('/admin');
  await expect(page.getByRole('heading', { name: 'Administración operativa' })).toBeVisible();
});
