import { describe, expect, it } from 'vitest';
import { href, parseRoute } from './router';

describe('parseRoute', () => {
  it('defaults an empty hash to the codex home', () => {
    expect(parseRoute('')).toEqual({ tab: 'codex', path: [] });
  });

  it('splits a tab and its path segments', () => {
    expect(parseRoute('#/muster/army/abc')).toEqual({ tab: 'muster', path: ['army', 'abc'] });
  });

  it('falls back to the codex for an unknown tab', () => {
    expect(parseRoute('#/nonsense')).toEqual({ tab: 'codex', path: [] });
  });

  it('decodes encoded path segments', () => {
    expect(parseRoute('#/codex/rules/02-combat%2Fwound-chart')).toEqual({
      tab: 'codex',
      path: ['rules', '02-combat/wound-chart'],
    });
  });
});

describe('href', () => {
  it('builds a hash link for a tab and path', () => {
    expect(href('battle', 'g1')).toBe('#/battle/g1');
  });

  it('encodes segments that contain slashes', () => {
    expect(href('codex', 'rules', '02-combat/wound-chart')).toBe('#/codex/rules/02-combat%2Fwound-chart');
  });
});
