// The sample: the same pages with invented people and work, kept in memory. Nothing is saved or sent.
(() => {
  const S = Store, today = Core.iso(new Date()), d = n => Core.addDays(today, n), DEL = {};
  let n = 0; const id = p => p + (++n).toString(36) + 'x';
  // small repeatable random numbers, so the sample looks the same each time it opens
  let seed = 7; const rnd = k => (seed = seed * 16807 % 2147483647) % k;
  const P = [['hd', 'Harun Siddik', 'Media Director', 'Looks after the whole team and gives the final word on every film.'], ['fr', 'Farhan Sadik', 'সোশ্যাল মিডিয়া এক্সিকিউটিভ', 'Plans what goes where, and keeps the work on time.'], ['ik', 'Imran Kabir', 'Content Manager', 'Writes scripts and gives each person their part.'], ['tn', 'Tanvir Rahman', 'ভিডিও এডিটর', 'Edits short dramas and talks, listening for the rhythm of the story.'], ['nf', 'Nafis Chowdhury', 'গ্রাফিক ডিজাইনার', 'Thumbnails, posters and cards that say it at one glance.'], ['rk', 'Rakib Mahmud', 'Cameraman', 'Carries the camera to the field.'], ['sk', 'Sakib Alam', 'সোশ্যাল মিডিয়া এক্সিকিউটিভ', 'Posts, captions and answers.']];
  S.users = P.map(([i, name, designation, bio], k) => ({id: i, name, designation, bio, email: i + '@example.com', photo: '', role: {fr: 'superadmin', ik: 'content', hd: 'director'}[i] || 'member', approved: true, sortOrder: k + 1}));
  S.users.push({id: 'ar', name: 'Arman Khan', designation: 'ভিডিও এডিটর', bio: '', email: 'ar@example.com', photo: '', role: 'member', approved: false, sortOrder: 9});
  S.raw = {creditName: 'Your name', creditRole: 'Your position', addressBn: 'Address of the foundation', approvers: {first: 'ik', final: 'hd'}, googleLogin: true, nasheed: 'file',
    channelLinks: [{name: 'YouTube', url: 'https://www.youtube.com/'}, {name: 'Facebook', url: 'https://www.facebook.com/'}, {name: 'LinkedIn', url: 'https://www.linkedin.com/'}], platforms: ['Ahmadullah (FB)', 'Ahmadullah (YT)', 'As-Sunnah Foundation (FB)', 'As-Sunnah Foundation (YT)']};
  const KIND = {tn: [['শর্টস', ['প্রশ্নোত্তর ক্লিপ', 'এক মিনিটে আদব', 'লেকচার থেকে শর্টস']], ['লেকচার', ['সাপ্তাহিক লেকচার কাট', 'মসজিদের আলোচনা']], ['জুমার প্রশ্নোত্তর', ['জুমার প্রশ্নোত্তর এডিট']]],
    nf: [['গ্রাফিক ডিজাইন', ['প্রতিদিনের কার্ড', 'জুমার পোস্টার', 'লেকচারের থাম্বনেইল', 'শীতবস্ত্রের ব্যানার']]], sk: [['কন্টেন্ট পাবলিশ', ['সকালের পোস্ট', 'সন্ধ্যার রিলস', 'স্টোরি সেট']], ['টাইটেল ও ক্যাপশন', ['লেকচারের টাইটেল', 'শর্টসের ক্যাপশন']]],
    rk: [['লেকচার', ['লেকচার রেকর্ডিং']], ['প্রমো / ওভিসি', ['ক্যাম্পেইনের ফুটেজ']]], ik: [['নাটিকা স্ক্রিপ্ট', ['নতুন নাটিকার খসড়া']], ['প্রেস রিলিজ', ['শীতবস্ত্রের খবর']]], fr: [['কন্টেন্ট পাবলিশ', ['সকালের পোস্ট', 'সাপ্তাহিক পরিকল্পনা']]], hd: [['অন্যান্য', ['স্ক্রিপ্ট দেখা']]]};
  const own = (uid, date, cat, title, quantity, status = 'Completed') => S.tasks.push({id: id('t'), uid, memberName: S.user(uid).name, date, month: date.slice(0, 7), category: cat, productionType: cat, title, platform: uid === 'sk' ? 'Ahmadullah (FB)' : '', status, isPipeline: false, quantity, rating: 0, createdAt: date + 'T09:00:00.000Z'});
  for (let i = -75; i <= 0; i++) { const day = d(i); if (Core.at(day).getDay() === 5) continue; for (const [u, ks] of Object.entries(KIND)) if (i < 0 ? rnd(10) < (['fr', 'hd'].includes(u) ? 1 : u === 'ik' || u === 'rk' ? 4 : 8) : ['tn', 'nf', 'sk'].includes(u)) { const [c, ts] = ks[rnd(ks.length)]; own(u, day, c, ts[rnd(ts.length)], 1 + rnd(3)); } }
  own('tn', d(-1), 'শর্টস', 'এক মিনিটে আদব: পর্ব ৮', 1, 'Ongoing'); own('nf', d(0), 'গ্রাফিক ডিজাইন', 'বই পড়ার কার্ড', 2, 'Ongoing'); own('sk', d(0), 'কন্টেন্ট পাবলিশ', 'আজ রাতের ঘোষণা', 1, 'Ongoing');
  own('tn', d(0), 'লেকচার', 'শীতের রাতের গল্প', 1, 'Ongoing');
  // title, category, days from today when it began, people, how far (0..3 stages done, r ready, c Co-Ord tick, f Final tick, p published), more
  const pr = (title, cat, start, who, how, o = {}) => {
    const st = Object.entries(who).map(([col, u]) => ({n: col, col, uids: [].concat(u).filter(x => S.user(x)), out: [].concat(u).filter(x => !S.user(x))})), f = Core.stageFields(st, S.users), k = 'rcfp'.indexOf(how) + 1, end = o.end ?? -1, order = Core.FLOW.filter(c => who[c]), stageDone = {};
    order.slice(0, k ? 9 : how).forEach(c => stageDone[Core.key(c)] = {at: d(Math.min(0, start + 3)), by: 'ik'});
    S.tasks.push({id: id('p'), uid: 'ik', ...f, stageDone, title, category: cat, productionType: cat, platform: o.plat || 'Ahmadullah (YT)', quantity: 1, date: d(start), month: d(start).slice(0, 7), dueDate: o.due === undefined ? '' : d(o.due), shootingDate: o.shoot === undefined ? '' : d(o.shoot), brief: o.brief || '',
      readyDate: k ? d(end) : '', coordApproved: k > 1, finalApproved: k > 2, publishDate: k > 3 ? d(end) : '', status: o.pending ? 'Pending' : k > 3 ? 'Completed' : k ? 'Ready' : 'Ongoing', archiving: 'Pending', rating: 0, isPipeline: true, isMasterProject: true, comments: {}, checks: k > 3 ? Object.fromEntries(Core.settings().pubChecks.map(c => [Core.key(c), true])) : {}, createdAt: d(start) + 'T08:00:00.000Z'});
    return S.tasks.at(-1);
  };
  const a = pr('নদীর ওপারে', 'নাটিকা', -13, {Script: 'ik', Direction: 'hd', Camera: ['rk', 'Others'], Light: 'OutSourcing', Editing: 'tn', 'Thumbnail/Poster': 'nf'}, 4, {due: 2, shoot: -6, plat: 'As-Sunnah Foundation (YT), As-Sunnah Foundation (FB)', brief: 'এক মাঝি আর তার ছেলের গল্প। শেষ দৃশ্যে কথা কম।'});
  a.links = [{n: 'Script', u: 'https://docs.google.com/'}, {n: 'Raw footage', u: 'https://drive.google.com/'}];
  a.fixes = {f1: {at: '0:12', text: 'শুরুর শটটা আরও দুই সেকেন্ড রাখতে হবে', r: 1, uid: 'hd', on: d(-2) + 'T09:00:00Z', done: 'tn'}, f2: {at: '1:24', text: 'মাঝির নামের বানান ঠিক করতে হবে', r: 2, uid: 'hd', on: d(-1) + 'T09:00:00Z', done: 'tn'}, f3: {at: '3:05', text: 'পেছনের শব্দ একটু কমাতে হবে', r: 2, uid: 'hd', on: d(-1) + 'T09:01:00Z', done: ''}};
  a.comments = {c1: {uid: 'ik', name: '', text: 'মাঝির সংলাপের নতুন লেখাটা স্ক্রিপ্টে দিয়েছি।', at: d(0) + 'T05:00:00Z'}};
  const b = pr('শীতের রাতে', 'ডকুমেন্টারি', -14, {Script: 'ik', Direction: 'hd', Camera: 'rk', Editing: 'tn'}, 2, {due: -2, shoot: 3, plat: 'As-Sunnah Foundation (FB)'});
  b.plan = {time: '07:30', place: 'কুড়িগ্রাম, ব্রহ্মপুত্রের চর', note: 'কম্বল বিতরণের দৃশ্য আগে নিতে হবে।', who: ['hd', 'rk', 'tn'], gear: ['g1', 'g3']}; b.seen = {rk: d(0) + 'T06:00:00Z'};
  pr('ফজরের ডাক', 'হারিয়ে যাওয়া সুন্নাহ', -11, {Script: 'ik', Camera: 'rk', Editing: 'tn', 'Thumbnail/Poster': 'nf'}, 'f'); pr('প্রশ্নোত্তর: নামাজের ভুল', 'জুমার প্রশ্নোত্তর', -6, {Editing: 'tn', 'Thumbnail/Poster': 'nf'}, 'c', {end: 0}); pr('সাপ্তাহিক লেকচার: ধৈর্য', 'লেকচার', -5, {Camera: 'rk', Editing: 'tn', 'Thumbnail/Poster': 'nf'}, 'r', {end: 0, shoot: -5});
  pr('শীতের রাতের একটি গল্প', 'লেকচার', -3, {Editing: 'tn', 'Thumbnail/Poster': 'nf'}, 0, {due: 5}); pr('মায়ের দোয়া', 'নাটিকা', -4, {Script: 'ik', Direction: 'hd'}, 0, {pending: 1, due: 12}); pr('বইমেলার প্রমো', 'প্রমো / ওভিসি', 4, {Script: 'ik', Camera: 'rk'}, 0, {shoot: 6, due: 14, plat: 'Ahmadullah (FB)'});
  pr('পাহাড়ি পথের মাদ্রাসা', 'ডকুমেন্টারি', -24, {Script: 'ik', Camera: 'rk', Editing: 'tn', 'Thumbnail/Poster': 'nf'}, 'p', {end: -3, plat: 'As-Sunnah Foundation (YT)'}); pr('গাছের ছায়া', 'শর্টস', -12, {Editing: 'tn', 'Thumbnail/Poster': 'nf'}, 'p', {end: -6, plat: 'Ahmadullah (FB)'}); pr('এক মিনিটে আদব: পর্ব ৭', 'শর্টস', -10, {Script: 'ik', Editing: 'tn'}, 'p', {end: -5, plat: 'Ahmadullah (FB)'});
  S.gear = [['g1', 'Sony A7 IV', 'Camera'], ['g2', 'Canon R6', 'Camera'], ['g3', 'DJI RS 3 gimbal', 'Gimbal'], ['g4', 'Softbox pair', 'Light'], ['g5', 'Rode boom mic', 'Sound'], ['g6', 'DJI Air drone', 'Drone']].map(([id, name, kind]) => ({id, name, kind}));
  S.bookings = [{id: 'b1', gear: 'g2', from: d(0), to: d(1), uid: 'rk', why: 'লেকচার রেকর্ডিং'}, {id: 'b2', gear: 'g5', from: d(2), to: d(2), uid: 'tn', why: ''}];
  S.ideas = [{id: 'i1', uid: 'tn', text: 'রমজানের আগে “এক মিনিটে রোজার মাসআলা” নামে ৩০টি ছোট ভিডিও করা যায়।', at: d(-1) + 'T10:00:00Z', state: 'liked'}, {id: 'i2', uid: 'nf', text: 'প্রতি শুক্রবারের পোস্টারে একই ফ্রেম ব্যবহার করলে চেনা সহজ হবে।', at: d(-3) + 'T10:00:00Z', state: 'new'}];
  const say = (to, kind, t, by, n, x = '') => ({id: id('n'), to, kind, title: t.title, ref: t.id, by, at: d(n) + 'T08:00:00Z', x, seen: false}), find = n => S.tasks.find(t => t.title === n);
  const bell = [say('tn', 'assign', find('শীতের রাতের একটি গল্প'), 'ik', -3, 'Editing'), say('tn', 'fix', a, 'hd', -1, 'মাঝির নামের বানান ঠিক করতে হবে'), say('tn', 'shoot', b, 'ik', 0, b.shootingDate), say('nf', 'assign', find('শীতের রাতের একটি গল্প'), 'ik', -3, 'Thumbnail/Poster'), say('ik', 'first', find('সাপ্তাহিক লেকচার: ধৈর্য'), 'fr', 0), say('hd', 'final', find('প্রশ্নোত্তর: নামাজের ভুল'), 'ik', 0), say('fr', 'ready', find('ফজরের ডাক'), 'hd', 0)];
  Object.defineProperty(S, 'notices', {get: () => bell.filter(n => n.to === S.me?.id)});
  const W = [['নদীর ওপারে', 'নাটিকা'], ['ফজরের ডাক', 'হারিয়ে যাওয়া সুন্নাহ'], ['এক মিনিটে আদব', 'শর্টস'], ['পাহাড়ি পথের মাদ্রাসা', 'ডকুমেন্টারি'], ['গাছের ছায়া', 'শর্টস'], ['বইয়ের সাথে এক সন্ধ্যা', 'লেকচার'], ['শীতের রাতে', 'ডকুমেন্টারি'], ['মায়ের দোয়া', 'নাটিকা']];
  S.works = W.map(([title, category], i) => ({id: id('w'), title, category, url: '', popular: i % 3 !== 2, month: today.slice(0, 7), createdAt: d(-i * 9) + 'T00:00:00Z'}));
  const SH = {tn: [0, 7, 2, 4, 6], nf: [1, 5, 7, 0], sk: [4, 2, 6], rk: [3, 0, 1], ik: [7, 1, 0], fr: [5, 3], hd: [3, 7]};
  S.arts = {'নদীর ওপারে': 'river', 'ফজরের ডাক': 'mosque', 'এক মিনিটে আদব': 'mic', 'পাহাড়ি পথের মাদ্রাসা': 'hills', 'গাছের ছায়া': 'tree', 'বইয়ের সাথে এক সন্ধ্যা': 'book', 'শীতের রাতে': 'rain', 'মায়ের দোয়া': 'lantern', 'এক মিনিটে আদব: পর্ব ৭': 'mic', 'এক মিনিটে আদব: পর্ব ৮': 'mic', 'বই পড়ার কার্ড': 'book', 'আজ রাতের ঘোষণা': 'night'};
  S.shows = Object.entries(SH).flatMap(([uid, ws]) => ws.map(w => ({id: id('s'), uid, type: 'video', title: W[w][0], link: '', image: null, createdAt: d(-w) + 'T00:00:00Z'})));
  S.log = [{id: 'l1', at: d(-1) + 'T11:20:00Z', name: 'Harun Siddik', k: 'Final tick: {0}', v: ['ফজরের ডাক'], ref: find('ফজরের ডাক').id}, {id: 'l2', at: d(-4) + 'T09:05:00Z', name: 'Imran Kabir', k: 'Added “{0}” to the sheet', v: ['মায়ের দোয়া'], ref: find('মায়ের দোয়া').id}, {id: 'l3', at: d(-2) + 'T09:05:00Z', name: 'Imran Kabir', k: '“{0}”: {1} changed from {2} to {3}', v: ['নদীর ওপারে', 'Editing', '-', 'Tanvir Rahman'], ref: a.id}];
  S.trash = [{id: 'tr1', col: 'portfolio', title: 'পুরনো ঘোষণা', by: 'fr', at: d(-2) + 'T09:00:00Z', data: {title: 'পুরনো ঘোষণা', category: 'অন্যান্য', url: '', popular: false}}];
  for (const k of ['users', 'recent', 'production', 'mine', 'works', 'pub']) S.loaded[k] = true;

  const LIST = {tasks: 'tasks', users: 'users', portfolio: 'works', memberPortfolio: 'shows', trash: 'trash', activity: 'log', gear: 'gear', bookings: 'bookings', ideas: 'ideas'}, at = c => c === 'notices' ? bell : S[LIST[c]];
  const set = (x, up) => { for (const [k, v] of Object.entries(up)) { const p = k.split('.'), last = p.pop(), o = p.reduce((y, q) => y[q] ||= {}, x); if (v === DEL) delete o[last]; else o[last] = v; } };
  const ok = v => { S.changed(); return Promise.resolve(v); };
  S.io = {
    DEL, create: (c, data) => { const x = {...data, id: id('n')}; at(c).unshift(x); return ok(x.id); },
    createMany: (c, l) => { const ids = l.map(x => { const y = {...x, id: id('n')}; at(c).push(y); return y.id; }); return ok(ids); },
    update: (c, i, up) => { const x = at(c).find(x => x.id === i); set(x, up); if (S.me?.id === i) S.me = x; return ok(); },
    move: (c, i, title) => { const l = at(c), k = l.findIndex(x => x.id === i), [data] = l.splice(k, 1); S.trash.unshift({id: i, col: c, title, data, by: S.me.id, at: new Date().toISOString()}); return ok(); },
    restore: x => { S[LIST[x.col]].push({...x.data, id: x.id}); S.trash = S.trash.filter(y => y !== x); return ok(); },
    saveSettings: up => { Object.assign(S.raw, up); return ok(); }, loadMonth: () => ok(), backup: () => Promise.reject({code: 'demo'}), history: async i => S.log.filter(x => x.ref === i), nasheed: () => Promise.reject({code: 'demo'}), saveNasheed: () => ok(),
    remove: (c, i) => { const l = at(c), k = l.findIndex(x => x.id === i); if (k >= 0) l.splice(k, 1); return ok(); },
    login: () => S.io.as('tn'), google: () => S.io.as('tn'), forgot: () => ok(), signup: () => ok(), finish: () => ok(),
    as: i => { S.auth = 'in'; S.me = S.user(i); return ok(); }, logout: () => { S.auth = 'out'; S.me = null; location.hash = 'home'; return ok(); }
  };
  S.auth = 'out';
  // before signing in, visitors see the same people and totals the real site would publish
  Object.defineProperty(S, 'profiles', {get: () => S.users.filter(u => u.approved)});
  // keep the chosen person and half-typed text when a new version of the sample is published
  addEventListener('DOMContentLoaded', () => { const h = window.claude?.hot; h?.snapshot(() => ({who: S.me?.id, typed: U.typed})); h?.ready?.(x => { if (x?.typed) U.typed = x.typed; if (S.user(x?.who)) S.io.as(x.who); }); });
})();
