// בדיקות API של סוכני AI + מעקב + MCP: node test/agents.test.mjs (מול wrangler dev על פורט 8787)
// יוצר סוכן בדיקה ישירות במסד המקומי (דרך ה-explorer של wrangler), כי יצירה רגילה היא דרך CRM של המנהל.
import { createHash, randomBytes } from 'node:crypto';
const BASE = process.env.BASE || 'http://127.0.0.1:8787';
let fails = 0;
const ok = (c, n, x) => { console.log((c ? '✓ ' : '✗ ') + n + (c ? '' : ' ' + JSON.stringify(x ?? '').slice(0, 300))); if (!c) fails++; };
const req = async (method, path, body, key) => { const r = await fetch(BASE + path, { method, headers: { 'content-type': 'application/json', ...(key ? { authorization: 'Bearer ' + key } : {}) }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, body: await r.json().catch(() => null) }; };

const key = 'dsa_' + randomBytes(20).toString('hex');
const agentId = 'atest' + Date.now().toString(36);
const uid = 'agentuid' + Date.now();
const q = await fetch(BASE + '/cdn-cgi/local/explorer/api/workers/durable_objects/namespaces/dating-site-app-SiteDB/query', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ durable_object_name: 'main', queries: [
  { sql: `INSERT INTO users (uid, provider, name, verified, created, last) VALUES (?, 'agent', 'סוכן בדיקה', 0, ?, ?)`, params: [uid, Date.now(), Date.now()] },
  { sql: `INSERT INTO agents (id, name, key_hash, key_hint, uid, created) VALUES (?, 'סוכן בדיקה', ?, ?, ?, ?)`, params: [agentId, createHash('sha256').update(key).digest('hex'), key.slice(-4), uid, Date.now()] }
] }) });
ok(q.ok, 'test agent inserted', await q.text().catch(() => ''));

const img = 'data:image/jpeg;base64,' + Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(5000, 3)]).toString('base64');
ok((await req('POST', '/api/v1/listings', { title: 'x', images: [img] })).status === 401, 'no key → 401');
ok((await req('POST', '/api/v1/listings', { title: 'x', images: [img] }, 'dsa_' + '0'.repeat(40))).status === 401, 'wrong key → 401');
let r = await req('POST', '/api/v1/listings', { title: 'ספה', city: 'חיפה', images: [] }, key);
ok(r.status === 400, 'listing without images rejected', r);
r = await req('POST', '/api/v1/listings', { title: 'ספה', city: 'חיפה', images: ['http://example.com/a.jpg'] }, key);
ok(r.status === 400, 'http (not https) image rejected', r);
r = await req('POST', '/api/v1/listings', { title: 'ספה', images: [img] }, key);
ok(r.status === 400 && /city/.test(JSON.stringify(r.body || r)), 'city is required');
r = await req('POST', '/api/v1/listings', { title: 'ספה תלת מושבית', description: 'במצב מצוין', price: '1,200', city: 'תל אביב', offer: 'מכירה', images: [img] }, key);
ok(r.status === 201 && r.body.listing.id && r.body.listing.price === 1200, 'agent creates listing', r);
const id = r.body.listing.id;
const pub = await fetch(`${BASE}/db/website/rentals/${id}.json`).then(x => x.json());
ok(pub && pub.agentId === agentId && pub.uid === uid && /^\/media\//.test(pub.img), 'listing is live on the site, image stored on server', pub && { img: pub.img, agentId: pub.agentId });

// מעקב: אותה צפייה פעמיים באותו יום = 1
await req('POST', '/t', { e: 'view', id }); await req('POST', '/t', { e: 'view', id }); await req('POST', '/t', { e: 'contact', id });
r = await req('GET', '/api/v1/listings', null, key);
const mine = r.body.listings.find(l => l.id === id);
ok(mine && mine.stats.views === 1 && mine.stats.contacts === 1, 'stats: views deduped per day, contact counted', mine);
r = await req('PATCH', `/api/v1/listings/${id}`, { price: 999 }, key);
ok(r.status === 200 && r.body.listing.price === 999, 'agent updates listing', r);
r = await req('GET', `/api/v1/listings/${id}/stats`, null, key);
ok(r.status === 200 && r.body.by_day.length >= 1, 'per-day stats', r);

// MCP עם מפתח
const mcp = async (name, args, k) => (await fetch(BASE + '/api/mcp', { method: 'POST', headers: { 'content-type': 'application/json', ...(k ? { authorization: 'Bearer ' + k } : {}) }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }) }).then(x => x.json()));
let m = await mcp('my_listings', {}, null);
ok(/agent_key_required/.test(JSON.stringify(m)), 'MCP write tools need a key');
m = await mcp('my_listings', {}, key);
ok(/ספה תלת מושבית/.test(JSON.stringify(m)), 'MCP my_listings with key', m);
m = await mcp('create_listing', { title: 'שולחן עץ', price: 300, city: 'חיפה', images: [img] }, key);
const mid = (JSON.parse(m.result.content[0].text).listing || {}).id;
ok(!!mid, 'MCP create_listing publishes', m);
const tl = await fetch(BASE + '/api/mcp', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list' }) }).then(x => x.json());
ok(tl.result.tools.some(t => t.name === 'create_listing'), 'MCP lists create_listing');

// אחר לא יכול לגעת; מחיקה
const other = await req('POST', '/auth/signup', { email: `n${Date.now()}@example.com`, password: 'secret123' });
ok((await req('POST', '/crm/overview', {}, other.body.idToken)).status === 403, 'CRM is admin-only');
ok((await req('POST', '/crm/agents/create', { name: 'hack' }, other.body.idToken)).status === 403, 'non-admin cannot create agent keys');
ok((await req('DELETE', `/api/v1/listings/${id}`, null, key)).status === 200, 'agent deletes listing');
ok((await req('DELETE', `/api/v1/listings/${mid}`, null, key)).status === 200, 'agent deletes MCP listing');
ok((await fetch(`${BASE}/db/website/rentals/${id}.json`).then(x => x.json())) === null, 'deleted from site');

console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
