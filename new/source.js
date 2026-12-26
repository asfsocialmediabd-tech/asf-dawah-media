// What came out of one lecture or long video. Everything here is by choice: a work is never asked where it came from.
const cutFrom = (sel, title, id, attr) => {
  const from = Core.addMonths(today().slice(0, 7), -3), l = Core.alike(title, S.made().filter(s => s.ids.includes(sel) || s.date >= from)).slice(0, 80), on = l.find(s => s.ids.includes(sel));
  return `<select ${attr} aria-label="${T('Cut from')}">${opts([['', T('Not chosen')], ...l.map(s => [s.id, `${s.title} (${Core.day(s.date)})`])], on?.id || '')}</select>`;
};
const fromName = id => S.made().find(s => s.ids.includes(id))?.title || '';
const seesMade = () => full() || ['prod', 'approve', 'publish'].some(S.can);
const mayLink = t => t && (t.isPipeline ? S.can('prod') : t.uid === S.me.id || S.can('others'));
const pieces = s => T('Clips: {0}, others: {1}', nf(s.clips), nf(Core.sum(s.parts) - s.clips));
// The list under a video. `ed` adds the way to join a work to it that is already on the site.
function madeList(s, ed) {
  const near = ed ? S.made().flatMap(x => x.parts.map(p => p.id)) : [], free = ed ? [...new Map(S.rows.filter(r => Core.isCut(r.base || r.cat) && r.title && r.date >= Core.addDays(s.date, -7) && r.date <= Core.addDays(s.date, 75) && !near.includes(r.id) && mayLink(r.t)).map(r => [r.id, {id: r.id, title: r.title, date: r.date}])).values()] : [];
  return H`${s.parts.length ? `<ul>${s.parts.map(p => `<li class="log" data-k="mp${p.id}"><span><b>${esc(p.title)}</b>${many(p)}<br><small>${esc(Core.show(p.cat))} · ${esc(p.uids.map(first).join(', '))} · ${Core.day(p.date)}</small></span>${ed && p.from && mayLink(S.tasks.find(t => t.id === p.id)) ? H`<button class="ib" data-a="unfrom" data-v="${p.id}" aria-label="Take it off this video" title="Take it off this video">${ic('x')}</button>` : ''}</li>`).join('')}</ul>` : H`<p class="m">Nothing has been made from it yet.</p>`}${free.length ? H`<label>Join a work that is already here<select data-join="${s.id}">${opts([['', T('Choose a clip or a card')], ...Core.alike(s.title, free).slice(0, 80).map(w => [w.id, `${w.title} (${Core.day(w.date)})`])], '')}</select></label>` : ''}`;
}
const skipBtn = s => s.clips || !mayLink(S.tasks.find(t => t.id === s.id)) ? '' : `<button class="b" data-a="noclips" data-v="${s.id}">${s.skip ? T('It needs clips after all') : T('No clips needed')}</button>`;
// on the page of a production: what was made from it, or where it was cut from
function madeBox(t) {
  const s = S.made().find(s => s.ids.includes(t.id)), c = catOf(t), src = t.from && S.made().find(s => s.ids.includes(t.from));
  if (s) return H`<section class="panel stack"><div class="row sp"><h2>Made from this video</h2>${s.parts.length ? `<small>${pieces(s)}</small>` : ''}</div>${madeList(s, seesMade())}${skipBtn(s)}</section>`;
  if (Core.isCut(c) && mayLink(t)) return H`<section class="panel stack"><label>${T('Cut from')} ${cutFrom(t.from, ttlOf(t), '', `data-from="${t.id}"`)}</label></section>`;
  return src ? H`<section class="panel"><p>${T('Cut from')}: <b>${esc(src.title)}</b></p></section>` : '';
}
// visitors and members see the list only where there is something to see
const madeShow = id => { const s = S.made().find(s => s.ids.includes(id)); return s?.parts.length ? H`<section><h2>Made from this video</h2>${madeList(s)}</section>` : ''; };

V.lectures = id => {
  if (!seesMade()) return empty(T('This page is for those who look after the productions.'), H`<a class="b p" href="#work">My Work</a>`);
  const ym = ymOf(id), all = S.made().filter(s => s.date.startsWith(ym)), none = s => !s.clips && !s.skip, tab = ['no', 'yes'].includes(U.lt) ? U.lt : '', l = all.filter(s => !tab || (tab === 'no' ? none(s) : s.clips > 0));
  return H`<div class="noprint">${back('production', txt('menu.production'))}</div><div class="head"><div><h1>Lectures and their clips</h1><p class="m">Each long video of the month, with the clips and cards made from it.</p></div>${monthNav('lectures', ym)}</div>
<div class="tabs2" role="group">${[['', 'All', all.length], ['no', 'No clip yet', all.filter(none).length], ['yes', 'Has clips', all.filter(s => s.clips).length]].map(([k, n, c]) => `<button data-a="lt" data-v="${k}" aria-pressed="${tab === k}">${T(n)}<b>${nf(c)}</b></button>`).join('')}</div>
${l.length ? `<div class="stack g6">${l.map(s => `<details class="panel lec" data-d="l${s.id}" data-k="l${s.id}"><summary><span><b>${esc(s.title)}</b><small>${esc(Core.show(s.cat))} · ${Core.day(s.date)} · ${esc(s.uids.map(first).join(', '))}</small></span>${s.parts.length ? `<span class="tag">${pieces(s)}</span>` : s.skip ? `<small>${T('No clips needed')}</small>` : `<span class="tag q">${T('No clip yet')}</span>`}</summary><div class="stack">${madeList(s, 1)}<div class="row">${skipBtn(s)}${s.pipe ? H`<a class="b" href="#project-${s.id}">See it</a>` : ''}</div></div></details>`).join('')}</div>` : empty(tab === 'no' ? T('Every long video of this month has a clip.') : T('No long video in this month.'))}`;
};
Object.assign(A, {
  lt: v => { U.lt = v; },
  noclips: v => { const t = S.tasks.find(t => t.id === v), was = !!t.noClips; run(S.patchWork(v, {noClips: !was}), T('Saved'), () => S.patchWork(v, {noClips: was})); return 1; },
  unfrom: v => { const was = S.tasks.find(t => t.id === v).from; run(S.patchWork(v, {from: ''}), T('Taken off'), () => S.patchWork(v, {from: was})); return 1; }
});
// joining: from the video's side, or from the clip's
const join = (id, from) => { const was = S.tasks.find(t => t.id === id)?.from || ''; run(S.patchWork(id, {from}), T('Saved'), () => S.patchWork(id, {from: was})); };
document.addEventListener('change', e => { const t = e.target, d = t.dataset; if (d.join && t.value) join(t.value, d.join); if ('from' in d) join(d.from, t.value); if (t.id === 'q-f') { U.d.from = t.value; redo('q-m', entryMeta()); } });
