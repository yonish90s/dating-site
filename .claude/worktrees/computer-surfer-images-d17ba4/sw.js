// Service worker: מאפשר "התקנה" של האתר כאפליקציה (גם ב-Google Play).
// לא שומר את האתר במטמון — כל בקשה הולכת לרשת כרגיל. רק כשאין אינטרנט מוצג דף "אין חיבור".
const OFFLINE = 'bw-offline-v1';
self.addEventListener('install', e => {
  e.waitUntil(caches.open(OFFLINE).then(c => c.addAll(['/offline.html', '/icon-site.svg?v=1'])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k !== OFFLINE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;   // רק פתיחת עמודים; קבצים ובקשות למסד — ישר לרשת
  e.respondWith(fetch(e.request).catch(() => caches.match('/offline.html')));
});
