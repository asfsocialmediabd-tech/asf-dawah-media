// Run with: node --test tests/
const test = require('node:test'), assert = require('node:assert'), C = require('../new/core.js');
const users = [{id: 'a', name: 'আলী'}, {id: 'b', name: 'বেলাল'}], cats = C.settings().portfolioCategories;
const proj = o => ({id: 'p', isPipeline: true, title: 'গল্প', productionType: 'নাটিকা', date: '2026-11-20', month: '2026-11', status: 'Ongoing', quantity: 1, sheetRoles: {Editing: 'আলী', 'Thumbnail/Poster': 'আলী, বেলাল', Script: 'OutSourcing'}, ...o});

test('older production is read from the sheet columns', () => {
  const s = C.stages(proj(), users);
  assert.deepEqual(s.map(x => [x.n, x.uids.join(), x.out.join(), x.done]), [['এডিটিং', 'a', '', ''], ['থাম্বনেইল', 'a,b', '', ''], ['স্ক্রিপ্ট', '', 'OutSourcing', '']]);
});
test('a finished stage counts at once, in the month it was finished', () => {
  const k = C.key('Editing'), rows = C.credits([proj({stageDone: {[k]: {at: '2026-12-02', by: 'a'}}})], users, cats);
  assert.deepEqual(C.stats(rows, '2026-12'), {total: 1, cats: {'নাটিকা': 1}, members: {a: {total: 1, cats: {'নাটিকা': 1}}}});
  assert.equal(C.stats(rows, '2026-11').total, 0);
});
test('a published older production counts every role once', () => {
  const s = C.stats(C.credits([proj({publishDate: '2026-12-05', status: 'Completed'})], users, cats), '2026-12');
  assert.deepEqual(s.members, {a: {total: 2, cats: {'নাটিকা': 1, 'গ্রাফিক ডিজাইন': 1}}, b: {total: 1, cats: {'গ্রাফিক ডিজাইন': 1}}});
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
  assert.deepEqual(C.settings().roles.member.can, []); assert.deepEqual(C.settings().roles.producer.can, ['prod', 'publish']); assert.equal(C.settings({roles: {content: {off: true}}}).roles.content, undefined);
});
