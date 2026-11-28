// ---------- zápas dvou hráčů ----------
// Oba hráči mají stejný klíč zápasu (seed), obtížnost a jazyk; zadání všech kol si každý
// vytvoří sám, deterministicky. Přes síť se posílají jen výsledky kol.
import { MATCH, GEN_V, DICT_V } from './data.js';
import { numConfig, generate } from './gen.js';
import { letters } from './words.js';
import { rng, hashStr } from './util.js';

export const roundType = (i) => (i % 2 === 0 ? 'num' : 'word');
export const roundSeed = (seed, i) => hashStr(`match|${seed}|${i}|${GEN_V}|${DICT_V}`);

// zadání kola i; m = { seed, level, lang }, common = běžná slova jazyka (jen pro Slova)
export function roundPuzzle(m, i, common) {
  const lv = MATCH.levels[m.level];
  const r = rng(roundSeed(m.seed, i));
  return roundType(i) === 'num'
    ? generate(numConfig(lv.num[0], lv.num[1], MATCH.ops), r)
    : letters(lv.word, m.lang, common, r);
}

// Výsledek hráče v kole: Čísla { ok, t } (vyřešeno, čas v ms), Slova { len, t } (délka
// nejdelšího uznaného slova, čas jeho odeslání). Vrací 1 = vyhrál a, -1 = vyhrál b, 0 = remíza.
export function compare(type, a, b) {
  if (type === 'num') {
    if (a.ok !== b.ok) return a.ok ? 1 : -1;
    if (!a.ok) return 0;
  } else {
    if (a.len !== b.len) return a.len > b.len ? 1 : -1;
    if (!a.len) return 0;
  }
  return a.t === b.t ? 0 : a.t < b.t ? 1 : -1;
}

// stav zápasu: výsledky obou hráčů po kolech; hráč 0 = já, 1 = soupeř
export class Match {
  constructor(m) {
    this.m = m; // { seed, level, lang }
    this.res = [[], []];
  }
  set(p, i, r) { this.res[p][i] = r; }
  has(p, i) { return this.res[p][i] !== undefined; }
  // vítěz kola: 0 = já, 1 = soupeř, -1 = remíza, null = kolo ještě nemá oba výsledky
  winner(i) {
    if (!this.has(0, i) || !this.has(1, i)) return null;
    const c = compare(roundType(i), this.res[0][i], this.res[1][i]);
    return c > 0 ? 0 : c < 0 ? 1 : -1;
  }
  // body: výhra v kole = 1 bod
  score() {
    const s = [0, 0];
    for (let i = 0; i < MATCH.rounds; i++) { const w = this.winner(i); if (w === 0 || w === 1) s[w]++; }
    return s;
  }
  done() { return this.winner(MATCH.rounds - 1) !== null; }
}
