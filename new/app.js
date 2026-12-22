// Shows the right page, and handles taps, forms and typing.
const $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)');
const keep = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
const fresh = (date = today()) => ({date, cat: '', qty: 1, status: 'Completed', plat: []});
let U = {typed: {}, d: fresh(), e: {}, p: null, view: keep('dm-view') || 'track', pf: '', filter: '', at: 0, err: '', theme: keep('dm-theme') || ''};
const theme = () => { if (!CONFIG.demo || U.theme) U.theme ? document.documentElement.dataset.theme = U.theme : delete document.documentElement.dataset.theme; };
theme();

function page() {
  const r = route(); let {p, id} = r;
  if (OPEN.includes(p)) { if (['login', 'signup', 'forgot'].includes(p) && S.auth === 'in') p = 'work'; else if (['login', 'signup'].includes(p) && S.auth === 'new') p = 'finish'; else if (['login', 'signup'].includes(p) && S.auth === 'pending') p = 'pending'; }
  else if (S.auth === 'wait') p = 'splash';
  else if (S.auth !== 'in') p = {new: 'finish', pending: 'pending'}[S.auth] || 'login';
  else if (MANAGER.includes(p) && !S.isManager) p = 'work';
  if (['report', 'mine', 'member'].includes(p) && S.isIn && /\d{4}-\d\d$/.test(id)) for (const n of [0, -1]) S.io.loadMonth(Core.addMonths(ymOf(id), n));
  return {p, id};
}
V.splash = () => `<div class="splash">${logo}</div>`;
const INSIDE = p => S.isIn && !['home', 'works', 'video', 'login', 'forgot', 'signup'].includes(p);
function render(enter) {
  const {p, id} = page(), app = $('#app'), on = PARENT[p] || p, act = document.activeElement, had = act?.id && app.contains(act) && {id: act.id, a: act.type === 'text' || act.tagName === 'TEXTAREA' || act.type === 'search' ? act.selectionStart : null};
  document.title = `${TITLES[p] || 'লগইন'} | দাওয়াহ মিডিয়া${CONFIG.demo ? ' নমুনা' : ''}`;
  const body = V[p](id), bar = NAV();
  app.innerHTML = INSIDE(p) ? `<div class="app"><nav class="rail" aria-label="মূল মেনু"><a class="bl" href="#home" aria-label="হোম পেজ">${brand}</a>${bar.map(([k, n, i]) => `<a href="#${k}" class="k-${k}" ${k === (p === 'add' ? 'add' : on) ? 'aria-current="page"' : ''}>${ic(i)}<span>${n}</span></a>`).join('')}<a href="#more" class="k-more" ${on === 'more' ? 'aria-current="page"' : ''}>${ic('more')}<span>আরও</span></a><div class="end"><a class="me" href="#profile">${av(S.me.id)}<span>${esc(S.me.name)}<small>${esc(S.me.designation)}</small></span></a>${snd()}</div></nav><main>${CONFIG.demo ? as() : ''}${body}</main></div>` : body;
  app.classList.toggle('in', !!enter);
  for (const [k, v] of Object.entries(U.typed)) { const el = document.getElementById(k); if (el && !el.readOnly && el.type !== 'file') el.value = v; }
  app.querySelectorAll('.grow').forEach(grow);
  if (had) { const el = document.getElementById(had.id); el?.focus({preventScroll: true}); if (had.a !== null) try { el.setSelectionRange(had.a, had.a); } catch {} }
  if (enter && !calm.matches) app.querySelectorAll('[data-n]').forEach(countUp);
}
const as = () => `<div class="as"><span>নমুনা। কার চোখে দেখবেন?</span><div class="chips">${[['tn', 'ভিডিও এডিটর'], ['nf', 'ডিজাইনার'], ['sk', 'সোশ্যাল মিডিয়া'], ['fr', 'অ্যাডমিন']].map(([k, n]) => press(k, S.me.id === k, 'as', n)).join('')}</div></div>`;
const grow = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 3 + 'px'; };
function countUp(el) { const n = +el.dataset.n, t0 = performance.now(), f = t => { const k = Math.max(0, Math.min(1, (t - t0) / 1100)); el.textContent = bn(Math.round(n * (1 - (1 - k) ** 4))); if (k < 1 && el.isConnected) requestAnimationFrame(f); }; f(t0); }
// A small burst of eight-pointed stars when something is finished.
function burst(x, y) {
  if (calm.matches) return;
  for (let i = 0; i < 12; i++) { const d = document.createElement('i'), a = i / 12 * 6.28, r = 46 + i % 3 * 22, at = k => `translate(calc(-50% + ${Math.cos(a) * r * k}px),calc(-50% + ${Math.sin(a) * r * k}px))`; d.className = 'spark'; d.style.cssText = `left:${x}px;top:${y}px;background:${['#f4b942', '#10b981', '#006837'][i % 3]}`; document.body.append(d); d.animate([{transform: at(0) + ' scale(.2)', opacity: 1}, {transform: at(1) + ' rotate(160deg) scale(1)', opacity: 1, offset: .6}, {transform: at(1.2) + ' rotate(220deg) scale(0)', opacity: 0}], {duration: 850, easing: 'cubic-bezier(.2,.8,.3,1)'}).onfinish = () => d.remove(); }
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
  as: v => { S.io.as(v); U.d = fresh(); U.p = null; go('work'); return 1; }, play: () => { toast('আসল সাইটে এখানে ভিডিও চলবে'); return 1; },
  filter: v => U.filter = v, view: v => { U.view = v; keep('dm-view', v); }, pf: v => U.pf = U.pf === v ? '' : v, onlyMe: () => U.onlyMe = !U.onlyMe, goLate: () => { U.pf = 'late'; return 1; }, goOk: () => { U.pf = 'ok'; return 1; },
  // own work
  cat: v => U.d.cat = v, allCats: () => U.allCats = !U.allCats, qty: v => U.d.qty = Math.min(999, Math.max(1, U.d.qty + +v)), date: v => U.d.date = v, status: v => U.d.status = v, extra: () => U.extra = !U.extra, plat: v => U.d.plat = toggle(U.d.plat, v), eplat: v => U.e.plat = toggle(U.e.plat, v),
  again: v => { const t = S.tasks.find(t => t.id === v); U.typed['q-t'] = Core.cleanTitle(t.title); Object.assign(U.d, {cat: Core.category(Core.rawCat(t), cats()), qty: Core.qty(t), plat: platList(t.platform)}); },
  ownDone: (v, e) => { cheer(e); const t = S.tasks.find(t => t.id === v), was = {status: t.status, date: t.date, month: t.month}; run(S.setWork(v, true), 'শেষ হয়েছে, আজকের হিসাবে উঠেছে', () => S.io.update('tasks', v, was)); return 1; },
  delwork: v => { const t = S.tasks.find(t => t.id === v); bin('tasks', t, Core.cleanTitle(t.title), 'work'); return 1; },
  // production
  stage: (v, e) => { const [id, k] = v.split('|'), t = S.tasks.find(t => t.id === id), s = Core.stages(t, S.users).find(s => s.k === k), on = !s.done; if (on) cheer(e); else Sound.play('tap'); run(S.setStage(id, k, on), on ? `${s.n} শেষ, আপনার হিসাবে উঠেছে` : 'আবার চালু হয়েছে', () => S.setStage(id, k, !on)).then(() => { if (!on) return; const n = state(S.tasks.find(t => t.id === id)); if (n.step === 'work' && n.c.uids.length) toast(`এবার ${n.c.n}, ${n.c.uids.map(first).join(' ও ')}-এর পালা`, () => run(S.setStage(id, k, false))); else if (n.step === 'first') toast('সব ধাপ শেষ, অনুমোদনের জন্য গেছে', () => run(S.setStage(id, k, false))); }); return 1; },
  approve: (v, e) => { cheer(e); run(S.approve(route().id, v, true), v === 'first' ? 'প্রথম অনুমোদন দেওয়া হয়েছে' : 'চূড়ান্ত অনুমোদন হয়েছে, এবার পাবলিশের পালা'); return 1; },
  reopen: v => { run(S.approve(v, 'final', false), 'আবার কাজে ফিরেছে'); return 1; }, unpub: v => { const t = S.tasks.find(t => t.id === v), d = t.publishDate, l = t.publishLink; run(S.publish(v, ''), 'পাবলিশ বাতিল হয়েছে', () => S.publish(v, d, l)); return 1; },
  delpr: v => { const t = S.tasks.find(t => t.id === v); bin('tasks', t, Core.cleanTitle(t.title) || 'নাম নেই', 'production'); return 1; },
  tpl: v => { pull(); useTpl(+v); }, who2: v => { pull(); const s = U.p.stages[v]; if (s.who.length && s.who.at(-1) !== '') s.who.push(''); }, addstage: v => { pull(); U.p.stages.push({n: S.settings.prodTemplates.flatMap(t => t.s).find(s => s.col === v && s.n)?.n || Core.label(v), col: v, due: U.p.due || '', who: []}); }, delstage: v => { pull(); U.p.stages.splice(v, 1); }, pplat: v => { pull(); U.p.plat = toggle(U.p.plat, v); },
  // portfolio
  pin: v => { const s = S.shows.find(s => s.id === v); run(S.editShow(v, {pin: !s.pin}), s.pin ? 'তারা সরানো হয়েছে' : 'সবার আগে দেখাবে'); return 1; }, delshow: v => { const s = S.shows.find(s => s.id === v); bin('memberPortfolio', s, s.title); return 1; },
  // report
  repcopy: v => { const m = S.month(v), ids = Object.keys(m.members).sort((a, b) => m.members[b].total - m.members[a].total); navigator.clipboard?.writeText(`দাওয়াহ মিডিয়া, ${Core.monthName(v)}\nমোট কাজ: ${bn(m.total)}টি\n\n` + ids.map(k => `${nameOf(k)}: ${bn(m.members[k].total)}টি (${Object.entries(m.members[k].cats).sort((a, b) => b[1] - a[1]).map(([c, n]) => `${c} ${bn(n)}`).join(', ')})`).join('\n')).then(() => toast('রিপোর্ট কপি হয়েছে, এখন পেস্ট করে পাঠান'), () => toast('কপি করা যায়নি')); return 1; },
  csv: v => { const q = x => { x = String(x ?? ''); return `"${(/^[=+\-@\t]/.test(x) ? "'" : '') + x.replace(/"/g, '""')}"`; }; save(`dawah-media-${v}.csv`, 'text/csv', '\uFEFF' + [['তারিখ', 'সদস্য', 'কাজ', 'ধরন', 'প্রোডাকশনের ধাপ', 'সংখ্যা', 'প্ল্যাটফর্ম'], ...S.rows.filter(r => r.done && r.month === v).sort((a, b) => a.date.localeCompare(b.date)).map(r => [r.date, nameOf(r.uid), r.title, r.cat, r.stage || '', r.qty, platList(r.t.platform).join(', ')])].map(r => r.map(q).join(',')).join('\r\n')); return 1; },
  print: () => { CONFIG.demo ? toast('আসল সাইটে এখানে PDF নামবে') : print(); return 1; },
  // admin
  member: v => { const u = S.user(v), on = !u.approved; run(S.setMember(v, {approved: on}, `${on ? 'অনুমোদন' : 'প্রবেশ বন্ধ'}: ${u.name}`), on ? `${u.name} এখন টিমের সদস্য` : `${u.name}-এর প্রবেশ বন্ধ হয়েছে`, () => S.setMember(v, {approved: !on}, `ফিরিয়েছেন: ${u.name}`)); return 1; },
  moveup: v => { const l = S.people.map(u => u.id), i = l.indexOf(v); if (i > 0) { [l[i - 1], l[i]] = [l[i], l[i - 1]]; run(S.orderPeople(l)); } return 1; },
  at: v => U.at = +v, addtpl: () => { U.at = S.settings.prodTemplates.length; tpls((t, l) => l.push({n: 'নতুন ধরন', cat: 'অন্যান্য', s: [{col: 'Editing', d: 3}]})); return 1; }, deltpl: () => { const old = S.settings.prodTemplates; run(S.saveSettings({prodTemplates: old.filter((_, i) => i !== U.at)}, 'কাজের ধরন মুছেছেন'), 'ধরনটি মুছেছে', () => S.saveSettings({prodTemplates: old}, 'কাজের ধরন ফিরিয়েছেন')); U.at = 0; return 1; },
  stepup: v => { tpls(t => { [t.s[v - 1], t.s[v]] = [t.s[v], t.s[v - 1]]; }); return 1; }, stepdel: v => { if (S.settings.prodTemplates[U.at].s.length < 2) toast('অন্তত একটি ধাপ রাখতে হবে'); else tpls(t => t.s.splice(v, 1)); return 1; }, stepadd: v => { tpls(t => t.s.push({col: v, d: Math.max(...t.s.map(s => s.d))})); return 1; },
  delitem: v => { const [k, i] = v.split('|'), old = S.settings[k]; run(S.saveSettings({[k]: old.filter((_, j) => j !== +i)}, `তালিকা থেকে মুছেছেন: ${old[i]}`), `“${old[i]}” মুছেছে`, () => S.saveSettings({[k]: old}, `ফিরিয়েছেন: ${old[i]}`)); return 1; },
  sw: v => { settings({homeShow: {...S.settings.homeShow, [v]: !S.settings.homeShow[v]}}, 'হোম পেজ বদলেছেন'); return 1; }, gl: () => { settings({googleLogin: !S.settings.googleLogin}, 'Google লগইন বোতাম বদলেছেন'); return 1; },
  popular: v => { const w = S.works.find(w => w.id === v); run(S.editSiteWork(v, {popular: w.popular === false}), w.popular === false ? 'হোম পেজে আগে দেখাবে' : 'হোম পেজ থেকে সরেছে'); return 1; }, delsite: v => { const w = S.works.find(w => w.id === v); bin('portfolio', w, w.title); return 1; },
  restore: v => { const x = S.trash.find(x => x.id === v); run(S.restore(x), `“${x.title}” ফিরে এসেছে`); return 1; },
  backup: () => { run(S.io.backup().then(d => save(`dawah-media-backup-${today()}.json`, 'application/json', JSON.stringify(d, null, 1))), 'ব্যাকআপ নেমেছে'); return 1; },
  // account
  google: () => { U.err = ''; S.io.google().then(() => go('work'), e => { if (!/popup-closed|cancelled/.test(e.code)) { U.err = why(e); render(); } }); return 1; },
  newpass: () => { run(S.io.forgot(S.account?.email), 'নতুন পাসওয়ার্ডের লিংক ইমেইলে গেছে'); return 1; }, logout: () => { S.io.logout(); return 1; }
};
function bin(col, item, title, to) { run(S.bin(col, item, title), `“${title}” ট্র্যাশে গেছে`, () => S.restore(S.trash.find(x => x.id === item.id) || {id: item.id, col, title, data: (({id, ...d}) => d)(item)})); if (to) go(to); }

document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b) { if (e.target.closest('a[href^="#"]')) Sound.play('page'); return; }
  if (b.disabled) return;
  const {a, v} = b.dataset; if (!['stage', 'ownDone', 'approve', 'sound'].includes(a)) Sound.play('tap');
  if (A[a](v, e) !== 1) { render(); document.querySelector(`[data-a="${a}"]${v === undefined ? '' : `[data-v="${CSS.escape(v)}"]`}`)?.focus({preventScroll: true}); }
});
document.addEventListener('input', e => {
  const t = e.target; if (t.id && t.type !== 'password') U.typed[t.id] = t.value;
  if (t.classList.contains('grow')) grow(t);
  if (t.id === 'q-t') $('#add-note').innerHTML = addNote();
  if (['m-q', 'p-q', 's-l'].includes(t.id)) render();
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (t.id === 'q-d' && Core.isDate(t.value) && t.value <= today()) { U.d.date = t.value; delete U.typed['q-d']; render(); }
  if (d.who) { const [i, j] = d.who.split('|'); U.p.stages[i].who[j] = t.value; }
  if (d.due) U.p.stages[d.due].due = t.value;
  if (d.role) { const u = S.user(d.role), old = u.role; run(S.setMember(d.role, {role: t.value}, `রোল বদলেছেন: ${u.name}`), 'রোল বদলেছে', () => S.setMember(d.role, {role: old}, `রোল ফিরিয়েছেন: ${u.name}`)); }
  if (d.ap) settings({approvers: {...S.settings.approvers, [d.ap]: t.value}}, 'অনুমোদনকারী বদলেছেন');
  if (d.tn) tpls(x => x[d.tn] = t.value.trim() || x[d.tn]);
  if (d.ts) tpls(x => x.s[d.ts].n = t.value.trim() || Core.label(x.s[d.ts].col));
  if (d.td) tpls(x => x.s[d.td].d = Math.max(0, Math.min(120, +t.value || 0)));
  if ('file' in d && t.files[0]) shrink(t.files[0]).then(src => { U.photo = src; render(); }, () => toast('ছবিটি খোলা যায়নি'));
});
const shrink = f => new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(f); i.onload = () => { const s = Math.min(i.width, i.height), c = document.createElement('canvas'); c.width = c.height = 260; c.getContext('2d').drawImage(i, (i.width - s) / 2, (i.height - s) / 2, s, s, 0, 0, 260, 260); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .82)); }; i.onerror = no; i.src = u; });

const F = {
  async add() {
    const d = U.d, l = Core.parseLines(val('q-t')), url = val('q-l'); if (!l.length) { toast('কাজের নাম লিখুন'); return $('#q-t').focus(); }
    if (url && !Core.link(url)) return toast('লিংকটি https:// দিয়ে শুরু করুন');
    const list = l.map(x => ({title: x.title, qty: x.qty > 1 ? x.qty : l.length === 1 ? d.qty : 1, date: d.date, cat: d.cat, status: d.status, platform: d.plat.join(', '), link: url})), n = list.reduce((a, x) => a + x.qty, 0);
    delete U.typed['q-t']; delete U.typed['q-l']; d.qty = 1; $('#q-t').value = ''; cheer();
    const r = await run(S.addWork(list), `${bn(n)}টি কাজ ${d.status === 'Completed' ? 'যোগ হয়েছে' : 'হাতের কাজে রাখা হয়েছে'}`, async ids => { for (const id of ids) await S.bin('tasks', {id}, 'ফেরানো কাজ'); });
    if (!r) U.typed['q-t'] = l.map(x => x.title + (x.qty > 1 ? ` x${x.qty}` : '')).join('\n');
    render(); if (matchMedia('(pointer:fine)').matches) $('#q-t')?.focus();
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
  site: () => settings({heroLine1: val('h-1'), heroLine2: val('h-2'), heroDesc: val('h-d'), notice: val('h-n')}, 'হোম পেজের লেখা বদলেছেন'),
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
  if (p === 'add') U.d = {...fresh(Core.isDate(id) && id <= today() ? id : today()), cat: U.d.cat, plat: U.d.plat}; if (p === 'edit') U.e = {}; if (p === 'new' || p === 'change') U.p = null;
  if (p !== 'home') Sound.quiet();
  const draw = () => { render(1); scrollTo(0, 0); };
  document.startViewTransition && !calm.matches && !document.hidden ? document.startViewTransition(draw).ready.catch(() => {}) : draw();
}
addEventListener('hashchange', arrive);
// The home picture follows the pointer a little, layer by layer.
addEventListener('pointermove', e => { const h = $('.hero'); if (!h || calm.matches || e.pointerType === 'touch') return; h.style.setProperty('--px', (e.clientX / innerWidth - .5).toFixed(3)); h.style.setProperty('--py', (e.clientY / innerHeight - .5).toFixed(3)); });
let shown; S.on(() => { const k = S.auth; render(shown !== k); shown = k; });
if (route().p === 'add') U.d = fresh(Core.isDate(route().id) ? route().id : today());
render(1); shown = S.auth;
if (!CONFIG.demo) import('./firebase.js').catch(e => { console.error(e); S.auth = 'out'; S.changed(); toast('সংযোগ পাওয়া যাচ্ছে না। ইন্টারনেট দেখে পেজটি আবার খুলুন।'); });
