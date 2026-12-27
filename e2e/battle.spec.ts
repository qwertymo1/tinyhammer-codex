import { expect, test, type Page } from '@playwright/test';
import {
  CONTEMPTOR_FIST_T4,
  CONTEMPTOR_FIST_T9,
  TACTICAL_BOLTGUN_HIT,
  TACTICAL_MODELS,
  TACTICAL_ORDER_P7,
  TACTICAL_SR_BROKEN_1,
  TACTICAL_W,
} from './expected';

async function startGame(page: Page, ...units: RegExp[]) {
  await page.goto('#/muster');
  await page.getByRole('button', { name: 'New army' }).click();
  for (const u of units) {
    await page.getByRole('link', { name: 'Add unit' }).click();
    await page.getByRole('button', { name: u }).click();
    // Adding a unit opens its editor.
    await page.getByRole('link', { name: 'Back' }).click();
  }
  await page.getByRole('link', { name: 'Battle', exact: true }).click();
  await page.getByRole('link', { name: 'New game' }).click();
  await page.getByRole('button', { name: 'Start game' }).click();
  await expect(page.getByRole('heading', { name: 'Turn 1' })).toBeVisible();
}
const TAC = /^Tactical Astartes/;
const DREAD = /^Contemptor Dreadnought/;
const undo = (page: Page) => page.getByRole('button', { name: /^Undo/ });
const openUnit = (page: Page, name: RegExp) => page.getByRole('link', { name }).click();

test('a wound can be given back on the model that lost it', async ({ page }) => {
  await startGame(page, TAC);
  await openUnit(page, TAC);
  const models = page.getByRole('group', { name: /of \d+ wounds$/ });
  await expect(models).toHaveCount(TACTICAL_MODELS);
  const second = models.nth(1);
  await second.getByRole('button', { name: /^Take a wound/ }).click();
  await expect(second).toHaveAccessibleName(new RegExp(`: ${TACTICAL_W - 1} of ${TACTICAL_W} wounds`));
  await second.getByRole('button', { name: /^Give a wound back/ }).click();
  await expect(second).toHaveAccessibleName(new RegExp(`: ${TACTICAL_W} of ${TACTICAL_W} wounds`));
});

test('undo goes back several steps, from either page, after the app is closed and reopened', async ({ page }) => {
  await startGame(page, TAC);
  await expect(undo(page)).toBeDisabled();
  await openUnit(page, TAC);
  const first = page.getByRole('group', { name: /of \d+ wounds$/ }).first();
  await first.getByRole('button', { name: /^Take a wound/ }).click();
  await page.getByRole('button', { name: 'Increase Broken' }).click();
  await expect(page.getByRole('cell', { name: TACTICAL_SR_BROKEN_1 }).first()).toBeVisible();

  await page.reload();
  await expect(undo(page)).toHaveAccessibleName(/\+1 Broken/);
  await undo(page).click();
  await expect(page.getByRole('status').filter({ hasText: 'Undone' })).toContainText('+1 Broken');
  await expect(page.getByRole('group', { name: 'Broken' }).locator('output')).toHaveText('0');

  await page.getByRole('link', { name: 'Back' }).click();
  await undo(page).click();
  await expect(page.getByRole('link', { name: new RegExp(`${TACTICAL_MODELS * TACTICAL_W} of ${TACTICAL_MODELS * TACTICAL_W} wounds`) })).toBeVisible();
  await expect(undo(page)).toBeDisabled();
});

test('the unit page shows its weapons, their rolls and their rules', async ({ page }) => {
  await startGame(page, TAC, DREAD);
  await expect(page.getByRole('link', { name: DREAD })).toContainText('Dreadnought Power Fist');
  await openUnit(page, DREAD);
  const shooting = page.getByRole('heading', { name: 'Shooting' });
  const melee = page.getByRole('heading', { name: 'Melee' });
  expect((await shooting.boundingBox())!.y).toBeLessThan((await melee.boundingBox())!.y);

  const fist = page.getByRole('listitem', { name: 'Dreadnought Power Fist' });
  const setToughness = async (from: number, to: number) => {
    const b = page.getByRole('button', { name: `${to > from ? 'Increase' : 'Decrease'} Target Toughness` });
    for (let i = 0; i < Math.abs(to - from); i++) await b.click();
  };
  await expect(fist.getByRole('button', { name: /^Wound on/ })).toHaveText(CONTEMPTOR_FIST_T4);
  await setToughness(4, 9);
  await expect(fist.getByRole('button', { name: /^Wound on/ })).toHaveText(CONTEMPTOR_FIST_T9);

  const bolter = page.getByRole('listitem', { name: 'Storm Bolter' });
  await bolter.getByRole('button', { name: 'Explosive' }).click();
  await expect(bolter.getByText(/^Explosive\./)).toBeVisible();
  await expect(page.getByText('Atomantic Shielding', { exact: true })).toBeVisible();
  await expect(page.getByText(/one melee weapon, never an Unwieldy one: \+1\./)).toBeVisible();
});

test('markers make the shown rolls harder', async ({ page }) => {
  await startGame(page, TAC);
  await openUnit(page, TAC);
  const bolter = page.getByRole('listitem', { name: 'Boltgun' }).first();
  await expect(bolter.getByLabel(/^Hit on/)).toHaveText(`${TACTICAL_BOLTGUN_HIT}+`);
  await page.getByRole('button', { name: 'Increase Suppressed' }).click();
  await expect(bolter.getByLabel(/^Hit on/)).toHaveText(`${TACTICAL_BOLTGUN_HIT + 1}+`);
});

test('the wound chart opens over the battle and closes back to the same place', async ({ page }) => {
  await startGame(page, DREAD);
  await page.getByRole('button', { name: 'Wound chart' }).click();
  const chart = page.getByRole('dialog', { name: 'Wound chart' });
  await expect(chart.getByTestId('wound-result')).toBeVisible();
  await chart.getByRole('button', { name: 'Close' }).click();

  await openUnit(page, DREAD);
  const wound = page.getByRole('listitem', { name: 'Dreadnought Power Fist' }).getByRole('button', { name: /^Wound on/ });
  // Centred first, so the click itself does not have to scroll it out from under the bottom bar.
  await wound.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const before = await page.evaluate(() => window.scrollY);
  expect(before).toBeGreaterThan(0);
  await wound.click();
  expect(await page.evaluate(() => window.scrollY)).toBe(before);
  await expect(chart.getByText('Strength 13 against Toughness 4')).toBeVisible();
  await chart.getByRole('button', { name: 'Close' }).click();
  await expect(chart).toBeHidden();
  expect(await page.evaluate(() => window.scrollY)).toBe(before);
});

test('new turn does the bookkeeping, says so, and can be undone', async ({ page }) => {
  await startGame(page, TAC);
  const sp = page.getByRole('group', { name: 'Strat. Pts' }).locator('output');
  await expect(sp).toHaveText('1');
  // No psyker in this army, so no reminder about starting Warp Charges.
  await expect(page.getByText(/1D6 Warp Charges per Mastery Level/)).toHaveCount(0);
  await openUnit(page, TAC);
  await page.getByText('Not rolled this turn').click();
  await page.getByRole('button', { name: 'Priority 7' }).click();
  await expect(page.getByTestId('order')).toHaveText(TACTICAL_ORDER_P7);
  await page.getByRole('link', { name: 'Back' }).click();
  await expect(page.getByText('Priority 7', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'New turn' }).click();
  await expect(page.getByRole('heading', { name: 'Turn 2' })).toBeVisible();
  await expect(sp).toHaveText('2');
  await expect(page.getByTestId('turn-notes')).toContainText('+1 Stratagem Point');
  await expect(page.getByText('Priority 7', { exact: true })).toHaveCount(0);

  await undo(page).click();
  await expect(page.getByRole('heading', { name: 'Turn 1' })).toBeVisible();
  await expect(sp).toHaveText('1');
  await expect(page.getByText('Priority 7', { exact: true })).toBeVisible();
  await expect(page.getByTestId('turn-notes')).toHaveCount(0);
});

test('New turn asks for untested tokens first, because markers clear after the tests', async ({ page }) => {
  await startGame(page, TAC);
  await openUnit(page, TAC);
  await page.getByText('More', { exact: true }).click();
  await page.getByRole('button', { name: 'Increase Rattled' }).click();
  await page.getByRole('link', { name: 'Back' }).click();

  await page.getByRole('button', { name: 'New turn' }).click();
  const ask = page.getByRole('dialog', { name: 'Test these tokens first' });
  await expect(ask).toContainText('Tactical Astartes');
  await expect(ask).toContainText('1 Rattled');
  await ask.getByRole('button', { name: 'Go back' }).click();
  await expect(page.getByRole('heading', { name: 'Turn 1' })).toBeVisible();

  await page.getByRole('button', { name: 'New turn' }).click();
  await ask.getByRole('link', { name: /Tactical Astartes/ }).click();
  // The page opens with its tokens in view.
  await page.getByRole('button', { name: 'Decrease Rattled' }).click();
  await page.getByRole('link', { name: 'Back' }).click();
  await expect(ask).toBeHidden();
  await page.getByRole('button', { name: 'New turn' }).click();
  await expect(page.getByRole('heading', { name: 'Turn 2' })).toBeVisible();
});

test('a unit marked Shattered by mistake can be set right', async ({ page }) => {
  await startGame(page, DREAD);
  await openUnit(page, DREAD);
  for (let i = 0; i < 6; i++) await page.getByRole('button', { name: 'Increase Broken' }).click();
  await expect(page.getByText(/^Shattered\./)).toBeVisible();
  for (let i = 0; i < 6; i++) await page.getByRole('button', { name: 'Decrease Broken' }).click();
  await page.getByRole('button', { name: 'Not Shattered' }).click();
  await expect(page.getByText(/^Shattered\./)).toHaveCount(0);
});

test('turn 1 reminds an army with a psyker to roll its starting Warp Charges', async ({ page }) => {
  await startGame(page, /^Astartes Librarian/);
  await expect(page.getByText(/1D6 Warp Charges per Mastery Level/)).toBeVisible();
  await page.getByRole('button', { name: 'New turn' }).click();
  await expect(page.getByText(/1D6 Warp Charges per Mastery Level/)).toHaveCount(0);
});

test('the phases are explained before the game and during it, and nothing steps through them', async ({ page }) => {
  await page.goto('#/muster');
  await page.getByRole('button', { name: 'New army' }).click();
  await page.getByRole('link', { name: 'Add unit' }).click();
  await page.getByRole('button', { name: TAC }).click();
  await page.getByRole('link', { name: 'Battle', exact: true }).click();
  await page.getByRole('link', { name: 'New game' }).click();
  await expect(page.getByRole('heading', { name: 'How a turn goes' })).toBeVisible();
  await expect(page.getByText('Int + Priority, lowest declares, highest rolls')).toBeVisible();
  await page.getByRole('button', { name: 'Start game' }).click();
  await expect(page.getByRole('button', { name: 'Next phase' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Phases' }).click();
  await expect(page.getByRole('dialog', { name: 'How a turn goes' }).getByRole('listitem')).toHaveCount(9);
});

test('a destroyed unit drops to the bottom, still opens, and can come back', async ({ page }) => {
  await startGame(page, DREAD, TAC);
  await openUnit(page, DREAD);
  const minus = page.getByRole('button', { name: /^Take a wound/ });
  while (await minus.isEnabled()) await minus.click();
  await expect(page.getByText(/^Destroyed\./)).toBeVisible();
  await page.getByRole('link', { name: 'Back' }).click();
  const rows = page.getByRole('list', { name: 'Units' }).getByRole('link');
  await expect(rows.last()).toContainText('Contemptor Dreadnought');
  await expect(rows.last()).toContainText('Destroyed');
  await rows.last().click();
  await page.getByRole('button', { name: /^Give a wound back/ }).click();
  await expect(page.getByText(/^Destroyed\./)).toHaveCount(0);
});

test('mission scoring with a dice roll and undo', async ({ page }) => {
  await startGame(page, TAC);
  await page.getByTestId('vp').click();
  const panel = page.getByRole('dialog', { name: 'Victory points' });
  await panel.getByRole('button', { name: /First Blood/ }).click();
  await panel.getByRole('button', { name: 'Rolled 2' }).click();
  await expect(panel.getByTestId('vp-total')).toHaveText('2');
  await panel.getByRole('button', { name: /Kill Point/ }).click();
  await expect(panel.getByTestId('vp-total')).toHaveText('3');
  await panel.getByRole('button', { name: 'Undo last' }).click();
  await expect(panel.getByTestId('vp-total')).toHaveText('2');
  await panel.getByRole('button', { name: 'Close' }).click();
  await undo(page).click();
  await expect(page.getByTestId('vp')).toHaveText('3');
});

test('a game saved by the old battle page still opens with its wounds', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await startGame(page, DREAD);
  await openUnit(page, DREAD);
  await page.getByRole('button', { name: /^Take a wound/ }).click();
  // The shape saved before this version: a phase, and no undo history.
  await page.evaluate(() => {
    const games = JSON.parse(localStorage.getItem('thc.games')!);
    delete games[0].history;
    games[0].phase = 'shooting';
    localStorage.setItem('thc.games', JSON.stringify(games));
  });
  await page.reload();
  await expect(page.getByRole('group', { name: /wounds$/ })).toHaveAccessibleName(/: (\d+) of \d+ wounds$/);
  await expect(undo(page)).toBeDisabled();
  await page.getByRole('button', { name: /^Give a wound back/ }).click();
  await expect(page.getByRole('button', { name: /^Give a wound back/ })).toBeDisabled();
  await expect(page.getByRole('alert')).toHaveCount(0);
  expect(errors).toEqual([]);
});
