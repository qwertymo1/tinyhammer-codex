import { expect, test, type Page } from '@playwright/test';
import { CAPTAIN_PTS, CAPTAIN_X2_SWORD, TACTICAL_PTS, TACTICAL_WITH_PLASMA } from './expected';

async function addUnit(page: Page, name: RegExp) {
  await page.getByRole('link', { name: 'Add unit' }).click();
  await page.getByRole('button', { name }).click();
}

test('a Hellfire Dreadnought can carry two missile launchers and still opens (GM report)', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('#/muster');
  await page.getByRole('button', { name: 'New army' }).click();
  await addUnit(page, /Hellfire Dreadnought/);
  await page.getByRole('button', { name: 'Swap Dreadnought Assault Cannon' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /^Hellfire Missile Launcher/ }).first().click();
  await expect(page.getByRole('button', { name: 'Swap Hellfire Missile Launcher' })).toHaveCount(2);
  // Saved, reloaded and opened again from the army.
  await page.reload();
  await expect(page.getByRole('button', { name: 'Swap Hellfire Missile Launcher' })).toHaveCount(2);
  await page.getByRole('button', { name: 'Remove Hellfire Missile Launcher' }).last().click();
  await expect(page.getByRole('button', { name: 'Swap Hellfire Missile Launcher' })).toHaveCount(1);
  await page.getByRole('link', { name: /back/i }).first().click();
  await page.getByRole('link', { name: /Hellfire Dreadnought/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Hellfire Dreadnought' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('wargear from a priced datasheet option costs its premium on top (GM: Hellfire Havoc Launcher 10 + 15)', async ({ page }) => {
  await page.goto('#/muster');
  await page.getByRole('button', { name: 'New army' }).click();
  await addUnit(page, /Hellfire Dreadnought/);
  const before = Number(await page.getByTestId('unit-points').textContent());
  await page.getByRole('button', { name: 'Add wargear' }).click();
  const offered = page.getByRole('dialog').locator('.priced');
  await expect(offered.getByRole('button', { name: /^Havoc Launcher.*\+25$/ })).toBeVisible();
  await offered.getByRole('button', { name: /^Havoc Launcher/ }).click();
  await expect(page.getByTestId('unit-points')).toHaveText(String(before + 25));
  await expect(page.getByRole('button', { name: /^Havoc Launcher/ })).toContainText('+15');
  // The same weapon from the plain list costs only its own 10.
  await page.getByRole('button', { name: 'Add wargear' }).click();
  await page.getByRole('dialog').getByPlaceholder('Filter weapons').fill('Havoc');
  await page.getByRole('dialog').locator('.choices').last().getByRole('button', { name: /^Havoc Launcher/ }).click();
  await expect(page.getByTestId('unit-points')).toHaveText(String(before + 35));
});

test('sponsons come as a pair: Sicaran two Heavy Bolters cost 20 + 10 premium (GM)', async ({ page }) => {
  await page.goto('#/muster');
  await page.getByRole('button', { name: 'New army' }).click();
  await addUnit(page, /Sicaran Battle Tank/);
  const before = Number(await page.getByTestId('unit-points').textContent());
  await page.getByRole('button', { name: 'Add wargear' }).click();
  const offered = page.getByRole('dialog').locator('.priced').filter({ hasText: 'per pair' });
  await expect(offered.getByRole('button', { name: /^2× Heavy Bolter.*\+30$/ })).toBeVisible();
  await offered.getByRole('button', { name: /^2× Heavy Bolter/ }).click();
  await expect(page.getByTestId('unit-points')).toHaveText(String(before + 30));
  await expect(page.getByRole('button', { name: /^2× Heavy Bolter/ })).toContainText('pair');
});

test('a Land Raider swaps its lascannons for a pair of Quad Meltaguns: twin-linked cost doubled, double shots (GM)', async ({ page }) => {
  await page.goto('#/muster');
  await page.getByRole('button', { name: 'New army' }).click();
  await addUnit(page, /Land Raider/);
  const before = Number(await page.getByTestId('unit-points').textContent());
  await page.getByRole('button', { name: 'Swap Twin-Linked Lascannon' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /^Quad Meltagun/ }).click();
  // 2 x (2 x 15) in place of 2 x Twin-Linked Lascannon (TL 18 each).
  await expect(page.getByTestId('unit-points')).toHaveText(String(before + 60 - 36));
  await page.getByRole('button', { name: /^2× Quad Meltagun/ }).click();
  await expect(page.getByRole('dialog').getByText('30 pts (quad: twin-linked, double shots)')).toBeVisible();
});

test('GM changes open for a unit carrying a weapon and its twin-linked version', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('#/muster');
  await page.getByRole('button', { name: 'New army' }).click();
  await addUnit(page, /Hellfire Dreadnought/);
  await page.getByRole('button', { name: 'Swap Dreadnought Assault Cannon' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /^Twin-Linked Heavy Bolter/ }).first().click();
  await page.getByRole('button', { name: 'Add wargear' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /^Heavy Bolter/ }).first().click();
  await page.getByText('GM changes').click();
  await expect(page.locator('.gm-changes').getByText('Heavy Bolter', { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test('a unit takes one dedicated transport, which keeps its own role (GM ruling)', async ({ page }) => {
  await page.goto('#/muster');
  await page.getByRole('button', { name: 'New army' }).click();
  await addUnit(page, /^Tactical Astartes/);
  await page.getByRole('button', { name: 'Add Rhino APC' }).click();
  await expect(page.getByRole('button', { name: /^Add (Rhino APC|Razorback APC|Drop Pod)/ })).toHaveCount(0);
  await page.getByRole('link', { name: /Rhino APC/ }).click();
  await expect(page.getByText('It counts as its own Battleline unit for force organization.')).toBeVisible();
  await page.getByRole('link', { name: 'Back' }).click();
  await page.getByRole('link', { name: 'Back' }).click();
  await expect(page.getByText('Dedicated transport · Battleline')).toBeVisible();
});

test('build an army with points, wargear swaps and force-org warnings', async ({ page }) => {
  await page.goto('#/muster');
  await page.getByRole('button', { name: 'New army' }).click();

  await addUnit(page, /^Tactical Astartes/);
  await expect(page.getByTestId('army-total')).toHaveText(TACTICAL_PTS);

  await page.getByRole('button', { name: 'Split off 1 model for different wargear' }).first().click();
  const lone = page.getByRole('region', { name: '1 × Tactical Astartes' });
  await lone.getByRole('button', { name: 'Swap Boltgun' }).click();
  await page.getByRole('dialog', { name: 'Swap Boltgun' }).getByRole('button', { name: /^Plasma Gun/ }).first().click();
  await expect(page.getByTestId('army-total')).toHaveText(TACTICAL_WITH_PLASMA);
  await expect(lone.getByRole('button', { name: 'Plasma Gun', exact: true })).toBeVisible();

  await page.getByRole('link', { name: 'Back' }).click();
  await addUnit(page, /^Astartes Captain/);
  await page.getByRole('link', { name: 'Back' }).click();
  await addUnit(page, /^Astartes Captain/);
  await page.getByRole('link', { name: 'Back' }).click();
  await expect(page.getByText(/Astartes Captain is limited to 1 per army/)).toBeVisible();

  await page.reload();
  await expect(page.getByText(/Astartes Captain is limited to 1 per army/)).toBeVisible();
  await expect(page.getByRole('link', { name: /Tactical Astartes/ })).toBeVisible();
});

test('GM stat change is marked and can be reset', async ({ page }) => {
  await page.goto('#/muster');
  await page.getByRole('button', { name: 'New army' }).click();
  await addUnit(page, /^Tactical Astartes/);
  await page.getByText('GM changes').click();
  await page.getByRole('spinbutton', { name: 'Unit points' }).fill('100');
  await page.getByRole('spinbutton', { name: 'Unit points' }).blur();
  await expect(page.getByTestId('army-total')).toHaveText('100');
  await page.getByRole('button', { name: `Reset to ${TACTICAL_PTS}` }).click();
  await expect(page.getByTestId('army-total')).toHaveText(TACTICAL_PTS);
});

test('custom unit takes its own points', async ({ page }) => {
  await page.goto('#/muster');
  await page.getByRole('button', { name: 'New army' }).click();
  await page.getByRole('link', { name: 'Add unit' }).click();
  await page.getByRole('link', { name: /Custom unit/ }).click();
  await page.getByPlaceholder('e.g. Veteran Honour Guard').fill('Honour Guard');
  await page.getByRole('button', { name: 'Create unit' }).click();
  await page.getByRole('spinbutton', { name: 'Pts / model' }).fill('40');
  await page.getByRole('spinbutton', { name: 'Pts / model' }).blur();
  await expect(page.getByTestId('army-total')).toHaveText('40');
});

test('wargear from an x2 option costs double and stays marked after a reload', async ({ page }) => {
  await page.goto('#/muster');
  await page.getByRole('button', { name: 'New army' }).click();
  await addUnit(page, /^Astartes Captain/);
  await expect(page.getByTestId('army-total')).toHaveText(CAPTAIN_PTS);
  await page.getByRole('button', { name: 'Swap Boltgun' }).first().click();
  await page.getByRole('dialog', { name: 'Swap Boltgun' }).getByRole('button', { name: /^Power Sword\s*x2/ }).click();
  await expect(page.getByTestId('army-total')).toHaveText(CAPTAIN_X2_SWORD);
  await page.reload();
  await expect(page.getByTestId('army-total')).toHaveText(CAPTAIN_X2_SWORD);
  await expect(page.getByRole('button', { name: /^Power Sword\s*x2/ })).toBeVisible();
});

test('an army can be deleted straight from the army list, after a confirm (GM report)', async ({ page }) => {
  await page.goto('#/muster');
  await page.getByRole('button', { name: 'New army', exact: true }).click();
  await page.goto('#/muster');
  await page.getByRole('button', { name: 'New army', exact: true }).click();
  await page.goto('#/muster');
  const rows = page.getByRole('link', { name: /^New army/ });
  await expect(rows).toHaveCount(2);
  await page.getByRole('button', { name: 'Delete New army' }).first().click();
  await expect(page.getByRole('dialog')).toContainText('Delete “New army”? It has 0 units. This cannot be undone.');
  await page.getByRole('dialog').getByRole('button', { name: 'Keep it' }).click();
  await expect(rows).toHaveCount(2);
  await page.getByRole('button', { name: 'Delete New army' }).first().click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete army' }).click();
  await expect(rows).toHaveCount(1);
  await page.reload();
  await expect(rows).toHaveCount(1);
});
