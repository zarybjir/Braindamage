// ---------- výzva odkazem: odeslání a hraní ----------
import { WEB_URL } from './data.js';
import { encode, decode } from './challenge.js';
import { compare } from './match.js';
import { solve } from './solver.js';
import { best } from './words.js';
import { loadDict } from './dict.js';
import { playNum, stepText } from './ui-num.js';
import { playWord } from './ui-word.js';
import { t } from './i18n.js';
import { fmtTime } from './util.js';
import { $, show, showResult, hideResult, share, flash } from './ui.js';

let dict = null; // slovník jazyka výzvy (Slova)

const base = () => (globalThis.Android ? WEB_URL : `${location.origin}${location.pathname}`);
const desc = (c, x) => (c.g === 'num' ? (x.ok ? t('solvedIn', fmtTime(x.t)) : t('notSolved'))
  : (x.len ? t('shareWord', x.len, fmtTime(x.t)) : t('noWord')));

export function sendChallenge(c) {
  const what = `${t(c.g === 'num' ? 'numbers' : 'words')}, ${desc(c, c)}`;
  share(`${t('challengeText', what)} ${base()}?c=${encode(c)}`);
}

// soupeř hraje zadání z odkazu
export async function startChallenge(c) {
  const opts = { onQuit: menu, onEnd: (r) => done(c, r) };
  if (c.g === 'num') return playNum({ nums: c.nums, target: c.target, ops: c.ops, limit: c.limit }, t('challengeTitle'), opts);
  try { dict = await loadDict(c.lang); } catch { return menu(); }
  playWord({ letters: [...c.letters], limit: c.limit }, dict, t('challengeTitle'), opts);
}

function done(c, r) {
  const mine = c.g === 'num' ? { ok: !!r.ok, t: Math.round(r.t) } : { len: r.len || 0, t: Math.round(r.t || 0) };
  const w = compare(c.g, mine, c); // 1 = vyhrál jsem
  let lists = [];
  if (c.g === 'num' && !mine.ok) lists = [{ label: t('solution'), items: (solve(c.nums, c.target, c.ops) || []).map(stepText) }];
  if (c.g === 'word') lists = [{ label: t('longest'), items: best([...c.letters], dict.all) }];
  showResult({
    text: t(w > 0 ? 'win' : w < 0 ? 'lose' : 'tie'),
    sub: `${t('you')}: ${desc(c, mine)} · ${t('opponent')}: ${desc(c, c)}`,
    lists,
    upper: c.g === 'word',
    next: () => sendChallenge({ ...c, ...mine }), // odveta: stejné zadání s mým výsledkem
    nextLabel: 'rematch',
    menu,
  });
}

function menu() {
  hideResult();
  show('menu');
}

export function initChallenge() {
  const q = new URLSearchParams(location.search).get('c');
  if (!q) return;
  history.replaceState(null, '', location.pathname);
  const c = decode(q);
  if (!c) return flash('challengeBad', $('mMsg'));
  startChallenge(c);
}
