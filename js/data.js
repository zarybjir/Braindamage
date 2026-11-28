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

// ---------- Slova ----------
export const ALPHABET = {
  cs: [...'aábcčdďeéěfghiíjklmnňoópqrřsštťuúůvwxyýzž'],
  en: [...'abcdefghijklmnopqrstuvwxyz'],
};
export const VOWELS = { cs: 'aáeéěiíoóuúůyý', en: 'aeiou' };
export const WORD_LEN = [3, 10]; // délka uznávaných slov
// n: počet písmen, carrier: délka nosného slova, vowels: podíl samohlásek v % (min, max)
export const WORD_LEVELS = {
  easy:   { n: 7,  carrier: [5, 6], limit: 90, vowels: [35, 55] },
  medium: { n: 8,  carrier: [6, 7], limit: 75, vowels: [35, 55] },
  hard:   { n: 10, carrier: [8, 9], limit: 60, vowels: [35, 50] },
};
export const WORD_DAILY = 'hard';
// četnost písmen v běžných slovech v tisícinách – vypisuje ji tools/dict.js
export const LETTER_FREQ = {
  cs: {"a":75,"á":25,"b":16,"c":23,"č":12,"d":35,"ď":1,"e":68,"é":3,"ě":12,"f":4,"g":4,"h":19,"i":42,"í":45,"j":11,"k":43,"l":41,"m":24,"n":71,"ň":1,"o":79,"ó":1,"p":38,"q":1,"r":44,"ř":13,"s":39,"š":9,"t":69,"ť":1,"u":27,"ú":2,"ů":2,"v":44,"w":1,"x":1,"y":10,"ý":17,"z":23,"ž":8},
  en: {"a":82,"b":19,"c":44,"d":38,"e":118,"f":16,"g":28,"h":25,"i":80,"j":2,"k":10,"l":52,"m":30,"n":68,"o":65,"p":32,"q":2,"r":77,"s":57,"t":73,"u":34,"v":13,"w":11,"x":3,"y":19,"z":2},
};
