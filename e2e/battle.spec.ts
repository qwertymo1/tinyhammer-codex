import { expect, test } from '@playwright/test';

test('track a game: priority, order, Stratagem Points, Broken and wounds', async ({ page }) => {
  await page.goto('#/muster');
  await page.getByRole('button', { name: 'New army' }).click();
  await page.getByRole('link', { name: 'Add unit' }).click();
  await page.getByRole('button', { name: /^Tactical Astartes/ }).click();
  await expect(page.getByTestId('army-total')).toHaveText('92');

  await page.getByRole('link', { name: 'Battle', exact: true }).click();
  await page.getByRole('link', { name: 'New game' }).click();
  await page.getByRole('button', { name: 'Start game' }).click();

  const card = page.getByRole('article', { name: 'Tactical Astartes' });
  await card.getByRole('button', { name: 'Priority 7' }).click();

  const sp = page.getByRole('group', { name: 'Strat. Pts' }).locator('output');
  await expect(sp).toHaveText('0');
  await page.getByRole('button', { name: 'Next phase' }).click();
  await expect(sp).toHaveText('1');
  await expect(page.getByTestId('phase-notes')).toContainText('+1 Stratagem Point');
  await expect(card.getByTestId('order')).toHaveText('13');

  await card.getByRole('button', { name: 'Increase Broken' }).click();
  await expect(card.getByRole('cell', { name: 'SR 5+' }).first()).toBeVisible();

  const models = card.getByRole('button', { name: /wounds$/ });
  const n = await models.count();
  expect(n).toBe(5);
  for (let i = 0; i < n; i++) {
    await models.nth(i).click();
    await models.nth(i).click();
  }
  await expect(card.getByText('Destroyed')).toBeVisible();

  await page.reload();
  await expect(page.getByRole('article', { name: 'Tactical Astartes' }).getByText('Destroyed')).toBeVisible();
});

test('mission scoring with a dice roll and undo', async ({ page }) => {
  await page.goto('#/muster');
  await page.getByRole('button', { name: 'New army' }).click();
  await page.getByRole('link', { name: 'Add unit' }).click();
  await page.getByRole('button', { name: /^Tactical Astartes/ }).click();
  await page.getByRole('link', { name: 'Battle', exact: true }).click();
  await page.getByRole('link', { name: 'New game' }).click();
  await page.getByRole('button', { name: 'Start game' }).click();

  await page.getByTestId('vp').click();
  const panel = page.getByRole('dialog', { name: 'Victory points' });
  await panel.getByRole('button', { name: /First Blood/ }).click();
  await panel.getByRole('button', { name: 'Rolled 2' }).click();
  await expect(panel.getByTestId('vp-total')).toHaveText('2');
  await panel.getByRole('button', { name: /Kill Point/ }).click();
  await expect(panel.getByTestId('vp-total')).toHaveText('3');
  await panel.getByRole('button', { name: 'Undo last' }).click();
  await expect(panel.getByTestId('vp-total')).toHaveText('2');
});
