// Test v prohlížeči (Playwright s Chromiem): node tests/browser.js
// Spustí vlastní statický server, odehraje kolo, přepne jazyk, hlídá chyby v konzoli, pořídí snímky.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { solve } from '../js/solver.js';
import { best } from '../js/words.js';
import { LEVELS } from '../js/levels.js';
import { APP_V } from '../js/data.js';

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
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)}`);

const browser = await chromium.launch();
const ctx = await browser.newContext({ ...devices['iPhone 13'], locale: 'cs-CZ' });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
let offline = false; // offline se neúspěšná stažení očekávají
page.on('console', (m) => { if (m.type() === 'error' && !(offline && m.text().startsWith('Failed to load resource'))) errors.push(m.text()); });

await page.goto(url);
// snímek během instalace service workeru v headless Chromiu zamrzne – počkat na ni
await page.evaluate(() => { window.__bdMark = 1; });
await page.evaluate(() => navigator.serviceWorker.ready);
await page.waitForFunction(() => !!navigator.serviceWorker.controller);
await page.waitForTimeout(500);
ok(await page.evaluate(() => window.__bdMark === 1), 'první instalace service workeru stránku znovu nenačte');
await page.waitForFunction(() => document.querySelector('#numLevel [data-v="easy"]').textContent !== '', null, { timeout: 10000 });
const easyText = await page.textContent('#numLevel [data-v="easy"]');
ok(easyText === 'Lehká', `menu česky podle jazyka prohlížeče (${easyText})`);
await page.screenshot({ path: path.join(outDir, 'menu.png') });

// volby Čísel: operace, velikost, zapamatování
{
  const on = () => page.$$eval('#numOps button.on', (bs) => bs.map((b) => b.dataset.v).join(''));
  await page.click('#numOps [data-v="*"]');
  await page.click('#numOps [data-v="/"]');
  ok(await on() === '+-', 'vypnutí násobení a dělení');
  await page.click('#numOps [data-v="+"]');
  ok(await on() === '+-' && await page.textContent('#numMsg') === 'Zapnuté musí zůstat sčítání nebo násobení',
    'sčítání i násobení zároveň vypnout nejde');
  await page.click('#numSize [data-v="small"]');
  await page.click('#numLevel [data-v="hard"]');
  await page.reload();
  ok(await on() === '+-' && await page.isVisible('#numSize [data-v="small"].on') && await page.isVisible('#numLevel [data-v="hard"].on'),
    'volby se pamatují');
  await page.click('#numPlay');
  await page.waitForSelector('#board button.tile');
  const nums = await page.$$eval('#tiles button.tile', (bs) => bs.map((b) => +b.textContent));
  const dis = await page.$$eval('#ops button:disabled', (bs) => bs.map((b) => b.dataset.op).join(''));
  ok(nums.length === 6 && nums.every((x) => x <= 10) && dis === '*/', `hra podle voleb (${nums}; vypnuté ${dis})`);
  ok((await page.textContent('#lvl')) === 'Těžká · malá čísla', 'záhlaví ukazuje obtížnost a velikost');
  await page.click('#back');
  await page.click('#numOps [data-v="*"]');
  await page.click('#numOps [data-v="/"]');
  await page.click('#numSize [data-v="medium"]');
}

// odehraje kolo: přečte zadání, vyřeší ho řešičem a naklikne kroky
async function play(level) {
  await page.click(`#numLevel [data-v="${level}"]`);
  await page.click('#numPlay');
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
  const vals = await page.$$eval('#tiles button.tile', (bs) => bs.map((x) => +x.textContent));
  const target = +(await page.textContent('#target'));
  // dvojice, jejíž součet nedá cíl (jinak by kolo hned skončilo výhrou)
  let pa = 0, pb = 1;
  for (let x = 0; x < n; x++) for (let y = x + 1; y < n; y++) if (vals[pa] + vals[pb] === target) { pa = x; pb = y; }
  const [a, b] = [vals[pa], vals[pb]];
  // po zkoušce nepovoleného tahu může být dlaždice vybraná – klepnutí by výběr zrušilo
  const selIdx = await page.$$eval('#tiles button.tile', (bs) => bs.findIndex((x) => x.classList.contains('sel')));
  if (selIdx !== pa) await page.click(`#tiles button.tile >> nth=${pa}`);
  await page.click('#ops [data-op="+"]');
  await page.click(`#tiles button.tile >> nth=${pb}`); // před sloučením jsou v řádku všechna čísla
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

// ---------- Slova ----------
{
  const all = fs.readFileSync(path.join(root, 'dict', 'cs.txt'), 'utf8').split('\n').filter(Boolean);
  await page.click('[data-wlevel="easy"]');
  // výběr písmen: souhlásky, dokud jdou (7 písmen, aspoň 2 samohlásky → nejvýš 5), pak samohlásky
  await page.waitForSelector('#wpick:not([hidden])', { timeout: 10000 });
  ok(await page.isHidden('#wbtns') && (await page.textContent('#wtime')) === '1:30', 'výběr písmen, čas ještě neběží');
  let cons = 0;
  while (await page.isEnabled('#wcons')) { await page.click('#wcons'); cons++; }
  ok(cons === 5, `souhlásek nejvýš 5 ze 7 (${cons})`);
  while (await page.isVisible('#wpick') && await page.isEnabled('#wvow')) await page.click('#wvow');
  await page.waitForSelector('#wbtns:not([hidden])');
  const ls = await page.$$eval('#wtiles button.tile', (bs) => bs.map((b) => b.textContent));
  const vow = 'aáeéěiíoóuúůyý';
  ok(ls.length === 7 && ls.filter((c) => vow.includes(c)).length === 2, `slova: 7 písmen, 2 samohlásky (${ls.join('')})`);
  if (await page.isVisible('#whint')) { // bez běžného slova z písmen se nápověda nenabízí
    await page.click('#whint');
    const wh = await page.textContent('#wmsg');
    ok(/^Slovo z \d+ písmen začíná: \S…$/.test(wh), `nápověda u slov: ${wh}`);
  }
  await page.click('#wtiles button.tile >> nth=0');
  await page.click('#wsend');
  ok(await page.textContent('#wmsg') === 'Slovo musí mít aspoň 3 písmena', 'krátké slovo se odmítne');
  await page.click('#wclear');
  const b = best(ls, all)[0];
  for (const ch of b) {
    const tiles = await page.$$eval('#wtiles button.tile', (bs) => bs.map((x) => [x.textContent, x.disabled]));
    await page.click(`#wtiles button.tile >> nth=${tiles.findIndex(([c, d]) => c === ch && !d)}`);
  }
  ok(await page.$$eval('#wword .tile', (bs) => bs.map((x) => x.textContent).join('')) === b, `složené slovo ${b}`);
  await page.click('#wsend');
  ok((await page.$$('#wfound li')).length === 1, 'uznané slovo je v seznamu');
  await page.screenshot({ path: path.join(outDir, 'words.png') });
  await page.click('#wdone');
  await page.waitForSelector('#result:not([hidden])');
  const rt = await page.textContent('#resText');
  ok(rt === `Nejdelší slovo: ${b.toUpperCase()}`, `výsledek slov: ${rt}`);
  await page.screenshot({ path: path.join(outDir, 'words-result.png') });
  await page.click('#toMenu');
  ok(await page.isHidden('#result') && await page.isVisible('#menu'), 'zpět do menu');
}

await page.click('[data-lang="en"]');
ok(await page.textContent('#numLevel [data-v="easy"]') === 'Easy', 'přepnutí na angličtinu');
await page.reload();
ok(await page.textContent('#numLevel [data-v="easy"]') === 'Easy', 'volba jazyka se pamatuje');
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
  offline = true;
  await page.reload();
  ok(await page.textContent('#numLevel [data-v="easy"]') === 'Easy', 'menu se načte offline');
  await page.click('#numLevel [data-v="easy"]');
  await page.click('#numPlay');
  await page.waitForSelector('#board button.tile', { timeout: 5000 });
  ok(true, 'zadání vznikne offline (worker z cache)');
  await page.click('#back');
  // anglický slovník ještě stažený není, český ano (hrálo se česky)
  await page.click('[data-wlevel="easy"]');
  await page.waitForFunction(() => document.getElementById('wmsg').textContent.startsWith('The dictionary is not'));
  ok(true, 'offline bez staženého slovníku se ukáže hlášení');
  await page.click('#wback');
  await page.click('[data-lang="cs"]');
  await page.click('[data-wlevel="easy"]');
  await page.waitForSelector('#wpick:not([hidden])', { timeout: 5000 });
  ok(true, 'stažený slovník funguje offline');
  await page.click('#wback');
  await page.click('[data-lang="en"]');
  await ctx.setOffline(false);
  offline = false;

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
await page.click('#numLevel [data-v="easy"]');
await page.click('#numPlay');
await page.waitForSelector('#board button.tile');
await page.clock.runFor(61000);
await page.waitForSelector('#result:not([hidden])');
ok(await page.textContent('#resText') === 'Time is up', 'vypršení času');
ok((await page.$$('#resLists li')).length > 0, 'po vypršení se ukáže řešení');
await page.emulateMedia({ colorScheme: 'dark' });
await page.screenshot({ path: path.join(outDir, 'timeout-dark.png') });

// ---------- zadání dne: jeden pokus, pokračování po odchodu, sdílení ----------
{
  const dctx = await browser.newContext({ ...devices['iPhone 13'], locale: 'cs-CZ', serviceWorkers: 'block' });
  await dctx.addInitScript(() => { window.__shared = []; navigator.share = async (d) => { window.__shared.push(d.text); }; });
  const dp = await dctx.newPage();
  dp.on('pageerror', (e) => errors.push(`den: ${e}`));
  await dp.goto(url);
  await dp.waitForFunction(() => document.getElementById('dNum').textContent !== '');
  ok(await dp.textContent('#dNum') === 'Číslo dne' && await dp.textContent('#dStreak') === 'série: 0', 'karta zadání dne');
  ok(await dp.textContent('#dLevel .on') === 'Střední', 'výchozí obtížnost zadání dne je střední');
  await dp.click('#dNum');
  await dp.waitForSelector('#board button.tile', { timeout: 15000 });
  const target = +(await dp.textContent('#target'));
  const nums = await dp.$$eval('#tiles button.tile', (bs) => bs.map((b) => +b.textContent));
  for (const st of solve(nums, target, '+-*/')) {
    const vals = await dp.$$eval('#board button.tile', (bs) => bs.map((x) => [+x.textContent, x.classList.contains('sel')]));
    const ia = vals.findIndex(([v]) => v === st.a);
    const ib = vals.findIndex(([v], k) => v === st.b && k !== ia);
    if (!vals[ia][1]) await dp.click(`#board button.tile >> nth=${ia}`);
    await dp.click(`#ops [data-op="${st.op}"]`);
    await dp.click(`#board button.tile >> nth=${ib}`);
  }
  await dp.waitForSelector('#result:not([hidden])');
  ok((await dp.textContent('#resText')).startsWith('Vyřešeno za') && (await dp.textContent('#resSub')).includes('série: 1'), 'číslo dne vyřešeno, série 1');
  ok((await dp.textContent('#resSub')).includes('Číslo dne · Střední'), 'výsledek uvádí obtížnost');
  await dp.click('#next'); // Sdílet
  const sh = await dp.evaluate(() => window.__shared[0] || '');
  ok(sh.startsWith('Braindamage · Číslo dne (Střední)') && sh.includes('série: 1') && !sh.includes(String(target)), `sdílení bez řešení (${sh})`);
  await dp.click('#toMenu');
  ok((await dp.textContent('#dNum')).startsWith('Číslo dne · '), 'karta ukazuje odehrané číslo dne');
  await dp.click('#dNum');
  await dp.waitForSelector('#result:not([hidden])');
  ok((await dp.textContent('#resSub')).includes('dnes již odehráno'), 'druhý pokus není – ukáže se výsledek');
  await dp.click('#toMenu');
  // jiná obtížnost má vlastní zadání a vlastní pokus; volba se pamatuje
  await dp.click('#dLevel [data-v="easy"]');
  ok(await dp.textContent('#dNum') === 'Číslo dne', 'lehké číslo dne je ještě neodehrané');
  await dp.click('#dNum');
  await dp.waitForSelector('#board button.tile', { timeout: 15000 });
  ok((await dp.$$('#tiles button.tile')).length === 4, 'lehké číslo dne má 4 čísla');
  await dp.click('#back');
  await dp.click('#dLevel [data-v="hard"]');
  await dp.reload();
  await dp.waitForFunction(() => document.getElementById('dNum').textContent !== '');
  ok(await dp.textContent('#dLevel .on') === 'Těžká', 'zvolená obtížnost se pamatuje');
  // slovo dne: odchod a návrat, čas běží dál
  await dp.click('#dWord');
  await dp.waitForSelector('#wtiles button.tile', { timeout: 15000 });
  await dp.waitForTimeout(2200);
  await dp.click('#wback');
  ok((await dp.textContent('#dWord')).includes('rozehráno'), 'rozehrané slovo dne');
  await dp.click('#dWord');
  await dp.waitForSelector('#wtiles button.tile');
  const left = await dp.textContent('#wtime');
  ok(left <= '0:58', `po návratu čas běží dál od původního startu (${left})`);
  await dctx.close();
}

// ---------- přátelé: přidání kódem, pozdrav, výsledek dne, upozornění, odebrání ----------
// ntfy.sh je podvržená v paměti testu (nic se neposílá ven): POST uloží zprávu, GET vrátí zprávy témat.
{
  const box = [];
  let clock = 1795900000;
  const fakeNtfy = async (route) => {
    const req = route.request();
    const u = new URL(req.url());
    const cors = { 'access-control-allow-origin': '*' };
    if (req.method() === 'POST') {
      box.push({ id: `m${box.length}`, time: ++clock, event: 'message', topic: u.pathname.slice(1), message: req.postData() });
      return route.fulfill({ status: 200, headers: cors, contentType: 'application/json', body: '{}' });
    }
    const topics = u.pathname.split('/')[1].split(',');
    const body = box.filter((m) => topics.includes(m.topic)).map((m) => JSON.stringify(m)).join('\n');
    return route.fulfill({ status: 200, headers: cors, contentType: 'application/x-ndjson', body });
  };
  const player = async (name) => {
    const c = await browser.newContext({ ...devices['iPhone 13'], locale: 'cs-CZ', serviceWorkers: 'block' });
    await c.route('https://ntfy.sh/**', fakeNtfy);
    const pg = await c.newPage();
    pg.on('pageerror', (e) => errors.push(`přátelé ${name}: ${e}`));
    await pg.goto(url);
    await pg.click('#friendsBtn');
    await pg.fill('#fName', name);
    await pg.press('#fName', 'Tab');
    return { c, pg };
  };
  const resync = async (pg) => { await pg.click('#friendsBack'); await pg.click('#friendsBtn'); await pg.waitForTimeout(400); };
  const A = await player('Anna'), B = await player('Bob');
  const codeA = await A.pg.textContent('#fCode');
  ok(/^[A-Z2-9]{5}-[A-Z2-9]{5}$/.test(codeA), `kód pro přátele (${codeA})`);
  await B.pg.fill('#fAddCode', codeA.toLowerCase());
  await B.pg.click('#fAdd');
  await B.pg.waitForFunction(() => document.querySelectorAll('#fList li button').length === 1);
  await B.pg.fill('#fAddCode', codeA);
  await B.pg.click('#fAdd');
  ok((await B.pg.textContent('#fMsg')) === 'Přítel už je v seznamu', 'stejného přítele nejde přidat dvakrát');
  // Anna dostane pozdrav a přidá si Boba sama
  await resync(A.pg);
  ok((await A.pg.textContent('#fList')).includes('Bob'), 'pozdrav: druhá strana má přítele automaticky');
  ok((await A.pg.textContent('#toast')).includes('Nový přítel: Bob'), 'oznámení o novém příteli');
  await resync(B.pg);
  ok((await B.pg.textContent('#fList')).includes('Anna'), 'přezdívka přítele dorazila');
  // Bob zapne upozornění (s napodobeným mostem Android aplikace)
  await B.pg.evaluate(() => { window.__fr = []; window.Android = { friends: (j) => window.__fr.push(j), notifyAsk: () => { window.__ask = 1; } }; });
  await B.pg.click('#fNotify [data-v="true"]');
  const cfg = await B.pg.evaluate(() => { const j = JSON.parse(window.__fr.at(-1)); delete window.Android; return { ...j, ask: window.__ask }; });
  ok(cfg.notify && cfg.ask === 1 && Object.values(cfg.friends).includes('Anna') && cfg.tx.result === '{0} – {1}: {2}', 'most Android: přátelé, texty, žádost o svolení');
  // Anna vyřeší lehké číslo dne
  await A.pg.click('#friendsBack');
  await A.pg.click('#dLevel [data-v="easy"]');
  await A.pg.click('#dNum');
  await A.pg.waitForSelector('#board button.tile', { timeout: 15000 });
  const target = +(await A.pg.textContent('#target'));
  const nums = await A.pg.$$eval('#tiles button.tile', (bs) => bs.map((b) => +b.textContent));
  for (const st of solve(nums, target, '+-*/')) {
    const vals = await A.pg.$$eval('#board button.tile', (bs) => bs.map((x) => [+x.textContent, x.classList.contains('sel')]));
    const ia = vals.findIndex(([v]) => v === st.a);
    const ib = vals.findIndex(([v], k) => v === st.b && k !== ia);
    if (!vals[ia][1]) await A.pg.click(`#board button.tile >> nth=${ia}`);
    await A.pg.click(`#ops [data-op="${st.op}"]`);
    await A.pg.click(`#board button.tile >> nth=${ib}`);
  }
  await A.pg.waitForSelector('#result:not([hidden])');
  await A.pg.waitForTimeout(800); // výsledek se odešle po skončení hry
  await A.pg.click('#toMenu');
  ok((await A.pg.textContent('#fSummary')) === 'Dnes zatím nikdo z přátel nehrál.', 'karta v menu: přátelé dnes nehráli');
  // Bob dostane upozornění a výsledek v přehledu
  await resync(B.pg);
  const toastB = await B.pg.textContent('#toast');
  ok(/^Anna – Číslo dne · Lehká: \d+:\d\d$/.test(toastB), `upozornění na výsledek přítele (${toastB})`);
  await B.pg.click('#fLevel [data-v="easy"]');
  const rowsB = await B.pg.$$eval('#fTable tr', (trs) => trs.map((tr) => [...tr.children].map((td) => td.textContent)));
  ok(rowsB.length === 3 && rowsB[2][0] === 'Anna' && /^\d+:\d\d$/.test(rowsB[2][1]) && rowsB[1][1] === '–', `přehled výsledků (${JSON.stringify(rowsB)})`);
  await B.pg.click('#friendsBack');
  ok((await B.pg.textContent('#fSummary')) === 'Dnes hráli: Anna', 'karta v menu: kdo dnes hrál');
  await B.pg.screenshot({ path: path.join(outDir, 'friends-menu.png') });
  await B.pg.click('#friendsBtn');
  await B.pg.click('#fLevel [data-v="easy"]');
  await B.pg.screenshot({ path: path.join(outDir, 'friends.png'), fullPage: true });
  // odebrání ve dvou krocích
  await B.pg.click('#fList li button');
  ok((await B.pg.textContent('#fList')).includes('Opravdu odebrat'), 'odebrání se potvrzuje');
  await B.pg.click('#fList li button');
  ok((await B.pg.textContent('#fList')).includes('Zatím žádní přátelé'), 'přítel odebrán');
  ok(box.every((m) => !/"(nums|target|letters|w)"/.test(m.message)), 'do ntfy nejde zadání ani slovo');
  // odkaz ?friend=KÓD
  const C = await browser.newContext({ ...devices['iPhone 13'], locale: 'cs-CZ', serviceWorkers: 'block' });
  await C.route('https://ntfy.sh/**', fakeNtfy);
  const cp = await C.newPage();
  await cp.goto(`${url}?friend=${codeA.replace('-', '')}`);
  await cp.waitForFunction(() => !document.getElementById('toast').hidden);
  ok((await cp.textContent('#toast')).startsWith('Přítel přidán') && !cp.url().includes('friend='), 'odkaz s kódem přidá přítele');
  await Promise.all([A.c.close(), B.c.close(), C.close()]);
}

// ---------- rychlá hra: vyřešit, přeskočit, konec po 3 minutách ----------
{
  const rctx = await browser.newContext({ ...devices['iPhone 13'], locale: 'cs-CZ', serviceWorkers: 'block' });
  const rp = await rctx.newPage();
  rp.on('pageerror', (e) => errors.push(`rychlá: ${e}`));
  await rp.clock.install();
  await rp.goto(url);
  const solveNow = async () => {
    await rp.waitForSelector('#board button.tile');
    const target = +(await rp.textContent('#target'));
    const nums = await rp.$$eval('#tiles button.tile', (bs) => bs.map((b) => +b.textContent));
    for (const st of solve(nums, target, '+-*/')) {
      const vals = await rp.$$eval('#board button.tile', (bs) => bs.map((x) => [+x.textContent, x.classList.contains('sel')]));
      const ia = vals.findIndex(([v]) => v === st.a);
      const ib = vals.findIndex(([v], k) => v === st.b && k !== ia);
      if (!vals[ia][1]) await rp.click(`#board button.tile >> nth=${ia}`);
      await rp.click(`#ops [data-op="${st.op}"]`);
      await rp.click(`#board button.tile >> nth=${ib}`);
    }
  };
  await rp.click('#numRapid');
  await solveNow();
  await rp.waitForFunction(() => document.getElementById('lvl').textContent === 'Rychlá hra · 1');
  ok(await rp.textContent('#hint') === 'Přeskočit', 'rychlá hra: vyřešeno 1, tlačítko Přeskočit');
  await rp.waitForSelector('#board button.tile');
  const before = await rp.textContent('#target');
  await rp.click('#hint');
  await rp.waitForFunction((b) => document.getElementById('target').textContent !== b && document.getElementById('target').textContent !== '…', before);
  ok(await rp.textContent('#lvl') === 'Rychlá hra · 1', 'přeskočení bod nedá, jde se na další zadání');
  await rp.clock.runFor(181000);
  await rp.waitForSelector('#result:not([hidden])');
  ok(await rp.textContent('#resText') === 'Vyřešeno: 1' && (await rp.textContent('#resSub')).includes('nejlepší: 1'), 'konec po 3 minutách, skóre a nejlepší');
  // Slova: Hotovo přeskočí na další písmena
  await rp.click('#toMenu');
  await rp.click('#wRapid');
  await rp.waitForSelector('#wtiles button.tile', { timeout: 10000 });
  const l1 = await rp.$$eval('#wtiles button.tile', (bs) => bs.map((b) => b.textContent).join(''));
  await rp.click('#wdone');
  await rp.waitForFunction((a) => [...document.querySelectorAll('#wtiles button.tile')].map((b) => b.textContent).join('') !== a, l1);
  ok(await rp.textContent('#wlvl') === 'Rychlá hra · 0' && await rp.isHidden('#whint'), 'rychlá hra Slov: přeskočení, bez nápovědy');
  // statistiky a odznaky: rychlá hra Čísel s 1 bodem je v přehledu; nastavení zvuku se pamatuje
  await rp.click('#wback');
  await rp.click('#statsBtn');
  await rp.waitForSelector('#stats.on');
  const stx = await rp.textContent('#statsBody');
  ok(stx.includes('Rychlá hra') && stx.includes('Čísla 1') && (await rp.$$('#statsBody .badge')).length === 13, 'statistiky: rychlá hra a 13 odznaků');
  await rp.screenshot({ path: path.join(outDir, 'stats.png'), fullPage: true });
  await rp.click('#statsBack');
  await rp.click('#setSound [data-v="false"]');
  await rp.reload();
  ok(await rp.isVisible('#setSound [data-v="false"].on'), 'vypnutý zvuk se pamatuje');
  await rctx.close();
}

// ---------- výzva odkazem: vyzvat po volné hře, soupeř zahraje stejné zadání ----------
{
  const cctx = await browser.newContext({ ...devices['iPhone 13'], locale: 'cs-CZ', serviceWorkers: 'block' });
  await cctx.addInitScript(() => { window.__shared = []; navigator.share = async (d) => { window.__shared.push(d.text); }; });
  const cp = await cctx.newPage();
  cp.on('pageerror', (e) => errors.push(`výzva: ${e}`));
  const solveIn = async (pg) => {
    await pg.waitForSelector('#board button.tile');
    const target = +(await pg.textContent('#target'));
    const nums = await pg.$$eval('#tiles button.tile', (bs) => bs.map((b) => +b.textContent));
    const ops = await pg.$$eval('#ops button:not(:disabled)', (bs) => bs.map((b) => b.dataset.op).join(''));
    for (const st of solve(nums, target, ops)) {
      const vals = await pg.$$eval('#board button.tile', (bs) => bs.map((x) => [+x.textContent, x.classList.contains('sel')]));
      const ia = vals.findIndex(([v]) => v === st.a);
      const ib = vals.findIndex(([v], k) => v === st.b && k !== ia);
      if (!vals[ia][1]) await pg.click(`#board button.tile >> nth=${ia}`);
      await pg.click(`#ops [data-op="${st.op}"]`);
      await pg.click(`#board button.tile >> nth=${ib}`);
    }
    await pg.waitForSelector('#result:not([hidden])');
    return { target, nums };
  };
  await cp.goto(url);
  await cp.click('#numLevel [data-v="easy"]');
  await cp.click('#numPlay');
  const first = await solveIn(cp);
  ok(await cp.textContent('#extraBtn') === 'Vyzvat', 'po volné hře tlačítko Vyzvat');
  await cp.click('#extraBtn');
  const text = await cp.evaluate(() => window.__shared[0] || '');
  const link = text.match(/https?:\/\/\S+\?c=\S+/)?.[0];
  ok(text.startsWith('Výzva Braindamage – Čísla, vyřešeno za') && link, `text výzvy s odkazem (${text.slice(0, 60)}…)`);
  const op = await cctx.newPage();
  op.on('pageerror', (e) => errors.push(`výzva soupeř: ${e}`));
  await op.goto(link);
  const second = await solveIn(op);
  ok(second.target === first.target && JSON.stringify([...second.nums].sort()) === JSON.stringify([...first.nums].sort()), 'soupeř hraje stejné zadání');
  ok(['Výhra', 'Prohra', 'Remíza'].includes(await op.textContent('#resText')) && (await op.textContent('#resSub')).includes('Soupeř: vyřešeno za'),
    `porovnání s vyzývajícím (${await op.textContent('#resText')} · ${await op.textContent('#resSub')})`);
  ok(await op.textContent('#next') === 'Vyzvat zpět' && !(await op.evaluate(() => location.search)), 'odveta; odkaz z adresy zmizí');
  await cctx.close();
}

// ---------- úrovně s pravidlem: povinné písmeno (10), bez kroku zpět (15) ----------
{
  const uctx = await browser.newContext({ ...devices['iPhone 13'], locale: 'cs-CZ', serviceWorkers: 'block' });
  // odemčeno do úrovně 15
  await uctx.addInitScript(() => localStorage.setItem('bd-progress', JSON.stringify({ stars: Object.fromEntries([...Array(14)].map((_, i) => [i, 3])) })));
  const up = await uctx.newPage();
  up.on('pageerror', (e) => errors.push(`pravidla: ${e}`));
  await up.goto(url);
  await up.click('#progAll');
  const lv10 = LEVELS[9].cs;
  ok(LEVELS[9].rule === 'letter' && (await up.textContent('#levelGrid [data-i="9"] small')).includes('⚑'), 'úroveň 10 má pravidlo a značku v mřížce');
  await up.click('#levelGrid [data-i="9"]');
  await up.waitForSelector('#wtiles button.tile');
  ok((await up.textContent('#wlvl')).endsWith(`s písmenem ${lv10.ch.toUpperCase()}`), `záhlaví s pravidlem (${await up.textContent('#wlvl')})`);
  const all = fs.readFileSync(path.join(root, 'dict', 'cs.txt'), 'utf8').split('\n').filter(Boolean);
  const without = best([...lv10.letters], new Set(all.filter((w) => !w.includes(lv10.ch))))[0];
  const typeWord = async (word) => {
    for (const ch of word) {
      const tiles = await up.$$eval('#wtiles button.tile', (bs) => bs.map((x) => [x.textContent, x.disabled]));
      await up.click(`#wtiles button.tile >> nth=${tiles.findIndex(([c, d]) => c === ch && !d)}`);
    }
    await up.click('#wsend');
  };
  if (without) {
    await typeWord(without);
    ok(await up.textContent('#wmsg') === `Slovo musí obsahovat písmeno ${lv10.ch.toUpperCase()}`, `slovo bez povinného písmene se odmítne (${without})`);
    await up.click('#wclear');
  }
  await typeWord(lv10.goal[0]);
  await up.waitForSelector('#result:not([hidden])');
  ok(await up.textContent('#resText') === '★★★', 'slovo s písmenem a délkou cíle = 3 hvězdy');
  await up.click('#toMenu');
  // úroveň 15: bez kroku zpět
  ok(LEVELS[14].rule === 'noUndo', 'úroveň 15 je bez kroku zpět');
  await up.click('#levelGrid [data-i="14"]');
  await up.waitForSelector('#board button.tile');
  await up.click('#tiles button.tile >> nth=0');
  await up.click('#ops [data-op="+"]');
  await up.click('#tiles button.tile >> nth=1');
  ok(await up.isDisabled('#undo') && await up.isDisabled('#reset'), 'Zpět a Znovu jsou vypnuté');
  await uctx.close();
}

// ---------- postup: první dvě úrovně, hvězdy, odemčení, uložení ----------
{
  const pctx = await browser.newContext({ ...devices['iPhone 13'], locale: 'cs-CZ', serviceWorkers: 'block' });
  const pp = await pctx.newPage();
  pp.on('pageerror', (e) => errors.push(`postup: ${e}`));
  await pp.goto(url);
  await pp.waitForFunction(() => document.getElementById('progGo').textContent !== '');
  ok(await pp.textContent('#progGo') === 'Pokračovat · úroveň 1' && await pp.textContent('#progStars') === '★ 0 / 600', 'karta úrovní v menu');
  // úroveň 1: Čísla, rychlé řešení = 3 hvězdy
  await pp.click('#progGo');
  await pp.waitForSelector('#board button.tile');
  const l1 = LEVELS[0];
  for (const [a, op, b] of l1.solution) {
    const vals = await pp.$$eval('#board button.tile', (bs) => bs.map((x) => [+x.textContent, x.classList.contains('sel')]));
    const ia = vals.findIndex(([v]) => v === a);
    const ib = vals.findIndex(([v], k) => v === b && k !== ia);
    if (!vals[ia][1]) await pp.click(`#board button.tile >> nth=${ia}`);
    await pp.click(`#ops [data-op="${op}"]`);
    await pp.click(`#board button.tile >> nth=${ib}`);
  }
  await pp.waitForSelector('#result:not([hidden])');
  ok(await pp.textContent('#resText') === '★★★' && await pp.textContent('#next') === 'Další úroveň', `úroveň 1: tři hvězdy (${await pp.textContent('#resSub')})`);
  // úroveň 2: Slova, nejdelší možné slovo hned ukončí kolo
  await pp.click('#next');
  await pp.waitForSelector('#wtiles button.tile');
  const w2 = LEVELS[1].cs;
  ok((await pp.textContent('#wlvl')) === `Úroveň 2 · cíl ${w2.L} písm.`, 'záhlaví slov ukazuje nejdelší možnou délku');
  for (const ch of w2.best[0]) {
    const tiles = await pp.$$eval('#wtiles button.tile', (bs) => bs.map((x) => [x.textContent, x.disabled]));
    await pp.click(`#wtiles button.tile >> nth=${tiles.findIndex(([c, d]) => c === ch && !d)}`);
  }
  await pp.click('#wsend');
  await pp.waitForSelector('#result:not([hidden])');
  ok(await pp.textContent('#resText') === '★★★', 'úroveň 2: nejdelší slovo = tři hvězdy, kolo skončí samo');
  await pp.screenshot({ path: path.join(outDir, 'level-result.png') });
  // úroveň 3: nápověda vybere první číslo a operaci; hvězda za nápovědu ubude
  await pp.click('#next');
  await pp.waitForSelector('#board button.tile');
  await pp.click('#hint');
  const hm = await pp.textContent('#msg');
  ok(hm.startsWith('Další krok: ') && (await pp.$$('#board button.tile.sel')).length === 1 && (await pp.$$('#ops button.sel')).length === 1,
    `nápověda: ${hm}, číslo a operace vybrané`);
  const hb = +hm.match(/ (\d+) = /)[1];
  const hv = await pp.$$eval('#board button.tile', (bs) => bs.map((x) => [+x.textContent, x.classList.contains('sel')]));
  await pp.click(`#board button.tile >> nth=${hv.findIndex(([v, sl]) => v === hb && !sl)}`);
  const tg = +(await pp.textContent('#target'));
  for (const st of solve(await pp.$$eval('#board button.tile', (bs) => bs.map((x) => +x.textContent)), tg, '+-*/')) {
    const vals = await pp.$$eval('#board button.tile', (bs) => bs.map((x) => [+x.textContent, x.classList.contains('sel')]));
    const ia = vals.findIndex(([v]) => v === st.a);
    const ib = vals.findIndex(([v], k) => v === st.b && k !== ia);
    if (!vals[ia][1]) await pp.click(`#board button.tile >> nth=${ia}`);
    await pp.click(`#ops [data-op="${st.op}"]`);
    await pp.click(`#board button.tile >> nth=${ib}`);
  }
  await pp.waitForSelector('#result:not([hidden])');
  ok(await pp.textContent('#resText') === '★★☆' && (await pp.textContent('#resSub')).includes('nápověda ubere hvězdu'), 'úroveň 3 s nápovědou: o hvězdu méně');
  // mřížka úrovní
  await pp.click('#toMenu');
  await pp.waitForSelector('#levels.on');
  const cells = await pp.$$eval('#levelGrid .lvl', (bs) => bs.slice(0, 4).map((b) => [b.querySelector('span').textContent, b.disabled]));
  eq(cells, [['★★★', false], ['★★★', false], ['★★☆', false], ['☆☆☆', false]], 'mřížka: hvězdy a odemčení');
  await pp.screenshot({ path: path.join(outDir, 'levels.png') });
  await pp.reload();
  await pp.waitForFunction(() => document.getElementById('progGo').textContent !== '');
  ok(await pp.textContent('#progGo') === 'Pokračovat · úroveň 4' && await pp.textContent('#progStars') === '★ 8 / 600', 'postup se pamatuje');
  await pctx.close();
}

// ---------- Android aplikace (napodobený most window.Android) ----------
{
  const actx = await browser.newContext({ ...devices['Pixel 7'], locale: 'cs-CZ' });
  await actx.addInitScript((v) => {
    window.__calls = [];
    window.Android = {
      version: () => v,
      updateInstall: (url) => {
        window.__calls.push(url);
        setTimeout(() => window.AndroidCb.onUpdate('progress', '50'), 50);
      },
      share: (text) => window.__calls.push(text),
    };
  }, APP_V);
  // vydání na GitHubu s novější verzí
  await actx.route('https://api.github.com/**', (r) => r.fulfill({
    contentType: 'application/json',
    body: JSON.stringify({ tag_name: 'v1.0', assets: [{ name: 'braindamage.apk', browser_download_url: 'https://github.com/zarybjir/Braindamage/releases/download/v1.0/braindamage.apk' }] }),
  }));
  const ap = await actx.newPage();
  ap.on('pageerror', (e) => errors.push(`android: ${e}`));
  await ap.goto(url);
  await ap.waitForSelector('#update:not([hidden])', { timeout: 10000 });
  ok(await ap.textContent('#update span') === 'Nová verze aplikace 1.0', 'aplikace nabídne novou verzi z vydání');
  await ap.click('#updateBtn');
  await ap.waitForFunction(() => document.querySelector('#update span').textContent === 'Stahování: 50 %');
  ok((await ap.evaluate(() => window.__calls))[0].endsWith('/v1.0/braindamage.apk'), 'stažení přes most aplikace, průběh v liště');
  ok(await ap.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length === 0), 'v aplikaci se service worker neregistruje');
  ok(await ap.isHidden('#install') && await ap.isHidden('#iosHint'), 'v aplikaci se nenabízí instalace z prohlížeče');
  ok(await ap.textContent('#ver') === `Verze ${APP_V}`, 'verze v O aplikaci');
  ok(await ap.evaluate(() => window.onAndroidBack()) === false, 'zpět v menu aplikaci zavře');
  await ap.click('#numPlay');
  await ap.waitForSelector('#board button.tile');
  ok(await ap.evaluate(() => window.onAndroidBack()) === true && await ap.isVisible('#menu'), 'zpět ve hře vrátí do menu');
  await actx.close();
}

ok(errors.length === 0, `bez chyb v konzoli ${errors.join(' | ')}`);
await browser.close();
server.close();
console.log(fails ? `${fails} kontrol selhalo` : 'vše v pořádku');
process.exit(fails ? 1 : 0);
