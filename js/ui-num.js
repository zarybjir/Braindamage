// ---------- herní obrazovka Čísla ----------
import { Game } from './game.js';
import { OP_SIGN, OPS } from './data.js';
import { opsValid } from './gen.js';
import { t } from './i18n.js';
import { fmtTime } from './util.js';
import { saveSet } from './store.js';
import { $, set, show, flash, flashText, shake, showTime, showResult, hideResult, resultOpen } from './ui.js';
import { analyze } from './solver.js';
import { sfx } from './sfx.js';
import { onGameEnd } from './events.js';
import { sendChallenge } from './ui-challenge.js';

const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
let game = null, sel = null, op = null, timer = 0, req = 0, seq = 0;
let ahead = null; // předpočítané další zadání { key, id, g }
let mode = null;  // kolo zápasu: { onEnd(result), onQuit() }; null = volná hra
let hints = 0;    // kolik nápověd hráč v kole použil
// nápověda: ve volné hře a tam, kde ji režim povolí (úrovně – stojí hvězdu)
const hintsOn = () => !mode || !!mode.hints;
const calls = new Map(); // id požadavku → resolve (zadání pro zápas)

const now = () => performance.now();
export const stepText = (s) => `${s.a} ${OP_SIGN[s.op]} ${s.b} = ${s.r}`;
// provedené kroky bez vnitřních údajů (pro zápas: soupeř uvidí moje řešení)
const stepsOut = () => game.steps.map(({ a, op, b, r }) => ({ a, op, b, r }));
const fill = (ol, steps) => { ol.replaceChildren(...steps.map((s) => Object.assign(document.createElement('li'), { textContent: stepText(s) }))); };

// aktuální volby z menu (uložené v nastavení)
const cfg = () => ({ level: set.numLevel, size: set.numSize, ops: set.ops });
const cfgKey = (c) => `${c.level}|${c.size}|${c.ops}`;
const ask = (c) => {
  worker.postMessage({ id: ++seq, ...c, seed: crypto.getRandomValues(new Uint32Array(1))[0] });
  return seq;
};
// zatímco se hraje, worker připraví další zadání se stejnými volbami
const prefetch = () => { const c = cfg(); ahead = { key: cfgKey(c), id: ask(c), g: null }; };

// ---------- start kola ----------
function prepare(label) {
  game = null;
  stopTimer();
  show('play');
  hideResult();
  $('play').classList.add('loading');
  $('lvl').textContent = label;
  $('target').textContent = '…';
}

export function startNum() {
  const c = cfg();
  mode = null;
  prepare(`${t(c.level)} · ${t('size_' + c.size)}`);
  $('time').textContent = '';
  $('tiles').replaceChildren();
  $('res').replaceChildren();
  $('steps').replaceChildren();
  $('msg').textContent = t('loading');
  const pre = ahead?.key === cfgKey(c) ? ahead : null;
  ahead = null;
  if (pre?.g) return begin(pre.g);
  req = pre ? pre.id : ask(c); // předpočítané zadání se ještě počítá – počkat na ně
}

// ---------- kolo zápasu ----------
// zadání kol Čísel pro zápas (počítá worker, aby nezamrzlo rozhraní)
// obecný požadavek na worker (zadání zápasu, číslo dne, zadání rychlé hry)
export function work(msg) {
  return new Promise((resolve, reject) => {
    calls.set(++seq, { resolve, reject });
    worker.postMessage({ id: seq, ...msg, seed: msg.seed ?? crypto.getRandomValues(new Uint32Array(1))[0] });
  });
}
export const matchPuzzles = (m, rounds) => Promise.all(rounds.map((i) => work({ match: m, i })));

// odehraje kolo s daným zadáním; výsledek { ok, t } dostane opts.onEnd
// opts.elapsed: kolik ms už uplynulo (rozehrané číslo dne po znovuotevření aplikace)
export function playNum(puzzle, label, opts) {
  mode = opts;
  prepare(label);
  begin(puzzle);
  if (opts.elapsed) { game.t0 -= opts.elapsed; tick(); }
}

// soupeř vyřešil dřív – kolo končí jako nevyřešené
export function endNumRound() {
  if (!mode || !game || game.status !== 'play') return;
  stopTimer();
  game.status = 'timeout';
  game.tEnd = now();
  render();
  mode.onEnd({ ok: false, t: game.elapsed(now()), steps: stepsOut(), hints });
}

worker.onmessage = ({ data }) => {
  const call = calls.get(data.id);
  if (call) { calls.delete(data.id); return data.err ? call.reject(new Error(data.err)) : call.resolve(data.g); }
  if (ahead && data.id === ahead.id) { if (!data.err) ahead.g = data.g; else ahead = null; return; }
  if (data.id !== req) return; // starší požadavek
  if (data.err) { $('msg').textContent = data.err; return; }
  begin(data.g);
};

function begin(g) {
  req = 0;
  hints = 0;
  game = new Game(g, now());
  game.solution = g.solution;
  sel = op = null;
  $('play').classList.remove('loading');
  $('msg').textContent = '';
  $('target').textContent = game.target;
  render();
  timer = setInterval(tick, 200);
  if (!mode) prefetch();
}

function stopTimer() { clearInterval(timer); timer = 0; }

function tick() {
  if (!game) return;
  if (game.tick(now())) finish();
  showTime($('time'), game, now());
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
    b.disabled = !game.ops.includes(b.dataset.op);
    b.classList.toggle('sel', b.dataset.op === op);
  }
  // pravidlo úrovně „bez kroku zpět“: Zpět a Znovu nejdou
  $('undo').disabled = $('reset').disabled = !game.steps.length || game.status !== 'play' || !!mode?.noUndo;
  $('hint').hidden = !hintsOn() && !mode?.skip;
  $('hint').textContent = t(mode?.skip ? 'skip' : 'hint');
  $('hint').disabled = game.status !== 'play';
  tick();
}

function finish() {
  stopTimer();
  const won = game.status === 'won';
  sfx(won ? 'win' : 'fail');
  if (mode) { render(); return mode.onEnd({ ok: won, t: game.elapsed(now()), steps: stepsOut(), hints }); }
  render();
  const c = cfg();
  onGameEnd({ kind: 'free', game: 'num', level: c.level, size: c.size, ok: won, t: game.elapsed(now()), undos: game.undos, hints });
  showResult({
    text: won ? t('solved', fmtTime(game.elapsed(now()))) : t('timeout'),
    lists: won ? [] : [{ label: t('solution'), items: game.solution.map(stepText) }],
    next: () => startNum(),
    menu: leaveNum,
    extra: { label: 'challenge', fn: () => sendChallenge({ g: 'num', nums: game.start0.map((x) => x.v), target: game.target,
      ops: game.ops, limit: Math.round(game.limit / 1000), ok: won, t: Math.round(game.elapsed(now())) }) },
  });
}

// ---------- vstup ----------
function tapTile(id) {
  if (!game || game.status !== 'play') return;
  if (sel === null || op === null) {
    sel = sel === id ? null : id;
    op = null;
    sfx('tap');
  } else if (sel === id) {
    sel = op = null;
  } else {
    const r = game.move(sel, op, id, now());
    if (!r.ok) {
      if (r.reason === 'over') return finish();
      op = null;
      render(); // dlaždice vznikají znovu, třese se až nová
      sfx('bad');
      shake($('board').querySelector(`[data-id="${id}"]`));
      return flash(r.reason === 'div' ? 'errDiv' : r.reason === 'zero' ? 'errZero' : 'errNeg');
    }
    sel = r.tile.id; // výsledek zůstane vybraný pro další krok
    if (game.status !== 'won') sfx('merge');
    op = null;
    if (game.status === 'won') { sel = null; render(); return finish(); }
  }
  render();
}

function tapOp(o) {
  if (!game || game.status !== 'play' || !game.ops.includes(o)) return;
  if (sel === null) return flash('pickTile');
  op = op === o ? null : o;
  render();
}

function undo() { if (!mode?.noUndo && game?.undo()) { sel = op = null; render(); } }

// nápověda: další krok řešení z aktuálního stavu; první číslo a operace se rovnou vyberou
function hint() {
  if (mode?.skip && game?.status === 'play') return endNumRound(); // rychlá hra: přeskočit
  if (!game || game.status !== 'play' || !hintsOn()) return;
  const a = analyze(game.tiles.map((x) => x.v), game.target, game.ops);
  if (!a) return flashText(t('hintNone'), $('msg'), 4000);
  const s = a.steps[0];
  hints++;
  sel = visible().find((x) => x.v === s.a).id;
  op = s.op;
  render();
  flashText(t('hintStep', stepText(s)), $('msg'), 6000);
}
function reset() { if (!mode?.noUndo && game?.reset()) { sel = op = null; render(); } }

export function leaveNum() {
  stopTimer();
  game = null;
  req = 0;
  if (mode) { const m = mode; mode = null; return m.onQuit(); }
  hideResult();
  show('menu');
}

// ---------- volby v menu ----------
function markMenu() {
  for (const b of $('numLevel').children) b.classList.toggle('on', b.dataset.v === set.numLevel);
  for (const b of $('numSize').children) b.classList.toggle('on', b.dataset.v === set.numSize);
  for (const b of $('numOps').children) {
    b.classList.toggle('on', set.ops.includes(b.dataset.v));
    b.setAttribute('aria-pressed', set.ops.includes(b.dataset.v));
  }
}

function initMenu() {
  const pickOne = (id, field) => $(id).addEventListener('click', (e) => {
    const v = e.target.closest('button')?.dataset.v;
    if (!v) return;
    set[field] = v;
    saveSet(set);
    markMenu();
  });
  pickOne('numLevel', 'numLevel');
  pickOne('numSize', 'numSize');
  $('numOps').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const v = b.dataset.v;
    const next = OPS.filter((o) => (o === v ? !set.ops.includes(o) : set.ops.includes(o))).join('');
    if (!opsValid(next)) { shake(b); return flash('opsNeed'); }
    set.ops = next;
    saveSet(set);
    markMenu();
  });
  $('numPlay').onclick = startNum;
  markMenu();
}

export function initNum() {
  initMenu();
  $('board').addEventListener('click', (e) => {
    const b = e.target.closest('button.tile');
    if (b) tapTile(+b.dataset.id);
  });
  $('ops').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) tapOp(b.dataset.op); });
  $('undo').onclick = undo;
  $('hint').onclick = hint;
  $('reset').onclick = reset;
  $('back').onclick = leaveNum;
  document.addEventListener('keydown', (e) => {
    if (!$('play').classList.contains('on') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') return leaveNum();
    if (!game) return;
    if (resultOpen()) { if (e.key === 'Enter' && !$('next').hidden) $('next').click(); return; }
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

// zastaví kolo bez výsledku (zápas skončil, soupeř odešel)
export function stopNum() { stopTimer(); mode = null; game = null; }
