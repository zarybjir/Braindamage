import { calc } from './solver.js';

// ---------- kolo hry Čísla ----------
// Čas dostává zvenku (now v ms), DOM nezná.
// status: 'play' | 'won' | 'timeout'
export class Game {
  constructor({ nums, target, ops, limit = 0 }, now = 0) {
    this.target = target;
    this.ops = ops;
    this.limit = limit * 1000; // 0 = bez limitu
    this.start0 = nums.map((v, id) => ({ id, v }));
    this.nextId = nums.length;
    this.tiles = this.start0.slice();
    this.steps = [];
    this.undos = 0;
    this.status = 'play';
    this.t0 = now;
    this.tEnd = null;
  }

  elapsed(now) { return (this.tEnd ?? now) - this.t0; }
  left(now) { return this.limit ? Math.max(0, this.limit - this.elapsed(now)) : Infinity; }

  // kontrola vypršení, volá se z překreslování; vrací true, když právě vypršel čas
  tick(now) {
    if (this.status !== 'play' || !this.limit || now - this.t0 < this.limit) return false;
    this.status = 'timeout';
    this.tEnd = this.t0 + this.limit;
    return true;
  }

  // sloučí dlaždice aId op bId; vrací { ok, reason } – reason: 'over' | 'tile' | 'op' | 'neg' | 'div' | 'zero'
  move(aId, op, bId, now) {
    if (this.tick(now) || this.status !== 'play') return { ok: false, reason: 'over' };
    const ia = this.tiles.findIndex((t) => t.id === aId);
    const ib = this.tiles.findIndex((t) => t.id === bId);
    if (ia < 0 || ib < 0 || ia === ib) return { ok: false, reason: 'tile' };
    if (!this.ops.includes(op)) return { ok: false, reason: 'op' };
    const a = this.tiles[ia].v, b = this.tiles[ib].v;
    const r = calc(op, a, b);
    if (!r) return { ok: false, reason: op === '/' ? 'div' : op === '-' ? (a === b ? 'zero' : 'neg') : 'op' };
    const tile = { id: this.nextId++, v: r };
    const prev = this.tiles;
    this.tiles = prev.filter((_, k) => k !== ia && k !== ib);
    this.tiles.splice(Math.min(ia, ib), 0, tile); // výsledek na místo levější dlaždice
    this.steps.push({ a, op, b, r, id: tile.id, prev });
    if (this.tiles.length === 1 && r === this.target) { // použita všechna čísla
      this.status = 'won';
      this.tEnd = now;
    }
    return { ok: true, tile };
  }

  undo() {
    if (this.status !== 'play' || !this.steps.length) return false;
    this.tiles = this.steps.pop().prev;
    this.undos++;
    return true;
  }

  reset() {
    if (this.status !== 'play' || !this.steps.length) return false;
    this.tiles = this.start0.slice();
    this.steps = [];
    this.undos++;
    return true;
  }

  // kroky bez vnitřních údajů – pro uložení a odeslání na server
  log() { return this.steps.map(({ a, op, b }) => [a, op, b]); }
}

// přehraje uložené kroky [a, op, b] nad zadáním; vrací true, když vedou k cíli
// (server tím ověřuje výsledek čísla dne)
export function verify(nums, target, ops, log) {
  const pool = [...nums];
  for (const [a, op, b] of log) {
    if (!ops.includes(op)) return false;
    const ia = pool.indexOf(a);
    if (ia < 0) return false;
    pool.splice(ia, 1);
    const ib = pool.indexOf(b);
    if (ib < 0) return false;
    pool.splice(ib, 1);
    const r = calc(op, a, b);
    if (!r) return false;
    pool.push(r);
  }
  return pool.length === 1 && pool[0] === target;
}
