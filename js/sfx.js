// ---------- zvuky a vibrace ----------
// Zvuky se syntetizují přes WebAudio (žádné soubory); zapínají se v nastavení (set.sound,
// set.vibrate). Kontext zvuku se odemyká prvním dotykem (prohlížeče jinak zvuk nepustí).
import { set } from './ui.js';

let ctx = null;
const unlock = () => {
  try { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume?.(); } catch { ctx = null; }
};
addEventListener('pointerdown', unlock, { once: false, passive: true });

// tón: frekvence (Hz), délka (s), zpoždění (s), typ vlny, hlasitost
function tone(f, d, at = 0, type = 'sine', vol = 0.12) {
  if (!ctx) return;
  const t0 = ctx.currentTime + at;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t0);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  o.connect(g).connect(ctx.destination);
  o.start(t0);
  o.stop(t0 + d + 0.02);
}

const SOUNDS = {
  tap: () => tone(660, 0.05, 0, 'triangle', 0.06),
  merge: () => { tone(520, 0.07); tone(780, 0.09, 0.05); },
  word: () => { tone(600, 0.08); tone(900, 0.1, 0.06); },
  bad: () => tone(160, 0.16, 0, 'square', 0.05),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, i * 0.09)),
  fail: () => { tone(330, 0.15); tone(247, 0.22, 0.12); },
};
const VIB = { merge: 10, word: 15, win: [30, 40, 60] };

export function sfx(name) {
  if (set.sound) { unlock(); try { SOUNDS[name]?.(); } catch { /* bez zvuku */ } }
  if (set.vibrate && VIB[name] && navigator.vibrate) navigator.vibrate(VIB[name]);
}
