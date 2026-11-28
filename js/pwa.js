// ---------- instalace a aktualizace ----------
import { $ } from './ui.js';

const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// busy(): true, když běží kolo – nová verze se pak nenačítá, jen se nabídne
export function initPwa(busy) {
  // instalace: Android/Chrome tlačítkem, iOS návodem
  let prompt = null;
  if (!standalone()) {
    addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      prompt = e;
      $('install').hidden = false;
    });
    if (isIOS()) $('iosHint').hidden = false;
  }
  $('install').onclick = async () => {
    if (!prompt) return;
    prompt.prompt();
    await prompt.userChoice;
    prompt = null;
    $('install').hidden = true;
  };
  addEventListener('appinstalled', () => { $('install').hidden = true; });

  // service worker a nová verze
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('./sw.js').then((reg) => {
    const offer = (w) => {
      if (!w || !navigator.serviceWorker.controller) return; // první instalace – nic nenabízet
      $('update').hidden = false;
      $('updateBtn').onclick = () => {
        if (busy()) return;
        w.postMessage('skipWaiting');
      };
    };
    offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => { if (w.state === 'installed') offer(w); });
    });
    // při návratu do aplikace zkusit novou verzi
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloaded) return;
    reloaded = true;
    location.reload();
  });
}
