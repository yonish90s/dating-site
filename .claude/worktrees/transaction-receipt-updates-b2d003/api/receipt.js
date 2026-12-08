// שליחת קבלה במייל אחרי תשלום. ספק: Resend (resend.com).
// מה שצריך לחבר ב-Vercel → Settings → Environment Variables:
//   RESEND_API_KEY  — המפתח מ-Resend
//   RECEIPT_FROM    — כתובת שולח מאומתת, למשל: "Black1White00 <orders@black1white00.com>"
// הגנה מפני שימוש לרעה (זה מייל טרנזקציוני, לא שירות שליחה לכל כתובת):
//   1. רק משתמש מחובר עם אימייל מאומת (טוקן Firebase, כמו ב-api/chat.js).
//   2. הקבלה נשלחת רק לכתובת המייל של החשבון המחובר עצמו — לא לכתובת שמישהו הקליד.
//   3. ההזמנה חייבת להיות אמיתית ושנוצרה לאחרונה (בודקים את website/order_stubs), עם הגבלת קצב לכל משתמש.
const crypto = require('crypto');
const DB = 'https://newsite-f76e2-default-rtdb.firebaseio.com/website';
const ALLOWED_ORIGINS = [/^https:\/\/(www\.)?black1white00\.com$/, /^https:\/\/newsite-gules-kappa\.vercel\.app$/, /^https:\/\/newsite-f76e2\.(web\.app|firebaseapp\.com)$/, /^http:\/\/localhost(:\d+)?$/];
// מפתח הווב של Firebase ציבורי מטבעו; הוא נדרש רק כדי לשאול את Google מי המשתמש של הטוקן.
const FIREBASE_WEB_KEY = process.env.FIREBASE_WEB_KEY || 'AIzaSyCpVZS9qEnpPz-gyu12yD3FLiu3Lf-Tg04';
const hits = new Map();
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// מחזיר את החשבון רק למשתמש אמיתי (לא אנונימי) עם אימייל מאומת
async function verifyAccount(req) {
  const h = String(req.headers.authorization || '');
  const idToken = h.startsWith('Bearer ') ? h.slice(7).trim() : '';
  if (!idToken || idToken.length > 4000) return null;
  try {
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FIREBASE_WEB_KEY}`, {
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

module.exports = async function handler(req, res) {
  const origin = req.headers.origin || '';
  if (origin && !ALLOWED_ORIGINS.some(r => r.test(origin))) return res.status(403).json({ error: 'forbidden' });
  // האתר מוגש גם מ-Firebase Hosting — שם הקריאה לכאן היא מכתובת אחרת, ולכן צריך אישור CORS (ו-preflight בגלל הטוקן)
  if (origin) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin'); res.setHeader('Access-Control-Allow-Headers', 'content-type, authorization'); res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS'); }
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });
  const key = process.env.RESEND_API_KEY, from = process.env.RECEIPT_FROM;
  if (!key || !from) return res.status(503).json({ error: 'not_configured' });

  const acct = await verifyAccount(req);
  if (!acct) return res.status(401).json({ error: 'login_required' });
  const now = Date.now(), arr = (hits.get(acct.uid) || []).filter(t => now - t < 3600e3); arr.push(now); hits.set(acct.uid, arr);
  if (arr.length > 5) return res.status(429).json({ error: 'too_many_requests' });

  const { no, email, order } = req.body || {};
  if (!/^BW-\d{6}$/.test(String(no || '')) || !/^[^\s@]{1,64}@[^\s@]{1,100}\.[a-z]{2,}$/i.test(String(email || ''))) return res.status(400).json({ error: 'bad_request' });
  if (String(email).toLowerCase() !== acct.email) return res.status(403).json({ error: 'email_mismatch' });
  try {
    const stub = await (await fetch(`${DB}/order_stubs/${no}.json`)).json();
    const h = crypto.createHash('sha256').update(String(email).toLowerCase() + '|' + no).digest('hex');
    if (!stub || stub.h !== h || !(Number(stub.t) > 0) || now - Number(stub.t) > 15 * 60 * 1000) return res.status(403).json({ error: 'order_not_found' });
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
    if (!r.ok) return res.status(502).json({ error: 'send_failed' });
    return res.json({ ok: true });
  } catch (e) {
    return res.status(500).json({ error: 'server_error' });
  }
};
