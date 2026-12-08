// שכבת תאימות: מחליפה את firebase-app.js. אין כאן Firebase — רק אובייקט "app" שהקוד מצפה לו.
const apps = [];
export function initializeApp(options = {}, name = '[DEFAULT]') {
  const app = { name, options, automaticDataCollectionEnabled: false };
  apps.push(app);
  return app;
}
export function getApp() { return apps[0] || initializeApp(); }
export function getApps() { return apps.slice(); }
export const SDK_VERSION = 'site-cloudflare-1';
