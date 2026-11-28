// ---------- postup: menu, mřížka úrovní, hraní úrovně ----------
import { LEVELS } from './levels.js';
import { CHAPTER, CHAPTER_NEED } from './data.js';
import { COUNT, chapters, chapterStars, numStars, numLimits, wordStars, total, unlocked, lockReason, nextLevel, record } from './progress.js';
import { loadDict } from './dict.js';
import { playNum, stepText } from './ui-num.js';
import { playWord } from './ui-word.js';
import { t, lang } from './i18n.js';
import { fmtTime } from './util.js';
import { loadProgress, saveProgress } from './store.js';
import { $, show, showResult, hideResult } from './ui.js';
import { onGameEnd } from './events.js';

const prog = loadProgress();
const starText = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);

// ---------- menu ----------
export function renderCard() {
  $('progStars').textContent = `★ ${t('starsOf', total(prog.stars), COUNT * 3)}`;
  $('progGo').textContent = t('progGo', nextLevel(prog.stars) + 1);
}

// ---------- mřížka úrovní ----------
function renderGrid() {
  $('progTotal').textContent = `★ ${total(prog.stars)}`;
  const box = $('levelGrid');
  box.replaceChildren();
  for (let c = 0; c < chapters(); c++) {
    const first = c * CHAPTER;
    const head = document.createElement('p');
    head.className = 'lab chap';
    head.textContent = `${first + 1}–${Math.min(COUNT, first + CHAPTER)} · ★ ${t('starsOf', chapterStars(prog.stars, c), CHAPTER * 3)}`;
    if (lockReason(prog.stars, first) === 'chapter') head.textContent += ` · ${t('chapNeed', CHAPTER_NEED)}`;
    const grid = document.createElement('div');
    grid.className = 'lvls';
    for (let i = first; i < Math.min(COUNT, first + CHAPTER); i++) {
      const b = document.createElement('button');
      const open = unlocked(prog.stars, i);
      b.className = 'lvl' + (open ? '' : ' locked');
      b.disabled = !open;
      b.dataset.i = i;
      b.setAttribute('aria-label', t('level', i + 1));
      b.innerHTML = `<b>${i + 1}</b><small>${LEVELS[i].t === 'num' ? '123' : 'ABC'}${LEVELS[i].rule ? ' ⚑' : ''}</small><span>${starText(prog.stars[i] || 0)}</span>`;
      grid.append(b);
    }
    box.append(head, grid);
  }
}

export function showLevels() {
  hideResult();
  renderGrid();
  show('levels');
  // posun na úroveň, kde se pokračuje
  document.querySelector(`#levelGrid [data-i="${nextLevel(prog.stars)}"]`)?.scrollIntoView({ block: 'center' });
}

// popisek pravidla úrovně do záhlaví („ · bez sčítání“)
const ruleText = (lv, w) => (lv.rule ? ` · ${t('rule_' + lv.rule, (w?.ch || '').toUpperCase())}` : '');

// ---------- hraní úrovně ----------
export async function playLevel(i) {
  const lv = LEVELS[i];
  const opts = { onEnd: (r) => done(i, r), onQuit: showLevels, hints: true };
  if (lv.t === 'num') {
    const puzzle = { nums: lv.nums, target: lv.target, ops: lv.ops, limit: lv.limit,
      solution: lv.solution.map(([a, op, b, r]) => ({ a, op, b, r })) };
    return playNum(puzzle, t('level', i + 1) + ruleText(lv), { ...opts, noUndo: lv.rule === 'noUndo' });
  }
  const w = lv[lang()];
  let dict;
  try { dict = await loadDict(lang()); } catch { return showLevels(); }
  playWord({ letters: [...w.letters], limit: lv.limit }, dict, `${t('level', i + 1)} · ${t('maxLen', w.L)}${ruleText(lv, w)}`,
    { ...opts, target: w.L, goal: w.goal[0], must: lv.rule === 'letter' ? w.ch : '' });
}

function done(i, r) {
  const lv = LEVELS[i];
  const s0 = lv.t === 'num' ? numStars(r, lv.limit) : wordStars(r.len, lv[lang()].L);
  const s = s0 ? Math.max(1, s0 - (r.hints || 0)) : 0; // každá nápověda ubere hvězdu, splnění dá aspoň 1
  prog.stars = record(prog.stars, i, s);
  saveProgress(prog);
  onGameEnd({ kind: 'level', game: lv.t, i, stars: s, ok: !!r.ok, len: r.len || 0 });
  const goOn = s > 0 && unlocked(prog.stars, i + 1);
  let sub, lists;
  if (lv.t === 'num') {
    const [l3, l2] = numLimits(lv.limit).map(fmtTime);
    sub = `${r.ok ? t('solved', fmtTime(r.t)) : t('timeout')} · ${t('numStarsInfo', l3, l2)}`;
    lists = r.ok ? [] : [{ label: t('solution'), items: lv.solution.map(([a, op, b, res]) => stepText({ a, op, b, r: res })) }];
  } else {
    const w = lv[lang()];
    sub = r.len ? t('wordScore', r.w.toUpperCase(), r.len, w.L) : t('noWord');
    lists = [{ label: t('longest'), items: w.best }];
  }
  if (r.hints) sub += ` · ${t('hintCost')}`;
  if (s > 0 && !goOn && i + 1 < COUNT) sub += ` · ${t('chapNeed', CHAPTER_NEED)}`;
  showResult({
    text: s ? `${starText(s)}` : t('levelFail'),
    sub: `${t('level', i + 1)} · ${sub}`,
    lists,
    upper: lv.t === 'word',
    next: () => playLevel(goOn ? i + 1 : i),
    nextLabel: goOn ? 'nextLevel' : 'retry',
    menu: showLevels,
    menuLabel: 'levels',
  });
}

export function initProg() {
  renderCard();
  $('progGo').onclick = () => playLevel(nextLevel(prog.stars));
  $('progAll').onclick = showLevels;
  $('levelsBack').onclick = () => { renderCard(); show('menu'); };
  $('levelGrid').addEventListener('click', (e) => {
    const b = e.target.closest('button.lvl');
    if (b && !b.disabled) playLevel(+b.dataset.i);
  });
}
