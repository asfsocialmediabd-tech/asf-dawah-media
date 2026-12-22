// Shows the right page, and handles taps, forms and typing.
const $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)');
const keep = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
const fresh = (date = today()) => ({date, dateSet: date !== today(), cat: '', qty: 1, status: 'Completed', plat: []});
let U = {typed: {}, d: fresh(), e: {}, p: null, k: null, sel: [], view: keep('dm-view') || (innerWidth > 680 ? 'board' : 'track'), pf: '', filter: '', at: 0, err: '', theme: keep('dm-theme') || ''};
const theme = () => { if (!CONFIG.demo || U.theme) U.theme ? document.documentElement.dataset.theme = U.theme : delete document.documentElement.dataset.theme; };
theme();

function page() {
  const r = route(); let {p, id} = r;
  if (OPEN.includes(p)) { if (['login', 'signup', 'forgot'].includes(p) && S.auth === 'in') p = 'work'; else if (['login', 'signup'].includes(p) && S.auth === 'new') p = 'finish'; else if (['login', 'signup'].includes(p) && S.auth === 'pending') p = 'pending'; }
  else if (S.auth === 'wait') p = 'splash';
  else if (S.auth !== 'in') p = {new: 'finish', pending: 'pending'}[S.auth] || 'login';
  else if (p === 'admin' ? !isDesk() : NEEDS[p] && !S.can(NEEDS[p])) p = 'work';
  if (['report', 'mine', 'member', 'admin'].includes(p) && S.isIn && /\d{4}-\d\d$/.test(id)) for (const n of [0, -1]) S.io.loadMonth(Core.addMonths(ymOf(id), n));
  return {p, id};
}
V.splash = () => `<div class="splash">${logo()}</div>`;
const INSIDE = p => S.isIn && !['home', 'works', 'video', 'login', 'forgot', 'signup'].includes(p);
function render(enter) {
  if (document.activeElement?.dataset.tx) { U.late = 1; return; } // somebody is rewriting words on the page
  const {p, id} = page(), spots = !enter && !calm.matches ? where2() : null, app = $('#app'), on = PARENT[p] || p, act = document.activeElement, had = act?.id && app.contains(act) && {id: act.id, a: act.type === 'text' || act.tagName === 'TEXTAREA' || act.type === 'search' ? act.selectionStart : null};
  document.title = `${TITLES[p] || 'লগইন'} | দাওয়াহ মিডিয়া${CONFIG.demo ? ' নমুনা' : ''}`;
  paint(); const body = V[p](id), bar = NAV();
  app.innerHTML = p === 'admin' ? body : INSIDE(p) ? `<div class="app"><nav class="rail" aria-label="মূল মেনু"><a class="bl" href="#home" aria-label="হোম পেজ">${brand()}</a>${bar.map(([k, n, i]) => `<a href="#${k}" class="k-${k}" ${k === (p === 'add' ? 'add' : on) ? 'aria-current="page"' : ''}>${ic(i)}<span>${n}</span></a>`).join('')}<a href="#more" class="k-more" ${on === 'more' ? 'aria-current="page"' : ''}>${ic('more')}<span>আরও</span></a><div class="end"><a class="me" href="#profile">${av(S.me.id)}<span>${esc(S.me.name)}<small>${esc(S.me.designation)}</small></span></a>${snd()}</div></nav><main>${CONFIG.demo ? as() : ''}${body}</main></div>` : body + liveBar();
  app.classList.toggle('in', !!enter);
  for (const [k, v] of Object.entries(U.typed)) { const el = document.getElementById(k); if (el && !el.readOnly && el.type !== 'file') el.value = v; }
  app.querySelectorAll('.grow').forEach(grow);
  if (had) { const el = document.getElementById(had.id); el?.focus({preventScroll: true}); if (had.a !== null) try { el.setSelectionRange(had.a, had.a); } catch {} }
  if (spots) glide(spots);
  if (enter && !calm.matches) { app.querySelectorAll('[data-see],[data-n]').forEach(el => seen.observe(el)); }
}
// Numbers count up and sections wake when they come into view, not before.
const seen = new IntersectionObserver(l => l.forEach(({target: t, isIntersecting}) => { if (!isIntersecting) return; seen.unobserve(t); if ('see' in t.dataset) t.classList.add('seen'); if (t.dataset.n) countUp(t); }), {threshold: .15});
// When something changes, rows and cards slide to their new places instead of jumping.
const where2 = () => { const m = new Map(); document.querySelectorAll('[data-k]').forEach(e => { const r = e.getBoundingClientRect(); m.set(e.dataset.k, [r.left, r.top]); }); return m; };
function glide(was) {
  document.querySelectorAll('[data-k]').forEach(e => {
    const r = e.getBoundingClientRect(), o = was.get(e.dataset.k); if (r.top > innerHeight + 200 || r.bottom < -200) return;
    if (!o) { if (was.size) e.animate([{opacity: 0, transform: 'scale(.94)'}, {opacity: 1, transform: 'none'}], {duration: 380, easing: 'cubic-bezier(.2,1.4,.4,1)'}); return; }
    const x = o[0] - r.left, y = o[1] - r.top; if (Math.abs(x) + Math.abs(y) > 2) e.animate([{transform: `translate(${x}px,${y}px)`}, {transform: 'none'}], {duration: 460, easing: 'cubic-bezier(.2,.8,.2,1)'});
  });
}
// Colours and the tab icon follow what the super admin chose.
let painted = '';
function paint() {
  const k = JSON.stringify(S.raw.look || {}) + (S.raw.siteLogo || '').length; if (k === painted) return; painted = k;
  for (const [n, v] of Object.entries(Core.look(S.raw.look))) document.documentElement.style.setProperty(n, v);
  const l = document.querySelector('link[rel=icon]'); if (l) l.href = logoSrc();
}
const as = () => `<div class="as"><span>নমুনা। কার চোখে দেখবেন?</span><div class="chips">${[['tn', 'ভিডিও এডিটর'], ['nf', 'ডিজাইনার'], ['sk', 'সোশ্যাল মিডিয়া'], ['im', 'প্রোডাকশন ম্যানেজার'], ['fr', 'সুপার অ্যাডমিন']].map(([k, n]) => press(k, S.me.id === k, 'as', n)).join('')}</div></div>`;
const grow = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 3 + 'px'; };
function countUp(el) { const n = +el.dataset.n, t0 = performance.now(), f = t => { const k = Math.max(0, Math.min(1, (t - t0) / 1100)); el.textContent = bn(Math.round(n * (1 - (1 - k) ** 4))); if (k < 1 && el.isConnected) requestAnimationFrame(f); }; f(t0); }
// A small burst of eight-pointed stars when something is finished.
function burst(x, y) {
  if (calm.matches) return;
  for (let i = 0; i < 12; i++) { const d = document.createElement('i'), a = i / 12 * 6.28, r = 46 + i % 3 * 22, at = k => `translate(calc(-50% + ${Math.cos(a) * r * k}px),calc(-50% + ${Math.sin(a) * r * k}px))`; d.className = 'spark'; d.style.cssText = `left:${x}px;top:${y}px;background:${['var(--gold)', 'var(--lime)', 'var(--btn)'][i % 3]}`; document.body.append(d); d.animate([{transform: at(0) + ' scale(.2)', opacity: 1}, {transform: at(1) + ' rotate(160deg) scale(1)', opacity: 1, offset: .6}, {transform: at(1.2) + ' rotate(220deg) scale(0)', opacity: 0}], {duration: 850, easing: 'cubic-bezier(.2,.8,.3,1)'}).onfinish = () => d.remove(); }
}
let undo, tt;
function toast(m, u) { undo = u; const t = $('#toast'); t.innerHTML = `<span></span>${u ? '<button data-a="undo">ফেরান</button>' : ''}`; t.firstChild.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, u ? 7000 : 4000); }
const go = h => { if (location.hash === '#' + h) render(1); else location.hash = h; };
const WHY = {'auth/invalid-credential': 'ইমেইল বা পাসওয়ার্ড মেলেনি।', 'auth/wrong-password': 'ইমেইল বা পাসওয়ার্ড মেলেনি।', 'auth/user-not-found': 'ইমেইল বা পাসওয়ার্ড মেলেনি।', 'auth/invalid-email': 'ইমেইল ঠিকানাটি ঠিক নয়।', 'auth/email-already-in-use': 'এই ইমেইলে অ্যাকাউন্ট আছে। লগইন করুন।', 'auth/weak-password': 'আরও শক্ত পাসওয়ার্ড দিন, অন্তত ৮ অক্ষর।', 'auth/too-many-requests': 'অনেকবার চেষ্টা হয়েছে। একটু পরে আবার দিন।', 'auth/network-request-failed': 'ইন্টারনেট সংযোগ দেখুন।', 'auth/operation-not-allowed': 'এই পথে লগইন এখনও চালু হয়নি।', 'auth/popup-blocked': 'ব্রাউজার Google-এর জানালা আটকে দিয়েছে। অনুমতি দিয়ে আবার চাপুন।', 'permission-denied': 'এটি করার অনুমতি আপনার নেই।', demo: 'আসল সাইটে এখানে ফাইল নামবে।'};
const why = e => WHY[e?.code] || WHY[e?.code?.replace(/^firestore\//, '')] || 'হয়নি। আবার চেষ্টা করুন।';
// Runs a change, says what happened, and offers to take it back.
async function run(job, ok, back) { try { const r = await job; if (ok) toast(ok, back && (() => run(back(r)))); return {r}; } catch (e) { console.warn(e); toast(why(e)); return null; } }
const cheer = (e, big) => { burst(e?.clientX || innerWidth / 2, e?.clientY || innerHeight / 2); Sound.play('drop'); };
const save = (name, type, text) => { if (CONFIG.demo) return toast(WHY.demo); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type})); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); };
const settings = (up, text) => run(S.saveSettings(up, text), 'সেভ হয়েছে');
const tpls = f => { const l = structuredClone(S.settings.prodTemplates), t = l[Math.min(U.at, l.length - 1)]; f(t, l); return settings({prodTemplates: l}, 'কাজের ধাপ বদলেছেন'); };
const toggle = (l, v) => l.includes(v) ? l.filter(x => x !== v) : [...l, v];
// what was typed lives in U.typed until the page changes, so nothing is lost when new data arrives
const val = id => (document.getElementById(id)?.value || '').trim();
const pull = () => { const p = U.p; if (!p || !document.getElementById('n-t')) return; Object.assign(p, {title: val('n-t'), brief: val('n-b'), due: val('n-d'), publishUid: val('n-p'), cat: val('n-c'), date: val('n-s') || p.date, shoot: val('n-h'), qty: Math.max(1, +val('n-q') || 1)}); for (const k of Object.keys(U.typed)) if (k.startsWith('n-')) delete U.typed[k]; };

// Each action gets (value, click). Returning 1 means the page need not be drawn again.
const A = {
  undo: () => { undo?.(); $('#toast').hidden = true; return 1; },
  sound: () => Sound.toggle(), river: () => Sound.toggleRiver(), theme: () => { U.theme = {'': 'light', light: 'dark', dark: ''}[U.theme]; keep('dm-theme', U.theme); U.theme ? document.documentElement.dataset.theme = U.theme : delete document.documentElement.dataset.theme; },
  as: v => { S.io.as(v); U.d = fresh(); U.p = U.k = null; U.live = 0; U.typed = {}; go('work'); return 1; }, play: () => { toast('আসল সাইটে এখানে ভিডিও চলবে'); return 1; },
  filter: v => U.filter = v, view: v => { U.view = v; keep('dm-view', v); }, pf: v => U.pf = U.pf === v ? '' : v, onlyMe: () => U.onlyMe = !U.onlyMe, goLate: () => { U.pf = 'late'; return 1; }, goOk: () => { U.pf = 'ok'; return 1; },
  // own work
  pick: v => { U.pick = U.pick === v ? '' : v; }, cat: v => { Object.assign(U.d, {cat: v, catSet: 1}); U.pick = ''; }, qty: v => { const l = lines(); U.d.qty = Math.min(999, Math.max(1, (l[0]?.qty || U.d.qty) + +v)); if (l.length === 1) { U.typed['q-t'] = l[0].title; } }, date: v => { Object.assign(U.d, {date: v, dateSet: 1}); U.pick = ''; }, flip: () => { const l = lines(), done = (l[0]?.status || U.d.status) === 'Completed'; U.d.status = done ? 'Ongoing' : 'Completed'; if (l.length === 1) U.typed['q-t'] = l[0].title + (l[0].qty > 1 ? ` x${l[0].qty}` : ''); },
  plat: v => { const now = U.d.platSet ? U.d.plat : lines()[0]?.plat || []; U.d.plat = toggle(now, v); U.d.platSet = 1; }, eplat: v => U.e.plat = toggle(U.e.plat, v),
  again: v => { const t = S.tasks.find(t => t.id === v), n = Core.cleanTitle(t.title); U.typed['q-t'] = Core.nextTitle(n) || n; Object.assign(U.d, {cat: Core.category(Core.rawCat(t), cats()), catSet: 1, qty: Core.qty(t), plat: platList(t.platform), platSet: 1}); render(); $('#q-t').focus(); return 1; },
  ownDone: (v, e) => { cheer(e); const t = S.tasks.find(t => t.id === v), was = {status: t.status, date: t.date, month: t.month}; run(S.setWork(v, true), 'শেষ হয়েছে, আজকের হিসাবে উঠেছে', () => S.io.update('tasks', v, was)); return 1; },
  delwork: v => { const t = S.tasks.find(t => t.id === v); bin('tasks', t, Core.cleanTitle(t.title), 'work'); return 1; },
  // production
  stage: (v, e) => { const [id, k] = v.split('|'), t = S.tasks.find(t => t.id === id), s = Core.stages(t, S.users).find(s => s.k === k), on = !s.done; if (on) cheer(e); else Sound.play('tap'); run(S.setStage(id, k, on), on ? `${s.n} শেষ, আপনার হিসাবে উঠেছে` : 'আবার চালু হয়েছে', () => S.setStage(id, k, !on)).then(() => { if (!on) return; const n = state(S.tasks.find(t => t.id === id)); if (n.step === 'work' && n.c.uids.length) toast(`এবার ${n.c.n}, ${n.c.uids.map(first).join(' ও ')}-এর পালা`, () => run(S.setStage(id, k, false))); else if (n.step === 'first') toast('সব ধাপ শেষ, অনুমোদনের জন্য গেছে', () => run(S.setStage(id, k, false))); }); return 1; },
  approve: (v, e) => { cheer(e); run(S.approve(route().id, v, true), v === 'first' ? 'প্রথম অনুমোদন দেওয়া হয়েছে' : 'চূড়ান্ত অনুমোদন হয়েছে, এবার পাবলিশের পালা'); return 1; },
  reopen: v => { run(S.approve(v, 'final', false), 'আবার কাজে ফিরেছে'); return 1; }, unpub: v => { const t = S.tasks.find(t => t.id === v), d = t.publishDate, l = t.publishLink; run(S.publish(v, ''), 'পাবলিশ বাতিল হয়েছে', () => S.publish(v, d, l)); return 1; },
  delpr: v => { const t = S.tasks.find(t => t.id === v); bin('tasks', t, Core.cleanTitle(t.title) || 'নাম নেই', 'production'); return 1; },
  ktpl: v => { useTpl(+v, quick()); U.k.set = 1; }, knext: v => { U.typed['k-t'] = v; U.k = null; useTpl(tplFor(v), quick()); render(); $('#k-t').focus(); return 1; }, kfull: () => { U.p = {...quick(), title: val('k-t')}; U.keep = 1; U.k = null; go('new'); return 1; }, wide: () => U.wide = !U.wide, adv: (v, e) => { const t = S.tasks.find(t => t.id === v), s = state(t); if (s.step === 'first') { run(S.approve(v, 'first', true), 'প্রথম অনুমোদন দেওয়া হয়েছে', () => S.approve(v, 'first', false)); cheer(e); } else moveCard(v, nextPlace(t, s), e); return 1; },
  tpl: v => { pull(); useTpl(+v); }, who2: v => { pull(); const s = U.p.stages[v]; if (s.who.length && s.who.at(-1) !== '') s.who.push(''); }, addstage: v => { pull(); U.p.stages.push({n: S.settings.prodTemplates.flatMap(t => t.s).find(s => s.col === v && s.n)?.n || Core.label(v), col: v, due: U.p.due || '', who: []}); }, delstage: v => { pull(); U.p.stages.splice(v, 1); }, pplat: v => { pull(); U.p.plat = toggle(U.p.plat, v); },
  // portfolio
  pin: v => { const s = S.shows.find(s => s.id === v); run(S.editShow(v, {pin: !s.pin}), s.pin ? 'তারা সরানো হয়েছে' : 'সবার আগে দেখাবে'); return 1; }, delshow: v => { const s = S.shows.find(s => s.id === v); bin('memberPortfolio', s, s.title); return 1; },
  // report
  repcopy: v => { const m = S.month(v), ids = Object.keys(m.members).sort((a, b) => m.members[b].total - m.members[a].total); navigator.clipboard?.writeText(`দাওয়াহ মিডিয়া, ${Core.monthName(v)}\nমোট কাজ: ${bn(m.total)}টি\n\n` + ids.map(k => `${nameOf(k)}: ${bn(m.members[k].total)}টি (${Object.entries(m.members[k].cats).sort((a, b) => b[1] - a[1]).map(([c, n]) => `${c} ${bn(n)}`).join(', ')})`).join('\n')).then(() => toast('রিপোর্ট কপি হয়েছে, এখন পেস্ট করে পাঠান'), () => toast('কপি করা যায়নি')); return 1; },
  csv: v => { const q = x => { x = String(x ?? ''); return `"${(/^[=+\-@\t]/.test(x) ? "'" : '') + x.replace(/"/g, '""')}"`; }; save(`dawah-media-${v}.csv`, 'text/csv', '\uFEFF' + [['তারিখ', 'সদস্য', 'কাজ', 'ধরন', 'প্রোডাকশনের ধাপ', 'সংখ্যা', 'প্ল্যাটফর্ম'], ...S.rows.filter(r => r.done && r.month === v).sort((a, b) => a.date.localeCompare(b.date)).map(r => [r.date, nameOf(r.uid), r.title, r.cat, r.stage || '', r.qty, platList(r.t.platform).join(', ')])].map(r => r.map(q).join(',')).join('\r\n')); return 1; },
  print: () => { CONFIG.demo ? toast('আসল সাইটে এখানে PDF নামবে') : print(); return 1; },
  // admin
  member: v => { const u = S.user(v), on = !u.approved; run(S.setMember(v, {approved: on, blocked: !on}, `${on ? 'অনুমোদন' : 'প্রবেশ বন্ধ'}: ${u.name}`), on ? `${u.name} এখন টিমের সদস্য` : `${u.name}-এর প্রবেশ বন্ধ হয়েছে`, () => S.setMember(v, {approved: !on, blocked: !!u.blocked}, `ফিরিয়েছেন: ${u.name}`)); return 1; },
  moveup: v => { const l = S.people.map(u => u.id), i = l.indexOf(v); if (i > 0) { [l[i - 1], l[i]] = [l[i], l[i - 1]]; run(S.orderPeople(l)); } return 1; },
  at: v => U.at = +v, addtpl: () => { U.at = S.settings.prodTemplates.length; tpls((t, l) => l.push({n: 'নতুন ধরন', cat: 'অন্যান্য', s: [{col: 'Editing', d: 3}]})); return 1; }, deltpl: () => { const old = S.settings.prodTemplates; run(S.saveSettings({prodTemplates: old.filter((_, i) => i !== U.at)}, 'কাজের ধরন মুছেছেন'), 'ধরনটি মুছেছে', () => S.saveSettings({prodTemplates: old}, 'কাজের ধরন ফিরিয়েছেন')); U.at = 0; return 1; },
  stepup: v => { tpls(t => { [t.s[v - 1], t.s[v]] = [t.s[v], t.s[v - 1]]; }); return 1; }, stepdel: v => { if (S.settings.prodTemplates[U.at].s.length < 2) toast('অন্তত একটি ধাপ রাখতে হবে'); else tpls(t => t.s.splice(v, 1)); return 1; }, stepadd: v => { tpls(t => t.s.push({col: v, d: Math.max(...t.s.map(s => s.d))})); return 1; },
  delitem: v => { const [k, i] = v.split('|'), old = S.settings[k]; run(S.saveSettings({[k]: old.filter((_, j) => j !== +i)}, `তালিকা থেকে মুছেছেন: ${old[i]}`), `“${old[i]}” মুছেছে`, () => S.saveSettings({[k]: old}, `ফিরিয়েছেন: ${old[i]}`)); return 1; },
  sw: v => { settings({homeShow: {...S.settings.homeShow, [v]: !S.settings.homeShow[v]}}, 'হোম পেজ বদলেছেন'); return 1; }, flag: v => { settings({[v]: !S.settings[v]}, 'লগইনের সেটিং বদলেছেন'); return 1; }, menusw: v => { settings({menuHide: toggle(S.settings.menuHide, v)}, 'মেনু বদলেছেন'); return 1; },
  scene: v => { settings({heroScene: v}, 'হোম পেজের দৃশ্য বদলেছেন'); return 1; }, homeup: v => { settings({homeOrder: raise(S.settings.homeOrder, +v)}, 'হোম পেজের ক্রম বদলেছেন'); return 1; }, palette: v => { settings({look: JSON.parse(v)}, 'সাইটের রং বদলেছেন'); return 1; },
  clearimg: v => { const old = S.raw[v]; run(S.saveSettings({[v]: ''}, 'ছবি সরিয়েছেন'), 'আগেরটা ফিরেছে', () => S.saveSettings({[v]: old}, 'ছবি ফিরিয়েছেন')); return 1; },
  itemup: v => { const [k, i] = v.split('|'); settings({[k]: raise(S.settings[k], +i)}, 'তালিকার ক্রম বদলেছেন'); return 1; }, linkup: v => { const [k, i] = v.split('|'); settings({[k]: raise(S.settings[k], +i)}, 'লিংকের ক্রম বদলেছেন'); return 1; }, linkdel: v => { const [k, i] = v.split('|'), old = S.settings[k]; run(S.saveSettings({[k]: old.filter((_, j) => j !== +i)}, `লিংক মুছেছেন: ${old[i].name}`), 'লিংক মুছেছে', () => S.saveSettings({[k]: old}, 'লিংক ফিরিয়েছেন')); return 1; },
  perm: v => { const [k, p] = v.split('|'), r = S.settings.roles[k]; roleSet(k, {can: toggle(r.can, p)}, `ক্ষমতা বদলেছেন: ${r.name}`); return 1; }, delrole: v => { const r = S.settings.roles[v]; if (S.users.some(u => u.role === v)) toast('আগে এই রোলের সদস্যদের অন্য রোল দিন'); else run(S.saveSettings({roles: {...S.raw.roles, [v]: {...S.raw.roles[v], off: true}}}, `রোল মুছেছেন: ${r.name}`), 'রোল মুছেছে', () => S.saveSettings({roles: {...S.raw.roles, [v]: {...S.raw.roles[v], off: false}}}, `রোল ফিরিয়েছেন: ${r.name}`)); return 1; },
  selall: v => { const l = v ? v.split('|') : []; U.sel = l.every(i => U.sel.includes(i)) ? [] : l; }, moreall: () => U.more = 1, bulkdel: async () => { const l = [...U.sel], n = l.length; U.sel = []; await run((async () => { for (const i of l) await S.bin('tasks', {id: i}, Core.cleanTitle(S.tasks.find(t => t.id === i)?.title)); })(), `${bn(n)}টি ট্র্যাশে গেছে`, async () => { for (const i of l) await S.restore(S.trash.find(x => x.id === i)); }); return 1; },
  golive: () => { U.live = 1; go('home'); return 1; }, golive2: () => { U.live = 1; }, livedone: () => { U.live = 0; toast('সব বদল সেভ হয়েছে'); },
  hc: v => U.hc = U.hc === v ? '' : v, hm: v => { U.hm = Core.addMonths(U.hm || U.hm0, +v); S.io.loadMonth(U.hm); S.io.loadMonth(Core.addMonths(U.hm, -1)); },
  popular: v => { const w = S.works.find(w => w.id === v); run(S.editSiteWork(v, {popular: w.popular === false}), w.popular === false ? 'হোম পেজে আগে দেখাবে' : 'হোম পেজ থেকে সরেছে'); return 1; }, delsite: v => { const w = S.works.find(w => w.id === v); bin('portfolio', w, w.title); return 1; },
  restore: v => { const x = S.trash.find(x => x.id === v); run(S.restore(x), `“${x.title}” ফিরে এসেছে`); return 1; },
  backup: () => { run(S.io.backup().then(d => save(`dawah-media-backup-${today()}.json`, 'application/json', JSON.stringify(d, null, 1))), 'ব্যাকআপ নেমেছে'); return 1; },
  // account
  google: () => { U.err = ''; S.io.google().then(() => go('work'), e => { if (!/popup-closed|cancelled/.test(e.code)) { U.err = why(e); render(); } }); return 1; },
  newpass: () => { run(S.io.forgot(S.account?.email), 'নতুন পাসওয়ার্ডের লিংক ইমেইলে গেছে'); return 1; }, logout: () => { S.io.logout(); return 1; }
};
const raise = (l, i) => { l = [...l]; [l[i - 1], l[i]] = [l[i], l[i - 1]]; return l; };
const roleSet = (k, up, text) => settings({roles: {...S.raw.roles, [k]: {...Core.ROLES[k], ...S.raw.roles?.[k], ...up}}}, text);
function bin(col, item, title, to) { run(S.bin(col, item, title), `“${title}” ট্র্যাশে গেছে`, () => S.restore(S.trash.find(x => x.id === item.id) || {id: item.id, col, title, data: (({id, ...d}) => d)(item)})); if (to) go(to); }

document.addEventListener('click', e => {
  const w = canLive() && e.target.closest('[data-tx]'), im = canLive() && e.target.closest('[data-img]');
  if (im) { e.preventDefault(); const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; f.dataset.upload = im.dataset.img; f.onchange = () => takeImage(f); f.click(); return; }
  if (w) { e.preventDefault(); if (w.isContentEditable) return; w.textContent = txt(w.dataset.tx); w.contentEditable = 'plaintext-only'; w.focus(); getSelection().selectAllChildren(w); return; }
  const b = e.target.closest('[data-a]');
  if (!b) { if (e.target.closest('a[href^="#"]')) Sound.play('page'); return; }
  if (b.disabled) return;
  const {a, v} = b.dataset; if (!['stage', 'ownDone', 'approve', 'sound'].includes(a)) Sound.play('tap');
  if (A[a](v, e) !== 1) { render(); document.querySelector(`[data-a="${a}"]${v === undefined ? '' : `[data-v="${CSS.escape(v)}"]`}`)?.focus({preventScroll: true}); }
});
document.addEventListener('focusout', e => { const t = e.target, k = t.dataset?.tx; if (!k) return; const v = t.textContent.trim(), old = txt(k); t.contentEditable = false; delete t.dataset.tx; if (v !== old) run(S.saveText(k, v), 'লেখা বদলেছে', () => S.saveText(k, old)); render(); });
document.addEventListener('keydown', e => {
  const t = e.target; if (e.isComposing) return;
  if (t.dataset?.tx && ['Enter', 'Escape'].includes(e.key)) { e.preventDefault(); if (e.key === 'Escape') t.textContent = txt(t.dataset.tx); t.blur(); }
  if (t.id === 'q-t' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); t.form.requestSubmit(); }
  if (e.key === 'Escape' && drag?.on) dragEnd();
});
async function takeImage(t) { const k = t.dataset.upload, old = S.raw[k] || '', f = t.files[0]; if (!f) return; let src; try { src = await shrink(f, k === 'siteLogo'); } catch { return toast('ছবিটি খোলা যায়নি'); } run(S.saveSettings({[k]: src}, k === 'siteLogo' ? 'লোগো বদলেছেন' : 'Contributor-এর ছবি বদলেছেন'), 'ছবি বদলেছে, পুরো সাইটে বসে গেছে', () => S.saveSettings({[k]: old}, 'আগের ছবি ফিরিয়েছেন')); }
const redo = (id, html) => { const b = document.getElementById(id); if (b) b.innerHTML = html; };
document.addEventListener('input', e => {
  const t = e.target; if (t.id && t.type !== 'password') U.typed[t.id] = t.value;
  if (t.classList.contains('grow')) grow(t);
  if (t.id === 'q-t') { if (!t.value.trim()) { U.d = {...fresh(U.d.date), dateSet: U.d.dateSet}; U.pick = ''; } redo('q-m', entryMeta()); }
  if (t.id === 'k-t') { const p = quick(); if (!p.set) { const i = tplFor(t.value.trim()); if (i !== p.tpl) useTpl(i, p); } redo('k-m', quickMeta()); }
  if (t.dataset.look) { U.lookNow = {...Core.LOOK, ...S.raw.look, ...U.lookNow, [t.dataset.look]: t.value}; for (const [n, v] of Object.entries(Core.look(U.lookNow))) document.documentElement.style.setProperty(n, v); }
  if (['m-q', 'p-q', 's-l', 'al-q', 'd-q'].includes(t.id)) render();
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (t.id === 'q-d' && Core.isDate(t.value) && t.value <= today()) { Object.assign(U.d, {date: t.value, dateSet: 1}); U.pick = ''; delete U.typed['q-d']; render(); }
  if (t.id === 'k-d' && t.value) { const p = quick(); p.due = t.value; p.stages = Core.spread(p.stages, p.date, t.value); delete U.typed['k-d']; redo('k-m', quickMeta()); }
  if (d.kw) { quick().stages[d.kw].who = t.value ? [t.value] : []; U.k.set = 1; redo('k-m', quickMeta()); }
  if (d.cell) cell(t);
  if (d.rowcat) { const x = S.tasks.find(y => y.id === d.rowcat), was = {category: x.category || '', productionType: x.productionType || ''}; run(S.patchWork(x.id, {category: t.value, productionType: t.value}), `ধরন এখন ${t.value}`, () => S.patchWork(x.id, was)); }
  if (d.set) { const old = S.raw[d.set] ?? ''; if (d.set === 'creditLinkedin' && t.value && !Core.link(t.value)) return toast('লিংকটি https:// দিয়ে শুরু করুন'); delete U.typed[t.id]; run(S.saveSettings({[d.set]: t.value.trim()}, 'সাইটের তথ্য বদলেছেন'), 'সেভ হয়েছে', () => S.saveSettings({[d.set]: old}, 'সাইটের তথ্য ফিরিয়েছেন')); }
  if (d.txt) { const old = txt(d.txt); delete U.typed[t.id]; run(S.saveText(d.txt, t.value.trim()), 'লেখা সেভ হয়েছে', () => S.saveText(d.txt, old)); }
  if (d.look) { const old = S.raw.look || {}; U.lookNow = null; run(S.saveSettings({look: {...Core.LOOK, ...old, [d.look]: t.value}}, 'সাইটের রং বদলেছেন'), 'রং বদলেছে', () => S.saveSettings({look: {...Core.LOOK, ...old}}, 'আগের রং ফিরিয়েছেন')); }
  if (d.upload) takeImage(t);
  if (d.rn) roleSet(d.rn, {name: t.value.trim() || S.settings.roles[d.rn].name}, 'রোলের নাম বদলেছেন');
  if (d.work) { const [i, k] = d.work.split('|'); if (t.value.trim()) run(S.editSiteWork(i, {[k]: t.value.trim()}), 'সেভ হয়েছে'); }
  if ('fm' in d) { U.fm = t.value; U.sel = []; render(); }
  if (d.pick) { U.sel = toggle(U.sel, d.pick); render(); }
  if ('bulk' in d && t.value) { const l = U.sel.map(i => S.tasks.find(x => x.id === i)), was = l.map(x => ({category: x.category || '', productionType: x.productionType || ''})), v = t.value; U.sel = []; run(Promise.all(l.map(x => S.patchWork(x.id, {category: v, productionType: v}))), `${bn(l.length)}টি কাজের ধরন এখন ${v}`, () => Promise.all(l.map((x, i) => S.patchWork(x.id, was[i])))); }
  if (d.who) { const [i, j] = d.who.split('|'); U.p.stages[i].who[j] = t.value; }
  if (d.due) U.p.stages[d.due].due = t.value;
  if (d.role) { const u = S.user(d.role), old = u.role; run(S.setMember(d.role, {role: t.value}, `রোল বদলেছেন: ${u.name}`), 'রোল বদলেছে', () => S.setMember(d.role, {role: old}, `রোল ফিরিয়েছেন: ${u.name}`)); }
  if (d.ap) settings({approvers: {...S.settings.approvers, [d.ap]: t.value}}, 'অনুমোদনকারী বদলেছেন');
  if (d.tn) tpls(x => x[d.tn] = t.value.trim() || x[d.tn]);
  if (d.ts) tpls(x => x.s[d.ts].n = t.value.trim() || Core.label(x.s[d.ts].col));
  if (d.td) tpls(x => x.s[d.td].d = Math.max(0, Math.min(120, +t.value || 0)));
  if ('file' in d && t.files[0]) shrink(t.files[0]).then(src => { U.photo = src; render(); }, () => toast('ছবিটি খোলা যায়নি'));
});
// Pictures are made small before saving. A portrait is cut square; a logo keeps its shape and its clear background.
const shrink = (f, whole) => new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(f); i.onload = () => { const c = document.createElement('canvas'), x = c.getContext('2d'); if (whole) { const k = Math.min(1, 420 / Math.max(i.width, i.height)); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); x.drawImage(i, 0, 0, c.width, c.height); } else { const s = Math.min(i.width, i.height); c.width = c.height = 260; x.drawImage(i, (i.width - s) / 2, (i.height - s) / 2, s, s, 0, 0, 260, 260); } URL.revokeObjectURL(u); ok(whole ? c.toDataURL('image/webp', .92) : c.toDataURL('image/jpeg', .82)); }; i.onerror = no; i.src = u; });

const F = {
  async add() {
    const list = lines(), url = val('q-l'), typed = U.typed['q-t']; if (!list.length) { toast('কাজের নাম লিখুন'); return $('#q-t').focus(); }
    if (url && !Core.link(url)) return toast('লিংকটি https:// দিয়ে শুরু করুন');
    const n = list.reduce((a, x) => a + x.qty, 0), was = U.d, open = list.every(x => x.status !== 'Completed');
    delete U.typed['q-t']; delete U.typed['q-l']; U.pick = ''; U.d = {...fresh(was.date), dateSet: was.dateSet}; $('#q-t').value = ''; cheer();
    const r = await run(S.addWork(list.map(x => ({...x, link: url}))), open ? 'হাতের কাজে রাখা হয়েছে' : `${n > 1 ? bn(n) + 'টি কাজ' : `“${list[0].title}”`} যোগ হয়েছে`, async ids => { for (const id of ids) await S.bin('tasks', {id}, 'ফেরানো কাজ'); });
    if (!r) { U.typed['q-t'] = typed; U.d = was; }
    render(); if (matchMedia('(pointer:fine)').matches) $('#q-t')?.focus();
  },
  async quick() {
    const title = val('k-t'), p = quick(); if (!title) { toast('নাম লিখুন'); return $('#k-t').focus(); }
    const stages = p.stages.map(s => ({n: s.n, col: s.col, due: s.due, uids: s.who.filter(x => x && x[0] !== '@'), out: s.who.filter(x => x?.[0] === '@').map(x => x.slice(1))}));
    delete U.typed['k-t']; $('#k-t').value = ''; U.k = null; cheer();
    const r = await run(S.saveProject('', {title, cat: p.cat, platform: '', qty: 1, date: p.date, due: p.due, shoot: '', brief: '', publishUid: p.publishUid, stages}), 'তৈরি হয়েছে, যাঁর যাঁর তালিকায় চলে গেছে', id => S.bin('tasks', S.tasks.find(t => t.id === id), title));
    if (!r) U.typed['k-t'] = title; render(); if (matchMedia('(pointer:fine)').matches) $('#k-t')?.focus();
  },
  async edit() { const id = route().id, url = val('e-l'); if (url && !Core.link(url)) return toast('লিংকটি https:// দিয়ে শুরু করুন'); if (await run(S.editWork(id, {title: val('e-t'), date: val('e-d'), cat: val('e-c'), status: val('e-s'), qty: Math.max(1, +val('e-n') || 1), link: url, platform: U.e.plat.join(', ')}), 'সেভ হয়েছে')) go('work'); },
  async project() {
    pull(); const p = U.p; if (!p.stages.length) return toast('অন্তত একটি ধাপ রাখুন');
    const stages = p.stages.map(s => { const w = [...new Set(s.who.filter(Boolean))]; return {k: s.k, n: s.n, col: s.col, due: s.due, uids: w.filter(x => x[0] !== '@'), out: w.filter(x => x[0] === '@').map(x => x.slice(1))}; });
    const r = await run(S.saveProject(p.id, {...p, platform: p.plat.join(', '), stages}), p.id ? 'সেভ হয়েছে' : 'তৈরি হয়েছে, যাঁর যাঁর তালিকায় চলে গেছে'); if (r) { cheer(); go('project-' + r.r); }
  },
  reject() { const t = val('r-t'); if (!t) { toast('কারণটা লিখে দিন'); return $('#r-t').focus(); } const s = S.tasks.find(t => t.id === route().id); run(S.approve(s.id, state(s).step, false, t), 'কারণসহ ফেরত গেছে'); delete U.typed['r-t']; },
  async publish() { const url = val('u-l'); if (url && !Core.link(url)) return toast('লিংকটি https:// দিয়ে শুরু করুন'); cheer(); const id = route().id; await run(S.publish(id, val('u-d'), url), 'আলহামদুলিল্লাহ, পাবলিশ হয়েছে', () => S.publish(id, '')); },
  async note() { const t = val('note-t'); if (!t) return; delete U.typed['note-t']; $('#note-t').value = ''; if (!await run(S.comment(route().id, t))) U.typed['note-t'] = t; },
  async show(id) { const l = val('s-l'); if (!Core.youtube(l)) return toast('YouTube ভিডিওর লিংক দিন'); if (await run(S.addShow(id, val('s-t'), l), 'পোর্টফোলিওতে যোগ হয়েছে')) { cheer(); go('member-' + id); } },
  async profile(id) { if (await run(S.saveProfile(id, {name: val('f-n'), designation: val('f-r'), bio: val('f-b'), ...(U.photo ? {photo: U.photo} : {})}), 'সেভ হয়েছে')) go('member-' + id); },
  addlink(k) { const name = val('ln'), url = val('lu'); if (!Core.link(url)) return toast('লিংকটি https:// দিয়ে শুরু করুন'); U.typed = {}; settings({[k]: [...(S.settings[k] || []), {name, url}]}, `লিংক যোগ করেছেন: ${name}`); },
  newrole() { const name = val('a-role'); if (!name) return; delete U.typed['a-role']; $('#a-role').value = ''; roleSet('r' + Date.now().toString(36), {name, can: [], off: false}, `রোল যোগ করেছেন: ${name}`); },
  async sitework() { const u = val('w-u'); if (!Core.link(u)) return toast('লিংকটি https:// দিয়ে শুরু করুন'); if (await run(S.addSiteWork({title: val('w-t'), url: u, category: val('w-c'), popular: true}), 'হোম পেজে যোগ হয়েছে')) { U.typed = {}; render(); } },
  additem(k) { const t = val('a-' + k); if (!t) return; if (S.settings[k].includes(t)) return toast('এটি আগেই আছে'); delete U.typed['a-' + k]; $('#a-' + k).value = ''; settings({[k]: [...S.settings[k], t]}, `তালিকায় যোগ করেছেন: ${t}`); },
  newstep() { const t = val('a-st'); if (!t) return; if (S.settings.prodTemplates[U.at].s.some(s => s.col === t)) return toast('এটি আগেই আছে'); delete U.typed['a-st']; $('#a-st').value = ''; tpls(x => x.s.push({n: t, col: t, d: Math.max(...x.s.map(s => s.d))})); },
  login: () => enter(() => S.io.login(val('l-e'), $('#l-p').value), 'work'),
  forgot: () => enter(() => S.io.forgot(val('l-e')).catch(e => { if (e.code !== 'auth/user-not-found') throw e; }), '', () => U.sent = 1),
  signup: () => CONFIG.demo ? (toast('আবেদন গেছে, অনুমোদনের অপেক্ষায়'), go('login')) : enter(() => S.io.signup(val('l-e'), $('#l-p').value, {name: val('l-n'), designation: val('l-r')}), 'work'),
  finish: () => enter(() => S.io.finish({name: val('l-n'), designation: val('l-r')}), 'work'), none: () => 0
};
async function enter(job, to, then) { const b = $('form button:not([type=button])'); b.disabled = true; try { await job(); U.err = ''; then?.(); if (to) go(to); else render(1); } catch (e) { U.err = why(e); render(); } }
document.addEventListener('submit', e => { e.preventDefault(); F[e.target.dataset.f]?.(e.target.dataset.id); });

let where = location.hash;
function arrive() {
  const {p, id} = route(); if (where !== location.hash) { U.typed = {}; U.err = ''; U.photo = null; U.sent = 0; where = location.hash; }
  U.d = fresh(p === 'add' && Core.isDate(id) && id <= today() ? id : today()); if (p === 'edit') U.e = {}; if ((p === 'new' || p === 'change') && !U.keep) U.p = null; U.keep = 0; U.sel = []; U.more = 0; U.pick = '';
  if (p !== 'home') Sound.quiet(); if (!['home', 'works', 'team', 'login', 'signup', 'forgot', 'video'].includes(p)) U.live = 0;
  const draw = () => { render(1); scrollTo(0, 0); };
  document.startViewTransition && !calm.matches && !document.hidden ? document.startViewTransition(draw).ready.catch(() => {}) : draw();
}
addEventListener('hashchange', arrive);
// The home picture follows the pointer a little, layer by layer.
addEventListener('pointermove', e => { const h = $('.hero') || $('.gart'); if (!h || calm.matches || e.pointerType === 'touch') return; h.style.setProperty('--px', (e.clientX / innerWidth - .5).toFixed(3)); h.style.setProperty('--py', (e.clientY / innerHeight - .5).toFixed(3)); });
let shown; S.on(() => { const k = S.auth; render(shown !== k); shown = k; });
if (route().p === 'add') U.d = fresh(Core.isDate(route().id) ? route().id : today());
render(1); shown = S.auth;
if (!CONFIG.demo) import('./firebase.js').catch(e => { console.error(e); S.auth = 'out'; S.changed(); toast('সংযোগ পাওয়া যাচ্ছে না। ইন্টারনেট দেখে পেজটি আবার খুলুন।'); });
