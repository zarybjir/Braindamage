// ---------- texty rozhraní ----------
// Nový text = oba jazyky najednou. {0}, {1} se nahradí argumenty.
export const T = {
  cs: {
    numbers: 'Čísla', words: 'Slova',
    numbersDesc: 'Z daných čísel složte cílové číslo. Každé číslo se použije právě jednou.',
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
    duel: 'Hra dvou hráčů',
    duelDesc: 'Deset kol proti druhému hráči online, střídají se Čísla a Slova. Oba dostanou stejná zadání, kolo vyhrává rychlejší řešení nebo delší slovo. Slova se hrají v jazyce toho, kdo hru založil.',
    host: 'Založit hru', joinLab: 'Připojit se ke hře', join: 'Připojit', codePh: 'Kód hry', codeLab: 'Kód hry',
    lobbyWait: 'Čeká se na soupeře. Připojí se kódem nebo odkazem.', shareLink: 'Sdílet odkaz', copied: 'Odkaz zkopírován',
    shareText: 'Hra Braindamage pro dva hráče, kód {0}:',
    connecting: 'Navazuje se spojení', preparing: 'Připravují se zadání',
    errCode: 'Hra s tímto kódem neexistuje', errNet: 'Spojení se nepodařilo navázat',
    errVer: 'Hráči mají různé verze aplikace. Je potřeba ji aktualizovat.', oppLeft: 'Soupeř opustil hru',
    waitOpp: 'Čeká se na soupeře', roundN: 'Kolo {0}/{1}', roundWin: 'Výhra v kole', roundLose: 'Prohra v kole',
    roundTie: 'Remíza v kole', score: 'Skóre {0} : {1}', you: 'Vy', opponent: 'Soupeř',
    solvedIn: 'vyřešeno za {0}', notSolved: 'nevyřešeno', nextRound: 'Další kolo', matchEnd: 'Výsledek zápasu',
    matchWin: 'Výhra {0} : {1}', matchLose: 'Prohra {0} : {1}', matchTie: 'Remíza {0} : {1}', leave: 'Ukončit zápas',
    update: 'K dispozici je nová verze', reload: 'Načíst', install: 'Nainstalovat aplikaci',
    updateApp: 'Nová verze aplikace {0}', updateGo: 'Aktualizovat', updateDl: 'Stahování: {0} %',
    updateReady: 'Instalaci je potřeba potvrdit v systémovém okně.', updateAgain: 'Otevřít instalaci',
    updateErrNet: 'Stažení se nezdařilo, chybí připojení k internetu.', updateErr: 'Instalaci nelze spustit.',
    version: 'Verze {0}',
    levels: 'Úrovně',
    levelsDesc: '200 úrovní, střídají se Čísla a Slova a postupně přitvrzují. Za každou úroveň 1 až 3 hvězdy: u Čísel podle času, u Slov podle délky slova vůči nejdelšímu možnému.',
    starsOf: '{0} / {1}', progGo: 'Pokračovat · úroveň {0}', progAll: 'Všechny úrovně', level: 'Úroveň {0}',
    chapNeed: 'další kapitola se odemkne za {0} ★ v této', maxLen: 'max. {0} písm.',
    numStarsInfo: '3 ★ do {0}, 2 ★ do {1}', wordScore: '{0} · délka {1} z {2}',
    levelFail: 'Úroveň nesplněna', nextLevel: 'Další úroveň', retry: 'Znovu',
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
    numbersDesc: 'Combine the given numbers to reach the target. Each number is used exactly once.',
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
    duel: 'Two players',
    duelDesc: 'Ten rounds against another player online, alternating Numbers and Words. Both get the same puzzles; a round goes to the faster solution or the longer word. Words are played in the language of the player who created the game.',
    host: 'Create game', joinLab: 'Join a game', join: 'Join', codePh: 'Game code', codeLab: 'Game code',
    lobbyWait: 'Waiting for the opponent, who can join with the code or the link.', shareLink: 'Share link', copied: 'Link copied',
    shareText: 'Braindamage two-player game, code {0}:',
    connecting: 'Connecting', preparing: 'Preparing puzzles',
    errCode: 'No game with this code exists', errNet: 'The connection could not be established',
    errVer: 'The players have different app versions. The app needs to be updated.', oppLeft: 'The opponent left the game',
    waitOpp: 'Waiting for the opponent', roundN: 'Round {0}/{1}', roundWin: 'Round won', roundLose: 'Round lost',
    roundTie: 'Round drawn', score: 'Score {0} : {1}', you: 'You', opponent: 'Opponent',
    solvedIn: 'solved in {0}', notSolved: 'not solved', nextRound: 'Next round', matchEnd: 'Match result',
    matchWin: 'Won {0} : {1}', matchLose: 'Lost {0} : {1}', matchTie: 'Draw {0} : {1}', leave: 'Leave match',
    update: 'A new version is available', reload: 'Load', install: 'Install app',
    updateApp: 'New app version {0}', updateGo: 'Update', updateDl: 'Downloading: {0} %',
    updateReady: 'The installation needs to be confirmed in the system dialog.', updateAgain: 'Open installation',
    updateErrNet: 'Download failed, no internet connection.', updateErr: 'The installation cannot be started.',
    version: 'Version {0}',
    levels: 'Levels',
    levelsDesc: '200 levels alternating Numbers and Words, gradually harder. Each level gives 1 to 3 stars: Numbers by time, Words by word length compared with the longest possible.',
    starsOf: '{0} / {1}', progGo: 'Continue · level {0}', progAll: 'All levels', level: 'Level {0}',
    chapNeed: 'the next chapter unlocks at {0} ★ in this one', maxLen: 'max {0} letters',
    numStarsInfo: '3 ★ within {0}, 2 ★ within {1}', wordScore: '{0} · length {1} of {2}',
    levelFail: 'Level not completed', nextLevel: 'Next level', retry: 'Retry',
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

// doplní texty do prvků s atributem data-t (text), data-ta (aria-label) a data-tp (placeholder)
export function applyTexts(root = document) {
  document.documentElement.lang = cur;
  for (const el of root.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  for (const el of root.querySelectorAll('[data-ta]')) el.setAttribute('aria-label', t(el.dataset.ta));
  for (const el of root.querySelectorAll('[data-tp]')) {
    el.placeholder = t(el.dataset.tp);
    el.setAttribute('aria-label', t(el.dataset.tp));
  }
}
