// ---------- start aplikace ----------
import { initLang } from './ui.js';
import { initNum, startNum } from './ui-num.js';

initLang();
initNum();

for (const b of document.querySelectorAll('[data-level]')) b.onclick = () => startNum(b.dataset.level);
