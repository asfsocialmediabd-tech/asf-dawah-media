// What the pages read and the few ways they change it. firebase.js and demo.js fill in `Store.io`.
const Store = (() => {
  const S = {
    auth: 'wait',        // wait, out, new (signed in, no profile yet), pending (waiting for approval), in
    me: null, account: null, users: [], tasks: [], raw: {}, works: [], shows: [], profiles: [], stats: {}, trash: [], log: [], loaded: {}, io: null
  };
  let queued = false; const subs = [];
  S.on = f => subs.push(f);
  S.changed = () => { S.cache = null; if (!queued) { queued = true; queueMicrotask(() => { queued = false; subs.forEach(f => f()); }); } };
  Object.defineProperties(S, {
    settings: {get: () => Core.settings(S.raw)},
    isIn: {get: () => S.auth === 'in'},
    // anybody trusted with more than their own work
    isStaff: {get: () => S.isSuper || (S.isIn && !!S.settings.roles[S.me?.role]?.can.length)},
    isSuper: {get: () => S.auth === 'in' && S.me?.role === 'superadmin'},
    // approved people, in the order the admin chose
    people: {get: () => (S.isIn ? S.users.filter(u => u.approved || u.role === 'superadmin') : [...S.profiles]).sort((a, b) => (a.sortOrder || 999) - (b.sortOrder || 999))},
    rows: {get: () => (S.cache ||= Core.credits(S.tasks, S.users, S.settings.portfolioCategories))}
  });
  S.can = p => S.isSuper || (S.isIn && !!S.settings.roles[S.me?.role]?.can.includes(p));
  S.user = id => S.users.find(u => u.id === id) || S.profiles.find(u => u.id === id);
  S.month = ym => S.isIn ? Core.stats(S.rows, ym) : S.stats[ym] || {total: 0, cats: {}, members: {}};
  const now = () => new Date().toISOString(), today = () => Core.iso(new Date());
  const io = () => S.io, find = id => S.tasks.find(t => t.id === id);
  const note = text => { if (S.isStaff) io().create('activity', {at: now(), uid: S.me.id, name: S.me.name, text}).catch(() => {}); };

  Object.assign(S, {
    // ---- own work
    addWork: list => io().createMany('tasks', list.map(w => ({
      uid: S.me.id, memberName: S.me.name, memberRole: S.me.designation || '', date: w.date, month: w.date.slice(0, 7), category: w.cat, productionType: w.cat,
      title: w.title, platform: w.platform || '', status: w.status || 'Completed', isPipeline: false, quantity: w.qty, rating: 0, createdAt: now(), ...(w.link ? {link: w.link} : {})
    }))),
    editWork: (id, w) => io().update('tasks', id, {title: w.title, date: w.date, month: w.date.slice(0, 7), category: w.cat, productionType: w.cat, platform: w.platform, status: w.status, quantity: w.qty, link: w.link || ''}),
    setWork: (id, done) => io().update('tasks', id, done ? {status: 'Completed', date: today(), month: today().slice(0, 7)} : {status: 'Ongoing'}),
    patchWork: (id, up) => io().update('tasks', id, up),
    // ---- production
    async saveProject(id, p) {
      const old = id && find(id), gone = old ? Core.stages(old, S.users).filter(s => !p.stages.some(x => x.col === s.col)).map(s => s.col) : [];
      const keep = {...old?.sheetRoles}; gone.forEach(c => delete keep[c]);
      const f = Core.stageFields(p.stages, S.users, keep);
      const data = {...f, title: p.title, category: p.cat, productionType: p.cat, platform: p.platform, quantity: p.qty, date: p.date, dueDate: p.due, shootingDate: p.shoot, brief: p.brief, publishUid: p.publishUid,
        stageUids: [...new Set([...f.crewUids, p.publishUid].filter(Boolean))], updatedAt: now()};
      if (!old || !old.publishDate) data.month = p.date.slice(0, 7);
      if (id) await io().update('tasks', id, data);
      else id = await io().create('tasks', {uid: S.me.id, readyDate: '', publishDate: '', coordApproved: false, finalApproved: false, archiving: 'Pending', rating: 0, status: 'Ongoing', isPipeline: true, isMasterProject: true, createdAt: now(), stageDone: {}, comments: {}, ...data});
      note(`${old ? 'প্রোডাকশন বদলেছেন' : 'নতুন প্রোডাকশন'}: ${p.title}`);
      return id;
    },
    setStage: (id, k, done) => io().update('tasks', id, {[`stageDone.${k}`]: done ? {at: today(), by: S.me.id} : S.io.DEL, lastStage: k}),
    // who does one stage; everything else about the production stays
    setWho(id, k, uids, due) {
      const t = find(id), list = Core.stages(t, S.users).map(s => s.k === k ? {...s, uids: uids || s.uids, out: uids ? [] : s.out, due: due ?? s.due} : s), f = Core.stageFields(list, S.users, t.sheetRoles || {});
      return io().update('tasks', id, {...f, stageUids: [...new Set([...f.crewUids, t.publishUid].filter(Boolean))], updatedAt: now()});
    },
    patchProject: (id, up) => io().update('tasks', id, {...up, updatedAt: now()}),
    // Moves a production on the board and returns what takes it back.
    async moveTo(id, to) {
      const t = find(id), up = Core.move(t, S.users, to, S.me.id, today()); if (!up || !Object.keys(up).length) return null;
      const was = {}; for (const [k, v] of Object.entries(up)) { const [a, b] = k.split('.'); was[k] = (b ? t[a]?.[b] : t[a]) ?? (b ? io().DEL : typeof v === 'boolean' ? false : ''); if (v === null) up[k] = io().DEL; }
      if (Object.keys(up).some(k => k === 'finalApproved')) { up.approvals = {...t.approvals, final: {uid: S.me.id, at: now(), yes: !!up.finalApproved, reason: ''}}; was.approvals = t.approvals || {}; }
      await io().update('tasks', id, up); note(`সরিয়েছেন: ${Core.cleanTitle(t.title)}`);
      return () => io().update('tasks', id, was);
    },
    approve(id, step, yes, reason) {
      const t = find(id), up = step === 'first' ? {coordApproved: yes} : {finalApproved: yes, readyDate: yes ? today() : '', status: yes ? 'Ready' : 'Ongoing'};
      if (!yes) up.coordApproved = false;
      up.approvals = {...t.approvals, [step]: {uid: S.me.id, at: now(), yes, reason: reason || ''}};
      note(`${step === 'first' ? 'প্রথম' : 'চূড়ান্ত'} ${yes ? 'অনুমোদন' : 'ফেরত'}: ${Core.cleanTitle(t.title)}`);
      return io().update('tasks', id, up);
    },
    publish: (id, date, link) => io().update('tasks', id, date ? {publishDate: date, publishLink: link || '', status: 'Completed'} : {publishDate: '', status: 'Ready'}),
    comment: (id, text) => { const k = 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); return io().update('tasks', id, {[`comments.${k}`]: {uid: S.me.id, name: S.me.name, text, at: now()}, lastComment: k}); },
    // ---- bin: moved to `trash`, never lost at once
    bin: (col, item, title) => { if (S.isStaff) note(`মুছেছেন: ${title}`); return io().move(col, item.id, title); },
    restore: x => { note(`ফিরিয়েছেন: ${x.title}`); return io().restore(x); },
    // ---- portfolio, people, site
    addShow: (uid, title, link) => io().create('memberPortfolio', {uid, type: 'video', title, link, image: null, createdAt: now()}),
    editShow: (id, up) => io().update('memberPortfolio', id, up),
    addSiteWork: w => io().create('portfolio', {...w, month: today().slice(0, 7), createdAt: now()}).then(() => note(`হোম পেজে কাজ: ${w.title}`)),
    editSiteWork: (id, up) => io().update('portfolio', id, up),
    saveProfile(uid, up) { const u = S.user(uid); if (up.name && u.name && up.name !== u.name) up.aliases = [...new Set([...(u.aliases || []), u.name])]; return io().update('users', uid, up); },
    setMember: (uid, up, text) => { note(text); return io().update('users', uid, up); },
    async orderPeople(ids) { await Promise.all(ids.map((id, i) => S.user(id).sortOrder === i + 1 ? 0 : io().update('users', id, {sortOrder: i + 1}))); },
    saveText: (k, v) => S.saveSettings(k.includes('.') ? {texts: {...S.raw.texts, [k]: v}} : {[k]: v}, 'সাইটের লেখা বদলেছেন'),
    saveSettings: (up, text) => { note(text); return io().saveSettings(up); }
  });
  return S;
})();
