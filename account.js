// הגדרות חשבון: שם, סיסמה, הורדת המידע, מסמכים, יציאה ומחיקת חשבון. השרת: server/account.js
// פתיחה: window.accountOpen(), או הכתובת /?account=1
import { getAuth, onAuthStateChanged, signOut } from '/fb/firebase-auth.js';
import { getDatabase, ref, set, get } from '/fb/firebase-database.js';
import { currentToken, setSession } from '/fb/core.js';

const auth = getAuth();
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ERR = {
  'account/name-length': 'השם צריך להיות באורך 2 עד 30 תווים', 'account/name-reserved': 'השם הזה שמור לאתר. בחרו שם אחר',
  'account/wrong-password': 'הסיסמה לא נכונה', 'account/weak-password': 'הסיסמה החדשה צריכה להיות באורך 6 עד 64 תווים',
  'account/is-admin': 'זה חשבון המנהל, ובלעדיו אי אפשר לנהל את האתר. לכן אי אפשר למחוק אותו מכאן',
  'account/confirm': 'כדי למחוק צריך לכתוב: מחיקה', 'auth/too-many-requests': 'יותר מדי ניסיונות. נסו שוב מאוחר יותר', 'account/sign-in-required': 'צריך להתחבר מחדש'
};
async function call(path, body, get) {
  const t = await currentToken();
  const r = await fetch('/account/' + path, { method: get ? 'GET' : 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + t }, ...(get ? {} : { body: JSON.stringify(body || {}) }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(ERR[j.error && j.error.code] || 'משהו השתבש. נסו שוב');
  return j;
}

const CSS = `@layer acct{
#acct{position:fixed!important;inset:0!important;z-index:2147482000!important;display:flex!important;align-items:center!important;justify-content:center!important;background:rgba(10,8,6,.72)!important;padding:20px!important;box-sizing:border-box!important;direction:rtl!important;color:#f1ece4!important}
#acct .ac-card{background:#221e1a!important;border:1px solid #453c32!important;border-radius:20px!important;width:100%!important;max-width:600px!important;max-height:100%!important;overflow:auto!important;box-sizing:border-box!important;padding:0 22px 22px!important}
#acct .ac-top{position:sticky!important;top:0!important;background:#221e1a!important;display:flex!important;justify-content:space-between!important;align-items:center!important;padding:16px 0 12px!important;z-index:1!important}
#acct h2{font-size:22px!important;margin:0!important;color:#f1ece4!important;font-weight:800!important}
#acct .ac-x{width:44px!important;height:44px!important;min-width:44px!important;border-radius:50%!important;border:0!important;background:#322b25!important;color:#f1ece4!important;font-size:18px!important;cursor:pointer!important}
#acct details{border-top:1px solid #3b332b!important;display:block!important}
#acct summary{display:flex!important;justify-content:space-between!important;align-items:center!important;gap:14px!important;min-height:60px!important;cursor:pointer!important;list-style:none!important;font-size:16px!important;font-weight:700!important;color:#f1ece4!important}
#acct summary::-webkit-details-marker{display:none!important}
#acct summary small{font-size:14px!important;font-weight:400!important;color:#c4b8a7!important;overflow:hidden!important;text-overflow:ellipsis!important;max-width:55%!important}
#acct .ac-in{padding:0 0 20px!important;display:flex!important;flex-direction:column!important;gap:12px!important}
#acct p,#acct li{font-size:15px!important;line-height:1.6!important;color:#d8cebf!important;margin:0!important}
#acct ul{margin:0!important;padding-inline-start:20px!important}
#acct label{display:flex!important;flex-direction:column!important;gap:6px!important;font-size:14px!important;font-weight:700!important;color:#d8cebf!important}
#acct input{font:inherit!important;font-size:16px!important;font-weight:400!important;padding:12px 14px!important;border-radius:12px!important;border:1px solid #5b5146!important;background:#1b1714!important;color:#f1ece4!important;width:100%!important;box-sizing:border-box!important;height:auto!important}
#acct .ac-b{align-self:flex-start!important;min-height:46px!important;padding:0 22px!important;border-radius:12px!important;border:0!important;background:#e6c36a!important;color:#1b1714!important;-webkit-text-fill-color:#1b1714!important;font:inherit!important;font-size:16px!important;font-weight:700!important;cursor:pointer!important}
#acct .ac-b.gh{background:transparent!important;border:1px solid #6b5f51!important;color:#f1ece4!important;-webkit-text-fill-color:#f1ece4!important}
#acct .ac-b.rd{background:#c8442f!important;color:#fff!important;-webkit-text-fill-color:#fff!important}
#acct .ac-b:disabled{opacity:.5!important;cursor:default!important}
#acct .ac-m{font-size:15px!important;min-height:1.5em!important;color:#8fd3a2!important}#acct .ac-m.bad{color:#ff9d8a!important}
#acct .ac-links{display:flex!important;flex-wrap:wrap!important;gap:8px!important}
#acct :focus-visible{outline:3px solid #e6c36a!important;outline-offset:2px!important}
#site-foot{display:flex!important;flex-wrap:wrap!important;justify-content:center!important;gap:4px 18px!important;padding:26px 14px 34px!important;margin-top:40px!important;border-top:1px solid #3b332b!important;direction:rtl!important}
@media(max-width:900px){#site-foot{display:none!important}}
#site-foot :is(a,button){background:none!important;border:0!important;color:#c4b8a7!important;-webkit-text-fill-color:#c4b8a7!important;font:inherit!important;font-size:14px!important;min-height:40px!important;padding:0 4px!important;cursor:pointer!important;text-decoration:none!important;display:inline-flex!important;align-items:center!important}
#site-foot :is(a,button):hover{text-decoration:underline!important}
#site-foot span{color:#c4b8a7!important;font-size:14px!important;display:inline-flex!important;align-items:center!important}
#home-partners{padding:28px 12px 0!important}#home-partners:has([data-partner-ads]:empty){display:none!important}
#home-cta{margin:34px auto 10px!important;padding:26px 18px!important;max-width:560px!important;text-align:center!important;border:1px solid #3b332b!important;border-radius:20px!important;background:#221e1a!important;direction:rtl!important;box-sizing:border-box!important}
#home-cta[hidden]{display:none!important}
#home-cta h2{font-size:20px!important;font-weight:800!important;color:#f1ece4!important;margin:0 0 6px!important}
#home-cta p{font-size:15px!important;line-height:1.55!important;color:#c4b8a7!important;margin:0 0 16px!important}
:is(#home-cta,.rn-empty) .ac-b{display:inline-flex!important;align-items:center!important;justify-content:center!important;min-height:46px!important;padding:0 24px!important;border:0!important;border-radius:12px!important;background:#e6c068!important;color:#1b1712!important;-webkit-text-fill-color:#1b1712!important;font:inherit!important;font-size:16px!important;font-weight:700!important;cursor:pointer!important}
.rn-empty .ac-go{display:flex!important;margin:18px auto 0!important}
#home-partners h2{font-size:19px!important;color:#f1ece4!important;margin:0 0 14px!important;text-align:right!important}
@media(max-width:600px){#acct{padding:0!important;align-items:flex-end!important}#acct .ac-card{border-radius:20px 20px 0 0!important;max-height:94%!important;padding:0 16px 20px!important}}
}`;
const st = document.createElement('style'); st.id = 'acct-css'; st.textContent = CSS; document.head.prepend(st);

let last = null;
function close() { const e = document.getElementById('acct'); if (e) e.remove(); if (last && last.focus) try { last.focus(); } catch (x) {} }
const legal = k => { close(); if (window.openLegal) window.openLegal(k); };

function open(section) {
  const u = auth.currentUser;
  if (!u || u.isAnonymous) { if (window.openLiveChatLogin) window.openLiveChatLogin(); return; }
  close(); last = document.activeElement;
  const pw = u.providerId === 'password' || (u.providerData || []).some(p => p && p.providerId === 'password');
  const mail = /@users\./.test(u.email || '') ? '' : u.email || '';
  const d = document.createElement('div'); d.id = 'acct';
  d.innerHTML = `<div class="ac-card" role="dialog" aria-modal="true" aria-labelledby="ac-h"><div class="ac-top"><h2 id="ac-h">הגדרות חשבון</h2><button type="button" class="ac-x" data-x aria-label="סגירה">✕</button></div>
    <details name="ac" id="ac-name"><summary>שינוי שם<small>${esc(u.displayName || '')}</small></summary><form class="ac-in" data-f="name"><label>השם שיופיע באתר<input name="name" maxlength="30" value="${esc(u.displayName || '')}" autocomplete="nickname" required></label><p>השם יתעדכן גם בפרופיל, במודעות ובשיחות שלך.</p><button class="ac-b">שמירת השם</button><div class="ac-m" role="status"></div></form></details>
    <details name="ac" id="ac-pw"><summary>כניסה וסיסמה<small dir="ltr">${pw ? '' : esc(mail)}</small></summary>${pw ? `<form class="ac-in" data-f="password"><label>הסיסמה הנוכחית<input type="password" name="oldPassword" autocomplete="current-password" required></label><label>סיסמה חדשה (6 תווים לפחות)<input type="password" name="password" autocomplete="new-password" minlength="6" maxlength="64" required></label><button class="ac-b">החלפת סיסמה</button><p>אחרי ההחלפה תצאו מהחשבון בשאר המכשירים.</p><div class="ac-m" role="status"></div></form>` : `<div class="ac-in"><p>הכניסה לחשבון היא דרך Google, ולכן אין סיסמה באתר. את הסיסמה משנים בחשבון Google.</p></div>`}</details>
    <details name="ac"><summary>עריכת הפרופיל<small>תמונה, גיל, עיר וקצת עליי</small></summary><div class="ac-in"><button type="button" class="ac-b" data-p>פתיחת הפרופיל לעריכה</button></div></details>
    <details name="ac" id="ac-data"><summary>הורדת המידע שלי</summary><div class="ac-in"><p>קובץ עם כל מה ששמור עליך בשרת: פרופיל, מודעות, תגובות ושיחות.</p><button type="button" class="ac-b" data-e>הורדת הקובץ</button><div class="ac-m" role="status"></div></div></details>
    <details name="ac"><summary>מדיניות ומסמכים</summary><div class="ac-in ac-links"><button type="button" class="ac-b gh" data-l="terms">תנאי שימוש</button><button type="button" class="ac-b gh" data-l="privacy">פרטיות</button><button type="button" class="ac-b gh" data-l="report">דיווח על תוכן</button><button type="button" class="ac-b gh" data-l="refund">ביטולים והחזרים</button><button type="button" class="ac-b gh" data-l="a11y">נגישות</button></div></details>
    <details name="ac"><summary>יציאה מהחשבון</summary><div class="ac-in"><button type="button" class="ac-b gh" data-o>יציאה</button></div></details>
    <details name="ac" id="ac-del"><summary>מחיקת החשבון</summary><form class="ac-in" data-f="delete"><p>המחיקה מיידית ואי אפשר לבטל אותה. יימחקו:</p><ul><li>החשבון, הפרופיל והתמונות שלך</li><li>המודעות, התגובות והלייקים שלך</li><li>ההודעות ששלחת</li><li>תמונות של אימות פנים, אם נשמרו</li></ul><p>קבלות על תשלומים ודיווחים על תוכן נשמרים, כי החוק והבטיחות באתר מחייבים את זה. מומלץ קודם להוריד את המידע שלך.</p>${pw ? '<label>הסיסמה שלך<input type="password" name="password" autocomplete="current-password" required></label>' : ''}<label>כדי לאשר, כתבו כאן: מחיקה<input name="confirm" autocomplete="off" required></label><button class="ac-b rd">מחיקת החשבון לתמיד</button><div class="ac-m" role="status"></div></form></details></div>`;
  document.body.appendChild(d);
  const s = section && d.querySelector('#ac-' + section); if (s) s.open = true;
  d.querySelector('.ac-x').focus();
  // בחשבון שנפתח עם שם משתמש השם שמור רק בפרופיל
  get(ref(getDatabase(), `website/users/${u.uid}/profile/nickname`)).then(s => { const n = s.val(), i = d.querySelector('#ac-name input'); if (n && i && i.value === (u.displayName || '')) { i.value = n; d.querySelector('#ac-name small').textContent = n; } }).catch(() => {});
  d.addEventListener('click', async e => {
    const t = e.target;
    if (t === d || t.closest('[data-x]')) return close();
    const l = t.closest('[data-l]'); if (l) return legal(l.dataset.l);
    if (t.closest('[data-p]')) { close(); if (window.openProfileEditor) window.openProfileEditor(); return; }
    if (t.closest('[data-o]')) { await signOut(auth); location.href = '/'; return; }
    const x = t.closest('[data-e]');
    if (x) {
      const m = x.parentElement.querySelector('.ac-m'); x.disabled = true; m.className = 'ac-m'; m.textContent = 'מכין את הקובץ…';
      try {
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(await call('export', null, true), null, 2)], { type: 'application/json' }));
        a.download = 'dirty-secret-my-data.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); m.textContent = 'הקובץ ירד למכשיר';
      } catch (er) { m.className = 'ac-m bad'; m.textContent = er.message; }
      x.disabled = false;
    }
  });
  d.addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, k = f.dataset.f, m = f.querySelector('.ac-m'), b = f.querySelector('.ac-b'), body = Object.fromEntries(new FormData(f));
    if (k === 'delete') body.confirm = String(body.confirm).trim();
    b.disabled = true; m.className = 'ac-m'; m.textContent = 'רק רגע…';
    try {
      const r = await call(k, body);
      if (k === 'name') {
        try { const pk = 'user_profile_' + u.uid, p = JSON.parse(localStorage.getItem(pk) || '{}'); p.nickname = r.name; localStorage.setItem(pk, JSON.stringify(p)); } catch (er) {}
        await currentToken(true); m.textContent = 'השם עודכן. העמוד נטען מחדש…'; setTimeout(() => location.reload(), 900); return;
      }
      if (k === 'password') { setSession(r.session); f.reset(); m.textContent = 'הסיסמה הוחלפה'; }
      if (k === 'delete') {
        setSession(null);
        let age = null; try { age = localStorage.getItem('age_ok_18'); localStorage.clear(); if (age) localStorage.setItem('age_ok_18', age); if (window.localforage) await window.localforage.clear(); } catch (er) {}
        d.querySelector('.ac-card').innerHTML = '<div class="ac-top"><h2>החשבון נמחק</h2></div><p>החשבון והמידע שלך נמחקו מהאתר.</p><br><a class="ac-b" href="/" style="display:inline-flex!important;align-items:center!important;text-decoration:none!important">חזרה לאתר</a>'; return;
      }
    } catch (er) { m.className = 'ac-m bad'; m.textContent = er.message; }
    b.disabled = false;
  });
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('acct')) close(); });
window.accountOpen = open;
function docs() {
  close(); last = document.activeElement;
  const d = document.createElement('div'); d.id = 'acct';
  d.innerHTML = '<div class="ac-card" role="dialog" aria-modal="true" aria-labelledby="ac-h"><div class="ac-top"><h2 id="ac-h">מסמכים ונגישות</h2><button type="button" class="ac-x" data-x aria-label="סגירה">✕</button></div><div style="display:grid;gap:10px;padding:14px 0">' + [['terms', 'תנאי שימוש'], ['privacy', 'פרטיות'], ['report', 'דיווח על תוכן'], ['a11y', 'נגישות'], ['', 'קרדיטים ושותפים']].map(([k, t]) => `<button type="button" class="ac-b" data-l="${k}">${t}</button>`).join('') + '</div></div>';
  d.addEventListener('click', e => { const l = e.target.closest('[data-l]'); if (l) { if (l.dataset.l) legal(l.dataset.l); else location.href = '/partners.html'; } else if (e.target === d || e.target.closest('[data-x]')) close(); });
  document.body.append(d); d.querySelector('[data-x]').focus();
}

// ---------- כניסות: תפריט הנייד, עמוד "אישי" ושורה בתחתית האתר ----------
function foot() {
  const m = document.getElementById('mainContent'); if (!m || !m.children.length) return;
  let f = document.getElementById('site-foot');
  if (!f) {
    f = document.createElement('footer'); f.id = 'site-foot';
    f.innerHTML = '<span>18+ בלבד</span><button type="button" data-l="terms">תנאי שימוש</button><button type="button" data-l="privacy">פרטיות</button><button type="button" data-l="report">דיווח על תוכן</button><button type="button" data-l="a11y">נגישות</button><a href="/partners.html">קרדיטים ושותפים</a><button type="button" data-ac>הגדרות חשבון</button>';
    f.addEventListener('click', e => { const l = e.target.closest('[data-l]'); if (l) legal(l.dataset.l); else if (e.target.closest('[data-ac]')) open(); });
  }
  let h = document.getElementById('home-partners');
  if (!h) { h = document.createElement('section'); h.id = 'home-partners'; h.innerHTML = '<h2>מאתרים שותפים</h2><div data-partner-ads data-empty="hide"></div>'; }
  // מסך ריק: תמיד יש צעד הבא. בבית: הזמנה לפרסם, אחרי הרשימה
  let c = document.getElementById('home-cta');
  if (!c) { c = document.createElement('section'); c.id = 'home-cta'; c.innerHTML = '<h2>רוצים להכיר?</h2><p>ספרו על עצמכם בכמה מילים, הוסיפו תמונה, וחכו להודעה.</p><button type="button" class="ac-b">פרסום מודעה</button>'; c.querySelector('button').addEventListener('click', () => window.mkPubOpen && window.mkPubOpen()); }
  const isHome = !!m.querySelector('.lib-page'); if (c.hidden === isHome) c.hidden = !isHome;
  m.querySelectorAll('.fd-page .rn-empty, .svd-page .rn-empty').forEach(e => { if (e.querySelector('.ac-b')) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'ac-b ac-go'; b.textContent = 'למודעות באתר'; b.addEventListener('click', () => window.mtTab && window.mtTab('home')); e.append(b); });
  if (m.lastElementChild !== f) m.append(c, h, f);
  const side = document.querySelector('.fbs .fbs-row:not(.fbs-me)');
  if (side && !document.querySelector('.fbs .ac-row')) {
    const r = side.cloneNode(true); r.classList.add('ac-row'); r.removeAttribute('onclick');
    const tx = [...r.querySelectorAll('*')].reverse().find(x => !x.children.length && x.textContent.trim()); if (tx) tx.textContent = 'הגדרות חשבון';
    const sv = r.querySelector('svg'); if (sv) sv.innerHTML = '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/>';
    r.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); open(); }); side.parentElement.append(r);
    const r2 = r.cloneNode(true); r2.classList.replace('ac-row', 'ac-docs');   // בנייד השורה התחתונה מוסתרת, ולכן המסמכים כאן
    const t2 = [...r2.querySelectorAll('*')].reverse().find(x => !x.children.length && x.textContent.trim()); if (t2) t2.textContent = 'תנאים, פרטיות ונגישות';
    const s2 = r2.querySelector('svg'); if (s2) s2.innerHTML = '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>';
    r2.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); docs(); }); side.parentElement.append(r2);
  }
}
let q = 0; const tick = () => { if (!q) q = requestAnimationFrame(() => { q = 0; foot(); }); };
new MutationObserver(tick).observe(document.body, { childList: true, subtree: true }); tick();

// אישור הגיל נשמר גם בחשבון
onAuthStateChanged(auth, u => {
  let t = 0; try { t = Number(localStorage.getItem('age_ok_18')) || 0; } catch (e) {}
  if (u && !u.isAnonymous && t && window.__ageSaved !== u.uid) { window.__ageSaved = u.uid; set(ref(getDatabase(), `website/users/${u.uid}/age_ok`), t).catch(() => {}); }
});
if (new URLSearchParams(location.search).get('account')) onAuthStateChanged(auth, () => { if (!window.__acOpened) { window.__acOpened = 1; setTimeout(() => open(), 600); } });
