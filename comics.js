// קומיקס: לשונית, עמוד כריכות, קריאה בגלילה, והעלאה/עריכה/מחיקה למנהל בלבד (השרת אוכף: website/comics)
// אותו קורא משמש גם למודעות: לחיצה על מודעה פותחת אותה על כל המסך (window.rentOpen)
// קומיקס לדוגמה: קבצים ב-/comics/<id>/1.webp… ורשימה ב-/comics/index.json. קישור ישיר: /?comic=<id>
import { getDatabase, ref, set, update, onValue } from '/fb/firebase-database.js';
import { getAuth, onAuthStateChanged } from '/fb/firebase-auth.js';

const db = getDatabase();
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const auth = getAuth();
let adminUid = '';   // אותו מזהה שהשרת בודק לפיו
const admin = () => !!(adminUid && auth.currentUser && auth.currentUser.uid === adminUid);
const toast = t => window.showCopyToast && window.showCopyToast(t);
const okUrl = u => /^(\/media\/[\w.-]+|\/comics\/[\w./-]+|https:\/\/|data:image\/)/.test(u || '');
const MAX_PAGES = 40;

const CSS = `@layer comics{
.cx-page{padding:18px 16px 40px!important;max-width:1180px!important;margin:0 auto!important;direction:rtl!important;box-sizing:border-box!important}
.cx-bar{display:flex!important;justify-content:space-between!important;align-items:center!important;gap:12px!important;margin:0 0 16px!important}
.cx-bar h1{font-size:22px!important;font-weight:800!important;color:#f1ece4!important;margin:0!important}
.cx-b{display:inline-flex!important;align-items:center!important;justify-content:center!important;min-height:44px!important;padding:0 18px!important;border-radius:12px!important;border:0!important;background:#e6c068!important;color:#1b1712!important;-webkit-text-fill-color:#1b1712!important;font:inherit!important;font-size:15px!important;font-weight:700!important;cursor:pointer!important}
.cx-b.g{background:transparent!important;border:1px solid #54493c!important;color:#e8e1d8!important;-webkit-text-fill-color:#e8e1d8!important}
.cx-b.d{background:transparent!important;border:1px solid #7a3a34!important;color:#ff9d92!important;-webkit-text-fill-color:#ff9d92!important}
.cx-b:disabled{opacity:.5!important;cursor:default!important}
.cx-grid{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(150px,1fr))!important;gap:20px 14px!important}
@media(min-width:900px){.cx-grid{grid-template-columns:repeat(auto-fill,minmax(200px,1fr))!important;gap:28px 22px!important}}
.cx-c{display:block!important;text-align:right!important;background:none!important;border:0!important;padding:0!important;margin:0!important;font:inherit!important;color:#f1ece4!important;cursor:pointer!important;min-width:0!important;width:100%!important;height:auto!important}
.cx-c .cx-cv{display:block!important;aspect-ratio:3/4!important;border-radius:14px!important;overflow:hidden!important;background:#2a241e!important;position:relative!important}
.cx-c img{width:100%!important;height:100%!important;object-fit:cover!important;display:block!important;transition:transform .35s ease!important}
.cx-c b{display:block!important;margin-top:9px!important;font-size:16px!important;font-weight:700!important;line-height:1.35!important;color:#f1ece4!important;-webkit-text-fill-color:#f1ece4!important}
.cx-c small{display:block!important;font-size:13px!important;line-height:1.4!important;color:#b9ad9c!important;-webkit-text-fill-color:#b9ad9c!important}
.cx-c:focus-visible .cx-cv,.cx-b:focus-visible,#cx-r button:focus-visible{outline:3px solid #e6c068!important;outline-offset:3px!important}
.cx-empty{color:#b9ad9c!important;font-size:16px!important;padding:40px 0!important;text-align:center!important}
#cx-r{position:fixed!important;inset:0!important;z-index:2147481000!important;background:#12100e!important;overflow-y:auto!important;overscroll-behavior:contain!important;direction:rtl!important;-webkit-overflow-scrolling:touch!important}
#cx-r:focus{outline:none!important}
.tw-post[data-id^="pic"] .tw-media>img{object-fit:cover!important}
#cx-r .cx-top{position:sticky!important;top:0!important;z-index:2!important;display:flex!important;align-items:center!important;gap:12px!important;height:56px!important;padding:0 14px!important;background:rgba(18,16,14,.94)!important;box-sizing:border-box!important}
#cx-r .cx-top b{flex:1!important;min-width:0!important;font-size:16px!important;color:#f1ece4!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}
#cx-r .cx-top span{font-size:14px!important;color:#b9ad9c!important;font-variant-numeric:tabular-nums!important}
#cx-r .cx-x{width:44px!important;height:44px!important;min-width:44px!important;border-radius:50%!important;border:0!important;background:#2a241e!important;color:#f1ece4!important;-webkit-text-fill-color:#f1ece4!important;font-size:17px!important;cursor:pointer!important;padding:0!important}
#cx-r .cx-pr{position:absolute!important;inset-inline:0!important;bottom:0!important;height:3px!important;background:#e6c068!important;transform-origin:right!important;transform:scaleX(0)}
#cx-r .cx-pgs{max-width:720px!important;margin:0 auto!important}
#cx-r .cx-pgs img{display:block!important;width:100%!important;height:auto!important;margin:0 0 6px!important;background:#221d18!important}
#cx-r.ad .cx-pgs{max-width:none!important}
#cx-r.ad .cx-pg{overflow-x:auto!important;overflow-y:hidden!important;text-align:center!important;margin:0 0 6px!important;background:#0d0b0a!important;scrollbar-width:none!important}
#cx-r.ad .cx-pgs img{width:auto!important;max-width:100%!important;max-height:calc(100svh - 56px)!important;margin:0 auto!important;background:none!important}
#cx-r.ad .cx-pg.one{display:flex!important;align-items:center!important;min-height:calc(76svh - 56px)!important}
#cx-r.ad h2{font-size:24px!important;font-weight:800!important;line-height:1.3!important;color:#f1ece4!important;margin:0 0 4px!important}
#cx-r.ad .cx-meta{color:#b9ad9c!important;font-size:15px!important;margin:0 0 14px!important}
#cx-r.ad .cx-end{text-align:right!important;padding-top:20px!important}
#cx-r.ad .cx-end p.cx-d{white-space:pre-wrap!important;line-height:1.65!important}
#cx-r.ad .cx-acts{justify-content:flex-start!important;margin-top:18px!important}
@media(max-width:900px){#cx-r.ad .cx-pgs img{width:100%!important;height:auto!important;max-height:none!important}
#cx-r.ad .cx-pg.wide{direction:ltr!important}#cx-r.ad .cx-pg.wide img{width:auto!important;max-width:none!important;height:var(--h)!important}}
#cx-r .cx-end{max-width:720px!important;margin:0 auto!important;padding:28px 16px 60px!important;text-align:center!important;color:#f1ece4!important}
#cx-r .cx-end p{margin:0 0 16px!important;font-size:17px!important;color:#f1ece4!important}
#cx-r .cx-acts{display:flex!important;gap:10px!important;justify-content:center!important;flex-wrap:wrap!important}
#cx-f{position:fixed!important;inset:0!important;z-index:2147482000!important;background:rgba(10,8,6,.72)!important;display:flex!important;align-items:center!important;justify-content:center!important;padding:16px!important;box-sizing:border-box!important;direction:rtl!important}
#cx-f form{background:#221e1a!important;border:1px solid #453c32!important;border-radius:20px!important;width:100%!important;max-width:560px!important;max-height:92%!important;overflow:auto!important;padding:20px!important;box-sizing:border-box!important;display:grid!important;gap:14px!important}
#cx-f h2{margin:0!important;font-size:20px!important;color:#f1ece4!important}
#cx-f label{display:grid!important;gap:6px!important;font-size:14px!important;color:#cfc4b5!important}
#cx-f input[type=text],#cx-f textarea{font:inherit!important;font-size:16px!important;color:#f1ece4!important;-webkit-text-fill-color:#f1ece4!important;background:#2a241e!important;border:1px solid #453c32!important;border-radius:12px!important;padding:12px!important;width:100%!important;box-sizing:border-box!important}
#cx-f .cx-drop{border:2px dashed #6b5b45!important;border-radius:14px!important;padding:22px 12px!important;text-align:center!important;font-size:16px!important;font-weight:700!important;color:#e6c068!important;cursor:pointer!important;justify-items:center!important}
#cx-f .cx-drop input{position:absolute!important;opacity:0!important;width:1px!important;height:1px!important}
#cx-f .cx-ths{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(92px,1fr))!important;gap:10px!important}
#cx-f .cx-th{position:relative!important}
#cx-f .cx-th img{width:100%!important;aspect-ratio:3/4!important;object-fit:cover!important;border-radius:10px!important;display:block!important}
#cx-f .cx-th i{position:absolute!important;top:6px!important;right:6px!important;background:#12100e!important;color:#fff!important;font-style:normal!important;font-size:12px!important;font-weight:700!important;border-radius:8px!important;padding:2px 7px!important}
#cx-f .cx-th div{display:flex!important;justify-content:space-between!important;margin-top:4px!important}
#cx-f .cx-th button{width:30px!important;height:32px!important;min-width:0!important;min-height:0!important;padding:0!important;border-radius:8px!important;border:0!important;background:#322b25!important;color:#f1ece4!important;-webkit-text-fill-color:#f1ece4!important;font-size:15px!important;cursor:pointer!important}
#cx-f .cx-row{display:flex!important;gap:10px!important}
#cx-f .cx-m{margin:0!important;font-size:14px!important;color:#ffb3a8!important;min-height:18px!important}
@media(max-width:900px){#m-top .mt-tabs{gap:0!important}#m-top .mt-tabs>button{padding-inline:9px!important}}
@media(prefers-reduced-motion:reduce){.cx-c img{transition:none!important}}
@media(hover:hover){.cx-c:hover img{transform:scale(1.03)!important}}
}`;
const st = document.createElement('style'); st.textContent = CSS; document.head.prepend(st);

let samples = [], live = {};
const list = () => {
  const own = Object.entries(live).filter(([, c]) => c && c.title && !c.hidden && !c.draft).map(([id, c]) => ({ id, title: c.title, desc: c.desc || '', t: c.t || 0, cover: c.cover, urls: Object.keys(c.pages || {}).sort().map(k => c.pages[k]).filter(okUrl) }));
  const demo = samples.filter(s => !(live[s.id] && (live[s.id].hidden || live[s.id].title))).map(s => ({ ...s, demo: true, cover: `/comics/${s.id}/cover.webp`, urls: Array.from({ length: s.pages }, (_, i) => `/comics/${s.id}/${i + 1}.webp`) }));
  return own.concat(demo).filter(c => c.urls.length).sort((a, b) => (a.demo ? 1 : 0) - (b.demo ? 1 : 0) || b.t - a.t);
};
const nPages = n => n === 1 ? 'עמוד אחד' : n + ' עמודים';

// ---------- עמוד הכריכות ----------
function html() {
  const l = list();
  return `<div class="cx-bar"><h1>קומיקס</h1>${admin() ? '<button type="button" class="cx-b" data-new>קומיקס חדש</button>' : ''}</div>` +
    (l.length ? `<div class="cx-grid">${l.map(c => `<button type="button" class="cx-c" data-c="${esc(c.id)}"><span class="cx-cv"><img src="${esc(okUrl(c.cover) ? c.cover : c.urls[0])}" alt="" loading="lazy" decoding="async"></span><b>${esc(c.title)}</b><small>${nPages(c.urls.length)}${c.demo ? ' · לדוגמה' : ''}</small></button>`).join('')}</div>` : '<p class="cx-empty">עדיין אין כאן קומיקס.</p>');
}
function paint() { const p = document.querySelector('.cx-page'); if (!p) return; const h = html(); if (p._h !== h) { p._h = h; p.innerHTML = h; } }
function open() {
  const m = document.getElementById('mainContent'); if (!m) return;
  window.__detailOpen = false;
  m.innerHTML = '<div class="cx-page"></div>'; paint();
  try { window.scrollTo(0, 0); m.scrollTop = 0; } catch (e) {}
  if (window.mtSync) setTimeout(() => { try { window.mtSync(); } catch (e) {} tabs(); }, 50);
}
document.addEventListener('click', e => {
  const c = e.target.closest && e.target.closest('.cx-page [data-c]'); if (c) { read(c.dataset.c); return; }
  if (e.target.closest && e.target.closest('.cx-page [data-new]')) form();
});

// ---------- קריאה: כל העמודים אחד מתחת לשני, נטענים רק כשמתקרבים אליהם ----------
let prevFocus = null, pushed = false;
function shut(fromPop) {
  const r = document.getElementById('cx-r'); if (!r) return;
  r.remove(); document.documentElement.style.removeProperty('overflow');
  if (pushed && !fromPop) { pushed = false; history.back(); } pushed = false;
  if (prevFocus && prevFocus.isConnected) prevFocus.focus();
}
function show(c, n, body, acts) {
  const old = document.getElementById('cx-r'); if (old) old.remove(); else prevFocus = document.activeElement;
  const r = document.createElement('div'); r.id = 'cx-r'; r.setAttribute('role', 'dialog'); r.setAttribute('aria-modal', 'true'); r.setAttribute('aria-label', c.title);
  r.innerHTML = `<div class="cx-top"><button type="button" class="cx-x" data-x aria-label="סגירה">✕</button><b>${esc(c.title)}</b>${n > 1 ? `<span dir="ltr">1 / ${n}</span>` : ''}<i class="cx-pr"></i></div>${body}`;
  r.addEventListener('click', e => { if (e.target.closest('[data-x]')) { shut(); return; } for (const k in acts) if (e.target.closest(`[data-${k}]`)) { acts[k](); return; } });
  const cnt = r.querySelector('.cx-top span'), pr = r.querySelector('.cx-pr'), pgs = [...r.querySelectorAll('.cx-pgs > *')];
  const onS = () => {
    const mid = r.scrollTop + r.clientHeight / 2; let k = 0; pgs.forEach((im, j) => { if (im.offsetTop <= mid) k = j; });
    if (cnt) cnt.textContent = `${k + 1} / ${n}`; pr.style.transform = `scaleX(${Math.min(1, r.scrollTop / Math.max(1, r.scrollHeight - r.clientHeight))})`;
  };
  r.addEventListener('scroll', onS, { passive: true });
  document.body.append(r); document.documentElement.style.setProperty('overflow', 'hidden', 'important');
  if (!pushed) { history.pushState({ comic: c.id }, ''); pushed = true; }
  r.tabIndex = -1; r.focus(); onS();
  return r;
}
function read(id) {
  const l = list(), i = l.findIndex(c => c.id === id), c = l[i]; if (!c) return;
  const next = l.length > 1 ? l[(i + 1) % l.length] : null, n = c.urls.length;
  show(c, n, `<div class="cx-pgs">${c.urls.map((u, k) => `<img src="${esc(u)}" width="900" height="1200" alt="עמוד ${k + 1} מתוך ${n}" ${k > 1 ? 'loading="lazy"' : ''} decoding="async">`).join('')}</div>
    <div class="cx-end"><p>${c.desc ? esc(c.desc) : 'סוף'}</p><div class="cx-acts">${next ? `<button type="button" class="cx-b" data-next>הבא: ${esc(next.title)}</button>` : ''}<button type="button" class="cx-b g" data-x>חזרה לקומיקס</button>${admin() ? '<button type="button" class="cx-b g" data-ed>עריכה</button><button type="button" class="cx-b d" data-del>מחיקה</button>' : ''}</div></div>`,
  { next: () => read(next.id), ed: () => form(c), del: () => del(c) });
}

// ---------- מודעה על כל המסך, באותו קורא. הכפתור "לעמוד המלא" פותח את העמוד הרגיל (ביקורות, שמירה ועוד) ----------
const pageOpen = window.rentOpen;
const after = fn => { shut(); setTimeout(fn, 120); };   // קודם נסגרת התצוגה וההיסטוריה חוזרת, ואז נפתח החלון הבא
function readAd(id) {
  const c = window.adViewData && window.adViewData(id, true); if (!c) return false;
  const ids = [...new Set([...document.querySelectorAll('.tw-feed-list [data-id]')].map(e => e.dataset.id))].filter(x => x !== id && window.adViewData(x));
  const all = [...new Set([...document.querySelectorAll('.tw-feed-list [data-id]')].map(e => e.dataset.id))], at = all.indexOf(id), nx = all.slice(at + 1).concat(all.slice(0, Math.max(0, at))).find(x => ids.includes(x)), nc = nx && window.adViewData(nx), n = c.images.length;
  const r = show(c, n, `<div class="cx-pgs">${c.images.map((u, k) => `<div class="cx-pg${n === 1 ? ' one' : ''}"><img src="${esc(u)}" alt="${esc(c.title)}${n > 1 ? `, תמונה ${k + 1} מתוך ${n}` : ''}" ${k > 1 ? 'loading="lazy"' : ''} decoding="async"></div>`).join('')}</div>
    <div class="cx-end"><h2>${esc(c.title)}</h2><p class="cx-meta">${[c.site ? '' : c.owner, c.city, c.when].filter(Boolean).map(esc).join(' · ')}${c.price ? ' · ' + c.price : ''}</p>${c.desc ? `<p class="cx-d">${esc(c.desc)}</p>` : ''}${c.credit || ''}${c.modEdit ? '<p class="cx-meta">נערך על ידי צוות האתר</p>' : ''}
    <div class="cx-acts">${!c.site && !c.mine ? '<button type="button" class="cx-b" data-msg>שליחת הודעה</button>' : ''}${nc ? `<button type="button" class="cx-b${c.site || c.mine ? '' : ' g'}" data-next>הבא: ${esc(nc.title)}</button>` : ''}${c.canEdit ? '<button type="button" class="cx-b g" data-ed>עריכה</button>' : ''}<button type="button" class="cx-b g" data-page>לעמוד המלא</button>${c.mine ? '' : '<button type="button" class="cx-b g" data-rep>דיווח</button>'}</div></div>`,
  { next: () => readAd(nx), msg: () => after(() => window.messageUploader(c.id, c.title, c.uid, c.owner)), ed: () => after(() => window.adEditOpen(c.id)), page: () => after(() => pageOpen(c.id)), rep: () => after(() => window.postReportOpen(c.id, c.title)) });
  r.classList.add('ad');
  // תמונה רחבה מאוד: בנייד מוצגת גדולה וגוללים אותה לצדדים
  r.querySelectorAll('.cx-pg img').forEach(im => { const f = () => { if (im.naturalWidth > im.naturalHeight * 1.5) { const p = im.parentElement; p.classList.add('wide'); p.style.setProperty('--h', Math.min(innerHeight * .66, im.naturalHeight * 1.25) + 'px'); p.scrollLeft = (p.scrollWidth - p.clientWidth) / 2; } }; if (im.complete && im.naturalWidth) f(); else im.addEventListener('load', f); });
  return true;
}
if (typeof pageOpen === 'function') window.rentOpen = id => { if (!readAd(id)) pageOpen(id); };

window.addEventListener('popstate', e => { if (document.getElementById('cx-r')) { e.stopImmediatePropagation(); shut(true); } }, true);
document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (document.getElementById('cx-f')) closeForm(); else if (document.getElementById('cx-r')) shut(); });

// ---------- מנהל: העלאה, עריכה, מחיקה ----------
async function del(c) {
  if (!confirm(`למחוק את הקומיקס "${c.title}"? אי אפשר לשחזר.`)) return;
  try { await set(ref(db, 'website/comics/' + c.id), c.demo ? { hidden: true, t: Date.now() } : null); shut(); toast('הקומיקס נמחק'); } catch (e) { toast('המחיקה נכשלה'); }
}
async function shrink(file, w, q) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => { throw new Error('לא הצלחנו לקרוא את התמונה ' + file.name); });
  const k = Math.min(1, w / bmp.width, 4000 / bmp.height), cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
  const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(bmp, 0, 0, cv.width, cv.height); if (bmp.close) bmp.close();
  let u = cv.toDataURL('image/webp', q); if (!u.startsWith('data:image/webp')) u = cv.toDataURL('image/jpeg', q);
  return u;
}
let picks = [], busy = false;
function closeForm() { if (busy) return; picks.forEach(p => URL.revokeObjectURL(p.u)); picks = []; const f = document.getElementById('cx-f'); if (f) f.remove(); }
function form(c) {
  if (!admin()) return;
  closeForm();
  const d = document.createElement('div'); d.id = 'cx-f'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'cx-h');
  d.innerHTML = `<form novalidate><h2 id="cx-h">${c ? 'עריכת קומיקס' : 'קומיקס חדש'}</h2>
    ${c ? '' : '<label class="cx-drop">בחירת עמודים<small>אפשר לבחור כמה תמונות יחד. הסדר לפי שם הקובץ, והראשונה היא הכריכה.</small><input type="file" accept="image/*" multiple></label><div class="cx-ths"></div>'}
    <label>שם הקומיקס<input type="text" name="title" maxlength="80" value="${esc(c ? c.title : '')}"></label>
    <label>משפט אחד עליו (לא חובה)<input type="text" name="desc" maxlength="200" value="${esc(c ? c.desc : '')}"></label>
    <p class="cx-m" role="status"></p>
    <div class="cx-row"><button class="cx-b" type="submit">${c ? 'שמירה' : 'פרסום'}</button><button class="cx-b g" type="button" data-cl>ביטול</button></div></form>`;
  document.body.append(d);
  const f = d.querySelector('form'), msg = d.querySelector('.cx-m'), ths = d.querySelector('.cx-ths'), go = f.querySelector('[type=submit]');
  const draw = () => { ths.innerHTML = picks.map((p, i) => `<div class="cx-th"><img src="${p.u}" alt=""><i>${i ? i + 1 : 'כריכה'}</i><div><button type="button" data-mv="-1" data-i="${i}" aria-label="הקדמה"${i ? '' : ' disabled'}>→</button><button type="button" data-rm="${i}" aria-label="הסרה">✕</button><button type="button" data-mv="1" data-i="${i}" aria-label="דחייה"${i < picks.length - 1 ? '' : ' disabled'}>←</button></div></div>`).join(''); };
  d.addEventListener('change', e => {
    if (e.target.type !== 'file') return;
    const fs = [...e.target.files].filter(x => x.type.startsWith('image/')).sort((a, b) => a.name.localeCompare(b.name, 'he', { numeric: true })); e.target.value = '';
    picks = picks.concat(fs.map(x => ({ f: x, u: URL.createObjectURL(x) })));
    msg.textContent = picks.length > MAX_PAGES ? `אפשר עד ${MAX_PAGES} עמודים בקומיקס` : ''; picks.splice(MAX_PAGES).forEach(p => URL.revokeObjectURL(p.u)); draw();
  });
  d.addEventListener('click', e => {
    if (busy) return;
    const mv = e.target.closest('[data-mv]'), rm = e.target.closest('[data-rm]');
    if (e.target === d || e.target.closest('[data-cl]')) closeForm();
    else if (mv) { const i = +mv.dataset.i, j = i + +mv.dataset.mv; if (picks[j]) { [picks[i], picks[j]] = [picks[j], picks[i]]; draw(); } }
    else if (rm) { URL.revokeObjectURL(picks.splice(+rm.dataset.rm, 1)[0].u); draw(); }
  });
  f.addEventListener('submit', async e => {
    e.preventDefault(); if (busy) return;
    const title = f.title.value.trim(), desc = f.desc.value.trim();
    if (!c && !picks.length) { msg.textContent = 'צריך לבחור לפחות עמוד אחד'; return; }
    if (title.length < 2) { msg.textContent = 'צריך לכתוב שם לקומיקס'; f.title.focus(); return; }
    busy = true; go.disabled = true; let id = '';
    try {
      if (c && c.demo) await set(ref(db, 'website/comics/' + c.id), { title, desc, t: c.t, cover: c.cover, pages: Object.fromEntries(c.urls.map((u, i) => ['p' + String(i + 1).padStart(3, '0'), u])) });
      else if (c) await update(ref(db, 'website/comics/' + c.id), { title, desc });
      else {
        id = 'cx' + Date.now().toString(36); const base = 'website/comics/' + id;
        msg.textContent = 'מתחיל להעלות…';
        await set(ref(db, base), { title, desc, t: Date.now(), draft: true, cover: await shrink(picks[0].f, 480, .8) });
        for (let i = 0; i < picks.length; i++) { msg.textContent = `מעלה עמוד ${i + 1} מתוך ${picks.length}…`; await set(ref(db, `${base}/pages/p${String(i + 1).padStart(3, '0')}`), await shrink(picks[i].f, 1200, .82)); }
        await set(ref(db, base + '/draft'), null);
      }
      busy = false; closeForm(); if (c) shut(); toast(c ? 'נשמר' : 'הקומיקס פורסם'); if (!c) open();
    } catch (er) {
      console.error('comic save failed', er); if (id) set(ref(db, 'website/comics/' + id), null).catch(() => {});
      busy = false; go.disabled = false; msg.textContent = /[א-ת]/.test(er.message || '') ? er.message : 'ההעלאה נכשלה. נסו שוב.';
    }
  });
  (c ? f.title : d.querySelector('[data-cl]')).focus();
}

// ---------- הלשונית: אחרונה בשורה, כלומר הכי משמאל ----------
function tabs() {
  const n = document.querySelector('#m-top .mt-tabs'); if (!n) return;
  let b = n.querySelector('[data-t="comics"]');
  if (!b) { b = document.createElement('button'); b.type = 'button'; b.dataset.t = 'comics'; b.textContent = 'קומיקס'; b.addEventListener('click', open); const after = n.querySelector('[data-t="details"]'); if (after) after.after(b); else n.append(b); }
  const on = !!document.querySelector('.cx-page'); if (b.classList.contains('on') !== on) b.classList.toggle('on', on);
  if (on) n.querySelectorAll('button.on').forEach(x => { if (x !== b) x.classList.remove('on'); });
}
let q = 0; new MutationObserver(() => { if (!q) q = requestAnimationFrame(() => { q = 0; tabs(); }); }).observe(document.body, { childList: true, subtree: true });
tabs();
window.comicsOpen = open;

const wanted = new URLSearchParams(location.search).get('comic'); let first = true;
const ready = () => { paint(); if (first && wanted && list().some(c => c.id === wanted)) { first = false; setTimeout(() => { open(); read(wanted); }, 700); } };
fetch('/comics/index.json', { cache: 'no-cache' }).then(r => r.json()).then(s => { samples = s; ready(); }).catch(() => {});
onValue(ref(db, 'website/comics'), s => { live = s.val() || {}; ready(); }, () => {});
onValue(ref(db, 'website/admin_uid'), s => { adminUid = s.val() || ''; paint(); }, () => {});
onAuthStateChanged(auth, () => setTimeout(paint, 300));
