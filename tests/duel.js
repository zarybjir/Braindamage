// Test hry dvou hráčů (Playwright s Chromiem): PEER_BIN=<cesta k peerjs> node tests/duel.js
// Dva prohlížeče se propojí přes místní zprostředkovatel PeerJS a odehrají celý zápas.
// Zprostředkovatel není v repu (žádné npm): npm install peer v dočasné složce a PEER_BIN nastavit
// na její node_modules/.bin/peerjs. Bez PEER_BIN se test přeskočí.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { solve } from '../js/solver.js';
import { best } from '../js/words.js';

if (!process.env.PEER_BIN) { console.log('PEER_BIN není nastaveno – test přeskočen'); process.exit(0); }
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'tests', 'out');
fs.mkdirSync(outDir, { recursive: true });

// ---------- servery ----------
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.txt': 'text/plain' };
const web = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  const f = p.endsWith('/') ? path.join(p, 'index.html') : p;
  if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => web.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${web.address().port}/`;
const PEER_PORT = 9311;
const broker = spawn(process.env.PEER_BIN, ['--host', '127.0.0.1', '--port', String(PEER_PORT), '--path', '/'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 1500));

let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('CHYBA:', m); } else console.log('ok:', m); };

const browser = await chromium.launch();
const errors = [];
async function player(name) {
  const ctx = await browser.newContext({ ...devices['iPhone 13'], locale: 'cs-CZ', serviceWorkers: 'block' });
  // místní zprostředkovatel, bez STUN/TURN (oba prohlížeče běží na jednom stroji)
  await ctx.addInitScript((port) => localStorage.setItem('bd-peer', JSON.stringify(
    { host: '127.0.0.1', port, path: '/', secure: false, config: { iceServers: [] } })), PEER_PORT);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${name}: ${e}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${name}: ${m.text()}`); });
  await page.goto(url);
  return page;
}
const A = await player('A'), B = await player('B');
const dict = fs.readFileSync(path.join(root, 'dict', 'cs.txt'), 'utf8').split('\n').filter(Boolean);

// ---------- založení a připojení ----------
await A.click('#mLevel [data-v="easy"]');
await A.click('#mHost');
await A.waitForFunction(() => document.getElementById('lobbyCode').textContent.length === 5);
const code = await A.textContent('#lobbyCode');
ok(/^[A-Z0-9]{5}$/.test(code), `kód hry ${code}`);
await A.screenshot({ path: path.join(outDir, 'duel-lobby.png') });
await B.fill('#mCode', code.toLowerCase());
await B.click('#mJoin');

// ---------- kola ----------
const visible = (p, sel) => p.waitForSelector(sel, { state: 'visible', timeout: 20000 });
let lastWord = '', lastSteps = [];
for (let i = 0; i < 10; i++) {
  const num = i % 2 === 0;
  const lbl = num ? '#lvl' : '#wlvl';
  for (const p of [A, B]) await p.waitForFunction(([s, n]) => document.querySelector(s).textContent.startsWith(`Kolo ${n}/10`), [lbl, i + 1]);
  if (num) {
    // A vyřeší, B dostane konec kola, protože soupeř byl rychlejší
    await A.waitForSelector('#tiles button.tile');
    const target = +(await A.textContent('#target'));
    const nums = await A.$$eval('#tiles button.tile', (bs) => bs.map((b) => +b.textContent));
    const ops = await A.$$eval('#ops button:not(:disabled)', (bs) => bs.map((b) => b.dataset.op).join(''));
    const bNums = await B.$$eval('#tiles button.tile', (bs) => bs.map((b) => +b.textContent));
    if (i === 0) ok(JSON.stringify(nums) === JSON.stringify(bNums), `oba hráči mají stejná čísla (${nums} → ${target})`);
    lastSteps = solve(nums, target, ops);
    for (const s of lastSteps) {
      const vals = await A.$$eval('#board button.tile', (bs) => bs.map((b) => [+b.textContent, b.classList.contains('sel')]));
      const ia = vals.findIndex(([v]) => v === s.a);
      const ib = vals.findIndex(([v], k) => v === s.b && k !== ia);
      if (!vals[ia][1]) await A.click(`#board button.tile >> nth=${ia}`);
      await A.click(`#ops [data-op="${s.op}"]`);
      await A.click(`#board button.tile >> nth=${ib}`);
    }
  } else {
    await A.waitForSelector('#wtiles button.tile');
    const ls = await A.$$eval('#wtiles button.tile', (bs) => bs.map((b) => b.textContent));
    if (i === 1) ok(JSON.stringify(ls) === JSON.stringify(await B.$$eval('#wtiles button.tile', (bs) => bs.map((b) => b.textContent))), `oba hráči mají stejná písmena (${ls.join('')})`);
    lastWord = best(ls, dict)[0];
    for (const ch of lastWord) {
      const tiles = await A.$$eval('#wtiles button.tile', (bs) => bs.map((x) => [x.textContent, x.disabled]));
      await A.click(`#wtiles button.tile >> nth=${tiles.findIndex(([c, d]) => c === ch && !d)}`);
    }
    await A.click('#wsend');
    await A.click('#wdone');
    await B.click('#wdone');
  }
  const last = i === 9;
  for (const p of [A, B]) {
    await visible(p, '#next');
    await p.waitForFunction((l) => document.getElementById('next').textContent === l, last ? 'Výsledek zápasu' : 'Další kolo');
  }
  if (i === 0) {
    ok(await A.textContent('#resText') === 'Výhra v kole' && await B.textContent('#resText') === 'Prohra v kole', 'souhrn kola u obou hráčů');
    await A.screenshot({ path: path.join(outDir, 'duel-round.png') });
    // soupeř vidí kroky vítěze; kdo nic neudělal, má pomlčku
    const bLists = await B.$$eval('#resLists li', (ls) => ls.map((l) => l.textContent));
    const sign = { '+': '+', '-': '−', '*': '×', '/': '÷' };
    const want = lastSteps.map((s) => `${s.a} ${sign[s.op]} ${s.b} = ${s.r}`);
    ok(want.every((x) => bLists.includes(x)), `řešení vítěze vidí i soupeř (${want.join(', ')})`);
    ok(bLists.includes('–'), 'hráč bez kroků má v souhrnu pomlčku');
  }
  if (i === 1) {
    const bLists = await B.$$eval('#resLists li', (ls) => ls.map((l) => l.textContent));
    ok(bLists.includes(lastWord), `slovo soupeře (${lastWord}) je v souhrnu`);
    ok((await B.$$('#resLists p.lab')).length === 3, 'souhrn Slov: oba hráči a nejdelší možná slova');
    await B.screenshot({ path: path.join(outDir, 'duel-words.png') });
  }
  await A.click('#next');
  if (i === 0) {
    await A.waitForFunction(() => document.getElementById('resText').textContent === 'Čeká se na soupeře');
    ok(true, 'po potvrzení se čeká na soupeře');
  }
  await B.click('#next');
}

// ---------- konec ----------
for (const p of [A, B]) await p.waitForFunction(() => /^(Výhra|Prohra|Remíza) \d+ : \d+$/.test(document.getElementById('resText').textContent));
const fa = await A.textContent('#resText'), fb = await B.textContent('#resText');
ok(fa === 'Výhra 10 : 0' && fb === 'Prohra 0 : 10', `výsledek zápasu: A „${fa}“, B „${fb}“`);
await A.screenshot({ path: path.join(outDir, 'duel-final.png') });
await A.click('#toMenu');
ok(await A.isVisible('#menu'), 'po zápase zpět v menu');

// ---------- odchod soupeře ----------
await B.click('#toMenu');
await A.click('#mHost');
await A.waitForFunction(() => document.getElementById('lobbyCode').textContent.length === 5);
await B.fill('#mCode', await A.textContent('#lobbyCode'));
await B.click('#mJoin');
await A.waitForFunction(() => document.querySelector('#lvl').textContent.startsWith('Kolo 1/10'), null, { timeout: 20000 });
await B.waitForFunction(() => document.querySelector('#lvl').textContent.startsWith('Kolo 1/10'));
await B.click('#back');
await A.waitForFunction(() => document.getElementById('mMsg').textContent === 'Soupeř opustil hru', null, { timeout: 10000 });
ok(await A.isVisible('#menu'), 'odchod soupeře vrátí do menu s hlášením');

ok(errors.length === 0, `bez chyb v konzoli ${errors.join(' | ')}`);
await browser.close();
broker.kill();
web.close();
console.log(fails ? `${fails} kontrol selhalo` : 'vše v pořádku');
process.exit(fails ? 1 : 0);
