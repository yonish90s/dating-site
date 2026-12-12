/* מיון הפיד לפי מרחק מהמשתמש בק"מ (מהקרוב לרחוק).
   הכפתור "Price" (גרסת מחשב ומובייל) הופך ל"מרחק".
   נקודת הייחוס: מיקום הדפדפן (אם יש הרשאה), ואחרת העיר מהפרופיל.
   מודעה בלי עיר מפורשת (למשל "מרכז") מופיעה בסוף. */
(function () {
  if (window.__bwDistSort) return;
  window.__bwDistSort = true;

  var LABEL = 'מרחק';
  var ON = false;
  var REF_KEY = 'bw_dist_ref';

  /* קואורדינטות ערים (בקירוב) */
  var CITIES = {
    'רעננה': [32.1848, 34.8713], 'כפר סבא': [32.178, 34.9065], 'הוד השרון': [32.15, 34.888],
    'הרצליה': [32.1663, 34.8436], 'תל אביב': [32.0853, 34.7818], 'תל אביב יפו': [32.0853, 34.7818],
    'רמת גן': [32.07, 34.824], 'גבעתיים': [32.07, 34.81], 'פתח תקווה': [32.0841, 34.8878],
    'ראש העין': [32.0956, 34.9566], 'חולון': [32.0158, 34.7874], 'בת ים': [32.0231, 34.7503],
    'ירושלים': [31.7683, 35.2137], 'חיפה': [32.794, 34.9896], 'נתניה': [32.3215, 34.8532],
    'אשדוד': [31.8044, 34.6553], 'באר שבע': [31.253, 34.7915], 'ראשון לציון': [31.973, 34.7925],
    'רחובות': [31.8928, 34.8113], 'לוד': [31.9515, 34.8953], 'רמלה': [31.929, 34.872],
    'מודיעין': [31.8969, 35.0104], 'אילת': [29.5577, 34.9519], 'טבריה': [32.7922, 35.5312],
    'נצרת': [32.6996, 35.3035], 'עכו': [32.9215, 35.082], 'כרמיאל': [32.9196, 35.2956],
    'קריית ביאליק': [32.8317, 35.0833], 'קריית מוצקין': [32.8389, 35.0778], 'נס ציונה': [31.9296, 34.7989],
    'יבנה': [31.8778, 34.7394], 'אור יהודה': [32.0313, 34.8536], 'יהוד': [32.0333, 34.8833],
    'בני ברק': [32.0834, 34.8326], 'אלעד': [32.05, 34.95], 'מודיעין עילית': [31.9333, 35.0333],
    'שוהם': [31.9996, 34.9464], 'נתיבות': [31.42, 34.5891], 'אופקים': [31.3133, 34.6197],
    'שדרות': [31.5246, 34.5956], 'קריית גת': [31.61, 34.7642], 'קריית שמונה': [33.2075, 35.5697],
    'צפת': [32.9646, 35.4960], 'עפולה': [32.6078, 35.2897], 'בית שמש': [31.7476, 34.9887],
    'מעלה אדומים': [31.7767, 35.2982], 'זכרון יעקב': [32.5694, 34.9519], 'חדרה': [32.434, 34.9196],
    'אריאל': [32.1053, 35.1769], 'קריית אונו': [32.0628, 34.8603], 'הוד השרון ': [32.15, 34.888]
  };
  var CITY_NAMES = Object.keys(CITIES).sort(function (a, b) { return b.length - a.length; });

  function cityOf(text) {
    var s = String(text || '');
    for (var i = 0; i < CITY_NAMES.length; i++) {
      if (s.indexOf(CITY_NAMES[i]) !== -1) return CITY_NAMES[i];
    }
    return '';
  }

  function km(a, b) {
    var R = 6371, rad = Math.PI / 180;
    var dLat = (b[0] - a[0]) * rad, dLon = (b[1] - a[1]) * rad;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  /* נקודת ייחוס: מטמון מהמיקום, ואם אין - העיר מהפרופיל */
  function cachedRef() {
    try {
      var v = JSON.parse(localStorage.getItem(REF_KEY) || 'null');
      if (!v || !v.lat || !v.t || Date.now() - v.t > 30 * 60000) return null;
      return v;
    } catch (e) { return null; }
  }
  function profileCityRef() {
    var keys = [];
    try { for (var i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i)); } catch (e) {}
    for (var k = 0; k < keys.length; k++) {
      if (keys[k].indexOf('user_profile_') !== 0 && keys[k] !== 'guest_profile') continue;
      try {
        var p = JSON.parse(localStorage.getItem(keys[k]) || '{}') || {};
        var c = cityOf(p.aboutCity);
        if (c) return { lat: CITIES[c][0], lng: CITIES[c][1], src: 'profile' };
      } catch (e) {}
    }
    return null;
  }
  /* מיקום טרי מהמכשיר (חייב לבוא מלחיצה של המשתמש כדי שהדפדפן יבקש הרשאה) */
  function freshRef(cb) {
    if (!navigator.geolocation) return cb(profileCityRef());
    navigator.geolocation.getCurrentPosition(function (pos) {
      var r = { lat: pos.coords.latitude, lng: pos.coords.longitude, src: 'gps', t: Date.now() };
      try { localStorage.setItem(REF_KEY, JSON.stringify(r)); } catch (e) {}
      cb(r);
    }, function () {
      cb(cachedRef() || profileCityRef());
    }, { maximumAge: 0, timeout: 10000 });
  }
  function getRef(cb) {
    var c = cachedRef();
    if (c) return cb(c);
    freshRef(cb);
  }
  function notify(ref) {
    var msg = !ref ? 'אין מיקום או עיר בפרופיל. אפשרו מיקום לדפדפן ונסו שוב'
      : ref.src === 'gps' ? 'המודעות מסודרות לפי המיקום שלך'
      : 'המודעות מסודרות לפי העיר בפרופיל (אפשרו מיקום לדפדפן למיון מדויק)';
    if (typeof window.glassBanner === 'function') window.glassBanner({ title: 'מיון לפי מרחק', sub: msg, icon: 'ok', ms: 2600 });
  }

  /* מסדר את כרטיסי הפיד לפי המרחק. כרטיס בלי עיר מזוהה נשאר בסוף */
  function applySort(ref) {
    var rows = document.querySelectorAll('.art-row[data-region]');
    var groups = new Map();
    rows.forEach(function (row) {
      var parent = row.parentNode;
      if (!groups.has(parent)) groups.set(parent, []);
      groups.get(parent).push(row);
    });
    groups.forEach(function (list, parent) {
      var scored = list.map(function (row, idx) {
        var c = cityOf(row.getAttribute('data-region'));
        var d = (ref && c) ? km([ref.lat, ref.lng], CITIES[c]) : Infinity;
        return { row: row, d: d, idx: idx };
      });
      scored.sort(function (a, b) {
        if (a.d !== b.d) return a.d - b.d;
        return a.idx - b.idx;
      });
      var same = scored.every(function (s, i) { return s.row === list[i]; });
      if (same) return;
      var anchor = list[0] ? list[0].previousSibling : null;
      scored.forEach(function (s) { parent.insertBefore(s.row, anchor ? anchor.nextSibling : parent.firstChild); anchor = s.row; });
    });
  }

  /* כפתור "פתח מיקום" ליד כפתור המרחק: מבקש מיקום טרי ומסדר מחדש */
  function ensureLocBtn() {
    if (document.querySelector('.bw-loc-btn')) return;
    var chip = document.querySelector('.hctrl-chip.on, .mfb-pill.on');
    if (!chip) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'bw-loc-btn';
    b.textContent = '📍 פתח מיקום';
    b.style.cssText = 'margin-inline-start:6px;padding:4px 10px;border-radius:999px;border:1px solid #7c3aed;background:#fff;color:#7c3aed;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap';
    b.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      freshRef(function (ref) { applySort(ref); notify(ref); });
    });
    chip.insertAdjacentElement('afterend', b);
  }

  function labelButtons() {
    document.querySelectorAll('.hctrl-chip, .mfb-pill').forEach(function (b) {
      var t = (b.textContent || '').trim();
      if (t !== 'Price' && t !== 'מחיר' && t !== LABEL) return;
      var txt = Array.prototype.find.call(b.childNodes, function (n) { return n.nodeType === 3 && n.nodeValue.trim(); });
      if (txt) txt.nodeValue = LABEL;
      b.classList.toggle('on', ON);
    });
    if (ON) ensureLocBtn();
  }

  var timer = null;
  function reapply() {
    if (!ON) return;
    getRef(function (ref) { applySort(ref); });
  }

  /* לחיצה על הכפתור במחשב או במובייל: מפעילים/מכבים את מיון המרחק */
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('.hctrl-chip, .mfb-pill') : null;
    if (!b) return;
    var t = (b.textContent || '').trim();
    if (t !== 'Price' && t !== 'מחיר' && t !== LABEL) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    ON = true;
    labelButtons();
    freshRef(function (ref) { applySort(ref); notify(ref); });
  }, true);

  /* כשהפיד נבנה מחדש מחזירים את הסדר */
  new MutationObserver(function () {
    labelButtons();
    if (!ON) return;
    clearTimeout(timer);
    timer = setTimeout(reapply, 150);
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
