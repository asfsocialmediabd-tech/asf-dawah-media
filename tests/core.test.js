// Run with: node --test tests/
const test = require('node:test'), assert = require('node:assert'), C = require('../new/core.js');
const users = [{id: 'a', name: 'আলী'}, {id: 'b', name: 'বেলাল'}], cats = C.settings().portfolioCategories;
const proj = o => ({id: 'p', isPipeline: true, title: 'গল্প', productionType: 'নাটিকা', date: '2026-11-20', month: '2026-11', status: 'Ongoing', quantity: 1, sheetRoles: {Editing: 'আলী', 'Thumbnail/Poster': 'আলী, বেলাল', Script: 'OutSourcing'}, ...o});

test('older production is read from the sheet columns, in the order the work is done', () => {
  const s = C.stages(proj(), users);
  assert.deepEqual(s.map(x => [x.n, x.uids.join(), x.out.join(), x.done]), [['স্ক্রিপ্ট', '', 'OutSourcing', ''], ['এডিটিং', 'a', '', ''], ['থাম্বনেইল/পোস্টার', 'a,b', '', '']]);
});
test('a production counts only when it is published, once for every role', () => {
  const at = o => C.credits([proj(o)], users, cats);
  assert.equal(C.stats(at({readyDate: '2026-12-02', status: 'Ready', coordApproved: true, finalApproved: true}), '2026-12').total, 0);
  assert.deepEqual(at({readyDate: '2026-12-02', status: 'Ready'}).map(r => r.state), ['ready', 'ready', 'ready']);
  const s = C.stats(at({readyDate: '2026-12-02', publishDate: '2026-12-05', status: 'Completed'}), '2026-12');
  assert.deepEqual(s.members, {a: {total: 2, cats: {'নাটিকা': 1, 'গ্রাফিক ডিজাইন': 1}, days: {5: 2}}, b: {total: 1, cats: {'গ্রাফিক ডিজাইন': 1}, days: {5: 1}}});
  assert.deepEqual([s.total, s.cats, s.days], [1, {'নাটিকা': 1}, {5: 1}]);
});
test('the same work on the sheet and on the profile is counted once', () => {
  const pub = proj({publishDate: '2026-12-05', status: 'Completed'}), own = o => ({id: 'o', uid: 'a', title: ' গল্প। ', status: 'Completed', date: '2026-12-04', month: '2026-12', category: 'নাটিকা', quantity: 1, ...o}), n = o => C.stats(C.credits([pub, own(o)], users, cats), '2026-12').members.a.total;
  assert.equal(n(), 2); assert.equal(n({notDup: true}), 3); assert.equal(n({title: 'অন্য কাজ'}), 3); assert.equal(C.stats(C.credits([pub, own({uid: 'c'})], users, cats), '2026-12').members.c.total, 1);
  assert.equal(C.onSheet('গল্প', 'a', [pub], users, '2026-12-04').how, 'same'); assert.equal(C.onSheet('গল্প', 'c', [pub], users, '2026-12-04'), null); assert.equal(C.onSheet('পর্ব ৮ আদব', 'a', [proj({title: 'পর্ব ৭ আদব'})], users, '2026-12-04'), null);
});
test('the days and the state of a production', () => {
  assert.equal(C.workDays(proj({readyDate: '2026-11-25'}), '2026-12-10'), 6); assert.equal(C.workDays(proj(), '2026-11-21'), 2);
  assert.equal(C.status(proj({date: '2026-12-30'}), '2026-12-10'), 'upcoming'); assert.equal(C.status(proj({status: 'Pending'}), '2026-12-10'), 'pending'); assert.equal(C.status(proj({readyDate: '2026-12-01'}), '2026-12-10'), 'ready');
});
test('dates as people write them in a spreadsheet', () => {
  for (const [v, d] of [['2026-12-03', '2026-12-03'], ['03/12/2026', '2026-12-03'], ['3 Dec 2026', '2026-12-03'], ['3-Dec-26', '2026-12-03'], ['31/02/2026', ''], ['soon', '']]) assert.equal(C.readDate(v), d);
});
test('columns of the sheet: hidden, renamed, added and in the chosen order', () => {
  const on = r => C.sheetCols(C.settings(r)).filter(c => c.on), first = on({}); assert.ok(!first.some(c => ['archiving', 'rating'].includes(c.k)));
  assert.ok(!on({sheetHide: ['due', 'archiving', 'rating']}).some(c => c.k === 'due')); assert.ok(on({sheetHide: []}).some(c => c.k === 'archiving'));
  assert.ok(on({sheetExtra: [{k: 'x1', n: 'Voice over', t: 'text'}]}).some(c => c.name === 'Voice over'));
});
test('saving stages keeps what the old site reads, and a later change there wins', () => {
  const f = C.stageFields([{n: 'এডিটিং', col: 'Editing', uids: ['b'], due: '2026-12-10'}], users);
  assert.equal(f.sheetRoles.Editing, 'বেলাল'); assert.deepEqual(f.crewUids, ['b']);
  assert.equal(C.stages(proj(f), users)[0].uids[0], 'b');
  assert.equal(C.stages(proj({...f, sheetRoles: {Editing: 'আলী'}}), users)[0].uids[0], 'a');
});
test('a renamed member keeps their stages', () => {
  const f = C.stageFields([{n: 'এডিটিং', col: 'Editing', uids: ['b']}], users);
  assert.deepEqual(C.stages(proj(f), [users[0], {id: 'b', name: 'বেলাল হোসেন'}])[0].uids, ['b']);
});
test('several lines become several entries', () => {
  assert.deepEqual(C.parseLines('জুমার বয়ান কাট x3\n\nফটোকার্ড ৫টি\nপর্ব ৮\nপোস্ট, ২টি'), [{title: 'জুমার বয়ান কাট', qty: 3}, {title: 'ফটোকার্ড', qty: 5}, {title: 'পর্ব ৮', qty: 1}, {title: 'পোস্ট', qty: 2}]);
});
test('only real YouTube links are accepted for portfolios', () => {
  assert.equal(C.youtube('https://youtu.be/abcdefghijk?t=3'), 'abcdefghijk');
  assert.equal(C.youtube('https://www.youtube.com/watch?app=desktop&v=abcdefghijk'), 'abcdefghijk');
  assert.equal(C.youtube('https://evil.com/?u=youtu.be/abcdefghijk'), '');
  assert.equal(C.link('javascript:alert(1)'), '');
});
test('dates', () => { assert.equal(C.addDays('2026-12-31', 1), '2027-01-01'); assert.equal(C.addMonths('2026-01', -1), '2025-12'); assert.equal(C.day('2026-12-05'), '৫ ডিসেম্বর'); });
test('the next part of a series is suggested', () => {
  assert.equal(C.nextTitle('এক মিনিটে আদব: পর্ব ৮'), 'এক মিনিটে আদব: পর্ব ৯'); assert.equal(C.nextTitle('Part 09'), 'Part 10'); assert.equal(C.nextTitle('মায়ের দোয়া'), '');
});
test('the category is guessed from earlier work, never invented', () => {
  const rows = [{title: 'জুমার বয়ান কাট', cat: 'লেকচার'}, {title: 'ঈদ ফটোকার্ড', cat: 'গ্রাফিক ডিজাইন'}];
  assert.equal(C.guess('জুমার বয়ান কাট', rows, cats).cat, 'লেকচার'); assert.ok(cats.includes(C.guess('xyz', [], cats).cat));
});
test('moving a card forward and back again keeps the stages in step', () => {
  const t = proj(), ks = C.stages(t, users), up = C.move(t, users, 'Thumbnail/Poster', 'a', '2026-12-02');
  assert.equal(up['stageDone.' + ks[0].k].at, '2026-12-02'); assert.equal(C.move(t, users, 'nowhere', 'a', '2026-12-02'), null);
  const back = C.move({...t, stageDone: {[ks[0].k]: up['stageDone.' + ks[0].k]}}, users, 'Editing', 'a', '2026-12-03');
  assert.equal(back['stageDone.' + ks[0].k], null);
  assert.equal(C.move(t, users, 'published', 'a', '2026-12-04').publishDate, '2026-12-04');
});
test('an ordinary member has no extra powers, and a role can be switched off', () => {
  assert.deepEqual(C.settings().roles.member.can, []); assert.deepEqual(C.settings().roles.producer.can, ['prod', 'publish', 'export']); assert.ok(C.settings().roles.content.can.includes('prod')); assert.ok(!C.settings().roles.content.can.includes('approve')); assert.equal(C.settings({roles: {content: {off: true}}}).roles.content, undefined);
});
test('the plan of the old site becomes a list with amounts', () => {
  const l = C.planLines('ডকুমেন্টারি পরিকল্পনা:\n১. শীতের ডকুমেন্টারি\n২. নাটিকা ৩টি।\n\n- Book fair 2 টা');
  assert.deepEqual(l, [{t: 'ডকুমেন্টারি: শীতের ডকুমেন্টারি', n: 1}, {t: 'ডকুমেন্টারি: নাটিকা ৩টি', n: 3}, {t: 'ডকুমেন্টারি: Book fair 2 টা', n: 2}]);
  const items = C.planItems(l), k = Object.keys(items); items[k[0]].done = true; items[k[1]].d = 1; const s = C.planSum({items});
  assert.deepEqual([s.n, s.done, s.left.length, s.pct], [3, 1, 2, 44]); assert.equal(C.planSum(undefined).pct, 0);
});
test('readable addresses are short, never shared, and always the same', () => {
  const u = [{id: '1', name: 'Md. Rakib Mahmud'}, {id: '2', name: 'Rakib Hasan'}, {id: '3', name: 'আলী'}, {id: '4', name: 'Omar', slug: 'Rakib'}];
  assert.deepEqual([...C.slugs(u)].sort(), [['1', 'rakib-mahmud'], ['2', 'rakib-hasan'], ['3', 'member-2'], ['4', 'rakib']].sort());
});
test('time taken against time given; waiting for others is not counted', () => {
  const t = {id: 'w', title: 'x', date: '2026-12-01', dueDate: '2026-12-01', status: 'Ongoing'};
  assert.deepEqual([C.pace(t, '2026-12-04').given, C.pace(t, '2026-12-04').took, C.pace(t, '2026-12-04').late], [1, 4, 3]); assert.equal(C.pace(t, '2026-12-04', 2).late, 1); assert.equal(C.pace({...t, dueDate: ''}, '2026-12-04'), null);
  const rows = [{uid: 'a', id: 'w', k: 's', t}, {uid: 'a', id: 'o', date: '2026-12-02', done: true}], m = (recs, since, own) => C.mine(rows, recs, 'a', '2026-12', '2026-12-06', d => C.dayOff(d, C.settings({holidays: []}), own), since);
  assert.equal(m([]).late.length, 1); assert.equal(m([{uid: 'a', kind: 'why', ref: 'w', days: 5}]).late.length, 0);
  assert.deepEqual(m([]).empty, ['2026-12-01', '2026-12-03', '2026-12-05']); assert.deepEqual(m([], '2026-12-04').empty, ['2026-12-05']);
  const off = m([], '', {days: {'2026-12-01': true, '2026-12-02': true, '2026-12-06': true}, weekly: [{d: 6, from: '', to: ''}]}); assert.deepEqual(off.empty, ['2026-12-03']); assert.deepEqual(off.leave, ['2026-12-01', '2026-12-05', '2026-12-06']);
});
test('days off: for everybody, one day of a person, and a day of every week', () => {
  const s = C.settings({holidays: [{n: 'ঈদ', from: '2027-03-09', to: '2027-03-11'}]}), k = (d, own) => C.dayOff(d, s, own);
  assert.deepEqual(k('2026-12-25'), {k: 'all', n: ''}); assert.equal(k('2027-03-10').n, 'ঈদ'); assert.equal(k('2027-03-08'), null); assert.equal(k('2026-12-24', {days: {'2026-12-24': true}}).k, 'own');
  let w = C.weekSet(undefined, 6, '2026-12-27'); assert.deepEqual(C.weekNow({weekly: w}), [6]); assert.ok(k('2026-12-05', {weekly: w}).week); assert.deepEqual(C.weekSet(w, 6, '2026-12-27'), []);
  w = C.weekSet(w, 6, '2027-01-04'); assert.ok(k('2027-01-02', {weekly: w})); assert.equal(k('2027-01-09', {weekly: w}), null); assert.deepEqual(C.weekNow({weekly: C.weekSet(w, 6, '2027-01-04')}), [6]);
  w = C.weekSet(w, 0, '2027-01-04'); assert.equal(k('2027-01-03', {weekly: w}), null); assert.ok(k('2027-01-10', {weekly: w})); assert.deepEqual(C.weekNow({weekly: w}), [0]);
});
test('fixed names have an English and a Bangla form; the stored name stays', () => {
  C.settings({dict: {'নাটিকা': {en: 'Mini Drama'}}}); assert.equal(C.nameIn('en', 'নাটিকা'), 'Mini Drama'); assert.equal(C.nameIn('bn', 'নাটিকা'), 'নাটিকা'); C.settings({}); assert.equal(C.nameIn('en', 'শুটিং'), 'Shooting'); assert.equal(C.nameIn('en', 'কিছু একটা'), 'কিছু একটা');
});
test('parts of the home page added later take their place in a saved order', () => {
  const l = C.settings({homeOrder: ['people', 'month']}).homeOrder; assert.equal(l.length, new Set(l).size); assert.ok(l.includes('plan')); assert.ok(l.indexOf('people') < l.indexOf('month'));
});
test('the page of one kind of work adds up to the number shown for it', () => {
  const pub = proj({publishDate: '2026-12-05', status: 'Completed', quantity: 2}), own = (id, uid, category, quantity = 1) => ({id, uid, title: 'কাজ ' + id, status: 'Completed', date: '2026-12-04', month: '2026-12', category, quantity});
  const rows = C.credits([pub, own('x', 'a', 'শর্টস', 3), own('y', 'b', 'শর্টস'), own('z', 'b', 'মিটিং')], users, cats), s = C.stats(rows, '2026-12'), sum = c => C.works(rows, '2026-12', c).reduce((n, w) => n + w.qty, 0);
  for (const c in s.cats) assert.equal(sum(c), s.cats[c], c); assert.equal(sum(''), s.total); assert.deepEqual(C.works(rows, '2026-12', 'নাটিকা')[0].uids.sort(), ['a', 'b']);
});
test('meetings and copyright are only a number to visitors, until the list is changed', () => {
  const s = C.settings(); assert.deepEqual(s.quietCats.map(c => C.isQuiet(c, s.quietCats)), s.quietCats.map(() => true)); assert.equal(s.quietCats.length, 3); assert.ok(!C.isQuiet('শর্টস', s.quietCats));
});
test('new kinds of work join a saved list once; shooting is offered as itself and as four', () => {
  const l = C.settings({portfolioCategories: ['শর্টস', 'শুটিং', 'অন্যান্য']}).portfolioCategories; for (const c of C.SHOOT) assert.ok(l.includes(c)); assert.equal(l.length, new Set(l).size);
  assert.ok(!C.settings({portfolioCategories: ['শর্টস'], catsNew: 1}).portfolioCategories.includes(C.SHOOT[0])); assert.ok(C.ownCats(l).includes('শুটিং'));
  const kinds = n => C.settings({portfolioCategories: ['গ্রাফিক ডিজাইন', 'শর্টস'], catsNew: n}).portfolioCategories; assert.deepEqual(kinds(true), ['গ্রাফিক ডিজাইন', 'ফটোকার্ড', 'থাম্বনেইল', 'শর্টস', 'অন্যান্য']); assert.deepEqual(kinds(2), ['গ্রাফিক ডিজাইন', 'শর্টস', 'অন্যান্য']);
  const old = [{title: 'শীতের ফটোকার্ড', cat: 'গ্রাফিক ডিজাইন'}], g = t => C.guess(t, old, C.ownCats(l)).cat; assert.deepEqual(['শীতের ফটোকার্ড', 'নতুন লেকচারের থাম্বনেইল', 'শুটিং', 'মাঠে শ্যুট', 'হারিয়ে যাওয়া সুন্নাহ ফটোকার্ড'].map(g), ['ফটোকার্ড', 'থাম্বনেইল', 'শুটিং', 'শুটিং', 'হারিয়ে যাওয়া সুন্নাহ নিয়ে ফটোকার্ড']);
  assert.deepEqual(['জুমার আলোচনা, অডিটোরিয়াম', 'শায়খের আউটডোর লেকচার', 'আউটডোর শুট', 'স্টুডিও'].map(t => C.SHOOT.indexOf(C.shootOf(t))), [0, 3, 2, 1]);
});
test('a number inside a name is not an amount', () => {
  assert.deepEqual(C.parseLines('Sony FX3\nPoster x3\nপোস্টার ×2').map(x => [x.title, x.qty]), [['Sony FX3', 1], ['Poster', 3], ['পোস্টার', 2]]);
});
test('the report has every row of the sheet and counts a work once', () => {
  const own = (id, uid, category, quantity = 1, title = 'কাজ ' + id) => ({id, uid, title, status: 'Completed', date: '2026-12-04', month: '2026-12', category, quantity});
  const r = C.report(C.credits([own('x', 'a', 'শর্টস', 3), own('y', 'b', 'শুটিং', 1, 'অডিটোরিয়াম শুটিং'), own('z', 'b', 'টাইটেল ও ক্যাপশন', 2)], users, cats), '2026-12');
  assert.equal(r.rows.length, 25); assert.deepEqual([r.rows[15], r.rows[8], r.rows[22], r.rows[23], r.rows[24]], [3, 1, '', '', 6]); assert.equal(Object.values(r.rest).reduce((a, b) => a + b), 2);
  assert.equal(r.rows.slice(0, 24).reduce((a, b) => a + (+b || 0), 0) + 2, r.rows[24]); assert.deepEqual(r.from[15], {'শর্টস': 3});
});
test('the director keeps duties added later until the role is saved again', () => {
  const can = d => C.settings({roles: {director: d}}).roles.director.can; assert.ok(['plan', 'notes', 'report'].every(p => can({can: ['prod']}).includes(p))); assert.deepEqual(can({can: ['prod'], v: 2}), ['prod']);
});
test('Lost Sunnah counts episodes only: clips are shorts, studio work is shooting, an episode is counted once', () => {
  const L = 'হারিয়ে যাওয়া সুন্নাহ', card = o => proj({id: 'e12', title: L + '-১২', productionType: L, publishDate: '2026-11-20', status: 'Completed', ...o});
  let n = 0; const own = (uid, title, o) => ({id: 'w' + ++n, uid, title, status: 'Completed', date: '2026-11-21', month: '2026-11', category: L, productionType: L, quantity: 1, ...o});
  const st = l => C.stats(C.credits(l, users, cats), '2026-11');
  assert.deepEqual(st([card(), own('a', 'ক্লিপ বের করা', {quantity: 5}), own('a', 'আজানের সুন্নাহ'), own('b', 'স্টুডিও ও ক্যামেরা সেটআপ'), own('b', 'মরণব্যাধি', {category: 'গ্রাফিক ডিজাইন, থাম্বনেইল ও ফটোকার্ড'})]).cats, {[L]: 1, 'শর্টস': 6, 'স্টুডিও ও অন্যান্য শুটিং': 1, 'গ্রাফিক ডিজাইন': 1});
  assert.deepEqual(st([card({title: L + ' ১২ থেকে রিলস', quantity: 4})]).cats, {'শর্টস': 4});
  // written by hand as well: the card counts; without a card the entry itself is the episode, once for the team
  const twice = st([card(), own('a', 'প্রিয় নবীর হারিয়ে যাওয়া সুন্নাহ। পর্ব- ১২'), own('c', L + ' পর্ব ১২')]); assert.equal(twice.cats[L], 1); assert.equal(twice.total, 1); assert.equal(twice.members.c.cats[L], 1); assert.equal(twice.members.a.total, 2);
  const none = [own('a', L + ' পর্ব-০৭'), own('b', L + ' ৭ম পর্ব')]; assert.equal(st(none).cats[L], 1); assert.equal(C.works(C.credits(none, users, cats), '2026-11').length, 1);
  assert.equal(st([card({publishDate: '', readyDate: '2026-11-20', status: 'Ready'}), own('c', L + ' ১২')]).total, 0);
  assert.equal(C.episode('সেট প্রস্তুত ও রেকর্ড করেছি ২ পর্ব'), 0); assert.ok(!C.ownCats(cats).includes(L)); assert.equal(C.guess(L + ' থেকে ৩টি ক্লিপ', [], cats).cat, 'শর্টস');
});
test('clips and cards stand under the long video they came from, only when somebody said so', () => {
  let n = 0; const w = (title, cat, o) => ({id: 'x' + ++n, uid: 'a', title, status: 'Completed', date: '2026-12-10', month: '2026-12', category: cat, quantity: 1, ...o}), made = l => C.made(C.credits(l, users, cats));
  const l = w('রোজার ফজিলত', 'লেকচার'), l2 = w('দাড়ি রাখা', 'বড় ভিডিও', {noClips: true}), out = made([l, w('রোজার ফজিলত', 'বড় ভিডিও', {uid: 'b', date: '2026-12-11'}), l2, w('ক্লিপ', 'শর্টস', {from: l.id, quantity: 3}), w('কার্ড', 'গ্রাফিক ডিজাইন', {from: 'x3'}), w('রোজার ফজিলত ক্লিপ', 'শর্টস'), w('হারানো', 'শর্টস', {from: 'gone'})]);
  assert.deepEqual(out.map(s => [s.title, s.parts.length, s.clips, s.skip, s.uids.join()]).sort(), [['দাড়ি রাখা', 0, 0, true, 'a'], ['রোজার ফজিলত', 2, 3, false, 'a,b']]);
  const L = 'হারিয়ে যাওয়া সুন্নাহ', ep = made([proj({id: 'e14', title: L + ' - 14', productionType: L, publishDate: '2026-12-11', status: 'Completed'}), w(L + ' ১৪ থেকে রিলস', 'শর্টস', {quantity: 4}), w(L + ' ১৫ থেকে রিলস', 'শর্টস')]);
  assert.deepEqual(ep.map(s => [s.id, s.clips]), [['e14', 4]]);
});
test('the open work of the team: each work once, the same for the team and for visitors', () => {
  const l = [proj({id: 'r', status: 'Ready', readyDate: '2026-12-02'}), proj({id: 'n', stageDone: {}}), proj({id: 'e', title: 'কেউ নেই', sheetRoles: {}}), proj({id: 'f', date: '2999-01-01'}), proj({id: 'd', publishDate: '2026-12-05', status: 'Completed'}),
    {id: 'o', uid: 'a', title: 'মিটিং', category: 'মিটিং', status: 'Pending', date: '2026-12-01', month: '2026-12', quantity: 1}, {id: 'x', uid: 'b', title: 'শেষ', category: 'শর্টস', status: 'Completed', date: '2026-12-01', month: '2026-12', quantity: 1}];
  const pipe = l.filter(t => t.isPipeline), rows = C.credits(l, users, cats), team = C.openWorks(rows, pipe, cats, users), by = Object.fromEntries(team.map(w => [w.id, w]));
  assert.deepEqual(Object.fromEntries(team.map(w => [w.id, w.state])), {r: 'ready', n: 'run', e: 'run', f: 'wait', o: 'wait'});
  assert.deepEqual([by.r.uids, by.e.uids, by.f.soon, by.n.pipe, by.o.pipe, by.r.at], [['a', 'b'], [], true, true, false, '']);
  assert.deepEqual([by.n.at, by.n.out], [C.nowAt(pipe[1], users), ['OutSourcing']]);
  // what visitors read: the sheet without its ticks, with the stage of now written beside it
  const copy = pipe.map(({stageDone, ...t}) => ({...t, ...(at => at ? {at} : {})(C.nowAt(t, users))})), seen = C.openWorks(rows.map(({t, ...r}) => r), copy, cats, users, true);
  assert.deepEqual(seen, team);
});
test('today and tomorrow: the next day comes by itself, what is left stands apart with its date, and work finished on the site is finished here', () => {
  const on = '2026-12-27', w = (id, uid, x) => ({id, uid, title: id, category: 'শর্টস', status: 'Ongoing', date: '2026-12-26', month: '2026-12', quantity: 1, ...x}), g = (id, day, x) => ({id, uid: 'a', title: id, ref: '', day, time: '', note: '', done: '', ...x});
  const rows = C.credits([w('r1', 'a'), w('r2', 'a'), w('f1', 'a', {status: 'Completed', date: on}), w('f0', 'a', {status: 'Completed'}), w('o', 'b')], users, cats);
  const l = [g('left', '2026-12-25'), g('now', on, {time: '16:00'}), g('early', on, {time: '09:00', ref: 'r1'}), g('next', '2026-12-28', {ref: 'r2'}), g('far', '2026-12-30'), g('ticked', on, {done: on}), g('old', '2026-12-26', {done: '2026-12-26'}), g('site', on, {ref: 'f1'}), g('site0', '2026-12-26', {ref: 'f0'}), g('gone', on, {ref: 'deleted'}), g('other', on, {uid: 'b'})];
  const o = C.dayOf(l, rows, 'a', on), ids = k => o[k].map(x => x.id);
  assert.deepEqual([ids('now'), ids('next'), ids('run'), ids('old'), ids('open').sort()], [['early', 'now', 'gone', 'ticked', 'site'], ['next', 'far'], [], ['r2', 'left'], ['r1', 'r2']]);
  assert.deepEqual(o.old.map(x => x.from), ['2026-12-26', '2026-12-25']); assert.equal(o.now[0].title, 'r1'); assert.equal(o.now.find(x => x.id === 'site').end, on);
  assert.ok(C.dayOf(l, rows, 'a', '2026-12-28').now.some(x => x.id === 'next')); assert.ok(C.dayOf(l, rows, 'a', '2026-12-28').old.some(x => x.id === 'now' && x.from === on));
  assert.deepEqual(o.now.filter(x => C.dayLate(x, on, '12:00')).map(x => x.id), ['early']);
  assert.deepEqual(['00:30', '05:00', '09:15', '12:00', '15:30', '18:00', '20:00', '', 'x'].map(C.clock), ['রাত ১২:৩০', 'ভোর ৫টা', 'সকাল ৯:১৫', 'দুপুর ১২টা', 'বিকাল ৩:৩০', 'সন্ধ্যা ৬টা', 'রাত ৮টা', '', '']);
});
test('today and tomorrow: earlier work and work with its date today or tomorrow come from the site by themselves, each once', c => {
  c.mock.timers.enable({apis: ['Date'], now: new Date('2026-12-27T06:00:00Z')});
  const on = '2026-12-27', eve = '2026-12-28', p = (id, x) => proj({id, title: id, date: '2026-12-20', ...x}), g = (ref, day) => ({id: 'g' + ref, uid: 'a', title: ref, ref, day, time: '', note: '', done: ''});
  const l = [p('run'), p('pend', {status: 'Pending'}), p('later', {date: '2027-01-05'}), p('eve', {date: eve}), p('due', {dueDate: eve}), p('shoot', {shootingDate: eve}), p('others', {shootingDate: eve, plan: {who: ['b']}}), p('ready', {status: 'Ready', readyDate: on}), p('out', {publishDate: on, status: 'Completed'}),
    {id: 'own', uid: 'a', title: 'own', category: 'শর্টস', status: 'Pending', date: '2026-12-26', month: '2026-12', quantity: 1}];
  const rows = C.credits(l, users, cats), o = C.dayOf([], rows, 'a', on), ids = k => o[k].map(x => x.id).sort();
  assert.deepEqual([ids('run'), ids('old')], [[], ['due', 'others', 'own', 'pend', 'run', 'shoot']]);
  assert.deepEqual(o.soon.map(r => r.id + ' ' + r.why).sort(), ['due Due', 'eve Starts', 'shoot Shooting']);
  const q = C.dayOf([g('pend', eve), g('due', eve), g('run', on)], rows, 'a', on);
  assert.deepEqual([q.old.some(r => r.id === 'pend'), q.soon.some(r => r.id === 'due'), q.old.some(r => r.id === 'run')], [false, false, false]);
  const n = C.dayOf([], rows, 'a', eve); assert.deepEqual(n.run.map(r => r.id + ' ' + r.why).sort(), ['due Due', 'eve Starts', 'shoot Shooting']); assert.ok(!n.old.some(r => ['due', 'eve', 'shoot'].includes(r.id)));
  // given for today and left: it keeps the work's own first date, and stands once
  const late = C.dayOf([g('run', on), g('run', eve)], rows, 'a', '2026-12-29').old.filter(x => x.ref === 'run' || x.id === 'run'); assert.ok(late.length && late.every(x => x.day && x.from === '2026-12-20'));
});

test('a work of several days shows on the days between, and is still counted once', () => {
  const on = '2026-12-27', own = o => ({id: 'o', uid: 'a', title: 'x', category: 'লেকচার', status: 'Completed', date: '2026-12-20', month: '2026-12', ...o}), rows = l => C.credits(l, [{id: 'a', name: 'A'}, {id: 'b', name: 'B'}], ['লেকচার', 'অন্যান্য']), days = (l, uid = 'a', still) => Object.keys(C.goingOn(rows(l), uid, '2026-12', still, on)).map(d => +d.slice(8));
  assert.deepEqual(days([own()]), []); assert.deepEqual(days([own({start: '2026-12-17'})]), [17, 18, 19]); assert.equal(C.stats(rows([own({start: '2026-12-17'})]), '2026-12').total, 1);
  assert.equal(days([own({start: '2026-12-01'})]).length, 19); assert.deepEqual(days([own({start: '2026-12-01', loose: true})]), [1, 2, 3, 4, 5, 6, 7]);
  const run = own({status: 'Ongoing', date: '2026-12-10'}); assert.deepEqual(days([run]), [10, 11, 12, 13, 14, 15, 16]); assert.deepEqual(days([{...run, status: 'Pending'}]), []); assert.equal(days([run], 'a', {o: ['2026-12-18']}).at(-1), 24);
  assert.ok(C.silent(rows([run])[0], [], on)); assert.ok(!C.silent(rows([run])[0], ['2026-12-25'], on)); assert.deepEqual(days([run], 'a', {o: ['2026-12-27']}), [10, 11, 12, 13, 14, 15, 16, 27]);
  const st = {s1: {n: 'Script', col: 'Script', o: 0, uids: ['a'], nm: 'A'}, s2: {n: 'Editing', col: 'Editing', o: 1, uids: ['b'], nm: 'B'}}, pr = o => ({id: 'p', isPipeline: true, title: 'নাটিকা ১', category: 'লেকচার', stages: st, sheetRoles: {Script: 'A', Editing: 'B'}, date: '2026-12-21', month: '2026-12', status: 'Ongoing', ...o});
  assert.deepEqual(days([pr({readyDate: '2026-12-24', publishDate: '2026-12-26', status: 'Completed'})], 'b'), [21, 22, 23, 24]);
  const dated = pr({stageDone: {s1: {at: '2026-12-23', by: 'a'}}}); assert.deepEqual(days([dated]), [21, 22, 23]); assert.deepEqual(days([dated], 'b'), [23, 24, 25, 26, 27]); assert.deepEqual(days([pr({stageDone: {s2: {at: '2026-12-25'}}})], 'b'), [21, 22, 23, 24, 25]);
  assert.deepEqual(C.mine(rows([own({start: '2026-12-17'})]), [], 'a', '2026-12', '2026-12-21', () => null, '2026-12-15').empty, ['2026-12-15', '2026-12-16']);
});

test('double works: on the sheet too, or twice on one day; only the super admin takes one off the list', () => {
  const on = '2026-12-10', o = (id, title, x) => ({id, uid: 'a', title, category: 'শর্টস', status: 'Completed', date: on, month: '2026-12', quantity: 1, createdAt: on + id, ...x}), p = proj({id: 'p', title: 'নদীর ওপারে নাটিকা', date: on});
  const l = [p, o('1', 'নদীর ওপারে নাটিকা এডিট', {notDup: true}), o('2', 'এক কাজ'), o('3', 'এক  কাজ'), o('4', 'এক কাজ', {date: '2026-12-11'}), o('5', 'এক কাজ', {uid: 'b'}), o('6', 'নদীর ওপারে নাটিকা', {dupOk: true})];
  assert.deepEqual(C.doubled(l, users).map(x => x.t.id + x.hit.how).sort(), ['1like', '3twice']);
});
test('Published Work: videos join by themselves, the line of the team wins, nothing is shown twice', () => {
  const list = [...cats, 'বড় ভিডিও'], v = (id, t, k = 'long', o = {}) => ({id: id.padEnd(11, 'x'), t, d: '2026-12-10', ch: 'a', k, views: 10, ...o}), cat = (t, k) => C.tubeCat(v('q', t, k), list);
  assert.equal(cat('হারিয়ে যাওয়া সুন্নাহ-১৫ | সালাত'), 'হারিয়ে যাওয়া সুন্নাহ'); assert.equal(cat('হারিয়ে যাওয়া সুন্নাহ', 'short'), 'শর্টস'); assert.equal(cat('এই সপ্তাহের জুমার বিশেষ প্রশ্নোত্তর পর্ব'), 'জুমার প্রশ্নোত্তর');
  assert.equal(cat('রজব মাসের আমল'), 'বড় ভিডিও'); assert.equal(cat('সদস্য সম্মেলন', 'live'), 'অন্যান্য'); assert.equal(C.tubeCat(v('q', 'রজব'), ['শর্টস', 'অন্যান্য']), 'অন্যান্য');
  const tube = [v('one', 'রজবের আমল | Shaikh Ahmadullah #waz', 'long', {pop: 1}), v('two', 'দুই'), v('three', 'তিন', 'short', {pop: 1}), v('four', 'চার')], url = i => 'https://youtu.be/' + i.padEnd(11, 'x') + '?si=abc';
  const picks = [{id: 'm', title: 'নিজের নাম', url: url('two'), category: 'নাটিকা', popular: true, createdAt: '2026-12-20'}, {id: 'h', title: 'তিন', url: url('three'), hidden: true}, {id: 's', title: 'চার', url: url('four'), popular: true, star: true}, {id: 'o', title: 'পুরনো', url: 'https://fb.com/x', createdAt: '2026-10-01'}];
  const l = C.published(picks, tube, list), by = i => l.find(w => w.id === i);
  assert.deepEqual(l.map(w => w.id).sort(), ['m', 'o', 's', 'yt-onexxxxxxxx']); assert.equal(by('yt-onexxxxxxxx').title, 'রজবের আমল'); assert.equal(by('yt-onexxxxxxxx').popular, true);
  assert.equal(by('m').category, 'নাটিকা'); assert.equal(by('m').popular, false); assert.equal(by('s').popular, true); assert.equal(by('o').popular, undefined); assert.equal(C.published(picks, null, list).length, 3);
});
test('Published Work: shorts are marked, whatever category or star they have', () => {
  const list = [...cats, 'বড় ভিডিও'], v = (id, k) => ({id: id.padEnd(11, 'x'), t: id, d: '2026-12-10', ch: 'a', k, views: 1}), u = i => 'https://youtu.be/' + i.padEnd(11, 'x');
  const l = C.published([{id: 'm', title: 'm', url: u('three'), category: 'নাটিকা', star: true, popular: true}, {id: 'n', title: 'n', url: 'https://www.youtube.com/shorts/abcdefghijk', category: 'নাটিকা'}, {id: 'o', title: 'o', url: 'https://fb.com/x', category: 'শর্টস'}, {id: 'p', title: 'p', url: 'https://fb.com/y', category: 'লেকচার'}], [v('one', 'long'), v('two', 'short'), v('three', 'short')], list);
  assert.deepEqual(l.filter(w => w.short).map(w => w.id).sort(), ['m', 'n', 'o', 'yt-twoxxxxxxxx']);
});
test('kinds of equipment: one name in both languages, and people may write their own', () => {
  assert.equal(C.gearKind('ক্যামেরা'), 'Camera'); assert.equal(C.gearKind(' camera '), 'Camera'); assert.equal(C.gearKind('মেমোরি  কার্ড'), 'মেমোরি কার্ড'); assert.equal(C.gearKind(undefined), '');
  assert.deepEqual(C.gearKinds([...C.GEAR, 'ক্যামেরা', '', 'Tripod head', 'tripod head']), [...C.GEAR, 'Tripod head']);
});
test('several pieces of the same equipment: here, lent, in repair, and a part that comes back', () => {
  const g = {id: 'b', qty: 5, fix: 1}, slip = items => [{items}];
  assert.deepEqual(C.gearCount(g, slip([{id: 'b', q: 2, back: ''}, {id: 'b', q: 1, back: '2026-12-29'}, {id: 'x', back: ''}])), {all: 5, fix: 1, out: 2, here: 2});
  assert.deepEqual(C.gearCount({id: 'a'}, slip([{id: 'a', back: ''}])), {all: 1, fix: 0, out: 1, here: 0}); assert.deepEqual(C.gearCount({id: 'a', state: 'repair'}, []), {all: 1, fix: 1, out: 0, here: 0});
  const l = C.gearBack([{id: 'b', q: 3, back: '', cond: ''}], 0, 2, '2026-12-30'); assert.deepEqual(l.map(i => [i.q, i.back]), [[2, '2026-12-30'], [1, '']]);
  assert.deepEqual(C.gearBack([{id: 'a', back: '', cond: ''}], 0, 1, '2026-12-30'), [{id: 'a', back: '2026-12-30', cond: 'good'}]);
  const kit = {n: 3, busy: [{from: '2026-12-01', to: '', q: 2}]}, d = '2026-12-30'; assert.deepEqual([C.gearFull(kit, d, d, 0), C.gearFull(kit, d, d, 1), C.gearFull({busy: [{from: d, to: ''}]}, d, d, 0), C.gearFull({off: true, busy: []}, d, d, 0)], ['', 'shoot', 'lent', 'repair']);
});

test('published videos: the list of pages comes from the links, and a month is added up apart from works', () => {
  const links = [{name: 'Ahmadullah', url: 'https://www.facebook.com/a'}, {name: 'Ahmadullah', url: 'https://www.youtube.com/@a'}, {name: 'Ahamdullah (WhatsApp)', url: 'https://whatsapp.com/channel/1'}, {name: 'Ahmadullah (Telegram)', url: 'https://t.me/a'}, {name: 'Ahmadullah (FB Channel)', url: 'https://www.messenger.com/channel/a'}, {name: 'Site', url: 'https://example.com'}];
  const l = C.settings({channelLinks: links}).pubPages; assert.deepEqual(l.map(p => p.n + '|' + p.s), ['Ahmadullah|Facebook', 'Ahmadullah|YouTube', 'Ahamdullah|WhatsApp', 'Ahmadullah|Telegram', 'Ahmadullah|FB Channel', 'As-Sunnah Foundation|LinkedIn']);
  assert.equal(new Set(l.map(p => p.k)).size, 6); assert.deepEqual(C.settings({channelLinks: links.slice(1)}).pubPages[0], l[1]); assert.deepEqual(C.settings({channelLinks: links, pubPages: [l[0]]}).pubPages, [l[0]]); assert.deepEqual(C.settings().pubPages, []);
  const o = C.postSum({days: {'05': {v: 2, p: {a: 2, b: 1}}, '01': {v: 1, p: {a: 1}}}}); assert.deepEqual([o.v, o.n, o.pages, o.days.map(d => d.d).join()], [3, 4, {a: 3, b: 1}, '01,05']); assert.equal(C.postSum(null).n, 0);
});
