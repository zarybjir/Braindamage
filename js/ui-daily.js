// ---------- zadání dne: karta v menu, hraní, výsledek ----------
import { NUM_DAILY, WORD_LEVELS, WORD_DAILY, DAILY_LEVELS } from './data.js';
import { slot, streak, shareText } from './daily.js';
import { dailyLetters, best } from './words.js';
import { loadDict } from './dict.js';
import { playNum, work, stepText } from './ui-num.js';
import { playWord } from './ui-word.js';
import { t, lang } from './i18n.js';
import { fmtTime, pragueDate } from './util.js';
import { loadDaily, saveDaily, saveSet } from './store.js';
import { $, set, show, showResult, hideResult, share } from './ui.js';
import { onGameEnd } from './events.js';

const store = loadDaily();
const save = () => saveDaily(store);
const level = () => (DAILY_LEVELS.includes(set.dailyLevel) ? set.dailyLevel : 'medium');
const attempt = (date, game, dl) => store.days[date]?.[slot(game, lang(), dl)];
const setAttempt = (date, game, dl, a) => {
  store.days[date] ??= {};
  store.days[date][slot(game, lang(), dl)] = a;
  save();
};
export const dailyDays = () => store.days; // pro statistiky a odznaky
const limitMs = (game, dl) => (game === 'num' ? NUM_DAILY[dl].min * 60000 : WORD_LEVELS[WORD_DAILY[dl].level].limit * 1000);
const title = (game, dl) => `${t(game === 'num' ? 'dailyNum' : 'dailyWord')} · ${t(dl)}`;

// ---------- karta v menu ----------
function status(date, game, dl) {
  const a = attempt(date, game, dl);
  if (!a) return '';
  if (!a.done) return ` · ${t('dailyRunning')}`;
  if (game === 'num') return ` · ${a.ok ? fmtTime(a.t) : t('notSolved')}`;
  return ` · ${a.len ? t('shareWord', a.len, fmtTime(a.t)) : t('noWord')}`;
}

export function renderDaily() {
  const date = pragueDate(), dl = level();
  // obtížnost s odehraným číslem i slovem (v jazyce rozhraní) má značku ✓
  for (const b of $('dLevel').children) {
    const v = b.dataset.v, done = ['num', 'word'].every((g) => attempt(date, g, v)?.done);
    b.textContent = t(v) + (done ? ' ✓' : '');
    b.classList.toggle('on', v === dl);
  }
  $('dNum').textContent = t('dailyNum') + status(date, 'num', dl);
  $('dWord').textContent = `${t('dailyWord')} (${lang().toUpperCase()})` + status(date, 'word', dl);
  $('dStreak').textContent = t('streak', streak(store.days, date));
}

// ---------- hraní ----------
// Pokus se zakládá hned při otevření; po zavření a znovuotevření běží čas dál od původního startu.
async function play(game) {
  const date = pragueDate(), dl = level();
  let a = attempt(date, game, dl);
  if (a?.done) return result(date, game, dl);
  const lim = limitMs(game, dl);
  if (!a) { a = { start: Date.now(), done: false }; setAttempt(date, game, dl, a); }
  const elapsed = Date.now() - a.start;
  if (elapsed >= lim) return end(date, game, dl, game === 'num' ? { ok: false, t: lim } : { len: 0, t: 0 });
  const opts = { onEnd: (r) => end(date, game, dl, r), onQuit: menu, elapsed };
  if (game === 'num') {
    const g = await work({ date, dl });
    return playNum({ ...g, limit: lim / 1000 }, title(game, dl), opts);
  }
  let dict;
  try { dict = await loadDict(lang()); } catch { return menu(); }
  const g = dailyLetters(date, lang(), dict.common, dl);
  playWord({ letters: g.letters, limit: g.limit }, dict, title(game, dl), opts);
}

function end(date, game, dl, r) {
  setAttempt(date, game, dl, { ...attempt(date, game, dl), done: true, ok: !!r.ok, t: r.t, len: r.len || 0 });
  onGameEnd({ kind: 'daily', game, level: dl, ok: !!r.ok, len: r.len || 0, t: r.t });
  result(date, game, dl, r);
}

async function result(date, game, dl, r) {
  const a = attempt(date, game, dl);
  const st = streak(store.days, date);
  let lists = [];
  // řešení se ukazuje po dokončení (u Čísel jen když nebylo vyřešeno)
  if (game === 'num' && !a.ok) {
    const g = await work({ date, dl });
    lists = [{ label: t('solution'), items: g.solution.map(stepText) }];
  } else if (game === 'word') {
    try {
      const dict = await loadDict(lang());
      lists = [{ label: t('longest'), items: best(dailyLetters(date, lang(), dict.common, dl).letters, dict.all) }];
    } catch { /* bez slovníku jen výsledek */ }
  }
  const text = game === 'num' ? (a.ok ? t('solved', fmtTime(a.t)) : t('timeout'))
    : (a.len ? t('wordLen', a.len, fmtTime(a.t)) : t('noWord'));
  showResult({
    text,
    sub: `${title(game, dl)} · ${t('streak', st)}${r ? '' : ` · ${t('dailyDone')}`}`,
    lists,
    upper: game === 'word',
    next: () => share(shareText(t, game, lang(), date, a, st, dl)),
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
  $('dLevel').addEventListener('click', (e) => {
    const v = e.target.closest('button')?.dataset.v;
    if (!v) return;
    set.dailyLevel = v;
    saveSet(set);
    renderDaily();
  });
  $('dNum').onclick = () => play('num');
  $('dWord').onclick = () => play('word');
  // nový den (půlnoc v Praze) nebo návrat do aplikace – obnovit kartu
  document.addEventListener('visibilitychange', () => { if (!document.hidden) renderDaily(); });
}
