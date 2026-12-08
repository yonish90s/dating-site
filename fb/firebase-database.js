// שכבת תאימות: מחליפה את firebase-database.js מול מסד הנתונים של האתר ב-Cloudflare (/db/ws).
// אותן פונקציות (ref, get, set, update, push, onValue, runTransaction, onDisconnect, increment...)
// עם אותה התנהגות, כדי שהקוד של האתר יעבוד בלי שינויים.
import { currentToken, tokenNow, subscribe } from './core.js';

const MAX_WS = 700 * 1024; // כתיבות גדולות יותר עוברות ב-HTTP
const split = p => String(p || '').split('/').filter(Boolean);

// ---------- חיבור ----------
let ws = null, open = false, nextId = 1, backoff = 500;
const pending = new Map();     // id → {msg, resolve, reject}
const queue = [];              // הודעות שמחכות לחיבור
const chunks = new Map();
const subs = new Map();        // path → { sid, cbs: Set, val, has }
const sidPath = new Map();
let nextSid = 1;
const ondc = new Map();        // path → {kind, value}

function connect() {
  const t = tokenNow();
  ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/db/ws' + (t ? '?token=' + encodeURIComponent(t) : ''));
  ws.onopen = () => {
    open = true; backoff = 500;
    // אחרי התחברות מחדש: מינויים ו-onDisconnect נרשמים שוב
    for (const [path, s] of subs) rawSend({ op: 'sub', sid: s.sid, path }, true);
    for (const [path, o] of ondc) rawSend({ op: 'ondc', path, kind: o.kind, value: o.value }, true);
    queue.splice(0).forEach(m => ws.send(JSON.stringify(m)));
  };
  ws.onmessage = e => { try { handle(JSON.parse(e.data)); } catch (x) { console.error(x); } };
  ws.onclose = () => {
    open = false;
    // בקשות שנשלחו ולא נענו — נשלחות שוב אחרי החיבור הבא
    for (const p of pending.values()) if (!p.queued) { queue.push(p.msg); p.queued = true; }
    setTimeout(connect, backoff); backoff = Math.min(backoff * 2, 15000);
  };
  ws.onerror = () => {};
}
function handle(m) {
  if (m.ev === 'chunk') {
    const c = chunks.get(m.cid) || { n: m.n, got: 0, parts: [] };
    if (c.parts[m.i] === undefined) { c.parts[m.i] = m.d; c.got++; }
    chunks.set(m.cid, c);
    if (c.got === c.n) { chunks.delete(m.cid); handle(JSON.parse(c.parts.join(''))); }
    return;
  }
  if (m.id) {
    const p = pending.get(m.id); if (!p) return;
    pending.delete(m.id);
    m.ok ? p.resolve(m) : p.reject(dbError(m.code, m.msg));
    return;
  }
  if (m.ev === 'val') { const path = sidPath.get(m.sid); if (path) deliver(path, m.val); return; }
  if (m.ev === 'cancel') { const path = sidPath.get(m.sid); if (path) cancelPath(path, dbError(m.code)); }
}
function dbError(code, msg) {
  const e = new Error(code === 'PERMISSION_DENIED' ? 'PERMISSION_DENIED: Permission denied' : (msg || code || 'error'));
  e.code = code || 'ERROR'; return e;
}
function rawSend(msg, internal) {
  const id = nextId++;
  const full = { ...msg, id };
  const p = new Promise((resolve, reject) => pending.set(id, { msg: full, resolve, reject, queued: !open }));
  if (open) ws.send(JSON.stringify(full)); else queue.push(full);
  if (internal) p.then(r => { if (msg.op === 'sub' && r.val !== undefined) deliver(msg.path, r.val); }, err => { if (msg.op === 'sub') cancelPath(msg.path, err); });
  return p;
}
async function call(msg) {
  const body = JSON.stringify(msg);
  if (body.length > MAX_WS && msg.op !== 'sub' && msg.op !== 'ondc') {
    const t = await currentToken();
    const r = await fetch('/db/rpc', { method: 'POST', headers: { 'content-type': 'application/json', ...(t ? { authorization: 'Bearer ' + t } : {}) }, body });
    const j = await r.json().catch(() => ({ ok: false, code: 'NETWORK' }));
    if (!j.ok) throw dbError(j.code, j.msg);
    return j;
  }
  return rawSend(msg);
}
// שינוי משתמש / רענון טוקן → מעדכנים את החיבור
let lastTok = tokenNow();
subscribe({ token(t) { if (t === lastTok) return; lastTok = t; if (open) rawSend({ op: 'auth', token: t }).catch(() => {}); } });
connect();

// ---------- Snapshot ----------
const isInt = k => /^-?(0|[1-9][0-9]{0,8})$/.test(k);
const keyCmp = (a, b) => { const ai = isInt(a), bi = isInt(b); if (ai && bi) return a - b; if (ai) return -1; if (bi) return 1; return a < b ? -1 : a > b ? 1 : 0; };
const clone = v => (v === null || typeof v !== 'object' ? v : JSON.parse(JSON.stringify(v)));
function childVal(v, rel) {
  for (const k of split(rel)) { if (v === null || typeof v !== 'object') return null; v = v[k]; if (v === undefined) return null; }
  return v === undefined ? null : v;
}
export class DataSnapshot {
  constructor(ref, v) { this.ref = ref; this._v = v === undefined ? null : v; }
  get key() { return this.ref.key; }
  val() { return clone(this._v); }
  exportVal() { return this.val(); }
  toJSON() { return this.val(); }
  exists() { return this._v !== null; }
  child(p) { return new DataSnapshot(child(this.ref, p), childVal(this._v, p)); }
  hasChild(p) { return childVal(this._v, p) !== null; }
  hasChildren() { return this._v !== null && typeof this._v === 'object' && Object.keys(this._v).length > 0; }
  get size() { return this._v !== null && typeof this._v === 'object' ? Object.values(this._v).filter(x => x !== null).length : 0; }
  numChildren() { return this.size; }
  forEach(cb) {
    if (this._v === null || typeof this._v !== 'object') return false;
    const keys = Object.keys(this._v).filter(k => this._v[k] !== null).sort(keyCmp);
    for (const k of keys) if (cb(this.child(k)) === true) return true;
    return false;
  }
  get priority() { return null; }
}

// ---------- Reference ----------
const dbObj = { app: null, type: 'database' };
export class DatabaseReference {
  constructor(path) { this._path = split(path).join('/'); }
  get key() { const p = split(this._path); return p.length ? p[p.length - 1] : null; }
  get parent() { if (!this._path) return null; const p = split(this._path); p.pop(); return new DatabaseReference(p.join('/')); }
  get root() { return new DatabaseReference(''); }
  get path() { return this._path; }
  toString() { return location.origin + '/db/' + this._path; }
  toJSON() { return this.toString(); }
  isEqual(o) { return !!o && o._path === this._path; }
}
export function getDatabase(app) { dbObj.app = app || null; return dbObj; }
export function ref(db, path) { return new DatabaseReference(path || ''); }
export function refFromURL(db, url) { return new DatabaseReference(new URL(url).pathname.replace(/^\/db\/?/, '')); }
export function child(parent, path) { return new DatabaseReference(parent._path ? parent._path + '/' + split(path).join('/') : path); }

// מפתחות push בסגנון Firebase (מסודרים לפי זמן)
const PUSH_CHARS = '-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz';
let lastPush = 0, lastRand = [];
function pushId() {
  let now = Date.now(); const dup = now === lastPush; lastPush = now;
  const ts = new Array(8);
  for (let i = 7; i >= 0; i--) { ts[i] = PUSH_CHARS.charAt(now % 64); now = Math.floor(now / 64); }
  let id = ts.join('');
  if (!dup) lastRand = Array.from({ length: 12 }, () => Math.floor(Math.random() * 64));
  else { let i = 11; while (i >= 0 && lastRand[i] === 63) { lastRand[i] = 0; i--; } if (i >= 0) lastRand[i]++; }
  for (let i = 0; i < 12; i++) id += PUSH_CHARS.charAt(lastRand[i]);
  return id;
}

// ---------- פעולות ----------
const noUndef = v => { if (v === undefined) throw new Error('set failed: value argument contains undefined'); return v; };
const stripUndef = v => (v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v);

export async function get(r) {
  const s = subs.get(r._path);
  if (s && s.has && open) return new DataSnapshot(r, s.val);
  const res = await call({ op: 'get', path: r._path });
  return new DataSnapshot(r, res.val);
}
export async function set(r, value) {
  noUndef(value); applyLocal(r._path, stripUndef(value));
  try { await call({ op: 'set', path: r._path, value: stripUndef(value) }); }
  catch (e) { revertLocal([r._path]); throw e; }
}
export async function update(r, values) {
  const v = stripUndef(values || {});
  const paths = Object.keys(v).map(k => (r._path ? r._path + '/' + split(k).join('/') : split(k).join('/')));
  Object.values(v).forEach((x, i) => applyLocal(paths[i], x));
  try { await call({ op: 'update', path: r._path, values: v }); }
  catch (e) { revertLocal(paths); throw e; }
}
// כתיבה שנדחתה בשרת: מחזירים למאזינים את הערך האחרון שהגיע מהשרת (כמו Firebase)
function revertLocal(paths) {
  for (const [sp, s] of subs) {
    if (!s.has || !('srv' in s)) continue;
    if (paths.some(p => p === sp || p.startsWith(sp ? sp + '/' : '') || sp.startsWith(p ? p + '/' : ''))) deliver(sp, clone(s.srv));
  }
}
export async function remove(r) { return set(r, null); }
export async function setWithPriority(r, value) { return set(r, value); }
export function push(parent, value) {
  const r = child(parent, pushId());
  if (value === undefined) { const t = Object.assign(r, { then: undefined }); return t; }
  const p = set(r, value).then(() => r);
  const t = new DatabaseReference(r._path);
  t.then = p.then.bind(p); t.catch = p.catch.bind(p);
  return t;
}
export function increment(delta) { return { '.sv': { increment: delta } }; }
export function serverTimestamp() { return { '.sv': 'timestamp' }; }

// עדכון מקומי מיידי למאזינים (כמו ב-Firebase), לפני שהשרת מאשר
function applyLocal(path, value) {
  if (value && typeof value === 'object' && value['.sv'] !== undefined) return;
  if (hasSv(value)) return;
  for (const [sp, s] of subs) {
    if (!s.has) continue;
    if (sp === path || path.startsWith(sp ? sp + '/' : '')) {
      const rel = sp ? path.slice(sp.length).replace(/^\//, '') : path;
      deliver(sp, setRel(clone(s.val), rel, value), true);
    } else if (sp.startsWith(path ? path + '/' : '')) {
      deliver(sp, clone(childVal(value, sp.slice(path.length).replace(/^\//, ''))), true);
    }
  }
}
function hasSv(v) { return v !== null && typeof v === 'object' && (v['.sv'] !== undefined || Object.values(v).some(hasSv)); }
function setRel(base, rel, value) {
  const parts = split(rel);
  if (!parts.length) return value === undefined ? null : value;
  const root = base !== null && typeof base === 'object' ? base : {};
  let cur = root;
  for (let i = 0; i < parts.length - 1; i++) { if (cur[parts[i]] === null || typeof cur[parts[i]] !== 'object') cur[parts[i]] = {}; cur = cur[parts[i]]; }
  if (value === null || value === undefined) delete cur[parts[parts.length - 1]]; else cur[parts[parts.length - 1]] = value;
  return root;
}

// ---------- מאזינים ----------
function deliver(path, val, local) {
  const s = subs.get(path); if (!s) return;
  if (!local) s.srv = clone(val); // הערך האמיתי מהשרת — לביטול תצוגה מקומית אם כתיבה נדחית
  if (s.has && JSON.stringify(s.val) === JSON.stringify(val)) return;
  s.val = val; s.has = true;
  const snap = new DataSnapshot(new DatabaseReference(path), val);
  for (const l of [...s.cbs]) { try { l.cb(snap); } catch (e) { console.error(e); } if (l.once) removeListener(path, l); }
}
function cancelPath(path, err) {
  const s = subs.get(path); if (!s) return;
  subs.delete(path); sidPath.delete(s.sid);
  for (const l of s.cbs) if (l.cancel) try { l.cancel(err); } catch (e) {}
  if (!s.cbs.size || ![...s.cbs].some(l => l.cancel)) console.warn('listener cancelled at /' + path + ':', err && err.message);
}
function removeListener(path, l) {
  const s = subs.get(path); if (!s) return;
  s.cbs.delete(l);
  if (!s.cbs.size) { subs.delete(path); sidPath.delete(s.sid); if (open) rawSend({ op: 'unsub', sid: s.sid }).catch(() => {}); }
}
export function onValue(r, cb, cancelOrOpts, opts) {
  const cancel = typeof cancelOrOpts === 'function' ? cancelOrOpts : null;
  const o = (typeof cancelOrOpts === 'object' && cancelOrOpts) || opts || {};
  const path = r._path;
  const l = { cb, cancel, once: !!o.onlyOnce };
  let s = subs.get(path);
  if (!s) {
    s = { sid: nextSid++, cbs: new Set(), val: null, has: false };
    subs.set(path, s); sidPath.set(s.sid, path);
    s.cbs.add(l);
    rawSend({ op: 'sub', sid: s.sid, path }, true);
  } else {
    s.cbs.add(l);
    if (s.has) Promise.resolve().then(() => { if (s.cbs.has(l)) { try { cb(new DataSnapshot(new DatabaseReference(path), s.val)); } catch (e) { console.error(e); } if (l.once) removeListener(path, l); } });
  }
  return () => removeListener(path, l);
}
export function off(r, eventType, cb) {
  const s = subs.get(r._path); if (!s) return;
  for (const l of [...s.cbs]) if (!cb || l.cb === cb) removeListener(r._path, l);
}
// אירועי ילדים — ממומשים מעל onValue
function childListener(kind) {
  return (r, cb, cancel) => {
    let prev = null;
    return onValue(r, snap => {
      const cur = snap.val() || {};
      const before = prev || {}; const first = prev === null; prev = cur;
      const keys = Object.keys(cur).sort(keyCmp);
      if (kind === 'added') for (const k of keys) { if (first || !(k in before)) cb(snap.child(k)); }
      if (kind === 'changed' && !first) for (const k of keys) { if (k in before && JSON.stringify(before[k]) !== JSON.stringify(cur[k])) cb(snap.child(k)); }
      if (kind === 'removed' && !first) for (const k of Object.keys(before)) { if (!(k in cur)) cb(new DataSnapshot(child(r, k), before[k])); }
    }, cancel);
  };
}
export const onChildAdded = childListener('added');
export const onChildChanged = childListener('changed');
export const onChildRemoved = childListener('removed');

// ---------- טרנזקציה ----------
export async function runTransaction(r, update, options = {}) {
  let cur;
  const s = subs.get(r._path);
  cur = s && s.has ? s.val : (await call({ op: 'get', path: r._path })).val;
  for (let i = 0; i < 25; i++) {
    const next = update(clone(cur));
    if (next === undefined) return { committed: false, snapshot: new DataSnapshot(r, cur), toJSON() { return { committed: false }; } };
    const res = await call({ op: 'cas', path: r._path, expect: cur, value: stripUndef(next) });
    if (!res.conflict) {
      const snap = new DataSnapshot(r, res.val);
      return { committed: true, snapshot: snap, toJSON() { return { committed: true, snapshot: snap.val() }; } };
    }
    cur = res.val;
  }
  throw dbError('maxretry', 'transaction failed: too many retries');
}

// ---------- onDisconnect ----------
export function onDisconnect(r) {
  const path = r._path;
  const reg = (kind, value) => { ondc.set(path, { kind, value }); return call({ op: 'ondc', path, kind, value }).then(() => {}); };
  return {
    set: v => reg('set', stripUndef(v)),
    setWithPriority: v => reg('set', stripUndef(v)),
    update: v => reg('update', stripUndef(v)),
    remove: () => reg('set', null),
    cancel: () => { for (const k of [...ondc.keys()]) if (k === path || k.startsWith(path + '/')) ondc.delete(k); return call({ op: 'ondc', path, kind: 'cancel' }).then(() => {}); }
  };
}

// ---------- שונות ----------
export function goOffline() { try { ws && ws.close(); } catch (e) {} }
export function goOnline() {}
export function connectDatabaseEmulator() {}
export function enableLogging() {}
export function query(r) { return r; }
export const orderByChild = () => null, orderByKey = () => null, orderByValue = () => null, limitToLast = () => null, limitToFirst = () => null, startAt = () => null, endAt = () => null, equalTo = () => null;
