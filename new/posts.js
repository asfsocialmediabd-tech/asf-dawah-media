// How many videos went out on which page and channel. Kept apart from works on purpose: one number for each page, once a day,
// never in the totals of the person, the team or the home page. It is seen by the team only, inside the month of whoever keeps it.
const postId = (uid, ym) => `${uid}_${ym}`, postSum = (uid, ym) => Core.postSum(S.posts[postId(uid, ym)]);
const postN = x => T('{0} videos, {1} posts', nf(x.v), nf(x.n));
const siteMark = s => { const b = BRANDS.find(b => b[1] === (s === 'FB Channel' ? 'Facebook' : s)); return b ? `<svg viewBox="0 0 24 24" aria-hidden="true" style="color:${b[2]}"><path fill="currentColor" d="${b[3]}"/></svg>` : ic('play'); };
// The same page name stands once, with its sites beside it. Names are compared in Bangla, as they were not always typed alike.
const postGroups = l => [...l.reduce((m, p) => { const k = Core.nameIn('bn', p.n); return m.set(k, [...(m.get(k) || []), p]); }, new Map()).values()];
const pagesNow = () => S.settings.pubPages.filter(p => !p.off), pageSay = p => `${Core.show(p.n)}, ${Core.show(p.s)}`;
const postDay = (uid, d) => S.posts[postId(uid, d.slice(0, 7))]?.days?.[d.slice(8)];
// the last day before this one that has numbers, in the same month or the one before
const postLast = d => [d.slice(0, 7), Core.addMonths(d.slice(0, 7), -1)].flatMap(ym => Core.postSum(S.posts[postId(S.me.id, ym)]).days.map(x => `${ym}-${x.d}`)).filter(x => x < d).sort().pop();
const postClear = () => { for (const k of Object.keys(U.typed)) if (k.startsWith('po-')) delete U.typed[k]; };
const postNum = s => Math.min(999, parseInt(Core.en(s).replace(/\D/g, ''), 10) || 0);
const postTyped = () => pagesNow().reduce((n, p) => n + postNum(val('po-' + p.k)), 0);

// One small table for one day: the new videos, then a number for each page. A page left empty had nothing.
function postForm() {
  const d = U.po, was = postDay(S.me.id, d), last = postLast(d), yes = Core.addDays(today(), -1), v = n => n ? nf(n) : '', box = (id, n, label) => `<input id="po-${id}" inputmode="numeric" autocomplete="off" maxlength="3" value="${v(n)}" placeholder="–" aria-label="${esc(label)}">`;
  return H`<form class="pof stack" data-f="posts"><div class="row"><div class="chips sm">${press(today(), d === today(), 'poday', T('Today'))}${press(yes, d === yes, 'poday', T('Yesterday'))}</div><label class="in">Another day<input id="po-d" type="date" max="${today()}" value="${d}"></label>${last ? `<button type="button" class="b" data-a="posame" data-v="${last}">${ic('copy')}${last === Core.addDays(d, -1) ? T('Same as the day before') : T('Same as {0}', Core.day(last))}</button>` : ''}</div>
<label class="pov"><span>${T('How many new videos')}<small>${T('One video on five pages is one video and five posts')}</small></span>${box('v', was?.v, T('How many new videos'))}</label>
<div class="pog">${postGroups(pagesNow()).map(g => `<fieldset><legend>${esc(Core.show(g[0].n))}</legend>${g.map(p => `<label>${siteMark(p.s)}<span>${esc(Core.show(p.s))}</span>${box(p.k, was?.p?.[p.k], pageSay(p))}</label>`).join('')}</fieldset>`).join('')}</div>
<div class="row sp"><span class="row"><button class="b p">Save</button><button type="button" class="b" data-a="pooff">Close</button></span><b id="po-n">${postTotal(Object.values(was?.p || {}).reduce((a, n) => a + n, 0))}</b></div></form>`;
}
const postTotal = n => T('{0} posts in all', nf(n));
// On My Work: one line, which opens the table.
function postCard() {
  if (!S.can('posts')) return ''; const me = S.me.id, id = postId(me, today().slice(0, 7)), x = postDay(me, today()), ready = S.posts[id] !== undefined;
  return H`<section class="panel pocard"><div class="row sp"><div><h2>Published today</h2><p class="m">${!ready ? T('Opening…') : x ? postN(Core.postSum({days: {x}})) : T('Not written yet')}</p></div><span class="row"><a class="b x" href="#posts-${me}">${T('This month')}</a>${U.po || !ready ? '' : `<button class="b ${x ? '' : 'p'}" data-a="poopen" data-v="${today()}">${x ? T('Change') : T('Write the numbers')}</button>`}</span></div>${U.po && ready ? postForm() : ''}</section>`;
}
// In somebody's month: only the total. The pages and channels are one press further in.
function postLine(uid, ym) {
  if (!S.isIn || !S.poster(uid)) return ''; const x = postSum(uid, ym); if (!x.v && !x.n && uid !== S.me.id) return '';
  return H`<a class="b noprint" href="#posts-${uid}-${ym}">${T('Published: {0}', postN(x))}${ic('next')}</a>`;
}

V.posts = x => {
  const uid = x.replace(/-\d{4}-\d\d$/, ''), u = S.user(uid), ym = ymOf(x); if (!u || !S.poster(uid)) return empty(T('Nothing here.'));
  const id = postId(uid, ym), me = uid === S.me.id && S.can('posts'), o = postSum(uid, ym), all = S.settings.pubPages, known = new Set(all.map(p => p.k)), had = all.filter(p => o.pages[p.k]), lost = Object.entries(o.pages).filter(([k]) => !known.has(k)).reduce((n, [, v]) => n + v, 0), top = Math.max(1, ...Object.values(o.pages));
  const head = H`${back(mURL(uid, '', ym), nm(u))}<div class="head"><div><h1>${T('Published by {0}', esc(nm(u)))}</h1><p class="m">This count stands apart. It is not part of the works of the month.</p></div>${monthNav('posts-' + uid, ym)}</div>`; if (S.posts[id] === undefined) return head + H`<p class="m">Opening…</p>`;
  const detail = d => { const day = S.posts[id].days[d.d], l = all.filter(p => day.p?.[p.k]); return `<details data-d="po${d.d}"><summary><b>${Core.day(`${ym}-${d.d}`)}</b> <small>${postN(d)}</small></summary><ul class="pol">${l.map(p => `<li>${siteMark(p.s)}<span>${esc(pageSay(p))}</span><b>${nf(day.p[p.k])}</b></li>`).join('')}</ul>${me ? `<button class="b x" data-a="poopen" data-v="${ym}-${d.d}">${ic('edit')}${T('Change')}</button>` : ''}</details>`; };
  return H`${head}<div class="stack g20"><section class="panel"><div class="row sp"><div class="row pot"><div class="cnt"><b>${nf(o.v)}</b><span>${T('videos')}</span></div><div class="cnt"><b>${nf(o.n)}</b><span>${T('posts')}</span></div></div>${me && !U.po ? `<button class="b p" data-a="poopen" data-v="${ym === today().slice(0, 7) ? today() : `${ym}-${daysIn(ym)}`}">${ic('plus')}${T('Write the numbers')}</button>` : ''}</div>${me && U.po ? postForm() : ''}</section>
${o.n ? H`<div class="po2"><section class="panel"><h2>On which page</h2>${postGroups(had).map(g => `<h3 class="dh">${esc(Core.show(g[0].n))} <small>${nf(g.reduce((n, p) => n + o.pages[p.k], 0))}</small></h3><ul class="pol">${g.map(p => `<li>${siteMark(p.s)}<span>${esc(Core.show(p.s))}</span><i style="--w:${o.pages[p.k] / top}"></i><b>${nf(o.pages[p.k])}</b></li>`).join('')}</ul>`).join('')}${lost ? `<p class="m">${T('Other pages: {0}', nf(lost))}</p>` : ''}</section><section class="panel"><h2>On which day</h2>${o.days.map(detail).reverse().join('')}</section></div>` : `<p class="m">${T('Nothing is written for this month.')}</p>`}
${S.isSuper ? H`<details class="panel" data-d="popages"><summary><b>List of pages and channels</b> <small>${nf(pagesNow().length)}</small></summary><ul class="pol">${pagesNow().map(p => `<li>${siteMark(p.s)}<span>${esc(pageSay(p))}</span><button class="ib" data-a="popdel" data-v="${esc(p.k)}" aria-label="${T('Delete: {0}', esc(pageSay(p)))}">${ic('del')}</button></li>`).join('')}</ul><form class="cols" data-f="popage"><label>Name of the page<input id="pp-n" list="pp-l" required maxlength="60" autocomplete="off"></label><datalist id="pp-l">${[...new Set(pagesNow().map(p => Core.show(p.n)))].map(n => `<option value="${esc(n)}"></option>`).join('')}</datalist><label>On which site<select id="pp-s">${opts(Core.SITES, 'Facebook')}</select></label><button class="b p">Add</button></form></details>` : ''}</div>`;
};
Object.assign(A, {
  poopen: v => { postClear(); U.po = v; }, pooff: () => { postClear(); U.po = ''; }, poday: v => { U.po = v; delete U.typed['po-d']; },
  posame: v => { const x = postDay(S.me.id, v); U.typed['po-v'] = x.v ? nf(x.v) : ''; for (const p of pagesNow()) U.typed['po-' + p.k] = x.p?.[p.k] ? nf(x.p[p.k]) : ''; render(); redo('po-n', postTotal(postTyped())); return 1; },
  popdel: v => { const old = S.settings.pubPages; run(S.saveSettings({pubPages: old.map(p => p.k === v ? {...p, off: true} : p)}, 'Changed the list of pages'), T('Deleted. The numbers written before stay.'), () => S.saveSettings({pubPages: old}, 'Changed the list of pages')); return 1; }
});
Object.assign(F, {
  async posts() {
    const d = U.po, was = postDay(S.me.id, d), day = {v: postNum(val('po-v')), p: {...was?.p}}; if (!Core.isDate(d) || d > today()) return toast(T('Choose a day that has come'));
    for (const p of pagesNow()) { const n = postNum(val('po-' + p.k)); if (n) day.p[p.k] = n; else delete day.p[p.k]; } // what stands on a page that left the list is kept
    const empty = !day.v && !Object.keys(day.p).length; if (empty && !was) return toast(T('Write at least one number'));
    // the names are fixed at the first saving, so that a change of the links on the home page never changes what was counted
    if (S.isSuper && !S.raw.pubPages) await S.saveSettings({pubPages: S.settings.pubPages}, 'Changed the list of pages').catch(() => {});
    if (await run(S.postPut(d, empty ? null : day), T('Saved'), () => S.postPut(d, was || null))) { postClear(); U.po = ''; if (!empty) cheer(); render(); }
  },
  popage() {
    const name = val('pp-n'), s = val('pp-s'), l = S.settings.pubPages, known = l.find(p => Core.same(Core.show(p.n)) === Core.same(name)), n = known?.n || name, k = Core.pageKey(n, s), had = l.find(p => p.n === n && p.s === s); if (!n) return;
    if (had && !had.off) return toast(T('It is already there')); U.typed = {}; run(S.saveSettings({pubPages: had ? l.map(p => p === had ? {k: p.k, n, s} : p) : [...l, {k, n, s}]}, 'Changed the list of pages'), T('Saved'), () => S.saveSettings({pubPages: l}, 'Changed the list of pages'));
  }
});
document.addEventListener('input', e => { if (e.target.id?.startsWith('po-') && e.target.id !== 'po-d') redo('po-n', postTotal(postTyped())); });
document.addEventListener('change', e => { if (e.target.id === 'po-d' && Core.isDate(e.target.value) && e.target.value <= today()) { U.po = e.target.value; delete U.typed['po-d']; render(); } });
