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
import { letters, best, canBuild } from '../js/words.js';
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
    const [n, carrier, top, rank, limit, rare] = st.word;
    const lv = { t: 'word', limit };
    for (const lang of ['cs', 'en']) {
      const { all, ranked } = LANG[lang];
      const skip = rare ? '' : RARE[lang];
      const pool = ranked.slice(0, top)
        .filter((w) => w.length >= carrier[0] && w.length <= carrier[1] && ![...w].some((ch) => skip.includes(ch)) && !used[lang].has(w));
      const cands = [];
      for (let k = 0; k < CANDS; k++) {
        const g = letters({ n, carrier, limit, vowels: [35, 55], skip }, lang, pool, r);
        const max = best(g.letters, all, 1000);
        cands.push({ letters: g.letters.join(''), carrier: g.carrier, L: max[0].length, count: max.length, best: max.slice(0, 5) });
      }
      // víc slov maximální délky = lehčí; rank vybírá mezi nimi
      cands.sort((a, b) => b.count - a.count || a.L - b.L);
      const pickd = cands[Math.floor((rank * (cands.length - 1) + 50) / 100)];
      used[lang].add(pickd.carrier);
      if (!canBuild(pickd.best[0], [...pickd.letters])) throw new Error('best');
      lv[lang] = { letters: pickd.letters, L: pickd.L, best: pickd.best };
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
