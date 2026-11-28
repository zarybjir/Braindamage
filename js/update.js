// ---------- aktualizace Android aplikace ----------
// Poslední vydání na GitHubu; stažení a instalaci zařídí most window.Android (Updater.kt).
// Ve webové verzi se nepoužívá – tam nové verze řeší service worker (pwa.js).
import { t } from './i18n.js';
import { $ } from './ui.js';
import { newer } from './util.js';

const API = 'https://api.github.com/repos/zarybjir/Braindamage/releases/latest';
const A = () => globalThis.Android;
export const inApp = () => !!A()?.updateInstall;

async function latest() {
  const r = await fetch(API, { headers: { Accept: 'application/vnd.github+json' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json();
  const apk = (j.assets || []).find((a) => /\.apk$/.test(a.name));
  return { ver: String(j.tag_name || '').replace(/^v/, ''), url: apk && apk.browser_download_url };
}

// Nová verze se nabídne lištou v menu (stejnou jako ve webové verzi). Bez připojení se nic neukáže.
export async function checkUpdate() {
  if (!inApp()) return;
  let rel;
  try { rel = await latest(); } catch { return; }
  if (!rel.url || !newer(rel.ver, A().version())) return;
  const txt = $('update').querySelector('span');
  const btn = $('updateBtn');
  txt.textContent = t('updateApp', rel.ver);
  btn.textContent = t('updateGo');
  btn.disabled = false;
  $('update').hidden = false;
  btn.onclick = () => {
    btn.disabled = true;
    txt.textContent = t('updateDl', 0);
    A().updateInstall(rel.url);
  };
  const cb = (globalThis.AndroidCb ||= {});
  cb.onUpdate = (kind, data) => {
    if (kind === 'progress') txt.textContent = t('updateDl', data);
    else if (kind === 'ready') {
      txt.textContent = t('updateReady');
      btn.textContent = t('updateAgain');
      btn.disabled = false;
    } else {
      txt.textContent = t(data === 'download' ? 'updateErrNet' : 'updateErr');
      btn.disabled = false;
    }
  };
}
