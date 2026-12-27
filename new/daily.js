// Today and tomorrow: one sheet of the whole team for the Media Director and the super admin, only the own part for everybody else. A work of the site comes by itself on its own date; work for a day is given with a time
// and a comment. What is not finished from before today is kept apart, folded, with its date; one press brings it into today.
const clockNow = () => new Date().toTimeString().slice(0, 5), tomorrow = () => Core.addDays(today(), 1);
const dayOf = uid => Core.dayOf(S.daily, S.rows, uid, today()), dayLate = x => Core.dayLate(x, today(), clockNow());
const mayDay = x => S.giver() || (x.uid === S.me.id && x.by === S.me.id);
const dayWhen = x => [x.day > tomorrow() ? Core.day(x.day) : '', Core.clock(x.time)].filter(Boolean).join(', ');
const dayTick = x => x.uid === S.me.id || S.giver() ? `<button class="ck ${x.end ? 'd' : ''}" data-a="dydone" data-v="${x.id}" ${x.end && !x.done ? 'disabled' : ''} aria-pressed="${!!x.end}" aria-label="${T('“{0}” is finished', esc(x.title))}"></button>` : `<span class="ck ${x.end ? 'd' : ''}" aria-label="${x.end ? T('Done') : T('Not yet')}"></span>`;
const dayEdit = x => mayDay(x) ? `<button class="ib" data-a="dyedit" data-v="${x.id}" aria-label="${T('Change: {0}', esc(x.title))}">${ic('edit')}</button>` : '';
const dayTitle = x => x.r?.stage ? `<a href="#project-${x.ref}">${esc(x.title)}</a>` : esc(x.title);

// A work given for today: its time and comment stand under it.
const dayNow = x => U.dy?.id === x.id ? `<li>${dayForm()}</li>` : `<li class="dyi ${x.end ? 'd' : ''}" data-k="y${x.id}">${dayTick(x)}<div><b>${dayTitle(x)}</b>${x.time || x.note ? `<small>${x.time ? `<span class="${dayLate(x) ? 'lt' : ''}">${ic('clock')}${Core.clock(x.time)}</span>` : ''}${x.note ? `<span>${esc(x.note)}</span>` : ''}</small>` : ''}${x.time && x.day === today() && dayLate(x) ? ` <span class="tag r">${T('Time is over')}</span>` : ''}</div>${dayEdit(x)}</li>`;
// A work for tomorrow or later: the work, when it is needed, the comment.
const dayNext = x => U.dy?.id === x.id ? `<li class="wide">${dayForm()}</li>` : H`<li class="dyn ${x.end ? 'd' : ''}" data-k="y${x.id}"><b>${dayTitle(x)}</b><span class="when">${dayWhen(x) ? ic('clock') + dayWhen(x) : ''}</span><span class="dys">${esc(x.note || '')}</span>${dayEdit(x)}</li>`;
// A work of the site whose own date is today or tomorrow: its shooting, its due date or its beginning.
const SOON = {Shooting: 'Shooting', Due: 'Last date', Starts: 'Begins'}, soonAt = r => r.why === 'Shooting' ? Core.clock(r.t.plan?.time) : '';
const siteTitle = r => r.stage ? `<a href="#project-${r.id}">${esc(r.title || T('No name yet'))}</a>` : esc(r.title || T('No name yet')), siteKind = r => esc(Core.show(r.stage ? r.col || r.stage : r.cat));
const dayRun = r => `<li class="dyr" data-k="z${r.uid}${r.id}"><i></i><div><b>${siteTitle(r)}</b><small>${siteKind(r)}${r.why === 'Starts' ? '' : `, ${T(SOON[r.why])}${soonAt(r) ? ' ' + soonAt(r) : ''}`}</small></div></li>`;
const daySoon = r => `<li class="dyn" data-k="e${r.uid}${r.id}"><b>${siteTitle(r)}</b><span class="when">${soonAt(r) ? ic('clock') + soonAt(r) : ''}</span><span class="dys">${T(SOON[r.why])}</span></li>`;
// What is left from before today, a given work or one of the site, with the day it is waiting since.
const dayOld = x => { if (x.day && U.dy?.id === x.id) return `<li class="wide">${dayForm()}</li>`; const site = x.day ? x.r : x, may = x.day ? mayDay(x) : S.giver() || x.uid === S.me.id;
  return `<li class="dyo" data-k="o${x.uid}${x.id}">${x.day ? dayTick(x) : '<i></i>'}<div><b>${x.day ? dayTitle(x) : siteTitle(x)}</b><small><span class="since">${x.from ? T('since {0}', Core.day(x.from)) : T('No date')}</span>${site ? `<span>${siteKind(site)}</span>` : ''}${x.note ? `<span>${esc(x.note)}</span>` : ''}${site?.state === 'run' ? `<span>${T('Running')}</span>` : ''}</small></div>${may ? `<button class="b x" data-a="dynow" data-v="${x.uid} ${x.id}" aria-label="${T('Do “{0}” today', esc(x.title))}">${T('Do it today')}</button>` : ''}${x.day ? dayEdit(x) : ''}</li>`; };
const oldOpen = (uid, old) => U.dyo?.has(uid) || old.some(x => x.day && x.id === U.dy?.id);
const dayOlds = (uid, old) => old.length ? `<div class="dyp"><button class="dypb" data-a="dyold" data-v="${uid}" aria-expanded="${oldOpen(uid, old)}">${T('Earlier pending work')} <b>${nf(old.length)}</b></button>${oldOpen(uid, old) ? `<ul>${old.map(dayOld).join('')}</ul>` : ''}</div>` : '';

// Giving a work, or changing one. A running work is picked with one press; its name then follows the work itself.
function dayForm() {
  const {uid, id} = U.dy, x = S.daily.find(d => d.id === id) || {}, now = U.typed['dy-t'] ?? '', on = U.typed['dy-d'] || x.day || tomorrow(), o = dayOf(uid), run = id ? [] : o.open.filter(r => !o.next.some(n => n.ref === r.id));
  return H`<form class="dyf stack" data-f="daily" data-id="${id || ''}"><label>${id ? T('Work') : uid === S.me.id ? T('What will you do') : T('Work for {0}', esc(first(uid)))}<input id="dy-t" value="${esc(x.title || '')}" required maxlength="300" autocomplete="off" placeholder="Write the work, or pick one below"></label>${run.length ? `<div class="chips">${run.map(r => press(r.id, now && now === r.title, 'dypick', r.title || T('No name yet'))).join('')}</div>` : ''}
<div class="cols"><div class="dyd"><span>For which day</span><div class="chips">${press(today(), on === today(), 'dyday', T('Today'))}${press(tomorrow(), on === tomorrow(), 'dyday', T('Tomorrow'))}</div><input id="dy-d" type="date" value="${on}" min="${x.day && x.day < today() ? x.day : today()}" required aria-label="For which day"></div><label>Needed at what time<input id="dy-h" type="time" value="${esc(x.time || '')}"></label></div>
<label>Comment<input id="dy-n" value="${esc(x.note || '')}" maxlength="500" autocomplete="off" placeholder="For example: finish this one first"></label>
<div class="row sp"><span class="row"><button class="b p">${id ? T('Save') : T('Give the work')}</button><button type="button" class="b" data-a="dyoff">Close</button></span>${id ? H`<button type="button" class="b x red" data-a="dydrop" data-v="${id}">${ic('del')}Delete</button>` : ''}</div></form>`;
}
const dayAdd = (uid, t) => U.dy && !U.dy.id && U.dy.uid === uid ? '' : `<button class="b x dya" data-a="dynew" data-v="${uid}">${ic('plus')}${t}</button>`;

const dayWho = () => S.giver() ? S.people : S.people.filter(u => u.id === S.me.id);
V.daily = () => {
  const give = S.giver(), people = dayWho(), row = u => {
    const o = dayOf(u.id), may = give || u.id === S.me.id, n = Core.sum(S.rows.filter(r => r.uid === u.id && r.done && r.date === today()));
    return H`<section class="dyrow ${u.id === S.me.id ? 'me' : ''}"><a class="dyw" href="#${mURL(u.id)}">${av(u.id)}<span><b>${esc(nm(u))}</b><small>${esc(Core.show(u.designation))}</small></span></a>
<div class="dyt"><h3>Today</h3><ul>${o.now.map(dayNow).join('')}${o.run.map(dayRun).join('')}</ul>${o.now.length + o.run.length ? '' : `<p class="m">${T('Nothing for today yet')}</p>`}${n ? `<small class="dyok">${T('Finished today: {0}', nf(n))}</small>` : ''}</div>
<div class="dym"><h3>Tomorrow</h3><ul>${o.next.map(dayNext).join('')}${o.soon.map(daySoon).join('')}</ul>${o.next.length + o.soon.length || may ? '' : `<p class="m">${T('Nothing given yet')}</p>`}${may ? dayAdd(u.id, T('Add')) : ''}</div>${may && U.dy && !U.dy.id && U.dy.uid === u.id ? dayForm() : ''}${dayOlds(u.id, o.old)}</section>`;
  }, have = people.filter(u => dayOf(u.id).old.length), all = have.length > 0 && have.every(u => U.dyo?.has(u.id));
  return H`<div class="head"><div><h1>Today and tomorrow</h1><p class="m">${Core.weekday(today())}, ${Core.day(today())}</p></div><div class="row noprint">${give && have.length ? `<button class="b" data-a="dyolds" aria-pressed="${all}">${T('Earlier pending work')} <b>${nf(have.reduce((n, u) => n + dayOf(u.id).old.length, 0))}</b></button>` : ''}<button class="b" data-a="dycopy">${ic('copy')}${T('Copy for WhatsApp')}</button></div></div>
<div class="dysheet"><div class="dyh" aria-hidden="true"><span>Name</span><span>${T('Today, {0}', Core.day(today()))}</span><span>${T('Tomorrow, {0}', Core.day(tomorrow()))}</span><span>Needed at</span><span>Comment</span></div>${people.map(row).join('')}</div>`;
};
// On My Work: only one's own part.
function dayCard() {
  const me = S.me.id, o = dayOf(me), old = o.old.filter(x => x.day); // the works of the site have their own list on this page
  return H`<section class="panel dycard"><div class="row sp"><h2>Today and tomorrow</h2><a class="b x" href="#daily">${S.giver() ? T('See the whole team') : T('See all')}</a></div>${o.now.length ? H`<h3>Today</h3><ul>${o.now.map(dayNow).join('')}</ul>` : ''}${o.next.length + o.soon.length ? H`<h3>Tomorrow</h3><ul>${o.next.map(dayNext).join('')}${o.soon.map(daySoon).join('')}</ul>` : ''}${o.now.length + o.next.length + o.soon.length ? '' : `<p class="m">${T('Nothing given yet')}</p>`}${dayOlds(me, old)}${dayAdd(me, T('Add'))}${U.dy && !U.dy.id && U.dy.uid === me ? dayForm() : ''}</section>`;
}
// The whole sheet as a message. Stars make a word bold in WhatsApp.
function dayText() {
  const more = x => [dayWhen(x), x.note].filter(Boolean).join(', '), line = x => `- ${x.title}${more(x) ? ` (${more(x)})` : ''}`, site = r => `- ${r.title} (${[soonAt(r), T(SOON[r.why])].filter(Boolean).join(', ')})`;
  const one = u => { const o = dayOf(u.id), a = [...o.now.filter(x => !x.end).map(line), ...o.run.map(r => r.why === 'Starts' ? `- ${r.title}` : site(r))], b = [...o.next.filter(x => !x.end).map(line), ...o.soon.map(site)]; return a.length + b.length + o.old.length ? [`*${nm(u)}*`, ...(a.length ? [T('Today') + ':', ...a] : []), ...(b.length ? [T('Tomorrow') + ':', ...b] : []), ...(o.old.length ? [`${T('Earlier pending work')}: ${nf(o.old.length)}`] : [])].join('\n') : ''; };
  return [`*${T('Today and tomorrow')}*\n${Core.weekday(today())}, ${Core.day(today())}`, ...dayWho().map(one).filter(Boolean)].join('\n\n');
}
const dyClear = () => { for (const k of ['t', 'd', 'h', 'n']) delete U.typed['dy-' + k]; };
const dyFocus = () => { render(); const t = $('#dy-t'); t?.scrollIntoView({block: 'nearest'}); t?.focus({preventScroll: true}); return 1; };
Object.assign(A, {
  dynew: v => { dyClear(); U.dy = {uid: v}; return dyFocus(); }, dyedit: v => { dyClear(); U.dy = {uid: S.daily.find(x => x.id === v).uid, id: v}; return dyFocus(); }, dyoff: () => { dyClear(); U.dy = null; },
  dyday: v => { U.typed['dy-d'] = v; }, dypick: v => { U.typed['dy-t'] = S.rows.find(r => r.id === v).title; },
  dyold: v => { const s = U.dyo ||= new Set(); s.delete(v) || s.add(v); },
  dyolds: () => { const l = dayWho().filter(u => dayOf(u.id).old.length).map(u => u.id); U.dyo = new Set(l.every(i => U.dyo?.has(i)) ? [] : l); },
  // An earlier work comes into today: a given one is moved, one of the site is given for today.
  dynow: v => {
    const [uid, id] = v.split(' '), x = dayOf(uid).old.find(x => x.id === id); if (!x) return 1;
    if (x.day) run(S.daySet(id, {day: today()}), T('Now under today'), () => S.daySet(id, {day: x.day})); else run(S.dayPut({uid, title: x.title || T('No name yet'), ref: id, day: today()}), T('Now under today'), i => S.dayDrop(i)); return 1;
  },
  dycopy: () => { navigator.clipboard?.writeText(dayText()).then(() => toast(T('Copied. Paste it in the WhatsApp group.')), () => toast(why())); return 1; },
  dydrop: v => { const x = S.daily.find(d => d.id === v); U.dy = null; dyClear(); run(S.dayDrop(v), T('Deleted'), () => S.dayPut(x)); return 1; },
  dydone: (v, e) => {
    const x = S.daily.find(d => d.id === v), on = !x.done, t = x.ref && S.tasks.find(t => t.id === x.ref), own = on && t && !t.isPipeline && t.uid === S.me.id && !Core.isDone(t); if (on) cheer(e);
    if (own) { const was = {status: t.status, date: t.date, month: t.month}; run(Promise.all([S.setWork(t.id, true), S.daySet(v, {done: today()})]), T('Finished and counted for today'), () => Promise.all([S.io.update('tasks', t.id, was), S.daySet(v, {done: ''})])); return 1; }
    run(S.daySet(v, {done: on ? today() : ''}), '').then(r => { if (r && on && !t && x.uid === S.me.id) toast(T('Finished. Count it among your works too?'), () => dayCount(x.title), T('Add it')); }); return 1;
  }
});
// Work that was only typed on the sheet is not counted by itself; this puts its name in the box of My Work.
function dayCount(title) {
  const fill = () => { U.typed['q-t'] = title; render(); $('#q-t')?.focus(); }; if (route().p === 'work') return fill();
  addEventListener('hashchange', fill, {once: true}); go('work');
}
F.daily = async id => {
  const {uid} = U.dy, x = S.daily.find(d => d.id === id), title = val('dy-t'), day = val('dy-d'), r = dayOf(uid).open.find(r => r.title === title); if (!title || !Core.isDate(day)) return;
  const up = {title, day, time: val('dy-h'), note: val('dy-n'), ref: x && x.title === title ? x.ref : r?.id || ''};
  if (x) { if (await run(S.daySet(id, up), T('Saved'))) { U.dy = null; dyClear(); render(); } return; }
  const ok = await run(S.dayPut({uid, ...up}), T('Given to {0}', first(uid)), i => S.dayDrop(i)); if (!ok) return; cheer();
  for (const k of ['t', 'h', 'n']) delete U.typed['dy-' + k]; dyFocus(); // the box stays open for the next one, on the same day
};
document.addEventListener('change', e => { if (e.target.id === 'dy-d') render(); });
// The page is drawn again when a time has passed or a new day has begun.
let dyKey = ''; setInterval(() => {
  if (!S.isIn || document.hidden || !['daily', 'work'].includes(route().p)) return; const k = today() + S.daily.filter(dayLate).map(x => x.id), was = dyKey; if (k === was || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return; dyKey = k; if (was) render();
}, 3e4);
