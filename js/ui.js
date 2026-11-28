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
export function flash(key) {
  const el = document.querySelector('.scr.on .msg');
  if (!el) return;
  el.textContent = t(key);
  clearTimeout(msgT);
  msgT = setTimeout(() => { el.textContent = ''; }, 1800);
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
// lists: [{ label, items: [text] }], prázdné seznamy se nezobrazí; upper: velká písmena (slova)
let onNext = null, onMenu = null;
export function showResult({ text, sub = '', lists = [], upper = false, next, menu }) {
  $('resText').textContent = text;
  $('resSub').textContent = sub;
  $('resSub').hidden = !sub;
  $('resLists').replaceChildren(...lists.filter((l) => l.items.length).map((l) => {
    const d = document.createElement('div');
    const ol = document.createElement('ol');
    ol.className = 'steps' + (upper ? ' up' : '');
    ol.append(...l.items.map((x) => Object.assign(document.createElement('li'), { textContent: x })));
    d.append(Object.assign(document.createElement('p'), { className: 'lab', textContent: l.label }), ol);
    return d;
  }));
  onNext = next;
  onMenu = menu;
  $('result').hidden = false;
  $('next').focus();
}
export const hideResult = () => { $('result').hidden = true; };
export const resultOpen = () => !$('result').hidden;
$('next').onclick = () => onNext?.();
$('toMenu').onclick = () => onMenu?.();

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
