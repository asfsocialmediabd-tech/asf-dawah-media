// Shows the right page, and handles taps, forms and typing.
const $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)');
const keep = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
const fresh = (date = today()) => ({date, dateSet: date !== today(), cat: '', qty: 1, status: 'Completed', plat: []});
let U = {typed: {}, d: fresh(), e: {}, sel: [], view: ['sheet', 'board', 'cal'].includes(keep('dm-view')) ? keep('dm-view') : 'sheet', carry: keep('dm-carry') !== 'off', filter: '', err: '', theme: keep('dm-theme') || '', od: new Set(), oc: new Set()};
const setTheme = () => document.documentElement.dataset.theme = U.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
setTheme();

function page() {
  const r = route(); let {p, id} = r;
  if (OPEN.includes(p)) { if (['login', 'signup', 'forgot'].includes(p) && S.auth === 'in') p = 'work'; else if (['login', 'signup'].includes(p) && S.auth === 'new') p = 'finish'; else if (['login', 'signup'].includes(p) && S.auth === 'pending') p = 'pending'; }
  else if (S.auth === 'wait' || (S.isIn && !S.ready)) p = 'splash';
  else if (S.auth !== 'in') p = {new: 'finish', pending: 'pending'}[S.auth] || 'login';
  else if ((p === 'admin' && !isDesk()) || (p === 'gsheet' && !S.can('report'))) p = 'work';
  // somebody who was logged in here last time waits a moment for the inside, instead of seeing the public page change into it
  if (p !== 'splash' && (SHEET(p) || (inside && OPEN.includes(p) && !['home', 'video', 'login', 'forgot', 'signup'].includes(p))) && (S.auth === 'wait' ? keep('dm-was') : S.isIn && !S.ready)) p = 'splash';
  if (['gear', 'item'].includes(p)) S.io.loadGear();
  const at = p === 'category' ? id.slice(0, 7) : ['monthly', 'mine', 'member', 'memberwork', 'admin', 'gsheet', 'lectures'].includes(p) && /\d{4}-\d\d$/.test(id) && ymOf(id); if (at) for (const n of [0, -1]) S.io.loadMonth(Core.addMonths(at, n));
  // the numbers of published videos: only on the pages that show them, only for whoever counts them
  if (S.isIn && ['work', 'member', 'posts'].includes(r.p)) { const p = r.p, who = p === 'work' ? S.me.id : id.replace(/-\d{4}-\d\d$/, ''), ym = p === 'work' ? today().slice(0, 7) : ymOf(id); if (S.poster(who)) { S.io.loadPosts(who, ym); if (U.po && who === S.me.id) for (const n of [0, -1]) S.io.loadPosts(who, Core.addMonths(U.po.slice(0, 7), n)); } }
  return {p, id};
}
V.splash = () => `<div class="splash">${logo()}</div>`;
// one's own page, one's own work and the productions one is on (or has to approve) open inside, after stepping inside
const mineP = (p, id) => ['member', 'memberwork', 'posts'].includes(p) && id.replace(/-\d{4}-\d\d$/, '') === S.me.id;
const ownP = (p, id) => ['member', 'memberwork'].includes(p) ? mineP(p, id) : p === 'project' ? mayIn('production') : mayIn(p);
// anybody of the team who opens Production gets the sheet, also from the public menu
const SHEET = p => ['production', 'project'].includes(p);
const INSIDE = (p, id) => S.isIn && !['splash', 'home', 'video', 'login', 'forgot', 'signup'].includes(p) && (inside || SHEET(p) || !OPEN.includes(p)) && (full() || ownP(p, id));
// A press that has begun must reach its button: nothing is redrawn between the finger or mouse going down and up.
let pressAt = 0, redraw = 0;
addEventListener('pointerdown', () => { pressAt = Date.now(); }, true);
for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, e => { if (n === 'blur' && e.target !== window) return; pressAt = 0; if (redraw) setTimeout(() => { if (redraw) render(0, redraw === 2); }); }, true);
const pressed = () => (pressAt && Date.now() - pressAt < 4000) || drag?.on;
let drawnP = '', drawnAt = 0;
// `enter`: another page is opened. `quiet`: something came from the database, by itself.
function render(enter, quiet) {
  if (!enter && pressed()) { redraw = redraw === 1 || !quiet ? 1 : 2; return; } redraw = 0;
  if (document.activeElement?.dataset.tx) { U.late = 1; return; } // somebody is rewriting words on the page
  clearTimeout(due); due = since = 0;
  const {p, id} = page(), app = $('#app'), mine = S.isIn && mineP(p, id), on = mine ? mURL(S.me.id) : PARENT[p] || p, act = document.activeElement, had = act?.id && app.contains(act) && {id: act.id, a: act.type === 'text' || act.tagName === 'TEXTAREA' || act.type === 'search' ? act.selectionStart : null};
  document.title = `${T(TITLES[p] || 'Team login')} | ${T('Dawah Media')}${CONFIG.demo ? ' sample' : ''}`;
  const kept = {}; app.querySelectorAll('[data-keep]').forEach(e => kept[e.dataset.keep] = e.scrollLeft);
  const stay = holdSheet(enter), still = enter ? null : holdPlace(quiet), tops = quiet && touchy.matches ? topsNow() : null;
  if (p === 'home') step(false); else if (S.isIn && (SHEET(p) || !OPEN.includes(p))) step(true);
  IN = INSIDE(p, id); paint(); const pics = artId; artId = 0; // the same picture gets the same number each time
  const body = V[p](id), bar = IN ? NAV() : [];
  const html = p === 'admin' ? body : IN ? H`<div class="app p-${p}"><nav class="rail ${bar.length < 5 ? 'few' : ''}" aria-label="Main menu"><a class="bl" href="#home" aria-label="Home page">${logo()}</a>${bar.map(([k, n, i, c]) => `<a href="#${k}" class="k-${c || k}" ${k === on ? 'aria-current="page"' : ''}>${ic(i)}<span>${esc(n)}</span></a>`).join('')}<a href="#more" class="k-more" ${on === 'more' ? 'aria-current="page"' : ''}>${ic('more')}<span>More</span></a><div class="end"><a class="me" href="#profile">${av(S.me.id)}<span>${esc(nm(S.me))}<small>${esc(Core.show(S.me.designation))}</small></span></a></div></nav><main><div class="bar noprint"><a class="gs" href="#search">${ic('find')}<span>${full() ? T('Search everything') : T('Search your work')}</span></a>${bell()}${langBtn()}${themeBtn()}</div>${CONFIG.demo ? as() : ''}${body}</main></div>` : body + liveBar();
  artId = Math.max(pics, artId); drawnP = p;
  let fresh = null; if (enter) { const set = app.querySelector('.set'); app.innerHTML = html; steady(set); } else { fresh = Patch.to(app, html, U.typed, quiet); if (app.querySelector('.set')) steady(); }
  // soft beginnings are for the public pages only; inside, everything stands still from the first moment
  const show = !!enter && !IN && !S.isIn; app.classList.toggle('in', show);
  for (const [k, v] of Object.entries(U.typed)) { const el = document.getElementById(k); if (el && !el.readOnly && el.type !== 'file') { if (el.type === 'checkbox') el.checked = v; else if (el.value !== v) { el.value = v; fresh?.add(el); } } }
  growAll(fresh ? [...fresh].flatMap(e => e.matches?.('.grow') ? [e] : [...e.querySelectorAll?.('.grow') || []]).filter(e => e.isConnected) : [...app.querySelectorAll('.grow')]);
  app.querySelectorAll('details[data-d]').forEach(e => { if (U.od.has(e.dataset.d)) e.open = true; else if (U.oc.has(e.dataset.d)) e.open = false; });
  app.querySelectorAll('[data-keep]').forEach(e => { if (kept[e.dataset.keep] && e.scrollLeft !== kept[e.dataset.keep]) e.scrollLeft = kept[e.dataset.keep]; });
  if (document.getElementById('po-n')) redo('po-n', postTotal(postTyped()));
  if (had && document.activeElement?.id !== had.id) { const el = document.getElementById(had.id); el?.focus({preventScroll: true}); if (had.a !== null) try { el.setSelectionRange(had.a, had.a); } catch {} }
  stay(); still?.(); if (tops) stood = {tops, t: Date.now(), at: scrollY};
  if (show && !calm.matches) { app.querySelectorAll('[data-see],[data-n]').forEach(el => seen.observe(el)); }
  drawnAt = Date.now();
}
// What the eye, the hand or the cursor is on keeps its place on the screen when something above it comes or goes: first the box
// being written in, then what is under the pointer; without these, most of what stands on the screen.
let eyeAt = null, rolledAt = 0, movedAt = 0, keyedAt = 0, didAt = 0, ownRoll = 0;
function holdPlace(quiet) {
  const app = $('#app'), l = [], high = innerHeight, add = e => { const r = e.getBoundingClientRect(); if (r.height && r.height < high * .6 && r.bottom > 0 && r.top < high) l.push([e, r.top]); };
  const up = e => { if (!e || !app.contains(e)) return; e = e.closest('.master,.set') || e; const line = []; for (; e && e !== app; e = e.parentElement) { if (/fixed|sticky/.test(getComputedStyle(e).position)) return; line.push(e); } line.forEach(add); };
  const act = document.activeElement; if (act?.matches('input,textarea,select')) up(act);
  if (eyeAt && (eyeAt.mouse || Date.now() - eyeAt.t < 5000)) up(document.elementFromPoint(eyeAt.x, eyeAt.y));
  const sure = l.length; for (let y = .15; y < .95; y += .1) up(document.elementFromPoint(innerWidth / 2, high * y));
  const moved = ([e, y]) => e.isConnected && e.getClientRects().length ? e.getBoundingClientRect().top - y : null, some = a => a.map(moved).filter(d => d !== null);
  return () => { const [d] = some(l.slice(0, sure)), all = d === undefined ? some(l.slice(sure)).sort((a, b) => a - b) : [d], by = all[all.length >> 1]; if (Math.abs(by) > .5 && (quiet || Math.abs(by) < high * .6)) { ownRoll = Date.now(); scrollBy({top: by, behavior: 'instant'}); } };
}
// Changes from the database are gathered and shown together, at a moment when nobody is pressing, writing, scrolling or on the way
// to a button. They never wait longer than a few seconds. One's own change (the first one after a press) is shown at once.
let due = 0, since = 0;
const pointAt = e => { eyeAt = {x: e.clientX, y: e.clientY, t: Date.now(), mouse: e.pointerType === 'mouse'}; };
addEventListener('pointermove', e => { pointAt(e); if (eyeAt.mouse) movedAt = eyeAt.t; }, {capture: true, passive: true}); addEventListener('pointerdown', pointAt, true);
for (const n of ['click', 'change', 'submit']) addEventListener(n, () => { didAt = Date.now(); }, true);
addEventListener('input', () => { keyedAt = Date.now(); }, true); addEventListener('scroll', () => { if (Date.now() - ownRoll > 120) rolledAt = Date.now(); }, {capture: true, passive: true});
// A finger gives no sign before it lands. When something new has just pushed a button to another place, a tap that lands on it in
// the next half second was meant for what stood there before, so it does nothing. What the finger itself scrolled does not count.
const touchy = matchMedia('(pointer:coarse)'), PRESS = 'a[href],button,select,summary'; let stood = null;
const topsNow = () => { const m = new Map(); document.querySelectorAll('#app :is(' + PRESS + ')').forEach(e => { const y = e.getBoundingClientRect().top; if (y > -60 && y < innerHeight) m.set(e, y); }); return m; };
addEventListener('click', e => { if (!stood || !e.isTrusted || Date.now() - stood.t > 500) return; const b = e.target.closest?.('#app :is(' + PRESS + ')'); if (!b) return; const y = stood.tops.get(b); if (y !== undefined && Math.abs(y - (scrollY - stood.at) - b.getBoundingClientRect().top) < 24) return; e.preventDefault(); e.stopImmediatePropagation(); }, true);
function waitFor() {
  const t = Date.now(), held = t - since; if (pressed()) return 100; if (t - didAt < 1500) return 0;
  if (t - drawnAt < 300) return 300 - (t - drawnAt);
  if (held < 5000 && (t - rolledAt < 200 || t - keyedAt < 700)) return 150; if (held < 3000 && t - movedAt < 250) return 120; return 0;
}
function later() { since ||= Date.now(); if (due) { if (Date.now() - didAt > 1500) return; clearTimeout(due); } due = 0; if (document.hidden) return; const w = waitFor(); if (w) due = setTimeout(() => { due = 0; later(); }, w); else { didAt = 0; render(0, true); } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && since) later(); });
// The page is drawn again after every change. The sheet stays where the eye was: the row just touched, or else the
// first one in sight, keeps its place even when rows above it come or go. Another month, tab or order begins at the top.
const inView = () => [route().p, U.view, U.scope || '', pYm(), U.pday || '', U.pt || '', U.pq || '', U.pw || '', U.typed['p-q'] || '', U.sort?.k, U.sort?.down].join('|');
let seenAs = '', leftAt = null;
function holdSheet(enter) {
  const box = $('.master'), cards = $('.mcards'), rows = [...document.querySelectorAll(':is(.master,.mcards) [data-k^="r"]')], was = seenAs, y = box ? box.scrollTop : scrollY;
  seenAs = inView(); if ((box || cards) && route().p !== 'production') leftAt = {as: was, y, page: scrollY};
  if (enter || !rows.length || was !== seenAs) return () => {};
  const high = box ? box.clientHeight : innerHeight, inSight = e => e.offsetTop + e.offsetHeight > y + 50 && e.offsetTop < y + high, hot = U.at && Date.now() - U.at.t < 8000 && rows.find(e => e.dataset.k === 'r' + U.at.id), mid = document.activeElement?.closest?.('.master [data-k^="r"],.mcards [data-k^="r"]'), over = eyeAt?.mouse && document.elementFromPoint(eyeAt.x, eyeAt.y)?.closest?.('.master [data-k^="r"],.mcards [data-k^="r"]'), e = [mid, hot, over].find(x => x && inSight(x)) || rows.find(inSight), k = e?.dataset.k, off = e && e.offsetTop - y;
  return () => { const now = $('.master'), n = k && document.querySelector(`[data-k="${k}"]`), to = n ? n.offsetTop - off : y; if (Math.abs(to - y) > .5) ownRoll = Date.now(); if (now && box) { if (Math.abs(now.scrollTop - to) > .5) now.scrollTop = to; } else if (cards && !now && Math.abs(to - scrollY) > 1) scrollTo({top: to, behavior: 'instant'}); };
}
// back from the page of one work, the sheet is where it was left
function backToSheet(from) { if (route().p !== 'production' || !/^#project-/.test(from) || leftAt?.as !== inView()) return false; const box = $('.master'); if (box) box.scrollTop = leftAt.y; scrollTo(0, leftAt.page); return true; }
document.addEventListener('pointerdown', e => { const r = e.target.closest?.('[data-k^="r"]'); if (r) touch(r.dataset.k.slice(1)); }, true);
document.addEventListener('change', e => { const c = e.target.dataset?.cell; if (c) touch(c.split('|')[0]); }, true);
// Numbers count up and sections wake when they come into view, not before.
const seen = new IntersectionObserver(l => l.forEach(({target: t, isIntersecting}) => { if (!isIntersecting) return; seen.unobserve(t); if ('see' in t.dataset) t.classList.add('seen'); if (t.dataset.n) countUp(t); }), {threshold: .15});
// Colours and the tab icon follow what the super admin chose.
let painted = '';
function paint() {
  const k = JSON.stringify(S.raw.look || {}) + (S.raw.siteLogo || '').length; if (k === painted) return; painted = k;
  for (const [n, v] of Object.entries(Core.look(S.raw.look))) document.documentElement.style.setProperty(n, v);
  const l = document.querySelector('link[rel=icon]'); if (l) l.href = logoSrc();
}
const as = () => H`<div class="as noprint"><span>Sample. See it as</span><div class="chips">${[['tn', 'Video editor'], ['nf', 'Designer'], ['ik', 'Content manager'], ['hd', 'Media Director'], ['fr', 'Super admin']].map(([k, n]) => press(k, S.me.id === k, 'as', T(n))).join('')}</div></div>`;
const growAll = l => { l.forEach(t => t.style.height = 'auto'); const h = l.map(t => t.scrollHeight); l.forEach((t, i) => t.style.height = h[i] + 3 + 'px'); }; // measured together, so a long sheet is quick
const grow = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 3 + 'px'; };
function countUp(el) { const n = +el.dataset.n, t0 = performance.now(), f = t => { const k = Math.max(0, Math.min(1, (t - t0) / 1100)); el.textContent = nf(Math.round(n * (1 - (1 - k) ** 4))); if (k < 1 && el.isConnected) requestAnimationFrame(f); }; f(t0); }
// A small burst of eight-pointed stars when something is finished.
function burst(x, y) {
  if (calm.matches) return;
  for (let i = 0; i < 12; i++) { const d = document.createElement('i'), a = i / 12 * 6.28, r = 46 + i % 3 * 22, at = k => `translate(calc(-50% + ${Math.cos(a) * r * k}px),calc(-50% + ${Math.sin(a) * r * k}px))`; d.className = 'spark'; d.style.cssText = `left:${x}px;top:${y}px;background:${['var(--gold)', 'var(--lime)', 'var(--btn)'][i % 3]}`; document.body.append(d); d.animate([{transform: at(0) + ' scale(.2)', opacity: 1}, {transform: at(1) + ' rotate(160deg) scale(1)', opacity: 1, offset: .6}, {transform: at(1.2) + ' rotate(220deg) scale(0)', opacity: 0}], {duration: 850, easing: 'cubic-bezier(.2,.8,.3,1)'}).onfinish = () => d.remove(); }
}
document.fonts?.ready.then(() => growAll([...document.querySelectorAll('.grow')])); // the real letters are wider or taller than the first ones
let undo, tt;
function toast(m, u, label) { undo = u; const t = $('#toast'); t.innerHTML = `<span></span>${u ? `<button data-a="undo">${label || T('Undo')}</button>` : ''}`; t.firstChild.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, u ? 7000 : 4000); }
const go = h => { if (location.hash === '#' + h) render(1); else location.hash = h; };
const WHY = {'auth/invalid-credential': 'The email or password does not match.', 'auth/wrong-password': 'The email or password does not match.', 'auth/user-not-found': 'The email or password does not match.', 'auth/invalid-email': 'This email address is not right.', 'auth/email-already-in-use': 'This email has an account. Please log in.', 'auth/weak-password': 'Give a stronger password, at least 8 letters.', 'auth/too-many-requests': 'Too many tries. Please try a little later.', 'auth/network-request-failed': 'Please check the internet connection.', 'auth/operation-not-allowed': 'This way of logging in is not turned on yet.', 'auth/popup-blocked': 'The browser stopped the Google window. Allow it and tap again.', 'permission-denied': 'You do not have permission for this.', demo: 'On the real site the file downloads here.', big: 'The file is too large.'};
const why = e => T(WHY[e?.code] || WHY[e?.code?.replace(/^firestore\//, '')] || 'It did not work. Please try again.');
// Runs a change, says what happened, and offers to take it back.
async function run(job, ok, back) { try { const r = await job; if (ok) toast(ok, back && (() => run(back(r)))); return {r}; } catch (e) { console.warn(e); toast(why(e)); return null; } }
const cheer = (e, big) => { burst(e?.clientX || innerWidth / 2, e?.clientY || innerHeight / 2); Sound.play('drop'); };
const save = (name, type, text) => { if (CONFIG.demo) return toast(T(WHY.demo)); const a = document.createElement('a'); a.href = URL.createObjectURL(text instanceof Blob ? text : new Blob([text], {type})); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); };
const settings = (up, text, v) => run(S.saveSettings(up, text, v), T('Saved'));
const book = (name, sheets) => save(`${name}.xlsx`, '', CONFIG.demo ? '' : Book.make(sheets));
const toggle = (l, v) => l.includes(v) ? l.filter(x => x !== v) : [...l, v];
// what was typed lives in U.typed until the page changes, so nothing is lost when new data arrives
const val = id => (document.getElementById(id)?.value || '').trim();
const link1 = u => !u || Core.link(u) || (toast(T('The link must begin with https://')), false);

// Each action gets (value, click). Returning 1 means the page need not be drawn again.
// a picture that cannot be loaded gives way to its smaller one, or to the drawing behind it
document.addEventListener('error', e => { const t = e.target; if (!t.matches?.('.pic img, .tvf image')) return; if (t.dataset.or) { const u = t.dataset.or; delete t.dataset.or; t.setAttribute('href', u); } else t.remove(); }, true);
let asked = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); asked = e; });
const asApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const phoneSay = () => /iphone|ipad|ipod/i.test(navigator.userAgent) ? T('In Safari press the Share button, then “Add to Home Screen”.') : T('Open the menu of the browser (three dots), then press “Add to Home screen” or “Install app”.');
Object.assign(A, {
  undo: () => { const u = undo; $('#toast').hidden = true; u?.(); return 1; },
  sound: () => Sound.toggle(), theme: () => { U.theme = isDark() ? 'light' : 'dark'; keep('dm-theme', U.theme); setTheme(); }, lang: () => { Lang.set(Lang.now === 'en' ? 'bn' : 'en'); closeList(); S.changed(); },
  nasheed: () => { Sound.song ? Sound.quiet() : songNow(); render(); return 1; }, nextsong: () => { songNow(1); return 1; },
  as: v => { S.io.as(v); U.d = fresh(); U.live = 0; U.typed = {}; go('work'); return 1; }, play: () => { toast(T('On the real site the video plays here')); return 1; },
  filter: v => { U.filter = v; U.wn = 0; }, morew: () => U.wn = (U.wn || WN) + WN, vv: v => U.vv = v, vt: v => U.vt = v, allcats: () => U.ac = !U.ac, grid: () => U.grid = !U.grid, wk: v => { U.wk = v; U.wn = 0; }, deep: () => { U.deep = 1; for (let i = 2; i < 13; i++) S.io.loadMonth(Core.addMonths(today().slice(0, 7), -i)); }, print: () => { CONFIG.demo ? toast(T('On the real site the PDF is made here')) : print(); return 1; },
  stepin: () => step(true),
  // the browser's own question about putting the site on the phone; where there is none, the way to do it is told
  install: async () => { if (!asked) return toast(phoneSay()); asked.prompt(); const r = await asked.userChoice; asked = null; if (r.outcome === 'accepted') toast(T('Done. The icon is on your phone.')); render(); return 1; },
  // own work
  pick: v => { U.pick = U.pick === v ? '' : v; }, cat: v => { Object.assign(U.d, {cat: v, catSet: 1}); U.pick = ''; }, qty: v => { const l = lines(); U.d.qty = Math.min(999, Math.max(1, (l[0]?.qty || U.d.qty) + +v)); if (l.length === 1) { U.typed['q-t'] = l[0].title; } }, date: v => { Object.assign(U.d, {date: v, dateSet: 1}); U.pick = ''; }, flip: () => { const l = lines(), done = (l[0]?.status || U.d.status) === 'Completed'; U.d.status = done ? 'Ongoing' : 'Completed'; if (l.length === 1) U.typed['q-t'] = l[0].title + (l[0].qty > 1 ? ` x${l[0].qty}` : ''); },
  plat: v => { const now = U.d.platSet ? U.d.plat : lines()[0]?.plat || []; U.d.plat = toggle(now, v); U.d.platSet = 1; }, eplat: v => U.e.plat = toggle(U.e.plat, v),
  dupsame: v => { U.typed['q-t'] = (U.typed['q-t'] || '').split('\n').filter(l => Core.parseLines(l)[0]?.title !== v).join('\n'); toast(T('Good. It is counted once, from the sheet.')); }, dupnew: v => { (U.d.fine ||= []).push(v); },
  notdouble: v => { const t = S.tasks.find(t => t.id === v), was = {dupOk: !!t.dupOk, notDup: !!t.notDup}; run(S.patchWork(v, {dupOk: true, notDup: true}), T('Both are counted. It will not be asked again.'), () => S.patchWork(v, was)); return 1; },
  ownDone: (v, e) => { cheer(e); const t = S.tasks.find(t => t.id === v), was = S.wasWork(t); run(S.setWork(v, true), T('Finished and counted for today'), () => S.io.update('tasks', v, was)); return 1; },
  ownmove: (v, e) => { const [id, to] = v.split('|'); moveOwn(id, to, e); return 1; },
  delwork: v => { const t = S.tasks.find(t => t.id === v); bin('tasks', t, Core.cleanTitle(t.title), afterWork(t)); return 1; }, delown: v => { const t = S.tasks.find(t => t.id === v); bin('tasks', t, Core.cleanTitle(t.title)); return 1; },
  allkinds: () => { U.allkinds = !U.allkinds; },
  // production
  view: v => { U.view = v; if (v === 'cal') U.pday = ''; keep('dm-view', v); }, pm: v => goMonth(Core.addMonths(pYm(), +v)), carry: () => { U.carry = !U.carry; keep('dm-carry', U.carry ? 'on' : 'off'); }, ptab: v => U.pt = v, pq: v => { const here = route().p === 'production'; U.pq = here && U.pq === v ? '' : v; if (U.pq) { U.pt = U.pday = ''; U.carry = true; if (U.view === 'cal') U.view = 'sheet'; } return here ? 0 : 1; }, allcols: () => U.allcols = !U.allcols, sort: v => U.sort = U.sort?.k !== v ? {k: v} : U.sort.down ? null : {k: v, down: 1},
  pop: (v, e) => { openPop(e.target.closest('[data-a]')); return 1; }, tick: (v, e) => { tick(...v.split('|'), e); return 1; }, rate: v => { const [id, n] = v.split('|'), t = S.tasks.find(t => t.id === id); run(S.setCell(id, 'rating', +t.rating === +n ? 0 : +n), ''); return 1; }, xcheck: v => { const [id, k] = v.split('|'); run(S.setCell(id, 'x:' + k, !S.tasks.find(t => t.id === id).extra?.[k]), ''); return 1; },
  newrow: async () => {
    if (U.busy) return 1; const now = today(), ym = pYm(), date = U.pday || (ym === 'all' || ym === now.slice(0, 7) ? now : ym + '-01');
    // an empty row already waiting is used again, so pressAt twice leaves no empty rows behind
    const bare = S.prods.find(t => t.uid === S.me.id && t.date === date && !Core.cleanTitle(t.title) && !catOf(t) && !t.platform && !Core.stages(t, S.users).length); U.busy = 1; const r = bare ? {r: [bare.id]} : await run(S.newRows([{date}]), ''); U.busy = 0; if (!r) return 1;
    const id = r.r[0]; if (route().p !== 'production') return go('production'), 1; U.pt = U.pq = U.pw = ''; U.sort = null; U.more = 1; delete U.typed['p-q']; if (innerWidth <= 760) U.od.add('m' + id); else U.view = 'sheet';
    render(); touch(id); U.fill = {id, left: ['cat', 'platform', ...Core.sheetCols(S.settings).filter(c => c.on && c.role).slice(0, 1).map(c => c.k)]}; const el = document.getElementById('c-' + id); bringRow(el?.closest('[data-k]')); el?.focus({preventScroll: true}); return 1;
  },
  scope: v => { U.scope = v; U.pm = U.pday = U.pt = U.pq = U.pw = ''; U.more = 0; },
  daypick: (v, e) => { dayPick(e.target.closest('[data-a]')); return 1; }, today: () => { toDay(today()); return 1; }, pday: v => { toDay(Core.addDays(U.pday, +v)); return 1; }, wholemonth: () => { U.pday = ''; }, dpop: (v, e) => { datePop(e.target.closest('[data-a]')); return 1; },
  sheetmore: (v, e) => { showList(e.target.closest('[data-a]'), {title: T('More'), on: [], items: [...(U.view === 'cal' || U.pday || pYm() === 'all' ? [] : [{v: 'carry', n: T(U.carry ? 'Hide the unfinished of past months' : 'Include unfinished from past months'), h: ic('clock')}]), ...(U.view === 'sheet' ? [{v: 'allcols', n: T(U.allcols ? 'Hide the extra columns' : 'Show the hidden columns'), h: ic('sheet')}] : []), ...(maySheet() ? [{v: 'paste', n: T('Paste from Excel'), h: ic('copy')}] : []), ...(seesMade() ? [{v: 'lec', n: T('Lectures and their clips'), h: ic('link')}] : []), ...(S.can('export') || maySheet() ? [{v: 'sheetbook', n: 'Excel', h: ic('save')}, {v: 'print', n: 'PDF', h: ic('save')}] : [])], act: k => { if (k === 'lec') return go('lectures' + (pYm() === 'all' ? '' : '-' + pYm())); if (A[k]() !== 1) render(); }}); return 1; },
  rowmenu: (v, e) => { const t = S.tasks.find(t => t.id === v), nx = Core.nextTitle(Core.cleanTitle(t.title)); showList(e.target.closest('[data-a]'), {title: ttlOf(t), on: [], items: [...(route().p === 'project' ? [] : [{v: 'open', n: T('Open its page'), h: ic('next')}]), {v: 'same', n: T('Next part, same people'), s: nx, h: ic('copy')}, {v: 'next', n: T('Next part, no names'), s: nx, h: ic('plus')}, {v: 'del', n: T('Delete'), h: ic('del')}], act: async k => { if (k === 'open') return go('project-' + v); if (k === 'del') return bin('tasks', t, ttlOf(t), route().p === 'project' ? 'production' : ''); const r = await run(S.nextPart(v, k === 'same'), T('The next part is on the sheet'), id => S.bin('tasks', {id}, nx)); if (r && route().p === 'project') go('project-' + r.r); }}); return 1; },
  paste: () => { U.paste = !U.paste; }, sheetbook: () => { book(`production-${U.pday || pYm()}`, sheetBook()); return 1; },
  adv: (v, e) => { const t = S.tasks.find(t => t.id === v), s = state(t); if (s.step === 'first' && !canApprove('final')) tick(v, 'first', e); else moveCard(v, nextPlace(t, s), e); return 1; },
  fixed: (v, e) => { const [id, k] = v.split('|'), on = !S.tasks.find(t => t.id === id).fixes[k].done; if (on) cheer(e); run(S.fixed(id, k, on), ''); return 1; }, dropfix: v => { const [id, k] = v.split('|'), f = S.tasks.find(t => t.id === id).fixes[k]; run(S.dropFix(id, k), T('Deleted'), () => S.io.update('tasks', id, {[`fixes.${k}`]: f, lastFix: k})); return 1; },
  check: v => { const [id, k] = v.split('|'); run(S.check(id, k, !S.tasks.find(t => t.id === id).checks?.[k]), ''); return 1; }, unlink: v => { const [id, i] = v.split('|'), t = S.tasks.find(t => t.id === id); run(S.setCell(id, 'links', t.links.filter((_, j) => j !== +i)), T('Deleted'), x => x()); return 1; },
  planon: v => { const t = S.tasks.find(t => t.id === v), p = t.plan || {}; U.plan = {id: v, date: t.shootingDate || '', time: p.time || '', place: p.place || '', note: p.note || '', gear: p.gear || [], who: p.who || [...new Set(state(t).st.filter(s => ['Direction', 'Camera', 'Light', 'With Assigned'].includes(s.col)).flatMap(s => s.uids))]}; }, planoff: () => { U.plan = null; }, plwho: v => { U.plan.who = toggle(U.plan.who, v); }, plgear: v => { U.plan.gear = toggle(U.plan.gear, v); }, seenplan: v => { run(S.seenPlan(v), T('Thank you, everybody can see that')); return 1; },
  // ideas, the bell
  idea: v => { const [id, k] = v.split('|'); run(S.setIdea(id, S.ideas.find(i => i.id === id).state === k ? 'new' : k), ''); return 1; }, dropidea: v => { run(S.dropIdea(v), T('Deleted')); return 1; }, clearnews: () => { run(Promise.all(S.notices.map(n => S.io.remove('notices', n.id))), ''); return 1; },
  // portfolio
  pin: v => { const s = S.shows.find(s => s.id === v); run(S.editShow(v, {pin: s.pin ? 0 : Date.now()}), s.pin ? T('Star removed') : T('It will be shown first')); return 1; }, delshow: v => { const s = S.shows.find(s => s.id === v); bin('memberPortfolio', s, s.title); return 1; },
  // reports
  repcopy: v => { const m = S.month(v), ids = Object.keys(m.members).sort((a, b) => m.members[b].total - m.members[a].total), line = o => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([c, n]) => `${Core.show(c)} ${nf(n)}`).join(', '); navigator.clipboard?.writeText(`${txt('title')}, ${Core.monthName(v)}\n${T('Total')}: ${nf(m.total)}\n${line(m.cats)}\n\n` + ids.map(k => `${nameOf(k)}: ${nf(m.members[k].total)} (${line(m.members[k].cats)})`).join('\n')).then(() => toast(T('Copied. Paste it anywhere.')), () => toast(why())); return 1; },
  monthbook: v => { book(`dawah-media-${v}`, monthSheets(v)); return 1; }, mybook: v => { const [id, d] = v.split('|'); book(`${nameOf(id).replace(/[^\p{L}\p{N}]+/gu, '-')}-${d}`, [[Core.isDate(d) ? Core.day(d) : Core.monthName(d), workRows(S.rows.filter(r => r.uid === id && r.done && (Core.isDate(d) ? r.date === d : r.month === d)))]]); return 1; },
  // admin
  member: v => { const u = S.user(v), on = !u.approved; run(S.setMember(v, {approved: on, blocked: !on}, on ? 'Approved: {0}' : 'Login blocked: {0}'), on ? T('{0} can log in now', nm(u)) : T('{0} cannot log in now. The old work is kept.', nm(u)), () => S.setMember(v, {approved: !on, blocked: !!u.blocked}, 'Taken back: {0}')); return 1; },
  moveup: v => { const l = S.people.map(u => u.id), i = l.indexOf(v); if (i > 0) { [l[i - 1], l[i]] = [l[i], l[i - 1]]; run(S.orderPeople(l)); } return 1; },
  colsw: v => { const all = Core.sheetCols(S.settings), hide = all.filter(c => !c.on).map(c => c.k); settings({sheetHide: toggle(hide, v)}, 'Changed the columns of the sheet'); return 1; }, colup: v => { settings({sheetOrder: raise(Core.sheetCols(S.settings).map(c => c.k), +v)}, 'Changed the columns of the sheet'); return 1; },
  coldel: v => { const x = v[0] === 'x', k = x ? 'sheetExtra' : 'sheetColumns', old = S.settings[k] || []; run(S.saveSettings({[k]: old.filter(c => (x ? c.k : c) !== v.slice(2))}, 'Changed the columns of the sheet'), T('Column removed. Its data is kept.'), () => S.saveSettings({[k]: old}, 'Changed the columns of the sheet')); return 1; },
  delitem: v => { const [k, i] = v.split('|'), old = S.settings[k]; run(S.saveSettings({...listed(k), [k]: old.filter((_, j) => j !== +i)}, 'Removed from a list: {0}', [old[i]]), T('“{0}” removed', Core.show(old[i])), () => S.saveSettings({[k]: old}, 'Taken back: {0}', [old[i]])); return 1; },
  sw: v => { settings({homeShow: {...S.settings.homeShow, [v]: !S.settings.homeShow[v]}}, 'Changed the home page'); return 1; }, flag: v => { const on = v === 'needFinal' ? S.settings.needFinal === false : !S.settings[v]; settings({[v]: on}, 'Changed a setting: {0}', [v]); return 1; }, menusw: v => { settings({menuHide: toggle(S.settings.menuHide, v)}, 'Changed the menu'); return 1; },
  scene: v => { settings({heroScene: v}, 'Changed the home page'); return 1; }, homeup: v => { settings({homeOrder: raise(S.settings.homeOrder, +v)}, 'Changed the home page'); return 1; }, palette: v => { settings({look: JSON.parse(v)}, 'Changed the colours'); return 1; },
  clearimg: v => { const old = {[v]: S.raw[v], ...(v === 'siteLogo' ? {siteLogoLight: S.raw.siteLogoLight || ''} : {})}; run(S.saveSettings(Object.fromEntries(Object.keys(old).map(k => [k, ''])), 'Changed a picture'), T('The first one is back'), () => S.saveSettings(old, 'Changed a picture')); return 1; },
  // the file itself goes a little later, so that Undo still finds it
  songdel: v => { const old = S.settings.songs, x = old[+v]; Sound.quiet(); run(songs(old.filter((_, i) => i !== +v)), T('“{0}” removed', x.n), () => songs(old)); if (!x.link) setTimeout(() => { if (!S.settings.songs.some(y => y.k === x.k)) S.io.dropNasheed(x.k).catch(() => {}); }, 9000); return 1; }, songup: v => { run(songs(raise(S.settings.songs, +v)), T('Saved')); return 1; },
  // what is given to one person by name
  grant: v => { const [p, u] = v.split('|'); settings({grants: {...S.raw.grants, [p]: toggle(S.settings.grants[p] || [], u)}}, 'Changed a special duty'); return 1; }, offday: v => { settings({offDays: toggle(S.settings.offDays, +v)}, 'Changed a setting: {0}', ['offDays']); return 1; }, holdel: v => { const old = S.settings.holidays, h = old[+v]; run(S.saveSettings({holidays: old.filter((_, i) => i !== +v)}, 'Removed from a list: {0}', [h.n]), T('Deleted'), () => S.saveSettings({holidays: old}, 'Taken back: {0}', [h.n])); return 1; }, medit: v => { U.me = v; U.typed = {}; },
  // every work under a name that is no longer in the list gets one that is; nothing is deleted
  matchcat: (v, e) => { showList(e.target.closest('[data-a]'), {title: T('Match “{0}” with', Core.show(v)), on: [], items: ownCats().map(c => ({v: c, n: Core.show(c)})), act: async to => {
    await Promise.all(Array.from({length: 24}, (_, i) => S.io.loadMonth(Core.addMonths(today().slice(0, 7), -i))));
    const l = oldWorks(v).map(t => ({id: t.id, category: t.category || '', productionType: t.productionType || ''})), put = f => Promise.all(l.map(x => S.patchWork(x.id, f(x))));
    run(put(() => ({category: to, productionType: to})), T('{0}: category is now {1}', N(l.length, 'work'), Core.show(to)), () => put(({id, ...was}) => was)); }}); return 1; },
  itemup: v => { const [k, i] = v.split('|'); settings({...listed(k), [k]: raise(S.settings[k], +i)}, 'Changed the order of a list'); return 1; }, linkdel: v => { const [k, i] = v.split('|'), old = S.settings[k]; run(S.saveSettings({[k]: old.filter((_, j) => j !== +i)}, 'Removed from a list: {0}', [old[i].name]), T('Deleted'), () => S.saveSettings({[k]: old}, 'Taken back: {0}', [old[i].name])); return 1; },
  perm: v => { const [k, p] = v.split('|'), r = S.settings.roles[k]; roleSet(k, {can: toggle(r.can, p)}, 'Changed what a role may do: {0}', [r.name]); return 1; }, delrole: v => { const r = S.settings.roles[v]; if (S.users.some(u => u.role === v)) toast(T('First give the people of this role another role')); else run(S.saveSettings({roles: {...S.raw.roles, [v]: {...S.raw.roles[v], off: true}}}, 'Deleted: {0}', [r.name]), T('Deleted'), () => S.saveSettings({roles: {...S.raw.roles, [v]: {...S.raw.roles[v], off: false}}}, 'Taken back: {0}', [r.name])); return 1; },
  selall: v => { const l = v ? v.split('|') : []; U.sel = l.every(i => U.sel.includes(i)) ? [] : l; }, moreall: () => U.more = 1, bulkdel: async () => { const l = [...U.sel], n = l.length; U.sel = []; await run((async () => { for (const i of l) await S.bin('tasks', {id: i}, Core.cleanTitle(S.tasks.find(t => t.id === i)?.title)); })(), T('{0} moved to the trash', nf(n)), async () => { for (const i of l) await S.restore(S.trash.find(x => x.id === i)); }); return 1; },
  golive: () => { U.live = 1; go('home'); return 1; }, quiet: v => { settings({quietCats: toggle(S.settings.quietCats, S.settings.quietCats.find(q => Core.same(q) === Core.same(v)) || v)}, 'Changed a setting: {0}', ['quietCats']); return 1; }, golive2: () => { U.live = 1; }, livedone: () => { U.live = 0; toast(T('Everything is saved')); },
  hm: v => { U.hm = Core.addMonths(U.hm || U.hm0, +v); S.io.loadMonth(U.hm); S.io.loadMonth(Core.addMonths(U.hm, -1)); },
  popular: v => { const w = S.works.find(w => w.id === v); run(S.editSiteWork(v, {popular: w.popular === false, star: true}), w.popular === false ? T('Marked as popular') : T('Popular mark removed')); return 1; }, delsite: v => { const w = S.works.find(w => w.id === v); if (S.onTube(w)) run(S.editSiteWork(v, {hidden: true}), T('Taken off the page'), () => S.editSiteWork(v, {hidden: false})); else bin('portfolio', w, w.title); return 1; }, showsite: v => { run(S.editSiteWork(v, {hidden: false}), T('Back on the page')); return 1; },
  restore: v => { const x = S.trash.find(x => x.id === v); run(S.restore(x), T('“{0}” is back', x.title)); return 1; },
  backup: () => { run(S.io.backup().then(d => save(`dawah-media-backup-${today()}.json`, 'application/json', JSON.stringify(d, null, 1))), T('The backup is downloaded')); return 1; },
  // account
  google: () => { U.err = ''; S.io.google().then(() => go('work'), e => { if (!/popup-closed|cancelled/.test(e.code)) { U.err = why(e); render(); } }); return 1; },
  newpass: () => { run(S.io.forgot(S.account?.email), T('The link for a new password is in your email')); return 1; }, logout: () => { S.io.logout(); return 1; }
});
const songs = l => S.saveSettings({songs: l, ...(l.length ? {} : {nasheed: '', nasheedLink: ''})}, 'Changed the nasheed');
const songNow = next => Sound.playSong(S.settings.songs, async x => x.link || S.io.nasheed(x.k), next).then(() => render(), e => toast(CONFIG.demo ? T('Your nasheed will play here') : why(e)));
// A name in one language, kept beside the stored name. The stored name never changes, so old work stays where it is.
const listed = k => k === 'portfolioCategories' ? {catsNew: 2} : {}; // from now on the list is exactly as it stands in the dashboard
const dictUp = (n, up) => ({dict: {...S.raw.dict, [n]: {...S.raw.dict?.[n], ...up}}});
const goMonth = ym => { U.pm = ym; U.pday = ''; U.more = 0; if (ym !== 'all') { S.io.loadMonth(ym); } else S.io.loadAll?.(); };
const raise = (l, i) => { l = [...l]; [l[i - 1], l[i]] = [l[i], l[i - 1]]; return l; };
const roleSet = (k, up, text, v) => settings({roles: {...S.raw.roles, [k]: {...Core.ROLES[k], ...S.raw.roles?.[k], ...(k === 'director' ? {can: S.settings.roles[k]?.can || [], v: 2} : {}), ...up}}}, text, v);
// where one goes after correcting a work: the own page, or back to the member it belongs to
const afterWork = t => t.uid === S.me.id ? 'work' : mURL(t.uid, 'work', Core.month(t));
function bin(col, item, title, to) { run(S.bin(col, item, title), T('“{0}” moved to the trash', title), () => S.restore(S.trash.find(x => x.id === item.id) || {id: item.id, col, title, data: (({id, ...d}) => d)(item)})); if (to) go(to); }

document.addEventListener('click', e => {
  if (e.target.closest('.top a, footer a')) step(false);
  const w = canLive() && e.target.closest('[data-tx]'), im = canLive() && e.target.closest('[data-img]');
  if (im) { e.preventDefault(); const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; f.dataset.upload = im.dataset.img; f.onchange = () => takeImage(f); f.click(); return; }
  if (w) { e.preventDefault(); if (w.isContentEditable) return; w.textContent = txt(w.dataset.tx); w.contentEditable = 'plaintext-only'; w.focus(); getSelection().selectAllChildren(w); return; }
  const b = e.target.closest('[data-a]');
  if (!b) { if (e.target.closest('a[href^="#"]')) Sound.play('page'); return; }
  if (b.disabled) return; if (b.closest('.burger')) b.closest('.burger').open = false;
  const {a, v} = b.dataset; if (!['fixed', 'ownDone', 'tick', 'sound', 'pop', 'dpop', 'rowmenu'].includes(a)) Sound.play('tap');
  if (A[a](v, e) !== 1) { render(); document.querySelector(`[data-a="${a}"]${v === undefined ? '' : `[data-v="${CSS.escape(v)}"]`}`)?.focus({preventScroll: true}); }
});
document.addEventListener('focusout', e => { const t = e.target, k = t.dataset?.tx; if (!k) return; const v = t.textContent.trim(), old = txt(k); t.contentEditable = false; delete t.dataset.tx; if (v !== old) run(S.saveText(k, v), T('Saved'), () => S.saveText(k, old)); render(); });
document.addEventListener('keydown', e => {
  const t = e.target; if (e.isComposing) return;
  if (t.dataset?.tx && ['Enter', 'Escape'].includes(e.key)) { e.preventDefault(); if (e.key === 'Escape') t.textContent = txt(t.dataset.tx); t.blur(); }
  if (t.id === 'q-t' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); t.form.requestSubmit(); }
  if (t.matches?.('textarea.cell.grow') && e.key === 'Enter') { e.preventDefault(); t.blur(); if (U.fill && t.id === 'c-' + U.fill.id) setTimeout(fillOn, 60); }
  if (e.key === 'Escape') { U.fill = null; if (drag?.on) dragEnd(); closeList(1); }
});
async function takeImage(t) {
  const k = t.dataset.upload, f = t.files[0]; if (!f) return; let up;
  try { const src = await shrink(f, k !== 'creditPhoto'); up = {[k]: src, ...(k === 'siteLogo' ? {siteLogoLight: await lighten(src)} : {})}; } catch { return toast(T('The picture could not be opened')); }
  const old = Object.fromEntries(Object.keys(up).map(x => [x, S.raw[x] || ''])); run(S.saveSettings(up, 'Changed a picture'), T('Changed on the whole site'), () => S.saveSettings(old, 'Changed a picture'));
}
// The black letters of a logo turn white for dark surfaces; its colours stay.
const lighten = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = i.width; c.height = i.height; x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, c.width, c.height), p = d.data; for (let n = 0; n < p.length; n += 4) { const hi = Math.max(p[n], p[n + 1], p[n + 2]), lo = Math.min(p[n], p[n + 1], p[n + 2]); if (hi - lo < 40 && hi < 200) for (let j = 0; j < 3; j++) p[n + j] = 255 - p[n + j]; } x.putImageData(d, 0, 0); ok(c.toDataURL('image/webp', .92)); }; i.onerror = no; i.src = src; });
const redo = (id, html) => { const b = document.getElementById(id); if (b) Patch.to(b, html, U.typed); };
document.addEventListener('input', e => {
  const t = e.target; if (t.id && t.type !== 'password') U.typed[t.id] = t.type === 'checkbox' ? t.checked : t.value;
  if (t.classList.contains('grow')) grow(t);
  if (t.id === 'q-t') { if (!t.value.trim()) { U.d = {...fresh(U.d.date), dateSet: U.d.dateSet}; U.pick = ''; } redo('q-m', entryMeta()); }
  if (t.id === 'p-x') redo('p-n', pasteNote(readPaste(t.value)));
  if (U.plan && {'pl-d': 1, 'pl-h': 1, 'pl-p': 1, 'pl-n': 1}[t.id]) { U.plan[{'pl-d': 'date', 'pl-h': 'time', 'pl-p': 'place', 'pl-n': 'note'}[t.id]] = t.value; delete U.typed[t.id]; }
  if (t.dataset.look) { U.lookNow = {...Core.LOOK, ...S.raw.look, ...U.lookNow, [t.dataset.look]: t.value}; for (const [n, v] of Object.entries(Core.look(U.lookNow))) document.documentElement.style.setProperty(n, v); }
  if (['m-q', 'p-q', 's-l', 'al-q', 'd-q', 'g-q', 'gq', 'lq'].includes(t.id)) render();
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (t.id === 'q-d' && Core.isDate(t.value) && t.value <= today()) { Object.assign(U.d, {date: t.value, dateSet: 1}); U.pick = ''; delete U.typed['q-d']; render(); }
  if (t.id === 'q-b') { delete U.typed['q-b']; if (t.value && (!Core.isDate(t.value) || t.value >= (lines()[0]?.date || U.d.date))) toast(T('The beginning must be before the day it was finished')); else U.d.start = t.value; render(); }
  if (t.id === 'pl-d') render();
  if ('pm' in d) { goMonth(t.value); render(); } if ('pw' in d) { U.pw = t.value; render(); }
  if (d.cell) cell(t);
  if (d.rowcat) { const x = S.tasks.find(y => y.id === d.rowcat), was = {category: x.category || '', productionType: x.productionType || ''}; run(S.patchWork(x.id, {category: t.value, productionType: t.value}), T('Category is now {0}', Core.show(t.value)), () => S.patchWork(x.id, was)); }
  if (d.set) { const old = S.raw[d.set] ?? ''; if (t.type === 'url' && !link1(t.value.trim())) return; delete U.typed[t.id]; run(S.saveSettings({[d.set]: t.value.trim()}, 'Changed a setting: {0}', [d.set]), T('Saved'), () => S.saveSettings({[d.set]: old}, 'Taken back: {0}', [d.set])); }
  if (d.txt) { const [lang, k] = d.txt.split('|'), old = Core.text(S.raw, k, lang); delete U.typed[t.id]; run(S.saveText(k, t.value.trim(), lang), T('Saved'), () => S.saveText(k, old, lang)); }
  if (d.look) { const old = S.raw.look || {}; U.lookNow = null; run(S.saveSettings({look: {...Core.LOOK, ...old, [d.look]: t.value}}, 'Changed the colours'), T('Saved'), () => S.saveSettings({look: {...Core.LOOK, ...old}}, 'Changed the colours')); }
  if (d.upload) takeImage(t);
  if ('song' in d && t.files.length) addSongs([...t.files]);
  if (d.nm) { const i = d.nm.indexOf('|'), lang = d.nm.slice(0, i), n = d.nm.slice(i + 1), old = S.raw.dict?.[n]?.[lang] || ''; run(S.saveSettings(dictUp(n, {[lang]: t.value.trim()}), 'Changed a name: {0}', [n]), T('Saved'), () => S.saveSettings(dictUp(n, {[lang]: old}), 'Taken back: {0}', [n])); }
  if (d.own) { const [id, k] = d.own.split('|'), x = S.tasks.find(y => y.id === id), v = t.value.trim(); delete U.typed[t.id]; if (v && v !== x[k]) { const was = x[k]; run(S.patchWork(id, {[k]: v}), T('Saved'), () => S.patchWork(id, {[k]: was})); } else t.value = x[k]; }
  if ('keeper' in d) run(S.setKeeper(t.value), t.value ? T('{0} keeps the equipment now', nameOf(t.value)) : T('Saved'));
  if ('board2' in d) { delete U.typed[t.id]; const old = S.board?.text || ''; run(S.saveBoard(t.value.trim()), T('Saved'), () => S.saveBoard(old)); }
  if (d.itcond) { const [id, k] = d.itcond.split('|'); giveBack(id, [+k], t.value); }
  const pic1 = ('shot' in d && [560, 9e4]) || ('design' in d && [640, 1e5]); if (pic1 && t.files[0]) { const f = t.files[0]; Promise.all([sized(f, ...pic1), 'design' in d ? sized(f, 1600, 85e4) : '']).then(([a, b]) => { U.photo = a; U.big = b; render(); }, () => toast(T('The picture could not be opened'))); }
  if (d.cn) { const old = S.raw.sheetNames?.[d.cn], was = typeof old === 'string' ? {en: /[\u0980-\u09FF]/.test(old) ? '' : old, bn: old} : old || {}; settings({sheetNames: {...S.raw.sheetNames, [d.cn]: {en: '', bn: '', ...was, [Lang.now]: t.value.trim()}}}, 'Changed the columns of the sheet'); }
  if (d.rn && t.value.trim()) settings(dictUp(S.settings.roles[d.rn].name, {[Lang.now]: t.value.trim()}), 'Changed the name of a role');
  if (d.work) { const [i, k] = d.work.split('|'); if (t.value.trim()) run(S.editSiteWork(i, {[k]: t.value.trim()}), T('Saved')); }
  if ('fm' in d) { U.fm = t.value; U.sel = []; render(); }
  if (d.pick) { U.sel = toggle(U.sel, d.pick); render(); }
  if ('bulk' in d && t.value) { const l = U.sel.map(i => S.tasks.find(x => x.id === i)), was = l.map(x => ({category: x.category || '', productionType: x.productionType || ''})), v = t.value; U.sel = []; run(Promise.all(l.map(x => S.patchWork(x.id, {category: v, productionType: v}))), T('{0}: category is now {1}', N(l.length, 'work'), Core.show(v)), () => Promise.all(l.map((x, i) => S.patchWork(x.id, was[i])))); }
  if (d.role) { const u = S.user(d.role), old = u.role; run(S.setMember(d.role, {role: t.value}, 'Changed the role of {0}'), T('Role changed'), () => S.setMember(d.role, {role: old}, 'Changed the role of {0}')); }
  if (d.ap) settings({approvers: {...S.settings.approvers, [d.ap]: t.value}}, 'Changed who approves');
  if ('file' in d && t.files[0]) shrink(t.files[0], 0, 640).then(src => { U.photo = src; render(); }, () => toast(T('The picture could not be opened')));
});
// Pictures are made small before saving. A portrait is cut square; a logo keeps its shape and its clear background.
async function addSongs(l) {
  const big = l.filter(f => f.size > 7e5), ok = l.filter(f => f.size <= 7e5), typed = val('so-n'); if (big.length) toast(T('Each file must be under 700 KB. Make it smaller or give a link.')); if (!ok.length) return; delete U.typed['so-n'];
  await run((async () => { const add = []; for (const f of ok) { const src = await new Promise((y, n) => { const x = new FileReader(); x.onload = () => y(x.result); x.onerror = n; x.readAsDataURL(f); }), k = 'nasheed-' + Date.now().toString(36) + add.length; await S.io.saveNasheed(k, src); add.push({k, n: ok.length === 1 && typed || f.name.replace(/\.[^.]+$/, ''), link: ''}); } await songs([...S.settings.songs, ...add]); })(), T('The nasheed is on the home page')); render();
}
const shrink = (f, whole, side = 260) => new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(f); i.onload = () => { const c = document.createElement('canvas'), x = c.getContext('2d'); if (whole) { const k = Math.min(1, 420 / Math.max(i.width, i.height)); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); x.drawImage(i, 0, 0, c.width, c.height); } else { const s = Math.min(i.width, i.height); const z = c.width = c.height = Math.min(side, s); x.drawImage(i, (i.width - s) / 2, (i.height - s) / 2, s, s, 0, 0, z, z); } URL.revokeObjectURL(u); ok(whole ? c.toDataURL('image/webp', .92) : c.toDataURL('image/jpeg', .82)); }; i.onerror = no; i.src = u; });

Object.assign(F, {
  async add() {
    const typed = U.typed['q-t'], list0 = lines(), url = val('q-l'), dup = doubles(list0); if (!list0.length) { toast(T('Write the name of the work')); return $('#q-t').focus(); }
    if (!link1(url)) return; if (dup.some(d => d.hit.how === 'like')) return toast(T('First say if it is the same work'));
    const list = list0.filter(x => !dup.some(d => d.x.title === x.title)); if (!list.length) return toast(T('Already on the production sheet in your name, so it is counted once'));
    const n = list.reduce((a, x) => a + x.qty, 0), was = U.d, open = list.every(x => x.status !== 'Completed');
    delete U.typed['q-t']; delete U.typed['q-l']; U.pick = ''; U.d = {...fresh(was.date), dateSet: was.dateSet}; $('#q-t').value = ''; cheer();
    const r = await run(S.addWork(list.map(x => ({...x, link: url, notDup: was.fine?.includes(Core.norm(x.title))}))), open ? T('Kept in your hands') : T('{0} added', n > 1 ? N(n, 'work') : `“${list[0].title}”`) + (dup.length ? ` ${T('{0} left out, it is on the sheet', nf(dup.length))}` : ''), async ids => { for (const id of ids) await S.bin('tasks', {id}, list[0].title); });
    if (!r) { U.typed['q-t'] = typed; U.d = was; }
    render(); if (matchMedia('(pointer:fine)').matches) $('#q-t')?.focus();
  },
  async edit() { const id = route().id, url = val('e-l'), t0 = S.tasks.find(x => x.id === id), b = val('e-b'); if (!link1(url)) return; if (b && b > val('e-d')) return toast(T('The beginning must be before the day it was finished')); if (await run(S.editWork(id, {title: val('e-t'), date: val('e-d'), cat: val('e-c'), status: val('e-s'), ...(b === (t0?.start || '') ? {} : {start: b === val('e-d') ? '' : b}), ...($('#e-f') ? {from: val('e-f')} : {}), qty: Math.max(1, +val('e-n') || 1), link: url, platform: U.e.plat.join(', ')}), T('Saved'))) go(afterWork(t0)); },
  async paste() { const l = readPaste(val('p-x')); if (!l.length) return toast(T('Paste the rows first')); delete U.typed['p-x']; U.paste = 0; const r = await run(S.newRows(l), T('{0} added to the sheet', N(l.length, 'row')), async ids => { for (const id of ids) await S.bin('tasks', S.tasks.find(t => t.id === id), ''); }); if (r) cheer(); render(); },
  reject() { const why = val('r-t'); if (!why) { toast(T('Please write why')); return $('#r-t').focus(); } const t = S.tasks.find(t => t.id === route().id); delete U.typed['r-t']; run(S.tick(t.id, state(t).step, false, why), T('Sent back with the reason'), x => x()); },
  async publish() { const url = val('u-l'), id = route().id, d = val('u-d'); if (!link1(url)) return; if (url) await S.patchProject(id, {publishLink: url}); delete U.typed['u-l']; publish(id, d); },
  async note() { const t = val('note-t'); if (!t) return; delete U.typed['note-t']; $('#note-t').value = ''; if (!await run(S.comment(route().id, t))) U.typed['note-t'] = t; },
  async link(id) { const n = val('k-n'), u = val('k-u'); if (!link1(u)) return; U.typed = {}; await run(S.setCell(id, 'links', [...(S.tasks.find(t => t.id === id).links || []), {n, u}]), T('Saved'), x => x()); render(); },
  async fix(id) { const t = val('fx-t'), a = val('fx-a'); if (!t) return; delete U.typed['fx-t']; delete U.typed['fx-a']; $('#fx-t').value = $('#fx-a').value = ''; await run(S.fix(id, Core.en(a), t), ''); $('#fx-a')?.focus(); },
  async plan(id) { const p = U.plan; if (!p.date) return; const {id: _, date, ...x} = p; if (await run(S.savePlan(id, x, date), T('Saved. Everyone on it is told.'))) { U.plan = null; render(); } },
  async idea() { const t = val('i-t'); if (!t) return; delete U.typed['i-t']; $('#i-t').value = ''; cheer(); await run(S.idea(t), T('Your idea is sent')); },
  async profile(id) {
    // a position is written in the language of the page; the stored name stays when it is a known one
    const pos = val('f-r'), known = [S.user(id).designation, ...S.settings.jobs, ...S.users.map(u => u.designation)].find(j => j && [j, Core.nameIn('en', j), Core.nameIn('bn', j)].includes(pos)), up = {name: val('f-n'), nameBn: val('f-nb'), designation: known || pos, bio: val('f-b'), ...(U.photo ? {photo: U.photo} : {})};
    if ($('#f-s')) { const v = Core.slugify(val('f-s')); if (v !== S.slugs().get(id)) { if ([...S.slugs()].some(([u, x]) => u !== id && x === v)) return toast(T('Somebody else has this short name')); up.slug = v; } }
    if (await run(S.saveProfile(id, up), T('Saved'))) go(mURL(id));
  },
  async meeting(id) { const m = {title: val('mt-t'), date: val('mt-d'), time: val('mt-h'), place: val('mt-p'), agenda: val('mt-a'), decisions: val('mt-c')}; if (await run(S.saveMeeting(id, m), T('Saved'))) { U.me = ''; U.typed = {}; render(); } },
  async songlink() { const l = val('so-l'); if (!link1(l)) return; const n = val('so-n') || T('Nasheed'); U.typed = {}; await run(songs([...S.settings.songs, {k: 'l' + Date.now().toString(36), n, link: l}]), T('The nasheed is on the home page')); render(); },
  holiday() { const n = val('ho-n'), from = val('ho-f'), to = val('ho-t') || from; if (!n || !Core.isDate(from)) return; if (to < from) return toast(T('The last day is before the first day')); for (const x of ['ho-n', 'ho-f', 'ho-t']) { delete U.typed[x]; $('#' + x).value = ''; } settings({holidays: [...S.settings.holidays, {n, from, to}].sort((a, b) => b.from.localeCompare(a.from))}, 'Added to a list: {0}', [n]); },
  addlink(k) { const name = val('ln-' + k), bn = val('lb-' + k), url = val('lu-' + k); if (!link1(url)) return; U.typed = {}; settings({[k]: [...(S.settings[k] || []), {name, url}], ...(bn ? dictUp(name, {en: name, bn}) : {})}, 'Added to a list: {0}', [name]); },
  newrole() { const name = val('a-role'); if (!name) return; delete U.typed['a-role']; $('#a-role').value = ''; roleSet('r' + Date.now().toString(36), {name, can: [], off: false}, 'Added a role: {0}', [name]); },
  async sitework() { const u = val('w-u'); if (!link1(u)) return; if (await run(S.addSiteWork({title: val('w-t'), url: u, category: val('w-c'), popular: true}), T('Saved'))) { U.typed = {}; render(); } },
  // The old site shows the stored name: Bangla for the kinds of work, English for the rest. Both names are kept.
  additem(k) { const en = val('a-' + k), bn = val('b-' + k), t = k === 'portfolioCategories' ? bn : en; if (!en || !bn) return; if (S.settings[k].some(x => [Core.nameIn('en', x), Core.nameIn('bn', x), x].some(n => [en, bn].includes(n)))) return toast(T('It is already there')); for (const x of ['a-', 'b-']) { delete U.typed[x + k]; $('#' + x + k).value = ''; } settings({...listed(k), [k]: [...S.settings[k], t], ...dictUp(t, {en, bn})}, 'Added to a list: {0}', [t]); },
  addcol() { const n = val('ac-n'), type = val('ac-t'); if (!n) return; U.typed = {}; if (type === 'people') { if (S.settings.sheetColumns.includes(n)) return toast(T('It is already there')); return settings({sheetColumns: [...S.settings.sheetColumns, n]}, 'Changed the columns of the sheet'); } settings({sheetExtra: [...(S.settings.sheetExtra || []), {k: 'e' + Date.now().toString(36), n, type}]}, 'Changed the columns of the sheet'); },
  login: () => enter(() => S.io.login(val('l-e'), $('#l-p').value), 'work'),
  forgot: () => enter(() => S.io.forgot(val('l-e')).catch(e => { if (e.code !== 'auth/user-not-found') throw e; }), '', () => U.sent = 1),
  signup: () => CONFIG.demo ? (toast(T('Sent. Waiting for approval.')), go('login')) : enter(() => S.io.signup(val('l-e'), $('#l-p').value, {name: val('l-n'), designation: val('l-r')}), 'work'),
  finish: () => enter(() => S.io.finish({name: val('l-n'), designation: val('l-r')}), 'work'), none: () => 0
});
async function enter(job, to, then) { const b = $('form button:not([type=button])'); b.disabled = true; try { await job(); U.err = ''; then?.(); if (to) go(to); else render(1); } catch (e) { U.err = why(e); render(); } }
document.addEventListener('submit', e => { e.preventDefault(); F[e.target.dataset.f]?.(e.target.dataset.id); });

// Which folds are open is remembered while the page is drawn again.
document.addEventListener('toggle', e => {
  const t = e.target, k = t.dataset?.d; if (!k || !t.isConnected) return; const was = U.od.has(k); t.open ? (U.od.add(k), U.oc.delete(k)) : (U.od.delete(k), U.oc.add(k)); if (was || !t.open) return;
  if (k[0] === 'w') render(); if (t.dataset.hist) { const id = t.dataset.hist; S.io.history(id).then(l => { U.hist = {[id]: l}; render(); }, () => { U.hist = {[id]: []}; render(); }); }
}, true);
document.addEventListener('pointerdown', e => { if (!e.target.closest?.('#pop')) { if (list) closeList(); if (!(U.fill && e.target.id === 'c-' + U.fill.id)) U.fill = null; } const b = $('.burger[open]'); if (b && !b.contains(e.target)) b.open = false; });
document.addEventListener('wheel', e => { if (list && !e.target.closest?.('#pop')) closeList(); }, {passive: true});

let where = location.hash;
function arrive() {
  const {p, id} = route(), from = where; closeList(); if (from !== location.hash) U.from = from;
  if (p === 'production' && S.isIn && !runs() && !/^#(project-|production)/.test(from)) { U.scope = inside ? 'mine' : 'all'; U.pm = ''; } // from the own menu the own works, from the public pages everybody's
  if (p === 'production' && !/^#(project-|production)/.test(from)) U.pday = '';
  if (where !== location.hash) { U.typed = {}; U.err = ''; U.photo = null; U.sent = 0; U.od = new Set(); U.oc = new Set(); U.plan = null; U.dy = null; U.po = ''; U.hist = null; U.play = U.big = U.why = U.pe = U.me = ''; U.allnotes = 0; where = location.hash; }
  U.d = fresh(p === 'add' && Core.isDate(id) && id <= today() ? id : today()); if (p === 'edit') U.e = {}; U.sel = []; U.more = 0; U.pick = ''; U.paste = 0;
  if (p === 'notices' && S.isIn) { keep('dm-due', dueKey()); U.fresh = new Set(S.notices.filter(n => !n.seen).map(n => n.id)); S.readNotices().catch(() => {}); }
  // double works are looked for in the whole last year, so the older months are read when the list is opened
  if (S.isSuper && (p === 'notices' || (p === 'admin' && id === 'doubles'))) { dupLook(); if (p === 'admin') for (let i = 3; i < 12; i++) S.io.loadMonth(Core.addMonths(today().slice(0, 7), -i)); }
  if (p !== 'home') Sound.quiet(); if (!['home', 'works', 'team', 'login', 'signup', 'forgot', 'video'].includes(p)) U.live = 0;
  const draw = () => { render(1); try { history.replaceState({in: inside}, ''); } catch {} if (!backToSheet(from)) scrollTo(0, 0); };
  document.startViewTransition && !S.isIn && S.auth !== 'wait' && !calm.matches && !document.hidden ? document.startViewTransition(draw).ready.catch(() => {}) : draw();
}
// Back and forward return to the page as it was, inside or not. The public menu and footer never lead inside.
addEventListener('hashchange', () => { U.fix = ''; const was = history.state?.in; if (was !== undefined) step(was); document.querySelectorAll('dialog[open]').forEach(d => d.close()); arrive(); });
// The home picture follows the pointer a little, layer by layer.
// The layers of the picture at the top follow the pointer softly, each by its own depth.
const lean = {to: [0, 0], at: [0, 0], on: false};
const layers = () => document.querySelectorAll(':is(.hero,.gart)>.set>:is(.ly1,.ly2,.ly3)').forEach(g => { const [x, y] = {ly1: [14, 8], ly2: [26, 0], ly3: [70, 14]}[g.classList[0]]; g.style.transform = `translate(${(-x * lean.at[0]).toFixed(2)}px,${(-y * lean.at[1]).toFixed(2)}px)`; });
const follow = () => { let far = 0; lean.at = lean.at.map((v, i) => { const d = lean.to[i] - v; far = Math.max(far, Math.abs(d)); return v + d * .06; }); layers(); lean.on = far > .002 && !!$('.set'); if (lean.on) requestAnimationFrame(follow); };
addEventListener('pointermove', e => { if (calm.matches || e.pointerType === 'touch' || !$('#app .set')) return; lean.to = [e.clientX / innerWidth - .5, e.clientY / innerHeight - .5]; if (!lean.on) { lean.on = true; requestAnimationFrame(follow); } });
// The page is written anew whenever something changes. The picture is kept, and its movements go on from where they were.
function steady(was) {
  const set = $('#app .set'); if (!set) return; if (was && was !== set && was.dataset.hero === set.dataset.hero) set.replaceWith(was);
  layers(); $('#app .set').getAnimations?.({subtree: true}).forEach(a => { if (a.effect.getTiming().iterations === Infinity) a.startTime = 0; });
}
// The menu stays at the top: clear over the picture, solid and slimmer after scrolling a little.
const slim = () => document.documentElement.classList.toggle('sc', scrollY > 24); addEventListener('scroll', slim, {passive: true}); slim();
// Opened from the icon on the phone: somebody already logged in starts at their own work, everybody else at the home page.
let fromIcon = /[?&]app\b/.test(location.search) && !location.hash;
S.on(() => { if (fromIcon && S.auth !== 'wait') { fromIcon = false; if (S.isIn && route().p === 'home') go('work'); } });
// At opening the information comes in many parts (page() asks for what this page needs besides). The page is drawn when they are together (firebase.js says when), not once for each part.
let shown; S.on(() => {
  const k = S.auth; if (k !== 'wait' && shown !== k) keep('dm-was', S.isIn ? '1' : '');
  if (shown === k && !S.ready) return void page(); if (shown === k && page().p === drawnP) return later(); if (S.isIn && !S.ready && page().p !== 'splash') { shown = k; return; } shown = k; render(page().p !== drawnP);
});
if (route().p === 'add') U.d = fresh(Core.isDate(route().id) ? route().id : today());
// The videos for the monitor on the home page. What came last time is shown at once, and stays when nothing comes.
try { S.tv ||= JSON.parse(keep('dm-tv')); } catch {}
// The videos for Published Work, in the same way.
try { S.tube = JSON.parse(keep('dm-tube')); S.changed(); } catch {}
render(1); shown = S.auth;
if (CONFIG.videos) addEventListener('load', () => fetch(CONFIG.videos).then(r => r.ok ? r.json() : null).then(d => { const s = JSON.stringify(d); if (!d?.channels?.some(c => c.videos?.length) || s === keep('dm-tv')) return; S.tv = d; keep('dm-tv', s); if (route().p === 'home') render(); }).catch(() => {}));
if (CONFIG.published) addEventListener('load', () => fetch(CONFIG.published).then(r => r.ok ? r.json() : null).then(d => { if (!d?.videos?.length || d.at === S.tube?.at) return; S.tube = d; keep('dm-tube', JSON.stringify(d)); S.changed(); }).catch(() => {}).finally(() => { if (!S.tube) { S.tube = {videos: []}; S.changed(); } }));
if (!CONFIG.demo) import('./firebase.js').catch(e => { console.error(e); S.auth = 'out'; S.changed(); toast(T('No connection. Check the internet and open the page again.')); });
