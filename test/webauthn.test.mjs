// בדיקת טביעת אצבע (WebAuthn) מול השרת עם "מכשיר" מדומה: node test/webauthn.test.mjs (מול wrangler dev)
const BASE = process.env.BASE || 'http://127.0.0.1:8787';
const ORIGIN = new URL(BASE).origin, RPID = new URL(BASE).hostname;
let fails = 0;
const ok = (c, n, x) => { console.log((c ? '✓ ' : '✗ ') + n + (c ? '' : ' ' + JSON.stringify(x ?? ''))); if (!c) fails++; };
const post = async (path, body, token) => { const r = await fetch(BASE + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body || {}) }); return { status: r.status, body: await r.json().catch(() => null) }; };
const b64u = b => Buffer.from(b).toString('base64url');
const sha = async d => new Uint8Array(await crypto.subtle.digest('SHA-256', d));
// CBOR encoder מינימלי
const head = (m, n) => n < 24 ? [m << 5 | n] : n < 256 ? [m << 5 | 24, n] : n < 65536 ? [m << 5 | 25, n >> 8, n & 255] : [m << 5 | 26, (n >>> 24) & 255, (n >> 16) & 255, (n >> 8) & 255, n & 255];
function cbor(v) {
  if (typeof v === 'number') return Uint8Array.from(v >= 0 ? head(0, v) : head(1, -1 - v));
  if (typeof v === 'string') { const b = new TextEncoder().encode(v); return Uint8Array.from([...head(3, b.length), ...b]); }
  if (v instanceof Uint8Array) return Uint8Array.from([...head(2, v.length), ...v]);
  if (v instanceof Map) { const parts = [...v].flatMap(([k, x]) => [...cbor(k), ...cbor(x)]); return Uint8Array.from([...head(5, v.size), ...parts]); }
}
function rawToDer(raw) { const enc = x => { let i = 0; while (i < 31 && x[i] === 0) i++; x = x.slice(i); if (x[0] & 0x80) x = Uint8Array.from([0, ...x]); return [2, x.length, ...x]; }; const r = enc(raw.slice(0, 32)), s = enc(raw.slice(32)); return Uint8Array.from([0x30, r.length + s.length, ...r, ...s]); }

const su = await post('/auth/anon');
const tok = su.body.idToken;
const st = await post('/verify/start', {}, tok);
const ref = st.body.id;
let o = await post('/verify/fp/options', { ref }, tok);
ok(o.status === 200 && o.body.mode === 'create', 'guest gets create options', o);
const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const jwk = await crypto.subtle.exportKey('jwk', kp.publicKey);
const credId = crypto.getRandomValues(new Uint8Array(16));
const rpHash = await sha(new TextEncoder().encode(RPID));
const cose = new Map([[1, 2], [3, -7], [-1, 1], [-2, new Uint8Array(Buffer.from(jwk.x, 'base64url'))], [-3, new Uint8Array(Buffer.from(jwk.y, 'base64url'))]]);
const authData = (flags, count, withCred) => Uint8Array.from([...rpHash, flags, 0, 0, 0, count, ...(withCred ? [...new Uint8Array(16), 0, 16, ...credId, ...cbor(cose)] : [])]);
const cd = (type, challenge, origin = ORIGIN) => new TextEncoder().encode(JSON.stringify({ type, challenge, origin }));
const att = cbor(new Map([['fmt', 'none'], ['attStmt', new Map()], ['authData', authData(0x45, 0, true)]]));
let r = await post('/verify/fp/register', { ref, id: b64u(credId), clientDataJSON: b64u(cd('webauthn.create', o.body.publicKey.challenge)), attestationObject: b64u(att) }, tok);
ok(r.status === 200 && r.body.mode === 'get', 'register → get options', r);
const sign = async (challenge, flags, count, origin) => {
  const ad = authData(flags, count, false), c = cd('webauthn.get', challenge, origin);
  const msg = new Uint8Array([...ad, ...await sha(c)]);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, kp.privateKey, msg));
  return { ref, id: b64u(credId), authenticatorData: b64u(ad), clientDataJSON: b64u(c), signature: b64u(rawToDer(sig)) };
};
let bad = await post('/verify/fp/assert', await sign(r.body.publicKey.challenge, 0x01, 1), tok);
ok(bad.status === 400, 'without biometric (UV) flag → rejected', bad);
o = await post('/verify/fp/options', { ref }, tok);
bad = await post('/verify/fp/assert', await sign(o.body.publicKey.challenge, 0x05, 2, 'https://evil.example'), tok);
ok(bad.status === 400, 'wrong origin → rejected', bad);
o = await post('/verify/fp/options', { ref }, tok);
const good = await sign(o.body.publicKey.challenge, 0x05, 3);
const forged = { ...good, signature: b64u(rawToDer(crypto.getRandomValues(new Uint8Array(64)))) };
bad = await post('/verify/fp/assert', forged, tok);
ok(bad.status === 400, 'forged signature → rejected', bad);
o = await post('/verify/fp/options', { ref }, tok);
r = await post('/verify/fp/assert', await sign(o.body.publicKey.challenge, 0x05, 4), tok);
ok(r.status === 200 && r.body.ok, 'real signature with biometric → accepted', r);
const other = await post('/auth/anon');
ok((await post('/verify/fp/options', { ref }, other.body.idToken)).status === 404, "other user can't use someone's scan");
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
