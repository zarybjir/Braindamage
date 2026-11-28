// ---------- verze ----------
export const APP_NAME = 'Braindamage';
export const APP_V = '0.1';
export const GEN_V = 2;  // změna generátoru nebo řešiče čísel → zvýšit (mění číslo dne)
export const DICT_V = 1; // změna seznamů slov nebo generátoru písmen → zvýšit

// ---------- Čísla ----------
export const OPS = ['+', '-', '*', '/'];
export const OP_SIGN = { '+': '+', '-': '−', '*': '×', '/': '÷' };

// pick: skupiny čísel [počet, min, max] nebo [počet, [výčet]]
// paths: povolený rozsah počtu cest k řešení (méně cest = těžší), viz solver.js
// orientačně u 6 čísel se všemi operacemi: 10 % zadání má do 130 cest, medián kolem 550
export const NUM_LEVELS = {
  easy:   { n: 4, pick: [[4, 1, 15]], ops: '+-', target: [10, 50], limit: 60, paths: [6, Infinity] },
  medium: { n: 5, pick: [[4, 1, 10], [1, [12, 15, 20, 25]]], ops: '+-*', target: [50, 300], limit: 120, paths: [10, Infinity] },
  hard:   { n: 6, pick: [[4, 1, 12], [2, [15, 20, 30, 40, 60]]], ops: '+-*/', target: [100, 999], limit: 180, paths: [130, Infinity] },
  expert: { n: 6, pick: [[4, 1, 12], [2, [15, 20, 30, 40, 60]]], ops: '+-*/', target: [100, 999], limit: 240, paths: [1, 130] },
};
export const NUM_DAILY = 'expert';
export const DAILY_MAX_MS = 10 * 60 * 1000;
