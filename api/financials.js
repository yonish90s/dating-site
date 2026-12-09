// דוחות כספיים של חברה מה-SEC (נתונים רשמיים וחינמיים): הכנסות, רווח לפני מס, רווח נקי ותזרים מזומנים חופשי — לפי שנה ולפי רבעון.
// GET /api/financials?ticker=AAPL
// ה-SEC מבקש User-Agent עם פרטי קשר: מגדירים ב-Vercel את SEC_USER_AGENT (למשל "שם האתר contact@example.com").
const UA = () => process.env.SEC_USER_AGENT || 'ShitufRaayonot financials (https://dirtysecret.online)';

// מזהה SEC (CIK) לכל טיקר — נטען פעם ביום מהרשימה הרשמית
let tickerMap = { at: 0, map: null };
async function cikOf(ticker) {
  if (!tickerMap.map || Date.now() - tickerMap.at > 864e5) {
    const r = await fetch('https://www.sec.gov/files/company_tickers.json', { headers: { 'User-Agent': UA() } });
    if (!r.ok) throw new Error('tickers ' + r.status);
    const j = await r.json(), map = {};
    Object.values(j).forEach(x => { if (x && x.ticker) map[String(x.ticker).toUpperCase()] = { cik: x.cik_str, name: x.title }; });
    tickerMap = { at: Date.now(), map };
  }
  const t = ticker.toUpperCase();
  return tickerMap.map[t] || tickerMap.map[t.replace('-', '.')] || tickerMap.map[t.replace('.', '-')] || tickerMap.map[t.replace(/-.*$/, '')] || null;
}

// לכל מדד: רשימת מושגים חלופיים (US-GAAP לחברות אמריקאיות, IFRS לזרות). הראשון שיש לו נתונים — נבחר
const CONCEPTS = {
  revenue: [['us-gaap', 'Revenues'], ['us-gaap', 'RevenueFromContractWithCustomerExcludingAssessedTax'], ['us-gaap', 'RevenueFromContractWithCustomerIncludingAssessedTax'], ['us-gaap', 'SalesRevenueNet'], ['us-gaap', 'RevenuesNetOfInterestExpense'], ['ifrs-full', 'Revenue']],
  earnings: [['us-gaap', 'IncomeLossFromContinuingOperationsBeforeIncomeTaxesExtraordinaryItemsNoncontrollingInterest'], ['us-gaap', 'IncomeLossFromContinuingOperationsBeforeIncomeTaxesMinorityInterestAndIncomeLossFromEquityMethodInvestments'], ['us-gaap', 'IncomeLossFromContinuingOperationsBeforeIncomeTaxesDomestic'], ['us-gaap', 'OperatingIncomeLoss'], ['ifrs-full', 'ProfitLossBeforeTax']],
  netIncome: [['us-gaap', 'NetIncomeLoss'], ['us-gaap', 'ProfitLoss'], ['ifrs-full', 'ProfitLossAttributableToOwnersOfParent'], ['ifrs-full', 'ProfitLoss']],
  opCash: [['us-gaap', 'NetCashProvidedByUsedInOperatingActivities'], ['us-gaap', 'NetCashProvidedByUsedInOperatingActivitiesContinuingOperations'], ['ifrs-full', 'CashFlowsFromUsedInOperatingActivities']],
  capex: [['us-gaap', 'PaymentsToAcquirePropertyPlantAndEquipment'], ['us-gaap', 'PaymentsToAcquireProductiveAssets'], ['ifrs-full', 'PurchaseOfPropertyPlantAndEquipmentClassifiedAsInvestingActivities']],
  // דוח רווח והפסד מלא — בשביל מפת הרווחים (Sankey)
  costRev: [['us-gaap', 'CostOfRevenue'], ['us-gaap', 'CostOfGoodsAndServicesSold'], ['us-gaap', 'CostOfGoodsSold'], ['us-gaap', 'CostOfServices'], ['ifrs-full', 'CostOfSales']],
  gross: [['us-gaap', 'GrossProfit'], ['ifrs-full', 'GrossProfit']],
  opIncome: [['us-gaap', 'OperatingIncomeLoss'], ['ifrs-full', 'ProfitLossFromOperatingActivities']],
  opex: [['us-gaap', 'OperatingExpenses'], ['us-gaap', 'CostsAndExpenses']],
  rnd: [['us-gaap', 'ResearchAndDevelopmentExpense'], ['us-gaap', 'ResearchAndDevelopmentExpenseExcludingAcquiredInProcessCost'], ['ifrs-full', 'ResearchAndDevelopmentExpense']],
  sga: [['us-gaap', 'SellingGeneralAndAdministrativeExpense'], ['ifrs-full', 'SellingGeneralAndAdministrativeExpense']],
  sm: [['us-gaap', 'SellingAndMarketingExpense'], ['us-gaap', 'SellingExpense']],
  ga: [['us-gaap', 'GeneralAndAdministrativeExpense']],
  pretax: [['us-gaap', 'IncomeLossFromContinuingOperationsBeforeIncomeTaxesExtraordinaryItemsNoncontrollingInterest'], ['us-gaap', 'IncomeLossFromContinuingOperationsBeforeIncomeTaxesMinorityInterestAndIncomeLossFromEquityMethodInvestments'], ['ifrs-full', 'ProfitLossBeforeTax']],
  tax: [['us-gaap', 'IncomeTaxExpenseBenefit'], ['ifrs-full', 'IncomeTaxExpenseContinuingOperations']]
};
const IS_KEYS = ['costRev', 'gross', 'opIncome', 'opex', 'rnd', 'sga', 'sm', 'ga', 'pretax', 'tax'];
const DAY = 864e5, days = (a, b) => Math.round((new Date(b) - new Date(a)) / DAY);

// עובדות של מושג אחד (במטבע הדוח) → שנים (תקופה של ~12 חודשים) ורבעונים (3 חודשים, או הפרש בין תקופות מצטברות)
function series(facts, pair) {
  const node = facts && facts[pair[0]] && facts[pair[0]][pair[1]];
  if (!node || !node.units) return null;
  const unit = Object.keys(node.units).find(u => /^[A-Z]{3}$/.test(u));
  if (!unit) return null;
  const rows = node.units[unit].filter(f => f.start && f.end && typeof f.val === 'number' && /^(10-K|10-Q|20-F|40-F|6-K)/.test(f.form || ''));
  if (!rows.length) return null;
  // אותה תקופה מופיעה בכמה דוחות — לוקחים את הדיווח האחרון (כולל תיקונים)
  const byPeriod = new Map();
  rows.forEach(f => { const k = f.start + '|' + f.end, o = byPeriod.get(k); if (!o || String(f.filed) > String(o.filed)) byPeriod.set(k, f); });
  const all = [...byPeriod.values()];
  const yearly = {}, quarterly = {};
  all.forEach(f => { const d = days(f.start, f.end); if (d >= 350 && d <= 380) yearly[f.end] = f.val; else if (d >= 80 && d <= 100) quarterly[f.end] = f.val; });
  // רבעונים חסרים (בעיקר בתזרים, שמדווח מצטבר מתחילת השנה): הפרש בין תקופות מצטברות עם אותה התחלה
  const byStart = {};
  all.forEach(f => { (byStart[f.start] = byStart[f.start] || []).push(f); });
  Object.values(byStart).forEach(list => {
    list.sort((a, b) => a.end < b.end ? -1 : 1);
    for (let i = 1; i < list.length; i++) {
      const prev = list[i - 1], cur = list[i], gap = days(prev.end, cur.end);
      if (gap >= 80 && gap <= 100 && quarterly[cur.end] === undefined) quarterly[cur.end] = cur.val - prev.val;
    }
  });
  return { unit, yearly, quarterly };
}
// חברות מחליפות מושג לאורך השנים (למשל Revenues → RevenueFromContract…): מאחדים, ובכל תקופה גובר המושג הראשון ברשימה.
// רק מושגים באותו מטבע של הראשון שנמצא
function pick(facts, key) {
  let out = null;
  for (const pair of CONCEPTS[key]) {
    const s = series(facts, pair);
    if (!s) continue;
    if (!out) { out = { unit: s.unit, yearly: { ...s.yearly }, quarterly: { ...s.quarterly } }; continue; }
    if (s.unit !== out.unit) continue;
    ['yearly', 'quarterly'].forEach(p => Object.keys(s[p]).forEach(end => { if (out[p][end] === undefined) out[p][end] = s[p][end]; }));
  }
  return out;
}
// שם התקופה בשנת הכספים של החברה (למשל "Q3 FY26"): לפי הדיווח המקורי (הראשון) של כל תקופה
function fiscalLabels(facts) {
  const out = {};
  [...CONCEPTS.revenue, ...CONCEPTS.netIncome].forEach(pair => {
    const node = facts && facts[pair[0]] && facts[pair[0]][pair[1]];
    if (!node || !node.units) return;
    Object.values(node.units).forEach(rows => rows.forEach(f => {
      if (!f.start || !f.end || !f.fy || !f.fp || !/^(10-K|10-Q|20-F|40-F)/.test(f.form || '')) return;
      const d = days(f.start, f.end), type = d >= 350 && d <= 380 ? 'y' : d >= 80 && d <= 100 ? 'q' : null;
      if (!type) return;
      const k = type + '|' + f.end, o = out[k];
      if (!o || String(f.filed) < o.filed) out[k] = { filed: String(f.filed), fy: f.fy, fp: f.fp };
      if (type === 'y' && f.fp === 'FY') { const kq = 'q|' + f.end, oq = out[kq]; if (!oq || (oq.fp === 'FY' && String(f.filed) < oq.filed)) out[kq] = { filed: String(f.filed), fy: f.fy, fp: 'Q4' }; }
    }));
  });
  const lbl = {};
  Object.keys(out).forEach(k => { const o = out[k], yy = 'FY' + String(o.fy).slice(-2); lbl[k] = k[0] === 'y' ? yy : (/^Q[1-4]$/.test(o.fp) ? o.fp : 'Q4') + ' ' + yy; });
  return lbl;
}
const toList = (obj, minDate) => Object.keys(obj || {}).filter(e => !minDate || e >= minDate).sort().map(end => ({ end, val: obj[end] }));

let cache = new Map();
module.exports = async function handler(req, res) {
  // נתונים ציבוריים (דוחות SEC) — מותר לכל כתובת לקרוא. כותרת קבועה, כדי שהמטמון של Vercel לא יגיש תשובה בלי הרשאה לכתובת אחרת
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'method_not_allowed' });
  const ticker = String((req.query && req.query.ticker) || '').trim().toUpperCase();
  if (!/^[A-Z0-9.\-]{1,10}$/.test(ticker)) return res.status(400).json({ error: 'bad_ticker' });

  const hit = cache.get(ticker);
  if (hit && Date.now() - hit.at < 6 * 3600e3) { res.setHeader('Cache-Control', 's-maxage=21600, stale-while-revalidate=86400'); return res.json(hit.data); }
  try {
    const co = await cikOf(ticker);
    if (!co) return res.status(404).json({ error: 'not_found' });
    const r = await fetch(`https://data.sec.gov/api/xbrl/companyfacts/CIK${String(co.cik).padStart(10, '0')}.json`, { headers: { 'User-Agent': UA() } });
    if (!r.ok) return res.status(r.status === 404 ? 404 : 502).json({ error: 'sec_' + r.status });
    const j = await r.json(), facts = j.facts || {};
    const s = {}; Object.keys(CONCEPTS).forEach(k => { s[k] = pick(facts, k); });
    // תזרים מזומנים חופשי = תזרים מפעילות שוטפת פחות השקעה ברכוש קבוע
    const fcf = { yearly: {}, quarterly: {} };
    if (s.opCash) ['yearly', 'quarterly'].forEach(p => Object.keys(s.opCash[p]).forEach(end => {
      const cx = s.capex && s.capex[p][end]; fcf[p][end] = s.opCash[p][end] - (typeof cx === 'number' ? Math.abs(cx) : 0);
    }));
    const minY = '1990-01-01', minQ = (new Date(Date.now() - 10 * 365 * DAY)).toISOString().slice(0, 10);
    const pack = obj => obj ? { yearly: toList(obj.yearly, minY), quarterly: toList(obj.quarterly, minQ) } : { yearly: [], quarterly: [] };
    const data = {
      ticker, name: j.entityName || co.name, currency: (s.revenue && s.revenue.unit) || (s.netIncome && s.netIncome.unit) || 'USD', source: 'SEC EDGAR',
      revenue: pack(s.revenue), earnings: pack(s.earnings), netIncome: pack(s.netIncome), fcf: pack(fcf),
      is: Object.fromEntries(IS_KEYS.map(k => [k, pack(s[k])])),
      fiscal: fiscalLabels(facts)
    };
    cache.set(ticker, { at: Date.now(), data });
    if (cache.size > 60) cache = new Map([...cache].slice(-40));
    res.setHeader('Cache-Control', 's-maxage=21600, stale-while-revalidate=86400');
    return res.json(data);
  } catch (e) {
    return res.status(500).json({ error: 'server_error' });
  }
};
