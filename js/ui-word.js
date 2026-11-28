// ---------- herní obrazovka Slova ----------
import { WordGame, best, canPick, pickLetter } from './words.js';
import { WORD_LEVELS, PICK_MIN } from './data.js';
import { sfx } from './sfx.js';
import { onGameEnd } from './events.js';
import { sendChallenge } from './ui-challenge.js';
import { loadDict } from './dict.js';
import { t, lang } from './i18n.js';
import { fmtTime, rng } from './util.js';
import { $, show, flash, flashText, shake, showTime, showResult, hideResult, resultOpen } from './ui.js';

let game = null, dict = null, levelKey = null, timer = 0, req = 0;
let mode = null; // kolo zápasu nebo úrovně: { onEnd(result), onQuit(), target, hints, goal }; null = volná hra
let picking = null, pickRand = null; // vybraná písmena během výběru (volná hra)
// nápověda: odkrývá písmena slova goal (nejdelší běžné slovo); ve volné hře a v úrovních
let goal = '', hintN = 0;
const hintsOn = () => !mode || !!mode.hints;
const now = () => performance.now();
const rnd = () => rng(crypto.getRandomValues(new Uint32Array(1))[0]);
const ERR = { short: 'errShort', dict: 'errDict', dup: 'errDup' };

// ---------- start kola ----------
// kolo s daným zadáním a slovníkem ({ all, common } z loadDict) – zápas a úrovně postupu;
// výsledek { len, t, w, words } dostane opts.onEnd; opts.target: délka, při které kolo hned skončí
export function playWord(puzzle, wordDict, label, opts) {
  mode = opts;
  req++;
  dict = wordDict;
  picking = null;
  setPicking(false);
  stopTimer();
  hideResult();
  show('wplay');
  $('wplay').classList.remove('loading');
  $('wlvl').textContent = label;
  $('wmsg').textContent = '';
  game = new WordGame(puzzle, now());
  goal = opts.goal || '';
  hintN = 0;
  if (opts.elapsed) game.t0 -= opts.elapsed; // rozehrané slovo dne
  render();
  timer = setInterval(tick, 200);
}

export async function startWord(key) {
  levelKey = key;
  mode = null;
  game = null;
  stopTimer();
  hideResult();
  show('wplay');
  $('wplay').classList.add('loading');
  $('wlvl').textContent = t(key);
  $('wtime').textContent = '';
  for (const id of ['wword', 'wtiles', 'wfound']) $(id).replaceChildren();
  $('wmsg').textContent = t('dictLoading');
  const id = ++req;
  try {
    dict = await loadDict(lang());
  } catch {
    if (id === req) $('wmsg').textContent = t('dictOffline');
    return;
  }
  if (id !== req) return; // mezitím odchod nebo nové kolo
  // volná hra: hráč nejdřív volí souhlásky a samohlásky, čas běží až od posledního písmene
  $('wplay').classList.remove('loading');
  picking = [];
  pickRand = rnd();
  renderPick();
}

// ---------- výběr písmen ----------
function setPicking(on) {
  if (!on) $('wmsg').classList.remove('hint');
  $('wpick').hidden = !on;
  $('wbtns').hidden = on;
  $('wdone').hidden = on;
}

function renderPick() {
  const lv = WORD_LEVELS[levelKey];
  setPicking(true);
  $('wword').replaceChildren();
  $('wfound').replaceChildren();
  $('wmsg').textContent = t('pickHint', lv.n, PICK_MIN);
  $('wmsg').classList.add('hint');
  // během výběru jen zobrazení (ne tlačítka), aby vybraná písmena nevypadala neaktivně
  $('wtiles').replaceChildren(...Array.from({ length: lv.n }, (_, k) =>
    Object.assign(document.createElement('span'), { className: 'tile' + (k < picking.length ? '' : ' gap'), textContent: picking[k] || '' })));
  $('wcons').disabled = !canPick(lv.n, picking, false, lang(), PICK_MIN);
  $('wvow').disabled = !canPick(lv.n, picking, true, lang(), PICK_MIN);
  $('wtime').textContent = fmtTime(lv.limit * 1000);
}

function pick(vowel) {
  const lv = WORD_LEVELS[levelKey];
  if (!picking || !canPick(lv.n, picking, vowel, lang(), PICK_MIN)) return;
  picking.push(pickLetter(lang(), vowel, picking, pickRand));
  sfx('tap');
  if (picking.length < lv.n) return renderPick();
  game = new WordGame({ letters: picking, limit: lv.limit }, now());
  goal = (best(picking, dict.common, 1)[0] || best(picking, dict.all, 1)[0] || '');
  hintN = 0;
  picking = null;
  setPicking(false);
  $('wmsg').textContent = '';
  $('wmsg').classList.remove('hint');
  render();
  timer = setInterval(tick, 200);
}

function stopTimer() { clearInterval(timer); timer = 0; }

function tick() {
  if (!game) return;
  if (game.tick(now())) finish();
  showTime($('wtime'), game, now());
}

// ---------- vykreslení ----------
const btn = (cls, ch, data) => Object.assign(document.createElement('button'), { className: cls, textContent: ch }, data);

function render() {
  $('wword').replaceChildren(...game.word.map((id, pos) => {
    const b = btn('tile', game.letters[id]);
    b.dataset.pos = pos;
    return b;
  }));
  $('wtiles').replaceChildren(...game.tiles.map((tl) => {
    const used = game.used(tl.id);
    const b = btn('tile' + (used ? ' gap' : ''), used ? '' : tl.ch);
    b.dataset.id = tl.id;
    b.disabled = used;
    return b;
  }));
  const top = game.best();
  $('wfound').replaceChildren(...game.found.map((f) => Object.assign(document.createElement('li'),
    { textContent: `${f.w} ${f.w.length}`, className: f === top ? 'best' : '' })));
  $('wclear').disabled = !game.word.length;
  $('wsend').disabled = !game.word.length;
  $('whint').hidden = !hintsOn() || !goal;
  $('whint').disabled = game.status !== 'play' || hintN >= goal.length - 1;
  tick();
}

function finish() {
  stopTimer();
  game.finish(now());
  const b = game.best();
  render();
  const words = game.found.map((f) => f.w);
  sfx(b ? 'win' : 'fail');
  if (!mode) onGameEnd({ kind: 'free', game: 'word', level: levelKey, lang: lang(), len: b ? b.w.length : 0, w: b ? b.w : '', t: b ? b.t : 0 });
  if (mode) return mode.onEnd(b ? { len: b.w.length, t: b.t, w: b.w, words, hints: hintN } : { len: 0, t: 0, w: '', words, hints: hintN });
  showResult({
    text: b ? t('wordBest', b.w.toUpperCase()) : t('noWord'),
    sub: b ? t('wordLen', b.w.length, fmtTime(b.t)) : '',
    lists: [
      { label: t('longest'), items: best(game.letters, dict.all) },
      { label: t('yourWords'), items: game.found.map((f) => f.w) },
    ],
    upper: true,
    next: () => startWord(levelKey),
    menu: leaveWord,
    extra: { label: 'challenge', fn: () => sendChallenge({ g: 'word', lang: lang(), letters: game.letters.join(''),
      limit: Math.round(game.limit / 1000), len: b ? b.w.length : 0, t: b ? Math.round(b.t) : 0 }) },
  });
}

// ---------- vstup ----------
const playing = () => game && game.status === 'play';

function addLetter(id) { if (playing() && game.add(id)) { sfx('tap'); render(); } }
function removeAt(pos) { if (playing() && game.remove(pos)) render(); }

function send() {
  if (!playing()) return;
  // pravidlo úrovně: slovo musí obsahovat písmeno mode.must
  if (mode?.must && game.word.length && !game.text().includes(mode.must)) {
    shake($('wword'));
    sfx('bad');
    return flashText(t('errMust', mode.must.toUpperCase()), $('wmsg'));
  }
  const r = game.submit(dict.all, now());
  if (r.reason === 'over') return finish();
  render();
  if (!r.ok) {
    shake($('wword'));
    sfx('bad');
    flash(ERR[r.reason]);
  } else if (mode?.target && r.w.length >= mode.target) {
    finish(); // nejdelší možné slovo – lepší výsledek už nejde
  } else {
    sfx('word');
  }
}

export function leaveWord() {
  picking = null;
  stopTimer();
  game = null;
  req++;
  if (mode) { const m = mode; mode = null; return m.onQuit(); }
  hideResult();
  show('menu');
}

export function initWord() {
  $('wtiles').addEventListener('click', (e) => { const b = e.target.closest('button.tile'); if (b) addLetter(+b.dataset.id); });
  $('wword').addEventListener('click', (e) => { const b = e.target.closest('button.tile'); if (b) removeAt(+b.dataset.pos); });
  $('wclear').onclick = () => { if (playing()) { game.clear(); render(); } };
  $('wshuf').onclick = () => { if (playing()) { game.shuffle(rnd()); render(); } };
  $('wsend').onclick = send;
  $('wdone').onclick = () => { if (playing()) finish(); };
  $('wcons').onclick = () => pick(false);
  $('whint').onclick = () => {
    if (!playing() || !hintsOn() || !goal || hintN >= goal.length - 1) return;
    hintN++;
    render();
    flashText(t('hintWord', goal.slice(0, hintN).toUpperCase(), goal.length), $('wmsg'), 6000);
  };
  $('wvow').onclick = () => pick(true);
  $('wback').onclick = leaveWord;
  document.addEventListener('keydown', (e) => {
    if (!$('wplay').classList.contains('on') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') return leaveWord();
    if (!game) return;
    if (resultOpen()) { if (e.key === 'Enter' && !$('next').hidden) $('next').click(); return; }
    const k = e.key.toLowerCase();
    if (e.key === 'Enter') send();
    else if (e.key === 'Backspace') removeAt(game.word.length - 1);
    else if ([...k].length === 1) {
      const tl = game.tiles.find((x) => x.ch === k && !game.used(x.id));
      if (!tl) return;
      addLetter(tl.id);
    } else return;
    e.preventDefault();
  });
}

// zastaví kolo bez výsledku (zápas skončil, soupeř odešel)
export function stopWord() { stopTimer(); mode = null; game = null; }
