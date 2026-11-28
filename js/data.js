// ---------- verze ----------
export const APP_NAME = 'Braindamage';
export const APP_V = '0.10'; // = versionName v app/build.gradle.kts
export const WEB_URL = 'https://zarybjir.github.io/Braindamage/'; // webová verze (odkaz pro soupeře z aplikace)
export const GEN_V = 4;  // změna generátoru nebo řešiče čísel → zvýšit (mění číslo dne)
export const DICT_V = 1; // změna seznamů slov nebo generátoru písmen → zvýšit

// ---------- Čísla ----------
export const OPS = ['+', '-', '*', '/'];
export const OP_SIGN = { '+': '+', '-': '−', '*': '×', '/': '÷' };

// Zadání určují tři nezávislé volby: obtížnost, velikost čísel a povolené operace.
// Obtížnost: n – počet čísel, rank – kterého z NUM_CANDIDATES kandidátů vybrat po seřazení
// podle počtu cest k řešení (0 = nejvíc cest, nejlehčí; 100 = nejméně cest), limit v sekundách.
export const NUM_LEVELS = {
  easy:   { n: 4, rank: 0,   limit: 60 },
  medium: { n: 5, rank: 35,  limit: 120 },
  hard:   { n: 6, rank: 70,  limit: 180 },
  expert: { n: 6, rank: 100, limit: 240 },
};
// Velikost: small – rozsah běžných čísel, big + bigN – kolik čísel je z výčtu větších, target – cíl
export const NUM_SIZES = {
  small:  { small: [1, 10], big: [], bigN: 0, target: [10, 99] },
  medium: { small: [1, 10], big: [12, 15, 20, 25], bigN: 1, target: [30, 300] },
  large:  { small: [1, 12], big: [15, 20, 30, 40, 60, 80], bigN: 2, target: [100, 999] },
};
export const NUM_CANDIDATES = 8;
export const NUM_DAILY = { level: 'expert', size: 'large', ops: '+-*/' };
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

// ---------- Zápas dvou hráčů ----------
// kola se střídají: sudá Čísla, lichá Slova; obtížnost zápasu se volí při založení
export const MATCH = {
  rounds: 10,
  ops: '+-*/',
  levels: {
    easy:   { num: ['easy', 'small'], word: 'easy' },
    medium: { num: ['medium', 'medium'], word: 'medium' },
    hard:   { num: ['hard', 'large'], word: 'hard' },
  },
};
// četnost písmen v běžných slovech v tisícinách – vypisuje ji tools/dict.js
export const LETTER_FREQ = {
  cs: {"a":75,"á":25,"b":16,"c":23,"č":12,"d":35,"ď":1,"e":68,"é":3,"ě":12,"f":4,"g":4,"h":19,"i":42,"í":45,"j":11,"k":43,"l":41,"m":24,"n":71,"ň":1,"o":79,"ó":1,"p":38,"q":1,"r":44,"ř":13,"s":39,"š":9,"t":69,"ť":1,"u":27,"ú":2,"ů":2,"v":44,"w":1,"x":1,"y":10,"ý":17,"z":23,"ž":8},
  en: {"a":82,"b":19,"c":44,"d":38,"e":118,"f":16,"g":28,"h":25,"i":80,"j":2,"k":10,"l":52,"m":30,"n":68,"o":65,"p":32,"q":2,"r":77,"s":57,"t":73,"u":34,"v":13,"w":11,"x":3,"y":19,"z":2},
};
