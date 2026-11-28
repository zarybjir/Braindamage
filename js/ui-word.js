// ---------- herní obrazovka Slova ----------
import { WordGame, letters, best } from './words.js';
import { loadDict } from './dict.js';
import { t, lang } from './i18n.js';
import { fmtTime, rng } from './util.js';
import { $, show, flash, shake, showTime, showResult, hideResult, resultOpen } from './ui.js';

let game = null, dict = null, levelKey = null, timer = 0, req = 0;
let mode = null; // kolo zápasu: { onEnd(result), onQuit() }; null = volná hra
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
  stopTimer();
  hideResult();
  show('wplay');
  $('wplay').classList.remove('loading');
  $('wlvl').textContent = label;
  $('wmsg').textContent = '';
  game = new WordGame(puzzle, now());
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
  game = new WordGame(letters(key, lang(), dict.common, rnd()), now());
  $('wplay').classList.remove('loading');
  $('wmsg').textContent = '';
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
  tick();
}

function finish() {
  stopTimer();
  game.finish(now());
  const b = game.best();
  render();
  const words = game.found.map((f) => f.w);
  if (mode) return mode.onEnd(b ? { len: b.w.length, t: b.t, w: b.w, words } : { len: 0, t: 0, w: '', words });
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
  });
}

// ---------- vstup ----------
const playing = () => game && game.status === 'play';

function addLetter(id) { if (playing() && game.add(id)) render(); }
function removeAt(pos) { if (playing() && game.remove(pos)) render(); }

function send() {
  if (!playing()) return;
  const r = game.submit(dict.all, now());
  if (r.reason === 'over') return finish();
  render();
  if (!r.ok) {
    shake($('wword'));
    flash(ERR[r.reason]);
  } else if (mode?.target && r.w.length >= mode.target) {
    finish(); // nejdelší možné slovo – lepší výsledek už nejde
  }
}

export function leaveWord() {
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
