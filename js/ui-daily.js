// ---------- zadání dne: karta v menu, hraní, výsledek ----------
import { DAILY_MAX_MS, WORD_LEVELS, WORD_DAILY } from './data.js';
import { slot, streak, shareText } from './daily.js';
import { dailyLetters, best } from './words.js';
import { loadDict } from './dict.js';
import { playNum, work, stepText } from './ui-num.js';
import { playWord } from './ui-word.js';
import { t, lang } from './i18n.js';
import { fmtTime, pragueDate } from './util.js';
import { loadDaily, saveDaily } from './store.js';
import { $, show, showResult, hideResult, share } from './ui.js';
import { onGameEnd } from './events.js';

const store = loadDaily();
const save = () => saveDaily(store);
const attempt = (date, game) => store.days[date]?.[slot(game, lang())];
const setAttempt = (date, game, a) => {
  store.days[date] ??= {};
  store.days[date][slot(game, lang())] = a;
  save();
};
export const dailyDays = () => store.days; // pro statistiky a odznaky

// ---------- karta v menu ----------
function status(date, game) {
  const a = attempt(date, game);
  if (!a) return '';
  if (!a.done) return ` · ${t('dailyRunning')}`;
  if (game === 'num') return ` · ${a.ok ? fmtTime(a.t) : t('notSolved')}`;
  return ` · ${a.len ? t('shareWord', a.len, fmtTime(a.t)) : t('noWord')}`;
}

export function renderDaily() {
  const date = pragueDate();
  $('dNum').textContent = t('dailyNum') + status(date, 'num');
  $('dWord').textContent = `${t('dailyWord')} (${lang().toUpperCase()})` + status(date, 'word');
  $('dStreak').textContent = t('streak', streak(store.days, date));
}

// ---------- hraní ----------
// Pokus se zakládá hned při otevření; po zavření a znovuotevření běží čas dál od původního startu.
async function play(game) {
  const date = pragueDate();
  let a = attempt(date, game);
  if (a?.done) return result(date, game);
  const limitMs = game === 'num' ? DAILY_MAX_MS : WORD_LEVELS[WORD_DAILY].limit * 1000;
  if (!a) { a = { start: Date.now(), done: false }; setAttempt(date, game, a); }
  const elapsed = Date.now() - a.start;
  if (elapsed >= limitMs) return end(date, game, game === 'num' ? { ok: false, t: limitMs } : { len: 0, t: 0 });
  const opts = { onEnd: (r) => end(date, game, r), onQuit: menu, elapsed };
  if (game === 'num') {
    const g = await work({ date });
    return playNum({ ...g, limit: limitMs / 1000 }, t('dailyNum'), opts);
  }
  let dict;
  try { dict = await loadDict(lang()); } catch { return menu(); }
  const g = dailyLetters(date, lang(), dict.common);
  playWord({ letters: g.letters, limit: g.limit }, dict, t('dailyWord'), opts);
}

function end(date, game, r) {
  setAttempt(date, game, { ...attempt(date, game), done: true, ok: !!r.ok, t: r.t, len: r.len || 0 });
  onGameEnd({ kind: 'daily', game, ok: !!r.ok, len: r.len || 0, t: r.t });
  result(date, game, r);
}

async function result(date, game, r) {
  const a = attempt(date, game);
  const st = streak(store.days, date);
  let lists = [];
  // řešení se ukazuje po dokončení (u Čísel jen když nebylo vyřešeno)
  if (game === 'num' && !a.ok) {
    const g = await work({ date });
    lists = [{ label: t('solution'), items: g.solution.map(stepText) }];
  } else if (game === 'word') {
    try {
      const dict = await loadDict(lang());
      lists = [{ label: t('longest'), items: best(dailyLetters(date, lang(), dict.common).letters, dict.all) }];
    } catch { /* bez slovníku jen výsledek */ }
  }
  const text = game === 'num' ? (a.ok ? t('solved', fmtTime(a.t)) : t('timeout'))
    : (a.len ? t('wordLen', a.len, fmtTime(a.t)) : t('noWord'));
  showResult({
    text,
    sub: `${t(game === 'num' ? 'dailyNum' : 'dailyWord')} · ${t('streak', st)}${r ? '' : ` · ${t('dailyDone')}`}`,
    lists,
    upper: game === 'word',
    next: () => share(shareText(t, game, lang(), date, a, st)),
    nextLabel: 'share',
    menu,
  });
}

function menu() {
  hideResult();
  renderDaily();
  show('menu');
}

export function initDaily() {
  renderDaily();
  $('dNum').onclick = () => play('num');
  $('dWord').onclick = () => play('word');
  // nový den (půlnoc v Praze) nebo návrat do aplikace – obnovit kartu
  document.addEventListener('visibilitychange', () => { if (!document.hidden) renderDaily(); });
}
