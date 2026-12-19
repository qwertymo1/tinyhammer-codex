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

test('the questions still open for the GM are one tap from the Codex', async ({ page }) => {
  await page.goto('#/codex');
  await page.getByRole('link', { name: /Questions for the GM/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Questions for the GM' })).toBeVisible();
  await expect(page.getByText(/What does Splash do/)).toBeVisible();
});
