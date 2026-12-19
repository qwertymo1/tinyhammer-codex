import { readdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { TACTICAL_PTS, WOUND_S5_T4 } from './expected';

test('search finds the plasma gun', async ({ page }) => {
  await page.goto('#/codex');
  await page.getByPlaceholder('Search rules, units, weapons').fill('plasma gun');
  const hit = page.getByRole('list', { name: 'Search results' }).getByRole('link', { name: /Plasma Gun/ }).first();
  await expect(hit).toBeVisible();
  await hit.click();
  await expect(page.getByRole('dialog', { name: 'Plasma Gun' })).toBeVisible();
});

test('Tactical Astartes shows its points', async ({ page }) => {
  await page.goto('#/codex');
  await page.getByRole('link', { name: /Units by role/ }).click();
  await page.getByRole('link', { name: /Tactical Astartes/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Tactical Astartes' })).toBeVisible();
  await expect(page.getByText(TACTICAL_PTS, { exact: true })).toBeVisible();
});

test('wound chart gives the S5 against T4 result', async ({ page }) => {
  await page.goto('#/codex/wound-chart');
  await page.getByRole('button', { name: 'Increase Strength' }).click();
  await expect(page.getByTestId('wound-result')).toHaveText(WOUND_S5_T4);
  await expect(page.getByText('Strength 5 against Toughness 4')).toBeVisible();
});

test('a weapon ability opens its rule', async ({ page }) => {
  await page.goto('#/codex/unit/tactical-astartes');
  await page.getByRole('button', { name: 'Plasma Gun', exact: true }).first().click();
  await page.getByRole('button', { name: 'Overcharge' }).click();
  await expect(page.getByRole('dialog').getByText(/Alternate profile/)).toBeVisible();
});

test('Splash opens its rule from a weapon', async ({ page }) => {
  await page.goto('#/codex/unit/tactical-astartes');
  await page.getByRole('button', { name: 'Heavy Bolter', exact: true }).first().click();
  await page.getByRole('dialog').getByRole('button', { name: 'Splash' }).click();
  await expect(page.getByRole('dialog').getByText(/spills over into other models in the unit/)).toBeVisible();
});

test('with every GM question answered, the Codex home shows no open questions', async ({ page }) => {
  await page.goto('#/codex');
  await expect(page.getByRole('heading', { name: 'Codex' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Questions for the GM/ })).toHaveCount(0);
  await page.goto('#/codex/questions');
  await expect(page.getByText('No open questions right now.')).toBeVisible();
});

test('every datasheet page opens without an error', async ({ page }) => {
  const errors: string[] = [];
  let id = '';
  page.on('pageerror', (e) => errors.push(`${id}: ${e.message}`));
  const ids = readdirSync('data/factions/astartes/units').map((f) => f.replace(/\.json$/, ''));
  for (id of ids) {
    await page.goto(`#/codex/unit/${id}`);
    await expect(page.getByRole('heading', { level: 1 })).not.toHaveText('');
  }
  expect(errors).toEqual([]);
});

test('weapon profiles read in attack-sequence order: Hit, AP, S (GM)', async ({ page }) => {
  await page.goto('#/codex/unit/tactical-astartes');
  await page.getByRole('button', { name: 'Heavy Bolter', exact: true }).first().click();
  const labels = await page.getByRole('dialog').locator('dl.stats dt').allTextContents();
  expect(labels).toEqual(['Range', 'A', 'Type', 'Hit', 'AP', 'S', 'D']);
});
