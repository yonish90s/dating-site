// צ'אט מודלי שפה דרך השרת של האתר — המפתחות נשמרים רק במשתני הסביבה של Vercel (לא בקוד ולא בדפדפן).
// מה שצריך לחבר (Vercel → Project → Settings → Environment Variables):
//   ANTHROPIC_API_KEY  — למודלי Claude
//   OPENAI_API_KEY + OPENAI_MODEL   — ל-ChatGPT (OPENAI_MODEL = מזהה המודל שבחרתם)
//   GEMINI_API_KEY + GEMINI_MODEL   — ל-Gemini (אופציונלי: בלעדיהם Gemini עובר דרך ה-Worker gemini-proxy ב-Cloudflare,
//                                     או דרך GEMINI_PROXY_URL אם הוגדר)
// בלי מפתח — מוחזר 503 והאתר עובר למצב הדגמה.
// רק הדומיינים של האתר עצמו. בלי *.vercel.app — כל אחד יכול לפתוח פרויקט כזה. (ה-Origin לא מגן לבד, לכן יש גם אימות משתמש למטה.)
const ALLOWED_ORIGINS = [/^https:\/\/(www\.)?black1white00\.com$/, /^https:\/\/newsite-gules-kappa\.vercel\.app$/, /^https:\/\/newsite-f76e2\.(web\.app|firebaseapp\.com)$/, /^http:\/\/localhost(:\d+)?$/];
// מפתח הווב של Firebase הוא ציבורי מטבעו (כמו ב-script.js); הוא נדרש רק כדי לשאול את Google מי המשתמש של הטוקן.
const FIREBASE_WEB_KEY = process.env.FIREBASE_WEB_KEY || 'AIzaSyCpVZS9qEnpPz-gyu12yD3FLiu3Lf-Tg04';

// מאמת טוקן Firebase מול Google. מחזיר uid רק למשתמש אמיתי (לא אנונימי, כלומר יש לו ספק התחברות מקושר).
async function verifyUser(req) {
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
    if (!u || !u.localId) return null;
    if (!Array.isArray(u.providerUserInfo) || u.providerUserInfo.length === 0) return null; // אנונימי
    return u.localId;
  } catch (e) { return null; }
}
const CLAUDE = { 'claude-opus-5-5': 'claude-opus-5-5', 'claude-sonnet-5-5': 'claude-sonnet-5-5', 'claude-haiku-5-5': 'claude-haiku-5-5' };
const hits = new Map(); // הגבלת קצב פשוטה לכל כתובת IP

function limited(ip) {
  const now = Date.now(), win = 60 * 1000, max = 20;
  const arr = (hits.get(ip) || []).filter(t => now - t < win);
  arr.push(now); hits.set(ip, arr);
  return arr.length > max;
}

module.exports = async function handler(req, res) {
  const origin = req.headers.origin || '';
  if (origin && !ALLOWED_ORIGINS.some(r => r.test(origin))) return res.status(403).json({ error: 'forbidden' });
  // האתר מוגש גם מ-Firebase Hosting — שם הקריאה לכאן היא מכתובת אחרת, ולכן צריך אישור CORS
  if (origin) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin'); res.setHeader('Access-Control-Allow-Headers', 'content-type, authorization'); res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS'); }
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });
  // חובה טוקן של משתמש מחובר (לא אנונימי). בלי זה — לא מפעילים מודל על חשבון המפתח.
  const uid = await verifyUser(req);
  if (!uid) return res.status(401).json({ error: 'login_required' });
  if (limited('u:' + uid)) return res.status(429).json({ error: 'too_many_requests' });

  const { model, messages } = req.body || {};
  const msgs = (Array.isArray(messages) ? messages : []).slice(-20)
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map(m => ({ role: m.role, content: m.content.slice(0, 4000) }));
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return res.status(400).json({ error: 'bad_request' });

  try {
    if (CLAUDE[model]) {
      const key = process.env.ANTHROPIC_API_KEY;
      if (!key) return res.status(503).json({ error: 'not_configured' });
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({ model: CLAUDE[model], max_tokens: 1024, messages: msgs })
      });
      const j = await r.json();
      if (!r.ok) return res.status(502).json({ error: (j.error && j.error.message) || 'upstream_error' });
      return res.json({ text: (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n') });
    }
    if (model === 'openai') {
      const key = process.env.OPENAI_API_KEY, m = process.env.OPENAI_MODEL;
      if (!key || !m) return res.status(503).json({ error: 'not_configured' });
      const r = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key },
        body: JSON.stringify({ model: m, messages: msgs })
      });
      const j = await r.json();
      if (!r.ok) return res.status(502).json({ error: (j.error && j.error.message) || 'upstream_error' });
      return res.json({ text: (((j.choices || [])[0] || {}).message || {}).content || '' });
    }
    if (model === 'gemini') {
      const key = process.env.GEMINI_API_KEY, m = process.env.GEMINI_MODEL;
      if (!key || !m) {
        // בלי מפתח ב-Vercel — עוברים דרך ה-Worker ב-Cloudflare (המפתח שמור שם כ-secret).
        // ה-Worker מקבל {prompt} אחד (עד 1500 תווים), אז מצרפים את סוף השיחה לטקסט אחד.
        const proxy = process.env.GEMINI_PROXY_URL || 'https://gemini-proxy.yoni98321.workers.dev/';
        let prompt = '';
        for (let i = msgs.length - 1; i >= 0; i--) {
          const line = (msgs[i].role === 'assistant' ? 'Assistant: ' : 'User: ') + msgs[i].content + '\n';
          if (prompt.length + line.length > 1500) { if (!prompt) prompt = line.slice(-1500); break; }
          prompt = line + prompt;
        }
        const r = await fetch(proxy, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt: prompt.trim() }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || j.error) return res.status(502).json({ error: j.error || 'upstream_error' });
        return res.json({ text: j.text || '' });
      }
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`, {
        method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ contents: msgs.map(x => ({ role: x.role === 'assistant' ? 'model' : 'user', parts: [{ text: x.content }] })) })
      });
      const j = await r.json();
      if (!r.ok) return res.status(502).json({ error: (j.error && j.error.message) || 'upstream_error' });
      return res.json({ text: ((((j.candidates || [])[0] || {}).content || {}).parts || []).map(p => p.text || '').join('') });
    }
    return res.status(503).json({ error: 'not_configured' });
  } catch (e) {
    return res.status(500).json({ error: 'server_error' });
  }
}
