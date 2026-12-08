// מוציא קבצים שמוטמעים כ-data:...;base64 מתוך הנתונים ושומר אותם ב-R2.
// במקומם נשמרת כתובת קצרה /media/<sha256>.<ext>. זה חוסך את רוב נפח המסד ומאיץ טעינה.
// תומך גם בגרסה מקודדת (encodeURIComponent) שמופיעה בתוך data-photos-json בתוכן העמודים.

const MIN_BYTES = 2048;                // קבצים קטנים יותר נשארים בתוך הנתונים
const MAX_BYTES = 15 * 1024 * 1024;    // תקרה לקובץ בודד
const EXT = {
  'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg', 'image/avif': 'avif',
  'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/wav': 'wav', 'audio/aac': 'aac',
  'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov', 'application/pdf': 'pdf'
};
const RAW = /data:((?:image|audio|video|application)\/[a-zA-Z0-9.+-]+)(?:;[a-zA-Z0-9=.-]+)*;base64,([A-Za-z0-9+/]+={0,2})/g;
const ENC = /data%3A((?:image|audio|video|application)%2F[a-zA-Z0-9.+-]+)(?:%3B[a-zA-Z0-9=.-]+)*%3Bbase64%2C((?:[A-Za-z0-9]|%2B|%2F|%3D)+)/g;

function b64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
async function sha256Hex(bytes) {
  const h = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export function hasInlineMedia(v) {
  if (typeof v === 'string') return v.length >= MIN_BYTES && (v.includes('data:') || v.includes('data%3A'));
  if (v && typeof v === 'object') return Object.values(v).some(hasInlineMedia);
  return false;
}

// מחזיר עותק של הערך עם קישורי /media במקום data URLs
export async function extractMedia(value, bucket) {
  if (!bucket || !hasInlineMedia(value)) return value;
  const cache = new Map();
  const store = async (mime, b64) => {
    const key0 = mime + ':' + b64.length + ':' + b64.slice(0, 64) + b64.slice(-64);
    if (cache.has(key0)) return cache.get(key0);
    const bytes = b64ToBytes(b64);
    if (bytes.length > MAX_BYTES) return null;
    const ext = EXT[mime.toLowerCase()] || 'bin';
    const key = (await sha256Hex(bytes)) + '.' + ext;
    const head = await bucket.head(key);
    if (!head) await bucket.put(key, bytes, { httpMetadata: { contentType: mime, cacheControl: 'public, max-age=31536000, immutable' } });
    const url = '/media/' + key;
    cache.set(key0, url);
    return url;
  };
  const fixString = async s => {
    if (s.length < MIN_BYTES) return s;
    let out = s;
    if (s.includes('data:')) {
      const reps = [];
      for (const m of s.matchAll(RAW)) if (m[0].length >= MIN_BYTES) reps.push(m);
      for (const m of reps) {
        try { const url = await store(m[1], m[2]); if (url) out = out.split(m[0]).join(url); } catch (e) {}
      }
    }
    if (out.includes('data%3A')) {
      const reps = [];
      for (const m of out.matchAll(ENC)) if (m[0].length >= MIN_BYTES) reps.push(m);
      for (const m of reps) {
        try {
          const url = await store(decodeURIComponent(m[1]), decodeURIComponent(m[2]));
          if (url) out = out.split(m[0]).join(encodeURIComponent(url));
        } catch (e) {}
      }
    }
    return out;
  };
  const walk = async v => {
    if (typeof v === 'string') return fixString(v);
    if (v && typeof v === 'object') {
      if (v['.sv'] !== undefined) return v;
      const out = Array.isArray(v) ? [] : {};
      for (const [k, x] of Object.entries(v)) out[k] = await walk(x);
      return out;
    }
    return v;
  };
  return walk(value);
}
