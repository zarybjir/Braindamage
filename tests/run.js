// Testy logiky bez prohlížeče: node tests/run.js
import { NUM_LEVELS, OPS } from '../js/data.js';
import { analyze, solve, calc } from '../js/solver.js';
import { generate, daily, opsValid } from '../js/gen.js';
import { Game, verify } from '../js/game.js';
import { rng, hashStr, fmtTime, pragueDate } from '../js/util.js';

let fails = 0, count = 0;
const ok = (cond, msg) => { count++; if (!cond) { fails++; console.log('CHYBA:', msg); } };
const eq = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), `${msg}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
const section = (name) => console.log('--', name);

// řešení zkontroluje přehráním
const checkSteps = (nums, target, ops, steps) =>
  verify(nums, target, ops, steps.map(({ a, op, b }) => [a, op, b]));

// ---------- util ----------
section('util');
{
  const a = rng(42), b = rng(42);
  eq([a(), a(), a()], [b(), b(), b()], 'rng se seedem je opakovatelný');
  eq(hashStr('abc'), 440920331, 'FNV-1a');
  eq(fmtTime(65400), '1:05', 'formát času');
  eq(pragueDate(new Date('2026-03-01T23:30:00Z')), '2026-03-02', 'datum v Praze po půlnoci');
}

// ---------- řešič ----------
section('řešič');
{
  eq(calc('-', 3, 8), 0, 'odčítání do záporu je zakázané');
  eq(calc('-', 5, 5), 0, 'nulový výsledek je zakázaný');
  eq(calc('/', 7, 2), 0, 'dělení se zbytkem je zakázané');
  eq(calc('/', 8, 2), 4, 'dělení beze zbytku');

  const known = [
    [[1, 2, 3, 4, 30, 60], 743, '+-*/'],
    [[3, 7, 9, 11, 20, 40], 999, '+-*/'],
    [[2, 3, 4], 20, '+*'],
  ];
  for (const [n, t, ops] of known) {
    const s = solve(n, t, ops);
    ok(s && checkSteps(n, t, ops, s), `řešení ${n} → ${t}`);
  }
  eq(solve([1, 1], 3, '+-*/'), null, 'neřešitelné zadání');
  eq(solve([2, 3, 4], 7, '+')?.length, 1, 'stačí část čísel (3 + 4)');
  eq(solve([2, 3, 4], 10, '+'), null, 'neřešitelné ani se všemi čísly');
  eq(solve([6, 2], 3, '+-*'), null, 'bez dělení');
  ok(solve([6, 2], 3, '/') !== null, 's dělením');
  const a = analyze([1, 2], 3, '+-*/');
  eq(a.paths, 1, 'jediná cesta');
  eq(analyze([8, 2, 4], 1, '+-*/').minDiv >= 1, true, 'nutné dělení se pozná');
}

// ---------- generátor ----------
section('generátor');
{
  const combos = [];
  for (let m = 1; m < 16; m++) {
    const o = OPS.filter((_, i) => m & (1 << i)).join('');
    if (opsValid(o)) combos.push(o);
  }
  eq(combos.length, 12, 'počet platných kombinací operací');
  let threw = false;
  try { generate('easy', '-/', rng(1)); } catch { threw = true; }
  ok(threw, 'operace bez + a × se odmítnou');

  for (const [key, lv] of Object.entries(NUM_LEVELS)) {
    const r = rng(hashStr(key));
    const N = key === 'expert' ? 40 : 200;
    let bad = 0;
    for (let i = 0; i < N; i++) {
      const g = generate(lv, lv.ops, r);
      const good = g.nums.length === lv.n && g.target >= lv.target[0] && g.target <= lv.target[1]
        && g.paths >= lv.paths[0] && g.paths <= lv.paths[1]
        && g.solution.every((s) => lv.ops.includes(s.op))
        && checkSteps(g.nums, g.target, lv.ops, g.solution);
      if (!good) bad++;
    }
    eq(bad, 0, `${key}: ${N} zadání v rozsahu cíle i hodnocení, s platným řešením`);

    let badC = 0;
    for (const o of combos) {
      for (let i = 0; i < 5; i++) {
        const g = generate(lv, o, r);
        if (!g.solution.every((s) => o.includes(s.op)) || !checkSteps(g.nums, g.target, o, g.solution)) badC++;
      }
    }
    eq(badC, 0, `${key}: všechny kombinace operací dají řešitelné zadání jen z povolených operací`);
  }

  const d1 = daily('2026-01-01'), d2 = daily('2026-01-01');
  eq(d1, d2, 'číslo dne je opakovatelné');
  // Když se tato hodnota změní, změnilo se číslo dne – zvyš GEN_V a hodnotu uprav.
  eq([d1.nums, d1.target], [[15, 2, 3, 1, 2, 20], 736], 'číslo dne 2026-01-01 (hlídá GEN_V)');
  ok(JSON.stringify(daily('2026-01-02')) !== JSON.stringify(d1), 'jiný den, jiné číslo');
}

// ---------- kolo ----------
section('kolo');
{
  const g = new Game({ nums: [3, 8, 2, 5], target: 34, ops: '+-*', limit: 60 }, 1000);
  eq(g.move(0, '-', 1, 1100).reason, 'neg', 'záporný výsledek se odmítne');
  eq(g.move(0, '/', 1, 1100).reason, 'op', 'nepovolená operace se odmítne');
  eq(g.move(0, '+', 0, 1100).reason, 'tile', 'dlaždici nejde sloučit samu se sebou');
  const before = JSON.stringify(g.tiles);
  const m1 = g.move(1, '*', 3, 1200); // 8 × 5 = 40
  ok(m1.ok && m1.tile.v === 40, 'sloučení 8 × 5');
  eq(g.tiles.map((t) => t.v), [3, 40, 2], 'výsledek na místě levější dlaždice');
  g.undo();
  eq(JSON.stringify(g.tiles), before, 'zpět vrací stav přesně');
  eq(g.undos, 1, 'počet kroků zpět');
  g.move(1, '*', 3, 1300);         // 40
  const t40 = g.tiles[1];
  const t6 = g.move(0, '*', 2, 1400).tile; // 3 × 2 = 6
  g.move(t40.id, '-', t6.id, 1500);        // 40 − 6 = 34
  eq(g.status, 'won', 'výhra se pozná');
  eq(g.elapsed(9999), 500, 'čas se po výhře zastaví');
  ok(!g.undo(), 'po výhře nejde vracet');
  eq(g.log(), [[8, '*', 5], [3, '*', 2], [40, '-', 6]], 'záznam kroků');
  ok(verify([3, 8, 2, 5], 34, '+-*', g.log()), 'ověření záznamu');
  ok(!verify([3, 8, 2, 5], 34, '+-*', [[8, '*', 5], [40, '-', 6]]), 'ověření odmítne podvržený záznam');

  const h = new Game({ nums: [1, 2], target: 3, ops: '+', limit: 10 }, 0);
  h.move(0, '+', 1, 5000);
  eq(h.status, 'won', 'výhra těsně před limitem');
  const h2 = new Game({ nums: [1, 2], target: 3, ops: '+', limit: 10 }, 0);
  eq(h2.move(0, '+', 1, 10000).reason, 'over', 'po limitu tah neprojde');
  eq(h2.status, 'timeout', 'vypršení');
  const h3 = new Game({ nums: [1, 2, 4], target: 7, ops: '+' }, 0);
  h3.move(0, '+', 1, 0);
  eq(h3.status, 'play', 'mezivýsledek mimo cíl – kolo pokračuje');
  ok(h3.reset() && h3.tiles.length === 3, 'znovu vrátí všechna čísla');
  const h4 = new Game({ nums: [3, 4, 10], target: 7, ops: '+' }, 0);
  h4.move(0, '+', 1, 2000);
  eq([h4.status, h4.tiles.length], ['won', 2], 'výhra i s nepoužitým číslem');
  ok(verify([3, 4, 10], 7, '+', [[3, '+', 4]]), 'ověření řešení s nepoužitým číslem');
  ok(!verify([3, 4, 10], 7, '+', []), 'prázdný záznam neprojde');
}

// ---------- PWA ----------
section('PWA');
{
  const fs = await import('node:fs');
  const root = new URL('../', import.meta.url);
  const sw = fs.readFileSync(new URL('sw.js', root), 'utf8');
  const files = [...sw.match(/const FILES = \[([\s\S]*?)\];/)[1].matchAll(/'\.\/([^']*)'/g)].map((m) => m[1]);
  const missing = files.filter((f) => f && !fs.existsSync(new URL(f, root)));
  eq(missing, [], 'všechny soubory ze seznamu v sw.js existují');
  const need = [
    'index.html', 'manifest.webmanifest',
    ...fs.readdirSync(new URL('js/', root)).map((f) => 'js/' + f),
    ...fs.readdirSync(new URL('css/', root)).map((f) => 'css/' + f),
    ...fs.readdirSync(new URL('icons/', root)).filter((f) => f.endsWith('.png')).map((f) => 'icons/' + f),
  ];
  eq(need.filter((f) => !files.includes(f)), [], 'sw.js obsahuje všechny soubory aplikace');
  const man = JSON.parse(fs.readFileSync(new URL('manifest.webmanifest', root), 'utf8'));
  ok(man.display === 'standalone' && man.start_url === './' && man.icons.some((i) => i.purpose === 'maskable'), 'manifest');
  for (const i of man.icons) ok(fs.existsSync(new URL(i.src, root)), `ikona ${i.src}`);
}

console.log(fails ? `${fails} z ${count} testů selhalo` : `vše v pořádku (${count} testů)`);
process.exit(fails ? 1 : 0);
