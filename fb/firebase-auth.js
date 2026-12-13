// שכבת תאימות: מחליפה את firebase-auth.js מול שרת ההתחברות של האתר ב-Cloudflare (/auth/*).
// אותם שמות פונקציות ואותם קודי שגיאה כמו ב-Firebase, כדי שהקוד של האתר לא ישתנה.
import { api, authError, getState, setSession, updateSession, currentToken, subscribe, setPersistenceMode, persistence } from './core.js';

let configP = null;
const config = () => (configP = configP || fetch('/auth/config').then(r => r.json()).catch(() => ({})));
config();

class User {
  constructor(u) { this._set(u); }
  _set(u) {
    this.uid = u.uid; this.email = u.email || null; this.emailVerified = !!u.emailVerified;
    this.displayName = u.displayName || null; this.photoURL = u.photoURL || null; this.phoneNumber = null;
    this.isAnonymous = !!u.isAnonymous; this.providerId = 'firebase'; this.tenantId = null;
    this.providerData = u.isAnonymous ? [] : [{ providerId: u.providerId, uid: u.email || u.uid, email: u.email || null, displayName: u.displayName || null, photoURL: u.photoURL || null, phoneNumber: null }];
    this.metadata = { creationTime: u.createdAt ? new Date(u.createdAt).toUTCString() : undefined, lastSignInTime: u.lastLoginAt ? new Date(u.lastLoginAt).toUTCString() : undefined };
    this.refreshToken = (getState() || {}).refreshToken;
  }
  async getIdToken(force) { const t = await currentToken(!!force); if (!t) throw authError('auth/user-token-expired'); return t; }
  async getIdTokenResult(force) {
    const token = await this.getIdToken(force);
    const claims = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return { token, claims, signInProvider: claims.firebase && claims.firebase.sign_in_provider, expirationTime: new Date(claims.exp * 1000).toUTCString(), issuedAtTime: new Date(claims.iat * 1000).toUTCString(), authTime: new Date(claims.auth_time * 1000).toUTCString() };
  }
  async reload() {
    const t = await currentToken();
    const r = await api('/auth/me', {}, t);
    this._set(r.user);
    const s = getState(); if (s) updateSession({ ...s, user: r.user, expiresIn: Math.max(60, (s.exp - Date.now()) / 1000) });
  }
  async delete() { const t = await currentToken(); await api('/auth/delete', {}, t); setSession(null); }
  toJSON() { return { uid: this.uid, email: this.email, emailVerified: this.emailVerified, displayName: this.displayName, photoURL: this.photoURL, isAnonymous: this.isAnonymous }; }
}

const authObj = {
  app: null, name: '[DEFAULT]', config: {}, languageCode: null, tenantId: null, settings: {},
  currentUser: null,
  onAuthStateChanged(cb, err) { return onAuthStateChanged(authObj, cb, err); },
  signOut() { return signOut(authObj); },
  useDeviceLanguage() {}, setPersistence(p) { return setPersistence(authObj, p); }
};
let ready = false;
const readyCbs = [];
function syncUser(u) {
  if (!u) { authObj.currentUser = null; return; }
  if (authObj.currentUser && authObj.currentUser.uid === u.uid) authObj.currentUser._set(u);
  else authObj.currentUser = new User(u);
}
{ const s = getState(); if (s) syncUser(s.user); }
const observers = new Set();
let lastUid = authObj.currentUser ? authObj.currentUser.uid : null;
subscribe({
  user(u) {
    syncUser(u);
    const uid = u ? u.uid : null;
    if (ready && uid !== lastUid) { lastUid = uid; for (const o of observers) try { o(authObj.currentUser); } catch (e) { console.error(e); } }
    lastUid = uid;
  }
});
// חזרה מ-Google (זרימת redirect, בעיקר במובייל): משלימים את ההתחברות כבר בטעינת המודול, לפני שהאתר
// מודיע "אין משתמש" — אחרת האתר מספיק להתחבר כאורח אנונימי, והחיבור האנונימי דורס את החיבור של Google.
function takePendingGoogle() {
  let pending = null;
  try { pending = JSON.parse(sessionStorage.getItem('sitedb_google_result') || 'null'); } catch (e) {}
  if (!pending) { try { pending = JSON.parse(localStorage.getItem('sitedb_google_result') || 'null'); } catch (e) {} }
  try { sessionStorage.removeItem('sitedb_google_result'); } catch (e) {}
  try { localStorage.removeItem('sitedb_google_result'); } catch (e) {}
  if (!pending || (pending.t && Date.now() - pending.t > 10 * 60 * 1000)) return null;
  return pending;
}
function googleFailMsg(e) {
  if (!e || e.code === 'auth/popup-closed-by-user') return;
  const msg = 'ההתחברות עם Google נכשלה — נסו שוב';
  let n = 0;
  const show = () => {
    if (typeof window.showCopyToast === 'function') window.showCopyToast(msg);
    else if (++n < 20) setTimeout(show, 300);
  };
  show();
}
async function redeemGoogle(pending) {
  if (!pending.idToken) throw authError(pending.error === 'access_denied' ? 'auth/popup-closed-by-user' : 'auth/internal-error');
  const res = await api('/auth/google', { idToken: pending.idToken }); // קודם התשובה, ואז cred (מוגדר בהמשך הקובץ)
  return cred(res, 'google.com');
}
let redirectResultP = null;  // נקרא פעם אחת ע"י getRedirectResult
let redirectBusy = null;     // כל עוד ההתחברות מ-Google רצה — לא מתחברים כאורח
{
  const pending = takePendingGoogle();
  if (pending) {
    redirectResultP = redeemGoogle(pending);
    redirectResultP.catch(googleFailMsg);
    redirectBusy = redirectResultP.catch(() => null).finally(() => { redirectBusy = null; });
  }
}

// בטעינה: מוודאים שהחיבור השמור עדיין תקף, ואז מודיעים למאזינים
(async () => {
  if (redirectBusy) await redirectBusy;
  if (getState()) { try { await currentToken(); } catch (e) {} }
  const s = getState(); syncUser(s ? s.user : null); lastUid = s ? s.user.uid : null;
  ready = true;
  for (const o of observers) try { o(authObj.currentUser); } catch (e) { console.error(e); }
  readyCbs.splice(0).forEach(f => f());
})();

export function getAuth() { return authObj; }
export const initializeAuth = getAuth;
export function onAuthStateChanged(auth, cb, err) {
  const fn = typeof cb === 'function' ? cb : (cb && cb.next ? u => cb.next(u) : () => {});
  observers.add(fn);
  if (ready) Promise.resolve().then(() => { if (observers.has(fn)) fn(authObj.currentUser); });
  return () => observers.delete(fn);
}
export const onIdTokenChanged = onAuthStateChanged;
export function authStateReady() { return ready ? Promise.resolve() : new Promise(r => readyCbs.push(r)); }

const cred = (res, providerId, operationType = 'signIn') => {
  setSession(res, persistence);
  return { user: authObj.currentUser, providerId, operationType, _tokenResponse: { isNewUser: !!res.isNewUser } };
};

export async function signInAnonymously() {
  if (redirectBusy) await redirectBusy;
  const has = () => authObj.currentUser ? { user: authObj.currentUser, providerId: null, operationType: 'signIn' } : null;
  if (has()) return has();
  const res = await api('/auth/anon');
  // אם בינתיים המשתמש התחבר באמת (Google / סיסמה) — לא דורסים את החיבור שלו בחשבון אורח
  if (authObj.currentUser && !authObj.currentUser.isAnonymous) return has();
  return cred(res, null);
}
export async function signInWithEmailAndPassword(auth, email, password) {
  return cred(await api('/auth/login', { email, password }), null);
}
export async function createUserWithEmailAndPassword(auth, email, password) {
  return cred({ ...(await api('/auth/signup', { email, password })), isNewUser: true }, null);
}
export async function signOut() {
  const s = getState();
  if (s) api('/auth/signout', { refreshToken: s.refreshToken }).catch(() => {});
  setSession(null);
}
export async function updateProfile(user, profile) {
  const t = await currentToken();
  const s = getState();
  const body = { refreshToken: s && s.refreshToken };
  if (profile && 'displayName' in profile) body.displayName = profile.displayName;
  if (profile && 'photoURL' in profile) body.photoURL = profile.photoURL;
  const res = await api('/auth/profile', body, t);
  updateSession(res);
  syncUser(res.user);
}
export async function updateCurrentUser() {}
export async function deleteUser(user) { return user.delete(); }

export const browserLocalPersistence = { type: 'LOCAL' };
export const browserSessionPersistence = { type: 'SESSION' };
export const inMemoryPersistence = { type: 'NONE' };
export const indexedDBLocalPersistence = { type: 'LOCAL' };
export async function setPersistence(auth, p) { setPersistenceMode(p && p.type === 'SESSION' ? 'session' : 'local'); }

export class EmailAuthProvider {
  static PROVIDER_ID = 'password';
  static credential(email, password) { return { providerId: 'password', signInMethod: 'password', email, password }; }
}
export async function linkWithCredential(user, credential) {
  if (!credential || credential.providerId !== 'password') throw authError('auth/operation-not-allowed');
  const t = await currentToken();
  return cred(await api('/auth/signup', { email: credential.email, password: credential.password, link: true }, t), 'password', 'link');
}
export async function signInWithCredential(auth, credential) {
  if (credential && credential.providerId === 'password') return signInWithEmailAndPassword(auth, credential.email, credential.password);
  if (credential && credential.providerId === 'google.com' && credential.idToken) return cred(await api('/auth/google', { idToken: credential.idToken }), 'google.com');
  throw authError('auth/operation-not-allowed');
}

class BaseProvider {
  constructor(id) { this.providerId = id; this.scopes = []; this.params = {}; }
  addScope(s) { this.scopes.push(s); return this; }
  setCustomParameters(p) { this.params = { ...p }; return this; }
}
export class GoogleAuthProvider extends BaseProvider {
  static PROVIDER_ID = 'google.com';
  constructor() { super('google.com'); }
  static credential(idToken) { return { providerId: 'google.com', signInMethod: 'google.com', idToken }; }
  static credentialFromResult() { return null; }
  static credentialFromError() { return null; }
}
export class FacebookAuthProvider extends BaseProvider { static PROVIDER_ID = 'facebook.com'; constructor() { super('facebook.com'); } static credentialFromResult() { return null; } }
export class OAuthProvider extends BaseProvider { constructor(id) { super(id); } static credentialFromResult() { return null; } }
export function getAdditionalUserInfo(res) { return res ? { isNewUser: !!(res._tokenResponse && res._tokenResponse.isNewUser), providerId: res.providerId, profile: {} } : null; }

// ---- כניסה עם Google (OpenID Connect, id_token) ----
const rnd = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
async function googleUrl(provider, state) {
  const cfg = await config();
  const clientId = (cfg.googleClientId || '').split(',')[0].trim();
  if (!clientId) throw authError('auth/operation-not-allowed', 'כניסה עם Google עוד לא הוגדרה באתר');
  const q = new URLSearchParams({
    client_id: clientId, response_type: 'id_token', scope: ['openid', 'email', 'profile'].join(' '),
    redirect_uri: location.origin + '/fb/google-callback.html', nonce: rnd(), state, prompt: (provider.params && provider.params.prompt) || 'select_account'
  });
  return 'https://accounts.google.com/o/oauth2/v2/auth?' + q;
}

export async function signInWithPopup(auth, provider) {
  if (!provider || provider.providerId !== 'google.com') throw authError('auth/operation-not-allowed');
  const state = rnd();
  // פותחים את החלון מיד (בתוך הלחיצה) כדי שהדפדפן לא יחסום אותו
  const w = window.open('about:blank', 'google-signin', 'width=500,height=650,menubar=no,toolbar=no');
  if (!w) throw authError('auth/popup-blocked');
  let url;
  try { url = await googleUrl(provider, state); } catch (e) { try { w.close(); } catch (x) {} throw e; }
  w.location.href = url;
  const idToken = await new Promise((resolve, reject) => {
    const onMsg = ev => {
      if (ev.origin !== location.origin || !ev.data || ev.data.type !== 'sitedb-google' || ev.data.state !== state) return;
      cleanup();
      ev.data.idToken ? resolve(ev.data.idToken) : reject(authError(ev.data.error === 'access_denied' ? 'auth/popup-closed-by-user' : 'auth/internal-error'));
    };
    const timer = setInterval(() => { try { if (w.closed) { cleanup(); reject(authError('auth/popup-closed-by-user')); } } catch (e) {} }, 500);
    const cleanup = () => { window.removeEventListener('message', onMsg); clearInterval(timer); };
    window.addEventListener('message', onMsg);
  });
  return cred(await api('/auth/google', { idToken }), 'google.com');
}
export async function signInWithRedirect(auth, provider) {
  if (!provider || provider.providerId !== 'google.com') throw authError('auth/operation-not-allowed');
  // השרת שומר את מצב הכניסה בעוגייה ושולח ל-Google; דף החזרה מקבל ממנו חיבור מוכן (ראו server/worker.js)
  location.assign('/auth/google/start?back=' + encodeURIComponent(location.pathname + location.search + location.hash));
  return new Promise(() => {});
}
export async function getRedirectResult() {
  if (redirectResultP) { const p = redirectResultP; redirectResultP = null; return p; }
  // כניסה שהושלמה בדף החזרה מ-Google (החיבור כבר נשמר שם)
  let done = null;
  try { done = JSON.parse(localStorage.getItem('sitedb_google_done') || 'null'); localStorage.removeItem('sitedb_google_done'); } catch (e) {}
  if (done && Date.now() - (done.t || 0) < 10 * 60 * 1000) {
    await authStateReady();
    if (authObj.currentUser && !authObj.currentUser.isAnonymous) return { user: authObj.currentUser, providerId: 'google.com', operationType: 'signIn', _tokenResponse: { isNewUser: !!done.isNewUser } };
  }
  // תוצאה בשיטה הישנה (מישהו שהתחיל להתחבר לפני העדכון)
  const pending = takePendingGoogle();
  if (!pending) return null;
  const p = redeemGoogle(pending);
  p.catch(googleFailMsg);
  return p;
}
export const browserPopupRedirectResolver = {};
export async function linkWithPopup(user, provider) { return signInWithPopup(getAuth(), provider); }

// ---- טלפון (SMS) — לא נתמך כרגע ----
export class RecaptchaVerifier { constructor() {} render() { return Promise.resolve(0); } clear() {} verify() { return Promise.resolve(''); } }
export async function linkWithPhoneNumber() { throw authError('auth/operation-not-allowed', 'אימות טלפון לא זמין כרגע'); }
export async function signInWithPhoneNumber() { throw authError('auth/operation-not-allowed', 'אימות טלפון לא זמין כרגע'); }
export async function sendPasswordResetEmail() { throw authError('auth/operation-not-allowed'); }
export async function sendEmailVerification() { throw authError('auth/operation-not-allowed'); }
