// ---------- statistiky, odznaky, nastavení zvuku a vibrací ----------
import { NUM_LEVELS, WORD_LEVELS } from './data.js';
import { record, newBadges, BADGES } from './stats.js';
import { streak, bestStreak, daysPlayed } from './daily.js';
import { total } from './progress.js';
import { listen } from './events.js';
import { t, lang } from './i18n.js';
import { fmtTime, pragueDate } from './util.js';
import { loadStats, saveStats, loadProgress, loadDaily, saveSet } from './store.js';
import { $, set, show, flashText } from './ui.js';

const BADGE_KEY = 'bd-badges';
const loadBadges = () => { try { return JSON.parse(localStorage.getItem(BADGE_KEY)) || {}; } catch { return {}; } };
const saveBadges = (b) => { try { localStorage.setItem(BADGE_KEY, JSON.stringify(b)); } catch { /* plné úložiště */ } };

// ---------- záznam událostí ----------
function onEnd(e) {
  saveStats(record(loadStats(), e));
  const have = loadBadges();
  const ctx = { e, stats: loadStats(), stars: loadProgress().stars, streak: streak(loadDaily().days, pragueDate()) };
  const got = newBadges(have, ctx);
  if (!got.length) return;
  for (const id of got) have[id] = pragueDate();
  saveBadges(have);
  toast(got.map((id) => t(`b_${id}`)).join(', '));
}

let toastT = 0;
function toast(names) {
  const el = $('toast');
  el.textContent = `${t('badgeNew')}: ${names}`;
  el.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => { el.hidden = true; }, 3500);
}

// ---------- obrazovka statistik ----------
const h = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || '', textContent: text ?? '' });
function table(head, rows) {
  const tb = h('table', 'stat');
  const tr = tb.insertRow();
  for (const x of head) tr.append(h('th', '', x));
  for (const r of rows) { const row = tb.insertRow(); for (const x of r) row.insertCell().textContent = x; }
  return tb;
}
// sloupcový graf posledních her (výška podle hodnoty, 0 = nevyřešeno)
function bars(vals, inv) {
  const box = h('div', 'bars');
  const max = Math.max(1, ...vals);
  for (const v of vals) {
    const b = h('i', v ? '' : 'none');
    b.style.height = `${v ? Math.max(8, (inv ? 1 - v / max * 0.8 : v / max) * 100) : 8}%`;
    box.append(b);
  }
  return box;
}

// graf jen když je co ukázat
const hist = (vals, inv) => (vals.length ? [h('p', 'lab', t('stLast')), bars(vals, inv)] : []);

function renderStats() {
  const s = { num: {}, word: {}, rapid: {}, match: { played: 0, won: 0 }, hist: { num: [], word: [] }, ...loadStats() };
  const days = loadDaily().days, stars = loadProgress().stars, have = loadBadges();
  const box = $('statsBody');
  box.replaceChildren();
  const card = (title, ...kids) => { const c = h('div', 'card'); c.append(h('h2', '', title), ...kids); box.append(c); };

  card(t('numbers'), table([t('difficulty'), t('stPlayed'), t('stSolved'), t('stBest'), t('stAvg')],
    Object.keys(NUM_LEVELS).map((k) => {
      const x = s.num[k] || { played: 0, solved: 0, best: 0, sum: 0 };
      return [t(k), x.played, x.played ? `${Math.round(x.solved * 100 / x.played)} %` : '–',
        x.best ? fmtTime(x.best) : '–', x.solved ? fmtTime(x.sum / x.solved) : '–'];
    })), ...hist(s.hist.num, true));

  card(`${t('words')} (${lang().toUpperCase()})`, table([t('difficulty'), t('stPlayed'), t('stLongest'), t('stAvgLen')],
    Object.keys(WORD_LEVELS).map((k) => {
      const x = s.word[`${lang()}-${k}`] || { played: 0, bestLen: 0, bestWord: '', sumLen: 0 };
      return [t(k), x.played, x.bestWord ? x.bestWord.toUpperCase() : '–', x.played ? (x.sumLen / x.played).toFixed(1) : '–'];
    })), ...hist(s.hist.word, false));

  card(t('stOther'), table(['', ''], [
    [t('levels'), `★ ${total(stars)} / 600`],
    [t('dailyTitle'), `${t('streak', streak(days, pragueDate()))} · ${t('stBestStreak', bestStreak(days))} · ${t('stDays', daysPlayed(days))}`],
    [t('rapid'), `${t('numbers')} ${s.rapid.num || 0} · ${t('words')} ${s.rapid.word || 0}`],
    [t('duel'), `${s.match.won} / ${s.match.played}`],
  ]));

  const grid = h('div', 'badges');
  for (const b of BADGES) {
    const el = h('div', 'badge' + (have[b.id] ? ' on' : ''));
    el.append(h('b', '', t(`b_${b.id}`)), h('small', '', t(`bd_${b.id}`)));
    grid.append(el);
  }
  card(`${t('badges')} · ${Object.keys(have).length} / ${BADGES.length}`, grid);
}

// ---------- nastavení ----------
function markSet() {
  for (const b of $('setSound').children) b.classList.toggle('on', String(set.sound) === b.dataset.v);
  for (const b of $('setVib').children) b.classList.toggle('on', String(set.vibrate) === b.dataset.v);
}

export function initStats() {
  listen(onEnd);
  $('statsBtn').onclick = () => { renderStats(); show('stats'); };
  $('statsBack').onclick = () => show('menu');
  const toggle = (id, key) => $(id).addEventListener('click', (e) => {
    const v = e.target.closest('button')?.dataset.v;
    if (!v) return;
    set[key] = v === 'true';
    saveSet(set);
    markSet();
  });
  toggle('setSound', 'sound');
  toggle('setVib', 'vibrate');
  markSet();
}
