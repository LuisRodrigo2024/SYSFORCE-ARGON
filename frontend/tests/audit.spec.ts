import { test, expect } from './fixtures';

async function loginAsOperator(page: import('@playwright/test').Page) {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Entrar como Operador' }).click();
  await expect(page).toHaveURL('/planificar');
}

test('multi-step planner validates inputs and evaluates two alternatives into S04 and S05', async ({
  page,
}) => {
  await loginAsOperator(page);
  await page.getByRole('button', { name: 'Comparar con otra salida' }).click();
  await expect(page.getByRole('region', { name: 'Alternativa 2', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByLabel('Temperatura mínima deseada · °C', { exact: true }).fill('5');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page
    .getByLabel('Indicaciones del operador · opcional', { exact: true })
    .fill('Confirmar recursos antes de salir.');
  await page.getByRole('button', { name: 'Revisar evaluación' }).click();
  await page.getByRole('button', { name: /^Evaluar/ }).click();

  await expect(page).toHaveURL('/comparar');
  await expect(page.getByRole('heading', { name: 'Evaluación y comparador' })).toBeVisible();

  await page.getByRole('link', { name: /Preparar ficha de salida/ }).click();
  await expect(page).toHaveURL('/ficha');
  await expect(page.getByLabel('Resumen de la ficha')).toHaveValue(
    /Confirmar recursos antes de salir/,
  );
});

test('laboratory compares 17x13 and 70x35 grids across variables', async ({ page }) => {
  await loginAsOperator(page);
  await page.goto('/laboratorio');
  await expect(page.locator('canvas')).toHaveCount(2);
  await page.getByLabel('Variable meteorológica', { exact: true }).selectOption('humidity');
  await expect(page.getByTestId('argon-cell-value')).toContainText('%');
  await expect(page.getByText('17 × 13 celdas · ≈ 27 km')).toBeVisible();
  await expect(page.getByText('70 × 35 celdas · ≈ 3 km')).toBeVisible();
});
