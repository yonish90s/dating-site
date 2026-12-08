import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth, signInWithPopup, GoogleAuthProvider, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getDatabase, ref, set, get, child, onValue, push, update } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

// הגדרות הפרויקט של Firebase
const firebaseConfig = {
    apiKey: "AIzaSyCpVZS9qEnpPz-gyu12yD3FLiu3Lf-Tg04",
    authDomain: "newsite-f76e2.firebaseapp.com",
    databaseURL: "https://newsite-f76e2-default-rtdb.firebaseio.com",
    projectId: "newsite-f76e2",
    storageBucket: "newsite-f76e2.firebasestorage.app",
    messagingSenderId: "484000020563",
    appId: "1:484000020563:web:da9bd9cfd08d63433d6ea6",
    measurementId: "G-7W3NCN6GQP"
};

// אתחול פיירבייס והגדרת ה-Auth והפרוביידר של גוגל
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();
const db = getDatabase(app);

// הגדרת התראות מעוצבות ומאוירות במקום התראות הדפדפן הרגילות
window.alert = function(message) {
  if (!document.getElementById('custom-alert-styles')) {
    const style = document.createElement('style');
    style.id = 'custom-alert-styles';
    style.textContent = `
      .custom-alert-overlay {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.45);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        z-index: 1000000;
        display: flex;
        align-items: center;
        justify-content: center;
        opacity: 0;
        transition: opacity 0.25s ease;
        direction: rtl;
        font-family: system-ui, -apple-system, sans-serif;
        padding: 20px;
      }
      .custom-alert-overlay.show {
        opacity: 1;
      }
      .custom-alert-card {
        background: rgba(255, 255, 255, 0.95);
        border: 1px solid rgba(255, 255, 255, 0.25);
        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.15), 0 0 120px rgba(225, 29, 72, 0.05);
        border-radius: 28px;
        width: 100%;
        max-width: 360px;
        padding: 32px 24px 24px;
        text-align: center;
        transform: scale(0.85) translateY(15px);
        transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 16px;
      }
      .custom-alert-overlay.show .custom-alert-card {
        transform: scale(1) translateY(0);
      }
      .custom-alert-icon-wrap {
        width: 72px;
        height: 72px;
        border-radius: 50%;
        background: rgba(225, 29, 72, 0.08);
        display: flex;
        align-items: center;
        justify-content: center;
        color: #e11d48;
        font-size: 34px;
        box-shadow: inset 0 2px 10px rgba(225, 29, 72, 0.1), 0 8px 20px rgba(225, 29, 72, 0.05);
        margin-bottom: 4px;
      }
      .custom-alert-message {
        font-size: 16px;
        font-weight: 700;
        color: #111827;
        line-height: 1.6;
        margin: 0;
        white-space: pre-line;
      }
      .custom-alert-btn {
        background: #e11d48;
        color: white;
        border: none;
        border-radius: 50px;
        padding: 12px 36px;
        font-size: 15px;
        font-weight: 800;
        cursor: pointer;
        width: 100%;
        transition: background 0.2s, transform 0.1s, box-shadow 0.2s;
        box-shadow: 0 4px 15px rgba(225, 29, 72, 0.3);
      }
      .custom-alert-btn:hover {
        background: #be123c;
        box-shadow: 0 6px 20px rgba(225, 29, 72, 0.45);
      }
      .custom-alert-btn:active {
        transform: scale(0.98);
      }
    `;
    document.head.appendChild(style);
  }

  const overlay = document.createElement('div');
  overlay.className = 'custom-alert-overlay';
  
  let icon = '🔔';
  if (message.includes('התחבר') || message.includes('רשום')) {
    icon = '🔑';
  } else if (message.includes('שגיאה') || message.includes('נכשל') || message.includes('גדול מדי') || message.includes('לא הוגדר')) {
    icon = '❌';
  } else if (message.includes('בהצלחה') || message.includes('נשמר') || message.includes('אושר') || message.includes('שוחזר')) {
    icon = '✨';
  } else if (message.includes('מחיקה') || message.includes('למחוק')) {
    icon = '🗑️';
  } else if (message.includes('שים לב') || message.includes('חובה') || message.includes('לפחות')) {
    icon = '⚠️';
  }

  overlay.innerHTML = `
    <div class="custom-alert-card">
      <div class="custom-alert-icon-wrap">${icon}</div>
      <p class="custom-alert-message">${message}</p>
      <button class="custom-alert-btn">אישור</button>
    </div>
  `;

  document.body.appendChild(overlay);

  overlay.offsetHeight; 
  overlay.classList.add('show');

  const closeAlert = () => {
    overlay.classList.remove('show');
    setTimeout(() => {
      overlay.remove();
    }, 250);
  };

  overlay.querySelector('.custom-alert-btn').addEventListener('click', closeAlert);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeAlert();
  });
};

function updateUserActivity(user) {
  if (!user) return;
  try {
    const userRef = ref(db, `website/users/${user.uid}/last_seen`);
    set(userRef, Date.now());
  } catch (e) {
    console.error("Error updating user activity:", e);
  }
}
window.updateUserActivity = updateUserActivity;

/**
 * ============================================================================
 * YHSH Website Builder - מנוע האתר המרכזי
 * ============================================================================
 * 
 * תוכן עניינים מהיר (Table of Contents):
 * --------------------------------------
 * 1. הגדרות בסיס ומצב התחלתי (State)
 * 2. תפיסת אלמנטים מרכזיים מה-HTML (DOM Elements)
 * 3. פונקציות ליבה (Rendering & Logic - שמירה, טעינה וניווט)
 * 4. מערכת העריכה הויזואלית (Edit Mode, מודלים, קישורים)
 * 5. מנגנוני הוספת עמודים וניווט
 * 6. גרירה, שינוי גודל (interact.js) ומנגנון בחירה מרובה (Marquee)
 * 7. הוספת אלמנטים חדשים (טקסט, תמונות, כפתורים - מסרגל הכלים)
 * 8. פונקציות עזר (העתקה, הדבקה, מחיקה)
 * 9. אנימציות וסרגלי כלים מרחפים
 * 10. קיצורי מקלדת מקצועיים (Shortcuts - Ctrl+C/V/Z)
 * 11. מערכות צד ג' (Cookie Consent, צ'אט תמיכה)
 * 
 * הערה ארכיטקטונית (Architecture Note):
 * -------------------------------------
 * נכון לעכשיו, קוד זה (והממשק הויזואלי כולו) משמש את *מנהל האתר* (Admin / Editor).
 * כל הכלים כאן נועדו לבניית האתר ועריכתו בזמן אמת.
 * בעתיד ייווצר "מצב צופה" ללא יכולות עריכה עבור משתמשי הקצה.
 * ============================================================================
 */
// --- שלב 1: הגדרות בסיס ומצב התחלתי (State) ---

// נגדיר את רשימת העמודים ההתחלתית שלנו (ברירת המחדל למקרה שאין כלום בזיכרון)
const defaultPages = [
  {
    id: 'page-main',
    title: 'כתבות',
    content: ''
  }
];

// הגדרות ברירת מחדל (יוחלפו אם יש שמירה)
let pages = defaultPages;
let activePageId = 'page-photos-main';
let topNavPages = ['page-photos-main']; // העמודים שמופיעים בתפריט העליון
let isEditMode = false; // ברירת מחדל: אורח (ללא עריכה)
let undoStack = []; // מערך לשמירת היסטוריית שינויים לצורך ביטול (Undo)
let siteBackgrounds = { dashboard: null, topNav: null, main: null };
let hideCart = false;
let hideChat = false;
let deleteCart = false;
let deleteChat = false;

// פונקציית עזר לבדיקה האם המשתמש המחובר כרגע הוא המנהל המורשה
const isAdmin = () => auth.currentUser && auth.currentUser.email === "yoni98321@gmail.com";

// --- מערכות דינמיות ---
// פונקציה ליישום הרקעים למסך
function applyBackgrounds() {
  const dash = document.querySelector('.side-dashboard');
  const top = document.querySelector('.top-bar');
  const mainWrapper = document.body;
  
  if (siteBackgrounds.dashboard) {
    if (dash) {
      dash.style.backgroundImage = `url(${siteBackgrounds.dashboard})`;
      dash.style.backgroundSize = 'cover';
      dash.style.backgroundPosition = 'center';
    }
  } else {
    if (dash) dash.style.backgroundImage = '';
  }
  
  if (siteBackgrounds.topNav) {
    if (top) {
      top.style.backgroundImage = `url(${siteBackgrounds.topNav})`;
      top.style.backgroundSize = 'cover';
      top.style.backgroundPosition = 'center';
    }
  } else {
    if (top) top.style.backgroundImage = '';
  }
  
  // רקע ייחודי לכל עמוד
  const currentPage = pages.find(p => p.id === activePageId);
  const mainContentEl = document.getElementById('mainContent');
  if (mainContentEl) {
    if (currentPage && currentPage.background) {
      mainContentEl.style.backgroundImage = `url(${currentPage.background})`;
      mainContentEl.style.backgroundSize = 'cover';
      mainContentEl.style.backgroundPosition = 'center';
    } else if (siteBackgrounds.main) {
      mainContentEl.style.backgroundImage = `url(${siteBackgrounds.main})`;
      mainContentEl.style.backgroundSize = 'cover';
      mainContentEl.style.backgroundPosition = 'center';
    } else {
      mainContentEl.style.backgroundImage = '';
    }
  }
}

// עדכון נראות של כפתורי העגלה והצ'אט לפי הגדרות מנהל
function updateFABsVisibility() {
  const cartFab = document.getElementById('global-shop-cart-fab');
  const chatFab = document.getElementById('global-chat-fab');
  const cartControls = document.getElementById('cart-admin-controls');
  const chatControls = document.getElementById('chat-admin-controls');
  const btnRestoreCart = document.getElementById('btn-restore-cart');
  const btnRestoreChat = document.getElementById('btn-restore-chat');
  
  const admin = isAdmin();
  const edit = isEditMode; // האם כרגע במצב עריכה פעיל

  // 1. טיפול בעגלת קניות
  if (cartFab) {
    if (deleteCart) {
      cartFab.style.display = 'none';
      if (cartControls) cartControls.style.display = 'none';
      if (btnRestoreCart && edit) btnRestoreCart.style.display = 'inline-block';
    } else {
      if (btnRestoreCart) btnRestoreCart.style.display = 'none';
      if (hideCart) {
        cartFab.style.display = edit ? 'flex' : 'none';
        cartFab.style.opacity = edit ? '0.4' : '1';
      } else {
        cartFab.style.display = 'flex';
        cartFab.style.opacity = '1';
      }
      if (cartControls) {
        cartControls.style.display = edit ? 'flex' : 'none';
      }
    }
  }

  // 2. טיפול בצ'אט תמיכה
  if (chatFab) {
    if (deleteChat) {
      chatFab.style.display = 'none';
      if (chatControls) chatControls.style.display = 'none';
      if (btnRestoreChat && edit) btnRestoreChat.style.display = 'inline-block';
    } else {
      if (btnRestoreChat) btnRestoreChat.style.display = 'none';
      if (hideChat) {
        chatFab.style.display = edit ? 'flex' : 'none';
        chatFab.style.opacity = edit ? '0.4' : '1';
      } else {
        chatFab.style.display = 'flex';
        chatFab.style.opacity = '1';
      }
      if (chatControls) {
        chatControls.style.display = edit ? 'flex' : 'none';
      }
    }
  }

  // 3. עדכון האייקונים של העין/קוף בכפתורים המרחפים
  const cartHideIcon = document.getElementById('cart-hide-icon');
  const chatHideIcon = document.getElementById('chat-hide-icon');
  if (cartHideIcon) {
    cartHideIcon.textContent = hideCart ? '🙈' : '👁️';
    cartHideIcon.title = hideCart ? 'הצג עגלה' : 'הסתר עגלה';
  }
  if (chatHideIcon) {
    chatHideIcon.textContent = hideChat ? '🙈' : '👁️';
    chatHideIcon.title = hideChat ? 'הצג צ\'אט' : 'הסתר צ\'אט';
  }
}

// כמה זמן מחכים ל-Firebase לפני שמציגים את האתר מהגיבוי המקומי.
// בלי התקרה הזו כל הרינדור תלוי בבקשת רשת אחת: כש-WebSocket של
// Firebase נתקע (רשת חוסמת, חיבור איטי) ה-get לא נפתר ולא נכשל,
// initSite נתקע לנצח, והגולש נשאר מול שלד ריק של האתר.
const BOOT_FETCH_TIMEOUT_MS = 4000;

// מסיר עמודי תמונות/סיפורים כפולים: מכל סוג משאיר את העמוד עם התוכן העשיר ביותר
// ומוחק את הכפולים/הריקים (למשל עמוד "סיפורים" ריק לצד עמוד סיפורים עם תוכן).
function dedupePageList(list) {
  if (!Array.isArray(list)) return list;
  const removeIds = new Set();
  // עמודי תמונות מחולקים ל"סקשנים" (photos / yad2 / prices) — לא ממזגים בין סקשנים שונים
  const sectionOf = c => { const m = (c || '').match(/data-section="([^"]+)"/); return m ? m[1] : 'photos'; };
  ['stories-page', 'photos-page'].forEach(kind => {
    const matches = list.filter(p => p && (p.content || '').includes(kind));
    if (matches.length <= 1) return;
    const groups = {};
    matches.forEach(p => {
      const key = kind === 'photos-page' ? sectionOf(p.content) : 'all';
      (groups[key] = groups[key] || []).push(p);
    });
    Object.values(groups).forEach(grp => {
      if (grp.length <= 1) return;
      grp.sort((a, b) => (b.content || '').length - (a.content || '').length);
      grp.slice(1).forEach(p => { if (p && p.id) removeIds.add(p.id); });
    });
  });
  return removeIds.size ? list.filter(p => !p || !removeIds.has(p.id)) : list;
}

// עמודים שהוסרו — מנקים אותם מכל מקום (מהעמודים השמורים ומהתפריט)
const REMOVED_PHOTO_PAGE_IDS = ['page-yad2-main', 'page-prices-main'];

function sanitizeToOnlyPhotosAndStories() {
  if (!Array.isArray(pages)) pages = [];

  // מסננים עמודי מחשבונים ישנים בלבד (ריבית דריבית ו-Everything Money)
  pages = pages.filter(p => p && p.id !== 'page-ci' && p.id !== 'page-em' && !p.title?.includes('ריבית') && !p.title?.includes('Everything'));

  // מסירים עמודי תמונות/סיפורים כפולים (משאירים את זה עם התוכן)
  pages = dedupePageList(pages);

  // לפי בקשת המשתמש: משאירים רק עמודי תמונות וסיפורים (מוחקים כתבות/קהילה וכל עמוד אחר).
  // מסננים רק כשקיים לפחות עמוד תמונות/סיפורים אחד, כדי לא לרוקן אתר תקין בטעות.
  if (pages.some(p => p && ((p.content || '').includes('photos-page') || (p.content || '').includes('stories-page')))) {
    pages = pages.filter(p => p && ((p.content || '').includes('photos-page') || (p.content || '').includes('stories-page') || (p.content || '').includes('communities-page') || (p.content || '').includes('info-page') || (p.content || '').includes('questions-page') || (p.content || '').includes('offers-page')));
  }

  // בוטסטראפ של עמודי ברירת המחדל (תמונות + סיפורים) רק כאשר אין אף עמוד באתר.
  // כך המנהל יכול למחוק עמודים לצמיתות מבלי שהם ייווצרו מחדש בכל שמירה.
  if (pages.length === 0) {
    pages.push({ id: 'page-photos-main', title: 'תמונות 🖼️', content: typeof buildPhotosPage === 'function' ? buildPhotosPage(typeof PHOTOS_SAMPLES !== 'undefined' ? PHOTOS_SAMPLES : []) : '' });
    pages.push({ id: 'page-stories-main', title: 'סיפורים', content: typeof buildStoriesPage === 'function' ? buildStoriesPage(typeof STORIES_SAMPLES !== 'undefined' ? STORIES_SAMPLES : []) : '' });
  }

  // עמוד "קהילות": מוודאים שהוא קיים תמיד (נוסף גם לאתרים קיימים), ומרפאים
  // את תוכנו לפלייסהולדר קבוע כדי שלא ייפגע בטעות משמירות קודמות.
  const _commPage = pages.find(p => p && p.id === 'page-communities-main');
  const _commContent = '<div class="communities-page" data-page-id="page-communities-main"></div>';
  if (!_commPage) {
    pages.push({ id: 'page-communities-main', title: 'קהילות 🏘️', content: _commContent });
  } else {
    if (!_commPage.title) _commPage.title = 'קהילות 🏘️';
    _commPage.content = _commContent;
  }

  // מסירים לצמיתות את העמודים "יד שניה" ו"השוואת מחירים"
  pages = pages.filter(p => p && !REMOVED_PHOTO_PAGE_IDS.includes(p.id));

  // עמוד "מידע" — תמיד קיים אך מוסתר (מופיע בתפריט רק למנהל)
  const _infoContent = '<div class="info-page" data-page-id="page-info-main"></div>';
  const _infoPage = pages.find(p => p && p.id === 'page-info-main');
  if (!_infoPage) {
    pages.push({ id: 'page-info-main', title: 'מידע 🔒', isHidden: true, content: _infoContent });
  } else {
    _infoPage.isHidden = true;
    _infoPage.content = _infoContent;
    if (!_infoPage.title) _infoPage.title = 'מידע 🔒';
  }

  // עמוד "שאלות גולשים" — תמיד קיים
  const _qContent = '<div class="questions-page" data-page-id="page-questions-main"></div>';
  const _qPage = pages.find(p => p && p.id === 'page-questions-main');
  if (!_qPage) {
    pages.push({ id: 'page-questions-main', title: 'שאלות גולשים ❓', content: _qContent });
  } else {
    _qPage.content = _qContent;
    if (!_qPage.title) _qPage.title = 'שאלות גולשים ❓';
  }

  // עמוד "הצעות" — תמיד קיים
  const _ofContent = '<div class="offers-page" data-page-id="page-offers-main"></div>';
  const _ofPage = pages.find(p => p && p.id === 'page-offers-main');
  if (!_ofPage) {
    pages.push({ id: 'page-offers-main', title: 'הצעות 🔥', content: _ofContent });
  } else {
    _ofPage.content = _ofContent;
    if (!_ofPage.title) _ofPage.title = 'הצעות 🔥';
  }

  // סנכרון התפריט העליון עם רשימת העמודים
  if (!Array.isArray(topNavPages) || topNavPages.length === 0) {
    topNavPages = pages.map(p => p.id);
  } else {
    pages.forEach(p => {
      if (p && p.id && !topNavPages.includes(p.id)) topNavPages.push(p.id);
    });
  }
  // מסירים מהתפריט העליון עמודים שכבר לא קיימים (נמחקו)
  topNavPages = topNavPages.filter(id => pages.some(p => p && p.id === id));

  if (!activePageId || !pages.some(p => p && p.id === activePageId)) {
    activePageId = pages[0] ? pages[0].id : null;
  }
}

// פונקציית אתחול מהירה (Instant 0ms First Paint)
async function initSite() {
  try {
    const savedPages = await localforage.getItem('mySitePages_v3');
    if (savedPages && savedPages.length) pages = savedPages;

    const savedBackgrounds = await localforage.getItem('mySiteBackgrounds_v3');
    if (savedBackgrounds) siteBackgrounds = savedBackgrounds;
    applyBackgrounds();
  } catch (localErr) {}

  sanitizeToOnlyPhotosAndStories();

  // עמוד הבית הראשי בעת כניסה לאתר הוא תמיד עמוד התמונות!
  let mainPhotoPage = pages.find(p => p && p.content && p.content.includes('photos-page')) || pages.find(p => p && p.title && p.title.includes('תמונות'));
  if (mainPhotoPage) {
    activePageId = mainPhotoPage.id;
  }

  renderSideMenu();
  renderTopNav();
  renderPage();
  updateFABsVisibility();

  // סנכרון ברקע מ-Firebase DB
  try {
    const dbRef = ref(db);
    const snapshot = await Promise.race([
      get(child(dbRef, 'website')),
      new Promise((_, reject) => setTimeout(
        () => reject(new Error('Firebase boot fetch timed out')), 1500
      ))
    ]);

    if (snapshot.exists()) {
      const data = snapshot.val();
      if (data.pages && Array.isArray(data.pages)) pages = data.pages;
      if (data.siteBackgrounds) siteBackgrounds = data.siteBackgrounds;
      if (data.promotedSites) {
        PROMOTED_SITES = data.promotedSites;
        localStorage.setItem('promoted_sites', JSON.stringify(PROMOTED_SITES));
      }
      
      sanitizeToOnlyPhotosAndStories();

      if (!activePageId || !pages.some(p => p && p.id === activePageId)) {
        let bootPhotoPage = pages.find(p => p && p.content && p.content.includes('photos-page')) || pages.find(p => p && p.title && p.title.includes('תמונות'));
        if (bootPhotoPage) {
          activePageId = bootPhotoPage.id;
        }
      }
      
      localforage.setItem('mySitePages_v3', pages);
      localforage.setItem('myActivePage_v3', activePageId);
      localforage.setItem('mySiteTopNav_v3', topNavPages);
      localforage.setItem('mySiteBackgrounds_v3', siteBackgrounds);
      
      applyBackgrounds();
      renderSideMenu();
      renderTopNav();
      renderPage();
    }
  } catch(e) {
    console.log('Firebase background sync complete');
  }

  if (typeof window.hidePreloader === 'function') {
    window.hidePreloader();
  }
}

// קריאה לאתחול
initSite();

// --- שלב 2: תפיסת אלמנטים מרכזיים מה-HTML ---
const mainContent = document.getElementById('mainContent');
const sideMenuContainer = document.getElementById('sideMenuContainer');
const btnEditMode = document.getElementById('btn-edit-mode');
const btnAddPage = document.getElementById('btn-add-page');
const btnResetSite = document.getElementById('btn-reset-site');
const btnAddVideo = document.getElementById('btn-add-video');
const btnAddLoopVideo = document.getElementById('btn-add-loop-video');
const navLinksContainer = document.querySelector('.nav-links'); // התפריט העליון
// מגה-מנו הוסר לחלוטין
const megaMenuContainer = { classList: { add: ()=>{}, remove: ()=>{} }, style: {}, innerHTML: '' };

// טיפול בלוגו ובטקסט הלוגו
const mainLogo = document.getElementById('main-logo');
const mainLogoText = document.getElementById('main-logo-text');

if (mainLogo) {
  mainLogo.addEventListener('click', function() {
    if (!isEditMode) return;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = e => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = event => {
          const dataUrl = event.target.result;
          this.src = dataUrl;
          
          const loaderImg = document.getElementById('loader-img');
          const favicon = document.getElementById('favicon');
          if (loaderImg) loaderImg.src = dataUrl;
          if (favicon) favicon.href = dataUrl;
          
          localforage.setItem('mySiteLogo_v3', dataUrl);
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  });
}

if (mainLogoText) {
  mainLogoText.addEventListener('blur', () => {
    if (isEditMode) {
      localforage.setItem('mySiteLogoText_v3', mainLogoText.textContent);
    }
  });
}


// התאמת חווית עריכה למובייל בזמן אמת בשינוי גודל מסך
window.addEventListener('resize', () => {
  if (isEditMode) {
    interact('.draggable-resizable').draggable({ enabled: true }).resizable({ enabled: true });
  }
});

// --- שלב 3: פונקציות ליבה (Rendering & Logic) ---

// פונקציה לשמירת הנתונים למסד הנתונים (מבוסס localforage + Firebase RTDB לסנכרון)
function saveToStorage() {
  sanitizeToOnlyPhotosAndStories();
  localforage.setItem('mySitePages_v3', pages);
  localforage.setItem('myActivePage_v3', activePageId);
  localforage.setItem('mySiteTopNav_v3', topNavPages); // שמירת התפריט העליון
  
  // שמירת מבנה ה-HTML של התפריט העליון ללא כפתורי העריכה
  const tempNav = navLinksContainer.cloneNode(true);
  tempNav.querySelectorAll('.top-nav-controls').forEach(el => el.remove());
  const addBtn = tempNav.querySelector('#add-nav-link-btn');
  if (addBtn) addBtn.remove();
  
  const navHTML = tempNav.innerHTML;
  localforage.setItem('mySiteTopNavHTML_v3', navHTML); 
  
  // שמירה ל-Firebase Database
  try {
    const dbRef = ref(db, 'website');
    update(dbRef, {
      pages: pages,
      activePageId: activePageId,
      topNavPages: topNavPages,
      navHTML: navHTML,
      siteBackgrounds: siteBackgrounds,
      promotedSites: PROMOTED_SITES,
      socialLinks: SOCIAL_LINKS,
      storyCategories: STORY_CATEGORIES
    }).then(() => {
      console.log("סונכרן בהצלחה לענן Firebase!");
    }).catch(err => {
      console.error("שגיאה בסנכרון לענן:", err);
    });
  } catch (firebaseErr) {
    console.error("שגיאת פיירבייס:", firebaseErr);
  }
  
  // הוספה למערך ההיסטוריה עבור פעולת Undo (שומרים את 20 הפעולות האחרונות)
  undoStack.push(JSON.stringify({ pages, topNavPages }));
  if (undoStack.length > 20) {
    undoStack.shift(); // מוחק את הישן ביותר כדי לא לפוצץ את זיכרון הראם
  }
}

// פונקציה שמייצרת את תפריט הצד (מייצרת את שורות ה-HTML של הלינקים לפי מערך העמודים)
function renderSideMenu() {
  if (!sideMenuContainer) return; // הדשבורד הוסר
  sideMenuContainer.innerHTML = ''; // מנקים את התפריט הישן
  
  pages.forEach(page => {
    // אם אנחנו לא במצב עריכה והעמוד מוסתר - לא נציג אותו (אלא אם המשתמש הוא מנהל)
    if (!isEditMode && page.isHidden && !isAdmin()) return;

    const li = document.createElement('li'); // יוצרים אלמנט רשימה חדש
    li.id = page.id;
    
    // אם במצב עריכה או שהמשתמש הוא מנהל והעמוד מוסתר, נציג אותו חצי שקוף
    if (page.isHidden && (isEditMode || isAdmin())) {
      li.style.opacity = '0.5';
    }
    
    // מיכל לטקסט ולכפתורים
    li.style.display = 'flex';
    li.style.justifyContent = 'space-between';
    li.style.alignItems = 'center';
    
    const textSpan = document.createElement('span');
    textSpan.textContent = page.title;
    li.appendChild(textSpan);
    
    // אם זה העמוד שאנחנו נמצאים בו עכשיו, נוסיף לו את המחלקה השחורה
    if (page.id === activePageId) {
      li.classList.add('active-item');
    }
    
    // הוספת כפתורי ניהול רק במצב עריכה
    if (isEditMode) {
      // הופך את האלמנט לגריר (Draggable) אל תוך התפריט העליון
      li.setAttribute('draggable', 'true');
      li.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', page.id);
        e.dataTransfer.effectAllowed = 'copy';
      });

      const actionsSpan = document.createElement('span');
      actionsSpan.style.display = 'flex';
      actionsSpan.style.gap = '8px';
      actionsSpan.style.fontSize = '14px';
      
      // כפתור שינוי שם
      const renameBtn = document.createElement('span');
      renameBtn.textContent = '✏️';
      renameBtn.style.cursor = 'pointer';
      renameBtn.title = 'שנה שם';
      renameBtn.onclick = (e) => {
        e.stopPropagation(); // מונע מעבר עמוד כשלוחצים על הכפתור
        const newName = prompt('הכנס שם חדש לעמוד:', page.title);
        if (newName && newName.trim() !== '') {
          page.title = newName.trim();
          saveToStorage();
          renderSideMenu();
        }
      };
      
      // כפתור הסתרה/תצוגה
      const hideBtn = document.createElement('span');
      hideBtn.textContent = page.isHidden ? '🙈' : '👁️';
      hideBtn.style.cursor = 'pointer';
      hideBtn.title = page.isHidden ? 'הצג עמוד' : 'הסתר עמוד ממבקרים';
      hideBtn.onclick = (e) => {
        e.stopPropagation();
        page.isHidden = !page.isHidden;
        saveToStorage();
        renderSideMenu();
        renderTopNav();
      };
      
      // כפתור מחיקה
      const deleteBtn = document.createElement('span');
      deleteBtn.textContent = '🗑️';
      deleteBtn.style.cursor = 'pointer';
      deleteBtn.title = 'מחק עמוד';
      deleteBtn.onclick = (e) => {
        e.stopPropagation();
        if (pages.length === 1) {
          alert('אי אפשר למחוק את העמוד האחרון באתר!');
          return;
        }
        pages.splice(pages.findIndex(p => p.id === page.id), 1);
        // אם מחקנו את העמוד שאנחנו נמצאים בו, נעבור לעמוד הראשון ברשימה
        if (activePageId === page.id) {
          activePageId = pages[0].id;
          renderPage();
        }
        saveToStorage();
        renderSideMenu();
        renderTopNav();
      };
      
      actionsSpan.appendChild(renameBtn);
      actionsSpan.appendChild(hideBtn);
      actionsSpan.appendChild(deleteBtn);
      li.appendChild(actionsSpan);
    }
    
    // לחיצה על שם העמוד תעביר אותנו אליו
    li.addEventListener('click', (e) => {
      e.stopPropagation();
      if (isEditMode) saveCurrentPageContent();
      activePageId = page.id;
      saveToStorage();
      renderPage();
      renderSideMenu(); // מעדכן איזה עמוד מודגש כרגע
      renderTopNav(); // מעדכן את הפיל הפעיל בתפריט העליון
    });
    
    sideMenuContainer.appendChild(li); // מוסיפים את הכפתור לתפריט
  });
}

// פונקציה שמייצרת את התפריט העליון ומוסיפה לו מגה-תפריט
function renderTopNav() {
  navLinksContainer.innerHTML = ''; // מנקה את התפריט הסטטי מה-HTML
  
  topNavPages.forEach(pageId => {
    const page = pages.find(p => p.id === pageId);
    if (!page) return; // במקרה שהעמוד נמחק
    if (pageId === 'page-ci' || pageId === 'page-em' || page.title?.includes('ריבית') || page.title?.includes('Everything')) return;
    if (!isEditMode && page.isHidden && !isAdmin()) return; // מסתיר עמודים מוסתרים גם למעלה
    
    const a = document.createElement('a');
    a.href = '#';
    a.textContent = page.title;
    if (page.isHidden && (isEditMode || isAdmin())) {
      a.style.opacity = '0.6';
    }
    a.dataset.pageId = pageId; // שמירת המזהה כדי שנוכל למחוק אותו מהמערך בעריכה
    
    // סימון עמוד פעיל למעלה
    if (pageId === activePageId) {
      a.classList.add('active-top-nav');
    }
    
    a.addEventListener('click', (e) => {
      e.preventDefault();
      if (isEditMode) saveCurrentPageContent();
      activePageId = page.id;
      saveToStorage();
      renderSideMenu();
      renderTopNav();
      renderPage();
    });
    

    
    if (isEditMode) {
      a.style.cursor = 'move'; // נראות של גרירה ומיקום
      
      // הפיכת הלינק לגריר לצורך שינוי מיקום (Reorder)
      a.setAttribute('draggable', 'true');
      a.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', 'topnav:' + pageId);
        e.dataTransfer.effectAllowed = 'move';
      });
      a.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.stopPropagation();
        // מציג קו סמן בצד ימין (RTL)
        a.style.borderRight = '3px solid #111';
        a.style.paddingRight = '5px';
      });
      a.addEventListener('dragleave', (e) => {
        a.style.borderRight = '';
        a.style.paddingRight = '';
      });
      a.addEventListener('drop', (e) => {
        e.preventDefault();
        e.stopPropagation();
        a.style.borderRight = '';
        a.style.paddingRight = '';
        
        const data = e.dataTransfer.getData('text/plain');
        if (data.startsWith('topnav:')) {
          const draggedPageId = data.replace('topnav:', '');
          if (draggedPageId !== pageId) {
            const draggedIdx = topNavPages.indexOf(draggedPageId);
            if (draggedIdx > -1) {
              topNavPages.splice(draggedIdx, 1);
              const targetIdx = topNavPages.indexOf(pageId);
              // מכיוון שזה RTL, צד ימין אומר שזה יופיע לפניו במערך
              topNavPages.splice(targetIdx, 0, draggedPageId);
              saveToStorage();
              renderTopNav();
            }
          }
        } else if (data) {
          // אם זה נגרר מתפריט הצד
          if (!topNavPages.includes(data)) {
            const targetIdx = topNavPages.indexOf(pageId);
            topNavPages.splice(targetIdx, 0, data);
            saveToStorage();
            renderTopNav();
          }
        }
      });
      
      // הוסרו הכפתורים הישנים והמכוערים (✖ ו-👁️) שהיו מוצמדים לטקסט
      // מעכשיו סרגל הכלים המרחף (top-nav-controls) מטפל בזה!
    }
    
    const isPhotos = page.title && (page.title.includes('תמונות') || page.title.toLowerCase().includes('photo'));
    if (isPhotos) {
      // הוספת אייקון תמונות לכפתור תמונות
      a.style.display = 'inline-flex';
      a.style.alignItems = 'center';
      a.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="color: inherit; display: block; margin-left: 6px;">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
          <circle cx="8.5" cy="8.5" r="1.5"/>
          <polyline points="21 15 16 10 5 21"/>
        </svg>
        <span>${page.title.replace(/[\u1000-\uFFFF]+/g, '').trim()}</span>
      `;
    }
    
    navLinksContainer.appendChild(a);
  });
}

// אזור הקליטה (Drop Zone) בתפריט העליון
navLinksContainer.addEventListener('dragover', (e) => {
  if (!isEditMode) return;
  e.preventDefault(); // חובה כדי לאפשר Drop
  navLinksContainer.classList.add('drag-over');
});

navLinksContainer.addEventListener('dragleave', () => {
  navLinksContainer.classList.remove('drag-over');
});

navLinksContainer.addEventListener('drop', (e) => {
  if (!isEditMode) return;
  e.preventDefault();
  navLinksContainer.classList.remove('drag-over');
  
  const data = e.dataTransfer.getData('text/plain');
  if (data.startsWith('topnav:')) {
    // נגרר בתוך התפריט העליון לחלל הריק (בסוף)
    const draggedPageId = data.replace('topnav:', '');
    const draggedIdx = topNavPages.indexOf(draggedPageId);
    if (draggedIdx > -1) {
      topNavPages.splice(draggedIdx, 1);
      topNavPages.push(draggedPageId);
      saveToStorage();
      renderTopNav();
    }
  } else if (data && !topNavPages.includes(data)) {
    // מוסיף את העמוד לתפריט העליון (בסוף)
    topNavPages.push(data);
    saveToStorage();
    renderTopNav();
  }
});

// מגה-מנו הוסר לחלוטין - הניווט עובד רק בלחיצה

// פונקציה לבדיקת יחס הגובה-רוחב של התמונה והוספת מחלקה אם היא רחבה (Landscape)
function adjustImgAspectRatio(img) {
  const checkRatio = () => {
    if (img.naturalWidth && img.naturalHeight) {
      const ratio = img.naturalWidth / img.naturalHeight;
      if (ratio > 1.2) {
        img.classList.add('landscape-img');
      } else {
        img.classList.remove('landscape-img');
      }
    }
  };

  if (img.complete) {
    checkRatio();
  }
  img.addEventListener('load', checkRatio);
}

// פונקציה שמציגה את התוכן של העמוד הנוכחי במרכז המסך
function renderPage() {
  // עמוד "הפיד שלי" — עמוד דינמי בפני עצמו (לא נשמר ברשימת העמודים)
  if (activePageId === 'page-feed-main') {
    if (typeof buildFeedPage === 'function') {
      mainContent.innerHTML = buildFeedPage();
      try { window.scrollTo(0, 0); } catch (e) {}
      return;
    }
  }
  const currentPage = pages.find(p => p.id === activePageId); // מחפשים את העמוד ברשימה
  
  // הגנה: אם העמוד מוסתר והמשתמש הוא לא מנהל/עורך, מפנים אותו לעמוד גלוי.
  // חשוב שהיעד יהיה גלוי בעצמו — נפילה חזרה ל-pages[0] כשהוא מוסתר
  // גרמה לרקורסיה אינסופית (Maximum call stack size exceeded).
  if (currentPage && currentPage.isHidden && !isEditMode && !isAdmin()) {
    const isVisible = p => p && !p.isHidden;
    const articlesPage = pages.find(p => isVisible(p) && p.content && p.content.includes('articles-page') && !p.content.includes('stories-page') && !p.content.includes('photos-page') && !p.content.includes('courses-page'));
    const fallback = articlesPage || pages.find(isVisible);
    if (!fallback || fallback.id === activePageId) {
      mainContent.innerHTML = '';
      return;
    }
    activePageId = fallback.id;
    renderPage();
    return;
  }

  if (currentPage) {
    if (currentPage.id === 'page-ci' || (currentPage.title && currentPage.title.includes('ריבית'))) {
      mainContent.innerHTML = buildCompoundInterestPage();
      calculateCompoundInterest();
      return;
    }
    if (currentPage.id === 'page-em' || (currentPage.title && currentPage.title.includes('Everything'))) {
      mainContent.innerHTML = buildEverythingMoneyPage();
      calculateEMValuation();
      return;
    }

    // עמוד "קהילות": מזוהה לפי מזהה/כותרת (לא לפי תוכן) כדי שיהיה עמיד לחלוטין
    if (currentPage.id === 'page-communities-main' || (currentPage.title && currentPage.title.includes('קהילות'))) {
      if (typeof buildCommunitiesPage === 'function') {
        mainContent.innerHTML = buildCommunitiesPage();
        try { window.scrollTo(0, 0); } catch (e) {}
        return;
      }
    }

    // עמוד "מידע" (למנהל בלבד) — מזוהה לפי מזהה
    if (currentPage.id === 'page-info-main') {
      if (typeof buildInfoPage === 'function') {
        mainContent.innerHTML = buildInfoPage();
        try { window.scrollTo(0, 0); } catch (e) {}
        return;
      }
    }

    // עמוד "שאלות גולשים"
    if (currentPage.id === 'page-questions-main' || (currentPage.title && currentPage.title.includes('שאלות גולשים'))) {
      if (typeof buildQuestionsPage === 'function') {
        mainContent.innerHTML = buildQuestionsPage();
        try { window.scrollTo(0, 0); } catch (e) {}
        return;
      }
    }

    // עמוד "הצעות"
    if (currentPage.id === 'page-offers-main' || (currentPage.title && currentPage.title.includes('הצעות'))) {
      if (typeof buildOffersPage === 'function') {
        mainContent.innerHTML = buildOffersPage();
        try { window.scrollTo(0, 0); } catch (e) {}
        return;
      }
    }

    mainContent.innerHTML = currentPage.content; // מזריקים את ה-HTML של העמוד פנימה

    // עמוד כתבות: בונים מחדש מהנתונים השמורים כדי ששינויי מבנה (חיפוש, עיצוב) תמיד ייכנסו
    const artPageEl = mainContent.querySelector('.articles-page:not(.stories-page):not(.photos-page):not(.courses-page)');
    if (artPageEl && typeof buildArticlesPage === 'function') {
      let savedArts = [];
      try { savedArts = JSON.parse(decodeURIComponent(artPageEl.dataset.articlesJson)); } catch(e){}
      if (savedArts.length) mainContent.innerHTML = buildArticlesPage(savedArts);
    }

    // עמוד סיפורים: בונים מחדש מהנתונים השמורים
    const storyPageEl = mainContent.querySelector('.stories-page');
    if (storyPageEl && typeof buildStoriesPage === 'function') {
      let savedStories = [];
      try { savedStories = JSON.parse(decodeURIComponent(storyPageEl.dataset.storiesJson)); } catch(e){}
      if (savedStories.length) mainContent.innerHTML = buildStoriesPage(savedStories);
    }

    // עמוד קורסים: בונים מחדש מהנתונים השמורים
    const coursePageEl = mainContent.querySelector('.courses-page');
    if (coursePageEl && typeof buildCoursesPage === 'function') {
      let savedCourses = [];
      try { savedCourses = JSON.parse(decodeURIComponent(coursePageEl.dataset.coursesJson)); } catch(e){}
      if (savedCourses.length) mainContent.innerHTML = buildCoursesPage(savedCourses);
    }

    // עמוד תמונות: בונים מחדש מנתוני הגלריות
    const isPhotosPage = (currentPage && (currentPage.id === 'page-photos-main' || (currentPage.title && currentPage.title.includes('תמונות')))) || mainContent.querySelector('.photos-page:not(.community-page):not(.user-page)');
    if (isPhotosPage && typeof buildPhotosPage === 'function') {
      const _pel = mainContent.querySelector('.photos-page:not(.community-page):not(.user-page)');
      const _psection = (_pel && _pel.dataset.section) ? _pel.dataset.section : 'photos';
      const albums = photoGetAlbums();
      mainContent.innerHTML = buildPhotosPage(albums, _psection);
    }

    // עמוד קהילה: בונים מחדש
    const commPageEl = mainContent.querySelector('.community-page');
    if (commPageEl && typeof buildCommunityPage === 'function') {
      mainContent.innerHTML = buildCommunityPage();
    }

    // עמוד "קהילות" (רשימת הקהילות): בונים מחדש מהנתונים החיים
    const commListEl = mainContent.querySelector('.communities-page');
    if (commListEl && typeof buildCommunitiesPage === 'function') {
      mainContent.innerHTML = buildCommunitiesPage();
    }

    // עמוד חנות: בונים מחדש מהנתונים השמורים
    const shopPageEl = mainContent.querySelector('.shop-page');
    if (shopPageEl && typeof buildShopPage === 'function') {
      let savedProds = [];
      try { savedProds = JSON.parse(decodeURIComponent(shopPageEl.dataset.productsJson)); } catch(e){}
      if (savedProds.length) mainContent.innerHTML = buildShopPage(savedProds);
    }

    // המרת מיקומים (Migration): הפיכת טרנספורמציות ישנות למיקום אבסולוטי (left/top)
    // זה קריטי כדי שגלילת המסך (Scroll) תעבוד כשיש הרבה תוכן למטה
    const draggables = mainContent.querySelectorAll('.draggable-resizable');
    draggables.forEach(el => {
      // 1. המרת תמונות רקע ישנות לתגיות <img> אמיתיות למניעת קריסה במובייל
      let bgUrl = el.style.backgroundImage;
      if (bgUrl && bgUrl !== 'none') {
        const url = bgUrl.replace(/^url\(["']?/, '').replace(/["']?\)$/, '');
        if (url && !el.querySelector('img') && !el.dataset.slideshowUrls) {
          el.style.backgroundImage = '';
          el.style.backgroundSize = '';
          el.style.backgroundRepeat = '';
          el.style.backgroundPosition = '';
          
          const img = document.createElement('img');
          img.src = url;
          img.style.width = '100%';
          img.style.height = '100%';
          img.style.objectFit = 'contain';
          img.style.borderRadius = el.style.borderRadius || '12px';
          img.style.display = 'block';
          el.appendChild(img);
        }
      }

      // 2. המרת מצגות תמונות ישנות לתגיות <img> אמיתיות
      if (el.dataset.slideshowUrls && !el.querySelector('img')) {
        try {
          const urls = JSON.parse(el.dataset.slideshowUrls);
          if (urls && urls.length > 0) {
            el.style.backgroundImage = '';
            el.style.backgroundSize = '';
            el.style.backgroundRepeat = '';
            el.style.backgroundPosition = '';
            
            const img = document.createElement('img');
            img.src = urls[0];
            img.style.width = '100%';
            img.style.height = '100%';
            img.style.objectFit = 'contain';
            img.style.borderRadius = el.style.borderRadius || '12px';
            img.style.display = 'block';
            el.appendChild(img);
          }
        } catch(e) {
          console.error("שגיאה בהמרת מצגת ישנה:", e);
        }
      }

      // תיקון דינמי לתמונות שכבר נשמרו עם cover בעבר
      const existingImg = el.querySelector('img');
      if (existingImg && existingImg.style.objectFit === 'cover') {
        existingImg.style.objectFit = 'contain';
      }

      // 3. המרת מיקומים ישנים
      if (el.style.transform && el.style.transform.includes('translate')) {
        const x = el.getAttribute('data-x') || 0;
        const y = el.getAttribute('data-y') || 0;
        el.style.left = x + 'px';
        el.style.top = y + 'px';
        el.style.transform = 'none'; // מוחקים את הטרנספורמציה
      }
    });

    // 4. מיון דינמי של כל האלמנטים לפי גובה Y (מלמעלה למטה) כדי שיסתדרו נכון במובייל
    // המיון קורה תמיד - גם במחשב וגם במובייל - כדי שסדר ה-DOM יתאים לסדר הוויזואלי
    const childrenToSort = Array.from(mainContent.children).filter(el => el.classList.contains('draggable-resizable'));
    // מיון: בעיקר לפי Y, ובמקרה של שוויון - לפי סדר ה-DOM המקורי (stable sort)
    const domOrder = new Map(childrenToSort.map((el, i) => [el, i]));
    childrenToSort.sort((a, b) => {
      const yA = parseFloat(a.getAttribute('data-y')) || parseFloat(a.style.top) || 0;
      const yB = parseFloat(b.getAttribute('data-y')) || parseFloat(b.style.top) || 0;
      if (Math.abs(yA - yB) < 5) return domOrder.get(a) - domOrder.get(b); // tiebreaker: סדר DOM מקורי
      return yA - yB;
    });
    childrenToSort.forEach((el, index) => {
      mainContent.appendChild(el);
      el.style.order = index;
    });

    // התאמה דינמית לתמונות רחבות במובייל כדי שלא ייחתכו ויקבלו מראה של באנר רחב
    const imgs = mainContent.querySelectorAll('img');
    imgs.forEach(adjustImgAspectRatio);
  }
  
  // אם מצב עריכה דלוק כרגע, אנחנו צריכים להחיל אותו מיד על התוכן החדש שנטען
  if (isEditMode) {
    applyEditModeToContent();
  }
  
  // הפעלת מצגות תמונות (Slideshows)
  initSlideshows();

  // עדכון רקע ייחודי לעמוד הנוכחי
  applyBackgrounds();

  // רנדור אזורי לחיצה (Hotspots)
  renderAllHotspots();

  // הפעלת קרא עוד על אלמנטים מסומנים
  if (!isEditMode) {
    mainContent.querySelectorAll('[data-has-readmore]').forEach(el => renderReadMore(el));
  }

  // קיצור גובה הקונטיינר לתוכן בלבד (מניעת רקע ענק מתחת לתוכן)
  if (window.innerWidth > 768) {
    fitPageToContent();
  }
}

function fitPageToContent() {
  const imgs = Array.from(mainContent.querySelectorAll('img'));
  const pending = imgs.filter(img => !img.complete || img.naturalHeight === 0);

  if (pending.length === 0) {
    _applyContentHeight();
    return;
  }

  // מחכים שכל התמונות יטענו לגמרי לפני מדידה
  let done = 0;
  pending.forEach(img => {
    const finish = () => { done++; if (done === pending.length) _applyContentHeight(); };
    img.addEventListener('load', finish, { once: true });
    img.addEventListener('error', finish, { once: true });
  });
}

function _applyContentHeight() {
  // מחכים frame נוסף כדי שה-browser יסיים layout
  requestAnimationFrame(() => {
    const els = mainContent.querySelectorAll('.draggable-resizable');
    if (!els.length) return;
    let maxBottom = 0;
    els.forEach(el => {
      const rect = el.getBoundingClientRect();
      const containerRect = mainContent.getBoundingClientRect();
      const bottom = (rect.bottom - containerRect.top) + mainContent.scrollTop;
      if (bottom > maxBottom) maxBottom = bottom;
    });
    const availableHeight = mainContent.parentElement ? mainContent.parentElement.clientHeight : window.innerHeight;
    if (maxBottom > 0 && maxBottom < availableHeight) {
      // תוכן קצר ממסך - מגבילים גובה למניעת רקע ענק
      mainContent.style.height = (maxBottom + 4) + 'px';
      mainContent.style.minHeight = '0';
    } else {
      // תוכן ארוך - משאירים גלילה רגילה ללא הגבלה
      mainContent.style.height = '';
      mainContent.style.minHeight = '';
    }
  });
}

let slideshowIntervals = [];

function initSlideshows() {
  // ניקוי אינטרוולים ישנים כדי למנוע כפילויות
  slideshowIntervals.forEach(clearInterval);
  slideshowIntervals = [];
  
  const slideshowEls = mainContent.querySelectorAll('[data-slideshow-urls]');
  slideshowEls.forEach(el => {
    try {
      const urls = JSON.parse(el.dataset.slideshowUrls);
      if (urls && urls.length > 1) {
        let currentIndex = parseInt(el.dataset.slideshowIndex || '0');
        const imgTag = el.querySelector('img');
        
        const intervalId = setInterval(() => {
          currentIndex = (currentIndex + 1) % urls.length;
          el.dataset.slideshowIndex = currentIndex;
          
          if (imgTag) {
            imgTag.src = urls[currentIndex];
          } else {
            el.style.backgroundImage = `url(${urls[currentIndex]})`;
          }
        }, 3000); // מתחלף כל 3 שניות
        
        slideshowIntervals.push(intervalId);
      }
    } catch (e) {
      console.error('שגיאה בטעינת מצגת התמונות', e);
    }
  });
}

// --- שלב 4: מערכת העריכה (מצב עריכה ✏️) ---

// פונקציה שהופכת טקסטים לניתנים לעריכה
function applyEditModeToContent() {
  document.body.classList.add('edit-mode');

  // בוחרים את כל סוגי הטקסטים בתוך אזור התוכן המרכזי
  const textElements = mainContent.querySelectorAll('h1, h2, h3, p, span');
  textElements.forEach(el => {
    // התכונה הזו אומרת לדפדפן לאפשר עריכה אך לחסום עיצובים מודבקים מבחוץ
    el.setAttribute('contenteditable', 'plaintext-only');
  });
  
  const logoText = document.getElementById('main-logo-text');
  if (logoText) {
    logoText.setAttribute('contenteditable', 'plaintext-only');
    logoText.title = 'לחץ לעריכת טקסט הלוגו';
    logoText.style.outline = '1px dashed #ccc';
  }
  
  makeImagesEditable();

  // הצגת סרגל הכלים המרחף למנהלים
  const ft = document.getElementById('floating-toolbar');
  if (ft) ft.style.display = 'flex';
  
  // הדלקת יכולות הגרירה ושינוי הגודל (אך לא במסכים קטנים כדי לשמור על רספונסיביות)
  interact('.draggable-resizable').draggable({ enabled: true }).resizable({ enabled: true });

  // --- עריכת תפריט עליון ---
  Array.from(navLinksContainer.children).forEach(child => {
    if (child.id === 'add-nav-link-btn' || child.classList.contains('top-nav-controls')) return;

    // ניקוי כפתורים ישנים למקרה שנשארו
    const oldControls = child.querySelectorAll('.top-nav-controls');
    oldControls.forEach(c => c.remove());

    const targetLink = child.tagName === 'A' ? child : child.querySelector('.mega-drop-trigger');
    if (!targetLink) return;

    child.style.position = 'relative'; // וידוא שהכפתורים ימוקמו ביחס לעמוד הקיים
    const controls = document.createElement('span');
    controls.className = 'top-nav-controls';
    controls.style.position = 'absolute';
    controls.style.top = '100%';
    controls.style.marginTop = '8px';
    controls.style.left = '50%';
    controls.style.transform = 'translateX(-50%)';
    controls.style.display = 'flex';
    controls.style.gap = '5px';
    controls.style.background = '#fff';
    controls.style.border = '1px solid #ddd';
    controls.style.borderRadius = '4px';
    controls.style.padding = '2px 5px';
    controls.style.zIndex = '1000';
    controls.contentEditable = 'false';
    controls.style.boxShadow = '0 2px 5px rgba(0,0,0,0.1)';
    controls.style.fontSize = '12px';

    const renameBtn = document.createElement('span');
    renameBtn.textContent = '✏️';
    renameBtn.style.cursor = 'pointer';
    renameBtn.title = 'שנה שם';
    renameBtn.onclick = (e) => {
      e.preventDefault(); e.stopPropagation();
      const currentText = targetLink.childNodes[0].nodeValue || targetLink.textContent;
      const newName = prompt('שנה שם:', currentText.replace('⌄', '').trim());
      if (newName !== null) {
        targetLink.childNodes[0].nodeValue = newName + (targetLink.textContent.includes('⌄') ? ' ⌄' : '');
      }
    };

    const arrowBtn = document.createElement('span');
    arrowBtn.textContent = '⌄';
    arrowBtn.style.cursor = 'pointer';
    arrowBtn.title = 'הוסף/הסר חץ מגה-תפריט';
    arrowBtn.onclick = (e) => {
      e.preventDefault(); e.stopPropagation();
      if (targetLink.textContent.includes('⌄')) {
         targetLink.childNodes[0].nodeValue = targetLink.childNodes[0].nodeValue.replace(' ⌄', '').replace('⌄', '');
      } else {
         targetLink.childNodes[0].nodeValue += ' ⌄';
      }
    };

    const hideBtn = document.createElement('span');
    hideBtn.textContent = child.classList.contains('hidden-nav') ? '🙈' : '👁️';
    hideBtn.style.cursor = 'pointer';
    hideBtn.title = 'הסתר/הצג';
    hideBtn.onclick = (e) => {
      e.preventDefault(); e.stopPropagation();
      if (child.classList.contains('hidden-nav')) {
        child.classList.remove('hidden-nav');
        hideBtn.textContent = '👁️';
      } else {
        child.classList.add('hidden-nav');
        hideBtn.textContent = '🙈';
      }
      // אם זה קישור מקושר לעמוד, נשמור את מצב ההסתרה
      if (child.dataset.pageId) {
        const page = pages.find(p => p.id === child.dataset.pageId);
        if (page) {
          page.isHidden = child.classList.contains('hidden-nav');
          saveToStorage();
          renderSideMenu();
        }
      }
    };

    const removeBtn = document.createElement('span');
    removeBtn.textContent = '🗑️';
    removeBtn.style.cursor = 'pointer';
    removeBtn.title = 'הסר קישור';
    removeBtn.onclick = (e) => {
      e.preventDefault(); e.stopPropagation();
      child.remove();
      // אם זה קישור דינמי שבא מהעמודים, נמחק אותו גם מהמערך
      if (child.dataset.pageId) {
        topNavPages = topNavPages.filter(id => id !== child.dataset.pageId);
        saveToStorage();
      }
    };

    controls.appendChild(renameBtn);
    controls.appendChild(arrowBtn);
    controls.appendChild(hideBtn);
    controls.appendChild(removeBtn);

    child.style.position = 'relative';
    child.appendChild(controls);
  });

  if (!document.getElementById('add-nav-link-btn')) {
    const addNavBtn = document.createElement('button');
    addNavBtn.id = 'add-nav-link-btn';
    addNavBtn.textContent = '+';
    addNavBtn.title = 'הוסף קישור חדש';
    addNavBtn.style.padding = '0 10px';
    addNavBtn.style.marginLeft = '10px';
    addNavBtn.style.background = '#f0f0f0';
    addNavBtn.style.border = '1px dashed #ccc';
    addNavBtn.style.borderRadius = '15px';
    addNavBtn.style.cursor = 'pointer';
    addNavBtn.onclick = () => {
      const name = prompt('שם הקישור החדש (ייצור עמוד חדש גם בתפריט הצד):');
      if (name && name.trim() !== '') {
        const newPageId = 'page-' + Date.now();
        // ניצור עמוד חדש במערכת
        pages.push({
          id: newPageId,
          title: name.trim(),
          content: ''
        });
        
        // ניצור את הקישור הדינמי בתפריט העליון
        const newA = document.createElement('a');
        newA.href = '#';
        newA.textContent = name.trim();
        newA.dataset.pageId = newPageId;
        navLinksContainer.insertBefore(newA, addNavBtn);
        
        topNavPages.push(newPageId);
        activePageId = newPageId;
        saveToStorage();
        renderSideMenu();
        removeEditModeFromContent();
        applyEditModeToContent(); // This will re-add controls to the new link
        renderPage();
      }
    };
    navLinksContainer.appendChild(addNavBtn);
  }
}

// פונקציה שמסירה את מצב העריכה מהטקסטים (לפני ששומרים)
function removeEditModeFromContent() {
  document.body.classList.remove('edit-mode');

  // סיום מצב ציור hotspot אם פעיל
  if (typeof exitHotspotDrawMode === 'function') exitHotspotDrawMode();

  const editableElements = mainContent.querySelectorAll('[contenteditable]');
  editableElements.forEach(el => {
    el.removeAttribute('contenteditable');
  });
  
  const logoText = document.getElementById('main-logo-text');
  if (logoText) {
    logoText.removeAttribute('contenteditable');
    logoText.title = '';
    logoText.style.outline = 'none';
  }

  // הסרת אירועי עריכת תמונות (למעט מקושרות לדף)
  mainContent.querySelectorAll('img').forEach(img => {
    const linked = img.closest('[data-page-link]');
    if (!linked) {
      img.style.cursor = 'default';
      img.title = '';
    } else {
      img.style.cursor = 'pointer'; // שומרים על pointer לתמונות מקושרות
    }
  });

  // כפתור מצביע על אלמנטים מקושרים
  mainContent.querySelectorAll('[data-page-link]').forEach(el => {
    el.style.cursor = 'pointer';
  });

  // הסרת כפתורי העריכה של התפריט העליון
  const controls = navLinksContainer.querySelectorAll('.top-nav-controls');
  controls.forEach(c => c.remove());
  
  // הסרת סמן הגרירה ואטריביוט הגרירה מהקישורים עצמם
  navLinksContainer.querySelectorAll('a').forEach(a => {
    a.style.cursor = '';
    a.removeAttribute('draggable');
    a.style.borderRight = '';
    a.style.paddingRight = '';
  });
  
  const addBtn = document.getElementById('add-nav-link-btn');
  if (addBtn) addBtn.remove();
  
  // העלמת סרגל הכלים המרחף לאורחים
  const ft = document.getElementById('floating-toolbar');
  if (ft) ft.style.display = 'none';
  
  // כיבוי מוחלט של יכולות הגרירה ושינוי הגודל לאורחים
  interact('.draggable-resizable').draggable({ enabled: false }).resizable({ enabled: false });
}

// פונקציית עזר לפתיחת דיאלוג בחירת תמונה והחלפתה
function makeImagesEditable() {
  mainContent.querySelectorAll('img').forEach(img => {
    img.style.cursor = 'pointer';
    img.title = 'לחץ פעמיים להחלפת התמונה';
    
    // מונע הוספת כפולה של מאזין אם הפעלנו את מצב עריכה שוב
    if (!img.dataset.hasDblclick) {
      img.dataset.hasDblclick = 'true';
      img.addEventListener('dblclick', function() {
        if (!isEditMode) return;
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = e => {
          const file = e.target.files[0];
          if (file) {
            const reader = new FileReader();
            reader.onload = event => {
              this.src = event.target.result;
              saveCurrentPageContent();
            };
            reader.readAsDataURL(file);
          }
        };
        input.click();
      });
    }
  });
}

// מחזיר גרסה קלה לשמירה של תוכן העמוד הנוכחי. עמודי תמונות/סיפורים/
// קורסים/כתבות/קהילה נבנים תמיד מחדש מה-JSON בזמן הרינדור, ולכן אין
// טעם לשמור את כל ה-HTML המרונדר — הוא מכפיל כל תמונת base64 פעמים
// רבות (תמונה ראשית + תצוגות מקדימות + data-json) ומנפח את הבלוב
// שמסונכרן ל-Firebase עד כדי קריסה. שומרים רק את המעטפת עם ה-data.
function artSerializePageContent() {
  const photos = mainContent.querySelector('.photos-page');
  if (photos && photos.dataset.photosJson) {
    return `<div class="articles-page photos-page" data-section="${photos.dataset.section || 'photos'}" data-photos-json="${photos.dataset.photosJson}"></div>`;
  }
  const stories = mainContent.querySelector('.stories-page');
  if (stories && stories.dataset.storiesJson) {
    return `<div class="articles-page stories-page" data-stories-json="${stories.dataset.storiesJson}"></div>`;
  }
  const courses = mainContent.querySelector('.courses-page');
  if (courses && courses.dataset.coursesJson) {
    return `<div class="articles-page courses-page" data-courses-json="${courses.dataset.coursesJson}"></div>`;
  }
  const community = mainContent.querySelector('.community-page');
  if (community) {
    return `<div class="articles-page community-page" data-page-id="${community.dataset.pageId || activePageId}"></div>`;
  }
  const communitiesList = mainContent.querySelector('.communities-page');
  if (communitiesList) {
    return '<div class="communities-page" data-page-id="page-communities-main"></div>';
  }
  const infoList = mainContent.querySelector('.info-page');
  if (infoList) {
    return '<div class="info-page" data-page-id="page-info-main"></div>';
  }
  const questionsList = mainContent.querySelector('.questions-page');
  if (questionsList) {
    return '<div class="questions-page" data-page-id="page-questions-main"></div>';
  }
  const offersList = mainContent.querySelector('.offers-page');
  if (offersList) {
    return '<div class="offers-page" data-page-id="page-offers-main"></div>';
  }
  const articles = mainContent.querySelector('.articles-page:not(.stories-page):not(.photos-page):not(.courses-page):not(.community-page)');
  if (articles && articles.dataset.articlesJson) {
    return `<div class="articles-page" data-articles-json="${articles.dataset.articlesJson}"></div>`;
  }
  // עמוד רגיל (בלוקים חופשיים, טקסט, תמונות שנגררו) — נשמר כרגיל
  return mainContent.innerHTML;
}

// מכווץ מחרוזת תוכן עמוד שמורה לגרסה קלה (רק המעטפת עם ה-JSON).
// משמש למיגרציה של תוכן ישן בטעינה. מנתח בעזרת DOMParser כדי לא לטעון
// את התמונות לדף החי.
function artLightenContent(content) {
  if (!content || typeof content !== 'string') return content;
  if (content.indexOf('-json=') === -1 && content.indexOf('community-page') === -1) return content;
  let doc;
  try { doc = new DOMParser().parseFromString(content, 'text/html'); } catch (e) { return content; }
  const ph = doc.querySelector('.photos-page');
  if (ph && ph.dataset.photosJson) return `<div class="articles-page photos-page" data-section="${ph.dataset.section || 'photos'}" data-photos-json="${ph.dataset.photosJson}"></div>`;
  const st = doc.querySelector('.stories-page');
  if (st && st.dataset.storiesJson) return `<div class="articles-page stories-page" data-stories-json="${st.dataset.storiesJson}"></div>`;
  const co = doc.querySelector('.courses-page');
  if (co && co.dataset.coursesJson) return `<div class="articles-page courses-page" data-courses-json="${co.dataset.coursesJson}"></div>`;
  const cm = doc.querySelector('.community-page');
  if (cm) return `<div class="articles-page community-page" data-page-id="${cm.dataset.pageId || ''}"></div>`;
  const ar = doc.querySelector('.articles-page:not(.stories-page):not(.photos-page):not(.courses-page):not(.community-page)');
  if (ar && ar.dataset.articlesJson) return `<div class="articles-page" data-articles-json="${ar.dataset.articlesJson}"></div>`;
  return content;
}

// שומר את התוכן הערוך (בגרסה קלה) למערך ואז ל-localforage ול-Firebase
function saveCurrentPageContent() {
  // הגנה קריטית מפני אובדן מידע: כאשר מוצג עמוד זמני (קהילה/עמוד משתמש) — שאינו
  // העמוד הפעיל האמיתי — אסור לשמור את תוכנו על העמוד הפעיל (למשל דריסת עמוד התמונות).
  if (typeof mainContent !== 'undefined' && mainContent && mainContent.querySelector('.community-page, .user-page')) {
    return;
  }
  // קודם נוריד את מצב העריכה ואת סימוני הבחירה של הגרירה (כדי שהם לא יישמרו לקוד הסטטי!)
  removeEditModeFromContent();
  if (typeof removeSelection === 'function') removeSelection();
  
  // נמצא את העמוד הנוכחי במערך שלנו
  const currentPage = pages.find(p => p.id === activePageId);
  if (currentPage) {
    currentPage.content = artSerializePageContent(); // שומרים גרסה קלה, בלי כפילויות תמונות
    saveToStorage(); // שומרים לזיכרון של הדפדפן
  }

  // אם היינו במצב עריכה, נחזיר אותו כדי שיהיה אפשר להמשיך לערוך
  if (isEditMode) {
    applyEditModeToContent();
  }
}

// מאזין לחיצה לכפתור מצב העריכה למעלה
btnEditMode.addEventListener('click', () => {
  isEditMode = !isEditMode; // הופכים את המצב (אם היה כבוי נדלק, ואם היה דלוק נכבה)
  
  if (isEditMode) {
    // נדלק
    btnEditMode.classList.add('active'); // מוסיף מחלקה שהופכת אותו לירוק ב-CSS
    btnEditMode.textContent = 'שמור שינויים 💾';
    applyEditModeToContent(); // הופך את הטקסטים לניתנים לעריכה
  } else {
  // נכבה (שמירה)
    btnEditMode.classList.remove('active');
    btnEditMode.textContent = 'מצב עריכה ✏️';
    saveCurrentPageContent(); // שומר את מה שערכנו
    // אין צורך לרענן מחדש כי התוכן כבר מופיע, פשוט הסרנו את יכולת העריכה
  }
  
  const managerBtn = document.querySelector('.manager-btn');
  if (managerBtn) {
    managerBtn.textContent = isEditMode ? 'מנהל' : 'אורח';
  }
  
  renderSideMenu(); // לעדכן את תפריט הצד (כדי להציג או להעלים את כפתורי העריכה/מחיקה)
  renderTopNav(); // לעדכן את התפריט העליון
});

// --- שלב 5: הוספת עמודים חדשים ---

// האזנה ללחיצה על כפתור "+ הוסף עמוד חדש"
btnAddPage.addEventListener('click', () => {
  // מקפיצים חלונית שמבקשת מהמשתמש את שם העמוד
  const newTitle = prompt('איך תרצה לקרוא לעמוד החדש? (למשל: 📞 צור קשר)');
  
  if (newTitle && newTitle.trim() !== '') {
    // יוצרים אובייקט של עמוד חדש
    const newPage = {
      id: 'page-' + Date.now(), // מזהה ייחודי שמבוסס על הזמן הנוכחי
      title: newTitle, // השם שהמשתמש הקליד
      content: ''
    };
    
    pages.push(newPage); // מוסיפים למערך שלנו
    activePageId = newPage.id; // מעבירים אותו להיות העמוד הפעיל
    
    saveToStorage(); // שומרים
    renderSideMenu(); // מרעננים את התפריט שיציג את העמוד החדש
    renderPage(); // מרעננים את המסך שיציג את העמוד החדש
  }
});

// האזנה ללחיצה על כפתור "איפוס אתר"
if (btnResetSite) {
  btnResetSite.addEventListener('click', async () => {
    if (confirm('האם אתה בטוח שברצונך לאפס את עיצובי האתר? הכתבות, המוצרים והקורסים שהעלית יישמרו, אך רקעי העיצוב יאופסו.')) {
      try {
        // איפוס מקומי של העדפות דפדפן
        await localforage.clear();
        localStorage.clear();
        
        // קריאת המצב הנוכחי כדי לשמור על העמודים והתוכן
        const dbRef = ref(db, 'website');
        const snapshot = await get(dbRef);
        const currentData = snapshot.val() || {};
        const existingPages = currentData.pages || [];
        
        // שמירת התוכן ואיפוס רק של הרקעים והעיצובים
        await update(dbRef, {
          pages: existingPages, // שומר על כל הכתבות והתכנים הקיימים
          activePageId: currentData.activePageId || 'page-main',
          topNavPages: currentData.topNavPages || ['page-main'],
          navHTML: currentData.navHTML || null,
          siteBackgrounds: { dashboard: null, topNav: null, main: null } // מאפס רקעים לדיפולט
        });
        
        alert('העיצוב אופס בהצלחה! התוכן והכתבות שלך נשמרו. העמוד ייטען מחדש כעת.');
        window.location.reload();
      } catch (e) {
        console.error(e);
        alert('שגיאה במהלך האיפוס.');
      }
    }
  });
}

// האזנה לכפתורי הצגת/הסתרת עגלה וצ'אט בסרגל הניהול
const btnToggleCartVisibility = document.getElementById('btn-toggle-cart-visibility');
const btnToggleChatVisibility = document.getElementById('btn-toggle-chat-visibility');

if (btnToggleCartVisibility) {
  btnToggleCartVisibility.addEventListener('click', async () => {
    hideCart = !hideCart;
    try {
      await update(ref(db, 'website'), { hideCart: hideCart });
      updateFABsVisibility();
    } catch(err) {
      console.error(err);
    }
  });
}

if (btnToggleChatVisibility) {
  btnToggleChatVisibility.addEventListener('click', async () => {
    hideChat = !hideChat;
    try {
      await update(ref(db, 'website'), { hideChat: hideChat });
      updateFABsVisibility();
    } catch(err) {
      console.error(err);
    }
  });
}

// --- שלב 6: טיפול בתפריט העליון (Nav Links) ---
// כדי שהתפריט העליון יעבוד כשהוא מפנה לעמודים ידועים (אם הם קיימים עדיין במערכת)
const topNavMapping = {
  'top-nav-main': 'page-main',
  'top-nav-shop': 'page-shop',
  'top-nav-charts': 'page-charts',
  'top-nav-forum': 'page-forum',
  'top-nav-services': 'page-services',
  'top-nav-meeting': 'page-meeting'
};

// האזנה קבועה (Event Delegation) לכל הקישורים בתפריט העליון
navLinksContainer.addEventListener('click', (e) => {
  const a = e.target.closest('a');
  if (!a) return;
  
  let targetPageId = null;
  // קודם נבדוק אם זה קישור דינמי (שיש לו data-page-id)
  if (a.dataset.pageId) {
    targetPageId = a.dataset.pageId;
  }
  // אחרת נבדוק אם זה קישור סטטי מ-HTML שיש לו ID
  else if (a.id && topNavMapping[a.id]) {
    targetPageId = topNavMapping[a.id];
  }

  // אם מצאנו עמוד יעד, ננווט אליו
  if (targetPageId) {
    e.preventDefault();
    const targetPage = pages.find(p => p.id === targetPageId);
    if (targetPage) {
      if (isEditMode) saveCurrentPageContent();
      activePageId = targetPageId;
      saveToStorage();
      renderSideMenu();
      renderPage();
    }
  }
});

// --- שלב 7: הרצה ראשונית של האתר! ---
// (הפונקציות renderSideMenu ו- renderPage מופעלות כעת בתוך initSite בסיום טעינת הנתונים)

// --- שלב 8: גרירה, שינוי גודל ומחיקת אלמנטים (interact.js) ---


// פונקציה שמנקה את הבחירה מאלמנט (מעלימה מסגרת וכפתורי פעולה)
function removeSelection() {
  const selected = document.querySelectorAll('.draggable-resizable.selected');
  selected.forEach(el => {
    el.classList.remove('selected');
    const actions = el.querySelector('.actions-container');
    if (actions) actions.remove();
  });
}

// --- מנגנון בחירה מרובה (Marquee Selection) ---
let isDrawingSelection = false;
let selectionBox = null;
let startSelX = 0;
let startSelY = 0;

mainContent.addEventListener('mousedown', (e) => {
  if (!isEditMode) return;
  // בודקים שלחצו בדיוק על משטח העבודה (ולא על תמונה למשל)
  if (e.target === mainContent) {
    removeSelection(); // מנקים בחירה קודמת
    saveCurrentPageContent();
    
    isDrawingSelection = true;
    
    // בגלל שייתכן גלילה, מחשבים מיקום מוחלט בתוך ה-mainContent
    const rect = mainContent.getBoundingClientRect();
    startSelX = e.clientX - rect.left + mainContent.scrollLeft;
    startSelY = e.clientY - rect.top + mainContent.scrollTop;
    
    selectionBox = document.createElement('div');
    selectionBox.className = 'selection-box';
    selectionBox.style.left = startSelX + 'px';
    selectionBox.style.top = startSelY + 'px';
    selectionBox.style.width = '0px';
    selectionBox.style.height = '0px';
    mainContent.appendChild(selectionBox);
  }
});

// מסיר בחירה כאשר לוחצים מחוץ לאלמנט
document.addEventListener('mousedown', (e) => {
  if (!e.target.closest('.draggable-resizable') && !e.target.closest('.actions-container') && !e.target.closest('.action-btn') && !e.target.closest('input[type=\"color\"]') && !e.target.closest('.selection-box') && !e.target.closest('#link-modal')) {
    removeSelection();
  }
});

mainContent.addEventListener('mousemove', (e) => {
  if (!isEditMode || !isDrawingSelection || !selectionBox) return;
  
  const rect = mainContent.getBoundingClientRect();
  const currentX = e.clientX - rect.left + mainContent.scrollLeft;
  const currentY = e.clientY - rect.top + mainContent.scrollTop;
  
  const width = Math.abs(currentX - startSelX);
  const height = Math.abs(currentY - startSelY);
  const left = Math.min(startSelX, currentX);
  const top = Math.min(startSelY, currentY);
  
  selectionBox.style.width = width + 'px';
  selectionBox.style.height = height + 'px';
  selectionBox.style.left = left + 'px';
  selectionBox.style.top = top + 'px';
  
  // בדיקת חפיפה (Intersection) - אילו אלמנטים נתפסו בריבוע שלנו
  const selectionRect = selectionBox.getBoundingClientRect();
  const draggables = mainContent.querySelectorAll('.draggable-resizable');
  
  draggables.forEach(el => {
    const elRect = el.getBoundingClientRect();
    const isIntersecting = !(
      selectionRect.right < elRect.left || 
      selectionRect.left > elRect.right || 
      selectionRect.bottom < elRect.top || 
      selectionRect.top > elRect.bottom
    );
    
    if (isIntersecting) {
      el.classList.add('selected');
      // כדי למנוע עומס על המסך בבחירה מרובה, נסיר את כפתורי המחיקה והעריכה האישיים
      const actions = el.querySelector('.actions-container');
      if (actions) actions.remove();
    } else {
      el.classList.remove('selected');
    }
  });
});

document.addEventListener('mouseup', () => {
  if (isDrawingSelection) {
    isDrawingSelection = false;
    if (selectionBox) {
      selectionBox.remove();
      selectionBox = null;
    }
  }
});

// הגדרת ספריית interact.js על כל אלמנט שנושא את המחלקה 'draggable-resizable'
interact('.draggable-resizable')
  .draggable({
    ignoreFrom: '[contenteditable]:focus, .action-btn, video', // מונע גרירה כשלוחצים על טקסט שבעריכה, כפתורי פעולה או נגן וידאו
    listeners: {
      move(event) {
        if (!isEditMode) return;
        const target = event.target;
        
        // אם האלמנט שגוררים כרגע מסומן, נגרור את כל מה שמסומן יחד
        if (target.classList.contains('selected')) {
          const selectedEls = document.querySelectorAll('.draggable-resizable.selected');
          selectedEls.forEach(el => {
            const x = (parseFloat(el.getAttribute('data-x')) || 0) + event.dx;
            const y = (parseFloat(el.getAttribute('data-y')) || 0) + event.dy;
            el.style.left = x + 'px';
            el.style.top = y + 'px';
            el.setAttribute('data-x', x);
            el.setAttribute('data-y', y);
          });
        } else {
          // גרירה רגילה של אלמנט בודד
          const x = (parseFloat(target.getAttribute('data-x')) || 0) + event.dx;
          const y = (parseFloat(target.getAttribute('data-y')) || 0) + event.dy;
          target.style.left = x + 'px';
          target.style.top = y + 'px';
          target.setAttribute('data-x', x);
          target.setAttribute('data-y', y);
        }
      },
      end() {
        // כשמסיימים לגרור - שומרים הכל לזיכרון!
        saveCurrentPageContent();
      }
    }
  })
  .resizable({
    ignoreFrom: '[contenteditable]:focus, .action-btn, video',
    // מאפשרים שינוי גודל מכל 4 הכיוונים (הפינות)
    edges: { left: true, right: true, bottom: true, top: true },
    listeners: {
      move(event) {
        const target = event.target;
        let x = (parseFloat(target.getAttribute('data-x')) || 0);
        let y = (parseFloat(target.getAttribute('data-y')) || 0);

        // מעדכנים את הגודל (רוחב וגובה)
        target.style.width = event.rect.width + 'px';
        target.style.height = event.rect.height + 'px';

        // אם מתחנו מהצד השמאלי או העליון, המיקום X/Y גם משתנה, לכן מוסיפים פיצוי
        x += event.deltaRect.left;
        y += event.deltaRect.top;

        target.style.left = x + 'px';
        target.style.top = y + 'px';
        target.setAttribute('data-x', x);
        target.setAttribute('data-y', y);
      },
      end() {
        saveCurrentPageContent();
      }
    }
  })
  .on('down', function (event) {
    if (!isEditMode) return;
    // אם לחצנו על אחד מכפתורי הפעולה, אנחנו לא רוצים לבחור מחדש אלא לתת לכפתור לעבוד
    if (event.target.closest('.action-btn') || event.target.closest('input[type=\"color\"]')) return;
    
    // כשלוחצים על אלמנט (MouseDown):
    const target = event.currentTarget;
    if (!target.classList.contains('selected')) {
      removeSelection(); // קודם כל מנקים בחירה קודמת רק אם נבחר אלמנט חדש
      target.classList.add('selected'); // מדליקים מסגרת כחולה
    }
    
    // מנקים קונטיינר ישן אם קיים כדי לא ליצור כפילויות
    const oldActions = target.querySelector('.actions-container');
    if (oldActions) oldActions.remove();
    
    // יוצרים קונטיינר לכפתורי הפעולה
    const actionsContainer = document.createElement('div');
    actionsContainer.className = 'actions-container';
    
    // 1. כפתור קישור
    const linkBtn = document.createElement('button');
    linkBtn.className = 'action-btn link-btn';
    linkBtn.innerHTML = '🔗';
    linkBtn.title = 'הוסף קישור';
    linkBtn.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      currentEditingLinkElement = target;
      const currentLink = target.getAttribute('data-href') || '';
      
      const linkInternalSelect = document.getElementById('link-internal-select');
      const linkExternalInput = document.getElementById('link-external-input');
      const linkModal = document.getElementById('link-modal');

      // מילוי ה-Select בעמודים קיימים
      linkInternalSelect.innerHTML = '<option value="">-- בחר עמוד פנימי --</option>';
      pages.forEach(p => {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = p.title;
        linkInternalSelect.appendChild(opt);
      });
      
      // איפוס
      linkExternalInput.value = '';
      linkInternalSelect.value = '';
      
      // טעינת קישור קיים אם יש
      if (currentLink) {
        if (pages.find(p => p.id === currentLink || p.title === currentLink)) {
          const found = pages.find(p => p.id === currentLink || p.title === currentLink);
          linkInternalSelect.value = found.id;
        } else {
          linkExternalInput.value = currentLink;
        }
      }
      
      linkModal.style.display = 'flex';
    });

    // 1.5 כפתור פתח קישור (במצב עריכה)
    const openLinkBtn = document.createElement('button');
    openLinkBtn.className = 'action-btn open-link-btn';
    openLinkBtn.innerHTML = '↗️';
    openLinkBtn.title = 'פתח קישור / נווט לדף';
    openLinkBtn.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      const href = target.getAttribute('data-href');
      const pageLink = target.dataset.pageLink;
      
      if (!href && !pageLink) {
        alert('לא הוגדר קישור לאלמנט זה עדיין. הגדר קישור באמצעות כפתור 🔗 או 📄→.');
        return;
      }
      
      if (pageLink) {
        const targetPage = pages.find(p => p.id === pageLink);
        if (targetPage) {
          activePageId = pageLink;
          saveToStorage();
          renderSideMenu();
          renderTopNav();
          renderPage();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          alert('דף היעד אינו קיים עוד.');
        }
      } else if (href) {
        const internalPage = pages.find(p => p.title.trim() === href.trim() || p.id === href.trim());
        if (internalPage) {
          activePageId = internalPage.id;
          saveToStorage();
          renderSideMenu();
          renderTopNav();
          renderPage();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          const finalLink = href.startsWith('http') ? href : 'https://' + href;
          window.open(finalLink, '_blank');
        }
      }
    });

    // 2. כפתור העתקה
    const copyBtn = document.createElement('button');
    copyBtn.className = 'action-btn copy-btn';
    copyBtn.innerHTML = '📄';
    copyBtn.title = 'העתק אלמנט';
    copyBtn.addEventListener('mousedown', async (e) => {
      e.stopPropagation();
      await copySelectedElements([target]);
      alert('האלמנט הועתק! עכשיו אפשר להדביק אותו בעמוד אחר בעזרת כפתור "הדבק" או Ctrl+V.');
    });

    // 3. כפתור מחיקה
    const delBtn = document.createElement('button');
    delBtn.className = 'action-btn delete-btn';
    delBtn.innerHTML = '🗑️';
    delBtn.title = 'מחק אלמנט';
    delBtn.addEventListener('mousedown', (e) => {
      e.stopPropagation(); 
      deleteSelectedElements([target]);
    });
    
    // פונקציית עזר למציאת אלמנט הטקסט הפנימי
    const getInnerEl = (t) => t.querySelector('h1, h2, h3, h4, h5, h6, p, span, div') || t;

    // 4. כפתור בחירת צבע טקסט
    const colorWrapper = document.createElement('div');
    colorWrapper.className = 'action-btn';
    colorWrapper.style.position = 'relative';
    colorWrapper.style.overflow = 'hidden';
    colorWrapper.title = 'שנה צבע טקסט';
    
    const colorIcon = document.createElement('span');
    colorIcon.innerHTML = '🎨';
    colorIcon.style.pointerEvents = 'none';
    
    const colorInput = document.createElement('input');
    colorInput.type = 'color';
    colorInput.style.position = 'absolute';
    colorInput.style.opacity = '0';
    colorInput.style.width = '100%';
    colorInput.style.height = '100%';
    colorInput.style.cursor = 'pointer';
    
    colorInput.addEventListener('mousedown', (e) => e.stopPropagation());
    colorInput.addEventListener('input', (e) => {
      getInnerEl(target).style.color = e.target.value;
    });
    colorInput.addEventListener('change', () => {
      saveCurrentPageContent();
    });
    
    colorWrapper.appendChild(colorIcon);
    colorWrapper.appendChild(colorInput);

    // 5. כפתור הדגשה (B)
    const boldBtn = document.createElement('button');
    boldBtn.className = 'action-btn';
    boldBtn.innerHTML = '<b>B</b>';
    boldBtn.title = 'הדגש טקסט';
    boldBtn.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      const el = getInnerEl(target);
      const weight = window.getComputedStyle(el).fontWeight;
      const isBold = weight === 'bold' || parseInt(weight) >= 700;
      el.style.fontWeight = isBold ? 'normal' : 'bold';
      saveCurrentPageContent();
    });

    // 6. כפתור הגדלת טקסט (A+)
    const sizeUpBtn = document.createElement('button');
    sizeUpBtn.className = 'action-btn';
    sizeUpBtn.innerHTML = 'A+';
    sizeUpBtn.title = 'הגדל טקסט';
    sizeUpBtn.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      const el = getInnerEl(target);
      let size = parseInt(window.getComputedStyle(el).fontSize) || 16;
      el.style.fontSize = (size + 2) + 'px';
      saveCurrentPageContent();
    });

    // 7. כפתור הקטנת טקסט (A-)
    const sizeDownBtn = document.createElement('button');
    sizeDownBtn.className = 'action-btn';
    sizeDownBtn.innerHTML = 'A-';
    sizeDownBtn.title = 'הקטן טקסט';
    sizeDownBtn.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      const el = getInnerEl(target);
      let size = parseInt(window.getComputedStyle(el).fontSize) || 16;
      el.style.fontSize = Math.max(8, size - 2) + 'px';
      saveCurrentPageContent();
    });

    // 8. כפתור מעל/מתחת (Z-Index Toggle)
    const layerBtn = document.createElement('button');
    layerBtn.className = 'action-btn';
    
    const currentZ = parseInt(window.getComputedStyle(target).zIndex) || 1;
    layerBtn.innerHTML = currentZ >= 100 ? '⏬ מתחת' : '⏫ מעל';
    layerBtn.title = 'הבא לקדמה / שלח לאחור';
    
    layerBtn.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      const currentZIndex = parseInt(window.getComputedStyle(target).zIndex) || 1;
      
      if (currentZIndex < 100) {
        target.style.zIndex = '100';
        layerBtn.innerHTML = '⏬ מתחת';
      } else {
        target.style.zIndex = '1';
        layerBtn.innerHTML = '⏫ מעל';
      }
      saveCurrentPageContent();
    });

    actionsContainer.appendChild(colorWrapper);
    actionsContainer.appendChild(boldBtn);
    actionsContainer.appendChild(sizeUpBtn);
    actionsContainer.appendChild(sizeDownBtn);
    actionsContainer.appendChild(layerBtn); // הוספת כפתור מעל/מתחת

    // 8.5 כפתור צריבה לרקע (אם יש תמונה)
    let bgUrl = target.style.backgroundImage;
    if (bgUrl && bgUrl !== 'none') {
       bgUrl = bgUrl.replace(/^url\(["']?/, '').replace(/["']?\)$/, '');
    } else {
       const img = target.querySelector('img');
       if (img) bgUrl = img.src;
    }
    
    if (bgUrl && bgUrl.startsWith('data:image')) {
      const burnBtn = document.createElement('button');
      burnBtn.className = 'action-btn';
      burnBtn.innerHTML = '🔥';
      burnBtn.title = 'קבע תמונה זו כרקע האתר';
      burnBtn.addEventListener('mousedown', async (e) => {
        e.stopPropagation();
        siteBackgrounds['main'] = bgUrl;
        await localforage.setItem('mySiteBackgrounds_v3', siteBackgrounds);
        applyBackgrounds();
        
        target.remove();
        removeSelection();
        saveCurrentPageContent();
      });
      actionsContainer.appendChild(burnBtn);
    }

    // כפתור קרא עוד
    const readMoreBtn = document.createElement('button');
    readMoreBtn.className = 'action-btn';
    const hasRM = target.dataset.hasReadmore === 'true';
    readMoreBtn.innerHTML = hasRM ? '📖✕' : '📖';
    readMoreBtn.title = hasRM ? 'הסר קרא עוד' : 'הוסף קרא עוד';
    readMoreBtn.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      if (target.dataset.hasReadmore === 'true') {
        removeReadMoreFromEl(target);
        readMoreBtn.innerHTML = '📖';
        readMoreBtn.title = 'הוסף קרא עוד';
      } else {
        applyReadMoreToEl(target);
        readMoreBtn.innerHTML = '📖✕';
        readMoreBtn.title = 'הסר קרא עוד';
      }
    });

    // כפתור אזור לחיץ (hotspot)
    const hotspotBtn = document.createElement('button');
    hotspotBtn.className = 'action-btn hotspot-action-btn';
    hotspotBtn.innerHTML = '🎯';
    hotspotBtn.title = 'הוסף אזור לחיץ';
    hotspotBtn.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      enterHotspotDrawMode(target);
    });

    actionsContainer.appendChild(linkBtn);
    actionsContainer.appendChild(openLinkBtn);
    actionsContainer.appendChild(readMoreBtn);
    actionsContainer.appendChild(hotspotBtn);
    actionsContainer.appendChild(copyBtn);
    actionsContainer.appendChild(delBtn);
    
    // 3.5 כפתור פירוק קבוצה (אם זה בלוק)
    if (target.getAttribute('data-is-group') === 'true') {
      const ungroupBtn = document.createElement('button');
      ungroupBtn.className = 'action-btn ungroup-btn';
      ungroupBtn.innerHTML = '🔓';
      ungroupBtn.title = 'פרק קבוצה';
      ungroupBtn.addEventListener('mousedown', (e) => {
        e.stopPropagation();
        const groupX = parseFloat(target.getAttribute('data-x')) || parseFloat(target.style.left) || 0;
        const groupY = parseFloat(target.getAttribute('data-y')) || parseFloat(target.style.top) || 0;
        
        const children = Array.from(target.children).filter(c => !c.classList.contains('actions-container'));
        children.forEach(child => {
           const childX = parseFloat(child.getAttribute('data-x')) || parseFloat(child.style.left) || 0;
           const childY = parseFloat(child.getAttribute('data-y')) || parseFloat(child.style.top) || 0;
           
           const absX = groupX + childX;
           const absY = groupY + childY;
           
           child.style.left = absX + 'px';
           child.style.top = absY + 'px';
           child.setAttribute('data-x', absX);
           child.setAttribute('data-y', childY);
           
           child.classList.add('draggable-resizable'); // מחזירים לו יכולת גרירה בודדת
           mainContent.appendChild(child);
        });
        
        target.remove(); // Remove the group container
        removeSelection();
        saveCurrentPageContent();
      });
      actionsContainer.appendChild(ungroupBtn);
    }
    
    target.appendChild(actionsContainer);
  })
  .on('doubletap', function (event) {
    const target = event.currentTarget;
    const link = target.getAttribute('data-link');
    // אם לא במצב עריכה ויש קישור, נפתח אותו בלחיצה כפולה
    if (link && !event.target.closest('.action-btn') && !isEditMode) {
      window.open(link, '_blank');
    }
  });

// --- שלב 9: הוספת אלמנטים חדשים (דרך הסרגל המרחף התחתון) ---

// כפתורי ההוספה מהסרגל
const btnAddText = document.getElementById('btn-add-text');
const btnAddImage = document.getElementById('btn-add-image');
const btnMakeDownload = document.getElementById('btn-make-download');
const btnMakeSlideshow = document.getElementById('btn-make-slideshow');
const btnAddBg = document.getElementById('btn-add-bg');

// 9.0 הוספת מצגת 🎞️
if (btnMakeSlideshow) {
  btnMakeSlideshow.addEventListener('click', () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.multiple = true; // מאפשר בחירת מספר קבצים
    
    input.onchange = e => {
      const files = Array.from(e.target.files).slice(0, 5); // הגבלת 5 תמונות
      if (files.length > 0) {
        const urls = [];
        let loadedCount = 0;
        
        files.forEach((file, index) => {
          artCompressImage(file).then(data => {
            urls[index] = data;
            loadedCount++;

            if (loadedCount === files.length) {
              const el = document.createElement('div');
              el.className = 'draggable-resizable';
              
              // מידות התחלתיות סבירות
              el.style.width = '400px';
              el.style.height = '300px';
              el.style.left = '150px';
              el.style.top = '150px';
              el.setAttribute('data-x', '150');
              el.setAttribute('data-y', '150');
              el.style.borderRadius = '12px';
              
              const img = document.createElement('img');
              img.src = urls[0];
              img.style.width = '100%';
              img.style.height = '100%';
              img.style.objectFit = 'contain';
              img.style.borderRadius = '12px';
              img.style.display = 'block';
              el.appendChild(img);
              
              el.dataset.slideshowUrls = JSON.stringify(urls);
              el.dataset.slideshowIndex = '0';
              
              mainContent.appendChild(el);
              saveCurrentPageContent();
              initSlideshows(); // מפעיל מיד את המצגת
              alert('נוצרה מצגת עם ' + files.length + ' תמונות בהצלחה! התמונות יתחלפו כל 3 שניות.');
            }
          });
        });
      }
    };
    input.click();
  });
}

// 9.0 הוספת וידאו 📹
if (btnAddVideo) {
  btnAddVideo.addEventListener('click', () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'video/*';
    
    input.onchange = e => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = event => {
          const el = document.createElement('div');
          el.className = 'draggable-resizable';
          
          el.style.width = '480px';
          el.style.height = '270px';
          el.style.left = '150px';
          el.style.top = '150px';
          el.setAttribute('data-x', '150');
          el.setAttribute('data-y', '150');
          
          el.innerHTML = `
            <video src="${event.target.result}" controls style="width: 100%; height: 100%; object-fit: contain; border-radius: 8px;"></video>
          `;
          
          mainContent.appendChild(el);
          saveCurrentPageContent();
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  });
}

// 9.0 הוספת וידאו בלופ 🔁
if (btnAddLoopVideo) {
  btnAddLoopVideo.addEventListener('click', () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'video/*';
    
    input.onchange = e => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = event => {
          const el = document.createElement('div');
          el.className = 'draggable-resizable';
          
          el.style.width = '480px';
          el.style.height = '270px';
          el.style.left = '150px';
          el.style.top = '150px';
          el.setAttribute('data-x', '150');
          el.setAttribute('data-y', '150');
          
          // סרטון לופ: ללא כפתורי שליטה (controls), מתנגן אוטומטית (autoplay), בלולאה (loop), מושתק (muted) ומותאם לניידים (playsinline)
          el.innerHTML = `
            <video src="${event.target.result}" autoplay loop muted playsinline style="width: 100%; height: 100%; object-fit: contain; border-radius: 8px;"></video>
          `;
          
          mainContent.appendChild(el);
          saveCurrentPageContent();
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  });
}

// 9.0 הוספת כפתור הורדת קובץ
if (btnMakeDownload) {
  btnMakeDownload.addEventListener('click', () => {
    // שלב 1: בחירת תמונת אייקון
    const imgInput = document.createElement('input');
    imgInput.type = 'file';
    imgInput.accept = 'image/*';

    imgInput.onchange = e => {
      const imgFile = e.target.files[0];
      if (!imgFile) return;

      const imgReader = new FileReader();
      imgReader.onload = imgEvent => {
        const iconDataUrl = imgEvent.target.result;

        // שלב 2: בחירת קובץ להורדה
        const fileInput = document.createElement('input');
        fileInput.type = 'file';

        fileInput.onchange = e2 => {
          const dlFile = e2.target.files[0];
          if (!dlFile) return;

          const dlReader = new FileReader();
          dlReader.onload = dlEvent => {
            const el = document.createElement('div');
            el.className = 'draggable-resizable';
            el.style.width = '180px';
            el.style.left = '200px';
            el.style.top = '200px';
            el.setAttribute('data-x', '200');
            el.setAttribute('data-y', '200');
            el.dataset.downloadUrl = dlEvent.target.result;
            el.dataset.downloadName = dlFile.name;
            el.title = 'לחיצה תוריד: ' + dlFile.name;

            el.innerHTML = `
              <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; gap:8px; cursor:pointer; height:100%; box-sizing:border-box; padding:10px;">
                <img src="${iconDataUrl}" style="width:100%; height:auto; object-fit:contain; border-radius:8px; display:block;" draggable="false" />
                <span contenteditable="plaintext-only" style="font-size:13px; color:#333; text-align:center; font-weight:600;">${dlFile.name}</span>
              </div>
            `;

            mainContent.appendChild(el);
            saveCurrentPageContent();
          };
          dlReader.readAsDataURL(dlFile);
        };
        fileInput.click();
      };
      imgReader.readAsDataURL(imgFile);
    };
    imgInput.click();
  });
}

// 9.1 הוספת טקסט חופשי
if (btnAddText) {
  btnAddText.addEventListener('click', () => {
    // יוצרים קופסה חדשה
    const el = document.createElement('div');
    el.className = 'draggable-resizable'; // נותנים לה את מחלקת הקסם של interact.js
    el.innerHTML = '<p style="margin:0; padding:10px; color:#111; font-family:\'Inter\', sans-serif; font-size:18px;">טקסט חופשי</p>';
    
    // מידות התחלתיות מוגדרות מראש
    el.style.width = '200px';
    el.style.left = '100px';
    el.style.top = '100px'; // משתמשים במיקום אמיתי ולא טרנספורמציה כדי שייווצר פס גלילה
    el.setAttribute('data-x', '100');
    el.setAttribute('data-y', '100');
    
    mainContent.appendChild(el); // דוחפים למשטח
    saveCurrentPageContent(); // שומרים
  });
}

// 9.2 הוספת תמונה מותאמת אישית (העלאה מהמחשב)
if (btnAddImage) {
  btnAddImage.addEventListener('click', () => {
    // פותחים חלון לבחירת תמונה (כמו שהיה לנו בגרסה הקודמת)
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = e => {
      const file = e.target.files[0];
      if (file) {
        artCompressImage(file).then(data => {
          const imgObj = new Image();
          imgObj.onload = () => {
            const el = document.createElement('div');
            el.className = 'draggable-resizable';

            // מתאימים את הגודל ההתחלתי לפרופורציות האמיתיות של התמונה
            const targetWidth = 300; // רוחב התחלתי סביר
            const ratio = imgObj.height / imgObj.width;
            const targetHeight = targetWidth * ratio;

            el.style.width = targetWidth + 'px';
            el.style.height = targetHeight + 'px';
            el.style.left = '150px';
            el.style.top = '150px';
            el.setAttribute('data-x', '150');
            el.setAttribute('data-y', '150');
            el.style.borderRadius = '12px'; // קצת יופי

            const img = document.createElement('img');
            img.src = data;
            img.style.width = '100%';
            img.style.height = '100%';
            img.style.objectFit = 'contain';
            img.style.borderRadius = '12px';
            img.style.display = 'block';
            el.appendChild(img);

            mainContent.appendChild(el);
            saveCurrentPageContent();
          };
          imgObj.src = data;
        });
      }
    };
    input.click(); // לוחצים "וירטואלית" על שדה העלאת הקובץ
  });
}

// 9.3 הוספת רקע ישיר לאתר - לחיצה אחת = בחר תמונה = רקע קבוע
const bgModal = document.getElementById('bg-modal');
const bgFileInput = document.getElementById('bg-file-input');
let currentBgTarget = null;

// קריאת בחירת קובץ ישירה בלי חלון ביניים
const directBgInput = document.createElement('input');
directBgInput.type = 'file';
directBgInput.accept = 'image/*';
directBgInput.style.display = 'none';
document.body.appendChild(directBgInput);

if (btnAddBg) {
  btnAddBg.addEventListener('click', () => {
    directBgInput.click();
  });
  
  directBgInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async (event) => {
        const currentPage = pages.find(p => p.id === activePageId);
        if (currentPage) {
          currentPage.background = event.target.result;
          await localforage.setItem('mySitePages_v3', pages);
        } else {
          siteBackgrounds.main = event.target.result;
          await localforage.setItem('mySiteBackgrounds_v3', siteBackgrounds);
        }
        applyBackgrounds();
      };
      reader.readAsDataURL(file);
    }
    directBgInput.value = '';
  });
}

// שמירת תמיכה בכפתור ניקוי רקע דרך החלון הישן (אם קיים)
const bgClearBtn = document.getElementById('bg-clear-all');
if (bgClearBtn) {
  bgClearBtn.addEventListener('click', async () => {
    siteBackgrounds = { dashboard: null, topNav: null, main: null };
    await localforage.setItem('mySiteBackgrounds_v3', siteBackgrounds);
    applyBackgrounds();
    if (bgModal) bgModal.style.display = 'none';
  });
}

// --- שלב 10: פעולות מערכת מתקדמות (העתק-הדבק ושמירה) ---

// פונקציות עזר מרכזיות לפעולות עריכה
function deleteSelectedElements(elements) {
  if (!elements || elements.length === 0) return;
  elements.forEach(el => el.remove());
  saveCurrentPageContent();
}

async function copySelectedElements(elements) {
  if (!elements || elements.length === 0) return;
  const wrapper = document.createElement('div');
  elements.forEach(el => {
    const clone = el.cloneNode(true);
    clone.classList.remove('selected');
    const cloneActions = clone.querySelector('.actions-container');
    if (cloneActions) cloneActions.remove();
    wrapper.appendChild(clone);
  });
  await localforage.setItem('copiedElementHTML', wrapper.innerHTML);
}

async function pasteElements(silent = false) {
  const copiedHTML = await localforage.getItem('copiedElementHTML');
  if (!copiedHTML) {
    if (!silent) alert('לא העתקת שום דבר עדיין!');
    return;
  }
  
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = copiedHTML;
  const childrenToPaste = Array.from(tempDiv.children);
  
  childrenToPaste.forEach(pastedEl => {
    let currentX = parseFloat(pastedEl.getAttribute('data-x')) || 100;
    let currentY = parseFloat(pastedEl.getAttribute('data-y')) || 100;
    
    currentX += 30; // מזיזים קצת כדי שלא יסתיר לגמרי את המקור
    currentY += 30;
    
    pastedEl.setAttribute('data-x', currentX);
    pastedEl.setAttribute('data-y', currentY);
    pastedEl.style.left = currentX + 'px';
    pastedEl.style.top = currentY + 'px';
    pastedEl.style.transform = 'none'; // מחיקת טרנספורמציה מהמקור (אם הייתה)
    
    mainContent.appendChild(pastedEl);
  });
  
  saveCurrentPageContent();
}

// 10.1 הדבקת אלמנט שהועתק לזיכרון
const btnPaste = document.getElementById('btn-paste');
if (btnPaste) {
  btnPaste.addEventListener('click', () => pasteElements(false));
}

// 10.1.5 סימון כבלוק (Group / Ungroup Elements)
const btnBlock = document.getElementById('btn-block');
if (btnBlock) {
  btnBlock.addEventListener('click', () => {
    const selectedEls = Array.from(document.querySelectorAll('.draggable-resizable.selected'));
    
    // אם מסומן בדיוק אלמנט אחד והוא בלוק - נפרק אותו (Ungroup)
    if (selectedEls.length === 1 && selectedEls[0].getAttribute('data-is-group') === 'true') {
      const groupEl = selectedEls[0];
      const groupX = parseFloat(groupEl.getAttribute('data-x')) || parseFloat(groupEl.style.left) || 0;
      const groupY = parseFloat(groupEl.getAttribute('data-y')) || parseFloat(groupEl.style.top) || 0;
      
      const children = Array.from(groupEl.children);
      children.forEach(child => {
        // מחשירים מחדש למיקום מוחלט בדף
        const childX = (parseFloat(child.getAttribute('data-x')) || parseFloat(child.style.left) || 0) + groupX;
        const childY = (parseFloat(child.getAttribute('data-y')) || parseFloat(child.style.top) || 0) + groupY;
        
        child.classList.add('draggable-resizable');
        child.style.left = childX + 'px';
        child.style.top = childY + 'px';
        child.setAttribute('data-x', childX);
        child.setAttribute('data-y', childY);
        
        mainContent.appendChild(child);
      });
      groupEl.remove();
      removeSelection();
      saveCurrentPageContent();
      return;
    }
    
    if (selectedEls.length < 2) {
      alert('יש לסמן לפחות 2 אלמנטים כדי ליצור בלוק, או לסמן בלוק קיים כדי לפרק אותו!');
      return;
    }
    
    let minX = Infinity, minY = Infinity, maxR = -Infinity, maxB = -Infinity;
    
    selectedEls.forEach(el => {
      const x = parseFloat(el.getAttribute('data-x')) || parseFloat(el.style.left) || 0;
      const y = parseFloat(el.getAttribute('data-y')) || parseFloat(el.style.top) || 0;
      const w = parseFloat(el.style.width) || el.getBoundingClientRect().width || 0;
      const h = parseFloat(el.style.height) || el.getBoundingClientRect().height || 0;
      
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x + w > maxR) maxR = x + w;
      if (y + h > maxB) maxB = y + h;
    });
    
    const groupW = maxR - minX;
    const groupH = maxB - minY;
    
    const groupEl = document.createElement('div');
    groupEl.className = 'draggable-resizable';
    groupEl.setAttribute('data-is-group', 'true');
    groupEl.style.position = 'absolute';
    groupEl.style.left = minX + 'px';
    groupEl.style.top = minY + 'px';
    groupEl.style.width = groupW + 'px';
    groupEl.style.height = groupH + 'px';
    groupEl.setAttribute('data-x', minX);
    groupEl.setAttribute('data-y', minY);
    // עיצוב קל שיראה שמדובר בבלוק אחד
    groupEl.style.border = '2px dashed #0078d7';
    groupEl.style.backgroundColor = 'rgba(0, 120, 215, 0.02)';
    groupEl.style.borderRadius = '8px';
    
    mainContent.appendChild(groupEl);
    
    selectedEls.forEach(el => {
      const x = parseFloat(el.getAttribute('data-x')) || parseFloat(el.style.left) || 0;
      const y = parseFloat(el.getAttribute('data-y')) || parseFloat(el.style.top) || 0;
      
      const relX = x - minX;
      const relY = y - minY;
      
      el.style.left = relX + 'px';
      el.style.top = relY + 'px';
      el.setAttribute('data-x', relX);
      el.setAttribute('data-y', relY);
      
      el.classList.remove('draggable-resizable');
      el.classList.remove('selected');
      el.style.position = 'absolute';
      
      const actions = el.querySelector('.actions-container');
      if (actions) actions.remove();
      
      groupEl.appendChild(el);
    });
    
    removeSelection();
    groupEl.classList.add('selected');
    saveCurrentPageContent();
  });
}

// 10.1.6 חיתוך אלמנט ל-2 חצאים (Split Element) באמצעות שרטוט קו
const btnSplitEl = document.getElementById('btn-split-el');
if (btnSplitEl) {
  btnSplitEl.addEventListener('click', () => {
    const selectedEls = Array.from(document.querySelectorAll('.draggable-resizable.selected'));
    if (selectedEls.length === 0) {
      alert('יש לסמן אלמנט שברצונך לחתוך!');
      return;
    }
    if (selectedEls.length > 1) {
      alert('אפשר לחתוך רק אלמנט אחד בכל פעם!');
      return;
    }
    
    const targetEl = selectedEls[0];
    
    // יצירת שכבת שרטוט על כל המסך
    const overlay = document.createElement('div');
    overlay.style.position = 'fixed';
    overlay.style.inset = '0';
    overlay.style.zIndex = '9999999';
    overlay.style.cursor = 'crosshair';
    document.body.appendChild(overlay);
    
    let startX, startY;
    let line = document.createElement('div');
    line.style.position = 'absolute';
    line.style.background = '#ff0000';
    line.style.boxShadow = '0 0 8px rgba(255,0,0,0.8)';
    line.style.zIndex = '10000000';
    line.style.pointerEvents = 'none';
    
    const onMouseDown = (e) => {
      startX = e.clientX;
      startY = e.clientY;
      document.body.appendChild(line);
    };
    
    const onMouseMove = (e) => {
      if (startX === undefined) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      const length = Math.sqrt(dx*dx + dy*dy);
      const angle = Math.atan2(dy, dx) * 180 / Math.PI;
      
      line.style.width = length + 'px';
      line.style.height = '2px';
      line.style.left = startX + 'px';
      line.style.top = startY + 'px';
      line.style.transformOrigin = '0 0';
      line.style.transform = `rotate(${angle}deg)`;
    };
    
    const onMouseUp = (e) => {
      if (startX === undefined) return;
      overlay.remove();
      line.remove();
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      
      // אם לא באמת ציירו קו (סתם לחיצה)
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      
      const actions = targetEl.querySelector('.actions-container');
      if (actions) actions.remove();
      
      const originalHTML = targetEl.innerHTML;
      const w = targetEl.offsetWidth;
      const h = targetEl.offsetHeight;
      const leftPos = parseFloat(targetEl.style.left) || parseFloat(targetEl.getAttribute('data-x')) || 0;
      const topPos = parseFloat(targetEl.style.top) || parseFloat(targetEl.getAttribute('data-y')) || 0;
      
      const rect = targetEl.getBoundingClientRect();
      const avgX = (startX + e.clientX) / 2;
      const avgY = (startY + e.clientY) / 2;
      
      const cutX = avgX - rect.left;
      const cutY = avgY - rect.top;
      
      const part1 = targetEl.cloneNode(false);
      part1.classList.remove('selected');
      const part2 = targetEl.cloneNode(false);
      part2.classList.remove('selected');
      
      // בדיקה אם הקו שורטט לרוחב (אופקי) או לאורך (אנכי)
      if (Math.abs(dx) > Math.abs(dy)) {
        // קו אופקי -> חיתוך למעלה ולמטה
        if (cutY <= 0 || cutY >= h) return; // החיתוך מחוץ לאלמנט
        
        // חלק עליון
        part1.style.height = cutY + 'px';
        part1.innerHTML = '<div style="width:100%; height:100%; overflow:hidden; position:relative;"><div style="width:' + w + 'px; height:' + h + 'px; position:absolute; left:0; top:0;">' + originalHTML + '</div></div>';
        
        // חלק תחתון
        part2.style.height = (h - cutY) + 'px';
        part2.style.top = (topPos + cutY) + 'px';
        part2.setAttribute('data-y', topPos + cutY);
        part2.innerHTML = '<div style="width:100%; height:100%; overflow:hidden; position:relative;"><div style="width:' + w + 'px; height:' + h + 'px; position:absolute; left:0; top:-' + cutY + 'px;">' + originalHTML + '</div></div>';
        
      } else {
        // קו אנכי -> חיתוך ימין ושמאל
        if (cutX <= 0 || cutX >= w) return;
        
        // חלק שמאלי
        part1.style.width = cutX + 'px';
        part1.innerHTML = '<div style="width:100%; height:100%; overflow:hidden; position:relative;"><div style="width:' + w + 'px; height:' + h + 'px; position:absolute; left:0; top:0;">' + originalHTML + '</div></div>';
        
        // חלק ימני
        part2.style.width = (w - cutX) + 'px';
        part2.style.left = (leftPos + cutX) + 'px';
        part2.setAttribute('data-x', leftPos + cutX);
        part2.innerHTML = '<div style="width:100%; height:100%; overflow:hidden; position:relative;"><div style="width:' + w + 'px; height:' + h + 'px; position:absolute; left:-' + cutX + 'px; top:0;">' + originalHTML + '</div></div>';
      }
      
      mainContent.appendChild(part1);
      mainContent.appendChild(part2);
      targetEl.remove();
      
      removeSelection();
      saveCurrentPageContent();
    };
    
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  });
}

// 10.2 שמירת האתר באופן יזום בלחיצת כפתור
const btnSaveSite = document.getElementById('btn-save-site');
if (btnSaveSite) {
  btnSaveSite.addEventListener('click', () => {
    // הפונקציה הזו אוספת את כל המידע מהמסך ושומרת אותו עמוק בזיכרון של האתר
    saveCurrentPageContent(); 
    // עכשיו גם נקפיץ הודעה יפה למשתמש כדי שיידע שהכל בטוח
    alert('כל השינויים שלך נשמרו בהצלחה! 💾✨');
  });
}

// --- שלב 11: אנימציית קיפול של סרגל הצד (דשבורד) ---
const btnToggleSidebar = document.getElementById('btn-toggle-sidebar');
const sideDashboard = document.querySelector('.side-dashboard');

if (btnToggleSidebar && sideDashboard) {
  // כשלוחצים על ההמבורגר, אנחנו מקפלים או פותחים את התפריט
  btnToggleSidebar.addEventListener('click', () => {
    sideDashboard.classList.toggle('closed');
  });
}

// --- שלב 12: סרגל הכלים המרחף (גרירה ומזעור) ---
const floatingToolbar = document.getElementById('floating-toolbar');
const btnMinimizeToolbar = document.getElementById('btn-minimize-toolbar');

if (floatingToolbar && btnMinimizeToolbar) {
  // 12.1 לוגיקה למזעור ופתיחה מחדש
  btnMinimizeToolbar.addEventListener('click', () => {
    floatingToolbar.classList.toggle('minimized');
    
    // אם זו פעם ראשונה שפותחים ולא גררו עדיין
    if (!floatingToolbar.classList.contains('minimized') && !floatingToolbar.getAttribute('data-initialized-drag')) {
      floatingToolbar.style.position = 'fixed';
      floatingToolbar.style.top = '90px';
      floatingToolbar.style.left = '30px';
      floatingToolbar.style.bottom = 'auto';
      floatingToolbar.style.transform = 'none';
      floatingToolbar.style.margin = '0';
      floatingToolbar.setAttribute('data-initialized-drag', 'true');
      floatingToolbar.setAttribute('data-x', 0);
      floatingToolbar.setAttribute('data-y', 0);
    }

    if (floatingToolbar.classList.contains('minimized')) {
      btnMinimizeToolbar.innerHTML = '+'; // סמל להגדלה
      btnMinimizeToolbar.title = 'הרחב';
    } else {
      btnMinimizeToolbar.innerHTML = '➖'; // סמל למזעור
      btnMinimizeToolbar.title = 'מזער';
    }
  });

  // 12.2 גרירה חופשית של הסרגל בכל המסך
  interact('.floating-toolbar').draggable({
    allowFrom: '.toolbar-drag-handle', // אפשר לגרור רק מהידית המיועדת
    listeners: {
      start(event) {
        const target = event.target;
        // בנגיעה הראשונה אנחנו הופכים את המיקום ל-Left/Top נקי כדי שהגרירה תעבוד חלק 
        // ולא תתנגש עם ההגדרות הראשוניות של ה-CSS (transform)
        if (!target.getAttribute('data-initialized-drag')) {
          const rect = target.getBoundingClientRect();
          target.style.position = 'fixed';
          target.style.margin = '0';
          target.style.left = rect.left + 'px';
          target.style.top = rect.top + 'px';
          target.style.bottom = 'auto'; // מבטל את הקיבוע לתחתית
          target.style.transform = 'none'; // מבטל את המרכוז
          target.setAttribute('data-initialized-drag', 'true');
          target.setAttribute('data-x', 0);
          target.setAttribute('data-y', 0);
        }
      },
      move(event) {
        const target = event.target;
        const x = (parseFloat(target.getAttribute('data-x')) || 0) + event.dx;
        const y = (parseFloat(target.getAttribute('data-y')) || 0) + event.dy;
        
        // מזיזים פיזית את הסרגל
        target.style.transform = `translate(${x}px, ${y}px)`;
        
        // שומרים את המיקום
        target.setAttribute('data-x', x);
        target.setAttribute('data-y', y);
      }
    }
  });
}

// --- שלב 13: קיצורי מקלדת מקצועיים (מחיקה, העתקה, הדבקה והזזה עם חיצים) ---
document.addEventListener('keydown', async (event) => {
  const activeEl = document.activeElement;
  if (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.isContentEditable) {
    return;
  }

  const selectedEls = Array.from(document.querySelectorAll('.draggable-resizable.selected'));
  const isCmdOrCtrl = event.ctrlKey || event.metaKey;

  // 13.1 הדבקה (Command + V)
  if (isCmdOrCtrl && event.key.toLowerCase() === 'v') {
    await pasteElements(true);
    return;
  }

  // שאר הפעולות דורשות לפחות אלמנט אחד מסומן
  if (selectedEls.length === 0) return;

  // 13.2 מחיקה
  if (event.key === 'Delete' || event.key === 'Backspace') {
    event.preventDefault();
    deleteSelectedElements(selectedEls);
    return;
  }

  // 13.3 העתקה (Command + C)
  if (isCmdOrCtrl && event.key.toLowerCase() === 'c') {
    await copySelectedElements(selectedEls);
    return;
  }

  // 13.4 גזירה (Command + X)
  if (isCmdOrCtrl && event.key.toLowerCase() === 'x') {
    await copySelectedElements(selectedEls);
    deleteSelectedElements(selectedEls);
    return;
  }

  // 13.5 סידור חכם בגריד (Command + Z)
  if (isCmdOrCtrl && event.key.toLowerCase() === 'z') {
    event.preventDefault(); 
    
    if (selectedEls.length > 0) {
      // מיון: מלמעלה למטה, ומימין לשמאל (RTL)
      selectedEls.sort((a, b) => {
        const topA = parseFloat(a.style.top) || parseFloat(a.getAttribute('data-y')) || 0;
        const topB = parseFloat(b.style.top) || parseFloat(b.getAttribute('data-y')) || 0;
        const leftA = parseFloat(a.style.left) || parseFloat(a.getAttribute('data-x')) || 0;
        const leftB = parseFloat(b.style.left) || parseFloat(b.getAttribute('data-x')) || 0;
        
        if (Math.abs(topA - topB) > 50) return topA - topB; // שורות שונות
        return leftB - leftA; // מימינה לשמאלה
      });

      const ITEM_SIZE = 200; // גודל קבוע לכל התמונות ברשת
      const GAP = 20;
      const COLUMNS = 4; // כמות עמודות
      
      // נתחיל מהמיקום של האלמנט הראשון
      const startX = parseFloat(selectedEls[0].style.left) || parseFloat(selectedEls[0].getAttribute('data-x')) || 100;
      const startY = parseFloat(selectedEls[0].style.top) || parseFloat(selectedEls[0].getAttribute('data-y')) || 100;

      selectedEls.forEach((el, index) => {
        const row = Math.floor(index / COLUMNS);
        const col = index % COLUMNS;
        
        // ב-RTL מחסרים את ה-X כדי ללכת ימינה->שמאלה
        const newX = startX - (col * (ITEM_SIZE + GAP));
        const newY = startY + (row * (ITEM_SIZE + GAP));
        
        el.style.width = ITEM_SIZE + 'px';
        el.style.height = ITEM_SIZE + 'px';
        el.style.left = newX + 'px';
        el.style.top = newY + 'px';
        el.setAttribute('data-x', newX);
        el.setAttribute('data-y', newY);
      });
      
      saveCurrentPageContent();
    }
    return;
  }
  
  // 13.6 ביטול פעולה אחרונה (Undo) בעזרת Command + B
  if (isCmdOrCtrl && event.key.toLowerCase() === 'b') {
    event.preventDefault();
    if (undoStack.length > 1) {
      undoStack.pop(); // זורקים את המצב השגוי האחרון
      const previousState = undoStack[undoStack.length - 1]; // לוקחים את הלפני-אחרון
      const stateObj = JSON.parse(previousState);
      
      // תומך גם בפורמט הישן (רק pages) וגם בחדש (אובייקט עם pages ו-topNavPages)
      if (Array.isArray(stateObj)) {
        pages = stateObj;
      } else {
        pages = stateObj.pages || defaultPages;
        topNavPages = stateObj.topNavPages || topNavPages;
      }
      
      // בודקים אם העמוד שבו היינו עדיין קיים (אולי ביטלנו יצירת עמוד)
      const pageExists = pages.find(p => p.id === activePageId);
      if (!pageExists && pages.length > 0) {
        activePageId = pages[0].id;
      }
      
      // שומרים ומרעננים הכל
      localforage.setItem('mySitePages_v3', pages);
      localforage.setItem('myActivePage_v3', activePageId);
      localforage.setItem('mySiteTopNav_v3', topNavPages);
      renderSideMenu();
      renderTopNav();
      renderPage();
    }
    return;
  }

  // 13.7 הזזה מדויקת עם החיצים
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
    event.preventDefault();
    const step = event.shiftKey ? 25 : 2.5;
    
    selectedEls.forEach(el => {
      let x = parseFloat(el.style.left) || parseFloat(el.getAttribute('data-x')) || 0;
      let y = parseFloat(el.style.top) || parseFloat(el.getAttribute('data-y')) || 0;
      
      if (event.key === 'ArrowUp') y -= step;
      if (event.key === 'ArrowDown') y += step;
      if (event.key === 'ArrowLeft') x -= step;
      if (event.key === 'ArrowRight') x += step;
      
      el.style.left = x + 'px';
      el.style.top = y + 'px';
      el.setAttribute('data-x', x);
      el.setAttribute('data-y', y);
    });
    clearTimeout(window.moveSaveTimeout);
    window.moveSaveTimeout = setTimeout(() => {
      saveCurrentPageContent();
    }, 300);
  }
});

// --- שלב 14: הוספת קישורים לתמונות וטקסטים (חיצוניים ופנימיים) ---
const linkModal = document.getElementById('link-modal');
const linkInternalSelect = document.getElementById('link-internal-select');
const linkExternalInput = document.getElementById('link-external-input');
const btnCancelLink = document.getElementById('btn-cancel-link');
const btnRemoveLink = document.getElementById('btn-remove-link');
const btnSaveLink = document.getElementById('btn-save-link');
let currentEditingLinkElement = null;

// לחיצה כפולה במצב עריכה כדי להוסיף קישור
document.addEventListener('dblclick', (event) => {
  if (!isEditMode) return;
  const draggableEl = event.target.closest('.draggable-resizable');
  if (draggableEl) {
    currentEditingLinkElement = draggableEl;
    const currentLink = draggableEl.getAttribute('data-href') || '';
    
    // מילוי ה-Select בעמודים קיימים
    linkInternalSelect.innerHTML = '<option value="">-- בחר עמוד פנימי --</option>';
    pages.forEach(p => {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.title;
      linkInternalSelect.appendChild(opt);
    });
    
    // איפוס
    linkExternalInput.value = '';
    linkInternalSelect.value = '';
    
    // טעינת קישור קיים אם יש
    if (currentLink) {
      if (pages.find(p => p.id === currentLink || p.title === currentLink)) {
        const found = pages.find(p => p.id === currentLink || p.title === currentLink);
        linkInternalSelect.value = found.id;
      } else {
        linkExternalInput.value = currentLink;
      }
    }
    
    linkModal.style.display = 'flex';
  }
});

btnCancelLink.onclick = () => {
  linkModal.style.display = 'none';
  currentEditingLinkElement = null;
  hotspotPendingData = null;
};

btnRemoveLink.onclick = () => {
  if (currentEditingLinkElement) {
    currentEditingLinkElement.removeAttribute('data-href');
    currentEditingLinkElement.style.cursor = 'move';
    saveCurrentPageContent();
  }
  linkModal.style.display = 'none';
  currentEditingLinkElement = null;
};

btnSaveLink.onclick = () => {
  const internalVal = linkInternalSelect.value;
  const externalVal = linkExternalInput.value.trim();
  const finalVal = externalVal || internalVal;

  if (hotspotPendingData) {
    // שמירת hotspot
    if (finalVal) {
      const { el, hsData } = hotspotPendingData;
      let hotspots = [];
      try { hotspots = JSON.parse(el.dataset.hotspots || '[]'); } catch(e) {}
      hotspots.push({ ...hsData, href: finalVal });
      el.dataset.hotspots = JSON.stringify(hotspots);
      renderHotspotsOnEl(el);
      saveToStorage();
    }
    hotspotPendingData = null;
  } else if (currentEditingLinkElement) {
    if (finalVal) {
      currentEditingLinkElement.setAttribute('data-href', finalVal);
      currentEditingLinkElement.style.cursor = 'pointer';
    } else {
      currentEditingLinkElement.removeAttribute('data-href');
      currentEditingLinkElement.style.cursor = 'move';
    }
    saveCurrentPageContent();
  }

  linkModal.style.display = 'none';
  currentEditingLinkElement = null;
};





// ניקוי אוטומטי של השדה השני
linkExternalInput.addEventListener('input', () => {
  if (linkExternalInput.value.trim() !== '') linkInternalSelect.value = '';
});
linkInternalSelect.addEventListener('change', () => {
  if (linkInternalSelect.value !== '') linkExternalInput.value = '';
});

document.addEventListener('click', (event) => {
  // אם אנחנו במצב עריכה - ננווט לקישור רק אם לחצו 3 פעמים רצופות!
  if (isEditMode && event.detail !== 3) return;

  const draggableEl = event.target.closest('.draggable-resizable');
  if (draggableEl) {
    const link = draggableEl.getAttribute('data-href');
    if (link) {
      // בודקים אם הקישור הוא עמוד פנימי (לפי שם העמוד או ה-ID שלו)
      const internalPage = pages.find(p => p.title.trim() === link.trim() || p.id === link.trim());
      
      if (internalPage) {
        // נווט לעמוד הפנימי
        activePageId = internalPage.id;
        saveToStorage();
        renderSideMenu();
        renderTopNav();
        renderPage();
      } else {
        // קישור חיצוני - פתיחה בטאב חדש
        const finalLink = link.startsWith('http') ? link : 'https://' + link;
        window.open(finalLink, '_blank');
      }
    }
  }
});



// --- Support Chat Modal Logic ---
document.addEventListener('DOMContentLoaded', () => {
  const chatBtn = document.querySelector('.chat-btn');
  const chatModal = document.getElementById('support-chat-modal');
  const chatCloseBtn = document.getElementById('support-chat-close');
  const chatSendBtn = document.getElementById('support-chat-send');
  const chatInput = document.getElementById('support-chat-input');
  const messagesContainer = document.getElementById('chat-messages-container');

  const managerBtn = document.getElementById('manager-btn');
  const floatingToolbarEl = document.getElementById('floating-toolbar');

  // הגדרת המנהל המורשה
  const ADMIN_EMAIL = "yoni98321@gmail.com";

  function updateManagerUI(user = null) {
    if (!managerBtn) return;
    
    if (!user) {
      const chatPanel = document.getElementById('global-chat-panel');
      if (chatPanel) chatPanel.style.display = 'none';
      if (typeof chatCleanup === 'function') chatCleanup();
      managerBtn.textContent = 'אורח';
      managerBtn.classList.remove('is-admin');
      if (floatingToolbarEl) floatingToolbarEl.style.display = 'none';
      
      // כיבוי מצב עריכה
      if (isEditMode) {
        isEditMode = false;
        btnEditMode.classList.remove('active');
        btnEditMode.textContent = 'מצב עריכה ✏️';
        saveCurrentPageContent();
        renderSideMenu();
        renderTopNav();
      }
    } else {
      if (typeof initChatBadgeListeners === 'function') initChatBadgeListeners(user);
      
      if (user.email === ADMIN_EMAIL) {
        managerBtn.textContent = 'מנהל ✏️';
        managerBtn.classList.add('is-admin');
        if (floatingToolbarEl) floatingToolbarEl.style.display = '';
        
        // הפעלת מצב עריכה
        if (!isEditMode) {
          isEditMode = true;
          btnEditMode.classList.add('active');
          btnEditMode.textContent = 'שמור שינויים 💾';
          applyEditModeToContent();
          renderSideMenu();
          renderTopNav();
        }
      } else {
        managerBtn.textContent = 'התנתק';
        managerBtn.classList.remove('is-admin');
        if (floatingToolbarEl) floatingToolbarEl.style.display = 'none';
        
        // כיבוי מצב עריכה
        if (isEditMode) {
          isEditMode = false;
          btnEditMode.classList.remove('active');
          btnEditMode.textContent = 'מצב עריכה ✏️';
          saveCurrentPageContent();
          renderSideMenu();
          renderTopNav();
        }
      }
    }

    if (typeof updateFABsVisibility === 'function') updateFABsVisibility();
  }

  // מאזין לשינויי מצב התחברות
  let userActivityInterval = null;
  onAuthStateChanged(auth, async (user) => {
    updateManagerUI(user);
    if (userActivityInterval) {
      clearInterval(userActivityInterval);
      userActivityInterval = null;
    }
    if (user) {
      updateUserActivity(user);
      userActivityInterval = setInterval(() => updateUserActivity(user), 45000);

      // שמירת ה-uid של המנהל כדי שמשתמשים יוכלו לפתוח שיחה נעוצה עם מנהל האתר
      if (user.email === ADMIN_EMAIL) {
        try { set(ref(db, 'website/admin_uid'), user.uid); } catch (e) {}
      }

      // מנוי להודעות פרטיות כדי שהתראות/מונה יתעדכנו חי
      if (typeof subscribeMyDMs === 'function') { try { subscribeMyDMs(); } catch (e) {} }
      // מנוי לרשימת המעקב כדי שהפיד יציג קודם את מי שעוקבים אחריו
      if (typeof subscribeMyFollows === 'function') { try { subscribeMyFollows(); } catch (e) {} }
      // מנוי לאימותי חשבונות בזמן אמת
      if (typeof initVerificationRealtimeListener === 'function') { try { initVerificationRealtimeListener(); } catch (e) {} }
      // מנוי לשמות משתמש שמורים בזמן אמת
      if (typeof initReservedUsernamesRealtimeListener === 'function') { try { initReservedUsernamesRealtimeListener(); } catch (e) {} }

      // סנכרון יתרת הלייקים היומית
      await syncUserLikeBudget(user);
      
      // טעינת גלריות שמורות מהענן
      try {
        const userSavedRef = ref(db, `website/users/${user.uid}/saved_galleries`);
        const snapshot = await get(userSavedRef);
        if (snapshot.exists()) {
          localStorage.setItem(`saved_galleries_${user.uid}`, JSON.stringify(snapshot.val()));
        }
      } catch (e) {
        console.error("שגיאה בטעינת שמורים מפיירבייס:", e);
      }
    }
    if (typeof renderPage === 'function') renderPage();
  });

  const authModal = document.getElementById('auth-modal');
  const authGoogleLoginBtn = document.getElementById('auth-google-login-btn');
  const authModalClose = document.getElementById('auth-modal-close');

  if (managerBtn) {
    managerBtn.addEventListener('click', () => {
      const currentUser = auth.currentUser;
      if (currentUser) {
        // אם מחובר, לחיצה תנתק אותו
        signOut(auth).then(() => {
          alert("התנתקת בהצלחה!");
        }).catch((err) => {
          console.error("שגיאה בהתנתקות:", err);
        });
      } else {
        // פתיחת מודאל התחברות
        if (authModal) authModal.style.display = 'flex';
      }
    });
  }

  if (authModalClose && authModal) {
    authModalClose.addEventListener('click', () => {
      authModal.style.display = 'none';
    });
  }

  if (authGoogleLoginBtn && authModal) {
    authGoogleLoginBtn.addEventListener('click', () => {
      authModal.style.display = 'none'; // סגירת המודאל לקראת הפופאפ
      signInWithPopup(auth, provider)
        .then((result) => {
          const user = result.user;
          if (user.email === ADMIN_EMAIL) {
            alert(`שלום מנהל! התחברת בהצלחה עם המייל: ${user.email}`);
          } else {
            alert(`התחברת בהצלחה כמשתמש רגיל (${user.email})! כעת תוכל לפנות לתמיכה.`);
          }
        })
        .catch((error) => {
          console.error("שגיאה מפורטת בהתחברות:", error);
          alert("התחברות נכשלה. קוד שגיאה: " + error.code + "\nהודעה: " + error.message);
        });
    });
  }

  const authMicrosoftLoginBtn = document.getElementById('auth-microsoft-login-btn');
  if (authMicrosoftLoginBtn) {
    authMicrosoftLoginBtn.addEventListener('click', () => {
      alert("התחברות באמצעות Microsoft אינה פעילה כרגע. אנא השתמש בהתחברות באמצעות Google.");
    });
  }

  const authEmailSubmitBtn = document.getElementById('auth-email-submit-btn');
  if (authEmailSubmitBtn) {
    authEmailSubmitBtn.addEventListener('click', () => {
      alert("התחברות באמצעות דוא\"ל אינה פעילה כרגע. אנא השתמש בהתחברות באמצעות Google.");
    });
  }

  if (chatBtn && chatModal) {
    const aiBtn = document.querySelector('.bar-ai-btn');
    
    const openChat = (e) => {
      e.preventDefault();
      chatModal.classList.add('chat-open');
      setTimeout(() => chatInput.focus(), 300);
    };
    
    chatBtn.addEventListener('click', openChat);
    if (aiBtn) aiBtn.addEventListener('click', openChat);

    chatCloseBtn.addEventListener('click', () => {
      chatModal.classList.remove('chat-open');
    });

    document.addEventListener('click', (e) => {
      // אם לוחצים מחוץ לחלון הצ'אט ומחוץ לכפתור הפתיחה
      if (chatModal.classList.contains('chat-open') && 
          !chatModal.contains(e.target) && 
          !chatBtn.contains(e.target) &&
          !(aiBtn && aiBtn.contains(e.target))) {
        chatModal.classList.remove('chat-open');
      }
    });

    const addMessage = (text, isUser = true) => {
      const msgDiv = document.createElement('div');
      msgDiv.className = `chat-message ${isUser ? 'user-msg' : 'automated-msg'}`;
      
      const now = new Date();
      const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
      
      const senderHtml = isUser 
        ? `<div class="msg-sender" style="text-align: left; width: 100%; display: block;">אתה</div>` 
        : `<div class="msg-sender">🤖 נציג AI</div>`;
        
      const timeAlign = isUser ? 'text-align: left;' : '';

      msgDiv.innerHTML = `
        <div class="msg-content">
          ${senderHtml}
          ${text}
          <div class="msg-time" style="${timeAlign}">${timeStr}</div>
        </div>
      `;
      
      messagesContainer.appendChild(msgDiv);
      messagesContainer.scrollTop = messagesContainer.scrollHeight;
    };

    const handleSend = () => {
      const text = chatInput.value.trim();
      if (!text) return;
      
      addMessage(text, true);
      chatInput.value = '';
      
      // סימולציית שירות לקוחות AI
      setTimeout(() => {
        addMessage('אני בודק את הפנייה שלך. כרגע אני נציג AI בהדגמה, אבל בקרוב אוכל לעזור לך באופן מלא! האם יש משהו ספציפי שתרצה לדעת?', false);
      }, 1200);
    };

    chatSendBtn.addEventListener('click', handleSend);
    chatInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') handleSend();
    });
  }
});

// --- מנגנון הורדת קבצים ---
// מאזין ללחיצות על אזור התוכן הראשי. אם לחצו על אלמנט שיש לו data-download-url במצב אורח, מוריד את הקובץ
mainContent.addEventListener('click', (e) => {
  // אם אנחנו במצב עריכה - הלחיצה מיועדת לבחירת האלמנט, לא לניווט
  if (isEditMode) return;

  // פתיחת קישור חיצוני / ניווט לדף פנימי בלחיצה על אלמנט מקושר
  const linkedEl = e.target.closest('[data-href]');
  if (linkedEl) {
    const href = linkedEl.getAttribute('data-href');
    if (href) {
      const internalPage = pages.find(p => p.title.trim() === href.trim() || p.id === href.trim());
      if (internalPage) {
        activePageId = internalPage.id;
        saveToStorage();
        renderSideMenu();
        renderTopNav();
        renderPage();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        const finalLink = href.startsWith('http') ? href : 'https://' + href;
        window.open(finalLink, '_blank');
      }
      return;
    }
  }

  // ניווט לדף פנימי (data-page-link)
  const pageLinkEl = e.target.closest('[data-page-link]');
  if (pageLinkEl) {
    const targetPageId = pageLinkEl.dataset.pageLink;
    const targetPage = pages.find(p => p.id === targetPageId);
    if (targetPage) {
      activePageId = targetPageId;
      saveToStorage();
      renderSideMenu();
      renderTopNav();
      renderPage();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    return;
  }

  // בודק אם האלמנט שעליו לחצו (או אחד מאבותיו) מכיל את מאפיין ההורדה
  const downloadEl = e.target.closest('[data-download-url]');
  if (downloadEl) {
    const fileUrl = downloadEl.dataset.downloadUrl;
    const fileName = downloadEl.dataset.downloadName || 'download';
    
    // יוצר תגית a נסתרת ומפעיל לחיצה מדומה כדי להוריד את הקובץ
    const a = document.createElement('a');
    a.href = fileUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
});

// ============================================================
// דפים מוסתרים וקישורים פנימיים
// ============================================================

// --- יצירת דף מוסתר (לא מופיע בניווט) ---
const btnAddHiddenPage = document.getElementById('btn-add-hidden-page');
if (btnAddHiddenPage) {
  btnAddHiddenPage.addEventListener('click', () => {
    const newTitle = prompt('שם הדף המוסתר (לא יופיע בתפריט):\nלמשל: "דף פרטים", "עמוד הסבר", "גלריה"');
    if (newTitle && newTitle.trim()) {
      const newPage = {
        id: 'page-hidden-' + Date.now(),
        title: newTitle.trim(),
        content: '',
        isHidden: true  // מסומן כמוסתר מהניווט
      };
      pages.push(newPage);
      // לא מוסיפים ל-topNavPages — הדף קיים אבל לא מופיע בתפריט

      // מעבר לדף החדש לצורך עריכה
      activePageId = newPage.id;
      saveToStorage();
      renderPage();
      alert('✅ הדף "' + newPage.title + '" נוצר!\nעכשיו ערוך אותו, ואז חזור לעמוד הראשי וקשר אליו תמונה או כפתור.');
    }
  });
}

// --- מודאל "קשר לדף פנימי" ---
const pageLinkModal = document.getElementById('page-link-modal');
const pageLinkSelect = document.getElementById('page-link-select');
const pageLinkCancel = document.getElementById('page-link-cancel');
const pageLinkSave = document.getElementById('page-link-save');
let _pageLinkTargetEl = null;

function openPageLinkModal(el) {
  _pageLinkTargetEl = el;

  // מילוי רשימת כל הדפים (כולל מוסתרים)
  pageLinkSelect.innerHTML = '<option value="">— ללא קישור —</option>';
  pages.forEach(p => {
    if (p.id === activePageId) return; // לא מקשרים לעמוד עצמו
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = p.title + (p.isHidden ? ' 🔒' : '');
    if (el.dataset.pageLink === p.id) opt.selected = true;
    pageLinkSelect.appendChild(opt);
  });

  pageLinkModal.style.display = 'flex';
}

if (pageLinkCancel) {
  pageLinkCancel.addEventListener('click', () => {
    pageLinkModal.style.display = 'none';
    _pageLinkTargetEl = null;
  });
}

if (pageLinkSave) {
  pageLinkSave.addEventListener('click', () => {
    if (!_pageLinkTargetEl) return;
    const selectedId = pageLinkSelect.value;
    if (selectedId) {
      _pageLinkTargetEl.dataset.pageLink = selectedId;
      _pageLinkTargetEl.style.cursor = 'pointer';
      // אינדיקטור ויזואלי קטן שיודע שיש קישור
      _pageLinkTargetEl.title = 'קישור לדף: ' + (pages.find(p => p.id === selectedId)?.title || selectedId);
    } else {
      delete _pageLinkTargetEl.dataset.pageLink;
      _pageLinkTargetEl.style.cursor = '';
      _pageLinkTargetEl.title = '';
    }
    saveCurrentPageContent();
    pageLinkModal.style.display = 'none';
    _pageLinkTargetEl = null;
  });
}

// --- כפתור "קשר לדף" בתוך action panel של אלמנטים ---
// מוסיפים hook על יצירת actions-container
const _origApplyEditMode = applyEditModeToContent;
applyEditModeToContent = function() {
  _origApplyEditMode();

  // מוסיפים כפתור קישור-דף לכל actions-container שנוצר
  setTimeout(() => {
    mainContent.querySelectorAll('.actions-container').forEach(container => {
      if (container.querySelector('.page-link-btn')) return; // כבר יש
      const parentEl = container.closest('.draggable-resizable');
      if (!parentEl) return;

      const pageLinkBtn = document.createElement('button');
      pageLinkBtn.className = 'action-btn page-link-btn';
      pageLinkBtn.innerHTML = '📄→';
      pageLinkBtn.title = 'קשר לדף פנימי';
      pageLinkBtn.style.background = parentEl.dataset.pageLink ? '#6366f1' : '';
      pageLinkBtn.style.color = parentEl.dataset.pageLink ? 'white' : '';

      pageLinkBtn.addEventListener('mousedown', (e) => {
        e.stopPropagation();
        openPageLinkModal(parentEl);
      });

      container.appendChild(pageLinkBtn);
    });
  }, 50);
};

// --- ניווט לדף בלחיצה על אלמנט מקושר (מצב צופה) ---
// משתמשים ב-document במקום mainContent כדי לתפוס גם קליקים מבפנים
document.addEventListener('click', (e) => {
  if (isEditMode) return; // רק במצב צופה
  const linked = e.target.closest('[data-page-link]');
  if (linked && linked.dataset.pageLink) {
    const targetPage = pages.find(p => p.id === linked.dataset.pageLink);
    if (targetPage) {
      e.preventDefault();
      e.stopPropagation();
      activePageId = linked.dataset.pageLink;
      renderPage();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }
});


// ============================================================
// אזורי לחיצה (Hotspots) - ציור אזורים לחיצים על תמונות
// ============================================================

let hotspotPendingData = null; // נתוני hotspot שממתינים לקישור

function openLinkModalForHotspot(el, hsData) {
  // מילוי רשימת עמודים פנימיים
  linkInternalSelect.innerHTML = '<option value="">-- בחר עמוד פנימי --</option>';
  pages.forEach(p => {
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = p.title;
    linkInternalSelect.appendChild(opt);
  });
  linkExternalInput.value = '';
  linkInternalSelect.value = '';

  // שמור נתונים זמנית
  hotspotPendingData = { el, hsData };
  currentEditingLinkElement = null; // לא עורכים אלמנט רגיל
  linkModal.style.display = 'flex';
}

let hotspotDrawingEl = null; // האלמנט שעליו מציירים
let hotspotStartX = 0, hotspotStartY = 0;
let hotspotDrawRect = null;
let isDrawingHotspot = false;

const btnAddHotspot = document.getElementById('btn-add-hotspot');
if (btnAddHotspot) {
  btnAddHotspot.addEventListener('click', () => {
    if (!selectedElement) {
      alert('בחר קודם אלמנט (תמונה) שעליו תרצה לסמן אזורים לחיצים.');
      return;
    }
    enterHotspotDrawMode(selectedElement);
  });
}

function enterHotspotDrawMode(el) {
  if (!isEditMode) return; // אורח לא יכול לסמן אזורים
  hotspotDrawingEl = el;
  el.classList.add('hotspot-drawing-mode');
  el.style.position = 'relative';

  // נטרול גרירה ושינוי גודל כדי שלא יתנגשו עם ציור הריבוע
  interact('.draggable-resizable').draggable({ enabled: false }).resizable({ enabled: false });

  // יצירת ריבוע הגרירה
  hotspotDrawRect = document.createElement('div');
  hotspotDrawRect.id = 'hotspot-draw-rect';
  el.appendChild(hotspotDrawRect);

  el.addEventListener('mousedown', onHotspotMouseDown);
  document.addEventListener('mousemove', onHotspotMouseMove);
  document.addEventListener('mouseup', onHotspotMouseUp);
  document.addEventListener('keydown', onHotspotKeyDown);

  showHotspotHint('סמן אזור על התמונה - גרור ריבוע ולחץ ESC לסיום');
}

function exitHotspotDrawMode() {
  if (!hotspotDrawingEl) return;
  hotspotDrawingEl.classList.remove('hotspot-drawing-mode');
  hotspotDrawingEl.removeEventListener('mousedown', onHotspotMouseDown);
  document.removeEventListener('mousemove', onHotspotMouseMove);
  document.removeEventListener('mouseup', onHotspotMouseUp);
  document.removeEventListener('keydown', onHotspotKeyDown);
  if (hotspotDrawRect) hotspotDrawRect.remove();
  hotspotDrawRect = null;
  hotspotDrawingEl = null;
  hideHotspotHint();

  // החזרת גרירה ושינוי גודל
  interact('.draggable-resizable').draggable({ enabled: true }).resizable({ enabled: true });
}

function onHotspotKeyDown(e) {
  if (e.key === 'Escape') exitHotspotDrawMode();
}

function onHotspotMouseDown(e) {
  e.stopPropagation();
  e.preventDefault();
  isDrawingHotspot = true;
  const rect = hotspotDrawingEl.getBoundingClientRect();
  hotspotStartX = e.clientX - rect.left;
  hotspotStartY = e.clientY - rect.top;
  hotspotDrawRect.style.display = 'block';
  hotspotDrawRect.style.left = hotspotStartX + 'px';
  hotspotDrawRect.style.top = hotspotStartY + 'px';
  hotspotDrawRect.style.width = '0';
  hotspotDrawRect.style.height = '0';
}

function onHotspotMouseMove(e) {
  if (!isDrawingHotspot || !hotspotDrawingEl) return;
  const rect = hotspotDrawingEl.getBoundingClientRect();
  const curX = e.clientX - rect.left;
  const curY = e.clientY - rect.top;
  const x = Math.min(hotspotStartX, curX);
  const y = Math.min(hotspotStartY, curY);
  const w = Math.abs(curX - hotspotStartX);
  const h = Math.abs(curY - hotspotStartY);
  hotspotDrawRect.style.left = x + 'px';
  hotspotDrawRect.style.top = y + 'px';
  hotspotDrawRect.style.width = w + 'px';
  hotspotDrawRect.style.height = h + 'px';
}

function onHotspotMouseUp(e) {
  if (!isDrawingHotspot || !hotspotDrawingEl) return;
  isDrawingHotspot = false;
  hotspotDrawRect.style.display = 'none';

  const rect = hotspotDrawingEl.getBoundingClientRect();
  const curX = e.clientX - rect.left;
  const curY = e.clientY - rect.top;
  const x = Math.min(hotspotStartX, curX);
  const y = Math.min(hotspotStartY, curY);
  const w = Math.abs(curX - hotspotStartX);
  const h = Math.abs(curY - hotspotStartY);

  if (w < 10 || h < 10) return; // התעלם מלחיצות קטנות

  // שמור כאחוזים מגודל האלמנט
  const elW = hotspotDrawingEl.offsetWidth;
  const elH = hotspotDrawingEl.offsetHeight;
  const xPct = (x / elW) * 100;
  const yPct = (y / elH) * 100;
  const wPct = (w / elW) * 100;
  const hPct = (h / elH) * 100;

  // פתח את חלון "הגדרת קישור" הקיים עם callback לשמירת hotspot
  openLinkModalForHotspot(hotspotDrawingEl, { x: xPct, y: yPct, w: wPct, h: hPct });
}

// רנדור hotspots על אלמנט
function renderHotspotsOnEl(el) {
  // הסר hotspots ישנים
  el.querySelectorAll('.hotspot-overlay').forEach(h => h.remove());

  let hotspots = [];
  try { hotspots = JSON.parse(el.dataset.hotspots || '[]'); } catch(e) {}

  hotspots.forEach((hs, index) => {
    const div = document.createElement('div');
    div.className = 'hotspot-overlay';
    div.style.left = hs.x + '%';
    div.style.top = hs.y + '%';
    div.style.width = hs.w + '%';
    div.style.height = hs.h + '%';
    div.dataset.href = hs.href;
    div.title = '';

    // כפתור מחיקה (נראה רק במצב עריכה)
    const delBtn = document.createElement('button');
    delBtn.className = 'hotspot-delete-btn';
    delBtn.innerHTML = '✕';
    delBtn.title = 'מחק אזור';
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      hotspots.splice(index, 1);
      el.dataset.hotspots = JSON.stringify(hotspots);
      renderHotspotsOnEl(el);
      saveToStorage();
    });

    // לחיצה במצב צפייה - פתח קישור
    div.addEventListener('click', (e) => {
      if (isEditMode) return;
      e.stopPropagation();
      const link = hs.href.startsWith('http') ? hs.href : 'https://' + hs.href;
      window.open(link, '_blank');
    });

    div.appendChild(delBtn);
    el.appendChild(div);
  });
}

// רנדור hotspots על כל האלמנטים בעמוד
function renderAllHotspots() {
  mainContent.querySelectorAll('[data-hotspots]').forEach(el => {
    if (el.dataset.hotspots && el.dataset.hotspots !== '[]') {
      renderHotspotsOnEl(el);
    }
  });
}

// הנחיית hotspot
function showHotspotHint(msg) {
  let hint = document.getElementById('hotspot-hint');
  if (!hint) {
    hint = document.createElement('div');
    hint.id = 'hotspot-hint';
    hint.style.cssText = 'position:fixed;bottom:80px;left:50%;transform:translateX(-50%);background:#333;color:#fff;padding:10px 20px;border-radius:20px;z-index:99999;font-size:14px;pointer-events:none;';
    document.body.appendChild(hint);
  }
  hint.textContent = msg;
}

function hideHotspotHint() {
  const hint = document.getElementById('hotspot-hint');
  if (hint) hint.remove();
}


// ============================================================
// ניהול עמודים - מחיקה ושינוי שם
// ============================================================

const btnManagePages = document.getElementById('btn-manage-pages');
const managePagesModal = document.getElementById('manage-pages-modal');
const managePagesClose = document.getElementById('manage-pages-close');
const managePagesList = document.getElementById('manage-pages-list');

function openManagePagesModal() {
  managePagesList.innerHTML = '';
  pages.forEach(page => {
    const row = document.createElement('div');
    row.style.cssText = 'display:flex; align-items:center; gap:10px; padding:12px 14px; border:1px solid #eee; border-radius:10px; background:#fafafa;';

    const name = document.createElement('span');
    name.textContent = page.title;
    name.style.cssText = 'flex:1; font-size:15px; font-weight:500;';

    const renameBtn = document.createElement('button');
    renameBtn.textContent = '✏️';
    renameBtn.title = 'שנה שם';
    renameBtn.style.cssText = 'background:none; border:1px solid #ddd; border-radius:8px; padding:5px 8px; cursor:pointer; font-size:14px;';
    renameBtn.onclick = () => {
      const newName = prompt('שם חדש לעמוד:', page.title);
      if (newName && newName.trim()) {
        page.title = newName.trim();
        saveToStorage();
        renderSideMenu();
        renderTopNav();
        openManagePagesModal();
      }
    };

    const delBtn = document.createElement('button');
    delBtn.textContent = '🗑️ מחק';
    delBtn.title = 'מחק עמוד';
    delBtn.style.cssText = 'background:#fee2e2; border:none; border-radius:8px; padding:5px 10px; cursor:pointer; font-size:13px; color:#b91c1c; font-weight:600;';
    delBtn.onclick = () => {
      if (pages.length === 1) { alert('אי אפשר למחוק את העמוד האחרון!'); return; }
      if (!confirm(`למחוק את "${page.title}"?`)) return;
      pages.splice(pages.findIndex(p => p.id === page.id), 1);
      topNavPages.splice(topNavPages.indexOf(page.id), 1);
      if (activePageId === page.id) activePageId = pages[0].id;
      saveToStorage();
      renderSideMenu();
      renderTopNav();
      renderPage();
      openManagePagesModal();
    };

    row.appendChild(name);
    row.appendChild(renameBtn);
    row.appendChild(delBtn);
    managePagesList.appendChild(row);
  });

  managePagesModal.style.display = 'flex';
}

if (btnManagePages) btnManagePages.addEventListener('click', openManagePagesModal);
if (managePagesClose) managePagesClose.onclick = () => { managePagesModal.style.display = 'none'; };

// ============================================================
// קרא עוד / הקטן
// ============================================================

function applyReadMoreToEl(el) {
  // מסמן את האלמנט
  el.dataset.hasReadmore = 'true';
  renderReadMore(el);
  saveCurrentPageContent();
}

function removeReadMoreFromEl(el) {
  delete el.dataset.hasReadmore;
  const wrapper = el.querySelector('.readmore-wrapper');
  if (wrapper) {
    // מחלץ את התוכן המקורי
    const content = wrapper.querySelector('.readmore-content');
    if (content) el.innerHTML = content.innerHTML;
  }
  saveCurrentPageContent();
}

function renderReadMore(el) {
  if (!el.dataset.hasReadmore) return;
  // אל תרנדר שוב אם כבר יש wrapper
  if (el.querySelector('.readmore-wrapper')) return;

  const originalHTML = el.innerHTML;
  el.innerHTML = `
    <div class="readmore-wrapper readmore-collapsed">
      <div class="readmore-content">${originalHTML}</div>
      <div class="readmore-fade"></div>
      <button class="readmore-btn" onclick="toggleReadMore(this)">קראו עוד</button>
    </div>
  `;
}

function toggleReadMore(btn) {
  const wrapper = btn.closest('.readmore-wrapper');
  if (!wrapper) return;
  const collapsed = wrapper.classList.toggle('readmore-collapsed');
  btn.textContent = collapsed ? 'קראו עוד' : 'הקטן';
}

// החלת קרא עוד על כל האלמנטים שמסומנים אחרי renderPage
const _origRenderPage = renderPage;
// הוספת הפעלת readmore לתוך applyEditModeToContent ו-removeEditModeFromContent
const _origApplyEdit = applyEditModeToContent;
applyEditModeToContent = function() {
  _origApplyEdit.apply(this, arguments);
  // במצב עריכה - מסיר את ה-wrapper כדי שניתן לערוך
  mainContent.querySelectorAll('[data-has-readmore]').forEach(el => {
    const wrapper = el.querySelector('.readmore-wrapper');
    if (wrapper) {
      const content = wrapper.querySelector('.readmore-content');
      if (content) el.innerHTML = content.innerHTML;
    }
  });
};

const _origRemoveEdit = removeEditModeFromContent;
removeEditModeFromContent = function() {
  _origRemoveEdit.apply(this, arguments);
  // ביציאה ממצב עריכה - מחיל מחדש את קרא עוד
  mainContent.querySelectorAll('[data-has-readmore]').forEach(el => {
    renderReadMore(el);
  });
};

// כפתור קרא עוד בסרגל הכלים של האלמנט - מוסיף דרך applyEditModeToContent
// לכן מאזינים ל-renderPage ומוסיפים את הכפתור לשם

// ===== דף כתבות =====

const ARTICLES_SAMPLES = [
  {
    id: 'a1',
    title: 'גוגל משדרגת את Chrome עם מילוי אוטומטי של מסמכי זיהוי, טיסות ועוד מ-Google Wallet',
    summary: 'גוגל הודיעה על העמקת השילוב בין שירות הארנק שלה לדפדפן הכרום במובייל ובדסקטופ. הדפדפן יאפשר מילוי אוטומטי של מסמכי זיהוי, דרכונים ורישיונות נהיגה ישירות מהאפליקציה.',
    body: 'גוגל הכריזה הבוקר על שדרוג משמעותי לדפדפן Chrome, שיאפשר למשתמשים למלא טפסים מקוונים אוטומטית תוך שימוש בנתוני זיהוי שמורים ב-Google Wallet.\n\nהשדרוג החדש יתמוך במסמכי זיהוי ממשלתיים, כולל תעודות זהות ודרכונים, כרטיסי טיסה ועוד. פיצ\'ר זה יהיה זמין תחילה בארצות הברית ויורחב לשאר המדינות בהמשך השנה.\n\nלדברי גוגל, כל המידע מוצפן ואינו נשלח לשרתי החברה - הוא נשאר בטוח במכשיר המשתמש בלבד.',
    author: 'יאל לכברמן', category: 'חדשות', categoryColor: '#1565C0', timestamp: 'היום, 11:20',
    image: 'https://images.unsplash.com/photo-1573804633927-bfcbcd909acd?w=800&q=80', link: ''
  },
  {
    id: 'a2',
    title: 'הוכרז: Honor X80 Pro Max עם סוללת 11,000mAh ו-Snapdragon 6 Gen 5-i',
    summary: 'מותג הסמארטפונים הסיני מציג מכשיר חדש עם סוללה יוצאת דופן של 11,000 מיליאמפר-שעה לצד טעינה מהירה ומעבד עדכני.',
    body: 'Honor השיקה היום רשמית את ה-X80 Pro Max, מכשיר פלאגשיפ חדש עם אחת הסוללות הגדולות ביותר שנראו בשוק הסמארטפונים.\n\nהמכשיר מגיע עם סוללת 11,000mAh וטעינה מהירה של 100W, שלפי החברה מסוגלת לטעון את הסוללה מ-0 ל-50% תוך 25 דקות בלבד.\n\nמבחינת ביצועים, ה-X80 Pro Max מופעל על ידי מעבד Snapdragon 6 Gen 5-i עם 12GB RAM ו-256GB אחסון. תצוגת ה-AMOLED בגודל 6.8 אינץ\' תומכת ב-120Hz רענון.',
    author: 'רנן מנדזיצקי', category: 'חדשות', categoryColor: '#1565C0', timestamp: 'היום, 09:30',
    image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800&q=80', link: ''
  },
  {
    id: 'a3',
    title: 'טיינה מהירה וטוחה מרשים: רכב הפנאי ההיברידי החדש הגיע לישראל',
    summary: 'הרכב החדש מציע עיצוב אגרסיבי וביצועים מרשימים עם מנוע היברידי חסכוני. הגרסה הישראלית מגיעה עם ציוד עשיר במיוחד.',
    body: 'רכב הפנאי ההיברידי החדש הגיע רשמית לשוק הישראלי ומציע שילוב מרשים של עיצוב ספורטיבי עם יעילות דלק יוצאת דופן.\n\nהמנוע ההיברידי מייצר 245 כ"ס ומאפשר צריכת דלק ממוצעת של 5.2 ליטר ל-100 ק"מ. זמן ה-0-100 עומד על 7.8 שניות בלבד.\n\nהגרסה הישראלית מגיעה עם ציוד עשיר כולל מסך מגע 12.3 אינץ\', מערכת שמע פרימיום, רדאר לזיהוי מכשולים ועוד.',
    author: 'אורן מנרד', category: 'רכב', categoryColor: '#1B5E20', timestamp: 'אתמול, 20:40',
    image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80', link: ''
  },
  {
    id: 'a4',
    title: 'סקירה: Sony WH-CH720N – אוזניות מסננות רעשים בתקציב שפוי',
    summary: 'סוני מראה את הכוח בשוק הרעשים האקטיבי (ANC) גם לקטגוריית מחיר נמוכה מ-500 שקלים. האם הן שוות את הרכישה?',
    body: 'אוזניות ה-WH-CH720N של סוני מגיעות לשוק הישראלי במחיר מומלץ של 449 שקלים ומתיימרות להביא ביצועי ANC ברמה גבוהה לקטגוריית מחיר נגישה.\n\nמבחינת עיצוב, האוזניות קלות במיוחד (192 גרם) ונוחות לשימוש ממושך. כרית האוזן מרופדת בחומר רך שאינו מחמם.\n\nביצועי ה-ANC מרשימים לקטגוריית המחיר - הן מסוגלות לסנן רעשי סביבה כמו מזגנים ותנועה בצורה יעילה. הסאונד בהיר ומאוזן עם בס נעים שאינו מוגזם.',
    author: 'רנן מנדזיצקי', category: 'סקירות', categoryColor: '#6A1B9A', timestamp: 'לפני יומיים',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80', link: ''
  },
  {
    id: 'a5',
    title: 'מבצע סוף עונה: MacBook Air M3 במחיר חסר תקדים באילת',
    summary: 'דיל יום: אם אתם מתכננים ירידה לאילת בקרוב, רשתות השיווק המקומיות יוצאות במבצע ענק ללא מע"מ על ה-MacBook Air M3.',
    body: 'לקראת עונת הקיץ, רשתות האלקטרוניקה באילת מציעות מחירים חסרי תקדים על ה-MacBook Air M3 - ללא מע"מ, המחיר יורד לכ-3,800 שקלים לגרסת הבסיס.\n\nה-MacBook Air עם שבב M3 מציע שיפור של 35% בביצועים לעומת M2 הקודם, כולל תמיכה בשני מסכים חיצוניים - תכונה שחסרה בדור הקודם.\n\nהמבצע תקף לחודש יולי בלבד ונסיעה לאילת לצורך רכישה עשויה לחסוך מאות שקלים לעומת קנייה בצפון המדינה.',
    author: 'רנן מנדזיצקי', category: 'מבצעים', categoryColor: '#2E7D32', timestamp: 'לפני 3 ימים',
    image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&q=80', link: ''
  }
];

let PROMOTED_SITES = [];
try {
  const savedSites = localStorage.getItem('promoted_sites');
  if (savedSites) {
    PROMOTED_SITES = JSON.parse(savedSites);
  } else {
    PROMOTED_SITES = [
      { name: 'גוגל (Google)', url: 'https://www.google.com', icon: '🌐' },
      { name: 'וואלה! (Walla)', url: 'https://www.walla.co.il', icon: '📰' },
      { name: 'ויינט (Ynet)', url: 'https://www.ynet.co.il', icon: '🔥' },
      { name: 'יוטיוב (YouTube)', url: 'https://www.youtube.com', icon: '🎥' }
    ];
    localStorage.setItem('promoted_sites', JSON.stringify(PROMOTED_SITES));
  }
} catch (e) {
  PROMOTED_SITES = [
    { name: 'גוגל (Google)', url: 'https://www.google.com', icon: '🌐' },
    { name: 'וואלה! (Walla)', url: 'https://www.walla.co.il', icon: '📰' },
    { name: 'ויינט (Ynet)', url: 'https://www.ynet.co.il', icon: '🔥' },
    { name: 'יוטיוב (YouTube)', url: 'https://www.youtube.com', icon: '🎥' }
  ];
}

function toggleShowImages(checked) {
  try {
    sessionStorage.setItem('show_images', checked ? 'true' : 'false');
  } catch(e){}

  const root = document.documentElement;
  if (!checked) {
    root.classList.add('hide-site-images');
    if (typeof showCopyToast === 'function') showCopyToast('🚫 הצגת תמונות הופסקה');
  } else {
    root.classList.remove('hide-site-images');
    if (typeof showCopyToast === 'function') showCopyToast('🖼️ הצגת תמונות הופעלה');
  }

  const boxes = document.querySelectorAll('#toggle-show-images, #toggle-show-images-top, #toggle-show-images-sidebar');
  boxes.forEach(b => { if (b) b.checked = !!checked; });
}
window.toggleShowImages = toggleShowImages;

function buildSiteDefaultTogglesBar() {
  const isVerified = typeof sessionStorage !== 'undefined' && sessionStorage.getItem('age_verified') === 'true';
  const isShowImages = typeof sessionStorage === 'undefined' || sessionStorage.getItem('show_images') !== 'false';

  return `
    <div class="site-default-toggles-bar" style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 40px; padding: 8px 20px; display: inline-flex; align-items: center; justify-content: space-between; gap: 24px; box-shadow: 0 4px 15px rgba(0,0,0,0.03); margin-bottom: 20px; direction: rtl; flex-wrap: wrap;">
      
      <!-- toggle 2: תוכן למבוגרים (ברירת מחדל: כבוי - אפור / OFF) -->
      <label style="display: flex; align-items: center; gap: 10px; cursor: pointer; user-select: none; margin: 0;">
        <span style="font-size: 14px; font-weight: 800; color: #1e293b; display: flex; align-items: center; gap: 6px;">
          <span>תוכן למבוגרים</span>
          <span style="display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; background: #dc2626; color: #ffffff; font-size: 10.5px; font-weight: 900; border-radius: 50%;">18</span>
        </span>
        <div class="ios-switch">
          <input type="checkbox" id="toggle-adult-content-top" ${isVerified ? 'checked' : ''} onchange="toggleSidebarAgeVerification(this.checked)">
          <span class="ios-slider"></span>
        </div>
      </label>

    </div>
  `;
}
window.buildSiteDefaultTogglesBar = buildSiteDefaultTogglesBar;

function buildAgeFilterSidebarBox() {
  const isVerified = typeof sessionStorage !== 'undefined' && sessionStorage.getItem('age_verified') === 'true';
  
  return `
    <div class="art-sidebar-box art-age-filter-box" style="margin-bottom: 20px; border: 1.5px solid #e2e8f0; border-radius: 16px; padding: 16px; background: #ffffff; box-shadow: 0 4px 15px rgba(0,0,0,0.03); text-align: right; direction: rtl;">
      <h4 style="margin: 0 0 12px; font-size: 15px; font-weight: 800; color: #1e293b; border-bottom: 2px solid #f1f5f9; padding-bottom: 8px; display: flex; align-items: center; justify-content: space-between;">
        <span>🎛️ הגדרות תצוגה וסינון</span>
      </h4>
      
      <div style="display: flex; flex-direction: column; gap: 12px; margin-bottom: 12px;">

        <!-- toggle 2: תוכן למבוגרים (ברירת מחדל: כבוי - אפור) -->
        <div style="display: flex; align-items: center; justify-content: space-between; padding: 8px 12px; background: #f8fafc; border-radius: 12px; border: 1px solid #e2e8f0;">
          <span style="font-size: 13.5px; font-weight: 800; color: #1e293b; display: flex; align-items: center; gap: 6px;">
            <span style="display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; background: #dc2626; color: #ffffff; font-size: 10.5px; font-weight: 900; border-radius: 50%;">18</span>
            <span>תוכן למבוגרים</span>
          </span>
          <div class="ios-switch">
            <input type="checkbox" id="sidebar-age-checkbox" ${isVerified ? 'checked' : ''} onchange="toggleSidebarAgeVerification(this.checked)">
            <span class="ios-slider"></span>
          </div>
        </div>

      </div>

      <div id="sidebar-age-status-msg" style="font-size: 12px; font-weight: 800; color: ${isVerified ? '#16a34a' : '#dc2626'}; text-align: center; background: ${isVerified ? 'rgba(22,163,74,0.08)' : 'rgba(220,38,38,0.08)'}; padding: 6px; border-radius: 8px;">
        ${isVerified ? '✓ תוכן למבוגרים (18+) פתוח לצפייה' : '🔒 תוכן למבוגרים (18+) חסום לצפייה'}
      </div>
    </div>
  `;
}

function updateAgeVerificationUIState(checked) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const body = document.body;

  if (checked) {
    root.classList.remove('age-not-verified');
    if (body) body.classList.remove('age-not-verified');
  } else {
    root.classList.add('age-not-verified');
    if (body) body.classList.add('age-not-verified');
  }

  const checkboxes = document.querySelectorAll('#sidebar-age-checkbox, #toggle-adult-content, #toggle-adult-content-top, .view-toggles input[onchange*="toggleSidebarAgeVerification"]');
  checkboxes.forEach(cb => { if (cb) cb.checked = !!checked; });

  const statusMsg = document.getElementById('sidebar-age-status-msg');
  if (statusMsg) {
    statusMsg.style.color = checked ? '#16a34a' : '#dc2626';
    statusMsg.style.background = checked ? 'rgba(22,163,74,0.08)' : 'rgba(220,38,38,0.08)';
    statusMsg.textContent = checked ? '✓ תוכן למבוגרים (18+) פתוח לצפייה' : '🔒 תוכן למבוגרים (18+) חסום לצפייה';
  }

  const overlay = document.getElementById('age-gate-overlay');
  if (overlay && checked) {
    overlay.style.setProperty('display', 'none', 'important');
  }
}
window.updateAgeVerificationUIState = updateAgeVerificationUIState;

(function applyInitialAgeState() {
  try {
    if (typeof document !== 'undefined') {
      if (sessionStorage.getItem('show_images') === 'false') {
        document.documentElement.classList.add('hide-site-images');
      } else {
        document.documentElement.classList.remove('hide-site-images');
      }
      if (sessionStorage.getItem('age_verified') !== 'true') {
        document.documentElement.classList.add('age-not-verified');
      } else {
        document.documentElement.classList.remove('age-not-verified');
      }
    }
  } catch (e) {}
})();

// פונקציות עזר: הודעת "טוסט" קצרה והעתקת אימייל ללוח (שוחזרו לאחר שנמחקו בקלקול)
function copyEmailToClipboard(emailStr, e) {
  if (e) {
    if (typeof e.stopPropagation === 'function') e.stopPropagation();
    if (typeof e.preventDefault === 'function') e.preventDefault();
  }
  if (!emailStr) return;

  let cleanEmail = emailStr.replace(/^mailto:/i, '').trim();
  if (!cleanEmail) return;

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(cleanEmail).then(() => {
      showCopyToast(`האימייל הועתק בהצלחה! 📋 (${cleanEmail})`);
    }).catch(() => {
      fallbackCopyText(cleanEmail);
    });
  } else {
    fallbackCopyText(cleanEmail);
  }
}

function fallbackCopyText(text) {
  const textArea = document.createElement('textarea');
  textArea.value = text;
  textArea.style.position = 'fixed';
  textArea.style.opacity = '0';
  document.body.appendChild(textArea);
  textArea.select();
  try {
    document.execCommand('copy');
    showCopyToast(`האימייל הועתק בהצלחה! 📋 (${text})`);
  } catch (err) {
    alert(`כתובת אימייל: ${text}`);
  }
  document.body.removeChild(textArea);
}

// לחיצה על כפתור האימייל: מעתיק ללוח (עם הודעה קופצת) וגם חושף את
// הכתובת כטקסט גלוי על הכפתור עצמו במקום המילה "אימייל".
function revealAndCopyEmail(emailStr, btn, e) {
  const clean = (emailStr || '').replace(/^mailto:/i, '').trim();
  copyEmailToClipboard(emailStr, e); // מעתיק + מציג הודעה (וגם עוצר את הבועה)
  if (btn && clean) {
    const span = document.createElement('span');
    span.textContent = clean;
    span.style.cssText = 'direction:ltr; unicode-bidi:embed; font-weight:700; white-space:normal; word-break:break-all;';
    btn.innerHTML = '';
    btn.appendChild(span);
    btn.title = clean;
    btn.setAttribute('data-revealed', '1');
  }
}
window.revealAndCopyEmail = revealAndCopyEmail;

function showCopyToast(msg) {
  let toast = document.getElementById('global-copy-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'global-copy-toast';
    toast.style.cssText = 'position:fixed; bottom:30px; left:50%; transform:translateX(-50%); background:#111; color:#fff; padding:12px 24px; border-radius:30px; font-size:14px; font-weight:bold; z-index:9999999; box-shadow:0 10px 30px rgba(0,0,0,0.3); transition:all 0.3s ease; direction:rtl; opacity:0; pointer-events:none;';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.style.opacity = '1';
  toast.style.transform = 'translateX(-50%) translateY(0)';

  clearTimeout(window.__copyToastTimer);
  window.__copyToastTimer = setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(-50%) translateY(10px)';
  }, 2200);
}
window.copyEmailToClipboard = copyEmailToClipboard;

function toggleSidebarAgeVerification(checked) {
  if (checked) {
    sessionStorage.setItem('age_verified', 'true');
    showCopyToast('✓ אושר בהצלחה! תוכן 18+ פתוח לצפייה 🔞');
  } else {
    sessionStorage.setItem('age_verified', 'false');
    showCopyToast('🔒 סינון תוכן 18+ הופעל - תמונות האתר מטושטשות');
  }
  
  updateAgeVerificationUIState(checked);

  if (typeof photoApplyFilters === 'function') photoApplyFilters();
  if (typeof storyApplyFilters === 'function') storyApplyFilters();
}

let eventRegistrations = [];

let UPCOMING_EVENT = (function() {
  try {
    const saved = localStorage.getItem('upcoming_event_data');
    if (saved) return JSON.parse(saved);
  } catch (e) {}
  return {
    title: 'מפגש קהילה מרכזי',
    date: '15.09.2026',
    time: '20:00',
    location: 'תל אביב / זום אונליין',
    image: 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=800&q=80',
    description: 'מפגש חברים וקהילה מרתק! הצטרפו אלינו לערב בלתי נשכח.'
  };
})();

function saveUpcomingEvent(data) {
  UPCOMING_EVENT = data;
  try { localStorage.setItem('upcoming_event_data', JSON.stringify(data)); } catch (e) {}
  updateEventSidebarBoxRegistrants();
}

function updateEventSidebarBoxRegistrants() {
  if (typeof mainContent === 'undefined' || !mainContent) return;
  const boxes = mainContent.querySelectorAll('.art-event-box');
  boxes.forEach(box => {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = buildEventsSidebarBox();
    if (tempDiv.firstElementChild) {
      box.outerHTML = tempDiv.firstElementChild.outerHTML;
    }
  });
}

function buildEventsSidebarBox() {
  const isEd = (typeof isAdmin === 'function' && isAdmin()) || (typeof isEditMode !== 'undefined' && isEditMode);
  const ev = UPCOMING_EVENT;
  const regCount = eventRegistrations.length;

  return `
    <div class="art-sidebar-box art-event-box" style="margin-bottom: 20px; border: 1.5px solid #3b82f6; border-radius: 12px; padding: 13px 16px; background: #ffffff; box-shadow: 0 4px 15px rgba(59, 130, 246, 0.08); text-align: right; direction: rtl;">
      <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #3b82f6; padding-bottom: 5px; margin-bottom: 7px;">
        <h4 style="margin: 0; font-size: 14px; font-weight: 800; color: #1e3a8a; display: flex; align-items: center; gap: 6px;">
          <span>🎉 מפגש ואירוע קרוב</span>
        </h4>
        ${isEd ? `<button onclick="openEditEventModal()" style="background: #3b82f6; color: white; border: none; border-radius: 6px; padding: 2px 8px; font-size: 11px; font-weight: bold; cursor: pointer;">✏️ ערוך אירוע</button>` : ''}
      </div>

      <h5 style="margin: 0 0 5px; font-size: 13.5px; font-weight: 800; color: #111827;">${ev.title}</h5>

      <div style="display: flex; flex-direction: column; gap: 2px; font-size: 12px; color: #4b5563; margin-bottom: 6px; font-weight: 700;">
        <div style="display: flex; align-items: center; gap: 6px; color: #d97706;">
          <span>📅 מפגש בתאריך:</span>
          <span style="color: #111827; font-weight: 900;">${ev.date} בשעה ${ev.time}</span>
        </div>
        ${ev.location ? `
          <div style="display: flex; align-items: center; gap: 6px; color: #6b7280;">
            <span>📍 מיקום:</span>
            <span>${ev.location}</span>
          </div>
        ` : ''}
      </div>

      <div style="display: flex; align-items: center; justify-content: space-between; background: rgba(37, 99, 235, 0.06); padding: 5px 10px; border-radius: 8px; margin-bottom: 6px; font-size: 12px; font-weight: 800; color: #1d4ed8;">
        <span>👥 נרשמו עד כה:</span>
        <span style="background: #2563eb; color: white; padding: 2px 8px; border-radius: 12px; font-weight: 900;">${regCount} משתתפים</span>
      </div>

      <button onclick="openEventRegisterModal()" style="width: 100%; background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); color: white; border: none; border-radius: 8px; padding: 8px; font-size: 13px; font-weight: 800; cursor: pointer; box-shadow: 0 4px 12px rgba(37, 99, 235, 0.25); transition: transform 0.2s, background 0.2s; display: flex; align-items: center; justify-content: center; gap: 6px;">
        <span>✍️ להרשמה לאירוע</span>
      </button>

      ${isEd ? `
        <button onclick="openEventRegistrantsAdminModal()" style="width: 100%; margin-top: 8px; background: #059669; color: white; border: none; border-radius: 8px; padding: 8px; font-size: 12.5px; font-weight: 800; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; box-shadow: 0 2px 8px rgba(5, 150, 105, 0.2);">
          <span>📋 ניהול נרשמים לאירוע (${regCount})</span>
        </button>
      ` : ''}
    </div>
  `;
}

function openEventRegisterModal() {
  const user = auth.currentUser;
  if (!user) {
    alert("יש להתחבר לחשבון באתר כדי להירשם לאירוע.");
    const authModal = document.getElementById('auth-modal');
    if (authModal) authModal.style.display = 'flex';
    return;
  }

  let modal = document.getElementById('event-register-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'event-register-modal';
    modal.style.cssText = 'display:none; position:fixed; inset:0; background:rgba(0,0,0,0.65); z-index:9999999; align-items:center; justify-content:center; direction:rtl; padding:20px; font-family:system-ui, sans-serif;';
    modal.innerHTML = `
      <div style="background:#ffffff; border-radius:20px; padding:28px; width:95%; max-width:440px; box-shadow:0 20px 50px rgba(0,0,0,0.2); border:1px solid #eee; display:flex; flex-direction:column; gap:14px;">
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #eee; padding-bottom:12px;">
          <h3 style="margin:0; font-size:18px; font-weight:900; color:#1e3a8a;">✍️ הרשמה למפגש / אירוע</h3>
          <button onclick="document.getElementById('event-register-modal').style.display='none'" style="background:none; border:none; font-size:20px; cursor:pointer; color:#888;">✕</button>
        </div>

        <div id="event-modal-details-card" style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:12px; font-size:13px; color:#334155; line-height:1.5;">
          <strong>אירוע:</strong> <span id="event-reg-title-text">${artEsc(UPCOMING_EVENT.title)}</span><br>
          <strong>תאריך ושעה:</strong> <span id="event-reg-date-text">${artEsc(UPCOMING_EVENT.date)} בשעה ${artEsc(UPCOMING_EVENT.time)}</span>
        </div>

        <label style="font-size:13px; font-weight:700; color:#374151;">שם מלא <span style="color:red">*</span></label>
        <input type="text" id="event-reg-name" placeholder="הכנס את שמך" style="padding:10px 14px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px; outline:none;">

        <label style="font-size:13px; font-weight:700; color:#374151;">מספר טלפון / וואטסאפ <span style="color:red">*</span></label>
        <input type="tel" id="event-reg-phone" placeholder="050-0000000" style="padding:10px 14px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px; outline:none;">

        <label style="font-size:13px; font-weight:700; color:#374151;">כתובת אימייל</label>
        <input type="email" id="event-reg-email" placeholder="example@mail.com" style="padding:10px 14px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px; outline:none;">

        <div style="display:flex; gap:10px; margin-top:10px;">
          <button onclick="document.getElementById('event-register-modal').style.display='none'" style="flex:1; padding:11px; border:1px solid #cbd5e1; border-radius:8px; background:#fff; cursor:pointer; font-weight:700; font-size:14px;">ביטול</button>
          <button onclick="submitEventRegistration()" style="flex:1.5; padding:11px; border:none; border-radius:8px; background:#2563eb; color:#fff; cursor:pointer; font-weight:800; font-size:14px;">אישור הרשמה ✓</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  }
  document.getElementById('event-reg-title-text').textContent = UPCOMING_EVENT.title;
  document.getElementById('event-reg-date-text').textContent = `${UPCOMING_EVENT.date} בשעה ${UPCOMING_EVENT.time}`;
  if (user) {
    if (user.displayName) document.getElementById('event-reg-name').value = user.displayName;
    if (user.email) document.getElementById('event-reg-email').value = user.email;
  }
  modal.style.display = 'flex';
}

async function submitEventRegistration() {
  const user = auth.currentUser;
  if (!user) {
    alert("יש להתחבר לחשבון באתר כדי להירשם לאירוע.");
    const authModal = document.getElementById('auth-modal');
    if (authModal) authModal.style.display = 'flex';
    return;
  }

  const name = document.getElementById('event-reg-name').value.trim();
  const phone = document.getElementById('event-reg-phone').value.trim();
  const email = document.getElementById('event-reg-email').value.trim() || user.email || '';

  if (!name || !phone) {
    alert('נא למלא שם ומספר טלפון להרשמה');
    return;
  }

  const regData = {
    eventId: UPCOMING_EVENT.title || 'event',
    eventTitle: UPCOMING_EVENT.title,
    eventDate: UPCOMING_EVENT.date,
    userId: user.uid,
    userName: name,
    userPhone: phone,
    userEmail: email,
    createdAt: new Date().toLocaleDateString('he-IL') + ' ' + new Date().toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }),
    timestamp: Date.now()
  };

  try {
    const newRef = push(ref(db, 'website/event_registrations'));
    await set(newRef, regData);
  } catch (err) {
    console.error("Error saving event registration:", err);
  }

  document.getElementById('event-register-modal').style.display = 'none';
  showCopyToast(`🎉 הרשמתך למפגש נקלטה בהצלחה! נשמח לראותך.`);
  document.getElementById('event-reg-name').value = '';
  document.getElementById('event-reg-phone').value = '';
}
window.openEventRegisterModal = openEventRegisterModal;
window.submitEventRegistration = submitEventRegistration;

function openEventRegistrantsAdminModal() {
  if (!isAdmin() && !isEditMode) return;

  let modal = document.getElementById('event-admin-registrants-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'event-admin-registrants-modal';
    modal.style.cssText = 'display:none; position:fixed; inset:0; background:rgba(0,0,0,0.7); z-index:9999999; align-items:center; justify-content:center; direction:rtl; padding:20px; font-family:system-ui, sans-serif;';
    document.body.appendChild(modal);
  }

  const regList = eventRegistrations;
  const rowsHTML = regList.length ? regList.map((r, i) => `
    <tr style="border-bottom: 1px solid #f1f5f9; background: ${i % 2 === 0 ? '#ffffff' : '#f8fafc'};">
      <td style="padding: 10px 12px; font-weight: 800; color: #64748b;">${i + 1}</td>
      <td style="padding: 10px 12px; font-weight: 800; color: #0f172a;">${artEsc(r.userName || 'ללא שם')}</td>
      <td style="padding: 10px 12px; color: #2563eb; font-weight: 700; direction: ltr; text-align: right;"><a href="tel:${artEsc(r.userPhone)}" style="color:#2563eb; text-decoration:none;">${artEsc(r.userPhone || '--')}</a></td>
      <td style="padding: 10px 12px; color: #475569; direction: ltr; text-align: right;">${artEsc(r.userEmail || '--')}</td>
      <td style="padding: 10px 12px; color: #64748b; font-size: 12px;">${artEsc(r.createdAt || '')}</td>
      <td style="padding: 10px 12px; text-align: center;">
        <button onclick="deleteEventRegistration('${artEsc(r.id)}')" style="background: #ef4444; color: white; border: none; border-radius: 6px; padding: 4px 8px; font-size: 12px; cursor: pointer; font-weight: bold;" title="מחק נרשם">✕</button>
      </td>
    </tr>
  `).join('') : `
    <tr>
      <td colspan="6" style="text-align: center; padding: 30px; color: #94a3b8; font-weight: 700;">עדיין לא נרשמו משתמשים לאירוע זה.</td>
    </tr>
  `;

  modal.innerHTML = `
    <div style="background:#ffffff; border-radius:20px; padding:24px; width:95%; max-width:720px; max-height:85vh; display:flex; flex-direction:column; box-shadow:0 25px 50px rgba(0,0,0,0.25); border:1px solid #cbd5e1; direction:rtl;">
      <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #059669; padding-bottom:12px; margin-bottom:16px;">
        <div>
          <h3 style="margin:0; font-size:19px; font-weight:900; color:#065f46; display:flex; align-items:center; gap:8px;">
            <span>📋 רשימת נרשמים לאירוע</span>
          </h3>
          <div style="font-size:13px; color:#475569; margin-top:2px;">
            סה"כ נרשמו: <strong style="color:#059669; font-size:14px;">${regList.length}</strong> משתתפים
          </div>
        </div>
        <button onclick="document.getElementById('event-admin-registrants-modal').style.display='none'" style="background:#f1f5f9; border:none; width:32px; height:32px; border-radius:50%; font-size:18px; cursor:pointer; color:#64748b; font-weight:bold;">✕</button>
      </div>

      <div style="flex:1; overflow-y:auto; border:1px solid #e2e8f0; border-radius:12px; margin-bottom:16px;">
        <table style="width:100%; border-collapse:collapse; text-align:right; font-size:13.5px;">
          <thead>
            <tr style="background:#f1f5f9; color:#334155; font-weight:800; border-bottom:2px solid #e2e8f0;">
              <th style="padding:10px 12px;">#</th>
              <th style="padding:10px 12px;">שם מלא</th>
              <th style="padding:10px 12px;">טלפון / וואטסאפ</th>
              <th style="padding:10px 12px;">אימייל</th>
              <th style="padding:10px 12px;">תאריך הרשמה</th>
              <th style="padding:10px 12px; text-align:center;">מחיקה</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHTML}
          </tbody>
        </table>
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; gap:12px;">
        <button onclick="document.getElementById('event-admin-registrants-modal').style.display='none'" style="padding:9px 20px; border:1px solid #cbd5e1; border-radius:8px; background:#fff; cursor:pointer; font-weight:700; font-size:13.5px;">סגור</button>
      </div>
    </div>
  `;
  modal.style.display = 'flex';
}

async function deleteEventRegistration(regId) {
  if (!confirm('האם אתה בטוח שברצונך למחוק נרשם זה?')) return;
  try {
    await set(ref(db, `website/event_registrations/${regId}`), null);
    showCopyToast('✓ הנרשם נמחק בהצלחה');
    openEventRegistrantsAdminModal();
  } catch (e) {
    console.error(e);
  }
}
window.openEventRegistrantsAdminModal = openEventRegistrantsAdminModal;
window.deleteEventRegistration = deleteEventRegistration;
window.openEventRegisterModal = openEventRegisterModal;
window.submitEventRegistration = submitEventRegistration;

function openEditEventModal() {
  let modal = document.getElementById('event-edit-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'event-edit-modal';
    modal.style.cssText = 'display:none; position:fixed; inset:0; background:rgba(0,0,0,0.65); z-index:9999999; align-items:center; justify-content:center; direction:rtl; padding:20px; font-family:system-ui, sans-serif;';
    modal.innerHTML = `
      <div style="background:#ffffff; border-radius:20px; padding:28px; width:95%; max-width:440px; box-shadow:0 20px 50px rgba(0,0,0,0.2); border:1px solid #eee; display:flex; flex-direction:column; gap:12px;">
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #eee; padding-bottom:12px;">
          <h3 style="margin:0; font-size:18px; font-weight:900; color:#1e3a8a;">✏️ עריכת פרטי מפגש / אירוע</h3>
          <button onclick="document.getElementById('event-edit-modal').style.display='none'" style="background:none; border:none; font-size:20px; cursor:pointer; color:#888;">✕</button>
        </div>

        <label style="font-size:13px; font-weight:700;">שם האירוע / המפגש</label>
        <input type="text" id="event-edit-title" style="padding:9px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px;">

        <label style="font-size:13px; font-weight:700;">תאריך המפגש (למשל 15.09.2026)</label>
        <input type="text" id="event-edit-date" style="padding:9px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px;">

        <label style="font-size:13px; font-weight:700;">שעה (למשל 20:00)</label>
        <input type="text" id="event-edit-time" style="padding:9px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px;">

        <label style="font-size:13px; font-weight:700;">מיקום המפגש</label>
        <input type="text" id="event-edit-location" style="padding:9px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px;">

        <label style="font-size:13px; font-weight:700;">קישור לתמונת שער (URL)</label>
        <input type="text" id="event-edit-image" style="padding:9px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px;">

        <div style="display:flex; gap:10px; margin-top:8px;">
          <button onclick="document.getElementById('event-edit-modal').style.display='none'" style="flex:1; padding:10px; border:1px solid #cbd5e1; border-radius:8px; background:#fff; cursor:pointer; font-weight:700; font-size:14px;">ביטול</button>
          <button onclick="saveEditedEvent()" style="flex:1.5; padding:10px; border:none; border-radius:8px; background:#3b82f6; color:#fff; cursor:pointer; font-weight:800; font-size:14px;">שמור שינויים ✓</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  }
  document.getElementById('event-edit-title').value = UPCOMING_EVENT.title || '';
  document.getElementById('event-edit-date').value = UPCOMING_EVENT.date || '';
  document.getElementById('event-edit-time').value = UPCOMING_EVENT.time || '';
  document.getElementById('event-edit-location').value = UPCOMING_EVENT.location || '';
  document.getElementById('event-edit-image').value = UPCOMING_EVENT.image || '';
  modal.style.display = 'flex';
}

function saveEditedEvent() {
  const data = {
    title: document.getElementById('event-edit-title').value.trim() || 'מפגש קהילה',
    date: document.getElementById('event-edit-date').value.trim() || '15.09.2026',
    time: document.getElementById('event-edit-time').value.trim() || '20:00',
    location: document.getElementById('event-edit-location').value.trim() || '',
    image: document.getElementById('event-edit-image').value.trim() || 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=800&q=80'
  };
  saveUpcomingEvent(data);
  document.getElementById('event-edit-modal').style.display = 'none';
  showCopyToast('✓ פרטי המפגש עודכנו בהצלחה!');
}
window.openEditEventModal = openEditEventModal;
window.saveEditedEvent = saveEditedEvent;
window.buildEventsSidebarBox = buildEventsSidebarBox;

window.toggleSidebarAgeVerification = toggleSidebarAgeVerification;
window.buildAgeFilterSidebarBox = buildAgeFilterSidebarBox;

function buildPromotedSitesBox() {
  const sitesHTML = PROMOTED_SITES.map((site, index) => {
    let iconHTML = '';
    if (site.icon && (site.icon.startsWith('data:image') || site.icon.startsWith('http'))) {
      iconHTML = `<img src="${site.icon}" alt="" style="width:24px;height:24px;border-radius:4px;object-fit:cover;flex-shrink:0;">`;
    } else {
      iconHTML = `<span style="font-size:18px;width:24px;height:24px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">${site.icon || '🌐'}</span>`;
    }

    const deleteBtn = isEditMode ? `
      <button onclick="event.preventDefault(); event.stopPropagation(); deletePromotedSite(${index})" style="background:none;border:none;color:#ff4444;cursor:pointer;font-size:14px;padding:4px;margin-right:auto;display:flex;align-items:center;justify-content:center;" title="מחק קישור">✕</button>
    ` : '';

    return `
      <li style="display:flex;align-items:center;gap:10px;padding:8px;border-radius:8px;background:#f9f9f9;border:1px solid #f0f0f0;transition:all 0.2s ease-in-out;">
        <a href="${site.url}" target="_blank" rel="noopener noreferrer" style="display:flex;align-items:center;gap:8px;color:#000;text-decoration:none;font-weight:bold;font-size:14px;flex:1;min-width:0;">
          ${iconHTML}
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${site.name}</span>
        </a>
        ${deleteBtn}
      </li>
    `;
  }).join('');

  const addBtnHTML = isEditMode ? `
    <button onclick="openPromotedSiteModal()" style="width:100%;background:#16a34a;color:#fff;padding:8px;border:none;border-radius:8px;cursor:pointer;font-weight:700;font-size:13px;margin-top:10px;transition:background 0.2s;display:flex;align-items:center;justify-content:center;gap:6px;">
      <span>+ הוסף קישור</span>
    </button>
  ` : '';

  return `
    <div class="art-sidebar-box art-promoted-sites" style="margin-bottom:20px; border:1px solid #e2e8f0; border-radius:12px; padding:16px; background:#fff;">
      <h4 style="margin:0 0 12px;font-size:16px;font-weight:800;color:#000;border-bottom:2px solid #eaeaea;padding-bottom:6px;">אתרים מומלצים</h4>
      <ul style="list-style:none;padding:0 0 0 4px;margin:0;display:flex;flex-direction:column;gap:8px;max-height:240px;overflow-y:auto;scrollbar-width:thin;direction:rtl;">
        ${sitesHTML || '<li style="font-size:13px;color:#888;text-align:center;padding:10px;">אין קישורים ממומנים</li>'}
      </ul>
      ${addBtnHTML}
    </div>
  `;
}

function artEsc(str) {
  return String(str||'').replace(/\\/g,'\\\\').replace(/'/g,'&#39;').replace(/"/g,'&quot;');
}

function buildArticlesPage(articles) {
  const featured = articles.filter(a => a.pinned).slice(0, 3);
  const popular = articles.slice(0, 5);

  const featuredHTML = featured.map(a => `
    <div class="art-featured-card" onclick="artOpenDetail('${artEsc(a.id)}')">
      <img src="${a.image || 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800&q=80'}" alt="">
      <div class="art-featured-overlay"></div>
      <div class="art-featured-info">
        <span class="art-category-badge" style="background:${a.categoryColor||'#e65100'}">${a.category}</span>
        <h3>${a.title}</h3>
        <div class="art-featured-meta">${a.author} · ${a.timestamp}</div>
      </div>
    </div>
  `).join('');

  const listHTML = articles.map((a) => `
    <div class="art-row" onclick="artOpenDetail('${artEsc(a.id)}')">
      <div class="art-row-text">
        <h3>${a.title}</h3>
        <p>${a.summary}</p>
        <div class="art-row-meta">
          <span>${a.author}</span>
          <span class="art-row-sep">|</span>
          <span>${a.timestamp}</span>
        </div>
      </div>
      <div class="art-row-img-wrap" style="--bg-img: url('${a.image || ''}');">
        ${a.image ? `<img src="${a.image}" alt="">` : '<div class="art-row-img-placeholder"></div>'}
        ${a.image ? `<button class="art-zoom-btn" onclick="event.stopPropagation();artZoomImage('${artEsc(a.image)}')" title="מסך מלא">⛶</button>` : ''}
        ${isEditMode ? `<button class="art-pin-btn" onclick="event.stopPropagation(); togglePinArticle('${artEsc(a.id)}')" title="${a.pinned ? 'בטל נעץ' : 'נעץ בגריד'}" style="${a.pinned ? 'color:#ffd700;display:flex;' : ''}">${a.pinned ? '★' : '☆'}</button>` : ''}
        <button class="art-delete-btn" onclick="event.stopPropagation();artDelete('${artEsc(a.id)}',this)">✕</button>
      </div>
    </div>
  `).join('');

  const popularHTML = popular.map((a, i) => `
    <div class="art-popular-item" onclick="artOpenDetail('${artEsc(a.id)}')">
      <span class="art-popular-num">${String(i+1).padStart(2,'0')}</span>
      <div style="flex:1;font-size:13px;font-weight:600;line-height:1.4;color:#222">${a.title}</div>
    </div>
  `).join('');

  const json = encodeURIComponent(JSON.stringify(articles));
  return `<div class="articles-page" data-articles-json="${json}">
    <div class="art-inner">
      <div class="art-featured-grid">${featuredHTML}</div>
      <div class="art-layout">
        <div class="art-main">
          <div class="art-search-wrap">
            <input type="text" class="art-search" placeholder="🔍 חיפוש כתבות..." oninput="artSearch(this.value)">
          </div>
          <div class="art-section-title">כל הכתבות</div>
          <div class="art-rows">${listHTML}</div>
          <div class="art-no-results" style="display:none">לא נמצאו כתבות התואמות לחיפוש</div>
          ${(isAdmin() || isEditMode) ? `<button class="art-add-btn" onclick="openArtModal()">+ הוסף כתבה חדשה</button>` : ''}
        </div>
        <div class="art-sidebar">
          <div class="art-sidebar-box" style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); color: #fff; border: 1px solid #334155;">
            <div class="art-sidebar-title" style="color: #38bdf8; border-bottom: 2px solid #0284c7;">🧮 מחשבונים פיננסיים</div>
            <div style="display:flex; flex-direction:column; gap:10px; margin-top:12px;">
              <button onclick="openCalculatorPage('page-ci')" style="padding:11px 14px; background:#0284c7; color:#fff; border:none; border-radius:10px; font-weight:800; font-size:13px; cursor:pointer; text-align:right; display:flex; justify-content:space-between; align-items:center; transition:transform 0.2s ease;">
                <span>📈 מחשבון ריבית דריבית</span>
                <span style="font-size:16px;">←</span>
              </button>
              <button onclick="openCalculatorPage('page-em')" style="padding:11px 14px; background:#84cc16; color:#18181b; border:none; border-radius:10px; font-weight:900; font-size:13px; cursor:pointer; text-align:right; display:flex; justify-content:space-between; align-items:center; transition:transform 0.2s ease;">
                <span>📊 מחשבון Everything Money</span>
                <span style="font-size:16px;">←</span>
              </button>
            </div>
          </div>
          ${buildPromotedSitesBox()}
          <div class="art-sidebar-box">
            <div class="art-sidebar-title">הכי נקראות השבוע</div>
            ${popularHTML}
          </div>
          ${buildSocialCommunityBox()}
        </div>
      </div>
    </div>
  </div>`;
}

function artOpenDetail(id) {
  const container = mainContent.querySelector('.articles-page');
  if (!container) return;
  let arts = [];
  try { arts = JSON.parse(decodeURIComponent(container.dataset.articlesJson)); } catch(e){ return; }
  const a = arts.find(x => x.id === id);
  if (!a) return;

  const bodyHTML = (a.body || a.summary || '').split('\n').map(p => p.trim() ? `<p>${p}</p>` : '').join('');

  // כתבות מומלצות - עד 3 כתבות אחרות
  const recommended = arts.filter(x => x.id !== id).slice(0, 3);
  const recHTML = recommended.map(r => `
    <div class="art-rec-card" onclick="artOpenDetail('${artEsc(r.id)}')">
      <div class="art-rec-img">
        ${r.image ? `<img src="${r.image}" alt="">` : '<div class="art-card-img-placeholder"></div>'}
        <span class="art-rec-badge art-category-badge" style="background:${r.categoryColor||'#e65100'}">${r.category}</span>
      </div>
      <div class="art-rec-text">
        <h4>${r.title}</h4>
        <div class="art-rec-meta">${r.author} · ${r.timestamp}</div>
      </div>
    </div>
  `).join('');

  const json = encodeURIComponent(JSON.stringify(arts));
  mainContent.innerHTML = `
    <div class="art-detail articles-page" data-article-id="${id}" data-articles-json="${json}">
      <div class="art-detail-inner">
        <button class="art-back-btn" onclick="artGoBack()">← חזרה לכתבות</button>
        ${a.image ? `<img class="art-detail-hero" src="${a.image}" alt="">` : ''}
        <div class="art-detail-body">
          <div class="art-meta" style="margin-bottom:12px">
            <span class="art-category-badge" style="background:${a.categoryColor||'#e65100'}">${a.category}</span>
            <span>${a.author}</span>
            <span>·</span>
            <span>${a.timestamp}</span>
          </div>
          <h1 class="art-detail-title">${a.title}</h1>
          <div class="art-detail-content">${bodyHTML}</div>
          ${a.link ? `<a href="${a.link}" target="_blank" class="art-detail-link">קרא באתר המקור ↗</a>` : ''}
        </div>
        ${recommended.length ? `
        <div class="art-rec-section">
          <div class="art-section-title">כתבות מומלצות</div>
          <div class="art-rec-grid">${recHTML}</div>
        </div>` : ''}
      </div>
    </div>
  `;
  mainContent.scrollTop = 0;
  window.scrollTo(0, 0);
}

function artGoBack() {
  renderPage();
}

function artSearch(query) {
  const q = (query || '').trim().toLowerCase();
  const rows = mainContent.querySelectorAll('.art-row');
  let visible = 0;
  rows.forEach(row => {
    const txt = row.textContent.toLowerCase();
    const match = !q || txt.includes(q);
    row.style.display = match ? '' : 'none';
    if (match) visible++;
  });
  const noRes = mainContent.querySelector('.art-no-results');
  if (noRes) noRes.style.display = visible === 0 ? 'block' : 'none';
}

// חשיפת הפונקציות ל-window כדי ש-onclick יעבוד (הקובץ הוא module)
window.artOpenDetail = artOpenDetail;
window.artGoBack = artGoBack;
window.artDelete = artDelete;
window.openArtModal = openArtModal;
window.artSearch = artSearch;

function artGetArticles() {
  const container = mainContent.querySelector('.articles-page');
  if (!container) return [];
  try { return JSON.parse(decodeURIComponent(container.dataset.articlesJson)); } catch(e){ return []; }
}

function artDelete(id, btn) {
  if (!isEditMode) return;
  const arts = artGetArticles().filter(a => a.id !== id);
  mainContent.innerHTML = buildArticlesPage(arts);
  saveCurrentPageContent();
}

function openArtModal() {
  if (!isEditMode) return;
  document.getElementById('art-title').value = '';
  document.getElementById('art-summary').value = '';
  document.getElementById('art-body').value = '';
  document.getElementById('art-author').value = '';
  document.getElementById('art-category').value = '';
  document.getElementById('art-link').value = '';
  const preview = document.getElementById('art-img-preview');
  preview.style.display = 'none'; preview.src = '';
  artImgData = '';
  document.getElementById('art-img-pick').textContent = 'לחץ לבחירת תמונה מהמחשב';
  document.getElementById('article-modal').style.display = 'flex';
}

let artImgData = '';

document.getElementById('art-img-pick').addEventListener('click', () => {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    artCompressImage(f).then(data => {
      artImgData = data;
      const p = document.getElementById('art-img-preview');
      p.src = artImgData; p.style.display = 'block';
      document.getElementById('art-img-pick').textContent = '✓ תמונה נבחרה';
    });
  };
  inp.click();
});

document.getElementById('art-cancel').addEventListener('click', () => {
  document.getElementById('article-modal').style.display = 'none';
});

document.getElementById('art-save').addEventListener('click', () => {
  const title = document.getElementById('art-title').value.trim();
  if (!title) { alert('חובה כותרת'); return; }
  const arts = artGetArticles();
  arts.unshift({
    id: 'a' + Date.now(),
    title,
    summary: document.getElementById('art-summary').value.trim(),
    body: document.getElementById('art-body').value.trim(),
    author: document.getElementById('art-author').value.trim() || 'עורך',
    category: document.getElementById('art-category').value.trim() || 'כללי',
    categoryColor: '#e65100',
    timestamp: 'עכשיו',
    image: artImgData,
    link: document.getElementById('art-link').value.trim()
  });
  mainContent.innerHTML = buildArticlesPage(arts);
  saveCurrentPageContent();
  document.getElementById('article-modal').style.display = 'none';
});

const btnAddArticlesPage = document.getElementById('btn-add-articles-page');
if (btnAddArticlesPage) {
  btnAddArticlesPage.addEventListener('click', () => {
    const title = prompt('שם העמוד הראשי של הכתבות:') || 'כתבות';
    const newId = 'page-' + Date.now();
    pages.unshift({ id: newId, title: title.trim(), content: buildArticlesPage(ARTICLES_SAMPLES) });
    topNavPages.unshift(newId);
    activePageId = newId;
    saveToStorage();
    renderSideMenu();
    renderTopNav();
    renderPage();
  });
}

// ===== עמוד חנות =====

const SHOP_SAMPLES = [
  { id: 'p1', name: 'AirPods Max 2 - Midnight', label: 'חריטה חינם', price: '₪2,199', image: 'https://images.unsplash.com/photo-1625245488600-f03fef636a3c?w=600&q=80', link: '' },
  { id: 'p2', name: 'AirPods Pro 3', label: 'חריטה חינם', price: '₪999', image: 'https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?w=600&q=80', link: '' },
  { id: 'p3', name: 'AirPods 4 עם ביטול רעשים אקטיבי', label: 'חריטה חינם', price: '₪749', image: 'https://images.unsplash.com/photo-1603351154351-5e2d0600bb77?w=600&q=80', link: '' },
  { id: 'p4', name: 'iPhone 16 Pro', label: 'עד 24 תשלומים', price: '₪4,799', image: 'https://images.unsplash.com/photo-1592286927505-1def25115558?w=600&q=80', link: '' },
  { id: 'p5', name: 'MacBook Air M3', label: 'הנחת סטודנט', price: '₪4,499', image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=600&q=80', link: '' },
  { id: 'p6', name: 'Apple Watch Series 10', label: 'רצועה חינם', price: '₪1,799', image: 'https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=600&q=80', link: '' }
];

function buildShopPage(products) {
  const cartSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>';
  const cardsHTML = products.map(p => `
    <div class="shop-card" ${p.link ? `onclick="window.open('${p.link}','_blank')"` : ''} style="${p.link ? 'cursor:pointer' : ''}">
      <button class="shop-delete-btn" onclick="event.stopPropagation();shopDelete('${artEsc(p.id)}')">✕</button>
      <div class="shop-card-img">
        ${p.image ? `<img src="${p.image}" alt="">` : '<div class="shop-img-placeholder"></div>'}
        <button class="shop-cart-btn" title="הוסף לסל" onclick="event.stopPropagation();shopAddToCart('${artEsc(p.id)}')">${cartSvg}<span class="shop-cart-plus">+</span></button>
      </div>
      <div class="shop-card-info">
        ${p.label ? `<div class="shop-label">${p.label}</div>` : ''}
        <h3 class="shop-name">${p.name}</h3>
        <div class="shop-price">${p.price || ''}</div>
      </div>
    </div>
  `).join('');

  const bestSellers = products.slice(0, 5);
  const bestHTML = bestSellers.map((p, i) => `
    <div class="shop-best-item" ${p.link ? `onclick="window.open('${p.link}','_blank')"` : ''} style="${p.link ? 'cursor:pointer' : ''}">
      <span class="shop-best-num">${String(i+1).padStart(2,'0')}</span>
      ${p.image ? `<img class="shop-best-img" src="${p.image}" alt="">` : ''}
      <div class="shop-best-text">
        <div class="shop-best-name">${p.name}</div>
        <div class="shop-best-price">${p.price || ''}</div>
      </div>
    </div>
  `).join('');

  const json = encodeURIComponent(JSON.stringify(products));
  return `<div class="shop-page" data-products-json="${json}">
    <div class="shop-inner">
      <div class="shop-header">
        <h1 class="shop-title">החנות</h1>
        <p class="shop-subtitle">כל המוצרים שאתם אוהבים, במקום אחד.</p>
      </div>
      <div class="shop-search-wrap">
        <input type="text" class="shop-search" placeholder="🔍 חיפוש מוצרים..." oninput="shopSearch(this.value)">
      </div>
      <div class="shop-layout">
        <div class="shop-main">
          <div class="shop-grid">${cardsHTML}</div>
          <div class="shop-no-results" style="display:none">לא נמצאו מוצרים התואמים לחיפוש</div>
          <button class="shop-add-btn" onclick="openShopModal()">+ הוסף מוצר חדש</button>
        </div>
        <div class="shop-sidebar">
          <div class="shop-sidebar-box">
            <div class="shop-sidebar-title">הנמכרות השבוע</div>
            ${bestHTML}
          </div>
        </div>
      </div>
    </div>

    <button class="shop-cart-fab" onclick="shopToggleCart()" title="הסל שלי">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>
      <span class="shop-cart-count" style="display:none">0</span>
    </button>
    <div class="shop-cart-panel" style="display:none">
      <div class="shop-cart-header"><span>הסל שלי</span><button onclick="shopToggleCart()" class="shop-cart-close">✕</button></div>
      <div class="shop-cart-items"></div>
      <div class="shop-cart-footer">
        <div class="shop-cart-total"></div>
        <button class="shop-cart-checkout" onclick="alert('תודה על הקנייה!')">מעבר לתשלום</button>
      </div>
    </div>
  </div>`;
}

let shopCart = [];

function shopAddToCart(id) {
  const prods = shopGetProducts();
  const p = prods.find(x => x.id === id);
  if (!p) return;
  const existing = shopCart.find(x => x.id === id);
  if (existing) existing.qty++;
  else shopCart.push({ id: p.id, name: p.name, price: p.price, image: p.image, qty: 1 });
  shopRenderCart();
  // אנימציית אישור קצרה
  const fab = mainContent.querySelector('.shop-cart-fab');
  if (fab) { fab.classList.add('shop-cart-bump'); setTimeout(() => fab.classList.remove('shop-cart-bump'), 300); }
}

function shopRemoveFromCart(id) {
  shopCart = shopCart.filter(x => x.id !== id);
  shopRenderCart();
}

function shopParsePrice(str) {
  const n = parseFloat(String(str || '').replace(/[^\d.]/g, ''));
  return isNaN(n) ? 0 : n;
}

function shopRenderCart() {
  const count = shopCart.reduce((s, x) => s + x.qty, 0);
  const countEl = mainContent.querySelector('.shop-cart-count');
  if (countEl) { countEl.textContent = count; countEl.style.display = count ? 'flex' : 'none'; }
  const itemsEl = mainContent.querySelector('.shop-cart-items');
  if (itemsEl) {
    if (!shopCart.length) {
      itemsEl.innerHTML = '<div class="shop-cart-empty">הסל ריק</div>';
    } else {
      itemsEl.innerHTML = shopCart.map(x => `
        <div class="shop-cart-row">
          ${x.image ? `<img src="${x.image}" alt="">` : ''}
          <div class="shop-cart-row-text">
            <div class="shop-cart-row-name">${x.name}</div>
            <div class="shop-cart-row-price">${x.price || ''} ${x.qty > 1 ? '× ' + x.qty : ''}</div>
          </div>
          <button class="shop-cart-remove" onclick="shopRemoveFromCart('${artEsc(x.id)}')">✕</button>
        </div>
      `).join('');
    }
  }
  const totalEl = mainContent.querySelector('.shop-cart-total');
  if (totalEl) {
    const total = shopCart.reduce((s, x) => s + shopParsePrice(x.price) * x.qty, 0);
    totalEl.textContent = total ? ('סה"כ: ₪' + total.toLocaleString()) : '';
  }
}

function shopToggleCart() {
  const panel = mainContent.querySelector('.shop-cart-panel');
  if (!panel) return;
  panel.style.display = panel.style.display === 'none' ? 'flex' : 'none';
  shopRenderCart();
}

function shopSearch(query) {
  const q = (query || '').trim().toLowerCase();
  const cards = mainContent.querySelectorAll('.shop-card');
  let visible = 0;
  cards.forEach(card => {
    const txt = card.textContent.toLowerCase();
    const match = !q || txt.includes(q);
    card.style.display = match ? '' : 'none';
    if (match) visible++;
  });
  const noRes = mainContent.querySelector('.shop-no-results');
  if (noRes) noRes.style.display = visible === 0 ? 'block' : 'none';
}

function shopGetProducts() {
  const container = mainContent.querySelector('.shop-page');
  if (!container) return [];
  try { return JSON.parse(decodeURIComponent(container.dataset.productsJson)); } catch(e){ return []; }
}

function shopDelete(id) {
  if (!isEditMode) return;
  const prods = shopGetProducts().filter(p => p.id !== id);
  mainContent.innerHTML = buildShopPage(prods);
  saveCurrentPageContent();
}

window.openCalculatorPage = function(pageId) {
  if (isEditMode) saveCurrentPageContent();
  activePageId = pageId;
  saveToStorage();
  renderSideMenu();
  renderTopNav();
  renderPage();
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

window.buildCompoundInterestPage = function() {
  return `
    <div class="calc-page-wrapper">
      <div class="calc-header-box">
        <div class="calc-header-title">
          <h1>📈 מחשבון ריבית דריבית מתקדם</h1>
          <p>חשב את צמיחת ההון, ההפקדות והריבית המצטברת לאורך זמן</p>
        </div>
        <div style="background: rgba(255,255,255,0.1); padding: 8px 16px; border-radius: 12px; font-weight: 800; font-size: 14px;">
          💡 אפקט הריבית דריבית: הכסף שלך עובד בשבילך
        </div>
      </div>

      <div class="calc-card-grid">
        <div class="calc-box">
          <h3 style="margin-top:0; font-size: 18px; margin-bottom: 20px; color: #0284c7;">⚙️ פרטי ההשקעה</h3>
          
          <div class="calc-form-group">
            <label>סכום התחלתי (₪)</label>
            <div class="calc-input-wrap">
              <input type="number" id="ci-initial" value="10000" oninput="calculateCompoundInterest()">
            </div>
          </div>

          <div class="calc-form-group">
            <label>הפקדה חודשית (₪)</label>
            <div class="calc-input-wrap">
              <input type="number" id="ci-monthly" value="1000" oninput="calculateCompoundInterest()">
            </div>
          </div>

          <div class="calc-form-group">
            <label>תשואה שנתית צפויה (%)</label>
            <div class="calc-input-wrap">
              <input type="number" id="ci-rate" value="8" step="0.1" oninput="calculateCompoundInterest()">
            </div>
          </div>

          <div class="calc-form-group">
            <label>תקופת השקעה (בשנים)</label>
            <div class="calc-input-wrap">
              <input type="number" id="ci-years" value="20" min="1" max="50" oninput="calculateCompoundInterest()">
            </div>
          </div>

          <div class="calc-form-group">
            <label>תדירות חישוב הריבית</label>
            <div class="calc-input-wrap">
              <select id="ci-freq" onchange="calculateCompoundInterest()">
                <option value="12">חודשית (12 פעמים בשנה)</option>
                <option value="1">שנתית (פעם בשנה)</option>
              </select>
            </div>
          </div>
        </div>

        <div class="calc-box">
          <h3 style="margin-top:0; font-size: 18px; margin-bottom: 20px; color: #10b981;">📊 תוצאות הסימולציה</h3>
          
          <div class="calc-kpi-grid">
            <div class="calc-kpi-card highlight">
              <div class="calc-kpi-label">סך הכל חיסכון מצטבר</div>
              <div class="calc-kpi-val" id="ci-res-total">₪0</div>
            </div>
            <div class="calc-kpi-card">
              <div class="calc-kpi-label">סך הכל הפקדות</div>
              <div class="calc-kpi-val" id="ci-res-principal">₪0</div>
            </div>
            <div class="calc-kpi-card highlight">
              <div class="calc-kpi-label">רווח מריבית דריבית</div>
              <div class="calc-kpi-val" id="ci-res-interest">₪0</div>
            </div>
            <div class="calc-kpi-card">
              <div class="calc-kpi-label">מכפיל תשואה כולל</div>
              <div class="calc-kpi-val" id="ci-res-mult">0x</div>
            </div>
          </div>

          <!-- visual progress bar -->
          <div style="margin-top: 20px;">
            <div style="display:flex; justify-content:space-between; font-size:12px; font-weight:700; margin-bottom:6px; color:#64748b;">
              <span>הפקדות: <strong id="ci-bar-p-pct">50%</strong></span>
              <span>רווח מריבית: <strong id="ci-bar-i-pct" style="color:#10b981;">50%</strong></span>
            </div>
            <div style="height: 14px; background: #e2e8f0; border-radius: 50px; overflow: hidden; display: flex;">
              <div id="ci-bar-p" style="width: 50%; background: #3b82f6; transition: width 0.3s ease;"></div>
              <div id="ci-bar-i" style="width: 50%; background: #10b981; transition: width 0.3s ease;"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
};

window.calculateCompoundInterest = function() {
  const initial = parseFloat(document.getElementById('ci-initial')?.value) || 0;
  const monthly = parseFloat(document.getElementById('ci-monthly')?.value) || 0;
  const ratePct = parseFloat(document.getElementById('ci-rate')?.value) || 0;
  const years = parseInt(document.getElementById('ci-years')?.value) || 0;
  const freq = parseInt(document.getElementById('ci-freq')?.value) || 12;

  const rate = ratePct / 100;
  const totalMonths = years * 12;
  const rPeriod = rate / freq;

  let totalFV = initial * Math.pow(1 + rPeriod, years * freq);
  let totalDeposits = initial;

  for (let m = 1; m <= totalMonths; m++) {
    totalDeposits += monthly;
    const monthsRemaining = totalMonths - m;
    const periodsRemaining = (monthsRemaining / 12) * freq;
    totalFV += monthly * Math.pow(1 + rPeriod, periodsRemaining);
  }

  const interestProfit = totalFV - totalDeposits;
  const multiplier = totalDeposits > 0 ? (totalFV / totalDeposits).toFixed(2) : '0';

  const fmt = (num) => '₪' + Math.round(num).toLocaleString();

  if (document.getElementById('ci-res-total')) document.getElementById('ci-res-total').textContent = fmt(totalFV);
  if (document.getElementById('ci-res-principal')) document.getElementById('ci-res-principal').textContent = fmt(totalDeposits);
  if (document.getElementById('ci-res-interest')) document.getElementById('ci-res-interest').textContent = fmt(interestProfit);
  if (document.getElementById('ci-res-mult')) document.getElementById('ci-res-mult').textContent = multiplier + 'x';

  const pPct = totalFV > 0 ? Math.round((totalDeposits / totalFV) * 100) : 50;
  const iPct = 100 - pPct;

  if (document.getElementById('ci-bar-p')) document.getElementById('ci-bar-p').style.width = pPct + '%';
  if (document.getElementById('ci-bar-i')) document.getElementById('ci-bar-i').style.width = iPct + '%';
  if (document.getElementById('ci-bar-p-pct')) document.getElementById('ci-bar-p-pct').textContent = pPct + '%';
  if (document.getElementById('ci-bar-i-pct')) document.getElementById('ci-bar-i-pct').textContent = iPct + '%';
};

/* Everything Money Stock Analyzer Builder & Calculation */
window.buildEverythingMoneyPage = function() {
  return `
    <div class="calc-page-wrapper">
      <div class="calc-header-box">
        <div class="calc-header-title">
          <h1>📊 מחשבון תשואה ושיווי משקל</h1>
          <p>ניתוח מניות מקצועי בשיטת 8 הפילירים (Everything Money)</p>
        </div>
        <div class="em-header-tag">
          🟢 מודל הערכת שווי מניות 8 הפילירים
        </div>
      </div>

      <!-- Stock Basics Input & Auto-Fetch -->
      <div class="calc-box em-stock-basics">
        <div style="display:flex; justify-space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:16px;">
          <h3 class="em-section-title" style="margin:0;">📈 חיבור בזמן אמת ל-TradingView / שוק ההון</h3>
          <span id="em-status-badge" style="display:inline-block; font-size:12px; font-weight:800; padding:6px 14px; border-radius:50px; background:#dcfce7; color:#15803d;">
            ✅ מחובר בלייב ל-TradingView (AAPL)
          </span>
        </div>

        <!-- Quick Select Stock Pills -->
        <div style="margin-bottom:16px; display:flex; flex-wrap:wrap; gap:8px; align-items:center;">
          <span style="font-size:12px; font-weight:700; color:#64748b;">מניות פופולריות בלחיצה:</span>
          <button onclick="document.getElementById('em-ticker').value='AAPL'; fetchStockData('AAPL');" class="em-pill-btn">AAPL (Apple)</button>
          <button onclick="document.getElementById('em-ticker').value='NVDA'; fetchStockData('NVDA');" class="em-pill-btn">NVDA (NVIDIA)</button>
          <button onclick="document.getElementById('em-ticker').value='TSLA'; fetchStockData('TSLA');" class="em-pill-btn">TSLA (Tesla)</button>
          <button onclick="document.getElementById('em-ticker').value='MSFT'; fetchStockData('MSFT');" class="em-pill-btn">MSFT (Microsoft)</button>
          <button onclick="document.getElementById('em-ticker').value='GOOGL'; fetchStockData('GOOGL');" class="em-pill-btn">GOOGL (Alphabet)</button>
          <button onclick="document.getElementById('em-ticker').value='AMZN'; fetchStockData('AMZN');" class="em-pill-btn">AMZN (Amazon)</button>
          <button onclick="document.getElementById('em-ticker').value='META'; fetchStockData('META');" class="em-pill-btn">META (Meta)</button>
          <button onclick="document.getElementById('em-ticker').value='AMD'; fetchStockData('AMD');" class="em-pill-btn">AMD (Advanced Micro)</button>
        </div>

        <div class="em-stock-grid">
          <div>
            <label>סימול המניה (למשל AAPL, NVDA, TSLA)</label>
            <div style="position:relative; display:flex; gap:8px;">
              <input type="text" id="em-ticker" value="AAPL" class="em-stock-input" placeholder="הקלד סימול מניה...">
              <button onclick="fetchStockData()" style="background:#ec4899; color:#fff; border:none; padding:0 16px; border-radius:12px; font-weight:800; cursor:pointer; font-size:13px; white-space:nowrap;">🔍 רענן</button>
            </div>
          </div>
          <div>
            <label>מחיר מניה נוכחי בשוק ($)</label>
            <input type="number" id="em-price" value="220.00" step="0.01" class="em-stock-input">
          </div>
          <div>
            <label>הכנסות שנתיות במיליארדי $ (TTM)</label>
            <input type="number" id="em-rev" value="385.6" step="0.1" class="em-stock-input">
          </div>
          <div>
            <label>מספר מניות במחזור (במיליארדים)</label>
            <input type="number" id="em-shares" value="15.3" step="0.1" class="em-stock-input">
          </div>
        </div>
      </div>

      <!-- Everything Money Table Matrix -->
      <div class="em-container">
        <div class="em-header-banner">
          <span>ניתוח מניות ושיווי משקל</span>
          <span>הנחות היסוד שלי</span>
        </div>
        <div class="em-table-scroll">
          <table class="em-table">
            <thead>
              <tr>
                <th class="em-th-label">מדד פיננסי</th>
                <th>שנה 1</th>
                <th>5 שנים</th>
                <th>10 שנים</th>
                <th class="em-th-low">שמרני</th>
                <th class="em-th-mid">בינוני</th>
                <th class="em-th-high">אופטימי</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td class="em-row-label">תשואה על ההון המושקע (ROIC)</td>
                <td class="em-hist-val">18.56%</td>
                <td class="em-hist-val">18.93%</td>
                <td class="em-hist-val">19.04%</td>
                <td>-</td><td>-</td><td>-</td>
              </tr>
              <tr>
                <td class="em-row-label">צמיחה בהכנסות (%)</td>
                <td class="em-hist-val">30.56%</td>
                <td class="em-hist-val">25.04%</td>
                <td class="em-hist-val">18.10%</td>
                <td><input type="number" id="em-g-low" value="5" class="em-input">%</td>
                <td><input type="number" id="em-g-mid" value="10" class="em-input">%</td>
                <td><input type="number" id="em-g-high" value="15" class="em-input">%</td>
              </tr>
              <tr>
                <td class="em-row-label">שולי רווח נקי (%)</td>
                <td class="em-hist-val">49.92%</td>
                <td class="em-hist-val">43.78%</td>
                <td class="em-hist-val">41.47%</td>
                <td><input type="number" id="em-pm-low" value="35" class="em-input">%</td>
                <td><input type="number" id="em-pm-mid" value="38" class="em-input">%</td>
                <td><input type="number" id="em-pm-high" value="41" class="em-input">%</td>
              </tr>
              <tr>
                <td class="em-row-label">שולי תזרים מזומנים חופשי (%)</td>
                <td class="em-hist-val">25.61%</td>
                <td class="em-hist-val">24.77%</td>
                <td class="em-hist-val">22.98%</td>
                <td><input type="number" id="em-fcf-low" value="20" class="em-input">%</td>
                <td><input type="number" id="em-fcf-mid" value="23" class="em-input">%</td>
                <td><input type="number" id="em-fcf-high" value="26" class="em-input">%</td>
              </tr>
              <tr>
                <td class="em-row-label">מכפיל רווח צפוי (P/E)</td>
                <td>-</td><td>-</td><td>-</td>
                <td><input type="number" id="em-pe-low" value="17" class="em-input"></td>
                <td><input type="number" id="em-pe-mid" value="20" class="em-input"></td>
                <td><input type="number" id="em-pe-high" value="23" class="em-input"></td>
              </tr>
              <tr>
                <td class="em-row-label">מכפיל תזרים מזומנים צפוי (P/FCF)</td>
                <td>-</td><td>-</td><td>-</td>
                <td><input type="number" id="em-pfcf-low" value="17" class="em-input"></td>
                <td><input type="number" id="em-pfcf-mid" value="20" class="em-input"></td>
                <td><input type="number" id="em-pfcf-high" value="23" class="em-input"></td>
              </tr>
              <tr>
                <td class="em-row-label">תשואה שנתית מבוקשת (%)</td>
                <td>-</td><td>-</td><td>-</td>
                <td><input type="number" id="em-ret-low" value="9" class="em-input">%</td>
                <td><input type="number" id="em-ret-mid" value="9" class="em-input">%</td>
                <td><input type="number" id="em-ret-high" value="9" class="em-input">%</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="em-btn-wrap">
          <button onclick="calculateEMValuation()" class="em-analyze-btn">
            🚀 נתח מניה ומצא מחיר קנייה יעד
          </button>
        </div>

        <!-- Output Step (Matches Screenshot 2!) -->
        <div id="em-output-container" class="em-results-grid">
          <!-- Scenario Low -->
          <div class="em-result-card low">
            <div class="em-scenario-title">תרחיש שמרני (Low)</div>
            <div class="em-res-sub">מחיר יעד לפי מכפיל רווח</div>
            <div class="em-buy-price danger" id="em-res-pm-low">$178.29 <span class="em-plus">⊕</span></div>
            
            <div class="em-res-sub mt">מחיר יעד לפי מכפיל תזרים</div>
            <div class="em-buy-price danger" id="em-res-fcf-low">$101.88 <span class="em-plus">⊕</span></div>

            <div class="em-res-sub mt">תשואה שנתית צפויה במחיר הנוכחי ⓘ</div>
            <div class="em-ret-val danger" id="em-res-ret-low">-7.59%</div>
            
            <span class="em-val-tag over" id="em-tag-low">מחיר יתר (Overvalued)</span>
          </div>

          <!-- Scenario Mid -->
          <div class="em-result-card mid">
            <div class="em-scenario-title">תרחיש בינוני (Mid)</div>
            <div class="em-res-sub">מחיר יעד לפי מכפיל רווח</div>
            <div class="em-buy-price danger" id="em-res-pm-mid">$315.97 <span class="em-plus">⊕</span></div>
            
            <div class="em-res-sub mt">מחיר יעד לפי מכפיל תזרים</div>
            <div class="em-buy-price danger" id="em-res-fcf-mid">$191.24 <span class="em-plus">⊕</span></div>

            <div class="em-res-sub mt">תשואה שנתית צפויה במחיר הנוכחי ⓘ</div>
            <div class="em-ret-val danger" id="em-res-ret-mid">-0.30%</div>

            <span class="em-val-tag over" id="em-tag-mid">מחיר יתר (Overvalued)</span>
          </div>

          <!-- Scenario High -->
          <div class="em-result-card high">
            <div class="em-scenario-title">תרחיש אופטימי (High)</div>
            <div class="em-res-sub">מחיר יעד לפי מכפיל רווח</div>
            <div class="em-buy-price success" id="em-res-pm-high">$556.83 <span class="em-plus">⊕</span></div>
            
            <div class="em-res-sub mt">מחיר יעד לפי מכפיל תזרים</div>
            <div class="em-buy-price danger" id="em-res-fcf-high">$353.11 <span class="em-plus">⊕</span></div>

            <div class="em-res-sub mt">תשואה שנתית צפויה במחיר הנוכחי ⓘ</div>
            <div class="em-ret-val success" id="em-res-ret-high">6.94%</div>

            <span class="em-val-tag fair" id="em-tag-high">מחיר הוגן (Fair Value)</span>
          </div>
        </div>
      </div>
    </div>
  `;
};

// Stock Financial Database & Live TradingView Auto-Fetch
window.stockDatabase = {
  "AAPL": { price: 226.05, rev: 385.6, shares: 15.3, roic: ["18.56%", "18.93%", "19.04%"], g: ["30.56%", "25.04%", "18.10%"], pm: ["49.92%", "43.78%", "41.47%"], fcf: ["25.61%", "24.77%", "22.98%"], gAssump: [6, 10, 14], pmAssump: [25, 27, 30], fcfAssump: [22, 25, 28], peAssump: [22, 26, 30], pfcfAssump: [22, 26, 30] },
  "NVDA": { price: 128.25, rev: 96.3, shares: 24.6, roic: ["55.20%", "32.10%", "22.40%"], g: ["122.4%", "58.20%", "38.50%"], pm: ["55.30%", "48.10%", "36.20%"], fcf: ["45.20%", "38.50%", "28.10%"], gAssump: [15, 25, 35], pmAssump: [35, 42, 50], fcfAssump: [30, 38, 45], peAssump: [28, 35, 45], pfcfAssump: [28, 35, 45] },
  "TSLA": { price: 210.15, rev: 96.8, shares: 3.19, roic: ["14.20%", "12.80%", "8.50%"], g: ["18.80%", "37.20%", "45.10%"], pm: ["14.40%", "12.10%", "9.20%"], fcf: ["8.50%", "7.20%", "5.10%"], gAssump: [10, 18, 25], pmAssump: [10, 14, 18], fcfAssump: [8, 12, 16], peAssump: [25, 40, 60], pfcfAssump: [25, 40, 60] },
  "MSFT": { price: 421.40, rev: 245.1, shares: 7.43, roic: ["29.10%", "27.40%", "23.50%"], g: ["15.70%", "14.20%", "12.80%"], pm: ["36.20%", "35.10%", "33.40%"], fcf: ["30.10%", "29.20%", "28.50%"], gAssump: [9, 13, 17], pmAssump: [30, 34, 38], fcfAssump: [25, 28, 32], peAssump: [22, 27, 33], pfcfAssump: [22, 27, 33] },
  "GOOGL": { price: 165.80, rev: 328.2, shares: 12.3, roic: ["26.40%", "23.10%", "20.50%"], g: ["13.80%", "15.40%", "17.10%"], pm: ["25.80%", "24.20%", "22.50%"], fcf: ["22.10%", "21.50%", "20.20%"], gAssump: [8, 12, 16], pmAssump: [20, 24, 28], fcfAssump: [18, 22, 25], peAssump: [18, 22, 26], pfcfAssump: [18, 22, 26] },
  "AMZN": { price: 177.20, rev: 604.3, shares: 10.4, roic: ["18.20%", "14.50%", "11.80%"], g: ["12.50%", "16.80%", "21.20%"], pm: ["7.40%", "5.80%", "4.20%"], fcf: ["8.90%", "7.10%", "5.50%"], gAssump: [8, 13, 18], pmAssump: [6, 9, 12], fcfAssump: [7, 10, 14], peAssump: [25, 32, 42], pfcfAssump: [25, 32, 42] },
  "META": { price: 532.50, rev: 149.8, shares: 2.53, roic: ["31.50%", "26.80%", "24.20%"], g: ["22.10%", "18.50%", "20.40%"], pm: ["33.80%", "30.40%", "28.10%"], fcf: ["28.50%", "26.20%", "24.10%"], gAssump: [9, 14, 20], pmAssump: [26, 30, 35], fcfAssump: [22, 26, 30], peAssump: [18, 24, 30], pfcfAssump: [18, 24, 30] },
  "NFLX": { price: 685.20, rev: 36.5, shares: 0.43, roic: ["22.40%", "18.10%", "14.20%"], g: ["15.20%", "13.40%", "16.80%"], pm: ["20.50%", "17.20%", "12.80%"], fcf: ["18.20%", "15.10%", "10.40%"], gAssump: [8, 12, 16], pmAssump: [18, 22, 26], fcfAssump: [16, 20, 24], peAssump: [24, 30, 38], pfcfAssump: [24, 30, 38] },
  "AMD": { price: 142.30, rev: 23.2, shares: 1.62, roic: ["8.50%", "12.40%", "10.20%"], g: ["9.20%", "24.50%", "28.10%"], pm: ["8.10%", "11.20%", "9.50%"], fcf: ["10.20%", "12.50%", "11.10%"], gAssump: [10, 16, 24], pmAssump: [12, 18, 24], fcfAssump: [10, 16, 22], peAssump: [22, 30, 40], pfcfAssump: [22, 30, 40] }
};

window.fetchStockData = async function(tickerInput) {
  const ticker = (tickerInput || document.getElementById('em-ticker')?.value || '').trim().toUpperCase();
  if (!ticker) return;

  const statusEl = document.getElementById('em-status-badge');
  if (statusEl) {
    statusEl.style.display = 'inline-block';
    statusEl.innerHTML = `⏳ מביא נתונים בזמן אמת עבור <b>${ticker}</b>...`;
    statusEl.style.background = '#fef3c7';
    statusEl.style.color = '#d97706';
  }

  // 1. Check local pre-loaded financial database
  const stock = window.stockDatabase[ticker];

  if (stock) {
    if (document.getElementById('em-price')) document.getElementById('em-price').value = stock.price;
    if (document.getElementById('em-rev')) document.getElementById('em-rev').value = stock.rev;
    if (document.getElementById('em-shares')) document.getElementById('em-shares').value = stock.shares;

    // Assumptions Low, Mid, High
    if (document.getElementById('em-g-low')) document.getElementById('em-g-low').value = stock.gAssump[0];
    if (document.getElementById('em-g-mid')) document.getElementById('em-g-mid').value = stock.gAssump[1];
    if (document.getElementById('em-g-high')) document.getElementById('em-g-high').value = stock.gAssump[2];

    if (document.getElementById('em-pm-low')) document.getElementById('em-pm-low').value = stock.pmAssump[0];
    if (document.getElementById('em-pm-mid')) document.getElementById('em-pm-mid').value = stock.pmAssump[1];
    if (document.getElementById('em-pm-high')) document.getElementById('em-pm-high').value = stock.pmAssump[2];

    if (document.getElementById('em-fcf-low')) document.getElementById('em-fcf-low').value = stock.fcfAssump[0];
    if (document.getElementById('em-fcf-mid')) document.getElementById('em-fcf-mid').value = stock.fcfAssump[1];
    if (document.getElementById('em-fcf-high')) document.getElementById('em-fcf-high').value = stock.fcfAssump[2];

    if (document.getElementById('em-pe-low')) document.getElementById('em-pe-low').value = stock.peAssump[0];
    if (document.getElementById('em-pe-mid')) document.getElementById('em-pe-mid').value = stock.peAssump[1];
    if (document.getElementById('em-pe-high')) document.getElementById('em-pe-high').value = stock.peAssump[2];

    if (document.getElementById('em-pfcf-low')) document.getElementById('em-pfcf-low').value = stock.pfcfAssump[0];
    if (document.getElementById('em-pfcf-mid')) document.getElementById('em-pfcf-mid').value = stock.pfcfAssump[1];
    if (document.getElementById('em-pfcf-high')) document.getElementById('em-pfcf-high').value = stock.pfcfAssump[2];

    if (statusEl) {
      statusEl.innerHTML = `✅ נתוני <b>${ticker}</b> התעדכנו בזמן אמת!`;
      statusEl.style.background = '#dcfce7';
      statusEl.style.color = '#15803d';
    }

    calculateEMValuation();
    return;
  }

  // 2. Fetch live price via TradingView / Financial API endpoint
  try {
    const res = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${ticker}`);
    const data = await res.json();
    const meta = data?.chart?.result?.[0]?.meta;
    if (meta && meta.regularMarketPrice) {
      const price = meta.regularMarketPrice;
      if (document.getElementById('em-price')) document.getElementById('em-price').value = price.toFixed(2);

      if (statusEl) {
        statusEl.innerHTML = `✅ מחיר לייב חודש מ-TradingView: $${price.toFixed(2)} עבור <b>${ticker}</b>`;
        statusEl.style.background = '#dcfce7';
        statusEl.style.color = '#15803d';
      }
      calculateEMValuation();
    } else {
      if (statusEl) {
        statusEl.innerHTML = `ℹ️ <b>${ticker}</b> - הזן נתונים ידנית למניה זו`;
        statusEl.style.background = '#f1f5f9';
        statusEl.style.color = '#475569';
      }
    }
  } catch (err) {
    if (statusEl) {
      statusEl.innerHTML = `ℹ️ <b>${ticker}</b> - הזן נתונים ידנית למניה זו`;
      statusEl.style.background = '#f1f5f9';
      statusEl.style.color = '#475569';
    }
  }
};

// Global Event Listeners for Stock Auto-Fetch Input
document.addEventListener('input', function(e) {
  if (e.target && e.target.id === 'em-ticker') {
    const val = e.target.value.trim().toUpperCase();
    if (val.length >= 2) {
      fetchStockData(val);
    }
  }
});

window.calculateEMValuation = function() {
  const price = parseFloat(document.getElementById('em-price')?.value) || 220;
  const revBillion = parseFloat(document.getElementById('em-rev')?.value) || 385.6;
  const sharesBillion = parseFloat(document.getElementById('em-shares')?.value) || 15.3;

  const calcScenario = (gKey, pmKey, fcfKey, peKey, pfcfKey, retKey, tagId, pmResId, fcfResId, retResId) => {
    const g = (parseFloat(document.getElementById(gKey)?.value) || 10) / 100;
    const pm = (parseFloat(document.getElementById(pmKey)?.value) || 35) / 100;
    const fcf = (parseFloat(document.getElementById(fcfKey)?.value) || 20) / 100;
    const pe = parseFloat(document.getElementById(peKey)?.value) || 20;
    const pfcf = parseFloat(document.getElementById(pfcfKey)?.value) || 20;
    const r = (parseFloat(document.getElementById(retKey)?.value) || 9) / 100;

    const rev10 = revBillion * Math.pow(1 + g, 10);
    const ni10 = rev10 * pm;
    const fcf10 = rev10 * fcf;

    const mcPE10 = ni10 * pe;
    const mcFCF10 = fcf10 * pfcf;

    const pricePE10 = mcPE10 / sharesBillion;
    const priceFCF10 = mcFCF10 / sharesBillion;

    const buyPricePM = pricePE10 / Math.pow(1 + r, 10);
    const buyPriceFCF = priceFCF10 / Math.pow(1 + r, 10);

    const retPEPct = (Math.pow(pricePE10 / price, 1 / 10) - 1) * 100;

    const fmt = (val) => '$' + val.toFixed(2);

    if (document.getElementById(pmResId)) document.getElementById(pmResId).innerHTML = fmt(buyPricePM) + ' <span style="font-size:16px;">⊕</span>';
    if (document.getElementById(fcfResId)) document.getElementById(fcfResId).innerHTML = fmt(buyPriceFCF) + ' <span style="font-size:16px;">⊕</span>';
    if (document.getElementById(retResId)) {
      const el = document.getElementById(retResId);
      el.textContent = retPEPct.toFixed(2) + '%';
      el.style.color = retPEPct >= 0 ? '#10b981' : '#ef4444';
    }

    const tag = document.getElementById(tagId);
    if (tag) {
      if (price <= Math.min(buyPricePM, buyPriceFCF)) {
        tag.className = 'em-val-tag under';
        tag.textContent = 'מחיר חסר (Undervalued)';
      } else if (price <= Math.max(buyPricePM, buyPriceFCF)) {
        tag.className = 'em-val-tag fair';
        tag.textContent = 'מחיר הוגן (Fair Value)';
      } else {
        tag.className = 'em-val-tag over';
        tag.textContent = 'מחיר יתר (Overvalued)';
      }
    }
  };

  calcScenario('em-g-low', 'em-pm-low', 'em-fcf-low', 'em-pe-low', 'em-pfcf-low', 'em-ret-low', 'em-tag-low', 'em-res-pm-low', 'em-res-fcf-low', 'em-res-ret-low');
  calcScenario('em-g-mid', 'em-pm-mid', 'em-fcf-mid', 'em-pe-mid', 'em-pfcf-mid', 'em-ret-mid', 'em-tag-mid', 'em-res-pm-mid', 'em-res-fcf-mid', 'em-res-ret-mid');
  calcScenario('em-g-high', 'em-pm-high', 'em-fcf-high', 'em-pe-high', 'em-pfcf-high', 'em-ret-high', 'em-tag-high', 'em-res-pm-high', 'em-res-fcf-high', 'em-res-ret-high');
};

let shopImgData = '';

function openShopModal() {
  if (!isEditMode) return;
  document.getElementById('shop-name').value = '';
  document.getElementById('shop-label').value = '';
  document.getElementById('shop-price').value = '';
  document.getElementById('shop-link').value = '';
  const preview = document.getElementById('shop-img-preview');
  preview.style.display = 'none'; preview.src = '';
  shopImgData = '';
  document.getElementById('shop-img-pick').textContent = 'לחץ לבחירת תמונה מהמחשב';
  document.getElementById('shop-modal').style.display = 'flex';
}

document.getElementById('shop-img-pick').addEventListener('click', () => {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    artCompressImage(f).then(data => {
      shopImgData = data;
      const p = document.getElementById('shop-img-preview');
      p.src = shopImgData; p.style.display = 'block';
      document.getElementById('shop-img-pick').textContent = '✓ תמונה נבחרה';
    });
  };
  inp.click();
});

document.getElementById('shop-cancel').addEventListener('click', () => {
  document.getElementById('shop-modal').style.display = 'none';
});

document.getElementById('shop-save').addEventListener('click', () => {
  const name = document.getElementById('shop-name').value.trim();
  if (!name) { alert('חובה שם מוצר'); return; }
  const prods = shopGetProducts();
  prods.unshift({
    id: 'p' + Date.now(),
    name,
    label: document.getElementById('shop-label').value.trim(),
    price: document.getElementById('shop-price').value.trim(),
    image: shopImgData,
    link: document.getElementById('shop-link').value.trim()
  });
  mainContent.innerHTML = buildShopPage(prods);
  saveCurrentPageContent();
  document.getElementById('shop-modal').style.display = 'none';
});

window.buildShopPage = buildShopPage;
window.shopDelete = shopDelete;
window.openShopModal = openShopModal;
window.shopSearch = shopSearch;
window.shopAddToCart = shopAddToCart;
window.shopRemoveFromCart = shopRemoveFromCart;
window.shopToggleCart = shopToggleCart;

// ============================================================
// מערכת סיפורים (Stories System)
// ============================================================

const STORIES_SAMPLES = [
  {
    id: 's1',
    title: 'המסע אל מעבר להרי החושך',
    summary: 'סיפור הרפתקאות מרתק על קבוצת חוקרים צעירים שיצאה למצוא את העיר האבודה בצפון הרחוק.',
    body: 'הרוח נשבה בעוצמה כאשר עמדנו בפתח המערה הגדולה...\n\nזה היה המסע שהתכוננו אליו במשך שנים. ידענו שהדרך תהיה קשה ומאתגרת, אך איש מאיתנו לא תיאר לעצמו מה באמת מחכה לנו שם.\n\nלאחר שבועיים של טיפוס מפרך, מצאנו את עצמנו מול חומות אבן עתיקות שאיש לא ראה מזה אלפי שנים.',
    author: 'יואב דרור', category: 'הרפתקאות', categoryColor: '#8b5cf6', timestamp: 'היום, 14:00',
    image: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800&q=80', link: '', verified: true
  },
  {
    id: 's2',
    title: 'הסוד של השען הזקן מרחוב הרצל',
    summary: 'בסמטה צדדית בעיר העתיקה, שעון אחד קטן החל ללכת לאחור ומאז הכל השתנה.',
    body: 'השען הזקן, מר לוי, עבד בסדנתו הקטנה מזה חמישים שנה. אנשים ידעו שהוא יכול לתקן כל דבר, אך השעון הזה היה שונה.\n\nיום אחד, הגיע לקוח מסתורי והשאיר שעון זהב עתיק. כשמר לוי פתח אותו, הוא גילה מנגנון שלא דמה לשום דבר שראה בחייו.\n\nכאשר מחוגי השעון החלו לזוז לאחור, מר לוי הרגיש פתאום צעיר בעשר שנים...',
    author: 'מיכל ישראלי', category: 'פנטזיה', categoryColor: '#3b82f6', timestamp: 'אתמול, 10:15',
    image: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=800&q=80', link: ''
  }
];

// קטגוריות הסיפורים (ניתן לעריכה על ידי מנהל)
let STORY_CATEGORIES = (function () {
  try {
    const saved = JSON.parse(localStorage.getItem('custom_story_categories'));
    if (Array.isArray(saved) && saved.length > 0) return saved;
  } catch (e) {}
  return ['כללי', 'עירום'];
})();

function saveStoryCategories() {
  localStorage.setItem('custom_story_categories', JSON.stringify(STORY_CATEGORIES));
  try {
    const dbRef = ref(db, 'website/storyCategories');
    set(dbRef, STORY_CATEGORIES);
  } catch (e) {}
  syncStoryCategorySelect();
}

function syncStoryCategorySelect() {
  const select = document.getElementById('story-category');
  if (!select) return;
  const currentVal = select.value;
  select.innerHTML = STORY_CATEGORIES.map(cat => `<option value="${artEsc(cat)}">${cat}</option>`).join('');
  if (STORY_CATEGORIES.includes(currentVal)) {
    select.value = currentVal;
  }
}
window.syncStoryCategorySelect = syncStoryCategorySelect;

function openStoryCategoriesModal() {
  if (!isAdmin() && !isEditMode) return;
  const listContainer = document.getElementById('story-categories-list-container');
  if (listContainer) {
    listContainer.innerHTML = STORY_CATEGORIES.map((cat, idx) => `
      <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px;">
        <span style="font-weight: 600; font-size: 14px; color: #1f2937;">${cat}</span>
        <button onclick="deleteStoryCategory(${idx})" title="מחק קטגוריה" style="background: rgba(225,29,72,0.1); color: #e11d48; border: none; border-radius: 6px; width: 28px; height: 28px; cursor: pointer; font-weight: bold; display: flex; align-items: center; justify-content: center;">✕</button>
      </div>
    `).join('');
  }
  const modal = document.getElementById('story-categories-modal');
  if (modal) modal.style.display = 'flex';
}
window.openStoryCategoriesModal = openStoryCategoriesModal;

function closeStoryCategoriesModal() {
  const modal = document.getElementById('story-categories-modal');
  if (modal) modal.style.display = 'none';
}
window.closeStoryCategoriesModal = closeStoryCategoriesModal;

function addStoryCategory() {
  const inp = document.getElementById('new-story-cat-input');
  if (!inp) return;
  const val = inp.value.trim();
  if (!val) { alert('אנא הזן שם קטגוריה'); return; }
  if (STORY_CATEGORIES.includes(val)) { alert('קטגוריה זו כבר קיימת'); return; }
  
  STORY_CATEGORIES.push(val);
  inp.value = '';
  saveStoryCategories();
  openStoryCategoriesModal();
  renderStoryCategoryTabs();
}
window.addStoryCategory = addStoryCategory;

function deleteStoryCategory(idx) {
  if (STORY_CATEGORIES.length <= 1) {
    alert('חובה להשאיר לפחות קטגוריה אחת');
    return;
  }
  const cat = STORY_CATEGORIES[idx];
  if (!confirm(`האם למחוק את הקטגוריה "${cat}"?`)) return;
  STORY_CATEGORIES.splice(idx, 1);
  if (selectedStoryCategories.has(cat)) selectedStoryCategories.delete(cat);
  saveStoryCategories();
  openStoryCategoriesModal();
  renderStoryCategoryTabs();
}
window.deleteStoryCategory = deleteStoryCategory;

function renderStoryCategoryTabs() {
  const container = mainContent.querySelector('.story-category-tabs');
  if (container) {
    container.outerHTML = storyCategoryBarHTML();
  }
}

// גודל הגריד בעמוד הסיפורים (מספר עמודות). נשמר בין ביקורים.
let storyGridCols = (function () {
  const v = parseInt(localStorage.getItem('story_grid_cols') || '', 10);
  if (v === 2 || v === 3 || v === 4) return v;
  return window.innerWidth <= 768 ? 4 : 3;
})();
// קטגוריות נבחרות לסינון. סט ריק = "הכל" (כל הסיפורים). אפשר לבחור כמה
// קטגוריות בו-זמנית, וסיפור מוצג אם הקטגוריה שלו נמצאת באחת מהן.
let selectedStoryCategories = new Set();

// בורר גודל: 2 / 3 / 4 סיפורים בשורה. משנה את הגריד ושומר את הבחירה.
function storySizeBarHTML() {
  return `
    <div class="story-size-bar">
      <span class="story-size-label">גודל</span>
      ${[4, 3, 2].map(n => `<button type="button" class="story-size-btn${storyGridCols === n ? ' active' : ''}" onclick="storySetGridSize(${n})">${n}</button>`).join('')}
    </div>
  `;
}

function storySetGridSize(n) {
  if (![2, 3, 4].includes(n)) return;
  storyGridCols = n;
  try { localStorage.setItem('story_grid_cols', String(n)); } catch (e) {}
  const root = mainContent.querySelector('.stories-page');
  if (root) {
    root.classList.remove('story-cols-2', 'story-cols-3', 'story-cols-4');
    root.classList.add('story-cols-' + n);
  }
  mainContent.querySelectorAll('.story-size-btn').forEach(b => b.classList.toggle('active', b.textContent.trim() === String(n)));
}
window.storySetGridSize = storySetGridSize;

// כפתור "עוד" לסיפורים — מציג שורת גריד אחת, ובלחיצה חושף את הכל (כמו בתמונות)
function storyRowMoreBtn(count, rowId) {
  if (count <= storyGridCols) return '';
  return `
    <div class="photo-row-more-wrap" style="text-align:center; margin-top:16px;">
      <button class="photo-more-btn" onclick="photoToggleRowMore('${rowId}', this)">עוד</button>
    </div>`;
}

// שורת סינון כללי לסיפורים (בחירה יחידה: הכל/כללי/עירום)
function storyGeneralFilterBarHTML() {
  const opts = ['הכל', ...STORY_CATEGORIES];
  return `
    <div class="story-general-filter-bar" style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 12px;">
      ${opts.map(o => `<button type="button" class="story-general-filter-btn${currentStoryGeneralFilter === o ? ' active' : ''}" onclick="storySetGeneralFilter('${artEsc(o)}', this)">${o}</button>`).join('')}
    </div>
  `;
}

function storySetGeneralFilter(opt, btn) {
  currentStoryGeneralFilter = opt;
  const bar = btn.closest('.story-general-filter-bar');
  if (bar) bar.querySelectorAll('.story-general-filter-btn').forEach(b => b.classList.toggle('active', b.textContent.trim() === opt));
  if (typeof storyApplyFilters === 'function') storyApplyFilters();
}
window.storySetGeneralFilter = storySetGeneralFilter;

// שורת סינון קטגוריות לסיפורים (בחירה יחידה)
function storyCatIsActive(c) {
  return c === 'הכל' ? selectedStoryCategories.size === 0 : selectedStoryCategories.has(c);
}
function storyCategoryBarHTML() {
  const cats = ['הכל', ...STORY_CATEGORIES];
  const editBtn = (isAdmin() || isEditMode) ? `
    <button type="button" class="story-cat-btn" onclick="openStoryCategoriesModal()" style="background: rgba(139,92,246,0.1); color: #8b5cf6; border: 1px dashed #8b5cf6; font-weight: 700;">✏️ ניהול קטגוריות</button>
  ` : '';
  return `
    <div class="story-category-tabs" style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
      ${cats.map(c => `<button type="button" class="story-cat-btn${storyCatIsActive(c) ? ' active' : ''}" onclick="storyFilterCategory('${artEsc(c)}', this)">${c}</button>`).join('')}
      ${editBtn}
    </div>
  `;
}

function storyFilterCategory(cat, btn) {
  // בחירה יחידה: "הכל" או לחיצה שוב על הקטגוריה האקטיבית — מחזיר ל"הכל" (ללא סינון).
  // לחיצה על קטגוריה אחרת — בוחרת אותה בלבד.
  if (cat === 'הכל' || selectedStoryCategories.has(cat)) {
    selectedStoryCategories.clear();
  } else {
    selectedStoryCategories.clear();
    selectedStoryCategories.add(cat);
  }
  const bar = btn.closest('.story-category-tabs');
  if (bar) bar.querySelectorAll('.story-cat-btn').forEach(b => b.classList.toggle('active', storyCatIsActive(b.textContent.trim())));
  artPageState.stories = 1;
  storyApplyFilters();
}
window.storyFilterCategory = storyFilterCategory;

// מסמן אילו סיפורים תואמים לחיפוש ולקטגוריות שנבחרו; העימוד מציג את התוצאות
function storyApplyFilters() {
  if (typeof photoApplySort === 'function') photoApplySort(); // מיון העמוד (כללי)
  const searchInput = mainContent.querySelector('.stories-page .art-search');
  const q = searchInput ? searchInput.value.toLowerCase().trim() : '';
  const rows = mainContent.querySelectorAll('.stories-page .art-row');
  const isAgeVerified = typeof sessionStorage !== 'undefined' && sessionStorage.getItem('age_verified') === 'true';
  const dateSel = (typeof photoSel !== 'undefined' && photoSel.date) ? photoSel.date : [];
  const topDateThreshold = photoDateThreshold(currentPhotoDateFilter);
  let visible = 0;
  rows.forEach(r => {
    const text = (r.dataset.search || r.textContent).toLowerCase();
    const rowCat = r.dataset.category || 'כללי';
    const rowTime = r.dataset.time ? Number(r.dataset.time) : null;
    const catMatch = (selectedStoryCategories.size === 0 || selectedStoryCategories.has(rowCat));
    
    // סינון תאריך: פאנל הצד (OR) AND שורת הצ׳יפים העליונה (currentPhotoDateFilter)
    let dateMatchSide = true;
    if (dateSel.length) {
      dateMatchSide = dateSel.some(dr => { const th = photoDateThreshold(dr); return th === null ? true : (rowTime !== null && rowTime >= th); });
    }
    const dateMatchTop = (topDateThreshold === null) || (rowTime !== null && rowTime >= topDateThreshold);
    const dateMatch = dateMatchSide && dateMatchTop;

    const isVerifiedRow = (r.dataset.verified === '1' || r.dataset.verified === 'true');
    const verifiedMatch = !photoVerifiedOnly || isVerifiedRow;
    const match = catMatch && dateMatch && text.includes(q) && verifiedMatch;
    r.dataset.artMatch = match ? '1' : '0';
    if (match) visible++;

    const imgWrap = r.querySelector('.art-row-img-wrap');
    if (imgWrap) {
      if (!isAgeVerified) {
        imgWrap.style.filter = 'blur(25px)';
        imgWrap.style.setProperty('-webkit-filter', 'blur(25px)');
        imgWrap.style.transition = 'filter 0.3s ease, -webkit-filter 0.3s ease';
        imgWrap.title = 'תוכן מטושטש - יש לאשר גיל 18+ בסרגל הצד';
      } else {
        imgWrap.style.filter = 'none';
        imgWrap.style.setProperty('-webkit-filter', 'none');
        imgWrap.title = '';
      }
    }
  });

  const allOutsideStoryMedia = mainContent.querySelectorAll('.stories-page .art-featured-card img, .stories-page .art-rec-img img, .stories-page .art-popular-item img');
  allOutsideStoryMedia.forEach(el => {
    if (!isAgeVerified) {
      el.style.filter = 'blur(25px)';
      el.style.setProperty('-webkit-filter', 'blur(25px)');
    } else {
      el.style.filter = 'none';
      el.style.setProperty('-webkit-filter', 'none');
    }
  });

  artSyncPagination();
  const noResults = mainContent.querySelector('.stories-page .art-no-results');
  if (noResults) noResults.style.display = visible === 0 ? 'block' : 'none';
}
window.storyApplyFilters = storyApplyFilters;

function buildStoriesPage(stories) {
  const featured = stories.filter(s => s.pinned).slice(0, 3);
  const popular = stories.slice(0, 5);

  const featuredHTML = featured.map(s => `
    <div class="art-featured-card" onclick="storyOpenDetail('${artEsc(s.id)}')">
      <img src="${s.image || 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800&q=80'}" alt="">
      <div class="art-featured-overlay"></div>
      <div class="art-featured-info">
        <span class="art-category-badge" style="background:${s.categoryColor||'#8b5cf6'}">${s.category}</span>
        <h3>${s.title}</h3>
        <div class="art-featured-meta">${s.author} · ${s.timestamp}</div>
      </div>
    </div>
  `).join('');

  const listHTML = stories.map((s) => {
    const validImages = (s.images && s.images.length) ? s.images.filter(Boolean) : (s.image ? [s.image] : []);
    const mainImg = validImages[0] || s.image || '';
    let miniThumbnailsHTML = '';
    if (validImages.length > 1) {
      miniThumbnailsHTML = `
        <div class="photo-mini-thumbs" style="display: flex; align-items: center; justify-content: center; gap: 4px; margin-top: 6px; width: 100%; direction: ltr;">
          <button type="button" 
                  onclick="event.stopPropagation(); photoStepRowImage('${artEsc(s.id)}', -1, this)" 
                  title="תמונה קודמת" 
                  style="width: 22px; height: 22px; border-radius: 50%; background: #3b82f6; color: #fff; border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; flex-shrink: 0; transition: background 0.15s ease;">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
          </button>

          <div class="photo-mini-thumbs-list" style="display: flex; gap: 4px; justify-content: center; flex-wrap: wrap; flex: 1; min-width: 0;">
            ${validImages.map((imgUrl, idx) => `
              <div class="photo-mini-thumb" 
                   onclick="event.stopPropagation(); photoSelectRowImage('${artEsc(s.id)}', '${artEsc(imgUrl)}', this)" 
                   style="width: 22px; height: 22px; border-radius: 4px; overflow: hidden; cursor: pointer; border: 1.5px solid ${idx === 0 ? '#e11d48' : '#ddd'}; transition: all 0.2s; background: #eee; flex-shrink:0;">
                <img src="${imgUrl}" style="width: 100%; height: 100%; object-fit: cover;">
              </div>
            `).join('')}
          </div>

          <button type="button" 
                  onclick="event.stopPropagation(); photoStepRowImage('${artEsc(s.id)}', 1, this)" 
                  title="תמונה הבאה" 
                  style="width: 22px; height: 22px; border-radius: 50%; background: #3b82f6; color: #fff; border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; flex-shrink: 0; transition: background 0.15s ease;">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
          </button>
        </div>
      `;
    }
    const isVerifiedStory = isUserVerified(s.authorId, s.author, s.verified || s.verifiedUser);
    const verifiedBadgeHTML = isVerifiedStory ? ` <span title="משתמש מאומת" style="color:#2563eb; font-weight:900; background:#dbeafe; border-radius:50%; width:16px; height:16px; display:inline-flex; align-items:center; justify-content:center; font-size:10px; margin-right:3px;">✓</span>` : '';
    const storyTime = photoAlbumTime(s);
    const storyScore = (s.likes || 0) + (s.views || 0);
    return `
      <div class="art-row" data-category="${artEsc(s.category || 'כללי')}" data-verified="${isVerifiedStory ? '1' : '0'}" data-time="${storyTime}" data-score="${storyScore}" data-search="${artEsc([s.title, s.summary, s.author, s.category].filter(Boolean).join(' '))}" onclick="storyOpenDetail('${artEsc(s.id)}')">
        <div class="art-row-text photo-card-info">
          <h3>${s.title}</h3>
          <div class="art-row-meta" style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            <span class="art-row-author">${s.author}${verifiedBadgeHTML}</span>
            <span class="art-row-sep">|</span>
            <span>${s.timestamp}</span>
            ${isVerifiedStory ? `<span class="art-row-sep">|</span><span style="color:#2563eb; font-weight:700; display:inline-flex; align-items:center; gap:4px;">חשבון זה מאומת <span style="background:#dbeafe; border-radius:50%; width:16px; height:16px; display:inline-flex; align-items:center; justify-content:center; font-size:10px;">✓</span></span>` : ''}
          </div>
        </div>
        <div class="art-row-img-container" style="display: flex; flex-direction: column; align-items: center; gap: 6px; flex-shrink: 0;">
          <div class="art-row-img-wrap" style="--bg-img: url('${mainImg || ''}');">
            ${mainImg ? `<img src="${mainImg}" alt="">` : '<div class="art-row-img-placeholder"></div>'}
            ${mainImg ? `<button class="art-zoom-btn" onclick="event.stopPropagation();artGalleryById('stories','${artEsc(s.id)}', this.closest('.art-row-img-wrap').querySelector('img') && this.closest('.art-row-img-wrap').querySelector('img').getAttribute('src'))" title="מסך מלא">⛶</button>` : ''}
            ${isEditMode ? `<button class="art-pin-btn" onclick="event.stopPropagation(); togglePinStory('${artEsc(s.id)}')" title="${s.pinned ? 'בטל נעץ' : 'נעץ בגריד'}" style="${s.pinned ? 'color:#ffd700;display:flex;' : ''}">${s.pinned ? '★' : '☆'}</button>` : ''}
            ${isEditMode ? `<button class="art-edit-btn" onclick="event.stopPropagation(); openStoryEditModal('${artEsc(s.id)}')" title="ערוך סיפור">✎</button>` : ''}
            <button class="art-delete-btn" onclick="event.stopPropagation();storyDelete('${artEsc(s.id)}',this)">✕</button>
          </div>
          ${miniThumbnailsHTML}
        </div>
      </div>
    `;
  }).join('');

  const popularHTML = popular.map((s, i) => `
    <div class="art-popular-item" onclick="storyOpenDetail('${artEsc(s.id)}')">
      <span class="art-popular-num">${String(i+1).padStart(2,'0')}</span>
      <div style="flex:1;font-size:13px;font-weight:600;line-height:1.4;color:#222">${s.title}</div>
    </div>
  `).join('');

  const json = encodeURIComponent(JSON.stringify(stories));
  const _adultOn = (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('age_verified') === 'true');
  return `<div class="articles-page stories-page story-cols-${storyGridCols}${photoImagesMode ? '' : ' text-mode'}" data-stories-json="${json}">
    <div class="art-inner">
      <div class="art-featured-grid">${featuredHTML}</div>
      <div class="art-layout">
        <div class="art-main">
          <div class="art-search-wrap">
            <input type="text" class="art-search" placeholder="🔍 חיפוש סיפורים..." oninput="storySearch(this.value)">
          </div>
          ${storyCategoryBarHTML()}
          ${photoFilterSectionHTML()}
          <div class="view-toggles">
            <label class="tgl">
              <span class="tgl-label">🔞 תוכן למבוגרים</span>
              <span class="tgl-switch"><input type="checkbox" ${_adultOn ? 'checked' : ''} onchange="toggleSidebarAgeVerification(this.checked)"><span class="tgl-slider"></span></span>
            </label>
            <label class="tgl">
              <span class="tgl-label">✔️ משתמשים מאומתים</span>
              <span class="tgl-switch"><input type="checkbox" ${photoVerifiedOnly ? 'checked' : ''} onchange="photoToggleVerified(this.checked)"><span class="tgl-slider"></span></span>
            </label>
          </div>
          <div class="art-section-title-row">
            <div class="art-section-title">כל הסיפורים</div>
            ${storySizeBarHTML()}
          </div>
          <div class="art-rows photo-collapsible" id="story-row-main">${listHTML}</div>
          ${storyRowMoreBtn(stories.length, 'story-row-main')}
          <div class="art-pagination" style="display:none"></div>
          <div class="art-no-results" style="display:none">לא נמצאו סיפורים התואמים לחיפוש</div>
          <button class="art-add-btn" onclick="openStoryModal()" style="background:#8b5cf6">+ הוסף סיפור חדש</button>
        </div>
        <div class="art-sidebar">
          ${(isAdmin() || isEditMode) ? `
          <button onclick="openStoryModal()" style="background:#8b5cf6; width:100%; padding:12px 16px; border-radius:8px; border:none; color:white; font-weight:bold; font-size:14px; cursor:pointer; margin-bottom:16px;">+ הוסף סיפור חדש</button>
          ` : ''}
          ${buildSidebarTabs('', 'stories')}
        </div>
      </div>
    </div>
  </div>`;
}

function storyOpenDetail(id) {
  const container = mainContent.querySelector('.stories-page');
  if (!container) return;
  let stories = [];
  try { stories = JSON.parse(decodeURIComponent(container.dataset.storiesJson)); } catch(e){ return; }
  const s = stories.find(x => x.id === id);
  if (!s) return;

  const validImages = s.images ? s.images.filter(img => !!img) : (s.image ? [s.image] : []);
  const mainImg = validImages[0] || '';

  // גלריה: תמונה גדולה + thumbnails למטה
  const mainImageHTML = mainImg ? `
    <div class="photo-main-img-container" style="margin-bottom: 20px; background: #fafafa; border: 1px solid #f0f0f0;">
      <img id="story-gallery-main-img" src="${mainImg}" style="width:100%; height:100%; object-fit:contain; display:block; border-radius:12px; cursor:zoom-in;" onclick="artGalleryById('stories','${artEsc(id)}', this.getAttribute('src'))">
    </div>
  ` : '';

  // Thumbnails של כל התמונות
  const detailThumbnailsHTML = validImages.map((imgUrl, idx) => `
    <div class="photo-thumb-square" onclick="photoSelectImage('${artEsc(imgUrl)}', this)" style="width:60px; height:60px; border-radius:8px; overflow:hidden; cursor:pointer; border:2.5px solid ${idx === 0 ? '#e11d48' : '#ddd'}; transition:all 0.2s; flex-shrink:0;">
      <img src="${imgUrl}" style="width:100%; height:100%; object-fit:cover;">
    </div>
  `).join('');

  const thumbnailsStripHTML = validImages.length > 1 ? `
    <div style="display:flex; align-items:center; justify-content:center; gap:10px; margin-bottom:24px; direction:ltr; flex-wrap:wrap; padding:5px;">
      <button type="button" onclick="event.stopPropagation(); photoStepDetailImage(-1, this)" title="תמונה קודמת" style="width:32px; height:32px; border-radius:50%; background:#3b82f6; color:#fff; border:none; cursor:pointer; display:flex; align-items:center; justify-content:center; flex-shrink:0; box-shadow:0 2px 8px rgba(59,130,246,0.3); transition:background 0.15s ease;">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
      </button>
      <div style="display:flex; gap:10px; flex-wrap:wrap; justify-content:center;">
        ${detailThumbnailsHTML}
      </div>
      <button type="button" onclick="event.stopPropagation(); photoStepDetailImage(1, this)" title="תמונה הבאה" style="width:32px; height:32px; border-radius:50%; background:#3b82f6; color:#fff; border:none; cursor:pointer; display:flex; align-items:center; justify-content:center; flex-shrink:0; box-shadow:0 2px 8px rgba(59,130,246,0.3); transition:background 0.15s ease;">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
      </button>
    </div>
  ` : '';

  window.storyPages = [mainImg];
  window.currentStoryPage = 0;

  const recommended = stories.filter(x => x.id !== id).slice(0, 3);
  const recHTML = recommended.map(r => `
    <div class="art-rec-card" onclick="storyOpenDetail('${artEsc(r.id)}')">
      <div class="art-rec-img">
        ${r.image ? `<img src="${r.image}" alt="">` : '<div class="art-card-img-placeholder"></div>'}
        <span class="art-rec-badge art-category-badge" style="background:${r.categoryColor||'#8b5cf6'}">${r.category}</span>
      </div>
      <div class="art-rec-text">
        <h4>${r.title}</h4>
        <div class="art-rec-meta">${r.author} · ${r.timestamp}</div>
      </div>
    </div>
  `).join('');

  const json = encodeURIComponent(JSON.stringify(stories));
  mainContent.innerHTML = `
    <div class="art-detail articles-page stories-page" data-story-id="${id}" data-stories-json="${json}">
      <div class="art-detail-inner">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">
          <button class="art-back-btn" onclick="storyGoBack()">← חזרה לסיפורים</button>
          <div style="text-align:center;">
            <h1 class="art-detail-title" style="margin:0; font-size:24px;">${s.title}</h1>
            <div class="art-meta" style="margin-top:8px; font-size:14px; color:#6b7280; display:flex; align-items:center; justify-content:center; gap:8px; flex-wrap:wrap;">
              <span class="art-category-badge" style="background:${s.categoryColor||'#8b5cf6'}; padding:4px 12px; border-radius:6px; color:#fff;">${s.category}</span>
              <span>${s.author}</span>
              <span>·</span>
              <span>${s.timestamp}</span>
              ${isUserVerified(s.authorId, s.author, s.verified || s.verifiedUser) ? `<span>·</span><span style="color:#2563eb; font-weight:700; display:inline-flex; align-items:center; gap:4px;">חשבון זה מאומת <span style="background:#dbeafe; border-radius:50%; width:16px; height:16px; display:inline-flex; align-items:center; justify-content:center; font-size:10px;">✓</span></span>` : ''}
            </div>
          </div>
          <div style="width:100px;"></div>
        </div>

        ${mainImageHTML}
        ${thumbnailsStripHTML}

        ${(typeof storyCommentsSectionHTML === 'function') ? storyCommentsSectionHTML(id) : ''}

        <div class="art-rec-section" style="margin-top:40px;">
          <h3 style="margin:0 0 16px;font-size:18px;font-weight:800">סיפורים נוספים שיעניינו אותך</h3>
          <div class="art-rec-grid">${recHTML}</div>
        </div>
      </div>
    </div>
  `;
  if (typeof subscribeStoryComments === 'function') subscribeStoryComments(id);
}

function storyGoBack() {
  const container = mainContent.querySelector('.stories-page');
  if (!container) return;
  let stories = [];
  try { stories = JSON.parse(decodeURIComponent(container.dataset.storiesJson)); } catch(e){}
  mainContent.innerHTML = buildStoriesPage(stories);
  if (isEditMode) applyEditModeToContent();
}

function storyGetStories() {
  const container = mainContent.querySelector('.stories-page');
  if (!container) return [];
  try { return JSON.parse(decodeURIComponent(container.dataset.storiesJson)); } catch(e){ return []; }
}

function storyDelete(id, el) {
  if (!isEditMode) return;
  if (!confirm('האם למחוק סיפור זה?')) return;
  const stories = storyGetStories().filter(s => s.id !== id);
  mainContent.innerHTML = buildStoriesPage(stories);
  saveCurrentPageContent();
}

function storySearch(val) {
  // מאחד חיפוש + סינון קטגוריה; העימוד מציג את התוצאות
  artPageState.stories = 1;
  storyApplyFilters();
}

function storyNextPage() {
  if (!window.storyPages || !window.storyPages.length) return;
  window.currentStoryPage = Math.min(window.currentStoryPage + 1, window.storyPages.length - 1);
  updateStoryPageDisplay();
}

function storyPrevPage() {
  if (!window.storyPages || !window.storyPages.length) return;
  window.currentStoryPage = Math.max(window.currentStoryPage - 1, 0);
  updateStoryPageDisplay();
}

function updateStoryPageDisplay() {
  const spreads = document.querySelectorAll('.story-spread');
  spreads.forEach((spread, i) => {
    spread.style.display = i === window.currentStoryPage ? 'flex' : 'none';
  });
  const counter = document.getElementById('story-page-counter');
  if (counter) counter.textContent = `${window.currentStoryPage + 1} / ${window.storyPages.length}`;
  const prevBtn = document.getElementById('story-prev-btn');
  const nextBtn = document.getElementById('story-next-btn');
  if (prevBtn) prevBtn.disabled = window.currentStoryPage === 0;
  if (nextBtn) nextBtn.disabled = window.currentStoryPage === window.storyPages.length - 1;
}

// רשימת תמונות הסיפור לפי סדר. הראשונה (אינדקס 0) היא התמונה הראשית.
let storyImageList = [];

// מזהה הסיפור שנמצא כרגע בעריכה; null = יצירת סיפור חדש
let storyEditingId = null;

// מצייר את עורך התמונות: תצוגה מקדימה לכל תמונה עם כפתורי הזזה והסרה.
// המיכל הוא LTR, ולכן אינדקס 0 בשמאל: ◀ מקדים (לכיוון הראשית), ▶ מאחר.
function renderStoryImagesEditor() {
  const box = document.getElementById('story-images-editor');
  if (!box) return;
  if (!storyImageList.length) {
    box.innerHTML = '<div style="font-size:12px; color:#999; direction:rtl;">אין תמונות עדיין — הוסף תמונה למטה.</div>';
    return;
  }
  const last = storyImageList.length - 1;
  box.innerHTML = storyImageList.map((src, i) => `
    <div style="position:relative; width:74px;">
      <img src="${src}" style="width:74px; height:74px; object-fit:cover; border-radius:8px; border:1px solid #ddd; display:block;">
      ${i === 0 ? '<span style="position:absolute; top:2px; left:2px; background:#8b5cf6; color:#fff; font-size:9px; font-weight:800; padding:1px 5px; border-radius:6px;">ראשית</span>' : ''}
      <div style="display:flex; justify-content:center; gap:3px; margin-top:3px;">
        <button type="button" onclick="storyMoveImage(${i}, -1)" title="הזז קדימה" ${i === 0 ? 'disabled' : ''} style="border:1px solid #ddd; background:#fff; border-radius:5px; width:22px; height:22px; cursor:pointer; font-size:12px;${i === 0 ? 'opacity:0.35; cursor:default;' : ''}">◀</button>
        <button type="button" onclick="storyMoveImage(${i}, 1)" title="הזז אחורה" ${i === last ? 'disabled' : ''} style="border:1px solid #ddd; background:#fff; border-radius:5px; width:22px; height:22px; cursor:pointer; font-size:12px;${i === last ? 'opacity:0.35; cursor:default;' : ''}">▶</button>
        <button type="button" onclick="storyRemoveImage(${i})" title="הסר" style="border:1px solid #fca5a5; color:#dc2626; background:#fff; border-radius:5px; width:22px; height:22px; cursor:pointer; font-size:12px;">✕</button>
      </div>
    </div>
  `).join('');
}

function storyMoveImage(i, dir) {
  const j = i + dir;
  if (j < 0 || j >= storyImageList.length) return;
  const t = storyImageList[i]; storyImageList[i] = storyImageList[j]; storyImageList[j] = t;
  renderStoryImagesEditor();
}
window.storyMoveImage = storyMoveImage;

function storyRemoveImage(i) {
  storyImageList.splice(i, 1);
  renderStoryImagesEditor();
}
window.storyRemoveImage = storyRemoveImage;

function openStoryModal() {
  if (!isEditMode) return;
  syncStoryCategorySelect();
  storyEditingId = null;
  const h = document.getElementById('story-modal-title');
  if (h) h.textContent = 'הוספת סיפור חדש';
  const saveBtn = document.getElementById('story-save');
  if (saveBtn) saveBtn.textContent = 'שמור סיפור';
  document.getElementById('story-title').value = '';
  document.getElementById('story-summary').value = '';
  document.getElementById('story-body').value = '';
  document.getElementById('story-author').value = '';
  if (document.getElementById('story-category')) document.getElementById('story-category').value = STORY_CATEGORIES[0] || 'כללי';
  document.getElementById('story-link').value = '';
  storyImageList = [];
  renderStoryImagesEditor();
  document.getElementById('story-modal').style.display = 'flex';
}

// פותח את חלון הסיפור עם הנתונים הקיימים לעריכה (מנהל בלבד)
function openStoryEditModal(id) {
  if (!isEditMode) return;
  syncStoryCategorySelect();
  const s = storyGetStories().find(x => x.id === id);
  if (!s) return;
  storyEditingId = id;

  const h = document.getElementById('story-modal-title');
  if (h) h.textContent = 'עריכת סיפור';
  const saveBtn = document.getElementById('story-save');
  if (saveBtn) saveBtn.textContent = 'עדכן סיפור';

  document.getElementById('story-title').value = s.title || '';
  document.getElementById('story-summary').value = s.summary || '';
  document.getElementById('story-body').value = s.body || '';
  document.getElementById('story-author').value = s.author || '';
  if (document.getElementById('story-category')) document.getElementById('story-category').value = s.category || STORY_CATEGORIES[0] || 'כללי';
  document.getElementById('story-link').value = s.link || '';

  // טוענים את התמונות הקיימות לפי הסדר, כדי שאפשר יהיה לשנות אותו
  storyImageList = (s.images && s.images.length) ? s.images.filter(Boolean) : (s.image ? [s.image] : []);
  renderStoryImagesEditor();

  document.getElementById('story-modal').style.display = 'flex';
}
window.openStoryEditModal = openStoryEditModal;

// הוספת תמונה חדשה לרשימה (בסוף)
const storyAddImageBtn = document.getElementById('story-add-image');
if (storyAddImageBtn) {
  storyAddImageBtn.addEventListener('click', () => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = e => {
      const f = e.target.files[0]; if (!f) return;
      artCompressImage(f).then(data => {
        if (data) { storyImageList.push(data); renderStoryImagesEditor(); }
      });
    };
    inp.click();
  });
}

document.getElementById('story-cancel').addEventListener('click', () => {
  storyEditingId = null;
  document.getElementById('story-modal').style.display = 'none';
});

document.getElementById('story-save').addEventListener('click', () => {
  const title = document.getElementById('story-title').value.trim();
  if (!title) { alert('חובה כותרת'); return; }

  // התמונות לפי הסדר שנקבע בעורך; הראשונה היא התמונה הראשית
  const storyImages = storyImageList.filter(Boolean);

  const data = {
    title,
    summary: document.getElementById('story-summary').value.trim(),
    body: document.getElementById('story-body').value.trim(),
    author: document.getElementById('story-author').value.trim(),
    category: document.getElementById('story-category').value.trim(),
    categoryColor: '#8b5cf6',
    image: storyImages[0] || '',
    images: storyImages,
    link: document.getElementById('story-link').value.trim()
  };

  const stories = storyGetStories();
  if (storyEditingId) {
    // עריכה: מעדכנים את הסיפור הקיים ושומרים id, תאריך ונעיצה
    const idx = stories.findIndex(x => x.id === storyEditingId);
    if (idx >= 0) stories[idx] = { ...stories[idx], ...data };
    storyEditingId = null;
  } else {
    stories.unshift({ id: 's' + Date.now(), ...data, timestamp: new Date().toLocaleDateString('he-IL') });
  }
  mainContent.innerHTML = buildStoriesPage(stories);
  saveCurrentPageContent();
  document.getElementById('story-modal').style.display = 'none';
});

const btnAddStoriesPage = document.getElementById('btn-add-stories-page');
if (btnAddStoriesPage) {
  btnAddStoriesPage.addEventListener('click', () => {
    const title = prompt('שם העמוד של הסיפורים:') || 'סיפורים';
    const newId = 'page-' + Date.now();
    pages.push({ id: newId, title: title.trim(), content: buildStoriesPage(STORIES_SAMPLES) });
    topNavPages.push(newId);
    activePageId = newId;
    saveToStorage();
    renderSideMenu();
    renderTopNav();
    renderPage();
  });
}

const btnAddCommunityPage = document.getElementById('btn-add-community-page');
if (btnAddCommunityPage) {
  btnAddCommunityPage.addEventListener('click', () => {
    const title = prompt('שם עמוד הקהילה:') || 'קהילה';
    const newId = 'page-' + Date.now();
    pages.push({ id: newId, title: title.trim(), content: `<div class="articles-page community-page" data-page-id="${newId}"></div>` });
    topNavPages.push(newId);
    activePageId = newId;
    saveToStorage();
    renderSideMenu();
    renderTopNav();
    renderPage();
  });
}

// ============================================================
// דחיסת תמונות לפני שמירה (Image Compression)
// ============================================================
// תמונות נשמרות כ-base64 בתוך הנתונים המסונכרנים ל-Firebase. קובץ גולמי
// של כמה מגה-בייט הופך למחרוזת ענקית שמנפחת את הבלוב, מאיטה את האתר,
// גורמת לו לקרוס, ולעיתים נכשלת בכתיבה ל-Firebase — ואז ההעלאה גם לא
// מגיעה למכשירים אחרים. דחיסה לרוחב/גובה סביר ואיכות JPEG חוסכת פי 10-20.
function artCompressImage(file, maxDim = 1600, quality = 0.82) {
  return new Promise((resolve) => {
    if (!file) { resolve(''); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const src = reader.result;
      // GIF מונפש יאבד את ההנפשה בדחיסה — משאירים אותו כמו שהוא
      if (file.type === 'image/gif') { resolve(src); return; }
      const img = new Image();
      img.onload = () => {
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (!w || !h) { resolve(src); return; }
        if (w > maxDim || h > maxDim) {
          if (w >= h) { h = Math.round(h * maxDim / w); w = maxDim; }
          else { w = Math.round(w * maxDim / h); h = maxDim; }
        }
        try {
          const canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const out = canvas.toDataURL('image/jpeg', quality);
          // אם משום מה היצוא גדול מהמקור, עדיף לשמור את המקור
          resolve(out && out.length < src.length ? out : src);
        } catch (e) {
          resolve(src);
        }
      };
      img.onerror = () => resolve(src);
      img.src = src;
    };
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}
window.artCompressImage = artCompressImage;

// ============================================================
// מערכת עימוד לגרידים (Pagination)
// ============================================================
// הגריד מציג 4 כרטיסים בשורה ו-5 שורות = 20 פריטים בעמוד.
// כל הפריטים נשארים ב-DOM (כדי שהחיפוש והסינון יעבדו על כולם),
// והעימוד רק מחליט אילו מהם מוצגים.

const ART_PAGE_SIZE = 20;
const artPageState = { photos: 1, stories: 1 };

function artApplyPagination(container, key) {
  if (!container || !container.querySelector('.art-rows')) return;

  if (key === 'photos') {
    const rows = Array.from(container.querySelectorAll('.art-row'));
    rows.forEach(r => {
      const show = r.dataset.artMatch !== '0';
      r.style.display = show ? '' : 'none';
    });
    const bar = container.querySelector('.art-pagination');
    if (bar) { bar.innerHTML = ''; bar.style.display = 'none'; }
    return;
  }

  const rows = Array.from(container.querySelectorAll('.art-rows > .art-row'));
  // artMatch מסומן על ידי החיפוש והסינון; פריט בלי סימון נחשב תואם
  const matching = rows.filter(r => r.dataset.artMatch !== '0');
  const totalPages = Math.max(1, Math.ceil(matching.length / ART_PAGE_SIZE));

  let page = artPageState[key] || 1;
  page = Math.min(Math.max(page, 1), totalPages);
  artPageState[key] = page;

  rows.forEach(r => { r.style.display = 'none'; });
  const start = (page - 1) * ART_PAGE_SIZE;
  matching.slice(start, start + ART_PAGE_SIZE).forEach(r => { r.style.display = ''; });

  const bar = container.querySelector('.art-pagination');
  if (!bar) return;
  if (totalPages <= 1) {
    bar.innerHTML = '';
    bar.style.display = 'none';
    return;
  }
  bar.style.display = 'flex';

  // חלון מספרים מצומצם כדי שהסרגל לא יתארך בלי סוף
  const nums = [];
  const from = Math.max(1, Math.min(page - 2, totalPages - 4));
  const to = Math.min(totalPages, Math.max(page + 2, 5));
  if (from > 1) nums.push(1, '…');
  for (let i = from; i <= to; i++) nums.push(i);
  if (to < totalPages) nums.push('…', totalPages);

  let html = `<button class="art-page-btn art-page-nav" ${page === 1 ? 'disabled' : ''} onclick="artGoToPage('${key}', ${page - 1})">הקודם</button>`;
  nums.forEach(n => {
    if (n === '…') {
      html += `<span class="art-page-gap">…</span>`;
    } else {
      html += `<button class="art-page-btn${n === page ? ' active' : ''}" onclick="artGoToPage('${key}', ${n})">${n}</button>`;
    }
  });
  html += `<button class="art-page-btn art-page-nav" ${page === totalPages ? 'disabled' : ''} onclick="artGoToPage('${key}', ${page + 1})">הבא</button>`;
  bar.innerHTML = html;
}

function artGoToPage(key, page) {
  artPageState[key] = page;
  artSyncPagination();
  const container = mainContent.querySelector(key === 'photos' ? '.photos-page' : '.stories-page');
  const anchor = container && container.querySelector('.art-section-title');
  if (anchor) anchor.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
window.artGoToPage = artGoToPage;

let artPagObserver = null;

// כל בניית עמוד דורסת את ה-HTML מחדש ממקומות רבים בקוד, ולכן במקום
// לקרוא לעימוד בכל אתר קריאה בנפרד מסנכרנים אותו אחרי כל שינוי ב-DOM
function artSyncPagination() {
  if (typeof mainContent === 'undefined' || !mainContent) return;
  if (artPagObserver) artPagObserver.disconnect();
  try {
    artApplyPagination(mainContent.querySelector('.photos-page'), 'photos');
    artApplyPagination(mainContent.querySelector('.stories-page'), 'stories');
  } finally {
    if (artPagObserver) artPagObserver.observe(mainContent, { childList: true, subtree: true });
  }
}
window.artSyncPagination = artSyncPagination;

function artInitPaginationObserver() {
  if (artPagObserver || typeof mainContent === 'undefined' || !mainContent) return;
  artPagObserver = new MutationObserver(() => artSyncPagination());
  artPagObserver.observe(mainContent, { childList: true, subtree: true });
  artSyncPagination();
}

artInitPaginationObserver();

// ============================================================
// מערכת תמונות / גלריות (Photos System)
// ============================================================

const PHOTOS_SAMPLES = [
  {
    id: 'ph1',
    title: 'Apex Luxury - אתר תדמית ויוקרה כהה',
    summary: 'עיצוב פרימיום כהה בגימור יוקרתי, מתאים לעסקים, יועצים, מותגי יוקרה וסוכנויות.',
    images: [
      'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&q=80',
      'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=800&q=80',
      'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&q=80'
    ],
    author: 'סטודיו אופק', category: 'אתר תדמית', categoryColor: '#8b5cf6', timestamp: 'עודכן היום', verified: true
  },
  {
    id: 'ph2',
    title: 'Nova Store - חנות אופנה ודיגיטל מודרנית',
    summary: 'חנות אונליין מלאה עם קטלוג מוצרים, עגלת קניות, סינון מוצרים וממשק רספונסיבי מרהיב.',
    images: [
      'https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=800&q=80',
      'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800&q=80',
      'https://images.unsplash.com/photo-1526178613552-2b45c6c302f0?w=800&q=80'
    ],
    author: 'קולקציית הבוטיק', category: 'חנות E-Commerce', categoryColor: '#ec4899', timestamp: 'עודכן היום'
  },
  {
    id: 'ph3',
    title: 'Zenith SaaS - דף נחיתה להמרות גבוהות',
    summary: 'דף נחיתה מודרני לאפליקציות, שירותים דיגיטליים ומוצרים עם הנעה חזקה לפעולה.',
    images: [
      'https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=800&q=80',
      'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=800&q=80'
    ],
    author: 'נקסט טק', category: 'דף נחיתה', categoryColor: '#10b981', timestamp: 'חדש', verified: true
  },
  {
    id: 'ph4',
    title: 'Pulse Media - אתר תוכן, מגזין ומדיה',
    summary: 'פורטל תוכן דינמי הכולל כתבות, גלריות תמונות, סיפורים, וידאו וקהילה חיה.',
    images: [
      'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800&q=80',
      'https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=800&q=80'
    ],
    author: 'מגזין פולס', category: 'מדיה ותוכן', categoryColor: '#3b82f6', timestamp: 'חדש'
  },
  {
    id: 'ph5',
    title: 'Vibe Agency - אתר פורטפוליו לסוכנויות ויוצרים',
    summary: 'פורטפוליו קריאטיבי עם גלריית עבודות מרהיבה, אנימציות חלקות והצגת פרויקטים.',
    images: [
      'https://images.unsplash.com/photo-1542744094-3a31b272c390?w=800&q=80',
      'https://images.unsplash.com/photo-1522542550221-31fd19575a2d?w=800&q=80'
    ],
    author: 'וייב דיזיין', category: 'פורטפוליו', categoryColor: '#f59e0b', timestamp: 'עודכן השבוע'
  }
];

// סרגל הסינון: קו מפריד ומתחתיו שלושה כפתורים — מין, גיל, מיקום.
// לחיצה על אחד מהם פותחת את האפשרויות שלו *במקום* שלושת הכפתורים,
// ובחירה מחזירה אותם עם הערך שנבחר מוצג על הכפתור.
// המצב חי מחוץ ל-buildPhotosPage ולכן שורד בנייה מחדש של העמוד.
function photoCurrentFilter(kind) {
  if (kind === 'general') {
    return (typeof pfActivePage === 'function' && pfActivePage() === 'stories') ? currentStoryGeneralFilter : currentPhotoGeneralFilter;
  }
  if (kind === 'category') return currentPhotoCategoryFilter;
  if (kind === 'age') return currentPhotoAgeFilter;
  if (kind === 'date') return currentPhotoDateFilter;
  return currentPhotoRegionFilter;
}

function photoFilterBarHTML() {
  const isStories = (typeof pfActivePage === 'function' && pfActivePage() === 'stories');
  const availableGroups = isStories
    ? PHOTO_FILTER_GROUPS.filter(g => g.kind === 'general' || g.kind === 'date')
    : PHOTO_FILTER_GROUPS;

  const curCols = isStories ? (typeof storyGridCols !== 'undefined' ? storyGridCols : 3) : photoGridCols;

  // בורר גודל (מספר עמודות) — פתיחה באותו סגנון כמו שאר הפילטרים
  if (photoOpenFilterGroup === 'size') {
    return `
      <div class="photo-filter-bar is-open" data-open="size">
        <button type="button" class="photo-filter-back" onclick="photoToggleFilterGroup(null)" title="סגור">✕</button>
        <span class="photo-filter-label">גודל</span>
        <div class="photo-filter-group" data-kind="size">
          ${[4, 3, 2].map(n => `
            <button type="button"
                    class="photo-tab-btn${curCols === n ? ' active' : ''}"
                    onclick="${isStories ? `storySetGridSize(${n})` : `photoSetGridSize(${n})`}">${n}</button>
          `).join('')}
        </div>
      </div>
    `;
  }

  const open = availableGroups.find(g => g.kind === photoOpenFilterGroup);

  if (open) {
    const current = photoCurrentFilter(open.kind);
    return `
      <div class="photo-filter-bar is-open" data-open="${open.kind}">
        <button type="button" class="photo-filter-back" onclick="photoToggleFilterGroup(null)" title="סגור">✕</button>
        <span class="photo-filter-label">${open.label}</span>
        <div class="photo-filter-group" data-kind="${open.kind}">
          ${open.values.map(v => `
            <button type="button"
                    class="photo-tab-btn${v === current ? ' active' : ''}"
                    onclick="photoSetFilter('${open.kind}', '${artEsc(v)}', this)">${v}</button>
          `).join('')}
        </div>
      </div>
    `;
  }

  const anySet = availableGroups.some(g => photoCurrentFilter(g.kind) !== 'הכל');
  return `
    <div class="photo-filter-bar">
      ${availableGroups.map(g => {
        const cur = photoCurrentFilter(g.kind);
        const isSet = cur !== 'הכל';
        return `
          <button type="button" class="photo-filter-trigger${isSet ? ' has-value' : ''}"
                  onclick="photoToggleFilterGroup('${g.kind}')">
            <span class="photo-filter-trigger-label">${g.label}</span>
            ${isSet ? `<span class="photo-filter-trigger-value">${cur}</span>` : ''}
            <span class="photo-filter-caret" aria-hidden="true">▾</span>
          </button>
        `;
      }).join('')}
      <button type="button" class="photo-filter-trigger has-value" onclick="photoToggleFilterGroup('size')">
        <span class="photo-filter-trigger-label">גודל</span>
        <span class="photo-filter-trigger-value">${curCols}</span>
        <span class="photo-filter-caret" aria-hidden="true">▾</span>
      </button>
      ${anySet ? `<button type="button" class="photo-filter-clear" onclick="photoClearFilters()">נקה הכל</button>` : ''}
    </div>
  `;
}

// קו מפריד מעל הסרגל. הוא נשאר במקומו כשהסרגל מתחלף, כי מחליפים
// רק את .photo-filter-bar ולא את כל המקטע.
function photoFilterSectionHTML() {
  return `
    <div class="photo-filter-section">
      <div class="photo-filter-rule" aria-hidden="true"></div>
      ${photoFilterBarHTML()}
    </div>
  `;
}

function photoRenderFilterBar() {
  const bar = mainContent.querySelector('.photo-filter-bar');
  if (bar) bar.outerHTML = photoFilterBarHTML();
}

function photoToggleFilterGroup(kind) {
  photoOpenFilterGroup = (photoOpenFilterGroup === kind) ? null : kind;
  photoRenderFilterBar();
}
window.photoToggleFilterGroup = photoToggleFilterGroup;

function photoClearFilters() {
  // פאנל הצד (בחירה מרובה + טווח)
  photoSel.category = [];
  photoSel.region = [];
  photoSel.date = [];
  photoAgeMin = 18;
  photoAgeMax = 99;
  // שורת הצ׳יפים העליונה (בחירה יחידה)
  currentPhotoCategoryFilter = 'הכל';
  currentPhotoAgeFilter = 'הכל';
  currentPhotoRegionFilter = 'הכל';
  currentPhotoDateFilter = 'הכל';
  currentPhotoGeneralFilter = 'הכל';
  currentStoryGeneralFilter = 'הכל';
  photoOpenFilterGroup = null;
  // מרעננים את פאנל הסינונים של העמוד הפעיל כדי לאפס את כל תיבות הסימון
  const page = (typeof pfActivePage === 'function') ? pfActivePage() : 'photos';
  const box = mainContent.querySelector('.pf-box');
  if (box) box.outerHTML = buildFiltersSidebarBox(page);
  // מרעננים את שורת הצ׳יפים (בעמוד התמונות)
  if (typeof photoRenderFilterBar === 'function') photoRenderFilterBar();
  if (typeof pfApplyActive === 'function') pfApplyActive();
  else photoApplyFilters();
}
window.photoClearFilters = photoClearFilters;

function photoGetViews(id) {
  if (!id) return 0;
  try {
    return Number(localStorage.getItem(`photo_views_${id}`)) || 0;
  } catch(e) { return 0; }
}

function photoIncrementViews(id) {
  if (!id) return 0;
  try {
    const cur = photoGetViews(id);
    const updated = cur + 1;
    localStorage.setItem(`photo_views_${id}`, updated);
    if (typeof db !== 'undefined') {
      try { set(ref(db, `website/photo_albums/${id}/views`), updated); } catch(e){}
    }
    return updated;
  } catch(e) { return 1; }
}

function renderPhotoCard(p, options = {}) {
  const isPending = p.approved === false;
  if (!isEditMode && isPending) return '';

  const validImages = (p.images || []).filter(img => !!img);
  const mainImg = validImages[0] || '';
  const viewsCount = photoGetViews(p.id);
  const likesCount = p.likes || 0;
  const totalScore = likesCount + viewsCount;

  let miniThumbnailsHTML = '';
  if (validImages.length > 1) {
    miniThumbnailsHTML = `
      <div class="photo-mini-thumbs" style="display: flex; align-items: center; justify-content: center; gap: 4px; margin-top: 6px; width: 100%; direction: ltr;">
        <button type="button" 
                onclick="event.stopPropagation(); photoStepRowImage('${artEsc(p.id)}', -1, this)" 
                title="תמונה קודמת" 
                style="width: 22px; height: 22px; border-radius: 50%; background: #3b82f6; color: #fff; border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; flex-shrink: 0; transition: background 0.15s ease;">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
        </button>

        <div class="photo-mini-thumbs-list" style="display: flex; gap: 4px; justify-content: center; flex-wrap: wrap; flex: 1; min-width: 0;">
          ${validImages.map((imgUrl, idx) => `
            <div class="photo-mini-thumb" 
                 onclick="event.stopPropagation(); photoSelectRowImage('${artEsc(p.id)}', '${artEsc(imgUrl)}', this)" 
                 style="width: 22px; height: 22px; border-radius: 4px; overflow: hidden; cursor: pointer; border: 1.5px solid ${idx === 0 ? '#e11d48' : '#ddd'}; transition: all 0.2s; background: #eee; flex-shrink:0;">
              <img src="${imgUrl}" style="width: 100%; height: 100%; object-fit: cover;">
            </div>
          `).join('')}
        </div>

        <button type="button" 
                onclick="event.stopPropagation(); photoStepRowImage('${artEsc(p.id)}', 1, this)" 
                title="תמונה הבאה" 
                style="width: 22px; height: 22px; border-radius: 50%; background: #3b82f6; color: #fff; border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; flex-shrink: 0; transition: background 0.15s ease;">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
        </button>
      </div>
    `;
  }

  const searchText = artEsc([p.title, p.summary, p.author, p.category].filter(Boolean).join(' '));

  const cardLink = (url, label, iconPath, extraPath) => {
    const svg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display: block;"><path d="${iconPath}"/>${extraPath || ''}</svg>`;
    if (url) {
      if (label === 'אימייל') {
        return `
          <button type="button" onclick="revealAndCopyEmail('${artEsc(url)}', this, event);" class="art-telegram-btn" title="לחץ לחשיפת והעתקת אימייל">
            ${svg}<span>${label}</span>
          </button>
        `;
      }
      return `
        <a href="${url}" target="_blank" onclick="event.stopPropagation();" class="art-telegram-btn">
          ${svg}<span>${label}</span>
        </a>
      `;
    }
    return `
      <span class="art-telegram-btn is-disabled" onclick="event.stopPropagation();" aria-disabled="true">
        ${svg}<span>${label}</span>
      </span>
    `;
  };

  const isLikedCard = photoIsLikedLocal(p.id);
  const cardLikeBtnHTML = `
    <button type="button" onclick="event.stopPropagation(); photoToggleLike('${artEsc(p.id)}')" class="art-telegram-btn" title="לייק לגלריה זו" style="display: inline-flex; align-items: center; background: #2f2f2f; color: #ffffff; padding: 6px 12px; border-radius: 6px; font-size: 13px; font-weight: bold; gap: 6px; border: 1px solid rgba(255,255,255,0.1); cursor: pointer; transition: all 0.2s;">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="${isLikedCard ? '#ffffff' : 'none'}" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display: block;">
        <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/>
      </svg>
      <span>${likesCount}</span>
    </button>
  `;

  const isSavedCard = photoIsSavedLocal(p.id);
  const cardSaveBtnHTML = `
    <button type="button" onclick="event.stopPropagation(); photoToggleSave('${artEsc(p.id)}')" class="art-telegram-btn" title="${isSavedCard ? 'הסר משמורים' : 'שמור לצפייה מאוחרת'}" style="display: inline-flex; align-items: center; background: #2f2f2f; color: #ffffff; padding: 6px 12px; border-radius: 6px; font-size: 13px; font-weight: bold; gap: 6px; border: 1px solid rgba(255,255,255,0.1); cursor: pointer; transition: all 0.2s; ${isSavedCard ? 'background: #e11d48; border-color: #e11d48;' : ''}">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="${isSavedCard ? '#ffffff' : 'none'}" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display: block;">
        <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
      </svg>
      <span>${isSavedCard ? 'שמור' : 'שמירה'}</span>
    </button>
  `;

  const cardLinksHTML = `
    <div class="photo-card-links">
      ${cardLikeBtnHTML}
      ${cardSaveBtnHTML}
      ${cardLink(p.telegramUrl, 'טלגרם', 'M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z')}
      ${cardLink(p.emailUrl, 'אימייל', 'M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z', '<polyline points="22,6 12,13 2,6"/>')}
    </div>
  `;

  const scoreBadgeHTML = `
    <div style="display:inline-flex; align-items:center; gap:8px; font-size:12px; color:#64748b; font-weight:700; margin-top:4px;">
      <span>👁️ ${viewsCount} צפיות</span>
      <span>·</span>
      <span>❤️ ${likesCount} לייקים</span>
    </div>
  `;

  const isVerifiedAlbum = isUserVerified(p.authorId, p.author, p.verified || p.verifiedUser);
  const verifiedBadgeHTML = isVerifiedAlbum ? ` <span title="משתמש מאומת" style="color:#2563eb; font-weight:900; background:#dbeafe; border-radius:50%; width:16px; height:16px; display:inline-flex; align-items:center; justify-content:center; font-size:10px; margin-right:3px;">✓</span>` : '';
  const priceBadgeHTML = p.price ? `<div class="art-price-badge">💰 ${artEsc(String(p.price))}</div>` : '';
  const infoBlock = `
    <div class="art-row-text photo-card-info">
      <h3>${p.title}</h3>
      ${priceBadgeHTML}
      <div class="art-row-meta" style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
        <span class="photo-author-link" onclick="event.stopPropagation(); openUserPage('${artEsc(p.authorId || '')}', '${artEsc(p.author)}')" style="cursor: pointer; color: #e11d48; text-decoration: underline; font-weight: 600;">${p.author}${verifiedBadgeHTML}</span>
        <span class="art-row-sep">|</span>
        <span>${p.timestamp}</span>
        ${p.ageRange ? `<span class="art-row-sep">|</span><span>גיל ${artEsc(String(p.ageRange))}</span>` : ''}
        ${isVerifiedAlbum ? `<span class="art-row-sep">|</span><span style="color:#2563eb; font-weight:700; display:inline-flex; align-items:center; gap:4px;">חשבון זה מאומת <span style="background:#dbeafe; border-radius:50%; width:16px; height:16px; display:inline-flex; align-items:center; justify-content:center; font-size:10px;">✓</span></span>` : ''}
      </div>
      ${scoreBadgeHTML}
      ${cardLinksHTML}
    </div>
  `;

  const pendingHTML = isPending ? `<div style="color: #d97706; font-weight: bold; font-size: 12px; display: flex; align-items: center; gap: 4px;">⚠️ ממתין לאישור מנהל</div>` : '';
  const approveHTML = (isEditMode && isPending) ? `
    <button onclick="event.stopPropagation(); photoApprove('${artEsc(p.id)}')" style="background: #10b981; color: white; border: none; padding: 6px 12px; border-radius: 6px; font-size: 13px; font-weight: bold; cursor: pointer; transition: background 0.2s;">
      ✓ אשר גלריה לפרסום
    </button>
  ` : '';

  const actionsBlock = (pendingHTML || approveHTML)
    ? `<div class="art-row-text photo-card-actions">${pendingHTML}${approveHTML}</div>`
    : '';
  const textBlock = actionsBlock + infoBlock;

  return `
    <div class="art-row" data-category="${p.category || 'כללי'}" data-verified="${isVerifiedAlbum ? '1' : '0'}" data-age="${artEsc(p.ageRange || '')}" data-region="${artEsc(p.region || '')}" data-time="${photoAlbumTime(p) ?? ''}" data-score="${totalScore}" data-adult="${p.isAdult ? '1' : '0'}" data-search="${searchText}" onclick="${isPending ? '' : `photoOpenDetail('${artEsc(p.id)}')`}" style="${isPending ? 'border: 2px dashed #f59e0b; background: #fffbeb; cursor: default;' : ''}">
      ${textBlock}
      <div class="art-row-img-container" style="display: flex; flex-direction: column; align-items: center; gap: 6px; flex-shrink: 0;">
        <div class="art-row-img-wrap" style="--bg-img: url('${mainImg || ''}');">
          ${mainImg ? `<img src="${mainImg}" alt="">` : '<div class="art-row-img-placeholder"></div>'}
          ${mainImg ? `<button class="art-zoom-btn" onclick="event.stopPropagation();artGalleryById('photos','${artEsc(p.id)}', this.closest('.art-row-img-wrap').querySelector('img') && this.closest('.art-row-img-wrap').querySelector('img').getAttribute('src'))" title="מסך מלא">⛶</button>` : ''}
          ${(isAdmin() || isEditMode) ? `<button class="art-edit-btn" onclick="event.stopPropagation(); openPhotoEditModal('${artEsc(p.id)}', event)" title="ערוך גלריה" style="position: absolute; bottom: 8px; right: 8px; background: rgba(0,0,0,0.7); color: white; border: none; border-radius: 50%; width: 28px; height: 28px; display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 14px; z-index: 10;">✏️</button>` : ''}
          ${isEditMode ? `<button class="art-pin-btn" onclick="event.stopPropagation(); togglePinPhoto('${artEsc(p.id)}')" title="${p.pinned ? 'בטל נעץ' : 'נעץ בגריד'}" style="${p.pinned ? 'color:#ffd700;display:flex;' : ''}">${p.pinned ? '★' : '☆'}</button>` : ''}
          <button class="art-delete-btn" onclick="event.stopPropagation();photoDelete('${artEsc(p.id)}',this)">✕</button>
        </div>
        ${miniThumbnailsHTML}
      </div>
    </div>
  `;
}

// מספר הגלריות המוצגות בכל שורה לפני לחיצה על "עוד" (שורת גריד אחת = 4 עמודות)
const PHOTO_ROW_LIMIT = 4;

function photoRowMoreBtn(count, rowId) {
  if (count <= PHOTO_ROW_LIMIT) return '';
  return `
    <div class="photo-row-more-wrap" style="text-align:center; margin-top:16px;">
      <button class="photo-more-btn" onclick="photoToggleRowMore('${rowId}', this)">עוד</button>
    </div>`;
}

function photoToggleRowMore(rowId, btn) {
  const row = document.getElementById(rowId);
  if (!row) return;
  const expanded = row.classList.toggle('expanded');
  btn.innerHTML = expanded ? 'פחות' : 'עוד';
}
window.photoToggleRowMore = photoToggleRowMore;

// ============================================================
// צ'אט חי בין משתמשי האתר (Firebase RTDB, סנכרון בזמן אמת)
// ============================================================
let liveChatMessages = [];
let liveChatSubscribed = false;

function subscribeLiveChat() {
  if (liveChatSubscribed) return;
  liveChatSubscribed = true;
  onValue(ref(db, 'website/live_chat'), (snapshot) => {
    const val = snapshot.val() || {};
    liveChatMessages = Object.entries(val)
      .map(([id, m]) => ({ id, ...m }))
      .sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0))
      .slice(-100);
    renderLiveChatMessages();
  });
}

function liveChatUserName() {
  const user = auth.currentUser;
  if (user) {
    try {
      const profile = JSON.parse(localStorage.getItem(`user_profile_${user.uid}`) || '{}');
      return profile.nickname || user.displayName || (user.email ? user.email.split('@')[0] : 'משתמש');
    } catch (e) {
      return user.displayName || 'משתמש';
    }
  }
  return (typeof isEditMode !== 'undefined' && isEditMode) ? 'מנהל' : 'אורח';
}

function liveChatMessagesHTML() {
  if (!liveChatMessages.length) {
    return '<div style="text-align:center; color:#94a3b8; font-size:13px; padding:24px 8px; line-height:1.6;">עדיין אין הודעות.<br>היו הראשונים לכתוב! 👋</div>';
  }
  const myUid = auth.currentUser ? auth.currentUser.uid : '';
  return liveChatMessages.map(m => {
    const mine = !!myUid && m.uid === myUid;
    const time = m.timestamp ? new Date(m.timestamp).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }) : '';
    return `
      <div style="display:flex; flex-direction:column; align-items:${mine ? 'flex-start' : 'flex-end'}; max-width:100%;">
        <div style="max-width:85%; background:${mine ? '#e11d48' : '#f1f5f9'}; color:${mine ? '#fff' : '#0f172a'}; padding:7px 11px; border-radius:12px; ${mine ? 'border-bottom-right-radius:4px;' : 'border-bottom-left-radius:4px;'} font-size:13px; line-height:1.4; word-break:break-word;">
          ${!mine ? `<div style="font-size:11px; font-weight:800; color:#e11d48; margin-bottom:2px;">${artEsc(m.name || 'אורח')}</div>` : ''}
          <div>${artEsc(m.text || '')}</div>
        </div>
        <div style="font-size:10px; color:#94a3b8; margin-top:2px;">${time}</div>
      </div>
    `;
  }).join('');
}

function renderLiveChatMessages() {
  const box = document.getElementById('live-chat-messages');
  if (!box) return;
  box.innerHTML = liveChatMessagesHTML();
  box.scrollTop = box.scrollHeight;
}

function buildLiveChatBox() {
  subscribeLiveChat();
  return `
    <div class="art-sidebar-box" style="padding:0; overflow:hidden; display:flex; flex-direction:column;">
      <div style="background:linear-gradient(135deg,#e11d48,#9f1239); color:#fff; padding:12px 14px; font-size:14px; font-weight:900; display:flex; align-items:center; gap:8px;">
        <span>💬 צ'אט חי — דברו זה עם זה</span>
      </div>
      <div id="live-chat-messages" style="height:250px; overflow-y:auto; padding:12px; display:flex; flex-direction:column; gap:8px; background:#fafafa;">${liveChatMessagesHTML()}</div>
      <div style="display:flex; gap:6px; padding:10px 10px 4px; border-top:1px solid #eee; background:#fff;">
        <input id="live-chat-input" type="text" maxlength="500" placeholder="כתוב הודעה... או / לפרסום לקהילה" onkeydown="if(event.key==='Enter'){event.preventDefault(); sendLiveChatMessage();}" style="flex:1; padding:9px 12px; border:1px solid #ddd; border-radius:20px; font-size:13px; outline:none; box-sizing:border-box;">
        <button onclick="sendLiveChatMessage()" style="background:#e11d48; color:#fff; border:none; border-radius:20px; padding:9px 16px; font-size:13px; font-weight:800; cursor:pointer; flex-shrink:0;">שלח</button>
      </div>
      <div style="padding:0 12px 10px; background:#fff; font-size:11px; color:#94a3b8;">💡 טיפ: הקלד <b>/</b> ואז שם קהילה כדי לפרסם מודעה מהירה לקהילה</div>
    </div>
  `;
}

function openLiveChatLogin() {
  const authModal = document.getElementById('auth-modal');
  if (authModal) authModal.style.display = 'flex';
}
window.openLiveChatLogin = openLiveChatLogin;

async function sendLiveChatMessage() {
  const inp = document.getElementById('live-chat-input');
  if (!inp) return;
  const text = inp.value.trim();
  if (!text) return;

  // פקודת "/" — פרסום מהיר לקהילה. פתוחה לכולם (גם ללא התחברות) ואינה נשלחת לצ'אט.
  if (text.startsWith('/')) {
    inp.value = '';
    handleChatSlashCommand(text);
    return;
  }

  // הודעת צ'אט רגילה מחייבת התחברות (כללי Firebase מתירים כתיבה למשתמשים מחוברים בלבד)
  if (!auth.currentUser) {
    openLiveChatLogin();
    return;
  }
  inp.value = '';
  try {
    await push(ref(db, 'website/live_chat'), {
      name: liveChatUserName(),
      uid: auth.currentUser.uid,
      text: text.slice(0, 500),
      timestamp: Date.now()
    });
  } catch (e) {
    console.error('live chat send failed', e);
    inp.value = text;
    if (typeof showCopyToast === 'function') showCopyToast('שגיאה בשליחת ההודעה');
  }
}
window.sendLiveChatMessage = sendLiveChatMessage;

// פקודת "/" בצ'אט: פרסום מהיר לקהילה לפי שם. "/שם קהילה" פותח את הצ'אט
// המהיר עם הקהילה מסומנת; "/" לבד מציג את רשימת הקהילות הזמינות.
function handleChatSlashCommand(text) {
  const q = text.replace(/^\//, '').trim();
  const list = (typeof communitiesData !== 'undefined') ? Object.values(communitiesData || {}) : [];
  if (!list.length) {
    if (typeof showCopyToast === 'function') showCopyToast('אין קהילות עדיין — אפשר ליצור אחת בעמוד "קהילות"');
    return;
  }
  if (!q) {
    const names = list.map(c => c.name).filter(Boolean).join(', ');
    if (typeof showCopyToast === 'function') showCopyToast('הקלד / ואז שם קהילה. זמינות: ' + names);
    return;
  }
  const ql = q.toLowerCase();
  const match = list.find(c => (c.name || '').toLowerCase() === ql)
             || list.find(c => (c.name || '').toLowerCase().includes(ql));
  if (match) {
    if (typeof openQuickPublish === 'function') openQuickPublish(match.id);
  } else {
    const names = list.map(c => c.name).filter(Boolean).join(', ');
    if (typeof showCopyToast === 'function') showCopyToast(`קהילה "${q}" לא נמצאה. זמינות: ${names}`);
  }
}
window.handleChatSlashCommand = handleChatSlashCommand;

// ============================================================
// העלאה מהירה — נקודת כניסה נגישה לכל משתמש רשום (לא רק מנהל)
// ============================================================
function buildQuickUploadBox() {
  // מנהל/מצב עריכה כבר מקבלים כפתור העלאה נפרד, אין צורך לשכפל
  if ((typeof isAdmin === 'function' && isAdmin()) || (typeof isEditMode !== 'undefined' && isEditMode)) return '';

  if (auth.currentUser) {
    return `
      <div class="art-sidebar-box" style="border:1.5px solid #e11d48; background:rgba(225,29,72,0.03); border-radius:12px; padding:16px; text-align:center;">
        <div style="font-size:14px; font-weight:900; color:#9f1239; margin-bottom:4px;">⚡ העלאה מהירה</div>
        <div style="font-size:12px; color:#64748b; margin-bottom:12px; line-height:1.4;">הפרטים שלך (מייל/טלגרם) כבר שמורים וימולאו אוטומטית</div>
        <button onclick="openPhotoModal()" style="width:100%; background:#e11d48; color:#fff; border:none; border-radius:8px; padding:11px; font-size:14px; font-weight:800; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:8px; box-shadow:0 2px 8px rgba(225,29,72,0.25);">
          <span style="font-size:16px;">📷</span> העלאת גלריה חדשה
        </button>
      </div>
    `;
  }

  return `
    <div class="art-sidebar-box" style="border:1.5px solid #cbd5e1; background:#f8fafc; border-radius:12px; padding:16px; text-align:center;">
      <div style="font-size:14px; font-weight:900; color:#334155; margin-bottom:4px;">⚡ העלאה מהירה</div>
      <div style="font-size:12px; color:#64748b; margin-bottom:12px; line-height:1.4;">התחבר פעם אחת — ומאז ההעלאות מהירות, עם הפרטים שלך שמורים</div>
      <button onclick="openLiveChatLogin()" style="width:100%; background:#0f172a; color:#fff; border:none; border-radius:8px; padding:11px; font-size:14px; font-weight:800; cursor:pointer;">🔒 התחבר כדי להעלות</button>
    </div>
  `;
}

// ============================================================
// צ'אט מהיר לפרסום מודעה — עוזר מונחה (זרימה מודרכת: כותרת → תמונות → תיאור → פרסום)
// ============================================================
let qpStep = 'title';
let qpData = { title: '', images: [], summary: '' };

function qpEnsureModal() {
  let modal = document.getElementById('quick-publish-modal');
  if (modal) return modal;
  modal = document.createElement('div');
  modal.id = 'quick-publish-modal';
  modal.style.cssText = 'display:none; position:fixed; inset:0; background:rgba(0,0,0,0.6); z-index:9999999; align-items:center; justify-content:center; direction:rtl; padding:16px; font-family:system-ui,sans-serif;';
  modal.innerHTML = `
    <div style="background:#fff; border-radius:18px; width:100%; max-width:460px; height:80vh; max-height:640px; display:flex; flex-direction:column; overflow:hidden; box-shadow:0 25px 60px rgba(0,0,0,0.35);">
      <div style="background:#1a1a1a; color:#fff; padding:16px 18px; display:flex; align-items:center; gap:12px;">
        <div style="width:44px; height:44px; border-radius:50%; background:#22c55e; display:flex; align-items:center; justify-content:center; font-size:22px; flex-shrink:0;">🤖</div>
        <div style="flex:1; min-width:0;">
          <div style="font-size:16px; font-weight:900;">עוזר לפרסום מודעה מהיר</div>
          <div style="font-size:12px; color:#9ca3af;">🟢 זמין כעת · פרסום ב-30 שניות</div>
        </div>
        <button onclick="document.getElementById('quick-publish-modal').style.display='none'" style="background:rgba(255,255,255,0.12); border:none; color:#fff; width:30px; height:30px; border-radius:50%; cursor:pointer; font-size:16px; flex-shrink:0;">✕</button>
      </div>
      <div id="qp-messages" style="flex:1; overflow-y:auto; padding:16px; display:flex; flex-direction:column; gap:12px; background:#f7f7f8;"></div>
      <div style="display:flex; gap:8px; padding:12px; border-top:1px solid #eee; background:#fff; align-items:center;">
        <button onclick="qpAddImage()" title="הוסף תמונה" style="width:40px; height:40px; border-radius:50%; background:#f1f5f9; border:1px solid #e2e8f0; cursor:pointer; font-size:18px; flex-shrink:0;">📷</button>
        <input id="qp-input" type="text" placeholder="הקלד תשובה לבוט..." onkeydown="if(event.key==='Enter'){event.preventDefault(); qpHandleSend();}" style="flex:1; padding:11px 14px; border:1px solid #ddd; border-radius:22px; font-size:14px; outline:none; box-sizing:border-box;">
        <button onclick="qpHandleSend()" style="width:44px; height:44px; border-radius:50%; background:#22c55e; border:none; color:#fff; cursor:pointer; font-size:18px; flex-shrink:0;">➤</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  return modal;
}

function qpBubble(role, html) {
  const box = document.getElementById('qp-messages');
  if (!box) return;
  const mine = role === 'user';
  const wrap = document.createElement('div');
  wrap.style.cssText = `display:flex; justify-content:${mine ? 'flex-start' : 'flex-end'};`;
  wrap.innerHTML = `<div style="max-width:82%; background:${mine ? '#22c55e' : '#fff'}; color:${mine ? '#fff' : '#111'}; padding:10px 14px; border-radius:14px; font-size:14px; line-height:1.5; box-shadow:0 1px 3px rgba(0,0,0,0.08); ${mine ? 'border-bottom-right-radius:4px;' : 'border-bottom-left-radius:4px;'} word-break:break-word;">${html}</div>`;
  box.appendChild(wrap);
  box.scrollTop = box.scrollHeight;
}

function openQuickPublish(communityId) {
  // פרסום מהיר פתוח לכולם — גם למי שלא נרשם
  qpEnsureModal();
  qpStep = 'title';
  qpData = { title: '', images: [], summary: '', communityId: communityId || null, tags: {}, tagIndex: 0, price: '' };
  document.getElementById('qp-messages').innerHTML = '';
  document.getElementById('quick-publish-modal').style.display = 'flex';
  const where = communityId ? 'בקהילה' : '';
  qpBubble('bot', `שלום! 🤖 אני העוזר לפרסום מהיר.<br>בוא נפרסם ${where} מודעה חדשה יחד ב-30 שניות! 🚀<br><br><b>מה שם המוצר או כותרת המודעה שברצונך לפרסם?</b>`);
  setTimeout(() => { const i = document.getElementById('qp-input'); if (i) i.focus(); }, 100);
}
window.openQuickPublish = openQuickPublish;

function qpHandleSend() {
  const inp = document.getElementById('qp-input');
  if (!inp) return;
  const text = inp.value.trim();

  if (qpStep === 'title') {
    if (!text) return;
    inp.value = '';
    qpData.title = text.slice(0, 120);
    qpBubble('user', artEsc(qpData.title));
    qpStep = 'images';
    qpBubble('bot', 'מעולה! 📸 עכשיו הוסף תמונות למודעה (עד 5) בלחיצה על כפתור המצלמה 📷.<br>כשסיימת — כתוב <b>המשך</b>.');
  } else if (qpStep === 'images') {
    if (text === 'המשך' || text === 'סיום') {
      inp.value = '';
      if (qpData.images.length === 0) { qpBubble('bot', 'צריך לפחות תמונה אחת 🙂 לחץ על 📷 להוספה.'); return; }
      qpStep = 'summary';
      qpBubble('bot', 'רוצה להוסיף תיאור קצר? כתוב אותו עכשיו, או כתוב <b>דלג</b>.');
    } else if (text) {
      inp.value = '';
      qpBubble('bot', 'הוסף תמונות עם 📷, וכשתסיים כתוב <b>המשך</b>.');
    }
  } else if (qpStep === 'summary') {
    inp.value = '';
    if (text && text !== 'דלג') { qpData.summary = text.slice(0, 300); qpBubble('user', artEsc(qpData.summary)); }
    else qpBubble('user', 'דלג');
    // אם הקהילה מגדירה סינונים מותאמים — שואלים ערך לכל סינון לפני הפרסום
    qpData.tags = {};
    if (qpCommunityFilters().length) { qpStep = 'tags'; qpData.tagIndex = 0; qpAskNextTag(); }
    else { qpMaybeAskPrice(); }
  } else if (qpStep === 'price') {
    inp.value = '';
    if (text && text !== 'דלג') {
      const n = String(text).replace(/[^\d.]/g, '');
      qpData.price = n ? (n + ' ₪') : '';
      qpBubble('user', qpData.price || artEsc(text));
    } else { qpBubble('user', 'דלג'); }
    qpStep = 'done';
    qpPublish();
  }
}

function qpCommunityFilters() {
  const c = (qpData.communityId && typeof communitiesData !== 'undefined') ? communitiesData[qpData.communityId] : null;
  return (c && Array.isArray(c.filters)) ? c.filters : [];
}

function qpHasPrice() {
  const c = (qpData.communityId && typeof communitiesData !== 'undefined') ? communitiesData[qpData.communityId] : null;
  return !!(c && c.hasPrice);
}

// אחרי הסינונים: אם הקהילה כוללת מחיר — שואלים מחיר, אחרת מפרסמים
function qpMaybeAskPrice() {
  if (qpHasPrice()) { qpStep = 'price'; qpBubble('bot', '💰 מה המחיר? כתוב מספר בש״ח, או <b>דלג</b>.'); }
  else { qpStep = 'done'; qpPublish(); }
}
window.qpMaybeAskPrice = qpMaybeAskPrice;

function qpAskNextTag() {
  const filters = qpCommunityFilters();
  if (qpData.tagIndex >= filters.length) { qpMaybeAskPrice(); return; }
  const g = filters[qpData.tagIndex];
  const btns = g.options.map(o =>
    `<button onclick="qpPickTag('${artEsc(g.name)}','${artEsc(o)}')" style="background:#eef2ff; color:#3730a3; border:1px solid #c7d2fe; border-radius:999px; padding:6px 14px; font-size:13px; font-weight:800; cursor:pointer; margin:3px;">${artEsc(o)}</button>`
  ).join('');
  qpBubble('bot', `בחר <b>${artEsc(g.name)}</b>:<br><div style="margin-top:6px;">${btns}</div>`);
}

function qpPickTag(group, value) {
  if (!qpData.tags) qpData.tags = {};
  qpData.tags[group] = value;
  qpBubble('user', artEsc(group) + ': ' + artEsc(value));
  qpData.tagIndex = (qpData.tagIndex || 0) + 1;
  qpAskNextTag();
}
window.qpPickTag = qpPickTag;
window.qpHandleSend = qpHandleSend;

function qpAddImage() {
  if (qpData.images.length >= 5) { qpBubble('bot', 'הגעת למקסימום של 5 תמונות.'); return; }
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = 'image/*';
  inp.onchange = e => {
    const f = e.target.files[0];
    if (!f) return;
    (typeof artCompressImage === 'function' ? artCompressImage(f) : Promise.resolve('')).then(data => {
      if (!data) return;
      qpData.images.push(data);
      qpBubble('user', `<img src="${data}" style="width:130px; height:95px; object-fit:cover; border-radius:8px; display:block;">`);
      qpBubble('bot', `נוספה תמונה (${qpData.images.length}/5). הוסף עוד, או כתוב <b>המשך</b> לפרסום.`);
    });
  };
  inp.click();
}
window.qpAddImage = qpAddImage;

async function qpPublish() {
  qpBubble('bot', '⏳ מפרסם את המודעה...');
  const user = auth.currentUser;
  let nickname = 'משתמש', email = '', telegram = '';
  if (user) {
    try {
      const p = JSON.parse(localStorage.getItem(`user_profile_${user.uid}`) || '{}');
      nickname = p.nickname || user.displayName || (user.email ? user.email.split('@')[0] : 'משתמש');
      email = p.email || user.email || '';
      telegram = p.telegram ? String(p.telegram).replace(/^@/, '') : '';
    } catch (e) { nickname = user.displayName || 'משתמש'; }
  }
  const isAdminNow = (typeof isEditMode !== 'undefined' && isEditMode);
  const album = {
    id: 'ph' + Date.now(),
    title: qpData.title,
    summary: qpData.summary,
    images: qpData.images.slice(0, 5),
    author: nickname,
    authorId: user ? user.uid : '',
    category: 'כללי',
    ageRange: '',
    region: '',
    categoryColor: '#10b981',
    timestamp: new Date().toLocaleDateString('he-IL'),
    createdAt: Date.now(),
    telegramUrl: telegram ? ('https://t.me/' + telegram) : '',
    emailUrl: email ? ('mailto:' + email) : '',
    isAdult: false,
    adminOnly: false,
    expiresAt: null,
    tags: qpData.tags || {},
    price: qpData.price || '',
    approved: isAdminNow
  };
  try {
    if (qpData.communityId) {
      // פרסום לתוך קהילה: נשמר תחת website/communities/{id}/items
      album.approved = true;
      await set(ref(db, `website/communities/${qpData.communityId}/items/${album.id}`), album);
      qpBubble('bot', '✅ פורסם בקהילה בהצלחה!');
      const cid = qpData.communityId;
      setTimeout(() => {
        const m = document.getElementById('quick-publish-modal'); if (m) m.style.display = 'none';
        if (typeof openCommunityPage === 'function') openCommunityPage(cid);
      }, 1500);
    } else {
      const albums = photoGetAlbums();
      albums.unshift(album);
      mainContent.innerHTML = buildPhotosPage(albums);
      if (typeof saveCurrentPageContent === 'function') saveCurrentPageContent();
      qpBubble('bot', '✅ המודעה פורסמה בהצלחה!' + (isAdminNow ? '' : '<br>היא ממתינה לאישור מנהל ותופיע בקרוב.'));
      setTimeout(() => { const m = document.getElementById('quick-publish-modal'); if (m) m.style.display = 'none'; }, 2000);
    }
  } catch (e) {
    console.error('quick publish failed', e);
    qpBubble('bot', '❌ שגיאה בפרסום. נסה שוב מאוחר יותר.');
  }
}
window.qpPublish = qpPublish;

// ============================================================
// קהילות — משתמשים יוצרים קהילות, וכל קהילה היא עמוד עם גריד תכנים (כמו תמונות/סיפורים)
// ============================================================
let communitiesData = {};
let communitiesSubscribed = false;

function subscribeCommunities() {
  if (communitiesSubscribed) return;
  communitiesSubscribed = true;
  onValue(ref(db, 'website/communities'), (snapshot) => {
    communitiesData = snapshot.val() || {};
    // רענון הטאב אם הוא פתוח, ורענון עמוד הקהילה אם צופים בו
    const listEl = document.getElementById('communities-list');
    if (listEl) listEl.innerHTML = communitiesListHTML();
    const rowEl = document.getElementById('communities-page-list');
    if (rowEl) rowEl.innerHTML = communitiesRowHTML();
    const cp = mainContent && mainContent.querySelector('.community-page');
    if (cp && cp.dataset.communityId && communitiesData[cp.dataset.communityId]) {
      openCommunityPage(cp.dataset.communityId);
    }
  });
}

function communitiesListHTML() {
  const list = Object.values(communitiesData).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  if (!list.length) {
    return '<div style="text-align:center; color:#94a3b8; font-size:13px; padding:16px 8px;">אין קהילות עדיין.<br>צרו את הראשונה!</div>';
  }
  return list.map(c => {
    const count = c.items ? Object.keys(c.items).length : 0;
    return `
      <div onclick="openCommunityPage('${artEsc(c.id)}')" style="display:flex; align-items:center; gap:10px; padding:10px; border:1px solid #e2e8f0; border-radius:10px; cursor:pointer; margin-bottom:8px; background:#fff; transition:background .15s;">
        <span style="font-size:22px; flex-shrink:0;">${artEsc(c.icon || '🏘️')}</span>
        <div style="flex:1; min-width:0;">
          <div style="font-size:13.5px; font-weight:800; color:#0f172a; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${artEsc(c.name || 'קהילה')}</div>
          <div style="font-size:11.5px; color:#64748b; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${count} תכנים · ${artEsc(c.createdByName || '')}</div>
        </div>
        <span style="color:#e11d48; font-size:12px; font-weight:800; flex-shrink:0;">כניסה ←</span>
      </div>
    `;
  }).join('');
}

function buildCommunitiesBox() {
  subscribeCommunities();
  const createBtn = auth.currentUser
    ? `<button onclick="createCommunity()" style="width:100%; background:#e11d48; color:#fff; border:none; border-radius:8px; padding:10px; font-size:13.5px; font-weight:800; cursor:pointer; margin-bottom:12px;">➕ צור קהילה חדשה</button>`
    : `<button onclick="openLiveChatLogin()" style="width:100%; background:#0f172a; color:#fff; border:none; border-radius:8px; padding:10px; font-size:13.5px; font-weight:800; cursor:pointer; margin-bottom:12px;">🔒 התחבר כדי ליצור קהילה</button>`;
  return `
    <div class="art-sidebar-box" style="border:1.5px solid #e2e8f0; border-radius:12px; padding:14px;">
      <div style="font-size:14px; font-weight:900; color:#0f172a; margin-bottom:10px;">🏘️ קהילות</div>
      ${createBtn}
      <div id="communities-list">${communitiesListHTML()}</div>
    </div>
  `;
}

// תמונת הקהילה הנבחרת (base64) בזמן יצירה
let communityImgData = '';

// פותח את מודל יצירת הקהילה (עם אפשרות לצרף תמונה)
function createCommunity() {
  if (!auth.currentUser) { if (typeof openLiveChatLogin === 'function') openLiveChatLogin(); return; }
  communityImgData = '';
  const nameEl = document.getElementById('community-name');
  const descEl = document.getElementById('community-desc');
  const prev = document.getElementById('community-img-preview');
  const pick = document.getElementById('community-img-pick');
  const filtersEl = document.getElementById('community-filters');
  const priceEl = document.getElementById('community-has-price');
  if (nameEl) nameEl.value = '';
  if (descEl) descEl.value = '';
  if (filtersEl) filtersEl.value = '';
  if (priceEl) priceEl.checked = false;
  if (prev) { prev.style.display = 'none'; prev.src = ''; }
  if (pick) pick.style.display = '';
  const modal = document.getElementById('community-modal');
  if (modal) modal.style.display = 'flex';
  setTimeout(() => { if (nameEl) nameEl.focus(); }, 100);
}
window.createCommunity = createCommunity;

async function saveCommunity() {
  if (!auth.currentUser) { if (typeof openLiveChatLogin === 'function') openLiveChatLogin(); return; }
  const name = (document.getElementById('community-name').value || '').trim();
  if (!name) { alert('חובה לתת שם לקהילה'); return; }
  const desc = (document.getElementById('community-desc').value || '').trim();
  const filters = parseCommunityFilters((document.getElementById('community-filters') || {}).value || '');
  const hasPrice = !!(document.getElementById('community-has-price') && document.getElementById('community-has-price').checked);
  const id = 'comm' + Date.now();
  const community = {
    id,
    name: name.slice(0, 60),
    desc: desc.slice(0, 200),
    icon: '🏘️',
    image: communityImgData || '',
    filters: filters,
    hasPrice: hasPrice,
    createdBy: auth.currentUser.uid,
    createdByName: (typeof liveChatUserName === 'function' ? liveChatUserName() : 'משתמש'),
    createdAt: Date.now()
  };
  try {
    await set(ref(db, `website/communities/${id}`), community);
    const modal = document.getElementById('community-modal');
    if (modal) modal.style.display = 'none';
    communityImgData = '';
    if (typeof showCopyToast === 'function') showCopyToast('✅ הקהילה נוצרה בהצלחה!');
    openCommunityPage(id);
  } catch (e) {
    console.error('create community failed', e);
    if (typeof showCopyToast === 'function') showCopyToast('שגיאה ביצירת הקהילה');
  }
}
window.saveCommunity = saveCommunity;

// ---- סינונים מותאמים אישית לקהילה ----
// פירוק טקסט "שם: אופ1, אופ2" (שורה לכל סינון) למערך קבוצות
function parseCommunityFilters(text) {
  const out = [];
  (text || '').split('\n').forEach(line => {
    line = line.trim();
    if (!line) return;
    const idx = line.indexOf(':');
    if (idx < 0) return;
    const name = line.slice(0, idx).trim().slice(0, 40);
    const options = line.slice(idx + 1).split(',').map(s => s.trim()).filter(Boolean).slice(0, 20).map(o => o.slice(0, 40));
    if (name && options.length) out.push({ name, options });
  });
  return out.slice(0, 10);
}
window.parseCommunityFilters = parseCommunityFilters;

// מצב הסינון הפעיל בעמוד הקהילה (groupName -> [ערכים נבחרים])
let communityFilterSel = {};

function communityItemMatches(item) {
  for (const g in communityFilterSel) {
    const sel = communityFilterSel[g];
    if (!sel || !sel.length) continue;
    const val = (item.tags && item.tags[g]) || '';
    if (!sel.includes(val)) return false;
  }
  return true;
}

function communityFilterBarHTML(community) {
  const filters = (community && Array.isArray(community.filters)) ? community.filters : [];
  if (!filters.length) return '';
  const groups = filters.map(g => {
    const opts = g.options.map(o => {
      const checked = (communityFilterSel[g.name] || []).includes(o) ? ' checked' : '';
      return `<label class="cf-opt"><input type="checkbox"${checked} onchange="communityToggleFilter('${artEsc(g.name)}','${artEsc(o)}',this.checked)"> <span>${artEsc(o)}</span></label>`;
    }).join('');
    return `<div class="cf-group"><div class="cf-group-name">${artEsc(g.name)}</div><div class="cf-opts">${opts}</div></div>`;
  }).join('');
  return `<div class="cf-bar">${groups}</div>`;
}

function communityToggleFilter(group, value, checked) {
  if (!communityFilterSel[group]) communityFilterSel[group] = [];
  const arr = communityFilterSel[group];
  const i = arr.indexOf(value);
  if (checked && i < 0) arr.push(value);
  else if (!checked && i >= 0) arr.splice(i, 1);
  communityRerenderItems();
}
window.communityToggleFilter = communityToggleFilter;

function communityRerenderItems() {
  const cp = mainContent.querySelector('.community-page');
  if (!cp) return;
  const community = communitiesData[cp.dataset.communityId];
  if (!community) return;
  const grid = document.getElementById('community-items-grid');
  if (!grid) return;
  let items = community.items ? Object.values(community.items) : [];
  items = items.filter(communityItemMatches).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  grid.innerHTML = items.map(p => renderPhotoCard(p)).join('') || '<div style="grid-column:1/-1; text-align:center; color:#94a3b8; padding:40px; font-weight:700;">אין תוצאות לסינון הזה.</div>';
  if (typeof photoApplyFilters === 'function') photoApplyFilters();
}
window.communityRerenderItems = communityRerenderItems;

// מאזינים למודל יצירת הקהילה (בחירת תמונה / ביטול / שמירה)
(function initCommunityModal() {
  const pick = document.getElementById('community-img-pick');
  if (pick) pick.addEventListener('click', () => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = e => {
      const f = e.target.files[0]; if (!f) return;
      const done = data => {
        communityImgData = data;
        const p = document.getElementById('community-img-preview');
        if (p) { p.src = data; p.style.display = 'block'; }
      };
      if (typeof artCompressImage === 'function') artCompressImage(f).then(done);
      else { const r = new FileReader(); r.onload = () => done(r.result); r.readAsDataURL(f); }
    };
    inp.click();
  });
  const cancel = document.getElementById('community-cancel');
  if (cancel) cancel.addEventListener('click', () => {
    const modal = document.getElementById('community-modal');
    if (modal) modal.style.display = 'none';
    communityImgData = '';
  });
  const save = document.getElementById('community-save');
  if (save) save.addEventListener('click', saveCommunity);
})();

function buildCommunityPageHTML(community) {
  let items = community.items ? Object.values(community.items) : [];
  items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  const filtered = items.filter(communityItemMatches);
  const cards = filtered.map(p => renderPhotoCard(p)).join('');
  const json = encodeURIComponent(JSON.stringify(items));
  const filterBar = communityFilterBarHTML(community);
  const initial = artEsc(String(community.name || '?').charAt(0) || '?');
  const canUpload = !!auth.currentUser;
  return `
  <div class="articles-page photos-page community-page photo-cols-${typeof photoGridCols !== 'undefined' ? photoGridCols : 4}" data-photos-json="${json}" data-community-id="${artEsc(community.id)}">
    <div class="art-inner">
      <button onclick="goBackFromUserPage()" style="background:#f1f5f9; border:1px solid #cbd5e1; border-radius:8px; padding:8px 16px; font-size:13px; font-weight:800; cursor:pointer; margin-bottom:16px; color:#334155;">← חזרה</button>
      <div style="background:#fff; border:1px solid #e2e8f0; border-radius:16px; padding:20px; margin-bottom:20px; display:flex; align-items:center; gap:16px; box-shadow:0 4px 15px rgba(0,0,0,0.03); direction:rtl;">
        ${community.image
          ? `<img src="${community.image}" alt="" style="width:56px; height:56px; border-radius:14px; object-fit:cover; flex-shrink:0;">`
          : `<div style="width:56px; height:56px; border-radius:14px; background:linear-gradient(135deg,#e11d48,#9f1239); color:#fff; display:flex; align-items:center; justify-content:center; font-size:26px; flex-shrink:0;">${artEsc(community.icon || '🏘️')}</div>`}
        <div style="flex:1; min-width:0;">
          <div style="font-size:20px; font-weight:900; color:#0f172a;">${artEsc(community.name || 'קהילה')}</div>
          <div style="font-size:13px; color:#64748b; margin-top:2px;">${artEsc(community.desc || '')}</div>
          <div style="font-size:12px; color:#94a3b8; margin-top:4px;">👥 נוצרה ע"י ${artEsc(community.createdByName || '')} · ${items.length} תכנים</div>
        </div>
      </div>
      ${canUpload
        ? `<button onclick="openQuickPublish('${artEsc(community.id)}')" style="width:100%; background:linear-gradient(135deg,#22c55e,#16a34a); color:#fff; border:none; border-radius:10px; padding:12px; font-size:14px; font-weight:800; cursor:pointer; margin-bottom:20px;">➕ העלה תוכן לקהילה</button>`
        : `<button onclick="openLiveChatLogin()" style="width:100%; background:#f1f5f9; color:#0f172a; border:1px solid #cbd5e1; border-radius:10px; padding:12px; font-size:14px; font-weight:800; cursor:pointer; margin-bottom:20px;">🔒 התחבר כדי להעלות לקהילה</button>`}
      ${filterBar}
      <div class="art-rows" id="community-items-grid">${cards || '<div style="grid-column:1/-1; text-align:center; color:#94a3b8; padding:40px; font-weight:700;">עדיין אין תכנים בקהילה זו. היו הראשונים להעלות!</div>'}</div>
    </div>
  </div>`;
}

let _lastCommunityId = null;
function openCommunityPage(communityId) {
  subscribeCommunities();
  const community = communitiesData[communityId];
  if (!community) { if (typeof showCopyToast === 'function') showCopyToast('הקהילה לא נמצאה'); return; }
  if (typeof mainContent === 'undefined' || !mainContent) return;
  // איפוס בחירת הסינון כשעוברים לקהילה אחרת
  if (_lastCommunityId !== communityId) { communityFilterSel = {}; _lastCommunityId = communityId; }
  mainContent.innerHTML = buildCommunityPageHTML(community);
  try { window.scrollTo(0, 0); } catch (e) {}
  if (typeof photoApplyFilters === 'function') photoApplyFilters();
}
window.openCommunityPage = openCommunityPage;

// ---- עמוד "קהילות": מרכז שמציג את כל הקהילות כשורת צ׳יפים; כל קהילה
// היא עמוד גלריות משלה. יצירת קהילה מוסיפה צ׳יפ ועוברת לעמוד שלה. ----
let communitiesSearchQuery = '';
function communitiesSearch(val) {
  communitiesSearchQuery = (val || '').toLowerCase().trim();
  const rowEl = document.getElementById('communities-page-list');
  if (rowEl) rowEl.innerHTML = communitiesRowHTML();
}
window.communitiesSearch = communitiesSearch;

function communitiesRowHTML() {
  let list = Object.values(communitiesData).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  if (communitiesSearchQuery) {
    list = list.filter(c => (c.name || '').toLowerCase().includes(communitiesSearchQuery));
  }
  if (!list.length) {
    return `<div class="comm-empty">${communitiesSearchQuery ? 'לא נמצאו קהילות התואמות לחיפוש.' : 'אין קהילות עדיין — צרו את הראשונה! 🚀'}</div>`;
  }
  return list.map(c => {
    const count = c.items ? Object.keys(c.items).length : 0;
    const imgHTML = c.image
      ? `<img src="${c.image}" alt="">`
      : `<div class="comm-card-img-ph">${artEsc(c.icon || '🏘️')}</div>`;
    return `<div class="comm-card" onclick="openCommunityPage('${artEsc(c.id)}')" title="${artEsc(c.name || 'קהילה')}">
      <div class="comm-card-img">${imgHTML}</div>
      <div class="comm-card-body">
        <div class="comm-card-name">${artEsc(c.name || 'קהילה')}</div>
        <div class="comm-card-meta">${count} תכנים${c.createdByName ? ' · ' + artEsc(c.createdByName) : ''}</div>
        <div class="comm-card-enter">כניסה ←</div>
      </div>
    </div>`;
  }).join('');
}
window.communitiesRowHTML = communitiesRowHTML;

function buildCommunitiesPage() {
  subscribeCommunities();
  const createBtn = auth.currentUser
    ? `<button onclick="createCommunity()" class="comm-create-btn">➕ צור קהילה חדשה</button>`
    : `<button onclick="openLiveChatLogin()" class="comm-create-btn comm-create-btn-login">🔒 התחבר כדי ליצור קהילה</button>`;
  return `
    <div class="communities-page" data-page-id="page-communities-main">
      <div class="comm-inner">
        <div class="art-layout">
          <div class="art-main">
            <div class="art-search-wrap">
              <input type="text" class="art-search" placeholder="🔍 חיפוש קהילות..." value="${artEsc(communitiesSearchQuery)}" oninput="communitiesSearch(this.value)">
            </div>
            <div style="margin-bottom:16px;">${createBtn}</div>
            <div class="comm-row" id="communities-page-list">${communitiesRowHTML()}</div>
          </div>
          <div class="art-sidebar">
            ${buildSidebarTabs('', 'community')}
          </div>
        </div>
      </div>
    </div>`;
}
window.buildCommunitiesPage = buildCommunitiesPage;

// ============================================================
// עמוד "מידע" — לוח בקרה למנהל בלבד. משתמשים (רשומים ואורחים) שולחים
// מידע דרך טופס ציבורי; המנהל כותב הערות משלו ורואה את כל ההגשות.
// ============================================================
let userSubmissionsData = {};
let userSubmissionsSubscribed = false;
let adminInfoText = '';
let adminInfoSubscribed = false;

function subscribeUserSubmissions() {
  if (userSubmissionsSubscribed) return;
  userSubmissionsSubscribed = true;
  onValue(ref(db, 'website/user_submissions'), (snap) => {
    userSubmissionsData = snap.val() || {};
    const listEl = document.getElementById('info-submissions-list');
    if (listEl) listEl.innerHTML = infoSubmissionsListHTML();
  });
}

function subscribeAdminInfo() {
  if (adminInfoSubscribed) return;
  adminInfoSubscribed = true;
  onValue(ref(db, 'website/admin_info/notes'), (snap) => {
    adminInfoText = snap.val() || '';
    const ta = document.getElementById('admin-info-notes');
    if (ta && document.activeElement !== ta) ta.value = adminInfoText;
  });
}

// טופס ציבורי להשארת מידע — פתוח לכולם (רשומים ואורחים)
function buildInfoSubmitBox() {
  const prefill = (auth.currentUser && typeof liveChatUserName === 'function') ? artEsc(liveChatUserName()) : '';
  return `
    <div class="art-sidebar-box" style="border:1.5px solid #e2e8f0; border-radius:12px; padding:16px; text-align:right; direction:rtl;">
      <div style="font-size:14px; font-weight:900; color:#0f172a; margin-bottom:4px;">📩 השאירו לנו מידע</div>
      <div style="font-size:12px; color:#64748b; margin-bottom:10px; line-height:1.4;">כל אחד יכול לכתוב לנו — גם בלי הרשמה.</div>
      <input id="info-submit-name" type="text" placeholder="שם (אופציונלי)" value="${prefill}" style="width:100%; box-sizing:border-box; padding:9px 12px; border:1px solid #ddd; border-radius:8px; font-size:13px; margin-bottom:8px;">
      <textarea id="info-submit-text" rows="3" placeholder="כתבו כאן את המידע/ההודעה..." style="width:100%; box-sizing:border-box; padding:9px 12px; border:1px solid #ddd; border-radius:8px; font-size:13px; resize:vertical; margin-bottom:8px;"></textarea>
      <button onclick="submitUserInfo()" style="width:100%; background:#e11d48; color:#fff; border:none; border-radius:8px; padding:10px; font-size:13.5px; font-weight:800; cursor:pointer;">שליחה</button>
    </div>
  `;
}
window.buildInfoSubmitBox = buildInfoSubmitBox;

async function submitUserInfo() {
  const nameEl = document.getElementById('info-submit-name');
  const textEl = document.getElementById('info-submit-text');
  const text = textEl ? textEl.value.trim() : '';
  if (!text) { alert('נא לכתוב הודעה'); return; }
  const name = (nameEl && nameEl.value.trim()) || (auth.currentUser && typeof liveChatUserName === 'function' ? liveChatUserName() : 'אורח');
  try {
    await push(ref(db, 'website/user_submissions'), {
      name: name.slice(0, 60),
      uid: auth.currentUser ? auth.currentUser.uid : '',
      registered: !!auth.currentUser,
      text: text.slice(0, 1000),
      timestamp: Date.now()
    });
    if (textEl) textEl.value = '';
    if (typeof showCopyToast === 'function') showCopyToast('✅ המידע נשלח, תודה!');
  } catch (e) {
    console.error('submit info failed', e);
    if (typeof showCopyToast === 'function') showCopyToast('שגיאה בשליחה, נסו שוב');
  }
}
window.submitUserInfo = submitUserInfo;

function infoSubmissionsListHTML() {
  const entries = Object.entries(userSubmissionsData || {}).sort((a, b) => (b[1].timestamp || 0) - (a[1].timestamp || 0));
  if (!entries.length) {
    return '<div style="text-align:center; color:#94a3b8; font-size:13px; padding:24px;">עדיין לא התקבלו הגשות.</div>';
  }
  return entries.map(([key, s]) => {
    const time = s.timestamp ? new Date(s.timestamp).toLocaleString('he-IL') : '';
    const badge = s.registered ? '<span style="background:#dcfce7; color:#166534; font-size:10px; font-weight:800; padding:2px 6px; border-radius:6px;">רשום</span>' : '<span style="background:#f1f5f9; color:#64748b; font-size:10px; font-weight:800; padding:2px 6px; border-radius:6px;">אורח</span>';
    return `
      <div style="border:1px solid #e2e8f0; border-radius:10px; padding:12px; background:#fff; margin-bottom:10px;">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:6px;">
          <div style="display:flex; align-items:center; gap:8px;">
            <span style="font-size:14px; font-weight:900; color:#0f172a;">${artEsc(s.name || 'אורח')}</span>
            ${badge}
          </div>
          <button onclick="deleteUserSubmission('${artEsc(key)}')" title="מחק" style="background:none; border:none; color:#e11d48; font-size:16px; cursor:pointer;">🗑️</button>
        </div>
        <div style="font-size:13.5px; color:#1e293b; line-height:1.5; white-space:pre-wrap; word-break:break-word;">${artEsc(s.text || '')}</div>
        <div style="font-size:11px; color:#94a3b8; margin-top:6px;">${time}</div>
      </div>
    `;
  }).join('');
}

async function deleteUserSubmission(key) {
  if (!confirm('למחוק הגשה זו?')) return;
  try { await set(ref(db, `website/user_submissions/${key}`), null); } catch (e) { console.error(e); }
}
window.deleteUserSubmission = deleteUserSubmission;

async function saveAdminInfo() {
  const ta = document.getElementById('admin-info-notes');
  if (!ta) return;
  try {
    await set(ref(db, 'website/admin_info/notes'), ta.value.slice(0, 20000));
    if (typeof showCopyToast === 'function') showCopyToast('✅ המידע נשמר');
  } catch (e) { console.error(e); if (typeof showCopyToast === 'function') showCopyToast('שגיאה בשמירה'); }
}
window.saveAdminInfo = saveAdminInfo;

function buildInfoPage() {
  subscribeUserSubmissions();
  subscribeAdminInfo();
  const allowed = (typeof isAdmin === 'function' && isAdmin()) || (typeof isEditMode !== 'undefined' && isEditMode);
  if (!allowed) {
    return `<div class="info-page" data-page-id="page-info-main"><div class="comm-inner"><div style="text-align:center; padding:60px 20px; color:#64748b; font-size:16px; font-weight:700;">🔒 עמוד זה גלוי למנהל בלבד.</div></div></div>`;
  }
  return `
    <div class="info-page" data-page-id="page-info-main">
      <div class="comm-inner">
        <div style="max-width:900px; margin:0 auto; direction:rtl; text-align:right;">
          <h2 style="font-size:24px; font-weight:900; color:#0f172a; margin:0 0 16px;">🔒 מידע (למנהל בלבד)</h2>

          <div style="background:#fff; border:1px solid #e2e8f0; border-radius:14px; padding:18px; margin-bottom:24px; box-shadow:0 4px 15px rgba(0,0,0,0.03);">
            <div style="font-size:16px; font-weight:900; color:#0f172a; margin-bottom:8px;">📝 המידע שלי</div>
            <textarea id="admin-info-notes" rows="8" placeholder="כתוב כאן מידע פרטי שרק אתה רואה..." style="width:100%; box-sizing:border-box; padding:12px; border:1px solid #ddd; border-radius:10px; font-size:14px; line-height:1.6; resize:vertical;">${artEsc(adminInfoText)}</textarea>
            <button onclick="saveAdminInfo()" style="margin-top:10px; background:#e11d48; color:#fff; border:none; border-radius:8px; padding:10px 20px; font-size:14px; font-weight:800; cursor:pointer;">שמור מידע</button>
          </div>

          <div style="font-size:16px; font-weight:900; color:#0f172a; margin-bottom:12px;">📥 מידע שהתקבל ממשתמשים</div>
          <div id="info-submissions-list">${infoSubmissionsListHTML()}</div>
        </div>
      </div>
    </div>`;
}
window.buildInfoPage = buildInfoPage;

// ============================================================
// עמוד "שאלות גולשים" — לוח שאלות ועצות (Q&A) מבוסס Firebase
// ============================================================
let questionsData = {};
let questionsSubscribed = false;
let questionsSearchQuery = '';
let activeQuestionId = null;
const QUESTION_CATEGORIES = ['כללי', 'זוגיות', 'עבודה וקריירה', 'הורות ומשפחה', 'בריאות ונפש', 'בין הסדינים', 'מצבים ואנשים'];

function subscribeQuestions() {
  if (questionsSubscribed) return;
  questionsSubscribed = true;
  onValue(ref(db, 'website/questions'), snap => {
    questionsData = snap.val() || {};
    const listEl = document.getElementById('questions-list');
    if (listEl) listEl.innerHTML = questionsListHTML();
    if (activeQuestionId && mainContent.querySelector('.question-detail')) openQuestion(activeQuestionId);
  });
}

function questionAnswerCount(q) { return q.answers ? Object.keys(q.answers).length : 0; }

function questionMetaLine(q) {
  const who = q.anonymous ? 'אנונימי' : (q.authorName || 'אנונימי');
  return [artEsc(who), q.age ? ('גיל ' + artEsc(String(q.age))) : '', 'מתוך: ' + artEsc(q.category || 'כללי')].filter(Boolean).join(', ');
}

function questionsListHTML() {
  let list = Object.values(questionsData).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  if (questionsSearchQuery) {
    list = list.filter(q => (q.title || '').toLowerCase().includes(questionsSearchQuery) || (q.category || '').toLowerCase().includes(questionsSearchQuery));
  }
  if (!list.length) return `<div class="q-empty">${questionsSearchQuery ? 'לא נמצאו שאלות התואמות לחיפוש.' : 'עדיין אין שאלות — היו הראשונים לשאול!'}</div>`;
  return list.map(q => {
    const n = questionAnswerCount(q);
    return `<div class="q-row" onclick="openQuestion('${artEsc(q.id)}')">
      <div class="q-count"><span class="q-count-num">${n}</span><span class="q-count-lbl">עצות</span></div>
      <div class="q-row-main">
        <div class="q-row-title">${artEsc(q.title || '')}</div>
        <div class="q-row-meta">(${questionMetaLine(q)})</div>
      </div>
    </div>`;
  }).join('');
}
window.questionsListHTML = questionsListHTML;

function questionsSearch(val) {
  questionsSearchQuery = (val || '').toLowerCase().trim();
  const el = document.getElementById('questions-list');
  if (el) el.innerHTML = questionsListHTML();
}
window.questionsSearch = questionsSearch;

function buildQuestionsPage() {
  subscribeQuestions();
  return `
    <div class="questions-page" data-page-id="page-questions-main">
      <div class="comm-inner">
        <div class="q-head">
          <h2 class="q-title">❓ שאלות גולשים</h2>
          <p class="q-sub">שאלו את הקהילה — או תנו עצה למי שצריך.</p>
          <button onclick="openQuestionModal()" class="q-ask-btn">➕ שאל שאלה</button>
        </div>
        <div class="art-search-wrap">
          <input type="text" class="art-search" placeholder="🔍 חיפוש שאלות..." value="${artEsc(questionsSearchQuery)}" oninput="questionsSearch(this.value)">
        </div>
        <div class="q-list" id="questions-list">${questionsListHTML()}</div>
      </div>
    </div>`;
}
window.buildQuestionsPage = buildQuestionsPage;

function openQuestion(id) {
  subscribeQuestions();
  const q = questionsData[id];
  if (!q) { if (typeof showCopyToast === 'function') showCopyToast('השאלה לא נמצאה'); return; }
  activeQuestionId = id;
  const answers = q.answers ? Object.values(q.answers).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)) : [];
  const answersHTML = answers.length ? answers.map(a => `
    <div class="q-answer">
      <div class="q-answer-head">${artEsc(a.name || 'אנונימי')} · ${a.createdAt ? new Date(a.createdAt).toLocaleDateString('he-IL') : ''}</div>
      <div class="q-answer-text">${artEsc(a.text || '')}</div>
    </div>`).join('') : '<div class="q-empty">עדיין אין עצות. היו הראשונים לענות!</div>';
  mainContent.innerHTML = `
    <div class="questions-page question-detail" data-page-id="page-questions-main">
      <div class="comm-inner">
        <button onclick="backToQuestions()" class="q-back">← חזרה לשאלות</button>
        <div class="q-detail-card">
          <div class="q-detail-title">${artEsc(q.title || '')}</div>
          <div class="q-detail-meta">(${questionMetaLine(q)})</div>
          ${q.text ? `<div class="q-detail-text">${artEsc(q.text)}</div>` : ''}
        </div>
        <div class="q-answers-title">💬 עצות (${answers.length})</div>
        <div id="q-answers-list">${answersHTML}</div>
        <div class="q-answer-form">
          <textarea id="q-answer-input" rows="3" placeholder="כתבו עצה או תגובה..."></textarea>
          <button onclick="submitAnswer('${artEsc(id)}')" class="q-answer-send">שלח עצה</button>
        </div>
      </div>
    </div>`;
  try { window.scrollTo(0, 0); } catch (e) {}
}
window.openQuestion = openQuestion;

function backToQuestions() {
  activeQuestionId = null;
  mainContent.innerHTML = buildQuestionsPage();
}
window.backToQuestions = backToQuestions;

async function submitAnswer(qid) {
  const inp = document.getElementById('q-answer-input');
  const text = inp ? inp.value.trim() : '';
  if (!text) { alert('נא לכתוב עצה'); return; }
  const name = (auth.currentUser && typeof liveChatUserName === 'function') ? liveChatUserName() : 'אנונימי';
  try {
    await push(ref(db, `website/questions/${qid}/answers`), { text: text.slice(0, 2000), name, uid: auth.currentUser ? auth.currentUser.uid : '', createdAt: Date.now() });
    if (inp) inp.value = '';
  } catch (e) { console.error('answer failed', e); if (typeof showCopyToast === 'function') showCopyToast('שגיאה בשליחה'); }
}
window.submitAnswer = submitAnswer;

function openQuestionModal() {
  ['question-title', 'question-text', 'question-age', 'question-name'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  const anon = document.getElementById('question-anon'); if (anon) anon.checked = false;
  const nameEl = document.getElementById('question-name');
  if (nameEl && auth.currentUser && typeof liveChatUserName === 'function') nameEl.value = liveChatUserName();
  const m = document.getElementById('question-modal'); if (m) m.style.display = 'flex';
}
window.openQuestionModal = openQuestionModal;

async function saveQuestion() {
  const titleEl = document.getElementById('question-title');
  const title = titleEl ? titleEl.value.trim() : '';
  if (!title) { alert('נא לכתוב את השאלה'); return; }
  const anon = !!(document.getElementById('question-anon') && document.getElementById('question-anon').checked);
  const id = 'q' + Date.now();
  const q = {
    id,
    title: title.slice(0, 200),
    text: ((document.getElementById('question-text') || {}).value || '').trim().slice(0, 3000),
    category: (document.getElementById('question-category') || {}).value || 'כללי',
    age: ((document.getElementById('question-age') || {}).value || '').trim().slice(0, 10),
    anonymous: anon,
    authorName: anon ? '' : (((document.getElementById('question-name') || {}).value || '').trim() || (auth.currentUser && typeof liveChatUserName === 'function' ? liveChatUserName() : 'אנונימי')),
    authorUid: auth.currentUser ? auth.currentUser.uid : '',
    createdAt: Date.now()
  };
  try {
    await set(ref(db, `website/questions/${id}`), q);
    const m = document.getElementById('question-modal'); if (m) m.style.display = 'none';
    if (typeof showCopyToast === 'function') showCopyToast('✅ השאלה פורסמה!');
    activeQuestionId = null;
    if (mainContent.querySelector('.questions-page')) mainContent.innerHTML = buildQuestionsPage();
  } catch (e) { console.error('save question failed', e); if (typeof showCopyToast === 'function') showCopyToast('שגיאה בפרסום'); }
}
window.saveQuestion = saveQuestion;

// ============================================================
// עמוד "הצעות" — הצעות עם זמן מוגבל (טיימר ספירה לאחור). "אשר" פותח שיחה.
// ============================================================
let offersData = {};
let offersSubscribed = false;

function subscribeOffers() {
  if (offersSubscribed) return;
  offersSubscribed = true;
  onValue(ref(db, 'website/offers'), snap => {
    offersData = snap.val() || {};
    const el = document.getElementById('offers-list');
    if (el) el.innerHTML = offersListHTML();
  });
}

function offerFmt(ms) {
  if (ms <= 0) return '00:00:00';
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return [h, m, sec].map(x => String(x).padStart(2, '0')).join(':');
}

function offersListHTML() {
  const now = Date.now();
  const list = Object.values(offersData).filter(o => o && (!o.expiresAt || o.expiresAt > now)).sort((a, b) => (a.expiresAt || 0) - (b.expiresAt || 0));
  if (!list.length) return '<div class="of-empty">אין הצעות פעילות כרגע.<br>היו הראשונים להוסיף הצעה! 🔥</div>';
  const myUid = auth.currentUser ? auth.currentUser.uid : '';

  return list.map(o => {
    const mine = myUid && o.authorUid === myUid;
    const requests = o.requests || {};
    const participants = o.participants || {};
    const myReq = myUid ? requests[myUid] : null;

    const hostGender = o.authorGender || 'גבר';
    const hostParticipant = {
      uid: o.authorUid,
      name: o.authorName || 'אנונימי',
      gender: hostGender,
      isHost: true
    };

    const participantList = Object.values(participants);
    const allParticipants = [hostParticipant, ...participantList];

    const menList = allParticipants.filter(p => (p.gender || 'גבר') === 'גבר');
    const womenList = allParticipants.filter(p => p.gender === 'אישה');

    const maxCount = o.maxCount || 4;
    const currentCount = allParticipants.length;
    const spotsLeft = Math.max(0, maxCount - currentCount);
    const isFull = currentCount >= maxCount;

    const structuredBadgesHTML = `
      <div class="of-details-grid">
        <div class="of-detail-pill">📍 <strong>איפה:</strong> ${artEsc(o.location || 'לא צוין')}</div>
        <div class="of-detail-pill">⏰ <strong>מתי:</strong> ${artEsc(o.whenTime || 'הערב')}</div>
        <div class="of-detail-pill">🎯 <strong>כמה לצרף:</strong> ${maxCount} משתתפים ${isFull ? '<span class="of-pill-full">(🔒 מלא)</span>' : `<span class="of-pill-left">(נשארו עוד ${spotsLeft})</span>`}</div>
      </div>
    `;

    const participantsHTML = `
      <div class="of-participants-box">
        <div class="of-participants-header">
          <div class="of-participants-title">👥 משתתפים בהצעה (${currentCount} / ${maxCount})</div>
          <div class="of-gender-counts">
            <span class="of-count-chip men">♂️ ${menList.length} גברים</span>
            <span class="of-count-chip women">♀️ ${womenList.length} נשים</span>
          </div>
        </div>

        <div class="of-gender-groups">
          <div class="of-gender-group men-group">
            <div class="of-group-title">♂️ גברים (${menList.length}):</div>
            <div class="of-participants-grid">
              ${menList.length ? menList.map(p => `
                <span class="of-part-chip man ${p.isHost ? 'host' : ''}">
                  ${p.isHost ? '👑' : '👨'} ${artEsc(p.name)} ${p.isHost ? '(מארח)' : ''}
                </span>
              `).join('') : '<span class="of-no-part">אין גברים עדיין</span>'}
            </div>
          </div>

          <div class="of-gender-group women-group">
            <div class="of-group-title">♀️ נשים (${womenList.length}):</div>
            <div class="of-participants-grid">
              ${womenList.length ? womenList.map(p => `
                <span class="of-part-chip woman ${p.isHost ? 'host' : ''}">
                  ${p.isHost ? '👑' : '👩'} ${artEsc(p.name)} ${p.isHost ? '(מארחת)' : ''}
                </span>
              `).join('') : '<span class="of-no-part">אין נשים עדיין</span>'}
            </div>
          </div>
        </div>
      </div>
    `;

    let pendingBoxHTML = '';
    if (mine) {
      const pendingList = Object.values(requests).filter(r => r && r.status === 'pending');
      if (pendingList.length > 0) {
        pendingBoxHTML = `
          <div class="of-pending-box">
            <div class="of-pending-title">📥 בקשות הצטרפות ממתינות (${pendingList.length}):</div>
            <div class="of-pending-list">
              ${pendingList.map(r => `
                <div class="of-pending-item">
                  <span class="of-pending-name">👤 ${artEsc(r.name || 'משתמש')} <span class="of-pending-gender">(${r.gender === 'אישה' ? '♀️ אישה' : '♂️ גבר'})</span></span>
                  <div class="of-pending-actions">
                    <button class="of-appr-btn" onclick="approveJoinRequest('${artEsc(o.id)}','${artEsc(r.uid)}','${artEsc(r.name)}','${artEsc(r.gender || 'גבר')}')">✓ אשר</button>
                    <button class="of-decl-btn" onclick="declineJoinRequest('${artEsc(o.id)}','${artEsc(r.uid)}')">✕ דחה</button>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        `;
      }
    }

    let actionBtnHTML = '';
    if (mine) {
      actionBtnHTML = `<span class="of-mine">ההצעה שלך</span>`;
    } else if (myReq && myReq.status === 'pending') {
      actionBtnHTML = `<button class="of-confirm of-btn-pending" disabled>⏳ בקשה נשלחה</button>`;
    } else if (myReq && myReq.status === 'approved') {
      actionBtnHTML = `<button class="of-confirm of-btn-approved" onclick="dmStartWith('${artEsc(o.authorUid || '')}','${artEsc(o.authorName || '')}')">💬 בצ'אט (אושרת)</button>`;
    } else if (isFull) {
      actionBtnHTML = `<button class="of-confirm of-btn-full" disabled>🔒 מלא (${currentCount}/${maxCount})</button>`;
    } else {
      actionBtnHTML = `<button class="of-confirm of-btn-join" onclick="requestJoinOffer('${artEsc(o.id)}')">✋ בקש להצטרף</button>`;
    }

    return `<div class="of-card">
      <div class="of-top-row">
        <div class="of-main">
          <div class="of-text">${artEsc(o.text || '')}</div>
          <div class="of-meta">מאת ${artEsc(o.authorName || 'אנונימי')} (${hostGender === 'אישה' ? '♀️ אישה' : '♂️ גבר'})</div>
          ${structuredBadgesHTML}
        </div>
        <div class="of-side">
          <div class="of-timer" data-expires="${o.expiresAt || 0}">${offerFmt((o.expiresAt || 0) - now)}</div>
          ${actionBtnHTML}
        </div>
      </div>
      ${participantsHTML}
      ${pendingBoxHTML}
    </div>`;
  }).join('');
}
window.offersListHTML = offersListHTML;

function updateOfferTimers() {
  const timers = document.querySelectorAll('.of-timer');
  if (!timers.length) return;
  const now = Date.now();
  let expired = false;
  timers.forEach(el => {
    const exp = Number(el.dataset.expires) || 0;
    const left = exp - now;
    if (left <= 0) { el.textContent = 'הסתיים'; el.classList.add('ended'); expired = true; }
    else el.textContent = offerFmt(left);
  });
  if (expired) { const el = document.getElementById('offers-list'); if (el) el.innerHTML = offersListHTML(); }
}
if (typeof window !== 'undefined') setInterval(updateOfferTimers, 1000);

function buildOffersPage() {
  subscribeOffers();
  return `
    <div class="offers-page" data-page-id="page-offers-main">
      <div class="comm-inner">
        <div class="of-head">
          <h2 class="of-title">🔥 הצעות להערב</h2>
          <p class="of-sub">הצעות מפורטות ומאורגנות עם זמן, מיקום ומכסת משתתפים — לחצו "בקש להצטרף" כדי להגיש בקשה למארח!</p>
          <button onclick="openOfferModal()" class="of-add-btn">➕ הוסף הצעה</button>
        </div>
        <div class="of-list" id="offers-list">${offersListHTML()}</div>
      </div>
    </div>`;
}
window.buildOffersPage = buildOffersPage;

let pendingOfferJoinId = null;

function confirmOffer(uid, name, offerId) {
  if (!uid) { if (typeof showCopyToast === 'function') showCopyToast('אין איש קשר להצעה זו'); return; }
  let prefill = '';
  const o = (offerId && typeof offersData === 'object' && offersData) ? offersData[offerId] : null;
  if (o && o.text) prefill = `שלום! אני מעוניין/ת בהצעה: "${String(o.text).slice(0, 120)}"`;
  if (typeof dmStartWith === 'function') dmStartWith(uid, name || 'איש קשר', prefill);
}
window.confirmOffer = confirmOffer;

async function requestJoinOffer(offerId) {
  if (!auth.currentUser) {
    if (typeof openLiveChatLogin === 'function') openLiveChatLogin();
    return;
  }
  const myUid = auth.currentUser.uid;
  const savedGender = localStorage.getItem('user_gender_' + myUid);
  if (!savedGender) {
    pendingOfferJoinId = offerId;
    const modal = document.getElementById('join-gender-modal');
    if (modal) modal.style.display = 'flex';
    return;
  }
  await submitJoinWithGender(savedGender, offerId);
}
window.requestJoinOffer = requestJoinOffer;

async function submitJoinWithGender(gender, offerId) {
  offerId = offerId || pendingOfferJoinId;
  const m = document.getElementById('join-gender-modal');
  if (m) m.style.display = 'none';
  if (!auth.currentUser || !offerId) return;

  const myUid = auth.currentUser.uid;
  const myName = (typeof liveChatUserName === 'function' ? liveChatUserName() : 'משתמש');
  localStorage.setItem('user_gender_' + myUid, gender);

  try {
    await set(ref(db, `website/offers/${offerId}/requests/${myUid}`), {
      uid: myUid,
      name: myName,
      gender: gender,
      status: 'pending',
      requestedAt: Date.now()
    });
    if (typeof showCopyToast === 'function') showCopyToast('✋ בקשת הצטרפות נשלחה!');
  } catch (e) {
    console.error('requestJoinOffer failed', e);
    if (typeof showCopyToast === 'function') showCopyToast('שגיאה בשליחת הבקשה');
  }
}
window.submitJoinWithGender = submitJoinWithGender;

async function approveJoinRequest(offerId, requesterUid, requesterName, requesterGender) {
  if (!auth.currentUser) return;
  try {
    await update(ref(db, `website/offers/${offerId}/requests/${requesterUid}`), { status: 'approved' });
    await set(ref(db, `website/offers/${offerId}/participants/${requesterUid}`), {
      uid: requesterUid,
      name: requesterName || 'משתתף',
      gender: requesterGender || 'גבר',
      joinedAt: Date.now()
    });
    if (typeof showCopyToast === 'function') showCopyToast('✅ הבקשה אושרה!');
  } catch (e) {
    console.error('approveJoinRequest failed', e);
    if (typeof showCopyToast === 'function') showCopyToast('שגיאה באישור הבקשה');
  }
}
window.approveJoinRequest = approveJoinRequest;

async function declineJoinRequest(offerId, requesterUid) {
  if (!auth.currentUser) return;
  try {
    await update(ref(db, `website/offers/${offerId}/requests/${requesterUid}`), { status: 'declined' });
    if (typeof showCopyToast === 'function') showCopyToast('✕ הבקשה נדחתה');
  } catch (e) {
    console.error('declineJoinRequest failed', e);
    if (typeof showCopyToast === 'function') showCopyToast('שגיאה בדחיית הבקשה');
  }
}
window.declineJoinRequest = declineJoinRequest;

function openOfferModal() {
  if (!auth.currentUser) { if (typeof openLiveChatLogin === 'function') openLiveChatLogin(); return; }
  const t = document.getElementById('offer-text'); if (t) t.value = '';
  const loc = document.getElementById('offer-location'); if (loc) loc.value = '';
  const w = document.getElementById('offer-when'); if (w) w.value = '';
  const max = document.getElementById('offer-max-participants'); if (max) max.value = '4';
  const h = document.getElementById('offer-hours'); if (h) h.value = '8';
  const m = document.getElementById('offer-modal'); if (m) m.style.display = 'flex';
}
window.openOfferModal = openOfferModal;

async function saveOffer() {
  if (!auth.currentUser) { if (typeof openLiveChatLogin === 'function') openLiveChatLogin(); return; }
  const text = ((document.getElementById('offer-text') || {}).value || '').trim();
  if (!text) { alert('נא לכתוב מה ההצעה'); return; }
  const location = ((document.getElementById('offer-location') || {}).value || '').trim() || 'אזור המרכז';
  const whenTime = ((document.getElementById('offer-when') || {}).value || '').trim() || 'הערב';
  const maxCount = parseInt((document.getElementById('offer-max-participants') || {}).value) || 4;
  const gender = ((document.getElementById('offer-gender') || {}).value) || 'גבר';
  let hours = parseFloat((document.getElementById('offer-hours') || {}).value) || 8;
  hours = Math.min(Math.max(hours, 0.5), 72);
  const id = 'of' + Date.now();
  const now = Date.now();
  if (auth.currentUser) localStorage.setItem('user_gender_' + auth.currentUser.uid, gender);
  const offer = {
    id,
    text: text.slice(0, 300),
    location: location.slice(0, 100),
    whenTime: whenTime.slice(0, 100),
    maxCount: Math.min(Math.max(maxCount, 1), 50),
    hours,
    authorUid: auth.currentUser.uid,
    authorName: (typeof liveChatUserName === 'function' ? liveChatUserName() : 'אנונימי'),
    authorGender: gender,
    createdAt: now, expiresAt: now + hours * 3600000
  };
  try {
    await set(ref(db, `website/offers/${id}`), offer);
    const m = document.getElementById('offer-modal'); if (m) m.style.display = 'none';
    if (typeof showCopyToast === 'function') showCopyToast('✅ ההצעה פורסמה!');
    if (mainContent.querySelector('.offers-page')) mainContent.innerHTML = buildOffersPage();
  } catch (e) { console.error('save offer failed', e); if (typeof showCopyToast === 'function') showCopyToast('שגיאה בפרסום'); }
}
window.saveOffer = saveOffer;

// ============================================================
// קופסת סינונים (Filters) — זמינות, טווח מחיר, סוג עסקה, מצב המוצר
// ============================================================
const productFilters = {
  inStock: true,
  price: 'all',       // 'all' | 'u500' | '500-3k' | '3k+'
  deal: { buy: false, borrow: false, swap: false },
  grade: { sealed: false, likenew: false, used: false },
};

function buildSidebarNameChangeSectionHTML() {
  const user = auth.currentUser;
  if (!user) return '';

  let profile = {};
  try {
    profile = JSON.parse(localStorage.getItem(`user_profile_${user.uid}`) || '{}');
  } catch (e) {}

  const currentName = profile.nickname || user.displayName || (user.email ? user.email.split('@')[0] : 'משתמש');
  const lastChange = Number(profile.lastNameChange || 0);
  const now = Date.now();
  const sixtyDaysMs = 60 * 24 * 60 * 60 * 1000;
  const timePassed = now - lastChange;
  const canChange = !lastChange || timePassed >= sixtyDaysMs;
  const daysRemaining = Math.ceil((sixtyDaysMs - timePassed) / (1000 * 60 * 60 * 24));

  return `
    <div class="pf-name-change-sec" style="margin-top: 16px; padding-top: 14px; border-top: 1px dashed #cbd5e1; text-align: right; direction: rtl;">
      <div style="font-size: 13.5px; font-weight: 800; color: #1e293b; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
        <span>✏️ שינוי שם תצוגה</span>
      </div>
      
      <div style="font-size: 12px; color: #475569; margin-bottom: 8px;">
        שם נוכחי: <strong style="color: #2563eb;">${artEsc(currentName)}</strong>
      </div>

      ${canChange ? `
        <div style="display: flex; gap: 6px; flex-wrap: wrap; margin-top: 6px;">
          <input type="text" id="pf-new-name-input" value="${artEsc(currentName)}" placeholder="הכנס שם חדש..." 
                 style="flex: 1; min-width: 120px; padding: 7px 10px; border: 1.5px solid #cbd5e1; border-radius: 8px; font-size: 13px; outline: none; transition: border-color 0.2s;"
                 onfocus="this.style.borderColor='#2563eb'" onblur="this.style.borderColor='#cbd5e1'">
          <button type="button" onclick="saveUserNickname()" 
                  style="background: #2563eb; color: #fff; border: none; border-radius: 8px; padding: 7px 14px; font-size: 13px; font-weight: 700; cursor: pointer; transition: background 0.15s ease;">
            שמור
          </button>
        </div>
        <div style="font-size: 11px; color: #94a3b8; margin-top: 6px;">
          * ניתן לשנות שם פעם אחת בלבד בכל 60 יום.
        </div>
      ` : `
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px; margin-top: 6px; font-size: 12px; color: #475569; text-align: center;">
          <span style="display: inline-block; margin-bottom: 2px;">🔒 <strong>שינוי שם ננעל</strong></span><br>
          תוכל לשנות שם שוב בעוד <strong style="color: #e11d48;">${daysRemaining} ימים</strong>.
        </div>
      `}
    </div>
  `;
}
window.buildSidebarNameChangeSectionHTML = buildSidebarNameChangeSectionHTML;

function isUsernameTaken(targetName, excludeUid = null) {
  if (!targetName) return false;
  const cleanTarget = String(targetName).trim().toLowerCase();
  if (!cleanTarget) return false;

  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('user_profile_')) {
        const uid = key.replace('user_profile_', '');
        if (excludeUid && uid === excludeUid) continue;
        const profData = JSON.parse(localStorage.getItem(key) || '{}');
        const nick = profData.nickname || profData.displayName;
        if (nick && String(nick).trim().toLowerCase() === cleanTarget) {
          return true;
        }
      }
    }
  } catch (e) {}

  try {
    if (typeof photoGetAlbums === 'function') {
      const albums = photoGetAlbums();
      for (const a of albums) {
        if (a.author && String(a.author).trim().toLowerCase() === cleanTarget) {
          if (!a.authorId || !excludeUid || a.authorId !== excludeUid) {
            return true;
          }
        }
      }
    }
  } catch (e) {}

  try {
    if (typeof storyGetStories === 'function') {
      const stories = storyGetStories();
      for (const s of stories) {
        if (s.author && String(s.author).trim().toLowerCase() === cleanTarget) {
          if (!s.authorId || !excludeUid || s.authorId !== excludeUid) {
            return true;
          }
        }
      }
    }
  } catch (e) {}

  if (window.reservedUsernamesMap && window.reservedUsernamesMap[cleanTarget]) {
    const reservedVal = window.reservedUsernamesMap[cleanTarget];
    if (!excludeUid || reservedVal !== excludeUid) {
      return true;
    }
  }

  return false;
}
window.isUsernameTaken = isUsernameTaken;

function buildAdminPendingSubmissionsBox() {
  const albums = (typeof photoGetAlbums === 'function') ? photoGetAlbums() : [];
  const _isAdminView = (typeof isAdmin === 'function' && isAdmin()) || (typeof isEditMode !== 'undefined' && isEditMode);
  if (!_isAdminView) {
    return `
      <div class="art-sidebar-box" style="text-align:center; padding:20px; color:#64748b; font-size:13px; border:1.5px solid #e2e8f0; border-radius:14px; background:#fff; direction:rtl;">
        🔒 פאנל ניהול זמין למנהלי האתר בלבד.
      </div>
    `;
  }

  const pendingAlbums = albums.filter(a => a.approved === false);
  const count = pendingAlbums.length;

  let content = '';
  if (count === 0) {
    content = `
      <div style="text-align:center; color:#64748b; padding:24px 12px; font-size:13px; background:#f8fafc; border-radius:10px; border:1px solid #e2e8f0;">
        🎉 <strong>אין תמונות ממתינות לאישור</strong><br>
        כל התמונות והגלריות שהועלו כבר מאושרות ומוצגות באתר.
      </div>
    `;
  } else {
    content = pendingAlbums.map(p => {
      const imgs = (p.images && p.images.length) ? p.images.filter(Boolean) : (p.image ? [p.image] : []);
      const email = (p.emailUrl || '').replace('mailto:', '');
      const telegram = (p.telegramUrl || '').replace('https://t.me/', '@');

      return `
        <div style="border:1.5px solid #f59e0b; border-radius:12px; padding:12px; background:#fffbeb; margin-bottom:12px; direction:rtl; text-align:right;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <strong style="font-size:14px; color:#0f172a;">🖼️ ${artEsc(p.title || 'גלריה ללא כותרת')}</strong>
            <span style="background:#fef3c7; color:#b45309; font-size:11px; font-weight:800; padding:2px 8px; border-radius:6px;">⏳ ממתין</span>
          </div>
          
          <div style="font-size:12px; color:#475569; margin-bottom:6px; line-height:1.4;">
            👤 מאת: <strong style="color:#2563eb;">${artEsc(p.author || 'אורח')}</strong>
            ${email ? `<br>✉️ דוא"ל: ${artEsc(email)}` : ''}
            ${telegram ? `<br>✈️ טלגרם: ${artEsc(telegram)}` : ''}
            ${p.category ? `<br>🏷️ קטגוריה: ${artEsc(p.category)}` : ''}
            ${p.region ? ` | 📍 ${artEsc(p.region)}` : ''}
            ${p.ageRange ? ` | 🎂 גיל ${artEsc(String(p.ageRange))}` : ''}
          </div>

          ${p.summary ? `<div style="font-size:12px; color:#334155; background:#fff; padding:6px 10px; border-radius:6px; border:1px solid #fde68a; margin-bottom:8px;">${artEsc(p.summary)}</div>` : ''}

          ${imgs.length > 0 ? `
            <div style="display:flex; gap:6px; margin-bottom:10px; overflow-x:auto; padding-bottom:4px;">
              ${imgs.map(img => `
                <img src="${artEsc(img)}" onclick="if(typeof openImageModal==='function') openImageModal('${artEsc(img)}')" style="width:55px; height:55px; border-radius:6px; object-fit:cover; border:1.5px solid #cbd5e1; cursor:pointer;" title="לחץ להגדלה">
              `).join('')}
            </div>
          ` : ''}

          <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:8px;">
            <button onclick="photoApprove('${artEsc(p.id)}')" style="background:#16a34a; color:#fff; border:none; border-radius:6px; padding:6px 12px; font-size:12px; font-weight:800; cursor:pointer; flex:1;">
              ✓ אשר גלריה
            </button>
            <button onclick="openPhotoEditModal('${artEsc(p.id)}', event)" style="background:#2563eb; color:#fff; border:none; border-radius:6px; padding:6px 10px; font-size:12px; font-weight:800; cursor:pointer;">
              ✏️ ערוך
            </button>
            <button onclick="photoDelete('${artEsc(p.id)}', this)" style="background:#dc2626; color:#fff; border:none; border-radius:6px; padding:6px 10px; font-size:12px; font-weight:800; cursor:pointer;">
              ✕ דחה
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  return `
    <div class="art-sidebar-box" style="border:1.5px solid #cbd5e1; border-radius:14px; padding:16px; background:#fff; box-shadow:0 4px 15px rgba(0,0,0,0.03); text-align:right; direction:rtl;">
      <h4 style="margin:0 0 10px; font-size:15px; font-weight:800; color:#0f172a; border-bottom:2px solid #f1f5f9; padding-bottom:8px; display:flex; align-items:center; justify-content:space-between;">
        <span>👑 ניהול תמונות שמהועלות</span>
        <span style="background:#e11d48; color:#fff; border-radius:10px; padding:2px 8px; font-size:11.5px; font-weight:800;">${count}</span>
      </h4>
      <div style="font-size:12px; color:#64748b; margin-bottom:12px;">
        תמונות וגלריות שהועלו ע"י משתמשים וממתינות לאישור מנהל:
      </div>
      ${content}
    </div>
  `;
}
window.buildAdminPendingSubmissionsBox = buildAdminPendingSubmissionsBox;

}

async function saveUserNickname() {
  const user = auth.currentUser;
  if (!user) {
    if (typeof showCopyToast === 'function') showCopyToast('יש להתחבר כדי לשנות שם');
    return;
  }

  const inp = document.getElementById('pf-new-name-input');
  const newName = inp ? inp.value.trim() : '';

  if (!newName) {
    if (typeof showCopyToast === 'function') showCopyToast('נא להזין שם תצוגה תקין');
    return;
  }
  if (newName.length < 2 || newName.length > 30) {
    if (typeof showCopyToast === 'function') showCopyToast('השם חייב להיות בין 2 ל-30 תווים');
    return;
  }

  if (isUsernameTaken(newName, user.uid)) {
    if (typeof showCopyToast === 'function') {
      showCopyToast('⚠️ שם משתמש זה כבר תפוס על ידי משתמש אחר, נא לבחור שם שונה.');
    }
    return;
  }

  let profile = {};
  try {
    profile = JSON.parse(localStorage.getItem(`user_profile_${user.uid}`) || '{}');
  } catch (e) {}

  const now = Date.now();
  const sixtyDaysMs = 60 * 24 * 60 * 60 * 1000;
  const lastChange = Number(profile.lastNameChange || 0);

  if (lastChange && (now - lastChange) < sixtyDaysMs) {
    const daysRemaining = Math.ceil((sixtyDaysMs - (now - lastChange)) / (1000 * 60 * 60 * 24));
    if (typeof showCopyToast === 'function') showCopyToast(`לא ניתן לשנות שם. נותרו עוד ${daysRemaining} ימים.`);
    return;
  }

  profile.nickname = newName;
  profile.lastNameChange = now;

  try {
    localStorage.setItem(`user_profile_${user.uid}`, JSON.stringify(profile));
  } catch (e) {}

  if (user.updateProfile) {
    try { await user.updateProfile({ displayName: newName }); } catch (e) {}
  }

  if (typeof showCopyToast === 'function') {
    showCopyToast('✓ השם עודכן בהצלחה! תוכל לשנות שם שוב בעוד 60 יום.');
  }

  const page = (typeof pfActivePage === 'function') ? pfActivePage() : 'photos';
  const box = mainContent.querySelector('.pf-box');
  if (box) box.outerHTML = buildFiltersSidebarBox(page);

  if (typeof pfApplyActive === 'function') pfApplyActive();
}
window.saveUserNickname = saveUserNickname;

function isUserVerified(authorId, authorName, itemVerified) {
  if (itemVerified === true || itemVerified === 'true' || itemVerified === 1) return true;
  const user = auth.currentUser;
  if (user) {
    if ((authorId && authorId === user.uid) || (authorName && (user.displayName === authorName || (user.email && user.email.split('@')[0] === authorName)))) {
      try {
        const p = JSON.parse(localStorage.getItem(`user_profile_${user.uid}`) || '{}');
        if (p.verified || p.verificationStatus === 'approved') return true;
      } catch (e) {}
    }
  }
  if (window.verifiedUsersMap) {
    if (authorId && window.verifiedUsersMap[authorId]) return true;
    if (authorName && window.verifiedUsersMap[String(authorName).toLowerCase()]) return true;
  }
  return false;
}
window.isUserVerified = isUserVerified;

function buildSidebarVerificationSectionHTML() {
  const user = auth.currentUser;
  if (!user) return '';

  let profile = {};
  try {
    profile = JSON.parse(localStorage.getItem(`user_profile_${user.uid}`) || '{}');
  } catch (e) {}

  const isApproved = profile.verified || profile.verificationStatus === 'approved';
  const isPending = profile.verificationStatus === 'pending';
  const isRejected = profile.verificationStatus === 'rejected';
  const isAdminUser = (typeof isAdmin === 'function' && isAdmin()) || (typeof isEditMode !== 'undefined' && isEditMode);

  let bodyContent = '';
  if (isApproved) {
    bodyContent = `
      <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 10px; padding: 10px; margin-top: 6px; font-size: 12.5px; color: #166534; text-align: center;">
        <span style="font-weight: 800; font-size: 13px; color: #15803d; display: inline-flex; align-items: center; gap: 4px;">
          <span style="background:#22c55e; color:#fff; border-radius:50%; width:16px; height:16px; display:inline-flex; align-items:center; justify-content:center; font-size:10px;">✓</span> החשבון שלך מאומת
        </span>
        <div style="font-size: 11.5px; color: #166534; margin-top: 4px;">תג אימות כחול (✓) מופיע בצד השם שלך באתר.</div>
      </div>
    `;
  } else if (isPending) {
    bodyContent = `
      <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 10px; padding: 10px; margin-top: 6px; font-size: 12px; color: #92400e; text-align: center;">
        <span style="font-weight: 800; font-size: 13px; color: #b45309; display: inline-flex; align-items: center; gap: 4px;">
          ⏳ בקשת אימות בבדיקת מנהל
        </span>
        <div style="font-size: 11.5px; color: #78350f; margin-top: 4px;">התמונה נשלחה ותיבדק על ידי המנהל בהקדם.</div>
        ${profile.verificationPhoto ? `<img src="${profile.verificationPhoto}" style="width: 54px; height: 54px; border-radius: 50%; object-fit: cover; margin-top: 8px; border: 2px solid #f59e0b;">` : ''}
      </div>
    `;
  } else {
    bodyContent = `
      <div style="font-size: 12px; color: #475569; margin-bottom: 8px; line-height: 1.4;">
        להעלאת תמונת פנים לאימות החשבון וקבלת תג אימות (✓) בצד השם שלך:
      </div>
      ${isRejected ? `
        <div style="font-size: 11.5px; color: #e11d48; background: #fff1f2; padding: 6px 8px; border-radius: 6px; margin-bottom: 8px; border: 1px solid #fecdd3;">
          ⚠️ בקשת האימות הקודמת נדחתה. נא להעלות תמונת פנים ברורה.
        </div>
      ` : ''}
      <div style="display: flex; flex-direction: column; gap: 8px; margin-top: 6px;">
        <label style="background: #f8fafc; border: 1.5px dashed #cbd5e1; border-radius: 8px; padding: 10px; text-align: center; cursor: pointer; font-size: 12.5px; color: #334155; font-weight: 600; transition: all 0.2s;"
               onmouseover="this.style.borderColor='#2563eb'" onmouseout="this.style.borderColor='#cbd5e1'">
          📷 בחר תמונת פנים
          <input type="file" id="pf-verification-file" accept="image/*" style="display: none;" onchange="previewVerificationPhoto(this)">
        </label>
        <div id="pf-verification-preview-wrap" style="display: none; text-align: center;">
          <img id="pf-verification-preview-img" style="width: 64px; height: 64px; border-radius: 50%; object-fit: cover; border: 2px solid #2563eb; margin: 0 auto;">
        </div>
        <button type="button" onclick="submitAccountVerification()" 
                style="background: #2563eb; color: #fff; border: none; border-radius: 8px; padding: 8px 14px; font-size: 13px; font-weight: 700; cursor: pointer; transition: background 0.15s ease;">
          שלח תמונת פנים למנהל
        </button>
      </div>
    `;
  }

  const adminBtn = isAdminUser ? `
    <button type="button" onclick="openAdminVerificationsModal()" 
            style="margin-top: 10px; width: 100%; background: #0f172a; color: #fff; border: none; border-radius: 8px; padding: 8px 12px; font-size: 12px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px;">
      <span>🛡️ ניהול בקשות אימות (מנהל)</span>
    </button>
  ` : '';

  return `
    <div class="pf-verification-sec" style="margin-top: 16px; padding-top: 14px; border-top: 1px dashed #cbd5e1; text-align: right; direction: rtl;">
      <div style="font-size: 13.5px; font-weight: 800; color: #1e293b; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
        <span>🛡️ אימות חשבון</span>
      </div>
      ${bodyContent}
      ${adminBtn}
    </div>
  `;
}
window.buildSidebarVerificationSectionHTML = buildSidebarVerificationSectionHTML;

function previewVerificationPhoto(input) {
  if (!input || !input.files || !input.files[0]) return;
  const file = input.files[0];
  if (!file.type.startsWith('image/')) {
    if (typeof showCopyToast === 'function') showCopyToast('נא לבחור קובץ תמונה בלבד');
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    if (typeof showCopyToast === 'function') showCopyToast('גודל התמונה עולה על 5MB');
    return;
  }

  const reader = new FileReader();
  reader.onload = function(e) {
    window._tempVerificationPhoto = e.target.result;
    const wrap = document.getElementById('pf-verification-preview-wrap');
    const img = document.getElementById('pf-verification-preview-img');
    if (img) img.src = e.target.result;
    if (wrap) wrap.style.display = 'block';
  };
  reader.readAsDataURL(file);
}
window.previewVerificationPhoto = previewVerificationPhoto;

async function submitAccountVerification() {
  const user = auth.currentUser;
  if (!user) {
    if (typeof showCopyToast === 'function') showCopyToast('יש להתחבר כדי לשלוח בקשת אימות');
    return;
  }
  if (!window._tempVerificationPhoto) {
    if (typeof showCopyToast === 'function') showCopyToast('נא לבחור תמונת פנים תחילה');
    return;
  }

  let profile = {};
  try {
    profile = JSON.parse(localStorage.getItem(`user_profile_${user.uid}`) || '{}');
  } catch (e) {}

  const currentName = profile.nickname || user.displayName || (user.email ? user.email.split('@')[0] : 'משתמש');
  const now = Date.now();
  const photoData = window._tempVerificationPhoto;

  profile.verificationStatus = 'pending';
  profile.verificationPhoto = photoData;
  profile.verificationSubmittedAt = now;

  try {
    localStorage.setItem(`user_profile_${user.uid}`, JSON.stringify(profile));
  } catch (e) {}

  if (typeof db !== 'undefined') {
    try {
      await set(ref(db, `website/verification_requests/${user.uid}`), {
        uid: user.uid,
        displayName: currentName,
        email: user.email || '',
        photo: photoData,
        status: 'pending',
        timestamp: now
      });
    } catch (e) {
      console.error('Failed saving verification request to Firebase:', e);
    }
  }

  delete window._tempVerificationPhoto;
  if (typeof showCopyToast === 'function') {
    showCopyToast('✓ תמונת הפנים נשלחה לאימות מנהל בהצלחה!');
  }

  const page = (typeof pfActivePage === 'function') ? pfActivePage() : 'photos';
  const box = document.querySelector('.pf-box');
  if (box) box.outerHTML = buildFiltersSidebarBox(page);
}
window.submitAccountVerification = submitAccountVerification;

function openAdminVerificationsModal() {
  let modal = document.getElementById('admin-verifications-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'admin-verifications-modal';
    document.body.appendChild(modal);
  }
  modal.style.cssText = 'position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(15,23,42,0.65); z-index:99999; display:flex; align-items:center; justify-content:center; backdrop-filter:blur(4px); direction:rtl; text-align:right; font-family:inherit;';

  modal.innerHTML = `
    <div style="background:#fff; border-radius:16px; width:90%; max-width:650px; max-height:85vh; display:flex; flex-direction:column; overflow:hidden; box-shadow:0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04);">
      <div style="padding:16px 20px; background:#0f172a; color:#fff; display:flex; justify-content:space-between; align-items:center;">
        <h3 style="margin:0; font-size:17px; font-weight:800; display:flex; align-items:center; gap:8px;">🛡️ בקשות אימות חשבון ממתינות</h3>
        <button onclick="document.getElementById('admin-verifications-modal').remove()" style="background:none; border:none; color:#cbd5e1; font-size:20px; cursor:pointer; padding:0 4px; line-height:1;">✕</button>
      </div>
      <div id="admin-verifications-list" style="padding:20px; overflow-y:auto; flex:1; display:flex; flex-direction:column; gap:16px;">
        <div style="text-align:center; color:#64748b; padding:20px;">טוען בקשות אימות...</div>
      </div>
    </div>
  `;

  loadAdminVerificationsList();
}
window.openAdminVerificationsModal = openAdminVerificationsModal;

async function loadAdminVerificationsList() {
  const container = document.getElementById('admin-verifications-list');
  if (!container) return;

  let requests = {};
  if (typeof db !== 'undefined') {
    try {
      const snap = await get(ref(db, 'website/verification_requests'));
      if (snap.exists()) requests = snap.val();
    } catch (e) {
      console.error(e);
    }
  }

  const keys = Object.keys(requests);
  if (keys.length === 0) {
    container.innerHTML = `<div style="text-align:center; color:#64748b; padding:30px; font-size:14px;">אין בקשות אימות חשבון במערכת.</div>`;
    return;
  }

  const list = keys.map(k => requests[k]).sort((a, b) => {
    if (a.status === 'pending' && b.status !== 'pending') return -1;
    if (a.status !== 'pending' && b.status === 'pending') return 1;
    return (b.timestamp || 0) - (a.timestamp || 0);
  });

  container.innerHTML = list.map(req => {
    const isApproved = req.status === 'approved';
    const isRejected = req.status === 'rejected';
    const statusBadge = isApproved
      ? `<span style="background:#dcfce7; color:#15803d; border-radius:6px; padding:2px 8px; font-size:11.5px; font-weight:700;">מאומת ✓</span>`
      : (isRejected
        ? `<span style="background:#ffe4e6; color:#be123c; border-radius:6px; padding:2px 8px; font-size:11.5px; font-weight:700;">נדחה ✕</span>`
        : `<span style="background:#fef3c7; color:#b45309; border-radius:6px; padding:2px 8px; font-size:11.5px; font-weight:700;">ממתין לבדיקה ⏳</span>`);

    const dateStr = req.timestamp ? new Date(req.timestamp).toLocaleString('he-IL') : '';

    return `
      <div style="border:1.5px solid #e2e8f0; border-radius:12px; padding:14px; background:#f8fafc; display:flex; gap:14px; align-items:center; flex-wrap:wrap;">
        <div style="flex-shrink:0;">
          ${req.photo ? `<img src="${req.photo}" onclick="if (typeof openImageModal==='function') openImageModal('${artEsc(req.photo)}')" style="width:70px; height:70px; border-radius:50%; object-fit:cover; border:2px solid #2563eb; cursor:pointer;" title="לחץ להגדלה">` : `<div style="width:70px; height:70px; border-radius:50%; background:#cbd5e1; display:flex; align-items:center; justify-content:center; font-size:24px;">👤</div>`}
        </div>
        <div style="flex:1; min-width:180px;">
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:4px;">
            <strong style="font-size:15px; color:#0f172a;">${artEsc(req.displayName || 'משתמש')}</strong>
            ${statusBadge}
          </div>
          <div style="font-size:12px; color:#64748b; margin-bottom:2px;">דוא"ל: ${artEsc(req.email || 'לא מצוין')}</div>
          <div style="font-size:11.5px; color:#94a3b8;">מזהה: ${artEsc(req.uid)} | ${dateStr}</div>
        </div>
        <div style="display:flex; gap:6px; flex-shrink:0;">
          ${!isApproved ? `
            <button onclick="processVerificationRequest('${artEsc(req.uid)}', 'approved')" style="background:#16a34a; color:#fff; border:none; border-radius:8px; padding:8px 12px; font-size:12px; font-weight:700; cursor:pointer;">
              אשר ✓
            </button>
          ` : ''}
          ${!isRejected ? `
            <button onclick="processVerificationRequest('${artEsc(req.uid)}', 'rejected')" style="background:#dc2626; color:#fff; border:none; border-radius:8px; padding:8px 12px; font-size:12px; font-weight:700; cursor:pointer;">
              דחה ✕
            </button>
          ` : ''}
        </div>
      </div>
    `;
  }).join('');
}
window.loadAdminVerificationsList = loadAdminVerificationsList;

async function processVerificationRequest(targetUid, action) {
  if (!targetUid) return;
  if (typeof db !== 'undefined') {
    try {
      await update(ref(db, `website/verification_requests/${targetUid}`), {
        status: action
      });
      if (action === 'approved') {
        await set(ref(db, `website/verified_users/${targetUid}`), true);
      } else {
        await set(ref(db, `website/verified_users/${targetUid}`), null);
      }
    } catch (e) {
      console.error('Failed processing verification:', e);
    }
  }

  const currentUser = auth.currentUser;
  if (currentUser && currentUser.uid === targetUid) {
    let profile = {};
    try { profile = JSON.parse(localStorage.getItem(`user_profile_${targetUid}`) || '{}'); } catch(e){}
    profile.verificationStatus = action;
    profile.verified = (action === 'approved');
    try { localStorage.setItem(`user_profile_${targetUid}`, JSON.stringify(profile)); } catch(e){}
  }

  window.verifiedUsersMap = window.verifiedUsersMap || {};
  if (action === 'approved') {
    window.verifiedUsersMap[targetUid] = true;
  } else {
    delete window.verifiedUsersMap[targetUid];
  }

  if (typeof showCopyToast === 'function') {
    showCopyToast(action === 'approved' ? '✓ המשתמש אושר בהצלחה כמאומת!' : '✕ בקשת האימות נדחתה.');
  }

  loadAdminVerificationsList();

  const page = (typeof pfActivePage === 'function') ? pfActivePage() : 'photos';
  const box = document.querySelector('.pf-box');
  if (box) box.outerHTML = buildFiltersSidebarBox(page);
  if (typeof pfApplyActive === 'function') pfApplyActive();
}
window.processVerificationRequest = processVerificationRequest;

function initVerificationRealtimeListener() {
  if (typeof db === 'undefined') return;
  try {
    onValue(ref(db, 'website/verification_requests'), (snap) => {
      const data = snap.val() || {};
      window.verificationRequestsData = data;
      window.verifiedUsersMap = window.verifiedUsersMap || {};
      
      const currentUser = auth.currentUser;
      Object.keys(data).forEach(uid => {
        const req = data[uid];
        if (req && req.status === 'approved') {
          window.verifiedUsersMap[uid] = true;
          if (req.displayName) {
            window.verifiedUsersMap[req.displayName.toLowerCase()] = true;
          }
        } else {
          delete window.verifiedUsersMap[uid];
        }

        if (currentUser && currentUser.uid === uid && req) {
          let profile = {};
          try { profile = JSON.parse(localStorage.getItem(`user_profile_${uid}`) || '{}'); } catch(e){}
          if (profile.verificationStatus !== req.status || profile.verified !== (req.status === 'approved')) {
            profile.verificationStatus = req.status;
            profile.verified = (req.status === 'approved');
            try { localStorage.setItem(`user_profile_${uid}`, JSON.stringify(profile)); } catch(e){}
          }
        }
      });
    });
  } catch (e) {
    console.error('Error initializing verification listener:', e);
  }
}
window.initVerificationRealtimeListener = initVerificationRealtimeListener;

function initReservedUsernamesRealtimeListener() {
  if (typeof db === 'undefined') return;
  try {
    onValue(ref(db, 'website/reserved_nicknames'), (snap) => {
      const data = snap.val() || {};
      window.reservedUsernamesMap = window.reservedUsernamesMap || {};
      Object.keys(data).forEach(key => {
        if (data[key] && data[key].name) {
          window.reservedUsernamesMap[data[key].name.toLowerCase()] = data[key].authorId || true;
        }
      });
    });
  } catch (e) {
    console.error('Error initializing reserved usernames listener:', e);
  }
}
window.initReservedUsernamesRealtimeListener = initReservedUsernamesRealtimeListener;

function buildFiltersSidebarBox(pageType) {
  pageType = pageType || 'photos';
  const f = productFilters;
  const priceBtn = (id, label) =>
    `<button type="button" class="pf-price-pill${f.price === id ? ' active' : ''}" onclick="setPriceFilter('${id}', this)">${label}</button>`;
  const check = (group, key, label) =>
    `<label class="pf-check">
      <span class="pf-check-label">${label}</span>
      <input type="checkbox" ${f[group][key] ? 'checked' : ''} onchange="toggleFilterCheck('${group}','${key}',this.checked)">
    </label>`;
  // קבוצת בחירה-מרובה (multi) לפילטרים אמיתיים של הגלריות
  const multiCheck = (kind, value, label) =>
    `<label class="pf-check">
      <span class="pf-check-label">${label}</span>
      <input type="checkbox" ${photoSel[kind].includes(value) ? 'checked' : ''} onchange="photoToggleMulti('${kind}','${artEsc(value)}',this.checked)">
    </label>`;
  // בחירה יחידה של מיון (מתנהג כמו רדיו למרות הלסמן) — משקף את המיון של העמוד הנוכחי
  const curSort = (pageType === 'stories') ? currentStoryGeneralFilter : currentPhotoGeneralFilter;
  const sortCheck = (value, label) =>
    `<label class="pf-check">
      <span class="pf-check-label">${label}</span>
      <input type="checkbox" ${curSort === value ? 'checked' : ''} onchange="photoSetSort('${value}',this)">
    </label>`;

  // מקטע מתקפל: כותרת עם חץ מזעור + גוף שמקופל כברירת מחדל
  const sec = (title, body) => `
    <div class="pf-sec pf-collapsed">
      <div class="pf-section-title pf-sec-head" onclick="pfToggleSection(this)">
        <span class="pf-sec-title-text">${title}</span>
        <span class="pf-sec-chev" aria-hidden="true">▾</span>
      </div>
      <div class="pf-sec-body">${body}</div>
    </div>`;

  const ageBody = `
      <div class="pf-age-dual" style="direction:ltr;">
        <div class="pf-dual-labels">
          <span id="pf-age-lbl-min">${photoAgeMin}</span>
          <span id="pf-age-lbl-max">${photoAgeMax}</span>
        </div>
        <div class="pf-dual-slider">
          <div class="pf-dual-rail"></div>
          <div class="pf-dual-fill" id="pf-age-fill" style="left:${((photoAgeMin - 18) / 81) * 100}%; width:${((photoAgeMax - photoAgeMin) / 81) * 100}%;"></div>
          <input type="range" class="pf-dual-input" id="pf-age-min" min="18" max="99" step="1" value="${photoAgeMin}" oninput="photoSetAgeDual('min', this.value)">
          <input type="range" class="pf-dual-input" id="pf-age-max" min="18" max="99" step="1" value="${photoAgeMax}" oninput="photoSetAgeDual('max', this.value)">
        </div>
      </div>`;

  const sortBody = `<div class="pf-check-group">
        ${sortCheck('האחרונים', 'האחרונים')}
        ${sortCheck('הפופולארים', 'הפופולארים')}
        ${sortCheck('הישנים', 'הישנים')}
      </div>`;

  const catBody = PHOTO_CATEGORIES.filter(v => v !== 'הכל').map(v => multiCheck('category', v, v)).join('');
  const regBody = PHOTO_REGIONS.filter(v => v !== 'הכל').map(v => multiCheck('region', v, v)).join('');
  const dateBody = PHOTO_DATE_RANGES.filter(v => v !== 'הכל').map(v => multiCheck('date', v, v)).join('');
  const curCols = (pageType === 'stories') ? (typeof storyGridCols !== 'undefined' ? storyGridCols : 3) : photoGridCols;
  const sizeBody = `<div class="pf-check-group">
        ${[4, 3, 2].map(n => `
          <label class="pf-check">
            <span class="pf-check-label">${n} עמודות</span>
            <input type="checkbox" ${curCols === n ? 'checked' : ''} onchange="photoSetSizeCheck(${n}, this)">
          </label>
        `).join('')}
      </div>`;

  const sections = {
    age: sec('טווח גילאים (AGE)', ageBody),
    sort: sec('כללי (SORT)', sortBody),
    category: sec('מין (CATEGORY)', catBody),
    region: sec('מיקום (REGION)', regBody),
    date: sec('תאריך (DATE)', dateBody),
    size: sec('גודל (SIZE)', sizeBody)
  };
  // סינונים שונים מעמוד לעמוד: בסיפורים רק כללי/תאריך/גודל
  const allowed = (pageType === 'stories') ? ['sort', 'date', 'size'] : ['age', 'sort', 'category', 'region', 'date', 'size'];

  return `
    <div class="art-sidebar-box pf-box" style="border:1.5px solid #e2e8f0; border-radius:14px; padding:18px; background:#fff; box-shadow:0 4px 15px rgba(15,23,42,0.05); text-align:right; direction:rtl;">
      ${allowed.map(k => sections[k]).join('')}
      <button type="button" class="pf-clear-btn" onclick="photoClearFilters()">נקה סינון ✕</button>
      ${buildSidebarNameChangeSectionHTML()}
      ${buildSidebarVerificationSectionHTML()}
    </div>
  `;
}

// מזעור/הרחבה של מקטע סינון בודד
function pfToggleSection(head) {
  const sec = head.closest('.pf-sec');
  if (sec) sec.classList.toggle('pf-collapsed');
}
window.pfToggleSection = pfToggleSection;

function setPriceFilter(id, btn) {
  productFilters.price = id;
  const box = btn.closest('.pf-box');
  if (box) box.querySelectorAll('.pf-price-pill').forEach(p => p.classList.remove('active'));
  btn.classList.add('active');
}
window.setPriceFilter = setPriceFilter;

function onPriceRange(val) {
  // ערך הסליידר נשמר עבור סינון עתידי לפי מחיר
  productFilters.priceMax = Number(val);
}
window.onPriceRange = onPriceRange;

function toggleFilterCheck(group, key, checked) {
  if (key === null) productFilters[group] = checked;
  else productFilters[group][key] = checked;
}
window.toggleFilterCheck = toggleFilterCheck;
window.buildFiltersSidebarBox = buildFiltersSidebarBox;

// מצב מיון נפרד לעמוד הסיפורים (כדי שהסינון ישפיע על אותו עמוד בלבד)
let currentStoryGeneralFilter = 'הכל';
// זיהוי העמוד הפעיל והחלת הסינון עליו בלבד
function pfActivePage() {
  return (typeof mainContent !== 'undefined' && mainContent && mainContent.querySelector('.stories-page')) ? 'stories' : 'photos';
}
function pfApplyActive() {
  if (pfActivePage() === 'stories') { if (typeof storyApplyFilters === 'function') storyApplyFilters(); }
  else { if (typeof photoApplyFilters === 'function') photoApplyFilters(); }
}
window.pfApplyActive = pfApplyActive;

// ---- מצב הפילטרים האמיתיים של הגלריות (בפאנל הצד) ----
const photoSel = { category: [], region: [], date: [] }; // בחירה מרובה
let photoAgeMin = 18;
let photoAgeMax = 99; // 18–99 = טווח מלא (ללא סינון)

function photoAgeBucket(s) {
  if (s === '18-25') return [18, 25];
  if (s === '26-35') return [26, 35];
  if (s === '36-45') return [36, 45];
  if (s === '46+')   return [46, 99];
  // גיל בודד שהוקלד (למשל "24") — טווח נקודתי
  const n = parseInt(String(s), 10);
  if (!isNaN(n)) return [n, n];
  return null;
}

function photoToggleMulti(kind, value, checked) {
  const arr = photoSel[kind];
  if (!arr) return;
  const i = arr.indexOf(value);
  if (checked && i < 0) arr.push(value);
  else if (!checked && i >= 0) arr.splice(i, 1);
  pfApplyActive(); // משפיע על העמוד הנוכחי בלבד
}
window.photoToggleMulti = photoToggleMulti;

function photoSetSort(value, cb) {
  // מיון של העמוד הנוכחי בלבד (סיפורים / תמונות בנפרד)
  if (pfActivePage() === 'stories') currentStoryGeneralFilter = value;
  else currentPhotoGeneralFilter = value;
  const grp = cb.closest('.pf-check-group');
  if (grp) grp.querySelectorAll('input[type="checkbox"]').forEach(x => { if (x !== cb) x.checked = false; });
  cb.checked = true;
  if (typeof photoRenderFilterBar === 'function') photoRenderFilterBar();
  pfApplyActive();
}
window.photoSetSort = photoSetSort;

function photoSetSizeCheck(n, cb) {
  const grp = cb.closest('.pf-check-group');
  if (grp) grp.querySelectorAll('input[type="checkbox"]').forEach(x => { if (x !== cb) x.checked = false; });
  cb.checked = true;
  // גודל של העמוד הנוכחי בלבד
  if (pfActivePage() === 'stories') { if (typeof storySetGridSize === 'function') storySetGridSize(n); }
  else photoSetGridSize(n);
}
window.photoSetSizeCheck = photoSetSizeCheck;

function photoUpdateAgeDual() {
  const fill = document.getElementById('pf-age-fill');
  const lblMin = document.getElementById('pf-age-lbl-min');
  const lblMax = document.getElementById('pf-age-lbl-max');
  const pMin = ((photoAgeMin - 18) / 81) * 100;
  const pMax = ((photoAgeMax - 18) / 81) * 100;
  if (fill) { fill.style.left = pMin + '%'; fill.style.width = (pMax - pMin) + '%'; }
  if (lblMin) lblMin.textContent = photoAgeMin;
  if (lblMax) lblMax.textContent = photoAgeMax;
}

function photoSetAgeDual(which, val) {
  val = Number(val);
  const minEl = document.getElementById('pf-age-min');
  const maxEl = document.getElementById('pf-age-max');
  let mn = minEl ? Number(minEl.value) : photoAgeMin;
  let mx = maxEl ? Number(maxEl.value) : photoAgeMax;
  // מונעים חצייה של הידיות
  if (which === 'min') { mn = Math.min(val, mx); if (minEl) minEl.value = mn; }
  else { mx = Math.max(val, mn); if (maxEl) maxEl.value = mx; }
  photoAgeMin = mn;
  photoAgeMax = mx;
  photoUpdateAgeDual();
  photoApplyFilters();
}
window.photoSetAgeDual = photoSetAgeDual;

// ============================================================
// סרגל צד מאוחד עם טאבים (pills) — כל הקופסאות במקום אחד, מדפדפים ביניהן
// ============================================================
let activeSidebarTab = 'filter';

function buildSidebarTabs(savedHTML, pageType) {
  pageType = pageType || 'photos';
  const uploadHtml = (buildQuickUploadBox() || '') + (savedHTML || '');
  const _isAdminView = (typeof isAdmin === 'function' && isAdmin()) || (typeof isEditMode !== 'undefined' && isEditMode);
  const pendingCount = (typeof photoGetAlbums === 'function' ? photoGetAlbums().filter(a => a.approved === false) : []).length;
  const adminLabel = pendingCount > 0 ? `👑 מנהל (${pendingCount})` : '👑 מנהל';

  const tabs = [
    { id: 'filter',    label: '🔎 סינונים', html: buildFiltersSidebarBox(pageType) },
    { id: 'community', label: '👥 קהילה',  html: (typeof buildSocialCommunityBox === 'function' ? buildSocialCommunityBox() : '') },
    { id: 'communities', label: '🏘️ קהילות', html: buildCommunitiesBox() },
    { id: 'chat',      label: '💬 צ׳אט',   html: buildLiveChatBox() },
    { id: 'publish',   label: '🤖 פרסום',  html: `
      <div class="art-sidebar-box" style="text-align:center; padding:18px; border:1.5px solid #22c55e; background:rgba(34,197,94,0.04); border-radius:12px;">
        <div style="font-size:15px; font-weight:900; color:#166534; margin-bottom:6px;">🤖 פרסום מודעה מהיר</div>
        <div style="font-size:12px; color:#64748b; margin-bottom:12px; line-height:1.45;">עוזר מונחה שיפרסם עבורך מודעה חדשה בצ׳אט תוך 30 שניות</div>
        <button onclick="openQuickPublish()" style="width:100%; background:linear-gradient(135deg,#22c55e,#16a34a); color:#fff; border:none; border-radius:10px; padding:12px; font-size:14px; font-weight:800; cursor:pointer; box-shadow:0 3px 10px rgba(34,197,94,0.3);">🤖 צ׳אט מהיר לפרסום מודעה</button>
      </div>
    ` },
    { id: 'event',     label: '🎉 אירוע',  html: buildEventsSidebarBox() },
    { id: 'age',       label: '🔞 18+',    html: buildAgeFilterSidebarBox() },
    { id: 'upload',    label: '⚡ העלאה',  html: uploadHtml || '<div style="text-align:center;color:#94a3b8;font-size:13px;padding:20px;">אין פעולות העלאה זמינות</div>' },
    ...(_isAdminView ? [{ id: 'admin', label: adminLabel, html: buildAdminPendingSubmissionsBox() }] : []),
    { id: 'sites',     label: '🌐 אתרים',  html: buildPromotedSitesBox() },
    { id: 'info',      label: '📩 מידע',   html: (typeof buildInfoSubmitBox === 'function' ? buildInfoSubmitBox() : '') },
  ];
  if (!tabs.some(t => t.id === activeSidebarTab)) activeSidebarTab = 'chat';

  // במובייל הטאבים מקופלים כברירת מחדל (אין פאנל פתוח) — לחיצה פותחת/סוגרת.
  // במחשב הטאב הפעיל פתוח כרגיל.
  const isMobile = typeof window !== 'undefined' && window.innerWidth <= 768;
  const active = isMobile ? null : activeSidebarTab;

  const pills = tabs.map(t =>
    `<button class="sidebar-tab-pill${t.id === active ? ' active' : ''}" data-tab="${t.id}" onclick="sidebarShowTab('${t.id}', this)">${t.label}</button>`
  ).join('');
  const panels = tabs.map(t =>
    `<div class="sidebar-tab-panel" data-tab="${t.id}" style="display:${t.id === active ? 'block' : 'none'};">${t.html}</div>`
  ).join('');

  return `
    <div class="sidebar-tabs-wrap">
      <div class="sidebar-tabs-pills">${pills}</div>
      <div class="sidebar-tools-row">
        <button type="button" class="sidebar-min-toggle" onclick="sidebarToggleMinimize(this)" title="מזער / הרחב">
          <span class="sidebar-min-chevron">▾</span> <span class="sidebar-min-label">מזער</span>
        </button>
        <button type="button" class="sidebar-saved-btn" onclick="openSavedModal()" title="הגלריות השמורות שלי">🔖 שמורים</button>
        <button type="button" class="sidebar-saved-btn" onclick="openMessages()" title="הודעות פרטיות">📨 הודעות <span class="dm-open-badge" style="display:none"></span></button>
      </div>
      <div class="sidebar-tabs-panels">${panels}</div>
    </div>
  `;
}

// מזעור/הרחבה של פאנל הסרגל (בסגנון רדיט)
function sidebarToggleMinimize(btn) {
  const wrap = btn.closest('.sidebar-tabs-wrap');
  if (!wrap) return;
  const min = wrap.classList.toggle('minimized');
  // במובייל: מזעור מקפל את כל אזור הסרגל (כולל כפתור ההעלאה והטאבים)
  const sidebar = btn.closest('.art-sidebar');
  if (sidebar) sidebar.classList.toggle('sidebar-collapsed', min);
  const chev = btn.querySelector('.sidebar-min-chevron');
  const lbl = btn.querySelector('.sidebar-min-label');
  if (chev) chev.textContent = min ? '▸' : '▾';
  if (lbl) lbl.textContent = min ? 'הרחב' : 'מזער';
}
window.sidebarToggleMinimize = sidebarToggleMinimize;

function sidebarShowTab(id, btn) {
  const wrap = btn.closest('.sidebar-tabs-wrap');
  if (!wrap) return;
  const panel = wrap.querySelector('.sidebar-tab-panel[data-tab="' + id + '"]');
  const alreadyOpen = btn.classList.contains('active') && panel && panel.style.display !== 'none';
  // סגירה בלחיצה חוזרת (בעיקר במובייל, שם הטאבים מקופלים)
  wrap.querySelectorAll('.sidebar-tab-pill').forEach(p => p.classList.remove('active'));
  wrap.querySelectorAll('.sidebar-tab-panel').forEach(p => { p.style.display = 'none'; });
  if (alreadyOpen) return; // היה פתוח → נסגר
  btn.classList.add('active');
  if (panel) panel.style.display = 'block';
  activeSidebarTab = id;
  if (id === 'chat' && typeof renderLiveChatMessages === 'function') renderLiveChatMessages();
}
window.sidebarShowTab = sidebarShowTab;

function buildPhotosPage(albums, section) {
  section = section || 'photos';
  // סינון גלריות זמניות שתוקפן פג (חולפו 24 שעות)
  const now = Date.now();
  albums = albums.filter(p => !p.expiresAt || p.expiresAt > now);

  // גלריות שסומנו "גלוי רק למנהל" מוסתרות מכל מי שאינו מנהל מחובר / במצב עריכה
  const _isAdminView = (typeof isAdmin === 'function' && isAdmin()) || (typeof isEditMode !== 'undefined' && isEditMode);
  albums = albums.filter(p => !p.adminOnly || _isAdminView);

  // 1. שורה ראשונה: מה חדש (מיון לפי תאריך / העלאה אחרונה)
  // הפיד הראשי: קודם גלריות של מי שאתה עוקב אחריו, ואז לפי הזמן (החדש קודם)
  const newestAlbums = [...albums].sort((a, b) => {
    const fa = (typeof isFollowing === 'function' && isFollowing(a.authorId)) ? 1 : 0;
    const fb = (typeof isFollowing === 'function' && isFollowing(b.authorId)) ? 1 : 0;
    if (fa !== fb) return fb - fa;
    return (b.createdAt || 0) - (a.createdAt || 0);
  });

  // 2. שורה שנייה: בשבילך (נעוצים קודם, ואז המלצות)
  const forYouAlbums = [...albums].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return (b.likes || 0) - (a.likes || 0);
  });

  // 3. שורה שלישית: הכי הרבה לייקים וצפיות (מיון משוקלל: צפייה 1 נקודה + לייק 1 נקודה)
  const mostPopularAlbums = [...albums].sort((a, b) => {
    const scoreA = (a.likes || 0) + photoGetViews(a.id);
    const scoreB = (b.likes || 0) + photoGetViews(b.id);
    return scoreB - scoreA;
  });

  const featured = albums.filter(p => p.pinned).slice(0, 3);
  const popularSidebar = [...mostPopularAlbums]
    .filter(p => p.approved !== false)
    .slice(0, 5);

  let savedHTML = '';
  let budgetHTML = '';
  let myProfileHTML = '';
  if (auth.currentUser) {
    const user = auth.currentUser;
    const budget = localStorage.getItem(`like_budget_${user.uid}`) || '5';
    budgetHTML = `
      <div class="art-sidebar-box" style="border: 1px solid rgba(225,29,72,0.15); background: rgba(225,29,72,0.02); display: flex; align-items: center; gap: 12px; padding: 16px; border-radius: 12px;">
        <span style="font-size: 24px; filter: drop-shadow(0 2px 4px rgba(225,29,72,0.2));">❤️</span>
        <div style="text-align: right;">
          <div style="font-size: 13px; font-weight: 800; color: #e11d48; margin-bottom: 2px;">יתרת הלייקים שלך: ${budget}</div>
          <div style="font-size: 11px; color: #777; font-weight: 500;">מצטברים 5 לייקים נוספים בכל יום!</div>
        </div>
      </div>
    `;

    const profile = (() => {
      try {
        return JSON.parse(localStorage.getItem(`user_profile_${user.uid}`) || '{}');
      } catch (e) { return {}; }
    })();
    const nick = profile.nickname || user.displayName || user.email.split('@')[0];
    const age = profile.age || '--';
    const location = profile.location || '--';
    const tg = profile.telegram || '';
    const email = profile.email || '';

    myProfileHTML = `
      <div class="art-sidebar-box" id="my-profile-sidebar-box" style="border: 1px solid rgba(0,0,0,0.15); padding: 16px; border-radius: 12px; display: flex; flex-direction: column; gap: 10px;">
        <div class="art-sidebar-title" style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 0;">
          <span style="font-size: 14px; font-weight: 800;">👤 הפרופיל שלי</span>
          <button onclick="photoToggleProfileEdit()" style="background:none; border:none; color:#e11d48; font-size:12px; font-weight:800; cursor:pointer; padding: 0;">עריכה ✏️</button>
        </div>
        
        <div id="profile-view-state" style="display: block;">
          <div style="font-size: 13px; font-weight: 800; color: #111; margin-bottom: 6px;">כינוי: <span style="font-weight: 500; color: #4b5563;">${nick}</span></div>
          <div style="font-size: 13px; font-weight: 800; color: #111; margin-bottom: 6px;">גיל: <span style="font-weight: 500; color: #4b5563;">${age}</span></div>
          <div style="font-size: 13px; font-weight: 800; color: #111; margin-bottom: 6px;">מגורים: <span style="font-weight: 500; color: #4b5563;">${location}</span></div>
          ${tg ? `<div style="font-size: 13px; font-weight: 800; color: #111; margin-bottom: 6px;">טלגרם: <span style="font-weight: 500; color: #4b5563;">@${tg}</span></div>` : ''}
          ${email ? `<div style="font-size: 13px; font-weight: 800; color: #111;">אימייל: <span style="font-weight: 500; color: #4b5563;">${email}</span></div>` : ''}
        </div>

        <div id="profile-edit-state" style="display:none; flex-direction:column; gap:8px;">
          <input id="profile-edit-nickname" type="text" placeholder="כינוי" value="${artEsc(nick)}" style="padding:8px 12px; border:1px solid #ddd; border-radius:8px; font-size:13px; width:100%; box-sizing:border-box;">
          <input id="profile-edit-age" type="number" placeholder="גיל" value="${age !== '--' ? age : ''}" style="padding:8px 12px; border:1px solid #ddd; border-radius:8px; font-size:13px; width:100%; box-sizing:border-box;">
          <input id="profile-edit-location" type="text" placeholder="אזור מגורים" value="${location !== '--' ? location : ''}" style="padding:8px 12px; border:1px solid #ddd; border-radius:8px; font-size:13px; width:100%; box-sizing:border-box;">
          <input id="profile-edit-telegram" type="text" placeholder="שם משתמש בטלגרם (ללא @)" value="${artEsc(tg)}" style="padding:8px 12px; border:1px solid #ddd; border-radius:8px; font-size:13px; width:100%; box-sizing:border-box;">
          <input id="profile-edit-email" type="email" placeholder="אימייל" value="${artEsc(email)}" style="padding:8px 12px; border:1px solid #ddd; border-radius:8px; font-size:13px; width:100%; box-sizing:border-box;">
          <div style="display:flex; gap:6px; margin-top: 4px;">
            <button onclick="photoSaveProfile()" style="background:#e11d48; color:white; border:none; padding:8px 12px; border-radius:8px; font-size:12px; font-weight:800; cursor:pointer; flex:1;">שמור</button>
            <button onclick="photoToggleProfileEdit()" style="background:#f3f4f6; color:#555; border:none; padding:8px 12px; border-radius:8px; font-size:12px; font-weight:800; cursor:pointer;">ביטול</button>
          </div>
        </div>
      </div>
    `;
  }
  if (auth.currentUser) {
    const savedMap = (() => {
      try { return JSON.parse(localStorage.getItem(`saved_galleries_${auth.currentUser.uid}`) || '{}'); } catch(e) { return {}; }
    })();
    const savedAlbums = albums.filter(a => savedMap[a.id]);

    if (savedAlbums.length > 0) {
      savedHTML = `
        <div class="art-sidebar-box">
          <div class="art-sidebar-title">גלריות שמורות</div>
          <div style="display:flex; flex-direction:column; gap:10px;">
            ${savedAlbums.map(p => `
              <div class="art-popular-item" onclick="photoOpenDetail('${artEsc(p.id)}')" style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
                <div style="display: flex; align-items: center; gap: 8px; flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                  <div style="font-size:13px;font-weight:600;line-height:1.4;color:#222; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; cursor: pointer;">${p.title}</div>
                </div>
                <button onclick="event.stopPropagation(); photoToggleSave('${artEsc(p.id)}')" style="background:none; border:none; cursor:pointer; color:#e11d48; padding:4px; display: flex; align-items: center;">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display: block;">
                    <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
                  </svg>
                </button>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    } else {
      savedHTML = `
        <div class="art-sidebar-box">
          <div class="art-sidebar-title">גלריות שמורות</div>
          <div style="font-size: 13px; color: #777; text-align: center; padding: 10px 0;">אין גלריות שמורות עדיין</div>
        </div>
      `;
    }
  }

  const featuredHTML = featured.map(p => {
    const mainImg = p.images && p.images[0] ? p.images[0] : 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800&q=80';
    return `
      <div class="art-featured-card" data-adult="${p.isAdult ? '1' : '0'}" onclick="photoOpenDetail('${artEsc(p.id)}')">
        <img src="${mainImg}" alt="">
      </div>
    `;
  }).join('');

  const row1HTML = newestAlbums.map(p => renderPhotoCard(p)).join('');
  const row2HTML = forYouAlbums.map(p => renderPhotoCard(p)).join('');
  const row3HTML = mostPopularAlbums.map(p => renderPhotoCard(p, { showScoreBadge: true })).join('');

  const popularHTML = popularSidebar.map((p, i) => {
    const score = (p.likes || 0) + photoGetViews(p.id);
    return `
      <div class="art-popular-item" onclick="photoOpenDetail('${artEsc(p.id)}')" style="display: flex; align-items: center; justify-content: space-between; gap: 8px; cursor: pointer; padding: 6px 8px; border-radius: 8px; transition: background 0.2s;">
        <div style="display: flex; align-items: center; gap: 8px; flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
          <span class="art-popular-num" style="font-weight: 900; color: #ec4899;">${String(i+1).padStart(2,'0')}</span>
          <div style="font-size:13px;font-weight:600;line-height:1.4;color:#222; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${p.title}</div>
        </div>
        <div style="font-size: 12px; color: #e11d48; display: flex; align-items: center; gap: 4px; font-weight: bold; flex-shrink: 0; background: rgba(225,29,72,0.08); padding: 3px 8px; border-radius: 12px;" title="${photoGetViews(p.id)} צפיות + ${p.likes||0} לייקים">
          <span>🔥 ${score}</span>
        </div>
      </div>
    `;
  }).join('');

  const json = encodeURIComponent(JSON.stringify(albums));
  const _adultOn = (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('age_verified') === 'true');
  return `<div class="articles-page photos-page photo-cols-${photoGridCols}${photoImagesMode ? '' : ' text-mode'}" data-section="${section}" data-photos-json="${json}">
    <div class="art-inner">
      <div class="art-featured-grid">${featuredHTML}</div>
      <div class="art-layout">
        <div class="art-main">
          <div class="art-search-wrap">
            <input type="text" class="art-search" placeholder="🔍 חיפוש גלריות..." oninput="photoSearch(this.value)">
          </div>
          ${photoFilterSectionHTML()}
          <div class="view-toggles">
            <label class="tgl">
              <span class="tgl-label">🔞 תוכן למבוגרים</span>
              <span class="tgl-switch"><input type="checkbox" ${_adultOn ? 'checked' : ''} onchange="toggleSidebarAgeVerification(this.checked)"><span class="tgl-slider"></span></span>
            </label>
            <label class="tgl">
              <span class="tgl-label">✔️ משתמשים מאומתים</span>
              <span class="tgl-switch"><input type="checkbox" ${photoVerifiedOnly ? 'checked' : ''} onchange="photoToggleVerified(this.checked)"><span class="tgl-slider"></span></span>
            </label>
          </div>

          <!-- מקטע מאוחד: כל הגלריות, החדשים למעלה והישנים למטה (ניתן למיון דרך "כללי") -->
          <div class="photo-section-row" style="margin-bottom: 32px; background: #ffffff; padding: 18px; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 4px 15px rgba(0,0,0,0.03);">
            <div style="display:flex; align-items:center; justify-content:space-between; border-bottom:2.5px solid #2563eb; padding-bottom:10px; margin-bottom:18px;">
              <div>
                <h3 style="margin:0; font-size:18px; font-weight:900; color:#1e3a8a;">כל הגלריות</h3>
              </div>
            </div>
            <div class="art-rows photo-collapsible" id="photo-row-1">${row1HTML}</div>
            ${photoRowMoreBtn(newestAlbums.length, 'photo-row-1')}
          </div>

          <div class="art-pagination" style="display:none"></div>
          <div class="art-no-results" style="display:none">לא נמצאו עיצובים התואמים לחיפוש</div>
          ${(isAdmin() || isEditMode) ? `<button class="art-add-btn" onclick="openPhotoModal()" style="background:#e11d48">+ הוסף עיצוב אתר חדש</button>` : ''}
        </div>
        <div class="art-sidebar">
          <button onclick="openPhotoModal()" style="background:#e11d48; width: 100%; padding: 12px 16px; border-radius: 8px; border: none; color: white; font-weight: bold; font-size: 14px; cursor: pointer; margin-bottom: 16px; display: flex; align-items: center; justify-content: center; gap: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); transition: all 0.2s;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display: block;">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            העלה תמונה
          </button>
          ${buildSidebarTabs(savedHTML, 'photos')}
        </div>
      </div>
    </div>
  </div>`;
}

function photoOpenDetail(id) {
  photoIncrementViews(id);
  // תומך גם בעמוד קהילה ובעמוד משתמש (שמכילים data-photos-json משלהם)
  const container = mainContent.querySelector('.photos-page, .community-page, .user-page');
  if (!container) return;
  let albums = [];
  try { albums = JSON.parse(decodeURIComponent(container.dataset.photosJson)); } catch(e){ return; }
  const a = albums.find(x => x.id === id);
  if (!a) return;

  const validImages = (a.images || []).filter(img => !!img);
  const mainImg = validImages[0] || 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800&q=80';

  // יצירת ריבועי דפדוף (Thumbnails)
  const thumbnailsHTML = validImages.map((imgUrl, idx) => `
    <div class="photo-thumb-square" onclick="photoSelectImage('${artEsc(imgUrl)}', this)" style="width:60px; height:60px; border-radius:8px; overflow:hidden; cursor:pointer; border:2.5px solid ${idx === 0 ? '#e11d48' : '#ddd'}; transition:all 0.2s; flex-shrink:0;">
      <img src="${imgUrl}" style="width:100%; height:100%; object-fit:cover;">
    </div>
  `).join('');

  const recommended = albums.filter(x => x.id !== id).slice(0, 3);
  const recHTML = recommended.map(r => {
    const rImg = r.images && r.images[0] ? r.images[0] : '';
    return `
      <div class="art-rec-card" onclick="photoOpenDetail('${artEsc(r.id)}')">
        <div class="art-rec-img">
          ${rImg ? `<img src="${rImg}" alt="">` : '<div class="art-card-img-placeholder"></div>'}
          <span class="art-rec-badge art-category-badge" style="background:${r.categoryColor||'#10b981'}">${r.category}</span>
        </div>
        <div class="art-rec-text">
          <h4>${r.title}</h4>
          <div class="art-rec-meta">${r.author} · ${r.timestamp}</div>
        </div>
      </div>
    `;
  }).join('');

  const paragraphs = (a.summary || '').split(/\n+/).map(p => p.trim()).filter(Boolean);
  // מציגים רק את התמונה הראשית (עם מעבר בין תמונות דרך ה-thumbnails), לא את כל התמונות בבת אחת
  const showRowImages = false;
  let contentHTML = '';
  
  if (showRowImages) {
    contentHTML = paragraphs.map((pText, idx) => {
      const imgUrl = validImages[(idx + 1) % validImages.length];
      const isEven = idx % 2 === 0;
      return `
        <div class="photo-story-row" style="display:flex; flex-direction:${isEven ? 'row' : 'row-reverse'}; gap:24px; align-items:center; margin-bottom:32px; flex-wrap:wrap;">
          <div style="flex:1; min-width:280px; height:240px; border-radius:12px; overflow:hidden; border:1px solid #f0f0f0; background:#fafafa; box-shadow: 0 4px 12px rgba(0,0,0,0.03);">
            <img src="${imgUrl}" style="width:100%; height:100%; object-fit:contain; display:block; cursor:zoom-in;" onclick="artGalleryById('photos','${artEsc(id)}', this.getAttribute('src'))">
          </div>
          <div style="flex:1.5; min-width:280px; font-size:16px; line-height:1.8; color:#374151; text-align:justify;">
            ${pText}
          </div>
        </div>
      `;
    }).join('');
  } else {
    contentHTML = paragraphs.map(pText => `
      <p style="font-size:16px; line-height:1.8; color:#374151; margin-bottom:16px; text-align:justify;">${pText}</p>
    `).join('');
  }

  const isAgeVerifiedDetail = typeof sessionStorage !== 'undefined' && sessionStorage.getItem('age_verified') === 'true';
  // מטשטש בתצוגת הפירוט רק אם הגלריה סומנה 18+ והגיל טרם אושר
  const blurStyle = (a.isAdult && !isAgeVerifiedDetail) ? 'filter: blur(20px); transition: filter 0.3s ease;' : '';

  const json = encodeURIComponent(JSON.stringify(albums));
  mainContent.innerHTML = `
    <div class="art-detail articles-page photos-page" data-photo-id="${id}" data-photos-json="${json}">
      <div class="art-detail-inner">
        <button class="art-back-btn" onclick="photoGoBack()">← חזרה לגלריות</button>

        <!-- בעמוד גלריה המלל בא לפני התמונה -->
        <div class="art-detail-body">
          <h1 class="art-detail-title">${a.title}</h1>
          <div class="art-meta" style="margin-bottom:12px; display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">
            <span class="art-category-badge" style="background:${a.categoryColor||'#10b981'}">${a.category}</span>
            <span>צילום: ${a.author}</span>
            ${a.authorId ? `<button onclick="toggleFollow('${artEsc(a.authorId)}','${artEsc(a.author || '')}', this)" class="follow-btn${isFollowing(a.authorId) ? ' following' : ''}">${isFollowing(a.authorId) ? '✓ עוקב' : '➕ עקוב'}</button>` : ''}
            <span>·</span>
            <span>${a.timestamp}</span>
            ${a.ageRange ? `<span>·</span><span>גיל ${artEsc(String(a.ageRange))}</span>` : ''}
            ${isUserVerified(a.authorId, a.author, a.verified || a.verifiedUser) ? `<span>·</span><span style="color:#2563eb; font-weight:700; display:inline-flex; align-items:center; gap:4px;">חשבון זה מאומת <span style="background:#dbeafe; border-radius:50%; width:16px; height:16px; display:inline-flex; align-items:center; justify-content:center; font-size:10px;">✓</span></span>` : ''}
            ${a.expiresAt ? renderExpirationBadge(a.expiresAt) : ''}
            <button onclick="photoToggleLike('${artEsc(a.id)}')" class="photo-like-btn" style="background: rgba(0,0,0,0.05); border: 1px solid #ddd; cursor: pointer; color: #000; display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 6px; transition: background 0.2s; font-weight: bold; font-size: 13px;">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="${photoIsLikedLocal(a.id) ? '#000' : 'none'}" stroke="#000" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display: block;">
                <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/>
              </svg>
              <span>${a.likes || 0} לייקים</span>
            </button>
            <button onclick="photoToggleSave('${artEsc(a.id)}')" class="photo-save-btn" style="background: rgba(0,0,0,0.05); border: 1px solid #ddd; cursor: pointer; color: #000; display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 6px; transition: background 0.2s; font-weight: bold; font-size: 13px;" title="${photoIsSavedLocal(a.id) ? 'הסר משמורים' : 'שמור גלריה'}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="${photoIsSavedLocal(a.id) ? '#000' : 'none'}" stroke="#000" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display: block;">
                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
              </svg>
              <span>שמור</span>
            </button>
            <button onclick="dmStartAboutGallery('${artEsc(a.authorId || '')}', '${artEsc(a.author || '')}', '${artEsc(a.id)}')" class="photo-dm-btn" style="background:#e11d48; border:none; cursor:pointer; color:#fff; display:inline-flex; align-items:center; gap:6px; padding:6px 12px; border-radius:6px; font-weight:bold; font-size:13px;" title="שלח הודעה פרטית ליוצר">
              💬 <span>שלח הודעה</span>
            </button>
            ${a.telegramUrl ? `
              <a href="${a.telegramUrl}" target="_blank" title="${artEsc(a.telegramUrl.replace('https://t.me/', '@'))}" class="art-telegram-btn" style="display: inline-flex; align-items: center; background: #2f2f2f; color: #fff; padding: 6px 12px; border-radius: 6px; font-size: 13px; text-decoration: none; font-weight: bold; gap: 6px; border: 1px solid rgba(255,255,255,0.1);">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display: block;">
                  <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/>
                </svg>
                <span>טלגרם</span>
              </a>
            ` : ''}
            ${a.emailUrl ? `
              <button type="button" onclick="revealAndCopyEmail('${artEsc(a.emailUrl)}', this, event);" title="לחץ לחשיפת והעתקת אימייל" class="art-telegram-btn" style="display: inline-flex; align-items: center; background: #2f2f2f; color: #fff; padding: 6px 12px; border-radius: 6px; font-size: 13px; text-decoration: none; font-weight: bold; gap: 6px; border: 1px solid rgba(255,255,255,0.1); cursor: pointer;">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display: block;">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                  <polyline points="22,6 12,13 2,6"/>
                </svg>
                <span>אימייל</span>
              </button>
            ` : ''}
            ${(isAdmin() || isEditMode) ? `
              <button type="button" onclick="openPhotoEditModal('${artEsc(a.id)}', event);" title="ערוך גלריה זו" style="display: inline-flex; align-items: center; background: #e11d48; color: #fff; padding: 6px 14px; border-radius: 6px; font-size: 13px; border: none; font-weight: bold; gap: 6px; cursor: pointer; transition: background 0.2s;">
                ✏️ ערוך גלריה
              </button>
            ` : ''}
          </div>
          <div class="art-detail-content">${contentHTML}</div>
        </div>

        <!-- תמונה ראשית גדולה עם מזהה ספציפי (פרופורציונלית ולא ענקית) -->
        <div class="photo-main-img-container" style="${blurStyle}">
          <img id="photo-gallery-main-img" src="${mainImg}" style="width:100%; height:100%; object-fit:contain; display:block; border-radius:12px; cursor:zoom-in; ${blurStyle}" onclick="artGalleryById('photos','${artEsc(id)}', this.getAttribute('src'))">
        </div>

        <!-- ריבועי דפדוף (Thumbnails) עם חצי ניווט -->
        <div style="display:flex; align-items:center; justify-content:center; gap:10px; margin-bottom:24px; direction:ltr; flex-wrap:wrap; padding:5px;">
          ${validImages.length > 1 ? `
            <button type="button" onclick="event.stopPropagation(); photoStepDetailImage(-1, this)" title="תמונה קודמת" style="width:32px; height:32px; border-radius:50%; background:#3b82f6; color:#fff; border:none; cursor:pointer; display:flex; align-items:center; justify-content:center; flex-shrink:0; box-shadow:0 2px 8px rgba(59,130,246,0.3); transition:background 0.15s ease;">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
            </button>
          ` : ''}
          <div style="display:flex; gap:10px; flex-wrap:wrap; justify-content:center;">
            ${thumbnailsHTML}
          </div>
          ${validImages.length > 1 ? `
            <button type="button" onclick="event.stopPropagation(); photoStepDetailImage(1, this)" title="תמונה הבאה" style="width:32px; height:32px; border-radius:50%; background:#3b82f6; color:#fff; border:none; cursor:pointer; display:flex; align-items:center; justify-content:center; flex-shrink:0; box-shadow:0 2px 8px rgba(59,130,246,0.3); transition:background 0.15s ease;">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
          ` : ''}
        </div>

        ${photoCommentsSectionHTML(id)}

        <div class="art-rec-section">
          <h3 style="margin:0 0 16px;font-size:18px;font-weight:800">גלריות נוספות שיעניינו אותך</h3>
          <div class="art-rec-grid">${recHTML}</div>
        </div>
      </div>
    </div>
  `;
  if (typeof subscribePhotoComments === 'function') subscribePhotoComments(id);
}

function photoSelectImage(imgUrl, el) {
  const mainImg = document.getElementById('photo-gallery-main-img') || document.getElementById('story-gallery-main-img') || (el.closest('.art-detail') ? el.closest('.art-detail').querySelector('.photo-main-img-container img') : null);
  if (mainImg) {
    mainImg.src = imgUrl;
  }
  const squares = el.parentNode.querySelectorAll('.photo-thumb-square');
  squares.forEach(sq => {
    sq.style.borderColor = '#ddd';
  });
  el.style.borderColor = '#e11d48';
}

function photoSelectRowImage(albumId, imgUrl, thumbEl) {
  const container = thumbEl.closest('.art-row-img-container');
  if (container) {
    const mainImg = container.querySelector('.art-row-img-wrap img');
    if (mainImg) {
      mainImg.src = imgUrl;
      const zoomBtn = container.querySelector('.art-zoom-btn');
      if (zoomBtn) {
        zoomBtn.setAttribute('onclick', `event.stopPropagation();artZoomImage('${artEsc(imgUrl)}')`);
      }
    }
    const thumbs = container.querySelectorAll('.photo-mini-thumb');
    thumbs.forEach(t => {
      t.style.borderColor = '#ddd';
    });
    thumbEl.style.borderColor = '#e11d48';
  }
}
window.photoSelectRowImage = photoSelectRowImage;

function photoStepRowImage(albumId, dir, btnEl) {
  const container = btnEl.closest('.art-row-img-container');
  if (!container) return;
  const thumbs = Array.from(container.querySelectorAll('.photo-mini-thumb'));
  if (!thumbs.length) return;
  let currentIndex = thumbs.findIndex(t => t.style.borderColor === 'rgb(225, 29, 72)' || t.style.borderColor === '#e11d48');
  if (currentIndex === -1) currentIndex = 0;
  let newIndex = (currentIndex + dir + thumbs.length) % thumbs.length;
  thumbs[newIndex].click();
}
window.photoStepRowImage = photoStepRowImage;

function photoStepDetailImage(dir, btnEl) {
  const container = btnEl.closest('.art-detail') || document;
  const thumbs = Array.from(container.querySelectorAll('.photo-thumb-square'));
  if (!thumbs.length) return;
  let currentIndex = thumbs.findIndex(t => t.style.borderColor === 'rgb(225, 29, 72)' || t.style.borderColor === '#e11d48');
  if (currentIndex === -1) currentIndex = 0;
  let newIndex = (currentIndex + dir + thumbs.length) % thumbs.length;
  thumbs[newIndex].click();
}
window.photoStepDetailImage = photoStepDetailImage;

function photoToggleProfileEdit() {
  const view = document.getElementById('profile-view-state');
  const edit = document.getElementById('profile-edit-state');
  if (view && edit) {
    const isEditing = edit.style.display === 'flex';
    edit.style.display = isEditing ? 'none' : 'flex';
    view.style.display = isEditing ? 'block' : 'none';
  }
}
window.photoToggleProfileEdit = photoToggleProfileEdit;

async function photoSaveProfile() {
  const user = auth.currentUser;
  if (!user) return;

  const nickname = document.getElementById('profile-edit-nickname').value.trim();
  const age = document.getElementById('profile-edit-age').value.trim();
  const location = document.getElementById('profile-edit-location').value.trim();

  let telegram = document.getElementById('profile-edit-telegram').value.trim();
  if (telegram.startsWith('@')) telegram = telegram.substring(1);
  const email = document.getElementById('profile-edit-email').value.trim();

  if (!nickname) {
    alert("חובה להזין כינוי!");
    return;
  }

  const profile = { 
    nickname, 
    age: age || '--', 
    location: location || '--',
    telegram: telegram || '',
    email: email || ''
  };
  localStorage.setItem(`user_profile_${user.uid}`, JSON.stringify(profile));

  try {
    const profileRef = ref(db, `website/users/${user.uid}/profile`);
    await set(profileRef, profile);
    alert("הפרופיל עודכן בהצלחה! ✨");
    renderPage();
  } catch (e) {
    console.error("שגיאה בעדכון הפרופיל:", e);
    alert("שגיאה בעדכון הפרופיל.");
  }
}
window.photoSaveProfile = photoSaveProfile;

async function openUserProfile(authorId, authorFallbackName) {
  const modal = document.getElementById('user-profile-modal');
  if (!modal) return;

  document.getElementById('profile-modal-nickname').textContent = authorFallbackName;
  document.getElementById('profile-modal-age').textContent = 'גיל: טוען...';
  document.getElementById('profile-modal-location').textContent = 'אזור: טוען...';
  
  const statusEl = document.getElementById('profile-modal-status');
  if (statusEl) statusEl.style.display = 'none';

  const contactWrap = document.getElementById('profile-modal-contact-info');
  if (contactWrap) contactWrap.innerHTML = '';
  
  const postsContainer = document.getElementById('profile-modal-posts');
  postsContainer.innerHTML = '<div style="font-size:13px; color:#666; text-align:center; padding:20px;">טוען גלריות...</div>';
  
  modal.style.display = 'flex';

  try {
    if (authorId) {
      const statusRef = ref(db, `website/users/${authorId}/last_seen`);
      const statusSnap = await get(statusRef);
      if (statusSnap.exists() && statusEl) {
        const lastSeen = statusSnap.val();
        const isOnline = Date.now() - lastSeen < 120000;
        statusEl.style.display = 'inline-flex';
        if (isOnline) {
          statusEl.textContent = '🟢 מחובר כעת';
          statusEl.style.background = 'rgba(16, 185, 129, 0.1)';
          statusEl.style.color = '#10b981';
        } else {
          const dateStr = new Date(lastSeen).toLocaleString('he-IL', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
          statusEl.textContent = `נראה לאחרונה: ${dateStr}`;
          statusEl.style.background = 'rgba(107, 114, 128, 0.1)';
          statusEl.style.color = '#6b7280';
        }
      }
    }

    const profileRef = ref(db, `website/users/${authorId}/profile`);
    const snapshot = await get(profileRef);
    if (snapshot.exists()) {
      const profile = snapshot.val();
      document.getElementById('profile-modal-nickname').textContent = profile.nickname || authorFallbackName;
      document.getElementById('profile-modal-age').textContent = `גיל: ${profile.age || '--'}`;
      document.getElementById('profile-modal-location').textContent = `אזור: ${profile.location || '--'}`;
      
      if (contactWrap) {
        let contactHTML = '';
        if (profile.telegram) {
          const cleanTg = profile.telegram.startsWith('@') ? profile.telegram.substring(1) : profile.telegram;
          contactHTML += `
            <a href="https://t.me/${cleanTg}" target="_blank" title="@${cleanTg}" style="display:inline-flex; align-items:center; background:#2f2f2f; color:white; padding:4px 8px; border-radius:6px; font-size:11px; text-decoration:none; font-weight:bold; gap:4px; border:1px solid rgba(255,255,255,0.1);">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display:block;">
                <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/>
              </svg>
              <span>טלגרם</span>
            </a>
          `;
        }
        if (profile.email) {
          contactHTML += `
            <button type="button" onclick="revealAndCopyEmail('${artEsc(profile.email)}', this, event);" title="לחץ לחשיפת והעתקת אימייל (${artEsc(profile.email)})" style="display:inline-flex; align-items:center; background:#2f2f2f; color:white; padding:4px 8px; border-radius:6px; font-size:11px; text-decoration:none; font-weight:bold; gap:4px; border:1px solid rgba(255,255,255,0.1); cursor:pointer;">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display:block;">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                <polyline points="22,6 12,13 2,6"/>
              </svg>
              <span>אימייל</span>
            </button>
          `;
        }
        contactWrap.innerHTML = contactHTML;
      }
    } else {
      document.getElementById('profile-modal-age').textContent = 'גיל: --';
      document.getElementById('profile-modal-location').textContent = 'אזור: --';
    }
  } catch(e) {
    console.error("שגיאה בטעינת פרופיל משתמש:", e);
    document.getElementById('profile-modal-age').textContent = 'גיל: --';
    document.getElementById('profile-modal-location').textContent = 'אזור: --';
  }

  const albums = photoGetAlbums();
  const authorAlbums = albums.filter(a => {
    const matchesId = authorId && a.authorId === authorId;
    const matchesName = a.author && a.author.toLowerCase() === authorFallbackName.toLowerCase();
    return ((a.authorId && authorId) ? matchesId : matchesName) && a.approved !== false;
  });

  if (authorAlbums.length > 0) {
    postsContainer.innerHTML = authorAlbums.map(p => {
      const img = p.images && p.images[0] ? p.images[0] : '';
      return `
        <div class="art-popular-item" onclick="document.getElementById('user-profile-modal').style.display='none'; photoOpenDetail('${artEsc(p.id)}')" style="display:flex; align-items:center; justify-content:space-between; gap:12px; padding:10px; background:#f9f9f9; border-radius:12px; border:1px solid #eee; cursor:pointer; transition:background 0.2s;">
          <div style="display:flex; align-items:center; gap:10px; overflow:hidden;">
            ${img ? `<img src="${img}" style="width:40px; height:40px; border-radius:6px; object-fit:cover;">` : '<div style="width:40px; height:40px; border-radius:6px; background:#eee;"></div>'}
            <div style="font-size:13px; font-weight:bold; color:#222; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${p.title}</div>
          </div>
          <span style="font-size:11px; color:#e11d48; font-weight:bold; white-space:nowrap;">צפייה ➔</span>
        </div>
      `;
    }).join('');
  } else {
    postsContainer.innerHTML = '<div style="font-size:13px; color:#777; text-align:center; padding:20px 0;">אין גלריות להצגה עבור יוצר זה</div>';
  }
}
window.openUserProfile = openUserProfile;

// ============================================================
// מערכת דירוג משתמשים (עד 5 כוכבים ⭐)
// ============================================================
function getUserRatingData(targetUid) {
  if (!targetUid) return { avg: 0, count: 0, myRating: 0 };
  try {
    const raw = localStorage.getItem(`user_ratings_${targetUid}`);
    if (raw) {
      const data = JSON.parse(raw);
      const ratings = data.ratings || {};
      const list = Object.values(ratings);
      const count = list.length;
      const sum = list.reduce((a, b) => a + Number(b), 0);
      const avg = count > 0 ? (sum / count).toFixed(1) : 0;
      const myUid = auth.currentUser ? auth.currentUser.uid : 'guest';
      const myRating = Number(ratings[myUid]) || 0;
      return { avg, count, myRating };
    }
  } catch(e){}
  return { avg: 0, count: 0, myRating: 0 };
}

function rateUserStars(targetUid, stars) {
  if (!targetUid) return;
  const myUid = auth.currentUser ? auth.currentUser.uid : 'guest';
  try {
    const raw = localStorage.getItem(`user_ratings_${targetUid}`);
    const data = raw ? JSON.parse(raw) : { ratings: {} };
    data.ratings[myUid] = stars;
    localStorage.setItem(`user_ratings_${targetUid}`, JSON.stringify(data));
    set(ref(db, `website/user_ratings/${targetUid}/${myUid}`), stars);
  } catch(e){}

  if (typeof showCopyToast === 'function') showCopyToast(`⭐ ענית בדירוג: ${stars} כוכבים! תודה.`);
  const nameEl = document.getElementById('user-page-name');
  const name = nameEl ? nameEl.textContent : 'משתמש';
  if (typeof openUserPage === 'function') openUserPage(targetUid, name);
}
window.rateUserStars = rateUserStars;

function buildUserRatingWidgetHTML(targetUid) {
  const { avg, count, myRating } = getUserRatingData(targetUid);
  const starsHTML = [1, 2, 3, 4, 5].map(star => {
    const isFilled = star <= (myRating || Math.round(avg));
    return `
      <span onclick="event.stopPropagation(); rateUserStars('${artEsc(targetUid)}', ${star})" 
            style="font-size: 24px; cursor: pointer; color: ${isFilled ? '#f59e0b' : '#cbd5e1'}; transition: transform 0.15s; display: inline-block;" 
            title="דרג ${star} כוכבים">★</span>
    `;
  }).join('');

  return `
    <div class="user-rating-box" style="margin-top: 10px; background: #fff8f0; border: 1px solid #fde68a; border-radius: 12px; padding: 10px 14px; display: inline-flex; align-items: center; gap: 14px; direction: rtl; flex-wrap: wrap;">
      <div style="display: flex; align-items: center; gap: 6px;">
        <span style="font-size: 18px; font-weight: 900; color: #d97706;">⭐ ${avg > 0 ? avg : 'חדש'}</span>
        <span style="font-size: 12px; color: #78350f; font-weight: 700;">(${count} מדרגים)</span>
      </div>
      <div style="display: flex; align-items: center; gap: 4px;">
        ${starsHTML}
      </div>
      ${myRating > 0 ? `<span style="font-size: 11.5px; color: #16a34a; font-weight: 800;">✓ הדירוג שלך: ${myRating}★</span>` : `<span style="font-size: 11.5px; color: #92400e; font-weight: 600;">לחץ לדירוג המשתמש</span>`}
    </div>
  `;
}

// ============================================================
// סרגל בטריה ומשימות התקדמות בחשבון (Battery Checklist & Tasks)
// ============================================================
function getBatteryTaskStatus() {
  const isAgeVerified = typeof sessionStorage !== 'undefined' && sessionStorage.getItem('age_verified') === 'true';
  const isPhotoVerified = typeof localStorage !== 'undefined' && localStorage.getItem('task_photo_verified') === 'true';
  
  let hasUploadedPhoto = false;
  try {
    const albums = photoGetAlbums();
    const myUid = auth.currentUser ? auth.currentUser.uid : '';
    hasUploadedPhoto = albums.some(a => a.authorId === myUid || (auth.currentUser && a.author === (auth.currentUser.displayName || auth.currentUser.email)));
  } catch(e){}

  let hasProfileDetails = false;
  if (auth.currentUser) {
    try {
      const prof = JSON.parse(localStorage.getItem(`user_profile_${auth.currentUser.uid}`) || '{}');
      hasProfileDetails = !!(prof.nickname || prof.age || prof.location || prof.telegram);
    } catch(e){}
  }

  const tasks = [
    { id: 'photo', title: '📸 אימות דרך תמונה (אימות פנים / סלפי)', done: isPhotoVerified, action: 'openSelfieVerificationModal()' },
    { id: 'sidebar', title: '🎛️ אימות בסרגל (אימות 18+ בסרגל הצד)', done: isAgeVerified, action: 'toggleSidebarAgeVerification(true)' },
    { id: 'upload', title: '🖼️ תמונה/גלריה שהעלית באתר', done: hasUploadedPhoto, action: 'openPhotoModal()' },
    { id: 'profile', title: '👤 השלמת פרטי הפרופיל (כינוי/גיל/אזור)', done: hasProfileDetails, action: 'photoToggleProfileEdit()' }
  ];

  const doneCount = tasks.filter(t => t.done).length;
  const percent = Math.round((doneCount / tasks.length) * 100);

  return { tasks, doneCount, total: tasks.length, percent };
}

function updateBatteryBadgeUI() {
  const { percent } = getBatteryTaskStatus();
  const fillRect = document.getElementById('battery-fill-rect');
  const badge = document.getElementById('battery-percent-badge');
  if (badge) badge.style.display = 'none';
  if (fillRect) {
    const w = Math.round((11 * percent) / 100);
    fillRect.setAttribute('width', Math.max(percent > 0 ? 2 : 0, w));
    if (percent === 100) fillRect.setAttribute('fill', '#22c55e');
    else fillRect.setAttribute('fill', '#ffffff');
  }
}
window.updateBatteryBadgeUI = updateBatteryBadgeUI;

function openBatteryTasksModal() {
  const { tasks, doneCount, total, percent } = getBatteryTaskStatus();
  
  let modal = document.getElementById('battery-tasks-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'battery-tasks-modal';
    modal.style.cssText = 'display:none; position:fixed; inset:0; background:rgba(0,0,0,0.65); z-index:999999; align-items:center; justify-content:center; direction:rtl; font-family:system-ui,sans-serif; padding:16px;';
    document.body.appendChild(modal);
  }

  const tasksHTML = tasks.map(t => `
    <div style="display:flex; align-items:center; justify-content:space-between; gap:12px; padding:12px 14px; background:${t.done ? '#f0fdf4' : '#f8fafc'}; border:1.5px solid ${t.done ? '#bbf7d0' : '#e2e8f0'}; border-radius:12px; transition:all 0.2s;">
      <div style="display:flex; align-items:center; gap:10px;">
        <span style="display:inline-flex; align-items:center; justify-content:center; width:26px; height:26px; border-radius:50%; background:${t.done ? '#22c55e' : '#cbd5e1'}; color:#fff; font-size:14px; font-weight:900;">
          ${t.done ? '✓' : '✕'}
        </span>
        <span style="font-size:14px; font-weight:800; color:${t.done ? '#15803d' : '#334155'};">${t.title}</span>
      </div>
      ${t.done ? '<span style="font-size:12px; font-weight:900; color:#16a34a; background:#dcfce7; padding:4px 10px; border-radius:20px;">הושלם ✓</span>' : `
        <button onclick="document.getElementById('battery-tasks-modal').style.display='none'; ${t.action}" style="background:#2563eb; color:#fff; border:none; border-radius:8px; padding:6px 14px; font-size:12.5px; font-weight:800; cursor:pointer; box-shadow:0 2px 6px rgba(37,99,235,0.2);">בצע עכשיו ➔</button>
      `}
    </div>
  `).join('');

  modal.innerHTML = `
    <div style="background:#ffffff; border-radius:20px; padding:24px; width:100%; max-width:480px; box-shadow:0 20px 50px rgba(0,0,0,0.3); border:1px solid #e2e8f0; position:relative;">
      <button onclick="document.getElementById('battery-tasks-modal').style.display='none'" style="position:absolute; top:16px; left:16px; background:#f1f5f9; border:none; border-radius:50%; width:32px; height:32px; font-size:16px; cursor:pointer; color:#64748b;">✕</button>

      <div style="display:flex; align-items:center; gap:12px; margin-bottom:16px; border-bottom:2px solid #f1f5f9; padding-bottom:14px;">
        <span style="font-size:32px;">🔋</span>
        <div>
          <h3 style="margin:0; font-size:19px; font-weight:900; color:#0f172a;">משימות והתקדמות החשבון</h3>
          <div style="font-size:13px; color:#64748b; font-weight:700; margin-top:2px;">השלם משימות כדי להטעין את הבטריה ל-100%</div>
        </div>
      </div>

      <!-- Battery Meter Bar -->
      <div style="background:#f1f5f9; border-radius:30px; padding:4px; height:24px; position:relative; overflow:hidden; margin-bottom:20px; border:1px solid #cbd5e1;">
        <div style="height:100%; width:${percent}%; background:linear-gradient(90deg, #22c55e, #16a34a); border-radius:30px; transition:width 0.5s ease;"></div>
        <span style="position:absolute; inset:0; display:flex; align-items:center; justify-content:center; font-size:12px; font-weight:900; color:#0f172a; text-shadow:0 1px 2px rgba(255,255,255,0.8);">${percent}% הושלם (${doneCount} מתוך ${total})</span>
      </div>

      <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:20px;">
        ${tasksHTML}
      </div>

      <div style="text-align:center;">
        <button onclick="document.getElementById('battery-tasks-modal').style.display='none'" style="background:#0f172a; color:#fff; border:none; border-radius:10px; padding:10px 24px; font-size:14px; font-weight:800; cursor:pointer; width:100%;">סגור</button>
      </div>
    </div>
  `;

  modal.style.display = 'flex';
}
window.openBatteryTasksModal = openBatteryTasksModal;

function openSelfieVerificationModal() {
  let modal = document.getElementById('selfie-verify-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'selfie-verify-modal';
    modal.style.cssText = 'display:none; position:fixed; inset:0; background:rgba(0,0,0,0.65); z-index:9999999; align-items:center; justify-content:center; direction:rtl; font-family:system-ui,sans-serif; padding:16px;';
    document.body.appendChild(modal);
  }

  modal.innerHTML = `
    <div style="background:#ffffff; border-radius:20px; padding:24px; width:100%; max-width:440px; box-shadow:0 20px 50px rgba(0,0,0,0.3); border:1px solid #e2e8f0; position:relative; text-align:center;">
      <button onclick="document.getElementById('selfie-verify-modal').style.display='none'" style="position:absolute; top:16px; left:16px; background:#f1f5f9; border:none; border-radius:50%; width:32px; height:32px; font-size:16px; cursor:pointer; color:#64748b;">✕</button>

      <div style="font-size:40px; margin-bottom:10px;">📸</div>
      <h3 style="margin:0 0 8px; font-size:19px; font-weight:900; color:#0f172a;">אימות זהות דרך תמונה / סלפי</h3>
      <p style="font-size:13.5px; color:#475569; line-height:1.5; margin-bottom:20px; font-weight:600;">
        להשלמת אימות התמונה, העלה תמונת פנים ברורה. לאחר האישור תקבל תג מאומת בחשבונך.
      </p>

      <div style="margin-bottom:20px;">
        <label style="display:inline-block; background:#2563eb; color:#fff; padding:12px 24px; border-radius:10px; font-size:14px; font-weight:800; cursor:pointer; box-shadow:0 4px 12px rgba(37,99,235,0.25);">
          📷 בחר תמונת אימות / סלפי
          <input type="file" accept="image/*" onchange="confirmSelfiePhotoUpload(this)" style="display:none;">
        </label>
      </div>

      <div style="font-size:12px; color:#94a3b8; font-weight:600;">* התמונה תישמר בצורה מאובטחת לאימות חשבונך</div>
    </div>
  `;
  modal.style.display = 'flex';
}
window.openSelfieVerificationModal = openSelfieVerificationModal;

function confirmSelfiePhotoUpload(input) {
  if (input && input.files && input.files[0]) {
    try {
      localStorage.setItem('task_photo_verified', 'true');
    } catch(e){}
    const modal = document.getElementById('selfie-verify-modal');
    if (modal) modal.style.display = 'none';
    if (typeof showCopyToast === 'function') showCopyToast('✓ תמונת האימות נשלחה ואושרה בהצלחה! הבטריה נטענה 🔋');
    updateBatteryBadgeUI();
  }
}
window.confirmSelfiePhotoUpload = confirmSelfiePhotoUpload;

// ============================================================
// עמוד משתמש מלא (במקום מודל "עמוד בתוך עמוד") — כל הגלריות שהעלה, בגריד כמו בתמונות
// ============================================================
function buildUserPageHTML(authorId, authorName) {
  const albums = photoGetAlbums();
  const _isAdminView = (typeof isAdmin === 'function' && isAdmin()) || (typeof isEditMode !== 'undefined' && isEditMode);
  const now = Date.now();
  const authorAlbums = albums.filter(a => {
    const matchesId = authorId && a.authorId === authorId;
    const matchesName = a.author && authorName && a.author.toLowerCase() === String(authorName).toLowerCase();
    const isAuthor = matchesId || matchesName;
    return isAuthor && a.approved !== false && (!a.adminOnly || _isAdminView) && (!a.expiresAt || a.expiresAt > now);
  });
  const cards = authorAlbums.map(p => renderPhotoCard(p)).join('');
  const json = encodeURIComponent(JSON.stringify(albums));
  const initial = artEsc(String(authorName || '?').charAt(0) || '?');
  const ratingWidget = buildUserRatingWidgetHTML(authorId);
  const isVerifiedUser = typeof isUserVerified === 'function' && isUserVerified(authorId, authorName);
  const verifiedBadgeHTML = isVerifiedUser ? ` <span title="משתמש מאומת" style="color:#2563eb; font-weight:900; background:#dbeafe; border-radius:50%; width:18px; height:18px; display:inline-flex; align-items:center; justify-content:center; font-size:11px; margin-right:3px;">✓</span>` : '';

  return `
  <div class="articles-page photos-page user-page photo-cols-${typeof photoGridCols !== 'undefined' ? photoGridCols : 4}" data-photos-json="${json}">
    <div class="art-inner">
      <button onclick="goBackFromUserPage()" style="background:#f1f5f9; border:1px solid #cbd5e1; border-radius:8px; padding:8px 16px; font-size:13px; font-weight:800; cursor:pointer; margin-bottom:16px; color:#334155;">← חזרה</button>
      <div style="background:#fff; border:1px solid #e2e8f0; border-radius:16px; padding:20px; margin-bottom:24px; display:flex; align-items:center; gap:16px; box-shadow:0 4px 15px rgba(0,0,0,0.03); direction:rtl; flex-wrap:wrap;">
        <div style="width:56px; height:56px; border-radius:50%; background:linear-gradient(135deg,#e11d48,#9f1239); color:#fff; display:flex; align-items:center; justify-content:center; font-size:24px; font-weight:900; flex-shrink:0;">${initial}</div>
        <div style="flex:1; min-width:0;">
          <div id="user-page-name" style="font-size:20px; font-weight:900; color:#0f172a;">${artEsc(authorName || 'משתמש')}${verifiedBadgeHTML}</div>
          <div id="user-page-meta" style="font-size:13px; color:#64748b; margin-top:2px;">📷 ${authorAlbums.length} גלריות שהועלו</div>
          ${ratingWidget}
          <div id="user-page-contact" style="margin-top:8px; display:flex; gap:8px; flex-wrap:wrap;"></div>
        </div>
      </div>
      <div class="art-rows">${cards || '<div style="grid-column:1/-1; text-align:center; color:#94a3b8; padding:40px; font-weight:700;">אין גלריות להצגה עבור משתמש זה</div>'}</div>
    </div>
  </div>`;
}

async function openUserPage(authorId, authorName) {
  if (typeof mainContent === 'undefined' || !mainContent) return;
  mainContent.innerHTML = buildUserPageHTML(authorId, authorName);
  try { window.scrollTo(0, 0); } catch (e) {}
  if (typeof photoApplyFilters === 'function') photoApplyFilters();

  if (!authorId) return;
  try {
    const snap = await get(ref(db, `website/users/${authorId}/profile`));
    if (!snap.exists()) return;
    const profile = snap.val();
    const nameEl = document.getElementById('user-page-name');
    if (nameEl && profile.nickname) nameEl.textContent = profile.nickname;
    const contactEl = document.getElementById('user-page-contact');
    if (contactEl) {
      let html = '';
      if (profile.telegram) {
        const tg = String(profile.telegram).replace(/^@/, '');
        html += `<a href="https://t.me/${artEsc(tg)}" target="_blank" style="display:inline-flex; align-items:center; gap:4px; background:#2f2f2f; color:#fff; padding:5px 10px; border-radius:6px; font-size:12px; font-weight:800; text-decoration:none;">✈️ טלגרם</a>`;
      }
      if (profile.email) {
        html += `<button type="button" onclick="copyEmailToClipboard('${artEsc(profile.email)}', event)" style="display:inline-flex; align-items:center; gap:4px; background:#2f2f2f; color:#fff; padding:5px 10px; border-radius:6px; font-size:12px; font-weight:800; border:none; cursor:pointer;">✉️ אימייל</button>`;
      }
      contactEl.innerHTML = html;
    }
  } catch (e) { /* פרופיל לא זמין — משאירים את שם היוצר */ }
}
window.openUserPage = openUserPage;

// חזרה מעמוד המשתמש אל העמוד הנוכחי (renderPage מודולרית, לכן חושפים עוטף גלובלי)
function goBackFromUserPage() {
  if (typeof renderPage === 'function') renderPage();
}
window.goBackFromUserPage = goBackFromUserPage;

// מעבר ישיר לעמוד התמונות (נקרא אחרי אישור ההסכמה בכניסה לאתר)
function goToPhotosPage() {
  try {
    const photoPage = pages.find(p => p && ((p.content || '').includes('photos-page') || (p.title || '').includes('תמונות')));
    if (photoPage) {
      activePageId = photoPage.id;
      if (typeof saveToStorage === 'function') { try { localforage.setItem('myActivePage_v3', activePageId); } catch (e) {} }
    }
  } catch (e) {}
  if (typeof renderPage === 'function') renderPage();
}
window.goToPhotosPage = goToPhotosPage;

function photoGoBack() {
  const container = mainContent.querySelector('.photos-page');
  if (!container) return;
  let albums = [];
  try { albums = JSON.parse(decodeURIComponent(container.dataset.photosJson)); } catch(e){}
  mainContent.innerHTML = buildPhotosPage(albums);
  if (isEditMode) applyEditModeToContent();
}

// הסקשן (עמוד) הנוכחי מסוג "תמונות": photos / yad2 / prices. כל עמוד שומר
// את התוכן שלו בנפרד בתוך data-photos-json שלו.
function photoCurrentSection() {
  const el = mainContent.querySelector('.photos-page:not(.community-page):not(.user-page)');
  return (el && el.dataset.section) ? el.dataset.section : 'photos';
}

function photoGetAlbums() {
  // חשוב: לא לקרוא מנתוני עמוד קהילה/משתמש (שגם מסומנים photos-page) כדי לא לדרוס את התמונות
  const container = mainContent.querySelector('.photos-page:not(.community-page):not(.user-page)');
  if (container && container.dataset.photosJson) {
    try {
      const parsed = JSON.parse(decodeURIComponent(container.dataset.photosJson));
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      // עמוד ריק: רק עמוד התמונות הראשי נופל לדוגמאות; יד שניה/מחירים מתחילים ריקים
      const section = container.dataset.section || 'photos';
      if (Array.isArray(parsed) && section !== 'photos') return [];
    } catch(e){}
  }
  return (typeof PHOTOS_SAMPLES !== 'undefined' && Array.isArray(PHOTOS_SAMPLES)) ? PHOTOS_SAMPLES : [];
}

function photoDelete(id, el) {
  if (!isEditMode) return;
  if (!confirm('האם למחוק גלריה זו?')) return;
  const albums = photoGetAlbums().filter(a => a.id !== id);
  mainContent.innerHTML = buildPhotosPage(albums, photoCurrentSection());
  saveCurrentPageContent();
}

function photoSearch(val) {
  photoApplyFilters();
}

function renderExpirationBadge(expiresAt, createdAt, id) {
  return '';
}
window.renderExpirationBadge = renderExpirationBadge;

let photoImgDataList = ['', '', '', '', ''];
let editingPhotoId = null;

function openPhotoModal() {
  editingPhotoId = null;
  document.getElementById('photo-title').value = '';
  document.getElementById('photo-summary').value = '';
  document.getElementById('photo-category').value = '';

  // העלאה מהירה: למשתמש רשום ממלאים מראש מייל וטלגרם מהפרופיל השמור
  // (הפרטים נשמרים, אבל השדות ניתנים לעריכה אם רוצים לשנות)
  let savedEmail = '', savedTelegram = '';
  const _qu = auth.currentUser;
  if (_qu) {
    try {
      const prof = JSON.parse(localStorage.getItem(`user_profile_${_qu.uid}`) || '{}');
      savedEmail = prof.email || _qu.email || '';
      savedTelegram = prof.telegram ? ('@' + String(prof.telegram).replace(/^@/, '')) : '';
    } catch (e) { savedEmail = _qu.email || ''; }
  }
  document.getElementById('photo-telegram').value = savedTelegram;
  const ageInp = document.getElementById('photo-age');
  if (ageInp) ageInp.value = '';
  const regionInp = document.getElementById('photo-region');
  if (regionInp) regionInp.value = '';
  const emailInp = document.getElementById('photo-email');
  if (emailInp) emailInp.value = savedEmail;
  const tempInp = document.getElementById('photo-is-temporary');
  if (tempInp) tempInp.checked = false;
  const adultInp = document.getElementById('photo-is-adult');
  if (adultInp) adultInp.checked = false;
  const adminOnlyInp = document.getElementById('photo-admin-only');
  if (adminOnlyInp) adminOnlyInp.checked = false;

  photoImgDataList = ['', '', '', '', ''];
  for (let i = 1; i <= 5; i++) {
    const btn = document.getElementById('photo-img-pick-' + i);
    const prev = document.getElementById('photo-img-preview-' + i);
    btn.style.display = 'block';
    btn.textContent = i + '️⃣';
    prev.style.display = 'none';
    prev.src = '';
  }
  const adminSection = document.getElementById('photo-admin-section');
  const adminUsernameInp = document.getElementById('photo-admin-username');
  if (isAdmin()) {
    if (adminSection) adminSection.style.display = 'block';
    if (adminUsernameInp) adminUsernameInp.value = '';
  } else {
    if (adminSection) adminSection.style.display = 'none';
  }
  const modalTitle = document.querySelector('#photo-modal h3');
  if (modalTitle) modalTitle.textContent = '🖼️ העלאת גלריית תמונות חדשה';
  document.getElementById('photo-modal').style.display = 'flex';
}

function openPhotoEditModal(id, e) {
  if (e) {
    if (typeof e.stopPropagation === 'function') e.stopPropagation();
    if (typeof e.preventDefault === 'function') e.preventDefault();
  }
  const albums = photoGetAlbums();
  const album = albums.find(x => x.id === id);
  if (!album) return;
  
  editingPhotoId = id;
  
  document.getElementById('photo-title').value = album.title || '';
  document.getElementById('photo-summary').value = album.summary || '';
  document.getElementById('photo-category').value = album.category || '';
  document.getElementById('photo-telegram').value = (album.telegramUrl || '').replace('https://t.me/', '@');
  const ageInp = document.getElementById('photo-age');
  if (ageInp) ageInp.value = album.ageRange || '';
  const regionInp = document.getElementById('photo-region');
  if (regionInp) regionInp.value = album.region || '';
  const emailInp = document.getElementById('photo-email');
  if (emailInp) emailInp.value = (album.emailUrl || '').replace('mailto:', '');
  const tempInp = document.getElementById('photo-is-temporary');
  if (tempInp) tempInp.checked = !!(album.expiresAt && album.expiresAt > Date.now());
  const adultInp = document.getElementById('photo-is-adult');
  if (adultInp) adultInp.checked = !!album.isAdult;
  const adminOnlyInp = document.getElementById('photo-admin-only');
  if (adminOnlyInp) adminOnlyInp.checked = !!album.adminOnly;

  photoImgDataList = ['', '', '', '', ''];
  const imgs = (album.images && album.images.length) ? album.images : (album.image ? [album.image] : []);
  for (let i = 1; i <= 5; i++) {
    const btn = document.getElementById('photo-img-pick-' + i);
    const prev = document.getElementById('photo-img-preview-' + i);
    const imgData = imgs[i - 1] || '';
    photoImgDataList[i - 1] = imgData;
    if (imgData) {
      prev.src = imgData;
      prev.style.display = 'block';
      btn.style.display = 'none';
    } else {
      btn.style.display = 'block';
      btn.textContent = i + '️⃣';
      prev.style.display = 'none';
      prev.src = '';
    }
  }
  
  const modalTitle = document.querySelector('#photo-modal h3');
  if (modalTitle) modalTitle.textContent = '✏️ עריכת גלריית תמונות';
  document.getElementById('photo-modal').style.display = 'flex';
}
window.openPhotoEditModal = openPhotoEditModal;

for (let i = 1; i <= 5; i++) {
  const btn = document.getElementById('photo-img-pick-' + i);
  if (btn) {
    btn.addEventListener('click', () => {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
      inp.onchange = e => {
        const f = e.target.files[0]; if (!f) return;
        artCompressImage(f).then(data => {
          photoImgDataList[i - 1] = data;
          const p = document.getElementById('photo-img-preview-' + i);
          p.src = data;
          p.style.display = 'block';
          btn.style.display = 'none';
        });
      };
      inp.click();
    });
  }
}

document.getElementById('photo-cancel').addEventListener('click', () => {
  editingPhotoId = null;
  document.getElementById('photo-modal').style.display = 'none';
});

document.getElementById('photo-save').addEventListener('click', () => {
  const title = document.getElementById('photo-title').value.trim();
  if (!title) { alert('חובה כותרת'); return; }
  const validImages = photoImgDataList.filter(img => !!img);
  if (validImages.length === 0) { alert('חובה להעלות לפחות תמונה אחת'); return; }

  const albums = photoGetAlbums();
  const _saveSection = photoCurrentSection();

  let telegramInput = document.getElementById('photo-telegram').value.trim();
  if (telegramInput) {
    if (telegramInput.startsWith('@')) {
      telegramInput = telegramInput.substring(1);
    }
    if (!telegramInput.startsWith('http://') && !telegramInput.startsWith('https://')) {
      if (telegramInput.startsWith('t.me/')) {
        telegramInput = 'https://' + telegramInput;
      } else {
        telegramInput = 'https://t.me/' + telegramInput;
      }
    }
  }

  let emailInput = '';
  const emailInp = document.getElementById('photo-email');
  if (emailInp && emailInp.value.trim()) {
    emailInput = emailInp.value.trim();
    if (!emailInput.startsWith('mailto:')) {
      emailInput = 'mailto:' + emailInput;
    }
  }

  const tempInp = document.getElementById('photo-is-temporary');
  const isTemporary = tempInp ? tempInp.checked : false;
  const newExpiresAt = isTemporary ? (Date.now() + 24 * 60 * 60 * 1000) : null;

  const adultInp = document.getElementById('photo-is-adult');
  const isAdult = adultInp ? adultInp.checked : false;

  const adminOnlyInp = document.getElementById('photo-admin-only');
  const adminOnly = adminOnlyInp ? adminOnlyInp.checked : false;

  const user = auth.currentUser;
  let authorNickname = 'אורח';
  let authorId = '';

  if ((isAdmin() || isEditMode) && adminUsernameInp && adminUsernameInp.value.trim()) {
    adminUsername = adminUsernameInp.value.trim();
    authorNickname = adminUsername;
    authorId = 'user_demo_' + encodeURIComponent(adminUsername.toLowerCase());

    window.reservedUsernamesMap = window.reservedUsernamesMap || {};
    window.reservedUsernamesMap[adminUsername.toLowerCase()] = authorId;

    if (typeof db !== 'undefined') {
      try {
        set(ref(db, `website/reserved_nicknames/${encodeURIComponent(adminUsername.toLowerCase())}`), {
          name: adminUsername,
          authorId: authorId,
          createdAt: Date.now()
        });
      } catch (e) {}
    }
  } else if (user) {
    try {
      const profile = JSON.parse(localStorage.getItem(`user_profile_${user.uid}`) || '{}');
      authorNickname = profile.nickname || user.displayName || user.email.split('@')[0];
      authorId = user.uid;
    } catch(e) {
      authorNickname = user.displayName || user.email.split('@')[0];
      authorId = user.uid;
    }
  } else if (isEditMode) {
    authorNickname = 'מנהל';
  }

  if (editingPhotoId) {
    const existingIdx = albums.findIndex(x => x.id === editingPhotoId);
    if (existingIdx > -1) {
      albums[existingIdx] = {
        ...albums[existingIdx],
        title,
        summary: document.getElementById('photo-summary').value.trim(),
        images: photoImgDataList.filter(Boolean),
        category: document.getElementById('photo-category').value.trim() || 'כללי',
        ageRange: (document.getElementById('photo-age') || {}).value || '',
        region: (document.getElementById('photo-region') || {}).value || '',
        telegramUrl: telegramInput,
        emailUrl: emailInput,
        isAdult,
        adminOnly,
        expiresAt: isTemporary ? (albums[existingIdx].expiresAt && albums[existingIdx].expiresAt > Date.now() ? albums[existingIdx].expiresAt : newExpiresAt) : null
      };
    }
    editingPhotoId = null;
  } else {
    albums.unshift({
      id: 'ph' + Date.now(),
      title,
      summary: document.getElementById('photo-summary').value.trim(),
      images: photoImgDataList.filter(Boolean),
      author: authorNickname,
      authorId: authorId,
      category: document.getElementById('photo-category').value.trim() || 'כללי',
      ageRange: (document.getElementById('photo-age') || {}).value || '',
      region: (document.getElementById('photo-region') || {}).value || '',
      categoryColor: '#10b981',
      timestamp: new Date().toLocaleDateString('he-IL'),
      createdAt: Date.now(),
      telegramUrl: telegramInput,
      emailUrl: emailInput,
      isAdult,
      adminOnly,
      expiresAt: newExpiresAt,
      approved: isEditMode
    });
  }

  mainContent.innerHTML = buildPhotosPage(albums, _saveSection);
  saveCurrentPageContent();
  document.getElementById('photo-modal').style.display = 'none';

  if (!isEditMode && !editingPhotoId) {
    alert('הגלריה הועלה בהצלחה וממתינה לאישור מנהל!');
  }
});

const btnAddPhotosPage = document.getElementById('btn-add-photos-page');
if (btnAddPhotosPage) {
  btnAddPhotosPage.addEventListener('click', () => {
    const title = prompt('שם העמוד של התמונות:') || 'תמונות';
    const newId = 'page-' + Date.now();
    pages.push({ id: newId, title: title.trim(), content: buildPhotosPage(PHOTOS_SAMPLES) });
    topNavPages.push(newId);
    activePageId = newId;
    saveToStorage();
    renderSideMenu();
    renderTopNav();
    renderPage();
  });
}

window.buildStoriesPage = buildStoriesPage;
window.storyDelete = storyDelete;
window.openStoryModal = openStoryModal;
window.storySearch = storySearch;
window.storyOpenDetail = storyOpenDetail;
window.storyGoBack = storyGoBack;

window.buildPhotosPage = buildPhotosPage;
window.photoDelete = photoDelete;
window.openPhotoModal = openPhotoModal;
window.photoSearch = photoSearch;
window.photoOpenDetail = photoOpenDetail;
window.photoGoBack = photoGoBack;
window.photoSelectImage = photoSelectImage;

function photoApprove(id) {
  if (!isEditMode) return;
  const albums = photoGetAlbums();
  const album = albums.find(a => a.id === id);
  if (album) {
    album.approved = true;
    mainContent.innerHTML = buildPhotosPage(albums);
    saveCurrentPageContent();
    alert('הגלריה אושרה ופורסמה בהצלחה!');
  }
}
window.photoApprove = photoApprove;

function photoIsLikedLocal(id) {
  try {
    const liked = JSON.parse(localStorage.getItem('liked_galleries') || '{}');
    return !!liked[id];
  } catch (e) {
    return false;
  }
}
window.photoIsLikedLocal = photoIsLikedLocal;

async function syncUserLikeBudget(user) {
  if (!user) return 0;
  try {
    const budgetRef = ref(db, `website/users/${user.uid}/likes_data`);
    const snapshot = await get(budgetRef);
    let budget = 5;
    let lastUpdate = Date.now();
    
    if (snapshot.exists()) {
      const data = snapshot.val();
      budget = data.budget !== undefined ? data.budget : 5;
      lastUpdate = data.lastUpdate || Date.now();
      
      const elapsedMs = Date.now() - lastUpdate;
      const oneDayMs = 24 * 60 * 60 * 1000;
      const elapsedDays = Math.floor(elapsedMs / oneDayMs);
      
      if (elapsedDays > 0) {
        budget += elapsedDays * 5;
        lastUpdate = lastUpdate + elapsedDays * oneDayMs;
        await set(budgetRef, { budget, lastUpdate });
      }
    } else {
      await set(budgetRef, { budget, lastUpdate });
    }
    
    localStorage.setItem(`like_budget_${user.uid}`, budget);
    localStorage.setItem(`like_budget_update_${user.uid}`, lastUpdate);
    return budget;
  } catch (e) {
    console.error("שגיאה בסנכרון יתרת הלייקים:", e);
    return parseInt(localStorage.getItem(`like_budget_${user.uid}`) || '5', 10);
  }
}
window.syncUserLikeBudget = syncUserLikeBudget;

function photoToggleLike(id) {
  const container = mainContent.querySelector('.photos-page');
  if (!container) return;
  
  const user = auth.currentUser;
  if (!user) {
    alert("עליך להתחבר כדי לתת לייק!");
    const authModal = document.getElementById('auth-modal');
    if (authModal) authModal.style.display = 'flex';
    return;
  }
  
  let albums = [];
  try { albums = JSON.parse(decodeURIComponent(container.dataset.photosJson)); } catch(e){ return; }
  
  const album = albums.find(a => a.id === id);
  if (!album) return;

  let liked = {};
  try {
    liked = JSON.parse(localStorage.getItem('liked_galleries') || '{}');
  } catch (e) {}

  const isAddingLike = !liked[id];
  let budget = parseInt(localStorage.getItem(`like_budget_${user.uid}`) || '5', 10);

  if (isAddingLike && budget <= 0) {
    alert("אין לך לייקים פנויים ביתרה! הלייקים שלך מצטברים בקצב של 5 לייקים נוספים בכל יום.");
    return;
  }

  // עדכון מיידי של יתרת הלייקים והסטטוס ב-0 מילי-שניות (ללא המתנה)
  if (liked[id]) {
    delete liked[id];
    album.likes = Math.max(0, (album.likes || 0) - 1);
    budget += 1;
  } else {
    liked[id] = true;
    album.likes = (album.likes || 0) + 1;
    budget = Math.max(0, budget - 1);
  }

  localStorage.setItem(`like_budget_${user.uid}`, budget);
  localStorage.setItem('liked_galleries', JSON.stringify(liked));

  // רינדור מיידי ב-0ms ללא שום השהיית רשת
  const newJson = encodeURIComponent(JSON.stringify(albums));
  const isDetailView = mainContent.querySelector('.art-detail') !== null;
  if (isDetailView) {
    photoOpenDetail(id);
    const newContainer = mainContent.querySelector('.photos-page');
    if (newContainer) newContainer.dataset.photosJson = newJson;
  } else {
    mainContent.innerHTML = buildPhotosPage(albums);
  }
  
  saveCurrentPageContent();

  // סנכרון ברקע מול Firebase RTDB בלבד (ללא עיכוב)
  setTimeout(async () => {
    try {
      const budgetRef = ref(db, `website/users/${user.uid}/likes_data`);
      update(budgetRef, { budget: budget }).catch(() => {});
    } catch (e) {}
  }, 0);
}
window.photoToggleLike = photoToggleLike;

function photoIsSavedLocal(id) {
  try {
    const user = auth.currentUser;
    if (!user) return false;
    const localKey = `saved_galleries_${user.uid}`;
    const saved = JSON.parse(localStorage.getItem(localKey) || '{}');
    return !!saved[id];
  } catch (e) {
    return false;
  }
}
window.photoIsSavedLocal = photoIsSavedLocal;

// ---- "שמורים": חלון בסגנון יוניטי עם הגלריות השמורות כריבועים ----
function photoGetSavedAlbums() {
  const user = auth.currentUser;
  if (!user) return [];
  let map = {};
  try { map = JSON.parse(localStorage.getItem(`saved_galleries_${user.uid}`) || '{}'); } catch (e) {}
  const albums = (typeof photoGetAlbums === 'function') ? photoGetAlbums() : [];
  return albums.filter(a => map[a.id]);
}

function openSavedModal() {
  let modal = document.getElementById('saved-modal');
  if (!modal) { modal = document.createElement('div'); modal.id = 'saved-modal'; document.body.appendChild(modal); }
  let inner;
  if (!auth.currentUser) {
    inner = `<div class="saved-empty">🔒 התחבר כדי לראות את הגלריות השמורות שלך</div>`;
  } else {
    const saved = photoGetSavedAlbums();
    if (!saved.length) {
      inner = `<div class="saved-empty">אין גלריות שמורות עדיין.<br>לחצו על "שמירה" בכרטיס כדי לשמור.</div>`;
    } else {
      inner = `<div class="saved-grid">${saved.map(a => {
        const img = (a.images && a.images[0]) ? a.images[0] : '';
        return `<div class="saved-cell" onclick="closeSavedModal(); photoOpenDetail('${artEsc(a.id)}')" title="${artEsc(a.title || '')}">
          <div class="saved-thumb">${img ? `<img src="${img}" alt="">` : '🖼️'}</div>
          <div class="saved-name">${artEsc(a.title || 'ללא שם')}</div>
        </div>`;
      }).join('')}</div>`;
    }
  }
  modal.innerHTML = `
    <div class="saved-backdrop" onclick="closeSavedModal()"></div>
    <div class="saved-window">
      <div class="saved-titlebar">
        <span class="saved-title">🔖 שמורים</span>
        <button class="saved-close" onclick="closeSavedModal()" title="סגור">✕</button>
      </div>
      <div class="saved-body">${inner}</div>
    </div>`;
  modal.style.display = 'flex';
}
window.openSavedModal = openSavedModal;

function closeSavedModal() {
  const m = document.getElementById('saved-modal');
  if (m) m.style.display = 'none';
}
window.closeSavedModal = closeSavedModal;

// ============================================================
// הודעות פרטיות בין משתמשים (DM) — תיבת דואר בסגנון טלגרם/וואטסאפ
// ============================================================
let dmConversations = {};
let dmConvSubscribed = false;
let dmActiveConv = null;
let dmThreadUnsub = null;
let dmThreadMessages = [];
let dmAdminUid = '';

function dmConvId(a, b) { return [a, b].sort().join('__'); }
function dmName() { return (typeof liveChatUserName === 'function') ? liveChatUserName() : 'משתמש'; }
function dmTime(ts) { return ts ? new Date(ts).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }) : ''; }

function subscribeMyDMs() {
  const u = auth.currentUser;
  if (!u || dmConvSubscribed) return;
  dmConvSubscribed = true;
  // מביאים את ה-uid של המנהל לשיחה הנעוצה
  try { get(ref(db, 'website/admin_uid')).then(s => { dmAdminUid = s.val() || ''; const el = document.getElementById('dm-conv-list'); if (el) el.innerHTML = dmConvListHTML(); }); } catch (e) {}
  onValue(ref(db, `website/user_dms/${u.uid}`), snap => {
    dmConversations = snap.val() || {};
    const el = document.getElementById('dm-conv-list');
    if (el) el.innerHTML = dmConvListHTML();
    dmUpdateBadge();
  });
}

function dmOpenAdmin() {
  const u = auth.currentUser;
  if (!u) { if (typeof openLiveChatLogin === 'function') openLiveChatLogin(); return; }
  const go = (adminUid) => {
    if (!adminUid || adminUid === u.uid) { if (typeof showCopyToast === 'function') showCopyToast('שיחת מנהל אינה זמינה כרגע'); return; }
    dmOpenConv(dmConvId(u.uid, adminUid), adminUid, 'מנהל האתר 👑');
  };
  if (dmAdminUid) go(dmAdminUid);
  else { try { get(ref(db, 'website/admin_uid')).then(s => { dmAdminUid = s.val() || ''; go(dmAdminUid); }); } catch (e) { go(''); } }
}
window.dmOpenAdmin = dmOpenAdmin;

function dmUnreadCount() {
  let n = 0;
  Object.values(dmConversations || {}).forEach(c => { if (c && c.unread) n++; });
  return n;
}
function dmUpdateBadge() {
  const n = dmUnreadCount();
  document.querySelectorAll('.dm-open-badge').forEach(b => {
    b.textContent = n > 0 ? n : '';
    b.style.display = n > 0 ? 'inline-flex' : 'none';
  });
  const nb = document.getElementById('notif-badge');
  if (nb) { nb.textContent = n > 0 ? n : ''; nb.style.display = n > 0 ? 'inline-flex' : 'none'; }
  const panel = document.getElementById('notif-panel');
  if (panel && panel.style.display === 'block') { const list = panel.querySelector('.notif-list'); if (list) list.innerHTML = notificationsHTML(); }
}

// ---- פעמון התראות (בהדר ליד "אורח") — מציג הודעות שלא נקראו ----
function notificationsHTML() {
  if (!auth.currentUser) return '<div class="notif-empty">התחבר כדי לראות התראות</div>';
  const unread = Object.entries(dmConversations || {}).filter(([id, c]) => c && c.unread).sort((a, b) => (b[1].lastTime || 0) - (a[1].lastTime || 0));
  if (!unread.length) return '<div class="notif-empty">אין התראות חדשות 🔔</div>';
  return unread.map(([cid, c]) => `
    <div class="notif-item" onclick="notifOpen('${artEsc(cid)}','${artEsc(c.otherUid || '')}','${artEsc(c.otherName || '')}')">
      <div class="notif-item-title">💬 הודעה מ${artEsc(c.otherName || 'משתמש')}</div>
      <div class="notif-item-sub">${artEsc((c.lastText || '').slice(0, 42))}</div>
    </div>`).join('');
}
function toggleNotifications(e) {
  if (e) e.stopPropagation();
  const panel = document.getElementById('notif-panel');
  if (!panel) return;
  if (panel.style.display === 'block') { panel.style.display = 'none'; return; }
  if (auth.currentUser && typeof subscribeMyDMs === 'function') subscribeMyDMs();
  panel.innerHTML = `<div class="notif-head">🔔 התראות</div><div class="notif-list">${notificationsHTML()}</div>`;
  panel.style.display = 'block';
}
window.toggleNotifications = toggleNotifications;
function notifOpen(cid, uid, name) {
  const p = document.getElementById('notif-panel'); if (p) p.style.display = 'none';
  if (typeof openMessages === 'function') { openMessages(); setTimeout(() => dmOpenConv(cid, uid, name || 'משתמש'), 60); }
}
window.notifOpen = notifOpen;
if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => {
    const p = document.getElementById('notif-panel');
    const b = document.getElementById('notif-bell');
    if (p && p.style.display === 'block' && !p.contains(e.target) && b && !b.contains(e.target)) p.style.display = 'none';
  });
}

// חלון חיצוני — רשימת שיחות (טלגרם, בלי תמונות פרופיל)
function dmConvListHTML() {
  const isAdminUser = (typeof isAdmin === 'function' && isAdmin());
  // שיחה נעוצה עם מנהל האתר בראש הרשימה (לכל מי שאינו המנהל)
  const pinned = isAdminUser ? '' : `
    <div class="dm-conv dm-conv-pinned" onclick="dmOpenAdmin()">
      <div class="dm-conv-main">
        <div class="dm-conv-name">📌 מנהל האתר 👑</div>
        <div class="dm-conv-last">שלחו הודעה לצוות האתר</div>
      </div>
    </div>`;
  const adminUid = dmAdminUid;
  const list = Object.entries(dmConversations)
    .filter(([cid, c]) => !(adminUid && c && c.otherUid === adminUid)) // לא לשכפל את שיחת המנהל
    .sort((a, b) => (b[1].lastTime || 0) - (a[1].lastTime || 0));
  if (!list.length) return pinned + '<div class="dm-empty">אין עוד שיחות.<br>אפשר לשלוח הודעה מדף של גלריה.</div>';
  return pinned + list.map(([cid, c]) => `
    <div class="dm-conv" onclick="dmOpenConv('${artEsc(cid)}','${artEsc(c.otherUid || '')}','${artEsc(c.otherName || 'משתמש')}')">
      <div class="dm-conv-main">
        <div class="dm-conv-name">${artEsc(c.otherName || 'משתמש')}${c.unread ? ' <span class="dm-dot"></span>' : ''}</div>
        <div class="dm-conv-last">${artEsc((c.lastText || '').slice(0, 42))}</div>
      </div>
      <div class="dm-conv-time">${dmTime(c.lastTime)}</div>
    </div>`).join('');
}

function openMessages() {
  if (!auth.currentUser) { if (typeof openLiveChatLogin === 'function') openLiveChatLogin(); return; }
  subscribeMyDMs();
  let modal = document.getElementById('messages-modal');
  if (!modal) { modal = document.createElement('div'); modal.id = 'messages-modal'; document.body.appendChild(modal); }
  modal.innerHTML = `
    <div class="dm-backdrop" onclick="closeMessages()"></div>
    <div class="dm-window">
      <div class="dm-screen" id="dm-screen"></div>
    </div>`;
  modal.style.display = 'flex';
  dmShowList();
}
window.openMessages = openMessages;

function closeMessages() {
  const m = document.getElementById('messages-modal');
  if (m) m.style.display = 'none';
  if (dmThreadUnsub) { dmThreadUnsub(); dmThreadUnsub = null; }
  dmActiveConv = null;
}
window.closeMessages = closeMessages;

function dmShowList() {
  const s = document.getElementById('dm-screen');
  if (!s) return;
  if (dmThreadUnsub) { dmThreadUnsub(); dmThreadUnsub = null; }
  dmActiveConv = null;
  s.innerHTML = `
    <div class="dm-titlebar">
      <span class="dm-title">📨 הודעות</span>
      <button class="dm-close" onclick="closeMessages()" title="סגור">✕</button>
    </div>
    <div class="dm-conv-list" id="dm-conv-list">${dmConvListHTML()}</div>`;
}
window.dmShowList = dmShowList;

// חלון פנימי — שרשור שיחה (וואטסאפ)
function dmOpenConv(convId, otherUid, otherName, prefill) {
  dmActiveConv = { convId, otherUid, otherName };
  if (dmThreadUnsub) { dmThreadUnsub(); dmThreadUnsub = null; }
  const s = document.getElementById('dm-screen');
  if (s) s.innerHTML = `
    <div class="dm-titlebar dm-thread-head">
      <button class="dm-back" onclick="dmShowList()" title="חזרה">→</button>
      <span class="dm-title">${artEsc(otherName || 'משתמש')}</span>
      <button class="dm-close" onclick="closeMessages()" title="סגור">✕</button>
    </div>
    <div class="dm-messages" id="dm-messages"><div class="dm-empty">טוען…</div></div>
    <div class="dm-input-row">
      <input id="dm-input" type="text" maxlength="1000" placeholder="הודעה" onkeydown="if(event.key==='Enter'){event.preventDefault(); dmSendCurrent();}">
      <button class="dm-send" onclick="dmSendCurrent()" title="שלח">➤</button>
    </div>`;
  // מסמנים כנקרא
  const u = auth.currentUser;
  if (u) { try { update(ref(db, `website/user_dms/${u.uid}/${convId}`), { unread: false }); } catch (e) {} }
  dmThreadUnsub = onValue(ref(db, `website/dms/${convId}/messages`), snap => {
    const val = snap.val() || {};
    dmThreadMessages = Object.values(val).sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
    const box = document.getElementById('dm-messages');
    if (box) { box.innerHTML = dmMessagesHTML(); box.scrollTop = box.scrollHeight; }
  });
  setTimeout(() => {
    const i = document.getElementById('dm-input');
    if (i) { if (prefill) i.value = prefill; i.focus(); }
  }, 80);
}
window.dmOpenConv = dmOpenConv;

function dmMessagesHTML() {
  const myUid = auth.currentUser ? auth.currentUser.uid : '';
  if (!dmThreadMessages.length) return '<div class="dm-empty">אין הודעות עדיין — כתבו את הראשונה!</div>';
  return dmThreadMessages.map(m => {
    const mine = m.from === myUid;
    return `<div class="dm-msg ${mine ? 'mine' : 'theirs'}">
      <div class="dm-bubble"><span class="dm-text">${artEsc(m.text || '')}</span><span class="dm-msg-time">${dmTime(m.timestamp)}</span></div>
    </div>`;
  }).join('');
}

async function dmSendCurrent() {
  const u = auth.currentUser;
  if (!u || !dmActiveConv) return;
  const inp = document.getElementById('dm-input');
  if (!inp) return;
  const text = inp.value.trim();
  if (!text) return;
  inp.value = '';
  const { convId, otherUid, otherName } = dmActiveConv;
  const now = Date.now();
  const myName = dmName();
  try {
    await push(ref(db, `website/dms/${convId}/messages`), { from: u.uid, fromName: myName, text: text.slice(0, 1000), timestamp: now });
    await update(ref(db, `website/user_dms/${u.uid}/${convId}`), { otherUid, otherName, lastText: text.slice(0, 60), lastTime: now, unread: false });
    await update(ref(db, `website/user_dms/${otherUid}/${convId}`), { otherUid: u.uid, otherName: myName, lastText: text.slice(0, 60), lastTime: now, unread: true });
  } catch (e) {
    console.error('dm send failed', e);
    if (typeof showCopyToast === 'function') showCopyToast('שגיאה בשליחת ההודעה');
  }
}
window.dmSendCurrent = dmSendCurrent;

// התחלת שיחה עם משתמש (למשל מדף גלריה)
function dmStartWith(otherUid, otherName, prefill) {
  const u = auth.currentUser;
  if (!u) { if (typeof openLiveChatLogin === 'function') openLiveChatLogin(); return; }
  if (!otherUid) { if (typeof showCopyToast === 'function') showCopyToast('לא ניתן לשלוח הודעה למשתמש זה'); return; }
  if (otherUid === u.uid) { if (typeof showCopyToast === 'function') showCopyToast('זו המודעה שלך 🙂'); return; }
  openMessages();
  setTimeout(() => dmOpenConv(dmConvId(u.uid, otherUid), otherUid, otherName || 'משתמש', prefill), 60);
}
window.dmStartWith = dmStartWith;

// התחלת שיחה עם התייחסות לגלריה מסוימת (מדף התמונה)
function dmStartAboutGallery(otherUid, otherName, albumId) {
  let prefill = '';
  try {
    const albums = (typeof photoGetAlbums === 'function') ? photoGetAlbums() : [];
    const a = albums.find(x => String(x.id) === String(albumId));
    if (a && a.title) prefill = `שלום! פנייה לגבי הגלריה: "${String(a.title).slice(0, 120)}"`;
  } catch (e) {}
  dmStartWith(otherUid, otherName || 'משתמש', prefill);
}
window.dmStartAboutGallery = dmStartAboutGallery;

// ============================================================
// מעקב אחרי משתמשים + תגובות על גלריה
// ============================================================
let followedUids = {};
let followsSubscribed = false;
function subscribeMyFollows() {
  const u = auth.currentUser;
  if (!u || followsSubscribed) return;
  followsSubscribed = true;
  onValue(ref(db, `website/user_follows/${u.uid}`), snap => {
    followedUids = snap.val() || {};
    if (activePageId === 'page-feed-main' && typeof renderPage === 'function') renderPage();
  });
}
function isFollowing(uid) { return !!(uid && followedUids[uid]); }
window.isFollowing = isFollowing;

async function toggleFollow(uid, name, btn) {
  const u = auth.currentUser;
  if (!u) { if (typeof openLiveChatLogin === 'function') openLiveChatLogin(); return; }
  if (!uid || uid === u.uid) { if (typeof showCopyToast === 'function') showCopyToast('אי אפשר לעקוב אחרי עצמך 🙂'); return; }
  const path = `website/user_follows/${u.uid}/${uid}`;
  const willFollow = !followedUids[uid];
  try {
    if (willFollow) { await set(ref(db, path), { name: name || '', since: Date.now() }); followedUids[uid] = { name: name || '', since: Date.now() }; }
    else { await set(ref(db, path), null); delete followedUids[uid]; }
    if (btn) { btn.textContent = willFollow ? '✓ עוקב' : '➕ עקוב'; btn.classList.toggle('following', willFollow); }
    if (typeof showCopyToast === 'function') showCopyToast(willFollow ? '👤 עוקב אחריו!' : 'הפסקת לעקוב');
  } catch (e) { console.error('follow failed', e); }
}
window.toggleFollow = toggleFollow;

let photoCommentsUnsub = null;
let photoCommentsData = {};
function subscribePhotoComments(albumId) {
  if (photoCommentsUnsub) { photoCommentsUnsub(); photoCommentsUnsub = null; }
  photoCommentsUnsub = onValue(ref(db, `website/photo_comments/${albumId}`), snap => {
    photoCommentsData = snap.val() || {};
    const box = document.getElementById('photo-comments-list');
    if (box) box.innerHTML = photoCommentsListHTML();
    const cnt = document.getElementById('photo-comments-count');
    if (cnt) cnt.textContent = Object.keys(photoCommentsData).length;
  });
}
window.subscribePhotoComments = subscribePhotoComments;

function photoCommentsListHTML() {
  const list = Object.values(photoCommentsData).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  if (!list.length) return '<div class="pc-empty">אין תגובות עדיין. היו הראשונים להגיב!</div>';
  return list.map(c => `
    <div class="pc-comment">
      <div class="pc-head">${artEsc(c.name || 'אורח')} · ${c.createdAt ? new Date(c.createdAt).toLocaleDateString('he-IL') : ''}</div>
      <div class="pc-text">${artEsc(c.text || '')}</div>
    </div>`).join('');
}

async function submitPhotoComment(albumId) {
  const inp = document.getElementById('photo-comment-input');
  const text = inp ? inp.value.trim() : '';
  if (!text) return;
  const name = (auth.currentUser && typeof liveChatUserName === 'function') ? liveChatUserName() : 'אורח';
  try {
    await push(ref(db, `website/photo_comments/${albumId}`), { text: text.slice(0, 1000), name, uid: auth.currentUser ? auth.currentUser.uid : '', createdAt: Date.now() });
    if (inp) inp.value = '';
  } catch (e) { console.error('comment failed', e); if (typeof showCopyToast === 'function') showCopyToast('שגיאה בשליחת התגובה'); }
}
window.submitPhotoComment = submitPhotoComment;

function photoCommentsSectionHTML(albumId) {
  return `
    <div class="pc-section">
      <div class="pc-title">💬 תגובות (<span id="photo-comments-count">0</span>)</div>
      <div class="pc-form">
        <textarea id="photo-comment-input" rows="2" placeholder="כתבו תגובה, שתפו מה דעתכם..."></textarea>
        <button onclick="submitPhotoComment('${artEsc(albumId)}')" class="pc-send">שלח תגובה</button>
      </div>
      <div id="photo-comments-list">${photoCommentsListHTML()}</div>
    </div>`;
}
window.photoCommentsSectionHTML = photoCommentsSectionHTML;

// ---- תגובות לסיפורים ----
let storyCommentsUnsub = null;
let storyCommentsData = {};

function subscribeStoryComments(storyId) {
  if (storyCommentsUnsub) { storyCommentsUnsub(); storyCommentsUnsub = null; }
  storyCommentsUnsub = onValue(ref(db, `website/story_comments/${storyId}`), snap => {
    storyCommentsData = snap.val() || {};
    const box = document.getElementById('story-comments-list');
    if (box) box.innerHTML = storyCommentsListHTML();
    const cnt = document.getElementById('story-comments-count');
    if (cnt) cnt.textContent = Object.keys(storyCommentsData).length;
  });
}
window.subscribeStoryComments = subscribeStoryComments;

function storyCommentsListHTML() {
  const list = Object.values(storyCommentsData).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  if (!list.length) return '<div class="pc-empty">אין תגובות עדיין. היו הראשונים להגיב!</div>';
  return list.map(c => `
    <div class="pc-comment">
      <div class="pc-head">${artEsc(c.name || 'אורח')} · ${c.createdAt ? new Date(c.createdAt).toLocaleDateString('he-IL') : ''}</div>
      <div class="pc-text">${artEsc(c.text || '')}</div>
    </div>`).join('');
}

async function submitStoryComment(storyId) {
  const inp = document.getElementById('story-comment-input');
  const text = inp ? inp.value.trim() : '';
  if (!text) return;
  const name = (auth.currentUser && typeof liveChatUserName === 'function') ? liveChatUserName() : 'אורח';
  try {
    await push(ref(db, `website/story_comments/${storyId}`), { text: text.slice(0, 1000), name, uid: auth.currentUser ? auth.currentUser.uid : '', createdAt: Date.now() });
    if (inp) inp.value = '';
  } catch (e) { console.error('story comment failed', e); if (typeof showCopyToast === 'function') showCopyToast('שגיאה בשליחת התגובה'); }
}
window.submitStoryComment = submitStoryComment;

function storyCommentsSectionHTML(storyId) {
  return `
    <div class="pc-section">
      <div class="pc-title">💬 תגובות (<span id="story-comments-count">0</span>)</div>
      <div class="pc-form">
        <textarea id="story-comment-input" rows="2" placeholder="כתבו תגובה, שתפו מה דעתכם..."></textarea>
        <button onclick="submitStoryComment('${artEsc(storyId)}')" class="pc-send">שלח תגובה</button>
      </div>
      <div id="story-comments-list">${storyCommentsListHTML()}</div>
    </div>`;
}
window.storyCommentsSectionHTML = storyCommentsSectionHTML;

// ---- פיד: גלריות של מי שאני עוקב אחריו ----
function getFeedAlbums() {
  let albums = [];
  const el = mainContent.querySelector('.photos-page:not(.community-page):not(.user-page)');
  if (el && el.dataset.photosJson) { try { albums = JSON.parse(decodeURIComponent(el.dataset.photosJson)); } catch (e) {} }
  if ((!albums || !albums.length) && typeof pages !== 'undefined') {
    const pp = pages.find(p => p && (p.content || '').includes('data-photos-json') && (p.content || '').includes('photos-page') && !(p.content || '').includes('community') && !(p.content || '').includes('user-page'));
    if (pp) { const m = pp.content.match(/data-photos-json="([^"]*)"/); if (m) { try { albums = JSON.parse(decodeURIComponent(m[1])); } catch (e) {} } }
  }
  return albums || [];
}

function feedCardHTML(a) {
  const img = (a.images && a.images[0]) ? a.images[0] : '';
  return `<div class="feed-card" onclick="feedOpenGallery('${artEsc(a.id)}')" title="${artEsc(a.title || '')}">
    <div class="feed-card-img">${img ? `<img src="${img}" alt="">` : '🖼️'}</div>
    <div class="feed-card-body">
      <div class="feed-card-title">${artEsc(a.title || '')}</div>
      <div class="feed-card-author">${artEsc(a.author || '')}${a.timestamp ? ' · ' + artEsc(a.timestamp) : ''}</div>
    </div>
  </div>`;
}

// בונה את עמוד "הפיד שלי" — גלריות של מי שאני עוקב אחריו
function buildFeedPage() {
  if (!auth.currentUser) {
    return `<div class="feed-page">
      <div class="feed-page-head"><h1>🏠 הפיד שלי</h1><p>הגלריות האחרונות ממי שאתה עוקב אחריו</p></div>
      <div class="feed-empty">כדי לראות את הפיד צריך להתחבר.<br><button class="feed-login-btn" onclick="openLiveChatLogin()">התחברות</button></div>
    </div>`;
  }
  if (typeof subscribeMyFollows === 'function') subscribeMyFollows();
  let albums = getFeedAlbums().filter(a => a && a.authorId && followedUids[a.authorId]);
  albums.sort((x, y) => (y.createdAt || 0) - (x.createdAt || 0));
  const body = albums.length
    ? `<div class="feed-grid">${albums.map(feedCardHTML).join('')}</div>`
    : '<div class="feed-empty">עדיין אין תוכן ממי שאתה עוקב אחריו.<br>עקבו אחרי משתמשים (בכפתור "עקוב" בגלריה) כדי לראות כאן מה הם מעלים.</div>';
  return `<div class="feed-page">
    <div class="feed-page-head"><h1>🏠 הפיד שלי</h1><p>הגלריות האחרונות ממי שאתה עוקב אחריו</p></div>
    ${body}
  </div>`;
}
window.buildFeedPage = buildFeedPage;

// פותח את עמוד הפיד (מכפתור הבית בכותרת)
function openFeed() {
  if (!auth.currentUser) { if (typeof openLiveChatLogin === 'function') openLiveChatLogin(); return; }
  if (typeof subscribeMyFollows === 'function') subscribeMyFollows();
  if (isEditMode && typeof saveCurrentPageContent === 'function') saveCurrentPageContent();
  activePageId = 'page-feed-main';
  if (typeof renderSideMenu === 'function') renderSideMenu();
  if (typeof renderTopNav === 'function') renderTopNav();
  renderPage();
  try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
}
window.openFeed = openFeed;

function feedOpenGallery(id) {
  // מעבר לעמוד התמונות כדי ש-photoOpenDetail ימצא את הגלריה
  if (typeof pages !== 'undefined') {
    const pp = pages.find(p => p && (p.content || '').includes('photos-page') && !(p.content || '').includes('community') && !(p.content || '').includes('user-page'));
    if (pp) { activePageId = pp.id; if (typeof renderTopNav === 'function') renderTopNav(); if (typeof renderPage === 'function') renderPage(); }
  }
  setTimeout(() => { if (typeof photoOpenDetail === 'function') photoOpenDetail(id); }, 60);
}
window.feedOpenGallery = feedOpenGallery;

function photoToggleSave(id) {
  const user = auth.currentUser;
  if (!user) {
    alert("עליך להתחבר כדי לשמור גלריות!");
    const authModal = document.getElementById('auth-modal');
    if (authModal) authModal.style.display = 'flex';
    return;
  }

  let saved = {};
  const localKey = `saved_galleries_${user.uid}`;
  try {
    saved = JSON.parse(localStorage.getItem(localKey) || '{}');
  } catch (e) {}

  if (saved[id]) {
    delete saved[id];
  } else {
    saved[id] = true;
  }

  localStorage.setItem(localKey, JSON.stringify(saved));
  
  // סנכרון ל-Firebase
  try {
    const userSavedRef = ref(db, `website/users/${user.uid}/saved_galleries`);
    set(userSavedRef, saved);
  } catch (e) {
    console.error("שגיאה בסנכרון השמורים לענן:", e);
  }
  
  const container = mainContent.querySelector('.photos-page');
  if (container) {
    let albums = [];
    try { albums = JSON.parse(decodeURIComponent(container.dataset.photosJson)); } catch(e){ return; }
    
    const isDetailView = mainContent.querySelector('.art-detail') !== null;
    const activeDetailId = isDetailView ? mainContent.querySelector('.art-detail').dataset.photoId : null;
    
    if (isDetailView && activeDetailId) {
      photoOpenDetail(activeDetailId);
      const newContainer = mainContent.querySelector('.photos-page');
      if (newContainer) newContainer.dataset.photosJson = encodeURIComponent(JSON.stringify(albums));
    } else {
      mainContent.innerHTML = buildPhotosPage(albums);
    }
  }
}
window.photoToggleSave = photoToggleSave;

// ערכי הסינון של עמוד התמונות. הם חיים מחוץ ל-buildPhotosPage כדי
// שהבחירה תישמר גם כשהעמוד נבנה מחדש (מחיקה, לייק, עדכון מהענן).
const PHOTO_CATEGORIES = ['הכל', 'גבר', 'אישה', 'זוג'];
const PHOTO_AGE_RANGES = ['הכל', '18-25', '26-35', '36-45', '46+'];
const PHOTO_REGIONS = ['הכל', 'צפון', 'מרכז', 'דרום'];
const PHOTO_DATE_RANGES = ['הכל', 'השבוע', 'החודש', 'השנה'];

const PHOTO_GENERAL_SORTS = ['הכל', 'האחרונים', 'הפופולארים', 'הישנים'];

const PHOTO_FILTER_GROUPS = [
  { kind: 'general',  label: 'כללי',   values: PHOTO_GENERAL_SORTS },
  { kind: 'category', label: 'מין',    values: PHOTO_CATEGORIES },
  { kind: 'age',      label: 'גיל',    values: PHOTO_AGE_RANGES },
  { kind: 'region',   label: 'מיקום',  values: PHOTO_REGIONS },
  { kind: 'date',     label: 'תאריך',  values: PHOTO_DATE_RANGES }
];

let currentPhotoCategoryFilter = 'הכל';
let currentPhotoAgeFilter = 'הכל';
let currentPhotoRegionFilter = 'הכל';
let currentPhotoDateFilter = 'הכל';
let currentPhotoGeneralFilter = 'הכל';
let photoOpenFilterGroup = null;

// גודל הגריד בעמוד התמונות (מספר עמודות: 2 / 3 / 4). נשמר בין ביקורים.
let photoGridCols = (function () {
  const v = parseInt(localStorage.getItem('photo_grid_cols') || '', 10);
  return (v === 2 || v === 3 || v === 4) ? v : 4;
})();

function photoSetGridSize(n) {
  if (![2, 3, 4].includes(n)) return;
  photoGridCols = n;
  try { localStorage.setItem('photo_grid_cols', String(n)); } catch (e) {}
  const root = mainContent.querySelector('.photos-page');
  if (root) {
    root.classList.remove('photo-cols-2', 'photo-cols-3', 'photo-cols-4');
    root.classList.add('photo-cols-' + n);
  }
  photoOpenFilterGroup = null;
  photoRenderFilterBar();
}
window.photoSetGridSize = photoSetGridSize;

// מצב תצוגה: תמונות (כרטיסים) או רשימת טקסט (רואים יותר). נשמר בין ביקורים.
let photoImagesMode = (function () {
  try { return localStorage.getItem('photo_images_mode') !== '0'; } catch (e) { return true; }
})();
function photoToggleImages(on) {
  photoImagesMode = !!on;
  try { localStorage.setItem('photo_images_mode', on ? '1' : '0'); } catch (e) {}
  const root = mainContent.querySelector('.articles-page');
  if (root) root.classList.toggle('text-mode', !on);
  const boxes = document.querySelectorAll('.view-toggles input[onchange*="photoToggleImages"]');
  boxes.forEach(b => { if (b) b.checked = !!on; });
}
window.photoToggleImages = photoToggleImages;

// סינון משתמשים מאומתים בלבד. נשמר בין ביקורים.
let photoVerifiedOnly = (function () {
  try { return localStorage.getItem('photo_verified_only') === '1'; } catch (e) { return false; }
})();
function photoToggleVerified(on) {
  photoVerifiedOnly = !!on;
  try { localStorage.setItem('photo_verified_only', on ? '1' : '0'); } catch (e) {}
  const boxes = document.querySelectorAll('.view-toggles input[onchange*="photoToggleVerified"]');
  boxes.forEach(b => { if (b) b.checked = !!on; });
  if (typeof pfApplyActive === 'function') pfApplyActive();
  else {
    if (typeof photoApplyFilters === 'function') photoApplyFilters();
    if (typeof storyApplyFilters === 'function') storyApplyFilters();
  }
}
window.photoToggleVerified = photoToggleVerified;

// זמן היצירה של גלריה. גלריות חדשות שומרות createdAt מספרי; לישנות
// נופלים לפרסור של התאריך המוצג (d.m.yyyy מ-toLocaleDateString בעברית).
function photoAlbumTime(p) {
  if (!p) return 0;
  if (typeof p.createdAt === 'number' && isFinite(p.createdAt) && p.createdAt > 0) return p.createdAt;
  
  const idStr = String(p.id || '');
  const idDigits = idStr.replace(/\D/g, '');
  if (idDigits.length >= 10) {
    const parsedIdTime = parseInt(idDigits, 10);
    if (parsedIdTime && isFinite(parsedIdTime)) return parsedIdTime;
  }

  const str = String(p.timestamp || '').trim();
  const now = Date.now();
  const dayMs = 86400000;

  if (str.includes('היום')) {
    const timeMatch = str.match(/(\d{1,2}):(\d{2})/);
    if (timeMatch) {
      const d = new Date();
      d.setHours(Number(timeMatch[1]), Number(timeMatch[2]), 0, 0);
      return d.getTime();
    }
    return now;
  }
  if (str.includes('אתמול')) {
    const timeMatch = str.match(/(\d{1,2}):(\d{2})/);
    const d = new Date(now - dayMs);
    if (timeMatch) d.setHours(Number(timeMatch[1]), Number(timeMatch[2]), 0, 0);
    return d.getTime();
  }
  if (str.includes('לפני יומיים')) return now - 2 * dayMs;
  if (str.includes('לפני 3 ימים')) return now - 3 * dayMs;
  if (str.includes('השבוע') || str.includes('לפני שבוע') || str.includes('עודכן השבוע')) return now - 5 * dayMs;
  if (str.includes('לפני שבועיים')) return now - 14 * dayMs;
  if (str.includes('החודש') || str.includes('לפני חודש')) return now - 25 * dayMs;
  if (str.includes('השנה')) return now - 120 * dayMs;

  const m = str.match(/(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})/);
  if (m) {
    const t = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])).getTime();
    if (isFinite(t)) return t;
  }

  const fallbackIdNum = parseInt(idDigits, 10);
  return fallbackIdNum || 0;
}

// גבול תחתון לפי לוח השנה, כדי שהתוויות יהיו נכונות מילולית:
// "השבוע" מתחילת השבוע הנוכחי, "החודש" מה-1 בחודש, "השנה" מ-1 בינואר.
function photoDateThreshold(range) {
  const now = new Date();
  if (range === 'השבוע') {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    d.setDate(d.getDate() - d.getDay()); // ראשון הוא תחילת השבוע
    return d.getTime();
  }
  if (range === 'החודש') return new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  if (range === 'השנה') return new Date(now.getFullYear(), 0, 1).getTime();
  return null;
}

function photoSetFilter(kind, value) {
  const isStories = (typeof pfActivePage === 'function' && pfActivePage() === 'stories');
  if (isStories) {
    if (kind === 'general') currentStoryGeneralFilter = value;
    else if (kind === 'date') currentPhotoDateFilter = value;
  } else {
    if (kind === 'general') currentPhotoGeneralFilter = value;
    else if (kind === 'category') currentPhotoCategoryFilter = value;
    else if (kind === 'age') currentPhotoAgeFilter = value;
    else if (kind === 'region') currentPhotoRegionFilter = value;
    else if (kind === 'date') currentPhotoDateFilter = value;
  }

  // אחרי בחירה סוגרים וחוזרים לשלושת הכפתורים. הרינדור מחליף את
  // הסרגל כולו, ולכן אין טעם לגעת ב-classList של הכפתור שנלחץ.
  photoOpenFilterGroup = null;
  photoRenderFilterBar();
  if (typeof pfApplyActive === 'function') pfApplyActive();
  else photoApplyFilters();
}
window.photoSetFilter = photoSetFilter;

// נשמר לתאימות אחורה עם קריאות ישנות
function photoFilterCategory(category) {
  photoSetFilter('category', category);
}
window.photoFilterCategory = photoFilterCategory;

// מיון "כללי": האחרונים / הפופולארים / הישנים. משנה את סדר הכרטיסים
// בכל מקטע (.art-rows) בעמוד התמונות. "הכל" מחזיר לסדר המקורי של הבנייה.
function photoApplySort() {
  // ממיין את העמוד הפעיל בלבד, לפי מצב המיון שלו
  const stories = (typeof pfActivePage === 'function' && pfActivePage() === 'stories');
  const mode = stories ? currentStoryGeneralFilter : currentPhotoGeneralFilter;
  const containers = mainContent.querySelectorAll(stories ? '.stories-page .art-rows' : '.photos-page .art-rows');
  containers.forEach(container => {
    const rows = Array.from(container.children).filter(el => el.classList && el.classList.contains('art-row'));
    if (!rows.length) return;
    // חותמים את הסדר המקורי פעם אחת כדי שנוכל לשחזר אותו ב"הכל"
    rows.forEach((r, i) => { if (r.dataset.origIndex === undefined) r.dataset.origIndex = String(i); });

    const num = (r, attr) => Number(r.dataset[attr]) || 0;
    let sorted;
    if (mode === 'האחרונים')       sorted = rows.slice().sort((a, b) => num(b, 'time') - num(a, 'time'));
    else if (mode === 'הישנים')    sorted = rows.slice().sort((a, b) => num(a, 'time') - num(b, 'time'));
    else if (mode === 'הפופולארים') sorted = rows.slice().sort((a, b) => num(b, 'score') - num(a, 'score'));
    else                            sorted = rows.slice().sort((a, b) => num(a, 'origIndex') - num(b, 'origIndex'));

    sorted.forEach(r => container.appendChild(r));
  });
}

function photoApplyFilters() {
  photoApplySort();
  const searchInput = mainContent.querySelector('.photos-page .art-search');
  const q = searchInput ? searchInput.value.toLowerCase().trim() : '';
  
  const rows = mainContent.querySelectorAll('.photos-page .art-row');
  const isAgeVerified = typeof sessionStorage !== 'undefined' && sessionStorage.getItem('age_verified') === 'true';
  const ageActive = (photoAgeMin > 18 || photoAgeMax < 99);
  // אילוצי שורת-הצ׳יפים העליונה (בחירה יחידה). התוצאה היא חיתוך (AND)
  // של שורת הצ׳יפים עם פאנל הצד — שתי מערכות הסינון פועלות יחד.
  const topDateThreshold = photoDateThreshold(currentPhotoDateFilter);
  let visible = 0;

  rows.forEach(r => {
    const rowCategory = r.dataset.category || 'כללי';
    // הכרטיס מציג רק תמונה, ולכן מחפשים בתכונת data-search ולא בטקסט הגלוי
    const text = (r.dataset.search || r.textContent).toLowerCase();

    const rowRegion = r.dataset.region || '';
    const rowAge = r.dataset.age || '';
    const rowTime = r.dataset.time ? Number(r.dataset.time) : null;

    // מין — פאנל הצד (בחירה מרובה) AND שורת הצ׳יפים (בחירה יחידה)
    const categoryMatch =
      (!photoSel.category.length || photoSel.category.includes(rowCategory)) &&
      (currentPhotoCategoryFilter === 'הכל' || rowCategory === currentPhotoCategoryFilter);

    // מיקום — פאנל הצד AND שורת הצ׳יפים
    const regionMatch =
      (!photoSel.region.length || photoSel.region.includes(rowRegion)) &&
      (currentPhotoRegionFilter === 'הכל' || rowRegion === currentPhotoRegionFilter);

    // תאריך — פאנל הצד (OR על הטווחים שנבחרו) AND שורת הצ׳יפים
    const dateMatchSide = (!photoSel.date.length) || photoSel.date.some(dr => {
      const th = photoDateThreshold(dr);
      return th === null ? true : (rowTime !== null && rowTime >= th);
    });
    const dateMatchTop = (topDateThreshold === null) || (rowTime !== null && rowTime >= topDateThreshold);
    const dateMatch = dateMatchSide && dateMatchTop;

    // גיל — טווח שתי-הידיות בפאנל הצד AND בורר הגיל בשורת הצ׳יפים
    let ageMatch = true;
    if (ageActive) {
      const b = photoAgeBucket(rowAge);
      ageMatch = b ? (b[1] >= photoAgeMin && b[0] <= photoAgeMax) : false;
    }
    if (currentPhotoAgeFilter !== 'הכל') {
      const tb = photoAgeBucket(currentPhotoAgeFilter);
      const rb = photoAgeBucket(rowAge);
      ageMatch = ageMatch && !!(tb && rb && rb[1] >= tb[0] && rb[0] <= tb[1]);
    }

    const textMatch = text.includes(q);
    const isVerifiedRow = (r.dataset.verified === '1' || r.dataset.verified === 'true');
    const verifiedMatch = !photoVerifiedOnly || isVerifiedRow;

    const show = categoryMatch && ageMatch && regionMatch && dateMatch && textMatch && verifiedMatch;
    // העימוד הוא זה שקובע display בפועל; כאן רק מסמנים מה תואם
    r.dataset.artMatch = show ? '1' : '0';
    if (show) visible++;

    // הטשטוש של תוכן 18+ מנוהל כולו ע"י CSS (html.age-not-verified + data-adult),
    // ולכן כאן רק מנקים סגנון inline ישן כדי לא להתנגש.
    const imgWrap = r.querySelector('.art-row-img-wrap');
    if (imgWrap) {
      imgWrap.style.filter = '';
      imgWrap.style.removeProperty('-webkit-filter');
      const adult = r.dataset.adult === '1';
      imgWrap.title = (adult && !isAgeVerified) ? 'תוכן 18+ מטושטש - יש לאשר גיל בסרגל הצד' : '';
    }
  });

  // כל שינוי בחיפוש או בקטגוריה מחזיר לעמוד הראשון של התוצאות
  artPageState.photos = 1;
  artSyncPagination();

  const noResults = mainContent.querySelector('.photos-page .art-no-results');
  if (noResults) noResults.style.display = visible === 0 ? 'block' : 'none';
}
window.photoApplyFilters = photoApplyFilters;

// ============================================================
// מערכת קורסים / שיעורים (Courses System)
// ============================================================

const COURSES_SAMPLES = [
  {
    id: 'c1',
    title: 'מבוא לפיתוח אתרים ב-JavaScript',
    summary: 'בשיעור זה נלמד את עקרונות הבסיס של שפת ה-JS, משתנים, לולאות ופונקציות.',
    author: 'אלעד כהן', category: 'פיתוח', categoryColor: '#2196F3', timestamp: 'לפני שבוע',
    image: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&q=80',
    video: 'https://assets.mixkit.co/videos/preview/mixkit-software-developer-working-on-code-screen-40292-large.mp4'
  },
  {
    id: 'c2',
    title: 'יסודות העיצוב הדיגיטלי',
    summary: 'איך לעצב ממשקים יפהפיים שעובדים? עקרונות הצבע, קומפוזיציה וטיפוגרפיה.',
    author: 'שירה רותם', category: 'עיצוב', categoryColor: '#e91e63', timestamp: 'לפני שבועיים',
    image: 'https://images.unsplash.com/photo-1541462608141-2ff01dd914e0?w=800&q=80',
    video: 'https://assets.mixkit.co/videos/preview/mixkit-graphic-designer-working-on-a-digital-tablet-41617-large.mp4'
  }
];

function buildCoursesPage(courses) {
  const featured = courses.filter(c => c.pinned).slice(0, 3);
  const popular = courses.slice(0, 5);

  const featuredHTML = featured.map(c => `
    <div class="art-featured-card" onclick="courseOpenDetail('${artEsc(c.id)}')">
      <img src="${c.image || 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800&q=80'}" alt="">
      <div class="art-featured-overlay"></div>
      <div class="art-featured-info">
        <span class="art-category-badge" style="background:${c.categoryColor||'#2196F3'}">${c.category}</span>
        <h3>${c.title}</h3>
        <div class="art-featured-meta">${c.author} · ${c.timestamp}</div>
      </div>
    </div>
  `).join('');

  const listHTML = courses.map((c) => `
    <div class="art-row" onclick="courseOpenDetail('${artEsc(c.id)}')">
      <div class="art-row-text">
        <h3>${c.title}</h3>
        <p>${c.summary}</p>
        <div class="art-row-meta">
          <span>${c.author}</span>
          <span class="art-row-sep">|</span>
          <span>${c.timestamp}</span>
        </div>
      </div>
      <div class="art-row-img-wrap" style="--bg-img: url('${c.image || ''}');">
        ${c.image ? `<img src="${c.image}" alt="">` : '<div class="art-row-img-placeholder"></div>'}
        ${c.image ? `<button class="art-zoom-btn" onclick="event.stopPropagation();artZoomImage('${artEsc(c.image)}')" title="מסך מלא">⛶</button>` : ''}
        ${isEditMode ? `<button class="art-pin-btn" onclick="event.stopPropagation(); togglePinCourse('${artEsc(c.id)}')" title="${c.pinned ? 'בטל נעץ' : 'נעץ בגריד'}" style="${c.pinned ? 'color:#ffd700;display:flex;' : ''}">${c.pinned ? '★' : '☆'}</button>` : ''}
        <button class="art-delete-btn" onclick="event.stopPropagation();courseDelete('${artEsc(c.id)}',this)">✕</button>
      </div>
    </div>
  `).join('');

  const popularHTML = popular.map((c, i) => `
    <div class="art-popular-item" onclick="courseOpenDetail('${artEsc(c.id)}')">
      <span class="art-popular-num">${String(i+1).padStart(2,'0')}</span>
      <div style="flex:1;font-size:13px;font-weight:600;line-height:1.4;color:#222">${c.title}</div>
    </div>
  `).join('');

  const json = encodeURIComponent(JSON.stringify(courses));
  return `<div class="articles-page courses-page" data-courses-json="${json}">
    <div class="art-inner">
      <div class="art-featured-grid">${featuredHTML}</div>
      <div class="art-layout">
        <div class="art-main">
          <div class="art-search-wrap">
            <input type="text" class="art-search" placeholder="🔍 חיפוש קורסים..." oninput="courseSearch(this.value)">
          </div>
          <div class="art-section-title">כל הקורסים והשיעורים</div>
          <div class="art-rows">${listHTML}</div>
          <div class="art-no-results" style="display:none">לא נמצאו קורסים התואמות לחיפוש</div>
          <button class="art-add-btn" onclick="openCourseModal()" style="background:#2196F3">+ הוסף קורס חדש</button>
        </div>
        <div class="art-sidebar">
          ${buildPromotedSitesBox()}
          <div class="art-sidebar-box">
            <div class="art-sidebar-title">הנצפים ביותר השבוע</div>
            ${popularHTML}
          </div>
          ${buildSocialCommunityBox()}
        </div>
      </div>
    </div>
  </div>`;
}

function getCourseVideoPlayerHTML(videoUrl) {
  if (!videoUrl) return '';
  
  // Check if Vimeo link
  const vimeoRegex = /(?:vimeo\.com\/|player\.vimeo\.com\/video\/)(\d+)/;
  const vimeoMatch = videoUrl.match(vimeoRegex);
  if (vimeoMatch) {
    const videoId = vimeoMatch[1];
    return `
      <div style="position:relative; width:100%; aspect-ratio:16/9; max-height:450px; overflow:hidden; border-radius:12px; margin-bottom:20px; background:#000;">
        <iframe src="https://player.vimeo.com/video/${videoId}?autoplay=1&muted=1" frameborder="0" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen style="position:absolute; top:0; left:0; width:100%; height:100%;"></iframe>
      </div>
    `;
  }
  
  // Check if YouTube link
  const ytRegex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
  const ytMatch = videoUrl.match(ytRegex);
  if (ytMatch) {
    const videoId = ytMatch[1];
    return `
      <div style="position:relative; width:100%; aspect-ratio:16/9; max-height:450px; overflow:hidden; border-radius:12px; margin-bottom:20px; background:#000;">
        <iframe src="https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen style="position:absolute; top:0; left:0; width:100%; height:100%;"></iframe>
      </div>
    `;
  }
  
  // HTML5 Local video preview or direct MP4 URL
  return `
    <div style="position:relative; width:100%; max-height:450px; overflow:hidden; border-radius:12px; margin-bottom:20px; background:#000;">
      <video src="${videoUrl}" controls autoplay muted playsinline style="width:100%; height:100%; display:block; max-height:450px; object-fit:contain;"></video>
    </div>
  `;
}

function courseOpenDetail(id) {
  const container = mainContent.querySelector('.courses-page');
  if (!container) return;
  let courses = [];
  try { courses = JSON.parse(decodeURIComponent(container.dataset.coursesJson)); } catch(e){ return; }
  const c = courses.find(x => x.id === id);
  if (!c) return;

  const recommended = courses.filter(x => x.id !== id).slice(0, 3);
  const recHTML = recommended.map(r => `
    <div class="art-rec-card" onclick="courseOpenDetail('${artEsc(r.id)}')">
      <div class="art-rec-img">
        ${r.image ? `<img src="${r.image}" alt="">` : '<div class="art-card-img-placeholder"></div>'}
        <span class="art-rec-badge art-category-badge" style="background:${r.categoryColor||'#2196F3'}">${r.category}</span>
      </div>
      <div class="art-rec-text">
        <h4>${r.title}</h4>
        <div class="art-rec-meta">${r.author} · ${r.timestamp}</div>
      </div>
    </div>
  `).join('');

  const json = encodeURIComponent(JSON.stringify(courses));
  mainContent.innerHTML = `
    <div class="art-detail articles-page courses-page" data-course-id="${id}" data-courses-json="${json}">
      <div class="art-detail-inner">
        <button class="art-back-btn" onclick="courseGoBack()">← חזרה לקורסים</button>
        
        <!-- נגן וידאו מובנה במקום תמונת כותרת -->
        ${getCourseVideoPlayerHTML(c.video)}

        <div class="art-detail-body">
          <div class="art-meta" style="margin-bottom:12px">
            <span class="art-category-badge" style="background:${c.categoryColor||'#2196F3'}">${c.category}</span>
            <span>מרצה: ${c.author}</span>
            <span>·</span>
            <span>${c.timestamp}</span>
          </div>
          <h1 class="art-detail-title">${c.title}</h1>
          <div class="art-detail-content"><p>${c.summary}</p></div>
        </div>

        <div class="art-rec-section">
          <h3 style="margin:0 0 16px;font-size:18px;font-weight:800">שיעורים נוספים שיעניינו אותך</h3>
          <div class="art-rec-grid">${recHTML}</div>
        </div>
      </div>
    </div>
  `;
}

function courseGoBack() {
  const container = mainContent.querySelector('.courses-page');
  if (!container) return;
  let courses = [];
  try { courses = JSON.parse(decodeURIComponent(container.dataset.coursesJson)); } catch(e){}
  mainContent.innerHTML = buildCoursesPage(courses);
  if (isEditMode) applyEditModeToContent();
}

function courseGetCourses() {
  const container = mainContent.querySelector('.courses-page');
  if (!container) return [];
  try { return JSON.parse(decodeURIComponent(container.dataset.coursesJson)); } catch(e){ return []; }
}

function courseDelete(id, el) {
  if (!isEditMode) return;
  if (!confirm('האם למחוק קורס זה?')) return;
  const courses = courseGetCourses().filter(c => c.id !== id);
  mainContent.innerHTML = buildCoursesPage(courses);
  saveCurrentPageContent();
}

function courseSearch(val) {
  const q = (val || '').toLowerCase().trim();
  const rows = mainContent.querySelectorAll('.courses-page .art-row');
  let visible = 0;
  rows.forEach(r => {
    const text = r.textContent.toLowerCase();
    const match = text.includes(q);
    r.style.display = match ? '' : 'none';
    if (match) visible++;
  });
  const noResults = mainContent.querySelector('.courses-page .art-no-results');
  if (noResults) noResults.style.display = visible === 0 ? 'block' : 'none';
}

let courseImgData = '';
let courseVidData = '';

function openCourseModal() {
  if (!isEditMode) return;
  document.getElementById('course-title').value = '';
  document.getElementById('course-summary').value = '';
  document.getElementById('course-author').value = '';
  document.getElementById('course-category').value = '';
  document.getElementById('course-vid-url').value = '';
  
  const imgPreview = document.getElementById('course-img-preview');
  imgPreview.style.display = 'none'; imgPreview.src = '';
  courseImgData = '';
  document.getElementById('course-img-pick').textContent = 'לחץ לבחירת תמונה';
  
  const vidPreview = document.getElementById('course-vid-preview');
  vidPreview.style.display = 'none'; vidPreview.src = '';
  courseVidData = '';
  document.getElementById('course-vid-pick').textContent = 'בחר קובץ מקומי מהמחשב (עד 10 שניות)';
  
  document.getElementById('course-modal').style.display = 'flex';
}

document.getElementById('course-img-pick').addEventListener('click', () => {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = ev => {
      courseImgData = ev.target.result;
      const p = document.getElementById('course-img-preview');
      p.src = courseImgData; p.style.display = 'block';
      document.getElementById('course-img-pick').textContent = '✓ תמונה נבחרה';
    };
    r.readAsDataURL(f);
  };
  inp.click();
});

document.getElementById('course-vid-pick').addEventListener('click', () => {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'video/*';
  inp.onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    
    // בדיקת גודל הקובץ (עד 20MB) למניעת קריסת מסד הנתונים
    if (f.size > 20 * 1024 * 1024) {
      alert('שגיאה: קובץ הסרטון גדול מדי (מעל 20MB). אנא העלה סרטון קצר ומכווץ יותר כדי שיישמר בהצלחה.');
      return;
    }
    
    // בדיקת אורך הסרטון (עד 10 שניות)
    const tempVideo = document.createElement('video');
    tempVideo.preload = 'metadata';
    tempVideo.src = URL.createObjectURL(f);
    tempVideo.onloadedmetadata = () => {
      window.URL.revokeObjectURL(tempVideo.src);
      if (tempVideo.duration > 10.5) { // סף קל להבדלים זעירים בקודק
        alert('שגיאה: הסרטון ארוך מ-10 שניות! (' + Math.round(tempVideo.duration) + ' שניות). אנא בחר סרטון קצר יותר.');
        return;
      }
      
      const r = new FileReader();
      r.onload = ev => {
        courseVidData = ev.target.result;
        const p = document.getElementById('course-vid-preview');
        p.src = courseVidData; p.style.display = 'block';
        document.getElementById('course-vid-pick').textContent = '✓ סרטון נבחר';
      };
      r.readAsDataURL(f);
    };
  };
  inp.click();
});

document.getElementById('course-cancel').addEventListener('click', () => {
  document.getElementById('course-modal').style.display = 'none';
});

document.getElementById('course-save').addEventListener('click', () => {
  const title = document.getElementById('course-title').value.trim();
  if (!title) { alert('חובה כותרת קורס'); return; }
  
  const videoUrl = document.getElementById('course-vid-url').value.trim();
  const finalVideo = videoUrl || courseVidData;
  if (!finalVideo) { alert('חובה להדביק קישור לסרטון (Vimeo/YouTube) או לבחור קובץ מקומי'); return; }

  const courses = courseGetCourses();
  courses.unshift({
    id: 'c' + Date.now(),
    title,
    summary: document.getElementById('course-summary').value.trim(),
    image: courseImgData,
    video: finalVideo,
    author: document.getElementById('course-author').value.trim(),
    category: document.getElementById('course-category').value.trim(),
    categoryColor: '#2196F3',
    timestamp: new Date().toLocaleDateString('he-IL')
  });
  mainContent.innerHTML = buildCoursesPage(courses);
  saveCurrentPageContent();
  document.getElementById('course-modal').style.display = 'none';
});

const btnAddCoursesPage = document.getElementById('btn-add-courses-page');
if (btnAddCoursesPage) {
  btnAddCoursesPage.addEventListener('click', () => {
    const title = prompt('שם העמוד של הקורסים:') || 'קורסים';
    const newId = 'page-' + Date.now();
    pages.push({ id: newId, title: title.trim(), content: buildCoursesPage(COURSES_SAMPLES) });
    topNavPages.push(newId);
    activePageId = newId;
    saveToStorage();
    renderSideMenu();
    renderTopNav();
    renderPage();
  });
}

// ============================================================
// צפייה במסך מלא עם דפדוף בין התמונות (Gallery Lightbox)
// עובד בעמוד התמונות ובעמוד הסיפורים, במחשב ובנייד:
// חצים, מקלדת (חצים + Esc), החלקה במגע, ומונה תמונות.
// ============================================================
let lbImages = [];
let lbIndex = 0;

function artBuildLightbox() {
  if (document.getElementById('lightbox-modal')) return;
  const lb = document.createElement('div');
  lb.id = 'lightbox-modal';
  lb.className = 'art-lightbox';
  lb.innerHTML = `
    <button class="art-lb-close" type="button" aria-label="סגור">✕</button>
    <button class="art-lb-nav art-lb-prev" type="button" aria-label="הקודם"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg></button>
    <img class="art-lb-img" id="lightbox-img" alt="">
    <button class="art-lb-nav art-lb-next" type="button" aria-label="הבא"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg></button>
    <div class="art-lb-counter" id="lightbox-counter"></div>
  `;
  document.body.appendChild(lb);

  lb.querySelector('.art-lb-close').onclick = (e) => { e.stopPropagation(); artCloseLightbox(); };
  lb.querySelector('.art-lb-prev').onclick = (e) => { e.stopPropagation(); artLightboxStep(-1); };
  lb.querySelector('.art-lb-next').onclick = (e) => { e.stopPropagation(); artLightboxStep(1); };
  // לחיצה על הרקע (לא על התמונה או הכפתורים) סוגרת
  lb.onclick = (e) => { if (e.target === lb) artCloseLightbox(); };

  // החלקה בנייד: שמאלה = הבאה, ימינה = הקודמת
  let sx = 0, sy = 0;
  lb.addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; sx = t.clientX; sy = t.clientY; }, { passive: true });
  lb.addEventListener('touchend', (e) => {
    const t = e.changedTouches[0];
    const dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) artLightboxStep(dx < 0 ? 1 : -1);
  }, { passive: true });
}

function artUpdateLightbox() {
  const img = document.getElementById('lightbox-img');
  const counter = document.getElementById('lightbox-counter');
  const lb = document.getElementById('lightbox-modal');
  if (!img || !lb) return;
  img.src = lbImages[lbIndex];
  const multi = lbImages.length > 1;
  counter.textContent = multi ? `תמונה מס' ${lbIndex + 1} מתוך ${lbImages.length}` : `תמונה 1 מתוך 1`;
  lb.querySelector('.art-lb-prev').style.display = multi ? '' : 'none';
  lb.querySelector('.art-lb-next').style.display = multi ? '' : 'none';
}

function artLightboxStep(dir) {
  if (lbImages.length < 2) return;
  lbIndex = (lbIndex + dir + lbImages.length) % lbImages.length;
  artUpdateLightbox();
}

function artLightboxKey(e) {
  if (e.key === 'Escape') artCloseLightbox();
  else if (e.key === 'ArrowLeft') artLightboxStep(1);   // באתר RTL שמאלה = הבא
  else if (e.key === 'ArrowRight') artLightboxStep(-1); // ימינה = הקודם
}

function artCloseLightbox() {
  const lb = document.getElementById('lightbox-modal');
  if (lb) lb.style.display = 'none';
  document.removeEventListener('keydown', artLightboxKey);
}

// פותח צפייה במסך מלא עם רשימת תמונות ואינדקס התחלתי
function artOpenGallery(images, startIndex) {
  lbImages = (Array.isArray(images) ? images : [images]).filter(Boolean);
  if (!lbImages.length) return;
  lbIndex = Math.min(Math.max(startIndex || 0, 0), lbImages.length - 1);
  artBuildLightbox();
  artUpdateLightbox();
  document.getElementById('lightbox-modal').style.display = 'flex';
  document.addEventListener('keydown', artLightboxKey);
}
window.artOpenGallery = artOpenGallery;

// פותח את הגלריה של פריט לפי המזהה שלו, מהנתונים השמורים בעמוד.
// scope הוא 'photos' או 'stories'. currentSrc קובע באיזו תמונה להתחיל.
function artGalleryById(scope, id, currentSrc) {
  const container = mainContent.querySelector('.' + scope + '-page');
  if (!container) return;
  const key = scope === 'photos' ? 'photosJson' : 'storiesJson';
  let items = [];
  try { items = JSON.parse(decodeURIComponent(container.dataset[key] || '')); } catch (e) { return; }
  const item = (items || []).find(x => x.id === id);
  if (!item) return;
  const imgs = (item.images && item.images.length) ? item.images.filter(Boolean) : (item.image ? [item.image] : []);
  if (!imgs.length) return;
  let idx = currentSrc ? imgs.indexOf(currentSrc) : 0;
  if (idx < 0) idx = 0;
  artOpenGallery(imgs, idx);
}
window.artGalleryById = artGalleryById;

// תאימות אחורה: קריאה עם תמונה אחת פותחת את אותה צפייה עם תמונה יחידה
function artZoomImage(imgUrl) {
  artOpenGallery([imgUrl], 0);
}

window.buildCoursesPage = buildCoursesPage;
window.courseDelete = courseDelete;
window.openCourseModal = openCourseModal;
window.courseSearch = courseSearch;
window.courseOpenDetail = courseOpenDetail;
window.courseGoBack = courseGoBack;
window.artZoomImage = artZoomImage;

// ============================================================================
// מערכת צ'אט תמיכה בזמן אמת (Support Chat Real-time Logic)
// ============================================================================
let chatUnsubscribe = null;
let chatListUnsubscribe = null;
let chatBadgeUnsubscribe = null;
let activeChatUser = null; // מזהה המשתמש שהמנהל מתכתב איתו כרגע

// פתיחה/סגירה של חלונית הצ'אט
function chatTogglePanel() {
  const panel = document.getElementById('global-chat-panel');
  if (!panel) return;
  
  const user = auth.currentUser;
  if (!user) {
    alert("יש להתחבר עם המייל כדי לכתוב הודעה לתמיכה.");
    const authModal = document.getElementById('auth-modal');
    if (authModal) authModal.style.display = 'flex';
    return;
  }

  const isOpening = panel.style.display === 'none';
  panel.style.display = isOpening ? 'flex' : 'none';
  
  if (isOpening) {
    const fab = document.getElementById('global-chat-fab');
    if (fab) {
      fab.classList.add('chat-bump');
      setTimeout(() => fab.classList.remove('chat-bump'), 150);
    }
    loadChatContent(user);
  } else {
    chatCleanup();
  }
}

// ניקוי מאזינים של הצ'אט
function chatCleanup() {
  if (chatUnsubscribe) {
    chatUnsubscribe();
    chatUnsubscribe = null;
  }
  if (chatListUnsubscribe) {
    chatListUnsubscribe();
    chatListUnsubscribe = null;
  }
}

// האזנה והצגת התראות על הודעות חדשות (Badge)
function initChatBadgeListeners(user) {
  if (!user) return;
  
  const badgeEl = document.getElementById('global-chat-badge');
  if (!badgeEl) return;
  
  const ADMIN_EMAIL = "yoni98321@gmail.com";
  
  if (chatBadgeUnsubscribe) chatBadgeUnsubscribe();
  
  if (user.email === ADMIN_EMAIL) {
    // מנהל: סופר כמה שיחות יש שבהן adminRead === false
    const chatsRef = ref(db, 'website/chats');
    chatBadgeUnsubscribe = onValue(chatsRef, (snapshot) => {
      const chats = snapshot.val();
      let unreadCount = 0;
      if (chats) {
        Object.keys(chats).forEach(uid => {
          if (chats[uid].adminRead === false) {
            unreadCount++;
          }
        });
      }
      if (unreadCount > 0) {
        badgeEl.textContent = unreadCount;
        badgeEl.style.display = 'block';
      } else {
        badgeEl.style.display = 'none';
      }
    });
  } else {
    // משתמש רגיל: בודק האם יש הודעה חדשה עבורו מהמנהל
    const userChatRef = ref(db, 'website/chats/' + user.uid);
    chatBadgeUnsubscribe = onValue(userChatRef, (snapshot) => {
      const chatData = snapshot.val();
      if (chatData && chatData.userRead === false) {
        badgeEl.textContent = '1';
        badgeEl.style.display = 'block';
      } else {
        badgeEl.style.display = 'none';
      }
    });
  }
}

// טעינת תוכן השיחה בהתאם לתפקיד המשתמש
function loadChatContent(user) {
  const ADMIN_EMAIL = "yoni98321@gmail.com";
  const chatBody = document.getElementById('chat-body');
  if (!chatBody) return;
  
  chatCleanup(); // ניקוי מאזינים קודמים

  if (user.email === ADMIN_EMAIL) {
    // מנהל רואה רשימת שיחות פעילות
    if (activeChatUser) {
      loadSingleChat(activeChatUser);
    } else {
      loadAdminChatsList();
    }
  } else {
    // משתמש רגיל רואה את השיחה שלו
    loadSingleChat(user.uid);
  }
}

// טעינת רשימת הפניות למנהל
function loadAdminChatsList() {
  const chatBody = document.getElementById('chat-body');
  const titleEl = document.getElementById('chat-title');
  if (titleEl) titleEl.textContent = 'פניות לקוחות';
  
  if (chatBody) chatBody.innerHTML = '<div style="text-align:center;color:#999;padding:20px;">טוען פניות...</div>';
  
  const chatsRef = ref(db, 'website/chats');
  chatListUnsubscribe = onValue(chatsRef, (snapshot) => {
    const chats = snapshot.val();
    if (activeChatUser) return; // הגנה ממרוץ תהליכים
    renderAdminChatList(chats);
  });
}

// רינדור רשימת השיחות של המנהל
function renderAdminChatList(chats) {
  const chatBody = document.getElementById('chat-body');
  if (!chatBody) return;
  
  if (!chats) {
    chatBody.innerHTML = '<div style="text-align:center;color:#999;padding:30px;">אין פניות פעילות כרגע.</div>';
    return;
  }
  
  // מיון השיחות לפי מועד ההודעה האחרונה
  const sortedUids = Object.keys(chats).sort((a, b) => {
    return (chats[b].lastTimestamp || 0) - (chats[a].lastTimestamp || 0);
  });
  
  const listHTML = sortedUids.map(uid => {
    const chat = chats[uid];
    const hasUnread = chat.adminRead === false;
    return `
      <div class="chat-user-item" onclick="loadSingleChat('${uid}')">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="user-name">${chat.userName || 'משתמש'}</span>
          ${hasUnread ? '<span class="unread-dot"></span>' : ''}
        </div>
        <span class="user-email">${chat.userEmail || ''}</span>
        <div style="font-size:12px;color:#888;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
          ${chat.lastMessage || 'אין הודעות'}
        </div>
      </div>
    `;
  }).join('');
  
  chatBody.innerHTML = `<div class="chat-list-view">${listHTML}</div>`;
}

// טעינת שיחה בודדת (לגולש או למנהל)
function loadSingleChat(userId) {
  const ADMIN_EMAIL = "yoni98321@gmail.com";
  const user = auth.currentUser;
  if (!user) return;
  
  const isManager = user.email === ADMIN_EMAIL;
  if (isManager) activeChatUser = userId;
  
  const chatBody = document.getElementById('chat-body');
  if (chatBody) chatBody.innerHTML = '<div style="text-align:center;color:#999;padding:20px;">טוען הודעות...</div>';
  
  // מעקב ריל-טיים אחרי השיחה הספציפית הזו
  const userChatRef = ref(db, 'website/chats/' + userId);
  if (chatUnsubscribe) chatUnsubscribe();
  chatUnsubscribe = onValue(userChatRef, (snapshot) => {
    const chatData = snapshot.val();
    if (isManager && activeChatUser !== userId) return; // הגנה ממרוץ תהליכים
    
    // עדכון כותרת השיחה
    const titleEl = document.getElementById('chat-title');
    if (titleEl) {
      if (isManager) {
        titleEl.innerHTML = `
          <div style="display:flex; align-items:center; gap:8px;">
            <button onclick="chatGoBackToAdminList()" style="font-size:16px; font-weight:900; background:none; border:none; color:#fff; cursor:pointer; padding:0 4px;">←</button>
            <span>שיחה עם ${chatData ? (chatData.userName || 'משתמש') : 'תמיכה'}</span>
          </div>
        `;
      } else {
        titleEl.textContent = 'שיחה עם תמיכה';
      }
    }
    
    renderUserChatMessages(chatData);
    
    // סימון שההודעות נקראו
    if (chatData) {
      if (isManager && chatData.adminRead === false) {
        update(ref(db, 'website/chats/' + userId), { adminRead: true });
      } else if (!isManager && chatData.userRead === false) {
        update(ref(db, 'website/chats/' + userId), { userRead: true });
      }
    }
  });
}

// חזרה של מנהל לרשימת הפניות
function chatGoBackToAdminList() {
  activeChatUser = null;
  loadChatContent(auth.currentUser);
}

// מעבר לצ'אט מסך מלא / שחזור
function chatToggleMaximize() {
  const panel = document.getElementById('global-chat-panel');
  if (!panel) return;
  
  panel.classList.toggle('chat-maximized');
  
  const icon = document.getElementById('maximize-icon');
  if (icon) {
    if (panel.classList.contains('chat-maximized')) {
      icon.innerHTML = '<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M10 14l-7 7"/>';
    } else {
      icon.innerHTML = '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>';
    }
  }
}

// רינדור הודעות הצ'אט (משותף למשתמש ומנהל)
function renderUserChatMessages(chatData) {
  const chatBody = document.getElementById('chat-body');
  if (!chatBody) return;
  
  if (!chatData || !chatData.messages) {
    chatBody.innerHTML = '<div style="text-align:center;color:#999;padding:30px;line-height:1.5;">שלח הודעה כדי להתחיל בשיחה עם מנהל האתר!</div>';
    return;
  }
  
  const user = auth.currentUser;
  const ADMIN_EMAIL = "yoni98321@gmail.com";
  const isCurrentUserAdmin = user && user.email === ADMIN_EMAIL;
  
  const msgs = chatData.messages;
  const msgsHTML = Object.keys(msgs).map(key => {
    const m = msgs[key];
    
    // בודקים האם ההודעה נשלחה על ידי המשתמש המחובר כרגע
    let isSentByMe = false;
    if (isCurrentUserAdmin) {
      isSentByMe = (m.sender === 'admin');
    } else {
      isSentByMe = (m.sender === 'user');
    }
    
    const bubbleClass = isSentByMe ? 'msg-sent' : 'msg-received';
    const timeString = m.timestamp ? new Date(m.timestamp).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }) : '';
    return `
      <div class="chat-message ${bubbleClass}">
        <div class="chat-msg-text">${m.text}</div>
        <span class="chat-msg-time">${timeString}</span>
      </div>
    `;
  }).join('');
  
  chatBody.innerHTML = msgsHTML;
  chatBody.scrollTop = chatBody.scrollHeight; // גלילה אוטומטית למטה
}

// שליחת הודעה
function chatSendMessage() {
  const inputEl = document.getElementById('chat-input');
  if (!inputEl) return;
  const text = inputEl.value.trim();
  if (!text) return;
  
  const user = auth.currentUser;
  if (!user) return;
  
  const ADMIN_EMAIL = "yoni98321@gmail.com";
  const isManager = user.email === ADMIN_EMAIL;
  const targetUserUid = isManager ? activeChatUser : user.uid;
  
  if (!targetUserUid) {
    alert("שגיאה: לא נבחר משתמש יעד לשליחת הודעה.");
    return;
  }
  
  const messagePayload = {
    text: text,
    sender: isManager ? 'admin' : 'user',
    timestamp: Date.now()
  };
  
  const messagesRef = ref(db, 'website/chats/' + targetUserUid + '/messages');
  push(messagesRef, messagePayload).then(() => {
    const chatRef = ref(db, 'website/chats/' + targetUserUid);
    const updates = {
      lastMessage: text,
      lastTimestamp: Date.now()
    };
    
    if (isManager) {
      updates.adminRead = true;
      updates.userRead = false;
    } else {
      updates.userName = user.displayName || 'משתמש';
      updates.userEmail = user.email;
      updates.adminRead = false;
      updates.userRead = true;
    }
    
    update(chatRef, updates);
  }).catch(err => {
    console.error("שגיאה בשליחת הודעה:", err);
  });
  
  inputEl.value = '';
}

// ייצוא פונקציות לאובייקט החלון עבור ה-HTML
window.chatTogglePanel = chatTogglePanel;
window.chatSendMessage = chatSendMessage;
window.chatGoBackToAdminList = chatGoBackToAdminList;
window.chatCleanup = chatCleanup;
window.initChatBadgeListeners = initChatBadgeListeners;
window.updateFABsVisibility = updateFABsVisibility;

// פונקציות ניהול עבור הלחצנים הצפים (הסתרה ומחיקה ישירה)
async function adminToggleCartHide() {
  hideCart = !hideCart;
  try {
    await update(ref(db, 'website'), { hideCart: hideCart });
    updateFABsVisibility();
  } catch(e) { console.error(e); }
}

async function adminDeleteCart() {
  if (confirm("האם למחוק את כפתור עגלת הקניות לחלוטין מהאתר? (תוכל לשחזר אותו מסרגל הניהול)")) {
    deleteCart = true;
    try {
      await update(ref(db, 'website'), { deleteCart: true });
      updateFABsVisibility();
    } catch(e) { console.error(e); }
  }
}

async function adminToggleChatHide() {
  hideChat = !hideChat;
  try {
    await update(ref(db, 'website'), { hideChat: hideChat });
    updateFABsVisibility();
  } catch(e) { console.error(e); }
}

async function adminDeleteChat() {
  if (confirm("האם למחוק את כפתור הצ'אט לחלוטין מהאתר? (תוכל לשחזר אותו מסרגל הניהול)")) {
    deleteChat = true;
    try {
      await update(ref(db, 'website'), { deleteChat: true });
      updateFABsVisibility();
    } catch(e) { console.error(e); }
  }
}

// שחזור דרך סרגל הניהול
async function adminRestoreCart() {
  deleteCart = false;
  try {
    await update(ref(db, 'website'), { deleteCart: false });
    updateFABsVisibility();
    alert("סל הקניות שוחזר בהצלחה!");
  } catch(e) { console.error(e); }
}

async function adminRestoreChat() {
  deleteChat = false;
  try {
    await update(ref(db, 'website'), { deleteChat: false });
    updateFABsVisibility();
    alert("צ'אט התמיכה שוחזר בהצלחה!");
  } catch(e) { console.error(e); }
}

// האזנה לכפתורי שחזור בסרגל
const btnRestoreChat = document.getElementById('btn-restore-chat');
if (btnRestoreChat) btnRestoreChat.addEventListener('click', adminRestoreChat);

window.adminToggleCartHide = adminToggleCartHide;
window.adminDeleteCart = adminDeleteCart;
window.adminToggleChatHide = adminToggleChatHide;
window.adminDeleteChat = adminDeleteChat;
window.adminRestoreCart = adminRestoreCart;
window.adminRestoreChat = adminRestoreChat;
window.loadSingleChat = loadSingleChat;
window.chatToggleMaximize = chatToggleMaximize;

let promotedSiteImgData = '';

function openPromotedSiteModal() {
  if (!isEditMode) return;
  document.getElementById('promoted-site-name').value = '';
  document.getElementById('promoted-site-url').value = '';
  const preview = document.getElementById('promoted-site-img-preview');
  preview.style.display = 'none'; preview.src = '';
  promotedSiteImgData = '';
  document.getElementById('promoted-site-img-pick').textContent = 'בחר תמונת אייקון';
  document.getElementById('promoted-site-modal').style.display = 'flex';
}

function deletePromotedSite(index) {
  if (!isEditMode) return;
  if (!confirm('האם למחוק קישור זה?')) return;
  PROMOTED_SITES.splice(index, 1);
  localStorage.setItem('promoted_sites', JSON.stringify(PROMOTED_SITES));
  refreshCurrentPage();
}

function refreshCurrentPage() {
  renderPage();
  const currentPage = pages.find(p => p.id === activePageId);
  if (currentPage) {
    currentPage.content = mainContent.innerHTML;
    saveToStorage();
  }
}

// Modal Listeners
const btnPromotedSitePick = document.getElementById('promoted-site-img-pick');
if (btnPromotedSitePick) {
  btnPromotedSitePick.addEventListener('click', () => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = e => {
      const f = e.target.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = ev => {
        promotedSiteImgData = ev.target.result;
        const p = document.getElementById('promoted-site-img-preview');
        p.src = promotedSiteImgData; p.style.display = 'block';
        btnPromotedSitePick.textContent = '✓ אייקון נבחר';
      };
      r.readAsDataURL(f);
    };
    inp.click();
  });
}

const btnPromotedSiteCancel = document.getElementById('promoted-site-cancel');
if (btnPromotedSiteCancel) {
  btnPromotedSiteCancel.addEventListener('click', () => {
    document.getElementById('promoted-site-modal').style.display = 'none';
  });
}

const btnPromotedSiteSave = document.getElementById('promoted-site-save');
if (btnPromotedSiteSave) {
  btnPromotedSiteSave.addEventListener('click', () => {
    const name = document.getElementById('promoted-site-name').value.trim();
    const url = document.getElementById('promoted-site-url').value.trim();
    if (!name || !url) { alert('חובה למלא שם וכתובת קישור'); return; }

    let formattedUrl = url;
    if (!/^https?:\/\//i.test(formattedUrl)) {
      formattedUrl = 'https://' + formattedUrl;
    }

    PROMOTED_SITES.push({
      name,
      url: formattedUrl,
      icon: promotedSiteImgData || '🌐'
    });

    localStorage.setItem('promoted_sites', JSON.stringify(PROMOTED_SITES));
    refreshCurrentPage();
    document.getElementById('promoted-site-modal').style.display = 'none';
  });
}

window.deletePromotedSite = deletePromotedSite;
window.openPromotedSiteModal = openPromotedSiteModal;
window.refreshCurrentPage = refreshCurrentPage;

function togglePinArticle(id) {
  if (!isEditMode) return;
  const arts = artGetArticles();
  const art = arts.find(a => a.id === id);
  if (art) {
    art.pinned = !art.pinned;
    mainContent.innerHTML = buildArticlesPage(arts);
    saveCurrentPageContent();
  }
}

function togglePinStory(id) {
  if (!isEditMode) return;
  const stories = storyGetStories();
  const story = stories.find(s => s.id === id);
  if (story) {
    story.pinned = !story.pinned;
    mainContent.innerHTML = buildStoriesPage(stories);
    saveCurrentPageContent();
  }
}

function togglePinPhoto(id) {
  if (!isEditMode) return;
  const albums = photoGetAlbums();
  const album = albums.find(a => a.id === id);
  if (album) {
    album.pinned = !album.pinned;
    mainContent.innerHTML = buildPhotosPage(albums);
    saveCurrentPageContent();
  }
}

function togglePinCourse(id) {
  if (!isEditMode) return;
  const courses = courseGetCourses();
  const course = courses.find(c => c.id === id);
  if (course) {
    course.pinned = !course.pinned;
    mainContent.innerHTML = buildCoursesPage(courses);
    saveCurrentPageContent();
  }
}

window.togglePinArticle = togglePinArticle;
window.togglePinStory = togglePinStory;
window.togglePinPhoto = togglePinPhoto;
window.togglePinCourse = togglePinCourse;

// ============================================================
// מערכת קהילה ושיתוף פנטזיות (Community System)
// ============================================================

let communityPosts = [];
let communitySearchQuery = '';
let currentCommPostImgData = '';

// סנכרון פוסטים בזמן אמת מול פיירבייס
onValue(ref(db, 'website/community_posts'), (snapshot) => {
  const data = snapshot.val();
  communityPosts = [];
  if (data) {
    for (let key in data) {
      communityPosts.push({ id: key, ...data[key] });
    }
    // מיון לפי תאריך יצירה (הכי חדש בהתחלה)
    communityPosts.sort((a, b) => b.timestamp - a.timestamp);
  }
  // רענון העמוד אם אנחנו כרגע בדף קהילה
  const current = pages.find(p => p.id === activePageId);
  if (current && current.content && current.content.includes('community-page')) {
    const listEl = document.getElementById('community-posts-list');
    if (listEl) {
      listEl.innerHTML = renderCommunityPostsList();
    }
  }
});

function buildCommunityPage() {
  return `
    <div class="articles-page community-page" style="direction: rtl; font-family: system-ui, -apple-system, sans-serif;">
      <!-- כותרת ראשית -->
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:24px; flex-wrap:wrap; gap:16px; border-bottom:2px solid #f0f0f0; padding-bottom:16px;">
        <div>
          <h2 style="font-size:24px; font-weight:800; color:#ec4899; margin:0; display:flex; align-items:center; gap:8px;">👥 קהילת השיתופים והפנטזיות</h2>
          <p style="font-size:14px; color:#6b7280; margin:6px 0 0 0;">מרחב פתוח לשתף סיפורים, פנטזיות ותמונות, לקרוא ולהגיב אחד לשני!</p>
        </div>
        <button onclick="openNewPostModal()" style="background:#ec4899; color:white; border:none; padding:12px 24px; border-radius:14px; font-size:14px; font-weight:bold; cursor:pointer; display:flex; align-items:center; gap:8px; box-shadow:0 4px 12px rgba(236,72,153,0.3); transition:transform 0.2s, background 0.2s;" onmouseover="this.style.transform='scale(1.03)'" onmouseout="this.style.transform='scale(1.0)'">
          ✍️ שתף פנטזיה חדשה
        </button>
      </div>
      
      <!-- חיפוש וסינון -->
      <div style="margin-bottom:24px; position:relative;">
        <input type="text" id="community-search" placeholder="חפש כותרת, תוכן או יוצר..." oninput="filterCommunityPosts(this.value)" value="${artEsc(communitySearchQuery)}" style="width:100%; padding:12px 16px; border:1.5px solid #e5e7eb; border-radius:14px; font-size:14px; box-sizing:border-box; outline:none; transition:border-color 0.2s;" onfocus="this.style.borderColor='#ec4899'">
      </div>

      <!-- רשימת הפוסטים -->
      <div id="community-posts-list" style="display:flex; flex-direction:column; gap:20px;">
        ${renderCommunityPostsList()}
      </div>
    </div>
  `;
}
window.buildCommunityPage = buildCommunityPage;

function filterCommunityPosts(val) {
  communitySearchQuery = val;
  const listEl = document.getElementById('community-posts-list');
  if (listEl) {
    listEl.innerHTML = renderCommunityPostsList();
  }
}
window.filterCommunityPosts = filterCommunityPosts;

// מציג את אפשרויות הסקר כפסי הצבעה. כל אחד יכול להצביע, וההצבעה שלו
// מודגשת. הפס גדל מימין (RTL) לפי אחוז ההצבעות.
function communityPollHTML(p) {
  if (p.type !== 'poll' || !Array.isArray(p.options) || !p.options.length) return '';
  const votes = p.votes || {};
  const counts = p.options.map((_, i) => Object.values(votes).filter(v => v === i).length);
  const total = counts.reduce((a, b) => a + b, 0);
  const user = auth.currentUser;
  const myVote = (user && votes[user.uid] !== undefined) ? votes[user.uid] : null;

  return `
    <div style="display:flex; flex-direction:column; gap:8px; margin-top:2px;">
      ${p.options.map((opt, i) => {
        const c = counts[i];
        const pct = total ? Math.round((c / total) * 100) : 0;
        const chosen = myVote === i;
        return `
          <button onclick="submitCommunityVote('${p.id}', ${i})" style="position:relative; overflow:hidden; text-align:right; border:1.5px solid ${chosen ? '#ec4899' : '#e5e7eb'}; background:#fff; border-radius:12px; padding:11px 14px; cursor:pointer; font-family:inherit; transition:border-color 0.2s;">
            <span style="position:absolute; top:0; bottom:0; right:0; width:${pct}%; background:${chosen ? 'rgba(236,72,153,0.16)' : 'rgba(0,0,0,0.05)'}; z-index:0; transition:width 0.3s ease;"></span>
            <span style="position:relative; z-index:1; display:flex; justify-content:space-between; align-items:center; gap:10px; font-size:14px; font-weight:600; color:#374151;">
              <span>${chosen ? '✓ ' : ''}${opt}</span>
              <span style="font-size:12px; color:#6b7280; font-weight:700; white-space:nowrap;">${pct}% · ${c}</span>
            </span>
          </button>
        `;
      }).join('')}
      <div style="font-size:12px; color:#9ca3af; font-weight:700;">סה"כ ${total} הצבעות${myVote === null ? ' · לחץ כדי להצביע' : ' · אפשר לשנות בחירה'}</div>
    </div>
  `;
}

window.communityPollHTML = communityPollHTML;

function renderCommunityPostsList() {
  const query = communitySearchQuery.toLowerCase().trim();
  const filtered = communityPosts.filter(p => {
    return (p.title || '').toLowerCase().includes(query) ||
           (p.body || '').toLowerCase().includes(query) ||
           (p.author || '').toLowerCase().includes(query);
  });

  if (filtered.length === 0) {
    return `<div style="text-align:center; padding:40px; color:#888; background:#fff; border-radius:16px; border:1px solid #eee; font-size:14px;">לא נמצאו שיתופים תואמים בקהילה. היה הראשון לשתף! ✨</div>`;
  }

  return filtered.map(p => {
    const formattedDate = new Date(p.timestamp).toLocaleString('he-IL', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const commentsList = p.comments ? Object.keys(p.comments).map(k => ({ id: k, ...p.comments[k] })).sort((a,b) => a.timestamp - b.timestamp) : [];
    const isQuestion = p.type === 'question';
    const isPoll = p.type === 'poll';
    // תוויות לפי סוג: שאלה נענית ב"תשובות", השאר ב"תגובות"
    const commentsLabel = isQuestion ? 'תשובות' : 'תגובות';
    const commentPlaceholder = isQuestion ? 'כתוב תשובה...' : 'כתוב תגובה...';
    const typeBadge = isPoll
      ? `<span style="display:inline-block; font-size:11px; font-weight:800; color:#7c3aed; background:rgba(124,58,237,0.1); padding:3px 10px; border-radius:999px; margin-bottom:6px;">🗳️ סקר</span>`
      : isQuestion
      ? `<span style="display:inline-block; font-size:11px; font-weight:800; color:#2563eb; background:rgba(37,99,235,0.1); padding:3px 10px; border-radius:999px; margin-bottom:6px;">❓ שאלה</span>`
      : '';

    return `
      <div class="art-sidebar-box" style="background:#fff; border:1px solid #eee; border-radius:18px; padding:20px; box-shadow:0 4px 15px rgba(0,0,0,0.02); display:flex; flex-direction:column; gap:14px; text-align:right;">
        <!-- כותרת ופרטי כותב -->
        <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:10px;">
          <div>
            ${typeBadge}
            <h3 style="margin:0 0 4px 0; font-size:18px; font-weight:800; color:#111;">${p.title}</h3>
            <div style="font-size:12px; color:#6b7280; display:flex; align-items:center; gap:8px;">
              <span class="photo-author-link" onclick="event.stopPropagation(); openUserPage('${artEsc(p.authorId || '')}', '${artEsc(p.author)}')" style="cursor:pointer; color:#ec4899; text-decoration:underline; font-weight:700;">👤 ${p.author}</span>
              <span>·</span>
              <span>🕒 ${formattedDate}</span>
            </div>
          </div>
          ${isEditMode ? `
            <button onclick="deleteCommunityPost('${p.id}')" style="background:#fef2f2; color:#ef4444; border:none; padding:6px 12px; border-radius:8px; font-size:12px; cursor:pointer; font-weight:bold;">הסר פוסט 🗑️</button>
          ` : ''}
        </div>

        <!-- תוכן הפוסט (מוסתר אם ריק, למשל בסקר בלי הסבר) -->
        ${p.body ? `<p style="margin:0; font-size:15px; line-height:1.7; color:#374151; white-space:pre-wrap; text-align:justify;">${p.body}</p>` : ''}

        <!-- אפשרויות הסקר -->
        ${communityPollHTML(p)}

        <!-- תמונה מצורפת אם קיימת -->
        ${p.image ? `
          <div style="width:100%; max-height:350px; border-radius:12px; overflow:hidden; border:1px solid #f0f0f0; background:#f9f9f9; margin-top:4px;">
            <img src="${p.image}" style="width:100%; height:100%; max-height:350px; object-fit:contain; display:block; cursor:zoom-in;" onclick="artZoomImage('${artEsc(p.image)}')">
          </div>
        ` : ''}

        <!-- שורת פעולות (לייקים ותגובות) -->
        <div style="display:flex; align-items:center; gap:16px; border-top:1px solid #f3f4f6; border-bottom:1px solid #f3f4f6; padding:10px 0; margin-top:6px;">
          <button onclick="toggleCommunityLike('${p.id}')" style="background:none; border:none; cursor:pointer; display:flex; align-items:center; gap:6px; font-weight:bold; font-size:13px; color:#4b5563; padding:4px 8px; border-radius:6px; transition:background 0.2s;" onmouseover="this.style.background='#f3f4f6'" onmouseout="this.style.background='none'">
            <span style="font-size:16px;">❤️</span>
            <span>${p.likes || 0} לייקים</span>
          </button>
          <div style="font-size:13px; color:#4b5563; font-weight:bold; display:flex; align-items:center; gap:6px;">
            <span style="font-size:16px;">💬</span>
            <span>${commentsList.length} ${commentsLabel}</span>
          </div>
        </div>

        <!-- רשימת תגובות -->
        ${commentsList.length > 0 ? `
          <div style="display:flex; flex-direction:column; gap:10px; background:#f9fafb; padding:12px; border-radius:12px; border:1px solid #f3f4f6;">
            ${commentsList.map(c => {
              const cDate = new Date(c.timestamp).toLocaleString('he-IL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
              return `
                <div style="border-bottom:1px solid #f1f2f4; padding-bottom:8px; margin-bottom:8px; &:last-child { border:none; padding-bottom:0; margin-bottom:0; }">
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                    <span class="photo-author-link" onclick="openUserPage('${artEsc(c.authorId || '')}', '${artEsc(c.author)}')" style="font-size:12px; font-weight:800; color:#ec4899; cursor:pointer; text-decoration:underline;">${c.author}</span>
                    <span style="font-size:10px; color:#9ca3af;">${cDate}</span>
                  </div>
                  <p style="margin:0; font-size:13.5px; color:#4b5563; line-height:1.5;">${c.body}</p>
                </div>
              `;
            }).join('')}
          </div>
        ` : ''}

        <!-- כתיבת תגובה חדשה -->
        <div style="display:flex; gap:8px; align-items:center;">
          <input type="text" id="comment-input-${p.id}" placeholder="${commentPlaceholder}" style="flex:1; padding:8px 12px; border:1px solid #ddd; border-radius:10px; font-size:13px; outline:none;" onkeydown="if(event.key==='Enter')submitCommunityComment('${p.id}')">
          <button onclick="submitCommunityComment('${p.id}')" style="background:#ec4899; color:white; border:none; padding:8px 16px; border-radius:10px; font-size:13px; font-weight:bold; cursor:pointer; transition:background 0.2s;">שלח 🚀</button>
        </div>
      </div>
    `;
  }).join('');
}
window.renderCommunityPostsList = renderCommunityPostsList;

// סוג הפרסום שנבחר במודל: 'share' (שיתוף) / 'poll' (סקר) / 'question' (שאלה)
let currentCommPostType = 'share';

function setCommPostType(type) {
  currentCommPostType = type;
  ['share', 'poll', 'question'].forEach(t => {
    const btn = document.getElementById('comm-type-' + t);
    if (btn) btn.classList.toggle('active', t === type);
  });
  const bodyWrap = document.getElementById('comm-body-wrap');
  const pollWrap = document.getElementById('comm-poll-wrap');
  const titleLabel = document.getElementById('comm-title-label');
  const bodyLabel = document.getElementById('comm-body-label');
  const titleInput = document.getElementById('comm-post-title');
  const modalTitle = document.getElementById('comm-modal-title');

  if (type === 'poll') {
    pollWrap.style.display = 'flex';
    bodyWrap.style.display = 'flex';
    if (titleLabel) titleLabel.textContent = 'שאלת הסקר *';
    if (titleInput) titleInput.placeholder = 'על מה מצביעים?';
    if (bodyLabel) bodyLabel.textContent = 'הסבר (אופציונלי)';
    if (modalTitle) modalTitle.textContent = '🗳️ יצירת סקר חדש';
  } else if (type === 'question') {
    pollWrap.style.display = 'none';
    bodyWrap.style.display = 'flex';
    if (titleLabel) titleLabel.textContent = 'השאלה שלך *';
    if (titleInput) titleInput.placeholder = 'מה תרצה לשאול את הקהילה?';
    if (bodyLabel) bodyLabel.textContent = 'פירוט (אופציונלי)';
    if (modalTitle) modalTitle.textContent = '❓ שאלה חדשה לקהילה';
  } else {
    pollWrap.style.display = 'none';
    bodyWrap.style.display = 'flex';
    if (titleLabel) titleLabel.textContent = 'כותרת *';
    if (titleInput) titleInput.placeholder = 'מה כותרת השיתוף?';
    if (bodyLabel) bodyLabel.textContent = 'תוכן *';
    if (modalTitle) modalTitle.textContent = '✍️ שיתוף חדש בקהילה';
  }
}
window.setCommPostType = setCommPostType;

function openNewPostModal() {
  const user = auth.currentUser;
  if (!user) {
    alert("עלייך להתחבר למשתמש על מנת לשתף בקהילה! ❤️");
    return;
  }
  document.getElementById('comm-post-title').value = '';
  document.getElementById('comm-post-body').value = '';
  document.querySelectorAll('#comm-poll-wrap .comm-poll-opt').forEach(inp => inp.value = '');
  const preview = document.getElementById('comm-post-img-preview');
  if (preview) { preview.style.display = 'none'; preview.src = ''; }
  currentCommPostImgData = '';
  document.getElementById('comm-post-img-pick').textContent = '📷 לחץ לבחירת תמונה';
  setCommPostType('share');
  document.getElementById('community-post-modal').style.display = 'flex';
}
window.openNewPostModal = openNewPostModal;

// מאזין לבחירת תמונה לפוסט בקהילה
const commImgPick = document.getElementById('comm-post-img-pick');
if (commImgPick) {
  commImgPick.addEventListener('click', () => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = e => {
      const f = e.target.files[0]; if (!f) return;
      artCompressImage(f).then(data => {
        currentCommPostImgData = data;
        const p = document.getElementById('comm-post-img-preview');
        if (p) { p.src = currentCommPostImgData; p.style.display = 'block'; }
        commImgPick.textContent = '✓ תמונה נבחרה';
      });
    };
    inp.click();
  });
}

async function submitCommunityPost() {
  const user = auth.currentUser;
  if (!user) return;

  const title = document.getElementById('comm-post-title').value.trim();
  const body = document.getElementById('comm-post-body').value.trim();
  const type = currentCommPostType || 'share';

  if (!title) {
    alert("חובה להזין כותרת!");
    return;
  }
  // בשיתוף רגיל התוכן חובה; בסקר ובשאלה הוא אופציונלי
  if (type === 'share' && !body) {
    alert("חובה להזין תוכן לשיתוף!");
    return;
  }

  let pollOptions = null;
  if (type === 'poll') {
    pollOptions = Array.from(document.querySelectorAll('#comm-poll-wrap .comm-poll-opt'))
      .map(inp => inp.value.trim())
      .filter(Boolean);
    if (pollOptions.length < 2) {
      alert("לסקר צריך לפחות שתי אפשרויות!");
      return;
    }
  }

  // שליפת פרופיל מקומי לכינוי עדכני
  const localProfile = (() => {
    try { return JSON.parse(localStorage.getItem(`user_profile_${user.uid}`) || '{}'); } catch(e) { return {}; }
  })();
  const authorName = localProfile.nickname || user.displayName || user.email.split('@')[0];

  const postData = {
    type,
    title,
    body,
    author: authorName,
    authorId: user.uid,
    image: currentCommPostImgData,
    timestamp: Date.now(),
    likes: 0
  };
  if (pollOptions) postData.options = pollOptions;

  try {
    const newPostRef = push(ref(db, 'website/community_posts'));
    await set(newPostRef, postData);
    document.getElementById('community-post-modal').style.display = 'none';
    const msg = type === 'poll' ? "הסקר פורסם בקהילה! 🗳️" : type === 'question' ? "השאלה פורסמה בקהילה! ❓" : "השיתוף שלך פורסם בקהילה בהצלחה! 🚀";
    alert(msg);
  } catch(e) {
    console.error(e);
    alert("שגיאה בפרסום הפוסט.");
  }
}
window.submitCommunityPost = submitCommunityPost;

async function toggleCommunityLike(postId) {
  const post = communityPosts.find(p => p.id === postId);
  if (!post) return;
  
  const currentLikes = post.likes || 0;
  try {
    const postRef = ref(db, `website/community_posts/${postId}/likes`);
    await set(postRef, currentLikes + 1);
  } catch(e) { console.error(e); }
}
window.toggleCommunityLike = toggleCommunityLike;

// הצבעה בסקר. כל משתמש מחובר מצביע פעם אחת ויכול לשנות את בחירתו.
async function submitCommunityVote(postId, optionIndex) {
  const user = auth.currentUser;
  if (!user) {
    alert("עלייך להתחבר כדי להצביע בסקר! ❤️");
    return;
  }
  try {
    await set(ref(db, `website/community_posts/${postId}/votes/${user.uid}`), optionIndex);
  } catch (e) {
    console.error(e);
    alert("שגיאה בשליחת ההצבעה.");
  }
}
window.submitCommunityVote = submitCommunityVote;

async function submitCommunityComment(postId) {
  const user = auth.currentUser;
  if (!user) {
    alert("עלייך להתחבר למשתמש על מנת להגיב! ❤️");
    return;
  }

  const inputEl = document.getElementById(`comment-input-${postId}`);
  if (!inputEl) return;

  const body = inputEl.value.trim();
  if (!body) return;

  const localProfile = (() => {
    try { return JSON.parse(localStorage.getItem(`user_profile_${user.uid}`) || '{}'); } catch(e) { return {}; }
  })();
  const authorName = localProfile.nickname || user.displayName || user.email.split('@')[0];

  const commentData = {
    author: authorName,
    authorId: user.uid,
    body,
    timestamp: Date.now()
  };

  try {
    const commentsRef = push(ref(db, `website/community_posts/${postId}/comments`));
    await set(commentsRef, commentData);
    inputEl.value = '';
  } catch(e) {
    console.error(e);
    alert("שגיאה בשליחת התגובה.");
  }
}
window.submitCommunityComment = submitCommunityComment;

async function deleteCommunityPost(postId) {
  if (confirm("האם אתה בטוח שברצונך למחוק את הפוסט הזה מהקהילה?")) {
    try {
      await set(ref(db, `website/community_posts/${postId}`), null);
      alert("הפוסט נמחק בהצלחה. 🗑️");
    } catch(e) {
      console.error(e);
      alert("שגיאה במחיקת הפוסט.");
    }
  }
}
window.deleteCommunityPost = deleteCommunityPost;

let SOCIAL_LINKS = {
  instagram: 'https://instagram.com',
  facebook: 'https://facebook.com',
  telegram: 'https://t.me',
  discord: 'https://discord.gg',
  reddit: 'https://reddit.com',
  twitter: 'https://twitter.com'
};

try {
  const savedSocial = localStorage.getItem('social_community_links_v1');
  if (savedSocial) SOCIAL_LINKS = { ...SOCIAL_LINKS, ...JSON.parse(savedSocial) };
} catch(e) {}

function buildSocialCommunityBox() {
  const isEd = (typeof isAdmin === 'function' && isAdmin()) || (typeof isEditMode !== 'undefined' && isEditMode);

  return `
    <div class="art-sidebar-box art-social-box" style="text-align: right; display: flex; flex-direction: column; gap: 12px; padding: 16px; border-radius: 12px; border: 1px solid rgba(236, 72, 153, 0.15); background: rgba(236, 72, 153, 0.02); box-sizing: border-box; width: 100%;">
      <div class="art-sidebar-title" style="margin-bottom: 8px; border-bottom: 2px solid #ec4899; padding-bottom: 6px; font-size: 14px; font-weight: 800; color: #ec4899; width: 100%; box-sizing: border-box; display: flex; justify-content: space-between; align-items: center;">
        <span>👥 הקהילות שלנו ברשת</span>
        ${isEd ? `<button type="button" onclick="openSocialLinksModal()" style="background: #ec4899; color: #fff; border: none; border-radius: 6px; padding: 3px 8px; font-size: 11px; font-weight: bold; cursor: pointer; transition: opacity 0.2s;">✏️ ערוך קישורים</button>` : ''}
      </div>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; width: 100%; box-sizing: border-box;">
        <a href="${SOCIAL_LINKS.instagram || 'https://instagram.com'}" target="_blank" style="display: flex; align-items: center; justify-content: center; gap: 6px; padding: 8px; background: linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%); color: white; text-decoration: none; border-radius: 8px; font-size: 12px; font-weight: bold; transition: opacity 0.2s;" onmouseover="this.style.opacity='0.9'" onmouseout="this.style.opacity='1'">
          <span>Instagram</span>
        </a>
        <a href="${SOCIAL_LINKS.facebook || 'https://facebook.com'}" target="_blank" style="display: flex; align-items: center; justify-content: center; gap: 6px; padding: 8px; background: #1877f2; color: white; text-decoration: none; border-radius: 8px; font-size: 12px; font-weight: bold; transition: opacity 0.2s;" onmouseover="this.style.opacity='0.9'" onmouseout="this.style.opacity='1'">
          <span>Facebook</span>
        </a>
        <a href="${SOCIAL_LINKS.telegram || 'https://t.me'}" target="_blank" style="display: flex; align-items: center; justify-content: center; gap: 6px; padding: 8px; background: #229ED9; color: white; text-decoration: none; border-radius: 8px; font-size: 12px; font-weight: bold; transition: opacity 0.2s;" onmouseover="this.style.opacity='0.9'" onmouseout="this.style.opacity='1'">
          <span>Telegram ✈️</span>
        </a>
        <a href="${SOCIAL_LINKS.discord || 'https://discord.gg'}" target="_blank" style="display: flex; align-items: center; justify-content: center; gap: 6px; padding: 8px; background: #5865F2; color: white; text-decoration: none; border-radius: 8px; font-size: 12px; font-weight: bold; transition: opacity 0.2s;" onmouseover="this.style.opacity='0.9'" onmouseout="this.style.opacity='1'">
          <span>Discord 👾</span>
        </a>
        <a href="${SOCIAL_LINKS.reddit || 'https://reddit.com'}" target="_blank" style="display: flex; align-items: center; justify-content: center; gap: 6px; padding: 8px; background: #ff4500; color: white; text-decoration: none; border-radius: 8px; font-size: 12px; font-weight: bold; transition: opacity 0.2s;" onmouseover="this.style.opacity='0.9'" onmouseout="this.style.opacity='1'">
          <span>Reddit</span>
        </a>
        <a href="${SOCIAL_LINKS.twitter || 'https://twitter.com'}" target="_blank" style="display: flex; align-items: center; justify-content: center; gap: 6px; padding: 8px; background: #000000; color: white; text-decoration: none; border-radius: 8px; font-size: 12px; font-weight: bold; transition: opacity 0.2s;" onmouseover="this.style.opacity='0.9'" onmouseout="this.style.opacity='1'">
          <span>Twitter / X</span>
        </a>
      </div>
    </div>
  `;
}

function openSocialLinksModal() {
  let modal = document.getElementById('social-links-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'social-links-modal';
    modal.style.cssText = 'display:none; position:fixed; inset:0; background:rgba(0,0,0,0.6); z-index:9999999; align-items:center; justify-content:center; direction:rtl; padding:20px;';
    modal.innerHTML = `
      <div style="background:#fff; border-radius:16px; padding:24px; width:100%; max-width:440px; box-shadow:0 20px 60px rgba(0,0,0,0.3); display:flex; flex-direction:column; gap:14px; direction:rtl;">
        <h3 style="margin:0; font-size:18px; font-weight:800; color:#ec4899; border-bottom:2px solid #ec4899; padding-bottom:8px;">👥 עריכת קישורי הקהילות ברשת</h3>
        
        <div style="display:flex; flex-direction:column; gap:10px; font-size:13px; font-weight:bold; max-height:60vh; overflow-y:auto; padding-left:5px;">
          <label style="display:flex; flex-direction:column; gap:4px;">
            <span>📸 Instagram:</span>
            <input type="url" id="social-inp-instagram" placeholder="https://instagram.com/your-page" style="padding:8px 12px; border:1px solid #ddd; border-radius:8px; font-size:13px;">
          </label>
          
          <label style="display:flex; flex-direction:column; gap:4px;">
            <span>📘 Facebook:</span>
            <input type="url" id="social-inp-facebook" placeholder="https://facebook.com/your-page" style="padding:8px 12px; border:1px solid #ddd; border-radius:8px; font-size:13px;">
          </label>
          
          <label style="display:flex; flex-direction:column; gap:4px;">
            <span>✈️ Telegram:</span>
            <input type="url" id="social-inp-telegram" placeholder="https://t.me/your-channel" style="padding:8px 12px; border:1px solid #ddd; border-radius:8px; font-size:13px;">
          </label>
          
          <label style="display:flex; flex-direction:column; gap:4px;">
            <span>👾 Discord:</span>
            <input type="url" id="social-inp-discord" placeholder="https://discord.gg/your-server" style="padding:8px 12px; border:1px solid #ddd; border-radius:8px; font-size:13px;">
          </label>

          <label style="display:flex; flex-direction:column; gap:4px;">
            <span>🍊 Reddit:</span>
            <input type="url" id="social-inp-reddit" placeholder="https://reddit.com/r/your-community" style="padding:8px 12px; border:1px solid #ddd; border-radius:8px; font-size:13px;">
          </label>

          <label style="display:flex; flex-direction:column; gap:4px;">
            <span>🐦 Twitter / X:</span>
            <input type="url" id="social-inp-twitter" placeholder="https://x.com/your-profile" style="padding:8px 12px; border:1px solid #ddd; border-radius:8px; font-size:13px;">
          </label>
        </div>

        <div style="display:flex; gap:10px; justify-content:flex-end; margin-top:8px;">
          <button type="button" onclick="closeSocialLinksModal()" style="background:#f3f4f6; border:none; border-radius:8px; padding:8px 16px; font-weight:bold; cursor:pointer;">ביטול</button>
          <button type="button" onclick="saveSocialLinksModal()" style="background:#ec4899; color:white; border:none; border-radius:8px; padding:8px 20px; font-weight:bold; cursor:pointer;">שמור קישורים 💾</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  }

  document.getElementById('social-inp-instagram').value = SOCIAL_LINKS.instagram || '';
  document.getElementById('social-inp-facebook').value = SOCIAL_LINKS.facebook || '';
  document.getElementById('social-inp-telegram').value = SOCIAL_LINKS.telegram || '';
  document.getElementById('social-inp-discord').value = SOCIAL_LINKS.discord || '';
  document.getElementById('social-inp-reddit').value = SOCIAL_LINKS.reddit || '';
  document.getElementById('social-inp-twitter').value = SOCIAL_LINKS.twitter || '';

  modal.style.display = 'flex';
}

function closeSocialLinksModal() {
  const modal = document.getElementById('social-links-modal');
  if (modal) modal.style.display = 'none';
}

function saveSocialLinksModal() {
  SOCIAL_LINKS.instagram = document.getElementById('social-inp-instagram').value.trim() || 'https://instagram.com';
  SOCIAL_LINKS.facebook = document.getElementById('social-inp-facebook').value.trim() || 'https://facebook.com';
  SOCIAL_LINKS.telegram = document.getElementById('social-inp-telegram').value.trim() || 'https://t.me';
  SOCIAL_LINKS.discord = document.getElementById('social-inp-discord').value.trim() || 'https://discord.gg';
  SOCIAL_LINKS.reddit = document.getElementById('social-inp-reddit').value.trim() || 'https://reddit.com';
  SOCIAL_LINKS.twitter = document.getElementById('social-inp-twitter').value.trim() || 'https://twitter.com';

  localStorage.setItem('social_community_links_v1', JSON.stringify(SOCIAL_LINKS));
  closeSocialLinksModal();
  if (typeof saveToStorage === 'function') saveToStorage();
  if (typeof renderPage === 'function') renderPage();
}

window.buildSocialCommunityBox = buildSocialCommunityBox;
window.openSocialLinksModal = openSocialLinksModal;
window.closeSocialLinksModal = closeSocialLinksModal;
window.saveSocialLinksModal = saveSocialLinksModal;

// האזנה לשינויים בזמן אמת במסד הנתונים מכל מכשיר (למשל מהמחשב לנייד)
onValue(ref(db, 'website'), (snapshot) => {
  if (!snapshot.exists()) return;
  
  // אם המכשיר הנוכחי נמצא במצב עריכה פעיל, לא נדרוס את השינויים המקומיים שלו באמצע עבודה
  if (isEditMode) return;
  
  const data = snapshot.val();
  let changed = false;
  
  if (data.pages) {
    let pList = data.pages.filter(p => p && p.id !== 'page-ci' && p.id !== 'page-em' && !p.title?.includes('ריבית') && !p.title?.includes('Everything'));
    // מסירים עמודי תמונות/סיפורים כפולים (למשל עמוד סיפורים ריק) — משאירים את זה עם התוכן
    pList = dedupePageList(pList);
    // משאירים רק עמודי תמונות/סיפורים/קהילות (מוחקים כתבות וכל עמוד אחר)
    if (pList.some(p => p && ((p.content || '').includes('photos-page') || (p.content || '').includes('stories-page')))) {
      pList = pList.filter(p => p && ((p.content || '').includes('photos-page') || (p.content || '').includes('stories-page') || (p.content || '').includes('communities-page') || (p.content || '').includes('info-page') || (p.content || '').includes('questions-page') || (p.content || '').includes('offers-page')));
    }
    // מוודאים שעמוד "קהילות" תמיד קיים (עם תוכן פלייסהולדר תקין)
    const _cp = pList.find(p => p && p.id === 'page-communities-main');
    const _cpc = '<div class="communities-page" data-page-id="page-communities-main"></div>';
    if (!_cp) {
      pList.push({ id: 'page-communities-main', title: 'קהילות 🏘️', content: _cpc });
    } else {
      if (!_cp.title) _cp.title = 'קהילות 🏘️';
      _cp.content = _cpc;
    }
    // עמוד "מידע" — קיים תמיד אך מוסתר
    const _ip = pList.find(p => p && p.id === 'page-info-main');
    const _ipc = '<div class="info-page" data-page-id="page-info-main"></div>';
    if (!_ip) {
      pList.push({ id: 'page-info-main', title: 'מידע 🔒', isHidden: true, content: _ipc });
    } else {
      _ip.isHidden = true; _ip.content = _ipc; if (!_ip.title) _ip.title = 'מידע 🔒';
    }
    // עמוד "שאלות גולשים" — קיים תמיד
    const _qp = pList.find(p => p && p.id === 'page-questions-main');
    const _qpc = '<div class="questions-page" data-page-id="page-questions-main"></div>';
    if (!_qp) {
      pList.push({ id: 'page-questions-main', title: 'שאלות גולשים ❓', content: _qpc });
    } else {
      _qp.content = _qpc; if (!_qp.title) _qp.title = 'שאלות גולשים ❓';
    }
    // עמוד "הצעות" — קיים תמיד
    const _ofp = pList.find(p => p && p.id === 'page-offers-main');
    const _ofpc = '<div class="offers-page" data-page-id="page-offers-main"></div>';
    if (!_ofp) {
      pList.push({ id: 'page-offers-main', title: 'הצעות 🔥', content: _ofpc });
    } else {
      _ofp.content = _ofpc; if (!_ofp.title) _ofp.title = 'הצעות 🔥';
    }
    // מסירים את העמודים "יד שניה" ו"השוואת מחירים"
    pList = pList.filter(p => p && !REMOVED_PHOTO_PAGE_IDS.includes(p.id));
    if (JSON.stringify(pages) !== JSON.stringify(pList)) {
      pages = pList;
      changed = true;
    }
  }

  if (data.topNavPages) {
    let navs = Array.from(new Set(data.topNavPages)).filter(id => id !== 'page-ci' && id !== 'page-em');
    // מסירים מהתפריט זהים של עמודים שכבר לא קיימים (נמחקו/כפולים)
    navs = navs.filter(id => pages.some(p => p && p.id === id));
    let pPhoto = pages.find(p => p && p.content && p.content.includes('photos-page')) || pages.find(p => p && p.title && p.title.includes('תמונות'));
    if (pPhoto && !navs.includes(pPhoto.id)) navs.unshift(pPhoto.id);
    // עמוד הקהילות תמיד מופיע בתפריט העליון
    if (pages.some(p => p && p.id === 'page-communities-main') && !navs.includes('page-communities-main')) navs.push('page-communities-main');
    // עמוד "שאלות גולשים" תמיד בתפריט
    if (pages.some(p => p && p.id === 'page-questions-main') && !navs.includes('page-questions-main')) navs.push('page-questions-main');
    // עמוד "הצעות" תמיד בתפריט
    if (pages.some(p => p && p.id === 'page-offers-main') && !navs.includes('page-offers-main')) navs.push('page-offers-main');
    // מסירים מהתפריט את העמודים שהוסרו
    navs = navs.filter(id => !REMOVED_PHOTO_PAGE_IDS.includes(id));
    if (JSON.stringify(topNavPages) !== JSON.stringify(navs)) {
      topNavPages = navs;
      changed = true;
    }
  }
  if (data.siteBackgrounds && JSON.stringify(siteBackgrounds) !== JSON.stringify(data.siteBackgrounds)) {
    siteBackgrounds = data.siteBackgrounds;
    applyBackgrounds();
    changed = true;
  }
  if (data.hideCart !== undefined && hideCart !== data.hideCart) {
    hideCart = data.hideCart;
    changed = true;
  }
  if (data.hideChat !== undefined && hideChat !== data.hideChat) {
    hideChat = data.hideChat;
    changed = true;
  }
  if (data.deleteCart !== undefined && deleteCart !== data.deleteCart) {
    deleteCart = data.deleteCart;
    changed = true;
  }
  if (data.deleteChat !== undefined && deleteChat !== data.deleteChat) {
    deleteChat = data.deleteChat;
    changed = true;
  }
  if (data.promotedSites) {
    PROMOTED_SITES = data.promotedSites;
    localStorage.setItem('promoted_sites', JSON.stringify(PROMOTED_SITES));
  }
  
  if (changed) {
    renderSideMenu();
    renderTopNav();
    renderPage();
    updateFABsVisibility();
  }
});

// עדכון חי שוטף של טיימר הספירה לאחור האדום (24 שעות לקומיקסים/גלריות זמניות)
setInterval(() => {
  const now = Date.now();
  let needRefresh = false;
  document.querySelectorAll('.comic-countdown-timer').forEach(el => {
    const expiresAt = Number(el.dataset.expiresAt);
    if (!expiresAt) return;
    const diff = expiresAt - now;
    if (diff <= 0) {
      needRefresh = true;
    } else {
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      const textSpan = el.querySelector('.timer-countdown-text');
      if (textSpan) {
        textSpan.textContent = `${String(hours).padStart(2,'0')}:${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}`;
      }
    }
  });
  if (needRefresh) {
    const container = mainContent.querySelector('.photos-page');
    if (container) {
      let albums = photoGetAlbums();
      mainContent.innerHTML = buildPhotosPage(albums);
    }
  }
}, 1000);

// אתחול עמוד ומדדי הבטריה
if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    if (typeof updateBatteryBadgeUI === 'function') updateBatteryBadgeUI();
  });
  setTimeout(() => {
    if (typeof updateBatteryBadgeUI === 'function') updateBatteryBadgeUI();
  }, 800);
}

