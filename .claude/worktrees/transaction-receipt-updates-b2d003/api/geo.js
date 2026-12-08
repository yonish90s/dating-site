// מחזיר את קוד המדינה של הגולש לפי כותרת x-vercel-ip-country של Vercel Edge
const ALLOWED_ORIGINS = [/^https:\/\/(www\.)?black1white00\.com$/, /^https:\/\/[a-z0-9-]+\.vercel\.app$/, /^https:\/\/newsite-f76e2\.(web\.app|firebaseapp\.com)$/, /^http:\/\/localhost(:\d+)?$/];

module.exports = async function handler(req, res) {
  const origin = req.headers.origin || '';
  if (origin && ALLOWED_ORIGINS.some(r => r.test(origin))) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  const raw = req.headers['x-vercel-ip-country'] || req.headers['cf-ipcountry'] || '';
  const cc = String(raw).trim().toUpperCase();
  return res.status(200).json({ country: /^[A-Z]{2}$/.test(cc) ? cc : '' });
};
