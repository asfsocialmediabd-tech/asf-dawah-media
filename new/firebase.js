// Connects the pages to Firebase. Loaded only on the real site, never in the sample.
const V = 'https://www.gstatic.com/firebasejs/10.12.2/firebase-';
const [{initializeApp}, A, F] = await Promise.all([import(V + 'app.js'), import(V + 'auth.js'), import(V + 'firestore.js')]);
const S = Store, app = initializeApp(CONFIG.firebase), auth = A.getAuth(app);
const db = F.initializeFirestore(app, {localCache: F.persistentLocalCache({tabManager: F.persistentMultipleTabManager()})});
auth.languageCode = 'bn';
if (CONFIG.emulator) { A.connectAuthEmulator(auth, 'http://127.0.0.1:9099', {disableWarnings: true}); F.connectFirestoreEmulator(db, '127.0.0.1', 8080); }

const col = n => F.collection(db, n), ref = (n, id) => F.doc(db, n, id), clean = d => { const {id, ...x} = d; return x; };
const thisMonth = () => Core.iso(new Date()).slice(0, 7);
let subs = [], parts = {};
const stop = () => { subs.forEach(f => f()); subs = []; parts = {}; S.loaded = {}; };
function watch(name, q, put) {
  subs.push(F.onSnapshot(q, {includeMetadataChanges: true}, snap => {
    if (!snap.metadata.fromCache) S.loaded[name] = true;
    if (snap.docChanges && !snap.docChanges().length && S.loaded[name + 'Put']) { S.changed(); return; }
    S.loaded[name + 'Put'] = true;
    put(snap.docs ? snap.docs.map(d => ({...d.data(), id: d.id})) : snap.data()); S.changed();
  }, err => { console.warn(name, err.code); S.loaded[name] = true; S.changed(); }));
}
// Work arrives from three small questions instead of reading the whole database each time.
const tasks = name => list => { parts[name] = new Map(list.map(t => [t.id, t])); merge(); };
const merge = () => { const all = new Map(); Object.values(parts).forEach(m => m.forEach((t, id) => all.set(id, t))); S.tasks = [...all.values()]; };

function open() {
  stop();
  watch('settings', ref('config', 'siteSettings'), d => S.raw = d || {});
  watch('works', col('portfolio'), l => S.works = l.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')));
  watch('shows', col('memberPortfolio'), l => S.shows = l.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')));
  if (S.auth === 'in') {
    watch('users', col('users'), l => { S.users = l; S.me = l.find(u => u.id === S.me.id) || S.me; });
    watch('recent', F.query(col('tasks'), F.where('month', '>=', Core.addMonths(thisMonth(), -2))), tasks('recent'));
    watch('production', F.query(col('tasks'), F.where('isPipeline', '==', true)), tasks('production'));
    watch('mine', F.query(col('tasks'), F.where('uid', '==', S.me.id)), tasks('mine'));
    if (S.can('data')) { watch('trash', F.query(col('trash'), F.orderBy('at', 'desc'), F.limit(100)), l => S.trash = l); watch('log', F.query(col('activity'), F.orderBy('at', 'desc'), F.limit(100)), l => S.log = l); }
    else watch('trash', F.query(col('trash'), F.where('by', '==', S.me.id)), l => S.trash = l.sort((a, b) => b.at.localeCompare(a.at)));
  } else {
    watch('profiles', col('publicProfiles'), l => S.profiles = l);
    watch('stats', F.query(col('publicStats'), F.orderBy('month', 'desc'), F.limit(12)), l => S.stats = Object.fromEntries(l.map(x => [x.id, x])));
  }
}
let mine;
A.onAuthStateChanged(auth, user => {
  mine?.(); S.account = user && {email: user.email, name: user.displayName || '', photo: user.photoURL || '', google: user.providerData.some(p => p.providerId === 'google.com')};
  if (!user) { S.auth = 'out'; S.me = null; S.users = []; S.tasks = []; open(); return S.changed(); }
  let was;
  mine = F.onSnapshot(ref('users', user.uid), d => {
    if (!d.exists() && d.metadata.fromCache) return;
    S.me = d.exists() ? {...d.data(), id: d.id} : null;
    S.auth = !S.me ? 'new' : S.me.approved || S.me.role === 'superadmin' ? 'in' : 'pending';
    const now = S.auth + S.me?.role + S.can('data'); if (now !== was) { was = now; open(); }
    S.changed();
  }, () => { S.auth = 'pending'; open(); S.changed(); });
});

// The public pages never read e-mail addresses or single entries. A manager's browser keeps a small public copy:
// name, role, bio and photo, plus the month's totals.
let timer;
S.on(() => {
  if (!S.isStaff || !['users', 'recent', 'production'].every(k => S.loaded[k])) return;
  clearTimeout(timer); timer = setTimeout(share, 4000);
});
let sent = {}, seen;
async function share() {
  if (!S.isStaff) return;
  if (!seen) { seen = {}; const [p, s] = await Promise.all([F.getDocs(col('publicProfiles')), F.getDocs(F.query(col('publicStats'), F.orderBy('month', 'desc'), F.limit(3)))]); p.forEach(d => seen['p' + d.id] = JSON.stringify(sort(d.data()))); s.forEach(d => seen['s' + d.id] = JSON.stringify(sort(d.data()))); }
  const b = F.writeBatch(db); let n = 0; sent = {...seen};
  const put = (k, name, id, data) => { const j = JSON.stringify(sort(data)); if (sent[k] !== j) { sent[k] = j; b.set(ref(name, id), data); n++; } };
  const people = S.people, ids = new Set(people.map(u => 'p' + u.id));
  for (const u of people) put('p' + u.id, 'publicProfiles', u.id, {name: u.name || '', designation: u.designation || '', bio: u.bio || '', photo: u.photo || '', sortOrder: u.sortOrder || 999});
  for (const k of Object.keys(sent)) if (k[0] === 'p' && !ids.has(k)) { b.delete(ref('publicProfiles', k.slice(1))); delete sent[k]; n++; }
  for (const i of [0, -1]) { const m = Core.addMonths(thisMonth(), i); put('s' + m, 'publicStats', m, {month: m, ...S.month(m), ...(i === 0 && S.settings.homeShow.pending ? {open: Object.fromEntries(people.map(u => [u.id, openOf(u.id)]))} : {})}); }
  if (n) try { await b.commit(); seen = sent; } catch (e) { console.warn('public copy', e.code); seen = null; }
}
const sort = o => o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.keys(o).sort().map(k => [k, sort(o[k])])) : o;

S.io = {
  DEL: F.deleteField(),
  create: async (n, data) => { const r = F.doc(col(n)); await settle(F.setDoc(r, data)); return r.id; },
  createMany: async (n, list) => { const b = F.writeBatch(db), ids = list.map(d => { const r = F.doc(col(n)); b.set(r, d); return r.id; }); await settle(b.commit()); return ids; },
  update: (n, id, up) => { if (n === 'tasks') for (const [k, m] of Object.entries(parts)) if (/^m\d/.test(k) && m.has(id)) m.set(id, apply(m.get(id), up)); /* months read once do not update by themselves */ return settle(F.updateDoc(ref(n, id), up)); },
  move: async (n, id, title) => {
    const d = await F.getDoc(ref(n, id)); if (!d.exists()) return;
    const b = F.writeBatch(db); b.set(ref('trash', id), {col: n, title, data: d.data(), by: auth.currentUser.uid, at: new Date().toISOString()}); b.delete(ref(n, id));
    await settle(b.commit()); for (const m of Object.values(parts)) m.delete(id); merge(); S.changed();
  },
  restore: async x => { const b = F.writeBatch(db); b.set(ref(x.col, x.id), x.data); b.delete(ref('trash', x.id)); await settle(b.commit()); },
  saveSettings: up => settle(F.setDoc(ref('config', 'siteSettings'), up, {merge: true})),
  loadMonth: async ym => { if (parts['m' + ym] || ym >= Core.addMonths(thisMonth(), -2)) return; tasks('m' + ym)([]); const s = await F.getDocs(F.query(col('tasks'), F.where('month', '==', ym))); tasks('m' + ym)(s.docs.map(d => ({...d.data(), id: d.id}))); S.changed(); },
  backup: async () => { const out = {}; for (const n of ['users', 'tasks', 'config', 'meetings', 'portfolio', 'memberPortfolio', 'trash', 'activity']) out[n] = (await F.getDocs(col(n))).docs.map(d => ({id: d.id, ...d.data()})); return out; },
  login: (email, pass) => A.signInWithEmailAndPassword(auth, email, pass),
  google: () => A.signInWithPopup(auth, new A.GoogleAuthProvider()),
  forgot: email => A.sendPasswordResetEmail(auth, email),
  signup: async (email, pass, profile) => { await A.createUserWithEmailAndPassword(auth, email, pass); await S.io.finish(profile); },
  finish: p => F.setDoc(ref('users', auth.currentUser.uid), {name: p.name, designation: p.designation, bio: '', email: auth.currentUser.email, photo: S.account?.photo || '', role: 'member', approved: false, sortOrder: 999, createdAt: new Date().toISOString()}),
  logout: async () => { stop(); mine?.(); mine = null; await A.signOut(auth); try { await F.terminate(db); await F.clearIndexedDbPersistence(db); } catch {} location.hash = 'home'; location.reload(); }
};
// Offline, a write is kept and sent later; do not leave the person waiting for the server.
const settle = p => navigator.onLine ? p : (p.catch(() => {}), Promise.resolve());
const apply = (t, up) => { const x = structuredClone(t); for (const [k, v] of Object.entries(up)) { const [a, b] = k.split('.'); if (v === S.io.DEL) { if (b) delete x[a]?.[b]; } else if (b) (x[a] ||= {})[b] = v; else x[k] = v; } return x; };
