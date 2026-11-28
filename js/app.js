// ---------- start aplikace ----------
import { initLang } from './ui.js';
import { initNum, startNum } from './ui-num.js';
import { initWord, startWord } from './ui-word.js';
import { initPwa } from './pwa.js';

initLang();
initNum();
initWord();
initPwa(() => !document.getElementById('menu').classList.contains('on'));

for (const b of document.querySelectorAll('[data-level]')) b.onclick = () => startNum(b.dataset.level);
for (const b of document.querySelectorAll('[data-wlevel]')) b.onclick = () => startWord(b.dataset.wlevel);
