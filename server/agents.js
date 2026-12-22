// סוכני AI + CRM — רץ בתוך ה-Durable Object של מסד הנתונים.
//
//  סוכנים (AI): המנהל יוצר סוכן ב-CRM ומקבל מפתח (dsa_...). הסוכן מעלה מודעות עם תמונות דרך:
//    REST:  /api/v1/listings  (POST יצירה, GET רשימה+נתונים, PATCH עדכון, DELETE מחיקה), /api/v1/me
//    MCP:   /api/mcp  (create_listing / update_listing / delete_listing / my_listings) — עם אותו מפתח
//  מודעות של סוכן עולות מיד (website/rentals/<id>), עם השדה agentId, והתמונות נשמרות ב-R2.
//
//  מעקב: POST /t {e:'view'|'contact'|'click', id}  — סופר פעם אחת ביום לכל גולש ומודעה (לפי IP).
//  CRM (מנהל בלבד): /crm/overview, /crm/listings, /crm/agents, /crm/agents/create, /crm/agents/revoke, /crm/leads
import { newUid } from './auth.js';

const enc = new TextEncoder();
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const sha256Hex = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const randHex = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS' } });
const err = (code, message, status = 400) => json({ error: { code, message } }, status);
const day = (t = Date.now()) => new Date(t + 2 * 3600e3).toISOString().slice(0, 10); // יום לפי שעון ישראל (בערך)

const MAX_IMAGES = 5;
const MAX_IMG_BYTES = 4 * 1024 * 1024;
const CREATES_PER_DAY = 100;
const OFFERS = ['מכירה', 'השכרה', 'מסירה', 'השאלה', 'עסק', 'פרויקט', 'שירות'];

export function initAgentTables(sql) {
  sql.exec(`CREATE TABLE IF NOT EXISTS agents (id TEXT PRIMARY KEY, name TEXT NOT NULL, key_hash TEXT UNIQUE NOT NULL, key_hint TEXT, uid TEXT NOT NULL, created INTEGER NOT NULL, active INTEGER NOT NULL DEFAULT 1, last_used INTEGER, note TEXT)`);
  sql.exec(`CREATE TABLE IF NOT EXISTS agent_log (agent TEXT NOT NULL, t INTEGER NOT NULL, action TEXT NOT NULL, item TEXT)`);
  sql.exec(`CREATE INDEX IF NOT EXISTS agent_log_a ON agent_log(agent, t)`);
  sql.exec(`CREATE TABLE IF NOT EXISTS stats (item TEXT NOT NULL, day TEXT NOT NULL, kind TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (item, day, kind)) WITHOUT ROWID`);
  sql.exec(`CREATE TABLE IF NOT EXISTS stat_seen (k TEXT PRIMARY KEY, day TEXT NOT NULL) WITHOUT ROWID`);
  sql.exec(`CREATE TABLE IF NOT EXISTS leads (id INTEGER PRIMARY KEY AUTOINCREMENT, item TEXT NOT NULL, owner TEXT, uid TEXT, name TEXT, t INTEGER NOT NULL, kind TEXT NOT NULL)`);
  sql.exec(`CREATE INDEX IF NOT EXISTS leads_owner ON leads(owner, t)`);
}

// ---------- עזרים ----------
async function agentFromKey(db, request) {
  const key = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!/^dsa_[0-9a-f]{40}$/.test(key)) return null;
  const a = db.sql.exec(`SELECT * FROM agents WHERE key_hash = ? AND active = 1`, await sha256Hex(key)).toArray()[0];
  if (a) db.sql.exec(`UPDATE agents SET last_used = ? WHERE id = ?`, Date.now(), a.id);
  return a || null;
}

function bump(sql, item, kind, k = 1, d = day()) {
  sql.exec(`INSERT INTO stats (item, day, kind, n) VALUES (?, ?, ?, ?) ON CONFLICT(item, day, kind) DO UPDATE SET n = n + ?`, item, d, kind, k, k);
}
function statsFor(sql, ids) {
  const out = {};
  if (!ids.length) return out;
  for (let i = 0; i < ids.length; i += 200) {
    const chunk = ids.slice(i, i + 200);
    const rows = sql.exec(`SELECT item, kind, SUM(n) AS n FROM stats WHERE item IN (${chunk.map(() => '?').join(',')}) GROUP BY item, kind`, ...chunk).toArray();
    for (const r of rows) (out[r.item] = out[r.item] || {})[r.kind] = r.n;
  }
  return out;
}

// תמונה: data:image/... (נשמר ל-R2 אוטומטית בכתיבה למסד) או https:// (השרת מוריד ושומר עותק)
async function normalizeImage(src) {
  src = String(src || '').trim();
  if (/^data:image\/(jpeg|jpg|png|webp|gif|avif);base64,[A-Za-z0-9+/]+=*$/.test(src)) {
    if (src.length > MAX_IMG_BYTES * 1.37) throw new Error('image too large (max 4MB)');
    return src;
  }
  let u; try { u = new URL(src); } catch (e) { throw new Error('image must be a data:image/... URL or an https:// URL'); }
  if (u.protocol !== 'https:') throw new Error('image URL must be https');
  if (/^(localhost|127\.|10\.|192\.168\.|169\.254\.|\[)/.test(u.hostname)) throw new Error('image URL host not allowed');
  const r = await fetch(u.href, { redirect: 'follow', cf: { cacheTtl: 0 } });
  if (!r.ok) throw new Error(`could not download image (${r.status})`);
  const type = (r.headers.get('content-type') || '').split(';')[0].trim();
  if (!/^image\/(jpeg|png|webp|gif|avif)$/.test(type)) throw new Error('URL is not an image (jpeg/png/webp/gif/avif)');
  const buf = new Uint8Array(await r.arrayBuffer());
  if (buf.length > MAX_IMG_BYTES) throw new Error('image too large (max 4MB)');
  let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
  return `data:${type};base64,${btoa(s)}`;
}

const str = (v, max) => String(v == null ? '' : v).trim().slice(0, max);
function listingFields(body, partial) {
  const f = {};
  if (!partial || body.title !== undefined) { f.title = str(body.title, 120); if (f.title.length < 2) throw new Error('title is required (2-120 chars)'); }
  if (body.description !== undefined) f.desc = str(body.description, 5000);
  if (body.price !== undefined && body.price !== null && body.price !== '') {
    const p = Number(String(body.price).replace(/[^\d.]/g, ''));
    if (!(p >= 0 && p <= 10000000)) throw new Error('price must be a number 0-10,000,000');
    f.price = p; f.priceTxt = String(p);
  }
  if (!partial || body.city !== undefined) { f.city = str(body.city, 60); if (f.city.length < 2) throw new Error('city is required (2-60 chars)'); }
  if (body.offer !== undefined) { const o = str(body.offer, 20); f.offer = OFFERS.includes(o) ? o : 'מכירה'; }
  if (body.link !== undefined) { const l = str(body.link, 400); if (l && !/^https:\/\//.test(l)) throw new Error('link must start with https://'); f.link = l; }
  if (body.business_name !== undefined) f.bizName = str(body.business_name, 60);
  if (body.hashtags !== undefined) f.hashtags = (Array.isArray(body.hashtags) ? body.hashtags : []).map(h => str(h, 30)).filter(Boolean).slice(0, 7);
  return f;
}

function publicListing(id, r, st) {
  return {
    id, url: `https://dirtysecret.online/#rent/${id}`, title: r.title, description: r.desc || '', price: r.price ?? null, city: r.city || '',
    offer: r.offer || 'מכירה', images: (r.images || []).length, created: r.t,
    stats: { views: (st && st.view) || 0, contacts: (st && st.contact) || 0, clicks: (st && st.click) || 0 }
  };
}

// ---------- REST לסוכנים ----------
async function agentApi(db, request, p, url) {
  const agent = await agentFromKey(db, request);
  if (!agent) return err('unauthorized', 'Missing or invalid agent key. Send header: Authorization: Bearer dsa_...', 401);
  const sql = db.sql, now = Date.now();
  let body = {};
  if (request.method === 'POST' || request.method === 'PATCH') { try { body = await request.json(); } catch (e) { return err('bad_json', 'Body must be JSON'); } }
  const log = (action, item) => sql.exec(`INSERT INTO agent_log (agent, t, action, item) VALUES (?, ?, ?, ?)`, agent.id, now, action, item || null);
  const mine = () => { const all = db.readRaw('website/rentals') || {}; return Object.entries(all).filter(([, r]) => r && r.agentId === agent.id); };

  if (p === '/api/v1/me') return json({ agent: { id: agent.id, name: agent.name, created: agent.created }, listings: mine().length });

  if (p === '/api/v1/listings' && request.method === 'GET') {
    const list = mine().sort((a, b) => (b[1].t || 0) - (a[1].t || 0));
    const st = statsFor(sql, list.map(([id]) => id));
    return json({ listings: list.map(([id, r]) => publicListing(id, r, st[id])) });
  }

  if (p === '/api/v1/listings' && request.method === 'POST') {
    const today = sql.exec(`SELECT COUNT(*) AS n FROM agent_log WHERE agent = ? AND action = 'create' AND t > ?`, agent.id, now - 86400e3).toArray()[0].n;
    if (today >= CREATES_PER_DAY) return err('rate_limited', `Up to ${CREATES_PER_DAY} listings per day per agent`, 429);
    let f, images;
    try {
      f = listingFields(body, false);
      const srcs = Array.isArray(body.images) ? body.images.slice(0, MAX_IMAGES) : [];
      if (!srcs.length) throw new Error('at least one image is required (images: [data URL or https URL])');
      images = [];
      for (const s of srcs) images.push(await normalizeImage(s));
    } catch (e) { return err('invalid', e.message); }
    const id = 'ag' + now.toString(36) + randHex(3);
    const rec = {
      id, shId: id, kind: 'used', offer: f.offer || 'מכירה', title: f.title, price: f.price || 0, priceTxt: f.priceTxt || '', unitTxt: '',
      city: f.city || '', owner: agent.name.slice(0, 60), uid: agent.uid, agentId: agent.id, t: now, publishAt: null, stock: null,
      img: images[0], images, bizName: f.bizName || '', video: '', link: f.link || '', desc: f.desc || '', hashtags: f.hashtags || [], dept: ''
    };
    await db.write([{ path: `website/rentals/${id}`, value: rec }], null, 'system');
    log('create', id);
    return json({ ok: true, listing: publicListing(id, db.readRaw(`website/rentals/${id}`), {}) }, 201);
  }

  const m = /^\/api\/v1\/listings\/([A-Za-z0-9_-]{3,40})(\/stats)?$/.exec(p);
  if (m) {
    const id = m[1];
    const r = db.readRaw(`website/rentals/${id}`);
    if (!r || r.agentId !== agent.id) return err('not_found', 'Listing not found (or not created by this agent)', 404);
    if (m[2] || request.method === 'GET') {
      const days = sql.exec(`SELECT day, kind, n FROM stats WHERE item = ? ORDER BY day`, id).toArray();
      return json({ listing: publicListing(id, r, statsFor(sql, [id])[id]), by_day: days });
    }
    if (request.method === 'DELETE') {
      await db.write([{ path: `website/rentals/${id}`, value: null }], null, 'system');
      log('delete', id);
      return json({ ok: true });
    }
    if (request.method === 'PATCH') {
      let f; try { f = listingFields(body, true); } catch (e) { return err('invalid', e.message); }
      const upd = { ...r, ...f };
      if (Array.isArray(body.images) && body.images.length) {
        try { upd.images = []; for (const s of body.images.slice(0, MAX_IMAGES)) upd.images.push(await normalizeImage(s)); upd.img = upd.images[0]; }
        catch (e) { return err('invalid', e.message); }
      }
      await db.write([{ path: `website/rentals/${id}`, value: upd }], null, 'system');
      log('update', id);
      return json({ ok: true, listing: publicListing(id, db.readRaw(`website/rentals/${id}`), statsFor(sql, [id])[id]) });
    }
  }
  return err('not_found', 'Unknown endpoint. See https://dirtysecret.online/llms.txt', 404);
}

// ---------- מעקב (ציבורי) ----------
async function track(db, request) {
  let b = {}; try { b = await request.json(); } catch (e) {}
  const e = String(b.e || ''), id = String(b.id || '').slice(0, 60);
  if (!/^(view|contact|click)$/.test(e) || !/^[A-Za-z0-9_-]{2,60}$/.test(id)) return new Response(null, { status: 204 });
  const d = day();
  const who = request.headers.get('cf-connecting-ip') || 'x';
  const k = await sha256Hex(`${who}|${id}|${e}|${d}`);
  if (db.sql.exec(`SELECT 1 FROM stat_seen WHERE k = ?`, k).toArray().length) return new Response(null, { status: 204 });
  db.sql.exec(`INSERT INTO stat_seen (k, day) VALUES (?, ?)`, k, d);
  if (Math.random() < 0.01) db.sql.exec(`DELETE FROM stat_seen WHERE day < ?`, day(Date.now() - 2 * 86400e3));
  bump(db.sql, id, e, 1, d);
  if (e === 'contact') {
    const auth = await db.authFromToken((request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '') || null);
    const r = db.readRaw(`website/rentals/${id}`);
    const u = auth ? db.user(auth.uid) : null;
    db.sql.exec(`INSERT INTO leads (item, owner, uid, name, t, kind) VALUES (?, ?, ?, ?, ?, 'contact')`, id, r ? r.uid || null : null, auth ? auth.uid : null, u ? (u.name || (u.provider === 'anonymous' ? 'אורח' : null)) : null, Date.now());
  }
  return new Response(null, { status: 204 });
}

// ---------- CRM (מנהל) ----------
async function crm(db, request, p, bearer) {
  const auth = await db.authFromToken(bearer);
  if (!auth || !db.isAdmin(auth)) return err('admin_only', 'admin only', 403);
  const sql = db.sql, now = Date.now();
  let body = {}; if (request.method === 'POST') { try { body = await request.json(); } catch (e) {} }
  const rentals = () => Object.entries(db.readRaw('website/rentals') || {}).filter(([, r]) => r && r.title);

  if (p === '/crm/overview') {
    const an = db.readRaw('website/analytics') || {};
    const since = day(now - 29 * 86400e3);
    const evDays = sql.exec(`SELECT day, kind, SUM(n) AS n FROM stats WHERE day >= ? GROUP BY day, kind ORDER BY day`, since).toArray();
    const top = sql.exec(`SELECT item, SUM(n) AS n FROM stats WHERE kind = 'view' AND day >= ? GROUP BY item ORDER BY n DESC LIMIT 10`, since).toArray();
    const all = rentals();
    const byId = Object.fromEntries(all);
    const users = sql.exec(`SELECT COUNT(*) AS n, SUM(provider = 'anonymous') AS guests, SUM(created > ?) AS new30 FROM users`, now - 30 * 86400e3).toArray()[0];
    return json({
      analytics: { pageviews: an.pageviews || 0, visits: an.visits || 0, daily: an.daily || {}, daily_new: an.daily_new || {}, daily_return: an.daily_return || {}, countries: an.countries || {}, events: an.events || {} },
      listings: { total: all.length, byAgents: all.filter(([, r]) => r.agentId).length, last30: all.filter(([, r]) => (r.t || 0) > now - 30 * 86400e3).length },
      users, activity: evDays,
      top: top.map(t => ({ id: t.item, views: t.n, title: byId[t.item] ? byId[t.item].title : null })),
      leads30: sql.exec(`SELECT COUNT(*) AS n FROM leads WHERE t > ?`, now - 30 * 86400e3).toArray()[0].n
    });
  }

  if (p === '/crm/listings') {
    const all = rentals().sort((a, b) => (b[1].t || 0) - (a[1].t || 0));
    const ids = all.map(([id]) => id);
    const st = statsFor(sql, ids);
    const albums = db.readRaw('website/photo_albums') || {};
    const likes = db.readRaw('website/item_likes') || {};
    const agents = Object.fromEntries(sql.exec(`SELECT id, name FROM agents`).toArray().map(a => [a.id, a.name]));
    return json({
      listings: all.map(([id, r]) => {
        const key = r.shId || ('rent_' + id);
        const viewers = db.readRaw(`website/ad_viewers/${r.uid}/${String(r.shId || id).replace(/[.#$\[\]\/]/g, '_')}`) || {};
        return {
          id, title: r.title, owner: r.owner || '', uid: r.uid || '', agent: r.agentId ? (agents[r.agentId] || r.agentId) : null, agentId: r.agentId || null,
          price: r.price ?? null, city: r.city || '', offer: r.offer || '', t: r.t || 0, img: r.img && !String(r.img).startsWith('data:') ? r.img : null,
          views: Math.max((albums[key] && albums[key].views) || 0, (st[id] && st[id].view) || 0), contacts: (st[id] && st[id].contact) || 0,
          clicks: (st[id] && st[id].click) || 0, likes: Number(likes[id] || likes[key] || 0), viewers: Object.keys(viewers).length
        };
      })
    });
  }

  if (p === '/crm/leads') {
    const rows = sql.exec(`SELECT item, owner, uid, name, t, kind FROM leads ORDER BY t DESC LIMIT 300`).toArray();
    const all = Object.fromEntries(rentals());
    // מי צפה במודעות (משתמשים מחוברים) — מתוך ad_viewers
    const viewers = [];
    const av = db.readRaw('website/ad_viewers') || {};
    for (const [owner, items] of Object.entries(av)) for (const [item, vs] of Object.entries(items || {})) for (const [uid, v] of Object.entries(vs || {})) {
      viewers.push({ item, owner, uid, name: v.name || '', title: v.title || (all[item] && all[item].title) || '', t: v.at || 0 });
    }
    viewers.sort((a, b) => b.t - a.t);
    return json({ contacts: rows.map(r => ({ ...r, title: all[r.item] ? all[r.item].title : null })), viewers: viewers.slice(0, 300) });
  }

  if (p === '/crm/agents') {
    const list = sql.exec(`SELECT id, name, key_hint, created, active, last_used, note FROM agents ORDER BY created DESC`).toArray();
    const all = rentals();
    const st = statsFor(sql, all.filter(([, r]) => r.agentId).map(([id]) => id));
    return json({
      agents: list.map(a => {
        const mineL = all.filter(([, r]) => r.agentId === a.id);
        const sum = k => mineL.reduce((s, [id]) => s + ((st[id] && st[id][k]) || 0), 0);
        const created30 = sql.exec(`SELECT COUNT(*) AS n FROM agent_log WHERE agent = ? AND action = 'create' AND t > ?`, a.id, now - 30 * 86400e3).toArray()[0].n;
        return { ...a, active: !!a.active, listings: mineL.length, created30, views: sum('view'), contacts: sum('contact'), clicks: sum('click') };
      })
    });
  }

  if (p === '/crm/agents/create' && request.method === 'POST') {
    const name = str(body.name, 60);
    if (name.length < 2) return err('invalid', 'צריך שם לסוכן');
    const key = 'dsa_' + randHex(20);
    const id = 'a' + randHex(6);
    const uid = newUid();
    sql.exec(`INSERT INTO users (uid, provider, name, verified, created, last) VALUES (?, 'agent', ?, 0, ?, ?)`, uid, name, now, now);
    sql.exec(`INSERT INTO agents (id, name, key_hash, key_hint, uid, created, note) VALUES (?, ?, ?, ?, ?, ?, ?)`, id, name, await sha256Hex(key), key.slice(-4), uid, now, str(body.note, 200) || null);
    await db.write([{ path: `website/users/${uid}/profile`, value: { name, nickname: name, agent: true } }], null, 'system');
    return json({ ok: true, agent: { id, name }, key }); // המפתח מוצג פעם אחת בלבד
  }

  if (p === '/crm/agents/revoke' && request.method === 'POST') {
    sql.exec(`UPDATE agents SET active = ? WHERE id = ?`, body.active ? 1 : 0, str(body.id, 20));
    return json({ ok: true });
  }

  return err('not_found', 'not found', 404);
}

export async function handleAgents(db, request, p, bearer) {
  const url = new URL(request.url);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS', 'access-control-max-age': '86400' } });
  if (p === '/t' && request.method === 'POST') return track(db, request);
  if (p.startsWith('/api/v1/')) return agentApi(db, request, p, url);
  if (p.startsWith('/crm/')) return crm(db, request, p, bearer);
  return err('not_found', 'not found', 404);
}
