import { expect, test, type Page } from '@playwright/test';

const gate = (page: Page) => page.getByTestId('update-gate');

/** An army with one Sicaran as it was saved before the 12.26.26 rules, with a Lascannon bought through the old +5 line. */
async function oldArmy(page: Page) {
  await page.goto('#/muster');
  await page.getByRole('button', { name: 'New army' }).click();
  for (const name of [/^Sicaran/, /^Assault Astartes/]) {
    await page.getByRole('link', { name: 'Add unit' }).click();
    await page.getByRole('button', { name }).click();
    if (await page.getByRole('link', { name: 'Add unit' }).count()) continue;
    await page.getByRole('link', { name: 'Back' }).click();
  }
  await page.evaluate(() => {
    const armies = JSON.parse(localStorage.getItem('thc.armies')!);
    const tank = armies[0].units.find((u: any) => u.sheetId === 'sicaran-battle-tank');
    const p = 'Sicaran Battle Tank';
    tank.sheetSnapshot.models[0].pts = 160;
    tank.sheetSnapshot.models[0].w = 8;
    tank.sheetSnapshot.equipment[p] = tank.sheetSnapshot.equipment[p].filter((i: any) => i.name !== 'Heavy Bolter');
    tank.sheetSnapshot.options[1] = { text: 'This model may take 1 option from the Heavy Weapons list', costNote: '5' };
    tank.groups[0].loadout = [...tank.sheetSnapshot.equipment[p], { name: 'Lascannon', count: 1, premium: 5 }];
    const squad = armies[0].units.find((u: any) => u.sheetId === 'assault-astartes');
    squad.sheetSnapshot.options.push({ text: 'The Sergeant may instead choose to exchange their 1 Chainsword and 1 Combat Knife with: 2 Lightning Claws' });
    const knife = squad.groups.find((g: any) => g.profile === 'Sergeant').loadout.find((i: any) => i.name === 'Combat Knife');
    knife.name = 'Lightning Claw';
    knife.replaces = 'Combat Knife';
    localStorage.setItem('thc.armies', JSON.stringify(armies));
    localStorage.removeItem('thc.updates');
  });
  await page.reload();
}

test('a first install goes straight to the app', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('navigation')).toBeVisible();
  await expect(gate(page)).toHaveCount(0);
});

test('after an update the app waits for Got it, updates armies and asks about conflicts', async ({ page }) => {
  await oldArmy(page);
  await expect(gate(page)).toBeVisible();
  await expect(page.getByRole('navigation')).toHaveCount(0);
  await expect(gate(page)).toContainText('Points 160 → 175');
  await expect(gate(page)).toContainText("Lascannon now takes the place of the standard Heavy Bolter");
  await page.screenshot({ path: 'test-results/shots/gate.png' });

  // Neither another address nor a reload gets past it.
  await page.goto('#/battle');
  await page.reload();
  await expect(gate(page)).toContainText('Lascannon now takes the place');

  await page.getByRole('button', { name: 'Got it, open New army' }).click();
  await expect(gate(page)).toHaveCount(0);
  await expect(page.getByText('Needs a decision')).toHaveCount(1);
  await page.screenshot({ path: 'test-results/shots/army.png' });
  await page.getByRole('link', { name: /^Assault Astartes/ }).click();
  await expect(page.getByRole('heading', { name: 'Needs a decision' })).toBeVisible();
  await page.screenshot({ path: 'test-results/shots/unit.png' });
  await page.getByRole('button', { name: /^Combat Knife back, Lightning Claw as an extra/ }).click();
  await expect(page.getByRole('heading', { name: 'Needs a decision' })).toHaveCount(0);

  await page.reload();
  await expect(gate(page)).toHaveCount(0);
  await expect(page.getByRole('navigation')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Needs a decision' })).toHaveCount(0);
});

test('a unit edited since the rules changed is brought into line too, once', async ({ page }) => {
  await oldArmy(page);
  // As the old app left it: gear from the old rules, but a saved datasheet that is already current.
  await page.evaluate(() => {
    const armies = JSON.parse(localStorage.getItem('thc.armies')!);
    const tank = armies[0].units.find((u: any) => u.sheetId === 'sicaran-battle-tank');
    tank.groups[0].loadout = tank.groups[0].loadout.filter((i: any) => i.name !== 'Lascannon');
    localStorage.setItem('thc.armies', JSON.stringify(armies));
    localStorage.removeItem('thc.updates');
  });
  await page.reload();
  await expect(gate(page)).toContainText('Heavy Bolter added');
  const count = () =>
    page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('thc.armies')!)[0].units[0].groups).split('"Heavy Bolter"').length - 1);
  expect(await count()).toBe(1);
  await page.reload();
  expect(await count()).toBe(1);
});

test('the update log can be read again in Settings', async ({ page }) => {
  await page.goto('#/settings');
  await page.getByRole('link', { name: 'Update log' }).click();
  await expect(page.getByRole('heading', { name: 'Update log', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: '12.20.26 rules' })).toBeVisible();
  await page.screenshot({ path: 'test-results/shots/log.png' });
});
