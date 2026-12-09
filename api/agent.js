// עוזר AI חכם לבניית מודעה / פרויקט (POST /api/agent)
// מקבל { messages, draft, images } ומחזיר { reply, draft, ready, handoff }
const ALLOWED_ORIGINS = [
  /^https:\/\/(www\.)?dirtysecret\.online$/,
  /^https:\/\/(www\.)?black1white00\.com$/,
  /^https:\/\/newsite-gules-kappa\.vercel\.app$/,
  /^https:\/\/newsite-f76e2\.(web\.app|firebaseapp\.com)$/,
  /^http:\/\/localhost(:\d+)?$/
];

const VALID_AREAS = new Set([
  'elec', 'home', 'tools', 'car', 'garden', 'energy',
  'web', 'apps', 'ai', 'biz',
  'd3', 'games', 'toys', 'sport', 'music', 'art', 'photo',
  'edu', 'health', 'comm'
]);
const VALID_KINDS = new Set(['site', 'app', '3d', 'other']);
const CITIES = ['תל אביב', 'ירושלים', 'חיפה', 'באר שבע', 'ראשון לציון', 'פתח תקווה', 'אשדוד', 'נתניה', 'הרצליה', 'רמת גן', 'חולון', 'רחובות', 'כפר סבא', 'רעננה', 'מרכז', 'צפון', 'דרום', 'שרון', 'שפלה'];

const hits = new Map();
function limited(ip) {
  const now = Date.now(), win = 60 * 1000, max = 25;
  const arr = (hits.get(ip) || []).filter(t => now - t < win);
  arr.push(now);
  hits.set(ip, arr);
  return arr.length > max;
}

function inferArea(text) {
  const t = String(text || '').toLowerCase();
  if (/3d|תלת[\s\-]?מימד|הדפסה|מדפסת|pla|stl/.test(t)) return 'd3';
  if (/ai|בינה|בוט|סוכן|אוטומצ/.test(t)) return 'ai';
  if (/אפליקצ|app|מובייל|אייפון|אנדרואיד/.test(t)) return 'apps';
  if (/אתר|ווב|web|דף נחיתה|saas/.test(t)) return 'web';
  if (/משחק|גיימ|game/.test(t)) return 'games';
  if (/חשמל|אלקטרונ|ארדואינו|esp32|רובוט|חיישן/.test(t)) return 'elec';
  if (/עסק|חנות|שיווק|crm/.test(t)) return 'biz';
  if (/עיצוב|אמנות|ציור|לוגו/.test(t)) return 'art';
  if (/מוזיק|גיטר|אודיו|סאונד/.test(t)) return 'music';
  if (/לימוד|חינוך|קורס/.test(t)) return 'edu';
  if (/בריאות|כושר|רפוא|נגישות/.test(t)) return 'health';
  if (/גינה|צמח|חקלא/.test(t)) return 'garden';
  if (/כלי|תיקון|מקדח|מסור/.test(t)) return 'tools';
  if (/בית|מטבח|רהיט|שולחן|כיסא/.test(t)) return 'home';
  return 'web';
}

function inferKind(text) {
  const t = String(text || '').toLowerCase();
  if (/3d|תלת[\s\-]?מימד|הדפסה|pla|stl/.test(t)) return '3d';
  if (/אפליקצ|app/.test(t)) return 'app';
  if (/אתר|web|דף נחיתה|saas/.test(t)) return 'site';
  return 'other';
}

function sanitizeDraft(prev, next, fullText) {
  const d = Object.assign({}, prev || {}, next || {});
  if (!['sale', 'biz', 'proj'].includes(d.type)) {
    if (/פרויקט|בניתי|פיתחתי|אפליקצי|אתר שבניתי|סטארטאפ|מודל תלת/.test(fullText)) d.type = 'proj';
    else if (/עסק|חנות|סטודיו|שירותי /.test(fullText) && d.bizName) d.type = 'biz';
    else d.type = 'sale';
  }
  if (!['sale', 'swap', 'loan'].includes(d.offer)) {
    if (/החלפה|להחליף/.test(fullText)) d.offer = 'swap';
    else if (/השאלה|להשאיל|השכרה|להשכיר/.test(fullText)) d.offer = 'loan';
    else d.offer = 'sale';
  }
  if (d.title) d.title = String(d.title).trim().replace(/\s+/g, ' ').slice(0, 32);
  if (d.desc) d.desc = String(d.desc).trim().slice(0, 1000);
  if (d.bizName) d.bizName = String(d.bizName).trim().slice(0, 60);
  if (d.city) d.city = String(d.city).trim().slice(0, 40);
  if (d.link) d.link = String(d.link).trim().slice(0, 200);
  if (d.video) d.video = String(d.video).trim().slice(0, 400);
  if (d.price !== undefined && d.price !== null && d.price !== '') {
    const n = Number(String(d.price).replace(/[^\d.]/g, ''));
    d.price = Number.isFinite(n) && n >= 0 ? Math.round(n) : 0;
  }
  if (d.type === 'proj') {
    if (!VALID_AREAS.has(d.area)) d.area = inferArea(fullText + ' ' + (d.title || '') + ' ' + (d.desc || ''));
    if (!VALID_KINDS.has(d.kind)) d.kind = inferKind(fullText + ' ' + (d.title || ''));
  }
  return d;
}

function localFallbackAgent(msgs, prevDraft, images) {
  const userMsgs = msgs.filter(m => m.role === 'user').map(m => m.content.trim()).filter(Boolean);
  const last = userMsgs[userMsgs.length - 1] || '';
  const allText = userMsgs.join('\n');

  const handoff = /מנהל|נציג|תמיכה אנושית|שירות לקוחות|בעיה באתר|לדבר עם אדם/.test(last);
  if (handoff) {
    return {
      reply: 'בשמחה! אפשר לשלוח הודעה ישירה למנהל האתר בלחיצה על הכפתור למטה, או להמשיך לבנות יחד את המודעה.',
      draft: prevDraft || {},
      ready: false,
      handoff: true
    };
  }

  const d = Object.assign({}, prevDraft || {});
  const cleanMsg = last.replace(/^\(הוספתי תמונה.*\)$/, '').trim();

  if (cleanMsg) {
    // חילוץ קישור
    const urlMatch = cleanMsg.match(/https?:\/\/\S+/i);
    if (urlMatch) {
      if (/youtube\.com|youtu\.be|tiktok\.com|vimeo\.com|\.mp4/i.test(urlMatch[0])) d.video = urlMatch[0];
      else d.link = urlMatch[0];
    }
    // חילוץ מחיר
    const priceMatch = cleanMsg.match(/(?:מחיר|ב-?|₪|ש"ח|ש״ח|שח)\s*(\d{1,6})|(\d{1,6})\s*(?:₪|ש"ח|ש״ח|שח)/);
    if (priceMatch) d.price = Number(priceMatch[1] || priceMatch[2]);
    else if (/חינם|ללא עלות|בחינם/.test(cleanMsg)) d.price = 0;
    else if (/^\d{1,6}$/.test(cleanMsg) && d.title) d.price = Number(cleanMsg);

    // חילוץ עיר
    const foundCity = CITIES.find(c => cleanMsg.includes(c));
    if (foundCity) d.city = foundCity;

    // כותרת ותיאור
    if (!d.title && !/^(כן|לא|המשך|סיום|פרסם|מוכן|דלג|\d+)$/.test(cleanMsg)) {
      const firstLine = cleanMsg.split(/\n|[.!?–—]/)[0].replace(/https?:\/\/\S+/gi, '').trim();
      d.title = (firstLine || cleanMsg).slice(0, 32);
      if (cleanMsg.length > d.title.length + 4) d.desc = cleanMsg.slice(0, 1000);
    } else if (d.title && cleanMsg !== d.title && !/^(כן|המשך|סיום|פרסם|מוכן|דלג|\d+)$/.test(cleanMsg)) {
      d.desc = [d.desc || '', cleanMsg].filter(Boolean).join('\n').slice(0, 1000);
    }
  }

  const finalDraft = sanitizeDraft(prevDraft, d, allText);
  const hasImg = Number(images) > 0;
  const hasTitle = Boolean(finalDraft.title && finalDraft.title.length >= 2);
  const ready = hasTitle && hasImg;

  let reply = '';
  if (!hasTitle) {
    reply = 'איזה פרויקט או מוצר תרצו לפרסם? כתבו במשפט קצר את השם וכמה פרטים (ואפשר לצרף תמונה בכפתור +).';
  } else if (!hasImg) {
    reply = `מעולה, שמרתי את הכותרת "${finalDraft.title}". עכשיו הוסיפו לפחות תמונה אחת בלחיצה על כפתור ה־+ למטה כדי שנוכל לפרסם.`;
  } else {
    reply = 'הכנתי את טיוטת הפרסום שלך! בדקו שהפרטים נכונים ולחצו על "פרסום" (או כתבו לי מה תרצו לשנות):';
  }

  return { reply, draft: finalDraft, ready, handoff: false };
}

async function callLlmJson(systemPrompt, msgs) {
  const gemKey = process.env.GEMINI_API_KEY;
  const gemModel = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  if (gemKey) {
    const contents = msgs.map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }]
    }));
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(gemModel)}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': gemKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 600, temperature: 0.3 }
      })
    });
    if (r.ok) {
      const j = await r.json();
      const txt = (((j.candidates || [])[0] || {}).content || {}).parts?.[0]?.text || '';
      if (txt) return txt;
    }
  }

  const antKey = process.env.ANTHROPIC_API_KEY;
  if (antKey) {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': antKey, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: 'claude-3-5-haiku-latest', max_tokens: 600, system: systemPrompt, messages: msgs })
    });
    if (r.ok) {
      const j = await r.json();
      const txt = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n');
      if (txt) return txt;
    }
  }

  const oaiKey = process.env.OPENAI_API_KEY;
  if (oaiKey) {
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + oaiKey },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        response_format: { type: 'json_object' },
        messages: [{ role: 'system', content: systemPrompt }, ...msgs]
      })
    });
    if (r.ok) {
      const j = await r.json();
      const txt = (((j.choices || [])[0] || {}).message || {}).content || '';
      if (txt) return txt;
    }
  }

  // Fallback ל-Worker הקיים של האתר
  const proxy = process.env.GEMINI_PROXY_URL || 'https://gemini-proxy.yoni98321.workers.dev/';
  const convo = msgs.slice(-6).map(m => `${m.role === 'assistant' ? 'Assistant' : 'User'}: ${m.content}`).join('\n');
  const prompt = `${systemPrompt}\n\n${convo}\n\nהחזר JSON בלבד:`.slice(-1480);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const r = await fetch(proxy, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ prompt }),
      signal: controller.signal
    });
    clearTimeout(timer);
    if (r.ok) {
      const j = await r.json().catch(() => ({}));
      if (j && j.text) return j.text;
    }
  } catch (e) {
    clearTimeout(timer);
  }
  return '';
}

module.exports = async function handler(req, res) {
  const origin = req.headers.origin || '';
  if (origin && !ALLOWED_ORIGINS.some(r => r.test(origin))) {
    return res.status(403).json({ error: 'forbidden' });
  }
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  } else {
    res.setHeader('Access-Control-Allow-Origin', 'https://dirtysecret.online');
  }
  res.setHeader('Access-Control-Allow-Headers', 'content-type, authorization');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });

  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'anon').split(',')[0].trim();
  if (limited(ip)) return res.status(429).json({ error: 'too_many_requests' });

  let body = req.body || {};
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (e) { body = {}; }
  }

  const msgs = (Array.isArray(body.messages) ? body.messages : [])
    .slice(-16)
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map(m => ({ role: m.role, content: m.content.slice(0, 1500) }));
  const prevDraft = body.draft && typeof body.draft === 'object' ? body.draft : {};
  const images = Math.max(0, Number(body.images) || 0);

  if (!msgs.length) {
    return res.status(200).json({
      reply: 'היי! ספרו לי איזה פרויקט, מוצר או רעיון תרצו לפרסם, ואבנה לכם את המודעה.',
      draft: prevDraft,
      ready: false,
      handoff: false
    });
  }

  const sys = `אתה עוזר פרסום קצר וידידותי בעברית באתר "Dirty Secret" (dirtysecret.online).
תמונות מצורפות כרגע: ${images}. טיוטה קיימת: ${JSON.stringify(prevDraft)}.
עליך לחלץ מדברי המשתמש טיוטת פרסום ולהחזיר אך ורק אובייקט JSON תקין במבנה:
{"reply":"תשובה קצרה בעברית","draft":{"type":"proj|sale|biz","offer":"sale|swap|loan","title":"כותרת עד 32 תווים","desc":"תיאור","price":0,"city":"","bizName":"","area":"web|apps|ai|biz|d3|games|elec|home|tools|art|music|edu|health|comm","kind":"site|app|3d|other","link":""},"ready":false,"handoff":false}
כללים: אם יש title וגם images>0 סמן ready:true. אם חסרה תמונה בקש להוסיף בכפתור +. אם המשתמש מבקש נציג/מנהל סמן handoff:true.`;

  try {
    const raw = await callLlmJson(sys, msgs);
    const match = String(raw || '').match(/\{[\s\S]*\}/);
    if (match) {
      const parsed = JSON.parse(match[0]);
      const allText = msgs.filter(m => m.role === 'user').map(m => m.content).join('\n');
      const cleanDraft = sanitizeDraft(prevDraft, parsed.draft || {}, allText);
      const ready = Boolean(cleanDraft.title && cleanDraft.title.length >= 2 && images > 0 && (parsed.ready !== false));
      const reply = String(parsed.reply || '').trim() || (ready ? 'הטיוטה מוכנה לפרסום!' : !images ? 'הוסיפו תמונה בכפתור + כדי שנוכל לפרסם.' : 'איזו כותרת תרצו לתת לפרסום?');
      return res.status(200).json({
        reply,
        draft: cleanDraft,
        ready,
        handoff: Boolean(parsed.handoff)
      });
    }
  } catch (e) {
    // נופלים בצורה חלקה למנוע החילוץ המקומי
  }

  return res.status(200).json(localFallbackAgent(msgs, prevDraft, images));
};
