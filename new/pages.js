// Every page of the site. Each function returns the HTML for one address (#work, #project-..., #member-...).
const {bn} = Core, esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const today = () => Core.iso(new Date()), S = Store;
const I = {cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4M8 14h2M14 14h2M8 17.500h2"/>', more: '<path d="M4 7h16M4 12h16M4 17h16"/>', on: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', off: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>', back: '<path d="M19 12H5M11 6l-6 6 6 6"/>', next: '<path d="M5 12h14M13 6l6 6-6 6"/>', team: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.500c2.300.700 3.500 2.600 3.500 5.500"/>', report: '<path d="M4 21V10M10 21V4M16 21v-8M21 21H2"/>', star: '<path d="M12 3l2.700 5.800 6.300.800-4.600 4.300 1.200 6.300L12 17.100l-5.600 3.100 1.200-6.300L3 9.600l6.300-.800z"/>', home: '<path d="M3 11l9-8 9 8M5 9.500V21h14V9.500M10 21v-6h4v6"/>', work: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 12.500l3 3 5-6M8 2v4M16 2v4"/>', production: '<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 10h18M8 5l-2 5M14 5l-2 5M20 5l-2 5"/>', admin: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>', play: '<path d="M7 4.500l13 7.500-13 7.500z"/>', del: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/>', up: '<path d="M12 19V5M6 11l6-6 6 6"/>', plus: '<path d="M12 5v14M5 12h14"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>', google: '<path d="M20.500 12.200H12v3.300h4.900c-.500 2.300-2.400 3.600-4.900 3.600a7.100 7.100 0 1 1 4.700-12.400"/>'};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const COLOR = ['#a6ecc6', '#f4b942', '#9ed4f0', '#f3b39d', '#d9c7f2', '#e6e2a8', '#c4e08a', '#d5e0da'], ARTS = ['river', 'mosque', 'hills', 'lantern', 'tree', 'book', 'rain', 'night', 'mic'];
const hash = s => { let h = 7; for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 0x5bd1e995) >>> 0; return (h ^ h >>> 13) >>> 0; };
const artOf = s => S.arts?.[s] || ARTS[hash(s) % 9];
const nameOf = id => S.user(id)?.name || 'আগের সদস্য', first = id => { const w = nameOf(id).split(' '); return /^(md|mohammad|মো|মোঃ|মোহাম্মদ|মুহাম্মদ)[.:]?$/i.test(w[0]) && w[1] ? w[1] : w[0]; };
const image = u => /^data:image\/(png|jpe?g|webp|gif);base64,[\w+/=]+$/.test(u || '') || Core.link(u) ? esc(u) : '';
const av = (id, big) => { const u = S.user(id), n = u?.name || '?', src = !CONFIG.demo && image(u?.photo); return `<span class="av ${big ? 'xl' : ''}" style="background:${COLOR[hash(id) % 8]}" title="${esc(n)}">${src ? `<img src="${src}" alt="" loading="lazy">` : esc([...new Intl.Segmenter('bn').segment(n)][0]?.segment || '?')}</span>`; };
const logo = `<svg viewBox="0 0 44 44" aria-hidden="true"><path fill="#6ee7b7" d="M8 8h28v28H8z"/><path fill="#6ee7b7" d="M22 2l20 20-20 20L2 22z"/><circle cx="22" cy="22" r="12.500" fill="#083823"/><path fill="#fff" d="M18.500 15.500l10.500 6.500-10.500 6.500z"/></svg>`;
const brand = `<span class="brand">${logo}<span>দাওয়াহ মিডিয়া<span>আস-সুন্নাহ ফাউন্ডেশন</span></span></span>`;
const vt = id => `view-transition-name:v-${esc(id)}`;
const pic = (title, {x = '', style = '', c = '', url = '', img = ''} = {}) => { const y = Core.youtube(url), src = CONFIG.demo ? '' : image(img) || (y && `https://i.ytimg.com/vi/${y}/hqdefault.jpg`); return `<div class="pic ${c}" style="${style}">${art(artOf(title))}${src ? `<img src="${src}" alt="" loading="lazy" onerror="this.remove()">` : ''}${x}</div>`; };
const press = (v, on, a, label = v) => `<button type="button" data-a="${a}" data-v="${esc(v)}" aria-pressed="${!!on}">${esc(label)}</button>`;
const back = (h, t) => `<a class="b x bk" href="#${h}">${ic('back')}${t}</a>`;
const opts = (list, v) => list.map(o => { const [k, n] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(n)}</option>`; }).join('');
const empty = (t, b = '') => `<div class="empty">${art('lantern')}<p>${t}</p>${b}</div>`;
const cats = () => S.settings.portfolioCategories;

const TITLES = {home: 'হোম', works: 'আমাদের কাজ', video: 'কাজ', team: 'আমাদের টিম', member: 'পোর্টফোলিও', login: 'লগইন', forgot: 'পাসওয়ার্ড ভুলে গেছেন', signup: 'নতুন অ্যাকাউন্ট', work: 'আমার কাজ', add: 'কাজ যোগ', edit: 'কাজ ঠিক করা', mine: 'আমার সব কাজ', production: 'প্রোডাকশন', project: 'প্রোডাকশন', new: 'নতুন প্রোডাকশন', change: 'প্রোডাকশন বদল', report: 'রিপোর্ট', profile: 'প্রোফাইল', show: 'পোর্টফোলিওতে কাজ যোগ', admin: 'অ্যাডমিন', more: 'মেনু'};
const PARENT = {add: 'work', edit: 'work', mine: 'work', project: 'production', new: 'production', change: 'production', member: 'team', show: 'team', profile: 'more'};
const OPEN = ['home', 'works', 'video', 'team', 'member', 'login', 'forgot', 'signup'], MANAGER = ['admin', 'new', 'change'];
const NAV = () => [['work', 'আমার কাজ', 'work'], ['production', 'প্রোডাকশন', 'production'], ['add', 'কাজ যোগ', 'plus'], ['team', 'টিম', 'team'], ['report', 'রিপোর্ট', 'report'], ...(S.isManager ? [['admin', 'অ্যাডমিন', 'admin']] : [])];
function route() { const [p, ...x] = decodeURIComponent(location.hash.slice(1)).split('-'); return TITLES[p] ? {p, id: x.join('-')} : {p: 'home', id: ''}; }

// ---------- pieces
const snd = () => `<button class="ib snd" data-a="sound" aria-pressed="${Sound.on}" aria-label="শব্দ ${Sound.on ? 'বন্ধ' : 'চালু'} করুন">${ic(Sound.on ? 'on' : 'off')}</button>`;
const topbar = () => `<header class="top"><a class="bl" href="#home">${brand}</a><nav aria-label="মূল মেনু"><a href="#home">হোম</a><a href="#works">কাজ</a><a href="#team">টিম</a>${snd()}<a class="go" href="#${S.isIn ? 'work' : 'login'}">${S.isIn ? 'আমার কাজ' : 'টিম লগইন'}</a></nav></header>`;
const solid = () => `<div class="solid">${topbar()}</div>`;
const foot = () => `<footer><div class="wrap">${brand}<nav><a href="#works">আমাদের কাজ</a><a href="#team">আমাদের টিম</a><a href="#login">টিম লগইন</a></nav>${CONFIG.demo ? '<span class="demo">নমুনা। সব নাম, সংখ্যা ও কাজ কাল্পনিক।</span>' : `<span class="demo">${esc(S.settings.addressBn || '')}</span>`}</div></footer>`;
const worksGrid = (ws, flat) => ws.length ? `<div class="works ${flat ? 'flat' : ''}">${ws.map(w => `<a href="#video-${w.id}">${pic(w.title, {url: w.url, style: vt(w.id)})}<div><h3>${esc(w.title)}</h3><small>${esc(Core.category(w.category, cats()))}</small></div></a>`).join('')}</div>` : empty('এখানে শিগগিরই কাজ আসবে।');
const bars = (o, max) => { const l = Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, max), m = Math.max(1, ...l.map(x => x[1])); return `<ul class="bars">${l.map(([n, v]) => `<li><span>${esc(n)}</span><i style="width:${v / m * 100}%"></i><b>${bn(v)}</b></li>`).join('')}</ul>`; };
const shell = body => S.isIn ? body : `${solid()}<div class="wrap pub">${body}</div>${foot()}`;
const monthNav = (p, ym, extra = '') => { const now = today().slice(0, 7); return `<div class="mnav"><a class="ib" href="#${p}-${Core.addMonths(ym, -1)}" aria-label="আগের মাস">${ic('back')}</a><b>${Core.monthName(ym)}</b>${ym < now ? `<a class="ib" href="#${p}-${Core.addMonths(ym, 1)}" aria-label="পরের মাস">${ic('next')}</a>` : '<span class="ib"></span>'}${extra}</div>`; };
const ymOf = id => /\d{4}-\d\d$/.test(id) ? id.slice(-7) : today().slice(0, 7);

// where a production stands, and whose turn it is
function state(t) {
  const st = Core.stages(t, S.users), ph = Core.phase(t), i = st.findIndex(s => !s.done), c = st[i], left = st.filter(s => !s.done).length;
  const step = ph !== 'running' ? ph : !st.length ? 'empty' : c ? 'work' : t.coordApproved ? 'final' : 'first';
  const due = step === 'work' ? c.due : step === 'published' ? '' : t.dueDate || '', late = due && due < today() ? Core.daysBetween(due, today()) : 0;
  const text = {work: c && `${c.n}${c.uids.length ? ', ' + c.uids.map(first).join(' ও ') : c.out?.length ? ', বাইরের কেউ' : ', কাউকে দেওয়া হয়নি'}`, empty: 'কাউকে কাজ দেওয়া হয়নি', first: 'প্রথম অনুমোদনের অপেক্ষায়', final: 'চূড়ান্ত অনুমোদনের অপেক্ষায়', ready: 'পাবলিশের জন্য তৈরি', published: `পাবলিশ হয়েছে ${Core.day(t.publishDate)}`}[step];
  return {st, step, i, c, left, due, late, text};
}
const canApprove = step => { const a = S.settings.approvers[step]; return a ? a === S.me?.id || S.isSuper : S.isManager; };
const canPublish = t => S.isManager || t.publishUid === S.me?.id;
const productions = () => S.tasks.filter(t => t.isPipeline);
const dueTag = d => { if (!d) return ''; const n = Core.daysBetween(today(), d); return `<span class="tag ${n < 0 ? 'r' : n < 2 ? 'w' : 'q'}">${n < 0 ? bn(-n) + ' দিন দেরি' : n === 0 ? 'আজ শেষ তারিখ' : n === 1 ? 'আগামীকাল' : Core.day(d)}</span>`; };
const openRows = uid => S.rows.filter(r => r.uid === uid && !r.done);
// everything waiting for one person, most urgent first
function hand(uid) {
  const out = [];
  for (const r of openRows(uid)) {
    if (!r.t.isPipeline) { out.push({...r, kind: 'own', due: r.date}); continue; }
    const s = state(r.t);
    if (r.k === 'pub') { if (s.step === 'ready') out.push({...r, kind: 'pub'}); continue; }
    if (s.step !== 'work') continue;
    const before = s.st.slice(0, s.st.findIndex(x => x.k === r.k)).filter(x => !x.done);
    out.push({...r, kind: 'stage', wait: before.length ? before.at(-1) : null});
  }
  return out.sort((a, b) => !!a.wait - !!b.wait || (a.due || '9').localeCompare(b.due || '9'));
}
const waiting = () => productions().filter(t => { const s = state(t).step; return (s === 'first' || s === 'final') && canApprove(s); });
const logRow = r => `<li class="log"><span><b>${esc(r.title || 'নাম নেই')}</b><br><small>${esc(r.stage ? `${r.stage}, প্রোডাকশন` : r.cat)}${r.qty > 1 ? `, ${bn(r.qty)}টি` : ''}</small></span>${r.t.isPipeline ? `<a class="ib" href="#project-${r.id}" aria-label="প্রোডাকশন দেখুন">${ic('next')}</a>` : `<a class="ib" href="#edit-${r.id}" aria-label="ঠিক করুন">${ic('edit')}</a>`}</li>`;

// ---------- the quick entry form
const usedCats = uid => { const n = {}; S.rows.filter(r => r.uid === uid && !r.k).forEach(r => n[r.cat] = (n[r.cat] || 0) + 1); const top = Object.keys(n).sort((a, b) => n[b] - n[a]); return [...top.filter(c => cats().includes(c)), ...cats().filter(c => !top.includes(c))]; };
const recent = uid => { const seen = new Set(); return S.rows.filter(r => r.uid === uid && !r.k && r.title).sort((a, b) => (b.t.createdAt || b.date).localeCompare(a.t.createdAt || a.date)).filter(r => { const k = r.title + r.cat; return !seen.has(k) && seen.add(k); }).slice(0, 6); };
const platList = t => String(t || '').split(',').map(Core.platform).map(s => s.trim()).filter(Boolean);
const platChips = (on, a) => { const all = [...new Set([...S.settings.platforms, ...on])]; return `<div class="chips sm">${all.map(p => press(p, on.includes(p), a)).join('')}</div>`; };
const addInfo = () => { const l = Core.parseLines(U.typed['q-t'] || ''), dup = l.filter(x => S.rows.some(r => r.uid === S.me.id && !r.k && r.date === U.d.date && r.title === x.title)); return {l, n: l.reduce((a, x) => a + x.qty, 0), dup}; };
const addNote = () => { const {l, n, dup} = addInfo(); return `${l.length > 1 || n > 1 ? `<p class="ok">${bn(l.length)}টি নাম, মোট ${bn(n)}টি কাজ যোগ হবে।</p>` : ''}${dup.length ? `<p class="warn">“${esc(dup[0].title)}” এই দিনে আগেই আছে। আবার দিলে দুবার গোনা হবে।</p>` : ''}`; };

const V = {
  home() {
    const s = S.settings, now = today().slice(0, 7); let ym = now, m = S.month(now), prev = S.month(Core.addMonths(now, -1));
    if (m.total < prev.total / 3) { ym = Core.addMonths(now, -1); m = prev; prev = S.month(Core.addMonths(now, -2)); }
    const best = [...S.works].sort((a, b) => (b.popular !== false) - (a.popular !== false)).slice(0, 6), dif = m.total - prev.total, name = Core.monthName(ym).split(' ')[0];
    return `${s.notice ? `<div class="note">${esc(s.notice)}</div>` : ''}<section class="hero">${heroArt()}${topbar()}<div><h1>${esc(s.heroLine1)} ${esc(s.heroLine2)}</h1><p>${esc(s.heroDesc)}</p><div class="row"><a class="b" href="#works">আমাদের কাজ দেখুন</a><button class="b o" data-a="river">${ic(Sound.river ? 'on' : 'off')}নদীর শব্দ</button></div></div></section>
${s.homeShow.month && m.total ? `<section class="month"><div class="wrap"><div><div class="big" data-n="${m.total}">${bn(m.total)}</div><h2>${name}ে টিমের সবার করা কাজ</h2>${prev.total && dif > 0 ? `<p>আগের মাসে হয়েছিল ${bn(prev.total)}টি, এবার ${bn(dif)}টি বেশি।</p>` : ''}</div>${bars(m.cats, 6)}</div></section>` : ''}
${s.homeShow.works ? `<section class="wrap"><div class="row sp"><h2 class="h">আমাদের কাজ</h2><a class="b" href="#works">সব কাজ দেখুন</a></div>${worksGrid(best)}</section>` : ''}
${s.homeShow.team && S.people.length ? `<section class="crew"><div class="wrap"><div class="row sp"><h2 class="h">যাঁরা বানান</h2><a class="b" href="#team">পুরো টিম</a></div><ul>${S.people.slice(0, 8).map(u => `<li><a href="#member-${u.id}">${av(u.id, 1)}<b>${esc(u.name)}</b><small>${esc(u.designation)}</small></a></li>`).join('')}</ul></div></section>` : ''}
${(s.channelLinks || []).some(c => Core.link(c.url)) ? `<section class="wrap chan"><h2 class="h">যেখানে আমাদের পাবেন</h2><ul>${s.channelLinks.filter(c => Core.link(c.url)).map(c => `<li><a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.name)}${ic('next')}</a></li>`).join('')}</ul></section>` : ''}${foot()}`;
  },
  works() {
    const c = w => Core.category(w.category, cats()), all = [...new Set(S.works.map(c))], f = all.includes(U.filter) ? U.filter : 'সব';
    return `${solid()}<section class="wrap"><h1 class="h">আমাদের কাজ</h1><div class="chips" style="margin-top:18px">${['সব', ...all].map(x => press(x, x === f, 'filter')).join('')}</div>${worksGrid(S.works.filter(w => f === 'সব' || c(w) === f))}</section>${foot()}`;
  },
  video(id) {
    const w = S.works.find(x => x.id === id) || S.shows.find(x => x.id === id); if (!w) return `${solid()}<div class="wrap">${empty(S.loaded.works ? 'এই কাজটি এখন আর নেই।' : 'খোলা হচ্ছে…', '<a class="b p" href="#works">সব কাজ দেখুন</a>')}</div>${foot()}`;
    const url = w.url || w.link, y = Core.youtube(url), maker = w.uid && S.user(w.uid);
    const media = y && !CONFIG.demo ? `<div class="pic"><iframe src="https://www.youtube-nocookie.com/embed/${y}" title="${esc(w.title)}" allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe></div>` : pic(w.title, {url, img: w.image, c: 'live', style: vt(id), x: Core.link(url) ? `<a class="pp" href="${esc(url)}" target="_blank" rel="noopener" aria-label="দেখুন">${ic('play')}</a>` : CONFIG.demo ? `<button class="pp" data-a="play" aria-label="চালান">${ic('play')}</button>` : ''});
    return `${solid()}<section class="cine"><div class="wrap">${media}<h1>${esc(w.title)}</h1><p>${maker ? `<a href="#member-${w.uid}">${esc(maker.name)}</a>` : esc(Core.category(w.category, cats()))}</p></div></section><section class="wrap"><h2 class="h">আরও দেখুন</h2>${worksGrid(S.works.filter(x => x.id !== id).slice(0, 3), 1)}</section>${foot()}`;
  },
  team() {
    const m = S.month(today().slice(0, 7)), show = u => S.shows.find(s => s.uid === u.id);
    return shell(`<div class="head"><div><h1>আমাদের টিম</h1><p class="m">প্রত্যেকের নিজের পেজ আছে। নামে চাপলে তাঁর কাজ দেখা যাবে।</p></div>${S.isIn ? `<a class="b" href="#member-${S.me.id}">আমার পেজ</a>` : ''}</div>${S.people.length ? `<div class="mates">${S.people.map(u => { const w = show(u); return `<a href="#member-${u.id}">${pic(w?.title || u.id, {url: w?.link, img: w?.image, style: vt('m' + u.id)})}<div class="row nw">${av(u.id)}<div><h3>${esc(u.name)}</h3><small>${esc(u.designation)}</small></div>${m.members[u.id] ? `<b title="এ মাসের কাজ">${bn(m.members[u.id].total)}</b>` : ''}</div></a>`; }).join('')}</div><small>ডান পাশের সংখ্যা এ মাসে করা কাজ।</small>` : empty('টিমের তালিকা শিগগিরই আসবে।')}`);
  },
  member(x) {
    const id = x.replace(/-\d{4}-\d\d$/, ''), u = S.user(id); if (!u) return shell(empty(S.loaded.users || S.loaded.profiles ? 'এই সদস্যের পেজ পাওয়া যায়নি।' : 'খোলা হচ্ছে…', '<a class="b p" href="#team">টিমে ফিরুন</a>'));
    const ym = ymOf(x), m = S.month(ym).members[id] || {total: 0, cats: {}}, prev = S.month(Core.addMonths(ym, -1)).members[id]?.total || 0, own = S.isIn && (S.me.id === id || S.isManager);
    const ps = S.shows.filter(s => s.uid === id).sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0)), top = ps[0];
    return shell(`<div class="row sp">${back('team', 'টিম')}${own ? `<div class="row"><a class="b" href="#profile-${id}">${ic('edit')}প্রোফাইল</a><a class="b p" href="#show-${id}">${ic('plus')}ভিডিও যোগ</a></div>` : ''}</div>
<section class="prof">${pic(top?.title || id, {url: top?.link, img: top?.image, style: vt('m' + id), c: 'live'})}<div>${av(id, 1)}<h1>${esc(u.name)}</h1><p>${esc(u.designation)}</p>${u.bio ? `<p>${esc(u.bio)}</p>` : ''}</div></section>
<section><div class="row sp"><h2>বাছাই করা কাজ</h2>${own && ps.length ? '<small>তারা দেওয়া কাজ সবার আগে দেখাবে</small>' : ''}</div>${ps.length ? `<div class="gal">${ps.map(p => `<article><a href="#video-${p.id}">${pic(p.title, {url: p.link, img: p.image, style: vt(p.id)})}<h3>${esc(p.title)}</h3></a>${own ? `<button class="pin" data-a="pin" data-v="${p.id}" aria-pressed="${!!p.pin}" aria-label="সবার আগে দেখান">${ic('star')}</button><button class="b x red" data-a="delshow" data-v="${p.id}">মুছুন</button>` : ''}</article>`).join('')}</div>` : empty(own ? 'এখনও কোনো ভিডিও নেই। প্রথম YouTube লিংকটি যোগ করুন।' : 'এখানে শিগগিরই কাজ আসবে।')}</section>
<section class="stack">${monthNav('member-' + id, ym)}${m.total ? `<div class="two eq"><div><div class="big md" data-n="${m.total}">${bn(m.total)}</div><h2>এ মাসে করা কাজ</h2>${prev ? `<p class="m">আগের মাসে ছিল ${bn(prev)}টি</p>` : ''}</div>${bars(m.cats, 8)}</div>` : '<p class="m">এই মাসে কোনো শেষ করা কাজ তোলা হয়নি।</p>'}</section>`);
  },

  // ---------- signing in
  login: () => gate('স্বাগতম', 'আগের ইমেইল ও পাসওয়ার্ড দিয়েই ঢুকতে পারবেন।', `${S.settings.googleLogin ? `<button type="button" class="b w" data-a="google">${ic('google')}Google দিয়ে ঢুকুন</button><p class="or">অথবা</p>` : ''}${field('ইমেইল', 'l-e', 'email', 'username')}${field('পাসওয়ার্ড', 'l-p', 'password', 'current-password')}<a class="b x" href="#forgot">পাসওয়ার্ড ভুলে গেছেন?</a>${fail()}<button class="b p w">লগইন</button><p class="m">নতুন সদস্য? <a href="#signup">অ্যাকাউন্ট খুলুন</a></p>`, 'login'),
  forgot: () => U.sent ? gate('ইমেইল দেখুন', 'এই ঠিকানায় অ্যাকাউন্ট থাকলে নতুন পাসওয়ার্ড বসানোর লিংক চলে গেছে। না পেলে স্প্যাম ফোল্ডারে দেখুন।', '<a class="b p w" href="#login">লগইনে ফিরুন</a>', 'none') : gate('পাসওয়ার্ড ভুলে গেছেন?', 'ইমেইল দিন, নতুন পাসওয়ার্ড বসানোর লিংক পাঠিয়ে দেব।', `${field('ইমেইল', 'l-e', 'email', 'username')}${fail()}<button class="b p w">লিংক পাঠান</button><p class="m"><a href="#login">লগইনে ফিরুন</a></p>`, 'forgot'),
  signup: () => gate('নতুন অ্যাকাউন্ট', 'তথ্য দিলে অ্যাডমিন অনুমোদন দেবেন, তারপর ভেতরে ঢুকতে পারবেন।', `${field('নাম', 'l-n', 'text', 'name')}${job()}${field('ইমেইল', 'l-e', 'email', 'username')}${field('পাসওয়ার্ড (অন্তত ৮ অক্ষর)', 'l-p', 'password', 'new-password')}${fail()}<button class="b p w">অনুমোদনের জন্য পাঠান</button><p class="m">অ্যাকাউন্ট আছে? <a href="#login">লগইন করুন</a></p>`, 'signup'),
  finish: () => gate('আর একটু বাকি', 'আপনার নাম ও কাজের ধরন দিন। অ্যাডমিন অনুমোদন দিলেই ভেতরে ঢুকতে পারবেন।', `${field('নাম', 'l-n', 'text', 'name', S.account?.name)}${job()}${fail()}<button class="b p w">পাঠান</button><button type="button" class="b x" data-a="logout">অন্য অ্যাকাউন্টে ঢুকুন</button>`, 'finish'),
  pending: () => gate(`ধন্যবাদ, ${esc(S.me?.name || '')}`, 'আপনার আবেদন অ্যাডমিনের কাছে গেছে। অনুমোদন পেলে এই পেজ নিজে থেকেই খুলে যাবে।', '<a class="b p w" href="#home">হোম পেজ দেখুন</a><button type="button" class="b x" data-a="logout">লগআউট</button>', 'none'),

  // ---------- my work
  work() {
    const me = S.me.id, list = hand(me), ap = waiting(), n = list.filter(x => !x.wait).length + ap.length, now = today(), ym = now.slice(0, 7);
    const mine = S.rows.filter(r => r.uid === me && r.done), day = mine.filter(r => r.date === now), top = list.find(x => x.kind !== 'own' && !x.wait), rest = list.filter(x => x !== top);
    const act = x => x.kind === 'pub' ? `<a class="b" href="#project-${x.id}">পাবলিশ করুন</a>` : `<button class="ck" data-a="${x.kind === 'own' ? 'ownDone' : 'stage'}" data-v="${x.id}${x.k ? '|' + x.k : ''}" aria-label="“${esc(x.title)}” শেষ হয়েছে" aria-pressed="false"></button>`;
    const row = x => `<div class="item ${x.wait ? 'wait' : ''}"><a href="#${x.kind === 'own' ? 'edit' : 'project'}-${x.id}">${pic(x.title, {style: x.kind === 'own' ? '' : vt(x.id)})}</a><div><h3>${esc(x.title || 'নাম নেই')}</h3><small>${x.kind === 'own' ? esc(x.cat) + ', নিজের কাজ' : esc(x.stage) + ', প্রোডাকশন'}</small> ${x.wait ? `<span class="tag q">আগে ${esc(x.wait.n)} শেষ হবে</span>` : x.kind === 'own' ? (x.date < now ? `<span class="tag q">${Core.day(x.date)} থেকে</span>` : '') : dueTag(x.due)}</div>${act(x)}</div>`;
    return `<div class="head"><div><p class="m">আসসালামু আলাইকুম, ${esc(first(me))}। ${Core.weekday(now)}, ${Core.day(now)}</p><h1>${n ? `আপনার হাতে ${bn(n)}টি কাজ` : 'হাতের সব কাজ শেষ'}</h1></div><a class="b p lg" href="#add">${ic('plus')}কাজ যোগ করুন</a></div>
${top ? `<section class="now">${pic(top.title, {c: 'live', style: vt(top.id)})}<div><p>${esc(top.stage)}, প্রোডাকশন</p><h2>${esc(top.title)}</h2>${top.t.brief ? `<p class="br">${esc(top.t.brief)}</p>` : ''}<div class="row">${top.kind === 'pub' ? `<a class="b w1" href="#project-${top.id}">পাবলিশ করুন</a>` : `<button class="b w1" data-a="stage" data-v="${top.id}|${top.k}">আমার অংশ শেষ</button>`}<a class="b o" href="#project-${top.id}">বিস্তারিত</a>${dueTag(top.due)}</div></div></section>` : ''}
${ap.length ? `<section><h2>আপনার অনুমোদন লাগবে</h2>${ap.map(t => `<div class="item"><a href="#project-${t.id}">${pic(t.title)}</a><div><h3>${esc(Core.cleanTitle(t.title))}</h3><small>${state(t).text}</small></div><a class="b" href="#project-${t.id}">দেখুন</a></div>`).join('')}</section>` : ''}
<div class="two"><div class="stack g30">${rest.length ? `<section><h2>${top ? 'এরপর' : 'হাতের কাজ'}</h2>${rest.map(row).join('')}</section>` : !top && !ap.length ? empty('নতুন কাজ দেওয়া হলে এখানে নিজে থেকেই আসবে।') : ''}</div>
<div class="stack g30"><section><div class="row sp"><h2>আজ শেষ করেছেন ${bn(Core.sum(day))}টি</h2></div><ul>${day.map(logRow).join('') || '<li class="m" style="padding:10px 0">আজকের কাজ এখনও তোলা হয়নি।</li>'}</ul></section>${heat(mine, ym)}</div></div>`;
  },
  add() {
    const me = S.me.id, d = U.d, cs = usedCats(me), rec = recent(me), day = S.rows.filter(r => r.uid === me && r.done && r.date === d.date), t = today(), y = Core.addDays(t, -1);
    d.cat ||= cs[0]; const show = U.allCats ? cs : [...new Set([...cs.slice(0, 5), d.cat])];
    return `${back('work', 'আমার কাজ')}<h1>${d.date === t ? 'আজ' : Core.day(d.date)} কী করলেন, ${esc(first(me))}?</h1>
${rec.length ? `<section><p class="m">আগের মতো কাজ? চাপলেই ঘর ভরে যাবে।</p><div class="chips rec">${rec.map(r => `<button type="button" data-a="again" data-v="${r.id}">${esc(r.title)}<small>${esc(r.cat)}</small></button>`).join('')}</div></section>` : ''}
<form class="quick" data-f="add"><div class="chips">${show.map(c => press(c, c === d.cat, 'cat')).join('')}<button type="button" data-a="allCats" class="mo">${U.allCats ? 'কম দেখান' : 'আরও ধরন'}</button></div>
<div class="f1"><label>কাজের নাম<textarea id="q-t" rows="1" class="grow" placeholder="যেমন: জুমার বয়ান কাট" enterkeyhint="enter"></textarea></label><div class="qty"><span>সংখ্যা</span><div><button type="button" data-a="qty" data-v="-1" aria-label="কমান">−</button><output>${bn(d.qty)}</output><button type="button" data-a="qty" data-v="1" aria-label="বাড়ান">+</button></div></div><button class="b p lg">জমা দিন</button></div>
<div id="add-note">${addNote()}</div>
<div class="row opt"><div class="seg">${press(t, d.date === t, 'date', 'আজ')}${press(y, d.date === y, 'date', 'গতকাল')}</div><label class="in">তারিখ<input id="q-d" type="date" max="${t}" value="${d.date}"></label><div class="seg">${press('Completed', d.status === 'Completed', 'status', 'শেষ')}${press('Ongoing', d.status !== 'Completed', 'status', 'চলছে')}</div><button type="button" class="b x" data-a="extra" aria-expanded="${!!U.extra}">${U.extra ? 'প্ল্যাটফর্ম ও লিংক লুকান' : 'প্ল্যাটফর্ম ও লিংক'}${d.plat.length ? ` (${bn(d.plat.length)})` : ''}</button></div>
${U.extra ? `${platChips(d.plat, 'plat')}<label>লিংক<input id="q-l" type="url" placeholder="https://" autocomplete="off"></label>` : ''}<small>একসাথে অনেক কাজ? প্রতি লাইনে একটি করে লিখুন। শেষে “৩টি” লিখলে সংখ্যা ধরে নেবে।</small></form>
<section><h2>${d.date === t ? 'আজ' : Core.day(d.date)} শেষ করেছেন ${bn(Core.sum(day))}টি</h2><ul>${day.map(logRow).join('') || '<li class="m" style="padding:10px 0">এই দিনে এখনও কিছু নেই।</li>'}</ul></section>`;
  },
  edit(id) {
    const t = S.tasks.find(x => x.id === id && !x.isPipeline), own = t && (t.uid === S.me.id || S.isManager); if (!own) return empty(S.loaded.mine ? 'কাজটি পাওয়া যায়নি।' : 'খোলা হচ্ছে…', '<a class="b p" href="#work">আমার কাজ</a>');
    const e = U.e.id === id ? U.e : (U.e = {id, cat: Core.category(Core.rawCat(t), cats()), plat: platList(t.platform)});
    return `${back('mine', 'আমার সব কাজ')}<h1>কাজ ঠিক করুন</h1><form class="stack form" data-f="edit"><label>কাজের নাম<input id="e-t" value="${esc(Core.cleanTitle(t.title))}" required autocomplete="off"></label><div class="cols"><label>ধরন<select id="e-c">${opts([...new Set([...cats(), e.cat])], e.cat)}</select></label><label>সংখ্যা<input id="e-n" type="number" min="1" max="999" value="${Core.qty(t)}"></label><label>তারিখ<input id="e-d" type="date" value="${esc(t.date)}" required></label><label>অবস্থা<select id="e-s">${opts([['Completed', 'শেষ'], ['Ongoing', 'চলছে'], ['Pending', 'আটকে আছে']], Core.isDone(t) ? 'Completed' : t.status === 'Pending' ? 'Pending' : 'Ongoing')}</select></label></div><div><p class="m">প্ল্যাটফর্ম</p>${platChips(e.plat, 'eplat')}</div><label>লিংক<input id="e-l" type="url" value="${esc(t.link || '')}" placeholder="https://" autocomplete="off"></label><div class="row sp"><button class="b p lg">সেভ করুন</button><button type="button" class="b x red" data-a="delwork" data-v="${id}">${ic('del')}মুছুন</button></div></form>`;
  },
  mine(id) {
    const ym = ymOf(id), me = S.me.id, q = (U.typed['m-q'] || '').trim().toLowerCase(), all = S.rows.filter(r => r.uid === me && r.done && r.month === ym), rows = all.filter(r => !q || (r.title + r.cat + (r.stage || '')).toLowerCase().includes(q)), days = [...new Set(rows.map(r => r.date))].sort().reverse();
    return `${back('work', 'আমার কাজ')}<div class="head"><h1>${Core.monthName(ym).split(' ')[0]}ে আপনার ${bn(Core.sum(all))}টি কাজ</h1>${monthNav('mine', ym)}</div><label class="find">খুঁজুন<input id="m-q" type="search" placeholder="নাম বা ধরন" autocomplete="off"></label>${days.map(d => `<section><h3>${Core.day(d) || 'তারিখ নেই'}</h3><ul>${rows.filter(r => r.date === d).map(logRow).join('')}</ul></section>`).join('') || empty('এখানে কোনো কাজ নেই।')}`;
  },

  // ---------- production
  production() {
    const q = (U.typed['p-q'] || '').trim().toLowerCase(), now = today().slice(0, 7), all = productions().map(t => ({t, s: state(t)})), act = all.filter(x => x.s.step !== 'published'), pubs = all.filter(x => x.s.step === 'published' && Core.month(x.t) === now), mine = x => x.s.st.some(s => s.uids.includes(S.me.id)) || x.t.publishUid === S.me.id;
    const G = {work: x => ['work', 'empty'].includes(x.s.step), late: x => x.s.late > 0 && x.s.step !== 'published', ok: x => ['first', 'final'].includes(x.s.step), ready: x => x.s.step === 'ready', published: x => x.s.step === 'published'};
    let l = U.pf === 'published' ? all.filter(G.published) : U.pf ? act.filter(G[U.pf]) : act; if (U.onlyMe) l = l.filter(mine); if (q) l = l.filter(x => (x.t.title + ' ' + x.t.memberName + ' ' + Core.rawCat(x.t)).toLowerCase().includes(q));
    l.sort((a, b) => U.pf === 'published' ? (b.t.publishDate || '').localeCompare(a.t.publishDate || '') : b.s.late - a.s.late || (a.s.due || '9').localeCompare(b.s.due || '9') || (b.t.date || '').localeCompare(a.t.date || ''));
    const tile = (k, n, t, c = '') => `<button data-a="pf" data-v="${k}" aria-pressed="${U.pf === k}" class="${c}"><b>${bn(n)}</b>${t}</button>`;
    const track = `<section>${l.map(({t, s}) => `<a class="trk" href="#project-${t.id}">${pic(Core.cleanTitle(t.title), {style: vt(t.id)})}<div><div class="row"><h3>${esc(Core.cleanTitle(t.title) || 'নাম নেই')}</h3><small>${esc(Core.cleanCat(Core.rawCat(t)))}</small>${s.late ? `<span class="tag r">${bn(s.late)} দিন দেরি</span>` : s.step === 'ready' ? '<span class="tag">তৈরি</span>' : ''}</div><div class="nowl m">${esc(s.text)}</div>${s.st.length ? `<div class="steps">${s.st.map((x, i) => `<span class="${x.done ? 'd' : i === s.i ? 'c' + (s.late ? ' l' : '') : ''}"><i></i><em>${esc(x.n)}</em><small>${x.done ? 'শেষ' : esc(x.uids.map(first).join(', ') || (x.out?.length ? 'বাইরের কেউ' : 'কেউ নেই'))}</small></span>`).join('')}</div>` : ''}</div></a>`).join('')}</section>`;
    const board = `<div class="kb">${[['work', 'কাজ চলছে'], ['ok', 'অনুমোদন'], ['ready', 'পাবলিশের অপেক্ষায়'], ['published', 'এ মাসে পাবলিশ']].map(([k, n]) => { const c = (k === 'published' ? pubs.filter(x => !U.onlyMe || mine(x)) : l.filter(G[k])); return `<section><div class="row sp"><h3>${n}</h3><b>${bn(c.length)}</b></div>${c.map(({t, s}) => `<a href="#project-${t.id}">${pic(Core.cleanTitle(t.title), {style: vt(t.id)})}<div><h3>${esc(Core.cleanTitle(t.title) || 'নাম নেই')}</h3><small>${esc(s.text)}</small><div class="row sp">${dueTag(s.due) || '<span></span>'}<span class="avs">${(s.c?.uids || []).slice(0, 3).map(u => av(u)).join('')}</span></div></div></a>`).join('') || '<p class="m">কিছু নেই</p>'}</section>`; }).join('')}</div>`;
    const sheet = `<div class="scroll"><table class="sheet"><thead><tr><th>কাজ</th><th>ধরন</th>${S.settings.sheetColumns.map(c => `<th>${esc(Core.label(c))}</th>`).join('')}<th>এখন</th><th>পাবলিশের তারিখ</th></tr></thead><tbody>${l.map(({t, s}) => `<tr><td><a href="#project-${t.id}">${esc(Core.cleanTitle(t.title) || 'নাম নেই')}</a></td><td>${esc(Core.cleanCat(Core.rawCat(t)))}</td>${S.settings.sheetColumns.map(c => { const x = s.st.find(y => y.col === c); return `<td class="${x?.done ? 'dn' : ''}">${x ? esc([...x.uids.map(first), ...(x.out || [])].join(', ')) : ''}</td>`; }).join('')}<td>${esc(s.text)}</td><td>${Core.day(t.publishDate || t.dueDate)}</td></tr>`).join('')}</tbody></table></div>`;
    return `<div class="head"><h1>প্রোডাকশন</h1><div class="row"><div class="seg">${[['track', 'ধাপ'], ['board', 'বোর্ড'], ['sheet', 'শিট']].map(([k, n]) => press(k, k === U.view, 'view', n)).join('')}</div>${S.isManager ? `<a class="b p" href="#new">${ic('plus')}নতুন প্রোডাকশন</a>` : ''}</div></div>
<div class="sum">${tile('work', act.filter(G.work).length, 'কাজ চলছে')}${tile('late', act.filter(G.late).length, 'দেরি হচ্ছে', 'r')}${tile('ok', act.filter(G.ok).length, 'অনুমোদন বাকি', 'w')}${tile('ready', act.filter(G.ready).length, 'পাবলিশের অপেক্ষায়')}${tile('published', all.filter(G.published).length, 'পাবলিশ হয়েছে')}</div>
<div class="row sp"><label class="find">খুঁজুন<input id="p-q" type="search" placeholder="কাজ বা সদস্যের নাম" autocomplete="off"></label><button class="chip" data-a="onlyMe" aria-pressed="${!!U.onlyMe}">শুধু আমার</button></div>${l.length || (U.view === 'board' && !q) ? {track, board, sheet}[U.view] : empty(all.length ? 'এই বাছাইয়ে কোনো কাজ নেই।' : S.loaded.production ? 'এখনও কোনো প্রোডাকশন নেই।' : 'খোলা হচ্ছে…')}`;
  },
  project(id) {
    const t = S.tasks.find(x => x.id === id && x.isPipeline); if (!t) return empty(S.loaded.production ? 'এই প্রোডাকশনটি আর নেই।' : 'খোলা হচ্ছে…', '<a class="b p" href="#production">সব প্রোডাকশন</a>');
    const s = state(t), dn = s.st.filter(x => x.done).length, ttl = Core.cleanTitle(t.title), cm = Object.values(t.comments || {}).sort((a, b) => a.at.localeCompare(b.at)), run = Core.phase(t) === 'running';
    const line = (k, n, on, now, who) => `<li class="stp"><span class="ck ${on ? 'd' : now ? 'c' : ''}" aria-hidden="true"></span><div><b>${n}</b><br><small>${esc(who)}</small></div>${on ? '<span class="tag">হয়েছে</span>' : now ? '<span class="tag w">এখন</span>' : ''}</li>`;
    const ap = S.settings.approvers, turn = ['first', 'final'].includes(s.step) && canApprove(s.step), sent = t.approvals && ['final', 'first'].map(k => t.approvals[k]).find(a => a && !a.yes && a.reason);
    return `<div class="row sp">${back('production', 'প্রোডাকশন')}${S.isManager ? `<a class="b" href="#change-${id}">${ic('edit')}বদলান</a>` : ''}</div><section class="prof">${pic(ttl, {style: vt(id), c: 'live', url: t.publishLink})}<div><p>${esc(Core.cleanCat(Core.rawCat(t)))}</p><h1>${esc(ttl || 'নাম নেই')}</h1><p>${esc(s.text)}</p></div></section>
${s.st.length ? `<div class="prog" role="img" aria-label="${bn(s.st.length)} ধাপের ${bn(dn)}টি শেষ"><i style="width:${dn / s.st.length * 100}%"></i></div>` : ''}
${turn ? `<section class="ask"><div><h2>${s.step === 'first' ? 'প্রথম অনুমোদন দেবেন?' : 'চূড়ান্ত অনুমোদন দেবেন?'}</h2><p>সব ধাপ শেষ। ঠিক থাকলে অনুমোদন দিন, না হলে কারণ লিখে ফেরত পাঠান।</p></div><form class="row" data-f="reject"><input id="r-t" placeholder="ফেরতের কারণ" autocomplete="off"><button class="b">ফেরত</button><button type="button" class="b p" data-a="approve" data-v="${s.step}">অনুমোদন দিন</button></form></section>` : ''}
${s.step === 'ready' && canPublish(t) ? `<form class="ask" data-f="publish"><div><h2>পাবলিশ করেছেন?</h2><p>তারিখ দিন। সেই মাসের হিসাবে উঠে যাবে।</p></div><div class="cols"><label>তারিখ<input id="u-d" type="date" value="${today()}" max="${today()}" required></label><label>পোস্টের লিংক<input id="u-l" type="url" placeholder="https://" autocomplete="off"></label><button class="b p">পাবলিশ হয়েছে</button></div></form>` : ''}
${sent && run ? `<p class="warn">ফেরত এসেছে: ${esc(sent.reason)}</p>` : ''}
<div class="two"><section><h2>${s.st.length ? `${bn(s.st.length)} ধাপের ${bn(dn)}টি শেষ` : 'এখনও কাউকে কাজ দেওয়া হয়নি'}</h2><ul style="margin-top:8px">${s.st.map((x, i) => { const can = run && (x.uids.includes(S.me.id) || S.isManager); return `<li class="stp"><button class="ck ${x.done ? 'd' : i === s.i ? 'c' : ''}" ${can ? '' : 'disabled'} data-a="stage" data-v="${id}|${x.k}" aria-label="${esc(x.n)} শেষ" aria-pressed="${!!x.done}"></button><div><b>${esc(x.n)}</b><br><small>${esc([...x.uids.map(nameOf), ...(x.out || [])].join(', ') || 'কাউকে দেওয়া হয়নি')}</small></div>${x.done ? `<span class="tag">${Core.day(x.done.slice(0, 10)) || 'শেষ'}</span>` : dueTag(x.due)}</li>`; }).join('')}
${line('first', 'প্রথম অনুমোদন', t.coordApproved || !run, s.step === 'first', ap.first ? nameOf(ap.first) : 'যেকোনো অ্যাডমিন')}${line('final', 'চূড়ান্ত অনুমোদন', t.finalApproved || !run, s.step === 'final', ap.final ? nameOf(ap.final) : 'যেকোনো অ্যাডমিন')}${line('pub', 'পাবলিশ', s.step === 'published', s.step === 'ready', t.publishUid ? nameOf(t.publishUid) : 'যেকোনো অ্যাডমিন')}</ul></section>
<div class="stack g30"><section class="facts">${[['কাজের বিবরণ', t.brief], ['শুটিং', Core.day(t.shootingDate)], ['পাবলিশের লক্ষ্য', Core.day(t.dueDate)], ['প্ল্যাটফর্ম', platList(t.platform).join(', ')], ['সংখ্যা', Core.qty(t) > 1 ? bn(Core.qty(t)) + 'টি' : '']].filter(x => x[1]).map(([k, v]) => `<div><small>${k}</small><p>${esc(v)}</p></div>`).join('')}${Core.link(t.publishLink) ? `<a class="b" href="${esc(t.publishLink)}" target="_blank" rel="noopener">${ic('play')}পাবলিশ হওয়া কাজ</a>` : ''}</section>
<section class="stack"><h2>মন্তব্য</h2>${cm.map(c => `<div class="cmt">${av(c.uid)}<div><b>${esc(c.name)}</b> <small>${Core.day(Core.iso(new Date(c.at)))}</small><p>${esc(c.text)}</p></div></div>`).join('') || '<p class="m">এখনও কেউ কিছু লেখেননি।</p>'}<form class="row nw" data-f="note"><input id="note-t" aria-label="মন্তব্য" placeholder="মন্তব্য লিখুন" autocomplete="off" maxlength="1000"><button class="b p">পাঠান</button></form></section></div></div>
${S.isManager ? `<div class="row">${s.step === 'published' && t.publishDate ? `<button class="b" data-a="unpub" data-v="${id}">পাবলিশ বাতিল</button>` : ''}${s.step === 'ready' && t.readyDate ? `<button class="b" data-a="reopen" data-v="${id}">আবার কাজে ফেরান</button>` : ''}<button class="b x red" data-a="delpr" data-v="${id}">${ic('del')}প্রোডাকশন মুছুন</button></div>` : ''}`;
  },
  new: () => form(''),
  change: id => S.tasks.some(t => t.id === id && t.isPipeline) ? form(id) : empty('এই প্রোডাকশনটি আর নেই।', '<a class="b p" href="#production">সব প্রোডাকশন</a>'),

  // ---------- report
  report(id) {
    const ym = ymOf(id), m = S.month(ym), p = S.month(Core.addMonths(ym, -1)), who = S.people.filter(u => m.members[u.id]).sort((a, b) => m.members[b.id].total - m.members[a.id].total), gone = Object.keys(m.members).filter(k => !who.some(u => u.id === k)), ids = [...who.map(u => u.id), ...gone];
    const cs = Object.entries(m.cats).sort((a, b) => b[1] - a[1]).map(x => x[0]), mx = Math.max(1, ...ids.flatMap(k => Object.values(m.members[k].cats))), dif = m.total - p.total, all = [...new Set([...cs, ...Object.keys(p.cats)])], mc = Math.max(1, ...all.map(c => Math.max(m.cats[c] || 0, p.cats[c] || 0)));
    return `<div class="head"><div><h1>${Core.monthName(ym).split(' ')[0]}ে ${ym === today().slice(0, 7) ? 'এ পর্যন্ত ' : ''}${bn(m.total)}টি কাজ${ym !== today().slice(0, 7) && m.total && p.total && dif ? `, আগের মাসের চেয়ে ${bn(Math.abs(dif))}টি ${dif > 0 ? 'বেশি' : 'কম'}` : ''}</h1><p class="m">নিজের কাজ ও প্রোডাকশনের অংশ মিলিয়ে প্রত্যেকের হিসাব। নামে চাপলে তাঁর পেজ খুলবে।</p></div>${monthNav('report', ym)}</div>
<div class="row noprint"><button class="b p" data-a="repcopy" data-v="${ym}">লেখা কপি করুন</button><button class="b" data-a="csv" data-v="${ym}">Excel ফাইল</button><button class="b" data-a="print">PDF বা প্রিন্ট</button></div>
${m.total ? `<div class="scroll"><table class="heat" style="min-width:${220 + cs.length * 92}px"><thead><tr><th>সদস্য</th><th>মোট</th>${cs.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${ids.map(k => `<tr><td><a href="#member-${k}-${ym}">${av(k)}<span>${esc(nameOf(k))}</span></a></td><td><b>${bn(m.members[k].total)}</b></td>${cs.map(c => { const v = m.members[k].cats[c]; return `<td>${v ? `<span style="--k:${Math.round(14 + v / mx * 86)}%" class="${v / mx > .55 ? 'hi' : ''}">${bn(v)}</span>` : '<span class="z">০</span>'}</td>`; }).join('')}</tr>`).join('')}</tbody><tfoot><tr><th>মোট</th><td><b class="tt">${bn(m.total)}</b></td>${cs.map(c => `<td><b>${bn(m.cats[c])}</b></td>`).join('')}</tr></tfoot></table></div>
<section><h2>আগের মাসের সাথে তুলনা</h2><ul class="cmp" style="margin-top:16px">${all.map(c => `<li><span>${esc(c)}</span><div><i style="width:${(p.cats[c] || 0) / mc * 100}%"></i><i style="width:${(m.cats[c] || 0) / mc * 100}%"></i></div><b>${bn(p.cats[c] || 0)} থেকে ${bn(m.cats[c] || 0)}</b></li>`).join('')}</ul></section>` : empty('এই মাসে কোনো শেষ করা কাজ নেই।')}`;
  },

  // ---------- own profile
  profile(id) {
    const uid = id && S.isManager ? id : S.me.id, u = S.user(uid) || S.me, me = uid === S.me.id;
    return `${back('member-' + uid, 'পোর্টফোলিও')}<h1>${me ? 'আপনার প্রোফাইল' : esc(u.name)}</h1><form class="stack form" data-f="profile" data-id="${uid}"><div class="row">${U.photo ? `<span class="av xl"><img src="${U.photo}" alt=""></span>` : av(uid, 1)}<label class="b">ছবি বদলান<input type="file" accept="image/*" data-file hidden></label></div><label>নাম<input id="f-n" value="${esc(u.name)}" required maxlength="60"></label><label>পদবি<input id="f-r" value="${esc(u.designation)}" maxlength="60"></label><label>নিজের সম্পর্কে দুই লাইন<textarea id="f-b" maxlength="300">${esc(u.bio)}</textarea></label><p class="m">নাম, পদবি, ছবি ও এই দুই লাইন সবাই দেখতে পাবে। ইমেইল কেউ দেখবে না।</p><button class="b p lg">সেভ করুন</button></form>${me ? `<section class="stack"><h2>অ্যাকাউন্ট</h2><p class="m">${esc(S.account?.email || u.email || '')}</p><div class="row"><button class="b" data-a="newpass">নতুন পাসওয়ার্ডের লিংক</button><button class="b x red" data-a="logout">লগআউট</button></div></section>` : ''}`;
  },
  show(id) {
    const uid = id && S.isManager ? id : S.me.id, l = U.typed['s-l'] || '';
    return `${back('member-' + uid, 'পোর্টফোলিও')}<h1>পোর্টফোলিওতে ভিডিও যোগ</h1><form class="stack form" data-f="show" data-id="${uid}"><label>YouTube লিংক<input id="s-l" type="url" required placeholder="https://youtu.be/..." autocomplete="off"></label>${l && !Core.youtube(l) ? '<p class="warn">এটি YouTube ভিডিওর লিংক নয়।</p>' : ''}<label>ভিডিওর নাম<input id="s-t" required maxlength="120" autocomplete="off"></label><button class="b p lg">যোগ করুন</button></form>`;
  },
  more: () => `<h1>মেনু</h1><nav class="mm">${[...NAV().slice(0, 2), ['mine', 'আমার সব কাজ', 'cal'], ...NAV().slice(3), ['member-' + S.me.id, 'আমার পোর্টফোলিও', 'star'], ['profile', 'প্রোফাইল ও অ্যাকাউন্ট', 'edit'], ['home', 'হোম পেজ', 'home']].map(([k, n, i]) => `<a href="#${k}">${ic(i)}${n}</a>`).join('')}</nav><div class="row"><button class="b" data-a="sound">${ic(Sound.on ? 'on' : 'off')}শব্দ ${Sound.on ? 'চালু' : 'বন্ধ'}</button><button class="b" data-a="theme">রঙ: ${{light: 'হালকা', dark: 'গাঢ়'}[U.theme] || 'ফোনের মতো'}</button><button class="b x red" data-a="logout">লগআউট</button></div>`
};

// a month at a glance: which days have work and which are still empty
function heat(rows, ym) {
  const n = {}, now = today(), days = Core.at(Core.addMonths(ym, 1) + '-01'), last = new Date(days - 864e5 / 2).getDate(), lead = (Core.at(ym + '-01').getDay() + 1) % 7; rows.filter(r => r.date.startsWith(ym)).forEach(r => n[r.date] = (n[r.date] || 0) + r.qty);
  const mx = Math.max(1, ...Object.values(n));
  return `<section><div class="row sp"><h2>${Core.monthName(ym).split(' ')[0]}ে মোট ${bn(Core.sum(rows.filter(r => r.month === ym)))}টি</h2><a class="b x" href="#mine">সব দেখুন</a></div><div class="days">${['শ', 'র', 'সো', 'ম', 'বু', 'বৃ', 'শু'].map(d => `<span>${d}</span>`).join('')}${'<i></i>'.repeat(lead)}${Array.from({length: last}, (_, i) => { const d = `${ym}-${String(i + 1).padStart(2, '0')}`, v = n[d] || 0; return d > now ? `<b class="f">${bn(i + 1)}</b>` : `<a href="#add-${d}" class="${v ? '' : 'z'} ${d === now ? 't' : ''} ${v / mx > .55 ? 'hi' : ''}" style="--k:${v ? Math.round(18 + v / mx * 82) : 0}%" aria-label="${Core.day(d)}, ${bn(v)}টি কাজ">${bn(i + 1)}</a>`; }).join('')}</div><small>গাঢ় মানে বেশি কাজ। কোনো দিন বাদ গেলে তারিখে চেপে যোগ করুন।</small></section>`;
}
const field = (n, id, type, auto, v = '') => `<label>${n}<input id="${id}" type="${type}" autocomplete="${auto}" ${CONFIG.demo ? `value="${{email: 'demo@example.com', password: 'namuna-demo'}[type] || 'নমুনা সদস্য'}" readonly` : `value="${esc(v)}" required`} ${auto === 'new-password' ? 'minlength="8"' : ''}></label>`;
const job = () => `<label>কাজের ধরন<select id="l-r">${opts(['ভিডিও এডিটর', 'গ্রাফিক ডিজাইনার', 'সোশ্যাল মিডিয়া এক্সিকিউটিভ', 'ক্যামেরা', 'স্ক্রিপ্ট রাইটার', 'অন্যান্য'])}</select></label>`;
const fail = () => U.err ? `<p class="warn" role="alert">${esc(U.err)}</p>` : '';
const gate = (h, p, f, k) => `<div class="gate"><div class="gart">${heroArt()}<a href="#home">${brand}</a></div><form data-f="${k}"><div class="row sp"><a class="b x bk" href="#home">${ic('back')}হোম</a>${snd()}</div><h1>${h}</h1><p class="m">${p}</p>${f}${CONFIG.demo ? '<p class="demo">নমুনা পেজ। এখানে আসল ইমেইল বা পাসওয়ার্ড দেওয়া যায় না।</p>' : ''}</form></div>`;

// ---------- new production and changing one: the same page
const loadOf = uid => S.rows.filter(r => r.uid === uid && !r.done && r.k && r.k !== 'pub').length;
const people = (none, v) => [['', none], ...S.people.map(u => [u.id, `${u.name}${loadOf(u.id) ? ` (হাতে ${bn(loadOf(u.id))}টি)` : ''}`]), ...(v && v[0] !== '@' && !S.people.some(u => u.id === v) ? [[v, nameOf(v)]] : [])];
function draft(id) {
  if (U.p?.id === id) return U.p;
  const t = id && S.tasks.find(x => x.id === id);
  if (!t) { U.p = {id, tpl: 0, date: today(), plat: [], publishUid: ''}; useTpl(0); return U.p; }
  return U.p = {id, tpl: -1, title: Core.cleanTitle(t.title), cat: Core.category(Core.rawCat(t), cats()), date: t.date || today(), due: t.dueDate || '', shoot: t.shootingDate || '', brief: t.brief || '', plat: platList(t.platform), qty: Core.qty(t), publishUid: t.publishUid || '', stages: Core.stages(t, S.users).map(s => ({k: s.k, n: s.n, col: s.col, due: s.due, who: [...s.uids, ...(s.out || []).map(o => '@' + o)]}))};
}
// People who did the same kind of stage last time are filled in, so an admin mostly just presses save.
function useTpl(i) {
  const p = U.p, t = S.settings.prodTemplates[i], last = col => { for (const x of productions().sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))) { const s = Core.stages(x, S.users).find(s => s.col === col); if (s?.uids.length) return s.uids.filter(u => S.people.some(q => q.id === u)); } return []; };
  const lp = productions().filter(x => x.publishUid).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))[0];
  Object.assign(p, {tpl: i, cat: t.cat && cats().includes(t.cat) ? t.cat : Core.category(t.cat || t.n, cats()), stages: t.s.map(s => ({n: s.n || Core.label(s.col), col: s.col, due: Core.addDays(p.date, s.d), who: last(s.col)})), due: Core.addDays(p.date, Math.max(0, ...t.s.map(s => s.d)) + 2), publishUid: p.publishUid || lp?.publishUid || ''});
}
function form(id) {
  const p = draft(id), cols = [...new Set([...S.settings.sheetColumns, ...S.settings.prodTemplates.flatMap(t => t.s.map(s => s.col))])].filter(c => !p.stages.some(s => s.col === c));
  return `${back(id ? 'project-' + id : 'production', id ? 'ফিরে যান' : 'প্রোডাকশন')}<h1>${id ? 'প্রোডাকশন বদলান' : 'নতুন প্রোডাকশন'}</h1><form class="stack form wide" data-f="project">
${id ? '' : `<div><h3>কোন ধরনের কাজ?</h3><div class="chips">${S.settings.prodTemplates.map((t, i) => press(i, i === p.tpl, 'tpl', t.n)).join('')}</div></div>`}
<label>নাম<input id="n-t" value="${esc(p.title || '')}" placeholder="যেমন: শেষ বিকেলের গল্প" required autocomplete="off"></label>
<section><h3>কে কোন ধাপ করবেন?</h3><p class="m">${id ? 'বদলালে তাঁর আজকের তালিকাও বদলে যাবে।' : 'গতবার যাঁরা করেছেন, তাঁদের নাম বসানো আছে।'}</p>${p.stages.map((s, i) => `<div class="ed"><b>${bn(i + 1)}</b><span>${esc(s.n)}</span><div class="stack g6">${(s.who.length ? s.who : ['']).map((w, j) => `<select data-who="${i}|${j}" aria-label="${esc(s.n)} কে করবেন">${opts([...people('কাউকে দেওয়া হয়নি', w), ...[...new Set(['@OutSourcing', '@Others', w])].filter(x => x?.[0] === '@').map(x => [x, x === '@OutSourcing' ? 'বাইরের কেউ' : x === '@Others' ? 'অন্য কেউ' : x.slice(1)])], w)}</select>`).join('')}</div><button type="button" class="ib" data-a="who2" data-v="${i}" aria-label="আরও একজন দিন">${ic('plus')}</button><input type="date" data-due="${i}" value="${s.due}" aria-label="${esc(s.n)} শেষ তারিখ"><button type="button" class="ib" data-a="delstage" data-v="${i}" aria-label="${esc(s.n)} ধাপ বাদ দিন">${ic('del')}</button></div>`).join('')}${cols.length ? `<div class="chips" style="margin-top:14px">${cols.map(c => `<button type="button" data-a="addstage" data-v="${esc(c)}">+ ${esc(Core.label(c))}</button>`).join('')}</div>` : ''}</section>
<div class="cols"><label>কে পাবলিশ করবেন<select id="n-p">${opts(people('যেকোনো অ্যাডমিন', p.publishUid), p.publishUid)}</select></label><label>পাবলিশের লক্ষ্য<input id="n-d" type="date" value="${p.due || ''}"></label></div>
<label>কাজের বিবরণ<textarea id="n-b" placeholder="গল্প, মাপ, লিংক বা যা জানা দরকার">${esc(p.brief || '')}</textarea></label>
<details ${p.plat.length || p.shoot || p.qty > 1 ? 'open' : ''}><summary>আরও তথ্য</summary><div class="stack"><div class="cols"><label>রিপোর্টে কোন ধরন<select id="n-c">${opts([...new Set([...cats(), p.cat])], p.cat)}</select></label><label>শুরু<input id="n-s" type="date" value="${p.date}" required></label><label>শুটিং<input id="n-h" type="date" value="${p.shoot || ''}"></label><label>সংখ্যা<input id="n-q" type="number" min="1" max="99" value="${p.qty || 1}"></label></div><div><p class="m">প্ল্যাটফর্ম</p>${platChips(p.plat, 'pplat')}</div></div></details>
<button class="b p lg">${id ? 'সেভ করুন' : 'তৈরি করে কাজ ভাগ করে দিন'}</button></form>`;
}
