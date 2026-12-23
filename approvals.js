/* מסך האישורים של המנהל, בתצוגת טבלה: סוגים, סינון, סימון כמה ביחד ופעולות.
   לא שומר כלום בעצמו: קורא את מה שהאתר כבר מציג ב-.apv-page, ולוחץ על הכפתורים המקוריים. */
(function () {
  if (window.__apvx) return; window.__apvx = true;
  var GOLD = (document.currentScript || {}).dataset && document.currentScript.dataset.theme === 'gold';
  var KINDS = [
    { k: 'sub', n: 'תוכן חדש', ok: 'אישור', no: 'דחייה', c: '#cfc8f3' }, { k: 'ad', n: 'מודעות', ok: 'אישור', no: 'מחיקה', c: '#fbd3a4' }, { k: 'rep', n: 'דיווחים', ok: 'להשאיר', no: 'להסיר', c: '#f6b9b9' },
    { k: 'bug', n: 'תקלות', ok: 'טופל', c: '#c5dbf4' }, { k: 'sup', n: 'פניות', ok: 'טופל', c: '#b9e5bf' }, { k: 'ref', n: 'החזרים', ok: 'אישור החזר', no: 'דחייה', c: '#f3e2a0' }];
  var ONE = { sub: 'תוכן', ad: 'מודעה', rep: 'דיווח', bug: 'תקלה', sup: 'פנייה', ref: 'החזר' };
  var K = function (k) { return KINDS.filter(function (x) { return x.k === k; })[0]; };
  var CSS = ':host{all:initial;display:block;font-family:Heebo,Rubik,system-ui,sans-serif;' + (GOLD ? '--t:#f1ece4;--m:#c4b8a7;--l:#453c32;--s:#2f281f;--c:#252019;--h:#2f281f;--k:#e6c36a;--kt:#1b1714;--a:#ff9d80;--g:#e6c36a' : '--t:#141414;--m:#63635f;--l:#e3e3df;--s:#ecece9;--c:#fff;--h:#f6f6f4;--k:#141414;--kt:#fff;--a:#c2410c;--g:#c2410c') + ';color:var(--t);direction:rtl}' +
    (GOLD ? '' : ':host([dark]){--t:#f3f3f1;--m:#abaaa5;--l:#30302e;--s:#282826;--c:#1d1d1c;--h:#242423;--k:#f3f3f1;--kt:#141414;--a:#ff8a5c}') +
    '*{box-sizing:border-box}button,input{font:inherit;color:inherit;-webkit-tap-highlight-color:transparent}button{cursor:pointer}:focus-visible{outline:2px solid var(--g);outline-offset:2px}[hidden]{display:none!important}' +
    '.w{max-width:1120px;margin:0 auto;padding:24px 20px 26px;font-size:15px;line-height:1.5}h1{font-size:28px;line-height:1.2;margin:0;font-weight:700}.sub{margin:2px 0 18px;color:var(--m)}' +
    '.f{display:flex;gap:12px;overflow-x:auto;background:var(--s);border-radius:18px;padding:14px;scrollbar-width:thin}.f button{flex:1 0 156px;display:flex;align-items:center;gap:11px;text-align:start;background:var(--c);border:2px solid transparent;box-shadow:0 0 0 1px var(--l);border-radius:14px;padding:12px}.f button[aria-pressed=true]{border-color:var(--k)}.f button:disabled{opacity:.5;cursor:default}.f svg{flex:none}.f b,.f small{display:block;white-space:nowrap}.f b{font-weight:600}.f small{color:var(--m);font-size:13px}' +
    '.tb{background:var(--c);border:1px solid var(--l);border-radius:16px;margin-top:14px;overflow:hidden}.bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:12px 16px;min-height:64px}.bar input{width:230px;min-height:40px;border:1px solid var(--l);border-radius:12px;background:var(--h);padding:0 14px;font-size:15px}' +
    '.pl{display:flex;align-items:center;background:var(--k);color:var(--kt);border-radius:12px;min-height:40px;padding:0 6px}.pl span{padding:0 10px}.pl button{border:0;border-inline-start:1px solid rgba(128,128,128,.55);background:none;font-weight:600;padding:4px 13px;min-height:32px}' +
    '.r{display:grid;grid-template-columns:22px minmax(0,1.8fr) 92px minmax(0,.8fr) 104px 190px;gap:14px;align-items:center;padding:11px 16px;border-top:1px solid var(--l)}.r.th{background:var(--h);color:var(--m);font-size:13px;min-height:42px;padding-block:6px}.r.on{background:var(--h)}.r input{width:20px;height:20px;accent-color:var(--k);margin:0}.r.go{opacity:.35;pointer-events:none}' +
    '.q{display:flex;align-items:center;gap:12px;min-width:0;border:0;background:none;padding:0;text-align:start}.q>span:last-child{min-width:0}.q i{width:50px;height:50px;border-radius:11px;background:var(--s);flex:none;overflow:hidden;display:grid;place-items:center;color:var(--m)}.q img{width:100%;height:100%;object-fit:cover}.q b,.q small,.e{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.q b{font-weight:600}.q small,.e{color:var(--m);font-size:13px}.r.op .q b,.r.op .q small{white-space:normal}' +
    '.tg{display:inline-block;border-radius:999px;padding:3px 11px;font-size:13px;color:#1d1a16;white-space:nowrap}.a{display:flex;gap:8px;justify-content:flex-end}.a button{min-height:36px;padding:0 13px;border-radius:999px;border:1px solid var(--l);background:none;font-size:14px;font-weight:600;white-space:nowrap}.a .y{background:var(--k);color:var(--kt);border-color:var(--k)}.em{padding:46px 16px;text-align:center;color:var(--m);border-top:1px solid var(--l)}.em b{color:var(--t);display:block}' +
    '@media(max-width:900px){.w{padding:18px 14px 22px}.r{grid-template-columns:22px minmax(0,1fr) auto}.r>:nth-child(4),.r>:nth-child(5){display:none}.a{grid-column:2/-1;justify-content:flex-start}.r.th .a{display:none}.f button{flex:0 0 150px}.bar input{width:100%}.pl{width:100%;justify-content:space-between}}';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var trim = function (s) { return String(s || '').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/gu, '').replace(/\s+/g, ' ').trim(); };
  var txt = function (e) { return e ? trim(e.textContent) : ''; };
  var host = null, rows = [], kind = '', q = '', sel = {}, ask = '', busy = '', gone = {}, wide = {}, lost = 0, left0 = 0, back = 0;

  function parse(page) {
    var out = [], ident = function (b) { var m = /'([^']+)'/.exec((b && b.getAttribute('onclick')) || ''); return m ? m[1] : ''; };
    page.querySelectorAll('.req-card').forEach(function (c) {
      var y = c.querySelector('.req-approve'), n = c.querySelector('.req-reject'), im = c.querySelector('.req-thumb img'), l = c.querySelectorAll('.req-body > div'), s = c.querySelector('.req-body span');
      out.push({ k: 'sub', id: ident(y), t: txt(s), by: txt(c.querySelector('.req-body strong')), at: trim(txt(l[1]).split('·')[1]), d: txt(l[2]), im: im && im.getAttribute('src'), y: y, n: n });
    });
    page.querySelectorAll('.apv-row').forEach(function (c) {
      var y = c.querySelector('.apv-ok'), n = c.querySelector('.apv-no'), f = (y && y.getAttribute('onclick')) || '', k = /apvOk/.test(f) ? 'ad' : /DismissReport/.test(f) ? 'rep' : /ResolveBug/.test(f) ? 'bug' : /ResolveSupport/.test(f) ? 'sup' : /DecideRefund/.test(f) ? 'ref' : '';
      if (!k) return; var tx = c.querySelector('.apv-tx'), p = txt(tx.querySelector('small')).split(' · '), im = c.querySelector('.apv-th img'), o = { k: k, id: ident(y), t: txt(tx.querySelector('b')), d: txt(tx.querySelector('em')), im: im && im.getAttribute('src'), y: y, n: n, o: tx };
      if (k === 'ad') { o.by = p[0]; o.at = p[1]; if (p[2]) o.d = p[2] + (o.d ? ' · ' + o.d : ''); }
      else if (k === 'rep') { o.by = trim((p[1] || '').replace('דווח ע״י', '')); o.at = p[2]; o.d = p[0] + (o.d ? ' · ' + o.d : ''); }
      else if (k === 'ref') { o.by = p[0]; o.at = p[p.length - 1]; o.d = p.slice(1, -1).join(' · ') + (o.d ? ' · ' + o.d : ''); } else { o.by = p[0]; o.at = p[1]; }
      out.push(o);
    });
    out.forEach(function (x) { x.key = x.k + ':' + x.id; }); return out;
  }
  var shown = function () { return rows.filter(function (x) { return (!kind || x.k === kind) && (!q || (x.t + ' ' + x.by + ' ' + x.d).toLowerCase().indexOf(q.toLowerCase()) >= 0); }); };
  var picked = function () { return shown().filter(function (x) { return sel[x.key]; }); };
  function pill() {
    var p = picked(), n = p.length; if (busy) return '<div class="pl" role="status"><span>' + busy + '</span></div>'; if (!n) return '';
    if (ask) return '<div class="pl"><span>' + (ask === 'no' ? (n === 1 ? 'לדחות או למחוק פריט אחד? אי אפשר לשחזר.' : 'לדחות או למחוק ' + n + ' פריטים? אי אפשר לשחזר.') : 'לאשר גם את בקשות ההחזר שסומנו?') + '</span><button type="button" data-yes="' + ask + '">כן</button><button type="button" data-cancel>ביטול</button></div>';
    var no = p.some(function (x) { return x.n; }); return '<div class="pl"><span>' + (n === 1 ? 'נבחר אחד' : n + ' נבחרו') + '</span><button type="button" data-bulk="ok">אישור</button>' + (no ? '<button type="button" data-bulk="no">דחייה</button>' : '') + '</div>';
  }
  function draw() {
    if (!host) return; var r = host.shadowRoot, l = shown(), n = rows.length, foc = r.activeElement && r.activeElement.matches('[data-q]'), fx = (r.querySelector('.f') || {}).scrollLeft || 0;
    r.innerHTML = '<style>' + CSS + '</style><div class="w"><h1>אישורים</h1><p class="sub">' + (n ? (n === 1 ? 'פריט אחד מחכה' : n + ' פריטים מחכים') + ' להחלטה שלך' : 'הכול טופל') + '</p><div class="f" role="group" aria-label="סוג">' + KINDS.map(function (x) { var c = rows.filter(function (y) { return y.k === x.k; }).length; return '<button type="button" data-kind="' + x.k + '" aria-pressed="' + (kind === x.k) + '"' + (c || kind === x.k ? '' : ' disabled') + '><svg viewBox="0 0 56 44" width="44" height="35" aria-hidden="true"><path d="M2 8a5 5 0 0 1 5-5h13l5 6h24a5 5 0 0 1 5 5v4H2z" fill="' + (c ? x.c : 'var(--l)') + '" style="filter:brightness(.82)"/><rect x="2" y="12" width="52" height="29" rx="5" fill="' + (c ? x.c : 'var(--l)') + '"/></svg><span><b>' + x.n + '</b><small>' + (c ? c === 1 ? 'אחד מחכה' : c + ' מחכים' : 'אין') + '</small></span></button>'; }).join('') + '</div>' +
      '<div class="tb"><div class="bar"><input type="text" data-q value="' + esc(q) + '" placeholder="חיפוש לפי שם או כותרת" aria-label="חיפוש">' + pill() + '</div>' +
      (l.length ? '<div class="r th"><input type="checkbox" data-all aria-label="בחירת הכול"' + (l.every(function (x) { return sel[x.key]; }) ? ' checked' : '') + '><span>פריט</span><span>סוג</span><span>מאת</span><span>מתי</span><span class="a"></span></div>' + l.slice(0, 200).map(function (x) { var c = K(x.k); return '<div class="r' + (sel[x.key] ? ' on' : '') + (gone[x.key] ? ' go' : '') + (wide[x.key] ? ' op' : '') + '"><input type="checkbox" data-sel="' + esc(x.key) + '" aria-label="בחירת ' + esc(x.t) + '"' + (sel[x.key] ? ' checked' : '') + '><button type="button" class="q" data-open="' + esc(x.key) + '"><i>' + (x.im ? '<img src="' + esc(x.im) + '" alt="" loading="lazy">' : '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M9 12h6M9 16h6"/></svg>') + '</i><span><b>' + esc(x.t || 'ללא כותרת') + '</b><small>' + esc(x.d) + '</small></span></button><span><span class="tg" style="background:' + c.c + '">' + ONE[x.k] + '</span></span><span class="e">' + esc(x.by) + '</span><span class="e">' + esc(x.at) + '</span><span class="a"><button type="button" class="y" data-ok="' + esc(x.key) + '">' + c.ok + '</button>' + (x.n ? '<button type="button" data-no="' + esc(x.key) + '">' + c.no + '</button>' : '') + '</span></div>'; }).join('')
        : '<div class="em"><b>' + (n ? 'לא נמצא כלום' : 'אין מה לאשר כרגע') + '</b>' + (n ? 'כדאי לשנות סוג או חיפוש.' : 'פריטים חדשים יופיעו כאן לבד.') + '</div>') + '</div></div>';
    var f = r.querySelector('.f'); if (f) f.scrollLeft = fx; if (foc) { var i = r.querySelector('[data-q]'); i.focus(); i.setSelectionRange(q.length, q.length); }
  }
  var by = function (key) { return rows.filter(function (x) { return x.key === key; })[0]; }, wait = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); };
  /* הפעולות עצמן: לחיצה על הכפתור המקורי. האישור כבר ניתן כאן, אז חלון ה-confirm של האתר מדולג רק בזמן הפעולה */
  /* חלק מהפעולות של האתר מציירות עמוד אחר בסיום. חוזרים למסך האישורים וממשיכים */
  async function until(key) { for (var w = 0; w < 60; w++) { await wait(100); if (!document.querySelector('.apv-page')) { await wait(400); if (!document.querySelector('.apv-page')) { window.apvOpen(); await wait(150); } sync(); } if (!by(key)) return; } }
  async function run(list, act) {
    if (busy || !list.length) return; var old = window.confirm, i = 0, left = function (k) { return !!by(k); }; ask = ''; busy = 'רגע…'; window.confirm = function () { return true; };
    list.forEach(function (x) { gone[x.key] = 1; }); draw();
    try {
      var fast = act === 'ok' ? list.filter(function (x) { return x.k !== 'sub'; }) : [], slow = list.filter(function (x) { return fast.indexOf(x) < 0; });
      fast.forEach(function (x) { var c = by(x.key); if (c && c.y) c.y.click(); }); if (fast.length) { for (var t = 0; t < 40 && fast.some(function (x) { return left(x.key); }); t++) await wait(100); }
      for (; i < slow.length; i++) { if (slow.length > 1) { busy = (i + 1) + ' מתוך ' + slow.length; draw(); } var c = by(slow[i].key), b = c && (act === 'ok' ? c.y : c.n); if (!b) continue; b.click(); await until(slow[i].key); }
    } finally { window.confirm = old; busy = ''; gone = {}; sel = {}; sync(); draw(); }
  }
  function wire(r) {
    r.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; var d = b.dataset;
      if (d.kind) { kind = kind === d.kind ? '' : d.kind; sel = {}; ask = ''; draw(); }
      else if (d.ok) { var x = by(d.ok); if (x.k === 'ref') { sel = {}; sel[x.key] = 1; ask = 'ok'; draw(); } else run([x], 'ok'); }
      else if (d.no) { sel = {}; sel[d.no] = 1; ask = 'no'; draw(); r.querySelector('[data-cancel]').focus(); r.querySelector('.bar').scrollIntoView({ block: 'nearest' }); }
      else if (d.bulk) { var p = picked(); if (d.bulk === 'no') { sel = {}; p.forEach(function (x) { if (x.n) sel[x.key] = 1; }); ask = 'no'; draw(); } else if (p.some(function (x) { return x.k === 'ref'; })) { ask = 'ok'; draw(); } else run(p, 'ok'); }
      else if (d.yes) run(picked(), d.yes); else if ('cancel' in d) { ask = ''; draw(); }
      else if (d.open) { var o = by(d.open); if (o.o && o.o.getAttribute('onclick')) o.o.click(); else { wide[o.key] = !wide[o.key]; draw(); } }
    });
    r.addEventListener('change', function (e) { var i = e.target, d = i.dataset; if (d.sel) { if (i.checked) sel[d.sel] = 1; else delete sel[d.sel]; ask = ''; draw(); } else if ('all' in d) { sel = {}; if (i.checked) shown().forEach(function (x) { sel[x.key] = 1; }); ask = ''; draw(); } });
    r.addEventListener('input', function (e) { if ('q' in e.target.dataset) { q = e.target.value; draw(); } });
  }
  var sig = '';
  /* האתר מחליף לפעמים את העמוד לבד אחרי שמירה. יוצאים מהמסך רק כשהמנהל לחץ על משהו מחוץ לו */
  ['pointerdown', 'keydown', 'popstate'].forEach(function (ev) { addEventListener(ev, function (e) { if (!host || !e.composedPath || e.composedPath().indexOf(host) < 0) left0 = Date.now(); }, true); });
  function sync() {
    var page = document.querySelector('.apv-page'); if (!page) { if (host && Date.now() - left0 > 1500 && Date.now() - back > 300 && window.apvOpen) { back = Date.now(); window.apvOpen(); if (document.querySelector('.apv-page')) return sync(); } if (host && !busy) { host.remove(); host = null; sig = ''; lost = Date.now(); } return; }
    if (lost && Date.now() - lost > 1500) { kind = q = ask = ''; sel = {}; } lost = 0; /* ציור מחדש קצר של האתר לא מאפס בחירה */
    var rules = page.querySelector('.apv-rules-box');
    [].forEach.call(page.children, function (e) { if (e !== rules && !(rules && e === rules.previousElementSibling)) e.style.setProperty('display', 'none', 'important'); });
    rows = parse(page);
    if (!host || !host.isConnected || host.nextElementSibling !== page) { if (host) host.remove(); host = document.createElement('div'); host.className = 'apvx'; wire(host.attachShadow({ mode: 'open' })); page.before(host); sig = ''; }
    if (!GOLD) host.toggleAttribute('dark', document.documentElement.classList.contains('theme-dark'));
    var s = rows.map(function (x) { return x.key + x.t + x.d + x.at; }).join('|'); if (s !== sig) { sig = s; draw(); }
  }
  /* עמוד "בקשות לאישור" הישן מציג רק חלק מהדברים. מנהל עובר ממנו ישר למסך הזה */
  var hop = 0, T = 0;
  function old() { if (!document.querySelector('.requests-page #pending-requests-list') || typeof window.apvOpen !== 'function' || Date.now() - hop < 1500) return; hop = Date.now(); window.apvOpen(); }
  function start() { var m = document.getElementById('mainContent'); if (!m) { setTimeout(start, 300); return; } new MutationObserver(function () { if (!T) T = setTimeout(function () { T = 0; old(); sync(); }, 30); }).observe(m, { childList: true, subtree: true }); old(); sync(); }
  start();
})();
