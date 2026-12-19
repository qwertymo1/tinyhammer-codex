/**
 * Pixel art drawn as character grids: each character is one pixel, looked up in a palette;
 * `.` is transparent. Rendered to SVG with one <rect> per horizontal run of a colour, drawn with
 * crisp edges so it stays sharp at any size.
 */
export type Palette = Record<string, string>;

export function pixelSvg(grid: string[], palette: Palette, scale = 1): string {
  const w = grid[0]?.length ?? 0;
  const h = grid.length;
  const rects: string[] = [];
  grid.forEach((row, y) => {
    if (row.length !== w)
      throw new Error(`row ${y + 1} is ${row.length} wide, expected ${w}`);
    let x = 0;
    while (x < w) {
      const ch = row[x];
      let end = x + 1;
      while (end < w && row[end] === ch) end++;
      if (ch !== ".") {
        const fill = palette[ch];
        if (!fill)
          throw new Error(`row ${y + 1}, col ${x + 1}: no colour for "${ch}"`);
        rects.push(
          `<rect x="${x}" y="${y}" width="${end - x}" height="1" fill="${fill}"/>`,
        );
      }
      x = end;
    }
  });
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w * scale}" height="${h * scale}" ` +
    `viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${rects.join("")}</svg>`
  );
}

/** The same image as a data URI for CSS backgrounds and border-image. */
export function pixelDataUri(
  grid: string[],
  palette: Palette,
  scale = 1,
): string {
  const svg = pixelSvg(grid, palette, scale).replace(/"/g, "'");
  return (
    "data:image/svg+xml," +
    encodeURIComponent(svg)
      .replace(/%20/g, " ")
      .replace(/%3D/g, "=")
      .replace(/%3A/g, ":")
      .replace(/%2F/g, "/")
      .replace(/%27/g, "'")
  );
}
