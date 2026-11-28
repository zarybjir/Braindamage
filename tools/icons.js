// Vyrenderuje PNG ikony z icons/icon.svg (Playwright s Chromiem): node tools/icons.js
// Web: motiv leží v bezpečné zóně (střední 80 %), takže stejný obrázek slouží i jako maskable.
// Android: klasické ikony mipmap-*/ic_launcher.png a popředí adaptivní ikony
// drawable-nodpi/ic_launcher_img.png (bez pozadí, zmenšené, aby se vešlo do kulaté masky).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'icons');
const res = path.join(root, 'app', 'src', 'main', 'res');
const svg = fs.readFileSync(path.join(dir, 'icon.svg'), 'utf8');
const fg = svg.replace(/<rect width="512" height="512"[^>]*\/>/, ''); // bez pozadí

// [soubor, velikost, svg, zmenšení motivu]
const out = [
  [path.join(dir, 'icon-192.png'), 192, svg, 1],
  [path.join(dir, 'icon-512.png'), 512, svg, 1],
  [path.join(dir, 'apple-touch-icon.png'), 180, svg, 1],
  [path.join(dir, 'favicon-32.png'), 32, svg, 1],
  ...Object.entries({ mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 })
    .map(([d, s]) => [path.join(res, `mipmap-${d}`, 'ic_launcher.png'), s, svg, 1]),
  [path.join(res, 'drawable-nodpi', 'ic_launcher_img.png'), 432, fg, 0.8],
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [file, s, src, k] of out) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await page.setViewportSize({ width: s, height: s });
  const w = Math.round(s * k), m = Math.round((s - w) / 2);
  await page.setContent(`<style>*{margin:0}html,body{background:transparent}svg{display:block;width:${w}px;height:${w}px;margin:${m}px}</style>${src}`);
  await page.screenshot({ path: file, omitBackground: true });
  console.log(path.relative(root, file));
}
await browser.close();
