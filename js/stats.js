// ---------- statistiky a odznaky (bez DOM, testuje se v Node) ----------
// stats = { num: { [obtížnost]: { played, solved, best, sum } },
//           word: { [jazyk-obtížnost]: { played, bestLen, bestWord, sumLen } },
//           rapid: { num, word }, match: { played, won }, hist: { num: [ms|0], word: [délka] } }
import { CHAPTER } from './data.js';

const HIST = 20; // kolik posledních her volné hry se pamatuje pro graf

export function record(stats, e) {
  const s = { num: {}, word: {}, rapid: { num: 0, word: 0 }, match: { played: 0, won: 0 }, hist: { num: [], word: [] }, ...stats };
  if (e.kind === 'free' && e.game === 'num') {
    const x = s.num[e.level] ||= { played: 0, solved: 0, best: 0, sum: 0 };
    x.played++;
    if (e.ok) { x.solved++; x.sum += e.t; x.best = x.best ? Math.min(x.best, e.t) : e.t; }
    s.hist.num = [...s.hist.num, e.ok ? e.t : 0].slice(-HIST);
  }
  if (e.kind === 'free' && e.game === 'word') {
    const x = s.word[`${e.lang}-${e.level}`] ||= { played: 0, bestLen: 0, bestWord: '', sumLen: 0 };
    x.played++;
    x.sumLen += e.len;
    if (e.len > x.bestLen) { x.bestLen = e.len; x.bestWord = e.w; }
    s.hist.word = [...s.hist.word, e.len].slice(-HIST);
  }
  if (e.kind === 'match') s.match = { played: s.match.played + 1, won: s.match.won + (e.won ? 1 : 0) };
  return s;
}

// ---------- odznaky ----------
// ctx = { e: událost, stats, stars: hvězdy úrovní, streak: série zadání dne }
const run3 = (stars, n) => { // n úrovní za sebou se 3 ★
  let r = 0;
  for (let i = 0; i < 200; i++) { r = stars[i] === 3 ? r + 1 : 0; if (r >= n) return true; }
  return false;
};
const sumStars = (stars) => Object.values(stars).reduce((a, b) => a + b, 0);

export const BADGES = [
  { id: 'first', ok: ({ e }) => e.game === 'num' && (e.ok || e.stars > 0) },
  { id: 'word7', ok: ({ e }) => e.game === 'word' && e.len >= 7 },
  { id: 'word9', ok: ({ e }) => e.game === 'word' && e.len >= 9 },
  { id: 'clean', ok: ({ e }) => e.kind === 'free' && e.game === 'num' && e.ok && ['hard', 'expert'].includes(e.level) && !e.undos && !e.hints },
  { id: 'speed', ok: ({ e }) => e.kind === 'free' && e.game === 'num' && e.ok && e.level !== 'easy' && e.t <= 15000 },
  { id: 'expert', ok: ({ e }) => e.kind === 'free' && e.game === 'num' && e.ok && e.level === 'expert' },
  { id: 'stars10', ok: ({ stars }) => run3(stars, CHAPTER) },
  { id: 'level50', ok: ({ stars }) => stars[49] > 0 },
  { id: 'level200', ok: ({ stars }) => stars[199] > 0 },
  { id: 'stars300', ok: ({ stars }) => sumStars(stars) >= 300 },
  { id: 'streak7', ok: ({ streak }) => streak >= 7 },
  { id: 'rapid10', ok: ({ e }) => e.kind === 'rapid' && e.score >= 10 },
  { id: 'match', ok: ({ e }) => e.kind === 'match' && e.won },
];

// nově získané odznaky (id), které ještě nejsou v have
export const newBadges = (have, ctx) => BADGES.filter((b) => !have[b.id] && b.ok(ctx)).map((b) => b.id);
