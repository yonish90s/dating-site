// הגדרות חשבון — הצד של השרת (רץ בתוך ה-Durable Object של מסד הנתונים).
//   POST /account/name      { name }                 שינוי שם: בחשבון, בפרופיל, ברשימת האנשים, במודעות ובשיחות
//   POST /account/password  { oldPassword, password } החלפת סיסמה (חשבונות שם משתמש וסיסמה)
//   GET  /account/export                              כל מה ששמור על המשתמש, כקובץ
//   POST /account/delete    { confirm: 'מחיקה', password? }  מחיקה מלאה ומיידית
import { hashPassword, checkPassword } from './auth.js';

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const fail = (code, status = 400) => json({ error: { code } }, status);
const RESERVED = /^(מנהל|מנהל האתר|הנהלת האתר|צוות האתר|dirty ?secret|admin|site admin|administrator|support)$/i;

// נשמר גם אחרי מחיקת חשבון: קבלות והזמנות (חובת שמירה לפי דין) ודיווחים על תוכן (בטיחות)
const KEEP = ['website/orders', 'website/order_stubs', 'website/content_reports', 'website/admin_uid', 'website/pages'];
// רשומה שאחד השדות האלה בה שווה ל-uid שייכת למשתמש
const OWNER_KEYS = new Set(['uid', 'authorId', 'authorUid', 'from', 'fromUid', 'userId']);
const kept = p => KEEP.some(k => p === k || p.startsWith(k + '/'));

// הנתיבים של כל מה ששייך למשתמש: תיקיות על שם ה-uid, ורשומות שהוא יצר
function ownedPaths(db, uid) {
  const out = new Set();
  for (const { path } of db.sql.exec(`SELECT path FROM nodes WHERE instr('/' || path || '/', ?) > 0`, '/' + uid + '/').toArray()) {
    if (kept(path)) continue;
    const s = path.split('/'); out.add(s.slice(0, s.indexOf(uid) + 1).join('/'));
  }
  for (const { path } of db.sql.exec(`SELECT path FROM nodes WHERE v = ?`, JSON.stringify(uid)).toArray()) {
    const s = path.split('/'), key = s.pop();
    if (kept(path) || s.length < 3) continue;
    if (OWNER_KEYS.has(key)) out.add(s.join('/'));
    else if (s[1] === 'handles') out.add(path);   // handles/<שם> = uid
  }
  // בלי נתיבים שכבר כלולים באב שלהם
  const all = [...out].sort();
  return all.filter(p => !all.some(q => q !== p && p.startsWith(q + '/')));
}
// השורה של המשתמש ברשימת השיחות של אנשים אחרים
const peerRows = (db, uid) => db.sql.exec(`SELECT path FROM nodes WHERE path LIKE 'website/user_dms/%/otherUid' AND v = ?`, JSON.stringify(uid)).toArray().map(r => r.path.slice(0, -9));

async function reauth(u, body) {
  if (!u.pw) return true;   // חשבון Google: אין סיסמה באתר
  return typeof body.password === 'string' && checkPassword(body.password, u.pw);
}

export async function handleAccount(db, request, p, bearer) {
  const auth = await db.authFromToken(bearer);
  const u = auth && db.user(auth.uid);
  if (!u || u.provider === 'anonymous') return fail('account/sign-in-required', 401);
  const uid = u.uid;

  if (p === '/account/export' && request.method === 'GET') {
    const data = {};
    for (const path of ownedPaths(db, uid)) data[path.replace(/^website\//, '')] = db.readRaw(path);
    return json({ exported: new Date().toISOString(), account: db.publicUser(u), data });
  }
  if (request.method !== 'POST') return fail('account/not-found', 404);
  let body; try { body = await request.json(); } catch (e) { return fail('account/invalid'); }
  body = body || {};

  if (p === '/account/name') {
    db.rate('acctname:' + uid, 10, 3600e3);
    const name = String(body.name || '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e<>]/g, '').replace(/\s+/g, ' ').trim();
    if (name.length < 2 || name.length > 30) return fail('account/name-length');
    if (RESERVED.test(name) && db.readRaw('website/admin_uid') !== uid) return fail('account/name-reserved');
    db.sql.exec(`UPDATE users SET name = ? WHERE uid = ?`, name, uid);
    const w = [{ path: `website/users/${uid}/profile/nickname`, value: name }];
    if (db.readRaw(`website/people/${uid}`)) w.push({ path: `website/people/${uid}/name`, value: name });
    for (const [id, r] of Object.entries(db.readRaw('website/rentals') || {})) if (r && r.uid === uid && !r.site) w.push({ path: `website/rentals/${id}/owner`, value: name });
    for (const row of peerRows(db, uid)) w.push({ path: row + '/otherName', value: name });
    await db.write(w, null, 'system');
    return json({ ok: true, name });
  }

  if (p === '/account/password') {
    db.rate('acctpw:' + uid, 8, 15 * 60e3);
    if (!u.pw) return fail('account/no-password');
    if (!(await checkPassword(String(body.oldPassword || ''), u.pw))) return fail('account/wrong-password', 403);
    const pw = String(body.password || '');
    if (pw.length < 6 || pw.length > 64) return fail('account/weak-password');
    const hash = await hashPassword(pw);
    db.sql.exec(`UPDATE users SET pw = ? WHERE uid = ?`, hash, uid);
    db.sql.exec(`DELETE FROM refresh WHERE uid = ?`, uid);   // מנתק את שאר המכשירים
    return json({ ok: true, session: await db.issue(db.user(uid)) });
  }

  if (p === '/account/delete') {
    db.rate('acctdel:' + uid, 8, 15 * 60e3);
    if (body.confirm !== 'מחיקה') return fail('account/confirm');
    if (db.readRaw('website/admin_uid') === uid) return fail('account/is-admin', 403);
    if (!(await reauth(u, body))) return fail('account/wrong-password', 403);
    const w = ownedPaths(db, uid).map(path => ({ path, value: null }));
    for (const row of peerRows(db, uid)) if (!w.some(x => row === x.path || row.startsWith(x.path + '/'))) w.push({ path: row + '/otherName', value: 'משתמש שנמחק' }, { path: row + '/lastText', value: '' });
    // קודם מנתקים את החשבון, כדי ששום מכשיר פתוח לא יכתוב נתונים חדשים באמצע המחיקה
    db.sql.exec(`DELETE FROM refresh WHERE uid = ?`, uid);
    db.sql.exec(`DELETE FROM users WHERE uid = ?`, uid);
    db.sql.exec(`DELETE FROM ondc WHERE instr('/' || path || '/', ?) > 0`, '/' + uid + '/');   // "נראה לאחרונה" שנכתב בניתוק
    for (const ws of db.ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (a && a.auth && a.auth.uid === uid) ws.serializeAttachment({ ...a, auth: null }); }
    await db.write(w, null, 'system');
    db.sql.exec(`DELETE FROM face_verif WHERE uid = ?`, uid);
    db.sql.exec(`DELETE FROM wa_creds WHERE uid = ?`, uid);
    db.sql.exec(`DELETE FROM wa_chal WHERE uid = ?`, uid);
    db.sql.exec(`DELETE FROM leads WHERE uid = ? OR owner = ?`, uid, uid);
    // תמונות אימות הפנים (תיקייה פרטית ב-R2)
    if (db.env.MEDIA) {
      try { let c; do { const l = await db.env.MEDIA.list({ prefix: `verify/${uid}/`, cursor: c }); if (l.objects.length) await db.env.MEDIA.delete(l.objects.map(o => o.key)); c = l.truncated ? l.cursor : null; } while (c); } catch (e) { console.error('verify media delete failed', e); }
    }
    return json({ ok: true });
  }
  return fail('account/not-found', 404);
}
