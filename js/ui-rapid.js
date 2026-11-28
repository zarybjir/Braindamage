// ---------- rychlá hra: za 3 minuty co nejvíc zadání ----------
// Zadání jdou od lehkých po těžší (RAPID_NUM / RAPID_WORD), každé dostane zbytek celkového času.
// Čísla: bod za vyřešení. Slova: bod za slovo délky nejdelšího běžného slova (kolo pak hned
// skončí). Přeskočit jde kdykoli (Čísla – tlačítko Přeskočit, Slova – Hotovo).
import { RAPID_S, RAPID_NUM, RAPID_WORD, OPS } from './data.js';
import { letters } from './words.js';
import { loadDict } from './dict.js';
import { playNum, work } from './ui-num.js';
import { playWord } from './ui-word.js';
import { t, lang } from './i18n.js';
import { rng } from './util.js';
import { loadStats, saveStats } from './store.js';
import { show, showResult, hideResult } from './ui.js';
import { onGameEnd } from './events.js';

let st = null;
const now = () => performance.now();
const left = () => RAPID_S * 1000 - (now() - st.t0);

// zadání k-tého kola (Čísla přes worker, Slova hned)
function puzzle(type, k) {
  if (type === 'num') {
    const [level, size] = RAPID_NUM[Math.min(k, RAPID_NUM.length - 1)];
    return work({ level, size, ops: OPS.join('') });
  }
  const level = RAPID_WORD[Math.min(k, RAPID_WORD.length - 1)];
  return Promise.resolve(letters(level, lang(), st.dict.common, rng(crypto.getRandomValues(new Uint32Array(1))[0])));
}

export async function startRapid(type) {
  const s = { type, score: 0, k: 0 };
  st = s;
  if (type === 'word') {
    try { s.dict = await loadDict(lang()); } catch { st = null; return show('menu'); }
  }
  s.next = puzzle(type, 0);
  s.t0 = now();
  round();
}

async function round() {
  const s = st;
  const g = await s.next;
  if (st !== s) return;
  const ms = left();
  if (ms <= 0) return final();
  s.k++;
  s.next = puzzle(s.type, s.k); // další zadání se připravuje během hry
  const label = `${t('rapid')} · ${s.score}`;
  const opts = { onEnd: (r) => roundEnd(s, r, g), onQuit: leave, skip: true };
  if (s.type === 'num') playNum({ ...g, limit: ms / 1000 }, label, opts);
  else playWord({ letters: g.letters, limit: ms / 1000 }, s.dict, label, { ...opts, target: g.L });
}

function roundEnd(s, r, g) {
  if (st !== s) return;
  if (s.type === 'num' ? r.ok : r.len >= g.L) s.score++;
  if (left() <= 0) return final();
  round();
}

function final() {
  const s = st;
  const stats = loadStats();
  stats.rapid = { num: 0, word: 0, ...stats.rapid };
  const best = Math.max(stats.rapid[s.type] || 0, s.score);
  stats.rapid[s.type] = best;
  saveStats(stats);
  onGameEnd({ kind: 'rapid', game: s.type, score: s.score });
  showResult({
    text: t('rapidScore', s.score),
    sub: `${t('rapid')} · ${t(s.type === 'num' ? 'numbers' : 'words')} · ${t('rapidBest', best)}`,
    next: () => startRapid(s.type),
    nextLabel: 'again',
    menu: leave,
  });
}

function leave() {
  st = null;
  hideResult();
  show('menu');
}

export function initRapid() {
  document.getElementById('numRapid').onclick = () => startRapid('num');
  document.getElementById('wRapid').onclick = () => startRapid('word');
}
