// עזרים לעבודה עם עץ JSON בסגנון Firebase Realtime Database

export const splitPath = p => String(p || '').split('/').filter(Boolean);
export const joinPath = (a, b) => (a ? (b ? a + '/' + b : a) : b);
export const parentPath = p => { const i = p.lastIndexOf('/'); return i < 0 ? '' : p.slice(0, i); };
export const isAncestorOrSelf = (a, b) => a === '' || a === b || b.startsWith(a + '/'); // a מעל b
export function ancestors(p) { // כל האבות (בלי p עצמו), כולל ''
  const parts = splitPath(p), out = [''];
  for (let i = 1; i < parts.length; i++) out.push(parts.slice(0, i).join('/'));
  return parts.length ? out : [];
}

const BAD_KEY = /[.#$\[\]\/\x00-\x1f\x7f]/;
export function checkKey(k) {
  if (!k || BAD_KEY.test(k) || k.length > 768) throw Object.assign(new Error('Invalid key: ' + k), { code: 'INVALID_KEY' });
}

// מנרמל ערך לכתיבה: מסיר null, אובייקטים ריקים, ממיר מערכים לאובייקטים עם מפתחות מספריים
export function normalize(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'number') { if (!Number.isFinite(v)) throw Object.assign(new Error('Invalid number'), { code: 'INVALID' }); return v; }
  if (typeof v === 'string' || typeof v === 'boolean') return v;
  if (typeof v === 'object') {
    if (v['.sv'] !== undefined) return v; // ערך שרת — נפתר מאוחר יותר
    if ('.value' in v) return normalize(v['.value']);
    const out = {};
    let any = false;
    for (const [k, x] of Object.entries(v)) {
      if (k === '.priority') continue;
      checkKey(k);
      const n = normalize(x);
      if (n !== null) { out[k] = n; any = true; }
    }
    return any ? out : null;
  }
  throw Object.assign(new Error('Invalid value type'), { code: 'INVALID' });
}

export function getIn(v, rel) {
  for (const k of splitPath(rel)) {
    if (v === null || v === undefined || typeof v !== 'object') return null;
    v = v[k];
  }
  return v === undefined ? null : v;
}

// מחזיר עותק של base עם value בנתיב rel (null = מחיקה)
export function setIn(base, rel, value) {
  const parts = splitPath(rel);
  if (!parts.length) return value;
  const root = base !== null && typeof base === 'object' ? { ...base } : {};
  let cur = root;
  for (let i = 0; i < parts.length - 1; i++) {
    const k = parts[i];
    const nx = cur[k] !== null && typeof cur[k] === 'object' ? { ...cur[k] } : {};
    cur[k] = nx; cur = nx;
  }
  const last = parts[parts.length - 1];
  if (value === null) delete cur[last]; else cur[last] = value;
  return prune(root);
}
function prune(v) {
  if (v === null || typeof v !== 'object') return v;
  for (const k of Object.keys(v)) { const p = prune(v[k]); if (p === null) delete v[k]; else v[k] = p; }
  return Object.keys(v).length ? v : null;
}

// משטח ערך לעלים: [[path, jsonValue], ...]
export function flatten(path, v, out = []) {
  if (v === null || v === undefined) return out;
  if (typeof v === 'object') { for (const [k, x] of Object.entries(v)) flatten(joinPath(path, k), x, out); return out; }
  out.push([path, v]);
  return out;
}

// בונה ערך מעלים (שורות ממוינות לפי path) יחסית ל-base
export function build(base, rows) {
  let root;
  for (const [p, raw] of rows) {
    const v = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (p === base) return v;
    const rel = base ? p.slice(base.length + 1) : p;
    const parts = rel.split('/');
    if (root === undefined) root = {};
    let cur = root;
    for (let i = 0; i < parts.length - 1; i++) { const k = parts[i]; if (typeof cur[k] !== 'object' || cur[k] === null) cur[k] = {}; cur = cur[k]; }
    cur[parts[parts.length - 1]] = v;
  }
  return root === undefined ? null : root;
}

// כמו val() של Firebase: אובייקט עם מפתחות 0..n צפופים מספיק הופך למערך
export function exportVal(v) {
  if (v === null || typeof v !== 'object') return v;
  const keys = Object.keys(v);
  let allInt = keys.length > 0, max = -1;
  for (const k of keys) {
    if (!/^(0|[1-9][0-9]{0,8})$/.test(k)) { allInt = false; break; }
    max = Math.max(max, Number(k));
  }
  if (allInt && max < 2 * keys.length) {
    const arr = new Array(max + 1).fill(null);
    for (const k of keys) arr[Number(k)] = exportVal(v[k]);
    return arr;
  }
  const out = {};
  for (const k of keys.sort(keyCompare)) out[k] = exportVal(v[k]);
  return out;
}
// סדר מפתחות כמו Firebase: מספרים שלמים קודם (מספרית), אחר כך מחרוזות לקסיקוגרפית
export function keyCompare(a, b) {
  const ai = /^-?(0|[1-9][0-9]{0,8})$/.test(a), bi = /^-?(0|[1-9][0-9]{0,8})$/.test(b);
  if (ai && bi) return Number(a) - Number(b);
  if (ai) return -1; if (bi) return 1;
  return a < b ? -1 : a > b ? 1 : 0;
}

export function deepEqual(a, b) {
  if (a === b) return true;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  return ka.every(k => deepEqual(a[k], b[k]));
}
