// הנכסים של המנהל (לשונית "נכסים" ב-/desk) — הצד של השרת, רץ בתוך ה-Durable Object.
// הקבצים והרשימה נשמרים ב-R2 בתיקייה פרטית (desk/<uid>/...) שלא מוגשת תחת /media, ורק המנהל פותח אותם.
//   GET/PUT        /desk-files/index     הרשימה (JSON)
//   GET/PUT/DELETE /desk-files/f/<id>    קובץ
const MAX_FILE = 90 * 1024 * 1024;     // Cloudflare מגביל בקשה ל-100MB
const MAX_INDEX = 8 * 1024 * 1024;
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const fail = (code, status = 400) => json({ error: { code } }, status);

export async function handleDeskFiles(db, request, p, bearer) {
  const auth = await db.authFromToken(bearer);
  if (!auth) return fail('desk/sign-in-required', 401);
  if (!db.isAdmin(auth)) return fail('desk/admin-only', 403);
  const R2 = db.env.MEDIA; if (!R2) return fail('desk/storage-missing', 500);
  const root = `desk/${auth.uid}/`, m = /^\/desk-files\/(?:(index)|f\/([a-z0-9]{8,40}))$/.exec(p);
  if (!m) return fail('desk/not-found', 404);
  const key = m[1] ? root + 'index.json' : root + 'f/' + m[2], max = m[1] ? MAX_INDEX : MAX_FILE;

  if (request.method === 'GET') {
    const o = await R2.get(key);
    if (!o) return m[1] ? json(null) : fail('desk/not-found', 404);
    // תמיד כהורדה: קובץ שהועלה לא ירוץ כעמוד של האתר
    return new Response(o.body, { headers: { 'content-type': m[1] ? 'application/json; charset=utf-8' : 'application/octet-stream', 'content-length': String(o.size), 'content-disposition': 'attachment', 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' } });
  }
  if (request.method === 'PUT') {
    const len = Number(request.headers.get('content-length'));
    if (!(len > 0)) return fail('desk/empty', 411);
    if (len > max) return fail('desk/too-large', 413);
    if (m[1]) { const t = await request.text(); try { JSON.parse(t); } catch (e) { return fail('desk/invalid'); } await R2.put(key, t); }
    else await R2.put(key, request.body, { httpMetadata: { contentType: 'application/octet-stream', cacheControl: 'private, no-store' } });
    return json({ ok: true });
  }
  if (request.method === 'DELETE' && m[2]) { await R2.delete(key); return json({ ok: true }); }
  return fail('desk/not-found', 404);
}
