// בדיקות לאימות הפנים: node test/verify.test.mjs (מול wrangler dev על פורט 8787)
const BASE = process.env.BASE || 'http://127.0.0.1:8787';
let fails = 0;
const ok = (cond, name, extra) => { console.log((cond ? '✓ ' : '✗ ') + name + (cond ? '' : ' ' + JSON.stringify(extra ?? ''))); if (!cond) fails++; };
const post = async (path, body, token) => {
  const r = await fetch(BASE + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body || {}) });
  return { status: r.status, body: await r.json().catch(() => null) };
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
// JPEG קטן ותקין (מספיק גדול כדי לעבור את המינימום)
const jpeg = 'data:image/jpeg;base64,' + Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(3000, 7), Buffer.from([0xff, 0xd9])]).toString('base64');

ok((await post('/verify/start')).status === 401, 'start without login → 401');
const anon = await post('/auth/anon');
const ga = await post('/verify/start', {}, anon.body.idToken);
ok(ga.status === 200 && ga.body.steps.length === 4, 'guest can start a verification', ga);

const su = await post('/auth/signup', { email: `v${Date.now()}@example.com`, password: 'secret123' });
const tok = su.body.idToken;
let st = await post('/verify/status', {}, tok);
ok(st.status === 200 && st.body.verified === false && st.body.status === null, 'status: not verified yet', st);

const s1 = await post('/verify/start', {}, tok);
ok(s1.status === 200 && s1.body.id && s1.body.steps.length === 4 && new Set(s1.body.steps).size === 4, 'start returns 4 shuffled directions', s1);
const need = ['front', ...s1.body.steps, 'blink'];
const frames = need.map((k, i) => ({ k, t: 200 + i * 400, img: jpeg }));

let r = await post('/verify/submit', { id: s1.body.id, frames }, tok);
ok(r.status === 400 && r.body.error.code === 'verify/too-fast', 'instant submit rejected (too fast)', r);
await sleep(3100);
r = await post('/verify/submit', { id: s1.body.id, frames: [...frames].reverse() }, tok);
ok(r.status === 400 && r.body.error.code === 'verify/wrong-order', 'wrong direction order rejected', r);
r = await post('/verify/submit', { id: s1.body.id, frames: frames.map(f => ({ ...f, img: 'data:image/jpeg;base64,AAAA' })) }, tok);
ok(r.status === 400 && r.body.error.code === 'verify/bad-image', 'fake image rejected', r);
const other = await post('/auth/signup', { email: `o${Date.now()}@example.com`, password: 'secret123' });
r = await post('/verify/submit', { id: s1.body.id, frames }, other.body.idToken);
ok(r.status === 404, "another user cannot submit someone else's scan", r);
r = await post('/verify/submit', { id: s1.body.id, frames }, tok);
ok(r.status === 200 && r.body.status === 'pending', 'valid scan → pending', r);
r = await post('/verify/submit', { id: s1.body.id, frames }, tok);
ok(r.status === 409, 'same scan cannot be submitted twice', r);

st = await post('/verify/status', {}, tok);
ok(st.body.status === 'pending' && st.body.verified === false, 'status pending, still NOT verified (needs admin)', st);
r = await post('/verify/start', {}, tok);
ok(r.body.status === 'pending', 'start while pending says pending', r);

const vu = await fetch(BASE + '/db/website/verified_users.json').then(x => x.json());
ok(!vu || !vu[su.body.user.uid], 'user did not become verified by himself', vu);
const req = await fetch(`${BASE}/db/website/verification_requests/${su.body.user.uid}.json?auth=${tok}`).then(x => x.json());
ok(req && req.status === 'pending' && req.method === 'face', 'verification request written for admin', req);

ok((await post('/verify/admin/list', {}, tok)).status === 403, 'non-admin cannot list requests');
ok((await post('/verify/admin/review', { id: s1.body.id, decision: 'approve' }, tok)).status === 403, 'non-admin cannot approve himself');
const fr = await fetch(`${BASE}/verify/admin/frame?id=${s1.body.id}&k=front`, { headers: { authorization: 'Bearer ' + tok } });
ok(fr.status === 403, 'non-admin cannot view scan images');
const media = await fetch(`${BASE}/media/verify/${su.body.user.uid}/${s1.body.id}/front.jpg`);
ok(media.status === 404, 'scan images are not public under /media');

// מודעות שותפים: קריאה פתוחה, כתיבה רק למנהל
const pa = await post('/db/rpc', { op: 'set', path: 'website/partner_ads/x1', value: { title: 'spam', link: 'https://example.com', status: 'approved' } }, tok);
ok(pa.status === 403, 'non-admin cannot add partner ads', pa);
ok((await fetch(BASE + '/db/website/partner_ads.json')).status === 200, 'partner ads are publicly readable');

console.log(fails ? `\n${fails} FAILED` : '\nall passed');
process.exit(fails ? 1 : 0);
