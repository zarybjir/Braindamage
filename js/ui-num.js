// ---------- herní obrazovka Čísla ----------
import { Game } from './game.js';
import { NUM_LEVELS, OP_SIGN } from './data.js';
import { t } from './i18n.js';
import { fmtTime } from './util.js';
import { $, show, flash, shake } from './ui.js';

const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
let game = null, levelKey = null, ops = '', sel = null, op = null, timer = 0, req = 0;

const now = () => performance.now();
const stepText = (s) => `${s.a} ${OP_SIGN[s.op]} ${s.b} = ${s.r}`;
const fill = (ol, steps) => { ol.replaceChildren(...steps.map((s) => Object.assign(document.createElement('li'), { textContent: stepText(s) }))); };

// ---------- start kola ----------
export function startNum(key, useOps = NUM_LEVELS[key].ops) {
  levelKey = key;
  ops = useOps;
  game = null;
  stopTimer();
  show('play');
  $('result').hidden = true;
  $('play').classList.add('loading');
  $('lvl').textContent = t(key);
  $('target').textContent = '…';
  $('time').textContent = '';
  $('tiles').replaceChildren();
  $('res').replaceChildren();
  $('steps').replaceChildren();
  $('msg').textContent = t('loading');
  const seed = crypto.getRandomValues(new Uint32Array(1))[0];
  worker.postMessage({ id: ++req, level: key, ops, seed });
}

worker.onmessage = ({ data }) => {
  if (data.id !== req) return; // starší požadavek
  if (data.err) { $('msg').textContent = data.err; return; }
  game = new Game(data.g, now());
  game.solution = data.g.solution;
  sel = op = null;
  $('play').classList.remove('loading');
  $('msg').textContent = '';
  $('target').textContent = game.target;
  render();
  timer = setInterval(tick, 200);
};

function stopTimer() { clearInterval(timer); timer = 0; }

function tick() {
  if (!game) return;
  if (game.tick(now())) finish();
  const ms = game.limit ? game.left(now()) : game.elapsed(now());
  const el = $('time');
  el.textContent = fmtTime(game.limit ? ms + 999 : ms);
  el.classList.toggle('low', !!game.limit && ms < 10000 && game.status === 'play');
}

// ---------- vykreslení ----------
// Horní řádek: zadaná čísla na pevných místech, místo použitého zůstane prázdné.
// Spodní řádek: mezivýsledky v pořadí vzniku.
const isStart = (tl) => tl.id < game.start0.length;
const results = () => game.tiles.filter((tl) => !isStart(tl)).sort((a, b) => a.id - b.id);
// pořadí, v jakém jsou dlaždice vidět (pro klávesy 1–9)
const visible = () => [...game.start0.filter((s) => game.tiles.some((tl) => tl.id === s.id)), ...results()];

function tileBtn(tl) {
  const b = document.createElement('button');
  b.className = 'tile' + (isStart(tl) ? '' : ' new') + (tl.id === sel ? ' sel' : '')
    + (game.status === 'won' ? ' win' : '');
  b.dataset.id = tl.id;
  b.textContent = tl.v;
  return b;
}

function render() {
  const has = new Set(game.tiles.map((tl) => tl.id));
  $('tiles').replaceChildren(...game.start0.map((s) => {
    if (has.has(s.id)) return tileBtn(s);
    const gap = document.createElement('span');
    gap.className = 'tile gap';
    return gap;
  }));
  $('res').replaceChildren(...results().map(tileBtn));
  fill($('steps'), game.steps);
  for (const b of $('ops').children) {
    b.disabled = !ops.includes(b.dataset.op);
    b.classList.toggle('sel', b.dataset.op === op);
  }
  $('undo').disabled = $('reset').disabled = !game.steps.length || game.status !== 'play';
  tick();
}

function finish() {
  stopTimer();
  const won = game.status === 'won';
  $('resText').textContent = won ? t('solved', fmtTime(game.elapsed(now()))) : t('timeout');
  $('resSolLab').hidden = $('resSol').hidden = won;
  if (!won) fill($('resSol'), game.solution);
  $('result').hidden = false;
  render();
  $('next').focus();
}

// ---------- vstup ----------
function tapTile(id) {
  if (!game || game.status !== 'play') return;
  if (sel === null || op === null) {
    sel = sel === id ? null : id;
    op = null;
  } else if (sel === id) {
    sel = op = null;
  } else {
    const r = game.move(sel, op, id, now());
    if (!r.ok) {
      if (r.reason === 'over') return finish();
      op = null;
      render(); // dlaždice vznikají znovu, třese se až nová
      shake($('board').querySelector(`[data-id="${id}"]`));
      return flash(r.reason === 'div' ? 'errDiv' : r.reason === 'zero' ? 'errZero' : 'errNeg');
    }
    sel = r.tile.id; // výsledek zůstane vybraný pro další krok
    op = null;
    if (game.status === 'won') { sel = null; render(); return finish(); }
  }
  render();
}

function tapOp(o) {
  if (!game || game.status !== 'play' || !ops.includes(o)) return;
  if (sel === null) return flash('pickTile');
  op = op === o ? null : o;
  render();
}

function undo() { if (game?.undo()) { sel = op = null; render(); } }
function reset() { if (game?.reset()) { sel = op = null; render(); } }

export function leaveNum() { stopTimer(); game = null; req++; show('menu'); }

export function initNum() {
  $('board').addEventListener('click', (e) => {
    const b = e.target.closest('button.tile');
    if (b) tapTile(+b.dataset.id);
  });
  $('ops').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) tapOp(b.dataset.op); });
  $('undo').onclick = undo;
  $('reset').onclick = reset;
  $('back').onclick = leaveNum;
  $('toMenu').onclick = leaveNum;
  $('next').onclick = () => startNum(levelKey, ops);
  document.addEventListener('keydown', (e) => {
    if (!$('play').classList.contains('on') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') return leaveNum();
    if (!game) return;
    if (!$('result').hidden) { if (e.key === 'Enter') startNum(levelKey, ops); return; }
    const k = { x: '*', X: '*', ':': '/' }[e.key] ?? e.key;
    if (/^[1-9]$/.test(k)) {
      const tl = visible()[+k - 1];
      if (tl) tapTile(tl.id);
    } else if ('+-*/'.includes(k)) { tapOp(k); }
    else if (e.key === 'Backspace') { undo(); }
    else return;
    e.preventDefault();
  });
}
