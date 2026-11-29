// ---------- přátelé: karta v menu, obrazovka, synchronizace přes ntfy.sh ----------
import { DAILY_LEVELS, WEB_URL } from './data.js';
import {
  NTFY, RESEND_MS, newCode, cleanCode, cleanName, fmtCode, topic, shown, parseSlot,
  snapshot, hello, parseFeed, apply, addFriend, removeFriend, feedUrl, rows, hideWord,
} from './friends.js';
import { dailyDays } from './ui-daily.js';
import { listen } from './events.js';
import { t, lang } from './i18n.js';
import { fmtTime, pragueDate } from './util.js';
import { addDays } from './daily.js';
import { loadFriends, saveFriends, saveSet } from './store.js';
import { $, set, show, flashText, toast, share } from './ui.js';

let st = loadFriends();
if (!st.code) { st.code = newCode((n) => crypto.getRandomValues(new Uint32Array(n))); saveFriends(st); }
const save = () => saveFriends(st);
const view = { day: 0, dl: null }; // 0 = dnes, 1 = včera; obtížnost přehledu (výchozí podle karty dne)
let syncing = false, lastOk = 0, failed = false;

// ---------- texty výsledků ----------
const title = (slot) => {
  const { game, lang: l, dl } = parseSlot(slot);
  return `${t(game === 'num' ? 'dailyNum' : 'dailyWord')}${l ? ` (${l.toUpperCase()})` : ''} · ${t(dl)}`;
};
const numText = (a) => (a ? (a[0] ? fmtTime(a[1]) : t('notSolved')) : '–');
const wordText = (a) => (a ? (a[2] ? t('fWord', a[2], fmtTime(a[1])) : t('noWordShort')) : '–');
// text pro upozornění: „Jana – Číslo dne · Střední: 1:23“
export const resultText = (n, slot, a) => t('friendResult', n, title(slot), parseSlot(slot).game === 'num' ? numText(a) : wordText(a));

// ---------- síť ----------
async function post(code, msg) {
  const r = await fetch(`${NTFY}/${topic(code)}`, { method: 'POST', body: JSON.stringify(msg) });
  if (!r.ok) throw new Error(String(r.status));
}
// Souhrn mých výsledků posílám, když se změnil, nebo jednou za 6 hodin (v ntfy drží 12 hodin).
async function publish(force = false) {
  if (!st.friends.length) return;
  const snap = snapshot(dailyDays(), st.code, cleanName(set.name), pragueDate());
  const body = JSON.stringify(snap);
  if (!force && body === st.sent && Date.now() - st.sentAt < RESEND_MS) return;
  await post(st.code, snap);
  st.sent = body; st.sentAt = Date.now(); save();
}

export async function sync() {
  if (syncing) return;
  syncing = true;
  try {
    const r = await fetch(feedUrl(st), { cache: 'no-store' });
    if (!r.ok) throw new Error(String(r.status));
    const res = apply(st, parseFeed(await r.text()), pragueDate());
    st = res.st;
    save();
    for (const f of res.added) toast(t('friendNew', shown(f)));
    if (st.notify && res.fresh.length) toast(res.fresh.map((x) => resultText(x.n, x.slot, x.a)).join('\n'));
    await publish(res.added.length > 0);
    lastOk = Date.now(); failed = false;
  } catch {
    failed = true;
  } finally {
    syncing = false;
    toAndroid();
    render();
  }
}

// Android aplikace: seznam přátel a texty pro kontrolu na pozadí (FriendsWorker.kt).
// seen = dnešní výsledky, které už hráč viděl v aplikaci – na ty se znovu neupozorňuje.
function toAndroid() {
  if (!globalThis.Android?.friends) return;
  const today = pragueDate();
  const seen = [];
  for (const f of st.friends) for (const k of Object.keys(st.snaps[f.c]?.d?.[today] || {})) seen.push(`${f.c}|${today}|${k}`);
  const tx = {
    title: t('notifTitle'), num: t('dailyNum'), word: t('dailyWord'), easy: t('easy'), medium: t('medium'), hard: t('hard'),
    notSolved: t('notSolved'), noWord: t('noWordShort'), fWord: t('fWord', '{0}', '{1}'), result: t('friendResult', '{0}', '{1}', '{2}'),
  };
  const names = Object.fromEntries(st.friends.map((f) => [f.c, shown(f)]));
  try { globalThis.Android.friends(JSON.stringify({ notify: !!st.notify, me: st.code, friends: names, seen, tx })); } catch { /* starší aplikace */ }
}

// ---------- přidání a odebrání ----------
async function add(raw, msgEl) {
  const code = cleanCode(raw);
  const r = addFriend(st, code);
  if (r.err) { if (msgEl) flashText(t(r.err), msgEl); return ''; }
  st = r.st;
  save();
  render();
  try { await post(code, hello(st.code, cleanName(set.name), code)); } catch { /* pozdrav se nepovedl – přítel si mě musí přidat sám */ }
  sync();
  return code;
}

// ---------- vykreslení ----------
const h = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || '', textContent: text ?? '' });

function renderCard() {
  const today = pragueDate();
  const played = st.friends.filter((f) => Object.keys(st.snaps[f.c]?.d?.[today] || {}).length).map(shown);
  $('fSummary').textContent = !st.friends.length ? t('friendsNone') : played.length ? t('friendsToday', played.join(', ')) : t('friendsNobody');
}

function renderScreen() {
  const today = pragueDate();
  const date = view.day ? addDays(today, -1) : today;
  const dl = view.dl || set.dailyLevel || 'medium';
  for (const b of $('fDay').children) b.classList.toggle('on', +b.dataset.v === view.day);
  for (const b of $('fLevel').children) b.classList.toggle('on', b.dataset.v === dl);
  // přehled výsledků
  const days = dailyDays(), l = lang();
  const hidden = hideWord(days, today, date, dl, l);
  const tb = $('fTable');
  tb.replaceChildren();
  const head = h('tr');
  for (const k of ['player', 'dailyNum', 'dailyWord']) head.append(h('th', '', t(k)));
  tb.append(head);
  for (const r of rows(st, days, cleanName(set.name) || t('you'), date, dl, l)) {
    const tr = h('tr', r.me ? 'me' : '');
    const w = r.word ? (hidden && r.word.lang === l && !r.me ? t('played') : wordText(r.word.a) + (r.word.lang !== l ? ` (${r.word.lang.toUpperCase()})` : '')) : '–';
    tr.append(h('td', '', r.me ? t('you') : r.n), h('td', '', numText(r.num)), h('td', '', w));
    tb.append(tr);
  }
  $('fHidden').hidden = !hidden || !st.friends.length;
  $('fStatus').textContent = failed ? t('syncErr') : lastOk ? t('syncOk', new Date(lastOk).toTimeString().slice(0, 5)) : '';
  // můj kód a přezdívka
  $('fCode').textContent = fmtCode(st.code);
  if (document.activeElement !== $('fName')) $('fName').value = set.name || '';
  // seznam přátel
  const ul = $('fList');
  ul.replaceChildren();
  if (!st.friends.length) ul.append(h('li', 'desc', t('friendsNone')));
  for (const f of st.friends) {
    const li = h('li');
    const who = h('span', '', f.n || '');
    who.append(h('small', '', fmtCode(f.c)));
    const del = h('button', 'btn', t('remove'));
    del.onclick = () => {
      if (!del.classList.contains('sure')) {
        del.classList.add('sure'); del.textContent = t('removeSure');
        setTimeout(() => { del.classList.remove('sure'); del.textContent = t('remove'); }, 3000);
        return;
      }
      st = removeFriend(st, f.c); save(); toAndroid(); render();
    };
    li.append(who, del);
    ul.append(li);
  }
  // upozornění
  for (const b of $('fNotify').children) b.classList.toggle('on', (b.dataset.v === 'true') === !!st.notify);
  $('fNotifyInfo').textContent = t(globalThis.Android ? 'notifyApp' : 'notifyWeb');
}

export function render() {
  renderCard();
  if ($('friends').classList.contains('on')) renderScreen();
}

// ---------- start ----------
export function initFriends() {
  $('friendsBtn').onclick = () => { view.dl = null; view.day = 0; show('friends'); renderScreen(); sync(); };
  $('friendsBack').onclick = () => { show('menu'); renderCard(); };
  $('fDay').addEventListener('click', (e) => { const v = e.target.closest('button')?.dataset.v; if (v) { view.day = +v; renderScreen(); } });
  $('fLevel').addEventListener('click', (e) => { const v = e.target.closest('button')?.dataset.v; if (v) { view.dl = v; renderScreen(); } });
  $('fName').addEventListener('change', () => {
    set.name = cleanName($('fName').value);
    $('fName').value = set.name;
    saveSet(set);
    publish().catch(() => {});
  });
  $('fShare').onclick = () => {
    const base = globalThis.Android ? WEB_URL : `${location.origin}${location.pathname}`;
    share(`${t('friendShareText', fmtCode(st.code))} ${base}?friend=${st.code}`, $('fMsg'));
  };
  const addNow = async () => {
    const code = await add($('fAddCode').value, $('fMsg'));
    if (code) { $('fAddCode').value = ''; flashText(t('friendAdded', fmtCode(code)), $('fMsg')); }
  };
  $('fAdd').onclick = addNow;
  $('fAddCode').addEventListener('keydown', (e) => { if (e.key === 'Enter') addNow(); });
  $('fNotify').addEventListener('click', (e) => {
    const v = e.target.closest('button')?.dataset.v;
    if (!v) return;
    st.notify = v === 'true';
    save();
    if (st.notify) { try { globalThis.Android?.notifyAsk?.(); } catch { /* starší aplikace */ } }
    toAndroid();
    renderScreen();
  });

  // odkaz ?friend=KÓD přidá přítele
  const q = new URLSearchParams(location.search).get('friend');
  if (q) {
    history.replaceState(null, '', location.pathname);
    add(q).then((code) => { if (code) toast(t('friendAdded', fmtCode(code))); });
  }

  // po dohrání zadání dne hned poslat výsledek; jinak kontrola při startu, návratu a každé 2 minuty
  listen((e) => { if (e.kind === 'daily') setTimeout(sync, 300); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  setInterval(() => { if (!document.hidden) sync(); }, 120000);
  render();
  setTimeout(sync, 800);
}
