// חלון "אימות פנים" — הצד של הדפדפן.
// פותחים אותו מכל מקום באתר:  window.openFaceVerify()
//   או כל אלמנט עם data-face-verify (למשל <button data-face-verify>אימות פנים</button>)
//   או קישור לכתובת #verify-face (אפשר לשים בתפריט של האתר).
//
// חשוב: הדפדפן לא מחליט שהמשתמש מאומת. הוא רק מצלם תמונה קטנה בכל שלב ושולח לשרת,
// והתג "מאומת" נכתב רק אחרי שהמנהל אישר (server/verify.js). לכן אין כאן שום localStorage.
import { currentToken, getState } from '/fb/core.js';

const VISION = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const TICKS = 60;
const DIR_TEXT = { right: 'ימינה', left: 'שמאלה', up: 'למעלה', down: 'למטה' };
const DIR_ARROW = { right: '→', left: '←', up: '↑', down: '↓' };
const DIR_ANGLE = { right: 0, down: 90, left: 180, up: 270 }; // מעלות על המסך (0 = ימין, עם כיוון השעון)

let landmarkerP = null;
function loadLandmarker() {
  if (!landmarkerP) {
    landmarkerP = (async () => {
      const { FaceLandmarker, FilesetResolver } = await import(VISION + '/vision_bundle.mjs');
      const files = await FilesetResolver.forVisionTasks(VISION + '/wasm');
      const opts = { modelAssetPath: MODEL };
      const make = delegate => FaceLandmarker.createFromOptions(files, {
        baseOptions: { ...opts, delegate }, runningMode: 'VIDEO', numFaces: 2,
        outputFaceBlendshapes: true, minFaceDetectionConfidence: 0.75, minFacePresenceConfidence: 0.75, minTrackingConfidence: 0.6
      });
      try { return await make('GPU'); } catch (e) { return make('CPU'); }
    })();
    landmarkerP.catch(() => { landmarkerP = null; });
  }
  return landmarkerP;
}

async function api(path, body) {
  const token = await currentToken();
  if (!token) throw Object.assign(new Error('signin'), { code: 'signin' });
  const r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token }, body: JSON.stringify(body || {}) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw Object.assign(new Error((j.error && j.error.code) || 'error'), { code: (j.error && j.error.code) || 'error' });
  return j;
}

// ---------- עיצוב ----------
const CSS = `
.fv-back{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:rgba(10,8,6,.72);backdrop-filter:blur(6px);transition:background .4s;font-family:inherit;direction:rtl}
.fv-back.fv-light{background:#fff}
.fv-card{position:relative;width:min(92vw,560px);background:#000;border:1px solid #222;border-radius:44px;padding:56px 34px 34px;box-shadow:0 30px 80px rgba(0,0,0,.55);color:#fff;text-align:center;box-sizing:border-box}
.fv-x{position:absolute;top:22px;left:22px;width:50px;height:50px;border-radius:50%;border:0;background:#1d1d1d;color:#fff;font-size:24px;cursor:pointer;line-height:50px}
.fv-x:focus-visible,.fv-btn:focus-visible{outline:2px solid #d4af37;outline-offset:3px}
.fv-stage{position:relative;width:min(70vw,380px);aspect-ratio:1;margin:0 auto}
.fv-ring{position:absolute;inset:0;width:100%;height:100%}
.fv-ring line{stroke:#e05555;stroke-width:5;stroke-linecap:round;transition:stroke .15s}
.fv-ring line.on{stroke:#5cc46a}
.fv-ring.ok line{stroke:#5cc46a}
.fv-ring.idle line{stroke:#3a3a3a}
.fv-cam{position:absolute;inset:9%;border-radius:50%;overflow:hidden;background:#111;border:3px solid #e05555;transition:border-color .2s}
.fv-cam.ok{border-color:#5cc46a}
.fv-cam video{width:100%;height:100%;object-fit:cover;transform:scaleX(-1);display:block}
.fv-oval{position:absolute;left:21%;right:21%;top:10%;bottom:12%;border:2px dashed rgba(224,85,85,.9);border-radius:50%;pointer-events:none;transition:opacity .3s,border-color .2s}
.fv-cam.ok .fv-oval{border-color:rgba(92,196,106,.9)}
.fv-cam.scan .fv-oval{opacity:0}
.fv-arrow{position:absolute;font-size:44px;font-weight:700;color:#5cc46a;text-shadow:0 2px 8px #000;pointer-events:none;display:none}
.fv-check{position:absolute;inset:0;display:none;align-items:center;justify-content:center;font-size:110px;color:#5cc46a;background:rgba(0,0,0,.55)}
.fv-title{margin:26px 0 6px;font-size:26px;font-weight:700;color:#e87070}
.fv-title.ok{color:#5cc46a}.fv-title.neutral{color:#fff}
.fv-sub{color:#aaa;font-size:18px;min-height:1.4em;margin:0}
.fv-btn{display:none;margin:26px auto 0;width:100%;padding:18px;border-radius:22px;border:1px solid #333;background:#0d0d0d;color:#fff;font-size:19px;font-weight:700;cursor:pointer;font-family:inherit}
.fv-btn.gold{background:#d4af37;color:#1a1208;border-color:#d4af37}
.fv-steps{display:flex;gap:8px;justify-content:center;margin-top:14px}
.fv-steps span{width:10px;height:10px;border-radius:50%;background:#333}
.fv-steps span.done{background:#5cc46a}.fv-steps span.cur{background:#d4af37}
.fv-note{color:#777;font-size:13px;margin-top:18px;line-height:1.5}
@media (max-width:480px){.fv-card{padding:52px 18px 24px;border-radius:30px}.fv-title{font-size:22px}.fv-sub{font-size:16px}}
`;

function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

// ---------- החלון ----------
let open = null;

export async function openFaceVerify() {
  if (open) return;
  if (!document.getElementById('fv-css')) { const s = el('style'); s.id = 'fv-css'; s.textContent = CSS; document.head.appendChild(s); }

  const back = el('div', 'fv-back');
  back.setAttribute('role', 'dialog'); back.setAttribute('aria-modal', 'true'); back.setAttribute('aria-label', 'אימות פנים');
  const card = el('div', 'fv-card');
  const x = el('button', 'fv-x', '✕'); x.setAttribute('aria-label', 'סגירה');
  const stage = el('div', 'fv-stage');
  const NS = 'http://www.w3.org/2000/svg';
  const ring = document.createElementNS(NS, 'svg'); ring.setAttribute('viewBox', '0 0 200 200'); ring.setAttribute('class', 'fv-ring idle');
  const ticks = [];
  for (let i = 0; i < TICKS; i++) {
    const a = (i / TICKS) * Math.PI * 2;
    const l = document.createElementNS(NS, 'line');
    l.setAttribute('x1', 100 + Math.cos(a) * 86); l.setAttribute('y1', 100 + Math.sin(a) * 86);
    l.setAttribute('x2', 100 + Math.cos(a) * 97); l.setAttribute('y2', 100 + Math.sin(a) * 97);
    ring.appendChild(l); ticks.push(l);
  }
  const cam = el('div', 'fv-cam');
  const video = el('video'); video.muted = true; video.playsInline = true; video.setAttribute('playsinline', '');
  cam.append(video, el('div', 'fv-oval'));
  const arrow = el('div', 'fv-arrow');
  const check = el('div', 'fv-check', '✓');
  stage.append(ring, cam, arrow, check);
  const title = el('h2', 'fv-title neutral', 'אימות פנים');
  const sub = el('p', 'fv-sub', 'טוען…');
  const dots = el('div', 'fv-steps');
  const btn = el('button', 'fv-btn');
  const note = el('div', 'fv-note', 'התמונות נשלחות רק לבדיקת מנהל האתר ונמחקות אחרי ההחלטה.');
  card.append(x, stage, title, sub, dots, btn, note);
  back.appendChild(card);
  document.body.appendChild(back);

  let stream = null, raf = 0, closed = false;
  const close = () => {
    closed = true; cancelAnimationFrame(raf);
    if (stream) stream.getTracks().forEach(t => t.stop());
    back.remove(); document.removeEventListener('keydown', onKey); open = null;
    if (location.hash === '#verify-face') history.replaceState(null, '', location.pathname + location.search);
  };
  const onKey = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  x.onclick = close;
  open = { close };

  const say = (t, s, kind) => { title.textContent = t; title.className = 'fv-title' + (kind ? ' ' + kind : ''); sub.textContent = s || ''; };
  const finish = (t, s, kind, label, action) => {
    cancelAnimationFrame(raf);
    if (stream) { stream.getTracks().forEach(tr => tr.stop()); stream = null; }
    say(t, s, kind);
    arrow.style.display = 'none';
    btn.textContent = label || 'סגור'; btn.className = 'fv-btn' + (kind === 'ok' ? ' gold' : ''); btn.style.display = 'block';
    btn.onclick = action || close;
  };
  const errText = code => ({
    signin: 'צריך להיכנס לאתר (אפשר גם כאורח) כדי לעבור אימות.',
    'verify/sign-in-required': 'צריך להתחבר עם אימייל או Google (לא כאורח).',
    'verify/too-many-requests': 'יותר מדי ניסיונות. נסה שוב בעוד שעה.',
    'verify/expired': 'עבר יותר מדי זמן. נסה שוב.',
    'verify/too-fast': 'הסריקה הייתה מהירה מדי. נסה שוב לאט.',
    'verify/wrong-order': 'הכיוונים לא בוצעו לפי הסדר. נסה שוב.'
  })[code] || 'משהו השתבש. נסה שוב.';

  // ---- מצב נוכחי מהשרת ----
  // גם אורחים יכולים להתאמת (התג נשמר על החשבון, וגם אם יירשמו אחר כך — אותו חשבון)
  const s = getState();
  if (!s || !s.user) return finish('צריך להיכנס לאתר', errText('signin'));
  let start;
  try {
    const st = await api('/verify/status');
    if (closed) return;
    if (st.verified) { check.style.display = 'flex'; ring.setAttribute('class', 'fv-ring ok'); return finish('הפרופיל שלך כבר מאומת ✓', '', 'ok'); }
    if (st.status === 'pending') return finish('הבקשה שלך בבדיקה', 'מנהל האתר יבדוק את התמונות בקרוב, והתג "מאומת" יופיע בפרופיל אחרי האישור.', 'neutral');
    start = await api('/verify/start');
    if (closed) return;
    if (start.status === 'approved') return finish('הפרופיל שלך כבר מאומת ✓', '', 'ok');
    if (start.status === 'pending') return finish('הבקשה שלך בבדיקה', '', 'neutral');
  } catch (e) { return finish('לא ניתן להתחיל', errText(e.code)); }
  const t0 = performance.now();
  const steps = start.steps;
  const need = ['front', ...steps, 'blink'];
  need.forEach(() => dots.appendChild(el('span')));
  const markDots = n => [...dots.children].forEach((d, i) => d.className = i < n ? 'done' : i === n ? 'cur' : '');
  markDots(0);

  // ---- מצלמה + מודל ----
  say('אימות פנים', 'מפעיל מצלמה…', 'neutral');
  try {
    if (!window.isSecureContext || !navigator.mediaDevices) throw Object.assign(new Error(), { name: 'Insecure' });
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 640 } }, audio: false });
    if (closed) { stream.getTracks().forEach(t => t.stop()); return; }
    video.srcObject = stream; await video.play();
  } catch (e) {
    return finish('אין גישה למצלמה', e.name === 'NotAllowedError' ? 'צריך לאשר לאתר גישה למצלמה בהגדרות הדפדפן.' : e.name === 'Insecure' ? 'האימות עובד רק בכתובת מאובטחת (https).' : 'לא נמצאה מצלמה פעילה במכשיר.');
  }
  say('אימות פנים', 'טוען את מנוע הזיהוי…', 'neutral');
  let lm;
  try { lm = await loadLandmarker(); } catch (e) { return finish('לא ניתן לטעון את מנוע הזיהוי', 'בדוק את החיבור לאינטרנט ונסה שוב.'); }
  if (closed) return;

  // ---- צילום תמונה קטנה מהמצלמה ----
  const snap = document.createElement('canvas'); snap.width = snap.height = 320;
  const sctx = snap.getContext('2d');
  const frames = [];
  const capture = k => {
    const vw = video.videoWidth, vh = video.videoHeight, side = Math.min(vw, vh);
    sctx.drawImage(video, (vw - side) / 2, (vh - side) / 2, side, side, 0, 0, 320, 320);
    frames.push({ k, t: Math.round(performance.now() - t0), img: snap.toDataURL('image/jpeg', 0.82) });
    markDots(frames.length);
  };
  // בדיקת תאורה: בחדר חשוך הרקע מסביב נדלק ללבן כדי להאיר את הפנים
  const lum = document.createElement('canvas'); lum.width = lum.height = 24;
  const lctx = lum.getContext('2d', { willReadFrequently: true });
  let lastLum = 0;
  const checkLight = now => {
    if (now - lastLum < 600) return; lastLum = now;
    lctx.drawImage(video, 0, 0, 24, 24);
    const d = lctx.getImageData(0, 0, 24, 24).data; let sum = 0;
    for (let i = 0; i < d.length; i += 4) sum += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11;
    back.classList.toggle('fv-light', sum / (d.length / 4) < 70);
  };

  // ---- מדידות מהנקודות ----
  const P = (l, i) => ({ x: 1 - l[i].x, y: l[i].y }); // מראה: ימין על המסך = ימין של המשתמש
  const measure = l => {
    let minX = 1, maxX = 0, minY = 1, maxY = 0;
    for (const p of l) { const X = 1 - p.x; if (X < minX) minX = X; if (X > maxX) maxX = X; if (p.y < minY) minY = p.y; if (p.y > maxY) maxY = p.y; }
    const nose = P(l, 1), lc = P(l, 234), rc = P(l, 454), brow = P(l, 168), chin = P(l, 152);
    const w = Math.abs(rc.x - lc.x) || 1e-3;
    const yaw = (nose.x - (lc.x + rc.x) / 2) / w;           // שלילי/חיובי = שמאלה/ימינה
    const pitch = (nose.y - brow.y) / ((chin.y - brow.y) || 1e-3); // קטן = למעלה, גדול = למטה
    const depth = (l[234].z + l[454].z) / 2 - l[1].z;           // האף בולט קדימה בפנים אמיתיות
    return { cx: (minX + maxX) / 2, cy: (minY + maxY) / 2, size: maxX - minX, yaw, pitch, depth };
  };
  // הווידאו חתוך לריבוע (object-fit: cover) — ממירים קואורדינטות לריבוע הנראה
  const toSquare = m => {
    const vw = video.videoWidth, vh = video.videoHeight, side = Math.min(vw, vh);
    const sx = vw / side, sy = vh / side;
    return { ...m, cx: (m.cx - .5) * sx + .5, cy: (m.cy - .5) * sy + .5, size: m.size * sx };
  };
  const blinkScore = res => {
    const b = res.faceBlendshapes && res.faceBlendshapes[0];
    if (!b) return 0;
    let L = 0, R = 0;
    for (const c of b.categories) { if (c.categoryName === 'eyeBlinkLeft') L = c.score; if (c.categoryName === 'eyeBlinkRight') R = c.score; }
    return Math.min(L, R);
  };

  const paintRing = (fn) => ticks.forEach((t, i) => t.classList.toggle('on', fn(i * 360 / TICKS)));
  const angDist = (a, b) => { const d = Math.abs(((a - b) % 360 + 540) % 360 - 180); return d; };
  const doneDirs = new Set();
  const showArrow = dir => {
    const a = DIR_ANGLE[dir] * Math.PI / 180, r = 47;
    arrow.textContent = DIR_ARROW[dir]; arrow.style.display = 'block';
    arrow.style.left = `calc(${50 + Math.cos(a) * r}% - 16px)`; arrow.style.top = `calc(${50 + Math.sin(a) * r}% - 28px)`;
  };

  // ---- לולאה ----
  let phase = 'align', alignSince = 0, base = null, stepIdx = 0, holdSince = 0, blinkClosed = false, blinkAsked = 0, lastTs = -1;
  ring.setAttribute('class', 'fv-ring');
  say('מקם את הפנים בתוך העיגול', 'הסתכל ישר למצלמה', '');

  const tick = () => {
    if (closed) return;
    raf = requestAnimationFrame(tick);
    if (video.readyState < 2) return;
    const now = performance.now();
    if (now === lastTs) return; lastTs = now;
    checkLight(now);
    let res;
    try { res = lm.detectForVideo(video, now); } catch (e) { return; }
    const faces = res.faceLandmarks || [];

    if (faces.length !== 1) {
      cam.classList.remove('ok');
      if (phase === 'align') { alignSince = 0; paintRing(() => false); }
      say(faces.length > 1 ? 'יש יותר מאדם אחד בתמונה' : 'לא מזוהות פנים', faces.length > 1 ? 'רק אדם אחד מול המצלמה' : 'הכנס את הפנים לתוך העיגול, בלי יד או חפץ מולן', '');
      return;
    }
    const m = toSquare(measure(faces[0]));

    if (phase === 'align') {
      let msg = null, hint = 'יישר את הפנים במרכז העיגול';
      if (m.depth < 0.015) { msg = 'לא מזוהות פנים אמיתיות'; hint = 'הסר כל חפץ שמסתיר את הפנים'; }
      else if (m.size < 0.30) msg = 'התקרב מעט למצלמה';
      else if (m.size > 0.68) msg = 'התרחק מעט מהמצלמה';
      else if (Math.abs(m.cx - .5) > .12 || Math.abs(m.cy - .5) > .14) { msg = 'הזז את הפנים למרכז'; }
      else if (Math.abs(m.yaw) > .08) { msg = 'הסתכל ישר למצלמה'; hint = ''; }
      if (msg) { alignSince = 0; cam.classList.remove('ok'); paintRing(() => false); say(msg, hint, ''); return; }
      cam.classList.add('ok');
      if (!alignSince) alignSince = now;
      const prog = Math.min(1, (now - alignSince) / 700);
      paintRing(a => a / 360 < prog);
      say('מצוין, אל תזוז', '', 'ok');
      if (prog >= 1) {
        base = { yaw: m.yaw, pitch: m.pitch };
        capture('front');
        phase = 'scan'; cam.classList.add('scan'); paintRing(() => false);
      }
      return;
    }

    if (phase === 'scan') {
      const dir = steps[stepIdx];
      const dx = m.yaw - base.yaw, dy = m.pitch - base.pitch;
      const nx = dx / 0.13, ny = dy / 0.09;             // סף לכל ציר
      const mag = Math.hypot(nx, ny);
      const ang = (Math.atan2(ny, nx) * 180 / Math.PI + 360) % 360;
      const live = mag > 0.45 ? ang : null;
      paintRing(a => [...doneDirs].some(d => angDist(a, DIR_ANGLE[d]) <= 45) || (live !== null && angDist(a, live) <= 15 + 30 * Math.min(1, mag)));
      showArrow(dir);
      say('הזז את הראש לאט ' + DIR_TEXT[dir], 'כמו בהגדרת Face ID — ואז חזור למרכז', 'neutral');
      const reached = mag >= 1 && angDist(ang, DIR_ANGLE[dir]) <= 35;
      if (reached) {
        if (!holdSince) holdSince = now;
        if (now - holdSince > 220) {
          capture(dir); doneDirs.add(dir); stepIdx++; holdSince = 0;
          if (stepIdx >= steps.length) { phase = 'blink'; blinkAsked = now; arrow.style.display = 'none'; }
        }
      } else holdSince = 0;
      return;
    }

    if (phase === 'blink') {
      paintRing(() => true);
      const b = blinkScore(res);
      if (now - blinkAsked > 900) say('מצמץ פעם אחת', 'עצום ופקח את העיניים', 'neutral');
      if (!blinkClosed && b > 0.55) { blinkClosed = true; capture('blink'); }
      else if (blinkClosed && b < 0.25) {
        phase = 'send';
        ring.setAttribute('class', 'fv-ring ok');
        cancelAnimationFrame(raf);
        fingerprintThenSubmit();
      }
    }
  };
  raf = requestAnimationFrame(tick);

  // ---- טביעת אצבע / Face ID של המכשיר (WebAuthn) ----
  // המכשיר חותם על אתגר מהשרת, והשרת בודק את החתימה — זה לא משהו שהדפדפן יכול לזייף.
  // כל קריאה ל-WebAuthn מופעלת מלחיצה (Safari דורש לחיצה של המשתמש).
  const skip = el('button', 'fv-btn'); skip.textContent = 'דלג על טביעת אצבע'; skip.style.borderColor = 'transparent'; skip.style.color = '#999';
  card.insertBefore(skip, note);
  const bin = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')), c => c.charCodeAt(0));
  const b64u = buf => { const u = new Uint8Array(buf); let x = ''; for (let i = 0; i < u.length; i++) x += String.fromCharCode(u[i]); return btoa(x).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const toPK = o => {
    const pk = { ...o.publicKey, challenge: bin(o.publicKey.challenge) };
    if (pk.user) pk.user = { ...pk.user, id: bin(pk.user.id) };
    if (pk.allowCredentials) pk.allowCredentials = pk.allowCredentials.map(c => ({ ...c, id: bin(c.id) }));
    return pk;
  };
  async function fingerprintThenSubmit() {
    let supported = false;
    try { supported = !!(window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch (e) {}
    if (!supported || closed) return submit(false);
    if (stream) { stream.getTracks().forEach(tr => tr.stop()); stream = null; }
    let opts;
    try { opts = await api('/verify/fp/options', { ref: start.id }); } catch (e) { return submit(false); }
    const ask = (t, sub2, label) => {
      say(t, sub2, 'neutral');
      btn.innerHTML = '<span aria-hidden="true">☝︎</span> ' + label; btn.className = 'fv-btn gold'; btn.style.display = 'block'; btn.disabled = false;
      skip.style.display = 'block';
    };
    skip.onclick = () => { skip.style.display = 'none'; submit(false); };
    ask('אישור בטביעת אצבע', 'אשר עם טביעת האצבע או Face ID של המכשיר — זה מחזק את האימות', 'אימות בטביעת אצבע');
    btn.onclick = async () => {
      btn.disabled = true;
      try {
        if (opts.mode === 'create') {
          const c = await navigator.credentials.create({ publicKey: toPK(opts) });
          opts = await api('/verify/fp/register', { ref: start.id, id: c.id, clientDataJSON: b64u(c.response.clientDataJSON), attestationObject: b64u(c.response.attestationObject) });
          // עכשיו המכשיר צריך לחתום (פעם שנייה) — כפתור נוסף כי Safari דורש לחיצה לכל פעולה
          ask('עוד אישור אחד', 'המכשיר שמר מפתח. אשר פעם נוספת כדי לחתום עליו', 'אישור');
          return;
        }
        const a = await navigator.credentials.get({ publicKey: toPK(opts) });
        await api('/verify/fp/assert', { ref: start.id, id: a.id, clientDataJSON: b64u(a.response.clientDataJSON), authenticatorData: b64u(a.response.authenticatorData), signature: b64u(a.response.signature) });
        skip.style.display = 'none';
        submit(true);
      } catch (e) {
        btn.disabled = false;
        say('טביעת האצבע לא אושרה', 'אפשר לנסות שוב או לדלג — הסריקה עדיין תישלח לבדיקה', '');
        try { opts = await api('/verify/fp/options', { ref: start.id }); } catch (x) {}
      }
    };
  }

  async function submit(withFp) {
    skip.style.display = 'none';
    cancelAnimationFrame(raf);
    say('שולח לבדיקה…', '', 'neutral');
    try {
      await api('/verify/submit', { id: start.id, frames });
      check.style.display = 'flex';
      finish(withFp ? 'הסריקה וטביעת האצבע הושלמו ✓' : 'הסריקה הושלמה ✓', 'התמונות נשלחו לבדיקת מנהל האתר. התג "מאומת" יופיע בפרופיל שלך אחרי האישור.', 'ok', 'המשך לאתר');
    } catch (e) {
      finish('האימות לא נשלח', errText(e.code), '', 'נסה שוב', () => { close(); setTimeout(openFaceVerify, 50); });
    }
  }
}

// סטטוס אמיתי מהשרת (לא מהדפדפן): { verified, status: null|'pending'|'approved'|'rejected', note }
export async function faceVerifyStatus() { return api('/verify/status'); }

window.openFaceVerify = openFaceVerify;
window.faceVerifyStatus = faceVerifyStatus;
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-face-verify], a[href="#verify-face"]');
  if (t) { e.preventDefault(); openFaceVerify(); }
});
// כפתור "סריקת פנים" ליד הכפתור הקיים "שליחת תעודת זהות למנהל" (בכרטיס "אימות ת"ז" בפרופיל).
// הכרטיס נבנה בקוד הראשי של האתר, לכן מחפשים אותו כשהוא מופיע ומוסיפים לידו כפתור באותו עיצוב.
function addFaceButtons() {
  for (const b of document.querySelectorAll('button:not([data-fv-near]), a:not([data-fv-near])')) {
    if (b.textContent.trim() !== 'שליחת תעודת זהות למנהל') continue;
    b.setAttribute('data-fv-near', '');
    const f = document.createElement('button');
    f.type = 'button';
    f.className = b.className;
    f.style.cssText = b.style.cssText;
    f.textContent = 'סריקת פנים';
    // עוצרים את הלחיצה כאן, כדי שקוד של הכפתור הקיים (אם מאזין לפי class) לא יפתח את שליחת התעודה
    f.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); openFaceVerify(); });
    b.insertAdjacentElement('beforebegin', f);
  }
}
let fvPend = 0;
new MutationObserver(() => { if (!fvPend) fvPend = requestAnimationFrame(() => { fvPend = 0; addFaceButtons(); }); }).observe(document.documentElement, { childList: true, subtree: true });

const fromHash = () => { if (location.hash === '#verify-face') openFaceVerify(); };
window.addEventListener('hashchange', fromHash);
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fromHash); else fromHash();
