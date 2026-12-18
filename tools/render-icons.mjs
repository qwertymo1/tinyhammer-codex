// Renders public/icons/sigil.svg to the PNG app icons. Run: node tools/render-icons.mjs
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const dir = resolve(import.meta.dirname, '../public/icons');
const svg = readFileSync(resolve(dir, 'sigil.svg'), 'utf8');

const browser = await chromium.launch();
const page = await browser.newPage();
// maskable: the sigil sits inside the 80% safe zone on a full-bleed iron field
const jobs = [
  { file: 'icon-192.png', size: 192, inset: 0 },
  { file: 'icon-512.png', size: 512, inset: 0 },
  { file: 'icon-maskable-512.png', size: 512, inset: 0.12 },
  { file: 'apple-touch-icon.png', size: 180, inset: 0 },
];
for (const { file, size, inset } of jobs) {
  await page.setViewportSize({ width: size, height: size });
  const pad = Math.round(size * inset);
  await page.setContent(
    `<body style="margin:0;background:#110e0c"><div style="padding:${pad}px;width:${size}px;height:${size}px;box-sizing:border-box">` +
      svg.replace('<svg ', '<svg width="100%" height="100%" ') +
      '</div></body>',
  );
  await page.screenshot({ path: resolve(dir, file), omitBackground: false });
  console.log('wrote', file);
}
await browser.close();
