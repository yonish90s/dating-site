// אימות פנים — הצד של השרת (רץ בתוך ה-Durable Object של מסד הנתונים).
//
// למה בשרת: כל מה שקורה בדפדפן אפשר לזייף (localStorage, קונסול, מצלמה וירטואלית).
// לכן הדפדפן רק אוסף תמונות, והתג "מאומת" נכתב אך ורק כאן — אחרי שהמנהל אישר.
//
// הזרימה:
//   1. POST /verify/start   → השרת מגריל סדר כיוונים (ימינה/למעלה/שמאלה/למטה) שהמשתמש לא יודע מראש.
//                             סרטון מוקלט מראש לא יכול לנחש את הסדר.
//   2. POST /verify/submit  → הדפדפן שולח תמונה קטנה מכל שלב (חזית, כל כיוון לפי הסדר, מצמוץ).
//                             התמונות נשמרות ב-R2 בתיקייה פרטית (verify/...) שלא מוגשת לגולשים.
//   3. המנהל רואה את התמונות ליד תמונות הפרופיל ומאשר/דוחה (POST /verify/admin/review).
//      באישור נכתב website/verified_users/<uid> = true, והתמונות נמחקות.
import { splitPath } from './tree.js';
import { initWebauthnTables, webauthnOptions, webauthnRegister, webauthnAssert } from './webauthn.js';

const DIRS = ['right', 'up', 'left', 'down'];
const OPEN_MS = 5 * 60 * 1000;   // כמה זמן יש להשלים סריקה אחרי שהתחילה
const MIN_SCAN_MS = 3000;        // סריקה אמיתית לוקחת לפחות כמה שניות
const MAX_IMG = 160 * 1024;      // תמונה בודדת (JPEG קטן ~320px)
const STARTS_PER_HOUR = 6;
const STARTS_PER_IP_HOUR = 20;   // גם אורחים יכולים להתאמת — מגבילים לפי כתובת IP

const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const err = (code, status = 400) => json({ error: { code } }, status);
const randHex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
function shuffle(a) {
  a = a.slice();
  const r = crypto.getRandomValues(new Uint32Array(a.length));
  for (let i = a.length - 1; i > 0; i--) { const j = r[i] % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function jpegBytes(dataUrl) {
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(String(dataUrl || ''));
  if (!m) return null;
  const bin = atob(m[1]);
  if (bin.length > MAX_IMG || bin.length < 1500) return null;
  const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u[0] === 0xff && u[1] === 0xd8 ? u : null;
}
const frameKey = (uid, id, k) => `verify/${uid}/${id}/${k}.jpg`;

export function initVerifyTables(sql) {
  sql.exec(`CREATE TABLE IF NOT EXISTS face_verif (id TEXT PRIMARY KEY, uid TEXT NOT NULL, steps TEXT NOT NULL, created INTEGER NOT NULL, submitted INTEGER, status TEXT NOT NULL, frames TEXT, reviewed INTEGER, note TEXT)`);
  sql.exec(`CREATE INDEX IF NOT EXISTS face_verif_uid ON face_verif(uid, created)`);
  sql.exec(`CREATE INDEX IF NOT EXISTS face_verif_status ON face_verif(status, submitted)`);
  // עמודות שנוספו אחרי ההעלאה הראשונה
  for (const col of ['fp INTEGER', 'ip TEXT']) { try { sql.exec(`ALTER TABLE face_verif ADD COLUMN ${col}`); } catch (e) {} }
  initWebauthnTables(sql);
}

export async function handleVerify(db, request, p, bearer) {
  const url = new URL(request.url);
  const auth = await db.authFromToken(bearer || (request.method === 'GET' ? url.searchParams.get('auth') : null));
  if (!auth) return err('auth/requires-recent-login', 401);
  const now = Date.now();
  const sql = db.sql;
  const isVerified = uid => !!db.readRaw(`website/verified_users/${uid}`);
  let body = {};
  if (request.method === 'POST') { try { body = await request.json(); } catch (e) {} }

  // ---------- משתמש ----------
  if (p === '/verify/status') {
    const last = sql.exec(`SELECT status, submitted, note FROM face_verif WHERE uid = ? AND status != 'open' ORDER BY created DESC LIMIT 1`, auth.uid).toArray()[0];
    return json({ verified: isVerified(auth.uid), status: last ? last.status : null, note: last && last.status === 'rejected' ? last.note || null : null });
  }

  if (p === '/verify/start' && request.method === 'POST') {
    if (isVerified(auth.uid)) return json({ status: 'approved' });
    if (sql.exec(`SELECT 1 FROM face_verif WHERE uid = ? AND status = 'pending'`, auth.uid).toArray().length) return json({ status: 'pending' });
    const recent = sql.exec(`SELECT COUNT(*) AS n FROM face_verif WHERE uid = ? AND created > ?`, auth.uid, now - 3600e3).toArray()[0].n;
    if (recent >= STARTS_PER_HOUR) return err('verify/too-many-requests', 429);
    const ip = request.headers.get('cf-connecting-ip') || '';
    if (ip && sql.exec(`SELECT COUNT(*) AS n FROM face_verif WHERE ip = ? AND created > ?`, ip, now - 3600e3).toArray()[0].n >= STARTS_PER_IP_HOUR) return err('verify/too-many-requests', 429);
    const id = randHex(16);
    const steps = shuffle(DIRS);
    sql.exec(`INSERT INTO face_verif (id, uid, steps, created, status, ip) VALUES (?, ?, ?, ?, 'open', ?)`, id, auth.uid, JSON.stringify(steps), now, ip);
    return json({ id, steps, expiresIn: OPEN_MS / 1000 });
  }

  // ---------- טביעת אצבע (WebAuthn) — שלב נוסף בתוך סריקה פתוחה ----------
  if (p.startsWith('/verify/fp/') && request.method === 'POST') {
    const row = sql.exec(`SELECT * FROM face_verif WHERE id = ?`, String(body.ref || body.id || '')).toArray()[0];
    if (!row || row.uid !== auth.uid || row.status !== 'open' || now - row.created > OPEN_MS) return err('verify/not-found', 404);
    const name = (db.user(auth.uid) || {}).name || (auth.provider === 'anonymous' ? 'אורח' : 'משתמש');
    try {
      if (p === '/verify/fp/options') return json(webauthnOptions(sql, auth, url, row.id, name));
      if (p === '/verify/fp/register') {
        await webauthnRegister(sql, auth, url, body);
        return json(webauthnOptions(sql, auth, url, row.id, name)); // עכשיו get — חתימה אמיתית
      }
      if (p === '/verify/fp/assert') {
        const r = await webauthnAssert(sql, auth, url, body);
        if (r.ref !== row.id) return err('verify/fp-failed');
        sql.exec(`UPDATE face_verif SET fp = ? WHERE id = ?`, now, row.id);
        return json({ ok: true });
      }
    } catch (e) { return json({ error: { code: 'verify/fp-failed', message: String(e.message || e) } }, 400); }
    return err('verify/not-found', 404);
  }

  if (p === '/verify/submit' && request.method === 'POST') {
    const row = sql.exec(`SELECT * FROM face_verif WHERE id = ?`, String(body.id || '')).toArray()[0];
    if (!row || row.uid !== auth.uid) return err('verify/not-found', 404);
    if (row.status !== 'open') return err('verify/already-submitted', 409);
    const age = now - row.created;
    if (age > OPEN_MS) return err('verify/expired', 410);
    if (age < MIN_SCAN_MS) return err('verify/too-fast');
    const steps = JSON.parse(row.steps);
    const need = ['front', ...steps, 'blink'];
    const frames = Array.isArray(body.frames) ? body.frames : [];
    if (frames.length !== need.length) return err('verify/bad-frames');
    // התמונות חייבות להגיע לפי הסדר שהשרת הגריל, עם זמנים עולים בתוך חלון הסריקה
    let lastT = -1;
    const imgs = [];
    for (let i = 0; i < need.length; i++) {
      const f = frames[i] || {};
      const t = Number(f.t);
      if (f.k !== need[i] || !(t > lastT) || t > age + 2000) return err('verify/wrong-order');
      lastT = t;
      const bytes = jpegBytes(f.img);
      if (!bytes) return err('verify/bad-image');
      imgs.push([need[i], bytes]);
    }
    if (!db.env.MEDIA) return err('verify/storage-missing', 500);
    for (const [k, bytes] of imgs) {
      await db.env.MEDIA.put(frameKey(auth.uid, row.id, k), bytes, { httpMetadata: { contentType: 'image/jpeg', cacheControl: 'private, no-store' } });
    }
    sql.exec(`UPDATE face_verif SET status = 'pending', submitted = ?, frames = ? WHERE id = ?`, now, JSON.stringify(need), row.id);
    await db.write([{ path: `website/verification_requests/${auth.uid}`, value: { status: 'pending', method: 'face', t: now } }], null, 'system');
    return json({ status: 'pending' });
  }

  // ---------- מנהל ----------
  if (!p.startsWith('/verify/admin/')) return err('verify/not-found', 404);
  if (!db.isAdmin(auth, now)) return err('verify/admin-only', 403);

  if (p === '/verify/admin/check') return json({ admin: true });

  if (p === '/verify/admin/list') {
    const rows = sql.exec(`SELECT id, uid, steps, submitted, frames, fp FROM face_verif WHERE status = 'pending' ORDER BY submitted ASC LIMIT 100`).toArray();
    return json({
      items: rows.map(r => {
        const u = db.user(r.uid) || {};
        const profile = db.readRaw(`website/users/${r.uid}/profile`);
        return { id: r.id, uid: r.uid, submitted: r.submitted, frames: JSON.parse(r.frames || '[]'), fingerprint: !!r.fp, account: { name: u.name || null, photo: u.photo || null, created: u.created || null, guest: u.provider === 'anonymous' }, profile: profile || null };
      })
    });
  }

  if (p === '/verify/admin/frame' && request.method === 'GET') {
    const id = url.searchParams.get('id') || '', k = url.searchParams.get('k') || '';
    if (!/^[0-9a-f]{32}$/.test(id) || !/^(front|blink|right|up|left|down)$/.test(k)) return err('verify/not-found', 404);
    const row = sql.exec(`SELECT uid FROM face_verif WHERE id = ?`, id).toArray()[0];
    if (!row || !db.env.MEDIA) return err('verify/not-found', 404);
    const obj = await db.env.MEDIA.get(frameKey(row.uid, id, k));
    if (!obj) return err('verify/not-found', 404);
    return new Response(obj.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' } });
  }

  if (p === '/verify/admin/review' && request.method === 'POST') {
    const row = sql.exec(`SELECT * FROM face_verif WHERE id = ?`, String(body.id || '')).toArray()[0];
    if (!row || row.status !== 'pending') return err('verify/not-found', 404);
    const approve = body.decision === 'approve';
    const note = String(body.note || '').slice(0, 300);
    const writes = [{ path: `website/verification_requests/${row.uid}`, value: { status: approve ? 'approved' : 'rejected', method: 'face', t: now, ...(note && !approve ? { note } : {}) } }];
    if (approve) writes.push({ path: `website/verified_users/${row.uid}`, value: true });
    await db.write(writes, null, 'system');
    sql.exec(`UPDATE face_verif SET status = ?, reviewed = ?, note = ? WHERE id = ?`, approve ? 'approved' : 'rejected', now, note || null, row.id);
    // אחרי ההחלטה לא שומרים את תמונות הפנים
    if (db.env.MEDIA) for (const k of JSON.parse(row.frames || '[]')) { try { await db.env.MEDIA.delete(frameKey(row.uid, row.id, k)); } catch (e) {} }
    return json({ ok: true, status: approve ? 'approved' : 'rejected' });
  }

  if (p === '/verify/admin/revoke' && request.method === 'POST') {
    const uid = splitPath(String(body.uid || ''))[0];
    if (!uid) return err('verify/not-found', 404);
    await db.write([{ path: `website/verified_users/${uid}`, value: null }], null, 'system');
    return json({ ok: true });
  }

  return err('verify/not-found', 404);
}
