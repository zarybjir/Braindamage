// Generování zadání mimo hlavní vlákno (Expert může trvat přes sekundu).
import { generate, daily, numConfig } from './gen.js';
import { rng } from './util.js';

self.onmessage = ({ data: m }) => {
  try {
    const g = m.date ? daily(m.date) : generate(numConfig(m.level, m.size, m.ops), rng(m.seed));
    self.postMessage({ id: m.id, g });
  } catch (e) {
    self.postMessage({ id: m.id, err: String(e) });
  }
};
