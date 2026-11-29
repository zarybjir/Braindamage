// ---------- verze ----------
export const APP_NAME = 'Braindamage';
export const APP_V = '0.16'; // = versionName v app/build.gradle.kts
export const WEB_URL = 'https://zarybjir.github.io/Braindamage/'; // webová verze (odkaz pro soupeře z aplikace)
export const GEN_V = 4;  // změna generátoru nebo řešiče čísel → zvýšit (mění číslo dne)
export const DICT_V = 3; // změna seznamů slov, generátoru písmen nebo cíle slova dne → zvýšit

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
// Zadání dne má tři obtížnosti; každá je samostatné zadání s vlastním pokusem.
// Těžká = původní zadání dne (stejné semínko, viz dailySeed v gen.js a words.js).
export const DAILY_LEVELS = ['easy', 'medium', 'hard'];
// Číslo dne: obtížnost a velikost čísel z tabulek výše, operace, limit v minutách (pak se pokus uzavře)
export const NUM_DAILY = {
  easy:   { level: 'easy', size: 'small', ops: '+-*/', min: 15 },
  medium: { level: 'medium', size: 'medium', ops: '+-*/', min: 20 },
  hard:   { level: 'expert', size: 'large', ops: '+-*/', min: 30 },
};

// ---------- Slova ----------
export const ALPHABET = {
  cs: [...'aábcčdďeéěfghiíjklmnňoópqrřsštťuúůvwxyýzž'],
  en: [...'abcdefghijklmnopqrstuvwxyz'],
};
export const VOWELS = { cs: 'aáeéěiíoóuúůyý', en: 'aeiou' };
export const WORD_LEN = [3, 10]; // délka uznávaných slov
// n: počet písmen, goal: požadovaná délka nejdelšího běžného slova, které z náhodných písmen jde
// složit (jinak se losuje znovu), vowels: podíl samohlásek v % (min, max)
export const WORD_LEVELS = {
  easy:   { n: 7,  goal: [5, 7], limit: 90, vowels: [35, 55] },
  medium: { n: 8,  goal: [6, 8], limit: 75, vowels: [35, 55] },
  hard:   { n: 10, goal: [7, 10], limit: 60, vowels: [35, 50] },
};
// Slovo dne: obtížnost z WORD_LEVELS (počet písmen, limit) a přísnější cíl – z písmen musí jít složit
// běžné slovo délky goal: aspoň všechna písmena − 2, u lehké − 1. tries: kolikrát nejvýš losovat
// (běžně stačí desítky, česká Těžká potřebuje nejvíc, medián 23).
export const WORD_DAILY = {
  easy:   { level: 'easy', goal: [6, 7], tries: 2000 },
  medium: { level: 'medium', goal: [6, 8], tries: 2000 },
  hard:   { level: 'hard', goal: [8, 10], tries: 2000 },
};
// volná hra Slova: hráč volí souhlásky a samohlásky, nejméně PICK_MIN od každého druhu
export const PICK_MIN = 2;

// ---------- Postup (200 úrovní) ----------
// Úrovně jsou pevná data v js/levels.js, která vyrábí tools/levels.js podle této tabulky.
// Změna tabulky se projeví až novým vygenerováním úrovní (a tím se změní hrané úrovně).
// Liché úrovně Čísla, sudé Slova. 10 etap po 20 úrovních.
// num: [čísel, velikost, operace, rank (0 nejlehčí … 100), limit s]
// word: [písmen, délka nejdelšího běžného slova min–max, z kolika nejčastějších slov se běžná
//        slova berou, rank (0 = víc slov maximální délky … 100 = jediné), limit s, vzácná písmena]
export const PROG = [
  { num: [3, 'small', '+-', 0, 60],     word: [6, [4, 5], 1500, 0, 120, false] },
  { num: [4, 'small', '+-', 0, 60],     word: [6, [5, 5], 2500, 10, 110, false] },
  { num: [4, 'small', '+-*', 20, 90],   word: [7, [5, 6], 3500, 20, 100, false] },
  { num: [4, 'medium', '+-*', 40, 90],  word: [7, [5, 6], 5000, 30, 95, true] },
  { num: [5, 'medium', '+-*', 30, 120], word: [8, [6, 7], 6500, 40, 90, true] },
  { num: [5, 'medium', '+-*/', 50, 120], word: [8, [6, 7], 8000, 50, 85, true] },
  { num: [5, 'large', '+-*/', 50, 150], word: [9, [7, 8], 10000, 60, 80, true] },
  { num: [6, 'large', '+-*/', 50, 180], word: [9, [7, 8], 12000, 70, 75, true] },
  { num: [6, 'large', '+-*/', 80, 210], word: [10, [7, 9], 14000, 85, 70, true] },
  { num: [6, 'large', '+-*/', 100, 240], word: [10, [8, 10], 20000, 100, 60, true] },
];
export const PROG_STAGE = 20;   // úrovní v etapě
export const CHAPTER = 10;      // úrovní v kapitole
export const RULE_EVERY = 5;    // každá 5. úroveň má pravidlo navíc (viz tools/levels.js)
export const CHAPTER_NEED = 18; // hvězd z 30 v kapitole potřeba k odemčení další kapitoly
// hvězdy u Čísel: 3 ★ do limitu × 30 %, 2 ★ do limitu × 60 %, 1 ★ vyřešeno
export const NUM_STARS = [30, 60];
// vzácná písmena, která se v prvních etapách nedávají do výplně ani do nosných slov
export const RARE = { cs: 'ďňóťúůéqwxgf', en: 'jqxzkv' };

// ---------- Rychlá hra ----------
// za RAPID_S sekund co nejvíc zadání; k-té zadání (od 0) podle tabulky, poslední řádek se opakuje
export const RAPID_S = 180;
export const RAPID_NUM = [ // [obtížnost, velikost]
  ['easy', 'small'], ['easy', 'small'], ['medium', 'small'], ['medium', 'medium'], ['medium', 'medium'],
  ['hard', 'medium'], ['hard', 'large'], ['expert', 'large'],
];
export const RAPID_WORD = ['easy', 'easy', 'easy', 'medium', 'medium', 'medium', 'hard'];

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
