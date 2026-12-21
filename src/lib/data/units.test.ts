import { describe, expect, it } from 'vitest';
import { FIXTURE_ROOT } from './fixture';
import { readDataDir } from './readFiles';
import { buildCodex } from './validate';
import { resolveWeapon } from './weapons';
import headerPts from './header-pts.json';

// Reference checks run on the live data (a broken weapon name should fail the build); the counts
// and header totals were conversion checks and run on the frozen copy so rules edits never fail CI.
const codex = buildCodex(readDataDir());
const units = Object.values(codex.units);
const frozen = Object.values(buildCodex(readDataDir(FIXTURE_ROOT)).units);

describe('Astartes datasheets', () => {
  it('converted all 36 sheets (frozen copy)', () => {
    expect(frozen).toHaveLength(36);
  });

  it('matches every sheet header points total at minimum size (frozen copy)', () => {
    const mismatches = frozen
      .map((u) => {
        const min = u.models.filter((m) => !m.variantOf).reduce((sum, m) => sum + m.min * m.pts, 0);
        return { id: u.id, min, header: (headerPts as Record<string, number>)[u.id] };
      })
      .filter((x) => x.min !== x.header);
    expect(mismatches).toEqual([]);
  });

  // Wargear and transport reference checks run for every faction in references.test.ts.

  it('names And They Shall Know No Fear as its own ability with its rule text', () => {
    const tac = codex.units['tactical-astartes'];
    const atsknf = tac.abilities.find((a) => a.name === 'And They Shall Know No Fear');
    expect(atsknf?.text).toMatch(/ADVANTAGE on all Rattled and Suppression tests/);
  });
});

describe('resolveWeapon', () => {
  it('fixes typos with aliases', () => {
    expect(resolveWeapon('Elmininator Warhammer', codex.weapons)?.weapon.name).toBe('Eliminator Warhammer');
    expect(resolveWeapon('Multi-Melta', codex.weapons)?.weapon.name).toBe('Multimelta');
  });

  it('recognises twin-linked names', () => {
    const r = resolveWeapon('Twin-Linked Heavy Bolter', codex.weapons);
    expect(r?.weapon.name).toBe('Heavy Bolter');
    expect(r?.twinLinked).toBe(true);
    expect(resolveWeapon('TL Lascannon', codex.weapons)?.twinLinked).toBe(true);
  });

  it('is case-insensitive and returns undefined for unknown names', () => {
    expect(resolveWeapon('boltgun', codex.weapons)?.weapon.name).toBe('Boltgun');
    expect(resolveWeapon('Banana Cannon', codex.weapons)).toBeUndefined();
  });
});

describe('GM answers (December 2026)', () => {
  it('prices the Close Combat Weapon (shared by every army) and the Omega Twin Plasma Cannon', () => {
    expect(resolveWeapon('Close Combat Weapon', codex.weapons)?.weapon.cost).toBe(0);
    const omega = resolveWeapon('Omega Twin Plasma Cannon', codex.weapons)?.weapon;
    expect(omega?.cost).toBe(45);
    expect(omega?.profiles[0]).toMatchObject({ range: '18”', attacks: '4', type: 'Heavy', ap: -5, s: '9', d: '1' });
    const core = JSON.parse(readDataDir()['data/core/weapons.json']) as { name: string }[];
    expect(core.map((w) => w.name)).toContain('Close Combat Weapon');
  });

  it('gives the Close Combat Weapon A 1 (GM correction)', () => {
    expect(resolveWeapon('Close Combat Weapon', codex.weapons)?.weapon.profiles[0].attacks).toBe('1');
  });

  it('attacks with every melee weapon, one of which gets the model A (GM)', () => {
    const titles = codex.rules.map((s) => s.title);
    expect(titles.indexOf('Melee Attacks')).toBe(titles.indexOf('Attack Sequence') + 1);
    const text = codex.rules.find((s) => s.title === 'Melee Attacks')!.body;
    expect(text).toMatch(/attacks with every melee weapon it is equipped with/);
    expect(text).toMatch(/Only one of those weapons receives the model's A bonus/);
    expect(text).toMatch(/its A plus the model's A; every other melee weapon makes attacks equal to its own A/);
    expect(text).toMatch(/makes 5 \+ 1 = 6 attacks/);
    expect(text).not.toMatch(/uses that weapon for the rest of the phase/);
    expect(text).toMatch(/Holdout weapon, that is its only melee weapon for the rest of the phase/);
    expect(text).toMatch(/Grenade, it can use only Grenades for the rest of the phase/);
  });

  it('limits Holdout and Grenade users to that weapon for the phase (GM)', () => {
    const holdout = codex.glossary.find((g) => g.id === 'holdout')!;
    expect(holdout.text).toMatch(/only melee weapon that model can use for the rest of that phase/);
    const grenade = codex.glossary.find((g) => g.id === 'grenade')!;
    expect(grenade.text).toMatch(/Charge, Shooting or Combat Phase/);
    expect(grenade.text).toMatch(/only Grenade weapons, and no other weapon type, for the rest of that phase/);
  });

  it('builds Unwieldy into every Grenade and keeps Unwieldy as its own rule (GM)', () => {
    const grenade = codex.glossary.find((g) => g.id === 'grenade')!;
    expect(grenade.text).toMatch(/Every Grenade is Unwieldy/);
    expect(codex.glossary.some((g) => g.id === 'unwieldy')).toBe(true);
    const grenades = codex.weapons.filter((w) => w.profiles.some((p) => p.type === 'Grenade'));
    expect(grenades.map((w) => w.name).sort()).toEqual(['Frag Grenades', 'Krak Grenades', 'Meltabomb']);
    for (const w of grenades) for (const p of w.profiles) expect(p.abilities.join()).not.toMatch(/Unwieldy/);
    expect(codex.rules.find((r) => r.title === 'Melee Attacks')!.body).toMatch(/Unwieldy weapons, which include every Grenade, can never receive the model's A/);
  });

  it('says a dedicated transport keeps its own role for force organisation (GM)', () => {
    const body = codex.rules.find((r) => r.title === 'Transports & Dedicated Transports')!.body;
    expect(body).toMatch(/a Rhino taken as a Dedicated Transport is a Battleline choice and a Razorback a Special choice/);
    expect(body).toMatch(/does not take the role of the unit that bought it/);
  });

  it('offers every dedicated transport a datasheet option names', () => {
    for (const id of ['castraferrum-dreadnought', 'contemptor-dreadnought', 'hellfire-dreadnought', 'ironclad-dreadnought']) {
      expect(codex.units[id].dedicatedTransports, id).toEqual(['drop-pod']);
      expect(codex.units[id].dedicatedTransportMaxModels, id).toBe(1);
    }
    expect(codex.units['infantry-neophytes'].dedicatedTransports).toEqual(['land-speeder-storm']);
  });

  it('defines the weapon rules the GM supplied', () => {
    const names = codex.glossary.map((g) => g.name);
    for (const n of ['Melta X', 'Precision', 'Ammo X', 'Psychic', 'Unwieldy', 'Advantage', 'Twin']) expect(names).toContain(n);
  });

  it('drops the AV column and the empty Librarian powers question', () => {
    expect(JSON.stringify(codex.units['astartes-bikers'])).not.toMatch(/\bAV\b/);
    expect(codex.units['astartes-librarian'].unclear ?? []).toEqual([]);
  });

  it('has no open questions for the GM once Splash is answered', () => {
    expect(codex.questions.match(/^\d+\.\s/gm) ?? []).toEqual([]);
  });

  it('defines Splash in the GM wording', () => {
    const splash = codex.glossary.find((g) => g.name === 'Splash');
    expect(splash?.kind).toBe('weapon-rule');
    expect(splash?.text).toBe(
      'Excess damage dealt to a model in a unit by a weapon with Splash is not lost, and instead spills over into other models in the unit.',
    );
  });

  it('writes out the attack sequence in the combat rules', () => {
    expect(codex.rules.some((r) => r.title === 'Attack Sequence')).toBe(true);
  });
});
