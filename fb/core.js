// ליבה משותפת לשכבות התאימות (התחברות + מסד נתונים) — מחליפה את Firebase מול השרת של האתר ב-Cloudflare.
const KEY = 'sitedb_auth_v1';
const listeners = new Set();
let state = null; // { user, idToken, refreshToken, exp, persist: 'local' | 'session' }
let refreshing = null;

function load() {
  for (const st of [localStorage, sessionStorage]) {
    try { const s = JSON.parse(st.getItem(KEY) || 'null'); if (s && s.refreshToken) return s; } catch (e) {}
  }
  return null;
}
function save() {
  try { localStorage.removeItem(KEY); sessionStorage.removeItem(KEY); } catch (e) {}
  if (!state) return;
  try { (state.persist === 'session' ? sessionStorage : localStorage).setItem(KEY, JSON.stringify(state)); } catch (e) {}
}
state = load();

export let persistence = state ? state.persist || 'local' : 'local';
export function setPersistenceMode(p) { persistence = p; if (state) { state.persist = p; save(); } }

export function authError(code, message) {
  const e = new Error(message || `Firebase: Error (${code}).`);
  e.code = code; e.name = 'FirebaseError';
  return e;
}

export async function api(path, body, token) {
  let r;
  try {
    r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body || {}) });
  } catch (e) { throw authError('auth/network-request-failed'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw authError((j.error && j.error.code) || 'auth/internal-error', j.error && j.error.message);
  return j;
}

export const getState = () => state;
export function setSession(res, persistMode) {
  if (!res) { state = null; save(); emit(); return; }
  state = { user: res.user, idToken: res.idToken, refreshToken: res.refreshToken, exp: Date.now() + (res.expiresIn || 3600) * 1000, persist: persistMode || persistence };
  save(); emit();
}
export function updateSession(res) { // רענון טוקן בלי לשנות משתמש
  if (!state) return;
  state = { ...state, user: res.user || state.user, idToken: res.idToken, refreshToken: res.refreshToken || state.refreshToken, exp: Date.now() + (res.expiresIn || 3600) * 1000 };
  save();
  for (const l of listeners) try { l.token && l.token(state.idToken); } catch (e) {}
}

export async function currentToken(force) {
  if (!state) return null;
  if (!force && state.exp - Date.now() > 120e3) return state.idToken;
  if (!refreshing) {
    refreshing = api('/auth/refresh', { refreshToken: state.refreshToken })
      .then(res => { updateSession(res); return state.idToken; })
      .catch(e => { if (e.code !== 'auth/network-request-failed') setSession(null); return state ? state.idToken : null; })
      .finally(() => { refreshing = null; });
  }
  return refreshing;
}
export const tokenNow = () => (state ? state.idToken : null);

// מאזינים: user — כשהמשתמש מתחלף, token — כשהטוקן מתרענן
export function subscribe(l) { listeners.add(l); return () => listeners.delete(l); }
function emit() { for (const l of listeners) try { l.user && l.user(state ? state.user : null); l.token && l.token(state ? state.idToken : null); } catch (e) {} }

// רענון אוטומטי לפני שהטוקן פג
setInterval(() => { if (state && state.exp - Date.now() < 300e3) currentToken(true); }, 60e3);
