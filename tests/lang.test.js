// Every sentence written in the code has its Bangla, and both have the same places for values.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', 'new', f), 'utf8'), BN = vm.runInNewContext(read('bn.js') + ';BN');
test('every T(...) and N(...) sentence is in bn.js', () => {
  const miss = new Set();
  for (const f of ['pages.js', 'entry.js', 'production.js', 'people.js', 'plan.js', 'daily.js', 'posts.js', 'gear.js', 'tools.js', 'admin.js', 'app.js']) {
    const s = read(f);
    for (const m of s.matchAll(/\bT\('((?:[^'\\]|\\.)*)'/g)) if (!(m[1] in BN)) miss.add(f + ': ' + m[1]);
    for (const m of s.matchAll(/\bN\([^()]*(?:\([^()]*\))?[^()]*, '(\w+)'\)/g)) if (!('#' + m[1] in BN)) miss.add(f + ': #' + m[1]);
  }
  assert.deepEqual([...miss], []);
});
test('sentences an admin can change have a first Bangla text', () => {
  const C = require('../new/core.js'), miss = C.TEXT.flatMap(g => g[1]).flatMap(x => [x[1], x[2]]).filter(x => x && !(x in BN)); assert.deepEqual(miss, []);
});
test('values keep their places', () => {
  const slots = x => (x.match(/\{\d+\}/g) || []).sort().join(); for (const [k, v] of Object.entries(BN)) assert.equal(slots(v), slots(k), k);
});
test('the site opens in Bangla until somebody chooses English', () => {
  const open = kept => vm.runInNewContext(read('lang.js') + ';Lang.now', {localStorage: {getItem: () => kept}});
  assert.equal(open(null), 'bn'); assert.equal(open('bn'), 'bn'); assert.equal(open('en'), 'en');
  assert.equal(vm.runInNewContext(read('lang.js') + ';Lang.now', {localStorage: {getItem() { throw Error('blocked'); }}}), 'bn');
});
test('platforms of every site have a Bangla name', () => {
  const C = require('../new/core.js');
  assert.equal(C.nameIn('bn', 'Ahmadullah (Telegram)'), 'শায়খ আহমাদুল্লাহ (টেলিগ্রাম)'); assert.equal(C.nameIn('bn', 'As-Sunnah Foundation (WhatsApp)'), 'আস-সুন্নাহ ফাউন্ডেশন (হোয়াটসঅ্যাপ)');
  assert.equal(C.nameIn('bn', 'Ahmadullah (FB Channel)'), 'শায়খ আহমাদুল্লাহ (ফেসবুক চ্যানেল)'); assert.equal(C.nameIn('en', 'Ahmadullah (Telegram)'), 'Ahmadullah (Telegram)');
});
