// ---------- společné části rozhraní ----------
import { t, lang, setLang, applyTexts } from './i18n.js';
import { loadSet, saveSet } from './store.js';
import { fmtTime } from './util.js';

export const $ = (id) => document.getElementById(id);
export const set = loadSet();

export function show(id) {
  for (const s of document.querySelectorAll('.scr')) s.classList.toggle('on', s.id === id);
}

// krátké hlášení na právě zobrazené obrazovce
let msgT = 0;
export function flash(key, el = document.querySelector('.scr.on .msg')) {
  flashText(t(key), el);
}
// hotový text; ms = jak dlouho zůstane (nápověda déle)
export function flashText(text, el = document.querySelector('.scr.on .msg'), ms = 1800) {
  if (!el) return;
  el.textContent = text;
  clearTimeout(msgT);
  msgT = setTimeout(() => { el.textContent = ''; }, ms);
}

export function shake(el) {
  if (!el) return;
  el.classList.remove('shake');
  void el.offsetWidth; // restart animace
  el.classList.add('shake');
  if (set.vibrate && navigator.vibrate) navigator.vibrate(30);
}

// ---------- stopky ----------
// s limitem odpočítává, bez něj ukazuje uplynulý čas; posledních 10 s zvýrazní
export function showTime(el, game, now) {
  const ms = game.limit ? game.left(now) : game.elapsed(now);
  el.textContent = fmtTime(game.limit ? ms + 999 : ms);
  el.classList.toggle('low', !!game.limit && ms < 10000 && game.status === 'play');
}

// ---------- výsledek (společný pro obě hry) ----------
// lists: [{ label, items: [text] }], prázdné seznamy se nezobrazí; upper: velká písmena (slova);
// col: položky pod sebou
// next: null = bez tlačítka „další“; nextLabel/menuLabel: klíče textů tlačítek
let onNext = null, onMenu = null, onExtra = null;
// extra: { label, fn } – třetí tlačítko (např. Vyzvat)
export function showResult({ text, sub = '', lists = [], upper = false, col = false, next, menu, nextLabel = 'next', menuLabel = 'menu', extra = null }) {
  $('extraBtn').hidden = !extra;
  if (extra) { $('extraBtn').textContent = t(extra.label); onExtra = extra.fn; }
  $('next').hidden = !next;
  $('next').textContent = t(nextLabel);
  $('toMenu').textContent = t(menuLabel);
  $('resText').textContent = text;
  $('resText').classList.remove('pop');
  void $('resText').offsetWidth; // restart animace
  $('resText').classList.add('pop');
  $('resSub').textContent = sub;
  $('resSub').hidden = !sub;
  $('resLists').replaceChildren(...lists.filter((l) => l.items.length).map((l) => {
    const d = document.createElement('div');
    const ol = document.createElement('ol');
    ol.className = 'steps' + (upper ? ' up' : '') + (col ? ' col' : '');
    ol.append(...l.items.map((x) => Object.assign(document.createElement('li'), { textContent: x })));
    if (l.label) d.append(Object.assign(document.createElement('p'), { className: 'lab', textContent: l.label }));
    d.append(ol);
    return d;
  }));
  onNext = next;
  onMenu = menu;
  $('result').hidden = false;
  (next ? $('next') : $('toMenu')).focus();
}
export const hideResult = () => { $('result').hidden = true; };
export const resultOpen = () => !$('result').hidden;
$('next').onclick = () => onNext?.();
$('toMenu').onclick = () => onMenu?.();
$('extraBtn').onclick = () => onExtra?.();

// ---------- jazyk ----------
export function initLang(onChange) {
  const nav = (navigator.language || '').toLowerCase().startsWith('cs') ? 'cs' : 'en';
  setLang(set.lang || nav);
  const seg = $('langSeg');
  const mark = () => { for (const b of seg.children) b.classList.toggle('on', b.dataset.lang === lang()); };
  seg.addEventListener('click', (e) => {
    const l = e.target.dataset.lang;
    if (!l || l === lang()) return;
    setLang(l);
    set.lang = l;
    saveSet(set);
    applyTexts();
    mark();
    onChange?.();
  });
  applyTexts();
  mark();
}

// ---------- sdílení textu ----------
// Android aplikace přes systémovou nabídku, prohlížeč přes Web Share, jinak schránka + hlášení
export async function share(text, el = $('resSub')) {
  try {
    if (globalThis.Android?.share) return globalThis.Android.share(text);
    if (navigator.share) return await navigator.share({ text });
    await navigator.clipboard.writeText(text);
    flash('copied', el);
  } catch { /* sdílení zrušeno */ }
}

// ---------- krátké oznámení nahoře (odznak, výsledek přítele) ----------
let toastT = 0;
export function toast(text, ms = 4000) {
  const el = $('toast');
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => { el.hidden = true; }, ms);
}
