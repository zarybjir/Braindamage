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

// náhodná písmena podle četnosti v jazyce; drží podíl samohlásek v rozsahu lv.vowels
// a nejvýš 2 stejná písmena
function draw(lv, lang, r) {
  const out = [];
  const v = VOWELS[lang];
  while (out.length < lv.n) {
    const nv = out.filter((c) => v.includes(c)).length;
    const pct = (nv * 100) / (out.length + 1);
    // uvnitř rozsahu podle běžné četnosti (zhruba 2 : 3)
    const vowel = pct < lv.vowels[0] ? true : (nv + 1) * 100 / (out.length + 1) > lv.vowels[1] ? false : r() % 5 < 2;
    const c = letter(lang, r, vowel, lv.skip);
    if (out.filter((x) => x === c).length < 2) out.push(c);
  }
  return shuffle(r, out);
}

// Zadání: náhodná písmena; losuje se znovu, dokud z nich nejde složit běžné slovo délky
// lv.goal[0]–lv.goal[1] (common = pole běžných slov). Vrací i nejdelší běžná slova (goal)
// a jejich délku L – podle ní se v úrovních počítají hvězdy. Náhoda jen přes r.
export function letters(lv, lang, common, r) {
  if (typeof lv === 'string') lv = WORD_LEVELS[lv];
  const [lo, hi] = lv.goal;
  const pool = common.filter((w) => w.length <= lv.n);
  let g = null;
  for (let k = 0; k < (lv.tries || 400); k++) {
    const ls = draw(lv, lang, r);
    const goal = best(ls, pool, 1000);
    const L = goal.length ? goal[0].length : 0;
    if (L >= lo && L <= hi) return { letters: ls, goal, L, limit: lv.limit };
    if (!g || L > g.L) g = { letters: ls, goal, L, limit: lv.limit }; // nejlepší pokus pro případ nouze
  }
  return g;
}

// Těžká obtížnost má původní tvar semínka, aby se dosavadní slovo dne nezměnilo.
export const dailySeed = (date, lang, dl = 'hard') =>
  hashStr(dl === 'hard' ? `word|${lang}|${date}|${DICT_V}` : `word|${lang}|${dl}|${date}|${DICT_V}`);
export function dailyLetters(date, lang, common, dl = 'hard') {
  const d = WORD_DAILY[dl];
  return letters({ ...WORD_LEVELS[d.level], goal: d.goal, tries: d.tries }, lang, common, rng(dailySeed(date, lang, dl)));
}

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

// ---------- výběr písmen hráčem (volná hra) ----------
// Hráč volí souhlásku nebo samohlásku, písmeno daného druhu je náhodné podle četnosti.
export const isVowel = (lang, c) => VOWELS[lang].includes(c);

// smí se teď vybrat samohláska (vowel = true) / souhláska? Zbylá místa musí stačit na to, aby
// od každého druhu bylo aspoň min písmen.
export function canPick(n, picked, vowel, lang, min) {
  const left = n - picked.length - 1;
  if (left < 0) return false;
  const nv = picked.filter((c) => isVowel(lang, c)).length + (vowel ? 1 : 0);
  const nc = picked.length + 1 - nv;
  return Math.max(0, min - nv) + Math.max(0, min - nc) <= left;
}

// náhodné písmeno daného druhu; nejvýš 2 stejná ve výběru
export function pickLetter(lang, vowel, picked, r) {
  for (;;) {
    const c = letter(lang, r, vowel);
    if (picked.filter((x) => x === c).length < 2) return c;
  }
}
