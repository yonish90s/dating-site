// נקודת הכניסה של האתר ב-Cloudflare Workers:
//   /db/*, /auth/*  → מסד הנתונים וההתחברות (Durable Object אחד: SiteDB)
//   /media/*        → קבצים מ-R2 (תמונות/אודיו שהועלו)
//   /api/*          → פונקציות השרת (צ'אט, מדינה, MCP, קבלות, סוכן פרסום)
//   כל השאר         → הקבצים הסטטיים של האתר (תיקיית dist)
import { onRequest as chat } from '../functions/api/chat.js';
import { onRequest as geo } from '../functions/api/geo.js';
import { onRequest as mcp } from '../functions/api/mcp.js';
import { onRequest as receipt } from '../functions/api/receipt.js';
import { vercel } from '../functions/api/_vercel.js';
import agentH from '../api/agent.js';
export { SiteDB } from './db.js';

const API = { chat, geo, mcp, receipt, agent: vercel(agentH) };
const dbStub = env => env.SITE_DB.get(env.SITE_DB.idFromName('main'));

// ===== כניסה עם Google בהפניה (מובייל) — השרת מנהל את הכול =====
// /auth/google/start: שומר state + nonce + כתובת החזרה בעוגייה (HttpOnly) ושולח ל-Google.
// Google מחזיר ל-/fb/google-callback.html, והדף הזה שולח את ה-id_token ל-/auth/google-web,
// שבודק את העוגייה ומחזיר חיבור מוכן. הדפדפן לא צריך לזכור כלום בדרך (sessionStorage/localStorage),
// ולכן זה עובד גם כשהחזרה מ-Google נפתחת בלשונית אחרת או בדפדפן שמוחק אחסון.
const GCK = 'ds_gsi';
const rndHex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
const safeBack = (b, origin) => { try { const u = new URL(b || '/', origin); return u.origin === origin ? u.pathname + u.search + u.hash : '/'; } catch (e) { return '/'; } };
function readCookie(req, name) {
  const m = (req.headers.get('cookie') || '').split(/;\s*/).find(c => c.startsWith(name + '='));
  return m ? decodeURIComponent(m.slice(name.length + 1)) : null;
}
function googleStart(url, env) {
  const clientId = String(env.GOOGLE_CLIENT_ID || '').split(',')[0].trim();
  if (!clientId) return new Response('Google login is not configured', { status: 503 });
  const state = rndHex(16), nonce = rndHex(16);
  const back = safeBack(url.searchParams.get('back'), url.origin);
  const q = new URLSearchParams({
    client_id: clientId, response_type: 'id_token', scope: 'openid email profile',
    redirect_uri: url.origin + '/fb/google-callback.html', nonce, state, prompt: 'select_account'
  });
  const val = encodeURIComponent(JSON.stringify({ state, nonce, back }));
  return new Response(null, { status: 302, headers: {
    location: 'https://accounts.google.com/o/oauth2/v2/auth?' + q,
    'set-cookie': `${GCK}=${val}; Path=/; Max-Age=900; HttpOnly; Secure; SameSite=Lax`,
    'cache-control': 'no-store'
  } });
}
async function googleWeb(request, url, env) {
  const clear = `${GCK}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
  const fail = (code, back = '/') => new Response(JSON.stringify({ error: { code }, back }), { status: 400, headers: { 'content-type': 'application/json', 'set-cookie': clear, 'cache-control': 'no-store' } });
  let saved = null, body = {};
  try { saved = JSON.parse(readCookie(request, GCK) || 'null'); } catch (e) {}
  try { body = await request.json(); } catch (e) {}
  if (!saved || !saved.state) return fail('auth/redirect-expired');
  if (body.state !== saved.state) return fail('auth/invalid-credential', saved.back);
  // ה-nonce בתוך הטוקן חייב להיות זה ששמרנו (החתימה עצמה נבדקת במסד הנתונים)
  let claims = {};
  try { claims = JSON.parse(atob(String(body.idToken || '').split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch (e) {}
  if (claims.nonce !== saved.nonce) return fail('auth/invalid-credential', saved.back);
  const h = new Headers(request.headers); h.set('content-type', 'application/json'); h.delete('authorization');
  const res = await dbStub(env).fetch(new Request(url.origin + '/auth/google', { method: 'POST', headers: h, body: JSON.stringify({ idToken: body.idToken }) }));
  const j = await res.json().catch(() => ({}));
  return new Response(JSON.stringify({ ...j, back: saved.back }), { status: res.status, headers: { 'content-type': 'application/json', 'set-cookie': clear, 'cache-control': 'no-store' } });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const p = url.pathname;

    if (p.startsWith('/account/')) return dbStub(env).fetch(request); // הגדרות חשבון (server/account.js)
    if (p.startsWith('/verify/')) return dbStub(env).fetch(request); // אימות פנים (server/verify.js)
    if (p.startsWith('/desk-files/')) return dbStub(env).fetch(request); // הנכסים הפרטיים של המנהל (server/desk-files.js)
    if (p === '/t' || p.startsWith('/api/v1/') || p.startsWith('/crm/')) return dbStub(env).fetch(request); // סוכנים, CRM, מעקב (server/agents.js)

    if (p.startsWith('/db/') || p.startsWith('/auth/')) {
      if (p === '/auth/google/start') return googleStart(url, env);
      if (p === '/auth/google-web' && request.method === 'POST') return googleWeb(request, url, env);
      if (p === '/auth/config') {
        return new Response(JSON.stringify({ googleClientId: env.GOOGLE_CLIENT_ID || null }), { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=300' } });
      }
      return dbStub(env).fetch(request);
    }

    if (p.startsWith('/media/')) {
      const key = decodeURIComponent(p.slice(7));
      if (!/^[0-9a-f]{16,64}\.[a-z0-9]+$/.test(key) || !env.MEDIA) return new Response('not found', { status: 404 });
      const obj = await env.MEDIA.get(key, { range: request.headers, onlyIf: request.headers });
      if (!obj) return new Response('not found', { status: 404 });
      const h = new Headers();
      obj.writeHttpMetadata(h);
      h.set('etag', obj.httpEtag);
      h.set('cache-control', 'public, max-age=31536000, immutable');
      h.set('accept-ranges', 'bytes');
      h.set('x-content-type-options', 'nosniff');
      if (!('body' in obj) || !obj.body) return new Response(null, { status: 304, headers: h });
      if (obj.range && request.headers.get('range')) {
        const r = obj.range; const start = r.offset || 0; const len = r.length ?? (obj.size - start);
        h.set('content-range', `bytes ${start}-${start + len - 1}/${obj.size}`);
        return new Response(obj.body, { status: 206, headers: h });
      }
      return new Response(obj.body, { headers: h });
    }

    const m = /^\/api\/([a-z]+)\/?$/.exec(p);
    if (m && API[m[1]]) {
      const res = await API[m[1]]({ request, env, ctx });
      const r = new Response(res.body, res);
      r.headers.set('cache-control', 'no-store');
      return r;
    }

    // קבצים סטטיים: קבצים עם גרסה (?v=...) נשמרים בדפדפן לשנה — הם משתנים רק כשהגרסה מתקדמת,
    // ולכן כניסה חוזרת לאתר לא מורידה אותם שוב. ספריות Firebase ותמונות נשמרות ליום / שבוע.
    const res = await env.ASSETS.fetch(request);
    if (request.method !== 'GET' || !res.ok) return res;
    let cc = '';
    if (url.searchParams.has('v') && /\.(?:js|css|png|jpe?g|webp|svg|ico|woff2?)$/i.test(p)) cc = 'public, max-age=31536000, immutable';
    else if (p.startsWith('/fb/') && p.endsWith('.js')) cc = 'public, max-age=86400, stale-while-revalidate=604800';
    else if (/\.(?:png|jpe?g|webp|svg|ico|woff2?)$/i.test(p)) cc = 'public, max-age=604800, stale-while-revalidate=2592000';
    if (!cc) return res;
    const out = new Response(res.body, res);
    out.headers.set('cache-control', cc);
    return out;
  }
};
