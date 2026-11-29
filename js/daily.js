// ---------- zadání dne: série a sdílení (bez DOM, testuje se v Node) ----------
// days = { 'RRRR-MM-DD': { num: pokus, 'word-cs': pokus, 'num-easy': pokus, 'word-cs-medium': pokus, … } }
// (těžká obtížnost bez přípony – stejné klíče jako před zavedením obtížností)
// pokus = { start: epoch ms, done, ok, t, len } – start se ukládá hned, zavření aplikace čas nezastaví
import { fmtTime } from './util.js';

export const slot = (game, lang, dl = 'hard') => (game === 'num' ? 'num' : `word-${lang}`) + (dl === 'hard' ? '' : `-${dl}`);

// posun data RRRR-MM-DD o n dní (kalendářně, bez časových pásem)
export function addDays(date, n) {
  const [y, m, d] = date.split('-').map(Number);
  const x = new Date(Date.UTC(y, m - 1, d + n));
  return x.toISOString().slice(0, 10);
}

const played = (day) => !!day && Object.values(day).some((a) => a.done);

// série: počet dní v řadě s aspoň jedním dokončeným zadáním dne; dnešek se počítá, jen když už je
// odehraný (jinak série trvá od včerejška)
export function streak(days, today) {
  let d = played(days[today]) ? today : addDays(today, -1);
  let n = 0;
  while (played(days[d])) { n++; d = addDays(d, -1); }
  return n;
}

export function bestStreak(days) {
  const dates = Object.keys(days).filter((d) => played(days[d])).sort();
  let best = 0, run = 0, prev = null;
  for (const d of dates) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

export const daysPlayed = (days) => Object.values(days).filter(played).length;

// text ke sdílení – bez řešení a bez slova
export function shareText(t, game, lang, date, a, st, dl = 'hard') {
  const [y, m, d] = date.split('-');
  const when = `${+d}. ${+m}. ${y}`;
  const res = game === 'num'
    ? (a.ok ? t('solvedIn', fmtTime(a.t)) : t('notSolved'))
    : (a.len ? t('shareWord', a.len, fmtTime(a.t)) : t('noWord'));
  const title = game === 'num' ? `${t('dailyNum')} (${t(dl)})` : `${t('dailyWord')} (${lang.toUpperCase()}, ${t(dl)})`;
  return `Braindamage · ${title} ${when} · ${res} · ${t('streak', st)}`;
}
