// טביעת אצבע / Face ID של המכשיר (WebAuthn) — אימות אמיתי בשרת.
// הדפדפן לא "מצהיר" שהמשתמש עבר טביעת אצבע: המכשיר חותם על אתגר אקראי מהשרת
// עם מפתח שנשמר בשבב המאובטח שלו, והשרת בודק את החתימה ואת הדגל UV (אומת ביומטרית/קוד מכשיר).
//
// מה זה מוכיח: שמי שעשה את האימות מחזיק מכשיר אמיתי עם נעילה ביומטרית, וקושר את החשבון למכשיר.
// מה זה לא מוכיח: מי האדם. לכן התג "מאומת" עדיין ניתן רק אחרי בדיקת סריקת הפנים על ידי המנהל.

const enc = new TextEncoder();
const b64u = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const fromB64u = s => { s = String(s || '').replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
const sha256 = async data => new Uint8Array(await crypto.subtle.digest('SHA-256', data));
const eq = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

// ---------- CBOR מינימלי (מספיק ל-attestationObject ולמפתח COSE) ----------
export function cborDecode(buf) {
  const u = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let pos = 0;
  const readLen = info => {
    if (info < 24) return info;
    if (info === 24) return u[pos++];
    if (info === 25) { const v = (u[pos] << 8) | u[pos + 1]; pos += 2; return v; }
    if (info === 26) { const v = ((u[pos] << 24) >>> 0) + (u[pos + 1] << 16) + (u[pos + 2] << 8) + u[pos + 3]; pos += 4; return v; }
    throw new Error('cbor: unsupported length');
  };
  const item = () => {
    const b = u[pos++]; const major = b >> 5, info = b & 31;
    switch (major) {
      case 0: return readLen(info);
      case 1: return -1 - readLen(info);
      case 2: { const n = readLen(info); const v = u.slice(pos, pos + n); pos += n; return v; }
      case 3: { const n = readLen(info); const v = new TextDecoder().decode(u.slice(pos, pos + n)); pos += n; return v; }
      case 4: { const n = readLen(info); const a = []; for (let i = 0; i < n; i++) a.push(item()); return a; }
      case 5: { const n = readLen(info); const m = new Map(); for (let i = 0; i < n; i++) { const k = item(); m.set(k, item()); } return m; }
      case 7: if (info === 20) return false; if (info === 21) return true; if (info === 22) return null; throw new Error('cbor: unsupported simple');
      default: throw new Error('cbor: unsupported type');
    }
  };
  const v = item();
  return { value: v, length: pos };
}

// authenticatorData: rpIdHash(32) flags(1) signCount(4) [attestedCredentialData]
function parseAuthData(ad) {
  const flags = ad[32];
  const out = { rpIdHash: ad.slice(0, 32), up: !!(flags & 1), uv: !!(flags & 4), at: !!(flags & 64), signCount: ((ad[33] << 24) >>> 0) + (ad[34] << 16) + (ad[35] << 8) + ad[36] };
  if (out.at) {
    let p = 37 + 16; // aaguid
    const idLen = (ad[p] << 8) | ad[p + 1]; p += 2;
    out.credId = ad.slice(p, p + idLen); p += idLen;
    const { value, length } = cborDecode(ad.slice(p));
    out.cose = value; out.coseLen = length;
  }
  return out;
}

// COSE → JWK (ES256 או RS256)
function coseToJwk(cose) {
  const kty = cose.get(1), alg = cose.get(3);
  if (kty === 2 && alg === -7) return { alg: -7, jwk: { kty: 'EC', crv: 'P-256', x: b64u(cose.get(-2)), y: b64u(cose.get(-3)), ext: true } };
  if (kty === 3 && alg === -257) return { alg: -257, jwk: { kty: 'RSA', n: b64u(cose.get(-1)), e: b64u(cose.get(-2)), alg: 'RS256', ext: true } };
  throw new Error('unsupported key');
}

// חתימת ECDSA מגיעה ב-DER; WebCrypto רוצה r||s באורך קבוע
function derToRaw(der) {
  let p = 2; if (der[1] & 0x80) p = 2 + (der[1] & 0x7f);
  const int = () => { p++; const len = der[p++]; let v = der.slice(p, p + len); p += len; while (v.length > 32 && v[0] === 0) v = v.slice(1); const o = new Uint8Array(32); o.set(v, 32 - v.length); return o; };
  const r = int(), s = int(); const out = new Uint8Array(64); out.set(r); out.set(s, 32); return out;
}

function checkClient(clientDataJSON, type, challenge, origin) {
  let c; try { c = JSON.parse(new TextDecoder().decode(clientDataJSON)); } catch (e) { throw new Error('bad clientData'); }
  if (c.type !== type) throw new Error('bad type');
  if (c.challenge !== challenge) throw new Error('bad challenge');
  if (c.origin !== origin) throw new Error('bad origin');
}

export function initWebauthnTables(sql) {
  sql.exec(`CREATE TABLE IF NOT EXISTS wa_creds (cred_id TEXT PRIMARY KEY, uid TEXT NOT NULL, alg INTEGER NOT NULL, jwk TEXT NOT NULL, sign_count INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, last INTEGER)`);
  sql.exec(`CREATE INDEX IF NOT EXISTS wa_creds_uid ON wa_creds(uid)`);
  sql.exec(`CREATE TABLE IF NOT EXISTS wa_chal (uid TEXT PRIMARY KEY, challenge TEXT NOT NULL, kind TEXT NOT NULL, ref TEXT, created INTEGER NOT NULL)`);
}

const CHAL_MS = 3 * 60 * 1000;
function newChallenge(sql, uid, kind, refId) {
  const c = b64u(crypto.getRandomValues(new Uint8Array(32)));
  sql.exec(`INSERT OR REPLACE INTO wa_chal (uid, challenge, kind, ref, created) VALUES (?, ?, ?, ?, ?)`, uid, c, kind, refId || null, Date.now());
  return c;
}
function takeChallenge(sql, uid, kind) {
  const r = sql.exec(`SELECT * FROM wa_chal WHERE uid = ?`, uid).toArray()[0];
  sql.exec(`DELETE FROM wa_chal WHERE uid = ?`, uid);
  if (!r || r.kind !== kind || Date.now() - r.created > CHAL_MS) throw new Error('challenge expired');
  return r;
}

// אפשרויות ל-navigator.credentials: אם כבר יש למשתמש מפתח — רק "get" (טביעת אצבע אחת), אחרת "create" ואז "get"
export function webauthnOptions(sql, auth, url, refId, userName) {
  const creds = sql.exec(`SELECT cred_id FROM wa_creds WHERE uid = ?`, auth.uid).toArray();
  if (creds.length) {
    return { mode: 'get', publicKey: { challenge: newChallenge(sql, auth.uid, 'get', refId), rpId: url.hostname, timeout: 60000, userVerification: 'required', allowCredentials: creds.map(c => ({ type: 'public-key', id: c.cred_id, transports: ['internal', 'hybrid'] })) } };
  }
  return {
    mode: 'create',
    publicKey: {
      challenge: newChallenge(sql, auth.uid, 'create', refId), rp: { id: url.hostname, name: 'Dirty Secret' },
      user: { id: b64u(enc.encode(auth.uid)), name: userName || 'user', displayName: userName || 'משתמש' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
      attestation: 'none', timeout: 60000
    }
  };
}

// שלב create: שומרים את המפתח הציבורי. (בלי attestation החתימה כאן לא מוכיחה כלום — לכן אחריו תמיד יש get)
export async function webauthnRegister(sql, auth, url, body) {
  const ch = takeChallenge(sql, auth.uid, 'create');
  const clientDataJSON = fromB64u(body.clientDataJSON);
  checkClient(clientDataJSON, 'webauthn.create', ch.challenge, url.origin);
  const att = cborDecode(fromB64u(body.attestationObject)).value;
  const ad = parseAuthData(att.get('authData'));
  if (!eq(ad.rpIdHash, await sha256(enc.encode(url.hostname)))) throw new Error('bad rp');
  if (!ad.at || !ad.credId) throw new Error('no credential');
  const { alg, jwk } = coseToJwk(ad.cose);
  const credId = b64u(ad.credId);
  sql.exec(`INSERT OR REPLACE INTO wa_creds (cred_id, uid, alg, jwk, sign_count, created) VALUES (?, ?, ?, ?, ?, ?)`, credId, auth.uid, alg, JSON.stringify(jwk), ad.signCount, Date.now());
  return { credId, ref: ch.ref };
}

// שלב get: המכשיר חותם על האתגר. בודקים חתימה + UV. מחזיר את ה-ref (מזהה סריקת הפנים) שהאתגר נוצר עבורו.
export async function webauthnAssert(sql, auth, url, body) {
  const ch = takeChallenge(sql, auth.uid, 'get');
  const cred = sql.exec(`SELECT * FROM wa_creds WHERE cred_id = ? AND uid = ?`, String(body.id || ''), auth.uid).toArray()[0];
  if (!cred) throw new Error('unknown credential');
  const clientDataJSON = fromB64u(body.clientDataJSON);
  checkClient(clientDataJSON, 'webauthn.get', ch.challenge, url.origin);
  const authData = fromB64u(body.authenticatorData);
  const ad = parseAuthData(authData);
  if (!eq(ad.rpIdHash, await sha256(enc.encode(url.hostname)))) throw new Error('bad rp');
  if (!ad.up || !ad.uv) throw new Error('user not verified');
  const signed = new Uint8Array(authData.length + 32);
  signed.set(authData); signed.set(await sha256(clientDataJSON), authData.length);
  const jwk = JSON.parse(cred.jwk);
  let ok;
  if (cred.alg === -7) {
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, derToRaw(fromB64u(body.signature)), signed);
  } else {
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, fromB64u(body.signature), signed);
  }
  if (!ok) throw new Error('bad signature');
  // מונה חתימות שיורד = מפתח משוכפל
  if (ad.signCount && cred.sign_count && ad.signCount <= cred.sign_count) throw new Error('cloned authenticator');
  sql.exec(`UPDATE wa_creds SET sign_count = ?, last = ? WHERE cred_id = ?`, ad.signCount, Date.now(), cred.cred_id);
  return { ref: ch.ref };
}
