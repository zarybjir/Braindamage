// ---------- společné části rozhraní ----------
import { t, lang, setLang, applyTexts } from './i18n.js';
import { loadSet, saveSet } from './store.js';

export const $ = (id) => document.getElementById(id);
export const set = loadSet();

export function show(id) {
  for (const s of document.querySelectorAll('.scr')) s.classList.toggle('on', s.id === id);
}

let msgT = 0;
export function flash(key) {
  const el = $('msg');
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
