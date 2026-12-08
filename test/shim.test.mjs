// בדיקת שכבות התאימות (fb/*.js) כאילו רצות בדפדפן, מול wrangler dev מקומי
const BASE = process.env.BASE || 'http://127.0.0.1:8787';
const u = new URL(BASE);
const mem = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };
globalThis.localStorage = mem(); globalThis.sessionStorage = mem();
globalThis.location = { origin: u.origin, protocol: u.protocol, host: u.host, href: u.origin + '/' };
const realFetch = globalThis.fetch;
globalThis.fetch = (p, o) => realFetch(typeof p === 'string' && p.startsWith('/') ? BASE + p : p, o);

const { initializeApp } = await import('../fb/firebase-app.js');
const A = await import('../fb/firebase-auth.js');
const D = await import('../fb/firebase-database.js');
let fails = 0;
const ok = (c, n, x) => { console.log((c ? '✓ ' : '✗ ') + n + (c ? '' : ' ' + JSON.stringify(x ?? ''))); if (!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const app = initializeApp({ apiKey: 'x' });
const auth = A.getAuth(app);
const db = D.getDatabase(app);
const states = [];
A.onAuthStateChanged(auth, u => states.push(u ? u.uid : null));
await sleep(200);
ok(states[0] === null, 'initial auth state is signed-out', states);

await A.signInAnonymously(auth);
ok(auth.currentUser && auth.currentUser.isAnonymous, 'signInAnonymously');
const anonUid = auth.currentUser.uid;
const email = `s${Date.now()}@example.com`;
await A.linkWithCredential(auth.currentUser, A.EmailAuthProvider.credential(email, 'pass1234'));
ok(auth.currentUser.uid === anonUid && !auth.currentUser.isAnonymous && auth.currentUser.email === email, 'linkWithCredential keeps uid', auth.currentUser);
await A.updateProfile(auth.currentUser, { displayName: 'יוני' });
ok(auth.currentUser.displayName === 'יוני', 'updateProfile');
const tok = await auth.currentUser.getIdToken();
ok(typeof tok === 'string' && tok.split('.').length === 3, 'getIdToken');
ok(auth.currentUser.metadata.creationTime, 'metadata');
const uid = auth.currentUser.uid;

// DB
const pRef = D.ref(db, `website/users/${uid}/profile`);
const seen = [];
const unsub = D.onValue(pRef, s => seen.push(s.val()), e => seen.push('ERR ' + e.code));
await sleep(300);
await D.set(pRef, { name: 'יוני', age: 30 });
await sleep(300);
ok(seen.some(v => v && v.name === 'יוני'), 'onValue gets set value', seen);
await D.update(pRef, { age: 31, 'tags/a': true });
await sleep(300);
const last = seen[seen.length - 1];
ok(last && last.age === 31 && last.tags.a === true, 'update multi-path', seen);
const g = await D.get(D.child(pRef, 'name'));
ok(g.exists() && g.val() === 'יוני' && g.key === 'name', 'get + child + snapshot', g.val());
unsub();

// push + forEach order
const lc = D.ref(db, 'website/live_chat');
const k1 = D.push(lc, { name: 'א', uid, text: 'ראשון', timestamp: Date.now() });
await k1;
const k2 = await D.push(lc, { name: 'ב', uid, text: 'שני', timestamp: Date.now() });
const snap = await D.get(lc);
const order = []; snap.forEach(c => { order.push(c.key); });
ok(order.indexOf(k1.key) > -1 && order.indexOf(k1.key) < order.indexOf(k2.key), 'push keys ordered', order);

// transaction on counter with rule (+1 only)
const cRef = D.ref(db, 'website/item_likes/test-' + Date.now());
const t1 = await D.runTransaction(cRef, n => (n || 0) + 1);
const t2 = await D.runTransaction(cRef, n => (n || 0) + 1);
ok(t1.committed && t2.committed && t2.snapshot.val() === t1.snapshot.val() + 1, 'runTransaction', [t1.snapshot.val(), t2.snapshot.val()]);
await D.set(cRef, D.increment(1));
ok((await D.get(cRef)).val() === t2.snapshot.val() + 1, 'increment()');

// permission denied
let err = null;
try { await D.set(D.ref(db, 'website/pages'), []); } catch (e) { err = e; }
ok(err && err.code === 'PERMISSION_DENIED', 'permission denied error code', err && err.code);

// כתיבה שנדחתה: המאזין חוזר לערך שבשרת (לא נשארת תצוגה מקומית של משהו שלא נשמר)
const pgRef = D.ref(db, 'website/pages');
const pgSeen = [];
const unPg = D.onValue(pgRef, s => pgSeen.push(JSON.stringify(s.val())));
await sleep(400);
const orig = pgSeen[pgSeen.length - 1];
try { await D.set(pgRef, [{ id: 'hack' }]); } catch (e) {}
await sleep(200);
ok(pgSeen.some(v => v.includes('hack')) && pgSeen[pgSeen.length - 1] === orig, 'rejected write is reverted for listeners', pgSeen.slice(-3));
unPg();

// auth switch: sign out → private read denied
await A.signOut(auth);
await sleep(300);
ok(auth.currentUser === null && states[states.length - 1] === null, 'signOut');
err = null;
try { await D.get(D.ref(db, `website/users/${uid}`)); } catch (e) { err = e; }
ok(err && err.code === 'PERMISSION_DENIED', 'after signOut private read denied', err && err.code);
await A.signInWithEmailAndPassword(auth, email, 'pass1234');
await sleep(300);
const priv = await D.get(D.ref(db, `website/users/${uid}`));
ok(priv.exists(), 'after login private read works');
err = null;
try { await A.signInWithEmailAndPassword(auth, email, 'wrong'); } catch (e) { err = e; }
ok(err && err.code === 'auth/invalid-credential', 'wrong password code', err && err.code);

console.log(fails ? `\n${fails} FAILED` : '\nall passed');
process.exit(fails ? 1 : 0);
