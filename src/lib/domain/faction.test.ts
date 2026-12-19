import { describe, expect, it } from 'vitest';
import { factionFor } from './faction';

const armies = [{ id: 'a1', faction: 'orks' }];
const games = [{ id: 'g1', army: { faction: 'necrons' } }];
const ctx = { armies, games, codexFaction: 'astartes' };

describe('factionFor', () => {
  it('uses the army being edited in Muster', () => {
    expect(factionFor({ tab: 'muster', path: ['a1', 'unit', 'u1'] }, ctx)).toBe('orks');
  });
  it('uses the army of the game being played', () => {
    expect(factionFor({ tab: 'battle', path: ['g1'] }, ctx)).toBe('necrons');
  });
  it('uses the faction chosen in the Codex everywhere else', () => {
    expect(factionFor({ tab: 'codex', path: [] }, ctx)).toBe('astartes');
    expect(factionFor({ tab: 'muster', path: [] }, ctx)).toBe('astartes');
    expect(factionFor({ tab: 'battle', path: ['new'] }, ctx)).toBe('astartes');
    expect(factionFor({ tab: 'muster', path: ['gone'] }, ctx)).toBe('astartes');
  });
});
