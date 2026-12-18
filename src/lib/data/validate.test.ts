import { describe, expect, it } from 'vitest';
import { splitSections, validateCodex } from './validate';
import { readDataDir } from './readFiles';

const goodUnit = {
  id: 'x',
  name: 'X',
  role: 'BTL',
  os: 1,
  models: [
    { name: 'X', min: 1, max: 1, pts: 10, m: 4, adv: 2, sr: 4, cr: 4, sv: 3, a: 1, s: 5, t: 4, w: 2, ld: 6, cmd: 6, int: 6 },
  ],
  composition: '1 X',
  equipment: { X: [{ name: 'Boltgun', count: 1 }] },
  options: [],
  upgrades: [],
  abilities: [],
  keywords: ['Infantry'],
  factionKeywords: ['Astartes'],
  lists: {},
};

const goodWeapon = {
  id: 'boltgun',
  name: 'Boltgun',
  cost: 3,
  tlCost: 4,
  profiles: [
    { name: 'Boltgun', range: '12”', attacks: '2', type: 'Rifle', hit: 0, ap: -1, s: '5', d: '1', abilities: ['Assault'] },
  ],
};

describe('validateCodex', () => {
  it('accepts a well-formed unit and weapon list', () => {
    const { errors } = validateCodex({
      'data/units/x.json': JSON.stringify(goodUnit),
      'data/weapons.json': JSON.stringify([goodWeapon]),
    });
    expect(errors).toEqual([]);
  });

  it('names the file and field when a unit is missing its role', () => {
    const { role: _role, ...noRole } = goodUnit;
    const { errors } = validateCodex({ 'data/units/x.json': JSON.stringify(noRole) });
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatch(/^data\/units\/x\.json: role: /);
  });

  it('names the array index and field for a bad weapon value', () => {
    const bad = { ...goodWeapon, profiles: [{ ...goodWeapon.profiles[0], hit: 'abc' }] };
    const { errors } = validateCodex({ 'data/weapons.json': JSON.stringify([bad]) });
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatch(/^data\/weapons\.json: \[0\]\.profiles\[0\]\.hit: /);
  });

  it('reports a misspelt key instead of ignoring it', () => {
    const { errors } = validateCodex({ 'data/units/x.json': JSON.stringify({ ...goodUnit, rol: 'BTL' }) });
    expect(errors.join('\n')).toMatch(/data\/units\/x\.json: .*rol/);
  });

  it('reports broken JSON with the file name', () => {
    const { errors } = validateCodex({ 'data/weapons.json': '[{"id": "a",}' });
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatch(/^data\/weapons\.json: invalid JSON/);
  });

  it('reports a data file it does not recognise', () => {
    const { errors } = validateCodex({ 'data/mystery.json': '{}' });
    expect(errors[0]).toMatch(/^data\/mystery\.json: /);
  });

  it('accepts every real data file in the repo', () => {
    expect(validateCodex(readDataDir()).errors).toEqual([]);
  });
});

describe('splitSections', () => {
  it('makes one section per level-2 heading under the chapter title', () => {
    const sections = splitSections('data/rules/02-combat.md', '# Combat\n## Obscuring\ntext\n## Wound Chart\nmore');
    expect(sections.map((s) => s.title)).toEqual(['Obscuring', 'Wound Chart']);
    expect(sections.map((s) => s.chapter)).toEqual(['Combat', 'Combat']);
    expect(sections.map((s) => s.id)).toEqual(['02-combat/obscuring', '02-combat/wound-chart']);
    expect(sections[0].body.trim()).toBe('text');
  });

  it('keeps text before the first heading as an intro section', () => {
    const sections = splitSections('data/rules/01-turn.md', '# The Game Turn\nIntro text\n## Priority\nroll');
    expect(sections[0]).toMatchObject({ id: '01-turn/intro', title: 'The Game Turn' });
    expect(sections[0].body.trim()).toBe('Intro text');
  });
});
