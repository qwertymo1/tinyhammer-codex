import { expect, test } from '@playwright/test';

test('works offline once installed: Codex renders and search works', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // The first load is not yet controlled by the worker; reload once so it is.
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Codex' })).toBeVisible();
  await page.getByRole('searchbox').fill('plasma gun');
  await expect(page.getByRole('link', { name: /Plasma Gun/ }).first()).toBeVisible();
  await context.setOffline(false);
});
