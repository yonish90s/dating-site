// Cloudflare Pages Function — צ'אט מודלי שפה דרך השרת של האתר.
// המפתחות נשמרים רק כ-Secrets ב-Cloudflare (Pages → הפרויקט → Settings → Variables and Secrets), לא בקוד ולא בדפדפן:
//   ANTHROPIC_API_KEY  — למודלי Claude
//   OPENAI_API_KEY + OPENAI_MODEL   — ל-ChatGPT (OPENAI_MODEL = מזהה המודל שבחרתם)
//   GEMINI_API_KEY + GEMINI_MODEL   — ל-Gemini (אופציונלי: בלעדיהם Gemini עובר דרך ה-Worker gemini-proxy,
//                                     או דרך GEMINI_PROXY_URL אם הוגדר)
// בלי מפתח — מוחזר 503 והאתר עובר למצב הדגמה.
// מותרים: הדומיין שמגיש את הפונקציה עצמו (pages.dev / דומיין מותאם) + הרשימה הזו. ה-Origin לא מגן לבד, לכן יש גם אימות משתמש למטה.
const ALLOWED_ORIGINS = [/^https:\/\/(www\.)?dirtysecret\.online$/, /^https:\/\/(www\.)?black1white00\.com$/, /^https:\/\/newsite-f76e2\.(web\.app|firebaseapp\.com)$/, /^http:\/\/localhost(:\d+)?$/];
// מפתח הווב של Firebase הוא ציבורי מטבעו (כמו ב-script.js); הוא נדרש רק כדי לשאול את Google מי המשתמש של הטוקן.
const DEFAULT_FIREBASE_WEB_KEY = 'AIzaSyCpVZS9qEnpPz-gyu12yD3FLiu3Lf-Tg04';
const CLAUDE = { 'claude-opus-5-5': 'claude-opus-5-5', 'claude-sonnet-5-5': 'claude-sonnet-5-5', 'claude-haiku-5-5': 'claude-haiku-5-5' };
const hits = new Map(); // הגבלת קצב פשוטה (לכל מופע של ה-Worker)

function limited(id) {
  const now = Date.now(), win = 60 * 1000, max = 20;
  const arr = (hits.get(id) || []).filter(t => now - t < win);
  arr.push(now); hits.set(id, arr);
  return arr.length > max;
}

// מאמת טוקן Firebase מול Google. מחזיר uid רק למשתמש אמיתי (לא אנונימי, כלומר יש לו ספק התחברות מקושר).
async function verifyUser(request, env) {
  const h = String(request.headers.get('authorization') || '');
  const idToken = h.startsWith('Bearer ') ? h.slice(7).trim() : '';
  if (!idToken || idToken.length > 4000) return null;
  if (env.SITE_DB) { // התחברות של האתר עצמו (Cloudflare) — לא Firebase
    try {
      const r = await env.SITE_DB.get(env.SITE_DB.idFromName('main')).fetch('https://db/auth/verify', { method: 'POST', headers: { authorization: 'Bearer ' + idToken } });
      const u = (await r.json()).user;
      return u && !u.isAnonymous ? u.uid : null;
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
    if (!u || !u.localId) return null;
    if (!Array.isArray(u.providerUserInfo) || u.providerUserInfo.length === 0) return null; // אנונימי
    return u.localId;
  } catch (e) { return null; }
}

export async function onRequest({ request, env }) {
  const origin = request.headers.get('origin') || '';
  const cors = {};
  const json = (status, obj) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...cors } });
  if (origin && origin !== new URL(request.url).origin && !ALLOWED_ORIGINS.some(r => r.test(origin))) return json(403, { error: 'forbidden' });
  // האתר מוגש גם מ-Firebase Hosting — שם הקריאה לכאן היא מכתובת אחרת, ולכן צריך אישור CORS
  if (origin) Object.assign(cors, { 'access-control-allow-origin': origin, 'vary': 'Origin', 'access-control-allow-headers': 'content-type, authorization', 'access-control-allow-methods': 'POST, OPTIONS' });
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (request.method !== 'POST') return json(405, { error: 'method_not_allowed' });
  // חובה טוקן של משתמש מחובר (לא אנונימי). בלי זה — לא מפעילים מודל על חשבון המפתח.
  const uid = await verifyUser(request, env);
  if (!uid) return json(401, { error: 'login_required' });
  if (limited('u:' + uid)) return json(429, { error: 'too_many_requests' });

  const body = await request.json().catch(() => ({}));
  const { model, messages } = body || {};
  const msgs = (Array.isArray(messages) ? messages : []).slice(-20)
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map(m => ({ role: m.role, content: m.content.slice(0, 4000) }));
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return json(400, { error: 'bad_request' });

  try {
    if (CLAUDE[model]) {
      const key = env.ANTHROPIC_API_KEY;
      if (!key) return json(503, { error: 'not_configured' });
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({ model: CLAUDE[model], max_tokens: 1024, messages: msgs })
      });
      const j = await r.json();
      if (!r.ok) return json(502, { error: (j.error && j.error.message) || 'upstream_error' });
      return json(200, { text: (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n') });
    }
    if (model === 'openai') {
      const key = env.OPENAI_API_KEY, m = env.OPENAI_MODEL;
      if (!key || !m) return json(503, { error: 'not_configured' });
      const r = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key },
        body: JSON.stringify({ model: m, messages: msgs })
      });
      const j = await r.json();
      if (!r.ok) return json(502, { error: (j.error && j.error.message) || 'upstream_error' });
      return json(200, { text: (((j.choices || [])[0] || {}).message || {}).content || '' });
    }
    if (model === 'gemini') {
      const key = env.GEMINI_API_KEY, m = env.GEMINI_MODEL;
      if (!key || !m) {
        // בלי מפתח — עוברים דרך ה-Worker gemini-proxy (המפתח שמור שם כ-secret).
        // ה-Worker מקבל {prompt} אחד (עד 1500 תווים), אז מצרפים את סוף השיחה לטקסט אחד.
        const proxy = env.GEMINI_PROXY_URL || 'https://gemini-proxy.yoni98321.workers.dev/';
        let prompt = '';
        for (let i = msgs.length - 1; i >= 0; i--) {
          const line = (msgs[i].role === 'assistant' ? 'Assistant: ' : 'User: ') + msgs[i].content + '\n';
          if (prompt.length + line.length > 1500) { if (!prompt) prompt = line.slice(-1500); break; }
          prompt = line + prompt;
        }
        const r = await fetch(proxy, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt: prompt.trim() }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || j.error) return json(502, { error: j.error || 'upstream_error' });
        return json(200, { text: j.text || '' });
      }
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`, {
        method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ contents: msgs.map(x => ({ role: x.role === 'assistant' ? 'model' : 'user', parts: [{ text: x.content }] })) })
      });
      const j = await r.json();
      if (!r.ok) return json(502, { error: (j.error && j.error.message) || 'upstream_error' });
      return json(200, { text: ((((j.candidates || [])[0] || {}).content || {}).parts || []).map(p => p.text || '').join('') });
    }
    return json(503, { error: 'not_configured' });
  } catch (e) {
    return json(500, { error: 'server_error' });
  }
}
