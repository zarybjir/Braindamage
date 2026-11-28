// Vytvoří seznamy slov pro hru Slova ze zdrojů, které v repu nejsou (viz dict/README.md):
//   node tools/dict.js <jazyk> <hunspell.dic> <četnost.txt>
// Výstup: dict/<jazyk>.txt (všechna uznávaná slova) a dict/<jazyk>-common.txt (běžná slova,
// ze kterých se vybírají nosná slova zadání). Na konci vypíše četnosti písmen pro js/data.js.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALPHABET, WORD_LEN } from '../js/data.js';

const [lang, dicPath, freqPath] = process.argv.slice(2);
if (!ALPHABET[lang] || !dicPath || !freqPath) {
  console.log('použití: node tools/dict.js cs|en <hunspell.dic> <četnost.txt>');
  process.exit(1);
}
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const COMMON = { cs: 15000, en: 12000 }; // kolik nejčastějších slov ze slovníku je „běžných“

const abc = new Set(ALPHABET[lang]);
const block = new Set(fs.readFileSync(path.join(root, 'tools', `blocklist-${lang}.txt`), 'utf8')
  .split('\n').map((w) => w.trim().normalize('NFC')).filter((w) => w && !w.startsWith('#')));
const okWord = (w) => w.length >= WORD_LEN[0] && w.length <= WORD_LEN[1]
  && [...w].every((c) => abc.has(c)) && !block.has(w);

// ---------- všechna slova ----------
// hunspell .dic: první řádek počet, dál „kmen/příznaky“; kmen s velkým písmenem = vlastní
// jméno nebo zkratka → pryč. Kmeny jsou základní tvary (příznaky skloňování se nerozvíjí).
const all = new Set();
for (const line of fs.readFileSync(dicPath, 'utf8').split('\n').slice(1)) {
  const w = line.split('/')[0].trim().normalize('NFC');
  if (w && w === w.toLowerCase() && okWord(w)) all.add(w);
}
const sorted = [...all].sort(); // řazení podle kódů znaků – stejné všude

// ---------- běžná slova ----------
const common = [];
for (const line of fs.readFileSync(freqPath, 'utf8').split('\n')) {
  const w = line.trim().normalize('NFC');
  if (all.has(w) && w.length >= 4 && !common.includes(w)) common.push(w);
  if (common.length >= COMMON[lang]) break;
}
common.sort();

fs.mkdirSync(path.join(root, 'dict'), { recursive: true });
fs.writeFileSync(path.join(root, 'dict', `${lang}.txt`), sorted.join('\n') + '\n');
fs.writeFileSync(path.join(root, 'dict', `${lang}-common.txt`), common.join('\n') + '\n');
console.log(`${lang}: ${sorted.length} slov, z toho ${common.length} běžných`);

// ---------- četnost písmen v běžných slovech (v tisícinách) ----------
const cnt = {};
let total = 0;
for (const w of common) for (const c of w) { cnt[c] = (cnt[c] || 0) + 1; total++; }
const freq = Object.fromEntries(ALPHABET[lang].map((c) => [c, Math.max(1, Math.round((cnt[c] || 0) * 1000 / total))]));
console.log('LETTER_FREQ.' + lang + ' =', JSON.stringify(freq));
