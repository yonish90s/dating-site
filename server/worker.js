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

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const p = url.pathname;

    if (p.startsWith('/db/') || p.startsWith('/auth/')) {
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
