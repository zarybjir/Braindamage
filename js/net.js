// ---------- spojení dvou hráčů (WebRTC přes PeerJS) ----------
// Knihovna lib/peerjs.min.js se načte až při první hře dvou hráčů. Veřejný zprostředkovatel
// PeerJS jen propojí oba telefony; data pak jdou přímo mezi nimi (případně přes přenosový
// server PeerJS, když přímé spojení síť nedovolí).
const PREFIX = 'braindamage-';
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // bez snadno zaměnitelných znaků
export const CODE_LEN = 5;
export const newCode = () => Array.from(crypto.getRandomValues(new Uint32Array(CODE_LEN)), (x) => ABC[x % ABC.length]).join('');
export const cleanCode = (s) => s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LEN);

let lib = null;
function loadLib() {
  lib ??= new Promise((resolve, reject) => {
    if (window.Peer) return resolve();
    const s = document.createElement('script');
    s.src = './lib/peerjs.min.js';
    s.onload = resolve;
    s.onerror = () => { lib = null; reject(new Error('network')); };
    document.head.append(s);
  });
  return lib;
}

// jen pro testy: vlastní zprostředkovatel v localStorage 'bd-peer' ({ host, port, path, secure })
function opts() {
  try { return JSON.parse(localStorage.getItem('bd-peer')) || {}; } catch { return {}; }
}

// obal spojení: send(zpráva), close(), listen(fn) – zprávy došlé před listen se podrží, onclose
function wrap(peer, conn) {
  const queue = [];
  let onmsg = null;
  const c = {
    send: (m) => { if (conn.open) conn.send(m); },
    close: () => peer.destroy(),
    listen: (fn) => { onmsg = fn; queue.splice(0).forEach(fn); },
    onclose: null,
  };
  let closed = false;
  const lost = () => { if (!closed) { closed = true; c.onclose?.(); } };
  conn.on('data', (d) => (onmsg ? onmsg(d) : queue.push(d)));
  conn.on('close', lost);
  conn.on('error', lost);
  return c;
}

// chyby: 'taken' (kód obsazený), 'nogame' (hra s kódem neexistuje), 'network'
const errType = (e) => (e?.type === 'unavailable-id' ? 'taken' : e?.type === 'peer-unavailable' ? 'nogame' : 'network');

// Založí hru s kódem. Vrací { connected: Promise<spojení>, cancel() } po registraci kódu.
export async function host(code) {
  await loadLib();
  const peer = new window.Peer(PREFIX + code, opts());
  let onConn;
  const connected = new Promise((resolve, reject) => { onConn = { resolve, reject }; });
  await new Promise((resolve, reject) => {
    peer.on('open', resolve);
    peer.on('error', (e) => { const err = new Error(errType(e)); reject(err); onConn.reject(err); });
  });
  let taken = false;
  peer.on('connection', (conn) => {
    if (taken) return conn.on('open', () => conn.close()); // druhý soupeř se nepřipojí
    taken = true;
    conn.on('open', () => onConn.resolve(wrap(peer, conn)));
  });
  return { connected, cancel: () => peer.destroy() };
}

// Připojí se ke hře s kódem. Vrací spojení.
export async function join(code) {
  await loadLib();
  const peer = new window.Peer(opts());
  return new Promise((resolve, reject) => {
    let done = false;
    const fail = (e) => { if (done) return; done = true; peer.destroy(); reject(new Error(errType(e))); };
    peer.on('error', fail);
    peer.on('open', () => {
      const conn = peer.connect(PREFIX + code, { reliable: true });
      conn.on('open', () => { if (done) return; done = true; resolve(wrap(peer, conn)); });
    });
    setTimeout(() => fail({ type: 'network' }), 20000);
  });
}
