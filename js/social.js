// Cozy Dice — Facebook Login + amis (désactivé par défaut : enabled:false dans data/social.json).
// Jeu en invité toujours possible. Backend gratuit : Firebase Auth (fournisseur Facebook) + Firestore.
// Web/PWA : Facebook JS SDK. Android (APK) : plugin Capacitor @capacitor-community/facebook-login (voir SOCIAL_SETUP.md).
// NOTE : ce code n'a pas pu être testé sans App ID Facebook ; il suit les API officielles.
import { S, save, emit, CFG } from './core.js';
const session = {};
let cfg = null, fbReady = null, fb = null, fs = null, auth = null, db = null;
export const socialConfig = () => (cfg ||= CFG.social || { enabled: false });
export const socialEnabled = () => !!socialConfig().enabled && !/YOUR_/.test(JSON.stringify(socialConfig().facebook) + JSON.stringify(socialConfig().firebase));
export const socialUser = () => S.social && S.social.uid ? S.social : null;
const isNative = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
const loadScript = (src) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.async = true; s.onload = res; s.onerror = rej; document.head.appendChild(s); });

async function init() {
  if (fbReady) return fbReady;
  fbReady = (async () => {
    const c = socialConfig();
    fb = await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js');
    auth = await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js');
    fs = await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js');
    const app = fb.initializeApp(c.firebase); window.__cdAuth = auth.getAuth(app); db = fs.getFirestore(app);
    if (!isNative()) {
      await loadScript('https://connect.facebook.net/fr_FR/sdk.js');
      window.FB.init({ appId: c.facebook.appId, cookie: false, xfbml: false, version: c.facebook.version });
    } else {
      await window.Capacitor.Plugins.FacebookLogin.initialize({ appId: c.facebook.appId });
    }
  })();
  return fbReady;
}
async function fbToken() {
  const scope = socialConfig().facebook.scope;
  if (isNative()) {
    const r = await window.Capacitor.Plugins.FacebookLogin.login({ permissions: scope });
    if (!r.accessToken) throw new Error('cancelled'); return { token: r.accessToken.token, fbId: r.accessToken.userId };
  }
  return new Promise((res, rej) => window.FB.login(r => r.authResponse ? res({ token: r.authResponse.accessToken, fbId: r.authResponse.userID }) : rej(new Error('cancelled')), { scope: scope.join(',') }));
}
export async function login() {
  await init(); const { token, fbId } = await fbToken();
  const cred = auth.FacebookAuthProvider.credential(token); const res = await auth.signInWithCredential(window.__cdAuth, cred);
  S.social = { uid: res.user.uid, fbId, name: res.user.displayName, photo: res.user.photoURL }; session.token = token; save(); await syncProfile(); emit('hud'); return S.social;
}
export async function logout() { try { await init(); await auth.signOut(window.__cdAuth); } catch { } S.social = null; save(); emit('hud'); }
export async function syncProfile() {
  const u = socialUser(); if (!u) return;
  await fs.setDoc(fs.doc(db, 'users', u.fbId), { name: u.name, level: S.level, hat: S.shop.hat, team: S.team.id || null, updated: Date.now() }, { merge: true });
}
// Amis Facebook qui jouent aussi à Cozy Dice (permission user_friends : seuls les amis ayant autorisé l'app sont renvoyés)
export async function friends() {
  await init(); const u = socialUser(); if (!u) return [];
  if (isNative() && !session.token) { const t = await window.Capacitor.Plugins.FacebookLogin.getCurrentAccessToken(); session.token = t && t.accessToken && t.accessToken.token; }
  const list = await new Promise((res, rej) => isNative()
    ? fetch(`https://graph.facebook.com/me/friends?access_token=${session.token}`).then(r => r.json()).then(j => res(j.data || [])).catch(rej)
    : window.FB.api('/me/friends', r => r && !r.error ? res(r.data || []) : rej(r && r.error)));
  const out = []; for (const f of list) { const d = await fs.getDoc(fs.doc(db, 'users', f.id)); out.push({ fbId: f.id, name: f.name, ...(d.exists() ? d.data() : {}) }); } return out;
}
export async function sendGiftTo(fbId) {
  const u = socialUser(); if (!u) return false;
  await fs.addDoc(fs.collection(db, 'users', fbId, 'gifts'), { from: u.name, fromId: u.fbId, type: 'dice', n: 1, at: Date.now() }); return true;
}
export async function inboxGifts() {
  const u = socialUser(); if (!u) return []; await init();
  const q = await fs.getDocs(fs.collection(db, 'users', u.fbId, 'gifts')); return q.docs.map(d => ({ id: d.id, ...d.data() }));
}
export async function claimInboxGift(id) { const u = socialUser(); await fs.deleteDoc(fs.doc(db, 'users', u.fbId, 'gifts', id)); }
export function inviteLink() { return location.origin + location.pathname; }
