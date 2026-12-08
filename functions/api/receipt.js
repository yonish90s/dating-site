// Cloudflare Pages Function — שליחת קבלה במייל אחרי תשלום. ספק: Resend (resend.com).
// מה שצריך לחבר ב-Cloudflare (Pages → הפרויקט → Settings → Variables and Secrets):
//   RESEND_API_KEY  — המפתח מ-Resend
//   RECEIPT_FROM    — כתובת שולח מאומתת ב-Resend, בפורמט: "Name <address@your-domain>"
// הגנה מפני שימוש לרעה (זה מייל טרנזקציוני, לא שירות שליחה לכל כתובת):
//   1. רק משתמש מחובר עם אימייל מאומת (טוקן Firebase, כמו ב-chat.js).
//   2. הקבלה נשלחת רק לכתובת המייל של החשבון המחובר עצמו — לא לכתובת שמישהו הקליד.
//   3. ההזמנה חייבת להיות אמיתית ושנוצרה לאחרונה (בודקים את website/order_stubs), עם הגבלת קצב לכל משתמש.
const DB = 'https://newsite-f76e2-default-rtdb.firebaseio.com/website';
const ALLOWED_ORIGINS = [/^https:\/\/(www\.)?dirtysecret\.online$/, /^https:\/\/(www\.)?black1white00\.com$/, /^https:\/\/newsite-f76e2\.(web\.app|firebaseapp\.com)$/, /^http:\/\/localhost(:\d+)?$/];
// מפתח הווב של Firebase ציבורי מטבעו; הוא נדרש רק כדי לשאול את Google מי המשתמש של הטוקן.
const DEFAULT_FIREBASE_WEB_KEY = 'AIzaSyCpVZS9qEnpPz-gyu12yD3FLiu3Lf-Tg04';
const hits = new Map();
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

// מחזיר את החשבון רק למשתמש אמיתי (לא אנונימי) עם אימייל מאומת
async function verifyAccount(request, env) {
  const h = String(request.headers.get('authorization') || '');
  const idToken = h.startsWith('Bearer ') ? h.slice(7).trim() : '';
  if (!idToken || idToken.length > 4000) return null;
  if (env.SITE_DB) { // התחברות של האתר עצמו (Cloudflare) — לא Firebase
    try {
      const r = await env.SITE_DB.get(env.SITE_DB.idFromName('main')).fetch('https://db/auth/verify', { method: 'POST', headers: { authorization: 'Bearer ' + idToken } });
      const u = (await r.json()).user;
      if (!u || u.isAnonymous || !u.email || !u.emailVerified) return null;
      return { uid: u.uid, email: String(u.email).toLowerCase() };
    } catch (e) { return null; }
  }
  try {
    const key = env.FIREBASE_WEB_KEY || DEFAULT_FIREBASE_WEB_KEY;
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${key}`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ idToken })
    });
    if (!r.ok) return null;
    const j = await r.json();
    const u = (j.users || [])[0];
    if (!u || !u.localId || !u.email || !u.emailVerified) return null;
    if (!Array.isArray(u.providerUserInfo) || u.providerUserInfo.length === 0) return null; // אנונימי
    return { uid: u.localId, email: String(u.email).toLowerCase() };
  } catch (e) { return null; }
}

export async function onRequest({ request, env }) {
  const origin = request.headers.get('origin') || '';
  const cors = {};
  const json = (status, obj) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...cors } });
  if (origin && origin !== new URL(request.url).origin && !ALLOWED_ORIGINS.some(r => r.test(origin))) return json(403, { error: 'forbidden' });
  // האתר מוגש גם מ-Firebase Hosting — שם הקריאה לכאן היא מכתובת אחרת, ולכן צריך אישור CORS (ו-preflight בגלל הטוקן)
  if (origin) Object.assign(cors, { 'access-control-allow-origin': origin, 'vary': 'Origin', 'access-control-allow-headers': 'content-type, authorization', 'access-control-allow-methods': 'POST, OPTIONS' });
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (request.method !== 'POST') return json(405, { error: 'method_not_allowed' });
  const key = env.RESEND_API_KEY, from = env.RECEIPT_FROM;
  if (!key || !from) return json(503, { error: 'not_configured' });

  const acct = await verifyAccount(request, env);
  if (!acct) return json(401, { error: 'login_required' });
  const now = Date.now(), arr = (hits.get(acct.uid) || []).filter(t => now - t < 3600e3); arr.push(now); hits.set(acct.uid, arr);
  if (arr.length > 5) return json(429, { error: 'too_many_requests' });

  const body = await request.json().catch(() => ({}));
  const { no, email, order } = body || {};
  if (!/^BW-\d{6}$/.test(String(no || '')) || !/^[^\s@]{1,64}@[^\s@]{1,100}\.[a-z]{2,}$/i.test(String(email || ''))) return json(400, { error: 'bad_request' });
  if (String(email).toLowerCase() !== acct.email) return json(403, { error: 'email_mismatch' });
  try {
    const stub = env.SITE_DB
      ? await (await env.SITE_DB.get(env.SITE_DB.idFromName('main')).fetch(`https://db/db/website/order_stubs/${no}.json`)).json()
      : await (await fetch(`${DB}/order_stubs/${no}.json`)).json();
    const h = await sha256Hex(String(email).toLowerCase() + '|' + no);
    if (!stub || stub.h !== h || !(Number(stub.t) > 0) || now - Number(stub.t) > 15 * 60 * 1000) return json(403, { error: 'order_not_found' });
    const o = order || {};
    const items = (Array.isArray(o.items) ? o.items : []).slice(0, 30);
    const rows = items.map(i => `<tr><td style="padding:6px 0">${esc(i.name)} × ${Number(i.qty) || 1}</td><td style="padding:6px 0;text-align:left">₪${(Number(i.price) || 0) * (Number(i.qty) || 1)}</td></tr>`).join('');
    const html = `<div dir="rtl" style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#111">
      <h2 style="margin:0 0 4px">תודה על ההזמנה!</h2><p style="margin:0 0 16px;color:#666">הזמנה ${esc(no)} · ${new Date(Number(o.t) || now).toLocaleString('he-IL')}</p>
      <table style="width:100%;border-collapse:collapse;font-size:15px">${rows}
        <tr><td style="padding:6px 0;border-top:1px solid #eee">משלוח</td><td style="padding:6px 0;border-top:1px solid #eee;text-align:left">${Number(o.ship) ? '₪' + Number(o.ship) : 'חינם'}</td></tr>
        <tr><td style="padding:8px 0;font-weight:bold">סה״כ</td><td style="padding:8px 0;font-weight:bold;text-align:left">₪${Number(o.total) || 0}</td></tr></table>
      <p style="color:#666;font-size:13px">${o.method === 'pickup' ? 'איסוף עצמי' : 'משלוח ל: ' + esc(o.addr)}</p>
      <p style="color:#999;font-size:12px">תשלום הדגמה — לא בוצע חיוב. לעולם לא נבקש תשלום נוסף ב-SMS או במייל.</p></div>`;
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' }, body: JSON.stringify({ from, to: [acct.email], subject: `קבלה — הזמנה ${no}`, html }) });
    if (!r.ok) return json(502, { error: 'send_failed' });
    return json(200, { ok: true });
  } catch (e) {
    return json(500, { error: 'server_error' });
  }
}
