// מעצר אנימציות CSS אינסופיות כשהאלמנט לא על המסך.
// כל הנפש/דופק/סיבוב שרץ לנצח (liveDot, ctaPulse, lvRot...) עולה למעבד ולסוללה גם כשאף אחד לא רואה אותו.
// הסקריפט מוצא את האלמנטים שיש להם אנימציה אינסופית (דרך document.getAnimations) ומשהה אותם כשהם מחוץ למסך,
// וממשיך כשהם נכנסים. לא משנה את העיצוב, רק את מצב ההשהיה.
(function () {
  if (!('IntersectionObserver' in window) || !document.getAnimations) return;
  var watched = new Set();

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      en.target.style.animationPlayState = en.isIntersecting ? '' : 'paused';
    });
  }, { rootMargin: '120px' });

  function scan() {
    var anims;
    try { anims = document.getAnimations(); } catch (e) { return; }
    for (var i = 0; i < anims.length; i++) {
      var a = anims[i];
      var el = a.effect && a.effect.target;
      if (!el || a.effect.pseudoElement || watched.has(el)) continue;
      var t = a.effect.getTiming();
      if (t.iterations !== Infinity) continue;
      watched.add(el);
      io.observe(el);
    }
  }

  // סריקה ראשונית, ואחרי גלילה שנעצרה (בלי לעקוב אחרי כל שינוי ב-DOM)
  var q = 0;
  function later() { clearTimeout(q); q = setTimeout(scan, 400); }
  window.addEventListener('scroll', later, { passive: true });
  window.addEventListener('load', function () { scan(); setTimeout(scan, 1500); });
  if (document.readyState !== 'loading') later();
})();
