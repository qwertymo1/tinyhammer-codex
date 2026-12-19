import { describe, expect, it } from 'vitest';
import { readDataDir } from '../data/readFiles';
import { FIXTURE_ROOT } from '../data/fixture';
import { buildCodex } from '../data/validate';
import { addUnit, newArmy, swapItem } from '../domain/army';
import { unitPoints } from '../domain/points';
import { persisted, safeStorage, STORAGE_ERROR } from './persist.svelte';
import { exportArmy, importArmy } from './share';
import { parseArmies, readArmies, readGames } from './schemas';

const codex = buildCodex(readDataDir(FIXTURE_ROOT));

class MemoryStorage {
  data = new Map<string, string>();
  getItem(k: string) {
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.data.set(k, v);
  }
  removeItem(k: string) {
    this.data.delete(k);
  }
}

const isNumber = (raw: unknown) => (typeof raw === 'number' ? { value: raw } : null);

describe('share codes', () => {
  const army = (() => {
    let a = addUnit(newArmy('Ultra'), codex.units['tactical-astartes']);
    a = addUnit(a, codex.units['rhino-apc']);
    a.units[1] = { ...a.units[1], dedicatedTo: a.units[0].uid };
    return a;
  })();

  it('round-trips an army with fresh ids and remapped transports', () => {
    const code = exportArmy(army);
    expect(code.startsWith('THC1:')).toBe(true);
    const r = importArmy(code);
    if (!r.ok) throw new Error(r.error);
    expect(r.army.id).not.toBe(army.id);
    expect(r.army.units[0].uid).not.toBe(army.units[0].uid);
    expect(r.army.units[1].dedicatedTo).toBe(r.army.units[0].uid);
    expect(r.army.name).toBe('Ultra');
    expect(r.army.units.map((u) => u.groups)).toEqual(army.units.map((u) => u.groups));
  });

  it('keeps x2 picks and their original item, so the imported army costs the same', () => {
    const a = addUnit(newArmy('Captain'), codex.units['astartes-captain']);
    a.units[0] = swapItem(a.units[0], 0, 'Boltgun', 'Power Sword', { doubled: true });
    const r = importArmy(exportArmy(a));
    if (!r.ok) throw new Error(r.error);
    expect(r.army.units[0].groups[0].loadout).toEqual(a.units[0].groups[0].loadout);
    expect(r.army.units[0].groups[0].loadout.find((i) => i.name === 'Power Sword')).toMatchObject({ doubled: 1, replaces: 'Boltgun' });
    expect(unitPoints(r.army.units[0], codex).total).toBe(unitPoints(a.units[0], codex).total);
  });

  it('accepts raw JSON too', () => {
    expect(importArmy(JSON.stringify(army)).ok).toBe(true);
  });

  it('rejects a broken code with a plain message', () => {
    expect(importArmy('THC1:garbage')).toEqual({ ok: false, error: 'That code is not a valid army.' });
  });

  it('still loads saved armies whose sheet snapshots come from an older or newer data format', () => {
    const old = structuredClone(army) as unknown as { units: { sheetSnapshot: Record<string, unknown> }[] };
    old.units[0].sheetSnapshot.futureField = 'x';
    delete old.units[0].sheetSnapshot.options;
    expect(parseArmies([old])).not.toBeNull();
  });

  it('rejects JSON that is not an army', () => {
    const { units: _u, ...noUnits } = army;
    expect(importArmy(JSON.stringify(noUnits)).ok).toBe(false);
  });
});

describe('persisted', () => {
  it('reads the stored value and writes on assignment', () => {
    const s = new MemoryStorage();
    s.setItem('k', '5');
    const p = persisted('k', 0, isNumber, s);
    expect(p.value).toBe(5);
    p.value = 7;
    expect(s.getItem('k')).toBe('7');
    expect(p.error).toBeNull();
  });

  it('keeps working in memory when writes fail', () => {
    const s = new MemoryStorage();
    s.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    const p = persisted('k', 0, isNumber, s);
    p.value = 3;
    expect(p.value).toBe(3);
    expect(p.error).toBe(STORAGE_ERROR);
  });

  it('starts from the initial value when reads fail or storage is missing', () => {
    const s = new MemoryStorage();
    s.getItem = () => {
      throw new Error('SecurityError');
    };
    expect(persisted('k', 1, isNumber, s).value).toBe(1);
    const none = persisted('k', 2, isNumber, undefined);
    expect(none.value).toBe(2);
    expect(none.error).toBe(STORAGE_ERROR);
  });

  it('sets aside data it cannot read instead of losing it', () => {
    const s = new MemoryStorage();
    s.setItem('k', '"not a number"');
    const p = persisted('k', 0, isNumber, s);
    expect(p.value).toBe(0);
    expect(JSON.parse(s.getItem('k.corrupt')!).map((e: { item: unknown }) => e.item)).toEqual(['not a number']);
    expect(p.notice).toBe('Saved data could not be read and was set aside.');
  });

  it('adds to the set-aside data instead of overwriting it', () => {
    const s = new MemoryStorage();
    s.setItem('k', '"first"');
    persisted('k', 0, isNumber, s);
    s.setItem('k', '"second"');
    persisted('k', 0, isNumber, s);
    expect(JSON.parse(s.getItem('k.corrupt')!).map((e: { item: unknown }) => e.item)).toEqual(['first', 'second']);
  });

  it('keeps the readable armies when one saved army cannot be read', () => {
    const s = new MemoryStorage();
    const good = addUnit(newArmy('Good'), codex.units['tactical-astartes']);
    s.setItem('thc.armies', JSON.stringify([good, { schema: 2, name: 'From the future' }]));
    const p = persisted('thc.armies', [], readArmies, s);
    expect(p.value.map((a) => a.name)).toEqual(['Good']);
    expect(p.notice).toBe('1 saved army could not be read and was set aside.');
    expect(JSON.parse(s.getItem('thc.armies.corrupt')!)[0].item.name).toBe('From the future');
  });

  it('keeps the readable games when one saved game cannot be read', () => {
    expect(readGames([{ phase: 'nonsense' }])).toEqual({
      value: [],
      rejected: [{ phase: 'nonsense' }],
      note: '1 saved game could not be read and was set aside.',
    });
    expect(readGames('not a list')).toBeNull();
  });

  it('treats a browser that blocks storage like missing storage', () => {
    const desc = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('SecurityError');
      },
    });
    try {
      expect(safeStorage()).toBeUndefined();
      expect(persisted('k', 1, isNumber).error).toBe(STORAGE_ERROR);
    } finally {
      if (desc) Object.defineProperty(globalThis, 'localStorage', desc);
      else delete (globalThis as { localStorage?: unknown }).localStorage;
    }
  });
});

describe('armies from before faction codexes', () => {
  const old = () => {
    const { faction: _f, ...a } = addUnit(newArmy('Old'), codex.units['tactical-astartes']) as ReturnType<typeof newArmy> & { faction?: string };
    return a;
  };

  it('load as Astartes from storage, games and share codes', () => {
    expect(readArmies([old()])!.value[0].faction).toBe('astartes');
    const r = importArmy(JSON.stringify(old()));
    expect(r.ok && r.army.faction).toBe('astartes');
  });

  it('new armies remember their faction', () => {
    expect(newArmy('Waaagh', 'orks').faction).toBe('orks');
    expect(newArmy('Default').faction).toBe('astartes');
  });
});

describe('x2 picks', () => {
  it('survive saving and loading', () => {
    const a = addUnit(newArmy('X2'), codex.units['astartes-captain']);
    const u = a.units[0];
    a.units[0] = { ...u, groups: [{ ...u.groups[0], loadout: [{ name: 'Power Sword', count: 1, doubled: 1, replaces: 'Boltgun' }, { name: 'Havoc Launcher', count: 1, premium: 15 }] }] };
    const back = readArmies(JSON.parse(JSON.stringify([a])))!;
    expect(back.rejected ?? []).toEqual([]);
    expect(back.value[0].units[0].groups[0].loadout[0].doubled).toBe(1);
    expect(back.value[0].units[0].groups[0].loadout[1].premium).toBe(15);
  });
});
