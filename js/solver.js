// ---------- operace ----------
// výsledek operace, nebo 0 když tah není povolený (záporný/nulový výsledek, dělení se zbytkem)
export function calc(op, a, b) {
  switch (op) {
    case '+': return a + b;
    case '-': return a > b ? a - b : 0;
    case '*': return a * b;
    case '/': return b > 0 && a % b === 0 ? a / b : 0;
  }
  return 0;
}

const MAXV = 1e6; // větší mezivýsledky řešič nezkoumá

// všechny povolené tahy nad setříděným stavem: [i, j, op, větší, menší, výsledek]
export function moves(s, ops) {
  const out = [];
  for (let i = 0; i < s.length; i++) {
    if (i > 0 && s[i] === s[i - 1]) continue;
    for (let j = i + 1; j < s.length; j++) {
      if (j > i + 1 && s[j] === s[j - 1]) continue;
      const a = s[j], b = s[i]; // a >= b
      for (const op of ops) {
        const r = calc(op, a, b);
        if (r > 0 && r <= MAXV) out.push([i, j, op, a, b, r]);
      }
    }
  }
  return out;
}

function child(s, i, j, r) {
  const c = [];
  let put = false;
  for (let k = 0; k < s.length; k++) {
    if (k === i || k === j) continue;
    if (!put && s[k] >= r) { c.push(r); put = true; }
    c.push(s[k]);
  }
  if (!put) c.push(r);
  return c;
}

// ---------- rozbor zadání ----------
// Cíl je splněn, jakmile se kterékoli číslo rovná cíli (nemusí se použít všechna). Vrací null, nebo:
//   steps  – jedno řešení jako seznam kroků {a, op, b, r}
//   paths  – počet různých cest stavy k cíli (míra počtu řešení, max 1e9)
//   minDiv – nejmenší nutný počet dělení
//   minMax – nejmenší možný největší mezivýsledek
export function analyze(nums, target, ops) {
  ops = [...ops];
  const memo = new Map();
  const sub = (s) => {
    if (s.includes(target)) return { paths: 1, minDiv: 0, minMax: 0, next: null };
    if (s.length === 1) return null;
    const key = s.join(',');
    if (memo.has(key)) return memo.get(key);
    let res = null;
    const seen = new Set();
    for (const [i, j, op, a, b, r] of moves(s, ops)) {
      const c = child(s, i, j, r);
      const ck = c.join(',');
      const sr = sub(c);
      if (!sr) continue;
      const div = sr.minDiv + (op === '/' ? 1 : 0);
      const mx = Math.max(r, sr.minMax);
      if (!res) res = { paths: 0, minDiv: div, minMax: mx, next: [{ a, op, b, r }, c] };
      if (!seen.has(ck)) { seen.add(ck); res.paths = Math.min(1e9, res.paths + sr.paths); }
      if (div < res.minDiv) res.minDiv = div;
      if (mx < res.minMax) res.minMax = mx;
    }
    memo.set(key, res);
    return res;
  };
  const start = [...nums].sort((x, y) => x - y);
  const root = sub(start);
  if (!root) return null;
  const steps = [];
  for (let n = root; n && n.next; n = sub(n.next[1])) steps.push(n.next[0]);
  return { steps, paths: root.paths, minDiv: root.minDiv, minMax: root.minMax };
}

export const solve = (nums, target, ops) => analyze(nums, target, ops)?.steps ?? null;
