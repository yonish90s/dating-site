/* חלון המנוי: בחירת מסלול וכפתור אחד. המחירים, הטקסטים והפעולות נלקחים מהחלון המקורי של האתר */
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* ---------- חלון Plus: בוחרים מסלול וכפתור אחד. באמצעי התשלום בוחרים במסך הבא ---------- */
const CSS = `:host{all:initial;display:block;font-family:Heebo,"Plus Jakarta Sans",system-ui,sans-serif;--t:#141414;--m:#63635f;--l:#dcdcd7;--c:#fff;--s:#f1f1ee;--a:#c2410c;--as:#fbe9df;--tint:#fffaf7;--k:#141414;--kt:#fff;color:var(--t)}
:host{font-family:Heebo,Rubik,system-ui,sans-serif;--t:#f1ece4;--m:#c4b8a7;--l:#453c32;--c:#252019;--s:#3a3128;--a:#e6c36a;--as:#3b3222;--tint:#2f281c;--k:#e6c36a;--kt:#1b1714}
*{box-sizing:border-box}button,input{font:inherit;color:inherit;-webkit-tap-highlight-color:transparent}button{cursor:pointer}
.w{position:relative;max-width:660px;margin:0 auto;background:var(--c);border:1px solid var(--l);border-radius:26px;padding:34px 32px 20px;font-size:15px;line-height:1.5}
.x{position:absolute;top:18px;inset-inline-end:18px;width:40px;height:40px;border:0;border-radius:50%;background:var(--s);display:grid;place-items:center}
h2{margin:0;font-size:30px;line-height:1.2;font-weight:700;padding-inline-end:52px}
.pl{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:38px}label{cursor:pointer;display:block;position:relative}input{position:absolute;opacity:0;inset:0;width:100%;height:100%;margin:0;cursor:pointer;z-index:2}
.p{position:relative;display:flex;align-items:center;gap:14px;border:1.5px solid var(--l);border-radius:20px;padding:26px 18px 20px;height:100%;min-height:136px;transition:border-color .18s,box-shadow .18s,background-color .18s}
.d{width:28px;height:28px;border-radius:50%;border:2px solid var(--m);flex:none;display:grid;place-items:center;transition:border-color .18s,background-color .18s}.d svg{color:var(--c);transform:scale(0);transition:transform .18s}
.b{position:absolute;top:0;inset-inline-start:58px;transform:translateY(-50%);background:var(--s);color:var(--t);border-radius:999px;padding:3px 13px;font-size:13px;font-weight:600;white-space:nowrap;transition:background-color .18s,color .18s}
.h{font-size:15px;font-weight:600;color:var(--m)}.n{display:flex;align-items:baseline;flex-wrap:wrap;gap:0 8px;font-size:34px;line-height:1.2;font-weight:700;font-variant-numeric:tabular-nums}.n s{font-size:17px;font-weight:400;color:var(--m)}.u{color:var(--m);font-size:14px;margin-top:2px}
label:hover .p{border-color:var(--m)}:checked+.p{border-color:var(--a)!important;background:var(--tint);box-shadow:0 0 0 1px var(--a),0 0 0 6px var(--as)}:checked+.p .d{background:var(--a);border-color:var(--a)}:checked+.p .d svg{transform:none}:checked+.p .b{background:var(--a);color:var(--c)}:checked+.p .h{color:var(--a)}
:focus-visible+.p{outline:2px solid var(--t);outline-offset:8px}button:focus-visible{outline:2px solid var(--a);outline-offset:2px}
.go{display:block;width:100%;max-width:440px;min-height:58px;margin:28px auto 0;border:0;border-radius:18px;background:var(--k);color:var(--kt);font-size:19px;font-weight:700;transition:transform .12s,opacity .15s}.go:hover{opacity:.9}.go:active{transform:scale(.985)}
.f{color:var(--m);font-size:14px;text-align:center;margin:12px auto 0;max-width:480px;min-height:42px}ul{list-style:none;margin:16px 0 0;padding:20px 0 0;border-top:1px solid var(--l);display:grid;grid-template-columns:1fr 1fr;gap:9px 22px;font-size:14px}li{display:flex;gap:9px;align-items:flex-start}li svg{flex:none;margin-top:3px;color:var(--a)}
.ft{display:flex;flex-wrap:wrap;justify-content:center;gap:0 18px;margin-top:16px}.ft button{border:0;background:none;color:var(--m);font-size:13px;min-height:36px;padding:0}.ft button:hover{color:var(--t)}
@media(max-width:560px){.w{border-radius:22px;padding:22px 16px 12px}.x{top:14px;inset-inline-end:14px}h2{font-size:23px}.pl{grid-template-columns:1fr;gap:22px;margin-top:30px}.p{min-height:0;padding:20px 16px 15px}.n{font-size:28px}.go{min-height:54px;margin-top:22px;font-size:17px}ul{grid-template-columns:1fr}.f{min-height:0}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}`;
const V = w => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
let pick = 0;
function plus() {
  document.querySelectorAll('.sp-card:not([data-lkp])').forEach(card => {
    const P = [...card.querySelectorAll('.sp-plan')], q = (e, s) => { const x = e.querySelector(s); return x ? x.textContent.trim() : ''; }; if (P.length < 2 || P.some(p => !p.querySelector('.sp-go'))) return;
    const he = (card.closest('[dir]') || {}).dir !== 'ltr', T = (a, b) => he ? a : b; pick = 0;
    const pl = P.map(p => { const n = p.querySelector('.sp-pn'), c = p.querySelector('.sp-pr').cloneNode(true), s = q(c, 's'), per = q(c, 'small'); c.querySelectorAll('s,small').forEach(x => x.remove()); return { n: (n.firstChild.textContent || '').trim(), b: q(n, '.sp-badge'), s, per, a: c.textContent.trim(), u: q(p, '.sp-sub'), go: p.querySelector('.sp-go') }; });
    /* מסלול עם מחיר מחוק = שנתי */
    pl.forEach(x => { if (x.s) { x.l = T(`מנוי לשנה ב־${x.a}`, `Get 1 year for ${x.a}`); x.f = T(`חיוב של ${x.a} ומתחדש ב־${x.a} כל שנה.`, `Charged ${x.a}, renews at ${x.a} every year.`); } else { x.l = T(`מנוי חודשי ב־${x.a}`, `Get monthly for ${x.a}`); x.f = (x.b ? x.b + ', ' + x.u.replace(/^[A-Z]/, m => m.toLowerCase()) : x.u) + '.'; } });
    card.dataset.lkp = '1'; [...card.children].forEach(x => x.style.setProperty('display', 'none', 'important')); [['display', 'block'], ['max-width', 'none'], ['width', '100%'], ['padding', '0'], ['margin', '0'], ['border', '0'], ['background', 'transparent'], ['box-shadow', 'none'], ['overflow', 'visible']].forEach(x => card.style.setProperty(x[0], x[1], 'important')); const h = document.createElement('div'); h.className = 'lk-plus'; const r = h.attachShadow({ mode: 'open' });
    const foot = [...card.querySelectorAll('.sp-foot a')];
    r.innerHTML = `<style>${CSS}</style><div class="w" dir="${he ? 'rtl' : 'ltr'}"><button type="button" class="x" aria-label="${T('סגירה', 'Close')}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><h2>${esc(q(card, 'h2'))}</h2>
      <div class="pl" role="radiogroup" aria-label="${T('מסלול', 'Plan')}">${pl.map((x, i) => `<label><input type="radio" name="p" value="${i}" ${i ? '' : 'checked'}><div class="p">${x.b ? `<span class="b">${esc(x.b)}</span>` : ''}<span class="d">${V(16)}</span><div><div class="h">${esc(x.n)}</div><div class="n">${x.s ? `<s>${esc(x.s)}</s>` : ''}<span>${esc(x.a)}</span></div><div class="u">${esc(x.s ? x.u : x.per)}</div></div></div></label>`).join('')}</div>
      <button type="button" class="go"></button><p class="f" aria-live="polite"></p>
      <ul aria-label="${esc(q(card, '.sp-lead'))}">${[...card.querySelectorAll('.sp-perks li')].map(l => `<li>${V(16)}<span>${esc(l.textContent.trim())}</span></li>`).join('')}</ul>
      <div class="ft">${foot.map((a, i) => `<button type="button" data-f="${i}">${esc(a.textContent.trim())}</button>`).join('')}</div></div>`;
    const go = r.querySelector('.go'), fine = q(card, '.sp-fine'), lab = () => { go.textContent = pl[pick].l; r.querySelector('.f').textContent = pl[pick].f + ' ' + fine; }; lab();
    r.addEventListener('change', e => { pick = +e.target.value; lab(); });
    r.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.f) foot[+b.dataset.f].click(); else if (b === go) { pl[pick].go.click(); } else { const x = card.querySelector('.sp-x'); if (x) x.click(); } });
    card.appendChild(h);
  });
}

let tick = 0; new MutationObserver(() => { if (!tick) tick = requestAnimationFrame(() => { tick = 0; plus(); }); }).observe(document.body, { childList: true, subtree: true }); plus();
