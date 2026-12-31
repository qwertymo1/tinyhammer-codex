import { expect, test } from '@playwright/test';

test('backup export and restore round trip, and a share code import', async ({ page }) => {
  await page.goto('#/muster');
  await page.getByRole('button', { name: 'New army' }).click();
  await page.getByRole('link', { name: 'Add unit' }).click();
  await page.getByRole('button', { name: /^Tactical Astartes/ }).click();

  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await expect(page.getByText('1 army · 0 games on this phone')).toBeVisible();
  await expect(page.getByTestId('version')).not.toBeEmpty();

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export all' }).click();
  const file = await (await download).path();

  await page.evaluate(() => localStorage.clear());
  await page.reload();
  // The phone has had the app before but remembers no acknowledged update: What changed comes first.
  await page.getByRole('button', { name: 'Got it' }).click();
  await expect(page.getByText('0 armies · 0 games on this phone')).toBeVisible();
  await page.getByLabel('Restore backup file').setInputFiles(file);
  await expect(page.getByRole('status')).toHaveText('Restored 1 army and 0 games.');
  await expect(page.getByText('1 army · 0 games on this phone')).toBeVisible();

  await page.getByLabel('Army share code').fill('not a code');
  await page.getByRole('button', { name: 'Import code' }).click();
  await expect(page.getByRole('alert')).toHaveText('That code is not a valid army.');
});
