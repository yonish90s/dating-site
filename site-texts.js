// ===== עריכת טקסטים באתר — למנהל בלבד =====
// המנהל לוחץ על "עריכת טקסט", לוחץ על כל טקסט באתר ומשנה אותו. השינוי נשמר ב-website/site_texts
// (טקסט מקורי → טקסט חדש) ומוחלף אצל כל הגולשים, גם בתוכן שנטען או מצויר מחדש.
// script.js קורא ל-initSiteTexts עם החיבור למסד הנתונים ולהתחברות.
export function initSiteTexts({ db, ref, set, onValue, auth, onAuthStateChanged, isAdmin, toast }) {
  let texts = {};            // מפתח → { from, to }
  let map = new Map();       // טקסט מקורי (מנורמל) → טקסט חדש
  let editing = false;
  const say = t => { try { (toast || window.showCopyToast)(t); } catch (e) {} };
  const norm = t => String(t || '').replace(/\s+/g, ' ').trim();
  const keyOf = t => { let h = 5381; const s = norm(t); for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return 't' + (h >>> 0).toString(36) + s.length; };
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION', 'NOSCRIPT', 'svg', 'SVG']);
  const rebuild = () => { map = new Map(); Object.values(texts || {}).forEach(r => { if (r && r.from && typeof r.to === 'string') map.set(norm(r.from), r.to); }); };

  function fixText(n) {
    const v = n.nodeValue; if (!v || v.length > 2000) return;
    const p = n.parentElement; if (!p || SKIP.has(p.nodeName) || p.isContentEditable) return;
    const k = norm(v); if (!k) return;
    const to = map.get(k);
    if (to !== undefined && to !== k) n.nodeValue = v.replace(k, to);
  }
  function applyNode(root) {
    if (!map.size || !root) return;
    if (root.nodeType === 3) { fixText(root); return; }
    if (root.nodeType !== 1 || SKIP.has(root.nodeName)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode())) fixText(n);
  }
  const pending = new Set(); let raf = 0;
  const flush = () => { raf = 0; const list = [...pending]; pending.clear(); list.forEach(applyNode); };
  new MutationObserver(muts => {
    if (!map.size) return;
    for (const m of muts) {
      if (m.type === 'characterData') pending.add(m.target);
      else m.addedNodes.forEach(x => pending.add(x));
    }
    if (!raf) raf = requestAnimationFrame(flush);
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });

  try {
    const cached = JSON.parse(localStorage.getItem('bw_site_texts') || 'null');
    if (cached) { texts = cached; rebuild(); applyNode(document.body); }
  } catch (e) {}
  try {
    onValue(ref(db, 'website/site_texts'), snap => {
      texts = snap.val() || {};
      try { localStorage.setItem('bw_site_texts', JSON.stringify(texts)); } catch (e) {}
      rebuild(); applyNode(document.body);
    }, () => {});
  } catch (e) {}

  // --- כפתור ומצב עריכה ---
  const btn = document.createElement('button');
  btn.type = 'button'; btn.id = 'site-text-edit-btn'; btn.textContent = '✏️ עריכת טקסט';
  btn.style.cssText = 'position:fixed;bottom:18px;left:18px;z-index:2147483000;display:none;padding:10px 14px;border-radius:999px;border:0;background:#111;color:#fff;font:600 14px system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.25);cursor:pointer';
  document.body.appendChild(btn);
  const style = document.createElement('style');
  style.textContent = 'html.site-text-editing [data-ste-hover]{outline:2px dashed #7c3aed!important;outline-offset:2px;cursor:text!important}'
    + 'html.site-text-editing [data-ste]{outline:2px solid #7c3aed!important;background:rgba(124,58,237,.08)!important;-webkit-user-select:text!important;user-select:text!important}';
  document.head.appendChild(style);

  const adminNow = () => { try { return !!isAdmin(); } catch (e) { return false; } };
  const syncBtn = () => { const a = adminNow(); btn.style.display = a ? 'block' : 'none'; if (!a && editing) setEditing(false); };
  try { onAuthStateChanged(auth, syncBtn); } catch (e) {}
  syncBtn();

  // האלמנט הקטן ביותר שמכיל טקסט ישיר (לא שדה קלט ולא הכפתור עצמו)
  const textTarget = el => {
    for (let e = el; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
      if (e === btn || SKIP.has(e.nodeName)) return null;
      if ([...e.childNodes].some(c => c.nodeType === 3 && norm(c.nodeValue))) return e;
    }
    return null;
  };
  let hoverEl = null;
  const onOver = ev => {
    const t = textTarget(ev.target);
    if (hoverEl && hoverEl !== t) hoverEl.removeAttribute('data-ste-hover');
    hoverEl = t; if (t) t.setAttribute('data-ste-hover', '');
  };
  function onClick(ev) {
    if (ev.target === btn || (ev.target.closest && ev.target.closest('[data-ste]'))) return;
    const t = textTarget(ev.target);
    if (!t) return;
    ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation();
    startEdit(t);
  }
  function startEdit(el) {
    const node = [...el.childNodes].filter(c => c.nodeType === 3 && norm(c.nodeValue))
      .sort((a, b) => norm(b.nodeValue).length - norm(a.nodeValue).length)[0];
    if (!node) return;
    const current = norm(node.nodeValue);
    // אם הטקסט כבר שונה בעבר — שומרים מול המקור, כדי שיהיה רק שינוי אחד לכל טקסט
    let original = current;
    for (const r of Object.values(texts)) { if (r && norm(r.to) === current) { original = r.from; break; } }
    const span = document.createElement('span');
    span.textContent = current;
    span.setAttribute('data-ste', '1');
    span.contentEditable = 'true';
    span.setAttribute('dir', 'auto');
    node.replaceWith(span);
    span.focus();
    try { const r = document.createRange(); r.selectNodeContents(span); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } catch (e) {}
    let done = false;
    const finish = async save => {
      if (done) return; done = true;
      span.removeEventListener('blur', onBlur); span.removeEventListener('keydown', onKey);
      const val = norm(span.textContent);
      const back = document.createTextNode(save && val ? val : current);
      span.replaceWith(back);
      if (!save || !val || val === current) return;
      const key = keyOf(original);
      try {
        if (val === norm(original)) await set(ref(db, `website/site_texts/${key}`), null);
        else await set(ref(db, `website/site_texts/${key}`), { from: norm(original), to: val, t: Date.now() });
        say('✓ הטקסט נשמר לכל הגולשים');
      } catch (e) {
        back.nodeValue = current;
        say('השמירה נכשלה — צריך להיות מחובר כמנהל');
      }
    };
    const onBlur = () => finish(true);
    const onKey = e => {
      e.stopPropagation();
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); span.blur(); }
      else if (e.key === 'Escape') { e.preventDefault(); finish(false); }
    };
    span.addEventListener('blur', onBlur); span.addEventListener('keydown', onKey);
  }
  function setEditing(on) {
    editing = on;
    document.documentElement.classList.toggle('site-text-editing', on);
    btn.textContent = on ? '✓ סיום עריכה' : '✏️ עריכת טקסט';
    btn.style.background = on ? '#7c3aed' : '#111';
    const fn = on ? 'addEventListener' : 'removeEventListener';
    document[fn]('click', onClick, true);
    document[fn]('mouseover', onOver, true);
    if (!on && hoverEl) { hoverEl.removeAttribute('data-ste-hover'); hoverEl = null; }
    if (on) say('לוחצים על טקסט כדי לשנות אותו · Enter לשמירה · Esc לביטול');
  }
  btn.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); setEditing(!editing); });
  window.siteTextEditToggle = () => { if (adminNow()) setEditing(!editing); };
}
