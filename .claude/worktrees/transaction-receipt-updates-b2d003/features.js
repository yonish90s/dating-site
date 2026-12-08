// features.js — Central feature registry, role-based visibility, and user preferences
export const SITE_FEATURES = [
  { id: 'home', label: 'בית', icon: '🏠', area: 'sidebar', default: true, act: () => typeof mtTab === 'function' && mtTab('home') },
  { id: 'upload', label: 'העלאת מודעה', icon: '➕', area: 'sidebar', default: true, act: () => typeof mkPubOpen === 'function' && mkPubOpen() },
  { id: 'factories', label: '3D ומפעלים', icon: '🏭', area: 'sidebar', default: true, roles: ['maker', 'seller', 'admin'], guestDefault: true, act: () => typeof fabOpen === 'function' && fabOpen('hub') },
  { id: 'sub', label: 'מנוי', icon: '💎', area: 'sidebar', default: true, guestDefault: true, act: () => typeof subPageOpen === 'function' && subPageOpen() },
  { id: 'a11y', label: 'נגישות', icon: '♿', area: 'float', default: true, required: true, act: () => document.querySelector('.a11y-launcher')?.click() },
  { id: 'ai', label: 'עוזר AI', icon: '✨', area: 'float', default: true, act: () => typeof window._siteAiToggle === 'function' && window._siteAiToggle(true) },

  // Role-based features
  { id: 'orders', label: 'הזמנות שלי', icon: '📦', area: 'sidebar', default: true, roles: ['buyer', 'seller', 'admin'], act: () => typeof ordersOpen === 'function' && ordersOpen() },
  { id: 'saved', label: 'שמורים', icon: '🔖', area: 'sidebar', default: true, roles: ['buyer', 'seller', 'admin'], act: () => typeof svdOpen === 'function' && svdOpen() },
  { id: 'messages', label: 'הודעות', icon: '💬', area: 'sidebar', default: true, roles: ['buyer', 'seller', 'courier', 'maker', 'admin'], act: () => typeof openMessages === 'function' && openMessages() },
  { id: 'inventory', label: 'מלאי וחנות', icon: '🛍️', area: 'sidebar', default: true, roles: ['seller', 'admin'], act: () => typeof mgmtOpen === 'function' && mgmtOpen('store') },
  { id: 'deals', label: 'עסקאות', icon: '🤝', area: 'sidebar', default: true, roles: ['seller', 'buyer', 'admin'], act: () => typeof mtTab === 'function' && mtTab('deals') },
  { id: 'sales', label: 'מכירות', icon: '📈', area: 'sidebar', default: true, roles: ['seller', 'admin'], act: () => typeof mgmtOpen === 'function' && mgmtOpen('sales') },
  { id: 'bookings', label: 'תורים', icon: '📅', area: 'sidebar', default: true, roles: ['maker', 'admin'], act: () => typeof mgmtOpen === 'function' && mgmtOpen('bookings') },
  { id: 'couriers', label: 'מפיצים ושליחים', icon: '🚚', area: 'sidebar', default: true, roles: ['courier', 'seller', 'admin'], act: () => typeof mgmtOpen === 'function' && mgmtOpen('distributors') },
  { id: 'schedule', label: 'לוח שעות', icon: '🕒', area: 'sidebar', default: true, roles: ['courier', 'maker', 'admin'], act: () => typeof mgmtOpen === 'function' && mgmtOpen('schedule') },
  { id: 'admin', label: 'ניהול כללי', icon: '🛡️', area: 'sidebar', default: true, roles: ['admin'], act: () => typeof mgmtOpen === 'function' && mgmtOpen('store') },

  // Hidden by default — available in "עוד ▾" and Settings
  { id: 'offers', label: 'הצעות', icon: '🏷️', area: 'header', default: false, sel: '#offers-btn', act: () => typeof openOffersPanel === 'function' && openOffersPanel() },
  { id: 'connect_ai', label: 'חבר ל-AI שלך', icon: '🔌', area: 'header', default: false, sel: '#connect-ai-wrap', act: () => typeof toggleConnectAiMenu === 'function' && toggleConnectAiMenu() },
  { id: 'avatar', label: 'הדמות שלי והמודעות שלי', icon: '🧑', area: 'more', default: false, sel: '.mt-other-tab', act: () => typeof openOtherShowcasePage === 'function' && openOtherShowcasePage() },
  { id: 'room3d', label: 'חדר המוצרים ב-3D', icon: '🧊', area: 'more', default: false, sel: '.mt-other2-tab', act: () => typeof openOther2RoomPage === 'function' && openOther2RoomPage() }
];

const PREFS_KEY = 'site_feature_prefs_v1';

export function defaultFeaturePrefs() {
  return {
    shown: [],
    hidden: [],
    pinned: ['home', 'upload', 'factories'],
    order: SITE_FEATURES.map(f => f.id),
    roles: ['buyer'],
    display: { textScale: 'normal', density: 'comfortable', animations: true },
    notifications: { messages: true, orders: true, offers: true, promos: false },
    privacy: { profile: 'all', dm: 'all', showCity: true }
  };
}

export function getFeaturePrefsSync() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) return { ...defaultFeaturePrefs(), ...JSON.parse(raw) };
  } catch (_) {}
  return defaultFeaturePrefs();
}

export async function loadFeaturePrefs(uid) {
  let prefs = getFeaturePrefsSync();
  try {
    if (!uid && window.localforage) {
      const lf = await window.localforage.getItem(PREFS_KEY);
      if (lf && typeof lf === 'object') prefs = { ...defaultFeaturePrefs(), ...lf };
    }
  } catch (_) {}
  window.__sitePrefs = prefs;
  return prefs;
}

export async function saveFeaturePrefs(prefs, uid) {
  const next = { ...defaultFeaturePrefs(), ...prefs };
  window.__sitePrefs = next;
  try { localStorage.setItem(PREFS_KEY, JSON.stringify(next)); } catch (_) {}
  try { if (window.localforage) await window.localforage.setItem(PREFS_KEY, next); } catch (_) {}
  try {
    if (uid && window._saveUserPrefsRemote) await window._saveUserPrefsRemote(uid, next);
  } catch (_) {}
  return next;
}

export function getUserRoles(user, prefs) {
  const roles = new Set((prefs && Array.isArray(prefs.roles) && prefs.roles.length) ? prefs.roles : ['buyer']);
  if (!user || user.isAnonymous) return ['guest'];
  if (typeof window.isAdmin === 'function' && window.isAdmin()) roles.add('admin');
  return [...roles];
}

export function visibleFeatures(user, prefs) {
  const roles = getUserRoles(user, prefs);
  const isGuest = roles.includes('guest');
  const shown = (prefs && prefs.shown) || [];
  const hidden = (prefs && prefs.hidden) || [];
  const order = (prefs && prefs.order) || [];
  return SITE_FEATURES
    .filter(f => {
      if (f.required) return true;
      if (isGuest) return true;
      return !f.roles || f.roles.some(r => roles.includes(r));
    })
    .filter(f => {
      if (f.required) return true;
      if (hidden.includes(f.id)) return false;
      if (shown.includes(f.id)) return true;
      if (isGuest && f.roles && !f.guestDefault) return false;
      return f.default;
    })
    .sort((a, b) => {
      const ia = order.indexOf(a.id);
      const ib = order.indexOf(b.id);
      return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    });
}

export function hiddenInMoreFeatures(user, prefs) {
  const visIds = new Set(visibleFeatures(user, prefs).map(f => f.id));
  const roles = getUserRoles(user, prefs);
  const isGuest = roles.includes('guest');
  return SITE_FEATURES.filter(f => {
    if (visIds.has(f.id)) return false;
    if (!isGuest && f.roles && !f.roles.some(r => roles.includes(r))) return false;
    return true;
  });
}

window.SITE_FEATURES = SITE_FEATURES;
window.SiteFeaturePrefs = {
  defaultFeaturePrefs,
  getFeaturePrefsSync,
  loadFeaturePrefs,
  saveFeaturePrefs,
  getUserRoles,
  visibleFeatures,
  hiddenInMoreFeatures
};
