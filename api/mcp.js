// שרת MCP (Streamable HTTP, JSON-RPC) — קריאה בלבד, מנתונים ציבוריים של האתר. עובד בלי הגדרות.
// לקוחות (Claude Desktop / Cursor / VS Code) מתחברים לכתובת: https://www.black1white00.com/api/mcp
const DB = 'https://newsite-f76e2-default-rtdb.firebaseio.com/website';
const SITE = 'https://www.black1white00.com';
const MKT_TTL = 7 * 864e5;
let cache = { t: 0, items: [] };

async function fetchJson(path) {
  try {
    const r = await fetch(`${DB}/${path}`);
    if (!r.ok) return null;
    return await r.json();
  } catch (e) {
    return null;
  }
}

async function loadItems() {
  const now = Date.now();
  if (now - cache.t < 60 * 1000 && cache.items.length) return cache.items;

  const [rentalsRaw, hiddenRaw, productsRaw, pagesRaw] = await Promise.all([
    fetchJson('rentals.json'),
    fetchJson('market_hidden.json'),
    fetchJson('products.json'),
    fetchJson('pages.json')
  ]);

  const hidden = hiddenRaw && typeof hiddenRaw === 'object' ? hiddenRaw : {};
  const items = [];

  // 1. מודעות, פרויקטים ומוצרי גולשים חיים בשוק (website/rentals)
  if (rentalsRaw && typeof rentalsRaw === 'object') {
    Object.entries(rentalsRaw).forEach(([key, r]) => {
      if (!r || typeof r !== 'object') return;
      const id = String(r.id || key);
      if (!id || !r.title || r.active === false || hidden[id] || (r.shId && hidden['sh_' + r.shId])) return;
      const ts = Number(r.t) || 0;
      if (ts > 1e12 && now - ts > MKT_TTL) return;
      if (r.publishAt && Number(r.publishAt) > now) return;
      const tags = Array.isArray(r.hashtags) ? r.hashtags.join(' ') : '';
      const priceVal = r.priceTxt || (Number(r.price) > 0 ? `${r.price} ₪` : '');
      items.push({
        id,
        kind: r.pk || r.offer === 'פרויקט' ? 'project' : 'product',
        title: String(r.title || ''),
        author: String(r.owner || r.bizName || ''),
        category: String(r.offer || r.dept || r.cat || 'פרויקטים ושוק'),
        summary: String(r.desc || tags || '').slice(0, 300),
        tags,
        price: String(priceVal),
        stock: r.stock ?? null,
        likes: Number(r.likes) || 0,
        ts,
        date: ts ? new Date(ts).toISOString() : '',
        url: `${SITE}/#p/${encodeURIComponent(id)}`
      });
    });
  }

  // 2. מוצרי החנות הקבועים (website/products — p1..p6)
  const prodList = Array.isArray(productsRaw) ? productsRaw : Object.values(productsRaw || {});
  prodList.forEach(p => {
    if (!p || !p.id || !(p.name || p.title)) return;
    const id = String(p.id);
    if (hidden[id]) return;
    const benefits = Array.isArray(p.benefits) ? p.benefits.join(' · ') : '';
    const desc = [p.desc || '', benefits].filter(Boolean).join(' — ');
    const priceStr = p.price !== undefined && p.price !== '' ? `${String(p.price).replace(/[^\d.]/g, '') || p.price} ₪` : '';
    items.push({
      id,
      kind: 'product',
      title: String(p.name || p.title || ''),
      author: 'חנות האתר',
      category: String(p.category || 'חנות'),
      summary: desc.slice(0, 300),
      tags: benefits,
      price: priceStr,
      stock: p.stock ?? null,
      likes: Number(p.likes) || 0,
      ts: 0,
      date: '',
      url: `${SITE}/#p/${encodeURIComponent(id)}`
    });
  });

  // 3. פריטים מתוך דפי האתר (גלריות / סיפורים / יד 2)
  (Array.isArray(pagesRaw) ? pagesRaw : Object.values(pagesRaw || {})).forEach(p => {
    const c = (p && p.content) || '';
    const re = /data-(photos|stories)-json="([^"]*)"/g;
    let m;
    while ((m = re.exec(c))) {
      let arr = [];
      try { arr = JSON.parse(decodeURIComponent(m[2])); } catch (e) {}
      const section = (c.match(/data-section="([^"]+)"/) || [])[1];
      arr.forEach(x => {
        if (!x || !x.id || x.approved === false || x.isAdult || hidden[x.id] || hidden['sh_' + x.id]) return;
        const kind = m[1] === 'stories' ? 'story' : (section === 'secondhand' ? 'product' : 'photo');
        items.push({
          id: String(x.id),
          kind,
          title: String(x.title || ''),
          author: String(x.author || ''),
          category: String(x.category || ''),
          summary: String(x.summary || '').slice(0, 300),
          tags: '',
          price: String(x.price || ''),
          stock: x.stock ?? null,
          likes: Number(x.likes) || 0,
          ts: Number(x.createdAt) || 0,
          date: String(x.timestamp || ''),
          url: `${SITE}/#${kind === 'story' ? 's' : 'p'}/${encodeURIComponent(x.id)}`
        });
      });
    }
  });

  const seen = new Set();
  const deduped = items.filter(i => !seen.has(i.id) && seen.add(i.id));
  cache = { t: now, items: deduped };
  return cache.items;
}

const TOOLS = [
  { name: 'search_items', description: 'חיפוש פרויקטים, מוצרים, תמונות וסיפורים באתר לפי מילים', inputSchema: { type: 'object', properties: { query: { type: 'string' }, kind: { type: 'string', enum: ['project', 'product', 'photo', 'story'] }, limit: { type: 'number' } }, required: ['query'] } },
  { name: 'get_item', description: 'פרטי פריט או מוצר לפי מזהה (למשל p1 או מזהה מודעה)', inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] } },
  { name: 'list_news', description: 'עדכונים, ידיעות ופרסומים אחרונים באתר', inputSchema: { type: 'object', properties: { limit: { type: 'number' } } } },
  { name: 'list_products', description: 'מוצרי החנות והשוק עם מחיר ומלאי', inputSchema: { type: 'object', properties: {} } },
  { name: 'recommend', description: 'המלצה: הגולש כותב במילים שלו מה הוא מחפש, והכלי מחזיר עד 5 פריטים אמיתיים מהאתר עם קישור לכל אחד', inputSchema: { type: 'object', properties: { query: { type: 'string' }, limit: { type: 'number' } }, required: ['query'] } },
  { name: 'answer_question', description: 'עונה על שאלה לפי בסיס הידע של האתר. אם אין תשובה בבסיס — מחזיר שלא נמצאה תשובה (לא ממציא)', inputSchema: { type: 'object', properties: { question: { type: 'string' } }, required: ['question'] } },
  { name: 'draft_listing', description: 'מנסח טיוטת מודעה (כותרת, תיאור, קטגוריה) מטקסט חופשי. הטיוטה לא מתפרסמת — הגולש עורך ומפרסם בעצמו באתר', inputSchema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] } }
];

// מילים נפוצות שלא עוזרות לדירוג (עברית + אנגלית)
const STOP = new Set(['של', 'את', 'על', 'עם', 'או', 'אני', 'אנחנו', 'יש', 'לי', 'אם', 'זה', 'הוא', 'היא', 'לא', 'כן', 'מה', 'איך', 'מי', 'אפשר', 'צריך', 'רוצה', 'כל', 'גם', 'רק', 'a', 'an', 'the', 'to', 'for', 'and', 'or', 'is', 'in', 'of', 'i', 'want', 'need']);
const words = s => String(s || '').toLowerCase().split(/[\s.,!?;:()"'״׳\-–/]+/).filter(w => w.length > 1 && !STOP.has(w));

function stemHe(w) {
  // הסרת אותיות שימוש נפוצות בתחילת מילה בעברית כדי ש"לפרויקט"/"הנרות" יתאימו ל"פרויקט"/"נרות"
  return w.length >= 4 && /^[בהולכמש]/.test(w) ? w.slice(1) : w;
}

function score(qWords, text) {
  const t = String(text || '').toLowerCase();
  return qWords.reduce((n, w) => {
    if (t.includes(w)) return n + 2;
    const st = stemHe(w);
    if (st !== w && st.length >= 2 && t.includes(st)) return n + 1;
    return n;
  }, 0);
}

function publicItem(i) {
  return {
    id: i.id,
    kind: i.kind,
    title: i.title,
    author: i.author,
    category: i.category,
    summary: i.summary,
    price: i.price,
    ...(i.stock !== null && i.stock !== undefined ? { stock: i.stock } : {}),
    likes: i.likes,
    date: i.date,
    url: i.url
  };
}

async function callTool(name, args) {
  args = args || {};
  if (name === 'search_items') {
    const q = String(args.query || '').toLowerCase().trim();
    const lim = Math.min(Math.max(Number(args.limit) || 10, 1), 25);
    const all = (await loadItems()).filter(i => !args.kind || i.kind === args.kind);
    if (!q || q === '*') return all.slice(0, lim).map(publicItem);
    const rawWords = q.split(/\s+/).filter(Boolean);
    const hay = i => `${i.id} ${i.title} ${i.author} ${i.category} ${i.summary} ${i.tags || ''}`.toLowerCase();
    let list = all.filter(i => rawWords.every(w => hay(i).includes(w) || (stemHe(w) !== w && hay(i).includes(stemHe(w)))));
    if (!list.length) {
      const qw = words(q);
      if (qw.length) {
        list = all
          .map(i => ({ i, s: score(qw, hay(i)) }))
          .filter(x => x.s > 0)
          .sort((a, b) => b.s - a.s)
          .map(x => x.i);
      }
    }
    return list.slice(0, lim).map(publicItem);
  }
  if (name === 'get_item') {
    const target = String(args.id || '').trim();
    if (!target) return { error: 'not_found' };
    const items = await loadItems();
    const hit = items.find(i => i.id === target || i.id.toLowerCase() === target.toLowerCase() || ('sh_' + i.id) === target || i.id === target.replace(/^sh_/, ''));
    return hit ? publicItem(hit) : { error: 'not_found' };
  }
  if (name === 'list_news') {
    const lim = Math.min(Math.max(Number(args.limit) || 10, 1), 30);
    const v = await fetchJson('news_posts.json');
    const news = Object.entries(v || {})
      .filter(([, n]) => n && typeof n === 'object' && n.title)
      .map(([id, n]) => ({
        id,
        title: String(n.title || ''),
        summary: String(n.desc || n.body || '').slice(0, 300),
        author: String(n.author || ''),
        date: n.createdAt ? new Date(n.createdAt).toISOString() : '',
        url: `${SITE}/#n/${encodeURIComponent(id)}`
      }))
      .sort((a, b) => (b.date > a.date ? 1 : -1));
    if (news.length) return news.slice(0, lim);
    // אם אין כתבות חדשות ייעודיות — מחזירים את הפרסומים והפרויקטים האחרונים שעלו לאתר
    const recent = (await loadItems())
      .slice()
      .sort((a, b) => (b.ts || 0) - (a.ts || 0))
      .slice(0, lim)
      .map(i => ({
        id: i.id,
        title: i.title,
        summary: i.summary,
        author: i.author,
        date: i.date,
        url: i.url
      }));
    return recent;
  }
  if (name === 'list_products') {
    const v = (await fetchJson('products.json')) || [];
    const storeProds = (Array.isArray(v) ? v : Object.values(v)).filter(Boolean).map(p => ({
      id: p.id,
      name: p.name,
      price: p.price || '',
      stock: p.stock,
      description: p.desc || '',
      url: `${SITE}/#p/${encodeURIComponent(p.id)}`
    }));
    const marketProds = (await loadItems())
      .filter(i => !storeProds.some(sp => sp.id === i.id))
      .map(i => ({
        id: i.id,
        name: i.title,
        price: i.price || '',
        stock: i.stock ?? null,
        description: i.summary || '',
        url: i.url
      }));
    return storeProds.concat(marketProds);
  }
  if (name === 'recommend') {
    const lim = Math.min(Math.max(Number(args.limit) || 5, 1), 5);
    const items = await loadItems();
    const qw = words(args.query);
    if (!qw.length) {
      return items.slice(0, lim).map(i => ({ id: i.id, kind: i.kind, title: i.title, category: i.category, price: i.price, url: i.url }));
    }
    const ranked = items
      .map(i => ({ i, s: score(qw, `${i.title} ${i.author} ${i.category} ${i.summary} ${i.tags || ''}`) }))
      .filter(x => x.s > 0)
      .sort((a, b) => b.s - a.s || (b.i.ts || 0) - (a.i.ts || 0) || b.i.likes - a.i.likes)
      .slice(0, lim)
      .map(x => ({ id: x.i.id, kind: x.i.kind, title: x.i.title, category: x.i.category, price: x.i.price, url: x.i.url }));
    if (ranked.length) return ranked;
    // אם השאילתה כללית ולא פגעה במילה מדויקת — מחזירים את הפריטים המובילים באתר
    return items.slice(0, lim).map(i => ({ id: i.id, kind: i.kind, title: i.title, category: i.category, price: i.price, url: i.url }));
  }
  if (name === 'answer_question') {
    const qw = words(args.question);
    const kb = await fetchJson('assistant_kb.json');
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

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'content-type, mcp-session-id, mcp-protocol-version, authorization');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method === 'GET') return res.status(405).json({ error: 'Use POST (MCP Streamable HTTP)' });
  if (req.method !== 'POST') return res.status(405).end();
  let msg = req.body || {};
  if (typeof msg === 'string') {
    try { msg = JSON.parse(msg); } catch (e) { msg = {}; }
  }
  const reply = (result) => res.json({ jsonrpc: '2.0', id: msg.id, result });
  const fail = (code, message) => res.json({ jsonrpc: '2.0', id: msg.id ?? null, error: { code, message } });
  try {
    if (msg.method === 'initialize') return reply({ protocolVersion: (msg.params && msg.params.protocolVersion) || '2025-03-26', capabilities: { tools: {} }, serverInfo: { name: 'black1white00', version: '1.1.0' } });
    if (typeof msg.method === 'string' && msg.method.startsWith('notifications/')) return res.status(202).end();
    if (msg.method === 'ping') return reply({});
    if (msg.method === 'tools/list') return reply({ tools: TOOLS });
    if (msg.method === 'tools/call') {
      const out = await callTool(msg.params && msg.params.name, msg.params && msg.params.arguments);
      return reply({ content: [{ type: 'text', text: JSON.stringify(out, null, 2) }] });
    }
    return fail(-32601, 'Method not found');
  } catch (e) {
    return fail(e.code || -32603, e.message || 'Internal error');
  }
};
