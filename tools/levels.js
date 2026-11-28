// Vygeneruje 200 úrovní postupu do js/levels.js podle tabulky PROG v js/data.js:
//   node tools/levels.js <četnost-cs.txt> <četnost-en.txt>
// Četnosti jsou seznamy slov seřazené od nejčastějšího (stejné jako pro tools/dict.js, viz
// dict/README.md). Úrovně jsou pevná data – generují se jednou a ukládají do repa, aby byly pro
// všechny hráče stejné a neměnily se s úpravami generátoru nebo slovníku. Nové vygenerování
// změní už hrané úrovně (uložené hvězdy zůstanou u čísel úrovní).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PROG, PROG_STAGE, NUM_SIZES, RARE } from '../js/data.js';
import { generate, opsValid } from '../js/gen.js';
import { letters, best } from '../js/words.js';
import { rng, hashStr } from '../js/util.js';

const [fcs, fen] = process.argv.slice(2);
if (!fcs || !fen) { console.log('použití: node tools/levels.js <četnost-cs.txt> <četnost-en.txt>'); process.exit(1); }
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const list = (f) => fs.readFileSync(f, 'utf8').split('\n').map((w) => w.trim().normalize('NFC')).filter(Boolean);

// slovník a běžná slova seřazená podle četnosti
const LANG = {};
for (const [lang, f] of [['cs', fcs], ['en', fen]]) {
  const all = new Set(list(path.join(root, 'dict', `${lang}.txt`)));
  const common = new Set(list(path.join(root, 'dict', `${lang}-common.txt`)));
  const ranked = [...new Set(list(f))].filter((w) => common.has(w));
  LANG[lang] = { all, ranked };
}

const CANDS = 8; // kandidátů na úroveň, vybírá se podle rank
const used = { cs: new Set(), en: new Set(), num: new Set() };
const levels = [];

for (let i = 0; i < PROG.length * PROG_STAGE; i++) {
  const st = PROG[Math.floor(i / PROG_STAGE)];
  const r = rng(hashStr(`level|${i}`));
  if (i % 2 === 0) {
    // ---------- Čísla ----------
    const [n, size, ops, rank, limit] = st.num;
    const sz = NUM_SIZES[size];
    if (!opsValid(ops)) throw new Error('ops');
    const c = { n, rank, limit, target: sz.target, small: sz.small, big: sz.big, bigN: Math.min(sz.bigN, n - 2), ops };
    let g;
    for (let k = 0; k < 20; k++) {
      g = generate(c, r);
      const key = [...g.nums].sort((a, b) => a - b).join(',') + '>' + g.target;
      if (!used.num.has(key)) { used.num.add(key); break; }
    }
    levels.push({ t: 'num', nums: g.nums, target: g.target, ops, limit, solution: g.solution.map((s) => [s.a, s.op, s.b, s.r]) });
  } else {
    // ---------- Slova (pro každý jazyk zvlášť) ----------
    const [n, goal, top, rank, limit, rare] = st.word;
    const lv = { t: 'word', limit };
    for (const lang of ['cs', 'en']) {
      const { all, ranked } = LANG[lang];
      const skip = rare ? '' : RARE[lang];
      // běžná slova této etapy: nejčastější, bez vzácných písmen v lehkých etapách
      const pool = ranked.slice(0, top).filter((w) => ![...w].some((ch) => skip.includes(ch)));
      const cands = [];
      for (let k = 0; k < CANDS; k++) {
        const g = letters({ n, goal, limit, vowels: [35, 55], skip, tries: 3000 }, lang, pool, r);
        const key = [...g.letters].sort().join('');
        if (used[lang].has(key)) continue;
        cands.push({ letters: g.letters.join(''), key, L: g.L, goal: g.goal, best: best(g.letters, all, 5) });
      }
      // víc běžných slov maximální délky = lehčí; rank vybírá mezi nimi
      cands.sort((a, b) => b.goal.length - a.goal.length || a.L - b.L);
      const p = cands[Math.floor((rank * (cands.length - 1) + 50) / 100)];
      used[lang].add(p.key);
      if (p.L < goal[0]) console.log(`úroveň ${i + 1} ${lang}: nejdelší běžné slovo jen ${p.L}`);
      lv[lang] = { letters: p.letters, L: p.L, goal: p.goal.slice(0, 5), best: p.best };
    }
    levels.push(lv);
  }
  if (i % 20 === 19) console.log(`úrovně ${i - 18}–${i + 1} hotovo`);
}

const out = `// Vygenerováno nástrojem tools/levels.js – ručně neupravovat.\n`
  + `// 200 úrovní postupu: liché (index 0, 2, …) Čísla, sudé Slova (cs a en zvlášť).\n`
  + `export const LEVELS = ${JSON.stringify(levels)};\n`;
fs.writeFileSync(path.join(root, 'js', 'levels.js'), out);
console.log(`js/levels.js: ${levels.length} úrovní, ${(out.length / 1024).toFixed(0)} kB`);
