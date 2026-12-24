// "Send to the Google Sheet": the monthly report laid out like the media team's part of the foundation's sheet.
// The site fills in what it knows, every box can be changed, and each part is copied and pasted by hand. The site never touches the sheet.
const FIRST = '2026-12'; // the first month reported this way
const ROW0 = 9, bnMonth = ym => { const now = Lang.now; Lang.now = 'bn'; const m = Core.monthName(ym); Lang.now = now; return m; };
const isNum = k => /^[DEF](9|[12]\d|3[0-3])$/.test(k), digits = k => isNum(k) || /^[B-G](8[7-9]|9\d|1\d\d)$/.test(k) || /^C(5[2-9]|6[0-8])$/.test(k); // boxes that hold a number
// what the sheet itself had for the month before the first one: targets and results, in the order of the rows
const repBase = () => { const b = S.reports.setup; return b?.base ? {month: b.month, rows: b.base.split(';').map(x => x.split('/').map(y => y.trim()))} : null; };
const repSaved = ym => { const r = S.reports[ym]; return r?.kept || null; };
// Every box as the site would fill it. What was written by hand is laid over it.
function repAuto(ym, deep = 0) {
  const c = {}, r = Core.report(S.rows, ym), prev = Core.addMonths(ym, -1), base = repBase(), old = repSaved(prev) || (S.reports[prev] && deep < 14 ? repCells(prev, deep + 1) : null), was = old ? null : base?.month === prev ? base.rows : null, count = !old && !was ? Core.report(S.rows, prev).rows : null;
  c.H3 = bnMonth(ym); c.H4 = today().split('-').reverse().join('/'); c.C5 = old?.C5 || nm(S.me);
  Core.KPIS.forEach((k, i) => { const n = ROW0 + i; c['F' + n] = r.rows[i]; c['E' + n] = old ? old['F' + n] : was ? was[i]?.[1] : count[i]; c['D' + n] = old?.['D' + n] || base?.rows[i]?.[0] || ''; });
  const rest = Object.entries(r.rest).sort((a, b) => b[1] - a[1]); c['J' + (ROW0 + Core.KPIS.length - 1)] = rest.length ? `এর মধ্যে ${rest.map(([k, n]) => `${Core.nameIn('bn', k)} ${Core.bn(n)}টি`).join(', ')}` : '';
  // the plan of this month against what became of it: seven lines in the sheet, whatever is more goes in the last one
  const say = x => x.t + (x.n > 1 ? ` (${Core.bn(x.d || 0)}/${Core.bn(x.n)})` : ''), st = x => Core.planDone(x) ? 'হয়েছে' : (x.d || 0) > 0 ? 'আংশিক' : 'হয়নি', done = Core.planList(S.sharedPlan(ym)), fit = done.length > 7 ? [...done.slice(0, 6), done.slice(6)] : done;
  fit.forEach((x, i) => { const l = [].concat(x); c['B' + (43 + i)] = l.map(say).join('; '); c['C' + (43 + i)] = l.every(Core.planDone) ? 'হয়েছে' : l.some(y => st(y) !== 'হয়নি') ? 'আংশিক' : 'হয়নি'; });
  const next = Core.planList(S.sharedPlan(Core.addMonths(ym, 1))), fit2 = next.length > 17 ? [...next.slice(0, 16), next.slice(16)] : next;
  fit2.forEach((x, i) => { const l = [].concat(x), n = 52 + i; c['B' + n] = l.map(y => y.t).join('; '); c['C' + n] = l.length === 1 ? x.n || 1 : l.reduce((a, y) => a + (y.n || 1), 0); c['E' + n] = [...new Set(l.map(y => y.uid && S.user(y.uid) ? nm(S.user(y.uid)) : '').filter(Boolean))].join(', '); c['H' + n] = l.length === 1 && x.due ? x.due.split('-').reverse().join('/') : ''; });
  // who did what, a line for each member
  ['নাম', 'মোট', 'ভিডিও', 'ডিজাইন', 'শুটিং', 'লেখা', 'অন্যান্য'].forEach((h, i) => c['ABCDEFG'[i] + 86] = h);
  repPeople(r).forEach(([u, p], i) => [nameOf(u), p.total, p.video, p.design, p.shoot, p.write, p.other].forEach((v, j) => c['ABCDEFG'[j] + (87 + i)] = v || (j ? '-' : '')));
  return c;
}
const repPeople = r => Object.entries(r.people).sort((a, b) => b[1].total - a[1].total);
const repCells = (ym, deep = 0) => repSaved(ym) || {...repAuto(ym, deep), ...S.reports[ym]?.cells};
// The month to open: the one just ended until its report is sent, for the first half of a month.
const repDue = () => { const prev = Core.addMonths(today().slice(0, 7), -1); return S.can('report') && S.loaded.reports && prev >= FIRST && !S.reports[prev]?.sent ? prev : ''; };
const repAsk = () => { const ym = repDue(); return ym ? H`<section class="ask row sp"><div><h2>${T('The report of {0} is ready', Core.monthName(ym))}</h2><p>Look at the numbers, copy them and paste them in the Google Sheet.</p></div><a class="b p" href="#admin-gsheet-${ym}">Open the report</a></section>` : ''; };

ADM.gsheet = x => {
  const now = today().slice(0, 7), ym = /^\d{4}-\d\d$/.test(x) ? x : (+today().slice(8) <= 15 && repDue()) || now, rep = S.reports[ym], sent = rep?.sent, c = repCells(ym), hand = rep?.cells || {}, link = Core.link(S.reports.setup?.link || ''), off = sent ? 'readonly' : '';
  const box = (k, o = {}) => { const v = digits(k) ? nf(c[k] ?? '') : c[k] ?? '', cls = `${!sent && k in hand ? 'hand' : ''} ${o.need && v === '' ? 'need' : ''}`; return o.long ? `<textarea id="g-${k}" data-gc="${ym}|${k}" class="cell grow ${cls}" rows="${o.rows || 1}" aria-label="${esc(o.n || k)}" ${off}>${esc(v)}</textarea>` : `<input id="g-${k}" data-gc="${ym}|${k}" class="cell ${cls}" value="${esc(v)}" aria-label="${esc(o.n || k)}" ${isNum(k) ? 'inputmode="decimal"' : ''} autocomplete="off" ${off}>`; };
  const copy = (range, label, big) => `<button class="b ${big ? 'p' : ''}" data-a="gcopy" data-v="${ym}|${range}">${ic('copy')}${label}<em>${range.split(':')[0]}</em></button>`;
  const part = (n, h, buttons, body, hint = '') => `<section class="panel stack gpart"><div class="row sp"><h2><i>${nf(n)}</i>${h}</h2><div class="row">${buttons}</div></div>${hint ? `<p class="m">${hint}</p>` : ''}${body}</section>`;
  const rows = (from, n) => Array.from({length: n}, (_, i) => from + i), shown = (from, max, least, col = 'B') => { let last = from + least - 1; for (const r of rows(from, max)) if (c[col + r]) last = Math.min(from + max - 1, r + 1); return rows(from, last - from + 1); };
  const kpi = Core.KPIS.map((k, i) => { const r = ROW0 + i, g = Core.reach(c['F' + r], c['D' + r]), typed = !k.cats.length && i < Core.KPIS.length - 1; return `<tr data-k="kp${i}" class="${i === Core.KPIS.length - 1 ? 'gsum' : ''}"><td><b>${esc(k.name)}</b><small>${k.unit}</small></td><td>${box('D' + r, {n: k.name})}</td><td>${box('E' + r, {n: k.name})}</td><td>${box('F' + r, {n: k.name, need: typed})}</td><td>${g ? `<span class="gst ${g.c}">${nf(g.pct)}%</span>` : ''}</td><td>${box('J' + r, {long: 1, n: k.name})}</td></tr>`; }).join('');
  const states = r => `<select id="g-C${r}" data-gc="${ym}|C${r}" class="cell" aria-label="${T('What became of it')}" ${sent ? 'disabled' : ''}>${opts([['', ''], ['হয়েছে', T('Done')], ['আংশিক', T('Partly done')], ['হয়নি', T('Not done')]], c['C' + r] || '')}</select>`;
  const table = (heads, l, line) => `<div class="scroll"><table class="gt"><thead><tr>${heads.map(h => `<th>${T(h)}</th>`).join('')}</tr></thead><tbody>${l.map(r => `<tr>${line(r).map(y => `<td>${y}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const people = rows(87, 40).filter(r => c['A' + r]), ends = 86 + people.length, next = Core.addMonths(ym, 1);
  return H`${monthNav(k => 'admin-gsheet-' + k, ym)}
${sent ? H`<section class="ask row sp"><div><h2>${T('Sent on {0} by {1}', Core.day(Core.iso(new Date(sent.at))), esc(sent.name || nameOf(sent.by)))}</h2><p>This report is kept as it was sent. Open it again if something has to change.</p></div><button class="b" data-a="gopen" data-v="${ym}">Open it again</button></section>` : H`<section class="panel ghow"><ol><li>Look at the numbers. Every box can be changed.</li><li>Press a copy button. The small letters on it name the box in the sheet.</li><li>In the sheet, click that box and paste (Ctrl + V).</li></ol>${link ? `<a class="b" href="${esc(link)}" target="_blank" rel="noopener">${ic('sheet')}${T('Open the Google Sheet')}</a>` : ''}</section>`}
${part(1, T('Top of the report'), '', `<div class="cols3">${[['H3', 'Month'], ['H4', 'Handed in on'], ['C5', 'Prepared by']].map(([k, n]) => `<label>${T(n)}<span class="row nw">${box(k, {n: T(n)})}<button class="b" data-a="gcopy" data-v="${ym}|${k}" aria-label="${T('Copy: {0}', T(n))}">${ic('copy')}<em>${k}</em></button></span></label>`).join('')}</div>`)}
${part(2, T('The work in numbers'), copy('F9:F33', T('This month'), 1) + copy('E9:E33', T('Last month')) + copy('J9:J33', T('Comments')), `<div class="scroll" data-keep="gk"><table class="gt gk"><thead><tr><th>${T('Kind of work')}</th><th>${T('Target')}</th><th>${T('Last month')}</th><th>${T('This month')}</th><th></th><th>${T('Comment')}</th></tr></thead><tbody>${kpi}</tbody></table></div>`, T('Boxes with an orange edge are typed by you: reach and followers. The percentage and the colour are made by the sheet itself, so they are not copied.'))}
${part(3, T('Observations of the month'), copy('A40', T('Copy'), 1), box('A40', {long: 1, rows: 3, n: T('Observations of the month')}))}
${part(4, T('Plan of {0} and what became of it', Core.monthName(ym)), copy('B43:E49', T('Copy'), 1), table(['Plan', 'Result', 'Reason, if it was not done'], shown(43, 7, 3), r => [box('B' + r, {long: 1, n: T('Plan')}), states(r), box('E' + r, {long: 1, n: T('Reason, if it was not done')})]), T('Comes from the plan of the month. Lines for the team only are left out.'))}
${part(5, T('Plan of {0}', Core.monthName(next)), copy('B52:J68', T('Copy'), 1), table(['Work', 'How many', 'Who', 'By which day', 'Comment'], shown(52, 17, 3), r => ['B', 'C', 'E', 'H', 'J'].map((k, i) => box(k + r, {long: !i || i === 4, n: k + r}))), H`Comes from the plan of the next month. <a href="#plan-${next}">Open the plan</a>`)}
${part(6, T('What the team needs'), copy('B73:J75', T('Copy'), 1), table(['What is needed', 'Cost', 'From whom', 'When', 'Comment'], rows(73, 3), r => ['B', 'C', 'E', 'H', 'J'].map((k, i) => box(k + r, {long: !i || i === 4, n: k + r}))))}
<div class="cols3">${part(7, T('Three successes'), copy('B77:B79', T('Copy'), 1), rows(77, 3).map(r => box('B' + r, {long: 1, n: T('Three successes')})).join(''))}${part(8, T('Three challenges'), copy('B81:B83', T('Copy'), 1), rows(81, 3).map(r => box('B' + r, {long: 1, n: T('Three challenges')})).join(''))}</div>
${part(9, T('What each member did'), people.length ? copy(`A86:G${ends}`, T('Copy'), 1) : '', people.length ? table(['Member', 'Total', 'Video', 'Design', 'Shooting', 'Writing', 'Other'], people, r => [...'ABCDEFG'].map(k => box(k + r, {n: k + r}))) : `<p class="m">${T('No completed work this month.')}</p>`, T('Paste it in the empty place below the last line of the sheet.'))}
<section class="row sp gend">${sent ? '' : H`<p class="m">When everything is pasted, press the button. The numbers then stay as they were sent.</p><button class="b p lg" data-a="gsent" data-v="${ym}">The report is sent</button>`}</section>`;
};
Object.assign(A, {
  gcopy: v => { const [ym, range] = v.split('|'), c = {...repCells(ym)}; for (const k of Object.keys(c)) c[k] = digits(k) ? Core.en(c[k]) : c[k]; const text = range.includes(':') ? Core.block(c, range) : String(c[range] ?? ''); navigator.clipboard?.writeText(text).then(() => toast(T('Copied. In the sheet click {0} and paste.', range.split(':')[0])), () => toast(why())); return 1; },
  gsent: (v, e) => { const c = repCells(v), kept = Object.fromEntries(Object.entries(c).filter(x => x[1] !== '' && x[1] != null).map(([k, x]) => [k, String(x)])); cheer(e); run(S.repSend(v, kept), T('Kept as it was sent'), () => S.repOpen(v)); return 1; },
  gopen: v => { run(S.repOpen(v), T('It can be changed again')); return 1; }
});
// A changed box is kept; a box that says the same as the site, or a number that was emptied, goes back to the site's own.
document.addEventListener('change', e => {
  const k0 = e.target.dataset?.gc; if (!k0) return; const [ym, k] = k0.split('|'), num = isNum(k), v = digits(k) ? Core.en(e.target.value).trim() : e.target.value.trim(), own = String(repAuto(ym)[k] ?? ''); delete U.typed[e.target.id];
  run(S.repSet(ym, {[k]: v === own || (num && !v) ? null : v}), '');
});
