// Mises à jour : (1) contenu du jeu en direct (APK) depuis l'hébergement web, (2) nouvelle version de l'APK.
import { VERSION } from './core.js';
import { modal, toast } from './ui.js';
import { icon } from './art.js';
export const REMOTE = 'https://flanix7.github.io/cd-7k3q9xv2/';
const ua = navigator.userAgent.match(/CozyDiceAPK\/(\d+)/);
export const isApp = !!ua; export const shellCode = ua ? +ua[1] : 0;
export const isPwa = window.matchMedia && matchMedia('(display-mode: standalone)').matches || navigator.standalone;

async function getJSON(url) { const r = await fetch(url, { cache: 'no-store' }); if (!r.ok) throw 0; return r.json(); }
export async function checkUpdates({ manual = false } = {}) {
  let remote; try { remote = await getJSON(REMOTE + 'version.json?t=' + Date.now()); } catch { if (manual) toast('Impossible de vérifier (pas de connexion ?)', 'lock'); return 'offline'; }
  let status = 'ok';
  // 1) nouvelle appli (APK)
  if (isApp && remote.apk && remote.apk.versionCode > shellCode && remote.apk.url) {
    const skipKey = 'cd.skipApk'; if (manual || localStorage.getItem(skipKey) != remote.apk.versionCode) {
      const r = await modal({ title: 'Nouvelle version de Cozy Dice', art: icon('sparkles'), sub: `La version ${remote.apk.versionName} est disponible.<br>${remote.apk.notes || ''}`, actions: [{ label: 'Télécharger', cls: 'green', value: 'dl' }, { label: 'Plus tard', cls: 'soft', value: 'later' }], closable: false });
      if (r === 'dl') window.open(remote.apk.url, '_blank'); else localStorage.setItem(skipKey, remote.apk.versionCode);
      status = 'apk';
    }
  }
  // 2) contenu du jeu en direct (APK uniquement ; la version web se met à jour toute seule)
  if (isApp && remote.build) {
    let local = {}; try { local = JSON.parse(localStorage.getItem('cd.live') || '{}'); } catch { }
    let bundled = {}; try { bundled = await getJSON('version.json?b=1'); } catch { }
    const known = { ...(bundled.files || {}), ...(local.files || {}) };
    const changed = Object.keys(remote.files || {}).filter(f => known[f] !== remote.files[f]);
    if (changed.length && 'caches' in window) {
      try {
        const blobs = await Promise.all(changed.map(async f => { const r = await fetch(REMOTE + f + '?t=' + remote.build, { cache: 'no-store' }); if (!r.ok) throw f; return [f, r]; }));
        const cache = await caches.open('cozy-live');
        for (const [f, r] of blobs) await cache.put(new URL(f, location.href).href, r);
        localStorage.setItem('cd.live', JSON.stringify({ build: remote.build, files: { ...known, ...remote.files } }));
        await modal({ title: 'Mise à jour installée !', art: icon('sparkles'), sub: `Cozy Dice ${remote.web} est prêt.`, actions: [{ label: 'Relancer', cls: 'green', value: true }], closable: false });
        location.reload(); status = 'live';
      } catch (e) { status = 'error'; if (manual) toast('Mise à jour impossible pour le moment', 'lock'); }
    } else if (manual) toast('Tu as déjà la dernière version !', 'check');
  } else if (manual && status === 'ok') {
    if (remote.web && remote.web !== VERSION) toast('Une mise à jour du jeu est disponible : relance la page.', 'sparkles'); else toast('Tu as déjà la dernière version !', 'check');
  }
  return status;
}
