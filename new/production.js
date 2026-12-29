// The production sheet, its board and calendar, and the page of one production.
// The sheet decides: a name written here appears on that person's page, and the work counts for them once it is published.
const maySheet = () => S.can('prod');
const VIEWS = [['sheet', 'Sheet', 'sheet'], ['board', 'Board', 'board'], ['cal', 'Calendar', 'cal']];
const TABS = [['', 'All'], ['upcoming', 'Upcoming'], ['running', 'Running'], ['pending', 'Pending'], ['ready', 'Ready'], ['published', 'Published']];
// Somebody who only looks starts, from the own menu, with the works they are on, of all months; one press shows everybody's.
const onlyMine = () => IN && !runs() && U.scope !== 'all', myProd = t => crewHas(t, S.me.id) || !!t.plan?.who?.includes(S.me.id), sheetOf = () => onlyMine() ? S.prods.filter(myProd) : S.prods;
const pYm = () => { const now = today().slice(0, 7), m = U.pm || (onlyMine() ? 'all' : now); return m === 'all' && IN && U.view === 'cal' ? now : m; }, startM = t => String(t.date || t.month || '').slice(0, 7);

// A row touched here stays in sight until another month, day, tab or filter is chosen, also when it no longer fits (a work made ready while "Running" is open).
const kept = t => U.touch?.view === inView() && U.touch.ids.has(t.id);
const touch = id => { const v = inView(); if (U.touch?.view !== v) U.touch = {view: v, ids: new Set()}; U.touch.ids.add(id); U.at = {id, t: Date.now()}; };
// The rows of the chosen month: started or published in it, and (`old`) unfinished ones from before. With a day chosen only the works given on that day, by their starting date.
function sheetRows(withOld = U.carry || !IN) {
  const ym = pYm(), q = (U.typed['p-q'] || '').trim().toLowerCase(), day = IN && U.pday, here = t => ym === 'all' || startM(t) === ym || (t.publishDate || '').slice(0, 7) === ym, old = t => !day && !here(t);
  let l = sheetOf().filter(t => day ? t.date === day : here(t) || (withOld && Core.phase(t) !== 'published' && startM(t) < ym) || kept(t)).map(t => ({t, s: state(t), old: old(t)}));
  if (q) l = l.filter(({t, s}) => kept(t) || (t.title + ' ' + Core.show(catOf(t)) + ' ' + catOf(t) + ' ' + (t.platform || '') + ' ' + s.st.flatMap(x => [...x.uids.map(nameOf), ...x.out]).join(' ')).toLowerCase().includes(q));
  if (!IN) return l;
  if (U.pw) l = l.filter(x => kept(x.t) || x.s.st.some(s => s.uids.includes(U.pw)));
  if (U.pq === 'late') l = l.filter(x => kept(x.t) || x.s.late); if (U.pq === 'tick') l = l.filter(x => kept(x.t) || ['first', 'final'].includes(x.s.step));
  return l;
}
const sortVal = (c, {t, s}) => c.role ? (s.st.find(x => x.col === c.role)?.uids.map(nameOf).join() || '') : {title: ttlOf(t), cat: Core.show(catOf(t)), platform: t.platform, date: t.date, ready: t.readyDate, publish: t.publishDate, shoot: t.shootingDate, due: t.dueDate, days: +Core.workDays(t, today()) || 0, coord: +!!t.coordApproved, final: +!!t.finalApproved, archiving: t.archiving, rating: +t.rating || 0, status: s.on}[c.k] ?? t.extra?.[c.x] ?? '';
const sorted = l => { const c = U.sort && Core.sheetCols(S.settings).find(c => c.k === U.sort.k), way = U.sort?.down ? -1 : 1; return c ? [...l].sort((a, b) => { const x = sortVal(c, a), y = sortVal(c, b); return x === '' ? 1 : y === '' ? -1 : way * (typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'bn')); }) : [...l].sort((a, b) => (a.t.date || '9').localeCompare(b.t.date || '9') || (a.t.createdAt || '').localeCompare(b.t.createdAt || '')).sort((a, b) => onlyMine() ? (b.t.date || '9').localeCompare(a.t.date || '9') : 0); };

// ---------- one cell. `ed` is true only for people who may change the sheet.
// In the sheet the same things take less room: a short month, the mark of the site, small photos with the names after them.
const MON = ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে'];
const dayS = d => !Core.isDate(d) ? '' : `<span title="${Core.day(d)} ${nf(d.slice(0, 4))}">${Lang.now === 'en' ? Core.day(d) : `${nf(+d.slice(8))} ${MON[+d.slice(5, 7) - 1]}`}</span>`;
const SITES = {FB: 'facebook', YT: 'youtube', LinkedIn: 'linkedin'};
function platS(l) {
  const by = new Map(); for (const p of l) { const m = p.match(/^(.+?) \((FB|YT|LinkedIn)\)$/), n = m ? m[1] : p; by.set(n, [...(by.get(n) || []), ...(m ? [m[2]] : [])]); }
  return [...by].map(([n, k]) => `<span class="pls" title="${esc((k.length ? k.map(x => `${n} (${x})`) : [n]).map(Core.show).join(', '))}">${k.map(x => { const b = brandOf(SITES[x]); return `<svg class="br" viewBox="0 0 24 24" role="img" aria-label="${b[1]}"><path d="${b[3]}"/></svg><i class="po">${x} </i>`; }).join('')}<span>${esc(Core.show(n))}</span></span>`).join('');
}
const crewS = x => `<span class="crewS">${x.uids.length ? `<span class="avs">${x.uids.map(u => av(u)).join('')}</span>` : ''}<span>${[...x.uids.map(first), ...x.out.map(Core.show)].map(esc).join(', ')}</span></span>`;
const FIELD = {date: 'date', ready: 'readyDate', publish: 'publishDate', shoot: 'shootingDate', due: 'dueDate'};
function cellOf(t, c, ed, s) {
  const id = t.id, val = c.type === 'date' ? (c.x ? t.extra?.[c.x] : t[FIELD[c.k]]) || '' : '', lab = esc(c.name || T(c.fixed)), at = `data-cell="${id}|${esc(c.k)}" aria-label="${lab}"`;
  const pop = (body, none) => ed ? `<button class="pk ${none ? 'no' : ''}" data-a="pop" data-v="${id}|${esc(c.k)}" aria-haspopup="listbox" aria-label="${lab}">${body}${ic('down')}</button>` : body;
  switch (c.type) {
    case 'title': return ed ? H`<span class="ttl"><textarea class="cell grow" rows="1" id="c-${id}" ${at} placeholder="Write the name">${esc(Core.cleanTitle(t.title))}</textarea><a class="ib" href="#project-${id}" aria-label="Open">${ic('next')}</a></span>` : `<a class="ttl" href="#project-${id}">${esc(ttlOf(t))}</a>`;
    case 'cat': return pop(esc(Core.show(catOf(t))), !catOf(t));
    case 'platform': { const l = platList(t.platform); return pop(c.slim ? platS(l) : l.map(p => `<span class="pl">${esc(Core.show(p))}</span>`).join(''), !l.length); }
    case 'people': {
      const x = s.st.find(y => y.col === c.role), l = x ? [...x.uids.map(u => `<span class="pn">${av(u)}${esc(first(u))}</span>`), ...x.out.map(o => `<span class="pn">${esc(Core.show(o))}</span>`)] : [];
      const body = c.slim && l.length ? crewS(x) : l.join('');
      return ed ? pop(body, !l.length) + (l.length ? `<button class="ib add" data-a="pop" data-v="${id}|${esc(c.k)}" aria-label="${T('Add another person: {0}', lab)}">${ic('plus')}</button>` : '') : body;
    }
    case 'date': { const show = c.slim ? dayS(val) : Core.day(val); return ed ? `<button class="dc ${val ? '' : 'no'}" data-a="dpop" data-v="${id}|${esc(c.k)}" aria-haspopup="dialog" aria-label="${lab}${val ? ': ' + Core.day(val) : ''}"><span>${val ? show : c.k === 'due' && s.on === 'running' && s.st.length ? `<em class="lt">${T('No due date')}</em>` : ''}</span>${val ? '' : ic('down')}</button>` : show; }
    case 'days': { const n = Core.workDays(t, today()); const p = IN && Core.pace(t, today()); return n === '' ? '' : `<span class="${s.on === 'running' ? 'm' : ''}">${N(n, 'day')}</span>${p ? ` <small class="${p.late ? 'lt' : ''}">${T('of {0}', nf(p.given))}</small>` : ''}`; }
    case 'tick': { const step = c.k === 'coord' ? 'first' : 'final', on = !!t[c.k === 'coord' ? 'coordApproved' : 'finalApproved'], may = S.isIn && canApprove(step) && s.on !== 'published'; return `<button class="ck sq ${on ? 'd' : ''}" ${may ? '' : 'disabled'} data-a="tick" data-v="${id}|${step}" aria-pressed="${on}" aria-label="${lab}"></button>`; }
    case 'archiving': return ed ? `<select class="cell" ${at}>${opts([['Pending', T('Pending')], ['Done', T('Done')]], t.archiving || 'Pending')}</select>` : T(t.archiving === 'Done' ? 'Done' : 'Pending');
    case 'rating': return `<span class="stars">${[1, 2, 3, 4, 5].map(n => `<button ${ed ? '' : 'disabled'} data-a="rate" data-v="${id}|${n}" aria-pressed="${(+t.rating || 0) >= n}" aria-label="${nf(n)}">★</button>`).join('')}</span>`;
    case 'status': return ed && ['running', 'pending', 'upcoming'].includes(s.on) ? `<select class="cell st-${s.on}" ${at}>${opts([['Ongoing', T(s.on === 'upcoming' ? 'Upcoming' : 'Running')], ['Pending', T('Pending')]], t.status === 'Pending' ? 'Pending' : 'Ongoing')}</select>` : stTag(s);
    case 'check': return `<button class="ck sq ${t.extra?.[c.x] ? 'd' : ''}" ${ed ? '' : 'disabled'} data-a="xcheck" data-v="${id}|${c.x}" aria-pressed="${!!t.extra?.[c.x]}" aria-label="${lab}"></button>`;
    case 'link': { const u = t.extra?.[c.x] || ''; return `<span class="ttl">${ed ? `<input class="cell" type="url" id="c-${id}-${c.x}" value="${esc(u)}" ${at} placeholder="https://">` : ''}${Core.link(u) ? H`<a class="ib" href="${esc(u)}" target="_blank" rel="noopener" aria-label="Open the link">${ic('link')}</a>` : ''}</span>`; }
    default: { const v = t.extra?.[c.x] ?? ''; return ed ? `<input class="cell" ${c.type === 'number' ? 'type="number"' : ''} id="c-${id}-${c.x}" value="${esc(v)}" ${at}>` : esc(c.type === 'number' ? nf(v) : v); }
  }
}
const head = c => esc(c.name || T(c.fixed));

function sheet(all) {
  const ed = maySheet(), cols = Core.sheetCols(S.settings).filter(c => c.on || U.allcols), day = U.pday, split = !day && !U.sort && pYm() !== 'all', l0 = sorted(all), l = split ? [...l0.filter(x => !x.old), ...l0.filter(x => x.old)] : l0, max = U.more ? l.length : 120, now = split ? l.filter(x => !x.old).length : l.length;
  // unfinished works of the months before stand under the month's own, behind one line that opens and closes them
  const past = split && !U.pt ? sheetRows(true).filter(x => x.old).length : split ? l.length - now : 0;
  const pastLine = past ? H`<button data-a="carry" aria-expanded="${!!U.carry}">${ic('down')}<b>${T('Unfinished from past months')}</b><i>${nf(past)}</i></button>` : '';
  const none = now ? '' : `<p class="none">${day ? T('{0}: no work was given on this day', Core.day(day)) : T('No work here.')}</p>`;
  if (innerWidth <= 760 && !U.table) {
    const main = ['cat', 'status', 'title'], rest = cols.filter(c => !main.includes(c.k)), by = k => cols.find(c => c.k === k);
    const card = ({t, s}) => H`<article class="mc st-${s.on} ${s.late ? 'late' : ''}" data-k="r${t.id}"><div class="mct">${cellOf(t, by('title') || {k: 'title', type: 'title'}, ed, s)}</div><div class="row sp">${by('cat') ? `<div>${cellOf(t, by('cat'), ed, s)}</div>` : ''}${stTag(s)}</div>${H`<details data-d="m${t.id}" ${U.od?.has('m' + t.id) ? 'open' : ''}><summary>People, dates and the rest</summary><dl>${rest.map(c => [c, cellOf(t, c, ed, s)]).filter(x => ed || (x[1] && !['tick', 'rating'].includes(x[0].type))).map(([c, h]) => `<div><dt>${head(c)}</dt><dd>${h}</dd></div>`).join('')}</dl></details>`}</article>`;
    return `${none}<div class="mcards">${l.slice(0, Math.min(now, max)).map(card).join('')}${pastLine ? `<div class="gline">${pastLine}</div>` : ''}${l.slice(now, max).map(card).join('')}</div>${l.length > max ? moreRows(l.length - max) : ''}${ed ? H`<div class="row"><button class="b p" data-a="newrow">${ic('plus')}New row</button></div>` : ''}`;
  }
  const wide = cols.length + 1 + !!ed, line = (cls, h) => `<tr class="${cls}"><td colspan="${wide}"><div>${h}</div></td></tr>`;
  const row = ({t, s}, i) => `<tr data-k="r${t.id}" class="st-${s.on} ${s.late ? 'late' : ''}"><td class="sl">${nf(i + 1)}</td>${cols.map(c => `<td class="c-${c.type} k-${c.k.replace(/[^a-z]/gi, '')}">${cellOf(t, {...c, slim: 1}, ed, s)}</td>`).join('')}${ed ? `<td><button class="ib" data-a="rowmenu" data-v="${t.id}" aria-label="${T('More for “{0}”', esc(ttlOf(t)))}">${ic('more')}</button></td>` : ''}</tr>`;
  return H`<div class="scroll master" data-keep="sheet"><table><thead><tr><th class="sl">SL</th>${cols.map(c => `<th class="c-${c.type}" aria-sort="${U.sort?.k === c.k ? (U.sort.down ? 'descending' : 'ascending') : 'none'}"><button data-a="sort" data-v="${esc(c.k)}"><span>${head(c).replace('/', '/<wbr>')}</span>${U.sort?.k === c.k ? `<i class="${U.sort.down ? 'dn' : ''}">${ic('up')}</i>` : ''}</button></th>`).join('')}${ed ? '<th></th>' : ''}</tr></thead><tbody>${l.slice(0, Math.min(now, max)).map(row).join('')}${none ? line('gn', none) : ''}${ed && now <= max ? line('gadd', H`<button data-a="newrow">${ic('plus')}New row</button>`) : ''}${pastLine ? line('gline', pastLine) : ''}${l.slice(now, max).map((x, i) => row(x, now + i)).join('')}${l.length > max ? line('gadd', moreRows(l.length - max)) : ''}</tbody></table></div>`;
}
const moreRows = n => `<button class="b" data-a="moreall">${T('Show the other {0}', nf(n))}</button>`;

// ---------- many rows from Excel or Google Sheets. The first line may hold the headings; without it the sheet's own order is used.
function readPaste(text) {
  const rows = String(text || '').replace(/\r/g, '').split('\n').filter(r => r.trim()).map(r => r.split('\t').map(x => x.trim().replace(/^"|"$/g, ''))); if (!rows.length) return [];
  const cols = Core.sheetCols(S.settings).filter(c => !['days', 'status', 'rating', 'archiving'].includes(c.type)), low = s => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''), names = c => [c.name, c.fixed, Lang.bn(c.fixed || ''), c.role, Core.nameIn('en', c.role), Core.nameIn('bn', c.role)].filter(Boolean).map(low);
  const heads = rows[0].map(h => cols.find(c => names(c).includes(low(h)))), titled = heads.filter(Boolean).length > 1 || (rows[0].length === 1 && heads[0]);
  const map = titled ? heads : rows[0].length === 1 ? [cols.find(c => c.k === 'title')] : Core.sheetCols(S.settings).filter(c => c.on).map(c => cols.includes(c) || cols.some(x => x.k === c.k) ? c : null), who = n => S.users.find(u => low(u.name) === low(n) || (u.nameBn && low(u.nameBn) === low(n)) || u.aliases?.some(a => low(a) === low(n)))?.id;
  // a serial number in front moves everything by one
  const body = titled ? rows.slice(1) : rows, shift = !titled && body[0].length > 1 && /^\d{1,3}$/.test(Core.en(body[0][0])) ? 1 : 0;
  return body.map(r => {
    const o = {roles: {}, extra: {}};
    map.forEach((c, i) => { const v = r[i + shift]; if (!c || !v) return; if (c.type === 'people') { const l = v.split(/[,،+&\/]/).map(x => x.trim()).filter(Boolean); o.roles[c.role] = {uids: l.map(who).filter(Boolean), out: l.filter(x => !who(x))}; } else if (c.x) o.extra[c.x] = c.type === 'date' ? Core.readDate(v) : v; else if (c.type === 'date') o[c.k] = Core.readDate(v); else if (c.type === 'cat') o.cat = cats().find(x => [x, Core.nameIn('en', x), Core.nameIn('bn', x)].some(n => low(n) === low(v))) || Core.category(v, cats()); else if (c.type !== 'tick') o[c.k] = v; });
    return o;
  }).filter(o => o.title);
}
const pasteBox = () => { const l = readPaste(U.typed['p-x']); return H`<form class="panel stack" data-f="paste"><label>Copy the rows in Excel or Google Sheets and paste them here<textarea id="p-x" rows="4" autocomplete="off"></textarea></label><p class="m" id="p-n">${pasteNote(l)}</p><div class="row"><button class="b p">Add to the sheet</button><button type="button" class="b" data-a="paste">Close</button></div></form>`; };
const pasteNote = l => l.length ? T('{0} found. First: {1}', N(l.length, 'row'), esc(l[0].title)) : T('If the first line has the headings, the columns are matched by name.');

// ---------- the list under a cell: people, category, platform
function openPop(b) {
  const [id, k] = b.dataset.v.split(/\|(.*)/s), t = S.tasks.find(x => x.id === id), role = k.startsWith('r:') ? k.slice(2) : '', st = role && Core.stages(t, S.users).find(s => s.col === role); if (!t) return;
  const busy = u => S.rows.filter(r => r.uid === u && r.stage && !r.done && r.state !== 'ready').length, on = role ? [...(st?.uids || []), ...(st?.out || [])] : k === 'cat' ? [catOf(t)] : platList(t.platform);
  const items = role ? [...S.people.map(u => ({v: u.id, n: nm(u), h: av(u.id), s: busy(u.id) ? T('{0} in hand', nf(busy(u.id))) : T('Free')})), ...['OutSourcing', 'Others', ...(st?.out || [])].filter((x, i, a) => a.indexOf(x) === i).map(o => ({v: o, n: Core.show(o)}))] : (k === 'cat' ? [...new Set([...cats(), ...on.filter(Boolean)])] : [...new Set([...S.settings.platforms, ...on])]).map(v => ({v, n: Core.show(v)}));
  showList(b, {title: role ? Core.show(role) : T(k === 'cat' ? 'Category' : 'Platform'), items, on, multi: k !== 'cat', shut: () => { const n = S.tasks.find(x => x.id === id); if (role && n && !n.dueDate && Core.phase(n) === 'running' && Core.stages(n, S.users).length) toast(T('Give a due date too, then lateness shows by itself.'), () => { const el = $(`[data-a="dpop"][data-v="${id}|due"]`); el?.scrollIntoView({block: 'nearest', inline: 'center'}); if (el) datePop(el); }, T('Set the date')); }, pick: l => { const people = l.filter(v => S.user(v)); touch(id); return run(S.setCell(id, k, role ? {uids: people, out: l.filter(v => !people.includes(v))} : k === 'cat' ? l[0] || '' : l), '', x => x()); }});
}
let list;
function showList(b, o) {
  closeList(); const p = document.createElement('div'); p.id = 'pop'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', o.title); list = {...o, p, b: b.dataset.v};
  p.innerHTML = H`<div class="row sp nw"><b>${esc(o.title)}</b><button class="ib" data-close aria-label="Close">${ic('x')}</button></div>${o.items.length > 7 ? H`<input type="search" placeholder="Search" aria-label="Search" autocomplete="off">` : ''}<ul role="listbox" aria-multiselectable="${!!o.multi}"></ul>${o.multi ? H`<button class="b p" data-close>Done</button>` : ''}`;
  const draw = () => { const q = (p.querySelector('input')?.value || '').toLowerCase(); p.querySelector('ul').innerHTML = o.items.filter(i => (i.n + i.v).toLowerCase().includes(q)).map(i => `<li><button role="option" aria-selected="${o.on.includes(i.v)}" data-pick="${esc(i.v)}">${i.h || ''}<span>${esc(i.n)}${i.s ? `<small>${esc(i.s)}</small>` : ''}</span><i></i></button></li>`).join(''); };
  document.body.append(p); draw(); const r = b.getBoundingClientRect(); if (innerWidth > 680) { p.style.left = Math.max(8, Math.min(innerWidth - p.offsetWidth - 12, r.left)) + 'px'; p.style.top = (r.bottom + p.offsetHeight + 8 > innerHeight ? Math.max(8, r.top - p.offsetHeight - 6) : r.bottom + 6) + 'px'; }
  p.addEventListener('input', draw); (p.querySelector('input') && matchMedia('(pointer:fine)').matches ? p.querySelector('input') : p.querySelector('[data-pick]'))?.focus();
  p.addEventListener('click', e => { e.stopPropagation(); const c = e.target.closest('[data-close]'); if (c) { closeList(1); return c.matches('.p') ? fillOn() : U.fill = null; } const x = e.target.closest('[data-pick]'); if (!x) return; const v = x.dataset.pick; Sound.play('tap'); if (o.act) { closeList(1); return o.act(v); } o.on = o.multi ? toggle(o.on, v) : o.on.includes(v) ? [] : [v]; o.pick(o.on); if (o.multi) { draw(); p.querySelector(`[data-pick="${CSS.escape(v)}"]`)?.focus(); } else { closeList(1); fillOn(); } });
}
function closeList(focus) { if (!list) return; const {p, b, shut} = list; list = null; p.remove(); shut?.(); if (focus) document.querySelector(`[data-a="pop"][data-v="${CSS.escape(b)}"],[data-a="dpop"][data-v="${CSS.escape(b)}"],[data-a="rowmenu"][data-v="${CSS.escape(b)}"],[data-a="${CSS.escape(b)}"]`)?.focus({preventScroll: true}); }

// A new row is filled one cell after another: the name, Enter, category, platform, the first person. Esc or a press elsewhere ends it.
function fillOn() {
  const f = U.fill; if (!f || !f.left.length) return U.fill = null; const k = f.left.shift(), b = $(`[data-a="pop"][data-v="${CSS.escape(f.id + '|' + k)}"]`); if (!b) return U.fill = null;
  if (!b.classList.contains('no')) return fillOn(); b.scrollIntoView({block: 'nearest', inline: 'nearest'}); openPop(b);
}

// ---------- a small calendar under a button. `o`: on (chosen day), month, max, count (works of a day), clear, pick
function calPop(b, o) {
  closeList(); let ym = o.month; const p = document.createElement('div'); p.id = 'pop'; p.className = 'dpk'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', o.title); list = {p, b: b.dataset.v || b.dataset.a};
  const draw = () => {
    const n = o.count?.(ym) || {};
    p.innerHTML = H`<div class="row sp nw"><button class="ib" data-m="-1" aria-label="Month before">${ic('back')}</button><b>${Core.monthName(ym)}</b><button class="ib" data-m="1" aria-label="Next month" ${ym >= (o.max || Core.addMonths(today(), 6)).slice(0, 7) ? 'disabled' : ''}>${ic('next')}</button></div><div class="dg"><div class="dn">${weekHead()}</div>${'<i></i>'.repeat((Core.at(ym + '-01').getDay() + 1) % 7)}${Array.from({length: daysIn(ym)}, (_, i) => { const d = `${ym}-${String(i + 1).padStart(2, '0')}`; return `<button data-day="${d}" ${o.max && d > o.max ? 'disabled' : ''} class="${d === today() ? 't' : ''} ${d === o.on ? 'on' : ''}" aria-label="${Core.day(d)}${n[d] ? ', ' + N(n[d], 'work') : ''}">${nf(i + 1)}${o.count ? `<small>${n[d] ? nf(n[d]) : ''}</small>` : ''}</button>`; }).join('')}</div>${o.count ? H`<small>The small number is how many works were given that day.</small>` : ''}<div class="row sp nw"><button class="b" data-day="${today()}">Today</button>${o.clear && o.on ? H`<button class="b" data-day="">Clear the date</button>` : ''}</div>`;
  };
  document.body.append(p); draw(); if (innerWidth > 680) { const r = b.getBoundingClientRect(); p.style.left = Math.max(8, Math.min(innerWidth - p.offsetWidth - 12, r.left)) + 'px'; p.style.top = (r.bottom + p.offsetHeight + 8 > innerHeight ? Math.max(8, r.top - p.offsetHeight - 6) : r.bottom + 6) + 'px'; }
  const at = d => p.querySelector(`.dg [data-day="${d}"]`); (at(o.on) || at(today()) || p.querySelector('.dg [data-day]'))?.focus({preventScroll: true});
  p.addEventListener('keydown', e => { const n = {ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7}[e.key], d = document.activeElement?.dataset.day; if (!n || !d) return; e.preventDefault(); const to = Core.addDays(d, n); if (o.max && to > o.max) return; if (to.slice(0, 7) !== ym) { ym = to.slice(0, 7); draw(); } at(to)?.focus(); });
  p.addEventListener('click', e => { e.stopPropagation(); const m = e.target.closest('[data-m]'), d = e.target.closest('[data-day]'); if (m && !m.disabled) { ym = Core.addMonths(ym, +m.dataset.m); draw(); p.querySelector(`[data-m="${m.dataset.m}"]`)?.focus(); } if (d && !d.disabled) { Sound.play('tap'); closeList(1); o.pick(d.dataset.day); } });
}
// the date of one cell
function datePop(b) {
  const [id, k] = b.dataset.v.split(/\|(.*)/s), t = S.tasks.find(x => x.id === id); if (!t) return; const v = (k.startsWith('x:') ? t.extra?.[k.slice(2)] : t[FIELD[k]]) || '', on = Core.isDate(v) ? v : '';
  calPop(b, {title: b.getAttribute('aria-label'), on, month: (on || (t.date > today() ? t.date : today())).slice(0, 7), max: k === 'publish' ? today() : '', clear: k !== 'date', pick: d => { if (d !== v) { touch(id); setField(id, k, d); } }});
}
// "Choose a day" and "Today": the sheet shows only the works given on that day, and nothing else
function dayPick(b) {
  calPop(b, {title: T('Choose a day'), on: U.pday, month: U.pday ? U.pday.slice(0, 7) : pYm() === 'all' ? today().slice(0, 7) : pYm(), pick: toDay, count: ym => { const n = {}; sheetOf().forEach(t => { if (t.date?.startsWith(ym)) n[t.date] = (n[t.date] || 0) + 1; }); return n; }});
}
function toDay(d) { goMonth(d.slice(0, 7)); U.pday = d; U.pt = U.pq = U.pw = ''; U.sort = null; delete U.typed['p-q']; if (U.view === 'cal') U.view = 'sheet'; render(); const box = $('.master'); if (box) box.scrollTop = 0; }
// brings a row into the middle of the sheet
function bringRow(e) { const box = e?.closest('.master'); if (!box) return e?.scrollIntoView({block: 'center', inline: 'nearest'}); box.scrollTop = e.offsetTop - (box.clientHeight - e.offsetHeight) / 2; box.scrollLeft = 0; }

// a value typed or chosen in a cell
async function cell(el) {
  const [id, k] = el.dataset.cell.split(/\|(.*)/s), t = S.tasks.find(x => x.id === id), v = el.value.trim(); delete U.typed[el.id];
  if (k === 'title' && v === Core.cleanTitle(t.title)) return;
  if (el.type === 'url' && v && !Core.link(v)) { toast(T('The link must begin with https://')); return render(); }
  touch(id); return setField(id, k, v);
}
async function setField(id, k, v) {
  if (k === 'publish') return publish(id, v);
  const gone = k === 'date' && v && (U.pday ? v !== U.pday : false), n = gone ? T('Moved to {0}', Core.day(v)) : k === 'ready' && v ? T('Ready. Now it waits for the first approval.') : k === 'ready' ? T('Running again') : '';
  if (!await run(S.setCell(id, k, v), n || T('Saved'), x => x())) render();
}
// Publishing needs the Final tick, and says when something on the checklist is left.
function publish(id, v, sure) {
  const t = S.tasks.find(x => x.id === id), left = S.settings.pubChecks.filter(c => !t.checks?.[Core.key(c)]);
  if (v && !canPublish(t)) { toast(S.can('publish') ? T('It can be published after the final approval') : T('You do not have permission for this')); return render(); }
  if (v && left.length && !sure) { render(); return toast(T('Not checked yet: {0}', left.map(checkN).join(', ')), () => publish(id, v, 1), T('Publish anyway')); }
  if (v) cheer(); return run(S.setCell(id, 'publish', v), v ? T('Alhamdulillah, it is published') : T('Publishing taken back'), x => x());
}
function tick(id, step, e) {
  const t = S.tasks.find(x => x.id === id), k = step === 'first' ? 'coordApproved' : 'finalApproved', on = !t[k];
  if (step === 'final' && on && !(t.readyDate && t.coordApproved)) return toast(t.readyDate ? T('The first approval comes before this') : T('Give the ready date first'));
  if (on) cheer(e); run(S.tick(id, step, on), on ? (step === 'first' ? T('First approval given') : T('Final approval given. It can be published now.')) : T('Approval taken back'), x => x());
}

// ---------- board: one column for each stage, cards can be dragged or moved with the arrow
const END = [['ok', 'Waiting for approval'], ['ready', 'Ready to publish'], ['published', 'Published']];
const place = s => s.step === 'work' ? s.c?.col || 'ok' : ['first', 'final'].includes(s.step) ? 'ok' : s.step;
function columns(list) {
  const used = new Set(list.flatMap(({s}) => s.st.map(x => x.col))), order = [...new Set([...Core.FLOW, ...used])].filter(c => used.has(c));
  return [...(list.some(x => x.s.step === 'empty') ? [['empty', T('Nobody assigned yet')]] : []), ...order.map(c => [c, Core.show(c)]), ...END.map(([k, n]) => [k, T(n)])];
}
const nextPlace = (t, s) => s.step === 'work' ? s.st.slice(s.i + 1).find(x => !x.done)?.col || 'ok' : {first: 'ready', final: 'ready', ready: 'published'}[s.step];
function mayMove(t, to) {
  const s = state(t); if (!S.isIn || to === 'empty' || place(s) === to) return false;
  if (to === 'published') return s.step === 'ready' && canPublish(t);
  if (to === 'ready') return s.step === 'published' ? S.can('publish') : ['first', 'final'].includes(s.step) && canApprove('final') && (s.step === 'final' || canApprove('first'));
  return maySheet() && (s.step !== 'published' || S.can('publish')) && (!t.coordApproved || S.can('approve'));
}
function board(list) {
  return `<div class="kb" data-board data-keep="board">${columns(list).map(([k, n]) => { const c = list.filter(x => place(x.s) === k); return `<section data-col="${esc(k)}" class="${END.some(e => e[0] === k) ? 'end' : ''}"><h3>${esc(n)}<b>${nf(c.length)}</b></h3>${c.map(({t, s}) => { const nx = nextPlace(t, s), ttl = ttlOf(t), who = s.c ? s.c.uids : [...new Set(s.st.flatMap(x => x.uids))]; return `<article class="card" data-card="${t.id}" data-k="c${t.id}" tabindex="-1"><div>${catTag(catOf(t))}<h4><a href="#project-${t.id}" draggable="false">${esc(ttl)}</a></h4><div class="row sp nw"><span class="row nw g6"><span class="avs">${who.slice(0, 3).map(u => av(u)).join('')}</span>${s.late || s.on === 'pending' ? stTag(s) : s.on === 'running' ? dueTag(t.dueDate) : ''}</span>${nx && mayMove(t, nx) ? H`<button class="ib nx" data-a="adv" data-v="${t.id}" aria-label="Move to the next stage" title="Move to the next stage">${ic('next')}</button>` : ''}</div></div></article>`; }).join('')}</section>`; }).join('')}</div>`;
}
async function moveCard(id, to, e) {
  const t = S.tasks.find(x => x.id === id), s = state(t); if (place(s) === to) return;
  if (!END.some(x => x[0] === to) && !s.st.some(x => x.col === to)) { toast(T('This work has no such stage')); return render(); }
  if (!mayMove(t, to)) { toast(['ready', 'published'].includes(to) && s.step === 'work' ? T('First finish it and get the approvals') : T('You do not have permission for this')); return render(); }
  if (to === 'published') return publish(id, today());
  const r = await run(S.moveTo(id, to), to === 'ready' ? T('Ready to publish') : to === 'ok' ? T('Sent for approval') : T('Now: {0}', Core.show(to)), x => x?.()); if (r) to === 'ready' ? cheer(e) : Sound.play('drop'); else render();
}
// Dragging works with a mouse at once and with a finger after a short press, so the page still scrolls.
let drag;
// own works on My Work use the same dragging: `data-mine` instead of `data-card`
function moveOwn(id, to, e) {
  const t = S.tasks.find(t => t.id === id); if (!t || t.isPipeline || t.uid !== S.me?.id || ownPlace(t) === to) return;
  if (to === 'done') return A.ownDone(id, e);
  const was = S.wasWork(t); Sound.play('drop'); run(S.putWork(id, to), to === 'run' ? T('Now in “Running”') : T('Now in “Pending”'), () => S.io.update('tasks', id, was));
}
const ownPlace = t => t.status === 'Completed' ? 'done' : t.status === 'Pending' ? 'wait' : 'run';
function dragStart(x, y) {
  const c = drag.card, r = c.getBoundingClientRect(), g = c.cloneNode(true); drag.on = true; drag.dx = x - r.left; drag.dy = y - r.top;
  g.className = c.className + ' ghost'; g.style.width = r.width + 'px'; g.removeAttribute('data-k'); g.querySelectorAll('[style]').forEach(n => n.style.viewTransitionName = 'none'); document.body.append(g); drag.g = g; c.classList.add('lift'); document.body.classList.add('dragging'); Sound.play('tap');
  const t = S.tasks.find(t => t.id === (c.dataset.card || c.dataset.mine)); document.querySelectorAll('[data-col]').forEach(n => n.classList.toggle('can', c.dataset.mine ? n.dataset.col !== ownPlace(t) : mayMove(t, n.dataset.col) && (END.some(e => e[0] === n.dataset.col) || Core.stages(t, S.users).some(s => s.col === n.dataset.col)))); dragMove(x, y);
}
function dragMove(x, y) {
  drag.g.style.transform = `translate(${x - drag.dx}px,${y - drag.dy}px) rotate(${Math.max(-5, Math.min(5, (x - drag.x) / 40))}deg)`;
  const col = document.elementFromPoint(x, y)?.closest('[data-col]'); if (col !== drag.col) { drag.col?.classList.remove('over'); col?.classList.add('over'); drag.col = col; }
  const kb = $('[data-board]'), r = kb?.getBoundingClientRect(); if (r) kb.scrollLeft += x > r.right - 60 ? 14 : x < r.left + 60 ? -14 : 0;
  drag.at = [x, y]; if (drag.card.dataset.mine && !drag.roll) drag.roll = setInterval(rollOn, 16);
}
// Held near the top or bottom edge, the page keeps rolling, so a place out of sight can be reached.
function rollOn() {
  const [x, y] = drag.at, by = y > innerHeight - 90 ? 11 : y < 74 ? -11 : 0, was = scrollY; if (!by) return;
  scrollBy({top: by, behavior: 'instant'}); if (scrollY !== was) dragMove(x, y);
}
function dragEnd(drop, e) {
  if (!drag) return; clearTimeout(drag.t); clearInterval(drag.roll); const {on, g, card, col} = drag; drag = null; if (!on) return;
  document.body.classList.remove('dragging'); document.querySelectorAll('.can,.over').forEach(n => n.classList.remove('can', 'over')); card.classList.remove('lift'); g.remove();
  const eat = x => { x.preventDefault(); x.stopPropagation(); }; addEventListener('click', eat, true); setTimeout(() => removeEventListener('click', eat, true), 60);
  if (drop && col && card.dataset.mine) moveOwn(card.dataset.mine, col.dataset.col, e);
  else if (drop && col) moveCard(card.dataset.card, col.dataset.col, e);
}
document.addEventListener('pointerdown', e => { const card = e.target.closest('[data-card],[data-mine]'); if (!card || !(card.dataset.mine || maySheet()) || e.button || e.target.closest('button,.ib')) return; drag = {card, x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse'}; if (drag.touch) drag.t = setTimeout(() => { if (drag && !drag.on) { navigator.vibrate?.(15); dragStart(drag.x, drag.y); } }, 260); });
document.addEventListener('pointermove', e => { if (!drag) return; if (drag.on) return dragMove(e.clientX, e.clientY); const far = Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 7; if (far && drag.touch) dragEnd(); else if (far) dragStart(e.clientX, e.clientY); });
document.addEventListener('pointerup', e => dragEnd(1, e)); document.addEventListener('pointercancel', () => dragEnd());
document.addEventListener('touchmove', e => { if (drag?.on) e.preventDefault(); }, {passive: false}); document.addEventListener('contextmenu', e => { if (drag) e.preventDefault(); }); document.addEventListener('dragstart', e => { if (e.target.closest?.('[data-card],[data-mine]')) e.preventDefault(); });

// ---------- calendar: what is shot, due and published on which day
function calendar() {
  const ym = pYm() === 'all' ? today().slice(0, 7) : pYm(), n = daysIn(ym), lead = (Core.at(ym + '-01').getDay() + 1) % 7, on = {}, q = (U.typed['p-q'] || '').trim().toLowerCase();
  const put = (d, k, t) => { if (d?.startsWith(ym)) (on[d] ||= []).push([k, t]); };
  for (const t of sheetOf()) { if (q && !(t.title + (t.memberName || '')).toLowerCase().includes(q) || U.pw && !Core.stages(t, S.folk).some(s => s.uids.includes(U.pw)) || !IN && quietC(catOf(t))) continue; put(t.shootingDate, 'shoot', t); if (t.publishDate) put(t.publishDate, 'pub', t); else if (IN) put(t.dueDate, 'due', t); }
  const W = {shoot: 'Shooting', ...(IN ? {due: 'Due'} : {}), pub: 'Published'};
  return H`<div class="row key">${Object.entries(W).map(([k, w]) => `<span class="ev ${k}">${T(w)}</span>`).join('')}</div><div class="cal2"><div class="dn">${weekHead()}</div><div class="cg">${'<div class="o"></div>'.repeat(lead)}${Array.from({length: n}, (_, i) => { const d = `${ym}-${String(i + 1).padStart(2, '0')}`, l = on[d] || []; return `<div class="${d === today() ? 't' : ''} ${l.length ? '' : 'e'}"><b>${nf(i + 1)}<em> ${Core.weekday(d)}</em></b>${l.map(([k, t]) => `<a class="ev ${k}" href="#project-${t.id}" title="${T(W[k])}">${esc(ttlOf(t))}</a>`).join('')}</div>`; }).join('')}</div></div>`;
}

// ---------- what visitors see: cards, a short sheet and a calendar. Nothing about approvals, lateness or how the work is run.
const VTABS = [['', 'All'], ['running', 'Running'], ['ready', 'Ready'], ['published', 'Published']], easy = s => ['ready', 'published'].includes(s.on) ? s.on : 'running';
const step3 = s => { const at = ['running', 'ready', 'published'].indexOf(easy(s)); return `<ol class="s3" aria-label="${T(VTABS[at + 1][1])}">${VTABS.slice(1).map(([, n], i) => `<li class="${i <= at ? 'd' : ''} ${i === at ? 'c' : ''}">${T(n)}</li>`).join('')}</ol>`; };
const easyTag = s => `<span class="tag st-${easy(s)}">${T(WORDS[easy(s)])}</span>`, crewOf = s => [...new Set(s.st.flatMap(x => x.uids))];
const crewNames = s => [...crewOf(s).map(u => esc(first(u))), ...new Set(s.st.flatMap(x => x.out).filter(o => !['Others', 'OutSourcing'].includes(o)).map(o => esc(Core.show(o))))].join(', ');
function visitorProduction(nav) {
  const view = ['sheet', 'cal'].includes(U.vv) ? U.vv : 'cards', all = sorted(sheetRows()).filter(x => Core.cleanTitle(x.t.title) && !quietC(catOf(x.t))).reverse(), l = U.vt ? all.filter(x => easy(x.s) === U.vt) : all, body = {
    cards: () => `<div class="vcards">${l.map(({t, s}) => `<a href="#project-${t.id}" data-k="v${t.id}"><div>${catTag(catOf(t))}</div><h3>${esc(ttlOf(t))}</h3>${step3(s)}<span class="who">${crewOf(s).slice(0, crewOf(s).length > 3 ? 2 : 3).map(u => `<span>${av(u)}${esc(first(u))}</span>`).join('')}${crewOf(s).length > 3 ? `<small title="${esc(crewOf(s).slice(2).map(first).join(', '))}">+${nf(crewOf(s).length - 2)}</small>` : ''}</span></a>`).join('')}</div>`,
    sheet: () => H`<div class="scroll vsheet" data-keep="vsheet"><table><thead><tr><th>Name</th><th>Category</th><th>Platform</th><th>Who works on it</th><th>Status</th><th>Publish Date</th></tr></thead><tbody>${l.map(({t, s}) => `<tr><td><a href="#project-${t.id}">${esc(ttlOf(t))}</a></td><td>${esc(Core.show(catOf(t)))}</td><td>${platList(t.platform).map(p => esc(Core.show(p))).join('<br>')}</td><td>${crewNames(s)}</td><td>${easyTag(s)}</td><td>${Core.day(t.publishDate)}</td></tr>`).join('')}</tbody></table></div>`,
    cal: calendar};
  return shell(H`<div class="head"><h1>${tx('menu.production')}</h1><div class="seg">${[['cards', 'Cards', 'board'], ['sheet', 'Sheet', 'sheet'], ['cal', 'Calendar', 'cal']].map(([k, n, i]) => `<button data-a="vv" data-v="${k}" aria-pressed="${k === view}">${ic(i)}${T(n)}</button>`).join('')}</div>${editBtn()}</div><div class="pbar">${nav}<label class="find"><span class="vh">Search</span><input id="p-q" type="search" placeholder="Search a work or a name" autocomplete="off"></label></div>${view === 'cal' ? '' : `<div class="tabs2" role="group">${VTABS.map(([k, w]) => `<button data-a="vt" data-v="${k}" aria-pressed="${(U.vt || '') === k}">${T(w)}<b>${nf(k ? all.filter(x => easy(x.s) === k).length : all.length)}</b></button>`).join('')}</div>`}${view === 'cal' || l.length ? body[view]() : empty(S.prods.length ? T('No work here.') : S.loaded.pub ? T('No productions yet.') : T('Opening…'))}`);
}
function visitorProject(t, s, ttl) {
  if (quietC(catOf(t))) return shell(empty(T('This production is no longer here.'), H`<a class="b p" href="#production">All productions</a>`));
  const row = (n, h) => h ? `<div><dt>${T(n)}</dt><dd>${h}</dd></div>` : '', y = Core.youtube(t.publishLink);
  return shell(H`<div class="row sp">${back('production', txt('menu.production'))}${editBtn()}</div><section class="ph vis ${y ? '' : 'np'}">${y && !CONFIG.demo ? `<div class="pic"><iframe src="https://www.youtube-nocookie.com/embed/${y}" title="${esc(ttl)}" allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe></div>` : y ? pic(ttl, {url: t.publishLink}) : ''}<div><div>${catTag(catOf(t))}</div><h1>${esc(ttl)}</h1>${step3(s)}<dl class="cells">${row('Platform', platList(t.platform).map(p => esc(Core.show(p))).join('<br>'))}${row('Shooting Date', Core.day(t.shootingDate))}${row('Publish Date', Core.day(t.publishDate))}</dl>${Core.link(t.publishLink) && !y ? H`<div><a class="b p" href="${esc(t.publishLink)}" target="_blank" rel="noopener">Watch it</a></div>` : ''}</div></section>${s.st.length ? H`<section><h2>Who works on it</h2><ul class="vcrew">${s.st.flatMap(x => x.uids.map(u => `<li><a href="#${mURL(u)}">${av(u, 1)}<span><b>${esc(nameOf(u))}</b><small>${esc(Core.show(x.col))}</small></span></a></li>`)).join('')}</ul></section>` : ''}${madeShow(t.id)}`);
}

V.production = () => {
  const ed = maySheet(), ym = pYm(), now = today().slice(0, 7), day = IN && U.pday, all = sheetRows(), n = k => all.filter(x => x.s.on === k).length, l = U.pt ? all.filter(x => x.s.on === U.pt || kept(x.t)) : all, late = sheetOf().filter(t => state(t).late).length, wait = sheetOf().filter(t => ['first', 'final'].includes(state(t).step)).length;
  const nav = day ? H`<div class="mnav"><button class="ib" data-a="pday" data-v="-1" aria-label="Day before">${ic('back')}</button><button class="mpick" data-a="daypick"><b>${Core.day(day)}</b><small>${Core.weekday(day)}</small></button><button class="ib" data-a="pday" data-v="1" aria-label="Next day">${ic('next')}</button></div>`
    : H`<div class="mnav"><button class="ib" data-a="pm" data-v="-1" aria-label="Month before" ${ym === 'all' ? 'disabled' : ''}>${ic('back')}</button><label class="mpick"><b>${ym === 'all' ? T('All months') : Core.monthName(ym)}</b>${ic('down')}<select data-pm aria-label="Month">${opts([['all', T('All months')], ...monthsOf()], ym)}</select></label><button class="ib" data-a="pm" data-v="1" aria-label="Next month" ${ym === 'all' || ym >= Core.addMonths(now, 3) ? 'disabled' : ''}>${ic('next')}</button></div>`;
  if (!IN) return visitorProduction(nav);
  const none = onlyMine() && S.loaded.production && !sheetOf().length ? T('You are not on any production yet.') : S.prods.length ? '' : S.loaded.production || S.loaded.pub ? T('No productions yet.') : T('Opening…');
  return shell(H`<div class="head"><h1>${esc(txt('menu.production'))}${runs() ? '' : ` <span class="tag q look">${T('To look at only')}</span>`}</h1><div class="seg">${VIEWS.map(([k, n, i]) => `<button data-a="view" data-v="${k}" aria-pressed="${k === U.view}">${ic(i)}${T(n)}</button>`).join('')}</div>${runs() ? '' : `<div class="seg who2" role="group">${[['mine', 'My works'], ['all', 'Everybody’s']].map(([k, w]) => `<button data-a="scope" data-v="${k}" aria-pressed="${(k === 'mine') === onlyMine()}">${T(w)}</button>`).join('')}</div>`}</div>
<div class="pwrap"><div class="pbar stick">${nav}<div class="row nw g6"><button class="chip" data-a="today" aria-pressed="${day === today()}">Today</button><button class="chip" data-a="daypick" aria-haspopup="dialog" aria-label="Choose a day" aria-pressed="${!!day && day !== today()}">${ic('cal')}<span>${T('Choose a day')}</span></button>${day ? H`<button class="chip whole" data-a="wholemonth">${ic('x')}Whole month</button>` : ''}</div><label class="find"><span class="vh">Search</span><input id="p-q" type="search" placeholder="Search a work or a name" autocomplete="off"></label>${onlyMine() ? '' : `<select data-pw aria-label="${T('One person')}" class="chip">${opts([['', T('Everyone')], ...S.people.map(u => [u.id, nm(u)])], U.pw || '')}</select>`}<button class="chip" data-a="sheetmore" data-v="sheetmore" aria-haspopup="listbox">${ic('more')}${T('More')}</button>${ed ? H`<button class="b p" data-a="newrow">${ic('plus')}New work</button>` : ''}</div>
${U.view === 'cal' ? '' : H`<div class="pbar two2"><div class="tabs2" role="group">${TABS.map(([k, w]) => `<button data-a="ptab" data-v="${k}" aria-pressed="${(U.pt || '') === k}" class="t-${k}">${T(w)}<b>${nf(k ? n(k) : all.length)}</b></button>`).join('')}</div><div class="row fl"><button class="chip r" data-a="pq" data-v="late" aria-pressed="${U.pq === 'late'}">${T('Late')} <b>${nf(late)}</b></button><button class="chip" data-a="pq" data-v="tick" aria-pressed="${U.pq === 'tick'}">${T('Waiting for approval')} <b>${nf(wait)}</b></button></div></div>`}
${U.paste && ed ? pasteBox() : ''}${U.view === 'cal' ? calendar() : none && !(ed && S.loaded.production) ? empty(none) : U.view === 'sheet' ? sheet(l) : l.length ? board(l) : empty(day ? T('{0}: no work was given on this day', Core.day(day)) : T('No work here.'))}</div>`);
};
const monthsOf = () => { const now = today().slice(0, 7), l = new Set([U.pm && U.pm !== 'all' ? U.pm : now]); for (let i = 1; i > -14; i--) l.add(Core.addMonths(now, i)); S.prods.forEach(t => /^\d{4}-\d\d$/.test(startM(t)) && l.add(startM(t))); return [...l].sort().reverse().map(m => [m, Core.monthName(m)]); };

// ---------- the page of one production
V.project = id => {
  const t = S.prods.find(x => x.id === id); if (!t) return shell(empty(S.loaded.production || S.loaded.pub ? T('This production is no longer here.') : T('Opening…'), H`<a class="b p" href="#production">All productions</a>`));
  const s = state(t), ttl = ttlOf(t); if (!IN) return visitorProject(t, s, ttl);
  const pc = Core.pace(t, today()), ed = maySheet(), cols = Core.sheetCols(S.settings), turn = ['first', 'final'].includes(s.step) && canApprove(s.step), back1 = t.approvals && ['final', 'first'].map(k => t.approvals[k]).find(a => a && !a.yes && a.reason), dl = l => `<dl class="cells">${l.map(c => [c, cellOf(t, c, ed, s)]).filter(x => ed || x[1]).map(([c, h]) => `<div><dt>${head(c)}</dt><dd>${h}</dd></div>`).join('')}</dl>`;
  const flow = [['running', T('Running'), 1], ['ready', T('Ready'), s.on === 'ready' || s.on === 'published'], ['first', head(cols.find(c => c.k === 'coord')), t.coordApproved || s.on === 'published'], ['final', head(cols.find(c => c.k === 'final')), t.finalApproved || s.on === 'published'], ['published', T('Published'), s.on === 'published']];
  const part = (h, body, x = '') => `<section class="panel stack"><div class="row sp"><h2>${h}</h2>${x}</div>${body}</section>`;
  return shell(H`<div class="row sp noprint">${runs() || U.from !== '#work' ? back('production', txt('menu.production')) : back('work', txt('nav.work'))}${ed ? H`<div class="row"><button class="b" data-a="rowmenu" data-v="${id}">${ic('more')}More</button></div>` : ''}</div>
<section class="ph np"><div><div class="row">${catTag(catOf(t))}${stTag(s)}</div>${ed ? H`<textarea class="cell grow h1" rows="1" id="c-${id}" data-cell="${id}|title" placeholder="Write the name" aria-label="Content Name">${esc(Core.cleanTitle(t.title))}</textarea>` : `<h1>${esc(ttl)}</h1>`}<ol class="flow2">${flow.map(([k, n, on]) => `<li class="${on ? 'd' : ''}">${n}</li>`).join('')}</ol><p class="m">${s.text}${pc ? `. <span class="${pc.late ? 'lt' : ''}">${pc.done ? paceText(pc) : T('{0} given, day {1} now', N(pc.given, 'day'), nf(pc.took))}</span>` : ed && s.st.length && s.on === 'running' ? `. ${T('No due date yet.')}` : ''}</p></div></section>
${turn ? H`<section class="ask"><div><h2>${T('Needs your approval')}</h2><p>If it is right, approve it. If not, write why and send it back.</p></div><form class="row" data-f="reject"><input id="r-t" placeholder="Why it goes back" aria-label="Why it goes back" autocomplete="off"><button class="b">Send back</button><button type="button" class="b p" data-a="tick" data-v="${id}|${s.step}">Approve</button></form></section>` : ''}
${s.step === 'ready' && canPublish(t) ? H`<section class="ask"><div><h2>Published it?</h2><p>It is counted for everybody on it from this moment.</p></div><form class="cols" data-f="publish"><label>Date<input id="u-d" type="date" value="${today()}" max="${today()}" required></label><label>Link of the post<input id="u-l" type="url" placeholder="https://" autocomplete="off"></label><button class="b p">It is published</button></form></section>` : ''}
${back1 && s.on === 'running' ? `<p class="warn">${T('Sent back: {0}', esc(back1.reason))}</p>` : ''}
<div class="two"><div class="stack g30">${part(T('Who does what'), dl(cols.filter(c => c.type === 'people')))}${part(T('Dates and details'), dl(cols.filter(c => !['people', 'title', 'status'].includes(c.type))))}${S.isIn ? madeBox(t) + fixes(t) + plan(t, ed) : ''}</div>
<div class="stack g30">${S.isIn ? part(T('Script and links'), linksOf(t, ed)) + part(T('Before publishing'), `<ul>${S.settings.pubChecks.map(c => { const k = Core.key(c), on = !!t.checks?.[k]; return `<li class="stp"><button class="ck ${on ? 'd' : ''}" ${ed || S.can('publish') ? '' : 'disabled'} data-a="check" data-v="${id}|${k}" aria-pressed="${on}" aria-label="${esc(checkN(c))}"></button><b>${esc(checkN(c))}</b></li>`; }).join('')}</ul>`) + part(T('Comments'), comments(t)) + (S.can('data') || S.can('prod') ? H`<details class="panel" data-d="hist" data-hist="${id}" ${U.od?.has('hist') ? 'open' : ''}><summary>Change history</summary><div>${pastOf(U.hist?.[id])}</div></details>` : '') : H`<p class="m">Script, comments and plans can be read after login.</p>`}</div></div>`);
};
const linksOf = (t, ed) => H`${ed ? H`<label>About this work<textarea id="c-b" data-cell="${t.id}|brief" placeholder="Story, script, size or anything to know">${esc(t.brief || '')}</textarea></label>` : t.brief ? `<p class="pre">${esc(t.brief)}</p>` : ''}${[...(t.links || []), ...(Core.link(t.publishLink) ? [{n: T('Published post'), u: t.publishLink, pub: 1}] : [])].map((l, i) => `<div class="log"><a href="${esc(Core.link(l.u) || '#')}" target="_blank" rel="noopener">${ic('link')}<b>${esc(l.n)}</b></a>${ed && !l.pub ? H`<button class="ib" data-a="unlink" data-v="${t.id}|${i}" aria-label="Delete the link">${ic('del')}</button>` : ''}</div>`).join('')}${ed ? H`<form class="cols" data-f="link" data-id="${t.id}"><label>Name<input id="k-n" placeholder="Script, Drive, YouTube" required autocomplete="off"></label><label>Link<input id="k-u" type="url" placeholder="https://" required autocomplete="off"></label><button class="b">Add</button></form>` : ''}`;
const comments = t => H`${Object.values(t.comments || {}).sort((a, b) => a.at.localeCompare(b.at)).map(c => `<div class="cmt">${av(c.uid)}<div><b>${esc(nameOf(c.uid))}</b> <small>${Core.day(Core.iso(new Date(c.at)))}</small><p>${esc(c.text)}</p></div></div>`).join('') || H`<p class="m">Nobody has written yet.</p>`}${runs() || crewHas(t, S.me.id) ? H`<form class="row nw" data-f="note"><input id="note-t" aria-label="Comment" placeholder="Write a comment" autocomplete="off" maxlength="1000"><button class="b p">Send</button></form>` : ''}`;
// corrections: at which second, what, fixed or not, and in which round
function fixes(t) {
  const l = Object.entries(t.fixes || {}).sort((a, b) => a[1].r - b[1].r || secs(a[1].at) - secs(b[1].at)), rounds = [...new Set(l.map(x => x[1].r))].reverse(), may = maySheet() || S.can('approve'), crew = may || Core.stages(t, S.users).some(s => s.uids.includes(S.me.id));
  return H`<section class="panel stack"><div class="row sp"><h2>Corrections</h2>${rounds.length ? `<small>${N(rounds.length, 'round')}</small>` : ''}</div>${rounds.map((r, i) => { const x = l.filter(f => f[1].r === r), left = x.filter(f => !f[1].done).length; return `<details data-d="r${r}" ${i === 0 ? 'open' : ''}><summary>${T('Round {0}', nf(r))}<small>${left ? T('{0} left', nf(left)) : T('All fixed')}</small></summary>${x.map(([k, f]) => `<div class="fx ${f.done ? 'd' : ''}" data-k="f${k}"><button class="ck ${f.done ? 'd' : ''}" ${crew ? '' : 'disabled'} data-a="fixed" data-v="${t.id}|${k}" aria-pressed="${!!f.done}" aria-label="${T('Fixed')}"></button><time>${esc(nf(f.at || '-'))}</time><p>${esc(f.text)}<small>${esc(nameOf(f.uid))}${f.done ? ` · ${T('fixed by {0}', esc(first(f.done)))}` : ''}</small></p>${may ? H`<button class="ib" data-a="dropfix" data-v="${t.id}|${k}" aria-label="Delete">${ic('del')}</button>` : ''}</div>`).join('')}</details>`; }).join('') || H`<p class="m">Watch the video and write what to change and at which minute. The editor marks each one when it is fixed.</p>`}${may ? H`<form class="fxf" data-f="fix" data-id="${t.id}"><label>Minute<input id="fx-a" placeholder="1:24" autocomplete="off" maxlength="8"></label><label>What to change<input id="fx-t" required autocomplete="off" maxlength="400"></label><button class="b p">Add</button></form>` : ''}</section>`;
}
const checkN = c => Core.nameIn(Lang.now, c); // a line of the checklist, in the language of the page
const secs = a => String(a || '').split(':').reduce((n, x) => n * 60 + (+Core.en(x) || 0), 0);
// the shooting: where, when, who, with what, and who has read it
// Everybody may know that a thing is not free; who has it is known only to its keeper.
const freeOn = (gid, d, not) => { const g = S.kit().find(x => x.id === gid); if (g?.off) return T('in repair'); if (g?.busy.some(b => b.from <= d && (!b.to || (b.to < today() ? today() : b.to) >= d))) return T('lent'); const p = S.prods.find(x => x.id !== not && x.shootingDate === d && x.plan?.gear?.includes(gid)); return p ? ttlOf(p) : ''; };
function plan(t, ed) {
  const p = t.plan || {}, who = p.who || [], mine = S.me && who.includes(S.me.id), gear = (p.gear || []).map(g => S.kit().find(x => x.id === g)?.name).filter(Boolean);
  if (ed && U.plan?.id === t.id) {
    const e = U.plan, d = e.date;
    return H`<form class="panel stack" data-f="plan" data-id="${t.id}"><h2>Shooting plan</h2><div class="cols"><label>Date<input id="pl-d" type="date" value="${e.date}" required></label><label>Time<input id="pl-h" type="time" value="${esc(e.time)}"></label><label>Place<input id="pl-p" value="${esc(e.place)}" autocomplete="off"></label></div><div><p class="m">Who goes</p><div class="chips sm">${S.people.map(u => press(u.id, e.who.includes(u.id), 'plwho', nm(u))).join('')}</div></div>${S.kit().length ? H`<div><p class="m">Equipment</p><div class="chips sm">${S.kit().map(g => { const b = d && freeOn(g.id, d, t.id); return `<button type="button" data-a="plgear" data-v="${g.id}" aria-pressed="${e.gear.includes(g.id)}" class="${b ? 'busy' : ''}">${esc(g.name)}${b ? `<small>${T('not free: {0}', esc(b))}</small>` : ''}</button>`; }).join('')}</div>${e.gear.some(g => d && freeOn(g, d, t.id)) ? H`<p class="warn">Something chosen is not free on this day.</p>` : ''}</div>` : ''}<label>Note<textarea id="pl-n">${esc(e.note)}</textarea></label><div class="row"><button class="b p">Save and tell everyone</button><button type="button" class="b" data-a="planoff">Cancel</button></div></form>`;
  }
  return H`<section class="panel stack"><div class="row sp"><h2>Shooting plan</h2>${ed ? H`<button class="b" data-a="planon" data-v="${t.id}">${t.plan ? T('Change') : T('Make a plan')}</button>` : ''}</div>${t.plan ? H`<div class="row pline"><span>${ic('cal')}${Core.day(t.shootingDate)}${p.time ? ', ' + esc(nf(p.time)) : ''}</span>${p.place ? `<span>${ic('mapp')}${esc(p.place)}</span>` : ''}${gear.length ? `<span>${ic('gear')}${esc(gear.join(', '))}</span>` : ''}</div>${p.note ? `<p class="pre">${esc(p.note)}</p>` : ''}<ul>${who.map(u => `<li class="stp"><span>${av(u)}</span><b>${esc(nameOf(u))}</b>${t.seen?.[u] ? `<span class="tag">${T('Seen')}</span>` : `<span class="tag q">${T('Not seen yet')}</span>`}</li>`).join('')}</ul>${mine && !t.seen?.[S.me.id] ? H`<button class="b p" data-a="seenplan" data-v="${t.id}">I have seen it</button>` : ''}` : H`<p class="m">No shooting plan yet.</p>`}</section>`;
}
// lines written before the words changed
const OLDLOG = {'Added to Our Work: {0}': 'Added to Published Work: {0}', 'Co-Ord tick: {0}': 'First approval: {0}', 'Final tick: {0}': 'Final approval: {0}', 'Tick removed: {0}': 'Approval taken back: {0}', 'Changed who gives the ticks': 'Changed who approves', 'Entry closed: {0}': 'Login blocked: {0}'};
const sayLog = x => x.k ? T(OLDLOG[x.k] || x.k, ...(x.v || []).map(v => esc(Core.isDate(v) ? Core.day(v) : T(Core.show(v))))) : esc(x.text);
const pastOf = l => !l ? `<p class="m">${T('Opening…')}</p>` : l.map(x => `<div class="log"><span>${sayLog(x)}<br><small>${esc(x.name)}, ${Core.day(Core.iso(new Date(x.at)))}, ${nf(new Date(x.at).toTimeString().slice(0, 5))}</small></span></div>`).join('') || `<p class="m">${T('No changes yet.')}</p>`;
