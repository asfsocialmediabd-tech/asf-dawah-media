// The Google Sheet: the two things the site gives to the foundation's monthly sheet, each copied with one button and pasted by hand.
// One is the sheet's column "এ মাস", F9 to F33. The other is who did what, all of it in the box A84. The site never touches the sheet.
const FIRST = '2026-12', ROW0 = 9, NUMS = 'F9', TEAM = 'A84'; // FIRST: the first month reported this way
const bnMonth = ym => { const now = Lang.now; Lang.now = 'bn'; const m = Core.monthName(ym); Lang.now = now; return m; };
const isNum = k => /^F\d+$/.test(k), restSay = o => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${Core.nameIn('bn', k)} ${Core.bn(n)}`).join(', ');
// Every box as the site fills it: F9 to F33, and a line for each member. What was written by hand is laid over it.
function repAuto(ym) {
  const c = {}, m = Core.stats(S.rows, ym).members; Core.report(S.rows, ym).rows.forEach((n, i) => { c['F' + (ROW0 + i)] = n; });
  for (const [u, x] of Object.entries(m)) c['m_' + u] = `${S.user(u)?.name || nameOf(u)} (${Core.bn(x.total)}টি): ${restSay(x.cats)}।`;
  return c;
}
const repCells = ym => { const own = S.reports[ym]?.cells || {}; return {...repAuto(ym), ...Object.fromEntries(Object.entries(own).filter(([k]) => isNum(k) || k.startsWith('m_')))}; };
const repPeople = ym => Object.entries(Core.stats(S.rows, ym).members).sort((a, b) => b[1].total - a[1].total).map(x => x[0]);
// The month just ended is asked for until the 20th; after that the running month is shown, as far as it has come.
const repMonth = () => { const now = today().slice(0, 7), prev = Core.addMonths(now, -1); return +today().slice(8) <= 20 && prev >= FIRST ? prev : now; };
const repSoon = ym => ym === today().slice(0, 7) ? `<p class="m">${T('So far, up to {0}. On {1} the whole month is here.', Core.day(today()), Core.day(Core.addMonths(ym, 1) + '-01'))}</p>` : '';
const typedRows = Core.KPIS.map((k, i) => [k, 'F' + (ROW0 + i)]).filter(([k], i) => !k.cats.length && i < Core.KPIS.length - 1);
const repBox = (ym, c, k, n, need) => `<input id="g-${k}" data-gc="${ym}|${k}" class="cell ${k in (S.reports[ym]?.cells || {}) ? 'hand' : ''} ${need && c[k] === '' ? 'need' : ''}" value="${esc(nf(c[k]))}" aria-label="${esc(n)}" inputmode="decimal" autocomplete="off">`;
const repTyped = (ym, c) => typedRows.map(([k, id]) => `<label>${esc(k.name)}${repBox(ym, c, id, k.name, 1)}</label>`).join('');
const copyNums = ym => `<button class="b p" data-a="gcopy" data-v="${ym}|nums">${ic('copy')}${T('Copy the numbers')}<em>${NUMS}</em></button>`, copyTeam = ym => `<button class="b p" data-a="gcopy" data-v="${ym}|team">${ic('copy')}${T('Copy who did what')}<em>${TEAM}</em></button>`;
const sheetLink = () => { const l = Core.link(S.reports.setup?.link || ''); return l ? `<a class="b" href="${esc(l)}" target="_blank" rel="noopener">${ic('sheet')}${T('Open the Google Sheet')}</a>` : ''; };

// On My Work, for the Media Director and the super admin.
const repCard = () => {
  if (!S.can('report')) return ''; const ym = repMonth(), c = repCells(ym);
  return H`<section class="panel stack gcard"><div class="row sp"><h2>${T('Google Sheet: {0}', Core.monthName(ym))}</h2><a class="b x" href="#gsheet-${ym}">See and change</a></div>${repSoon(ym)}<div class="cols3">${repTyped(ym, c)}</div><div class="row">${copyNums(ym)}${copyTeam(ym)}</div></section>`;
};

V.gsheet = id => {
  const ym = /^\d{4}-\d\d$/.test(id) ? id : repMonth(), r = Core.report(S.rows, ym), c = repCells(ym), last = Core.KPIS.length - 1, rest = restSay(r.rest);
  // the kinds of the site that went into a row, where that is not plain from its name
  const from = i => { const l = Object.entries(r.from[i] || {}); return l.length > 1 || (l.length && !Core.same(Core.KPIS[i].name).startsWith(Core.same(l[0][0]))) ? `<small>${esc(restSay(r.from[i]))}</small>` : ''; };
  const rows = Core.KPIS.map((k, i) => { const id2 = 'F' + (ROW0 + i); return `<li class="${i === last ? 'gsum' : ''}"><i>${nf(ROW0 + i)}</i><span><b>${esc(k.name)}</b>${i === last ? (rest ? `<small>${T('Of these, without a row of their own in the sheet: {0}', esc(rest))}</small>` : '') : from(i)}</span>${repBox(ym, c, id2, k.name, !k.cats.length && i < last)}</li>`; }).join('');
  const people = repPeople(ym);
  return H`${back('work', txt('nav.work'))}<div class="head"><h1>Google Sheet</h1>${monthNav('gsheet', ym)}</div>
<div class="row sp">${repSoon(ym) || '<span></span>'}${sheetLink()}</div>
<div class="g2x"><section class="panel stack gpart"><div class="row sp"><h2>The numbers of the month</h2>${copyNums(ym)}</div><p class="m">${T('In the sheet, click the box {0} once and paste (Ctrl + V). All 25 rows fill in.', `<b>${NUMS}</b>`)}</p><ol class="gl">${rows}</ol></section>
<section class="panel stack gpart"><div class="row sp"><h2>Who did what</h2>${people.length ? copyTeam(ym) : ''}</div><p class="m">${T('In the sheet, double-click the box {0}, press Ctrl + A, then paste (Ctrl + V).', `<b>${TEAM}</b>`)}</p>${people.length ? `<div class="gm">${people.map(u => { const k = 'm_' + u; return `<div>${av(u)}<textarea id="g-${k}" data-gc="${ym}|${k}" class="cell grow ${k in (S.reports[ym]?.cells || {}) ? 'hand' : ''}" rows="2" aria-label="${esc(nameOf(u))}">${esc(c[k])}</textarea></div>`; }).join('')}</div>` : `<p class="m">${T('No completed work this month.')}</p>`}</section></div>`;
};
const repNums = c => Core.KPIS.map((_, i) => Core.en(c['F' + (ROW0 + i)] ?? '').trim()).join('\n');
const repTeam = (ym, c) => [`টিম মেম্বার কন্ট্রিবিউশন, ${bnMonth(ym)}`, ...repPeople(ym).map(u => c['m_' + u].replace(/\s*\n\s*/g, ' ')).filter(Boolean)];
Object.assign(A, {
  gcopy: v => {
    const [ym, what] = v.split('|'), c = repCells(ym), lack = typedRows.filter(([, k]) => String(c[k]) === '').map(([k]) => k.name), l = repTeam(ym, c);
    // the lines of the members belong in one box: as a table of one cell they stay together also when somebody pastes without opening the box
    const all = what === 'nums' ? navigator.clipboard.writeText(repNums(c)) : window.ClipboardItem ? navigator.clipboard.write([new ClipboardItem({'text/plain': new Blob([l.join('\n')], {type: 'text/plain'}), 'text/html': new Blob([`<table><tbody><tr><td>${l.map(esc).join('<br>')}</td></tr></tbody></table>`], {type: 'text/html'})})]) : navigator.clipboard.writeText(l.join('\n'));
    all.then(() => toast(what !== 'nums' ? T('Copied. In the sheet double-click {0}, press Ctrl + A and paste.', TEAM) : lack.length ? T('Copied, but still empty: {0}', lack.join(', ')) : T('Copied. In the sheet click {0} and paste.', NUMS)), () => toast(why())); return 1;
  }
});
// A changed box is kept; a box that says the same as the site, or that was emptied, goes back to the site's own.
document.addEventListener('change', e => {
  const at = e.target.dataset?.gc; if (!at) return; const [ym, k] = at.split('|'), v = isNum(k) ? Core.en(e.target.value).replace(/,/g, '').trim() : e.target.value.trim(), own = String(repAuto(ym)[k] ?? ''); delete U.typed[e.target.id];
  run(S.repSet(ym, {[k]: v === own || !v ? null : v}), '');
});
