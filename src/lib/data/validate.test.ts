import { describe, expect, it } from 'vitest';
import { buildCodex, splitSections, validateCodex } from './validate';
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

const astartes = { id: 'astartes', name: 'Legiones Astartes' };
const ork = { id: 'orks', name: 'Orks' };
const choppa = { ...goodWeapon, id: 'choppa', name: 'Choppa' };
const ccw = { ...goodWeapon, id: 'close-combat-weapon', name: 'Close Combat Weapon', cost: 0 };

describe('faction codexes', () => {
  const raw = {
    'data/core/weapons.json': JSON.stringify([ccw]),
    'data/core/rules/01-core.md': '# Core\n\n## Turn\nGo.\n',
    'data/factions/astartes/faction.json': JSON.stringify(astartes),
    'data/factions/astartes/units/x.json': JSON.stringify(goodUnit),
    'data/factions/astartes/weapons.json': JSON.stringify([goodWeapon]),
    'data/factions/astartes/rules/10-astartes.md': '# Astartes\n\n## ATSKNF\nBrave.\n',
    'data/factions/orks/faction.json': JSON.stringify(ork),
    'data/factions/orks/weapons.json': JSON.stringify([choppa]),
    'data/factions/_template/faction.json': JSON.stringify({ id: 'template', name: 'Template' }),
  };

  it('builds one codex per faction from core plus that faction', () => {
    const a = buildCodex(raw, 'astartes');
    expect(a.faction).toEqual(astartes);
    expect(a.weapons.map((w) => w.name).sort()).toEqual(['Boltgun', 'Close Combat Weapon']);
    expect(Object.keys(a.units)).toEqual(['x']);
    expect(a.rules.map((r) => r.title)).toEqual(['Turn', 'ATSKNF']);
    const o = buildCodex(raw, 'orks');
    expect(o.weapons.map((w) => w.name).sort()).toEqual(['Choppa', 'Close Combat Weapon']);
    expect(o.units).toEqual({});
  });

  it('lists the factions, ignoring folders that start with _', () => {
    expect(buildCodex(raw, 'astartes').factions.map((f) => f.id)).toEqual(['astartes', 'orks']);
    expect(validateCodex(raw).errors).toEqual([]);
  });

  it('reports a faction folder without faction.json, and a misplaced file, by path', () => {
    const { errors } = validateCodex({
      'data/factions/necrons/weapons.json': '[]',
      'data/factions/astartes/faction.json': JSON.stringify(astartes),
      'data/factions/astartes/unit/x.json': JSON.stringify(goodUnit),
    });
    expect(errors).toContain('data/factions/necrons/faction.json: missing (every faction folder needs one)');
    expect(errors.some((e) => e.startsWith('data/factions/astartes/unit/x.json: not a recognised data file'))).toBe(true);
  });

  it('reports a faction.json whose id does not match its folder', () => {
    const { errors } = validateCodex({ 'data/factions/orks/faction.json': JSON.stringify({ id: 'ork', name: 'Orks' }) });
    expect(errors[0]).toMatch(/^data\/factions\/orks\/faction\.json: id: /);
  });
});

/** A minimal Astartes faction folder around the files under test. */
const inAstartes = (files: Record<string, string>) => ({
  'data/factions/astartes/faction.json': JSON.stringify(astartes),
  ...files,
});

describe('validateCodex', () => {
  it('accepts a well-formed unit and weapon list', () => {
    const { errors } = validateCodex({
      'data/factions/astartes/faction.json': JSON.stringify(astartes),
      'data/factions/astartes/units/x.json': JSON.stringify(goodUnit),
      'data/factions/astartes/weapons.json': JSON.stringify([goodWeapon]),
    });
    expect(errors).toEqual([]);
  });

  it('names the file and field when a unit is missing its role', () => {
    const { role: _role, ...noRole } = goodUnit;
    const { errors } = validateCodex(inAstartes({ 'data/factions/astartes/units/x.json': JSON.stringify(noRole) }));
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatch(/^data\/factions\/astartes\/units\/x\.json: role: /);
  });

  it('names the array index and field for a bad weapon value', () => {
    const bad = { ...goodWeapon, profiles: [{ ...goodWeapon.profiles[0], hit: 'abc' }] };
    const { errors } = validateCodex(inAstartes({ 'data/factions/astartes/weapons.json': JSON.stringify([bad]) }));
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatch(/^data\/factions\/astartes\/weapons\.json: \[0\]\.profiles\[0\]\.hit: /);
  });

  it('reports a misspelt key instead of ignoring it', () => {
    const { errors } = validateCodex(inAstartes({ 'data/factions/astartes/units/x.json': JSON.stringify({ ...goodUnit, rol: 'BTL' }) }));
    expect(errors.join('\n')).toMatch(/data\/factions\/astartes\/units\/x\.json: .*rol/);
  });

  it('reports broken JSON with the file name', () => {
    const { errors } = validateCodex(inAstartes({ 'data/factions/astartes/weapons.json': '[{"id": "a",}' }));
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatch(/^data\/factions\/astartes\/weapons\.json: invalid JSON/);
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
