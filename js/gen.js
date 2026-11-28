import { NUM_LEVELS, NUM_DAILY, OPS, GEN_V } from './data.js';
import { rng, ri, pick, shuffle, hashStr } from './util.js';
import { analyze, moves } from './solver.js';

// Povolené operace musí obsahovat + nebo ×, jinak nejde spolehlivě tvořit zadání.
export const opsValid = (ops) => ops.includes('+') || ops.includes('*');

function pickNums(lv, r) {
  const out = [];
  for (const [n, a, b] of lv.pick)
    for (let k = 0; k < n; k++) out.push(Array.isArray(a) ? pick(r, a) : ri(r, a, b));
  return out.sort((x, y) => x - y);
}

// náhodné odehrání: vrátí výsledek posledního tahu (cíl, který jistě má řešení), nebo 0
function walk(nums, ops, r) {
  let s = nums;
  while (s.length > 1) {
    const m = moves(s, ops);
    if (!m.length) return 0;
    const [i, j, , , , v] = pick(r, m);
    s = s.filter((_, k) => k !== i && k !== j).concat(v).sort((x, y) => x - y);
  }
  return s[0];
}

const TRIES = 300;

// Zadání pro obtížnost lv a povolené operace ops (řetězec, např. '+-*').
// Náhoda jen přes r. Když se v TRIES pokusech nenajde zadání v rozsahu cíle a hodnocení
// (např. kvůli omezeným operacím), rozsah hodnocení se pustí a pak i rozsah cíle.
export function generate(lv, ops, r) {
  if (typeof lv === 'string') lv = NUM_LEVELS[lv];
  ops = OPS.filter((o) => ops.includes(o)).join('');
  if (!opsValid(ops)) throw new Error('ops');
  const [tLo, tHi] = lv.target;
  for (let k = 0; k < TRIES * 3; k++) {
    const strict = k < TRIES, inRange = k < TRIES * 2;
    const nums = pickNums(lv, r);
    const t = walk(nums, ops, r);
    if (t < 2 || t > 9999 || (inRange && (t < tLo || t > tHi))) continue;
    if (nums.includes(t)) continue;
    const a = analyze(nums, t, ops);
    if (!a) continue;
    if (strict && (a.paths < lv.paths[0] || a.paths > lv.paths[1])) continue;
    return { nums: shuffle(r, nums), target: t, ops, limit: lv.limit, solution: a.steps, paths: a.paths };
  }
  throw new Error('gen'); // nastane jen u nesmyslné obtížnosti
}

// číslo dne: stejné pro všechny podle data v Praze
export const dailySeed = (date) => hashStr(`num|${date}|${GEN_V}`);
export function daily(date) {
  const lv = NUM_LEVELS[NUM_DAILY];
  return generate(lv, OPS.join(''), rng(dailySeed(date)));
}
