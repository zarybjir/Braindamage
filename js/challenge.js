// ---------- výzva odkazem (bez DOM, testuje se v Node) ----------
// Odkaz ?c=<kód> nese zadání a výsledek vyzývajícího; soupeř zahraje totéž zadání kdykoli.
// Čísla: { g: 'num', nums, target, ops, limit, ok, t }
// Slova: { g: 'word', lang, letters (řetězec), limit, len, t } – slovo samo v odkazu není.
import { OPS, ALPHABET } from './data.js';

// base64url z UTF-8 (čeština v písmenech)
function b64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unb64(s) {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

export const encode = (c) => b64(JSON.stringify(c));

// kontrola, že odkaz obsahuje rozumné zadání; jinak null
export function decode(code) {
  let c;
  try { c = JSON.parse(unb64(code)); } catch { return null; }
  const int = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
  if (!c || !int(c.limit, 10, 3600) || !int(c.t, 0, 3600000)) return null;
  if (c.g === 'num') {
    const ok = Array.isArray(c.nums) && c.nums.length >= 2 && c.nums.length <= 8 && c.nums.every((x) => int(x, 1, 1000))
      && int(c.target, 1, 999999) && typeof c.ops === 'string' && c.ops.length && [...c.ops].every((o) => OPS.includes(o));
    return ok ? { g: 'num', nums: c.nums, target: c.target, ops: c.ops, limit: c.limit, ok: !!c.ok, t: c.t } : null;
  }
  if (c.g === 'word') {
    const abc = ALPHABET[c.lang];
    const ls = typeof c.letters === 'string' ? [...c.letters] : [];
    const ok = abc && ls.length >= 4 && ls.length <= 12 && ls.every((x) => abc.includes(x)) && int(c.len, 0, 12);
    return ok ? { g: 'word', lang: c.lang, letters: c.letters, limit: c.limit, len: c.len, t: c.t } : null;
  }
  return null;
}
