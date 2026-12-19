// Renders the app icons from src/lib/art/icon.ts: the PNGs (via headless Chromium) and the SVG
// favicon. Run with `npm run icons` after changing the icon art.
import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { iconGrid, maskableIconGrid } = await vite.ssrLoadModule('/src/lib/art/icon.ts');
const { pixelSvg } = await vite.ssrLoadModule('/src/lib/art/pixel.ts');
const { ART } = await vite.ssrLoadModule('/src/lib/art/palette.ts');
await vite.close();

const svg = (grid) => pixelSvg(grid, ART, 1);
writeFileSync('public/icons/sigil.svg', svg(iconGrid()) + '\n');

const browser = await chromium.launch();
const page = await browser.newPage();
async function png(grid, size, file) {
  await page.setViewportSize({ width: size, height: size });
  const img = svg(grid).replace(/width="\d+" height="\d+"/, `width="${size}" height="${size}"`);
  await page.setContent(`<html><body style="margin:0">${img}</body></html>`);
  await page.locator('svg').screenshot({ path: file, omitBackground: true });
}
await png(iconGrid(), 512, 'public/icons/icon-512.png');
await png(iconGrid(), 192, 'public/icons/icon-192.png');
await png(iconGrid(), 192, 'public/icons/apple-touch-icon.png');
await png(maskableIconGrid(), 512, 'public/icons/icon-maskable-512.png');
await browser.close();
console.log('icons written');
