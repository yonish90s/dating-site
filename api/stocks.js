// שליפת נתוני מניות בזמן אמת + גרף 30 יום (GET /api/stocks או /api/stocks?tickers=AAPL,MSFT,...)
const ALLOWED_ORIGINS = [
  /^https:\/\/(www\.)?dirtysecret\.online$/,
  /^https:\/\/(www\.)?black1white00\.com$/,
  /^https:\/\/newsite-gules-kappa\.vercel\.app$/,
  /^https:\/\/newsite-f76e2\.(web\.app|firebaseapp\.com)$/,
  /^http:\/\/localhost(:\d+)?$/
];

const DEFAULT_TICKERS = [
  'AAPL', 'MSFT', 'GOOG', 'NVDA', 'AMZN', 'META', 'TSM', 'AVGO', 'BRK-B', 'TSLA',
  'LLY', 'WMT', 'JPM', 'V', 'ORCL', 'MA', 'NFLX', 'XOM', 'COST', 'ASML',
  'AMD', 'PLTR', 'SAP', 'BABA', 'CRM', 'BAC', 'KO', 'CHKP', 'TEVA', 'WIX'
];

let memCache = { key: '', at: 0, data: null };

async function fetchOneChart(sym) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 4500);
  try {
    const r = await fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?interval=1d&range=1mo`,
      {
        signal: ctrl.signal,
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Black1White00/1.0)' }
      }
    );
    if (!r.ok) return null;
    const data = await r.json();
    const res = data && data.chart && data.chart.result && data.chart.result[0];
    const meta = res && res.meta;
    if (!meta || typeof meta.regularMarketPrice !== 'number') return null;

    const rawCloses = (res.indicators && res.indicators.quote && res.indicators.quote[0] && res.indicators.quote[0].close) || [];
    const closes = rawCloses.filter(v => typeof v === 'number' && Number.isFinite(v)).map(v => Number(v.toFixed(2)));
    const price = Number(meta.regularMarketPrice.toFixed(2));
    if (!closes.length || closes[closes.length - 1] !== price) closes.push(price);

    // שינוי יומי מול סגירה קודמת
    let prev = typeof meta.regularMarketPreviousClose === 'number' ? meta.regularMarketPreviousClose : null;
    if (!prev && closes.length >= 2) prev = closes[closes.length - 2];
    if (!prev && typeof meta.chartPreviousClose === 'number') prev = meta.chartPreviousClose;
    const change = prev && prev > 0 ? price - prev : 0;
    const changePct = prev && prev > 0 ? (change / prev) * 100 : 0;

    return {
      ticker: sym,
      price,
      change: Number(change.toFixed(2)),
      changePct: Number(changePct.toFixed(2)),
      currency: meta.currency || 'USD',
      spark: closes.slice(-24)
    };
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

module.exports = async function handler(req, res) {
  const origin = req.headers.origin || '';
  if (ALLOWED_ORIGINS.some(rx => rx.test(origin))) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const single = String((req.query && req.query.ticker) || '').trim().toUpperCase();
  if (single) {
    if (!/^[A-Z0-9.\-^]{1,14}$/.test(single)) return res.status(400).json({ error: 'Invalid ticker' });
    const item = await fetchOneChart(single);
    if (!item) return res.status(404).json({ error: 'Ticker not found' });
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=180');
    return res.status(200).json(item);
  }

  const rawList = String((req.query && req.query.tickers) || '').trim();
  const list = rawList
    ? rawList.split(',').map(s => s.trim().toUpperCase()).filter(s => /^[A-Z0-9.\-^]{1,14}$/.test(s)).slice(0, 35)
    : DEFAULT_TICKERS;

  const cacheKey = list.join(',');
  if (memCache.data && memCache.key === cacheKey && Date.now() - memCache.at < 60000) {
    res.setHeader('Cache-Control', 's-maxage=90, stale-while-revalidate=300');
    return res.status(200).json({ quotes: memCache.data, updatedAt: memCache.at });
  }

  const settled = await Promise.all(list.map(sym => fetchOneChart(sym)));
  const quotes = {};
  settled.forEach(q => { if (q && q.ticker) quotes[q.ticker] = q; });

  if (Object.keys(quotes).length) {
    memCache = { key: cacheKey, at: Date.now(), data: quotes };
  }
  res.setHeader('Cache-Control', 's-maxage=90, stale-while-revalidate=300');
  return res.status(200).json({ quotes, updatedAt: Date.now() });
};
