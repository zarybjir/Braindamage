// ---------- start aplikace ----------
import { $, initLang, resultOpen } from './ui.js';
import { t } from './i18n.js';
import { APP_V } from './data.js';
import { initNum } from './ui-num.js';
import { initWord, startWord } from './ui-word.js';
import { initPwa } from './pwa.js';
import { initMatch } from './ui-match.js';
import { checkUpdate, inApp } from './update.js';
import { initProg, renderCard } from './ui-prog.js';
import { initDaily, renderDaily } from './ui-daily.js';
import { initRapid } from './ui-rapid.js';
import { initStats } from './ui-stats.js';
import { initChallenge } from './ui-challenge.js';
import { initFriends, render as renderFriends } from './ui-friends.js';

const inMenu = () => $('menu').classList.contains('on');
initLang(() => { $('ver').textContent = t('version', APP_V); renderCard(); renderDaily(); renderFriends(); });
$('ver').textContent = t('version', APP_V);
initNum();
initWord();
initMatch();
initProg();
initDaily();
initRapid();
initStats();
initChallenge();
initFriends();
initPwa(() => !inMenu());

for (const b of document.querySelectorAll('[data-wlevel]')) b.onclick = () => startWord(b.dataset.wlevel);

// ---------- Android aplikace ----------
// Systémové tlačítko zpět: stejně jako šipka zpět; v menu vrátí false a aplikace se zavře.
globalThis.onAndroidBack = () => {
  if (inMenu()) return false;
  if (resultOpen()) { $('toMenu').click(); return true; }
  const back = { play: 'back', wplay: 'wback', lobby: 'lobbyBack', levels: 'levelsBack', stats: 'statsBack', friends: 'friendsBack' }[document.querySelector('.scr.on')?.id];
  if (back) $(back).click();
  return true;
};
// nová verze se nabídne jen v menu, ne uprostřed hry
if (inApp()) setTimeout(() => { if (inMenu()) checkUpdate(); }, 1500);
