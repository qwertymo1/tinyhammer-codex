import { describe, expect, it } from 'vitest';
import { FIXTURE_ROOT } from '../data/fixture';
import { readDataDir } from '../data/readFiles';
import type { Codex, Datasheet } from '../data/types';
import { buildCodex } from '../data/validate';
import { addItem, newUnit, replaceUnit, newArmy, resolveSheet, setStatOverride, setUpgrade, swapItem, type ArmyUnit } from './army';
import { applyReview, migrateArmy, migrateUnit, recheckUnit } from './migrate';

const base = buildCodex(readDataDir(FIXTURE_ROOT));

/** A small tank: turret + optional hull gun, one upgrade. */
const tank = (patch: Partial<Datasheet> = {}): Datasheet => ({
  ...structuredClone(base.units['sicaran-battle-tank']),
  id: 'tank',
  name: 'Tank',
  models: [{ ...base.units['sicaran-battle-tank'].models[0], name: 'Tank', min: 1, max: 3, pts: 100, w: 8 }],
  equipment: { Tank: [{ name: 'Autocannon', count: 1 }] },
  options: [{ text: 'This model may take 1 option from the Hull Guns list', costNote: '5' }],
  upgrades: [],
  lists: { 'Hull Guns': ['Heavy Bolter', 'Lascannon'], Turrets: ['Plasma Cannon'] },
  ...patch,
});
const codexOf = (...sheets: Datasheet[]): Codex => ({ ...base, units: { ...base.units, ...Object.fromEntries(sheets.map((s) => [s.id, s])) } });
const run = (u: ArmyUnit, sheet: Datasheet) => migrateUnit(u, codexOf(sheet));
const names = (u: ArmyUnit, g = 0) => u.groups[g].loadout.map((i) => i.name);

describe('migrateUnit: safe updates', () => {
  it('leaves a unit alone when its datasheet has not changed', () => {
    const u = newUnit(tank());
    const r = run(u, tank());
    expect(r.unit).toBe(u);
    expect(r.notes).toEqual([]);
  });

  it('adds new standard gear and drops removed standard gear', () => {
    const next = tank({ equipment: { Tank: [{ name: 'Lascannon', count: 1 }, { name: 'Heavy Bolter', count: 1 }] }, options: [] });
    const old = tank({ equipment: { Tank: [{ name: 'Autocannon', count: 1 }, { name: 'Heavy Bolter', count: 1 }] }, options: [] });
    const r = run(newUnit(old), next);
    expect(names(r.unit).sort()).toEqual(['Heavy Bolter', 'Lascannon']);
    expect(r.unit.review).toBeUndefined();
    expect(r.unit.sheetSnapshot).toEqual(next);
    expect(r.notes.length).toBeGreaterThan(0);
  });

  const withHull = tank({
    equipment: { Tank: [{ name: 'Autocannon', count: 1 }, { name: 'Heavy Bolter', count: 1 }] },
    options: [{ text: "This model may exchange it's 1 Heavy Bolter with: 1 option from the Hull Guns list" }],
  });

  it('moves a gun bought through a removed line into the slot the new gear opened (Sicaran 12.26.26)', () => {
    const u = addItem(newUnit(tank()), 0, 'Lascannon', { premium: 5 });
    const r = run(u, withHull);
    expect(r.unit.groups[0].loadout).toEqual([
      { name: 'Autocannon', count: 1 },
      { name: 'Lascannon', count: 1, replaces: 'Heavy Bolter' },
    ]);
    expect(r.unit.review).toBeUndefined();
  });

  it('does not mistake a hull gun for a sponson of the same name', () => {
    const sponsons = { text: 'Any model may take 1 of the following: 1 matched pair from the Light Sponsons list', costNote: '15' };
    const lists = { 'Hull Guns': ['Lascannon'], 'Light Sponsons': ['Lascannon'] };
    const old = tank({ options: [...tank().options, { ...sponsons, costNote: '10' }], lists });
    const next = { ...withHull, options: [...withHull.options, sponsons], lists };
    let u = addItem(newUnit(old), 0, 'Lascannon', { premium: 5 });
    u = addItem(u, 0, 'Lascannon', { premium: 10, paired: true });
    expect(run(u, next).unit.groups[0].loadout).toEqual([
      { name: 'Autocannon', count: 1 },
      { name: 'Lascannon', count: 1, replaces: 'Heavy Bolter' },
      { name: 'Lascannon', count: 2, premium: 15, paired: true },
    ]);
  });

  it('reads a line about the Sergeant as the Sergeant\'s only', () => {
    const line = { text: 'The Sergeant may choose to take 1 additional option from the Hull Guns list' };
    const two = (options: Datasheet['options']) => {
      const t = tank({ options });
      t.models.push({ ...t.models[0], name: 'Sergeant' });
      t.equipment.Sergeant = [{ name: 'Autocannon', count: 1 }];
      return t;
    };
    let u = addItem(newUnit(two([line])), 0, 'Lascannon');
    u = addItem(u, 1, 'Lascannon');
    expect(run(u, two([])).unit.review!.map((r) => r.profile)).toEqual(['Sergeant']);
  });

  it('does not double a gun that became standard', () => {
    const r = run(addItem(newUnit(tank()), 0, 'Heavy Bolter', { premium: 5 }), withHull);
    expect(r.unit.groups[0].loadout).toEqual([{ name: 'Autocannon', count: 1 }, { name: 'Heavy Bolter', count: 1 }]);
  });

  it('reprices an option premium, both ways', () => {
    const line = 'This model may take 1 option from the Hull Guns list';
    const up = run(addItem(newUnit(tank()), 0, 'Lascannon', { premium: 5 }), tank({ options: [{ text: line, costNote: '8' }] }));
    expect(up.unit.groups[0].loadout[1].premium).toBe(8);
    const free = run(addItem(newUnit(tank()), 0, 'Lascannon', { premium: 5 }), tank({ options: [{ text: line }] }));
    expect(free.unit.groups[0].loadout[1]).toEqual({ name: 'Lascannon', count: 1 });
    const priced = run(addItem(newUnit(tank({ options: [{ text: line }] })), 0, 'Lascannon'), tank());
    expect(priced.unit.groups[0].loadout[1].premium).toBe(5);
  });

  it('follows a renamed model type and a renamed upgrade id', () => {
    const up = { id: 'armor', name: 'Extra Armor', text: '', cost: 20, per: 'unit' as const };
    const next = tank({ upgrades: [{ ...up, id: 'extra-armor' }] });
    next.models[0].name = 'Heavy Tank';
    next.equipment = { 'Heavy Tank': next.equipment.Tank };
    const r = run(setUpgrade(newUnit(tank({ upgrades: [up] })), 'armor', 1), next);
    expect(r.unit.groups[0].profile).toBe('Heavy Tank');
    expect(r.unit.upgrades).toEqual([{ upgradeId: 'extra-armor', count: 1 }]);
    expect(r.unit.review).toBeUndefined();
  });
});

describe('migrateUnit: decisions', () => {
  const swapLine = { text: 'This model may exchange their 1 Autocannon with 1 option from the Turrets list' };

  it('asks about a pick whose option was removed, keeping it as built meanwhile', () => {
    const old = tank({ options: [swapLine] });
    const u = swapItem(newUnit(old), 0, 'Autocannon', 'Plasma Cannon');
    const next = tank({ options: [] });
    const r = run(u, next);
    expect(names(r.unit)).toEqual(['Plasma Cannon']);
    expect(r.unit.review).toHaveLength(1);
    const [rev] = r.unit.review!;
    expect(rev.choices.map((c) => c.action.do)).toEqual(['restore', 'keep']);
    const back = applyReview(r.unit, rev, rev.choices[0].action, codexOf(next));
    expect(back.groups[0].loadout).toEqual([{ name: 'Autocannon', count: 1 }]);
    expect(back.review).toBeUndefined();
    const kept = applyReview(r.unit, rev, rev.choices[1].action, codexOf(next));
    expect(names(kept)).toEqual(['Plasma Cannon']);
    expect(migrateUnit(kept, codexOf(next)).unit.review).toBeUndefined();
  });

  it('offers an extra when a new "take" line has the item (Sergeant claws 12.26.26)', () => {
    const old = tank({ options: [swapLine] });
    const next = tank({ options: [{ text: 'This model may take 1 additional option from the Turrets list' }] });
    const r = run(swapItem(newUnit(old), 0, 'Autocannon', 'Plasma Cannon'), next);
    const rev = r.unit.review![0];
    const extra = rev.choices.find((c) => c.action.do === 'extra')!;
    expect(names(applyReview(r.unit, rev, extra.action, codexOf(next)))).toEqual(['Autocannon', 'Plasma Cannon']);
  });

  it('asks about an item dropped from a list', () => {
    const u = addItem(newUnit(tank()), 0, 'Lascannon', { premium: 5 });
    const next = tank({ lists: { 'Hull Guns': ['Heavy Bolter'] } });
    const r = run(u, next);
    expect(r.unit.review![0].choices.map((c) => c.action.do)).toEqual(['remove', 'keep']);
  });

  it('leaves picks that never matched an option alone', () => {
    const u = addItem(newUnit(tank()), 0, 'Thunder Hammer');
    expect(run(u, tank({ options: [] })).unit.review).toBeUndefined();
  });

  it('asks when a model type is gone, and keeps the old sheet until answered', () => {
    const two = tank();
    two.models.push({ ...two.models[0], name: 'Scout Tank', min: 0 });
    const next = structuredClone(two);
    next.models = [
      { ...two.models[0], name: 'Light Tank' },
      { ...two.models[0], name: 'Siege Tank' },
    ];
    next.equipment = {};
    const codex = codexOf(next);
    const r = migrateUnit(newUnit(two), codex);
    expect(resolveSheet(r.unit, codex).missing).toBe(true);
    const rev = r.unit.review![0];
    const fixed = applyReview(r.unit, rev, rev.choices[1].action, codex);
    expect(fixed.groups[0].profile).toBe('Siege Tank');
    expect(resolveSheet(fixed, codex).missing).toBe(false);
    expect(fixed.review).toBeUndefined();
  });

  it('asks when the size limits move past the unit', () => {
    const next = tank();
    next.models[0].min = 2;
    const r = run(newUnit(tank()), next);
    const rev = r.unit.review![0];
    expect(applyReview(r.unit, rev, rev.choices[0].action, codexOf(next)).groups[0].count).toBe(2);
  });

  it('asks when a codex value changed under a GM change, and drops one that now matches', () => {
    const next = tank();
    next.models[0].w = 9;
    const r = run(setStatOverride(newUnit(tank()), 'Tank', 'w', 10), next);
    const rev = r.unit.review![0];
    expect(rev.text).toContain('10');
    const codexChoice = rev.choices.find((c) => c.action.do === 'codex')!;
    expect(applyReview(r.unit, rev, codexChoice.action, codexOf(next)).statOverrides).toEqual({});
    const same = run(setStatOverride(newUnit(tank()), 'Tank', 'w', 9), next);
    expect(same.unit.statOverrides).toEqual({});
    expect(same.unit.review).toBeUndefined();
  });

  it('asks about a hand-set points total when the model price changed', () => {
    const next = tank();
    next.models[0].pts = 120;
    const r = run({ ...newUnit(tank()), pointsOverride: 90 }, next);
    const rev = r.unit.review![0];
    const c = rev.choices.find((x) => x.action.do === 'codex')!;
    expect(applyReview(r.unit, rev, c.action, codexOf(next)).pointsOverride).toBeNull();
  });

  it('asks about an upgrade that is gone', () => {
    const up = { id: 'armor', name: 'Extra Armor', text: '', cost: 20, per: 'unit' as const };
    const r = run(setUpgrade(newUnit(tank({ upgrades: [up] })), 'armor', 1), tank());
    const rev = r.unit.review![0];
    expect(applyReview(r.unit, rev, rev.choices[0].action, codexOf(tank())).upgrades).toEqual([]);
  });

  it('keeps open questions across a later update and drops one the player fixed by hand', () => {
    const old = tank({ options: [swapLine] });
    const next = tank({ options: [] });
    const codex = codexOf(next);
    const r = migrateUnit(swapItem(newUnit(old), 0, 'Autocannon', 'Plasma Cannon'), codex);
    const later = tank({ options: [], os: 7 });
    expect(migrateUnit(r.unit, codexOf(later)).unit.review).toHaveLength(1);
    const army = { ...newArmy('A'), units: [r.unit] };
    const saved = replaceUnit(army, swapItem(r.unit, 0, 'Plasma Cannon', 'Autocannon'), codex);
    expect(saved.units[0].review).toBeUndefined();
  });
});

describe('migrateArmy', () => {
  it('asks about a dedicated transport the unit may no longer take', () => {
    const car = tank({ id: 'car', name: 'Car' });
    const old = tank({ dedicatedTransports: ['car'] });
    const next = tank({ dedicatedTransports: [] });
    const owner = newUnit(old);
    const army = { ...newArmy('A'), units: [owner, { ...newUnit(car), dedicatedTo: owner.uid }] };
    const codex = codexOf(next, car);
    const r = migrateArmy(army, codex);
    const t = r.army.units[1];
    const own = t.review![0].choices.find((c) => c.action.do === 'detach')!;
    expect(applyReview(t, t.review![0], own.action, codex).dedicatedTo).toBeNull();
  });

  it('reports what it did, per unit, and returns the same army when nothing changed', () => {
    const army = { ...newArmy('A'), units: [newUnit(tank())] };
    expect(migrateArmy(army, codexOf(tank())).army).toBe(army);
    const next = tank({ equipment: { Tank: [{ name: 'Lascannon', count: 1 }] } });
    const r = migrateArmy(army, codexOf(next));
    expect(r.report).toEqual([{ uid: army.units[0].uid, notes: expect.any(Array) }]);
    expect(r.army.updatedAt).toBe(army.updatedAt);
  });
});

describe('recheckUnit: units edited after 12.26.26, before armies updated themselves', () => {
  // The Sicaran as it stands since 12.26.26.
  const sheet: Datasheet = {
    ...structuredClone(base.units['sicaran-battle-tank']),
    equipment: {
      'Sicaran Battle Tank': ['Armored Hull', 'Heavy Bolter', 'Herakles Twin Autocannon'].map((name) => ({ name, count: 1 })),
    },
    options: [{ text: "This model may exchange it's 1 Heavy Bolter with: 1 option from the Heavy Weapons list" }],
  };
  const codex = codexOf(sheet);
  const fresh = newUnit(sheet);
  const without = (extra: ArmyUnit['groups'][0]['loadout'] = []): ArmyUnit => ({
    ...fresh,
    groups: [{ ...fresh.groups[0], loadout: [...fresh.groups[0].loadout.filter((i) => i.name !== 'Heavy Bolter'), ...extra] }],
  });

  it('adds missing standard gear, and moves a gun bought the old way into its slot', () => {
    expect(names(recheckUnit(without(), codex).unit)).toContain('Heavy Bolter');
    const r = recheckUnit(without([{ name: 'Lascannon', count: 1, premium: 5 }]), codex).unit;
    expect(r.groups[0].loadout.at(-1)).toEqual({ name: 'Lascannon', count: 1, replaces: 'Heavy Bolter' });
    expect(names(r)).not.toContain('Heavy Bolter');
  });

  it('asks about an extra hull gun when the standard one is still there', () => {
    const u = addItem(fresh, 0, 'Lascannon');
    const r = recheckUnit(u, codex).unit;
    expect(r.groups).toEqual(u.groups);
    expect(r.review![0].choices.map((c) => c.action.do)).toEqual(['swapFor', 'remove', 'keep']);
    const fixed = applyReview(r, r.review![0], r.review![0].choices[0].action, codex);
    expect(names(fixed)).toEqual(['Armored Hull', 'Herakles Twin Autocannon', 'Lascannon']);
  });

  it('leaves units built on the new rules alone', () => {
    expect(recheckUnit(fresh, codex)).toEqual({ unit: fresh, notes: [] });
    const swapped = swapItem(fresh, 0, 'Heavy Bolter', 'Lascannon');
    expect(recheckUnit(swapped, codex).unit).toBe(swapped);
  });
});
