// ---------- zápas dvou hráčů: menu, čekárna, průběh ----------
// Zakladatel (host) zvolí obtížnost a dostane kód; soupeř se připojí kódem nebo odkazem.
// Zakladatel pošle klíč zápasu, obtížnost a jazyk slov; oba si zadání vytvoří sami.
// Zprávy: hello {v} → setup {seed, level, lang, v} | bad; ready; res {i, r}; next {i}; bye.
import { MATCH, GEN_V, DICT_V, WEB_URL } from './data.js';
import { Match, roundType, roundPuzzle } from './match.js';
import { best } from './words.js';
import { host, join, newCode, cleanCode, CODE_LEN } from './net.js';
import { loadDict } from './dict.js';
import { playNum, endNumRound, matchPuzzles, stopNum, stepText } from './ui-num.js';
import { playWord, stopWord } from './ui-word.js';
import { t, lang } from './i18n.js';
import { fmtTime } from './util.js';
import { saveSet } from './store.js';
import { $, set, show, flash, showResult, hideResult } from './ui.js';
import { onGameEnd } from './events.js';

const VER = `${GEN_V}.${DICT_V}`; // oba hráči musí tvořit stejná zadání
let st = null; // stav zápasu

// ---------- menu a čekárna ----------
function lobby(code, key) {
  show('lobby');
  $('lobbyCode').textContent = code || '';
  $('lobbyCode').hidden = !code;
  $('lobbyShare').hidden = !code;
  $('lobbyMsg').textContent = t(key);
}

function fail(key) {
  if (st?.over) return;
  const s = st;
  st = null;
  s?.cancel?.();
  s?.conn?.close();
  stopNum();
  stopWord();
  hideResult();
  show('menu');
  flash(key, $('mMsg'));
}

async function hostGame() {
  const code = newCode();
  st = { role: 'host', level: set.matchLevel };
  lobby('', 'connecting');
  const s = st;
  try {
    const h = await host(code);
    if (st !== s) return h.cancel();
    s.cancel = h.cancel;
    s.code = code;
    lobby(code, 'lobbyWait');
    connected(await h.connected);
  } catch (e) {
    if (st === s) fail(e.message === 'taken' ? 'errNet' : 'errNet');
  }
}

async function joinGame(code) {
  code = cleanCode(code);
  if (code.length !== CODE_LEN) return flash('errCode', $('mMsg'));
  st = { role: 'guest' };
  const s = st;
  lobby('', 'connecting');
  try {
    const conn = await join(code);
    if (st !== s) return conn.close();
    connected(conn);
  } catch (e) {
    if (st === s) fail(e.message === 'nogame' ? 'errCode' : 'errNet');
  }
}

function connected(conn) {
  st.conn = conn;
  conn.listen(onMsg);
  conn.onclose = () => { if (st?.conn === conn && !st.over) fail('oppLeft'); };
  $('lobbyMsg').textContent = t('preparing');
  if (st.role === 'guest') conn.send({ t: 'hello', v: VER });
}

// ---------- zprávy ----------
function onMsg(msg) {
  const s = st;
  if (!s) return;
  switch (msg.t) {
    case 'hello':
      if (s.role !== 'host' || s.m) return;
      if (msg.v !== VER) { s.conn.send({ t: 'bad' }); return fail('errVer'); }
      s.m = { seed: crypto.getRandomValues(new Uint32Array(1))[0], level: s.level, lang: lang() };
      s.conn.send({ t: 'setup', v: VER, ...s.m });
      return prepare();
    case 'setup':
      if (s.role !== 'guest' || s.m) return;
      if (msg.v !== VER) return fail('errVer');
      s.m = { seed: msg.seed, level: msg.level, lang: msg.lang };
      return prepare();
    case 'bad': return fail('errVer');
    case 'ready': s.oppReady = true; return advance();
    case 'res':
      s.match.set(1, msg.i, msg.r);
      // soupeř vyřešil Čísla dřív – moje kolo končí
      if (roundType(msg.i) === 'num' && msg.r.ok && s.i === msg.i && !s.match.has(0, msg.i)) endNumRound();
      return advance();
    case 'next': s.oppNext = msg.i; return advance();
    case 'bye': return fail('oppLeft');
  }
}

// zadání všech kol (Čísla ve workeru, Slova ze slovníku jazyka zakladatele)
async function prepare() {
  const s = st;
  s.match = new Match(s.m);
  try {
    const nums = [...Array(MATCH.rounds).keys()].filter((i) => roundType(i) === 'num');
    const [dict, ps] = await Promise.all([loadDict(s.m.lang), matchPuzzles(s.m, nums)]);
    if (st !== s) return;
    s.dict = dict;
    s.puzzles = [...Array(MATCH.rounds).keys()].map((i) =>
      roundType(i) === 'num' ? ps[nums.indexOf(i)] : roundPuzzle(s.m, i, dict.common));
  } catch {
    return fail('errNet');
  }
  s.i = -1;
  s.ready = true;
  s.conn.send({ t: 'ready' });
  advance();
}

// ---------- průběh ----------
// Posune zápas podle toho, co je známo: start prvního kola, souhrn kola, další kolo, konec.
function advance() {
  const s = st;
  if (!s?.puzzles) return;
  if (s.i === -1) { if (s.ready && s.oppReady) startRound(0); return; }
  const i = s.i;
  if (!s.match.has(0, i)) return; // ještě hraju
  if (s.match.winner(i) === null) return waiting();
  if (s.myNext !== i) return summary(i);
  if (s.oppNext !== i) return waiting();
  if (i + 1 < MATCH.rounds) startRound(i + 1);
  else final();
}

function label(i) {
  return `${t('roundN', i + 1, MATCH.rounds)} · ${t(roundType(i) === 'num' ? 'numbers' : 'words')}`;
}

function startRound(i) {
  const s = st;
  s.i = i;
  s.shown = null;
  const opts = { onEnd: (r) => roundEnd(i, r), onQuit: leave };
  if (roundType(i) === 'num') playNum(s.puzzles[i], label(i), opts);
  else playWord(s.puzzles[i], s.dict, label(i), opts);
}

function roundEnd(i, r) {
  const s = st;
  if (!s || s.i !== i || s.match.has(0, i)) return;
  s.match.set(0, i, r);
  s.conn.send({ t: 'res', i, r });
  advance();
}

function waiting() {
  showResult({ text: t('waitOpp'), sub: score(), next: null, menu: leave, menuLabel: 'leave' });
}

const score = () => { const [a, b] = st.match.score(); return t('score', a, b); };

function desc(i, p) {
  const r = st.match.res[p][i];
  if (roundType(i) === 'num') return r.ok ? t('solvedIn', fmtTime(r.t)) : t('notSolved');
  return r.len ? `${r.w.toUpperCase()} (${r.len})` : t('noWord');
}

// krátce: čas vyřešení nebo slovo, jinak pomlčka
function short(i, p) {
  const r = st.match.res[p][i];
  if (roundType(i) === 'num') return r.ok ? fmtTime(r.t) : '–';
  return r.len ? r.w.toUpperCase() : '–';
}

// řešení obou hráčů po konci kola: Čísla – provedené kroky, Slova – všechna uznaná slova;
// když nikdo nevyřešil Čísla, i jedno možné řešení; u Slov vždy nejdelší možná slova
function solutions(i) {
  const s = st;
  const mine = s.match.res[0][i], theirs = s.match.res[1][i];
  const items = (r) => (roundType(i) === 'num' ? (r.steps || []).map(stepText) : r.words || []);
  const lists = [
    { label: `${t('you')}: ${desc(i, 0)}`, items: items(mine) },
    { label: `${t('opponent')}: ${desc(i, 1)}`, items: items(theirs) },
  ];
  if (roundType(i) === 'num') {
    if (!mine.ok && !theirs.ok) lists.push({ label: t('solution'), items: s.puzzles[i].solution.map(stepText) });
  } else {
    lists.push({ label: t('longest'), items: best(s.puzzles[i].letters, s.dict.all) });
  }
  // prázdný seznam se nezobrazí – popisek hráče bez kroků ale vidět má být
  return lists.map((l) => (l.items.length ? l : { ...l, items: ['–'] }));
}

function summary(i) {
  const w = st.match.winner(i);
  const last = i + 1 === MATCH.rounds;
  showResult({
    text: t(w === 0 ? 'roundWin' : w === 1 ? 'roundLose' : 'roundTie'),
    sub: `${t('roundN', i + 1, MATCH.rounds)} · ${score()}`,
    lists: solutions(i),
    upper: roundType(i) === 'word',
    next: () => { st.myNext = i; st.conn.send({ t: 'next', i }); advance(); },
    nextLabel: last ? 'matchEnd' : 'nextRound',
    menu: leave,
    menuLabel: 'leave',
  });
}

function final() {
  const s = st;
  s.over = true;
  const [a, b] = s.match.score();
  onGameEnd({ kind: 'match', won: a > b });
  showResult({
    text: t(a > b ? 'matchWin' : a < b ? 'matchLose' : 'matchTie', a, b),
    // jeden řádek na kolo: číslo, hra, můj výsledek – soupeřův, značka vítěze kola
    lists: [{
      label: `${t('you')} · ${t('opponent')}`,
      items: [...Array(MATCH.rounds).keys()].map((i) => {
        const w = s.match.winner(i);
        return `${i + 1}. ${t(roundType(i) === 'num' ? 'numbers' : 'words')}: ${short(i, 0)}${w === 0 ? ' ✓' : ''} · ${short(i, 1)}${w === 1 ? ' ✓' : ''}`;
      }),
    }],
    col: true,
    next: null,
    menu: leave,
  });
  setTimeout(() => s.conn.close(), 3000); // soupeř stihne dostat poslední zprávu
}

// odchod ze zápasu (tlačítko nebo zpět)
function leave() {
  const s = st;
  st = null;
  if (s) {
    if (!s.over) s.conn?.send({ t: 'bye' });
    s.cancel?.();
    setTimeout(() => s.conn?.close(), 300);
  }
  stopNum();
  stopWord();
  hideResult();
  show('menu');
}

// ---------- sdílení kódu ----------
async function share() {
  // z aplikace vede odkaz na webovou verzi – soupeř bez aplikace ho otevře v prohlížeči
  const base = globalThis.Android ? WEB_URL : `${location.origin}${location.pathname}`;
  const url = `${base}?join=${st.code}`;
  const text = t('shareText', st.code);
  try {
    if (globalThis.Android?.share) return globalThis.Android.share(`${text} ${url}`);
    if (navigator.share) return await navigator.share({ text, url });
    await navigator.clipboard.writeText(`${text} ${url}`);
    flash('copied', $('lobbyMsg2'));
  } catch { /* sdílení zrušeno */ }
}

export function initMatch() {
  const mark = () => { for (const b of $('mLevel').children) b.classList.toggle('on', b.dataset.v === set.matchLevel); };
  $('mLevel').addEventListener('click', (e) => {
    const v = e.target.closest('button')?.dataset.v;
    if (!v) return;
    set.matchLevel = v;
    saveSet(set);
    mark();
  });
  mark();
  $('mHost').onclick = hostGame;
  $('mJoin').onclick = () => joinGame($('mCode').value);
  $('mCode').addEventListener('input', (e) => { e.target.value = cleanCode(e.target.value); });
  $('mCode').addEventListener('keydown', (e) => { if (e.key === 'Enter') joinGame(e.target.value); });
  $('lobbyShare').onclick = share;
  $('lobbyBack').onclick = leave;
  // odkaz s kódem: ?join=KÓD
  const q = new URLSearchParams(location.search).get('join');
  if (q) {
    history.replaceState(null, '', location.pathname);
    $('mCode').value = cleanCode(q);
    joinGame(q);
  }
}
