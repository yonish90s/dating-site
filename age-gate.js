/* שער גיל: האתר מיועד לבני 18 ומעלה. נטען ב-<head> לפני התוכן, ולכן האתר מוסתר עד לאישור.
   האישור נשמר בדפדפן; למשתמש מחובר נשמר גם מועד האישור בחשבון (account.js). */
(function () {
  var KEY = 'age_ok_18';
  var ok = null; try { ok = localStorage.getItem(KEY); } catch (e) {}
  if (ok) return;
  var root = document.documentElement;
  root.classList.add('age-pending');
  var st = document.createElement('style');
  st.textContent =
    '@layer agegate{#age-gate .ag-y,#age-gate .ag-y:hover{background:#e6c36a!important;color:#1b1714!important;-webkit-text-fill-color:#1b1714!important}#age-gate button{font-size:17px!important}#age-gate small,#age-gate a{font-size:14px!important}#age-gate a{display:inline!important}}' +
    'html.age-pending{overflow:hidden!important}' +
    'html.age-pending body>*:not(#age-gate):not(#legal-modal){visibility:hidden!important}' +
    '#age-gate{position:fixed;inset:0;z-index:2147483600;display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;background:#171310;color:#f1ece4;direction:rtl;font-family:Heebo,system-ui,Arial,sans-serif;overflow:auto}' +
    'html.age-pending #legal-modal{z-index:2147483640!important}' +
    '#age-gate .ag{width:100%;max-width:430px;text-align:center}' +
    '#age-gate .ag-n{display:inline-grid;place-items:center;width:84px;height:84px;border-radius:50%;border:3px solid #e6c36a;color:#e6c36a;font-size:28px;font-weight:800;direction:ltr}' +
    '#age-gate h1{font-size:27px;line-height:1.25;margin:20px 0 10px;color:#f1ece4;font-weight:800}' +
    '#age-gate p{font-size:16px;line-height:1.6;margin:0 0 20px;color:#cfc4b4}' +
    '#age-gate button{display:block;width:100%;min-height:52px;border-radius:14px;font:inherit;font-size:17px;font-weight:700;cursor:pointer;margin:0 0 10px;border:0}' +
    '#age-gate .ag-y{background:#e6c36a;color:#1b1714}#age-gate .ag-n2{background:transparent;color:#f1ece4;border:1px solid #6b5f51}' +
    '#age-gate small{display:block;font-size:14px;line-height:1.6;color:#b9ad9c;margin-top:12px}#age-gate a{color:#e6c36a}' +
    '#age-gate :focus-visible{outline:3px solid #fff;outline-offset:3px}';
  (document.head || root).prepend(st);   // ראשונה, כדי ששכבת ה-!important שלה תגבר על עיצוב האתר
  function show() {
    if (document.getElementById('age-gate')) return;
    var d = document.createElement('div');
    d.id = 'age-gate'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'ag-h');
    d.innerHTML = '<div class="ag"><span class="ag-n" aria-hidden="true">18+</span><h1 id="ag-h">האתר מיועד לבני 18 ומעלה</h1>' +
      '<p>Dirty Secret הוא אתר היכרויות למבוגרים. כדי להיכנס צריך לאשר שמלאו לך 18.</p>' +
      '<button type="button" class="ag-y">מלאו לי 18, כניסה לאתר</button><button type="button" class="ag-n2">עוד לא מלאו לי 18</button>' +
      '<small>בכניסה לאתר אתם מאשרים את&nbsp;<a href="/?legal=terms" data-l="terms">תנאי השימוש</a>&nbsp;ואת&nbsp;<a href="/?legal=privacy" data-l="privacy">מדיניות הפרטיות</a>.</small></div>';
    document.body.appendChild(d);
    d.querySelector('.ag-y').onclick = function () {
      try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {}
      root.classList.remove('age-pending'); d.remove(); st.remove();
      window.dispatchEvent(new Event('age-ok'));
    };
    d.querySelector('.ag-n2').onclick = function () {
      d.querySelector('.ag').innerHTML = '<span class="ag-n" aria-hidden="true">18+</span><h1 id="ag-h">אי אפשר להיכנס</h1><p>האתר פתוח רק לבני 18 ומעלה. אפשר לסגור את הלשונית.</p>';
    };
    d.addEventListener('click', function (e) { var a = e.target.closest('[data-l]'); if (a && typeof window.openLegal === 'function') { e.preventDefault(); window.openLegal(a.getAttribute('data-l')); } });
    d.querySelector('.ag-y').focus();
  }
  // אם העמוד מחליף את תוכן ה-body, השער חוזר
  if (document.body) show(); else document.addEventListener('DOMContentLoaded', show);
})();
