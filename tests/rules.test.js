// Checks who may read and change what. Needs the Firebase emulator:
//   firebase emulators:exec --only firestore "node --test tests/rules.test.js"
const test = require('node:test'), fs = require('node:fs'), path = require('node:path');
const {initializeTestEnvironment: init, assertSucceeds: yes, assertFails: no} = require('@firebase/rules-unit-testing');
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
      await put('tasks/own', own); await put('config/siteSettings', {title: 'x', approvers: {first: 'ok1', final: 'ok1'}, roles: {r1: {name: 'লিড', can: ['others']}}});
      await put('tasks/prod', {uid: 'dir', isPipeline: true, status: 'Ongoing', publishDate: '', readyDate: '', crewUids: ['ali', 'bel'], stages: {a: {uids: ['ali']}, b: {uids: ['bel']}}, stageDone: {}, publishUid: 'bel'});
      await put('tasks/oldprod', {uid: 'dir', isPipeline: true, status: 'Ongoing', crewUids: ['ali']});
      await put('tasks/ready', {uid: 'dir', isPipeline: true, status: 'Ready', readyDate: '2026-12-01', publishDate: '', crewUids: ['ali'], publishUid: 'bel'});
      await put('messages/m', {senderUid: 'ali', recipientUid: 'bel', text: 'x'}); await put('memberPortfolio/s', {uid: 'ali', title: 'x'});
    });
    const as = (u, x) => env.authenticatedContext(u, {email: u + '@x.com', ...x}).firestore(), out = env.unauthenticatedContext().firestore();
    const ali = as('ali'), bel = as('bel'), dir = as('dir'), boss = as('boss'), nw = as('new'), ap = as('ok1'), T = 'tasks/prod';
    await t.test('visitor', async () => {
      for (const p of ['config/siteSettings', 'memberPortfolio/s', 'publicProfiles/ali', 'publicStats/2026-12']) await yes(getDoc(doc(out, p)));
      await (final ? no : yes)(getDoc(doc(out, 'users/ali'))); await (final ? no : yes)(getDocs(collection(out, 'tasks')));
      await no(getDoc(doc(out, 'messages/m'))); await no(setDoc(doc(out, 'tasks/x'), own)); await no(getDocs(collection(out, 'activity')));
    });
    await t.test('signing up', async () => {
      const z = as('zed'), me = {name: 'z', role: 'member', approved: false, email: 'zed@x.com'};
      await no(setDoc(doc(z, 'users/zed'), {...me, role: 'superadmin'})); await no(setDoc(doc(z, 'users/zed'), {...me, approved: true})); await no(setDoc(doc(z, 'users/zed'), {...me, email: 'boss@x.com'}));
      await yes(setDoc(doc(z, 'users/zed'), me)); await yes(getDoc(doc(z, 'users/zed'))); await no(updateDoc(doc(z, 'users/zed'), {approved: true}));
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
    await t.test('production', async () => {
      await yes(updateDoc(doc(ali, T), {'stageDone.a': {at: '2026-12-02', by: 'ali'}, lastStage: 'a'})); await no(updateDoc(doc(ali, T), {'stageDone.b': {at: '2026-12-02', by: 'ali'}, lastStage: 'b'}));
      await no(updateDoc(doc(ali, T), {'stageDone.b': {at: '2026-12-02', by: 'ali'}, lastStage: 'a'})); await yes(updateDoc(doc(ali, T), {'stageDone.a': deleteField(), lastStage: 'a'}));
      await yes(updateDoc(doc(ali, 'tasks/oldprod'), {'stageDone.k1': {at: '2026-12-02', by: 'ali'}, lastStage: 'k1'})); await no(updateDoc(doc(bel, 'tasks/oldprod'), {'stageDone.k1': {at: '2026-12-02', by: 'bel'}, lastStage: 'k1'}));
      await yes(updateDoc(doc(bel, T), {'comments.c1': {uid: 'bel', text: 'ঠিক আছে'}, lastComment: 'c1'})); await no(updateDoc(doc(ali, T), {'comments.c1': {uid: 'ali', text: 'বদল'}, lastComment: 'c1'})); await no(updateDoc(doc(ali, T), {'comments.c2': {uid: 'bel', text: 'x'}, lastComment: 'c2'}));
      await no(updateDoc(doc(ali, T), {coordApproved: true})); await yes(updateDoc(doc(ap, T), {coordApproved: true, approvals: {}})); await yes(updateDoc(doc(ap, T), {finalApproved: true, readyDate: '2026-12-03', status: 'Ready'}));
      await no(updateDoc(doc(ali, 'tasks/ready'), {publishDate: '2026-12-04', status: 'Completed'})); await yes(updateDoc(doc(bel, 'tasks/ready'), {publishDate: '2026-12-04', publishLink: '', status: 'Completed'}));
      await (final ? no : yes)(updateDoc(doc(ali, 'tasks/oldprod'), {status: 'Completed'})); await no(deleteDoc(doc(ali, T)));
    });
    await t.test('admins', async () => {
      await yes(updateDoc(doc(dir, T), {title: 'x'})); await no(updateDoc(doc(dir, 'users/new'), {approved: true})); await yes(updateDoc(doc(boss, 'users/new'), {approved: true})); await no(updateDoc(doc(dir, 'users/new'), {role: 'director'})); await no(updateDoc(doc(dir, 'users/dir'), {role: 'superadmin'})); await no(updateDoc(doc(dir, 'users/boss'), {approved: false}));
      await yes(updateDoc(doc(dir, 'config/siteSettings'), {title: 'z'})); await no(updateDoc(doc(dir, 'config/siteSettings'), {approvers: {first: 'dir'}})); await yes(updateDoc(doc(boss, 'config/siteSettings'), {approvers: {first: 'dir', final: ''}})); await yes(updateDoc(doc(boss, 'users/ali'), {role: 'director'}));
      await yes(setDoc(doc(dir, 'publicProfiles/ali'), {name: 'x'})); await yes(setDoc(doc(dir, 'activity/1'), {uid: 'dir', text: 'x'})); await no(deleteDoc(doc(boss, 'activity/1'))); await yes(getDocs(collection(dir, 'trash')));
    });
    await t.test('other roles', async () => {
      const pro = as('pro'), con = as('con'), lead = as('lead'), P = {uid: 'pro', isPipeline: true, status: 'Ongoing', publishDate: '', readyDate: '', crewUids: ['bel'], stages: {a: {uids: ['bel']}}, stageDone: {}};
      await yes(setDoc(doc(pro, 'tasks/np'), P)); await yes(updateDoc(doc(pro, 'tasks/np'), {title: 'নতুন', 'stageDone.a': {at: '2026-12-02', by: 'pro'}})); await no(updateDoc(doc(pro, 'tasks/np'), {finalApproved: true})); await no(updateDoc(doc(pro, 'tasks/np'), {isPipeline: false}));
      await no(updateDoc(doc(pro, 'config/siteSettings'), {title: 'x'})); await no(updateDoc(doc(pro, 'tasks/own'), {title: 'x'})); await no(updateDoc(doc(pro, 'users/new'), {approved: false})); await yes(updateDoc(doc(pro, 'tasks/ready'), {publishDate: '', status: 'Ready'}));
      await yes(updateDoc(doc(con, 'config/siteSettings'), {title: 'নতুন', texts: {a: 'b'}})); await no(updateDoc(doc(con, 'config/siteSettings'), {platforms: ['x']})); await no(updateDoc(doc(con, 'config/siteSettings'), {roles: {content: {can: ['prod']}}})); await no(setDoc(doc(con, 'tasks/cp'), {...P, uid: 'con'})); await yes(setDoc(doc(con, 'portfolio/w'), {title: 'x'}));
      await yes(updateDoc(doc(lead, 'tasks/own'), {category: 'শর্টস'})); await no(updateDoc(doc(lead, T), {title: 'x'})); await no(updateDoc(doc(lead, 'users/lead'), {role: 'superadmin'})); await no(updateDoc(doc(dir, 'config/siteSettings'), {roles: {}}));
      await yes(updateDoc(doc(boss, 'config/siteSettings'), {roles: {r1: {name: 'লিড', can: []}}})); await no(updateDoc(doc(lead, 'tasks/own'), {category: 'x'}));
    });
    await env.cleanup();
  });
}
