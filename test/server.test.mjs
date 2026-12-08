// בדיקות שרת מקומיות: node test/server.test.mjs (מול wrangler dev על פורט 8787)
const BASE = process.env.BASE || 'http://127.0.0.1:8787';
let fails = 0;
const ok = (cond, name, extra) => { console.log((cond ? '✓ ' : '✗ ') + name + (cond ? '' : ' ' + JSON.stringify(extra ?? ''))); if (!cond) fails++; };
const post = async (path, body, token) => {
  const r = await fetch(BASE + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body || {}) });
  return { status: r.status, body: await r.json().catch(() => null) };
};

function client(token) {
  const ws = new WebSocket(BASE.replace('http', 'ws') + '/db/ws' + (token ? '?token=' + token : ''));
  let id = 0; const pending = new Map(); const events = [];
  const chunks = new Map();
  const handle = m => {
    if (m.ev === 'chunk') { const c = chunks.get(m.cid) || []; c[m.i] = m.d; chunks.set(m.cid, c); if (c.filter(x => x !== undefined).length === m.n) { chunks.delete(m.cid); handle(JSON.parse(c.join(''))); } return; }
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } else events.push(m);
  };
  ws.onmessage = e => handle(JSON.parse(e.data));
  const ready = new Promise(r => ws.onopen = r);
  const call = async msg => { await ready; const i = ++id; return new Promise(r => { pending.set(i, r); ws.send(JSON.stringify({ ...msg, id: i })); }); };
  return { ws, call, events, close: () => ws.close() };
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---- Auth ----
const anon = await post('/auth/anon');
ok(anon.status === 200 && anon.body.user.isAnonymous, 'anonymous sign-in', anon);
const email = `t${Date.now()}@example.com`;
const link = await post('/auth/signup', { email, password: 'secret123', link: true }, anon.body.idToken);
ok(link.status === 200 && link.body.user.uid === anon.body.user.uid && !link.body.user.isAnonymous, 'link anonymous → password keeps uid', link);
const dup = await post('/auth/signup', { email, password: 'secret123' });
ok(dup.body && dup.body.error && dup.body.error.code === 'auth/email-already-in-use', 'duplicate email rejected', dup);
const bad = await post('/auth/login', { email, password: 'wrong-pass' });
ok(bad.body && bad.body.error && bad.body.error.code === 'auth/invalid-credential', 'wrong password rejected', bad);
const login = await post('/auth/login', { email, password: 'secret123' });
ok(login.status === 200 && login.body.user.uid === anon.body.user.uid, 'login works', login);
const weak = await post('/auth/signup', { email: 'x' + email, password: '123' });
ok(weak.body.error && weak.body.error.code === 'auth/weak-password', 'weak password rejected', weak);
const ref = await post('/auth/refresh', { refreshToken: login.body.refreshToken });
ok(ref.status === 200 && ref.body.idToken, 'refresh token works', ref);
const prof = await post('/auth/profile', { displayName: 'בודק' }, login.body.idToken);
ok(prof.status === 200 && prof.body.user.displayName === 'בודק', 'update profile', prof);
const uid = login.body.user.uid;
const tok = prof.body.idToken;

// ---- DB ----
const a = client(tok), b = client(null);
let r = await a.call({ op: 'get', path: 'website/pages' });
ok(r.ok, 'public read website/pages', r);
r = await b.call({ op: 'get', path: `website/users/${uid}` });
ok(!r.ok && r.code === 'PERMISSION_DENIED', 'anonymous cannot read private user data', r);
r = await a.call({ op: 'set', path: `website/users/${uid}/profile`, value: { name: 'בודק', bio: 'שלום' } });
ok(r.ok, 'user writes own profile', r);
r = await b.call({ op: 'get', path: `website/users/${uid}/profile` });
ok(r.ok && r.val && r.val.name === 'בודק', 'public profile readable', r);
r = await b.call({ op: 'set', path: `website/users/${uid}/profile/name`, value: 'hacker' });
ok(!r.ok && r.code === 'PERMISSION_DENIED', 'other user cannot overwrite profile', r);
r = await a.call({ op: 'set', path: 'website/pages', value: [] });
ok(!r.ok, 'non-admin cannot overwrite pages', r);

// realtime
r = await b.call({ op: 'sub', sid: 1, path: `website/users/${uid}/profile` });
ok(r.ok && r.val.name === 'בודק', 'subscribe returns initial value', r);
await a.call({ op: 'update', path: `website/users/${uid}/profile`, values: { bio: 'עודכן', 'extra/deep': 5 } });
await sleep(300);
const ev = b.events.find(e => e.ev === 'val' && e.sid === 1);
ok(ev && ev.val.bio === 'עודכן' && ev.val.extra.deep === 5, 'subscriber gets realtime update', b.events);

// transaction (analytics counter rule: must be +1)
r = await b.call({ op: 'get', path: 'website/analytics/countries/IL' });
ok(r.ok === false || r.ok === true, 'analytics read');
r = await b.call({ op: 'cas', path: 'website/analytics/countries/IL', expect: null, value: 1 });
const r2 = await b.call({ op: 'cas', path: 'website/analytics/countries/IL', expect: null, value: 1 });
ok(r.ok && !r.conflict, 'transaction first write', r);
ok(r2.ok && r2.conflict, 'transaction conflict detected', r2);
r = await b.call({ op: 'set', path: 'website/analytics/countries/IL', value: 99 });
ok(!r.ok, 'validation: counter cannot jump', r);
r = await b.call({ op: 'set', path: 'website/analytics/countries/IL', value: { '.sv': { increment: 1 } } });
ok(r.ok, 'server increment passes +1 rule', r);

// media extraction (dm image must be data:image per rules)
const big = 'data:image/png;base64,' + Buffer.alloc(6000, 7).toString('base64');
r = await a.call({ op: 'set', path: `website/users/${uid}/avatarTest`, value: big });
ok(r.ok, 'write with inline image', r);
r = await a.call({ op: 'get', path: `website/users/${uid}/avatarTest` });
ok(r.ok && /^\/media\/[0-9a-f]{64}\.png$/.test(r.val), 'image moved to R2 and replaced by /media url', r);
const img = await fetch(BASE + r.val);
ok(img.status === 200 && img.headers.get('content-type') === 'image/png' && (await img.arrayBuffer()).byteLength === 6000, 'media served from R2', img.status);

// onDisconnect
const c = client(tok);
await c.call({ op: 'ondc', path: `website/users/${uid}/online`, kind: 'set', value: false });
await c.call({ op: 'set', path: `website/users/${uid}/online`, value: true });
c.close(); await sleep(500);
r = await a.call({ op: 'get', path: `website/users/${uid}/online` });
ok(r.ok && r.val === false, 'onDisconnect runs on close', r);

// REST
const rest = await fetch(BASE + `/db/website/users/${uid}/profile.json`);
ok(rest.status === 200 && (await rest.json()).name === 'בודק', 'REST read');
const rest2 = await fetch(BASE + `/db/website/users/${uid}.json`);
ok(rest2.status === 401, 'REST private read denied');

// big write over HTTP rpc + chunked read
const huge = 'x'.repeat(1200 * 1024);
r = await post('/db/rpc', { op: 'set', path: `website/users/${uid}/huge`, value: huge }, tok);
ok(r.status === 200 && r.body.ok, 'large write via HTTP', r.body);
r = await a.call({ op: 'get', path: `website/users/${uid}/huge` });
ok(r.ok && r.val.length === huge.length, 'large read via chunks', r.ok);
await a.call({ op: 'set', path: `website/users/${uid}/huge`, value: null });

a.close(); b.close();
console.log(fails ? `\n${fails} FAILED` : '\nall passed');
process.exit(fails ? 1 : 0);
