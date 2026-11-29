// Generování zadání mimo hlavní vlákno (Expert může trvat přes sekundu).
import { generate, daily, numConfig } from './gen.js';
import { roundPuzzle } from './match.js';
import { rng } from './util.js';

self.onmessage = ({ data: m }) => {
  try {
    const g = m.match ? roundPuzzle(m.match, m.i)
      : m.date ? daily(m.date, m.dl)
      : generate(numConfig(m.level, m.size, m.ops), rng(m.seed));
    self.postMessage({ id: m.id, g });
  } catch (e) {
    self.postMessage({ id: m.id, err: String(e) });
  }
};
