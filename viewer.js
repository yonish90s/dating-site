// ============================================================
// צפייה במסך מלא בתמונות המודעות (מובייל + מחשב), בסגנון "פוסט פתוח":
// רקע שחור, חץ חזרה ו"עוד" למעלה, תמונה גדולה במרכז, פס תמונות ממוזערות לזפזוף בין המודעות,
// שורת המפרסם עם כפתור מעקב, כותרת, כפתורי פעולה עגולים (אותם אייקונים ופעולות כמו בכרטיס באתר)
// ושדה "כתבו תגובה". הנתונים נלקחים מכרטיסי המודעות שבדף — אין שינוי במידע או בקוד הקיים.
// + החלקה ימינה/שמאלה בין העמודים העליונים (בית, במעקב, עסקאות...) במובייל.
// להסרה: למחוק את viewer.js ואת viewer.css מ-index.html.
// ============================================================
(function () {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
  var svg = function (d, w) { return '<svg viewBox="0 0 24 24" width="' + (w || 22) + '" height="' + (w || 22) + '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };

  // ---------- נתוני כרטיס מודעה מתוך הדף ----------
  function cardImgs(card) {
    var list = [];
    card.querySelectorAll('.tw-strip img, .tw-media > img').forEach(function (im) {
      var s = im.currentSrc || im.getAttribute('src');
      if (s && list.indexOf(s) < 0) list.push(s);
    });
    return list;
  }
  function cardData(card) {
    var text = card.querySelector('.tw-text b');
    var who = card.querySelector('.tw-who');
    var av = card.querySelector('.tw-av');
    var meta = card.querySelector('.tw-meta');
    var price = card.querySelector('.mk-sg-price');
    var desc = card.querySelector('.tw-desc');
    return {
      card: card,
      id: card.getAttribute('data-id') || '',
      imgs: cardImgs(card),
      title: text ? text.textContent.trim() : '',
      desc: desc ? desc.textContent.trim() : '',
      who: who ? who.textContent.trim() : '',
      avHTML: av ? av.innerHTML : '',
      meta: meta ? meta.textContent.trim() : '',
      price: price ? price.textContent.trim() : '',
      verified: !!card.querySelector('.tw-head .vseal, .tw-head [class*="verified"]')
    };
  }
  function feedCards() {
    return Array.prototype.slice.call(document.querySelectorAll('.tw-post[data-id]')).filter(function (c) {
      return c.offsetParent && cardImgs(c).length && !c.querySelector('.mk-lock-badge');
    });
  }

  // ---------- מצב ----------
  var PV = { items: [], i: 0, img: 0, el: null, single: false };

  function actButtons(card) {
    if (!card) return [];
    // אותם כפתורים בדיוק כמו בכרטיס (לב, תגובות, ריפוסט, הודעה, שמירה...) — לחיצה מפעילה את הכפתור המקורי
    // בסדר של הפוסט בתמונה: תגובות · ריפוסט · לייק · שמירה · שיתוף (הודעה)
    var order = ['mk-a-cmt', 'mk-a-rep', 'mk-a-like', 'mk-a-save', 'mk-a-share'];
    var all = Array.prototype.slice.call(card.querySelectorAll('.tw-acts [role="button"], .tw-acts button, .mk-det-hover-acts [role="button"], .mk-det-hover-acts button'));
    return order.map(function (cls) {
      return all.filter(function (b) { return b.classList.contains(cls) && b.querySelector('svg'); })[0];
    }).filter(Boolean);
  }

  function render() {
    var it = PV.items[PV.i];
    if (!it || !PV.el) return;
    if (PV.el.classList.contains('pv-zoomed')) { PV.el.classList.remove('pv-zoomed'); var zi = PV.el.querySelector('.pv-img'); zi.style.transform = ''; zi.style.transformOrigin = ''; }
    var src = it.imgs[PV.img] || it.imgs[0] || '';
    var stage = PV.el.querySelector('.pv-img');
    if (stage.getAttribute('src') !== src) {
      stage.classList.remove('in');
      stage.setAttribute('src', src);
      stage.onload = function () { stage.classList.add('in'); };
      if (stage.complete) stage.classList.add('in');
    }
    stage.setAttribute('alt', it.title || '');
    // נקודות לתמונות של אותה מודעה
    var dots = PV.el.querySelector('.pv-dots');
    dots.innerHTML = it.imgs.length > 1 ? it.imgs.map(function (_, k) { return '<i' + (k === PV.img ? ' class="on"' : '') + '></i>'; }).join('') : '';
    // פס ממוזערות: כל המודעות (או כל התמונות כשיש מודעה אחת)
    var strip = PV.el.querySelector('.pv-strip');
    var thumbs = PV.items.length > 1
      ? PV.items.map(function (x, k) { return { src: x.imgs[0], on: k === PV.i, go: 'i' + k }; })
      : it.imgs.map(function (s, k) { return { src: s, on: k === PV.img, go: 'm' + k }; });
    strip.innerHTML = thumbs.length > 1 ? thumbs.map(function (t) {
      return '<button type="button" class="pv-th' + (t.on ? ' on' : '') + '" data-go="' + t.go + '"><img src="' + esc(t.src) + '" alt="" loading="lazy" decoding="async"></button>';
    }).join('') : '';
    var onTh = strip.querySelector('.pv-th.on');
    if (onTh && onTh.scrollIntoView) try { onTh.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); } catch (e) {}
    // מפרסם
    var head = PV.el.querySelector('.pv-author');
    var follow = it.card && it.card.querySelector('.tw-head .card-follow-h, .tw-head [class*="follow"]');
    head.innerHTML = it.who ? (
      '<div class="pv-av">' + it.avHTML + '</div>' +
      '<div class="pv-who"><b>' + esc(it.who) + (it.verified ? ' <span class="pv-ver">' + svg('<path d="M20 6 9 17l-5-5"/>', 12) + '</span>' : '') + '</b>' +
      (it.meta ? '<small>' + esc(it.meta) + '</small>' : '') + '</div>' +
      (follow ? '<button type="button" class="pv-follow" style="color:var(--pv-btn-fg) !important;background:var(--pv-btn) !important;opacity:1 !important">' + esc(follow.textContent.trim() || 'Follow') + '</button>' : '')
    ) : '';
    var cap = PV.el.querySelector('.pv-cap');
    cap.innerHTML = (it.title ? '<b>' + esc(it.title) + '</b>' : '') + (it.price ? '<span class="pv-price">' + esc(it.price) + '</span>' : '') + (it.desc ? '<p>' + esc(it.desc) + '</p>' : '');
    // כפתורי פעולה
    var acts = PV.el.querySelector('.pv-acts');
    var btns = actButtons(it.card);
    acts.innerHTML = btns.map(function (b, k) {
      var n = b.querySelector('.mk-n, .pti-n');
      var cnt = n ? n.textContent.trim() : '';
      var on = /\b(on|liked|active|is-on|saved)\b/.test(b.className);
      return '<button type="button" class="pv-act' + (cnt ? ' has-n' : ' ic-only') + (on ? ' on' : '') + '" data-k="' + k + '" aria-label="' + esc(b.getAttribute('aria-label') || '') + '">' +
        (b.querySelector('svg') ? b.querySelector('svg').outerHTML : '') + (cnt ? '<span>' + esc(cnt) + '</span>' : '') + '</button>';
    }).join('');
    PV.el.querySelector('.pv-reply').style.display = btns.some(function (b) { return /mk-a-cmt/.test(b.className); }) ? '' : 'none';
    PV.el.querySelector('.pv-prev').style.visibility = (PV.i > 0 || PV.img > 0) ? '' : 'hidden';
    PV.el.querySelector('.pv-next').style.visibility = (PV.i < PV.items.length - 1 || PV.img < it.imgs.length - 1) ? '' : 'hidden';
  }

  function step(dir) {
    var it = PV.items[PV.i];
    if (!it) return;
    if (dir > 0) {
      if (PV.img < it.imgs.length - 1) PV.img++;
      else if (PV.i < PV.items.length - 1) { PV.i++; PV.img = 0; }
      else return bump(dir);
    } else {
      if (PV.img > 0) PV.img--;
      else if (PV.i > 0) { PV.i--; PV.img = Math.max(0, PV.items[PV.i].imgs.length - 1); }
      else return bump(dir);
    }
    render();
  }
  function bump(dir) {
    var img = PV.el && PV.el.querySelector('.pv-img');
    if (!img) return;
    img.style.transform = 'translateX(' + (-dir * 18) + 'px)';
    setTimeout(function () { img.style.transform = ''; }, 160);
  }

  function build() {
    var el = document.createElement('div');
    el.id = 'pv-viewer';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'תמונה במסך מלא');
    el.innerHTML =
      '<div class="pv-top">' +
        '<button type="button" class="pv-round pv-back" aria-label="חזרה">' + svg('<path d="M19 12H5M12 19l-7-7 7-7"/>') + '</button>' +
        '<button type="button" class="pv-round pv-more" aria-label="פתיחת המודעה">' + svg('<circle cx="5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="19" cy="12" r="1.3" fill="currentColor"/>') + '</button>' +
      '</div>' +
      '<div class="pv-stage">' +
        '<button type="button" class="pv-nav pv-prev" aria-label="הקודם">' + svg('<path d="M15 18l-6-6 6-6"/>') + '</button>' +
        '<img class="pv-img" alt="" draggable="false">' +
        '<button type="button" class="pv-nav pv-next" aria-label="הבא">' + svg('<path d="M9 18l6-6-6-6"/>') + '</button>' +
        '<div class="pv-dots"></div>' +
      '</div>' +
      '<div class="pv-bottom">' +
        '<div class="pv-strip"></div>' +
        '<div class="pv-author"></div>' +
        '<div class="pv-cap"></div>' +
        '<div class="pv-acts"></div>' +
        '<button type="button" class="pv-reply">כתבו תגובה…</button>' +
      '</div>';
    document.body.appendChild(el);

    el.querySelector('.pv-back').onclick = close;
    el.querySelector('.pv-more').onclick = function () {
      var it = PV.items[PV.i]; close();
      if (it && it.id && typeof window.rentOpen === 'function') window.rentOpen(it.id);
    };
    el.querySelector('.pv-prev').onclick = function (e) { e.stopPropagation(); step(-1); };
    el.querySelector('.pv-next').onclick = function (e) { e.stopPropagation(); step(1); };
    el.querySelector('.pv-strip').onclick = function (e) {
      var b = e.target.closest('.pv-th'); if (!b) return;
      var g = b.getAttribute('data-go') || '';
      if (g[0] === 'i') { PV.i = +g.slice(1); PV.img = 0; } else PV.img = +g.slice(1);
      render();
    };
    el.querySelector('.pv-acts').onclick = function (e) {
      var b = e.target.closest('.pv-act'); if (!b) return;
      var orig = actButtons(PV.items[PV.i] && PV.items[PV.i].card)[+b.getAttribute('data-k')];
      if (!orig) return;
      var opensPanel = /mk-a-cmt|mk-a-share|mk-a-rep/.test(orig.className);
      if (opensPanel) close();
      orig.click();
      if (!opensPanel) setTimeout(render, 350);
    };
    el.querySelector('.pv-reply').onclick = function () {
      var c = actButtons(PV.items[PV.i] && PV.items[PV.i].card).filter(function (b) { return /mk-a-cmt/.test(b.className); })[0];
      close();
      if (c) c.click();
    };
    el.querySelector('.pv-author').onclick = function (e) {
      var it = PV.items[PV.i]; if (!it || !it.card) return;
      if (e.target.closest('.pv-follow')) {
        var f = it.card.querySelector('.tw-head .card-follow-h, .tw-head [class*="follow"]');
        if (f) { f.click(); setTimeout(render, 350); }
        return;
      }
      var who = it.card.querySelector('.tw-who');
      if (who) { close(); who.click(); }
    };
    // לחיצה על הרקע השחור (לא על התמונה) — סגירה במחשב
    el.querySelector('.pv-stage').addEventListener('click', function (e) {
      if (e.target === e.currentTarget && window.innerWidth > 768) close();
    });
    // זום: לחיצה כפולה (או נגיעה כפולה) מגדילה פי 2.5 בנקודה שנלחצה; שוב — חזרה
    var stg = el.querySelector('.pv-stage');
    var zoomAt = function (cx, cy) {
      var im = el.querySelector('.pv-img');
      if (el.classList.contains('pv-zoomed')) { el.classList.remove('pv-zoomed'); im.style.transformOrigin = ''; im.style.transform = ''; return; }
      var r = im.getBoundingClientRect();
      im.style.transformOrigin = ((cx - r.left) / r.width * 100) + '% ' + ((cy - r.top) / r.height * 100) + '%';
      im.style.transform = 'scale(2.5)';
      el.classList.add('pv-zoomed');
    };
    stg.addEventListener('dblclick', function (e) { if (e.target.classList.contains('pv-img')) zoomAt(e.clientX, e.clientY); });
    var lastTap = 0;
    // במצב זום: גרירה מזיזה את נקודת ההגדלה
    stg.addEventListener('touchmove', function (e) {
      if (!el.classList.contains('pv-zoomed') || e.touches.length !== 1) return;
      var im = el.querySelector('.pv-img'), r = stg.getBoundingClientRect();
      im.style.transformOrigin = ((e.touches[0].clientX - r.left) / r.width * 100) + '% ' + ((e.touches[0].clientY - r.top) / r.height * 100) + '%';
    }, { passive: true });
    stg.addEventListener('mousemove', function (e) {
      if (!el.classList.contains('pv-zoomed')) return;
      var im = el.querySelector('.pv-img'), r = stg.getBoundingClientRect();
      im.style.transformOrigin = ((e.clientX - r.left) / r.width * 100) + '% ' + ((e.clientY - r.top) / r.height * 100) + '%';
    });
    // החלקה: ימינה/שמאלה = תמונה/מודעה הבאה, למטה = סגירה
    var sx = 0, sy = 0, st = 0, drag = false;
    stg.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      var now = Date.now();
      if (now - lastTap < 280 && e.target.classList.contains('pv-img')) { lastTap = 0; drag = false; zoomAt(e.touches[0].clientX, e.touches[0].clientY); return; }
      lastTap = now;
      if (el.classList.contains('pv-zoomed')) { drag = false; return; }
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now(); drag = true;
    }, { passive: true });
    stg.addEventListener('touchmove', function (e) {
      if (!drag) return;
      var dx = e.touches[0].clientX - sx, dy = e.touches[0].clientY - sy;
      var img = el.querySelector('.pv-img');
      if (Math.abs(dy) > Math.abs(dx) && dy > 0) { img.style.transform = 'translateY(' + dy + 'px) scale(' + Math.max(0.85, 1 - dy / 1600) + ')'; el.style.background = 'rgba(0,0,0,' + Math.max(0.4, 1 - dy / 500) + ')'; }
      else img.style.transform = 'translateX(' + dx * 0.6 + 'px)';
    }, { passive: true });
    stg.addEventListener('touchend', function (e) {
      if (!drag) return; drag = false;
      var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      var img = el.querySelector('.pv-img');
      img.style.transform = ''; el.style.background = '';
      if (dy > 110 && Math.abs(dy) > Math.abs(dx)) return close();
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
        var rtl = getComputedStyle(document.documentElement).direction === 'rtl';
        step((dx < 0) !== rtl ? 1 : -1);
      }
    });
    document.addEventListener('keydown', onKey);
    PV.el = el;
  }
  function onKey(e) {
    if (!PV.el) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
  }

  function open(items, i, img) {
    if (!items.length) return;
    PV.items = items; PV.i = Math.max(0, Math.min(items.length - 1, i || 0)); PV.img = img || 0;
    if (!PV.el) build();
    document.documentElement.classList.add('pv-open');
    PV.el.classList.add('show');
    render();
    try { history.pushState({ pv: 1 }, ''); PV.pushed = true; } catch (e) {}
  }
  function close(fromPop) {
    if (!PV.el) return;
    document.removeEventListener('keydown', onKey);
    PV.el.remove(); PV.el = null;
    document.documentElement.classList.remove('pv-open');
    if (PV.pushed && fromPop !== true) { PV.pushed = false; try { history.back(); } catch (e) {} }
    PV.pushed = false;
  }
  window.addEventListener('popstate', function () { if (PV.el) { PV.pushed = false; close(true); } });

  window.pvOpenCard = function (card, imgIdx) {
    var cards = feedCards();
    var items = cards.map(cardData);
    var k = cards.indexOf(card);
    if (k < 0) { items = [cardData(card)]; k = 0; }
    open(items, k, imgIdx || 0);
  };
  window.pvOpenImages = function (srcs, idx, info) {
    var it = Object.assign({ card: null, id: '', imgs: srcs, title: '', desc: '', who: '', avHTML: '', meta: '', price: '' }, info || {});
    open([it], 0, idx || 0);
  };
  window.pvClose = close;

  // ---------- חיבור: לחיצה על תמונה בכרטיס מודעה פותחת את המסך המלא ----------
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    // תמונות בתוך עמוד המודעה (הגלריה) — מסך מלא עם כל תמונות המודעה וכפתורי הפעולה של העמוד
    var gimg = e.target.closest('.rn-det-gal .mp-slide img, .rn-det-gal > img, .mk-watch .mp-slide img');
    // מודעה נעולה ל-VIP: לא פותחים מסך מלא (נשאר מסך הנעילה הרגיל)
    if (gimg && gimg.closest('.is-vip-locked, .mk-vip-gate')) gimg = null;
    if (gimg) {
      var gal = gimg.closest('.rn-det-gal, .mp-gal') || gimg.parentElement;
      if (gal._swipedAt && Date.now() - gal._swipedAt < 280) return;
      e.preventDefault(); e.stopPropagation();
      var gs = [];
      gal.querySelectorAll('.mp-slide img, .mp-thumbs img').forEach(function (x) { var s2 = x.getAttribute('src'); if (s2 && gs.indexOf(s2) < 0) gs.push(s2); });
      if (!gs.length) gs = [gimg.getAttribute('src')];
      var root = gimg.closest('.rn-det, .mk-watch, .rent-page') || document;
      var h = root.querySelector('h1, h2, .rn-det-title, .mk-w-title');
      var pr = root.querySelector('.rn-det-price, .mk-det-price, [class*="det-price"]');
      var it = { card: root, id: '', imgs: gs, title: h ? h.textContent.trim() : '', desc: '', who: '', avHTML: '', meta: '', price: pr ? pr.textContent.trim() : '' };
      open([it], 0, Math.max(0, gs.indexOf(gimg.getAttribute('src'))));
      return;
    }
    // מצב רשימה: לחיצה על התמונה הקטנה פותחת אותה במסך מלא (לחיצה על שאר השורה — המודעה)
    var lth = e.target.closest('.fdl-row .fdl-th img');
    if (lth) {
      e.preventDefault(); e.stopPropagation();
      var row = lth.closest('.fdl-row');
      var rows = Array.prototype.slice.call(document.querySelectorAll('.fdl-row')).filter(function (r) { return r.querySelector('.fdl-th img'); });
      var items = rows.map(function (r) {
        var b = r.querySelector('.fdl-tx b'), sm = r.querySelector('.fdl-tx small'), p = r.querySelector('.fdl-pr');
        return { card: null, id: r.getAttribute('data-id') || '', imgs: [r.querySelector('.fdl-th img').getAttribute('src')], title: b ? b.textContent.trim() : '', desc: '', who: '', avHTML: '', meta: sm ? sm.textContent.trim() : '', price: p ? p.textContent.trim() : '' };
      });
      open(items, rows.indexOf(row), 0);
      return;
    }
    var img = e.target.closest('.tw-post .tw-media > img, .tw-post .tw-strip img');
    if (!img) return;
    var card = img.closest('.tw-post');
    if (card.querySelector('.mk-lock-badge')) return;   // נעולה ל-VIP — הלחיצה פותחת את מסך הנעילה כרגיל
    var strip = img.closest('.tw-strip');
    if (strip && strip._swipedAt && Date.now() - strip._swipedAt < 280) return;
    e.preventDefault(); e.stopPropagation();
    var imgs = cardImgs(card);
    var s = img.currentSrc || img.getAttribute('src');
    window.pvOpenCard(card, Math.max(0, imgs.indexOf(s)));
  }, true);

  // ---------- גלריית עמוד המודעה: אותו מסך מלא במקום הזום הישן ----------
  function hookZoom() {
    if (typeof window.mkZoomOpen !== 'function' || window.mkZoomOpen._pv) return;
    var orig = window.mkZoomOpen;
    var fn = function (t, e) {
      try {
        if (!t) return orig.apply(this, arguments);
        if (document.documentElement.classList.contains('adult-blur') && !t.classList.contains('unblur')) return orig.apply(this, arguments);
        var gal = t.closest('.rn-det-gal') || t;
        var srcs = Array.prototype.map.call(t.querySelectorAll('.mp-slide img'), function (x) { return x.getAttribute('src'); }).filter(Boolean);
        if (!srcs.length) srcs = Array.prototype.map.call(gal.querySelectorAll('.mp-thumbs img'), function (x) { return x.getAttribute('src'); }).filter(Boolean);
        var main = t.querySelector('img');
        if (!srcs.length && main) srcs = [main.getAttribute('src')];
        if (!srcs.length) return orig.apply(this, arguments);
        var idx = typeof e === 'number' ? e : (t.dataset && t.dataset.idx !== undefined ? +t.dataset.idx || 0 : Math.max(0, srcs.indexOf(main && main.getAttribute('src'))));
        var det = t.closest('.rn-det, .mk-watch, .rent-page') || document;
        var h = det.querySelector('h1, h2, .rn-det-title, .mk-w-title');
        window.pvOpenImages(srcs, idx, { title: h ? h.textContent.trim() : '' });
      } catch (err) { return orig.apply(this, arguments); }
    };
    fn._pv = true;
    window.mkZoomOpen = fn;
  }
  hookZoom();
  window.addEventListener('load', hookZoom);
  setTimeout(hookZoom, 2500);

  // ---------- החלקה בין העמודים העליונים (מובייל) ----------
  function tabButtons() {
    return Array.prototype.slice.call(document.querySelectorAll('.mt-tabs button[onclick^="mtTab("]')).filter(function (b) { return b.offsetParent; });
  }
  function scrollsX(el) {
    for (var n = el; n && n !== document.body; n = n.parentElement) {
      if (n.scrollWidth > n.clientWidth + 4) {
        var ox = getComputedStyle(n).overflowX;
        if (ox === 'auto' || ox === 'scroll') return true;
      }
    }
    return false;
  }
  var gx = 0, gy = 0, gt = 0, gOk = false;
  document.addEventListener('touchstart', function (e) {
    gOk = false;
    if (window.innerWidth > 768 || e.touches.length !== 1 || PV.el) return;
    var t = e.target;
    if (!t.closest || t.closest('input, textarea, select, [contenteditable], canvas, .tw-strip, .pv-viewer, [role="dialog"], .mk-3d-wrap, .rn-det-gal, .mp-slide, .cmc-rankby, .mt-tabs') || scrollsX(t)) return;
    if (!t.closest('#mainContent, .main-content')) return;
    gx = e.touches[0].clientX; gy = e.touches[0].clientY; gt = Date.now(); gOk = true;
  }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (!gOk) return; gOk = false;
    var p = e.changedTouches[0], dx = p.clientX - gx, dy = p.clientY - gy, dt = Date.now() - gt;
    if (dt > 600 || Math.abs(dx) < 70 || Math.abs(dy) > 45 || Math.abs(dx) < Math.abs(dy) * 2) return;
    // לא כשפתוחה מודעה/חלון
    if (document.querySelector('.rent-page .rn-det, .cmc-detail-page')) return;
    var tabs = tabButtons();
    var cur = tabs.filter(function (b) { return b.classList.contains('on'); })[0];
    if (!cur) return;
    var cr = cur.getBoundingClientRect();
    // האצבע זזה שמאלה → הלשונית שמימין במסך (כמו גרירת התוכן), ולהפך
    var wantRight = dx < 0;
    var best = null, bestD = Infinity;
    tabs.forEach(function (b) {
      if (b === cur) return;
      var r = b.getBoundingClientRect(), d = (r.left + r.width / 2) - (cr.left + cr.width / 2);
      if ((wantRight && d > 0) || (!wantRight && d < 0)) { if (Math.abs(d) < bestD) { bestD = Math.abs(d); best = b; } }
    });
    if (!best) return;
    document.documentElement.classList.add(wantRight ? 'pg-swipe-l' : 'pg-swipe-r');
    best.click();
    try { best.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); } catch (err) {}
    setTimeout(function () { document.documentElement.classList.remove('pg-swipe-l', 'pg-swipe-r'); }, 320);
  }, { passive: true });

  // (באתר הדייטים: בלי שינוי שם ולוגו — נשארים השם והלוגו של האתר הזה)
})();
