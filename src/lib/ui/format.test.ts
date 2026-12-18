import { describe, expect, it } from 'vitest';
import { readNumber } from './format';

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
