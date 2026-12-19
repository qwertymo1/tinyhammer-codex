import { expect, test } from '@playwright/test';
import { TACTICAL_PTS } from './expected';

test('an army saved before faction codexes opens as Astartes and plays', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('#/muster');
  await page.getByRole('button', { name: 'New army' }).click();
  await page.getByRole('link', { name: 'Add unit' }).click();
  await page.getByRole('button', { name: /^Tactical Astartes/ }).click();
  // Make it look like an old save: no faction field.
  await page.evaluate(() => {
    const armies = JSON.parse(localStorage.getItem('thc.armies')!);
    delete armies[0].faction;
    localStorage.setItem('thc.armies', JSON.stringify(armies));
  });
  await page.goto('#/muster');
  await page.reload();
  await expect(page.getByText(`${TACTICAL_PTS} pts`)).toBeVisible();
  await page.getByRole('link', { name: /New army/ }).click();
  await expect(page.getByTestId('army-total')).toHaveText(TACTICAL_PTS);
  await page.getByRole('link', { name: 'Battle', exact: true }).click();
  await page.getByRole('link', { name: 'New game' }).click();
  await page.getByRole('button', { name: 'Start game' }).click();
  await expect(page.getByRole('article', { name: 'Tactical Astartes' })).toBeVisible();
  expect(errors).toEqual([]);
});
