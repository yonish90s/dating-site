/* תפריט צד שמאלי במחשב: מבנה קצר וקבוע - בית · חיפוש · + מודעה חדשה · הודעות · שמורים · הפרופיל שלי · כלים למוכרים.
   נטען כסקריפט רגיל, מופיע רק בתצוגת מחשב (מעל 900px). אפשר לפתוח ולסגור; המצב נשמר בדפדפן. */
(function () {
  if (window.__bwLnav) return;
  window.__bwLnav = true;

  var call = function (name, arg) { if (typeof window[name] === 'function') window[name](arg); };
  var KEY = 'bwl_closed';
  /* שורת MCP מתחת ל-English. להסתרה: לשנות ל-false */
  var SHOW_MCP_ROW = true;
  var MCP_URL = 'https://dirtysecret.online/api/mcp';

  /* אייקוני קו בסגנון אחיד */
  var PATHS = {
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    plus: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/>',
    msg: '<path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    saved: '<path d="M6 3h12v18l-6-4-6 4z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 3 2.5 15 0 18M12 3c-2.5 3-2.5 15 0 18"/>',
    access: '<circle cx="12" cy="5" r="2"/><path d="M4 8h16M12 8v6l-3 6M12 14l3 6"/>'
  };
  function svg(name) {
    return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (PATHS[name] || '') + '</svg>';
  }

  function langNow() {
    try { return (localStorage.getItem('user_language_chosen') === '1' && localStorage.getItem('user_language') === 'he') ? 'he' : 'en'; } catch (e) { return 'en'; }
  }
  function saved() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  function save(v) { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) {} }
  function setClosed(v) {
    document.documentElement.classList.toggle('bwl-closed', !!v);
    save(!!v);
    var t = document.querySelector('#bw-lnav .bwl-toggle');
    if (t) { t.textContent = v ? '›' : '‹'; t.setAttribute('aria-label', v ? 'פתיחת התפריט' : 'סגירת התפריט'); t.title = t.getAttribute('aria-label'); }
  }

  /* מוצא כפתור ניווט קיים לפי שם (הכפתורים המקוריים נשארים בדף ונלחצים דרכם) */
  function navBtn(labels) {
    var all = document.querySelectorAll('.hdr-desk-nav button, .lib-desk-nav button');
    for (var i = 0; i < all.length; i++) {
      var t = (all[i].textContent || '').trim();
      if (labels.indexOf(t) !== -1) return all[i];
    }
    return null;
  }
  function clickNav(labels) { var b = navBtn(labels); if (b) b.click(); }

  /* חלון הסבר על MCP: מה הסוכן יודע לעשות, ואיך מחברים את הכתובת ל-Claude */
  function mcpInfoOpen() {
    var old = document.getElementById('bwl-mcp-pop');
    if (old) { old.remove(); }
    if (!document.getElementById('bwl-mcp-css')) {
      var st = document.createElement('style');
      st.id = 'bwl-mcp-css';
      st.textContent = '#bwl-mcp-pop{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:16px;}' +
        '#bwl-mcp-pop .bwl-mcp-card{position:relative;background:#fff;color:#111;max-width:460px;width:100%;max-height:88vh;overflow:auto;border-radius:16px;padding:24px;box-shadow:0 20px 60px rgba(0,0,0,.25);font-size:15px;line-height:1.6;}' +
        '#bwl-mcp-pop h2{margin:0 0 8px;font-size:20px;color:#111;}' +
        '#bwl-mcp-pop p,#bwl-mcp-pop li{color:#111;}' +
        '#bwl-mcp-pop .bwl-mcp-note{color:#5c6068;font-size:13px;}' +
        '#bwl-mcp-pop ul,#bwl-mcp-pop ol{padding-inline-start:20px;margin:10px 0;}' +
        '#bwl-mcp-pop .bwl-mcp-x{position:absolute;top:10px;inset-inline-end:10px;border:0;background:transparent;font-size:18px;cursor:pointer;color:#111;}' +
        '#bwl-mcp-pop .bwl-mcp-url{display:flex;gap:8px;align-items:center;background:#f3f4f6;border-radius:10px;padding:8px 10px;margin:12px 0;}' +
        '#bwl-mcp-pop .bwl-mcp-url code{flex:1;font-size:13px;word-break:break-all;color:#111;}' +
        '#bwl-mcp-pop button.bwl-mcp-copy,#bwl-mcp-pop .bwl-mcp-open{display:inline-block;background:#f4c0cc;color:#111;border:0;border-radius:999px;padding:8px 14px;font-weight:600;cursor:pointer;text-decoration:none;}' +
        '#bwl-mcp-pop .bwl-mcp-open{margin:4px 0 10px;}';
      document.head.appendChild(st);
    }
    var en = langNow() === 'en';
    var T = function (e, h) { return en ? e : h; };
    var pop = document.createElement('div');
    pop.id = 'bwl-mcp-pop';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-modal', 'true');
    pop.setAttribute('aria-label', 'MCP');
    pop.dir = en ? 'ltr' : 'rtl';
    pop.innerHTML =
      '<div class="bwl-mcp-card">' +
        '<button type="button" class="bwl-mcp-x" aria-label="' + T('Close', 'סגירה') + '">✕</button>' +
        '<h2>' + T('Connect an AI agent to the site', 'חיבור סוכן AI לאתר') + '</h2>' +
        '<p>' + T('The site exposes a read-only MCP server. An assistant such as Claude can search the site, find items and answer questions about it.', 'לאתר יש שרת MCP לקריאה בלבד. עוזר כמו Claude יכול לחפש בו, למצוא פריטים ולענות על שאלות לגביו.') + '</p>' +
        '<ul>' +
          '<li><b>' + T('Recommend:', 'המלצות:') + '</b> ' + T('describe what you are looking for, get up to 5 real items with links.', 'כותבים מה מחפשים, ומקבלים עד 5 פריטים אמיתיים עם קישור.') + '</li>' +
          '<li><b>' + T('Answers:', 'תשובות:') + '</b> ' + T('questions about how the site works, from its knowledge base. Unknown answers are not invented.', 'שאלות על איך האתר עובד, מתוך בסיס הידע. שאלה שאין לה תשובה לא נענית בהמצאה.') + '</li>' +
          '<li><b>' + T('Drafts:', 'טיוטות:') + '</b> ' + T('the assistant can draft a listing title and description. You review it and publish it yourself.', 'העוזר יכול לנסח כותרת ותיאור למודעה. אתם בודקים ומפרסמים בעצמכם.') + '</li>' +
        '</ul>' +
        '<p class="bwl-mcp-note">' + T('The assistant never publishes, deletes or sends anything on your behalf.', 'העוזר לא מפרסם, לא מוחק ולא שולח דבר בשמכם.') + '</p>' +
        '<div class="bwl-mcp-url"><code dir="ltr">' + MCP_URL + '</code><button type="button" class="bwl-mcp-copy">' + T('Copy', 'העתקה') + '</button></div>' +
        '<a class="bwl-mcp-open" href="https://claude.ai" target="_blank" rel="noopener">' + T('Open Claude', 'פתיחת Claude') + ' ↗</a>' +
        '<ol>' +
          '<li>' + T('In Claude: Settings, then Connectors, then Add custom connector.', 'ב-Claude: הגדרות, אחר כך Connectors, ואז Add custom connector.') + '</li>' +
          '<li>' + T('Paste the address above and save.', 'מדביקים את הכתובת שלמעלה ושומרים.') + '</li>' +
          '<li>' + T('In a new chat, the site tools are available.', 'בשיחה חדשה הכלים של האתר זמינים.') + '</li>' +
        '</ol>' +
      '</div>';
    function close() { pop.remove(); document.removeEventListener('keydown', onKey); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    pop.addEventListener('click', function (e) { if (e.target === pop) close(); });
    pop.querySelector('.bwl-mcp-x').addEventListener('click', close);
    pop.querySelector('.bwl-mcp-copy').addEventListener('click', function (e) {
      var btn = e.currentTarget;
      try { navigator.clipboard.writeText(MCP_URL); btn.textContent = T('Copied', 'הועתק'); } catch (err) {}
    });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(pop);
    pop.querySelector('.bwl-mcp-x').focus();
  }

  /* המבנה החדש: 7 פריטים בלבד */
  var ITEMS = [
    { id: 'new', ic: 'plus', he: '+ מודעה חדשה', go: function () { call('mkPubOpen'); } },
    { id: 'home', ic: 'home', he: 'בית', go: function () { call('navigateToPage', 'page-home-feed'); } },
    { id: 'search', ic: 'search', he: 'חיפוש', go: function () { call('openSiteSearch'); } },
    { id: 'msg', ic: 'msg', he: 'הודעות', go: function () { call('openMessages'); } },
    { id: 'saved', ic: 'saved', he: 'שמורים', go: function () { call('openFavoritesPage'); } },
    { id: 'me', ic: 'user', he: 'הפרופיל שלי', go: function () { clickNav(['Personal', 'אישי']); } },
    { id: 'tools', ic: 'gear', he: 'כלים למוכרים', go: function () { call('mgmtOpen', 'store'); } }
  ];

  function build() {
    if (document.getElementById('bw-lnav') || !document.body) return;
    var nav = document.createElement('nav');
    nav.id = 'bw-lnav';
    nav.setAttribute('aria-label', 'תפריט ראשי');
    var html = '<button type="button" class="bwl-brand" data-act="home" aria-label="לדף הבית" title="דף הבית" style="cursor:pointer;background:transparent;border:0;padding:0;font:inherit;color:inherit;text-align:inherit;"><img class="bwl-logo" src="./logo.png?v=3" alt="" width="28" height="28"><span>רעיונות למוצרים</span></button>';
    ITEMS.forEach(function (i) {
      var cls = i.id === 'new' ? 'bwl-row bwl-new' : 'bwl-row';
      html += '<button type="button" class="' + cls + '" data-id="' + i.id + '"><span class="bwl-ic">' + svg(i.ic) + '</span><span>' + i.he + '</span></button>';
    });
    var silhouette = '<svg viewBox="0 0 40 40" width="28" height="28" aria-hidden="true"><rect width="40" height="40" rx="10" fill="#b8c2ff"/><circle cx="20" cy="15" r="6.5" fill="#1e2a6b"/><path d="M8 36c1.5-7 6.5-10 12-10s10.5 3 12 10z" fill="#1e2a6b"/></svg>';
    var curLang = langNow();
    html += '<button type="button" class="bwl-row bwl-lang" data-act="lang" aria-label="שינוי שפה"><span class="bwl-ic">' + svg('globe') + '</span><span>' + (curLang === 'en' ? 'English' : 'עברית') + '</span></button>';
    if (SHOW_MCP_ROW) html += '<button type="button" class="bwl-row bwl-mcp" data-act="mcp" aria-label="MCP"><span class="bwl-ic">' + svg('access') + '</span><span>MCP</span></button>';
    html += '<div class="bwl-acct-row">' +
      '<button type="button" class="bwl-row bwl-acct" data-act="acct" aria-label="חשבון"><span class="bwl-av">' + silhouette + '</span><span class="bwl-who"><b>הארגון שלי</b><small>תוכנית חינמית</small></span></button>' +
      '<button type="button" class="bwl-toggle" data-act="close" aria-label="סגירת התפריט" title="סגירת התפריט">‹</button></div>';
    nav.innerHTML = html;
    nav.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.act === 'home') { if (typeof window.goToHomePage === 'function') window.goToHomePage(); else call('navigateToPage', 'page-home-feed'); return; }
      if (b.dataset.act === 'lang') { var nl = langNow() === 'en' ? 'he' : 'en'; try { localStorage.setItem('user_language', nl); localStorage.setItem('user_language_chosen', '1'); } catch (err) {} location.reload(); return; }
      if (b.dataset.act === 'close') { setClosed(!document.documentElement.classList.contains('bwl-closed')); return; }
      if (b.dataset.act === 'mcp') { mcpInfoOpen(); return; }
      if (b.dataset.act === 'acct') { e.stopPropagation(); call('bufAcctPopToggle'); return; }
      for (var k = 0; k < ITEMS.length; k++) { if (ITEMS[k].id === b.dataset.id) { ITEMS[k].go(); return; } }
    });
    document.body.appendChild(nav);

    var open = document.createElement('button');
    open.id = 'bwl-open';
    open.type = 'button';
    open.setAttribute('aria-label', 'פתיחת התפריט');
    open.title = 'פתיחת התפריט';
    open.textContent = '›';
    open.addEventListener('click', function () { setClosed(false); });
    document.body.appendChild(open);

    setClosed(saved());
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();

/* מחשב: במקום שורת הסינונים בדף הבית מוצג חלון חיפוש יפה (עותק של חיפוש השורה העליונה) */
(function () {
  if (window.__bwHSearch) return;
  window.__bwHSearch = true;
  function place() {
    /* תיבת הפרסום המהיר (lv-hero) מוצגת רק בדף הבית, שבו מופיעה שורת הסינונים */
    var hero = document.querySelector('.lv-hero');
    var homeBar = document.querySelector('.home-ctrl-bar');
    document.documentElement.classList.toggle('bwl-nohero', !!hero && !homeBar);
    if (window.innerWidth < 901) return;
    var bar = document.querySelector('#mainContent .lv-hero') || document.querySelector('#mainContent .home-ctrl-bar') || document.querySelector('.home-ctrl-bar');
    if (!bar || document.querySelector('#mainContent .bwl-hsearch') || (bar.previousElementSibling && bar.previousElementSibling.classList.contains('bwl-hsearch'))) return;
    var src = document.querySelector('header.apple-nav .hdr-search');
    if (!src) return;
    var f = src.cloneNode(true);
    f.classList.add('bwl-hsearch');
    f.removeAttribute('id');
    f.querySelectorAll('[id]').forEach(function (el) { el.removeAttribute('id'); });
    var inp = f.querySelector('input');
    if (inp) inp.value = '';
    f.setAttribute('onsubmit', '');
    /* מקלידים כאן - מיד נפתחות תוצאות החיפוש */
    if (inp) inp.addEventListener('input', function () {
      var v = inp.value;
      var o = document.getElementById('hdr-search-q');
      if (o) o.value = v;
      var bar2 = document.getElementById('site-search');
      if ((!bar2 || getComputedStyle(bar2).display === 'none') && typeof window.openSiteSearch === 'function') window.openSiteSearch();
      if (typeof window.siteSearchInput === 'function') window.siteSearchInput(v);
    });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var o = document.getElementById('hdr-search-q');
      if (o && inp) o.value = inp.value;
      if (typeof window.hdrSearchGo === 'function') window.hdrSearchGo();
    });
    bar.parentNode.insertBefore(f, bar);
  }
  new MutationObserver(place).observe(document.documentElement, { childList: true, subtree: true });
  place();
})();

/* מחשב: הפרסום המהיר דורש תמונה. בלי תמונה - הודעה, ו-Enter לא שולח לצ'אט אלא לפרסום */
(function () {
  if (window.__bwQuickGuard) return;
  window.__bwQuickGuard = true;
  function isDesk() { return window.innerWidth >= 901 && !!document.querySelector('.lv-q-row'); }
  function filesCount() {
    var thumbs = document.querySelectorAll('#lv-q-thumbs img');
    if (thumbs.length) return thumbs.length;
    var f = document.getElementById('lv-q-img'); return f && f.files ? f.files.length : 0;
  }
  function needPhoto() {
    if (filesCount()) return false;
    var msg = document.getElementById('bwl-q-err');
    if (!msg) { msg = document.createElement('div'); msg.id = 'bwl-q-err'; msg.className = 'bwl-q-err'; var row = document.querySelector('.lv-q-row'); if (row) row.parentNode.insertBefore(msg, row.nextSibling); }
    msg.textContent = 'Add at least one photo to post (up to 4)';
    return true;
  }
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (!f || !f.classList || !f.classList.contains('lv-ask') || !isDesk()) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (needPhoto()) return;
    if (typeof window.lvQuickPost === 'function') window.lvQuickPost();
  }, true);
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.lv-q-send');
    if (!b || !isDesk()) return;
    if (needPhoto()) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
})();

/* הסתרת "חדשות" ו"פורומים": כפתורי הניווט והעמודים עצמם. אם הדף הפתוח הוא אחד מהם - חוזרים לדף הבית */
(function () {
  if (window.__bwHideNF) return;
  window.__bwHideNF = true;
  var LABELS = ['חדשות', 'חדשות 📰', 'פורומים', 'News', 'Forums'];
  var PAGE_SEL = '[data-page-id="page-news-main"], [data-page-id="page-forums-main"], .news-page, .forums-page';
  var queued = false;
  function shown(el) { return el && el.offsetParent !== null; }
  function clean() {
    queued = false;
    document.querySelectorAll('button, a, [role="tab"]').forEach(function (b) {
      if (b.closest('#bw-lnav')) return;
      var t = (b.textContent || '').trim();
      if (LABELS.indexOf(t) !== -1 && b.style.display !== 'none') b.style.setProperty('display', 'none', 'important');
    });
    document.querySelectorAll(PAGE_SEL).forEach(function (el) {
      if (!el.style.display || el.style.display !== 'none') el.style.setProperty('display', 'none', 'important');
    });
    var open = Array.prototype.some.call(document.querySelectorAll(PAGE_SEL), shown);
    var now = Date.now();
    if (open && now - (window.__bwNfLast || 0) > 1500 && typeof window.navigateToPage === 'function') { window.__bwNfLast = now; window.navigateToPage('page-home-feed'); }
  }
  function queue() { if (!queued) { queued = true; setTimeout(clean, 50); } }
  new MutationObserver(queue).observe(document.documentElement, { childList: true, subtree: true });
  clean();
})();

/* מסתירים את סמל האתר (האווטאר של האתר) בשורה העליונה במובייל */
(function () {
  if (window.__bwHideLogo) return;
  window.__bwHideLogo = true;
  function hideLogo() {
    document.querySelectorAll('.mt-left-brand .mt-face').forEach(function (e) { e.style.setProperty('display', 'none', 'important'); });
  }
  new MutationObserver(hideLogo).observe(document.documentElement, { childList: true, subtree: true });
  hideLogo();
})();

/* הרשמה/התחברות: בלי תמונות, מינימליסטי (הסתרה בסטייל inline כדי לגבור על כללי CSS אחרים) */
(function () {
  var SEL = '#auth-modal .au-photo-hero, #auth-modal .au-hero, #auth-modal .au-side';
  function clean() {
    var list = document.querySelectorAll(SEL);
    for (var i = 0; i < list.length; i++) {
      list[i].style.setProperty('display', 'none', 'important');
    }
  }
  var pending = false;
  var mo = new MutationObserver(function () {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () { pending = false; clean(); });
  });
  mo.observe(document.documentElement, { childList: true, subtree: true });
  clean();
})();

/* צ'ק ליסט בפרסום מהיר: למנויים בלבד. לא-מנוי נשלח לדף המנוי */
(function () {
  function hasVip() {
    try { return typeof window.hasVipSub === 'function' && !!window.hasVipSub(); } catch (e) { return false; }
  }
  function toast(msg) {
    if (typeof window.showCopyToast === 'function') window.showCopyToast(msg);
  }
  function ensure() {
    var row = document.querySelector('.lv-ask .lv-q-row');
    if (!row || row.querySelector('.bwl-chk')) return;
    var photos = row.querySelector('.lv-q-photos');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lv-q-photos bwl-chk';
    btn.textContent = 'Checklist';
    var file = document.createElement('input');
    file.type = 'file';
    file.hidden = true;
    file.accept = '.pdf,.doc,.docx,.txt,.md,.csv,.xls,.xlsx';
    file.className = 'bwl-chk-file';
    file.addEventListener('change', function () {
      var f = file.files && file.files[0];
      if (f) {
        window.__bwChecklist = f;
        toast('הצ׳ק ליסט צורף למודעה');
      }
    });
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      if (!hasVip()) {
        if (typeof window.subPageOpen === 'function') window.subPageOpen();
        else toast('צ׳ק ליסט זמין למנויים בלבד');
        return;
      }
      file.click();
    });
    if (photos && photos.nextSibling) row.insertBefore(btn, photos.nextSibling);
    else row.appendChild(btn);
    row.appendChild(file);
  }
  var pending = false;
  var mo = new MutationObserver(function () {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () { pending = false; ensure(); });
  });
  mo.observe(document.documentElement, { childList: true, subtree: true });
  ensure();
})();

/* שליחה מהירה: תמונה + טקסט + "שלח" = פרסום ישיר לאתר (מובייל ומחשב) בלי לפתוח את חלון הפרסום */
(function () {
  function toast(msg) {
    if (typeof window.showCopyToast === 'function') window.showCopyToast(msg);
  }
  function direct() {
    window.lvQuickPost = async function () {
      var inp = document.getElementById('lv-ask-in');
      var f = document.getElementById('lv-q-img');
      var txt = (inp ? inp.value : '').trim();
      var files = typeof window.lvQuickFilesGet === 'function' ? window.lvQuickFilesGet() : [];
      if (!files.length && f && f.files && f.files.length) files = Array.from(f.files);
      if (!files.length) {
        var imgs = Array.from(document.querySelectorAll('#lv-q-thumbs img'));
        for (var k = 0; k < imgs.length; k++) {
          try {
            var blob = await (await fetch(imgs[k].src)).blob();
            files.push(new File([blob], 'photo' + k + '.' + ((blob.type || 'image/jpeg').split('/')[1] || 'jpg'), { type: blob.type || 'image/jpeg' }));
          } catch (e) {}
        }
      }
      if (!txt && !files.length) { toast('כתבו משהו או הוסיפו תמונה'); return; }
      if (!files.length) { toast('צריך להוסיף תמונה כדי לפרסם'); return; }
      var lines = txt.split('\n');
      var first = (lines[0] || '').trim();
      var title = (first || 'פרויקט חדש').slice(0, 80);
      var rest = lines.length > 1 ? lines.slice(1).join('\n') : '';
      var desc = first.length > 80 ? (first + (rest ? '\n' + rest : '')) : rest;
      try {
        await window.mkPubPrefill(files, title, desc);
        var ok = await window.mkPubSend();
        if (ok) {
          if (typeof window.lvQuickClear === 'function') window.lvQuickClear();
          else {
            if (inp) inp.value = '';
            if (f) f.value = '';
            var c = document.getElementById('lv-q-count'); if (c) c.textContent = '';
            var t = document.getElementById('lv-q-thumbs'); if (t) { t.innerHTML = ''; t.hidden = true; }
          }
        }
      } catch (e) {
        toast('הפרסום נכשל, נסו שוב');
      }
    };
    window.lvQuickPost.__bwDirect = true;
  }
  var tries = 0;
  var timer = setInterval(function () {
    tries++;
    if (typeof window.lvQuickPost === 'function' && typeof window.mkPubPrefill === 'function' && typeof window.mkPubSend === 'function') {
      clearInterval(timer);
      direct();
    } else if (tries > 100) {
      clearInterval(timer);
    }
  }, 200);
})();

/* צ'ק ליסט בפרסום מהיר: ריבוע לסימון — למנויים בלבד. לא-מנוי נשלח לדף המנוי */
(function () {
  function hasVip() {
    try { return typeof window.hasVipSub === 'function' && !!window.hasVipSub(); } catch (e) { return false; }
  }
  function build() {
    var row = document.querySelector('.lv-ask .lv-q-row');
    if (!row || row.querySelector('label.bwl-mo')) return;
    var old = row.querySelector('button.bwl-chk');
    if (old) old.remove();
    var oldFile = row.querySelector('input.bwl-chk-file');
    if (oldFile) oldFile.remove();
    var label = document.createElement('label');
    label.className = 'bwl-chk bwl-mo';
    label.style.cssText = 'display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border:1px solid #e5e7eb;border-radius:999px;background:#f3f4f6;color:#111;font-size:14px;cursor:pointer;user-select:none;';
    var box = document.createElement('input');
    box.type = 'checkbox';
    box.style.cssText = 'width:16px;height:16px;margin:0;accent-color:#111;cursor:pointer;';
    var txt = document.createElement('span');
    txt.textContent = 'Checklist (למנויים)';
    label.appendChild(box);
    label.appendChild(txt);
    box.addEventListener('change', function () {
      window.__bwMembersOnly = !!box.checked;
    });
    row.appendChild(label);
  }
  var pending = false;
  var mo = new MutationObserver(function () {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () { pending = false; build(); });
  });
  mo.observe(document.documentElement, { childList: true, subtree: true });
  build();
})();


/* הגדרות וקיצורי דרך: משאירים רק את הלשונית "קהילה" */
(function () {
  var opened = false;
  function tidy() {
    var m = document.getElementById("site-settings-modal");
    if (!m) { opened = false; return; }
    var btns = m.querySelectorAll(".sset-tabs button");
    var hasCommunity = false;
    for (var i = 0; i < btns.length; i++) {
      var oc = btns[i].getAttribute("onclick") || "";
      if (oc.indexOf("'community'") !== -1) { hasCommunity = true; continue; }
      btns[i].style.setProperty("display", "none", "important");
    }
    if (hasCommunity && !opened && typeof window.openSiteSettingsModal === "function") {
      opened = true;
      window.openSiteSettingsModal("community");
    }
  }
  var pending = false;
  var mo = new MutationObserver(function () {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () { pending = false; tidy(); });
  });
  mo.observe(document.documentElement, { childList: true, subtree: true });
})();

/* שירות לקוחות: הסתרת שתי שאלות נבחרות מהמדריך */
(function () {
  var HIDE_Q = ['מפתח גישה לקבצים וסרטונים נעולים', 'קובעים תור למפעל או מדפסת 3D'];
  function tidy() {
    var sums = document.querySelectorAll('#sup-modal .sup-faq summary');
    for (var i = 0; i < sums.length; i++) {
      var t = sums[i].textContent || '';
      for (var h = 0; h < HIDE_Q.length; h++) {
        if (t.indexOf(HIDE_Q[h]) !== -1) {
          var d = sums[i].closest('details');
          if (d) d.style.setProperty('display', 'none', 'important');
        }
      }
    }
  }
  var pending = false;
  var mo = new MutationObserver(function () {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () { pending = false; tidy(); });
  });
  mo.observe(document.documentElement, { childList: true, subtree: true });
  tidy();
})();

/* מובייל: בזמן צפייה במודעה (rent-page) מסתירים את שורת הטאבים העליונה כדי שלא תחפה על המודעה */
(function () {
  var pending = false;
  function sync() {
    var open = !!document.querySelector('.rent-page .rn-inner');
    document.documentElement.classList.toggle('mk-detail-open', open);
  }
  var mo = new MutationObserver(function () {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () { pending = false; sync(); });
  });
  mo.observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('resize', sync);
  sync();
})();

/* חיפוש במובייל: כפתור הסגירה מקבל X אמיתי (SVG) במרכז, וכפתור העגלה הצף מוסתר בזמן החיפוש */
(function () {
  var X_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  var pending = false;
  function sync() {
    var c = document.querySelector('#site-search .ss-cancel');
    if (c && c.getAttribute('data-x') !== '1') {
      c.setAttribute('data-x', '1');
      c.innerHTML = X_SVG;
    }
    var fab = document.getElementById('cart-fab');
    var open = document.documentElement.classList.contains('ss-open');
    if (fab) {
      // בטלפון העגלה נמצאת כבר בשורת הטאבים העליונה ("עגלה"), לכן הכפתור הצף מוסתר; גם בזמן חיפוש
      var mobile = window.matchMedia("(max-width: 900px)").matches;
      if (open || mobile) fab.style.setProperty('display', 'none', 'important');
      else fab.style.removeProperty('display');
    }
  }
  var mo = new MutationObserver(function () {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () { pending = false; sync(); });
  });
  mo.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  sync();
})();

/* חיפוש במובייל: כפתור הסגירה מוחלף בכפתור חדש בלי מחלקות (כדי שכללי ה-CSS הישנים לא ישפיעו), עם X מ-SVG במרכז העיגול */
(function () {
  var mq = window.matchMedia('(max-width: 900px)');
  function swap() {
    if (!mq.matches) return;
    var old = document.querySelector('#site-search .ss-cancel');
    if (!old || old.getAttribute('data-swapped') === '1') return;
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', 'סגירת החיפוש');
    b.setAttribute('data-swapped', '1');
    b.style.cssText = 'display:flex !important;align-items:center !important;justify-content:center !important;width:36px !important;height:36px !important;min-width:36px !important;padding:0 !important;margin:0 !important;border-radius:50% !important;border:1px solid rgba(255,255,255,.16) !important;background:rgba(255,255,255,.05) !important;cursor:pointer !important;flex:none !important;position:relative !important;overflow:visible !important;color:#e4e4e7 !important;';
    b.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:block !important;width:16px !important;height:16px !important;margin:0 !important;pointer-events:none !important;"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    b.addEventListener('click', function () { if (typeof window.closeSiteSearch === 'function') window.closeSiteSearch(); });
    old.parentNode.insertBefore(b, old);
    old.parentNode.removeChild(old);
  }
  var pending = false;
  var mo = new MutationObserver(function () {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () { pending = false; swap(); });
  });
  mo.observe(document.documentElement, { childList: true, subtree: true });
  swap();
})();

/* ===== תפריט הנוסף במובייל: במקום "הגדרות ותצוגה" — בהירות (לחיצה מחליפה כהה/בהיר ונשארים בתפריט) + כניסה והרשמה לאורחים ===== */
(function () {
  var IC = function (d) {
    return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
  };
  var STATE = 'display:inline-block;margin-inline-start:auto;font-size:12px;font-weight:700;padding:3px 10px;border-radius:999px;background:rgba(127,127,127,.16);color:inherit;';

  function isGuest() {
    var bs = document.querySelectorAll('button');
    for (var i = 0; i < bs.length; i++) {
      var tx = (bs[i].textContent || '').trim();
      var al = bs[i].getAttribute('aria-label') || bs[i].getAttribute('title') || '';
      if (tx === 'התחבר' || al.indexOf('אורח') > -1) return true;
    }
    return false;
  }

  function mkBtn(html, onclick) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'mt-drop-it';
    b.innerHTML = html;
    b.setAttribute('onclick', onclick);
    return b;
  }

  function fix(drop) {
    // הסרת "חיפוש באתר" ו"התראות" מהתפריט במובייל (הפיצ׳רים עצמם נשארים באתר)
    var hide = drop.querySelectorAll('button.mt-drop-it');
    for (var h = 0; h < hide.length; h++) {
      var ht = (hide[h].textContent || '');
      if (/חיפוש באתר|Search the site|התראות|Notifications/.test(ht)) hide[h].parentNode.removeChild(hide[h]);
    }
    var rows = drop.querySelectorAll('button.mt-drop-it');
    var st = null;
    for (var i = 0; i < rows.length; i++) if ((rows[i].textContent || '').indexOf('הגדרות ותצוגה') > -1) st = rows[i];
    if (!st || st.getAttribute('data-fixed')) return;
    st.setAttribute('data-fixed', '1');

    var dark = document.documentElement.classList.contains('theme-dark');
    var theme = mkBtn(
      IC('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>') +
      '<span>בהירות</span><em style="' + STATE + '">' + (dark ? 'כהה' : 'בהיר') + '</em>',
      "event.stopPropagation(); toggleSiteTheme(); var d = document.documentElement.classList.contains('theme-dark'); this.querySelector('em').textContent = d ? 'כהה' : 'בהיר';"
    );
    st.parentNode.insertBefore(theme, st);

    if (isGuest()) {
      var login = mkBtn(
        IC('<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/>') + '<span>כניסה</span>',
        "document.getElementById('mt-drop')?.remove(); openLiveChatLogin();"
      );
      var signup = mkBtn(
        IC('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>') + '<span>הרשמה</span>',
        "document.getElementById('mt-drop')?.remove(); openLiveChatLogin(); setTimeout(function () { if (typeof authSetMode === 'function') authSetMode('signup'); }, 60);"
      );
      st.parentNode.insertBefore(login, st);
      st.parentNode.insertBefore(signup, st);
    }
    st.parentNode.removeChild(st);
  }

  var mo = new MutationObserver(function (muts) {
    for (var i = 0; i < muts.length; i++) {
      var ns = muts[i].addedNodes;
      for (var j = 0; j < ns.length; j++) {
        var n = ns[j];
        if (n.nodeType === 1 && n.id === 'mt-drop') fix(n);
      }
    }
  });
  mo.observe(document.documentElement, { childList: true, subtree: true });
})();

/* ===== מובייל: בדף הבית כפתור החץ (→) לא מחזיר לשום מקום — הוא מחזיר את המסך לראש הפיד ===== */
(function () {
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('#hdr-back, .mt-home') : null;
    if (!b) return;
    var home = !!document.querySelector('.home-feed-page');
    var inner = document.querySelector('.art-back-btn, .pf-back, .fo-nav .fo-back, .q-back');
    if (home && !inner) {
      e.stopImmediatePropagation();
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, true);
})();

/* ===== מובייל: הכפתור "ביקורות" במודעה פותח ישר את טופס כתיבת הביקורת (ולא רק גולל לאזור) ===== */
(function () {
  document.addEventListener('click', function (e) {
    var pill = e.target && e.target.closest ? e.target.closest('.mk-pill-rev') : null;
    if (!pill) return;
    if (window.innerWidth > 900) return;
    var sec = document.getElementById('mk-reviews');
    var form = document.querySelector('.mk-rev-form');
    if (!sec || !form) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    var lower = document.querySelector('.mk-lower');
    if (lower) lower.hidden = false;
    sec.hidden = false;
    form.hidden = false;
    var box = form.querySelector('.mk-rev-text');
    sec.scrollIntoView({ block: 'start', behavior: 'smooth' });
    setTimeout(function () { if (box) { box.focus(); } }, 350);
  }, true);
})();

/* ===== עגלה: כפתור העגלה (וכפתור "לעגלה" בהודעה) פותחים תמיד את לשונית המוצרים — שם מופיעים הפריטים שהוספת ===== */
(function () {
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('button') : null;
    if (!b) return;
    var oc = b.getAttribute('onclick') || '';
    if (oc !== 'cartOpen()') return;
    if (typeof window.cartOpen !== 'function') return;
    e.stopImmediatePropagation();
    e.preventDefault();
    window.cartOpen('cart');
  }, true);
})();

/* ===== מובייל: "הפרופיל שלי" מימין בשורה העליונה. לא מחובר — נשלחים ישר להרשמה; מחובר — לפרופיל ===== */
(function () {
  function place() {
    var menu = document.querySelector('#m-top .mt-theme');
    if (!menu || !menu.parentNode) return;
    var old = document.querySelector('#m-top .mt-me-r');
    var orig = document.querySelector('#m-top .mt-me');
    if (orig) orig.style.setProperty('display', 'none', 'important');
    if (old) { refresh(old); return; }
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'mt-circ mt-me-r';
    b.setAttribute('aria-label', 'הפרופיל שלי');
    b.setAttribute('title', 'הפרופיל שלי');
    b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/></svg>';
    b.addEventListener('click', function (e) {
      e.preventDefault();
      var mine = document.querySelector('#m-top .mt-me');
      var guest = !mine || mine.classList.contains('guest');
      if (guest) {
        if (typeof window.openLiveChatLogin === 'function') window.openLiveChatLogin();
        setTimeout(function () { if (typeof window.authSetMode === 'function') window.authSetMode('signup'); }, 60);
      } else if (typeof window.mtMe === 'function') {
        window.mtMe();
      }
    });
    menu.parentNode.insertBefore(b, menu);
    refresh(b);
  }
  function refresh(b) {
    b.style.setProperty('display', 'inline-flex', 'important');
    b.style.setProperty('justify-content', 'center', 'important');
    b.style.setProperty('align-items', 'center', 'important');
    var ic = b.querySelector('svg');
    if (ic) ic.style.setProperty('margin', '0', 'important');
    var mine = document.querySelector('#m-top .mt-me');
    var guest = !mine || mine.classList.contains('guest');
    b.setAttribute('data-guest', guest ? '1' : '0');
    b.setAttribute('aria-label', guest ? 'הרשמה / כניסה' : 'הפרופיל שלי');
  }
  var pending = false;
  new MutationObserver(function () {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () { pending = false; place(); });
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  place();
})();

/* ===== מחשב: שורת הטאבים כמו במובייל (בית · במעקב · עסקאות · אישי · עגלה) מעל הפיד ===== */
(function () {
  var ID = 'dsk-mt-tabs';
  var TABS = [
    { t: 'בית', key: 'home', go: function () { run('goToHomePage'); } },
    { t: 'במעקב', key: 'feed', go: function () { run('mktFeedOpen'); } },
    { t: 'עסקאות', key: 'deals', go: function () { run('dlsOpen'); } },
    { t: 'אישי', key: 'details', go: function () { run('detailsOpen'); } },
    { t: 'עגלה', key: 'cart', go: function () { run('cartOpen'); } },
    { t: 'מניות', key: 'stocks', go: function () { run('stocksOpen'); } }
  ];
  // טאבים למנהל: ניהול מלאי/מכירות (תובנות) ובקשות לאישור
  var ADMIN_TABS = [
    { t: 'ניהול', key: 'admin-insights', go: function () { try { if (typeof window.mgmtOpen === 'function') window.mgmtOpen('store'); } catch (e) { console.error(e); } } },
    { t: 'בקשות לאישור', key: 'admin-requests', go: function () { try { if (typeof window.navigateToPage === 'function') window.navigateToPage('page-requests-main'); } catch (e) { console.error(e); } } }
  ];
  var active = 'home';
  setInterval(function () { place(); }, 1500);
  // מפעיל פונקציה של האתר ישירות (בלי שכבת המובייל). שגיאה נרשמת בקונסול
  function run(name) {
    try {
      var f = window[name];
      if (typeof f === 'function') f();
      else console.warn('[desktop tabs] missing ' + name);
    } catch (e) { console.error('[desktop tabs] ' + name + ' failed', e); }
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
  }
  // חלון ההודעות במחשב נפתח במצב קומפקטי (כרטיס, כמו העגלה); הגדלה למסך מלא בכפתור
  function ensureMessagesCompact() {
    var m = document.getElementById('messages-modal');
    if (!m) return;
    var shown = m.classList.contains('show');
    if (shown && !m._wasShown) { m._wasShown = true; if (window.innerWidth >= 900) m.classList.add('tg-compact'); }
    if (!shown) m._wasShown = false;
  }
  function place() {
    ensureMessagesCompact();
    var main = document.querySelector('main');
    if (!main || !main.parentNode) return;
    var box = document.getElementById(ID);
    // טאבי מנהל מופיעים רק למנהל מחובר; אם המצב השתנה (התחברות/התנתקות) בונים את השורה מחדש
    var adm = typeof window.isAdmin === 'function' && !!window.isAdmin();
    if (box && box.dataset.admin !== (adm ? '1' : '0')) { box.remove(); box = null; }
    if (!box) {
      box = document.createElement('nav');
      box.id = ID; box.className = 'dsk-mt-tabs'; box.setAttribute('aria-label', 'ניווט עליון');
      box.dataset.admin = adm ? '1' : '0';
      box.style.setProperty('opacity', '1', 'important');
      box.style.setProperty('animation', 'none', 'important');
      (adm ? TABS.concat(ADMIN_TABS) : TABS).forEach(function (tb) {
        var c = document.createElement('button');
        c.type = 'button'; c.textContent = tb.t; c.dataset.key = tb.key;
        c.addEventListener('click', function () {
          active = tb.key;
          sync(box);
          tb.go();
        });
        box.appendChild(c);
      });
      var topEl = main.querySelector(':scope > .site-top');
      main.insertBefore(box, topEl ? topEl.nextSibling : main.firstChild);
    }
    sync(box);
  }
  function sync(box) {
    [].forEach.call(box.querySelectorAll('button'), function (c) {
      var on = c.dataset.key === active;
      if (c.classList.contains('on') !== on) c.classList.toggle('on', on);
    });
  }
  var pending = false;
  new MutationObserver(function () {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () { pending = false; place(); });
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  place();
})();

/* ===== מצב בהיר: פאנלים כהים גדולים (דשבורד/תובנות/ניהול מוצרים) נהפכים ללבנים; טקסט בהיר בתוכם נהפך לכהה. כפתורים וחלונות צפים לא נגעים בהם ===== */
(function () {
  var EXCL = 'button,a,input,textarea,select,img,svg,canvas,#messages-modal,#messages-modal *,#dsk-mt-tabs,#auth-modal,#auth-modal *,#cart-panel,#cart-panel *,.ask-card,.ask-card *,.cmc-wrap,.cmc-wrap *,.cmc-modal,.cmc-modal *';
  var timer = null;
  function lum(rgb) {
    var m = rgb.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/);
    if (!m) return null;
    if (m[4] !== undefined && parseFloat(m[4]) < 0.5) return null;
    return 0.2126 * m[1] + 0.7152 * m[2] + 0.0722 * m[3];
  }
  function fixText(el) {
    [].forEach.call(el.querySelectorAll('*'), function (c) {
      if (c.matches(EXCL)) return;
      var col = lum(getComputedStyle(c).color);
      if (col === null) return;
      if (col > 240) c.style.setProperty('color', '#111', 'important');
      else if (col > 100) c.style.setProperty('filter', 'brightness(0.6) saturate(1.3)', 'important');
    });
  }
  var queue = [];
  var fullPending = true;
  function check(el) {
    if (el.dataset.lpDone || el.matches(EXCL) || el.closest(EXCL)) return;
    var r = el.getBoundingClientRect();
    if (r.width < 150 || r.height < 60) return;
    var l = lum(getComputedStyle(el).backgroundColor);
    if (l === null || l > 40) return;
    el.style.setProperty('background', '#fff', 'important');
    el.dataset.lpDone = '1';
    fixText(el);
  }
  // סריקה: רק הצמתים שנוספו/השתנו (לא כל הדף בכל שינוי), בזמן סרק כדי לא לתקוע את הגלילה
  function pass() {
    timer = null;
    if (document.documentElement.classList.contains('theme-dark')) { queue = []; return; }
    var nodes = queue; queue = [];
    if (fullPending) {
      fullPending = false;
      nodes = [document.body];
    }
    nodes.forEach(function (n) {
      if (!n || n.nodeType !== 1 || !n.isConnected) return;
      check(n);
      [].forEach.call(n.querySelectorAll('*'), check);
    });
  }
  function schedule() {
    if (timer) return;
    timer = setTimeout(function () {
      if (window.requestIdleCallback) requestIdleCallback(pass, { timeout: 600 });
      else pass();
    }, 500);
  }
  new MutationObserver(function (muts) {
    muts.forEach(function (m) {
      if (m.type === 'childList') m.addedNodes.forEach(function (n) { if (n.nodeType === 1) queue.push(n); });
      else if (m.target && m.target.nodeType === 1) queue.push(m.target);
    });
    if (queue.length || fullPending) schedule();
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  setTimeout(schedule, 1500);
})();


/* ===== חיפוש במצב בהיר: לבן עם כתב שחור. הסגנון נכנס כסגנון מוטבע (גובר על כללים ישנים כהים), ומתעדכן בזמן החיפוש. במצב כהה מנקים אותו ===== */
(function () {
  var MARK = 'data-lsearch';
  var TXT = '#111111', WHITE = '#ffffff', FIELD = '#f3f4f6';
  function paint(root) {
    var light = !document.documentElement.classList.contains('theme-dark');
    var nodes = root.querySelectorAll('*');
    var all = [root].concat([].slice.call(nodes));
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (!(el instanceof HTMLElement)) continue;
      if (!light) {
        if (el.hasAttribute(MARK)) { el.removeAttribute(MARK); el.style.removeProperty('background'); el.style.removeProperty('background-color'); el.style.removeProperty('color'); el.style.removeProperty('opacity'); }
        continue;
      }
      el.setAttribute(MARK, '1');
      var isField = el.classList.contains('ss-field') || el.id === 'site-search-input';
      var isOn = el.classList.contains('on') || el.closest && el.closest('.on');
      if (el === root || el.id === 'site-search-results' || el.classList.contains('ss-bar') || el.classList.contains('ss-results')) {
        el.style.setProperty('background-color', WHITE, 'important');
      } else if (isField) {
        el.style.setProperty('background-color', el.id === 'site-search-input' ? 'transparent' : FIELD, 'important');
      } else if (!isOn && /(^|\s)ss-/.test(el.className && el.className.baseVal === undefined ? el.className : '')) {
        el.style.setProperty('background-color', WHITE, 'important');
      }
      if (el.tagName !== 'svg' && el.tagName !== 'path' && el.tagName !== 'circle' && el.tagName !== 'line' && el.tagName !== 'rect' && el.tagName !== 'polyline') {
        el.style.setProperty('color', TXT, 'important');
      }
      el.style.setProperty('opacity', '1', 'important');
    }
  }
  function tick() {
    if (!document.documentElement.classList.contains('ss-open')) return; // רק כשהחיפוש פתוח
    var s = document.getElementById('site-search');
    var r = document.getElementById('site-search-results');
    if (s) paint(s);
    if (r) paint(r);
  }
  setInterval(tick, 400);
  document.addEventListener('click', function () { setTimeout(tick, 0); }, true);
})();
