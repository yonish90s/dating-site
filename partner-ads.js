// מודעות שותפים: מודעות מאתרים אחרים (באישור שלהם), עם קרדיט — תמונה + קישור לאתר המקור.
// רק מנהל האתר מוסיף ומאשר אותן (manage.html). כאן רק מציגים את המאושרות.
//
// שימוש: כל אלמנט עם data-partner-ads יתמלא אוטומטית, או window.renderPartnerAds(element).
// עמוד מלא: /partners.html

const CSS = `
.pa-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:16px;direction:rtl}
.pa-card{background:#1d1915;border:1px solid #2e2720;border-radius:18px;overflow:hidden;display:flex;flex-direction:column;color:#efe8dc;text-decoration:none}
.pa-img{aspect-ratio:4/3;background:#120f0c center/cover no-repeat}
.pa-body{padding:12px 14px 6px;flex:1}
.pa-title{font-weight:800;font-size:17px;margin:0 0 4px}
.pa-text{font-size:14px;color:#b9ad9c;margin:0;line-height:1.45;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.pa-credit{display:flex;align-items:center;gap:8px;padding:10px 14px;border-top:1px solid #2e2720;font-size:13px;color:#d4af37;text-decoration:none}
.pa-credit img{width:26px;height:26px;border-radius:7px;object-fit:cover;background:#000}
.pa-credit:hover{text-decoration:underline}
.pa-empty{color:#8f8576;text-align:center;padding:30px}
`;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const safeUrl = u => { try { const x = new URL(u, location.origin); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch (e) { return ''; } };
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };

export async function loadPartnerAds() {
  const r = await fetch('/db/website/partner_ads.json', { cache: 'no-store' });
  const all = (await r.json().catch(() => null)) || {};
  return Object.entries(all)
    .map(([id, a]) => ({ id, ...a }))
    .filter(a => a && a.status === 'approved' && a.title && safeUrl(a.link))
    .sort((a, b) => (b.t || 0) - (a.t || 0));
}

export function partnerAdHTML(a) {
  const link = safeUrl(a.link);
  const img = a.image ? safeUrl(a.image) : '';
  const credit = a.creditImage ? safeUrl(a.creditImage) : '';
  return `<article class="pa-card">
    <a href="${esc(link)}" target="_blank" rel="noopener sponsored" style="color:inherit;text-decoration:none">
      <div class="pa-img" style="${img ? `background-image:url('${esc(img)}')` : ''}" role="img" aria-label="${esc(a.title)}"></div>
      <div class="pa-body"><h3 class="pa-title">${esc(a.title)}</h3>${a.text ? `<p class="pa-text">${esc(a.text)}</p>` : ''}</div>
    </a>
    <a class="pa-credit" href="${esc(link)}" target="_blank" rel="noopener sponsored">
      ${credit ? `<img src="${esc(credit)}" alt="">` : ''}<span>קרדיט: ${esc(a.partner || host(link))} ↗</span>
    </a>
  </article>`;
}

export async function renderPartnerAds(el) {
  if (!el) return;
  if (!document.getElementById('pa-css')) { const s = document.createElement('style'); s.id = 'pa-css'; s.textContent = CSS; document.head.appendChild(s); }
  let ads = [];
  try { ads = await loadPartnerAds(); } catch (e) {}
  el.innerHTML = ads.length ? `<div class="pa-grid">${ads.map(partnerAdHTML).join('')}</div>` : (el.dataset.empty === 'hide' ? '' : '<div class="pa-empty">אין כרגע מודעות שותפים</div>');
}

// עמוד הקרדיטים: תמונות באתר שיש להן קרדיט (tools/publish-photos.py, חלון העריכה של המנהל)
async function renderCredits(el) {
  const j = u => fetch(u, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).catch(() => null);
  const [pics, text, rent] = await Promise.all([j('/site-photos/index.json'), j('/db/website/site_pics.json'), j('/db/website/rentals.json')]);
  const all = (Array.isArray(pics) ? pics : []).map(p => ({ img: '/site-photos/' + p.file, ...p, ...((text && !text.error && text[p.id]) || {}) }))
    .concat(Object.values(rent && !rent.error ? rent : {}).filter(r => r && r.site));
  const list = all.filter(p => p.credit || p.creditUrl);
  el.innerHTML = list.length ? `<ul>${list.map(p => { const u = p.creditUrl ? safeUrl(p.creditUrl) : '', n = esc(p.credit || host(u)); return `<li><img src="${esc(safeUrl(p.img))}" alt=""><span>${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${n}</a>` : n}<small>${esc(p.title)}</small></span></li>`; }).join('')}</ul>` : '<div class="pa-empty">עדיין אין תמונות עם קרדיט</div>';
}
const cr = document.getElementById('credits'); if (cr) renderCredits(cr);

window.renderPartnerAds = renderPartnerAds;
// גם אזורים שנוספים לעמוד אחר כך (למשל תוכן עמוד שהמנהל עורך) מתמלאים לבד
const auto = () => document.querySelectorAll('[data-partner-ads]:not([data-pa-done])').forEach(el => { el.setAttribute('data-pa-done', ''); renderPartnerAds(el); });
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
let pend = 0;
new MutationObserver(() => { if (!pend) pend = requestAnimationFrame(() => { pend = 0; auto(); }); }).observe(document.documentElement, { childList: true, subtree: true });
