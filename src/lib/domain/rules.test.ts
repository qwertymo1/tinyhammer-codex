import { describe, expect, it } from 'vitest';
import { readDataDir } from '../data/readFiles';
import { FIXTURE_ROOT } from '../data/fixture';
import { buildCodex } from '../data/validate';
import { findGlossary, scoreButton, woundTarget } from './rules';

const codex = buildCodex(readDataDir(FIXTURE_ROOT));
const chart = codex.woundChart;
const btn = (id: string) => codex.missions['dawn-of-war'].scoring.find((b) => b.id === id)!;

describe('woundTarget', () => {
  it('reads the v2 chart for ordinary values', () => {
    expect(woundTarget(chart, 5, 4)).toBe(5);
    expect(woundTarget(chart, 14, 20)).toBe(10);
  });

  it('returns null where strength is too low to wound', () => {
    expect(woundTarget(chart, 1, 8)).toBeNull();
  });

  it('floors very high strength at 2', () => {
    expect(woundTarget(chart, 20, 1)).toBe(2);
    expect(woundTarget(chart, 8, 3)).toBe(2);
  });

  it('clamps values outside 1-20', () => {
    expect(woundTarget(chart, 25, 4)).toBe(woundTarget(chart, 20, 4));
    expect(woundTarget(chart, 0, 1)).toBe(woundTarget(chart, 1, 1));
  });
});

describe('findGlossary', () => {
  const g = codex.glossary;
  const id = (t: string) => findGlossary(t, g)?.id;

  it('matches abilities that carry numbers', () => {
    expect(id('Sustained 8+')).toBe('sustained');
    expect(id('Anti-Large 2')).toBe('anti');
    expect(id('Feel No Pain 5+')).toBe('feel-no-pain');
  });

  it('ignores parenthesised qualifiers', () => {
    expect(id('Lethal (Small) 6+')).toBe('lethal');
    expect(id('Devastating (SV>6+, 6+)')).toBe('devastating');
  });

  it('prefers the longest matching name', () => {
    expect(id('Large Blast 1D3')).toBe('large-blast');
    expect(id('Blast')).toBe('blast');
    expect(id('Extremely Volatile')).toBe('extremely-volatile');
  });

  it('accepts both twin-linked spellings', () => {
    expect(id('Twin Linked')).toBe('twin-linked');
    expect(id('Twin-Linked')).toBe('twin-linked');
  });

  it('returns undefined for an unknown ability', () => {
    expect(findGlossary('Gibberish', g)).toBeUndefined();
  });
});

describe('scoreButton', () => {
  it('scores the Relic as turn minus one, zero on turn 1', () => {
    expect(scoreButton(btn('relic'), 1)).toBe(0);
    expect(scoreButton(btn('relic'), 4)).toBe(3);
  });

  it('uses the rolled value for dice objectives, zero on turn 1 where the mission says so', () => {
    expect(scoreButton(btn('critical-location'), 1, 5)).toBe(0);
    expect(scoreButton(btn('critical-location'), 2, 5)).toBe(5);
  });

  it('scores fixed objectives at their value', () => {
    expect(scoreButton(btn('strategic-point'), 1)).toBe(1);
  });
});
