import { WORD_LEVELS, WORD_DAILY, WORD_LEN, VOWELS, LETTER_FREQ, DICT_V } from './data.js';
import { rng, pick, shuffle, hashStr } from './util.js';

// ---------- písmena ----------
// počty písmen ve slově / v zadání
function counts(chars) {
  const m = new Map();
  for (const c of chars) m.set(c, (m.get(c) || 0) + 1);
  return m;
}

// jde slovo složit z písmen? (každé písmeno nejvýš tolikrát, kolikrát je v zadání)
export function canBuild(word, letters) {
  const m = counts(letters);
  for (const c of word) {
    const k = m.get(c);
    if (!k) return false;
    m.set(c, k - 1);
  }
  return true;
}

// vážený výběr písmene podle četnosti; only: jen samohlásky (true) / souhlásky (false)
// skip: písmena, která se nevybírají (vzácná písmena v lehkých úrovních postupu)
function letter(lang, r, only, skip = '') {
  const v = VOWELS[lang];
  const opts = Object.entries(LETTER_FREQ[lang]).filter(([c]) => v.includes(c) === only && !skip.includes(c));
  let x = r() % opts.reduce((s, [, f]) => s + f, 0);
  for (const [c, f] of opts) { if (x < f) return c; x -= f; }
  return opts[0][0];
}

// Zadání: nosné slovo z běžných slov + doplněná písmena, zamíchané.
// common: pole běžných slov (dict/<jazyk>-common.txt). Náhoda jen přes r.
export function letters(lv, lang, common, r) {
  if (typeof lv === 'string') lv = WORD_LEVELS[lv];
  const [lo, hi] = lv.carrier;
  const pool = common.filter((w) => w.length >= lo && w.length <= hi);
  const carrier = pick(r, pool);
  const out = [...carrier];
  const v = VOWELS[lang];
  while (out.length < lv.n) {
    const nv = out.filter((c) => v.includes(c)).length;
    const pct = (nv * 100) / (out.length + 1);
    // drží podíl samohlásek v rozsahu; uvnitř rozsahu podle běžné četnosti (zhruba 2 : 3)
    const vowel = pct < lv.vowels[0] ? true : (nv + 1) * 100 / (out.length + 1) > lv.vowels[1] ? false : r() % 5 < 2;
    out.push(letter(lang, r, vowel, lv.skip));
  }
  return { letters: shuffle(r, out), carrier, limit: lv.limit };
}

export const dailySeed = (date, lang) => hashStr(`word|${lang}|${date}|${DICT_V}`);
export const dailyLetters = (date, lang, common) => letters(WORD_LEVELS[WORD_DAILY], lang, common, rng(dailySeed(date, lang)));

// nejdelší slova, která jdou z písmen složit (nejvýš max kusů)
export function best(lettersArr, dict, max = 5) {
  let len = 0, out = [];
  for (const w of dict) {
    if (w.length < len || !canBuild(w, lettersArr)) continue;
    if (w.length > len) { len = w.length; out = []; }
    if (out.length < max) out.push(w);
  }
  return out;
}

// ---------- kolo hry Slova ----------
// Čas dostává zvenku (now v ms), DOM nezná. status: 'play' | 'done' | 'timeout'
export class WordGame {
  constructor({ letters: ls, limit = 0 }, now = 0) {
    this.letters = ls.slice();
    this.tiles = ls.map((ch, id) => ({ id, ch })); // pořadí dlaždic (mění Zamíchat)
    this.word = [];   // id dlaždic ve skládaném slově
    this.found = [];  // uznaná slova { w, t } v pořadí odeslání
    this.limit = limit * 1000;
    this.status = 'play';
    this.t0 = now;
    this.tEnd = null;
  }

  elapsed(now) { return (this.tEnd ?? now) - this.t0; }
  left(now) { return this.limit ? Math.max(0, this.limit - this.elapsed(now)) : Infinity; }
  tick(now) {
    if (this.status !== 'play' || !this.limit || now - this.t0 < this.limit) return false;
    this.status = 'timeout';
    this.tEnd = this.t0 + this.limit;
    return true;
  }

  text() { return this.word.map((id) => this.letters[id]).join(''); }
  used(id) { return this.word.includes(id); }

  add(id) {
    if (this.status !== 'play' || this.used(id) || !this.tiles.some((t) => t.id === id)) return false;
    this.word.push(id);
    return true;
  }
  remove(pos) { // vrátí písmeno na pozici pos ve slově
    if (this.status !== 'play' || pos < 0 || pos >= this.word.length) return false;
    this.word.splice(pos, 1);
    return true;
  }
  clear() { if (this.status === 'play') this.word = []; }
  shuffle(r) { if (this.status === 'play') this.tiles = shuffle(r, this.tiles); }

  // odešle skládané slovo; reason: 'over' | 'short' | 'dict' | 'dup'
  submit(dict, now) {
    if (this.tick(now) || this.status !== 'play') return { ok: false, reason: 'over' };
    const w = this.text();
    if (w.length < WORD_LEN[0]) return { ok: false, reason: 'short', w };
    if (this.found.some((f) => f.w === w)) { this.word = []; return { ok: false, reason: 'dup', w }; }
    if (!dict.has(w)) return { ok: false, reason: 'dict', w };
    this.found.push({ w, t: now - this.t0 });
    this.word = [];
    return { ok: true, w };
  }

  finish(now) {
    if (this.status !== 'play') return false;
    this.status = 'done';
    this.tEnd = now;
    return true;
  }

  // nejlepší: nejdelší, při shodě dříve odeslané
  best() {
    return this.found.reduce((b, f) => (!b || f.w.length > b.w.length ? f : b), null);
  }
}
