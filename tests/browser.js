// Test v prohlížeči (Playwright s Chromiem): node tests/browser.js
// Spustí vlastní statický server, odehraje kolo, přepne jazyk, hlídá chyby v konzoli, pořídí snímky.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { solve } from '../js/solver.js';

const { chromium, devices } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'tests', 'out');
fs.mkdirSync(outDir, { recursive: true });

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.txt': 'text/plain' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  const f = p.endsWith('/') ? path.join(p, 'index.html') : p;
  if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`;

let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('CHYBA:', m); } else console.log('ok:', m); };

const browser = await chromium.launch();
const ctx = await browser.newContext({ ...devices['iPhone 13'], locale: 'cs-CZ' });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

await page.goto(url);
ok(await page.textContent('[data-level="easy"]') === 'Lehká', 'menu česky podle jazyka prohlížeče');
await page.screenshot({ path: path.join(outDir, 'menu.png') });

// odehraje kolo: přečte zadání, vyřeší ho řešičem a naklikne kroky
async function play(level) {
  await page.click(`[data-level="${level}"]`);
  await page.waitForSelector('#tiles .tile');
  const target = +(await page.textContent('#target'));
  const nums = (await page.$$eval('#tiles .tile', (bs) => bs.map((b) => +b.textContent)));
  const ops = await page.$$eval('#ops button:not(:disabled)', (bs) => bs.map((b) => b.dataset.op).join(''));
  const steps = solve(nums, target, ops);
  ok(steps, `${level}: zadání ${nums} → ${target} má řešení`);
  for (const s of steps) {
    const vals = await page.$$eval('#tiles .tile', (bs) => bs.map((b) => [+b.textContent, b.classList.contains('sel')]));
    const ia = vals.findIndex(([v]) => v === s.a);
    const ib = vals.findIndex(([v], i) => v === s.b && i !== ia);
    if (!vals[ia][1]) await page.click(`#tiles .tile >> nth=${ia}`);
    await page.click(`#ops [data-op="${s.op}"]`);
    await page.click(`#tiles .tile >> nth=${ib}`);
  }
  await page.waitForSelector('#result:not([hidden])');
  return page.textContent('#resText');
}

const res = await play('easy');
ok(/^Vyřešeno za \d:\d\d$/.test(res), `výsledek kola: ${res}`);
await page.screenshot({ path: path.join(outDir, 'result.png') });
await page.click('#next');
await page.waitForSelector('#tiles .tile');
await page.screenshot({ path: path.join(outDir, 'play.png') });

// nepovolený tah: menší − větší
{
  const vals = await page.$$eval('#tiles .tile', (bs) => bs.map((b) => +b.textContent));
  const lo = vals.indexOf(Math.min(...vals)), hi = vals.indexOf(Math.max(...vals));
  if (vals[lo] !== vals[hi]) {
    await page.click(`#tiles .tile >> nth=${lo}`);
    await page.click('#ops [data-op="-"]');
    await page.click(`#tiles .tile >> nth=${hi}`);
    ok(await page.textContent('#msg') === 'Výsledek musí být kladný', 'záporný výsledek se odmítne s hlášením');
    ok((await page.$$('#tiles .tile')).length === vals.length, 'po odmítnutí zůstanou všechna čísla');
  }
}

await page.click('#back');
await page.click('[data-lang="en"]');
ok(await page.textContent('[data-level="easy"]') === 'Easy', 'přepnutí na angličtinu');
await page.reload();
ok(await page.textContent('[data-level="easy"]') === 'Easy', 'volba jazyka se pamatuje');
ok(/^Solved in/.test(await play('expert')), 'expert v angličtině');
await page.screenshot({ path: path.join(outDir, 'expert-en.png') });

// vypršení času: zrychlené hodiny, ukáže se řešení
await page.clock.install();
await page.click('#toMenu');
await page.click('[data-level="easy"]');
await page.waitForSelector('#tiles .tile');
await page.clock.runFor(61000);
await page.waitForSelector('#result:not([hidden])');
ok(await page.textContent('#resText') === 'Time is up', 'vypršení času');
ok((await page.$$('#resSol li')).length > 0, 'po vypršení se ukáže řešení');
await page.emulateMedia({ colorScheme: 'dark' });
await page.screenshot({ path: path.join(outDir, 'timeout-dark.png') });

ok(errors.length === 0, `bez chyb v konzoli ${errors.join(' | ')}`);
await browser.close();
server.close();
console.log(fails ? `${fails} kontrol selhalo` : 'vše v pořádku');
process.exit(fails ? 1 : 0);
