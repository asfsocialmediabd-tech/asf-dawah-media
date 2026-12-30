// What the pages read and the few ways they change it. firebase.js and demo.js fill in `Store.io`.
const Store = (() => {
  const S = {
    ready: true,         // false while the first parts of the information are still on their way
    auth: 'wait',        // wait, out, new (signed in, no profile yet), pending (waiting for approval), in
    me: null, account: null, users: [], tasks: [], raw: {}, picks: [], tube: null, shows: [], profiles: [], stats: {}, pub: {}, trash: [], log: [], gear: [], bookings: [], gearFree: null, ideas: [], notices: [], plans: {}, teamPlans: {}, reports: {}, daily: [], posts: {}, leave: {}, recs: [], meetings: [], board: {}, loaded: {}, io: null
  };
  let queued = false; const subs = [];
  S.on = f => subs.push(f);
  S.changed = () => { S.cache = S.sheet = S.slugMap = S.madeOf = S.openOf = S.dupOf = S.workOf = null; if (!queued) { queued = true; queueMicrotask(() => { queued = false; subs.forEach(f => f()); }); } };
  // Visitors see a small public copy; signed-in people see the work itself. The sample has everything in memory.
  const whole = () => S.isIn || CONFIG.demo;
  Object.defineProperties(S, {
    settings: {get: () => Core.settings(S.raw)},
    isIn: {get: () => S.auth === 'in'},
    // anybody trusted with more than their own work
    isStaff: {get: () => S.isSuper || (S.isIn && !!S.settings.roles[S.me?.role]?.can.length)},
    isSuper: {get: () => S.auth === 'in' && S.me?.role === 'superadmin'},
    folk: {get: () => S.users.length ? S.users : S.profiles},
    // approved people, in the order the admin chose
    people: {get: () => (whole() ? S.users.filter(u => u.approved || u.role === 'superadmin') : [...S.profiles]).sort((a, b) => (a.sortOrder || 999) - (b.sortOrder || 999))},
    prods: {get: () => (S.sheet ||= whole() ? S.tasks.filter(t => t.isPipeline) : [...new Map(Object.values(S.pub).flatMap(m => m.sheet || []).map(t => [t.id, {...t, isPipeline: true}])).values()])},
    rows: {get: () => (S.cache ||= whole() ? Core.credits(S.tasks, S.folk, S.settings.portfolioCategories) : Object.entries(S.pub).flatMap(([month, m]) => (m.rows || []).map((r, i) => ({...r, id: r.id || month + i, month, done: r.state === 'done', stage: Core.show(r.stage), t: {isPipeline: !!r.stage, publishLink: r.stage ? r.link : '', link: r.stage ? '' : r.link, from: r.from}}))))}
  });
  Object.defineProperty(S, 'works', {get: () => (S.workOf ||= Core.published(S.picks, S.tube?.videos, S.settings.portfolioCategories))});
  S.onTube = w => !!S.tube?.videos.some(v => v.id === Core.youtube(w.url));
  S.made = () => S.madeOf ||= Core.made(S.rows); // long videos with what was cut from them
  // A permission comes from the role, or is given to one person by name (the monthly plan, the equipment).
  // all that the team has not finished yet; visitors find it in the copy of this month
  S.open = () => S.openOf ||= whole() ? Core.openWorks(S.rows, S.prods, S.settings.portfolioCategories, S.folk) : (now => Core.openWorks(S.rows.filter(r => r.month === now), S.pub[now]?.sheet?.map(t => ({...t, isPipeline: true})) || [], S.settings.portfolioCategories, S.folk, true))(today().slice(0, 7));
  S.doubles = () => S.dupOf ||= Core.doubled(S.tasks, S.users);
  S.slugs = () => S.slugMap ||= Core.slugs(S.people);
  S.can = p => S.isSuper || (S.isIn && (!!S.settings.roles[S.me?.role]?.can.includes(p) || !!S.settings.grants[p]?.includes(S.me.id) || (p === 'gear' && S.keeps())));
  // Everybody in the team sees the equipment. can('gear') is to read the slips; only its keeper and the super admin change anything.
  S.keeps = () => S.isSuper || (S.isIn && !!S.settings.keeper && S.settings.keeper === S.me.id);
  // whose published videos are counted: the super admin, and whoever was given it by name
  S.poster = uid => S.user(uid)?.role === 'superadmin' || !!S.settings.grants.posts?.includes(uid);
  S.user = id => S.users.find(u => u.id === id) || S.profiles.find(u => u.id === id);
  // Older months are not read in full after signing in; the kept totals are used until they are.
  S.month = ym => { let m = whole() ? Core.stats(S.rows, ym) : S.stats[ym]; const kept = S.stats[ym]; if (whole() && kept?.total > m.total && ym < Core.addMonths(today().slice(0, 7), -2)) m = kept; return {total: 0, cats: {}, days: {}, members: {}, ...m}; };
  // who sees everybody's work of the day and gives it
  S.giver = () => S.isSuper || (S.isIn && Core.DAY_ALL.includes(S.me?.role));
  // people who hold a permission through their role (used to know whom to tell)
  S.holders = p => S.users.filter(u => u.approved && u.role !== 'superadmin' && (S.settings.roles[u.role]?.can.includes(p) || S.settings.grants[p]?.includes(u.id))).map(u => u.id);
  const bosses = () => S.users.filter(u => u.role === 'superadmin').map(u => u.id);
  S.approvers = step => { const a = S.settings.approvers[step]; if (a) return [a]; const l = S.holders('approve'); return l.length ? l : bosses(); };
  // The plan of one month. The two plans written on the old site are shown until they are copied into their own place.
  const OLD = {'2026-12': r => [...Core.planLines(r.planCurrentText), ...(r.customPlanBoxes || []).flatMap(b => Core.planLines(`${b.title}:\n${b.text}`))], '2027-01': r => Core.planLines(r.planNext1Text)};
  const oldPlan = ym => ({month: ym, items: Core.planItems(OLD[ym]?.(S.raw) || [])});
  // Lines for the team only live in a place of their own, which visitors cannot read. Inside the site they stand among the others.
  S.openPlan = ym => S.plans[ym] || oldPlan(ym);
  S.plan = ym => { const p = S.openPlan(ym), t = S.me && S.teamPlans[ym]?.items; return t ? {...p, items: {...p.items, ...Object.fromEntries(Object.entries(t).map(([k, x]) => [k, {...x, team: true}]))}} : p; };
  // A month can be switched off for visitors. Its lines then wait, marked `hid`, in the place visitors cannot read; the team goes on as before.
  S.planOff = ym => !!(S.me && S.teamPlans[ym]?.off);
  // the lines that are not for the team only, whether visitors see the month or not
  S.sharedPlan = ym => { const p = S.plan(ym); return {...p, items: Object.fromEntries(Object.entries(p.items).filter(([, x]) => !x.team || x.hid))}; };
  let copied; S.on(() => { if (copied || CONFIG.demo || !S.can('plan') || !S.loaded.plans || !S.loaded.settings) return; copied = true; for (const ym of Object.keys(OLD)) if (!S.plans[ym] && Object.keys(oldPlan(ym).items).length) S.io.create('plans', oldPlan(ym), ym).catch(() => {}); });
  // Equipment as others may see it: the name, and the days on which it is not free. Never who has it.
  // `n` pieces that are not in repair and `q` lent pieces are written only when there is more than one.
  S.kitAll = () => { const slips = S.slips(); return S.gear.map(g => { const c = Core.gearCount(g, slips), n = c.all - c.fix; return {id: g.id, name: g.name, kind: g.kind || '', off: !n, busy: slips.flatMap(x => x.items.filter(i => i.id === g.id && !i.back).map(i => ({from: x.from, to: x.to, ...(i.q > 1 ? {q: i.q} : {})}))), ...(n > 1 ? {n} : {})}; }); };
  // Those who do not read the slips know from the open list how many are out, never with whom.
  S.gearN = g => Core.gearCount(g, S.can('gear') ? S.slips() : (S.gearFree?.items.find(x => x.id === g.id)?.busy || []).map(b => ({items: [{id: g.id, q: b.q || 1, back: ''}]})));
  S.kit = () => S.can('gear') ? S.kitAll() : S.gearFree?.items || [];
  // a line of the first equipment list had one item and a member's name
  S.slips = () => S.bookings.map(b => b.items ? b : {...b, no: 0, name: b.name || name(b.uid), team: '', phone: '', items: [{id: b.gear, n: S.gear.find(g => g.id === b.gear)?.name || '', back: '', cond: ''}]});
  const now = () => new Date().toISOString(), today = () => Core.iso(new Date()), name = id => S.user(id)?.name || '';
  const io = () => S.io, find = id => S.tasks.find(t => t.id === id), title = t => Core.cleanTitle(t.title);
  // The change history keeps the sentence and its values apart, so it can be read in either language.
  const note = (k, v = [], ref = '') => { if (S.isIn) io().create('activity', {at: now(), uid: S.me.id, name: S.me.name, k, v: v.map(String), ref}).catch(() => {}); };
  // A line under the bell of each person. Never sent to oneself.
  const tell = S.tell = (to, kind, t, x = '') => { const l = [...new Set(to)].filter(u => u && u !== S.me.id && S.user(u)); if (l.length) io().createMany('notices', l.map(u => ({to: u, kind, title: title(t), ref: t.id || '', x, by: S.me.id, name: S.me.name, at: now(), seen: false}))).catch(() => {}); };
  // A given work whose own work was finished elsewhere on the site is closed here too, so the list of open ones stays short.
  let swept = ''; S.on(() => {
    if (CONFIG.demo || swept === today() || !S.isIn || !S.giver() || !['daily', 'recent', 'production', 'users'].every(k => S.loaded[k])) return; swept = today();
    for (const x of S.daily) { const end = !x.done && Core.dayEnd(x, S.rows, swept); if (end && end < swept) io().update('daily', x.id, {done: end}).catch(() => {}); }
  });
  const COLS = {title: 'title', date: 'date', shoot: 'shootingDate', due: 'dueDate', archiving: 'archiving', rating: 'rating', status: 'status', brief: 'brief', links: 'links', qty: 'quantity'};
  const key = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

  Object.assign(S, {
    // ---- own work
    addWork: list => io().createMany('tasks', list.map(w => ({
      uid: S.me.id, memberName: S.me.name, memberRole: S.me.designation || '', date: w.date, month: w.date.slice(0, 7), category: w.cat, productionType: w.cat,
      title: w.title, platform: w.platform || '', status: w.status || 'Completed', isPipeline: false, quantity: w.qty, rating: 0, createdAt: now(), ...(w.link ? {link: w.link} : {}), ...(w.from ? {from: w.from} : {}), ...(w.start ? {start: w.start} : {}), ...(w.notDup ? {notDup: true} : {})
    }))),
    editWork: (id, w) => io().update('tasks', id, {title: w.title, date: w.date, month: w.date.slice(0, 7), category: w.cat, productionType: w.cat, platform: w.platform, status: w.status, quantity: w.qty, link: w.link || '', ...(w.from === undefined ? {} : {from: w.from}), ...(w.start === undefined ? {} : {start: w.start, loose: false})}),
    // Finishing a work keeps the day it began. `loose`: it was silent for a time, so not every day in between counts as worked.
    setWork(id, done) { const t = find(id), from = t?.start || t?.date || '', r = {state: 'run', start: from}; return io().update('tasks', id, done ? {status: 'Completed', date: today(), month: today().slice(0, 7), ...(from && from < today() ? {start: from, loose: Core.silent(r, S.still(id), today()) || Core.spans(r, S.still(id), today()).length > 1} : {})} : {status: 'Ongoing'}); },
    // Puts an own work among the running or the pending ones. It begins on the day it is started, not on the day it was written down.
    putWork(id, to) { const t = find(id); return io().update('tasks', id, to === 'wait' ? {status: 'Pending', ...(!t.start && Core.isDate(t.date) && t.status !== 'Pending' ? {start: t.date} : {})} : {status: 'Ongoing', ...(t.start ? {} : {start: today()})}); },
    // what brings a finished own work back to how it was
    wasWork: t => ({status: t.status, date: t.date, month: t.month, start: t.start || '', loose: !!t.loose}),
    still: (id, uid = S.me.id) => S.leave[uid]?.going?.[id] || [],
    stillOn: id => { const l = [...new Set([...S.still(id), today()])]; return S.leavePut({['going.' + id]: l}, {going: {[id]: l}}); },
    patchWork: (id, up) => io().update('tasks', id, up),
    // ---- production. A new row is empty except for its starting date.
    async newRows(list) {
      // an old row pasted with its publishing date keeps it only when this person may publish without the Final tick
      if (!S.isSuper && !(S.can('publish') && S.settings.needFinal === false)) list = list.map(({publish, ...x}) => ({...x, ready: x.ready || publish}));
      const ids = await io().createMany('tasks', list.map(x => {
        const roles = x.roles || {}, st = Object.entries(roles).filter(r => r[1].uids.length || r[1].out.length).map(([col, r]) => ({k: Core.key(col), n: col, col, uids: r.uids, out: r.out})), f = Core.stageFields(st, S.users), date = x.date || today();
        return {uid: S.me.id, title: x.title || '', category: x.cat || '', productionType: x.cat || '', platform: x.platform || '', quantity: 1, ...f, stageDone: {}, comments: {}, date, month: date.slice(0, 7), readyDate: x.ready || '', publishDate: x.publish || '', shootingDate: x.shoot || '', dueDate: x.due || '',
          coordApproved: !!x.coord, finalApproved: !!x.final, archiving: 'Pending', rating: 0, status: x.publish ? 'Completed' : x.ready ? 'Ready' : 'Ongoing', extra: x.extra || {}, isPipeline: true, isMasterProject: true, createdAt: now(), updatedAt: now()};
      }));
      list.forEach((x, i) => { if (x.title) note('Added “{0}” to the sheet', [x.title], ids[i]); tell(Object.values(x.roles || {}).flatMap(r => r.uids), 'assign', {id: ids[i], title: x.title || ''}); });
      return ids;
    },
    // One cell of the sheet. Writes exactly what the old site expects and returns what takes it back.
    async setCell(id, k, v) {
      const t = find(id); let up;
      if (k.startsWith('r:')) return S.setWho(id, k.slice(2), v.uids, v.out);
      if (k.startsWith('x:')) up = {['extra.' + k.slice(2)]: v};
      else if (k === 'cat') up = {category: v, productionType: v};
      else if (k === 'platform') up = {platform: v.join(', ')};
      else if (k === 'ready') up = v ? {readyDate: v, status: t.publishDate ? 'Completed' : 'Ready'} : {readyDate: '', coordApproved: false, finalApproved: false, status: 'Ongoing'};
      else if (k === 'publish') up = v ? {publishDate: v, status: 'Completed', ...(t.readyDate ? {} : {readyDate: v})} : {publishDate: '', status: t.readyDate ? 'Ready' : 'Ongoing'};
      else up = {[COLS[k]]: v};
      if (k === 'date' && v && !t.publishDate) up.month = v.slice(0, 7);
      const was = {}; for (const f of Object.keys(up)) { const [a, b] = f.split('.'); was[f] = b ? t[a]?.[b] ?? io().DEL : t[f] ?? (typeof up[f] === 'boolean' ? false : ''); }
      const show = x => Array.isArray(x) ? x.map(y => y.u || y).join(', ') : x === io().DEL ? '' : x, from = show(Object.values(was)[0]), to = show(v), fresh = k === 'ready' && v && !t.readyDate;
      await io().update('tasks', id, {...up, updatedAt: now()}); note('“{0}”: {1} changed from {2} to {3}', [title(t), k.replace(/^x:/, ''), from || '-', to || '-'], id);
      if (fresh) tell(S.approvers(t.coordApproved ? 'final' : 'first'), t.coordApproved ? 'final' : 'first', t);
      if (k === 'publish' && v) tell(Core.stages(t, S.users).flatMap(s => s.uids), 'published', t);
      return () => io().update('tasks', id, was);
    },
    async setWho(id, col, uids, out = []) {
      const t = find(id), old = Core.stages(t, S.users), list = old.filter(s => s.col !== col), had = old.find(s => s.col === col), was = Object.fromEntries(['stages', 'sheetRoles', 'crewList', 'crewUids', 'memberName'].map(k => [k, structuredClone(t[k] ?? (k === 'stages' || k === 'sheetRoles' ? {} : k === 'memberName' ? '' : []))]));
      if (uids.length || out.length) list.push({k: had?.k || Core.key(col), n: col, col, uids, out});
      const f = Core.stageFields(list, S.users, {...t.sheetRoles, [col]: ''}); await io().update('tasks', id, {...f, updatedAt: now()});
      note('“{0}”: {1} changed from {2} to {3}', [title(t), col, had ? [...had.uids.map(name), ...had.out].join(', ') : '-', [...uids.map(name), ...out].join(', ') || '-'], id); tell(uids.filter(u => !had?.uids.includes(u)), 'assign', t, col);
      return () => io().update('tasks', id, was);
    },
    patchProject: (id, up) => io().update('tasks', id, {...up, updatedAt: now()}),
    // The two ticks. Sending back clears the ready date, so the work is running again.
    async tick(id, step, yes, reason = '') {
      const t = find(id), was = {coordApproved: !!t.coordApproved, finalApproved: !!t.finalApproved, readyDate: t.readyDate || '', status: t.status || 'Ongoing', approvals: t.approvals || {}};
      const up = reason ? {coordApproved: false, finalApproved: false, readyDate: '', status: 'Ongoing'} : step === 'first' ? {coordApproved: yes, ...(yes ? {} : {finalApproved: false})} : {finalApproved: yes};
      up.approvals = {...t.approvals, [step]: {uid: S.me.id, at: now(), yes, reason}};
      await io().update('tasks', id, up); note(reason ? 'Sent back “{0}”: {1}' : yes ? (step === 'first' ? 'First approval: {0}' : 'Final approval: {0}') : 'Approval taken back: {0}', [title(t), reason], id);
      const crew = [...new Set(Core.stages(t, S.users).flatMap(s => s.uids))]; if (reason && crew.length) io().createMany('memberNotes', crew.map(uid => ({uid, kind: 'back', text: reason, ref: id, title: title(t), by: S.me.id, name: S.me.name, at: now()}))).catch(() => {});
      if (reason) tell(crew, 'back', t, reason); else if (yes && t.readyDate) step === 'first' ? tell(S.approvers('final'), 'final', t) : tell(S.holders('publish'), 'ready', t);
      return () => io().update('tasks', id, was);
    },
    // Moves a production on the board and returns what takes it back.
    async moveTo(id, to) {
      const t = find(id), up = Core.move(t, S.users, to, S.me.id, today()); if (!up || !Object.keys(up).length) return null;
      const was = {}; for (const [k, v] of Object.entries(up)) { const [a, b] = k.split('.'); was[k] = (b ? t[a]?.[b] : t[a]) ?? (b ? io().DEL : typeof v === 'boolean' ? false : ''); if (v === null) up[k] = io().DEL; }
      await io().update('tasks', id, up); note('Moved on the board: {0}', [title(t)], id);
      if (to === 'ok') tell(S.approvers('first'), 'first', t); if (to === 'ready') tell(S.holders('publish'), 'ready', t);
      return () => io().update('tasks', id, was);
    },
    nextPart(id, same) {
      const t = find(id), n = Core.nextTitle(title(t)) || `${title(t)} - 2`, roles = {}; if (same) for (const s of Core.stages(t, S.users)) roles[s.col] = {uids: s.uids, out: s.out};
      return S.newRows([{title: n, cat: t.productionType || t.category, platform: t.platform, roles}]).then(l => l[0]);
    },
    comment: (id, text) => { const k = 'c' + key(), t = find(id); tell(Core.stages(t, S.users).flatMap(s => s.uids), 'comment', t, text.slice(0, 80)); return io().update('tasks', id, {[`comments.${k}`]: {uid: S.me.id, name: S.me.name, text, at: now()}, lastComment: k}); },
    // Corrections belong to a round. When every one of a round is fixed, the next correction opens a new round.
    fix(id, at, text) {
      const t = find(id), l = Object.values(t.fixes || {}), last = Math.max(0, ...l.map(f => f.r)), open = l.some(f => f.r === last && !f.done), k = 'f' + key();
      if (!open) tell(Core.stages(t, S.users).filter(s => s.col === 'Editing' || s.col === 'Thumbnail/Poster').flatMap(s => s.uids), 'fix', t, text.slice(0, 80));
      return io().update('tasks', id, {[`fixes.${k}`]: {at, text, r: open ? last : last + 1, uid: S.me.id, name: S.me.name, on: now(), done: ''}, lastFix: k});
    },
    fixed: (id, k, on) => io().update('tasks', id, {[`fixes.${k}.done`]: on ? S.me.id : '', lastFix: k}),
    dropFix: (id, k) => io().update('tasks', id, {[`fixes.${k}`]: io().DEL, lastFix: k}),
    check: (id, k, on) => io().update('tasks', id, {[`checks.${k}`]: on}),
    async savePlan(id, plan, date) { const t = find(id); await io().update('tasks', id, {plan, shootingDate: date, seen: {}, updatedAt: now()}); note('Shooting plan: {0}', [title(t)], id); tell(plan.who, 'shoot', {...t}, date); },
    seenPlan: id => io().update('tasks', id, {[`seen.${S.me.id}`]: now()}),
    // ---- the monthly plan
    planAdd(ym, list, team) { const p = S.plan(ym), from = Math.max(0, ...Object.values(p.items).map(x => x.o)), items = Object.fromEntries(Object.entries(Core.planItems(list, from)).map(([k, x], i) => [k + key().slice(-3), team || list[i].team ? {...x, team: true} : x])); return S.planPut(ym, items).then(() => Object.keys(items)); },
    // a month without a plan yet gets one with whatever is in it now
    async planPut(ym, items, off = S.planOff(ym)) {
      const DEL = io().DEL, pub = S.openPlan(ym).items, own = S.teamPlans[ym]?.items || {}, toPub = {}, toTeam = {};
      for (const [k, x] of Object.entries(items)) {
        if (x !== DEL) { const {team, hid, ...y} = x, only = team && !hid; only ? toTeam[k] = y : off ? toTeam[k] = {...y, hid: true} : toPub[k] = y; }
        if (pub[k] && !toPub[k]) toPub[k] = DEL; if (own[k] && !toTeam[k]) toTeam[k] = DEL; // it leaves the place where it is no longer kept
      }
      const turn = off !== S.planOff(ym), put = (col, doc, has, up, more = {}) => !Object.keys({...up, ...more}).length ? 0 : doc ? io().update(col, ym, {...Object.fromEntries(Object.entries(up).map(([k, x]) => ['items.' + k, x])), ...more}) : io().create(col, {month: ym, ...more, items: Object.fromEntries(Object.entries({...has, ...up}).filter(x => x[1] !== DEL))}, ym);
      const both = [() => put('plans', S.plans[ym], pub, toPub), () => put('teamPlans', S.teamPlans[ym], own, toTeam, turn ? {off} : {})];
      if (Object.values(toTeam).some(x => x !== DEL)) both.reverse(); // the new place is written first, so a line is never lost on the way
      for (const f of both) await f();
    },
    planSet: (ym, k, up) => { const x = S.plan(ym).items[k], full = {...x, ...up, by: S.me.id, at: now()}; if ('uid' in up && up.uid && up.uid !== x.uid) tell([up.uid], 'plan', {id: '', title: x.t}); return S.planPut(ym, {[k]: full}); },
    planShow(ym, on) { note(on ? 'Visitors see the plan of {0}' : 'Visitors do not see the plan of {0}', [ym]); return S.planPut(ym, S.sharedPlan(ym).items, !on); },
    planDrop: (ym, k) => S.planPut(ym, {[k]: io().DEL}),
    // What was left goes to the next month; the old month remembers that it was left.
    async planMove(ym) { const next = Core.addMonths(ym, 1), left = Core.planSum(S.plan(ym)).left.filter(x => !x.moved); if (!left.length) return; await S.planAdd(next, left.map(x => ({t: x.t, n: x.n > 1 ? Math.max(1, x.n - (x.d || 0)) : 1, uid: x.uid, team: !!x.team && !x.hid}))); await S.planPut(ym, Object.fromEntries(left.map(({k, ...x}) => [k, {...x, moved: true}]))); return left.length; },
    // ---- today and tomorrow: a work given to one person for one day
    async dayPut({uid, title, ref = '', day, time = '', note = '', done = ''}) { const id = await io().create('daily', {uid, title, ref, day, time, note, done, by: S.me.id, at: now()}); tell([uid], 'daily', {id: '', title}, day); return id; },
    daySet: (id, up) => io().update('daily', id, up), dayDrop: id => io().remove('daily', id),
    // ---- how many videos went out on which page: one record for a person and a month, one part of it for a day
    postPut: (d, day) => { const month = d.slice(0, 7), uid = S.me.id; return io().putDay('posts', `${uid}_${month}`, {uid, month}, d.slice(8), day || io().DEL); },
    // ---- own days off, kept in one place for each person: single days, and days of every week
    leavePut: (up, first) => S.leave[S.me.id] ? io().update('leave', S.me.id, up) : io().create('leave', {days: {}, weekly: [], ...first}, S.me.id),
    leaveDay: (d, on) => S.leavePut({['days.' + d]: on ? true : io().DEL}, on ? {days: {[d]: true}} : {}),
    leaveWeek: d => { const weekly = Core.weekSet(S.leave[S.me.id]?.weekly, d, today()); return S.leavePut({weekly}, {weekly}); },
    // ---- the monthly report: only what was written by hand is kept
    repSet: (ym, cells) => S.reports[ym] ? io().update('sheetReports', ym, Object.fromEntries(Object.entries(cells).map(([k, v]) => ['cells.' + k, v === null ? io().DEL : v]))) : io().create('sheetReports', {month: ym, cells: Object.fromEntries(Object.entries(cells).filter(x => x[1] !== null))}, ym),
    // ---- equipment and its slips
    saveGear: (id, g) => id ? io().update('gear', id, g) : io().create('gear', {state: 'here', ...g, createdAt: now()}), dropGear: id => io().remove('gear', id),
    lend(b) { const no = Math.max(0, ...S.bookings.map(x => x.no || 0)) + 1; return io().create('bookings', {...b, no, uid: S.me.id, by: S.me.name, createdAt: now()}); },
    slipBack: (id, items) => io().update('bookings', id, {items, back: items.every(i => i.back) ? items.map(i => i.back).sort().pop() : ''}), dropSlip: id => io().remove('bookings', id),
    setKeeper: uid => S.saveSettings({keeper: uid, grants: {...S.raw.grants, gear: [...new Set([...(S.raw.grants?.gear || []).filter(x => x !== S.raw.keeper), uid].filter(Boolean))]}}, 'Equipment is kept by {0}', [name(uid)]),
    // ---- between a member, the super admin and the Media Director only
    async addNote(uid, kind, text, t) { const id = await io().create('memberNotes', {uid, kind, text, ref: t?.id || '', title: t ? title(t) : '', by: S.me.id, name: S.me.name, at: now(), read: '', reply: ''}); tell([uid], kind === 'praise' ? 'praise' : 'note', {id: '', title: ''}); return id; },
    readNote: id => io().update('memberNotes', id, {read: now()}),
    replyNote: (id, text) => { const n = S.recs.find(x => x.id === id); tell([n.by], 'reply', {id: '', title: ''}, S.me.id); return io().update('memberNotes', id, {reply: text, replyAt: now(), read: n.read || now()}); },
    dropNote: id => io().remove('memberNotes', id),
    why: (t, text, days) => { const old = S.recs.find(r => r.kind === 'why' && r.ref === t.id && r.uid === S.me.id); return old ? io().update('memberNotes', old.id, {text, days}) : io().create('memberNotes', {uid: S.me.id, kind: 'why', text, days, ref: t.id, title: title(t), by: S.me.id, name: S.me.name, at: now()}); },
    // ---- meetings and the line from the admin on everybody's own page
    saveMeeting: (id, m) => id ? io().update('meetings', id, m) : io().create('meetings', {agenda: '', decisions: '', ...m, createdAt: now()}), dropMeeting: id => io().remove('meetings', id),
    saveBoard: text => io().create('board', {text, by: S.me.id, at: now()}, 'notice'),
    // ---- ideas, the bell
    async idea(text) { const id = await io().create('ideas', {uid: S.me.id, name: S.me.name, text, at: now(), state: 'new'}); tell([...S.holders('ideas'), ...bosses()], 'idea', {id: '', title: text.slice(0, 80)}); return id; },
    setIdea: (id, state) => io().update('ideas', id, {state}), dropIdea: id => io().remove('ideas', id),
    readNotices: () => Promise.all(S.notices.filter(n => !n.seen).map(n => io().update('notices', n.id, {seen: true}))),
    // ---- bin: moved to `trash`, never lost at once
    bin: (col, item, title) => { note('Deleted: {0}', [title], item.id); return io().move(col, item.id, title); },
    restore: x => { note('Brought back: {0}', [x.title], x.id); return io().restore(x); },
    // ---- portfolio, people, site
    async addShow(uid, x, big) { const id = await io().create('memberPortfolio', {uid, image: null, link: '', ...x, createdAt: now()}); if (big) await io().create('showFiles', {uid, src: big}, id); return id; },
    editShow: (id, up) => io().update('memberPortfolio', id, up),
    addSiteWork: w => io().create('portfolio', {...w, month: today().slice(0, 7), createdAt: now()}).then(() => note('Added to Published Work: {0}', [w.title])),
    // a video that joined by itself gets a line of its own the first time somebody changes it
    editSiteWork(id, up) { if (S.picks.some(p => p.id === id)) return io().update('portfolio', id, up); const {id: _, popular, short, ...w} = S.works.find(w => w.id === id); return io().create('portfolio', {...w, ...up}, id); },
    saveProfile(uid, up) { const u = S.user(uid); if (up.name && u.name && up.name !== u.name) up.aliases = [...new Set([...(u.aliases || []), u.name])]; return io().update('users', uid, up); },
    setMember: (uid, up, k) => { note(k, [name(uid)]); return io().update('users', uid, up); },
    async orderPeople(ids) { await Promise.all(ids.map((id, i) => S.user(id).sortOrder === i + 1 ? 0 : io().update('users', id, {sortOrder: i + 1}))); },
    // English words are kept beside the Bangla ones, so the old site goes on showing what it showed.
    saveText: (k, v, lang = Lang.now) => S.saveSettings(lang === 'en' ? {texts: {...S.raw.texts, ['en:' + k]: v}} : k.includes('.') ? {texts: {...S.raw.texts, [k]: v}} : {[k]: v}, 'Changed the words of the site'),
    saveSettings: (up, k, v) => { note(k, v); return io().saveSettings(up); }
  });
  return S;
})();
