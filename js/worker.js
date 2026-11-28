// Generování zadání mimo hlavní vlákno (Expert může trvat přes sekundu).
import { generate, daily } from './gen.js';
import { rng } from './util.js';

self.onmessage = ({ data: m }) => {
  try {
    const g = m.date ? daily(m.date) : generate(m.level, m.ops, rng(m.seed));
    self.postMessage({ id: m.id, g });
  } catch (e) {
    self.postMessage({ id: m.id, err: String(e) });
  }
};
