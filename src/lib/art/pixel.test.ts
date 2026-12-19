import { describe, expect, it } from "vitest";
import { pixelDataUri, pixelSvg } from "./pixel";

const pal = { a: "#111111", b: "#ffffff" };

describe("pixelSvg", () => {
  it("merges a horizontal run of one colour into a single rect", () => {
    const svg = pixelSvg(["aaab"], pal);
    expect(svg.match(/<rect/g)).toHaveLength(2);
    expect(svg).toContain(
      '<rect x="0" y="0" width="3" height="1" fill="#111111"/>',
    );
    expect(svg).toContain(
      '<rect x="3" y="0" width="1" height="1" fill="#ffffff"/>',
    );
  });

  it("emits nothing for transparent cells and sizes the image by scale", () => {
    const svg = pixelSvg([".a.", "..."], pal, 4);
    expect(svg.match(/<rect/g)).toHaveLength(1);
    expect(svg).toContain('width="12" height="8"');
    expect(svg).toContain('viewBox="0 0 3 2"');
    expect(svg).toContain('shape-rendering="crispEdges"');
  });

  it("names the row and column of a colour missing from the palette", () => {
    expect(() => pixelSvg(["aa", "aZ"], pal)).toThrow(
      'row 2, col 2: no colour for "Z"',
    );
  });

  it("rejects ragged grids", () => {
    expect(() => pixelSvg(["aa", "a"], pal)).toThrow(
      "row 2 is 1 wide, expected 2",
    );
  });
});

describe("pixelDataUri", () => {
  it("is a url-encoded svg data URI usable in CSS", () => {
    const uri = pixelDataUri(["ab"], pal);
    expect(uri.startsWith("data:image/svg+xml,")).toBe(true);
    expect(uri).not.toContain("#");
    expect(uri).not.toContain('"');
  });
});

describe("Grid", () => {
  it("composes shapes and sprites into rows, leaving transparent sprite cells alone", async () => {
    const { Grid, inArch } = await import("./grid");
    const g = new Grid(4, 2, "a");
    g.rect(0, 1, 2, 1, "b");
    g.blit([".b", "aa"], 2, 0);
    expect(g.rows()).toEqual(["aaab", "bbaa"]);
    expect(inArch(5, 9, 5, 5, 3, 4)).toBe(true);
    expect(inArch(5, 0, 5, 5, 3, 4)).toBe(false);
  });
});
