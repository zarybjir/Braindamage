// ---------- události her ----------
// Konec hry, kola nebo úrovně ohlásí obrazovka sem; poslouchají statistiky a odznaky.
// Událost: { kind: 'free' | 'level' | 'daily' | 'rapid' | 'match', game: 'num' | 'word', … }
const listeners = [];
export const listen = (fn) => { listeners.push(fn); };
export const onGameEnd = (e) => { for (const fn of listeners) fn(e); };
