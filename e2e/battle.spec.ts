import { expect, test } from '@playwright/test';
import { TACTICAL_LEADER_ORDER_P7, TACTICAL_MODELS, TACTICAL_PTS, TACTICAL_SR_BROKEN_1 } from './expected';

test('track a game: priority, order, Stratagem Points, Broken and wounds', async ({ page }) => {
  await page.goto('#/muster');
  await page.getByRole('button', { name: 'New army' }).click();
  await page.getByRole('link', { name: 'Add unit' }).click();
  await page.getByRole('button', { name: /^Tactical Astartes/ }).click();
  await expect(page.getByTestId('army-total')).toHaveText(TACTICAL_PTS);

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
  await expect(card.getByTestId('order')).toHaveText(TACTICAL_LEADER_ORDER_P7);

  await card.getByRole('button', { name: 'Increase Broken' }).click();
  await expect(card.getByRole('cell', { name: TACTICAL_SR_BROKEN_1 }).first()).toBeVisible();

  const models = card.getByRole('button', { name: /wounds$/ });
  const n = await models.count();
  expect(n).toBe(TACTICAL_MODELS);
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

test('a mistaken Next phase can be undone', async ({ page }) => {
  await page.goto('#/muster');
  await page.getByRole('button', { name: 'New army' }).click();
  await page.getByRole('link', { name: 'Add unit' }).click();
  await page.getByRole('button', { name: /^Tactical Astartes/ }).click();
  await page.getByRole('link', { name: 'Battle', exact: true }).click();
  await page.getByRole('link', { name: 'New game' }).click();
  await page.getByRole('button', { name: 'Start game' }).click();

  const sp = page.getByRole('group', { name: 'Strat. Pts' }).locator('output');
  await page.getByRole('button', { name: 'Next phase' }).click();
  await expect(page.getByText('Leader Phase')).toBeVisible();
  await expect(sp).toHaveText('1');
  await page.getByTestId('phase-notes').getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByText('Priority Phase')).toBeVisible();
  await expect(sp).toHaveText('0');
  await expect(page.getByTestId('phase-notes')).toHaveCount(0);
});

test('a long press restores exactly one wound, even when Android also fires contextmenu', async ({ page }) => {
  await page.goto('#/muster');
  await page.getByRole('button', { name: 'New army' }).click();
  await page.getByRole('link', { name: 'Add unit' }).click();
  await page.getByRole('button', { name: /^Tactical Astartes/ }).click();
  await page.getByRole('link', { name: 'Battle', exact: true }).click();
  await page.getByRole('link', { name: 'New game' }).click();
  await page.getByRole('button', { name: 'Start game' }).click();

  const model = page.getByRole('article', { name: 'Tactical Astartes' }).getByRole('button', { name: /wounds$/ }).first();
  await model.click();
  await model.click();
  await expect(model).toHaveAccessibleName(/: 0 of \d+ wounds$/);
  // Android order: pointerdown, hold past the timer, contextmenu, pointerup, click.
  await model.dispatchEvent('pointerdown');
  await page.waitForTimeout(650);
  await model.dispatchEvent('contextmenu');
  await model.dispatchEvent('pointerup');
  await model.dispatchEvent('click');
  await expect(model).toHaveAccessibleName(/: 1 of \d+ wounds$/);
});
