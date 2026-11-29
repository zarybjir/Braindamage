// Testy logiky bez prohlížeče: node tests/run.js
import { NUM_LEVELS, NUM_SIZES, OPS } from '../js/data.js';
import { analyze, solve, calc } from '../js/solver.js';
import { generate, daily, opsValid, numConfig } from '../js/gen.js';
import { Game, verify } from '../js/game.js';
import { rng, hashStr, fmtTime, pragueDate } from '../js/util.js';
import { WORD_LEVELS, ALPHABET, WORD_LEN, VOWELS } from '../js/data.js';
import { canBuild, letters, dailyLetters, best, WordGame, canPick, pickLetter } from '../js/words.js';
import { T } from '../js/i18n.js';
import fs from 'node:fs';

const readList = (f) => fs.readFileSync(new URL(`../dict/${f}.txt`, import.meta.url), 'utf8').split('\n').filter(Boolean);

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
  eq(solve([2, 3, 4], 7, '+'), null, 'musí se použít všechna čísla (3 + 4 nestačí)');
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
  try { generate(numConfig('easy', 'small', '-/'), rng(1)); } catch { threw = true; }
  ok(threw, 'operace bez + a × se odmítnou');

  // platné zadání: počet čísel, velikost čísel, řešení jen z povolených operací
  const valid = (g, c) => g.nums.length === c.n
    && g.nums.every((x) => (x >= c.small[0] && x <= c.small[1]) || c.big.includes(x))
    && g.solution.every((s) => c.ops.includes(s.op)) && checkSteps(g.nums, g.target, c.ops, g.solution);

  for (const level of Object.keys(NUM_LEVELS)) {
    for (const size of Object.keys(NUM_SIZES)) {
      const c = numConfig(level, size, '+-*/');
      const r = rng(hashStr(level + size));
      const N = NUM_LEVELS[level].n === 6 && size !== 'small' ? 10 : 40; // 6 čísel je pomalých
      let bad = 0;
      for (let i = 0; i < N; i++) {
        const g = generate(c, r);
        if (!valid(g, c) || g.target < c.target[0] || g.target > c.target[1]) bad++;
      }
      eq(bad, 0, `${level}/${size}: ${N} zadání s cílem v rozsahu a platným řešením`);
    }
    let badC = 0;
    for (const size of Object.keys(NUM_SIZES)) {
      for (const o of combos) {
        const c = numConfig(level, size, o);
        const g = generate(c, rng(hashStr(level + size + o)));
        if (!valid(g, c)) badC++;
      }
    }
    eq(badC, 0, `${level}: všechny velikosti a kombinace operací dají platné zadání`);
  }

  // obtížnost: při stejných číslech a velikosti vybírá zadání s méně cestami k řešení
  {
    const avg = (level) => {
      const c = { ...numConfig('hard', 'medium', '+-*/'), rank: NUM_LEVELS[level].rank };
      const r = rng(5);
      let s = 0;
      for (let i = 0; i < 12; i++) s += generate(c, r).paths;
      return s / 12;
    };
    const [e, m, h, x] = ['easy', 'medium', 'hard', 'expert'].map(avg);
    ok(e > m && m > h && h > x, `pořadí obtížnosti podle počtu cest (${[e, m, h, x].map(Math.round)})`);
  }

  const d1 = daily('2026-01-01'), d2 = daily('2026-01-01');
  eq(d1, d2, 'číslo dne je opakovatelné');
  // Když se tato hodnota změní, změnilo se číslo dne – zvyš GEN_V a hodnotu uprav.
  eq([d1.nums, d1.target], [[10, 3, 15, 3, 4, 40], 783], 'číslo dne 2026-01-01 (hlídá GEN_V)');
  ok(JSON.stringify(daily('2026-01-02')) !== JSON.stringify(d1), 'jiný den, jiné číslo');
  // tři obtížnosti: těžká je původní číslo dne, lehká a střední vlastní zadání
  eq(daily('2026-01-01', 'hard'), d1, 'těžké číslo dne = původní číslo dne');
  const de = daily('2026-01-01', 'easy'), dm = daily('2026-01-01', 'medium');
  ok(de.nums.length === 4 && de.nums.every((n) => n <= 10) && dm.nums.length === 5, `lehké 4 malá čísla, střední 5 čísel (${de.nums}; ${dm.nums})`);
  eq(daily('2026-01-01', 'easy'), de, 'lehké číslo dne je opakovatelné');
  ok(JSON.stringify(de.nums) !== JSON.stringify(dm.nums) && de.ops === '+-*/' && dm.ops === '+-*/', 'obtížnosti mají různá zadání, všechny operace');
  for (const dl of ['easy', 'medium']) {
    let bad = 0;
    for (let k = 1; k <= 20; k++) {
      const g = daily(`2026-02-${String(k).padStart(2, '0')}`, dl);
      if (!verify(g.nums, g.target, g.ops, g.solution.map((s) => [s.a, s.op, s.b]))) bad++;
    }
    eq(bad, 0, `${dl}: 20 čísel dne má platné řešení`);
  }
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
  eq([h4.status, h4.tiles.length], ['play', 2], 'cíl s nepoužitým číslem není výhra');
  ok(!verify([3, 4, 10], 7, '+', [[3, '+', 4]]), 'ověření odmítne řešení s nepoužitým číslem');
  ok(!verify([3, 4, 10], 7, '+', []), 'prázdný záznam neprojde');
}

// ---------- slovníky ----------
section('slovníky');
const DICT = {};
for (const lang of ['cs', 'en']) {
  const all = readList(lang), common = readList(`${lang}-common`);
  const set = new Set(all);
  DICT[lang] = { all: set, common };
  const abc = new Set(ALPHABET[lang]);
  const block = fs.readFileSync(new URL(`../tools/blocklist-${lang}.txt`, import.meta.url), 'utf8')
    .split('\n').map((w) => w.trim()).filter((w) => w && !w.startsWith('#'));
  const sortedOk = (a) => a.every((w, i) => i === 0 || a[i - 1] < w); // seřazené a bez duplicit
  ok(sortedOk(all) && sortedOk(common), `${lang}: seznamy seřazené, bez duplicit`);
  eq(all.filter((w) => w.length < WORD_LEN[0] || w.length > WORD_LEN[1] || ![...w].every((c) => abc.has(c)) || w !== w.normalize('NFC')).slice(0, 5), [],
    `${lang}: jen povolené znaky a délky`);
  eq(block.filter((w) => set.has(w)), [], `${lang}: žádné slovo z blocklistu`);
  eq(common.filter((w) => !set.has(w)).slice(0, 5), [], `${lang}: běžná slova jsou ve slovníku`);
  ok(all.length > 30000 && common.length > 5000, `${lang}: rozumná velikost (${all.length} / ${common.length})`);
}
ok(DICT.cs.all.has('kočka') && !DICT.cs.all.has('kočky') && !DICT.cs.all.has('praha'), 'cs: základní tvary, bez vlastních jmen');
ok(DICT.en.all.has('house') && !DICT.en.all.has('london'), 'en: bez vlastních jmen');

// ---------- Slova ----------
section('slova');
{
  ok(canBuild('kočka', [...'akčoka']), 'slovo z písmen');
  ok(!canBuild('kočka', [...'akčoxy']), 'chybí druhé k');
  ok(!canBuild('kočka', [...'akcoka']), 'c není č (diakritika)');
  ok(canBuild('chata', [...'tahacx']), 'ch ze dvou dlaždic');

  for (const lang of ['cs', 'en']) {
    const { all, common } = DICT[lang];
    for (const [key, lv] of Object.entries(WORD_LEVELS)) {
      const r = rng(hashStr(lang + key));
      let bad = 0;
      for (let i = 0; i < 200; i++) {
        const g = letters(lv, lang, common, r);
        const nv = g.letters.filter((c) => VOWELS[lang].includes(c)).length;
        const most = Math.max(...g.letters.map((c) => g.letters.filter((x) => x === c).length));
        const good = g.letters.length === lv.n && g.L >= lv.goal[0] && g.L <= lv.goal[1] && most <= 2
          && g.goal.every((w) => w.length === g.L && canBuild(w, g.letters) && all.has(w)) && nv > 0 && nv < lv.n
          && g.letters.every((c) => ALPHABET[lang].includes(c));
        if (!good) bad++;
      }
      eq(bad, 0, `${lang} ${key}: 200 náhodných zadání s běžným slovem požadované délky, nejvýš 2 stejná písmena`);
    }
    const g = letters('hard', lang, common, rng(7));
    const b = best(g.letters, all);
    ok(b.length && b[0].length >= g.L && b.every((w) => canBuild(w, g.letters)), `${lang}: best najde nejdelší běžné nebo delší slovo`);
    const d1 = dailyLetters('2026-01-01', lang, common), d2 = dailyLetters('2026-01-01', lang, common);
    eq(d1, d2, `${lang}: slovo dne je opakovatelné`);
  }
  // Když se tyto hodnoty změní, změnilo se slovo dne – zvyš DICT_V a hodnoty uprav.
  eq(dailyLetters('2026-01-01', 'cs', DICT.cs.common).letters.join(''), 'petnoepěčs', 'slovo dne cs 2026-01-01 (hlídá DICT_V)');
  eq(dailyLetters('2026-01-01', 'en', DICT.en.common).letters.join(''), 'padnorcaio', 'slovo dne en 2026-01-01 (hlídá DICT_V)');
  eq(dailyLetters('2026-01-01', 'cs', DICT.cs.common, 'hard'), dailyLetters('2026-01-01', 'cs', DICT.cs.common), 'těžké slovo dne = původní slovo dne');
  eq(['easy', 'medium'].map((dl) => dailyLetters('2026-01-01', 'cs', DICT.cs.common, dl).letters.length), [7, 8], 'lehké slovo dne 7 písmen, střední 8');
  // slovo dne: z písmen jde složit běžné slovo aspoň n − 2 písmen (u lehké n − 1)
  for (const lang of ['cs', 'en']) {
    const { common, all } = DICT[lang];
    for (const [dl, need] of [['easy', 6], ['medium', 6], ['hard', 8]]) {
      let bad = 0;
      for (let k = 1; k <= 15; k++) {
        const g = dailyLetters(`2026-03-${String(k).padStart(2, '0')}`, lang, common, dl);
        const b = best(g.letters, all);
        if (g.L < need || !g.goal.every((w) => w.length === g.L && canBuild(w, g.letters)) || b[0].length < g.L) bad++;
      }
      eq(bad, 0, `${lang} ${dl}: 15 slov dne má běžné slovo aspoň ${need} písmen`);
    }
  }

  const dict = new Set(['kočka', 'oko', 'kok']);
  const w = new WordGame({ letters: [...'kočkax'], limit: 60 }, 1000);
  for (const id of [0, 1]) w.add(id);
  eq(w.submit(dict, 1100).reason, 'short', 'kratší než 3 písmena se neuzná');
  ok(!w.add(0), 'dlaždici nejde použít dvakrát');
  w.add(3);                          // k o k
  eq(w.submit(dict, 1200), { ok: true, w: 'kok' }, 'uznané slovo');
  for (const id of [1, 3]) w.add(id); // o k
  w.add(1);
  eq(w.text(), 'ok', 'použitá dlaždice se znovu nepřidá');
  w.remove(0);
  eq(w.text(), 'k', 'odebrání písmene ze slova');
  w.clear();
  for (const id of [5, 1, 0]) w.add(id);
  eq(w.submit(dict, 1300).reason, 'dict', 'slovo mimo slovník');
  w.clear();
  for (const id of [0, 1, 2, 3, 4]) w.add(id);
  w.submit(dict, 5000);
  for (const id of [0, 1, 3]) w.add(id);
  eq(w.submit(dict, 6000).reason, 'dup', 'stejné slovo podruhé');
  eq(w.best(), { w: 'kočka', t: 4000 }, 'nejlepší je nejdelší slovo s časem odeslání');
  w.tick(70000);
  eq(w.status, 'timeout', 'vypršení času');
  ok(!w.add(0) && w.submit(dict, 70000).reason === 'over', 'po vypršení nic nejde');
  // výběr písmen hráčem: aspoň 2 souhlásky a 2 samohlásky
  ok(canPick(7, [...'krt'], false, 'cs', 2) && canPick(7, [...'krtp'], false, 'cs', 2) && !canPick(7, [...'krtpl'], false, 'cs', 2),
    'výběr: souhlásek nejvýš tolik, aby zbyla místa na 2 samohlásky');
  ok(canPick(7, [...'krtpl'], true, 'cs', 2) && !canPick(7, [...'krtplaa'], true, 'cs', 2), 'výběr: samohláska jde, plný výběr ne');
  ok(!canPick(4, [...'ae'], true, 'cs', 2) && canPick(4, [...'ae'], false, 'cs', 2), 'výběr: u 4 písmen po 2 samohláskách jen souhlásky');
  {
    const r = rng(9), picked = [];
    for (let k = 0; k < 40; k++) picked.push(pickLetter('cs', k % 2 === 0, picked, r));
    ok(picked.every((c, k) => (k % 2 === 0) === 'aáeéěiíoóuúůyý'.includes(c)), 'náhodné písmeno je zvoleného druhu');
    ok(Math.max(...picked.map((c) => picked.filter((x) => x === c).length)) <= 2, 'nejvýš 2 stejná písmena');
  }
  const w2 = new WordGame({ letters: [...'abc'] }, 0);
  ok(w2.finish(500) && w2.status === 'done' && w2.elapsed(9999) === 500, 'ukončení tlačítkem Hotovo');
}

// ---------- zápas ----------
section('zápas');
{
  const { MATCH } = await import('../js/data.js');
  const { roundType, roundPuzzle, compare, Match } = await import('../js/match.js');
  eq([...Array(MATCH.rounds).keys()].map(roundType).join(','), 'num,word,num,word,num,word,num,word,num,word', 'kola se střídají');
  for (const level of Object.keys(MATCH.levels)) {
    const m = { seed: 12345, level, lang: 'cs' };
    const a = [], b = [];
    for (let i = 0; i < MATCH.rounds; i++) {
      a.push(roundPuzzle(m, i, DICT.cs.common));
      b.push(roundPuzzle(m, i, DICT.cs.common));
    }
    eq(a, b, `${level}: oba hráči dostanou stejná zadání`);
    ok(a.every((p, i) => (roundType(i) === 'num' ? p.target > 1 && p.solution.length : p.letters.length > 0)), `${level}: všechna kola mají zadání`);
    ok(new Set(a.filter((_, i) => roundType(i) === 'num').map((p) => p.target + '|' + p.nums)).size === 5, `${level}: kola Čísel se neopakují`);
  }
  ok(JSON.stringify(roundPuzzle({ seed: 1, level: 'easy', lang: 'cs' }, 0)) !== JSON.stringify(roundPuzzle({ seed: 2, level: 'easy', lang: 'cs' }, 0)), 'jiný zápas, jiná zadání');

  eq(compare('num', { ok: true, t: 5000 }, { ok: true, t: 7000 }), 1, 'čísla: rychlejší vyhrává');
  eq(compare('num', { ok: false, t: 0 }, { ok: true, t: 90000 }), -1, 'čísla: vyřešené porazí nevyřešené');
  eq(compare('num', { ok: false, t: 0 }, { ok: false, t: 0 }), 0, 'čísla: nikdo nevyřešil – remíza');
  eq(compare('word', { len: 6, t: 50000 }, { len: 5, t: 1000 }), 1, 'slova: delší vyhrává');
  eq(compare('word', { len: 6, t: 3000 }, { len: 6, t: 2000 }), -1, 'slova: stejná délka – dřív odeslané');
  eq(compare('word', { len: 0, t: 0 }, { len: 0, t: 0 }), 0, 'slova: nikdo nic – remíza');

  const mt = new Match({ seed: 1, level: 'easy', lang: 'cs' });
  mt.set(0, 0, { ok: true, t: 1000 });
  eq(mt.winner(0), null, 'kolo bez výsledku soupeře nemá vítěze');
  mt.set(1, 0, { ok: true, t: 2000 });
  mt.set(0, 1, { len: 4, t: 1 }); mt.set(1, 1, { len: 5, t: 1 });
  mt.set(0, 2, { ok: false, t: 0 }); mt.set(1, 2, { ok: false, t: 0 });
  eq([mt.winner(0), mt.winner(1), mt.winner(2)], [0, 1, -1], 'vítězové kol');
  eq(mt.score(), [1, 1], 'body');
  ok(!mt.done(), 'zápas ještě neskončil');
}

// ---------- postup (200 úrovní) ----------
section('postup');
{
  const { LEVELS } = await import('../js/levels.js');
  const P = await import('../js/progress.js');
  const { PROG, PROG_STAGE, CHAPTER, CHAPTER_NEED } = await import('../js/data.js');
  eq(LEVELS.length, PROG.length * PROG_STAGE, 'počet úrovní');
  ok(LEVELS.every((l, i) => l.t === (i % 2 === 0 ? 'num' : 'word')), 'střídají se Čísla a Slova');
  // Čísla: uložené řešení platí, čísla odpovídají etapě
  const badNum = LEVELS.map((l, i) => [l, i]).filter(([l, i]) => l.t === 'num' && (
    !verify(l.nums, l.target, l.ops, l.solution.map(([a, op, b]) => [a, op, b]))
    || l.nums.length !== PROG[Math.floor(i / PROG_STAGE)].num[0]));
  eq(badNum.map(([, i]) => i + 1), [], 'Čísla: každá úroveň má platné řešení a správný počet čísel');
  // Slova: cílová (běžná) slova mají délku L, nejlepší slova ze slovníku jsou aspoň tak dlouhá
  // a jejich délka sedí se slovníkem (hlídá změnu slovníku)
  for (const lang of ['cs', 'en']) {
    const bad = [];
    LEVELS.forEach((l, i) => {
      if (l.t !== 'word') return;
      const w = l[lang], ls = [...w.letters];
      // u pravidla „s písmenem“ se počítají jen slova s písmenem ch
      const dictL = w.ch ? new Set([...DICT[lang].all].filter((x) => x.includes(w.ch))) : DICT[lang].all;
      const again = best(ls, dictL, 1);
      const st = PROG[Math.floor(i / PROG_STAGE)].word;
      if (ls.length !== st[0] || w.L < st[1][0] - (w.ch ? 1 : 0) || [...w.best, ...w.goal].some((x) => !dictL.has(x) || !canBuild(x, ls))
        || w.goal.some((x) => x.length !== w.L) || w.best[0].length < w.L || again[0].length !== w.best[0].length) bad.push(i + 1);
    });
    eq(bad, [], `Slova ${lang}: písmena, nejlepší slova a nejdelší délka sedí se slovníkem`);
  }
  // obtížnost roste: průměrná délka nejdelšího slova a počet čísel po etapách neklesá
  const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const byStage = (f) => PROG.map((_, s) => avg(LEVELS.slice(s * PROG_STAGE, (s + 1) * PROG_STAGE).filter(f.t).map(f.v)));
  const Ls = byStage({ t: (l) => l.t === 'word' && !l.rule, v: (l) => l.cs.L }); // bez úrovní s pravidlem
  const ns = byStage({ t: (l) => l.t === 'num', v: (l) => l.nums.length });
  ok(Ls.every((x, i) => !i || x >= Ls[i - 1]) && ns.every((x, i) => !i || x >= ns[i - 1]), `obtížnost po etapách roste (L ${Ls.map((x) => x.toFixed(1))})`);

  // pravidla: každá RULE_EVERY-tá úroveň, ostatní bez pravidla
  const { RULE_EVERY } = await import('../js/data.js');
  eq(LEVELS.map((l, i) => !!l.rule === ((i + 1) % RULE_EVERY === 0)).every(Boolean), true, 'pravidlo má každá 5. úroveň a jen ta');
  const ruleBad = LEVELS.map((l, i) => [l, i]).filter(([l, i]) => {
    const st = PROG[Math.floor(i / PROG_STAGE)];
    if (l.rule === 'fast') return l.limit !== Math.round((l.t === 'num' ? st.num[4] : st.word[4]) / 2);
    if (l.rule === 'noAdd') return l.ops.includes('+') || l.solution.some(([, op]) => op === '+');
    if (l.rule === 'letter') return ['cs', 'en'].some((g) => !l[g].ch || !l[g].goal.every((x) => x.includes(l[g].ch)));
    return !['noUndo', undefined].includes(l.rule);
  }).map(([, i]) => i + 1);
  eq(ruleBad, [], 'pravidla: poloviční limit, bez sčítání v zadání i řešení, slova s povinným písmenem');
  eq([...new Set(LEVELS.map((l) => l.rule).filter(Boolean))].sort(), ['fast', 'letter', 'noAdd', 'noUndo'], 'všechny druhy pravidel jsou v úrovních');

  // hvězdy
  eq([P.numStars({ ok: true, t: 17000 }, 60), P.numStars({ ok: true, t: 30000 }, 60), P.numStars({ ok: true, t: 59000 }, 60), P.numStars({ ok: false, t: 0 }, 60)],
    [3, 2, 1, 0], 'Čísla: hvězdy podle času');
  eq([7, 6, 5, 4].map((n) => P.wordStars(n, 7)), [3, 2, 1, 0], 'Slova: hvězdy podle délky vůči nejdelšímu');
  eq(P.wordStars(2, 4), 0, 'Slova: slovo kratší než 3 písmena nedá hvězdu');
  // odemykání
  let st = {};
  ok(P.unlocked(st, 0) && !P.unlocked(st, 1), 'na začátku je odemčená jen první úroveň');
  eq(P.nextLevel(st), 0, 'pokračuje se první úrovní');
  st = P.record(st, 0, 2);
  st = P.record(st, 0, 1);
  eq(st[0], 2, 'ukládá se lepší výsledek');
  ok(P.unlocked(st, 1) && !P.unlocked(st, 2), 'hvězda odemkne další úroveň');
  for (let i = 0; i < CHAPTER; i++) st = P.record(st, i, 1); // 10 ★ < CHAPTER_NEED
  ok(!P.unlocked(st, CHAPTER) && P.lockReason(st, CHAPTER) === 'chapter', 'kapitola bez dost hvězd zůstane zamčená');
  for (let i = 0; i < CHAPTER; i++) st = P.record(st, i, 2);
  ok(P.chapterStars(st, 0) >= CHAPTER_NEED && P.unlocked(st, CHAPTER), 'dost hvězd odemkne další kapitolu');
  eq(P.nextLevel(st), CHAPTER, 'pokračuje se první nehranou úrovní');
  eq(P.total(st), 2 * CHAPTER, 'součet hvězd');
}

// ---------- zadání dne ----------
section('zadání dne');
{
  const D = await import('../js/daily.js');
  eq([D.addDays('2026-12-31', 1), D.addDays('2026-03-01', -1), D.addDays('2028-02-28', 1)], ['2027-01-01', '2026-02-28', '2028-02-29'], 'posun data');
  const done = { done: true, ok: true, t: 1000 };
  const days = { '2026-11-25': { num: done }, '2026-11-26': { 'word-cs': done }, '2026-11-27': { num: done }, '2026-11-20': { num: done } };
  eq(D.streak(days, '2026-11-28'), 3, 'série trvá, i když dnešek ještě není odehraný');
  eq(D.streak({ ...days, '2026-11-28': { num: done } }, '2026-11-28'), 4, 'odehraný dnešek sérii prodlouží');
  eq(D.streak(days, '2026-11-29'), 0, 'vynechaný den sérii přeruší');
  eq(D.streak({ '2026-11-27': { num: { done: false } } }, '2026-11-28'), 0, 'nedokončený pokus se nepočítá');
  eq(D.bestStreak(days), 3, 'nejdelší série');
  const tx = (k, ...a) => `${k}(${a.join(',')})`;
  eq([D.slot('num', 'cs'), D.slot('word', 'cs', 'hard'), D.slot('num', 'cs', 'easy'), D.slot('word', 'en', 'medium')],
    ['num', 'word-cs', 'num-easy', 'word-en-medium'], 'klíče pokusů (těžká bez přípony jako dřív)');
  eq(D.streak({ '2026-11-28': { 'num-easy': done } }, '2026-11-28'), 1, 'sérii prodlouží i lehké zadání');
  ok(D.shareText(tx, 'num', 'cs', '2026-11-28', done, 1, 'easy').includes('dailyNum() (easy()'), 'sdílený text uvádí obtížnost');
  const st = D.shareText(tx, 'word', 'cs', '2026-11-28', { done: true, len: 7, t: 42000, w: 'tajemný' }, 3);
  ok(st.includes('28. 11. 2026') && !st.includes('tajemný') && st.includes('shareWord(7,0:42)'), `sdílený text bez slova (${st})`);
}

// ---------- přátelé ----------
section('přátelé');
{
  const F = await import('../js/friends.js');
  let seq = 7;
  const code = F.newCode((n) => Array.from({ length: n }, () => seq++ * 2654435761 >>> 0));
  ok(F.validCode(code) && F.fmtCode(code).length === 11, `kód přítele ${F.fmtCode(code)}`);
  eq(F.cleanCode('abcde-fghjk'), 'ABCDEFGHJK', 'kód z textu: velká písmena, bez pomlčky');
  ok(!F.validCode(F.cleanCode('ABCDE-FGHIO')), 'kód se zaměnitelnými znaky je neplatný');
  eq(F.cleanName('  Jana <script>  '), 'Jana script', 'přezdívka bez nepovolených znaků');
  eq([F.parseSlot('num'), F.parseSlot('word-en-easy'), F.parseSlot('num-medium')],
    [{ game: 'num', lang: '', dl: 'hard' }, { game: 'word', lang: 'en', dl: 'easy' }, { game: 'num', lang: '', dl: 'medium' }], 'klíč pokusu → hra, jazyk, obtížnost');

  const ME = 'AAAAABBBBB', JANA = 'CCCCCDDDDD', PETR = 'EEEEEFFFFF';
  const days = {
    '2026-11-29': { 'num-easy': { done: true, ok: true, t: 83000 }, 'word-cs': { done: true, len: 7, t: 41000 }, num: { done: false, start: 1 } },
    '2026-11-28': { 'num-medium': { done: true, ok: false, t: 1200000 } },
    '2026-11-20': { num: { done: true, ok: true, t: 5000 } },
  };
  const snap = F.snapshot(days, ME, 'Já', '2026-11-29');
  eq(snap.d, { '2026-11-29': { 'num-easy': [1, 83000, 0], 'word-cs': [0, 41000, 7] }, '2026-11-28': { 'num-medium': [0, 1200000, 0] } },
    'souhrn: jen dokončené pokusy za dnešek a včerejšek');
  ok(JSON.stringify(snap).length < 4096, 'souhrn se vejde do zprávy ntfy');

  const line = (topic, m, time = 100) => JSON.stringify({ id: 'x' + time, time, event: 'message', topic, message: JSON.stringify(m) });
  const jSnap = { v: 1, k: 's', c: JANA, n: 'Jana', d: { '2026-11-29': { 'num-easy': [1, 61000, 0] } } };
  const feed = [
    line(F.topic(JANA), jSnap, 100),
    line(F.topic(ME), F.hello(PETR, 'Petr', ME), 101),
    line(F.topic(ME), F.hello(JANA, 'Jana', 'GGGGGHHHHH'), 102), // pozdrav jinému hráči
    line(F.topic(PETR), { ...jSnap, n: 'Falešná Jana' }, 103), // souhrn Jany v cizím tématu
    line(F.topic(JANA), { ...jSnap, d: { x: 1 } }, 104), // neplatná data
    '{"event":"keepalive"}', 'nesmysl',
  ].join('\n');
  const msgs = F.parseFeed(feed);
  eq(msgs.length, 4, 'neplatné zprávy se zahodí');
  let st = { code: ME, friends: [{ c: JANA, n: '' }], snaps: {} };
  let r = F.apply(st, msgs, '2026-11-29');
  eq(r.st.friends, [{ c: JANA, n: 'Jana' }, { c: PETR, n: 'Petr' }], 'pozdrav přidá přítele, souhrn doplní přezdívku');
  eq(r.added, [{ c: PETR, n: 'Petr' }], 'nový přítel z pozdravu');
  eq(r.fresh.map((x) => [x.c, x.slot]), [[JANA, 'num-easy']], 'nový dnešní výsledek přítele (jen z jeho tématu)');
  r = F.apply(r.st, msgs, '2026-11-29');
  ok(!r.fresh.length && !r.added.length, 'opakované čtení stejných zpráv nic nového nepřinese');
  r = F.apply(r.st, F.parseFeed(line(F.topic(JANA), { ...jSnap, d: { '2026-11-28': {} } }, 50)), '2026-11-29');
  eq(r.st.snaps[JANA].at, 100, 'starší souhrn nepřepíše novější');

  eq(F.addFriend(r.st, ME).err, 'friendSelf', 'vlastní kód nejde přidat');
  eq(F.addFriend(r.st, JANA).err, 'friendDup', 'přítel podruhé nejde přidat');
  eq(F.addFriend(r.st, 'ABC').err, 'friendBad', 'neplatný kód');
  st = F.removeFriend(r.st, JANA);
  ok(!st.friends.some((f) => f.c === JANA) && !st.snaps[JANA], 'odebrání přítele smaže i jeho výsledky');
  ok(F.feedUrl(r.st).includes(`${F.topic(ME)},${F.topic(JANA)},${F.topic(PETR)}`), 'jedním požadavkem moje téma a témata přátel');

  const rw = F.rows(r.st, days, 'Já', '2026-11-29', 'easy', 'cs');
  eq(rw.map((x) => [x.n, x.num, x.word]), [['Já', [1, 83000, 0], null], ['Jana', [1, 61000, 0], null], ['Petr', null, null]], 'přehled: já a přátelé');
  eq(F.rows(r.st, days, 'Já', '2026-11-29', 'hard', 'en')[0].word, { a: [0, 41000, 7], lang: 'cs' }, 'slovo v jiném jazyce s označením jazyka');
  ok(F.hideWord(days, '2026-11-29', '2026-11-29', 'easy', 'cs') && !F.hideWord(days, '2026-11-29', '2026-11-29', 'hard', 'cs')
    && !F.hideWord(days, '2026-11-29', '2026-11-28', 'easy', 'cs'), 'dnešní délky slov přátel skryté do vlastního odehrání');
}

// ---------- statistiky a odznaky ----------
section('statistiky');
{
  const S = await import('../js/stats.js');
  let st = {};
  st = S.record(st, { kind: 'free', game: 'num', level: 'hard', ok: true, t: 30000 });
  st = S.record(st, { kind: 'free', game: 'num', level: 'hard', ok: true, t: 20000 });
  st = S.record(st, { kind: 'free', game: 'num', level: 'hard', ok: false, t: 180000 });
  eq(st.num.hard, { played: 3, solved: 2, best: 20000, sum: 50000 }, 'Čísla: odehráno, vyřešeno, nejlepší, součet');
  st = S.record(st, { kind: 'free', game: 'word', level: 'easy', lang: 'cs', len: 5, w: 'kočka' });
  st = S.record(st, { kind: 'free', game: 'word', level: 'easy', lang: 'cs', len: 4, w: 'oko' });
  eq(st.word['cs-easy'], { played: 2, bestLen: 5, bestWord: 'kočka', sumLen: 9 }, 'Slova: nejdelší slovo a průměr');
  eq(st.hist, { num: [30000, 20000, 0], word: [5, 4] }, 'historie pro graf');
  for (let k = 0; k < 30; k++) st = S.record(st, { kind: 'free', game: 'word', level: 'easy', lang: 'cs', len: 3, w: 'les' });
  eq(st.hist.word.length, 20, 'graf drží posledních 20 her');
  st = S.record(st, { kind: 'match', won: true });
  eq(st.match, { played: 1, won: 1 }, 'zápasy');

  const ctx = (e, extra = {}) => ({ e, stats: st, stars: {}, streak: 0, ...extra });
  eq(S.newBadges({}, ctx({ kind: 'free', game: 'num', level: 'expert', ok: true, t: 9000, undos: 0, hints: 0 })), ['first', 'clean', 'speed', 'expert'], 'odznaky za Expert bez zaváhání do 15 s');
  eq(S.newBadges({ first: 1 }, ctx({ kind: 'free', game: 'num', level: 'hard', ok: true, t: 60000, undos: 1 })), [], 'krok zpět a pomalý čas odznak nedají');
  eq(S.newBadges({}, ctx({ kind: 'free', game: 'word', len: 9 })), ['word7', 'word9'], 'odznaky za dlouhé slovo');
  const stars = Object.fromEntries([...Array(60)].map((_, i) => [i, 3]));
  eq(S.newBadges({}, ctx({ kind: 'level', game: 'word', stars: 3, len: 4 }, { stars, streak: 7 })), ['stars10', 'level50', 'streak7'], 'odznaky za úrovně a sérii');
  eq(S.newBadges({}, ctx({ kind: 'rapid', game: 'num', score: 10 })), ['rapid10'], 'odznak za rychlou hru');
}

// ---------- výzva odkazem ----------
section('výzva');
{
  const C = await import('../js/challenge.js');
  const n = { g: 'num', nums: [3, 8, 2, 5], target: 34, ops: '+-*', limit: 60, ok: true, t: 12345 };
  eq(C.decode(C.encode(n)), n, 'Čísla: odkaz tam a zpět');
  const w = { g: 'word', lang: 'cs', letters: 'kočkařů', limit: 90, len: 5, t: 4000 };
  const code = C.encode(w);
  ok(/^[A-Za-z0-9_-]+$/.test(code) && JSON.stringify(C.decode(code)) === JSON.stringify(w), 'Slova: odkaz s diakritikou tam a zpět, jen bezpečné znaky');
  ok(!JSON.stringify(C.decode(C.encode({ ...w, w: 'tajemství' }))).includes('tajemství'), 'slovo vyzývajícího se z odkazu nepřevezme');
  eq([C.decode('nesmysl'), C.decode(C.encode({ ...n, ops: 'x' })), C.decode(C.encode({ ...n, nums: [1] })),
    C.decode(C.encode({ ...w, letters: 'ab' })), C.decode(C.encode({ ...w, lang: 'de' }))], [null, null, null, null, null], 'neplatné odkazy se odmítnou');
}

// ---------- texty ----------
section('texty');
eq(Object.keys(T.cs).filter((k) => !(k in T.en)), [], 'angličtině nechybí žádný text');
eq(Object.keys(T.en).filter((k) => !(k in T.cs)), [], 'češtině nechybí žádný text');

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

  // Android aplikace: verze webu a APK se shodují, porovnání verzí
  const { APP_V } = await import('../js/data.js');
  const gradle = fs.readFileSync(new URL('app/build.gradle.kts', root), 'utf8');
  eq(gradle.match(/versionName = "([^"]+)"/)?.[1], APP_V, 'APP_V odpovídá versionName aplikace');
  const { newer } = await import('../js/util.js');
  ok(newer && newer('0.10', '0.9') && !newer('0.9', '0.9') && !newer('0.8.5', '0.9') && newer('v1.0', '0.9'), 'porovnání verzí aplikace');
}

console.log(fails ? `${fails} z ${count} testů selhalo` : `vše v pořádku (${count} testů)`);
process.exit(fails ? 1 : 0);
