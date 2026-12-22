// The sample: the same pages with invented people and work, kept in memory. Nothing is saved or sent.
(() => {
  const S = Store, today = Core.iso(new Date()), d = n => Core.addDays(today, n), DEL = {};
  let n = 0; const id = p => p + (++n).toString(36) + 'x';
  // small repeatable random numbers, so the sample looks the same each time it opens
  let seed = 7; const rnd = k => (seed = seed * 16807 % 2147483647) % k;
  const P = [['tn', 'তানভীর রহমান', 'ভিডিও এডিটর', 'গল্পের ছন্দ ধরে এডিট করি। নাটিকা আর শর্টস বেশি করা হয়।'], ['nf', 'নাফিস চৌধুরী', 'গ্রাফিক ডিজাইনার', 'থাম্বনেইল, পোস্টার ও ফটোকার্ডে এক নজরে কথাটা বোঝানোর চেষ্টা করি।'], ['sk', 'সাকিব আলম', 'সোশ্যাল মিডিয়া এক্সিকিউটিভ', 'কোন কথা কখন, কোথায় পোস্ট হবে, সেটা দেখি।'], ['rk', 'রাকিব মাহমুদ', 'ক্যামেরা', 'মাঠে গিয়ে গল্প ক্যামেরায় ধরি।'], ['im', 'ইমরান কবির', 'প্রোডাকশন ম্যানেজার', 'স্ক্রিপ্ট লিখি, আর কে কোন কাজ করবেন তা ভাগ করে দিই।'], ['fr', 'ফারহান সাদিক', 'মিডিয়া সুপারভাইজার', 'টিমের কাজ সময়মতো এগোচ্ছে কি না, দেখি।']];
  S.users = P.map(([i, name, designation, bio], k) => ({id: i, name, designation, bio, email: i + '@example.com', photo: '', role: {fr: 'superadmin', im: 'producer'}[i] || 'member', approved: true, sortOrder: k + 1}));
  S.users.push({id: 'ar', name: 'আরমান খান', designation: 'ভিডিও এডিটর', bio: '', email: 'ar@example.com', photo: '', role: 'member', approved: false, sortOrder: 9});
  S.raw = {creditName: 'আপনার নাম', creditRole: 'আপনার পদবি', addressBn: 'এখানে ফাউন্ডেশনের ঠিকানা', heroDesc: 'ভিডিও, নাটিকা আর ডিজাইনে সুন্দর কথা পৌঁছে দিই মানুষের কাছে।', approvers: {first: '', final: 'fr'}, googleLogin: true,
    channelLinks: [{name: 'YouTube', url: 'https://www.youtube.com/'}, {name: 'Facebook', url: 'https://www.facebook.com/'}, {name: 'LinkedIn', url: 'https://www.linkedin.com/'}], platforms: ['YouTube', 'Facebook', 'Instagram', 'LinkedIn']};
  const KIND = {tn: [['শর্টস', ['প্রশ্নোত্তর ক্লিপ', 'এক মিনিটে আদব', 'লেকচার থেকে শর্টস']], ['লেকচার', ['সাপ্তাহিক লেকচার কাট', 'মসজিদের আলোচনা']], ['জুমার প্রশ্নোত্তর', ['জুমার প্রশ্নোত্তর এডিট']]],
    nf: [['গ্রাফিক ডিজাইন', ['প্রতিদিনের কার্ড', 'জুমার পোস্টার', 'লেকচারের থাম্বনেইল', 'শীতবস্ত্রের ব্যানার']]], sk: [['কন্টেন্ট পাবলিশ', ['সকালের পোস্ট', 'সন্ধ্যার রিলস', 'স্টোরি সেট']], ['টাইটেল ও ক্যাপশন', ['লেকচারের টাইটেল', 'শর্টসের ক্যাপশন']]],
    rk: [['লেকচার', ['লেকচার রেকর্ডিং']], ['প্রমো / ওভিসি', ['ক্যাম্পেইনের ফুটেজ']]], im: [['নাটিকা স্ক্রিপ্ট', ['নতুন নাটিকার খসড়া']], ['প্রেস রিলিজ', ['শীতবস্ত্রের খবর']]], fr: [['অন্যান্য', ['সাপ্তাহিক পরিকল্পনা']]]};
  const own = (uid, date, cat, title, quantity, status = 'Completed') => S.tasks.push({id: id('t'), uid, memberName: S.user(uid).name, date, month: date.slice(0, 7), category: cat, productionType: cat, title, platform: uid === 'sk' ? 'Facebook' : '', status, isPipeline: false, quantity, rating: 0, createdAt: date + 'T09:00:00.000Z'});
  for (let i = -75; i <= 0; i++) { const day = d(i); if (Core.at(day).getDay() === 5) continue; for (const [u, ks] of Object.entries(KIND)) if (i < 0 ? rnd(10) < (u === 'fr' ? 1 : u === 'im' || u === 'rk' ? 4 : 8) : ['tn', 'nf', 'sk'].includes(u)) { const [c, ts] = ks[rnd(ks.length)]; own(u, day, c, ts[rnd(ts.length)], 1 + rnd(3)); } }
  own('tn', d(-1), 'শর্টস', 'এক মিনিটে আদব: পর্ব ৮', 1, 'Ongoing'); own('nf', d(0), 'গ্রাফিক ডিজাইন', 'বই পড়ার কার্ড', 2, 'Ongoing'); own('sk', d(0), 'কন্টেন্ট পাবলিশ', 'আজ রাতের ঘোষণা', 1, 'Ongoing');
  const WHO = {Script: ['im'], Direction: ['fr'], Camera: ['rk'], Light: ['rk'], Editing: ['tn'], 'Thumbnail/Poster': ['nf']};
  // title, kind, days from today when it began, finished stages, days between stages, approvals, published on
  const pr = (title, t, start, done, gap, ok = 0, pub = '', brief = '') => {
    const T = Core.TEMPLATES[t], list = T.s.map((s, i) => ({n: Core.label(s.col), col: s.col, uids: WHO[s.col], due: d(start + gap * (i + 1))})), f = Core.stageFields(list, S.users), stageDone = {};
    list.slice(0, done).forEach((s, i) => stageDone[Core.key(s.col)] = {at: d(Math.min(0, start + gap * (i + 1))), by: s.uids[0]});
    S.tasks.push({id: id('p'), uid: 'fr', ...f, stageDone, stageUids: [...new Set([...f.crewUids, 'sk'])], publishUid: 'sk', title, category: T.cat, productionType: T.cat, platform: 'YouTube, Facebook', quantity: 1, date: d(start), month: d(start).slice(0, 7), dueDate: d(start + gap * (list.length + 2)), brief, shootingDate: '',
      coordApproved: ok > 0, finalApproved: ok > 1, readyDate: ok > 1 ? d(-1) : '', publishDate: pub, status: pub ? 'Completed' : ok > 1 ? 'Ready' : 'Ongoing', isPipeline: true, isMasterProject: true, comments: {}, createdAt: d(start) + 'T08:00:00.000Z'});
    return S.tasks.at(-1);
  };
  const a = pr('নদীর ওপারে', 0, -13, 4, 3, 0, '', 'এক মাঝি আর তার ছেলের গল্প। শেষ দৃশ্যে নদীর শব্দ থাকবে, কথা কম।');
  a.comments = {c1: {uid: 'fr', name: 'ফারহান সাদিক', text: 'শুরুর শটটা আরও দুই সেকেন্ড রাখলে ভালো হয়।', at: d(-1) + 'T10:00:00Z'}, c2: {uid: 'im', name: 'ইমরান কবির', text: 'মাঝির সংলাপের নতুন লেখাটা স্ক্রিপ্টে দিয়েছি।', at: d(0) + 'T05:00:00Z'}};
  pr('শীতের রাতে', 1, -14, 2, 4); pr('ফজরের ডাক', 2, -16, 4, 3, 2); pr('মায়ের দোয়া', 0, -4, 1, 4); pr('গাছের ছায়া', 3, -5, 2, 2, 1); pr('বইয়ের সাথে এক সন্ধ্যা', 3, -4, 2, 2); pr('পাহাড়ি পথের মাদ্রাসা', 1, -24, 4, 4, 2, d(-3)); pr('এক মিনিটে আদব: পর্ব ৭', 3, -10, 2, 2, 2, d(-5));
  const W = [['নদীর ওপারে', 'নাটিকা'], ['ফজরের ডাক', 'হারিয়ে যাওয়া সুন্নাহ'], ['এক মিনিটে আদব', 'শর্টস'], ['পাহাড়ি পথের মাদ্রাসা', 'ডকুমেন্টারি'], ['গাছের ছায়া', 'শর্টস'], ['বইয়ের সাথে এক সন্ধ্যা', 'লেকচার'], ['শীতের রাতে', 'ডকুমেন্টারি'], ['মায়ের দোয়া', 'নাটিকা']];
  S.works = W.map(([title, category], i) => ({id: id('w'), title, category, url: '', popular: i < 6, month: today.slice(0, 7)}));
  const SH = {tn: [0, 7, 2, 4, 6], nf: [1, 5, 7, 0], sk: [4, 2, 6], rk: [3, 0, 1], im: [7, 1, 0], fr: [5, 3]};
  S.arts = {'নদীর ওপারে': 'river', 'ফজরের ডাক': 'mosque', 'এক মিনিটে আদব': 'mic', 'পাহাড়ি পথের মাদ্রাসা': 'hills', 'গাছের ছায়া': 'tree', 'বইয়ের সাথে এক সন্ধ্যা': 'book', 'শীতের রাতে': 'rain', 'মায়ের দোয়া': 'lantern', 'এক মিনিটে আদব: পর্ব ৭': 'mic', 'এক মিনিটে আদব: পর্ব ৮': 'mic', 'বই পড়ার কার্ড': 'book', 'আজ রাতের ঘোষণা': 'night'};
  S.shows = Object.entries(SH).flatMap(([uid, ws]) => ws.map(w => ({id: id('s'), uid, type: 'video', title: W[w][0], link: '', image: null, createdAt: d(-w) + 'T00:00:00Z'})));
  S.log = [{id: 'l1', at: d(-1) + 'T11:20:00Z', name: 'ফারহান সাদিক', text: 'চূড়ান্ত অনুমোদন: ফজরের ডাক'}, {id: 'l2', at: d(-2) + 'T09:05:00Z', name: 'ফারহান সাদিক', text: 'নতুন প্রোডাকশন: মায়ের দোয়া'}];
  S.trash = [{id: 'tr1', col: 'portfolio', title: 'পুরনো ঘোষণা', by: 'fr', at: d(-2) + 'T09:00:00Z', data: {title: 'পুরনো ঘোষণা', category: 'অন্যান্য', url: '', popular: false}}];
  for (const k of ['users', 'recent', 'production', 'mine', 'works']) S.loaded[k] = true;

  const LIST = {tasks: 'tasks', users: 'users', portfolio: 'works', memberPortfolio: 'shows', trash: 'trash', activity: 'log'};
  const set = (x, up) => { for (const [k, v] of Object.entries(up)) { const [p, q] = k.split('.'); if (v === DEL) delete x[p]?.[q]; else if (q) (x[p] ||= {})[q] = v; else x[k] = v; } };
  const ok = v => { S.changed(); return Promise.resolve(v); };
  S.io = {
    DEL, create: (c, data) => { const x = {...data, id: id('n')}; S[LIST[c]].unshift(x); return ok(x.id); },
    createMany: (c, l) => { const ids = l.map(x => { const y = {...x, id: id('n')}; S[LIST[c]].push(y); return y.id; }); return ok(ids); },
    update: (c, i, up) => { const x = S[LIST[c]].find(x => x.id === i); set(x, up); if (S.me?.id === i) S.me = x; return ok(); },
    move: (c, i, title) => { const l = S[LIST[c]], k = l.findIndex(x => x.id === i), [data] = l.splice(k, 1); S.trash.unshift({id: i, col: c, title, data, by: S.me.id, at: new Date().toISOString()}); return ok(); },
    restore: x => { S[LIST[x.col]].push({...x.data, id: x.id}); S.trash = S.trash.filter(y => y !== x); return ok(); },
    saveSettings: up => { Object.assign(S.raw, up); return ok(); }, loadMonth: () => ok(), backup: () => Promise.reject({code: 'demo'}),
    login: () => S.io.as('tn'), google: () => S.io.as('tn'), forgot: () => ok(), signup: () => ok(), finish: () => ok(),
    as: i => { S.auth = 'in'; S.me = S.user(i); return ok(); }, logout: () => { S.auth = 'out'; S.me = null; location.hash = 'home'; return ok(); }
  };
  S.auth = 'out';
  // before signing in, visitors see the same people and totals the real site would publish
  Object.defineProperty(S, 'profiles', {get: () => S.users.filter(u => u.approved)});
  S.month = ym => Core.stats(S.rows, ym);
  // keep the chosen person and half-typed text when a new version of the sample is published
  addEventListener('DOMContentLoaded', () => { const h = window.claude?.hot; h?.snapshot(() => ({who: S.me?.id, typed: U.typed})); h?.ready?.(x => { if (x?.typed) U.typed = x.typed; if (S.user(x?.who)) S.io.as(x.who); }); });
})();
