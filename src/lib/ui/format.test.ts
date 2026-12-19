import { describe, expect, it } from 'vitest';
import { readNumber, twinAttacks } from './format';

describe('readNumber', () => {
  it('reads whole numbers typed into a field', () => {
    expect(readNumber('4')).toBe(4);
    expect(readNumber(' 12 ')).toBe(12);
    expect(readNumber('2.6')).toBe(3);
  });

  it('ignores empty, non-numeric and out-of-range input', () => {
    expect(readNumber('')).toBeNull();
    expect(readNumber('abc')).toBeNull();
    expect(readNumber('1e400')).toBeNull();
    expect(readNumber('1e12')).toBeNull();
  });
});

describe('twinAttacks', () => {
  it('doubles the attacks of a Twin weapon, keeping dice and advantage marks', () => {
    expect(twinAttacks('1')).toBe('2');
    expect(twinAttacks('3*')).toBe('6*');
    expect(twinAttacks('D6')).toBe('2D6');
    expect(twinAttacks('2D3')).toBe('4D3');
    expect(twinAttacks('Special')).toBe('Special ×2');
  });
});
