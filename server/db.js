// מסד הנתונים של האתר — Durable Object אחד שמחליף את Firebase Realtime Database + Firebase Auth.
// הנתונים נשמרים ב-SQLite של ה-Durable Object כעלים (נתיב → ערך JSON),
// גולשים מקבלים עדכונים בזמן אמת דרך WebSocket (עם Hibernation כדי לא לשלם על חיבורים פתוחים),
// וכל קריאה/כתיבה עוברת את אותם חוקי אבטחה של database.rules.json.
import { DurableObject } from 'cloudflare:workers';
import RULES_JSON from '../database.rules.json';
import { compileRules, canRead, canWrite } from './rules.js';
import { splitPath, joinPath, ancestors, isAncestorOrSelf, normalize, getIn, setIn, flatten, build, exportVal, deepEqual, checkKey } from './tree.js';
import { extractMedia } from './media.js';
import { initVerifyTables, handleVerify } from './verify.js';
import { initAgentTables, handleAgents } from './agents.js';
import { handleAccount } from './account.js';
import { handleDeskFiles } from './desk-files.js';
import { AuthError, ID_TOKEN_TTL, newUid, signJwt, verifyJwt, hashPassword, checkPassword, newRefreshToken, newSecret, verifyGoogleIdToken, validEmail } from './auth.js';

const RULES = compileRules(RULES_JSON);
const WS_CHUNK = 512 * 1024; // הודעות גדולות נשלחות בחלקים

// מפתחות קבצים ב-R2 שמופיעים בערך (גם בצורה מקודדת %2Fmedia%2F בתוך תוכן עמודים)
const MEDIA_KEY_RE = /media(?:\/|%2F)([0-9a-f]{64}\.[a-z0-9]{2,5})/g;
function mediaKeys(v, out = new Set()) {
  if (typeof v === 'string') { if (v.includes('media')) for (const m of v.matchAll(MEDIA_KEY_RE)) out.add(m[1]); }
  else if (v && typeof v === 'object') for (const x of Object.values(v)) mediaKeys(x, out);
  return out;
}

class DbError extends Error { constructor(code, msg) { super(msg || code); this.code = code; } }

const json = (obj, status = 200, headers = {}) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });

export class SiteDB extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS nodes (path TEXT PRIMARY KEY, v TEXT NOT NULL) WITHOUT ROWID`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS subs (sock TEXT NOT NULL, sid INTEGER NOT NULL, path TEXT NOT NULL, PRIMARY KEY (sock, sid))`);
    this.sql.exec(`CREATE INDEX IF NOT EXISTS subs_path ON subs(path)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS ondc (sock TEXT NOT NULL, path TEXT NOT NULL, kind TEXT NOT NULL, v TEXT, PRIMARY KEY (sock, path))`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS users (uid TEXT PRIMARY KEY, email TEXT UNIQUE, pw TEXT, provider TEXT NOT NULL, name TEXT, photo TEXT, verified INTEGER NOT NULL DEFAULT 0, google_sub TEXT UNIQUE, created INTEGER NOT NULL, last INTEGER NOT NULL, disabled INTEGER NOT NULL DEFAULT 0)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS refresh (token TEXT PRIMARY KEY, uid TEXT NOT NULL, created INTEGER NOT NULL)`);
    this.sql.exec(`CREATE INDEX IF NOT EXISTS refresh_uid ON refresh(uid)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)`);
    initVerifyTables(this.sql);
    initAgentTables(this.sql);
    let s = this.sql.exec(`SELECT v FROM meta WHERE k = 'jwt_secret'`).toArray()[0];
    if (!s) { const v = newSecret(); this.sql.exec(`INSERT INTO meta (k, v) VALUES ('jwt_secret', ?)`, v); s = { v }; }
    this.secret = s.v;
    this.loginTries = new Map();
    // חיבורים שננטשו בזמן שה-DO ישן: מנקים מינויים של sockets שכבר לא קיימים
    ctx.blockConcurrencyWhile(async () => {
      const live = new Set(this.ctx.getWebSockets().map(ws => (ws.deserializeAttachment() || {}).sock));
      for (const r of this.sql.exec(`SELECT DISTINCT sock FROM subs UNION SELECT DISTINCT sock FROM ondc`).toArray()) {
        if (!live.has(r.sock)) await this.socketGone(r.sock);
      }
    });
  }

  // ---------- קריאה ----------
  readRaw(path) {
    const rows = path
      ? this.sql.exec(`SELECT path, v FROM nodes WHERE path = ? OR (path >= ? AND path < ?) ORDER BY path`, path, path + '/', path + '0').toArray()
      : this.sql.exec(`SELECT path, v FROM nodes ORDER BY path`).toArray();
    return build(path, rows.map(r => [r.path, r.v]));
  }
  dataGetter() {
    const cache = new Map();
    return p => {
      if (cache.has(p)) return cache.get(p);
      const v = this.readRaw(p); cache.set(p, v); return v;
    };
  }

  // ---------- כתיבה ----------
  // writes: [{path, value}] (value כבר מנורמל). מחזיר רשימת נתיבים ששונו.
  // mode: 'rules' = בדיקת חוקים רגילה, 'admin-import' = ייבוא (רק בדיקת הרשאת כתיבה בשורש website), 'system' = ללא בדיקה
  commit(writes, auth, mode = 'rules', cas = null) {
    const now = Date.now();
    const data = this.dataGetter();
    // פתרון ערכי שרת (timestamp, increment)
    const resolveSv = (path, v) => {
      if (v === null || typeof v !== 'object') return v;
      if (v['.sv'] !== undefined) {
        const sv = v['.sv'];
        if (sv === 'timestamp') return now;
        if (sv && typeof sv === 'object' && typeof sv.increment === 'number') {
          const cur = data(path);
          return (typeof cur === 'number' ? cur : 0) + sv.increment;
        }
        throw new DbError('INVALID', 'bad server value');
      }
      const out = {};
      for (const [k, x] of Object.entries(v)) { const r = resolveSv(joinPath(path, k), x); if (r !== null && r !== undefined) out[k] = r; }
      return Object.keys(out).length ? out : null;
    };
    writes = writes.map(w => ({ path: w.path, value: resolveSv(w.path, w.value) }));

    if (cas) {
      const cur = data(cas.path);
      if (!deepEqual(cur, cas.expect)) return { conflict: true, current: cur };
    }

    // newData = הנתונים אחרי כל הכתיבות
    const ndCache = new Map();
    const newData = p => {
      if (ndCache.has(p)) return ndCache.get(p);
      let v = data(p);
      for (const w of writes) {
        if (isAncestorOrSelf(w.path, p)) v = getIn(w.value, p.slice(w.path.length).replace(/^\//, ''));
        else if (isAncestorOrSelf(p, w.path)) v = setIn(v, w.path.slice(p.length).replace(/^\//, ''), w.value);
      }
      ndCache.set(p, v);
      return v;
    };

    if (mode === 'rules') {
      for (const w of writes) {
        const r = canWrite(RULES, w.path, { auth, now, data, newData });
        if (!r.ok) throw new DbError('PERMISSION_DENIED', `${r.why} denied at /${r.at}`);
      }
    } else if (mode === 'admin-import') {
      if (!this.isAdmin(auth, now)) throw new DbError('PERMISSION_DENIED', 'admin only');
    }

    // שמירה בפועל — טרנזקציה אחת
    this.ctx.storage.transactionSync(() => {
      for (const w of writes) {
        const p = w.path;
        if (p) {
          this.sql.exec(`DELETE FROM nodes WHERE path = ? OR (path >= ? AND path < ?)`, p, p + '/', p + '0');
          for (const a of ancestors(p)) if (a) this.sql.exec(`DELETE FROM nodes WHERE path = ?`, a); // אב שהיה ערך פשוט
        } else {
          this.sql.exec(`DELETE FROM nodes`);
        }
        for (const [lp, lv] of flatten(p, w.value)) {
          if (!lp) throw new DbError('INVALID', 'root must be an object');
          this.sql.exec(`INSERT OR REPLACE INTO nodes (path, v) VALUES (?, ?)`, lp, JSON.stringify(lv));
        }
      }
    });
    return { changed: writes.map(w => w.path) };
  }

  isAdmin(auth, now = Date.now()) {
    // מנהל = מי שחוק ה-.write של website מאשר לו (כמו ב-Firebase)
    const node = RULES.kids && RULES.kids.website;
    if (!node || !node.write || !auth) return false;
    const r = canWrite({ ...RULES, kids: { website: { ...node, validate: null, kids: {}, wild: null } } }, 'website', { auth, now, data: () => null, newData: () => ({ x: 1 }) });
    return r.ok;
  }

  // כתיבה מלאה: הוצאת מדיה ל-R2 → חוקים → שמירה → עדכון מאזינים
  async write(writes, auth, mode = 'rules', cas = null) {
    const prepared = [];
    for (const w of writes) {
      const parts = splitPath(w.path); parts.forEach(checkKey);
      const value = normalize(await extractMedia(w.value, this.env.MEDIA));
      prepared.push({ path: parts.join('/'), value });
    }
    // קבצי מדיה שהיו בנתונים שנדרסים/נמחקים — אחרי השמירה בודקים אם עוד משתמשים בהם, ואם לא מוחקים מ-R2
    const oldMedia = new Set();
    for (const w of prepared) for (const k of mediaKeys(this.readRaw(w.path))) oldMedia.add(k);
    const res = this.commit(prepared, auth, mode, cas);
    if (res.conflict) return res;
    this.notify(res.changed);
    if (oldMedia.size && this.env.MEDIA) this.ctx.waitUntil(this.gcMedia([...oldMedia]));
    return res;
  }

  // מוחק מ-R2 קבצים שכבר לא מופיעים בשום מקום במסד (אותה תמונה יכולה להיות בכמה מודעות — אז בודקים קודם)
  async gcMedia(keys) {
    for (const k of keys) {
      const used = this.sql.exec(`SELECT 1 FROM nodes WHERE instr(v, ?) > 0 LIMIT 1`, k).toArray().length;
      if (!used) { try { await this.env.MEDIA.delete(k); } catch (e) {} }
    }
  }

  // ---------- זמן אמת ----------
  sockets() {
    const m = new Map();
    for (const ws of this.ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (a) m.set(a.sock, { ws, a }); }
    return m;
  }
  notify(changed) {
    if (!changed.length) return;
    const hits = new Map(); // sock → Map(sid → path)
    const add = r => { if (!hits.has(r.sock)) hits.set(r.sock, new Map()); hits.get(r.sock).set(r.sid, r.path); };
    for (const p of changed) {
      const anc = [...ancestors(p), p];
      const q = `SELECT sock, sid, path FROM subs WHERE path IN (${anc.map(() => '?').join(',')})` + (p ? ` OR (path >= ? AND path < ?)` : ` OR 1`);
      const args = p ? [...anc, p + '/', p + '0'] : anc;
      for (const r of this.sql.exec(q, ...args).toArray()) add(r);
    }
    if (!hits.size) return;
    const socks = this.sockets();
    const valCache = new Map();
    for (const [sock, subs] of hits) {
      const s = socks.get(sock);
      if (!s) continue;
      for (const [sid, path] of subs) {
        if (!valCache.has(path)) valCache.set(path, exportVal(this.readRaw(path)));
        this.send(s.ws, { ev: 'val', sid, val: valCache.get(path) });
      }
    }
  }
  send(ws, msg) {
    const s = JSON.stringify(msg);
    try {
      if (s.length <= WS_CHUNK) { ws.send(s); return; }
      const cid = Math.random().toString(36).slice(2);
      const n = Math.ceil(s.length / WS_CHUNK);
      for (let i = 0; i < n; i++) ws.send(JSON.stringify({ ev: 'chunk', cid, i, n, d: s.slice(i * WS_CHUNK, (i + 1) * WS_CHUNK) }));
    } catch (e) {}
  }

  async authFromToken(token) {
    if (!token) return null;
    const c = await verifyJwt(token, this.secret);
    if (!c) return null;
    const u = this.sql.exec(`SELECT disabled FROM users WHERE uid = ?`, c.uid).toArray()[0];
    if (!u || u.disabled) return null;
    return { uid: c.uid, provider: c.firebase && c.firebase.sign_in_provider, token: c };
  }

  // ---------- פקודות (משותף ל-WebSocket ול-HTTP) ----------
  async op(msg, auth, sock) {
    const now = Date.now();
    const path = splitPath(msg.path).join('/');
    switch (msg.op) {
      case 'get': {
        if (!canRead(RULES, path, { auth, now, data: this.dataGetter() })) throw new DbError('PERMISSION_DENIED', 'read denied at /' + path);
        return { val: exportVal(this.readRaw(path)) };
      }
      case 'set': return this.write([{ path, value: msg.value }], auth);
      case 'update': {
        const vals = msg.values || {};
        const writes = Object.entries(vals).map(([k, v]) => ({ path: joinPath(path, splitPath(k).join('/')), value: v }));
        if (!writes.length) return {};
        return this.write(writes, auth);
      }
      case 'cas': { // טרנזקציה: כותבים רק אם הערך הנוכחי לא השתנה
        const expect = normalize(msg.expect === undefined ? null : msg.expect);
        const r = await this.write([{ path, value: msg.value }], auth, 'rules', { path, expect });
        if (r.conflict) return { conflict: true, val: exportVal(r.current) };
        return { val: exportVal(this.readRaw(path)) };
      }
      case 'sub': {
        if (!sock) throw new DbError('INVALID', 'sub needs websocket');
        if (!canRead(RULES, path, { auth, now, data: this.dataGetter() })) throw new DbError('PERMISSION_DENIED', 'read denied at /' + path);
        this.sql.exec(`INSERT OR REPLACE INTO subs (sock, sid, path) VALUES (?, ?, ?)`, sock, msg.sid, path);
        return { val: exportVal(this.readRaw(path)) };
      }
      case 'unsub': {
        if (sock) this.sql.exec(`DELETE FROM subs WHERE sock = ? AND sid = ?`, sock, msg.sid);
        return {};
      }
      case 'ondc': { // onDisconnect: נרשם עכשיו (כולל בדיקת חוקים), מתבצע כשהחיבור נסגר
        if (!sock) throw new DbError('INVALID', 'onDisconnect needs websocket');
        if (msg.kind === 'cancel') { this.sql.exec(`DELETE FROM ondc WHERE sock = ? AND (path = ? OR (path >= ? AND path < ?))`, sock, path, path + '/', path + '0'); return {}; }
        const value = normalize(msg.value === undefined ? null : msg.value);
        this.sql.exec(`INSERT OR REPLACE INTO ondc (sock, path, kind, v) VALUES (?, ?, ?, ?)`, sock, path, msg.kind === 'update' ? 'update' : 'set', JSON.stringify({ value, auth }));
        return {};
      }
    }
    throw new DbError('INVALID', 'unknown op');
  }

  async socketGone(sock) {
    const ops = this.sql.exec(`SELECT path, kind, v FROM ondc WHERE sock = ?`, sock).toArray();
    this.sql.exec(`DELETE FROM subs WHERE sock = ?`, sock);
    this.sql.exec(`DELETE FROM ondc WHERE sock = ?`, sock);
    for (const o of ops) {
      try {
        const { value, auth } = JSON.parse(o.v);
        if (o.kind === 'update') await this.op({ op: 'update', path: o.path, values: value || {} }, auth);
        else await this.write([{ path: o.path, value }], auth);
      } catch (e) {}
    }
  }

  // ---------- WebSocket ----------
  async webSocketMessage(ws, raw) {
    let msg;
    try { msg = JSON.parse(typeof raw === 'string' ? raw : new TextDecoder().decode(raw)); } catch (e) { return; }
    const a = ws.deserializeAttachment() || {};
    if (msg.op === 'auth') {
      const auth = await this.authFromToken(msg.token);
      // החלפת משתמש: המינויים הקיימים נבדקים מחדש מול ההרשאות של המשתמש החדש
      ws.serializeAttachment({ sock: a.sock, auth });
      const subs = this.sql.exec(`SELECT sid, path FROM subs WHERE sock = ?`, a.sock).toArray();
      const data = this.dataGetter();
      for (const s of subs) {
        if (!canRead(RULES, s.path, { auth, now: Date.now(), data })) {
          this.sql.exec(`DELETE FROM subs WHERE sock = ? AND sid = ?`, a.sock, s.sid);
          this.send(ws, { ev: 'cancel', sid: s.sid, code: 'PERMISSION_DENIED' });
        }
      }
      this.send(ws, { id: msg.id, ok: true, uid: auth ? auth.uid : null });
      return;
    }
    if (msg.op === 'ping') { this.send(ws, { id: msg.id, ok: true }); return; }
    try {
      const res = await this.op(msg, a.auth || null, a.sock);
      this.send(ws, { id: msg.id, ok: true, ...res });
    } catch (e) {
      this.send(ws, { id: msg.id, ok: false, code: e.code || 'ERROR', msg: String(e.message || e) });
    }
  }
  async webSocketClose(ws) { const a = ws.deserializeAttachment() || {}; if (a.sock) await this.socketGone(a.sock); try { ws.close(); } catch (e) {} }
  async webSocketError(ws) { const a = ws.deserializeAttachment() || {}; if (a.sock) await this.socketGone(a.sock); }

  // ---------- Auth ----------
  async issue(u, extra = {}) {
    const now = Math.floor(Date.now() / 1000);
    const provider = u.provider;
    const claims = {
      iss: 'site-db', aud: 'site', uid: u.uid, sub: u.uid, user_id: u.uid, iat: now, exp: now + ID_TOKEN_TTL, auth_time: now,
      ...(u.email ? { email: u.email, email_verified: !!u.verified } : {}),
      ...(u.name ? { name: u.name } : {}), ...(u.photo ? { picture: u.photo } : {}),
      firebase: { sign_in_provider: provider, identities: {} }
    };
    const idToken = await signJwt(claims, this.secret);
    let refreshToken = extra.refreshToken;
    if (!refreshToken) {
      refreshToken = newRefreshToken();
      this.sql.exec(`INSERT INTO refresh (token, uid, created) VALUES (?, ?, ?)`, refreshToken, u.uid, Date.now());
    }
    return { idToken, refreshToken, expiresIn: ID_TOKEN_TTL, user: this.publicUser(u) };
  }
  publicUser(u) {
    return { uid: u.uid, email: u.email || null, emailVerified: !!u.verified, displayName: u.name || null, photoURL: u.photo || null, isAnonymous: u.provider === 'anonymous', providerId: u.provider, createdAt: u.created, lastLoginAt: u.last };
  }
  user(uid) { return this.sql.exec(`SELECT * FROM users WHERE uid = ?`, uid).toArray()[0] || null; }
  touch(uid) { this.sql.exec(`UPDATE users SET last = ? WHERE uid = ?`, Date.now(), uid); return this.user(uid); }
  rate(key, max, winMs) {
    const now = Date.now(); const arr = (this.loginTries.get(key) || []).filter(t => now - t < winMs);
    arr.push(now); this.loginTries.set(key, arr);
    if (this.loginTries.size > 5000) this.loginTries.clear();
    if (arr.length > max) throw new AuthError('auth/too-many-requests', 429);
  }

  async authOp(name, body, bearer, ip) {
    const cur = bearer ? await this.authFromToken(bearer) : null;
    const now = Date.now();
    switch (name) {
      case 'anon': {
        this.rate('anon:' + ip, 30, 3600e3);
        const uid = newUid();
        this.sql.exec(`INSERT INTO users (uid, provider, created, last) VALUES (?, 'anonymous', ?, ?)`, uid, now, now);
        return this.issue(this.user(uid));
      }
      case 'signup': { // גם שדרוג משתמש אנונימי (linkWithCredential) — אותו uid
        const email = String(body.email || '').trim().toLowerCase(), pw = String(body.password || '');
        if (!validEmail(email)) throw new AuthError('auth/invalid-email');
        if (pw.length < 6) throw new AuthError('auth/weak-password');
        if (pw.length > 200) throw new AuthError('auth/invalid-credential');
        this.rate('signup:' + ip, 20, 3600e3);
        if (this.sql.exec(`SELECT 1 FROM users WHERE email = ?`, email).toArray().length) throw new AuthError('auth/email-already-in-use');
        const hash = await hashPassword(pw);
        if (body.link) {
          if (!cur) throw new AuthError('auth/requires-recent-login', 401);
          const u = this.user(cur.uid);
          if (!u || u.provider !== 'anonymous') throw new AuthError('auth/provider-already-linked');
          this.sql.exec(`UPDATE users SET email = ?, pw = ?, provider = 'password', last = ? WHERE uid = ?`, email, hash, now, u.uid);
          return this.issue(this.user(u.uid));
        }
        const uid = newUid();
        this.sql.exec(`INSERT INTO users (uid, email, pw, provider, name, created, last) VALUES (?, ?, ?, 'password', ?, ?, ?)`, uid, email, hash, body.displayName ? String(body.displayName).slice(0, 100) : null, now, now);
        return this.issue(this.user(uid));
      }
      case 'login': {
        const email = String(body.email || '').trim().toLowerCase(), pw = String(body.password || '');
        if (!validEmail(email)) throw new AuthError('auth/invalid-email');
        this.rate('login:' + email, 10, 15 * 60e3);
        this.rate('loginip:' + ip, 60, 15 * 60e3);
        const u = this.sql.exec(`SELECT * FROM users WHERE email = ?`, email).toArray()[0];
        if (!u || !u.pw || !(await checkPassword(pw, u.pw))) throw new AuthError('auth/invalid-credential');
        if (u.disabled) throw new AuthError('auth/user-disabled');
        return this.issue(this.touch(u.uid));
      }
      case 'google': {
        const g = await verifyGoogleIdToken(body.idToken, this.env.GOOGLE_CLIENT_ID);
        const email = g.email ? String(g.email).toLowerCase() : null;
        let u = this.sql.exec(`SELECT * FROM users WHERE google_sub = ?`, g.sub).toArray()[0];
        if (!u && email && g.email_verified) {
          u = this.sql.exec(`SELECT * FROM users WHERE email = ?`, email).toArray()[0];
          if (u) this.sql.exec(`UPDATE users SET google_sub = ?, verified = 1, provider = 'google.com' WHERE uid = ?`, g.sub, u.uid);
        }
        if (!u) {
          const uid = newUid();
          this.sql.exec(`INSERT INTO users (uid, email, provider, name, photo, verified, google_sub, created, last) VALUES (?, ?, 'google.com', ?, ?, ?, ?, ?, ?)`,
            uid, email, g.name || null, g.picture || null, g.email_verified ? 1 : 0, g.sub, now, now);
          u = this.user(uid);
          return { ...(await this.issue(u)), isNewUser: true };
        }
        if (u.disabled) throw new AuthError('auth/user-disabled');
        this.sql.exec(`UPDATE users SET provider = 'google.com', verified = ?, name = COALESCE(name, ?), photo = COALESCE(photo, ?) WHERE uid = ?`, g.email_verified ? 1 : u.verified, g.name || null, g.picture || null, u.uid);
        return this.issue(this.touch(u.uid));
      }
      case 'refresh': {
        const r = this.sql.exec(`SELECT uid FROM refresh WHERE token = ?`, String(body.refreshToken || '')).toArray()[0];
        if (!r) throw new AuthError('auth/user-token-expired', 401);
        const u = this.user(r.uid);
        if (!u || u.disabled) throw new AuthError('auth/user-disabled', 401);
        return this.issue(u, { refreshToken: body.refreshToken });
      }
      case 'profile': {
        if (!cur) throw new AuthError('auth/requires-recent-login', 401);
        const sets = [], args = [];
        if ('displayName' in body) { sets.push('name = ?'); args.push(body.displayName ? String(body.displayName).slice(0, 100) : null); }
        if ('photoURL' in body) { sets.push('photo = ?'); args.push(body.photoURL ? String(body.photoURL).slice(0, 2000) : null); }
        if (sets.length) this.sql.exec(`UPDATE users SET ${sets.join(', ')} WHERE uid = ?`, ...args, cur.uid);
        return this.issue(this.user(cur.uid), { refreshToken: body.refreshToken || undefined });
      }
      case 'me': {
        if (!cur) throw new AuthError('auth/user-token-expired', 401);
        return { user: this.publicUser(this.user(cur.uid)) };
      }
      case 'signout': {
        if (body.refreshToken) this.sql.exec(`DELETE FROM refresh WHERE token = ?`, String(body.refreshToken));
        return {};
      }
      case 'delete': {
        if (!cur) throw new AuthError('auth/requires-recent-login', 401);
        this.sql.exec(`DELETE FROM refresh WHERE uid = ?`, cur.uid);
        this.sql.exec(`DELETE FROM users WHERE uid = ?`, cur.uid);
        return {};
      }
      case 'verify': { // לשימוש פנימי של ה-API (צ'אט, קבלות)
        if (!cur) return { user: null };
        return { user: this.publicUser(this.user(cur.uid)) };
      }
    }
    throw new AuthError('auth/operation-not-allowed', 404);
  }

  // ---------- HTTP ----------
  async fetch(request) {
    const url = new URL(request.url);
    const p = url.pathname;
    const bearer = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '') || null;
    const ip = request.headers.get('cf-connecting-ip') || '';

    if (p === '/db/ws') {
      if (request.headers.get('upgrade') !== 'websocket') return new Response('expected websocket', { status: 426 });
      const pair = new WebSocketPair();
      const auth = await this.authFromToken(url.searchParams.get('token'));
      this.ctx.acceptWebSocket(pair[1]);
      pair[1].serializeAttachment({ sock: crypto.randomUUID(), auth });
      return new Response(null, { status: 101, webSocket: pair[0] });
    }

    if (p === '/db/rpc' && request.method === 'POST') { // לכתיבות גדולות (מעל גודל הודעת WebSocket)
      const auth = await this.authFromToken(bearer);
      let msg; try { msg = await request.json(); } catch (e) { return json({ ok: false, code: 'INVALID' }, 400); }
      if (msg.op === 'sub' || msg.op === 'ondc') return json({ ok: false, code: 'INVALID' }, 400);
      try { return json({ ok: true, ...(await this.op(msg, auth, null)) }); }
      catch (e) { return json({ ok: false, code: e.code || 'ERROR', msg: String(e.message || e) }, e.code === 'PERMISSION_DENIED' ? 403 : 400); }
    }

    if (p === '/db/import' && request.method === 'POST') { // ייבוא מ-Firebase — מנהל בלבד, בלי ולידציה
      const auth = await this.authFromToken(bearer);
      let body; try { body = await request.json(); } catch (e) { return json({ ok: false, code: 'INVALID' }, 400); }
      try {
        const path = splitPath(body.path).join('/');
        if (!path.startsWith('website')) throw new DbError('PERMISSION_DENIED', 'import only under website');
        await this.write([{ path, value: body.value }], auth, 'admin-import');
        return json({ ok: true });
      } catch (e) { return json({ ok: false, code: e.code || 'ERROR', msg: String(e.message || e) }, 400); }
    }

    if (p.startsWith('/db/') && p.endsWith('.json') && request.method === 'GET') { // REST קריאה בלבד, כמו ב-Firebase
      const auth = await this.authFromToken(bearer || url.searchParams.get('auth'));
      const path = splitPath(decodeURIComponent(p.slice(4, -5))).join('/');
      try { return json((await this.op({ op: 'get', path }, auth, null)).val); }
      catch (e) { return json({ error: 'Permission denied' }, 401); }
    }

    if (p === '/t' || p.startsWith('/api/v1/') || p.startsWith('/crm/')) { // סוכני AI, CRM ומעקב (server/agents.js)
      try { return await handleAgents(this, request, p, bearer); }
      catch (e) { return json({ error: { code: 'internal', message: String(e.message || e) } }, 500); }
    }

    if (p.startsWith('/account/')) { // הגדרות חשבון: שינוי שם, סיסמה, הורדת מידע, מחיקה (server/account.js)
      try { return await handleAccount(this, request, p, bearer); }
      catch (e) { return json({ error: { code: e.code || 'account/internal', message: String(e.message || e) } }, e.status || 500); }
    }

    if (p.startsWith('/desk-files/')) { // הנכסים הפרטיים של המנהל (server/desk-files.js)
      try { return await handleDeskFiles(this, request, p, bearer); }
      catch (e) { return json({ error: { code: 'desk/internal', message: String(e.message || e) } }, 500); }
    }

    if (p.startsWith('/verify/')) {
      try { return await handleVerify(this, request, p, bearer); }
      catch (e) { return json({ error: { code: 'verify/internal-error', message: String(e.message || e) } }, 500); }
    }

    if (p.startsWith('/auth/') && request.method === 'POST') {
      const name = p.slice(6);
      let body = {}; try { body = await request.json(); } catch (e) {}
      try { return json(await this.authOp(name, body || {}, bearer, ip)); }
      catch (e) {
        if (e instanceof AuthError) return json({ error: { code: e.code } }, e.status);
        return json({ error: { code: 'auth/internal-error', message: String(e.message || e) } }, 500);
      }
    }

    return new Response('not found', { status: 404 });
  }
}
