// התחברות משתמשים בתוך ה-Durable Object (במקום Firebase Auth).
// אנונימי, אימייל+סיסמה, Google (ID token), טוקנים מסוג JWT (HS256) + refresh token.

const enc = new TextEncoder();
const b64u = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64uStr = s => b64u(enc.encode(s));
const fromB64u = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
const randHex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');

export const ID_TOKEN_TTL = 3600; // שעה
const PBKDF2_ITER = 100000;

export class AuthError extends Error { constructor(code, status = 400) { super(code); this.code = code; this.status = status; } }

// מזהה משתמש בסגנון Firebase (28 תווים)
export function newUid() {
  const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const r = crypto.getRandomValues(new Uint8Array(28));
  return [...r].map(b => abc[b % abc.length]).join('');
}

async function hmacKey(secret) {
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

export async function signJwt(claims, secret) {
  const head = b64uStr(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64uStr(JSON.stringify(claims));
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(secret), enc.encode(head + '.' + body));
  return head + '.' + body + '.' + b64u(sig);
}

export async function verifyJwt(token, secret) {
  if (typeof token !== 'string' || token.length > 8000) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const ok = await crypto.subtle.verify('HMAC', await hmacKey(secret), fromB64u(parts[2]), enc.encode(parts[0] + '.' + parts[1]));
    if (!ok) return null;
    const claims = JSON.parse(new TextDecoder().decode(fromB64u(parts[1])));
    if (!claims.exp || claims.exp * 1000 < Date.now()) return null;
    return claims;
  } catch (e) { return null; }
}

export async function hashPassword(pw) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PBKDF2_ITER }, key, 256);
  return `pbkdf2$${PBKDF2_ITER}$${b64u(salt)}$${b64u(bits)}`;
}

export async function checkPassword(pw, stored) {
  const [kind, iter, salt, hash] = String(stored || '').split('$');
  if (kind !== 'pbkdf2') return false;
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromB64u(salt), iterations: Number(iter) }, key, 256);
  const a = b64u(bits);
  if (a.length !== hash.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ hash.charCodeAt(i);
  return d === 0;
}

export const newRefreshToken = () => randHex(32);
export const newSecret = () => randHex(48);

// אימות ID token של Google (RS256) מול המפתחות הציבוריים של Google
let googleKeys = { t: 0, keys: [] };
export async function verifyGoogleIdToken(idToken, clientId) {
  if (!clientId) throw new AuthError('auth/operation-not-allowed');
  const parts = String(idToken || '').split('.');
  if (parts.length !== 3) throw new AuthError('auth/invalid-credential');
  let head, claims;
  try { head = JSON.parse(new TextDecoder().decode(fromB64u(parts[0]))); claims = JSON.parse(new TextDecoder().decode(fromB64u(parts[1]))); }
  catch (e) { throw new AuthError('auth/invalid-credential'); }
  if (Date.now() - googleKeys.t > 3600e3 || !googleKeys.keys.some(k => k.kid === head.kid)) {
    const r = await fetch('https://www.googleapis.com/oauth2/v3/certs');
    googleKeys = { t: Date.now(), keys: (await r.json()).keys || [] };
  }
  const jwk = googleKeys.keys.find(k => k.kid === head.kid);
  if (!jwk) throw new AuthError('auth/invalid-credential');
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, fromB64u(parts[2]), enc.encode(parts[0] + '.' + parts[1]));
  if (!ok) throw new AuthError('auth/invalid-credential');
  const auds = String(clientId).split(',').map(s => s.trim());
  if (!auds.includes(claims.aud)) throw new AuthError('auth/invalid-credential');
  if (claims.iss !== 'https://accounts.google.com' && claims.iss !== 'accounts.google.com') throw new AuthError('auth/invalid-credential');
  if (!claims.exp || claims.exp * 1000 < Date.now()) throw new AuthError('auth/invalid-credential');
  return claims;
}

export const validEmail = e => /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(String(e || ''));
