/* לשונית "אנשים" ליד "מיקום" בשורת הסינון של דף הבית: מציגה את המשתמשים הרשומים ככרטיסי פרופיל
   (תמונה, שם, גיל, עיר, כמה מילים, מחובר עכשיו) במקום המודעות. לחיצה על כרטיס פותחת את עמוד המשתמש.
   רשימת המשתמשים: website/people. הפרטים: website/users/<uid>/profile — נטענים שדה-שדה,
   כדי לא להוריד לגולשים שדות פרטיים כמו אימייל. */
(function () {
  if (window.__bwPeopleTab) return;
  window.__bwPeopleTab = true;

  var ON = false, PAGE = 24, shown = PAGE, people = null, failed = false, loading = false, cache = {};
  var ICON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.4c2.2.8 3.5 2.8 3.5 5.6"/></svg>';

  var css = document.createElement('style');
  css.textContent =
    '.ppl-list{direction:rtl;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:12px;padding:14px 12px 40px;box-sizing:border-box;width:100%}' +
    '.ppl-card{display:flex;align-items:center;gap:14px;padding:14px;border-radius:18px;border:1px solid #ddd5c9;background:#f8f4ee;color:#25201c;cursor:pointer;text-align:right;min-width:0}' +
    '.ppl-card:hover,.ppl-card:focus-visible{border-color:#c9a24b;outline:0}' +
    '.ppl-pic{position:relative;flex:none;width:64px;height:64px}' +
    '.ppl-ini,.ppl-av{position:absolute;inset:0;border-radius:50%;overflow:hidden}' +
    '.ppl-ini{display:flex;align-items:center;justify-content:center;background:#e4dcd2;font-size:24px;font-weight:700}' +
    '.ppl-av{display:block}' +
    '.ppl-av>*{width:100%!important;height:100%!important;object-fit:cover;display:block}' +
    '.ppl-dot{position:absolute;bottom:3px;left:3px;width:12px;height:12px;border-radius:50%;background:#3fbf6f;border:2px solid #f8f4ee}' +
    '.ppl-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}' +
    '.ppl-name{font-size:16px;font-weight:700;line-height:1.3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.ppl-meta,.ppl-bio{font-size:13.5px;line-height:1.4;color:#6d6259}' +
    '.ppl-bio{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
    '.ppl-go{flex:none;font-size:13px;font-weight:700;color:#8a6516}' +
    '.ppl-note{grid-column:1/-1;text-align:center;padding:30px 10px;color:#6d6259;font-size:15px}' +
    '.ppl-more{grid-column:1/-1;justify-self:center;padding:10px 22px;border-radius:999px;border:1px solid #c9a24b;background:transparent;color:inherit;font-size:14px;font-weight:700;cursor:pointer}' +
    'html.theme-dark .ppl-card{background:#25201b;border-color:#3a332b;color:#f1ece4}' +
    'html.theme-dark .ppl-card:hover,html.theme-dark .ppl-card:focus-visible{border-color:#e2c26a}' +
    'html.theme-dark .ppl-ini{background:#3a332b}html.theme-dark .ppl-dot{border-color:#25201b}' +
    'html.theme-dark .ppl-meta,html.theme-dark .ppl-bio,html.theme-dark .ppl-note{color:#b9ad9c}' +
    'html.theme-dark .ppl-go{color:#e2c26a}html.theme-dark .ppl-more{color:#f1ece4}';
  document.head.appendChild(css);

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function get(path) { return fetch('/db/website/' + path + '.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function soft(path) { return get(path).catch(function () { return null; }); }

  function loadPeople() {
    if (loading) return;
    loading = true; failed = false;
    get('people').then(function (all) {
      people = Object.keys(all || {}).filter(function (id) { return all[id] && all[id].name; })
        .map(function (id) { return { uid: id, name: String(all[id].name), t: all[id].t || 0 }; })
        .sort(function (a, b) { return b.t - a.t; });
    }).catch(function () { failed = true; }).then(function () { loading = false; render(); });
  }
  function details(uid) {
    if (!cache[uid]) {
      var u = 'users/' + encodeURIComponent(uid) + '/';
      cache[uid] = Promise.all([soft(u + 'profile/age'), soft(u + 'profile/aboutCity'), soft(u + 'profile/bio'), soft(u + 'last_seen')]);
    }
    return cache[uid];
  }

  function cardHTML(p) {
    return '<div class="ppl-card" role="button" tabindex="0" data-ppl="' + esc(p.uid) + '" aria-label="הפרופיל של ' + esc(p.name) + '">' +
      '<span class="ppl-pic"><span class="ppl-ini" aria-hidden="true">' + esc(Array.from(p.name.trim())[0] || '?') + '</span><span class="ppl-av" data-av-uid="' + esc(p.uid) + '"></span></span>' +
      '<span class="ppl-txt"><span class="ppl-name">' + esc(p.name) + '</span><span class="ppl-meta" hidden></span><span class="ppl-bio" hidden></span></span>' +
      '<span class="ppl-go">לפרופיל</span></div>';
  }
  function fill(card) {
    details(card.getAttribute('data-ppl')).then(function (d) {
      var meta = [d[0] ? 'גיל ' + d[0] : '', typeof d[1] === 'string' ? d[1].trim() : ''].filter(Boolean).join(' · ');
      var m = card.querySelector('.ppl-meta'), b = card.querySelector('.ppl-bio');
      if (meta) { m.textContent = meta; m.hidden = false; }
      if (typeof d[2] === 'string' && d[2].trim()) { b.textContent = d[2].trim(); b.hidden = false; }
      if (typeof d[3] === 'number' && Date.now() - d[3] < 5 * 60000 && !card.querySelector('.ppl-dot')) {
        card.querySelector('.ppl-pic').insertAdjacentHTML('beforeend', '<i class="ppl-dot" role="img" aria-label="מחובר/ת עכשיו" title="מחובר/ת עכשיו"></i>');
      }
    });
  }
  function render() {
    var list = document.querySelector('.lib-main .ppl-list');
    if (!list) return;
    if (failed) { list.innerHTML = '<div class="ppl-note">לא הצלחנו לטעון את האנשים. לחצו שוב על "אנשים" כדי לנסות שוב.</div>'; return; }
    if (!people) { list.innerHTML = '<div class="ppl-note">טוען אנשים…</div>'; return; }
    if (!people.length) { list.innerHTML = '<div class="ppl-note">עדיין אין משתמשים רשומים</div>'; return; }
    list.innerHTML = people.slice(0, shown).map(cardHTML).join('') +
      (people.length > shown ? '<button type="button" class="ppl-more">הצגת עוד אנשים</button>' : '');
    list.querySelectorAll('.ppl-card').forEach(fill);
    try { if (typeof window.avatarHydrate === 'function') window.avatarHydrate(list); } catch (e) {}
  }

  /* מוסיף את הכפתור והרשימה; רץ שוב אחרי כל ציור מחדש של דף הבית */
  function sync() {
    document.querySelectorAll('.lib-main .mfb-pills').forEach(function (row) {
      var b = row.querySelector('.mfb-people'), geo = row.querySelector('.mfb-geo');
      if (!b && geo) {
        b = document.createElement('button');
        b.type = 'button';
        b.className = 'mfb-pill mfb-people';
        b.title = 'הצגת המשתמשים באתר';
        b.innerHTML = ICON + 'אנשים';
        geo.insertAdjacentElement('afterend', b);
      }
      if (b && b.classList.contains('on') !== ON) b.classList.toggle('on', ON);
      if (b && b.getAttribute('aria-pressed') !== String(ON)) b.setAttribute('aria-pressed', String(ON));
    });
    var bar = document.querySelector('.lib-main .mfb'), list = document.querySelector('.lib-main .ppl-list');
    var active = ON && !!bar;
    if (document.documentElement.classList.contains('people-on') !== active) document.documentElement.classList.toggle('people-on', active);
    /* הסתרת המודעות ישירות על האלמנט — כללי העיצוב של האתר חזקים מכל מחלקה */
    document.querySelectorAll('.lib-main .tw-feed-list').forEach(function (f) {
      var hid = f.hasAttribute('data-ppl-hid');
      if (active && !hid) { f.setAttribute('data-ppl-hid', ''); f.style.setProperty('display', 'none', 'important'); }
      else if (!active && hid) { f.removeAttribute('data-ppl-hid'); f.style.removeProperty('display'); }
    });
    if (active && !list) {
      list = document.createElement('div');
      list.className = 'ppl-list';
      bar.insertAdjacentElement('afterend', list);
      render();
    } else if (!active && list) list.remove();
  }
  function setOn(v) {
    ON = v;
    if (ON) { shown = PAGE; cache = {}; loadPeople(); }
    sync();
  }

  function openCard(card) {
    var p = (people || []).find(function (x) { return x.uid === card.getAttribute('data-ppl'); });
    if (p && typeof window.openUserPage === 'function') window.openUserPage(p.uid, p.name);
  }
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null;
    if (!t) return;
    if (t.closest('.mfb-people')) { setOn(!ON || failed); return; }
    if (t.closest('.lib-main .mfb-pill, .lib-main .mfb-vbtn')) { if (ON) setOn(false); return; } /* מומלץ / מיקום / תצוגה מחזירים למודעות */
    if (t.closest('.ppl-more')) { shown += PAGE; render(); return; }
    var card = t.closest('.ppl-card');
    if (card) openCard(card);
  }, true);
  document.addEventListener('keydown', function (e) {
    var card = e.target && e.target.classList && e.target.classList.contains('ppl-card') ? e.target : null;
    if (card && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openCard(card); }
  });

  new MutationObserver(sync).observe(document.documentElement, { childList: true, subtree: true });
  sync();
})();
