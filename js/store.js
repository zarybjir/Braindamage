// ---------- localStorage ----------
// Přístup vždy v try/catch; chybějící pole se doplní výchozí hodnotou.
const DEF_SET = {
  lang: '', sound: true, vibrate: true, limit: true, name: '',
  numLevel: 'medium', numSize: 'medium', ops: '+-*/', // volby hry Čísla
  matchLevel: 'medium', // obtížnost zakládaného zápasu
  dailyLevel: 'medium', // zvolená obtížnost zadání dne
};

function load(key, def) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v && typeof v === 'object' ? { ...def, ...v } : { ...def };
  } catch { return { ...def }; }
}
function save(key, v) {
  try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* soukromý režim, plné úložiště */ }
}

export const loadSet = () => load('bd-set', DEF_SET);
export const saveSet = (s) => save('bd-set', s);
// postup: { stars: { [index úrovně]: 0–3 } }
export const loadProgress = () => load('bd-progress', { stars: {} });
export const saveProgress = (p) => save('bd-progress', p);
// zadání dne: { days: { 'RRRR-MM-DD': { num | word-cs | num-easy | word-en-medium …: pokus } } } (viz daily.js)
export const loadDaily = () => load('bd-daily', { days: {} });
export const saveDaily = (d) => save('bd-daily', d);
// statistiky: { num: {…}, word: {…}, rapid: { num, word } } (viz stats.js)
// přátelé (viz friends.js): můj kód, seznam přátel, jejich poslední souhrny, co jsem poslal, upozornění
export const loadFriends = () => load('bd-friends', { code: '', friends: [], snaps: {}, sent: '', sentAt: 0, notify: false });
export const saveFriends = (f) => save('bd-friends', f);
export const loadStats = () => load('bd-stats', { num: {}, word: {}, rapid: { num: 0, word: 0 } });
export const saveStats = (s) => save('bd-stats', s);
