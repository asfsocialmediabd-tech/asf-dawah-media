// One's own small work: one line to write, everything else is filled in from earlier work and can be changed with a tap.
const ownRows = uid => S.rows.filter(r => r.uid === uid && !r.k && r.title).sort((a, b) => (b.t.createdAt || b.date).localeCompare(a.t.createdAt || a.date));
// the lines as they will be saved: what was chosen by hand wins over the guess
function lines() {
  const d = U.d, l = Core.parseLines(U.typed['q-t'] || ''), mine = ownRows(S.me.id).slice(0, 300).map(r => ({...r, cat: Core.pickOf(r.cat, r.title, cats())}));
  return l.map(x => {
    const g = Core.guess(x.title, mine, ownCats()), plat = d.platSet ? d.plat : platList(g.row?.t.platform);
    return {title: x.title, qty: x.qty > 1 ? x.qty : l.length === 1 ? d.qty : 1, cat: d.catSet ? d.cat : g.cat, date: d.dateSet || x.ago === undefined ? d.date : Core.addDays(today(), -x.ago), status: d.status !== 'Completed' || x.open ? 'Ongoing' : 'Completed', platform: plat.join(', '), plat, link: '', ...(d.start && d.status === 'Completed' && !x.open && d.start < (d.dateSet || x.ago === undefined ? d.date : Core.addDays(today(), -x.ago)) ? {start: d.start} : {}), ...(d.from && Core.isCut(d.catSet ? d.cat : g.cat) ? {from: d.from} : {})};
  });
}
const dayName = d => d === today() ? T('Today') : d === Core.addDays(today(), -1) ? T('Yesterday') : Core.day(d);
// Work that is already on the production sheet with this person's name must not be counted twice.
const doubles = l => l.map(x => ({x, hit: Core.onSheet(x.title, S.me.id, S.tasks, S.users, x.date)})).filter(d => d.hit && !(d.hit.how === 'like' && U.d.fine?.includes(Core.norm(d.x.title))));
function entryMeta() {
  const l = lines(), x = l[0]; if (!x && !U.pick) return '';
  const y = x || {cat: U.d.catSet ? U.d.cat : usedCats(S.me.id)[0], qty: U.d.qty, date: U.d.date, status: U.d.status, plat: U.d.plat}, more = l.length > 1, kinds = [...new Set(l.map(i => i.cat))], n = l.reduce((a, i) => a + i.qty, 0);
  const chip = (k, n, v, on) => `<button type="button" data-a="pick" data-v="${k}" aria-expanded="${U.pick === k}" class="${on ? 'set' : ''}"><small>${T(n)}</small>${esc(v)}</button>`;
  const dup = l.find(i => S.rows.some(r => r.uid === S.me.id && !r.k && r.date === i.date && r.title === i.title));
  const picker = {
    cat: () => `<div class="chips">${usedCats(S.me.id).map(c => press(c, !more && c === y.cat, 'cat')).join('')}</div>`,
    date: () => H`<div class="chips">${[0, 1, 2, 3].map(k => Core.addDays(today(), -k)).map(d => press(d, d === y.date, 'date', dayName(d))).join('')}<label class="in">Another day<input id="q-d" type="date" max="${today()}" value="${y.date}"></label></div>${y.status === 'Completed' ? H`<label class="in beg">Took several days? It began on<input id="q-b" type="date" max="${Core.addDays(y.date, -1)}" value="${U.d.start || ''}"></label>` : H`<p class="m">This is the day it began. The day you mark it finished becomes its last day.</p>`}`,
    plat: () => platChips(y.plat, 'plat'), link: () => H`<label>Link of the work<input id="q-l" type="url" placeholder="https://" autocomplete="off"></label>`,
    from: () => H`<label>Which long video was it cut from? You can leave this.${cutFrom(U.d.from, x?.title || '', 'q-f', 'id="q-f"')}</label>`
  }[U.pick];
  return H`<div class="meta">${chip('cat', 'Category', more && kinds.length > 1 ? N(kinds.length, 'kind') : Core.show(y.cat), U.d.catSet)}${more ? `<span class="tot">${T('{0} names, {1} in total', nf(l.length), nf(n))}</span>` : H`<div class="step"><button type="button" data-a="qty" data-v="-1" aria-label="One less">−</button><output>${nf(y.qty)}</output><button type="button" data-a="qty" data-v="1" aria-label="One more">+</button></div>`}${chip('date', y.status === 'Completed' ? 'Date' : 'Began on', (y.start ? Core.day(y.start) + ' – ' : '') + dayName(y.date), U.d.dateSet || y.start)}<button type="button" data-a="flip"><small>Status</small>${y.status === 'Completed' ? T('Completed') : T('Running')}</button>${chip('plat', 'Platform', y.plat.length ? (y.plat.length > 1 ? nf(y.plat.length) : Core.show(y.plat[0])) : T('None'), U.d.platSet)}${chip('link', 'Link', val('q-l') || U.typed['q-l'] ? T('Given') : T('None'))}${l.some(i => Core.isCut(i.cat)) && S.made().length ? chip('from', 'Cut from', (U.d.from && fromName(U.d.from).slice(0, 28)) || T('Not chosen'), U.d.from) : ''}</div>${picker ? `<div class="picker">${picker()}</div>` : ''}${U.pick === 'cat' || l.some(i => Core.ofLost(i.title)) ? H`<p class="m lostn">The main Lost Sunnah episode is counted from the Production sheet. A clip cut from it goes to Shorts.</p>` : ''}${doubles(l).map(({x, hit}) => hit.how === 'same' ? H`<div class="dup"><p>${T('“{0}” is already on the production sheet in your name. It is counted from there, so it will not be added again.', esc(x.title))}</p><a class="b" href="#project-${hit.t.id}">See it</a></div>` : H`<div class="dup"><p>${T('The production sheet has “{0}” in your name. Is “{1}” the same work?', esc(ttlOf(hit.t)), esc(x.title))}</p><button type="button" class="b" data-a="dupsame" data-v="${esc(x.title)}">Yes, the same</button><button type="button" class="b p" data-a="dupnew" data-v="${esc(Core.norm(x.title))}">No, different work</button></div>`).join('')}${dup ? `<p class="warn">${T('“{0}” is already there on this day. Adding it again counts it twice.', esc(dup.title))}</p>` : ''}`;
}
function entry(open) {
  const seen = new Set(), rec = [];
  for (const r of ownRows(S.me.id)) { const next = Core.nextTitle(r.title), t = next || r.title, k = (next ? t.replace(/[\d০-৯]+$/, '') : t) + r.cat; if (seen.has(k)) continue; seen.add(k); rec.push([r.id, t, r.cat]); if (rec.length === 5) break; }
  return H`<form class="qe" data-f="add"><div class="q1"><textarea id="q-t" rows="1" class="grow" placeholder="${esc(txt('work.ask'))}" aria-label="${esc(txt('work.ask'))}" enterkeyhint="done"></textarea><button class="b p lg">${ic('plus')}Add</button></div><div id="q-m">${entryMeta()}</div>
${rec.length ? H`<div class="chips rec"><span>Again:</span>${rec.map(([id, t, c]) => `<button type="button" data-a="again" data-v="${id}" title="${esc(Core.show(c))}">${esc(t)}</button>`).join('')}</div>` : ''}${open ? H`<small>Many works at once? Paste them, one on each line. A number at the end, as in “Photocard x3”, sets the quantity.</small>` : ''}</form>`;
}
// The sheet row came after the person's own entry and the names are only close: ask once.
function twins() {
  const from = Core.addDays(today(), -45), l = S.tasks.filter(t => !t.isPipeline && !t.notDup && t.uid === S.me.id && (t.date || '') >= from).map(t => ({t, hit: Core.onSheet(t.title, S.me.id, S.tasks, S.users, t.date)})).filter(x => x.hit?.how === 'like').slice(0, 2);
  return l.map(({t, hit}) => H`<div class="dup" data-k="d${t.id}"><p>${T('The production sheet has “{0}” in your name. Is “{1}” the same work?', esc(ttlOf(hit.t)), esc(Core.cleanTitle(t.title)))}</p><button class="b" data-a="twinsame" data-v="${t.id}">Yes, the same</button><button class="b p" data-a="twinnew" data-v="${t.id}">No, different work</button></div>`).join('');
}
