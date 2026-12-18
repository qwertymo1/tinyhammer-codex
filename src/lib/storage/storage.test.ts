import { describe, expect, it } from 'vitest';
import { readDataDir } from '../data/readFiles';
import { buildCodex } from '../data/validate';
import { addUnit, newArmy } from '../domain/army';
import { persisted, STORAGE_ERROR } from './persist.svelte';
import { exportArmy, importArmy } from './share';
import { parseArmies } from './schemas';

const codex = buildCodex(readDataDir());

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

const isNumber = (raw: unknown) => (typeof raw === 'number' ? raw : null);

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
    expect(s.getItem('k.corrupt')).toBe('"not a number"');
  });
});
