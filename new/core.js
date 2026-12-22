// Rules of the work itself: dates, categories, stages and how work is counted.
// Nothing here touches the page or the database, so it can be tested on its own.
const Core = (() => {
  const BN = '০১২৩৪৫৬৭৮৯';
  const bn = n => String(n).replace(/\d/g, d => BN[d]);
  const en = s => String(s ?? '').replace(/[০-৯]/g, d => BN.indexOf(d));
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const MONTHS = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
  const DAYS = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
  const at = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d || 1); };
  const isDate = s => /^\d{4}-\d\d-\d\d$/.test(s || '');
  const addDays = (s, n) => { const d = at(s); d.setDate(d.getDate() + n); return iso(d); };
  const addMonths = (ym, n) => { const d = at(ym + '-01'); d.setMonth(d.getMonth() + n); return iso(d).slice(0, 7); };
  const daysBetween = (a, b) => Math.round((at(b) - at(a)) / 864e5);
  const day = s => isDate(s) ? `${bn(+s.slice(8))} ${MONTHS[+s.slice(5, 7) - 1]}` : '';
  const weekday = s => DAYS[at(s).getDay()];
  const monthName = ym => /^\d{4}-\d\d$/.test(ym || '') ? `${MONTHS[+ym.slice(5) - 1]} ${bn(ym.slice(0, 4))}` : '';

  // ---- names used by the old site, kept exactly
  const COLUMNS = ['Editing', 'Thumbnail/Poster', 'Direction', 'Camera', 'Script', 'With Assigned', 'Light'];
  const COLUMN_BN = {Editing: 'এডিটিং', 'Thumbnail/Poster': 'থাম্বনেইল', Direction: 'নির্দেশনা', Camera: 'ক্যামেরা', Script: 'স্ক্রিপ্ট', 'With Assigned': 'সহযোগী', Light: 'লাইট'};
  const CATEGORIES = ['হারিয়ে যাওয়া সুন্নাহ', 'নাটিকা', 'ডকুমেন্টারি', 'প্রমো / ওভিসি', 'টিভিসি', 'টাইটেল ও ক্যাপশন', 'নাটিকা স্ক্রিপ্ট', 'প্রেস রিলিজ', 'জুমার প্রশ্নোত্তর', 'শর্টস', 'লেকচার', 'গ্রাফিক ডিজাইন', 'কন্টেন্ট পাবলিশ', 'অন্যান্য'];
  const PLATFORMS = ['Ahmadullah (FB)', 'Ahmadullah (YT)', 'As-Sunnah Foundation (FB)', 'As-Sunnah Foundation (YT)', 'ইসলামী প্রশ্নোত্তর (FB)', 'ইসলামী প্রশ্নোত্তর (YT)', 'শরয়ী সমাধান (FB)', 'শরয়ী সমাধান (YT)', 'As-Sunnah (LinkedIn)', 'Internal / All Platforms'];
  const TEMPLATES = [
    {n: 'নাটিকা', cat: 'নাটিকা', s: [['Script', 3], ['Direction', 5], ['Camera', 5], ['Light', 5], ['Editing', 10], ['Thumbnail/Poster', 12]]},
    {n: 'ডকুমেন্টারি', cat: 'ডকুমেন্টারি', s: [['Script', 3], ['Camera', 6], ['Editing', 11], ['Thumbnail/Poster', 12]]},
    {n: 'হারিয়ে যাওয়া সুন্নাহ', cat: 'হারিয়ে যাওয়া সুন্নাহ', s: [['Script', 2], ['Camera', 4], ['Editing', 6], ['Thumbnail/Poster', 6]]},
    {n: 'ছোট ভিডিও', cat: 'শর্টস', s: [['Editing', 2], ['Thumbnail/Poster', 2]]}
  ].map(t => ({...t, s: t.s.map(([col, d]) => ({col, d}))}));

  const HOME = ['month', 'people', 'works', 'channels'], JOBS = ['ভিডিও এডিটর', 'গ্রাফিক ডিজাইনার', 'সোশ্যাল মিডিয়া এক্সিকিউটিভ', 'ক্যামেরা', 'স্ক্রিপ্ট রাইটার', 'অন্যান্য'];
  const settings = (raw = {}) => ({
    planTargetCount: 50, ...raw,
    platforms: raw.platforms?.length ? raw.platforms.map(platform) : PLATFORMS,
    portfolioCategories: [...new Set([...(raw.portfolioCategories?.length ? raw.portfolioCategories : CATEGORIES).map(cleanCat), 'অন্যান্য'])],
    sheetColumns: raw.sheetColumns?.length ? raw.sheetColumns : COLUMNS,
    prodTemplates: raw.prodTemplates?.length ? raw.prodTemplates : TEMPLATES,
    approvers: {first: '', final: '', ...raw.approvers}, homeShow: {month: true, people: true, pending: true, works: true, channels: true, credit: true, ...raw.homeShow},
    homeOrder: [...new Set([...(raw.homeOrder || []).filter(k => HOME.includes(k)), ...HOME])], menuHide: raw.menuHide || [], menuLinks: raw.menuLinks || [], jobs: raw.jobs?.length ? raw.jobs : JOBS, heroScene: raw.heroScene || 'dawn', roles: roles(raw.roles), texts: raw.texts || {}
  });
  const platform = p => String(p || '').replace(/Facebook:\s*Ahmadullah/gi, 'Ahmadullah (FB)').replace(/YouTube:\s*Ahmadullah/gi, 'Ahmadullah (YT)').replace(/Facebook:\s*As-Sunnah Foundation/gi, 'As-Sunnah Foundation (FB)').replace(/YouTube:\s*As-Sunnah Foundation/gi, 'As-Sunnah Foundation (YT)');
  const cleanTitle = t => String(t || '').replace(/^\[.*?\]\s*/, '').replace(/\s*\(শুটিং:.*?\)\s*$/, '').trim();
  function cleanCat(c) {
    return String(c || '').replace(/\s*—\s*(শুটিং\s*)?সম্পন্ন/g, '').replace(/ভিডিও\s*\(প্রমো\/ডকুমেন্টারি\)/g, 'প্রমো / ওভিসি').replace(/প্রেস রিলিজ\/নিউজ আর্টিকেল/g, 'প্রেস রিলিজ').replace(/গ্রাফিক ডিজাইন\/পোস্টার/g, 'গ্রাফিক ডিজাইন').replace(/\s*\(Shorts\)/gi, '').replace(/\s*\(Lecture\)/gi, '').trim();
  }
  // Same category matching as the old site, so old entries land in the same column of the report.
  function matches(raw, name) {
    const r = cleanCat(raw).toLowerCase(), t = cleanCat(name).toLowerCase(), has = (...x) => x.some(w => r.includes(w));
    if (!t || !r) return false;
    if (r === t) return true;
    if (t.includes('হারিয়ে যাওয়া সুন্নাহ')) return has('হারিয়ে যাওয়া সুন্নাহ') || r === 'সুন্নাহ';
    if (['নাটিকা', 'drama', 'short film'].includes(t)) return r === 'drama' || r === 'short film' || has('শর্টফিল্ম') || (has('নাটিকা') && !has('স্ক্রিপ্ট'));
    if (t.includes('নাটিকা স্ক্রিপ্ট')) return has('স্ক্রিপ্ট');
    if (t.includes('টাইটেল') || t.includes('ক্যাপশন')) return has('টাইটেল', 'ক্যাপশন', 'কপিরাইটিং');
    if (t.includes('কন্টেন্ট পাবলিশ')) return has('পাবলিশ');
    if (['ডকুমেন্টারি', 'documentary'].includes(t)) return r === 'documentary' || (has('ডকুমেন্টারি') && !has('প্রমো'));
    if (t.includes('প্রমো') || t.includes('ওভিসি') || t === 'ovc') return has('প্রমো', 'ওভিসি') || r === 'ovc';
    if (t === 'টিভিসি' || t === 'tvc') return r === 'tvc' || has('টিভিসি');
    if (t.includes('প্রেস রিলিজ')) return has('প্রেস', 'নিউজ', 'আর্টিকেল');
    if (t.includes('জুমার প্রশ্নোত্তর')) return has('জুমা', 'juma');
    if (t.includes('গ্রাফিক')) return has('গ্রাফিক', 'graphic', 'ফটোকার্ড', 'থাম্বনেইল', 'পোস্টার');
    if (t === 'লেকচার' || t === 'lecture') return r === 'lecture' || has('লেকচার', 'large video');
    if (t === 'শর্টস' || t === 'shorts') return has('shorts', 'শর্টস', 'রিলস');
    if (t === 'অন্যান্য' || t === 'others') return r === 'others';
    return false;
  }
  function category(raw, cats) {
    const c = cleanCat(raw), exact = cats.find(x => cleanCat(x).toLowerCase() === c.toLowerCase());
    return cleanCat(exact || cats.find(x => matches(c, x)) || c) || 'অন্যান্য';
  }
  const rawCat = t => t.productionType || t.contentType || t.category || '';
  const roleCat = (t, col) => {
    const r = String(col || '').toLowerCase(), base = cleanCat(t.productionType || t.category || 'অন্যান্য');
    if (/thumbnail|poster|থাম্বনেইল|পোস্টার|গ্রাফিক/.test(r)) return 'গ্রাফিক ডিজাইন';
    if (/script|স্ক্রিপ্ট/.test(r) && base.includes('নাটিকা')) return 'নাটিকা স্ক্রিপ্ট';
    return base;
  };
  const qty = t => Math.max(1, parseInt(t.quantity, 10) || 1);
  const DONE = ['Completed', 'Published'], READY = ['Ready', 'Ready to Publish'];
  // state of a whole production: running, ready (both approvals given) or published
  const phase = t => t.publishDate || (!t.readyDate && DONE.includes(t.status)) ? 'published' : t.readyDate || READY.includes(t.status) ? 'ready' : 'running';
  const isDone = t => DONE.includes(t.status) || READY.includes(t.status);
  const month = t => String(t.publishDate || '').length >= 7 ? t.publishDate.slice(0, 7) : t.month || String(t.date || '').slice(0, 7);
  const key = name => { let h = 5381; for (const c of String(name)) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return 'k' + h.toString(36); };
  const names = v => String(v || '').split(',').map(s => s.trim()).filter(Boolean);
  const label = col => COLUMN_BN[col] || col;

  // Stages of a production. New ones carry `stages`; older ones are read from the sheet columns.
  // If the old site changes who does a column, that newer choice wins.
  function stages(t, users) {
    const roles = t.sheetRoles || {}, byName = n => (users.find(u => u.name === n || u.id === n) || users.find(u => u.aliases?.includes(n)))?.id, out = [];
    const legacy = col => names(roles[col]).map(byName).filter(Boolean);
    const others = col => names(roles[col]).filter(n => !byName(n));
    const old = phase(t) !== 'running', on = String(t.publishDate || t.readyDate || t.date || '').slice(0, 10);
    const push = (k, s) => { const d = t.stageDone?.[k]; out.push({k, ...s, done: d?.at || (old ? on || '1970-01-01' : ''), by: d?.by || ''}); };
    for (const [k, s] of Object.entries(t.stages || {}).sort((a, b) => a[1].o - b[1].o)) {
      const moved = (roles[s.col] || '') !== (s.nm || '');
      push(k, {n: s.n || label(s.col), col: s.col, o: s.o, due: s.due || '', uids: moved ? legacy(s.col) : s.uids || [], out: others(s.col)});
    }
    const have = new Set(out.map(s => s.col)), list = Object.keys(roles).filter(c => names(roles[c]).length && !have.has(c));
    list.sort((a, b) => (COLUMNS.indexOf(a) + 99) % 99 - (COLUMNS.indexOf(b) + 99) % 99);
    for (const col of list) push(key(col), {n: label(col), col, o: out.length, due: '', uids: legacy(col), out: others(col)});
    if (!list.length && !out.length) for (const c of t.crewList || []) { const col = c.role || 'কাজ'; if (c.uid) push(key(col + c.uid), {n: label(col), col, o: out.length, due: '', uids: [c.uid], out: []}); }
    if (!out.length) for (const u of t.crewUids || []) push(key('কাজ' + u), {n: 'কাজ', col: rawCat(t), o: out.length, due: '', uids: [u], out: []});
    return out;
  }
  // What to write when an admin saves the stages: new fields plus everything the old site reads.
  function stageFields(list, users, keepRoles = {}) {
    const st = {}, sheetRoles = {...keepRoles}, crewList = [], nameOf = id => users.find(u => u.id === id)?.name || '';
    list.forEach((s, o) => {
      const nm = [...s.uids.map(nameOf), ...(s.out || [])].filter(Boolean).join(', ');
      st[s.k || key(s.col)] = {n: s.n, col: s.col, o, due: s.due || '', uids: s.uids, nm};
      sheetRoles[s.col] = nm;
      s.uids.forEach(uid => crewList.push({uid, name: nameOf(uid), role: s.col}));
    });
    return {stages: st, sheetRoles, crewList, crewUids: [...new Set(crewList.map(c => c.uid))], memberName: [...new Set(Object.values(sheetRoles).flatMap(names))].join(', ')};
  }

  // Every piece of finished or open work, one row per person. Reports, lists and profiles all use this,
  // so own work and production are counted once and in the same way everywhere.
  function credits(tasks, users, cats) {
    const rows = [];
    for (const t of tasks) {
      if (!t.isPipeline) { rows.push({id: t.id, uid: t.uid, title: cleanTitle(t.title), cat: category(rawCat(t), cats), qty: qty(t), date: t.date || '', month: month(t), done: isDone(t), t}); continue; }
      for (const s of stages(t, users)) {
        const fin = t.stageDone?.[s.k]?.at;
        for (const uid of s.uids) rows.push({id: t.id, k: s.k, uid, title: cleanTitle(t.title), cat: category(roleCat(t, s.col), cats), qty: qty(t), date: fin ? s.done : s.done || t.date || '', month: fin ? s.done.slice(0, 7) : month(t), done: !!s.done, stage: s.n, due: s.due, t});
      }
      if (t.publishUid) rows.push({id: t.id, k: 'pub', uid: t.publishUid, title: cleanTitle(t.title), cat: category('কন্টেন্ট পাবলিশ', cats), qty: 1, date: t.publishDate || '', month: month(t), done: phase(t) === 'published', stage: 'পাবলিশ', due: t.dueDate || '', t});
    }
    return rows;
  }
  const sum = rows => rows.reduce((n, r) => n + r.qty, 0);
  // {total, cats: {category: n}, members: {uid: {total, cats}}} for one month
  function stats(rows, ym) {
    const out = {total: 0, cats: {}, members: {}};
    for (const r of rows) if (r.done && r.month === ym) {
      const m = out.members[r.uid] ||= {total: 0, cats: {}};
      out.total += r.qty; m.total += r.qty; out.cats[r.cat] = (out.cats[r.cat] || 0) + r.qty; m.cats[r.cat] = (m.cats[r.cat] || 0) + r.qty;
    }
    return out;
  }
  // "জুমার বয়ান কাট x3" or "ফটোকার্ড ৫টি", one per line.
  // A word at either end sets the day or says it is still going on: "গতকাল পোস্টার ২টি", "রিলস এডিট চলছে".
  const parseLines = text => String(text).split('\n').map(l => l.trim()).filter(Boolean).map(l => {
    const x = {}, cut = (re, f) => { const s = l.replace(re, ' ').trim(); if (s && s !== l) { l = s; f(); } };
    cut(/^(গতকাল|গতকালের)\s+|\s+গতকাল$/, () => x.ago = 1); cut(/^(আজ|আজকে)\s+|\s+(আজ|আজকে)$/, () => x.ago = 0); cut(/\s+(চলছে|চলমান)$/, () => x.open = true);
    const m = en(l).match(/^(.*?\S)\s*(?:[x×*]\s*(\d{1,3})|[,\s]\s*(\d{1,3})\s*(?:টি|টা))$/i);
    return m ? {title: l.slice(0, m[1].length).replace(/[,،]\s*$/, ''), qty: Math.max(1, +(m[2] || m[3])), ...x} : {title: l, qty: 1, ...x};
  });
  // "পর্ব ৮" becomes "পর্ব ৯"; anything that is not a numbered series gives ''.
  const nextTitle = t => { const m = String(t || '').match(/^(.*(?:পর্ব|part|ep|episode|[-–#])\s*[-:]?\s*)([০-৯]+|\d+)$/i); if (!m) return ''; const n = String(+en(m[2]) + 1).padStart(m[2].length, '0'); return m[1] + (/\d/.test(m[2]) ? n : bn(n)); };
  const words = s => en(cleanTitle(s)).toLowerCase().split(/[\s,:;|()\-–/]+/).filter(w => w.length > 1 && !/^\d+$/.test(w));
  // Which category a new title most likely belongs to: the same or a similar earlier title first, then words in the
  // title itself, then what this person does most. Returns {cat, row}; row is the earlier work it was learned from.
  function guess(title, rows, cats) {
    const w = words(title), n = {}; let best, score = 0;
    rows.forEach(r => n[r.cat] = (n[r.cat] || 0) + 1);
    if (w.length) for (const r of rows) { const v = words(r.title), hit = w.filter(x => v.includes(x)).length, k = hit / Math.max(w.length, v.length) + (r.title === title ? 1 : 0); if (hit && k > score) { score = k; best = r; } }
    if (best && score >= .5 && cats.includes(best.cat)) return {cat: best.cat, row: best};
    // the last word names the thing itself in Bangla ("জুমার পোস্টার" is a poster), so it is tried first
    const named = x => cats.find(c => c !== 'অন্যান্য' && (en(x).toLowerCase().includes(cleanCat(c).toLowerCase()) || matches(x, c)));
    const byWord = w.length && (named(w.at(-1)) || named(title));
    if (byWord) return {cat: byWord, row: rows.find(r => r.cat === byWord)};
    if (best && score >= .25 && cats.includes(best.cat)) return {cat: best.cat, row: best};
    const top = Object.keys(n).filter(c => cats.includes(c)).sort((a, b) => n[b] - n[a])[0];
    return {cat: top || 'অন্যান্য', row: rows.find(r => r.cat === top)};
  }
  // Stage dates stretched or squeezed so that the whole production fits between two days.
  function spread(list, from, due) {
    const max = Math.max(1, ...list.map(s => s.d || 0)), room = Math.max(0, daysBetween(from, due) - (daysBetween(from, due) > 3 ? 1 : 0));
    return list.map(s => ({...s, due: addDays(from, Math.round((s.d || 0) / max * room))}));
  }
  // What to write when a production is moved to another place on the board. `to` is a stage column, or ok, ready, published.
  function move(t, users, to, uid, on) {
    const st = stages(t, users), i = ['ok', 'ready', 'published'].includes(to) ? st.length : st.findIndex(s => s.col === to), up = {};
    if (i < 0) return null;
    st.forEach((s, j) => { const has = t.stageDone?.[s.k]; if (j < i && !has) up['stageDone.' + s.k] = {at: phase(t) === 'running' ? on : s.done || on, by: uid}; if (j >= i && has) up['stageDone.' + s.k] = null; });
    const put = (k, v) => { if ((t[k] ?? (typeof v === 'boolean' ? false : '')) !== v) up[k] = v; };
    const past = to === 'ready' || to === 'published';
    if (past || t.coordApproved) put('coordApproved', past); if (past || t.finalApproved) put('finalApproved', past);
    put('readyDate', past ? t.readyDate || on : ''); put('publishDate', to === 'published' ? t.publishDate || on : ''); if (past || phase(t) !== 'running') put('status', {ready: 'Ready', published: 'Completed'}[to] || 'Ongoing');
    return up;
  }

  // ---- who may do what. The super admin may do everything; other roles can be renamed, changed and added in the panel.
  const PERMS = [['prod', 'প্রোডাকশন যোগ করা ও ভাগ করে দেওয়া'], ['approve', 'কাজ অনুমোদন দেওয়া'], ['publish', 'পাবলিশ হয়েছে বলে তোলা'], ['others', 'অন্যের কাজ ও প্রোফাইল ঠিক করা'], ['lists', 'কাজের ধাপ, ধরন ও প্ল্যাটফর্ম সাজানো'], ['site', 'ওয়েবসাইটের লেখা ও ছবি বদলানো'], ['data', 'ট্র্যাশ, ইতিহাস ও ব্যাকআপ']];
  const ROLES = {
    member: {name: 'সদস্য', note: 'নিজের কাজ যোগ করেন, নিজের অংশ শেষ করেন', can: []},
    producer: {name: 'প্রোডাকশন ম্যানেজার', note: 'প্রোডাকশনে কাজ যোগ করে সবাইকে ভাগ করে দেন', can: ['prod', 'publish']},
    content: {name: 'কনটেন্ট ম্যানেজার', note: 'হোম পেজের কাজ ও লেখা দেখেন', can: ['site', 'publish']},
    director: {name: 'অ্যাডমিন', note: 'সদস্য অনুমোদন ও রোল ছাড়া সবকিছু', can: PERMS.map(p => p[0])}
  };
  const roles = raw => { const out = {}; for (const k of new Set([...Object.keys(ROLES), ...Object.keys(raw || {})])) { const r = {...ROLES[k], ...raw?.[k]}; if (!r.off) out[k] = {name: r.name || k, note: r.note || '', can: k === 'member' ? raw?.member?.can || [] : r.can || [], own: !ROLES[k]}; } return out; };

  // ---- every sentence an admin can change. [key, where it is, first value]. A key without a dot is also used by the old site.
  const TEXT = [
    ['পরিচয়', [['title', 'সাইটের নাম', 'দাওয়াহ মিডিয়া'], ['subtitle', 'নামের নিচের লাইন', 'আস-সুন্নাহ ফাউন্ডেশন']]],
    ['উপরের মেনু', [['menu.home', 'হোম', 'হোম'], ['menu.works', 'কাজ', 'কাজ'], ['menu.team', 'টিম', 'টিম'], ['menu.login', 'লগইন বোতাম', 'টিম লগইন']]],
    ['হোম পেজ', [['notice', 'উপরে ঘোষণা (খালি রাখলে দেখাবে না)', ''], ['heroLine1', 'বড় লেখা, প্রথম অংশ', 'আস-সুন্নাহ ফাউন্ডেশন'], ['heroLine2', 'বড় লেখা, দ্বিতীয় অংশ', 'দাওয়াহ মিডিয়া'], ['heroDesc', 'পরিচিতি', ''], ['hero.btn', 'প্রথম বোতাম', 'আমাদের কাজ দেখুন'], ['month.h', 'মাসের কাজের শিরোনাম', 'টিমের সবার করা কাজ'], ['people.h', 'সদস্য তালিকার শিরোনাম', 'কে কতটা করছেন'], ['people.p', 'সদস্য তালিকার বর্ণনা', 'নামে চাপলে তাঁর কাজের পেজ খুলবে।'], ['works.h', 'বাছাই কাজের শিরোনাম', 'আমাদের কাজ'], ['works.all', 'বাছাই কাজের বোতাম', 'সব কাজ দেখুন'], ['chan.h', 'চ্যানেলের শিরোনাম', 'যেখানে আমাদের পাবেন']]],
    ['টিম পেজ', [['team.h', 'শিরোনাম', 'আমাদের টিম'], ['team.p', 'বর্ণনা', 'প্রত্যেকের নিজের পেজ আছে। নামে চাপলে তাঁর কাজ দেখা যাবে।']]],
    ['ফুটার', [['addressBn', 'ঠিকানা', ''], ['foot.copy', 'স্বত্ব', '© আস-সুন্নাহ ফাউন্ডেশন'], ['foot.credit', 'Contributor শিরোনাম', 'ওয়েবসাইটটি বানিয়েছেন'], ['creditName', 'Contributor নাম', ''], ['creditRole', 'Contributor পদবি', '']]],
    ['লগইন', [['login.h', 'লগইন শিরোনাম', 'স্বাগতম'], ['login.p', 'লগইন বর্ণনা', 'আগের ইমেইল ও পাসওয়ার্ড দিয়েই ঢুকতে পারবেন।'], ['signup.h', 'নতুন অ্যাকাউন্ট শিরোনাম', 'নতুন অ্যাকাউন্ট'], ['signup.p', 'নতুন অ্যাকাউন্ট বর্ণনা', 'তথ্য দিলে সুপার অ্যাডমিন অনুমোদন দেবেন, তারপর ভেতরে ঢুকতে পারবেন।'], ['pending.p', 'অনুমোদনের অপেক্ষার লেখা', 'আপনার আবেদন সুপার অ্যাডমিনের কাছে গেছে। অনুমোদন পেলে এই পেজ নিজে থেকেই খুলে যাবে।']]],
    ['ভেতরের পেজ', [['nav.work', 'মেনু: আমার কাজ', 'আমার কাজ'], ['nav.production', 'মেনু: প্রোডাকশন', 'প্রোডাকশন'], ['nav.add', 'মেনু: কাজ যোগ', 'কাজ যোগ'], ['nav.team', 'মেনু: টিম', 'টিম'], ['nav.report', 'মেনু: রিপোর্ট', 'রিপোর্ট'], ['work.hi', 'সম্ভাষণ', 'আসসালামু আলাইকুম'], ['work.ask', 'কাজ যোগের ঘরের ইঙ্গিত', 'কী কাজ করলেন? এখানে লিখুন']]]
  ];
  const TEXTS = Object.fromEntries(TEXT.flatMap(g => g[1].map(([k, , v]) => [k, v])));
  const text = (s, k) => (k.includes('.') ? s.texts?.[k] : s[k]) ?? TEXTS[k] ?? '';

  // ---- colours. The three of the logo by default; text on a button is always kept readable.
  const LOOK = {main: '#399747', light: '#8ac440', accent: '#f59120'};
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), toHex = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, k) => { const x = hex(a), y = hex(b); return toHex(x.map((v, i) => v * (1 - k) + y[i] * k)); };
  const lum = h => { const [r, g, b] = hex(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const until = (h, to, bg, want) => { for (let i = 0; i <= 20; i++) { const c = mix(h, to, i / 20); if (contrast(c, bg) >= want) return c; } return to; };
  function look(raw) {
    const ok = v => /^#[0-9a-f]{6}$/i.test(v || ''), l = {main: ok(raw?.main) ? raw.main : LOOK.main, light: ok(raw?.light) ? raw.light : LOOK.light, accent: ok(raw?.accent) ? raw.accent : LOOK.accent};
    const btn = until(l.main, '#04130b', '#ffffff', 5.4), deep = until(mix(l.main, '#04160d', .66), '#04130b', '#ffffff', 12);
    return {'--btn': btn, '--btnh': mix(btn, '#04130b', .22), '--deep': deep, '--mint': until(l.light, '#ffffff', deep, 7), '--gold': l.accent, '--gl': btn, '--gd': until(l.light, '#ffffff', '#07130e', 8), '--lime': l.light, '--gbl': mix(l.light, '#ffffff', .8), '--gbd': mix(l.main, '#07130e', .72)};
  }
  const youtube = u => String(u || '').match(/^https?:\/\/(?:www\.|m\.)?(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/i)?.[1] || '';
  const link = u => /^https?:\/\/[^\s"'<>]+$/i.test(String(u || '').trim()) ? String(u).trim() : '';
  return {bn, en, iso, at, isDate, addDays, addMonths, daysBetween, day, weekday, monthName, MONTHS, CATEGORIES, COLUMNS, TEMPLATES, settings, platform, cleanTitle, cleanCat, category, rawCat, roleCat, qty, phase, isDone, month, key, label, stages, stageFields, credits, sum, stats, parseLines, youtube, link, nextTitle, guess, spread, move, PERMS, ROLES, TEXT, text, LOOK, look, contrast};
})();
if (typeof module !== 'undefined') module.exports = Core;
