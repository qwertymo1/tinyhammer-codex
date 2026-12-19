import { describe, expect, it } from 'vitest';
import { iconGrid, maskableIconGrid } from './icon';

describe('app icon: cog and skull emblem', () => {
  it('fills a 32 × 32 square edge to edge (no transparent pixels)', () => {
    const g = iconGrid();
    expect(g).toHaveLength(32);
    expect(g.every((r) => r.length === 32 && !r.includes('.'))).toBe(true);
  });

  it('has a bone skull with dark eye sockets at the centre, inside a gold cog', () => {
    const g = iconGrid();
    const centre = g.slice(12, 20).map((r) => r.slice(12, 20)).join('');
    expect(centre).toMatch(/b/);
    expect(centre).toMatch(/0/);
    // Gold cog face on the ring around the hub, left and right of centre.
    expect('gG').toContain(g[16][6]);
    expect('gG').toContain(g[16][25]);
  });

  it('keeps the whole emblem inside the safe circle of the maskable icon', () => {
    const g = maskableIconGrid();
    const n = g.length;
    const bg = g[0][0];
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++)
        if (Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) > n * 0.4) expect(g[y][x], `${x},${y}`).toBe(bg);
  });
});
