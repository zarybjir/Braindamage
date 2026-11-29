import { NUM_LEVELS, NUM_SIZES, NUM_CANDIDATES, NUM_DAILY, OPS, GEN_V } from './data.js';
import { rng, ri, pick, shuffle, hashStr } from './util.js';
import { analyze, moves } from './solver.js';

// Povolené operace musí obsahovat + nebo ×, jinak nejde spolehlivě tvořit zadání.
export const opsValid = (ops) => ops.includes('+') || ops.includes('*');

// nastavení zadání z voleb hráče
export function numConfig(level, size, ops) {
  const lv = NUM_LEVELS[level], sz = NUM_SIZES[size];
  return {
    n: lv.n, rank: lv.rank, limit: lv.limit, target: sz.target,
    small: sz.small, big: sz.big, bigN: Math.min(sz.bigN, lv.n - 2),
    ops: OPS.filter((o) => ops.includes(o)).join(''),
  };
}

function pickNums(c, r) {
  const out = [];
  for (let k = 0; k < c.n; k++) out.push(k < c.bigN ? pick(r, c.big) : ri(r, c.small[0], c.small[1]));
  return out.sort((x, y) => x - y);
}

// náhodné odehrání: vrátí výsledky všech tahů v pořadí (každý jistě má řešení)
function walk(nums, ops, r) {
  let s = nums;
  const out = [];
  while (s.length > 1) {
    const m = moves(s, ops);
    if (!m.length) break;
    const [i, j, , , , v] = pick(r, m);
    out.push(v);
    s = s.filter((_, k) => k !== i && k !== j).concat(v).sort((x, y) => x - y);
  }
  return out;
}

const TRIES = 400;

// Zadání podle nastavení c (z numConfig). Náhoda jen přes r.
// Posbírá NUM_CANDIDATES řešitelných zadání s cílem v rozsahu, seřadí je podle počtu cest
// k řešení a vybere podle c.rank. Cílem je výsledek posledního tahu náhodného odehrání, které
// spojilo všechna čísla; když s omezenými operacemi v rozsahu nevychází, vezme se i cíl mimo
// rozsah (do 999 999 – hranice mezivýsledků řešiče).
export function generate(c, r) {
  if (!opsValid(c.ops)) throw new Error('ops');
  const cands = [];
  const [tLo, tHi] = c.target;
  const fits = (t, lo, hi) => t >= lo && t <= hi;
  for (let k = 0; k < TRIES * 3 && cands.length < NUM_CANDIDATES; k++) {
    if (k % TRIES === 0 && k && cands.length) break; // něco už je, víc pokusů nestojí za čas
    const nums = pickNums(c, r);
    const res = walk(nums, c.ops, r);
    if (res.length !== c.n - 1) continue; // odehrání se zaseklo – nepoužilo všechna čísla
    const t = res.at(-1);
    if (t < 2 || nums.includes(t) || (k < TRIES * 2 ? !fits(t, tLo, tHi) : t > 999999)) continue;
    const a = analyze(nums, t, c.ops);
    if (a) cands.push({ nums, target: t, solution: a.steps, paths: a.paths });
  }
  if (!cands.length) throw new Error('gen');
  cands.sort((x, y) => y.paths - x.paths); // od nejlehčího
  const g = cands[Math.floor((c.rank * (cands.length - 1) + 50) / 100)];
  return { ...g, nums: shuffle(r, g.nums), ops: c.ops, limit: c.limit };
}

// číslo dne: stejné pro všechny podle data v Praze
// Těžká obtížnost má původní tvar semínka, aby se dosavadní číslo dne nezměnilo.
export const dailySeed = (date, dl = 'hard') => hashStr(dl === 'hard' ? `num|${date}|${GEN_V}` : `num|${dl}|${date}|${GEN_V}`);
export function daily(date, dl = 'hard') {
  const d = NUM_DAILY[dl];
  return generate(numConfig(d.level, d.size, d.ops), rng(dailySeed(date, dl)));
}
