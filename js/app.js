// ---------- start aplikace ----------
import { $, initLang } from './ui.js';
import { initNum, startNum } from './ui-num.js';
import { initPwa } from './pwa.js';

initLang();
initNum();
initPwa(() => $('play').classList.contains('on'));

for (const b of document.querySelectorAll('[data-level]')) b.onclick = () => startNum(b.dataset.level);
