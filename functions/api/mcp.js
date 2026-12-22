// Cloudflare Pages Function — שרת MCP (Streamable HTTP, JSON-RPC). קריאה: בלי הגדרות. פרסום מודעות: עם מפתח סוכן (Authorization: Bearer dsa_...).
// לקוחות (Claude Desktop / Cursor / VS Code) מתחברים לכתובת: https://dirtysecret.online/api/mcp
const DB = 'https://newsite-f76e2-default-rtdb.firebaseio.com/website';
const SITE = 'https://dirtysecret.online';
let cache = { t: 0, items: [] };
let ENV = {};
// קריאת נתונים ציבוריים: מהמסד של האתר ב-Cloudflare אם הוא מחובר, אחרת מ-Firebase
const dbFetch = path => ENV.SITE_DB
  ? ENV.SITE_DB.get(ENV.SITE_DB.idFromName('main')).fetch(`https://db/db/website/${path}.json`)
  : fetch(`${DB}/${path}.json`);

async function loadItems() {
  if (Date.now() - cache.t < 60 * 1000 && cache.items.length) return cache.items;
  const pages = await (await dbFetch('pages')).json();
  const items = [];
  (Array.isArray(pages) ? pages : Object.values(pages || {})).forEach(p => {
    const c = (p && p.content) || '';
    const re = /data-(photos|stories)-json="([^"]*)"/g; let m;
    while ((m = re.exec(c))) {
      let arr = []; try { arr = JSON.parse(decodeURIComponent(m[2])); } catch (e) {}
      const section = (c.match(/data-section="([^"]+)"/) || [])[1];
      arr.forEach(x => {
        if (!x || !x.id || x.approved === false) return;
        const kind = m[1] === 'stories' ? 'story' : (section === 'secondhand' ? 'product' : 'photo');
        items.push({ id: x.id, kind, title: x.title || '', author: x.author || '', category: x.category || '', summary: String(x.summary || '').slice(0, 300), price: x.price || '', likes: Number(x.likes) || 0, date: x.timestamp || '', url: `${SITE}/#${kind === 'story' ? 's' : 'p'}/${x.id}` });
      });
    }
  });
  const seen = new Set();
  cache = { t: Date.now(), items: items.filter(i => !seen.has(i.id) && seen.add(i.id)) };
  return cache.items;
}

const TOOLS = [
  { name: 'search_items', description: 'חיפוש תמונות, קומיקס, סיפורים ומוצרי גולשים לפי מילים', inputSchema: { type: 'object', properties: { query: { type: 'string' }, kind: { type: 'string', enum: ['photo', 'story', 'product'] }, limit: { type: 'number' } }, required: ['query'] } },
  { name: 'get_item', description: 'פרטי פריט לפי מזהה', inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] } },
  { name: 'list_news', description: 'הידיעות האחרונות בעמוד החדשות', inputSchema: { type: 'object', properties: { limit: { type: 'number' } } } },
  { name: 'list_products', description: 'מוצרי החנות עם מחיר ומלאי', inputSchema: { type: 'object', properties: {} } },
  { name: 'recommend', description: 'המלצה: הגולש כותב במילים שלו מה הוא מחפש, והכלי מחזיר עד 5 פריטים אמיתיים מהאתר עם קישור לכל אחד', inputSchema: { type: 'object', properties: { query: { type: 'string' }, limit: { type: 'number' } }, required: ['query'] } },
  { name: 'answer_question', description: 'עונה על שאלה לפי בסיס הידע של האתר. אם אין תשובה בבסיס — מחזיר שלא נמצאה תשובה (לא ממציא)', inputSchema: { type: 'object', properties: { question: { type: 'string' } }, required: ['question'] } },
  { name: 'draft_listing', description: 'מנסח טיוטת מודעה (כותרת, תיאור, קטגוריה) מטקסט חופשי. הטיוטה לא מתפרסמת — הגולש עורך ומפרסם בעצמו באתר', inputSchema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] } },
  // ---- כלים לסוכני AI (צריך מפתח סוכן: Authorization: Bearer dsa_...) — המודעה עולה מיד לאתר ----
  { name: 'create_listing', description: 'מפרסם מודעה חדשה באתר (דורש מפתח סוכן). תמונות: כתובות https או data:image/...;base64 (עד 5, עד 4MB כל אחת). המודעה עולה מיד. Publishes a new listing (requires agent key).', inputSchema: { type: 'object', properties: { title: { type: 'string', description: 'כותרת, 2-120 תווים' }, description: { type: 'string' }, price: { type: 'number', description: 'מחיר בש"ח' }, city: { type: 'string' }, offer: { type: 'string', enum: ['מכירה', 'השכרה', 'מסירה', 'השאלה', 'עסק', 'פרויקט', 'שירות'] }, link: { type: 'string', description: 'קישור https (לא חובה)' }, business_name: { type: 'string' }, hashtags: { type: 'array', items: { type: 'string' } }, images: { type: 'array', items: { type: 'string' }, description: 'https URLs or data:image/...;base64 — at least one' } }, required: ['title', 'city', 'images'] } },
  { name: 'update_listing', description: 'עדכון מודעה שהסוכן פרסם (דורש מפתח סוכן). שולחים רק את השדות שמשתנים.', inputSchema: { type: 'object', properties: { id: { type: 'string' }, title: { type: 'string' }, description: { type: 'string' }, price: { type: 'number' }, city: { type: 'string' }, offer: { type: 'string' }, link: { type: 'string' }, images: { type: 'array', items: { type: 'string' } } }, required: ['id'] } },
  { name: 'delete_listing', description: 'מחיקת מודעה שהסוכן פרסם (דורש מפתח סוכן).', inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] } },
  { name: 'my_listings', description: 'המודעות של הסוכן עם צפיות, פניות וקליקים (דורש מפתח סוכן).', inputSchema: { type: 'object', properties: {} } },
  { name: 'listing_stats', description: 'נתוני מודעה לפי יום: צפיות, פניות, קליקים (דורש מפתח סוכן).', inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] } }
];

// כלים שכותבים: מעבירים ל-API של הסוכנים במסד (server/agents.js) עם המפתח של הסוכן
let AUTH = '';
async function agentCall(method, path, body) {
  if (!AUTH) return { error: 'agent_key_required', message: 'הכלי הזה דורש מפתח סוכן. הגדירו בחיבור ה-MCP כותרת Authorization: Bearer dsa_... (המנהל יוצר מפתח ב-/crm.html)' };
  if (!ENV.SITE_DB) return { error: 'unavailable' };
  const stub = ENV.SITE_DB.get(ENV.SITE_DB.idFromName('main'));
  const r = await stub.fetch(new Request(SITE + path, { method, headers: { authorization: AUTH, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }));
  return r.json().catch(() => ({ error: 'bad_response', status: r.status }));
}

// מילים נפוצות שלא עוזרות לדירוג (עברית + אנגלית)
const STOP = new Set(['של', 'את', 'על', 'עם', 'או', 'אני', 'אנחנו', 'יש', 'לי', 'אם', 'זה', 'הוא', 'היא', 'לא', 'כן', 'מה', 'איך', 'מי', 'אפשר', 'צריך', 'רוצה', 'a', 'an', 'the', 'to', 'for', 'and', 'or', 'is', 'in', 'of', 'i', 'want', 'need']);
const words = s => String(s || '').toLowerCase().split(/[\s.,!?;:()"'״׳\-–]+/).filter(w => w.length > 1 && !STOP.has(w));
function score(qWords, text) {
  const t = String(text || '').toLowerCase();
  return qWords.reduce((n, w) => n + (t.includes(w) ? 1 : 0), 0);
}

async function callTool(name, args) {
  args = args || {};
  if (name === 'create_listing') return agentCall('POST', '/api/v1/listings', args);
  if (name === 'update_listing') { const { id, ...rest } = args; return agentCall('PATCH', '/api/v1/listings/' + encodeURIComponent(String(id || '')), rest); }
  if (name === 'delete_listing') return agentCall('DELETE', '/api/v1/listings/' + encodeURIComponent(String(args.id || '')));
  if (name === 'my_listings') return agentCall('GET', '/api/v1/listings');
  if (name === 'listing_stats') return agentCall('GET', '/api/v1/listings/' + encodeURIComponent(String(args.id || '')) + '/stats');
  if (name === 'search_items') {
    const q = String(args.query || '').toLowerCase().trim();
    const words = q.split(/\s+/).filter(Boolean);
    const list = (await loadItems()).filter(i => (!args.kind || i.kind === args.kind) && words.every(w => (i.title + ' ' + i.author + ' ' + i.category + ' ' + i.summary).toLowerCase().includes(w)));
    return list.slice(0, Math.min(Number(args.limit) || 10, 25));
  }
  if (name === 'get_item') return (await loadItems()).find(i => i.id === args.id) || { error: 'not_found' };
  if (name === 'list_news') {
    const v = await (await dbFetch('news_posts')).json() || {};
    return Object.entries(v).map(([id, n]) => ({ id, title: n.title || '', summary: String(n.desc || '').slice(0, 300), author: n.author || '', date: n.createdAt ? new Date(n.createdAt).toISOString() : '', url: `${SITE}/#n/${id}` }))
      .sort((a, b) => (b.date > a.date ? 1 : -1)).slice(0, Math.min(Number(args.limit) || 10, 30));
  }
  if (name === 'list_products') {
    const v = await (await dbFetch('products')).json() || [];
    return (Array.isArray(v) ? v : Object.values(v)).filter(Boolean).map(p => ({ id: p.id, name: p.name, price: p.price || '', stock: p.stock, description: p.desc || '' }));
  }
  if (name === 'recommend') {
    const qw = words(args.query);
    if (!qw.length) return [];
    const items = await loadItems();
    return items
      .map(i => ({ i, s: score(qw, i.title + ' ' + i.author + ' ' + i.category + ' ' + i.summary) }))
      .filter(x => x.s > 0)
      .sort((a, b) => b.s - a.s || b.i.likes - a.i.likes)
      .slice(0, Math.min(Number(args.limit) || 5, 5))
      .map(x => ({ id: x.i.id, kind: x.i.kind, title: x.i.title, category: x.i.category, price: x.i.price, url: x.i.url }));
  }
  if (name === 'answer_question') {
    const qw = words(args.question);
    const kb = await (await dbFetch('assistant_kb')).json().catch(() => null);
    const entries = Array.isArray(kb) ? kb.filter(Boolean) : Object.values(kb || {}).filter(Boolean);
    const hits = entries
      .map(e => ({ e, s: score(qw, (e.q || '') + ' ' + (e.keywords || '')) + score(qw, e.a) * 0.5 }))
      .filter(x => x.s >= 1)
      .sort((a, b) => b.s - a.s)
      .slice(0, 3)
      .map(x => ({ question: String(x.e.q || ''), answer: String(x.e.a || '').slice(0, 1000) }));
    if (!hits.length) return { found: false, message: 'לא נמצאה תשובה בבסיס הידע. מומלץ לפנות לצוות האתר.' };
    return { found: true, answers: hits };
  }
  if (name === 'draft_listing') {
    const text = String(args.text || '').trim().slice(0, 4000);
    if (!text) throw Object.assign(new Error('text is required'), { code: -32602 });
    const lines = text.split(/\n+/).map(l => l.trim()).filter(Boolean);
    return {
      title: (lines[0] || text).slice(0, 80),
      description: lines.slice(1).join('\n').slice(0, 1000) || text.slice(0, 1000),
      category: null,
      price: null,
      status: 'draft',
      note: 'טיוטה בלבד. הגולש בודק, מעלה תמונות ומפרסם בעצמו באתר. לא נבחר מחיר ולא קטגוריה אוטומטית.'
    };
  }
  throw Object.assign(new Error('Unknown tool'), { code: -32602 });
}

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'content-type, mcp-session-id, mcp-protocol-version, authorization',
  'access-control-allow-methods': 'POST, GET, OPTIONS'
};
const out = (status, obj) => new Response(obj === undefined ? null : JSON.stringify(obj), { status, headers: { ...CORS, 'cache-control': 'no-store', ...(obj === undefined ? {} : { 'content-type': 'application/json' }) } });

export async function onRequest({ request, env }) {
  ENV = env || {};
  AUTH = (request.headers.get('authorization') || '').trim();
  if (request.method === 'OPTIONS') return out(204);
  if (request.method === 'GET') return out(405, { error: 'Use POST (MCP Streamable HTTP)' });
  if (request.method !== 'POST') return out(405);
  const msg = (await request.json().catch(() => null)) || {};
  const reply = (result) => out(200, { jsonrpc: '2.0', id: msg.id, result });
  const fail = (code, message) => out(200, { jsonrpc: '2.0', id: msg.id ?? null, error: { code, message } });
  try {
    if (msg.method === 'initialize') return reply({ protocolVersion: (msg.params && msg.params.protocolVersion) || '2025-03-26', capabilities: { tools: {} }, serverInfo: { name: 'dirtysecret', version: '1.0.0' } });
    if (typeof msg.method === 'string' && msg.method.startsWith('notifications/')) return out(202);
    if (msg.method === 'ping') return reply({});
    if (msg.method === 'tools/list') return reply({ tools: TOOLS });
    if (msg.method === 'tools/call') {
      const res = await callTool(msg.params && msg.params.name, msg.params && msg.params.arguments);
      return reply({ content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] });
    }
    return fail(-32601, 'Method not found');
  } catch (e) {
    return fail(e.code || -32603, e.message || 'Internal error');
  }
}
