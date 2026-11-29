// ---------- přátelé: výsledky zadání dne přes ntfy.sh (bez DOM, testuje se v Node) ----------
// Každý hráč má kód (10 znaků) a k němu téma na ntfy.sh, kam posílá souhrn svých výsledků
// zadání dne za dnešek a včerejšek (zprávy tam drží 12 hodin, aplikace je posílá znovu).
// Přátelé témata čtou. Do tématu přítele jde jen pozdrav „přidal jsem si tě“ – druhá strana
// si pak přidá i jeho. Posílá se jen kód, přezdívka a výsledky (ne řešení ani slovo).
import { addDays } from './daily.js';

export const NTFY = 'https://ntfy.sh';
export const MSG_V = 1;
export const CODE_LEN = 10;
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // bez snadno zaměnitelných znaků
export const MAX_FRIENDS = 30; // všechna témata se čtou jedním požadavkem
export const RESEND_MS = 6 * 3600 * 1000; // souhrn se pošle znovu, aby v ntfy nevypršel (12 h)

// ---------- kód a přezdívka ----------
export const newCode = (rand) => Array.from(rand(CODE_LEN), (x) => ABC[x % ABC.length]).join('');
export const cleanCode = (s) => [...String(s).toUpperCase()].filter((c) => ABC.includes(c)).join('').slice(0, CODE_LEN);
export const validCode = (c) => typeof c === 'string' && c.length === CODE_LEN && [...c].every((x) => ABC.includes(x));
export const fmtCode = (c) => `${c.slice(0, 5)}-${c.slice(5)}`;
export const topic = (c) => `braindamage-${c.toLowerCase()}`;
export const cleanName = (s) => String(s).replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
export const shown = (f) => f.n || fmtCode(f.c); // přítel bez známé přezdívky se ukáže kódem

// ---------- zprávy ----------
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const SLOT = /^(num|word-(cs|en))(-easy|-medium)?$/;
export const parseSlot = (k) => {
  const [g, a, b] = k.split('-');
  const game = g === 'num' ? 'num' : 'word';
  const lang = game === 'word' ? a : '';
  const dl = (game === 'num' ? a : b) || 'hard';
  return { game, lang, dl };
};

// souhrn mých dokončených zadání dne za dnešek a včerejšek: { date: { slot: [ok, ms, délka] } }
export function snapshot(days, code, name, today) {
  const d = {};
  for (const date of [today, addDays(today, -1)]) {
    for (const [k, a] of Object.entries(days[date] || {})) {
      if (a?.done && SLOT.test(k)) (d[date] ??= {})[k] = [a.ok ? 1 : 0, Math.round(a.t) || 0, a.len || 0];
    }
  }
  return { v: MSG_V, k: 's', c: code, n: name, d };
}
export const hello = (code, name, to) => ({ v: MSG_V, k: 'h', c: code, n: name, to });

// kontrola cizí zprávy: neplatná se zahodí celá
function valid(m) {
  if (!m || m.v !== MSG_V || !validCode(m.c) || typeof m.n !== 'string' || m.n.length > 16) return false;
  if (m.k === 'h') return validCode(m.to);
  if (m.k !== 's' || !m.d || typeof m.d !== 'object') return false;
  return Object.entries(m.d).every(([date, day]) => DATE.test(date) && day && typeof day === 'object'
    && Object.entries(day).every(([k, a]) => SLOT.test(k) && Array.isArray(a) && a.length === 3
      && (a[0] === 0 || a[0] === 1) && Number.isInteger(a[1]) && a[1] >= 0 && Number.isInteger(a[2]) && a[2] >= 0 && a[2] <= 10));
}

// řádky odpovědi ntfy (JSON na řádek) → [{ time, topic, m }]
export function parseFeed(text) {
  const out = [];
  for (const line of String(text).split('\n')) {
    let e, m;
    try { e = JSON.parse(line); m = JSON.parse(e.message); } catch { continue; }
    if (e?.event !== 'message' || !valid(m)) continue;
    out.push({ time: e.time | 0, topic: e.topic, m: { ...m, n: cleanName(m.n) } });
  }
  return out;
}

// ---------- stav ----------
// st = { code, friends: [{ c, n }], snaps: { kód: { at, d } }, … } (viz store.js)
// Zpracuje zprávy; vrací nový stav, nové výsledky přátel za dnešek (fresh) a nově přidané (added).
export function apply(st, msgs, today) {
  const friends = st.friends.map((f) => ({ ...f }));
  const snaps = { ...st.snaps };
  const fresh = [], added = [];
  const find = (c) => friends.find((f) => f.c === c);
  for (const { time, topic: tp, m } of msgs) {
    if (m.c === st.code) continue; // vlastní zprávy
    if (m.k === 'h') {
      if (m.to !== st.code || tp !== topic(st.code)) continue;
      const f = find(m.c);
      if (f) { if (m.n) f.n = m.n; continue; }
      if (friends.length >= MAX_FRIENDS) continue;
      friends.push({ c: m.c, n: m.n });
      added.push({ c: m.c, n: m.n });
      continue;
    }
    // souhrn: jen od přítele a jen z jeho vlastního tématu, novější než uložený
    const f = find(m.c);
    if (!f || tp !== topic(m.c) || time < (snaps[m.c]?.at || 0)) continue;
    if (m.n) f.n = m.n;
    const old = snaps[m.c]?.d?.[today] || {};
    for (const [k, a] of Object.entries(m.d[today] || {})) if (!old[k]) fresh.push({ c: m.c, n: shown(f), slot: k, a });
    snaps[m.c] = { at: time, d: m.d };
  }
  return { st: { ...st, friends, snaps }, fresh, added };
}

export function addFriend(st, code) {
  if (!validCode(code)) return { st, err: 'friendBad' };
  if (code === st.code) return { st, err: 'friendSelf' };
  if (st.friends.some((f) => f.c === code)) return { st, err: 'friendDup' };
  if (st.friends.length >= MAX_FRIENDS) return { st, err: 'friendMax' };
  return { st: { ...st, friends: [...st.friends, { c: code, n: '' }] } };
}
export function removeFriend(st, code) {
  const snaps = { ...st.snaps };
  delete snaps[code];
  return { ...st, friends: st.friends.filter((f) => f.c !== code), snaps };
}

// adresa pro čtení: moje téma (pozdravy) a témata přátel; since = unixový čas nebo '12h'
export const feedUrl = (st) => `${NTFY}/${[st.code, ...st.friends.map((f) => f.c)].map(topic).join(',')}/json?poll=1&since=${st.since ? Math.max(0, st.since - 60) : '12h'}`;

// ---------- přehled ----------
// výsledek pokusu ve formátu dne (bd-daily) → [ok, ms, délka]
const fromDay = (a) => (a?.done ? [a.ok ? 1 : 0, Math.round(a.t) || 0, a.len || 0] : null);
const slotKey = (game, lang, dl) => (game === 'num' ? 'num' : `word-${lang}`) + (dl === 'hard' ? '' : `-${dl}`);

// řádky přehledu pro den a obtížnost: já a přátelé; slovo v mém jazyce, jinak v jiném (s jazykem)
export function rows(st, days, name, date, dl, lang) {
  const word = (get) => {
    for (const l of [lang, lang === 'cs' ? 'en' : 'cs']) {
      const a = get(slotKey('word', l, dl));
      if (a) return { a, lang: l };
    }
    return null;
  };
  const me = days[date] || {};
  const out = [{ me: true, n: name, num: fromDay(me[slotKey('num', '', dl)]), word: word((k) => fromDay(me[k])) }];
  for (const f of st.friends) {
    const d = st.snaps[f.c]?.d?.[date] || {};
    out.push({ c: f.c, n: shown(f), num: d[slotKey('num', '', dl)] || null, word: word((k) => d[k] || null) });
  }
  return out;
}

// Dnešní délku slova přítele ukázat až po vlastním odehrání (v tom jazyce a obtížnosti),
// jinak by prozradila, jak dlouhé slovo jde z písmen složit.
export const hideWord = (days, today, date, dl, lang) => date === today && !days[today]?.[slotKey('word', lang, dl)]?.done;
