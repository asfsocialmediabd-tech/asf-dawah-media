// Connects the pages to Firebase. Loaded only on the real site, never in the sample.
const V = 'https://www.gstatic.com/firebasejs/10.12.2/firebase-';
const [{initializeApp}, A, F] = await Promise.all([import(V + 'app.js'), import(V + 'auth.js'), import(V + 'firestore.js')]);
const S = Store, app = initializeApp(CONFIG.firebase), auth = A.getAuth(app);
const db = F.initializeFirestore(app, {localCache: F.persistentLocalCache({tabManager: F.persistentMultipleTabManager()})});
auth.languageCode = Lang.now;
if (CONFIG.emulator) { A.connectAuthEmulator(auth, 'http://127.0.0.1:9099', {disableWarnings: true}); F.connectFirestoreEmulator(db, '127.0.0.1', 8080); }

const col = n => F.collection(db, n), ref = (n, id) => F.doc(db, n, id), clean = d => { const {id, ...x} = d; return x; };
const thisMonth = () => Core.iso(new Date()).slice(0, 7);
let subs = [], more = [], parts = {}, gates = '';
const stop = () => { [...subs, ...more].forEach(f => f()); subs = []; more = []; parts = {}; gates = ''; S.loaded = {}; };
function watch(name, q, put, into = subs) {
  into.push(F.onSnapshot(q, {includeMetadataChanges: true}, snap => {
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
  // visitors are given a copy that holds only what the public pages show
  watch('settings', ref('config', S.auth === 'in' ? 'siteSettings' : 'public'), d => S.raw = d || {});
  watch('works', col('portfolio'), l => S.works = l.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')));
  watch('shows', col('memberPortfolio'), l => S.shows = l.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')));
  if (S.auth === 'in') {
    watch('users', col('users'), l => { S.users = l; S.me = l.find(u => u.id === S.me.id) || S.me; });
    watch('recent', F.query(col('tasks'), F.where('month', '>=', Core.addMonths(thisMonth(), -2))), tasks('recent'));
    watch('production', F.query(col('tasks'), F.where('isPipeline', '==', true)), tasks('production'));
    watch('mine', F.query(col('tasks'), F.where('uid', '==', S.me.id)), tasks('mine'));
    watch('plans', F.query(col('plans'), F.orderBy('month', 'desc'), F.limit(24)), l => S.plans = Object.fromEntries(l.map(x => [x.id, x])));
    watch('teamPlans', F.query(col('teamPlans'), F.orderBy('month', 'desc'), F.limit(24)), l => S.teamPlans = Object.fromEntries(l.map(x => [x.id, x])));
    watch('gearFree', ref('gearFree', 'all'), d => S.gearFree = d || null);
    // given work that is still open, and what was finished today
    const from = Core.iso(new Date()); // a member may read only the own part
    watch('daily', S.giver() ? F.query(col('daily'), F.where('done', 'in', ['', from, Core.addDays(from, 1)])) : F.query(col('daily'), F.where('uid', '==', S.me.id)), l => S.daily = l.filter(x => !x.done || x.done >= from));
    watch('board', ref('board', 'notice'), d => S.board = d || {});
    watch('meetings', col('meetings'), l => S.meetings = l.sort((a, b) => (b.date || '').localeCompare(a.date || '')));
    watch('notices', F.query(col('notices'), F.where('to', '==', S.me.id)), l => { S.notices = l.sort((a, b) => b.at.localeCompare(a.at)); tidy(); });
    guarded();
  } else {
    watch('profiles', col('publicProfiles'), l => S.profiles = l);
    // visitors may read the plan of the running month and the next one
    for (const m of [thisMonth(), Core.addMonths(thisMonth(), 1)]) watch('plans' + m, ref('plans', m), d => { const {[m]: _, ...rest} = S.plans; S.plans = d ? {...rest, [m]: d} : rest; });
    watch('pub', F.query(col('publicWorks'), F.orderBy('month', 'desc'), F.limit(2)), l => l.forEach(x => S.pub[x.id] = x));
  }
  watch('stats', F.query(col('publicStats'), F.orderBy('month', 'desc'), F.limit(13)), l => S.stats = Object.fromEntries(l.map(x => [x.id, x])));
}
// What only some may read. It is asked for again when a role or a permission changes.
function guarded() {
  const k = ['ideas', 'data', 'gear', 'notes', 'report'].map(p => +S.can(p)).join(''); if (S.auth !== 'in' || k === gates) return; gates = k; more.forEach(f => f()); more = [];
  const on = (...a) => watch(...a, more), byDate = l => l.sort((a, b) => b.at.localeCompare(a.at)), me = S.me.id;
  on('ideas', S.can('ideas') ? F.query(col('ideas'), F.orderBy('at', 'desc'), F.limit(200)) : F.query(col('ideas'), F.where('uid', '==', me)), l => S.ideas = byDate(l));
  on('recs', S.can('notes') ? F.query(col('memberNotes'), F.orderBy('at', 'desc'), F.limit(500)) : F.query(col('memberNotes'), F.where('uid', '==', me)), l => S.recs = byDate(l));
  // days off: everybody's for those who look after the members, the own ones for the rest
  if (S.can('notes')) on('leave', col('leave'), l => S.leave = Object.fromEntries(l.map(x => [x.id, x]))); else on('leave', ref('leave', me), d => S.leave = d ? {[me]: d} : {});
  if (S.can('gear')) { on('gear', col('gear'), l => S.gear = l.sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''))); on('bookings', col('bookings'), l => S.bookings = l.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))); } else { S.gear = []; S.bookings = []; }
  if (S.can('report')) on('reports', col('sheetReports'), l => S.reports = Object.fromEntries(l.map(x => [x.id, x]))); else S.reports = {};
  if (S.can('data')) { on('trash', F.query(col('trash'), F.orderBy('at', 'desc'), F.limit(100)), l => S.trash = l); on('log', F.query(col('activity'), F.orderBy('at', 'desc'), F.limit(100)), l => S.log = l); }
  else on('trash', F.query(col('trash'), F.where('by', '==', me)), l => S.trash = byDate(l));
}
S.on(() => {
  guarded();
  // the keeper's browser tells the others which things are free, without names of borrowers
  if (S.can('gear') && S.loaded.gear && S.loaded.bookings && S.loaded.gearFree) { const items = S.kit(), j = same(items); if (j !== same(S.gearFree?.items || []) && j !== kitSent) { kitSent = j; F.setDoc(ref('gearFree', 'all'), {items}).catch(() => {}); } }
});
let kitSent;
// Read lines under the bell are cleared after 30 days by the person they were sent to.
let tidied;
function tidy() {
  if (tidied) return; tidied = true; const old = new Date(Date.now() - 30 * 864e5).toISOString(), l = S.notices.filter(n => n.seen && n.at < old).slice(0, 100); if (!l.length) return;
  const b = F.writeBatch(db); l.forEach(n => b.delete(ref('notices', n.id))); b.commit().catch(() => {});
}
let mine;
A.onAuthStateChanged(auth, user => {
  mine?.(); S.account = user && {email: user.email, name: user.displayName || '', photo: user.photoURL || '', google: user.providerData.some(p => p.providerId === 'google.com')};
  if (!user) { S.auth = 'out'; S.me = null; S.users = []; S.tasks = []; S.daily = []; S.leave = {}; S.plans = {}; S.teamPlans = {}; S.reports = {}; S.recs = []; S.gear = []; S.bookings = []; S.meetings = []; S.board = {}; S.gearFree = null; open(); return S.changed(); }
  let was;
  mine = F.onSnapshot(ref('users', user.uid), d => {
    if (!d.exists() && d.metadata.fromCache) return;
    S.me = d.exists() ? {...d.data(), id: d.id} : null;
    S.auth = !S.me ? 'new' : S.me.approved || S.me.role === 'superadmin' ? 'in' : 'pending';
    const now = S.auth + S.me?.role; if (now !== was) { was = now; open(); }
    S.changed();
  }, () => { S.auth = 'pending'; open(); S.changed(); });
});

// The public pages never read e-mail addresses, scripts, links or comments. A manager's browser keeps a small public copy:
// name, role, bio and photo; each month's totals; and each month's work with the sheet as it is shown to everybody.
let timer;
S.on(() => {
  if (!S.isStaff || !['settings', 'users', 'recent', 'production', 'stats'].every(k => S.loaded[k])) return;
  clearTimeout(timer); timer = setTimeout(share, 4000);
});
let seen, busy, filled, given;
const SHAPE = 3; // goes up when the public copy changes, so that older months are written again
// Meetings and copyright matters: visitors learn how many there were, never what they were about.
const hush = r => [r.cat, r.base].some(c => Core.isQuiet(c, S.settings.quietCats));
const openLink = r => { if (!r.done || hush(r)) return {}; const l = r.stage ? Core.link(r.t.publishLink) : Core.open1(r.t.link); return l ? {link: l} : {}; };
const sheetRow = t => ({id: t.id, title: Core.cleanTitle(t.title), category: t.category || '', productionType: t.productionType || '', platform: t.platform || '', date: t.date || '', month: t.month || '', readyDate: t.readyDate || '', publishDate: t.publishDate || '', shootingDate: t.shootingDate || '', status: t.status || '',
  sheetRoles: Object.fromEntries(Core.stages(t, S.users).map(s => [s.col, [...s.uids.map(u => S.user(u)?.name), ...s.out].filter(Boolean).join(', ')])), quantity: Core.qty(t), createdAt: t.createdAt || '', publishLink: Core.link(t.publishLink) || '', ...(at => at ? {at} : {})(Core.nowAt(t, S.users))});
async function share() {
  if (!S.isStaff || busy) return; busy = true;
  try {
    const open = Core.openSettings(S.raw), o = same(open);
    if (given === undefined) { const d = await F.getDoc(ref('config', 'public')); given = d.exists() ? same(d.data()) : ''; }
    if (given !== o) await F.setDoc(ref('config', 'public'), open).then(() => given = o, e => console.warn('public settings', e.code));
    if (!seen) { const x = {}; (await F.getDocs(col('publicProfiles'))).forEach(d => x['p' + d.id] = same(d.data())); seen = x; }
    const now = thisMonth(), sent = {...seen}, b = F.writeBatch(db); let n = 0;
    const put = (k, name, id, data) => { const j = same(data); if (sent[k] !== j) { sent[k] = j; b.set(ref(name, id), data); n++; } };
    // Months kept up to date: the last three, and older ones this browser has read in full. Missing older ones, and copies
    // written in an earlier shape, are read and written once.
    if (!filled) { filled = true; const from = [...S.prods, ...S.tasks].reduce((m, t) => { const x = Core.month(t); return /^\d{4}-\d\d$/.test(x) && x < m ? x : m; }, now); for (let i = -3; i > -12; i--) { const m = Core.addMonths(now, i); if (S.stats[m] ? S.stats[m].v !== SHAPE : m >= from || i > -7) await S.io.loadMonth(m); } }
    const months = [now, Core.addMonths(now, -1), Core.addMonths(now, -2), ...Object.keys(parts).filter(k => /^m\d/.test(k)).map(k => k.slice(1))];
    for (const m of months) if (!('w' + m in seen)) { const [w, s] = await Promise.all([F.getDoc(ref('publicWorks', m)), F.getDoc(ref('publicStats', m))]); seen['w' + m] = sent['w' + m] = w.exists() ? same(w.data()) : ''; seen['s' + m] = sent['s' + m] = s.exists() ? same(s.data()) : ''; }
    const people = S.people, ids = new Set(people.map(u => 'p' + u.id)), show = S.settings.homeShow.pending;
    for (const u of people) put('p' + u.id, 'publicProfiles', u.id, {name: u.name || '', nameBn: u.nameBn || '', slug: u.slug || '', designation: u.designation || '', bio: u.bio || '', photo: u.photo || '', sortOrder: u.sortOrder || 999});
    for (const k of Object.keys(sent)) if (k[0] === 'p' && !ids.has(k)) { b.delete(ref('publicProfiles', k.slice(1))); delete sent[k]; n++; }
    for (const m of months) {
      const rows = S.rows.filter(r => r.done ? r.month === m : show && m === now).map(r => ({id: r.id, uid: r.uid, title: hush(r) ? '' : r.title, cat: r.cat, qty: r.qty, date: r.date, state: r.state, stage: r.stage ? r.col : '', col: r.col || '', ...(r.base && r.base !== r.cat ? {base: r.base} : {}), ...(r.part ? {part: true} : {}), ...(r.t.from && !hush(r) ? {from: r.t.from} : {}), ...openLink(r)}));
      const sheet = S.prods.filter(t => Core.month(t) === m || (m === now && Core.phase(t) !== 'published')).filter(t => !Core.isQuiet(Core.category(Core.rawCat(t), S.settings.portfolioCategories), S.settings.quietCats)).map(sheetRow);
      if (m < Core.addMonths(now, -2) && !rows.length && !sheet.length) continue;
      put('s' + m, 'publicStats', m, {month: m, v: SHAPE, ...Core.stats(S.rows, m)}); put('w' + m, 'publicWorks', m, {month: m, v: SHAPE, rows, sheet});
    }
    if (n) await b.commit(); seen = sent;
  } catch (e) { console.warn('public copy', e.code || e); seen = null; }
  busy = false;
}
const same = o => JSON.stringify(sort(o));
const sort = o => o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.keys(o).sort().map(k => [k, sort(o[k])])) : o;

S.io = {
  DEL: F.deleteField(),
  create: async (n, data, id) => { const r = id ? ref(n, id) : F.doc(col(n)); await settle(F.setDoc(r, data)); return r.id; },
  createMany: async (n, list) => { const b = F.writeBatch(db), ids = list.map(d => { const r = F.doc(col(n)); b.set(r, d); return r.id; }); await settle(b.commit()); return ids; },
  update: (n, id, up) => { if (n === 'tasks') for (const [k, m] of Object.entries(parts)) if (/^m\d/.test(k) && m.has(id)) m.set(id, apply(m.get(id), up)); /* months read once do not update by themselves */ return settle(F.updateDoc(ref(n, id), up)); },
  move: async (n, id, title) => {
    const d = await F.getDoc(ref(n, id)); if (!d.exists()) return;
    const b = F.writeBatch(db); b.set(ref('trash', id), {col: n, title, data: d.data(), by: auth.currentUser.uid, at: new Date().toISOString()}); b.delete(ref(n, id));
    await settle(b.commit()); for (const m of Object.values(parts)) m.delete(id); merge(); S.changed();
  },
  restore: async x => { const b = F.writeBatch(db); b.set(ref(x.col, x.id), x.data); b.delete(ref('trash', x.id)); await settle(b.commit()); },
  remove: (n, id) => settle(F.deleteDoc(ref(n, id))),
  history: async id => (await F.getDocs(F.query(col('activity'), F.where('ref', '==', id)))).docs.map(d => ({...d.data(), id: d.id})).sort((a, b) => b.at.localeCompare(a.at)),
  // one file for each nasheed; the first one of an earlier version is called just "nasheed"
  nasheed: async k => (await F.getDoc(ref('config', k))).data()?.src || Promise.reject({code: 'none'}), saveNasheed: (k, src) => settle(F.setDoc(ref('config', k), {src})), dropNasheed: k => settle(F.deleteDoc(ref('config', k))),
  bigPicture: async id => (await F.getDoc(ref('showFiles', id))).data()?.src || '',
  saveSettings: up => settle(F.setDoc(ref('config', 'siteSettings'), up, {merge: true})),
  loadMonth: async ym => {
    if (!S.isIn) { if (!S.pub[ym]) { const d = await F.getDoc(ref('publicWorks', ym)); S.pub[ym] = d.data() || {month: ym, rows: [], sheet: []}; S.changed(); } return; }
    if (parts['m' + ym] || ym >= Core.addMonths(thisMonth(), -2)) return; tasks('m' + ym)([]); const s = await F.getDocs(F.query(col('tasks'), F.where('month', '==', ym))); tasks('m' + ym)(s.docs.map(d => ({...d.data(), id: d.id}))); S.changed(); },
  loadAll: async () => { if (S.isIn || S.pubAll) return; S.pubAll = true; (await F.getDocs(F.query(col('publicWorks'), F.orderBy('month', 'desc'), F.limit(24)))).forEach(d => S.pub[d.id] = {...d.data(), id: d.id}); S.changed(); },
  backup: async () => { const out = {}; for (const n of ['users', 'tasks', 'config', 'meetings', 'portfolio', 'memberPortfolio', 'trash', 'activity', 'plans', 'teamPlans', 'sheetReports', 'daily', 'leave', 'board', 'gear', 'bookings', 'ideas', 'memberNotes', 'showFiles']) try { out[n] = (await F.getDocs(col(n))).docs.map(d => ({id: d.id, ...d.data()})); } catch (e) { if (['users', 'tasks', 'config'].includes(n)) throw e; } /* a part this person may not read is left out */ return out; },
  login: (email, pass) => A.signInWithEmailAndPassword(auth, email, pass),
  google: () => A.signInWithPopup(auth, new A.GoogleAuthProvider()),
  forgot: email => A.sendPasswordResetEmail(auth, email),
  signup: async (email, pass, profile) => { await A.createUserWithEmailAndPassword(auth, email, pass); await S.io.finish(profile); },
  finish: p => F.setDoc(ref('users', auth.currentUser.uid), {name: p.name, designation: p.designation, bio: '', email: auth.currentUser.email, photo: S.account?.photo || '', role: 'member', approved: false, sortOrder: 999, createdAt: new Date().toISOString()}),
  logout: async () => { stop(); mine?.(); mine = null; await A.signOut(auth); try { await F.terminate(db); await F.clearIndexedDbPersistence(db); } catch {} location.hash = 'home'; location.reload(); }
};
// Offline, a write is kept and sent later; do not leave the person waiting for the server.
const settle = p => navigator.onLine ? p : (p.catch(() => {}), Promise.resolve());
const apply = (t, up) => { const x = structuredClone(t); for (const [k, v] of Object.entries(up)) { const p = k.split('.'), last = p.pop(), o = p.reduce((y, q) => y[q] ||= {}, x); if (v === S.io.DEL) delete o[last]; else o[last] = v; } return x; };
