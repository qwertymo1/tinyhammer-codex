import { expect, test } from '@playwright/test';

test('armies with a custom unit or a removed datasheet still open everywhere', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('#/muster');
  await page.getByRole('button', { name: 'New army' }).click();
  await page.getByRole('link', { name: 'Add unit' }).click();
  await page.getByRole('link', { name: /Custom unit/ }).click();
  await page.getByPlaceholder('e.g. Veteran Honour Guard').fill('Honour Guard');
  await page.getByRole('button', { name: 'Create unit' }).click();
  await page.getByRole('link', { name: 'Back' }).click();
  await page.getByRole('link', { name: 'Add unit' }).click();
  await page.getByRole('button', { name: /^Tactical Astartes/ }).click();

  // A data update removes the Tactical sheet: the saved army keeps its snapshot.
  await page.evaluate(() => {
    const armies = JSON.parse(localStorage.getItem('thc.armies')!);
    for (const u of armies[0].units) if (u.sheetId === 'tactical-astartes') u.sheetId = 'removed-sheet';
    localStorage.setItem('thc.armies', JSON.stringify(armies));
  });

  for (const route of ['#/muster', '#/battle/new', '#/settings']) {
    await page.goto(route);
    await page.reload();
    await expect(page.getByRole('navigation')).toBeVisible();
  }
  await page.goto('#/muster');
  await page.getByRole('link', { name: /New army/ }).click();
  await expect(page.getByText('No longer in the codex')).toBeVisible();
  await page.getByRole('link', { name: 'Battle', exact: true }).click();
  await page.getByRole('link', { name: 'New game' }).click();
  await page.getByRole('button', { name: 'Start game' }).click();
  await page.getByRole('link', { name: /^Honour Guard/ }).click();
  await expect(page.getByRole('article', { name: 'Honour Guard' })).toBeVisible();
  await page.getByRole('link', { name: 'Back' }).click();
  await page.getByRole('link', { name: /^Tactical Astartes/ }).click();
  await expect(page.getByRole('heading', { name: 'Shooting' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('the app still runs when the browser blocks storage', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Access denied', 'SecurityError');
      },
    });
  });
  await page.goto('#/codex');
  await expect(page.getByRole('heading', { name: 'Codex' })).toBeVisible();
  await page.goto('#/muster');
  await expect(page.getByRole('alert').or(page.getByText(/Storage unavailable/)).first()).toBeVisible();
  expect(errors).toEqual([]);
});
