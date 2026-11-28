// ---------- texty rozhraní ----------
// Nový text = oba jazyky najednou. {0}, {1} se nahradí argumenty.
export const T = {
  cs: {
    numbers: 'Čísla', words: 'Slova',
    numbersDesc: 'Z daných čísel složte cílové číslo. Každé číslo lze použít nejvýš jednou, všechna použít není nutné.',
    easy: 'Lehká', medium: 'Střední', hard: 'Těžká', expert: 'Expert',
    back: 'Zpět do menu', undo: 'Zpět', reset: 'Znovu', target: 'Cíl',
    loading: 'Připravuje se zadání', solved: 'Vyřešeno za {0}', timeout: 'Čas vypršel',
    solution: 'Možné řešení', next: 'Další zadání', menu: 'Menu',
    errNeg: 'Výsledek musí být kladný', errZero: 'Výsledek nesmí být nula',
    errDiv: 'Dělení musí vyjít beze zbytku', pickTile: 'Nejdřív vyberte číslo',
    lang: 'Jazyk',
    difficulty: 'Obtížnost', numSize: 'Velikost čísel', operations: 'Operace', play: 'Hrát',
    sizeSmall: 'Malá', sizeMedium: 'Střední', sizeLarge: 'Velká',
    size_small: 'malá čísla', size_medium: 'střední čísla', size_large: 'velká čísla',
    opsNeed: 'Zapnuté musí zůstat sčítání nebo násobení',
    update: 'K dispozici je nová verze', reload: 'Načíst', install: 'Nainstalovat aplikaci',
    iosHint: 'Instalace na iPhonu: Sdílet → Přidat na plochu.',
    wordsDesc: 'Z daných písmen složte co nejdelší slovo. Uznávají se základní tvary slov.',
    clear: 'Smazat', shuffle: 'Zamíchat', send: 'Odeslat', done: 'Hotovo',
    errShort: 'Slovo musí mít aspoň 3 písmena', errDict: 'Slovo není ve slovníku', errDup: 'Slovo již bylo odesláno',
    dictLoading: 'Načítá se slovník',
    dictOffline: 'Slovník není stažen. Při prvním spuštění hry Slova je potřeba připojení k internetu.',
    wordBest: 'Nejdelší slovo: {0}', wordLen: 'Délka {0}, odesláno v čase {1}', noWord: 'Žádné uznané slovo',
    longest: 'Nejdelší možná slova', yourWords: 'Odeslaná slova',
    about: 'O aplikaci',
    aboutText: 'Slovníky: čeština – slovník pro kontrolu pravopisu z projektu LibreOffice (GPL-2), angličtina – SCOWL, © Kevin Atkinson. Výběr běžných slov podle projektu wordfreq (CC BY-SA 4.0). Uznávají se jen základní tvary slov (1. pád jednotného čísla, infinitiv), bez vlastních jmen.',
  },
  en: {
    numbers: 'Numbers', words: 'Words',
    numbersDesc: 'Combine the given numbers to reach the target. Each number can be used at most once; not all of them are needed.',
    easy: 'Easy', medium: 'Medium', hard: 'Hard', expert: 'Expert',
    back: 'Back to menu', undo: 'Undo', reset: 'Reset', target: 'Target',
    loading: 'Preparing puzzle', solved: 'Solved in {0}', timeout: 'Time is up',
    solution: 'Possible solution', next: 'Next puzzle', menu: 'Menu',
    errNeg: 'The result must be positive', errZero: 'The result must not be zero',
    errDiv: 'Division must have no remainder', pickTile: 'Select a number first',
    lang: 'Language',
    difficulty: 'Difficulty', numSize: 'Number size', operations: 'Operations', play: 'Play',
    sizeSmall: 'Small', sizeMedium: 'Medium', sizeLarge: 'Large',
    size_small: 'small numbers', size_medium: 'medium numbers', size_large: 'large numbers',
    opsNeed: 'Addition or multiplication must stay on',
    update: 'A new version is available', reload: 'Load', install: 'Install app',
    iosHint: 'To install on iPhone: Share → Add to Home Screen.',
    wordsDesc: 'Make the longest word from the given letters. Base forms of words are accepted.',
    clear: 'Clear', shuffle: 'Shuffle', send: 'Submit', done: 'Done',
    errShort: 'A word must have at least 3 letters', errDict: 'The word is not in the dictionary', errDup: 'The word was already submitted',
    dictLoading: 'Loading dictionary',
    dictOffline: 'The dictionary is not downloaded. The first Words game needs an internet connection.',
    wordBest: 'Longest word: {0}', wordLen: 'Length {0}, submitted at {1}', noWord: 'No accepted word',
    longest: 'Longest possible words', yourWords: 'Submitted words',
    about: 'About',
    aboutText: 'Dictionaries: Czech – LibreOffice spell-checking dictionary (GPL-2), English – SCOWL, © Kevin Atkinson. Common words selected using the wordfreq project (CC BY-SA 4.0). Only base forms are accepted (singular nouns, infinitives), no proper names.',
  },
};

export const LANGS = ['cs', 'en'];
let cur = 'cs';
export const lang = () => cur;
export const setLang = (l) => { cur = LANGS.includes(l) ? l : 'cs'; };
export const t = (k, ...a) => (T[cur][k] ?? k).replace(/\{(\d)\}/g, (_, i) => a[i]);

// doplní texty do prvků s atributem data-t (text) a data-ta (aria-label)
export function applyTexts(root = document) {
  document.documentElement.lang = cur;
  for (const el of root.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  for (const el of root.querySelectorAll('[data-ta]')) el.setAttribute('aria-label', t(el.dataset.ta));
}
