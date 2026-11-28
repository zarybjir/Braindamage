// ---------- postup: hvězdy a odemykání ----------
// Bez DOM, testuje se v Node. stars = { [index úrovně]: 0–3 } (nejlepší dosažené).
import { LEVELS } from './levels.js';
import { NUM_STARS, CHAPTER, CHAPTER_NEED } from './data.js';

export const COUNT = LEVELS.length;
export const chapters = () => Math.ceil(COUNT / CHAPTER);

// Čísla: 3 ★ do limitu × NUM_STARS[0] %, 2 ★ do × NUM_STARS[1] %, 1 ★ vyřešeno
export const numLimits = (limit) => NUM_STARS.map((p) => limit * 10 * p); // ms
export function numStars(r, limit) {
  if (!r.ok) return 0;
  const [l3, l2] = numLimits(limit);
  return r.t <= l3 ? 3 : r.t <= l2 ? 2 : 1;
}

// Slova: podle délky nejdelšího uznaného slova vůči nejdelšímu možnému L
export function wordStars(len, L) {
  if (len >= L) return 3;
  if (len >= L - 1) return 2;
  if (len >= L - 2 && len >= 3) return 1;
  return 0;
}

const get = (stars, i) => stars[i] || 0;
export const total = (stars) => Object.values(stars).reduce((s, x) => s + x, 0);
export const chapterStars = (stars, c) => {
  let s = 0;
  for (let i = c * CHAPTER; i < Math.min(COUNT, (c + 1) * CHAPTER); i++) s += get(stars, i);
  return s;
};

// úroveň je odemčená, když má předchozí aspoň 1 ★; první úroveň kapitoly navíc potřebuje
// CHAPTER_NEED hvězd v předchozí kapitole
export function unlocked(stars, i) {
  if (i <= 0) return true;
  if (i >= COUNT || !get(stars, i - 1)) return false;
  if (i % CHAPTER === 0) return chapterStars(stars, i / CHAPTER - 1) >= CHAPTER_NEED;
  return true;
}
// proč je úroveň zamčená: 'prev' (předchozí bez hvězdy), 'chapter' (málo hvězd v kapitole), null
export function lockReason(stars, i) {
  if (unlocked(stars, i)) return null;
  return get(stars, i - 1) && i % CHAPTER === 0 ? 'chapter' : 'prev';
}

// kde pokračovat: první odemčená úroveň bez hvězdy, jinak první odemčená bez 3 ★, jinak poslední
export function nextLevel(stars) {
  let last = 0;
  for (let i = 0; i < COUNT && unlocked(stars, i); i++) {
    if (!get(stars, i)) return i;
    last = i;
  }
  for (let i = 0; i <= last; i++) if (get(stars, i) < 3) return i;
  return last;
}

// zapíše výsledek, nechá lepší z obou; vrací nový objekt
export const record = (stars, i, s) => ({ ...stars, [i]: Math.max(get(stars, i), s) });
