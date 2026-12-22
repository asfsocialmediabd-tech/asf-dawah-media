// The two places used most: one line for one's own work, and one line for a new production.
// Everything else is filled in from earlier work and can be changed with a tap.

// ---------- own work
const ownRows = uid => S.rows.filter(r => r.uid === uid && !r.k && r.title).sort((a, b) => (b.t.createdAt || b.date).localeCompare(a.t.createdAt || a.date));
// the lines as they will be saved: what was chosen by hand wins over the guess
function lines() {
  const d = U.d, l = Core.parseLines(U.typed['q-t'] || ''), mine = ownRows(S.me.id).slice(0, 300);
  return l.map(x => {
    const g = Core.guess(x.title, mine, cats()), plat = d.platSet ? d.plat : platList(g.row?.t.platform);
    return {title: x.title, qty: x.qty > 1 ? x.qty : l.length === 1 ? d.qty : 1, cat: d.catSet ? d.cat : g.cat, date: d.dateSet || x.ago === undefined ? d.date : Core.addDays(today(), -x.ago), status: d.status !== 'Completed' || x.open ? 'Ongoing' : 'Completed', platform: plat.join(', '), plat, link: ''};
  });
}
const dayName = d => d === today() ? 'আজ' : d === Core.addDays(today(), -1) ? 'গতকাল' : Core.day(d);
const META = {cat: 'ধরন', date: 'তারিখ', plat: 'প্ল্যাটফর্ম', link: 'লিংক'};
function entryMeta() {
  const l = lines(), x = l[0]; if (!x && !U.pick) return '';
  const y = x || {cat: U.d.catSet ? U.d.cat : usedCats(S.me.id)[0], qty: U.d.qty, date: U.d.date, status: U.d.status, plat: U.d.plat}, many = l.length > 1, kinds = [...new Set(l.map(i => i.cat))], n = l.reduce((a, i) => a + i.qty, 0);
  const chip = (k, v, on) => `<button type="button" data-a="pick" data-v="${k}" aria-expanded="${U.pick === k}" class="${on ? 'set' : ''}"><small>${META[k]}</small>${esc(v)}</button>`;
  const dup = l.find(i => S.rows.some(r => r.uid === S.me.id && !r.k && r.date === i.date && r.title === i.title));
  const picker = {
    cat: () => `<div class="chips">${usedCats(S.me.id).map(c => press(c, !many && c === y.cat, 'cat')).join('')}</div>`,
    date: () => `<div class="chips">${[0, 1, 2, 3].map(k => Core.addDays(today(), -k)).map(d => press(d, d === y.date, 'date', dayName(d))).join('')}<label class="in">অন্য দিন<input id="q-d" type="date" max="${today()}" value="${y.date}"></label></div>`,
    plat: () => platChips(y.plat, 'plat'), link: () => `<label>কাজের লিংক<input id="q-l" type="url" placeholder="https://" autocomplete="off"></label>`
  }[U.pick];
  return `<div class="meta">${chip('cat', many && kinds.length > 1 ? `${bn(kinds.length)} রকম` : y.cat, U.d.catSet)}${many ? `<span class="tot">${bn(l.length)}টি নাম, মোট ${bn(n)}টি</span>` : `<div class="step"><button type="button" data-a="qty" data-v="-1" aria-label="সংখ্যা কমান">−</button><output>${bn(y.qty)}টি</output><button type="button" data-a="qty" data-v="1" aria-label="সংখ্যা বাড়ান">+</button></div>`}${chip('date', dayName(y.date), U.d.dateSet)}<button type="button" data-a="flip"><small>অবস্থা</small>${y.status === 'Completed' ? 'শেষ' : 'চলছে'}</button>${chip('plat', y.plat.length ? (y.plat.length > 1 ? `${bn(y.plat.length)}টি` : y.plat[0]) : 'নেই', U.d.platSet)}${chip('link', val('q-l') || U.typed['q-l'] ? 'আছে' : 'নেই')}</div>${picker ? `<div class="picker">${picker()}</div>` : ''}${dup ? `<p class="warn">“${esc(dup.title)}” এই দিনে আগেই আছে। আবার দিলে দুবার গোনা হবে।</p>` : ''}`;
}
function entry(open) {
  const seen = new Set(), rec = [];
  for (const r of ownRows(S.me.id)) { const next = Core.nextTitle(r.title), t = next || r.title, k = (next ? t.replace(/[\d০-৯]+$/, '') : t) + r.cat; if (seen.has(k)) continue; seen.add(k); rec.push([r.id, t, r.cat]); if (rec.length === 5) break; }
  return `<form class="qe" data-f="add"><div class="q1"><textarea id="q-t" rows="1" class="grow" placeholder="${esc(txt('work.ask'))}" aria-label="${esc(txt('work.ask'))}" enterkeyhint="done"></textarea><button class="b p lg">${ic('plus')}জমা দিন</button></div><div id="q-m">${entryMeta()}</div>
${rec.length ? `<div class="chips rec"><span>আবার:</span>${rec.map(([id, t, c]) => `<button type="button" data-a="again" data-v="${id}" title="${esc(c)}">${esc(t)}</button>`).join('')}</div>` : ''}${open ? '<small>একসাথে অনেক কাজ? প্রতি লাইনে একটি করে পেস্ট করুন। “জুমার পোস্টার ৩টি” বা “গতকাল রিলস এডিট” লিখলেও বুঝে নেবে।</small>' : ''}</form>`;
}

// ---------- a new production from its name
const tplFor = title => {
  const ts = S.settings.prodTemplates, old = productions().map(t => ({title: Core.cleanTitle(t.title), cat: Core.category(Core.rawCat(t), cats()), t})).filter(r => r.title), g = Core.guess(title, old, cats());
  const i = ts.findIndex(t => title.includes(t.n)); if (i >= 0) return i;
  const j = ts.findIndex(t => Core.category(t.cat || t.n, cats()) === g.cat); return Math.max(0, j);
};
function quick() {
  if (!U.k) { U.k = {id: '', tpl: 0, date: today(), plat: [], publishUid: ''}; useTpl(0, U.k); }
  return U.k;
}
function quickMeta() {
  if (!(U.typed['k-t'] || '').trim() && !U.kopen) return '';
  const p = quick();
  return `<div class="chips">${S.settings.prodTemplates.map((t, i) => press(i, i === p.tpl, 'ktpl', t.n)).join('')}</div><div class="crewline">${p.stages.map((s, i) => { const u = s.who[0] || '', n = u && u[0] !== '@' ? loadOf(u) : 0; return `<label class="cw ${n > 3 ? 'busy' : ''}"><span class="row nw">${u && u[0] !== '@' ? av(u) : '<span class="av no">?</span>'}<span><b>${esc(s.n)}</b><small>${Core.day(s.due)}</small></span></span><select data-kw="${i}" aria-label="${esc(s.n)} কে করবেন">${opts(people('কাউকে দেওয়া হয়নি', u), u)}</select></label>`; }).join('')}</div><div class="row sp"><label class="in">পাবলিশের লক্ষ্য<input type="date" id="k-d" min="${today()}" value="${p.due}"></label><button type="button" class="b x" data-a="kfull">বিবরণ, শুটিং ও অন্য তথ্যসহ${ic('next')}</button></div>`;
}
function quickNew() {
  const seen = new Set(), next = productions().sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).map(t => Core.nextTitle(Core.cleanTitle(t.title))).filter(t => { const k = t.replace(/[\d০-৯]+$/, ''); return t && !seen.has(k) && seen.add(k) && !productions().some(x => Core.cleanTitle(x.title) === t); }).slice(0, 4);
  return `<form class="qe" data-f="quick"><div class="q1"><input id="k-t" placeholder="নতুন প্রোডাকশনের নাম লিখুন" aria-label="নতুন প্রোডাকশনের নাম" autocomplete="off" enterkeyhint="done"><button class="b p lg">${ic('plus')}তৈরি করুন</button></div><div id="k-m">${quickMeta()}</div>${next.length ? `<div class="chips rec"><span>পরের পর্ব:</span>${next.map(t => `<button type="button" data-a="knext" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : ''}</form>`;
}

// ---------- board: one column for each stage, cards can be dragged or moved with the arrow
const END = [['ok', 'অনুমোদন'], ['ready', 'পাবলিশের অপেক্ষায়'], ['published', 'এ মাসে পাবলিশ']];
const place = s => s.step === 'work' ? s.c.col : ['first', 'final'].includes(s.step) ? 'ok' : s.step;
function columns(list) {
  const order = [...new Set([...S.settings.prodTemplates.flatMap(t => t.s.map(s => s.col)), ...S.settings.sheetColumns])], rank = {};
  list.forEach(({s}) => s.st.forEach((x, i) => { (rank[x.col] ||= []).push(i / s.st.length); }));
  const used = Object.keys(rank).sort((a, b) => (order.indexOf(a) + 99) % 99 - (order.indexOf(b) + 99) % 99 || rank[a][0] - rank[b][0]);
  const names = {}; list.forEach(({s}) => s.st.forEach(x => names[x.col] ||= x.n));
  return [...(list.some(x => x.s.step === 'empty') ? [['empty', 'কাউকে দেওয়া হয়নি']] : []), ...used.map(c => [c, names[c]]), ...END];
}
const nextPlace = (t, s) => s.step === 'work' ? s.st.slice(s.i + 1).find(x => !x.done)?.col || 'ok' : {first: 'ready', final: 'ready', ready: 'published'}[s.step];
function mayMove(t, to) {
  const s = state(t);
  if (to === 'empty' || place(s) === to) return false;
  if (to === 'published') return s.step === 'ready' && canPublish(t);
  if (to === 'ready') return s.step === 'published' ? canPublish(t) : ['first', 'final'].includes(s.step) && canApprove('final') && (s.step === 'final' || canApprove('first'));
  if (['ready', 'published'].includes(s.step)) return S.can('approve') && S.can('prod');
  return S.can('prod') && (!t.coordApproved || S.can('approve')) || (s.step === 'work' && s.c.uids.includes(S.me.id) && nextPlace(t, s) === to);
}
function board(list, pubs) {
  const all = [...list, ...pubs], cs = columns(list);
  return `<div class="kb" data-board>${cs.map(([k, n]) => { const c = all.filter(x => place(x.s) === k); return `<section data-col="${esc(k)}" class="${END.some(e => e[0] === k) ? 'end' : ''}"><h3>${esc(n)}<b>${bn(c.length)}</b></h3>${c.map(({t, s}) => { const nx = nextPlace(t, s), ttl = Core.cleanTitle(t.title) || 'নাম নেই'; return `<article class="card" data-card="${t.id}" data-k="c${t.id}" tabindex="-1">${pic(ttl, {style: vt(t.id), url: t.publishLink})}<div><h4><a href="#project-${t.id}" draggable="false">${esc(ttl)}</a></h4><small>${esc(Core.cleanCat(Core.rawCat(t)))}</small><div class="row sp nw"><span class="row nw g6"><span class="avs">${(s.c?.uids || []).slice(0, 3).map(u => av(u)).join('')}</span>${dueTag(s.due)}</span>${nx && mayMove(t, nx) ? `<button class="ib nx" data-a="adv" data-v="${t.id}" aria-label="“${esc(ttl)}” পরের ধাপে নিন" title="পরের ধাপে নিন">${ic('next')}</button>` : ''}</div></div></article>`; }).join('')}</section>`; }).join('')}</div>`;
}

// ---------- sheet: the columns needed every day; the rest open with one tap. Admins write straight into it.
function sheet(list) {
  const ed = S.can('prod'), cols = U.wide ? S.settings.sheetColumns : [], cs = columns(list).filter(c => c[0] !== 'empty');
  const who = (t, x) => { if (!x) return '<td></td>'; const names = [...x.uids.map(first), ...(x.out || [])].join(', '); return `<td class="${x.done ? 'dn' : ''}">${ed && x.uids.length < 2 && !x.out?.length ? `<select class="cell" data-cell="${t.id}|who|${x.k}" aria-label="${esc(x.n)}">${opts(people('কেউ নেই', x.uids[0] || ''), x.uids[0] || '')}</select>` : ed ? `<a href="#change-${t.id}">${esc(names)}</a>` : esc(names)}</td>`; };
  return `<div class="row sp"><p class="m">${ed ? 'যে ঘরে চাপবেন, সেখানেই বদলাতে পারবেন। নিজে থেকেই সেভ হয়।' : ''}</p><button class="b x" data-a="wide" aria-pressed="${!!U.wide}">${U.wide ? 'কম কলাম' : 'সব ধাপের কলাম'}</button></div><div class="scroll"><table class="sheet"><thead><tr><th>কাজ</th><th>ধরন</th><th>কোন ধাপে</th><th>কার হাতে</th><th>শেষ তারিখ</th><th>পাবলিশের লক্ষ্য</th>${cols.map(c => `<th>${esc(Core.label(c))}</th>`).join('')}<th></th></tr></thead><tbody>${list.map(({t, s}) => { const ttl = Core.cleanTitle(t.title), c = s.step === 'work' ? s.c : null, cat = Core.category(Core.rawCat(t), cats()), at = place(s), goes = [...s.st.map(x => [x.col, x.n]), ...END].filter(([k]) => k === at || mayMove(t, k));
    return `<tr data-k="r${t.id}" class="${s.late ? 'late' : ''}"><td>${ed ? `<input class="cell" data-cell="${t.id}|title" value="${esc(ttl)}" placeholder="নাম দিন" aria-label="নাম">` : esc(ttl)}</td><td>${ed ? `<select class="cell" data-cell="${t.id}|cat" aria-label="ধরন">${opts([...new Set([...cats(), cat])], cat)}</select>` : esc(cat)}</td><td>${goes.length > 1 ? `<select class="cell" data-cell="${t.id}|at" aria-label="কোন ধাপে">${opts(goes, at)}</select>` : esc(s.step === 'work' ? c.n : s.text)}</td>${c ? who(t, c) : '<td class="m">'+ (at === 'ok' ? 'অনুমোদনকারী' : '') + '</td>'}<td>${c && ed ? `<input type="date" class="cell" data-cell="${t.id}|due|${c.k}" value="${c.due}" aria-label="শেষ তারিখ">` : Core.day(s.due)}</td><td>${ed ? `<input type="date" class="cell" data-cell="${t.id}|goal" value="${esc(t.dueDate || '')}" aria-label="পাবলিশের লক্ষ্য">` : Core.day(t.publishDate || t.dueDate)}</td>${cols.map(k => who(t, s.st.find(x => x.col === k))).join('')}<td><a class="ib" href="#project-${t.id}" aria-label="খুলুন">${ic('next')}</a></td></tr>`; }).join('')}</tbody></table></div>`;
}
async function cell(t) {
  const [id, what, k] = t.dataset.cell.split('|'), v = t.value.trim(), x = S.tasks.find(y => y.id === id), f = {title: x.title, category: x.category || '', productionType: x.productionType || '', dueDate: x.dueDate || ''};
  if (what === 'at') return moveCard(id, v);
  if (what === 'title') return v && v !== Core.cleanTitle(x.title) ? run(S.patchProject(id, {title: v}), 'নাম বদলেছে', () => S.patchProject(id, {title: f.title})) : (t.value = Core.cleanTitle(x.title));
  if (what === 'cat') return run(S.patchProject(id, {category: v, productionType: v}), 'ধরন বদলেছে', () => S.patchProject(id, {category: f.category, productionType: f.productionType}));
  if (what === 'goal') return run(S.patchProject(id, {dueDate: v}), 'তারিখ বদলেছে', () => S.patchProject(id, {dueDate: f.dueDate}));
  const s = Core.stages(x, S.users).find(y => y.k === k), was = [s.uids, s.due];
  if (what === 'due') return run(S.setWho(id, k, null, v), 'তারিখ বদলেছে', () => S.setWho(id, k, null, was[1]));
  return run(S.setWho(id, k, v ? [v] : []), v ? `${s.n} এখন ${first(v)}-এর হাতে, তাঁর তালিকায় চলে গেছে` : 'কাউকে দেওয়া নেই', () => S.setWho(id, k, was[0]));
}
async function moveCard(id, to, e) {
  const t = S.tasks.find(x => x.id === id), s = state(t);
  if (place(s) === to) return;
  if (!END.some(x => x[0] === to) && !s.st.some(x => x.col === to)) { toast('এই কাজে ওই ধাপটি নেই'); return render(); }
  if (!mayMove(t, to)) { toast(['ready', 'published'].includes(to) && s.step === 'work' ? 'আগে সব ধাপ শেষ করে অনুমোদনে নিন' : 'এটি সরানোর অনুমতি আপনার নেই'); return render(); }
  let job;
  if (!S.can('prod') && s.step === 'work') job = S.setStage(id, s.c.k, true).then(() => () => S.setStage(id, s.c.k, false)); // a member finishing their own part
  else if (to === 'ready' && s.step === 'published') { const d = t.publishDate, l = t.publishLink; job = S.publish(id, '').then(() => () => S.publish(id, d, l)); }
  else if (to === 'ready') job = (s.step === 'first' ? S.approve(id, 'first', true) : Promise.resolve()).then(() => S.approve(id, 'final', true)).then(() => () => S.approve(id, 'final', false));
  else if (to === 'published' && s.step === 'ready') job = S.publish(id, today()).then(() => () => S.publish(id, ''));
  else job = S.moveTo(id, to);
  try { const undoIt = await job; const n = state(S.tasks.find(x => x.id === id)); if (to === 'published' || to === 'ready') cheer(e); else Sound.play('drop'); toast(to === 'published' ? 'আলহামদুলিল্লাহ, পাবলিশ হয়েছে' : to === 'ready' ? 'পাবলিশের জন্য তৈরি' : to === 'ok' ? 'অনুমোদনের জন্য গেছে' : `এবার ${n.c?.n || ''}${n.c?.uids.length ? ', ' + n.c.uids.map(first).join(' ও ') : ''}-এর পালা`, undoIt && (() => run(undoIt()))); }
  catch (err) { console.warn(err); toast(why(err)); render(); }
}

// Dragging works with a mouse at once and with a finger after a short press, so the page still scrolls.
let drag;
function dragStart(x, y) {
  const c = drag.card, r = c.getBoundingClientRect(), g = c.cloneNode(true); drag.on = true; drag.dx = x - r.left; drag.dy = y - r.top;
  g.className = 'card ghost'; g.style.width = r.width + 'px'; g.removeAttribute('data-k'); g.querySelectorAll('[style]').forEach(n => n.style.viewTransitionName = 'none'); document.body.append(g); drag.g = g; c.classList.add('lift'); document.body.classList.add('dragging'); Sound.play('tap');
  const t = S.tasks.find(t => t.id === c.dataset.card); document.querySelectorAll('[data-col]').forEach(n => n.classList.toggle('can', mayMove(t, n.dataset.col) && (END.some(e => e[0] === n.dataset.col) || Core.stages(t, S.users).some(s => s.col === n.dataset.col)))); dragMove(x, y);
}
function dragMove(x, y) {
  drag.g.style.transform = `translate(${x - drag.dx}px,${y - drag.dy}px) rotate(${Math.max(-5, Math.min(5, (x - drag.x) / 40))}deg)`;
  const col = document.elementFromPoint(x, y)?.closest('[data-col]'); if (col !== drag.col) { drag.col?.classList.remove('over'); col?.classList.add('over'); drag.col = col; }
  const kb = $('[data-board]'), r = kb?.getBoundingClientRect(); if (r) kb.scrollLeft += x > r.right - 60 ? 14 : x < r.left + 60 ? -14 : 0;
}
function dragEnd(drop, e) {
  if (!drag) return; clearTimeout(drag.t); const {on, g, card, col} = drag; drag = null; if (!on) return;
  document.body.classList.remove('dragging'); document.querySelectorAll('.can,.over').forEach(n => n.classList.remove('can', 'over')); card.classList.remove('lift'); g.remove();
  const eat = x => { x.preventDefault(); x.stopPropagation(); }; addEventListener('click', eat, true); setTimeout(() => removeEventListener('click', eat, true), 60);
  if (drop && col) moveCard(card.dataset.card, col.dataset.col, e);
}
document.addEventListener('pointerdown', e => { const card = e.target.closest('[data-card]'); if (!card || e.button || e.target.closest('button')) return; drag = {card, x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse'}; if (drag.touch) drag.t = setTimeout(() => { if (drag && !drag.on) { navigator.vibrate?.(15); dragStart(drag.x, drag.y); } }, 260); });
document.addEventListener('pointermove', e => { if (!drag) return; if (drag.on) return dragMove(e.clientX, e.clientY); const far = Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 7; if (far && drag.touch) dragEnd(); else if (far) dragStart(e.clientX, e.clientY); });
document.addEventListener('pointerup', e => dragEnd(1, e)); document.addEventListener('pointercancel', () => dragEnd());
document.addEventListener('touchmove', e => { if (drag?.on) e.preventDefault(); }, {passive: false}); document.addEventListener('contextmenu', e => { if (drag) e.preventDefault(); }); document.addEventListener('dragstart', e => { if (e.target.closest?.('[data-card]')) e.preventDefault(); });
