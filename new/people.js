// The team, the page of one member, everything that member did, the portfolio, and what stays between a member and the leaders.
// The address of a member's page (sub: a month or nothing) or of their list of works (sub: 'work').
const mURL = (id, sub = '', ym = '') => { const s = S.slugs().get(id); return s ? `team/${s}${sub ? '/' + sub : ''}${ym ? '/' + ym : ''}` : `member-${id}${ym ? '-' + ym : ''}`; };
const bySlug = s => [...S.slugs()].find(x => x[1] === s)?.[0] || S.people.find(u => Core.slugs([{...u, slug: ''}]).get(u.id) === s)?.id;
// the member's own photo, large; without one, the first letter
const face = (id, c = '') => { const u = S.user(id), src = image(u?.photo); return `<span class="face ${c}" style="background:${COLOR[hash(id) % 8]};${vt('f' + id)}">${src ? `<img src="${src}" alt="${esc(nm(u))}">` : initial(nm(u))}</span>`; };
const three = o => H`<dl class="three"><div><dd>${nf(o.ready)}</dd><dt>Ready</dt></div><div><dd>${nf(o.run)}</dd><dt>Running</dt></div><div><dd>${nf(o.wait)}</dd><dt>Pending</dt></div></dl>`;
const showOpen = () => S.isIn || S.settings.homeShow.pending;

V.team = () => {
  const ym = today().slice(0, 7), m = S.month(ym);
  return shell(H`<div class="head"><div><h1>${tx('team.h')}</h1><p class="m">${tx('team.p')}</p></div>${IN ? H`<a class="b" href="#${mURL(S.me.id)}">My page</a>` : `<b class="mo">${Core.monthName(ym)}</b>`}</div>${S.people.length ? `<div class="tcards">${S.people.map(u => { const o = showOpen() ? openOf(u.id) : null; return `<a href="#${mURL(u.id)}">${face(u.id)}<div><h3>${esc(nm(u))}</h3><small>${esc(Core.show(u.designation))}</small>${H`<dl class="three"><div class="d"><dd>${nf(m.members[u.id]?.total || 0)}</dd><dt>Completed</dt></div>${o ? H`<div><dd>${nf(o.run)}</dd><dt>Running</dt></div><div><dd>${nf(o.wait)}</dd><dt>Pending</dt></div>` : ''}</dl>`}</div></a>`; }).join('')}</div>` : empty(T('The team list will be here soon.'))}`);
};

// ---------- the page of one member: who they are, their month at a glance, and their best work
V.member = x => {
  const id = x.replace(/-\d{4}-\d\d$/, ''), u = S.user(id); if (!u) return shell(empty(S.loaded.users || S.loaded.profiles ? T('This member’s page was not found.') : T('Opening…'), H`<a class="b p" href="#team">Back to the team</a>`));
  const now = today().slice(0, 7), ym = ymOf(x), m = S.month(ym).members[id] || {total: 0, cats: {}, days: {}}, own = S.isIn && (S.me.id === id || S.can('others')), url = (k, only = '') => mURL(id, 'work', k) + (only && `/${only}`), o = ym === now && showOpen() ? openOf(id) : null;
  const hero = H`<section class="mhero"><div class="wrap">${face(id, 'xl')}<div>${IN && !full() ? '' : `<a class="bk2" href="#team">${ic('back')}${esc(txt('menu.team'))}</a>`}<h1>${esc(nm(u))}</h1><p class="ro">${esc(Core.show(u.designation))}</p>${u.bio ? `<p>${esc(u.bio)}</p>` : ''}${own ? H`<div class="row noprint"><a class="b w1" href="#show-${id}">${ic('plus')}Add to the portfolio</a><a class="b o" href="#profile-${id}">${ic('edit')}Profile</a></div>` : ''}</div></div></section>`;
  const year = Array.from({length: 12}, (_, i) => Core.addMonths(now, i - 11)).map(k => [k, S.month(k).members[id]?.total || 0]), top = Math.max(1, ...year.map(y => y[1])), n = m.days || {}, mx = Math.max(1, ...Object.values(n)), lead = (Core.at(ym + '-01').getDay() + 1) % 7;
  const dots = IN && (S.me.id === id || S.can('notes')), mark = dayMarks(id, ym, dots);
  const days = Array.from({length: daysIn(ym)}, (_, i) => { const d = `${ym}-${String(i + 1).padStart(2, '0')}`, v = n[i + 1] || 0; return v ? `<a href="#${url(ym, i + 1)}" class="${v / mx > .55 ? 'hi' : ''} ${d === today() ? 't' : ''}" style="--k:${Math.round(18 + v / mx * 82)}%" aria-label="${Core.day(d)}, ${N(v, 'work')}">${nf(i + 1)}</a>` : (k => k.c === 'g' ? `<a href="#${url(ym, i + 1)}" class="g ${dots && d === today() ? 't' : ''}" title="${k.s}" aria-label="${Core.day(d)}, ${k.s}">${nf(i + 1)}</a>` : `<b class="f ${k.c} ${dots && d === today() ? 't' : ''}" ${k.s ? `title="${k.s}"` : ''}>${nf(i + 1)}${k.t}</b>`)(mark(d)); }).join('');
  const body = H`<section class="mmonth"><div class="row sp"><p class="msum">${m.total ? `<a class="d" href="#${url(ym, 'done')}"><b>${nf(m.total)}</b> ${T('Completed')}</a>` : `<span class="d"><b>${nf(0)}</b> ${T('Completed')}</span>`}${o ? [['ready', 'Ready'], ['run', 'Running'], ['wait', 'Pending']].filter(([k]) => o[k]).map(([k, w]) => ` <a href="#${url(ym, k)}"><b>${nf(o[k])}</b> ${T(w)}</a>`).join('') : ''}</p>${monthNav(k => mURL(id, k), ym)}</div>
<div class="m3"><section class="panel"><h2>Day by day</h2><div class="days">${weekHead()}${'<i></i>'.repeat(lead)}${days}</div>${dayKey(dots)}<small>Darker means more work. Press a day to see its works.</small></section>
<section class="panel kinds ${U.allkinds ? 'all' : ''}"><h2>By category</h2>${m.total ? bars(m.cats, U.allkinds ? 99 : 5, c => url(ym, catSlug(c))) + (Object.keys(m.cats).length > 5 ? `<button class="b x noprint" data-a="allkinds" aria-expanded="${!!U.allkinds}">${U.allkinds ? T('Show fewer') : T('See all ({0})', nf(Object.keys(m.cats).length))}</button>` : '') : H`<p class="m">No completed work this month.</p>`}</section>
<section class="panel"><h2>Last 12 months</h2><div class="year">${year.map(([k, v]) => `<a href="#${mURL(id, k)}" ${k === ym ? 'aria-current="true"' : ''} title="${Core.monthName(k)}: ${nf(v)}"><b>${v ? nf(v) : ''}</b><i style="height:${v ? 6 + v / top * 94 : 2}%"></i><small>${Core.monthShort(k)}</small></a>`).join('')}</div></section></div>
<div class="noprint"><a class="b p lg" href="#${url(ym)}">See all work${ic('next')}</a></div></section>${IN && (S.me.id === id || S.can('notes')) ? monthBox(id, ym) : ''}${folio(id, own)}`;
  return IN ? `<div class="mpage">${hero}${body}</div>` : `${solid()}<div class="mpage">${hero}<div class="wrap pub">${body}</div></div>${foot()}`;
};

// For those who look after others: what this member wrote although it is on the production sheet in their name too.
const fixBtns = id => H`<a class="ib noprint" href="#edit-${id}" aria-label="Correct">${ic('edit')}</a><button class="ib noprint" data-a="delown" data-v="${id}" aria-label="Delete">${ic('del')}</button>`;
// The super admin says for good that it is a different work, or deletes the member's entry; both can be taken back.
function dupRow({t, hit}, who) {
  const role = hit.how === 'twice' ? '' : Core.stages(hit.t, S.users).filter(s => s.uids.includes(t.uid)).map(s => Core.show(s.col)).join(', '), once = !S.rows.some(r => r.id === t.id);
  return `<li class="log dupr" data-k="x${t.id}"><span>${who ? `<a class="by" href="#${mURL(t.uid, 'work', Core.month(t))}">${esc(nameOf(t.uid))}</a>` : ''}<b>${esc(Core.cleanTitle(t.title))}</b>${many({qty: Core.qty(t)})}<br><small>${Core.day(t.date)} · ${esc(Core.show(Core.kindOf(t, cats())))}</small><br><small>${hit.how === 'twice' ? T('Written twice on the same day') : T('On the sheet: {0}', `<a href="#project-${hit.t.id}">${esc(ttlOf(hit.t))}</a>${role ? ` (${esc(role)})` : ''}`)}${once ? ` · ${T('already counted only once')}` : ''}</small></span><span class="row nw noprint">${S.isSuper ? H`<button class="b red" data-a="delown" data-v="${t.id}">${T('Delete')}</button><button class="b" data-a="notdouble" data-v="${t.id}">Different work</button>` : fixBtns(t.id)}</span></li>`;
}
function alsoSheet(uid, ym) {
  const l = S.doubles().filter(({t}) => t.uid === uid && Core.month(t) === ym); if (!l.length) return '';
  return H`<section class="panel need noprint"><div class="row sp"><h2>May be double</h2><small>${nf(l.length)}</small></div><p class="m">If it is the same work, delete it here. The other one stays.</p><ul>${l.map(x => dupRow(x)).join('')}</ul></section>`;
}
// The bell of the super admin tells of them in one line. It counts as new while there is one that was not there at the last look.
const dupSeen = () => new Set((keep('dm-dup') || '').split(',')), dupNew = () => { if (!S.isSuper) return 0; const had = dupSeen(); return S.doubles().some(x => !had.has(x.t.id)) ? 1 : 0; };
const dupLook = () => { if (S.isSuper) keep('dm-dup', S.doubles().map(x => x.t.id).join()); };

// ---------- the long list: everything one member did in a month, or only one day or one category of it
V.memberwork = x => {
  const id = x.replace(/-\d{4}-\d\d$/, ''), u = S.user(id); if (!u) return V.member(id);
  const ym = ymOf(x), only = route().only || '', m = S.month(ym).members[id] || {total: 0, cats: {}}, save = IN && (S.me.id === id || S.can('export')), word = {done: 'Completed', ready: 'Ready', run: 'Running', wait: 'Pending'}[only], still = word && only !== 'done', day = /^\d\d?$/.test(only) ? `${ym}-${only.padStart(2, '0')}` : '', url = k => mURL(id, 'work', k) + (only && !day ? `/${only}` : '');
  const all = S.rows.filter(r => r.uid === id), done = all.filter(r => r.done && r.month === ym), slug = c => decodeURIComponent(catSlug(c)), cat = only && !day && !word ? [...Object.keys(m.cats), ...cats()].find(c => slug(c) === only) || '' : '', list = still ? [] : done.filter(r => day ? r.date === day : !cat || r.cat === cat), days = [...new Set(list.map(r => r.date))].sort().reverse(), open = ym === today().slice(0, 7) && (!only || still) && showOpen() ? all.filter(r => !r.done && (!still || r.state === only)) : [], boss = IN && S.can('others');
  const line = r => `<li class="log"><span><b>${esc(rowName(r))}</b>${many(r)}<br><small>${rowName(r) === Core.show(r.cat) && r.cat !== r.title ? '' : esc(Core.show(r.cat))}${r.stage ? ` · ${esc(Core.show(r.col || r.stage))}` : ''}${!r.done && r.date ? ` · ${T('since {0}', Core.day(r.date))}` : ''}</small></span><span class="row nw">${r.done ? '' : `<span class="tag st-${{run: 'running', wait: 'pending', ready: 'ready'}[r.state]}">${T({run: 'Running', wait: 'Pending', ready: 'Ready'}[r.state])}</span>`}${boss && !r.stage ? fixBtns(r.id) : ''}</span></li>`;
  return shell(H`<div class="noprint">${back(mURL(id, ym), nm(u))}</div><div class="head"><div class="row nw">${face(id, 'sm')}<div><h1>${T('All work of {0}', esc(nm(u)))}</h1><p class="m">${still ? `${T(word)}: ${N(open.length, 'work')}` : T('{0} completed', N(only ? Core.sum(list) : m.total, 'work'))}</p></div></div>${still ? '' : monthNav(url, ym)}</div>
${save && !still ? H`<div class="row noprint"><button class="b" data-a="mybook" data-v="${id}|${day || ym}">${ic('save')}${day ? T('This day in Excel') : T('This month in Excel')}</button><button class="b" data-a="print">PDF</button></div>` : ''}${boss && !only ? alsoSheet(id, ym) : ''}
<section class="panel"><div class="row sp"><h2>${day ? Core.day(day) : word ? `${T(word)}, ${Core.monthName(ym)}` : cat ? `${esc(Core.show(cat))}, ${Core.monthName(ym)}` : T('Work of {0}', Core.monthName(ym))}</h2>${only ? H`<a class="b noprint" href="#${mURL(id, 'work', ym)}">Whole month</a>` : ''}</div>${open.length ? H`${still ? '' : H`<h3 class="dh">Still open</h3>`}<ul>${open.map(line).join('')}</ul>` : ''}${days.map(d => `<h3 class="dh">${Core.day(d) || T('No date')} <small>${nf(Core.sum(list.filter(r => r.date === d)))}</small></h3><ul>${list.filter(r => r.date === d).map(line).join('')}</ul>`).join('') + (day ? goingBox(id, day) : '') || (open.length ? '' : S.isIn || S.pub[ym] ? H`<p class="m">Nothing here.</p>` : H`<p class="m">Opening…</p>`)}</section>`);
};

// ---------- the portfolio: a big first piece, then the rest. Videos play here, designs and writing open large.
const KINDS = [['video', 'Videos', 'play'], ['design', 'Designs', 'image'], ['writing', 'Writing', 'text']], kindOf = s => s.type === 'design' || s.type === 'image' ? 'design' : s.type === 'writing' ? 'writing' : 'video';
const showsOf = id => S.shows.filter(s => s.uid === id).sort((a, b) => (+b.pin || 0) - (+a.pin || 0) || (b.createdAt || '').localeCompare(a.createdAt || ''));
function piece(p, own, big) {
  const k = kindOf(p), y = Core.youtube(p.link), play = U.play === p.id;
  const top = k === 'writing' ? `<button class="wr" data-a="piece" data-v="${p.id}"><p>${esc((p.text || '').slice(0, big ? 420 : 170))}</p></button>` : play && y && !CONFIG.demo ? `<div class="pic"><iframe src="https://www.youtube-nocookie.com/embed/${y}?autoplay=1" title="${esc(p.title)}" allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>` : `<button class="po" data-a="piece" data-v="${p.id}" aria-label="${k === 'video' ? T('Watch') : T('See it large')}: ${esc(p.title)}">${pic(p.title, {url: k === 'video' ? p.link : '', img: p.image || (k === 'design' ? p.link : ''), c: big ? 'live' : '', x: k === 'video' ? `<span class="pp">${ic('play')}</span>` : ''})}</button>`;
  return `<article class="pc1 ${k}" data-k="s${p.id}">${top}<div class="row sp nw"><h3>${esc(p.title)}</h3>${own ? H`<span class="row nw"><button class="ib star" data-a="pin" data-v="${p.id}" aria-pressed="${!!p.pin}" aria-label="Show first" title="Show first">${ic('star')}</button><button class="ib" data-a="delshow" data-v="${p.id}" aria-label="Delete">${ic('del')}</button></span>` : ''}</div></article>`;
}
function folio(id, own) {
  const all = showsOf(id), have = KINDS.filter(([k]) => all.some(p => kindOf(p) === k)), tab = have.some(h => h[0] === U.ft) ? U.ft : '', l = all.filter(p => !tab || kindOf(p) === tab); if (!all.length && !own) return '';
  return H`<section class="folio noprint" data-see><div class="row sp"><h2 class="h">Portfolio</h2>${have.length > 1 ? `<div class="seg">${press('', !tab, 'ft', T('All'))}${have.map(([k, n]) => press(k, tab === k, 'ft', T(n))).join('')}</div>` : ''}${own ? H`<a class="b" href="#show-${id}">${ic('plus')}Add</a>` : ''}</div>${l.length ? `<div class="fgrid">${l.map((p, i) => piece(p, own, !i)).join('')}</div>${own && l.length > 1 ? H`<p class="m">Press the star on a work to put it first.</p>` : ''}` : empty(T('Nothing here yet. Add the first video, design or writing.'))}</section>`;
}
V.show = id => {
  const uid = id && S.can('others') ? id : S.me.id, k = U.sk || 'video', l = U.typed['s-l'] || '';
  return H`${back(mURL(uid), T('Page of {0}', first(uid)))}<h1>Add to the portfolio</h1><div class="seg">${KINDS.map(([v, n, i]) => `<button data-a="sk" data-v="${v}" aria-pressed="${v === k}">${ic(i)}${T(n)}</button>`).join('')}</div><form class="stack form" data-f="show" data-id="${uid}"><label>Name of the work<input id="s-t" required maxlength="120" autocomplete="off"></label>${k === 'video' ? H`<label>YouTube link<input id="s-l" type="url" required placeholder="https://youtu.be/..." autocomplete="off"></label>${l && !Core.youtube(l) ? H`<p class="warn">This is not the link of a YouTube video.</p>` : ''}` : k === 'design' ? H`<div class="row">${U.big ? `<img class="shotp" src="${U.photo}" alt="">` : ''}<label class="b">${ic('image')}Choose the picture<input type="file" accept="image/*" data-design hidden></label></div><label>Or the link of a picture<input id="s-l" type="url" placeholder="https://" autocomplete="off"></label>` : H`<label>The writing<textarea id="s-x" rows="9" maxlength="6000" required></textarea></label><label>Link, if it is published<input id="s-l" type="url" placeholder="https://" autocomplete="off"></label>`}<button class="b p lg">Add</button></form>`;
};
// a design or a writing over the page
async function openPiece(p) {
  const d = document.createElement('dialog'); d.className = 'largex'; d.setAttribute('aria-label', p.title); const src = image(p.image) || image(p.link);
  d.innerHTML = H`<button class="ib" data-close aria-label="Close">${ic('x')}</button>${kindOf(p) === 'writing' ? `<article><h2>${esc(p.title)}</h2><p class="pre">${esc(p.text || '')}</p>${Core.link(p.link) ? H`<a class="b" href="${esc(p.link)}" target="_blank" rel="noopener">Open the link</a>` : ''}</article>` : `<figure>${src ? `<img src="${src}" alt="${esc(p.title)}">` : art(artOf(p.title))}<figcaption>${esc(p.title)}</figcaption></figure>`}`;
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }); d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal();
  if (kindOf(p) === 'design' && p.big && S.io.bigPicture) { const big = image(await S.io.bigPicture(p.id).catch(() => '')); if (big && d.isConnected) d.querySelector('img').src = big; }
}
// A design is kept twice: a small picture in the list, and a large one read only when it is opened.
const sized = (f, max, room) => new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(f); i.onload = () => { let out, k = Math.min(1, max / Math.max(i.width, i.height)); for (let q = .86; ; q -= .12) { const c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); out = c.toDataURL('image/jpeg', q); if (out.length <= room || q < .4) break; k *= .88; } URL.revokeObjectURL(u); out.length <= room ? ok(out) : no({code: 'big'}); }; i.onerror = no; i.src = u; });

// ---------- between the member, the super admin and the Media Director. The database refuses everybody else.
const factsOf = (uid, ym) => Core.mine(S.rows, S.recs, uid, ym, today(), d => offOf(uid, d), String(S.user(uid)?.createdAt || '').slice(0, 10), stills(uid));
const stills = uid => S.leave[uid]?.going, goingIn = (uid, ym) => Core.goingOn(S.rows, uid, ym, stills(uid), today());
// ---------- days off. Everybody sees them on a member's page, so that a day off is not taken for a day without work.
// Working days with nothing added are marked only for the person, the super admin and the Media Director (dots).
const offOf = (uid, d) => Core.dayOff(d, S.settings, S.leave[uid]), leaveReady = () => CONFIG.demo || !!S.loaded.leave;
const offSay = o => o.n ? esc(o.n) : o.k === 'all' ? T('Weekly holiday') : o.week ? T('Own weekly day off') : T('Day off');
// How a day without finished work looks in a small calendar: c is its class, t stands under the number, s is said aloud.
function dayMarks(uid, ym, dots) {
  const empty = new Set(!dots ? [] : CONFIG.demo || ['leave', 'users', 'settings', 'recent', 'production', 'mine'].every(k => S.loaded[k]) ? factsOf(uid, ym).empty : []), going = goingIn(uid, ym);
  return d => { const o = offOf(uid, d); return o ? {c: o.k === 'own' ? 'o own' : 'o', t: o.k === 'own' ? `<small>${T('Off')}</small>` : '', s: offSay(o)} : going[d] ? {c: 'g', t: '', s: T('Work was going on')} : empty.has(d) ? {c: 'e', t: '', s: T('Nothing added')} : {c: '', t: '', s: ''}; };
}
const dayKey = dots => H`<p class="dkey"><span><i class="w"></i>Work finished</span><span><i class="g"></i>Work going on</span><span><i class="o"></i>Off</span>${dots ? H`<span><i class="e"></i>Nothing added</span>` : ''}</p>`;
// what was going on that day without being finished
const goingRow = r => `<li class="log"><span><b>${esc(r.title || Core.show(r.cat))}</b><br><small>${esc(Core.show(r.stage ? r.col || r.stage : r.cat))} · ${T('since {0}', Core.day(r.start))}</small></span></li>`;
const goingBox = (uid, d) => { const l = goingIn(uid, d.slice(0, 7))[d]; return l ? H`<h3 class="dh">Going on this day</h3><ul>${l.map(goingRow).join('')}</ul>` : ''; };
// on the page of one day: say that it was a day off, or take that back
function offBox(d) {
  const o = offOf(S.me.id, d), b = n => leaveReady() ? `<button class="b" data-a="leave" data-v="${d}">${n}</button>` : '';
  return !o ? b(d === today() ? T('I am off today') : T('I was off on this day')) : `<div class="row"><span class="tag">${offSay(o)}</span>${o.k === 'own' && !o.week ? b(T('Not a day off')) : ''}</div>${o.k === 'own' ? H`<small>Visitors see it too, in the calendar on your page.</small>` : ''}`;
}
function weekOff() {
  const on = Core.weekNow(S.leave[S.me.id]), name = d => Core.weekday(Core.addDays('2026-12-20', d)); if (!leaveReady()) return '';
  return `<button class="b x wko" data-a="weekbox" aria-expanded="${!!U.wko}">${on.length ? T('Off every week: {0}', on.map(name).join(', ')) : T('Do you have a weekly day off?')}</button>${U.wko ? `<div class="chips sm">${[6, 0, 1, 2, 3, 4, 5].filter(d => !S.settings.offDays.includes(d)).map(d => press(String(d), on.includes(d), 'weekoff', name(d))).join('')}</div>` : ''}`;
}
const NOTE = {praise: ['Praise', ''], note: ['Note', 'q'], warn: ['Warning', 'r']}, notesOf = uid => S.recs.filter(r => r.uid === uid && NOTE[r.kind]);
const paceText = p => T('given {0}, took {1}', N(p.given, 'day'), N(p.took, 'day'));
const whyForm = (t, r) => H`<form class="stack whyf" data-f="why" data-id="${t.id}"><label>Why it is late<input id="wy-t" value="${esc(r?.text || '')}" required maxlength="500" autocomplete="off"></label><label>Days you waited for somebody else<input id="wy-d" type="number" min="0" max="60" value="${r?.days || 0}"></label><div class="row"><button class="b p">Send</button><button type="button" class="b" data-a="why" data-v="">Cancel</button></div></form>`;
const whyOf = (uid, id) => S.recs.find(r => r.kind === 'why' && r.uid === uid && r.ref === id);
const noteCard = (n, mine) => H`<article class="nc ${n.kind}" data-k="n${n.id}"><div class="row sp"><span class="tag ${NOTE[n.kind][1]}">${T(NOTE[n.kind][0])}</span><small>${esc(nameOf(n.by))}, ${Core.day(Core.iso(new Date(n.at)))}</small></div><p class="pre">${esc(n.text)}</p>${n.title ? `<small>${esc(n.title)}</small>` : ''}${n.reply ? `<p class="rep"><b>${esc(nameOf(n.uid))}:</b> ${esc(n.reply)}</p>` : ''}${mine ? `${n.read ? '' : H`<button class="b p" data-a="readnote" data-v="${n.id}">I have read it</button>`}${n.reply ? '' : H`<form class="row nw" data-f="reply" data-id="${n.id}"><input id="rp-${n.id}" placeholder="Write a reply" aria-label="Write a reply" maxlength="600" autocomplete="off" required><button class="b">Send</button></form>`}` : H`<div class="row sp"><small>${n.read ? T('Read') : T('Not read yet')}</small><button class="ib" data-a="dropnote" data-v="${n.id}" aria-label="Delete">${ic('del')}</button></div>`}</article>`;
function monthBox(uid, ym) {
  const me = S.me.id === uid, f = factsOf(uid, ym), l = notesOf(uid), lead = S.can('notes') && !me, c = (n, w, k = '') => `<div class="${n && k ? k : ''}"><dd>${nf(n)}</dd><dt>${T(w)}</dt></div>`;
  return H`<section class="panel priv noprint"><div class="row sp"><div><h2>${me ? T('My month') : T('Month of {0}', esc(first(uid)))}</h2><p class="m">${me ? T('Only you, the super admin and the Media Director can see this part.') : T('Only this member, the super admin and the Media Director can see this part.')}</p></div><b class="mo">${Core.monthName(ym)}</b></div>
<dl class="four">${c(f.inTime, 'Finished on time')}${c(f.late.length, 'Late', 'w')}${c(f.backs.length, 'Sent back', 'w')}${c(f.empty.length, 'Days with no work added', 'w')}</dl>
${f.late.length ? H`<h3>Late work</h3><ul>${f.late.map(p => { const r = whyOf(uid, p.id); return `<li class="log"><span><a href="#project-${p.id}"><b>${esc(ttlOf(p.t))}</b></a><br><small>${paceText(p)}, ${T('{0} late', N(p.late, 'day'))}${r ? `. ${esc(r.text)}${r.days ? ` (${T('waited {0}', N(r.days, 'day'))})` : ''}` : ''}</small>${me && U.why === p.id ? whyForm(p.t, r) : ''}</span>${me && U.why !== p.id ? `<button class="b" data-a="why" data-v="${p.id}">${r ? T('Change') : T('Write the reason')}</button>` : ''}</li>`; }).join('')}</ul>` : ''}
${f.empty.length && f.empty.length < 16 ? `<p class="m">${T('Nothing was added on: {0}', f.empty.map(Core.day).join(', '))}</p>` : ''}
${f.leave.length ? `<p class="m">${T('Days off: {0}', f.leave.map(Core.day).join(', '))}</p>` : ''}
${l.length ? H`<h3>Notes</h3><div class="ncs">${l.slice(0, U.allnotes ? 99 : 4).map(n => noteCard(n, me)).join('')}</div>${l.length > 4 && !U.allnotes ? H`<button class="b" data-a="allnotes">See all notes</button>` : ''}` : ''}
${lead ? H`<form class="stack" data-f="note1" data-id="${uid}"><h3>Write to this member</h3><div class="seg">${Object.entries(NOTE).map(([k, [n]]) => press(k, (U.nk || 'praise') === k, 'nk', T(n))).join('')}</div><label>What you want to say<textarea id="nt-t" rows="2" required maxlength="1000"></textarea></label><label>About which work<select id="nt-w">${opts([['', T('No particular work')], ...S.prods.filter(t => Core.stages(t, S.users).some(s => s.uids.includes(uid))).sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 25).map(t => [t.id, ttlOf(t)])], '')}</select></label><div><button class="b p">Send privately</button></div></form>` : ''}</section>`;
}

// ---------- My Work: only one's own things, in the order they matter
const crewHas = (t, uid) => Core.stages(t, S.users).some(s => s.uids.includes(uid));
const backOf = t => ['final', 'first'].map(k => t.approvals?.[k]).filter(a => a && !a.yes && a.reason).sort((a, b) => b.at.localeCompare(a.at))[0];
const sentBack = uid => S.prods.filter(t => Core.phase(t) === 'running' && backOf(t) && crewHas(t, uid));
// work due tomorrow, today or already late: the reminder that comes by itself
const dueSoon = uid => hand(uid).filter(r => Core.isDate(r.due) && r.due <= Core.addDays(today(), 1));
const dueKey = () => today() + dueSoon(S.me.id).map(r => r.id).join(), dueNew = () => { const l = S.isIn ? dueSoon(S.me.id) : []; return l.length && keep('dm-due') !== dueKey() ? l.length : 0; };
function comingUp(uid) {
  const now = today(), l = S.prods.filter(t => t.shootingDate >= now && Core.phase(t) !== 'published' && (t.plan?.who?.includes(uid) || (!t.plan && crewHas(t, uid)))).map(t => ({date: t.shootingDate, time: t.plan?.time || '', n: ttlOf(t), k: 'Shooting', place: t.plan?.place || '', h: 'project-' + t.id}));
  return [...l, ...S.meetings.filter(m => (m.date || '') >= now).map(m => ({date: m.date, time: m.time || '', n: m.title || T('Meeting'), k: 'Meeting', place: m.place || ''}))].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 6);
}
const todayRow = r => r.stage ? logRow(r) : H`<li class="trow" data-k="l${r.id}"><textarea class="cell grow" rows="1" id="t-${r.id}" data-own="${r.id}|title" aria-label="Name of the work">${esc(r.title)}</textarea><div class="row nw"><select class="ic" data-rowcat="${r.id}" aria-label="Category">${ownOpts(r.cat)}</select><span class="step"><button data-a="ownqty" data-v="${r.id}|-1" aria-label="One less" ${r.qty < 2 ? 'disabled' : ''}>−</button><output>${nf(r.qty)}</output><button data-a="ownqty" data-v="${r.id}|1" aria-label="One more">+</button></span><a class="ib" href="#edit-${r.id}" aria-label="Correct">${ic('edit')}</a><button class="ib" data-a="delwork" data-v="${r.id}" aria-label="Delete">${ic('del')}</button></div></li>`;
// Works in hand, in three places. A member moves only their own entries; a production work is shown, and moved on the board.
function handRow(x) {
  const late = x.stage && Core.isDate(x.due) && x.due < today(), quiet = leaveReady() && Core.silent(x, S.still(x.id), today()), r = late && whyOf(S.me.id, x.id), to = x.state === 'wait' ? 'run' : 'wait';
  const name = esc(x.title || T('No name yet'));
  return H`<li class="hc ${late ? 'lt' : ''}" data-k="i${x.id}${x.k || ''}" ${x.stage ? '' : `data-mine="${x.id}"`}><b>${x.stage ? `<a href="#project-${x.id}">${name}</a>` : name}</b><div class="row sp nw"><small>${x.stage ? `${esc(Core.show(x.col || x.stage))}, ${T('Production')}` : esc(Core.show(x.cat))}</small>${x.stage ? '' : `<span class="row nw end">${fixBtns(x.id)}</span>`}</div>${dueTag(x.due)}${x.stage ? '' : `<div class="row nw"><button class="ck" data-a="ownDone" data-v="${x.id}" title="${T('Finished')}" aria-label="${T('“{0}” is finished', esc(x.title))}" aria-pressed="false"></button><button class="b" data-a="ownmove" data-v="${x.id}|${to}">${to === 'run' ? T('Start') : T('Set to pending')}</button></div>`}${late ? U.why === x.id ? whyForm(x.t, r) : `<button class="b x" data-a="why" data-v="${x.id}">${r ? T('Reason sent. Change it') : T('Write why it is late')}</button>` : ''}${quiet ? H`<p class="still">Is it still going on?<button class="b" data-a="still" data-v="${x.id}">Yes, still going on</button></p>` : ''}</li>`;
}
// An empty place is one thin line, so no blank block stands beside a long list; it stays in sight while a work is dragged.
function handBoard(list, n) {
  const col = (k, name, l, x = '') => `<section data-col="${k}" class="${l.length ? '' : 'none'}"><h3>${name}${x}<b>${nf(k === 'done' ? n : l.length)}</b></h3>${l.length ? `<ul>${l.map(handRow).join('')}</ul>` : ''}</section>`;
  return `<div class="h3s">${col('wait', T('Pending'), list.filter(x => x.state === 'wait'))}${col('run', T('Running'), list.filter(x => x.state !== 'wait'))}${col('done', T('Finished today'), [], `<small>${T('Drag a finished work here')}</small>`)}</div>${list.some(x => x.stage) ? `<p class="m">${T('Production works are moved only by those who run production.')}</p>` : ''}`;
}
const apRow = t => H`<li class="hrow" data-k="a${t.id}"><div><b>${esc(ttlOf(t))}</b><small>${state(t).text}</small></div><a class="b p" href="#project-${t.id}">Review</a></li>`;
const newestFirst = l => [...l].sort((a, b) => (b.readyDate || '').localeCompare(a.readyDate || '') || (b.updatedAt || '').localeCompare(a.updatedAt || ''));
V.approvals = () => { const l = newestFirst(waiting()); return H`${back('work', txt('nav.work'))}<h1>Needs your approval</h1>${l.length ? `<section class="panel"><ul>${l.map(apRow).join('')}</ul></section>` : empty(T('Nothing is waiting for you.'))}`; };
V.work = () => {
  const me = S.me.id, now = today(), ym = now.slice(0, 7), list = hand(me).sort((a, b) => (a.due && a.due < now ? 0 : 1) - (b.due && b.due < now ? 0 : 1)), ap = newestFirst(waiting()), mine = S.rows.filter(r => r.uid === me && r.done), day = mine.filter(r => r.date === now), o = openOf(me), total = S.month(ym).members[me]?.total || 0, prev = S.month(Core.addMonths(ym, -1)).members[me]?.total || 0, backs = sentBack(me), up = comingUp(me), fresh = notesOf(me).filter(n => !n.read);
  const box = (h, body, x = '', c = '') => `<section class="panel ${c}"><div class="row sp"><h2>${h}</h2>${x}</div>${body}</section>`;
  return H`<div class="hi1 row sp"><div><p>${Core.weekday(now)}, ${Core.day(now)}</p><h1>${esc(txt('work.hi'))}, ${esc(first(me))}</h1></div>${repBtn()}</div><div class="mywork"><div class="stack g20">${entry()}${dayCard()}
${box(T('Today'), `<ul>${day.map(todayRow).join('') || H`<li class="m pad">Today’s work is not added yet.</li>`}</ul>`, `<span class="tag">${T('{0} added', N(Core.sum(day), 'work'))}</span>`)}
${list.length ? box(T('In your hands'), handBoard(list, Core.sum(day)), `<small>${nf(list.length)}</small>`) : ''}
${ap.length ? box(T('Needs your approval'), `<ul>${ap.slice(0, 3).map(apRow).join('')}</ul>${ap.length > 3 ? `<a class="b" href="#approvals">${T('See all ({0})', nf(ap.length))}</a>` : ''}`, '', 'need') : ''}
${backs.length ? box(T('Sent back for correction'), `<ul>${backs.map(t => H`<li class="hrow"><div><b>${esc(ttlOf(t))}</b><small>${esc(backOf(t).reason)}</small></div><a class="b" href="#project-${t.id}">Open</a></li>`).join('')}</ul>`) : ''}</div>
<div class="stack g20">${S.board?.text ? box(T('From the admin'), `<p class="pre">${esc(S.board.text)}</p><small>${Core.day(Core.iso(new Date(S.board.at)))}</small>`, '', 'board') : ''}${fresh.length ? box(T('For you only'), fresh.map(n => noteCard(n, 1)).join('')) : ''}
${box(T('This month'), `<div class="cnt"><b>${nf(total)}</b><span>${T('Completed')}</span></div>${three(o)}<p class="m">${T('Last month: {0}', nf(prev))}</p>`, `<a class="b x" href="#${mURL(me)}">${T('My page')}</a>`)}
${heat(mine, ym)}${up.length ? box(T('Coming up'), `<ul class="ahead">${up.map(x => `<li><time><b>${nf(+x.date.slice(8))}</b>${Core.monthName(x.date.slice(0, 7)).split(' ')[0].slice(0, Lang.now === 'en' ? 3 : 99)}</time><span>${x.h ? `<a href="#${x.h}">${esc(x.n)}</a>` : esc(x.n)}<small>${T(x.k)}${x.time ? ', ' + esc(nf(x.time)) : ''}${x.place ? ', ' + esc(x.place) : ''}</small></span></li>`).join('')}</ul>`) : ''}</div></div>`;
};
Object.assign(A, {
  still: v => { run(S.stillOn(v), T('Good. It stays in your calendar for seven more days.')); return 1; },
  leave: v => { const on = !S.leave[S.me.id]?.days?.[v]; run(S.leaveDay(v, on), on ? T('Marked as a day off') : T('No longer a day off'), () => S.leaveDay(v, !on)); return 1; }, weekbox: () => { U.wko = !U.wko; }, weekoff: v => { run(S.leaveWeek(+v), T('Saved')); return 1; },
  ft: v => { U.ft = v; U.play = ''; }, sk: v => { U.sk = v; U.big = U.photo = ''; }, piece: v => { const p = S.shows.find(s => s.id === v); if (kindOf(p) !== 'video') { openPiece(p); return 1; } if (CONFIG.demo) { toast(T('On the real site the video plays here')); return 1; } if (!Core.youtube(p.link)) { open(Core.link(p.link), '_blank', 'noopener'); return 1; } U.play = v; },
  nk: v => { U.nk = v; }, allnotes: () => { U.allnotes = 1; }, why: v => { U.why = v; U.typed = {}; },
  readnote: (v, e) => { if (S.recs.find(n => n.id === v)?.kind === 'praise') cheer(e); run(S.readNote(v), T('Thank you')); return 1; }, dropnote: v => { const {id, ...x} = S.recs.find(n => n.id === v); run(S.dropNote(v), T('Deleted'), () => S.io.create('memberNotes', x, id)); return 1; },
  ownqty: v => { const [id, n] = v.split('|'), t = S.tasks.find(t => t.id === id); run(S.patchWork(id, {quantity: Math.max(1, Math.min(999, Core.qty(t) + +n))}), ''); return 1; }
});
Object.assign(F, {
  async show(id) {
    const k = U.sk || 'video', l = val('s-l'), x = {type: k, title: val('s-t'), link: l}; if (!link1(l)) return;
    if (k === 'video' && !Core.youtube(l)) return toast(T('Give the link of a YouTube video')); if (k === 'design' && !U.big && !l) return toast(T('Choose a picture or give its link'));
    if (k === 'writing') x.text = val('s-x'); if (k === 'design' && U.big) Object.assign(x, {image: U.photo, big: true});
    if (await run(S.addShow(id, x, k === 'design' ? U.big : ''), T('Added to the page'))) { cheer(); U.big = U.photo = ''; go(mURL(id)); }
  },
  async why(id) { const t = S.tasks.find(x => x.id === id), text = val('wy-t'), days = Math.max(0, Math.min(60, +val('wy-d') || 0)); if (await run(S.why(t, text, days), T('Sent. Only the super admin and the Media Director see it.'))) { U.why = ''; U.typed = {}; render(); } },
  async reply(id) { const t = val('rp-' + id); if (!t) return; delete U.typed['rp-' + id]; await run(S.replyNote(id, t), T('Sent')); },
  async note1(uid) { const t = val('nt-t'), w = val('nt-w'); if (!t) return; delete U.typed['nt-t']; $('#nt-t').value = ''; await run(S.addNote(uid, U.nk || 'praise', t, w && S.tasks.find(x => x.id === w)), T('Sent. Nobody else sees it.'), id => S.dropNote(id)); render(); }
});
