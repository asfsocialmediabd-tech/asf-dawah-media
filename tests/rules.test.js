// Checks who may read and change what. Needs the Firebase emulator:
//   firebase emulators:exec --only firestore "node --test tests/rules.test.js"
const test = require('node:test'), fs = require('node:fs'), path = require('node:path');
const {initializeTestEnvironment: init, assertSucceeds: yes, assertFails: no} = require('@firebase/rules-unit-testing');
// month 0 is the running one in Dhaka, 1 the next
const mo = i => { const d = new Date(Date.now() + 6 * 36e5); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + i, 1)).toISOString().slice(0, 7); };
const {doc, getDoc, getDocs, collection, query, where, setDoc, updateDoc, deleteDoc, deleteField, writeBatch} = require('firebase/firestore');
for (const file of ['firestore.rules', 'firestore.final.rules']) {
  const final = file.includes('final');
  test(file, async t => {
    const env = await init({projectId: 'demo-' + (final ? 'final' : 'both'), firestore: {host: '127.0.0.1', port: 8080, rules: fs.readFileSync(path.join(__dirname, '..', file), 'utf8')}});
    await env.clearFirestore();
    const own = {uid: 'ali', title: 'কাজ', status: 'Completed', isPipeline: false, month: '2026-12'};
    await env.withSecurityRulesDisabled(async c => {
      const d = c.firestore(), put = (p, x) => setDoc(doc(d, p), x);
      for (const [id, role, approved] of [['boss', 'superadmin', true], ['dir', 'director', true], ['ali', 'member', true], ['bel', 'member', true], ['new', 'member', false], ['ok1', 'member', true], ['pro', 'producer', true], ['con', 'content', true], ['lead', 'r1', true]]) await put('users/' + id, {name: id, role, approved, email: id + '@x.com'});
      await put('tasks/own', own); await put('config/siteSettings', {title: 'x', keeper: 'bel', approvers: {first: 'ok1', final: 'ok1'}, grants: {gear: ['bel', 'pro'], plan: ['lead']}, roles: {r1: {name: 'লিড', can: ['others']}}});
      for (const m of [mo(0), mo(1), mo(2), mo(-1)]) await put('plans/' + m, {month: m, items: {}}); await put('teamPlans/' + mo(1), {month: mo(1), items: {}}); await put('sheetReports/setup', {month: '2026-11', base: '1/1'}); await put('gearFree/all', {items: []}); await put('board/notice', {text: 'x'});
      await put('memberNotes/w', {uid: 'ali', kind: 'warn', text: 'x', by: 'dir', at: '1', read: '', reply: ''}); await put('memberNotes/y', {uid: 'ali', kind: 'why', text: 'x', days: 0, by: 'ali', at: '1'});
      await put('tasks/prod', {uid: 'dir', isPipeline: true, status: 'Ongoing', publishDate: '', readyDate: '', crewUids: ['ali', 'bel'], stages: {a: {uids: ['ali']}, b: {uids: ['bel']}}, stageDone: {}, fixes: {f1: {at: '1:20', text: 'x', done: '', uid: 'dir'}, f2: {at: '2:00', text: 'y', done: '', uid: 'dir'}}});
      await put('gear/g', {name: 'ক্যামেরা'}); await put('bookings/b', {gear: 'g', uid: 'ali', from: '2026-12-01', to: '2026-12-02'}); await put('ideas/i', {uid: 'ali', text: 'x', at: '1', state: 'new'}); await put('notices/n', {to: 'bel', by: 'dir', title: 'x', seen: false}); await put('config/nasheed', {src: 'x'});
      await put('tasks/oldprod', {uid: 'dir', isPipeline: true, status: 'Ongoing', crewUids: ['ali']});
      await put('tasks/ready', {uid: 'dir', isPipeline: true, status: 'Ready', readyDate: '2026-12-01', publishDate: '', crewUids: ['ali'], finalApproved: false});
      await put('tasks/final', {uid: 'dir', isPipeline: true, status: 'Ready', readyDate: '2026-12-01', publishDate: '', crewUids: ['ali'], coordApproved: true, finalApproved: true});
      await put('messages/m', {senderUid: 'ali', recipientUid: 'bel', text: 'x'}); await put('memberPortfolio/s', {uid: 'ali', title: 'x'});
    });
    const as = (u, x) => env.authenticatedContext(u, {email: u + '@x.com', ...x}).firestore(), out = env.unauthenticatedContext().firestore();
    const ali = as('ali'), bel = as('bel'), dir = as('dir'), boss = as('boss'), nw = as('new'), ap = as('ok1'), T = 'tasks/prod';
    await t.test('visitor', async () => {
      for (const p of [final ? 'config/public' : 'config/siteSettings', 'memberPortfolio/s', 'publicProfiles/ali', 'publicStats/2026-12', 'publicWorks/2026-12']) await yes(getDoc(doc(out, p)));
      await (final ? no : yes)(getDoc(doc(out, 'users/ali'))); await (final ? no : yes)(getDocs(collection(out, 'tasks')));
      if (final) { await no(getDoc(doc(out, 'config/siteSettings'))); await no(getDocs(collection(out, 'config'))); await no(getDocs(collection(out, 'users'))); await no(getDoc(doc(out, 'tasks/own'))); await no(getDocs(collection(out, 'meetings'))); }
      for (const p of ['config/public', 'publicProfiles/ali', 'publicWorks/2026-12', 'publicStats/2026-12', 'portfolio/x', 'users/x', 'messages/x', 'plans/2026-12', 'other/x']) await no(setDoc(doc(out, p), {title: 'hacked'}));
      await no(getDoc(doc(out, 'messages/m'))); await no(setDoc(doc(out, 'tasks/x'), own)); await no(getDocs(collection(out, 'activity')));
      for (const c of ['gear', 'bookings', 'ideas', 'notices', 'plans', 'memberNotes', 'gearFree', 'board', 'teamPlans', 'sheetReports']) await no(getDocs(collection(out, c)));
    });
    await t.test('signing up', async () => {
      const z = as('zed'), me = {name: 'z', role: 'member', approved: false, email: 'zed@x.com'};
      await no(setDoc(doc(z, 'users/zed'), {...me, role: 'superadmin'})); await no(setDoc(doc(z, 'users/zed'), {...me, approved: true})); await no(setDoc(doc(z, 'users/zed'), {...me, email: 'boss@x.com'}));
      if (final) {
        for (const x of [{name: 'x'.repeat(200)}, {photo: 'x'.repeat(5000)}, {bio: 'spam'}, {extra: 1}]) await no(setDoc(doc(z, 'users/zed'), {...me, designation: 'x', ...x}));
        await updateDoc(doc(boss, 'config/siteSettings'), {signupOff: true}); await no(setDoc(doc(z, 'users/zed'), {...me, designation: 'x'})); await updateDoc(doc(boss, 'config/siteSettings'), {signupOff: false});
        for (const p of ['config/siteSettings', 'tasks/own', 'users/ali', 'meetings/x', 'messages/m', 'memberNotes/w', 'board/notice', 'gearFree/all']) await no(getDoc(doc(nw, p)));
        await yes(getDoc(doc(nw, 'config/public')));
      }
      await yes(setDoc(doc(z, 'users/zed'), {...me, designation: 'x'})); await yes(getDoc(doc(z, 'users/zed'))); await no(updateDoc(doc(z, 'users/zed'), {approved: true}));
      await no(setDoc(doc(nw, 'tasks/n'), {...own, uid: 'new'})); if (final) await no(getDocs(collection(nw, 'users')));
    });
    await t.test('member', async () => {
      await yes(setDoc(doc(ali, 'tasks/a2'), own)); await yes(updateDoc(doc(ali, 'tasks/own'), {title: 'নতুন'})); await no(updateDoc(doc(bel, 'tasks/own'), {title: 'x'})); await no(deleteDoc(doc(bel, 'tasks/own')));
      await no(setDoc(doc(ali, 'tasks/fake'), {...own, uid: 'bel'})); await no(setDoc(doc(ali, 'tasks/fakep'), {...own, isPipeline: true})); await no(updateDoc(doc(ali, 'tasks/own'), {isPipeline: true}));
      await no(updateDoc(doc(ali, 'users/ali'), {role: 'director'})); await yes(updateDoc(doc(ali, 'users/ali'), {name: 'আলী', aliases: ['ali']})); await no(updateDoc(doc(ali, 'config/siteSettings'), {title: 'y'}));
      await no(setDoc(doc(ali, 'publicStats/2026-12'), {total: 9})); await no(deleteDoc(doc(bel, 'memberPortfolio/s')));
      const b = writeBatch(ali); b.set(doc(ali, 'trash/a2'), {col: 'tasks', title: 'x', by: 'ali', at: '2', data: own}); b.delete(doc(ali, 'tasks/a2')); await yes(b.commit());
      await yes(getDocs(query(collection(ali, 'trash'), where('by', '==', 'ali')))); await no(getDocs(collection(ali, 'trash')));
      const r = writeBatch(ali); r.set(doc(ali, 'tasks/a2'), own); r.delete(doc(ali, 'trash/a2')); await yes(r.commit());
      for (const q of [query(collection(ali, 'tasks'), where('month', '>=', '2026-10')), query(collection(ali, 'tasks'), where('isPipeline', '==', true)), query(collection(ali, 'tasks'), where('uid', '==', 'ali'))]) await yes(getDocs(q));
    });
    if (final) await t.test('today and tomorrow: given by the director and the super admin, seen and ticked by the person', async () => {
      const pro = as('pro'), lead = as('lead'), x = {uid: 'ali', title: 'কাজ', ref: '', day: '2026-12-28', time: '16:00', note: '', done: '', by: 'dir', at: '1'}, put = (u, id, y) => setDoc(doc(u, 'daily/' + id), {...x, ...y});
      await yes(put(dir, 'd1')); await no(put(pro, 'd2', {by: 'pro'})); await no(put(lead, 'd3', {by: 'lead'})); await yes(put(boss, 'd4', {by: 'boss'})); await yes(put(ali, 'mine', {by: 'ali', time: ''}));
      await no(put(bel, 'n1', {by: 'bel'})); await no(put(ali, 'n2')); await no(put(dir, 'n3', {by: 'boss'})); await no(put(nw, 'n4', {uid: 'new', by: 'new'})); await no(put(out, 'n5'));
      for (const y of [{title: ''}, {title: 'x'.repeat(301)}, {note: 'x'.repeat(501)}, {day: 'soon'}, {time: '4pm'}, {done: true}, {more: 1}]) await no(put(dir, 'n6', y));
      await yes(updateDoc(doc(ali, 'daily/d1'), {done: '2026-12-28'})); await yes(updateDoc(doc(ali, 'daily/d1'), {done: ''})); await no(updateDoc(doc(ali, 'daily/d1'), {time: '18:00'})); await no(updateDoc(doc(bel, 'daily/d1'), {done: '2026-12-28'}));
      await yes(updateDoc(doc(ali, 'daily/mine'), {title: 'নতুন', time: '10:00'})); await no(updateDoc(doc(ali, 'daily/mine'), {uid: 'bel'})); await no(updateDoc(doc(dir, 'daily/d1'), {by: 'boss'})); await no(updateDoc(doc(pro, 'daily/d1'), {note: 'আগে'})); await yes(updateDoc(doc(boss, 'daily/d1'), {note: 'আগে'}));
      for (const u of [dir, boss]) { await yes(getDocs(query(collection(u, 'daily'), where('done', 'in', ['', '2026-12-28'])))); await yes(getDoc(doc(u, 'daily/d1'))); }
      for (const u of [bel, pro, lead, ali]) { await no(getDocs(query(collection(u, 'daily'), where('done', 'in', ['', '2026-12-28'])))); await no(getDocs(collection(u, 'daily'))); }
      await yes(getDocs(query(collection(ali, 'daily'), where('uid', '==', 'ali')))); await yes(getDoc(doc(ali, 'daily/d1'))); await yes(getDocs(query(collection(pro, 'daily'), where('uid', '==', 'pro'))));
      for (const u of [bel, pro, lead]) { await no(getDoc(doc(u, 'daily/d1'))); await no(getDocs(query(collection(u, 'daily'), where('uid', '==', 'ali')))); }
      await no(getDocs(collection(out, 'daily'))); await no(getDocs(collection(nw, 'daily')));
      await no(deleteDoc(doc(ali, 'daily/d1'))); await no(deleteDoc(doc(bel, 'daily/mine'))); await yes(deleteDoc(doc(ali, 'daily/mine'))); await yes(deleteDoc(doc(dir, 'daily/d1')));
    });
    if (final) await t.test('days off: written by the person only, read by everybody', async () => {
      const x = {days: {'2026-12-24': true}, weekly: []}, L = 'leave/ali';
      await yes(getDoc(doc(ali, L))); await yes(setDoc(doc(ali, L), x)); await yes(updateDoc(doc(ali, L), {'days.2026-12-23': true, weekly: [{d: 6, from: '', to: ''}]})); await yes(updateDoc(doc(ali, L), {'days.2026-12-23': deleteField(), 'going.t1': ['2026-12-27']}));
      for (const y of [{...x, more: 1}, {days: 'x', weekly: []}, {days: {}}, {...x, going: 'x'}]) await no(setDoc(doc(ali, L), y));
      for (const u of [dir, boss, bel, as('pro'), nw, out]) { await yes(getDocs(collection(u, 'leave'))); await no(setDoc(doc(u, L), x)); }
      await no(setDoc(doc(nw, 'leave/new'), x)); await no(deleteDoc(doc(ali, L)));
    });
    if (final) await t.test('published videos: written by the super admin and those named for it, each their own, seen by the team', async () => {
      await updateDoc(doc(boss, 'config/siteSettings'), {'grants.posts': ['bel']}); const x = u => ({uid: u, month: '2026-12', days: {'05': {v: 1, p: {a: 2}}}});
      for (const [u, n] of [[boss, 'boss'], [bel, 'bel']]) { await yes(setDoc(doc(u, `posts/${n}_2026-12`), x(n), {merge: true})); await yes(updateDoc(doc(u, `posts/${n}_2026-12`), {'days.06': {v: 1, p: {}}})); await yes(updateDoc(doc(u, `posts/${n}_2026-12`), {'days.06': deleteField()})); }
      for (const [u, n] of [[ali, 'ali'], [dir, 'dir'], [nw, 'new'], [bel, 'boss'], [boss, 'bel']]) await no(setDoc(doc(u, `posts/${n}_2026-12`), x(n)));
      await no(setDoc(doc(bel, 'posts/bel_2026-11'), x('bel'))); await no(setDoc(doc(bel, 'posts/bel_2026-12'), {...x('bel'), more: 1})); await no(deleteDoc(doc(bel, 'posts/bel_2026-12')));
      for (const u of [ali, dir]) { await yes(getDoc(doc(u, 'posts/bel_2026-12'))); await yes(getDoc(doc(u, 'posts/bel_2026-10'))); } for (const u of [out, nw]) await no(getDoc(doc(u, 'posts/bel_2026-12')));
      await no(updateDoc(doc(as('con'), 'config/siteSettings'), {pubPages: []})); await yes(updateDoc(doc(boss, 'config/siteSettings'), {pubPages: []}));
    });
    if (final) await t.test('the public copy of the settings can only repeat the settings', async () => {
      const con = as('con'), P = 'config/public';
      await no(setDoc(doc(ali, P), {title: 'x'})); await no(setDoc(doc(con, P), {title: 'other'})); await no(setDoc(doc(con, P), {title: 'x', grants: {gear: ['bel']}})); await no(setDoc(doc(con, P), {title: 'x', notice: 'new'})); await yes(setDoc(doc(con, P), {title: 'x'}));
      for (const u of [ali, dir, boss]) { await no(getDoc(doc(u, 'messages/m'))); await no(getDocs(query(collection(u, 'messages'), where('recipientUid', '==', 'bel')))); }
      const {OPEN} = require('../new/core.js'), line = fs.readFileSync(path.join(__dirname, '..', file), 'utf8').match(/openKeys\(\) \{ return \[(.*?)\]/)[1];
      require('node:assert').deepEqual(line.replace(/'/g, '').split(', '), OPEN);
    });
    await t.test('production is arranged only by those who may', async () => {
      const con = as('con');
      for (const up of [{title: 'x'}, {'stageDone.a': {at: '2026-12-02', by: 'ali'}}, {readyDate: '2026-12-02'}, {coordApproved: true}, {publishDate: '2026-12-04', status: 'Completed'}, {crewUids: ['ali']}]) await no(updateDoc(doc(ali, T), up));
      await yes(updateDoc(doc(con, T), {title: 'নতুন', 'extra.x1': 'y', dueDate: '2026-12-09', updatedAt: '1'})); await no(updateDoc(doc(con, T), {coordApproved: true})); await no(updateDoc(doc(con, T), {finalApproved: true})); await no(updateDoc(doc(con, T), {isPipeline: false}));
      await yes(updateDoc(doc(con, T), {readyDate: '2026-12-03', status: 'Ready', updatedAt: '2'}));
      // the two ticks, by the person named for them
      await no(updateDoc(doc(bel, T), {coordApproved: true})); await yes(updateDoc(doc(ap, T), {coordApproved: true, approvals: {first: {uid: 'ok1'}}})); await yes(updateDoc(doc(ap, T), {finalApproved: true, approvals: {}})); await no(updateDoc(doc(ap, T), {title: 'z'}));
      // back to running clears both; then sent back by the approver
      await yes(updateDoc(doc(con, T), {readyDate: '', coordApproved: false, finalApproved: false, status: 'Ongoing'})); await yes(updateDoc(doc(ap, T), {readyDate: '', coordApproved: false, finalApproved: false, status: 'Ongoing', approvals: {first: {reason: 'x'}}}));
      // publishing waits for the Final tick
      await (final ? no : yes)(updateDoc(doc(con, 'tasks/ready'), {publishDate: '2026-12-04', status: 'Completed', updatedAt: '1'})); await no(updateDoc(doc(ali, 'tasks/final'), {publishDate: '2026-12-04', status: 'Completed'})); await yes(updateDoc(doc(con, 'tasks/final'), {publishDate: '2026-12-04', status: 'Completed', updatedAt: '1'})); await yes(updateDoc(doc(con, 'tasks/final'), {publishLink: 'https://x.com', updatedAt: '2'}));
      await (final ? no : yes)(updateDoc(doc(ali, 'tasks/oldprod'), {status: 'Completed'})); await no(deleteDoc(doc(ali, T)));
    });
    await t.test('trash and back', async () => {
      const con = as('con'), was = (await getDoc(doc(con, 'tasks/final'))).data(), b = writeBatch(con); b.set(doc(con, 'trash/final'), {col: 'tasks', title: 'x', by: 'con', at: '2', data: was}); b.delete(doc(con, 'tasks/final')); await yes(b.commit());
      const c = writeBatch(con); c.set(doc(con, 'tasks/final'), {...was, title: 'অন্য'}); c.delete(doc(con, 'trash/final')); await no(c.commit()); const r = writeBatch(con); r.set(doc(con, 'tasks/final'), was); r.delete(doc(con, 'trash/final')); await yes(r.commit());
      await no(setDoc(doc(con, 'trash/prod'), {col: 'tasks', title: 'x', by: 'con', at: '2', data: {...was, title: 'বানানো'}}));
    });
    await t.test('comments, corrections, shooting plan', async () => {
      await yes(updateDoc(doc(bel, T), {'comments.c1': {uid: 'bel', text: 'ঠিক আছে'}, lastComment: 'c1'})); await no(updateDoc(doc(ali, T), {'comments.c1': {uid: 'ali', text: 'বদল'}, lastComment: 'c1'})); await no(updateDoc(doc(ali, T), {'comments.c2': {uid: 'bel', text: 'x'}, lastComment: 'c2'}));
      await yes(updateDoc(doc(ali, T), {'fixes.f1.done': 'ali', lastFix: 'f1'})); await no(updateDoc(doc(ali, T), {'fixes.f1.text': 'z', lastFix: 'f1'})); await no(updateDoc(doc(ali, T), {'fixes.f2.done': 'ali', lastFix: 'f1'})); await no(updateDoc(doc(ali, T), {'fixes.f1': deleteField(), lastFix: 'f1'})); await no(updateDoc(doc(ali, T), {'fixes.f3': {text: 'x', done: ''}, lastFix: 'f3'})); await no(updateDoc(doc(as('lead'), T), {'fixes.f2.done': 'lead', lastFix: 'f2'}));
      await yes(updateDoc(doc(dir, T), {'fixes.f3': {text: 'x', done: ''}, lastFix: 'f3'}));
      await yes(updateDoc(doc(ali, T), {'seen.ali': '2026'})); await no(updateDoc(doc(ali, T), {'seen.bel': '2026'}));
    });
    await t.test('gear, ideas, notices', async () => {
      const con = as('con'), slip = {no: 1, name: 'x', phone: '1', uid: 'bel', from: '2026-12-05', to: '2026-12-06', items: []};
      for (const u of [ali, con, dir]) { await (final ? yes : no)(getDocs(collection(u, 'gear'))); await no(getDocs(collection(u, 'bookings'))); await no(setDoc(doc(u, 'gear/x'), {name: 'x'})); await yes(getDoc(doc(u, 'gearFree/all'))); await no(setDoc(doc(u, 'gearFree/all'), {items: []})); }
      if (final) {
        // given access to the slips, but not the keeper: only looks
        const pro = as('pro'); await yes(getDocs(collection(pro, 'gear'))); await yes(getDocs(collection(pro, 'bookings'))); await no(setDoc(doc(pro, 'gear/x'), {name: 'x'})); await no(updateDoc(doc(pro, 'gear/g'), {name: 'x'})); await no(deleteDoc(doc(pro, 'gear/g'))); await no(setDoc(doc(pro, 'bookings/b3'), slip)); await no(setDoc(doc(pro, 'gearFree/all'), {items: []}));
        for (const u of [out, nw]) { await no(getDocs(collection(u, 'gear'))); await no(getDoc(doc(u, 'bookings/b'))); }
      }
      for (const u of [bel, boss]) { await yes(getDocs(collection(u, 'gear'))); await yes(setDoc(doc(u, 'gear/x'), {name: 'x'})); await yes(setDoc(doc(u, 'bookings/b2'), slip)); await yes(getDocs(collection(u, 'bookings'))); await yes(setDoc(doc(u, 'gearFree/all'), {items: []})); }
      await yes(setDoc(doc(bel, 'ideas/j'), {uid: 'bel', text: 'x', at: '1', state: 'new'})); await no(getDoc(doc(bel, 'ideas/i'))); await no(getDocs(collection(con, 'ideas'))); await yes(getDocs(query(collection(bel, 'ideas'), where('uid', '==', 'bel')))); await yes(getDocs(collection(dir, 'ideas'))); await yes(updateDoc(doc(dir, 'ideas/i'), {state: 'liked'})); await no(updateDoc(doc(ali, 'ideas/i'), {state: 'used'}));
      await yes(getDocs(query(collection(bel, 'notices'), where('to', '==', 'bel')))); await no(getDoc(doc(ali, 'notices/n'))); await yes(updateDoc(doc(bel, 'notices/n'), {seen: true})); await no(updateDoc(doc(bel, 'notices/n'), {title: 'z'})); await yes(setDoc(doc(ali, 'notices/m'), {to: 'bel', by: 'ali', title: 'x', seen: false})); await no(setDoc(doc(ali, 'notices/k'), {to: 'bel', by: 'dir', title: 'x', seen: false}));
      await yes(getDoc(doc(out, 'config/nasheed'))); await no(setDoc(doc(dir, 'config/nasheed'), {src: 'y'})); await yes(setDoc(doc(boss, 'config/nasheed'), {src: 'y'}));
      await yes(getDocs(query(collection(con, 'activity'), where('ref', '==', 'prod')))); await no(getDocs(collection(ali, 'activity'))); await yes(setDoc(doc(ali, 'activity/a'), {uid: 'ali'})); await no(setDoc(doc(ali, 'activity/b'), {uid: 'bel'})); await no(setDoc(doc(ali, 'publicWorks/2026-12'), {rows: []})); await yes(setDoc(doc(con, 'publicWorks/2026-12'), {rows: []}));
    });
    await t.test('the plan of a month', async () => {
      const mon = mo(0), lead = as('lead'), nw2 = as('new');
      await yes(getDoc(doc(out, 'plans/' + mon))); await yes(getDoc(doc(out, 'plans/' + mo(1)))); for (const m of [mo(2), mo(-1)]) { await no(getDoc(doc(out, 'plans/' + m))); await no(getDoc(doc(nw2, 'plans/' + m))); await yes(getDoc(doc(ali, 'plans/' + m))); }
      await yes(getDocs(collection(ali, 'plans'))); await no(setDoc(doc(out, 'plans/' + mon), {items: {}}));
      for (const u of [ali, as('con')]) await no(updateDoc(doc(u, 'plans/' + mon), {'items.a': {t: 'x'}})); for (const u of [lead, dir, boss]) await yes(updateDoc(doc(u, 'plans/' + mon), {'items.a': {t: 'x'}}));
      await yes(updateDoc(doc(lead, 'config/siteSettings'), {days: []})); await no(updateDoc(doc(lead, 'config/siteSettings'), {title: 'q'})); await no(updateDoc(doc(ali, 'config/siteSettings'), {days: []})); for (const k of ['grants', 'keeper', 'songs', 'offDays', 'holidays']) await no(updateDoc(doc(dir, 'config/siteSettings'), {[k]: 'x'})); await yes(updateDoc(doc(dir, 'config/siteSettings'), {dict: {a: {en: 'b'}}}));
    });
    await t.test('team lines of the plan, and the report for the sheet', async () => {
      const P = 'teamPlans/' + mo(1), R = 'sheetReports/2026-12', lead = as('lead'), con = as('con');
      for (const u of [out, as('new')]) { await no(getDoc(doc(u, P))); await no(getDocs(collection(u, 'teamPlans'))); }
      await yes(getDoc(doc(ali, P))); await yes(getDocs(collection(ali, 'teamPlans'))); await no(updateDoc(doc(ali, P), {'items.a': {t: 'x'}})); for (const u of [lead, dir, boss]) await yes(updateDoc(doc(u, P), {'items.a': {t: 'x'}}));
      for (const u of [out, as('new'), ali, lead, con]) { await no(getDoc(doc(u, 'sheetReports/setup'))); await no(getDocs(collection(u, 'sheetReports'))); await no(setDoc(doc(u, R), {cells: {}})); }
      for (const u of [dir, boss]) { await yes(getDocs(collection(u, 'sheetReports'))); await yes(setDoc(doc(u, R), {cells: {}})); }
    });
    await t.test('duties added after the director\'s role was saved', async () => {
      const can = async x => yes(updateDoc(doc(boss, 'config/siteSettings'), {'roles.director': x})), N = () => setDoc(doc(dir, 'sheetReports/2026-12'), {cells: {}}), P = () => updateDoc(doc(dir, 'plans/' + mo(0)), {'items.a': {t: 'x'}});
      await can({can: ['prod']}); await yes(N()); await yes(P()); await can({can: ['prod'], v: 2}); await no(N()); await no(P()); await can({can: ['prod'], off: true}); await no(N()); await yes(updateDoc(doc(boss, 'config/siteSettings'), {'roles.director': deleteField()})); await yes(N());
    });
    await t.test('private notes, the notice, large pictures', async () => {
      const con = as('con'), note = (uid, kind, by) => ({uid, kind, text: 'x', by, at: '2', read: '', reply: ''});
      for (const u of [bel, con, ap, as('new')]) { await no(getDoc(doc(u, 'memberNotes/w'))); await no(getDocs(collection(u, 'memberNotes'))); await no(updateDoc(doc(u, 'memberNotes/w'), {read: '1'})); await no(deleteDoc(doc(u, 'memberNotes/w'))); }
      await yes(getDocs(query(collection(ali, 'memberNotes'), where('uid', '==', 'ali')))); await no(getDocs(collection(ali, 'memberNotes'))); await yes(getDocs(collection(dir, 'memberNotes'))); await yes(getDocs(collection(boss, 'memberNotes')));
      await yes(updateDoc(doc(ali, 'memberNotes/w'), {read: '1', reply: 'y', replyAt: '1'})); await no(updateDoc(doc(ali, 'memberNotes/w'), {text: 'z'})); await no(deleteDoc(doc(ali, 'memberNotes/w'))); await yes(updateDoc(doc(ali, 'memberNotes/y'), {text: 'z', days: 2})); await no(updateDoc(doc(ali, 'memberNotes/y'), {uid: 'bel'}));
      await yes(setDoc(doc(dir, 'memberNotes/a'), note('bel', 'praise', 'dir'))); await no(setDoc(doc(dir, 'memberNotes/b'), note('bel', 'praise', 'boss'))); for (const u of ['ali', 'con']) await no(setDoc(doc(as(u), 'memberNotes/c' + u), note('bel', 'warn', u)));
      await yes(setDoc(doc(ali, 'memberNotes/d'), note('ali', 'why', 'ali'))); await no(setDoc(doc(ali, 'memberNotes/e'), note('bel', 'why', 'ali'))); await yes(setDoc(doc(ap, 'memberNotes/f'), note('ali', 'back', 'ok1'))); await no(setDoc(doc(bel, 'memberNotes/g'), note('ali', 'back', 'bel'))); await yes(deleteDoc(doc(dir, 'memberNotes/a')));
      await yes(getDoc(doc(ali, 'board/notice'))); await no(setDoc(doc(ali, 'board/notice'), {text: 'y'})); await yes(setDoc(doc(dir, 'board/notice'), {text: 'y'}));
      await yes(setDoc(doc(ali, 'showFiles/s'), {uid: 'ali', src: 'x'})); await no(setDoc(doc(bel, 'showFiles/s'), {uid: 'bel', src: 'x'})); await no(setDoc(doc(bel, 'showFiles/z'), {uid: 'ali', src: 'x'})); await yes(getDoc(doc(out, 'showFiles/s'))); await yes(updateDoc(doc(ali, 'users/ali'), {nameBn: 'আলী'})); await no(updateDoc(doc(ali, 'users/ali'), {slug: 'boss'}));
    });
    await t.test('admins', async () => {
      await yes(updateDoc(doc(dir, T), {title: 'x'})); await no(updateDoc(doc(dir, 'users/new'), {approved: true})); await yes(updateDoc(doc(boss, 'users/new'), {approved: true})); await no(updateDoc(doc(dir, 'users/new'), {role: 'director'})); await no(updateDoc(doc(dir, 'users/dir'), {role: 'superadmin'})); await no(updateDoc(doc(dir, 'users/boss'), {approved: false}));
      await yes(updateDoc(doc(dir, 'config/siteSettings'), {title: 'z'})); await no(updateDoc(doc(dir, 'config/siteSettings'), {approvers: {first: 'dir'}})); await yes(updateDoc(doc(boss, 'config/siteSettings'), {approvers: {first: 'dir', final: ''}})); await yes(updateDoc(doc(boss, 'users/ali'), {role: 'director'}));
      await yes(setDoc(doc(dir, 'publicProfiles/ali'), {name: 'x'})); await yes(setDoc(doc(dir, 'activity/1'), {uid: 'dir', text: 'x'})); await no(deleteDoc(doc(boss, 'activity/1'))); await yes(getDocs(collection(dir, 'trash')));
    });
    await t.test('other roles', async () => {
      const pro = as('pro'), con = as('con'), lead = as('lead'), P = {uid: 'pro', isPipeline: true, status: 'Ongoing', publishDate: '', readyDate: '', crewUids: ['bel'], stages: {a: {uids: ['bel']}}, stageDone: {}};
      await yes(setDoc(doc(pro, 'tasks/np'), P)); await yes(updateDoc(doc(pro, 'tasks/np'), {title: 'নতুন', 'stageDone.a': {at: '2026-12-02', by: 'pro'}})); await no(updateDoc(doc(pro, 'tasks/np'), {finalApproved: true})); await no(updateDoc(doc(pro, 'tasks/np'), {isPipeline: false}));
      await no(updateDoc(doc(pro, 'config/siteSettings'), {title: 'x'})); await no(updateDoc(doc(pro, 'tasks/own'), {title: 'x'})); await no(updateDoc(doc(pro, 'users/new'), {approved: false})); await yes(updateDoc(doc(pro, 'tasks/final'), {publishDate: '', status: 'Ready'})); await no(updateDoc(doc(dir, 'config/siteSettings'), {needFinal: false})); await (final ? no : yes)(setDoc(doc(pro, 'tasks/np2'), {...P, status: 'Completed', publishDate: '2026-12-01'}));
      await yes(updateDoc(doc(con, 'config/siteSettings'), {title: 'নতুন', texts: {a: 'b'}})); await no(updateDoc(doc(con, 'config/siteSettings'), {platforms: ['x']})); await no(updateDoc(doc(con, 'config/siteSettings'), {roles: {content: {can: ['prod']}}})); await yes(setDoc(doc(con, 'tasks/cp'), {...P, uid: 'con'})); await no(setDoc(doc(con, 'tasks/cp2'), {...P, finalApproved: true})); await yes(setDoc(doc(con, 'portfolio/w'), {title: 'x'}));
      await yes(updateDoc(doc(lead, 'tasks/own'), {category: 'শর্টস'})); await no(updateDoc(doc(lead, T), {title: 'অন্য'})); await no(updateDoc(doc(lead, 'users/lead'), {role: 'superadmin'})); await no(updateDoc(doc(dir, 'config/siteSettings'), {roles: {}}));
      await yes(updateDoc(doc(boss, 'config/siteSettings'), {roles: {r1: {name: 'লিড', can: []}}})); await no(updateDoc(doc(lead, 'tasks/own'), {category: 'x'}));
    });
    await env.cleanup();
  });
}
