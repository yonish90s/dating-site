// מתאם קטן: מריץ פונקציות שרת בסגנון Vercel (req, res) בתוך Cloudflare Workers
export function vercel(handler) {
  return async ({ request, env }) => {
    globalThis.process = globalThis.process || { env: {} };
    globalThis.process.env = Object.assign({}, globalThis.process.env, env);
    const url = new URL(request.url);
    const headers = {}; request.headers.forEach((v, k) => { headers[k] = v; });
    if (!headers['x-forwarded-for']) headers['x-forwarded-for'] = request.headers.get('cf-connecting-ip') || '';
    let body;
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      const t = await request.text();
      try { body = JSON.parse(t); } catch (e) { body = t; }
    }
    const req = { method: request.method, headers, query: Object.fromEntries(url.searchParams), body, url: url.pathname + url.search, socket: {} };
    let status = 200, out = null; const h = new Headers();
    const res = {
      setHeader(k, v) { h.set(k, String(v)); return res; },
      getHeader(k) { return h.get(k); },
      status(c) { status = c; return res; },
      json(o) { if (!h.has('content-type')) h.set('content-type', 'application/json; charset=utf-8'); out = JSON.stringify(o); return res; },
      send(b) { out = typeof b === 'string' || b instanceof Uint8Array ? b : JSON.stringify(b); return res; },
      end(b) { if (b !== undefined) out = b; return res; },
      write(b) { out = (out || '') + b; return res; }
    };
    await handler(req, res);
    return new Response(status === 204 || status === 304 ? null : out, { status, headers: h });
  };
}
