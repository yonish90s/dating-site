// Cloudflare Pages Function — מחזיר את קוד המדינה של הגולש (request.cf.country של Cloudflare)
const ALLOWED_ORIGINS = [/^https:\/\/(www\.)?dirtysecret\.online$/, /^https:\/\/(www\.)?black1white00\.com$/, /^https:\/\/newsite-f76e2\.(web\.app|firebaseapp\.com)$/, /^http:\/\/localhost(:\d+)?$/];

export async function onRequest({ request }) {
  const origin = request.headers.get('origin') || '';
  const headers = { 'content-type': 'application/json', 'cache-control': 'no-store, max-age=0' };
  if (origin && (origin === new URL(request.url).origin || ALLOWED_ORIGINS.some(r => r.test(origin)))) {
    headers['access-control-allow-origin'] = origin;
    headers['vary'] = 'Origin';
  }
  const raw = (request.cf && request.cf.country) || request.headers.get('cf-ipcountry') || '';
  const cc = String(raw).trim().toUpperCase();
  return new Response(JSON.stringify({ country: /^[A-Z]{2}$/.test(cc) && cc !== 'XX' && cc !== 'T1' ? cc : '' }), { headers });
}
