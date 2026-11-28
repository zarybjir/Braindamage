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
let swBump = false; // true = server vydává „novou verzi“ service workeru
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  const f = p.endsWith('/') ? path.join(p, 'index.html') : p;
  if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  if (swBump && f.endsWith('sw.js')) return res.end(fs.readFileSync(f, 'utf8').replace(/CACHE_V = '([^']*)'/, "CACHE_V = '$1-test'"));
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
// snímek během instalace service workeru v headless Chromiu zamrzne – počkat na ni
await page.evaluate(() => navigator.serviceWorker.ready);
ok(await page.textContent('[data-level="easy"]') === 'Lehká', 'menu česky podle jazyka prohlížeče');
await page.screenshot({ path: path.join(outDir, 'menu.png') });

// odehraje kolo: přečte zadání, vyřeší ho řešičem a naklikne kroky
async function play(level) {
  await page.click(`[data-level="${level}"]`);
  await page.waitForSelector('#board button.tile');
  const target = +(await page.textContent('#target'));
  const nums = (await page.$$eval('#board button.tile', (bs) => bs.map((b) => +b.textContent)));
  const ops = await page.$$eval('#ops button:not(:disabled)', (bs) => bs.map((b) => b.dataset.op).join(''));
  const steps = solve(nums, target, ops);
  ok(steps, `${level}: zadání ${nums} → ${target} má řešení`);
  for (const s of steps) {
    const vals = await page.$$eval('#board button.tile', (bs) => bs.map((b) => [+b.textContent, b.classList.contains('sel')]));
    const ia = vals.findIndex(([v]) => v === s.a);
    const ib = vals.findIndex(([v], i) => v === s.b && i !== ia);
    if (!vals[ia][1]) await page.click(`#board button.tile >> nth=${ia}`);
    await page.click(`#ops [data-op="${s.op}"]`);
    await page.click(`#board button.tile >> nth=${ib}`);
  }
  await page.waitForSelector('#result:not([hidden])');
  return page.textContent('#resText');
}

const res = await play('easy');
ok(/^Vyřešeno za \d:\d\d$/.test(res), `výsledek kola: ${res}`);
await page.screenshot({ path: path.join(outDir, 'result.png') });
await page.click('#next');
await page.waitForSelector('#board button.tile');
await page.screenshot({ path: path.join(outDir, 'play.png') });

// nepovolený tah: menší − větší
{
  const vals = await page.$$eval('#board button.tile', (bs) => bs.map((b) => +b.textContent));
  const lo = vals.indexOf(Math.min(...vals)), hi = vals.indexOf(Math.max(...vals));
  if (vals[lo] !== vals[hi]) {
    await page.click(`#board button.tile >> nth=${lo}`);
    await page.click('#ops [data-op="-"]');
    await page.click(`#board button.tile >> nth=${hi}`);
    ok(await page.textContent('#msg') === 'Výsledek musí být kladný', 'záporný výsledek se odmítne s hlášením');
    ok((await page.$$('#board button.tile')).length === vals.length, 'po odmítnutí zůstanou všechna čísla');
  }
}

// rozložení: použitá čísla zmizí z horního řádku, výsledek je ve spodním řádku
{
  const n = (await page.$$('#tiles button.tile')).length;
  const [a, b] = await page.$$eval('#tiles button.tile', (bs) => bs.slice(0, 2).map((x) => +x.textContent));
  await page.click('#tiles button.tile >> nth=0');
  await page.click('#ops [data-op="+"]');
  await page.click('#tiles button.tile >> nth=1');
  ok((await page.$$('#tiles button.tile')).length === n - 2 && (await page.$$('#tiles .gap')).length === 2,
    'použitá čísla zmizí, jejich místa zůstanou prázdná');
  const res = await page.$$eval('#res button.tile', (bs) => bs.map((x) => [+x.textContent, x.classList.contains('sel')]));
  ok(res.length === 1 && res[0][0] === a + b && res[0][1], 'výsledek je ve spodním řádku a je vybraný');
  await page.screenshot({ path: path.join(outDir, 'step.png') });
  await page.click('#undo');
  ok((await page.$$('#tiles button.tile')).length === n && (await page.$$('#res button.tile')).length === 0,
    'zpět vrátí čísla do horního řádku');
}

await page.click('#back');
await page.click('[data-lang="en"]');
ok(await page.textContent('[data-level="easy"]') === 'Easy', 'přepnutí na angličtinu');
await page.reload();
ok(await page.textContent('[data-level="easy"]') === 'Easy', 'volba jazyka se pamatuje');
ok(/^Solved in/.test(await play('expert')), 'expert v angličtině');
await page.screenshot({ path: path.join(outDir, 'expert-en.png') });

// PWA: manifest, service worker, běh offline
{
  const man = await page.evaluate(async () => {
    const href = document.querySelector('link[rel=manifest]').href;
    return (await fetch(href)).json();
  });
  ok(man.name === 'Braindamage', 'manifest se načte');
  const swOk = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    return !!reg.active;
  });
  ok(swOk, 'service worker je aktivní');
  await page.reload(); // stránka teď běží pod service workerem
  ok(await page.evaluate(() => !!navigator.serviceWorker.controller), 'stránku řídí service worker');
  ok(await page.isHidden('#update'), 'bez nové verze se lišta nezobrazí');
  await ctx.setOffline(true);
  await page.reload();
  ok(await page.textContent('[data-level="easy"]') === 'Easy', 'menu se načte offline');
  await page.click('[data-level="easy"]');
  await page.waitForSelector('#board button.tile', { timeout: 5000 });
  ok(true, 'zadání vznikne offline (worker z cache)');
  await page.click('#back');
  await ctx.setOffline(false);

  // nová verze: lišta se nabídne, po klepnutí se aplikace načte znovu pod novým workerem
  swBump = true;
  await page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update()));
  await page.waitForSelector('#update:not([hidden])', { timeout: 10000 });
  ok(true, 'nová verze se nabídne lištou');
  await Promise.all([page.waitForEvent('load'), page.click('#updateBtn')]);
  const v = await page.evaluate(() => caches.keys());
  ok(v.length === 1 && v[0].endsWith('-test'), `po načtení zůstane jen cache nové verze (${v})`);
  ok(await page.isHidden('#update'), 'po aktualizaci lišta zmizí');
}

// vypršení času: zrychlené hodiny, ukáže se řešení
await page.clock.install();
await page.click('[data-level="easy"]');
await page.waitForSelector('#board button.tile');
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
