// Rules of the work itself: dates, categories, stages and how work is counted.
// Nothing here touches the page or the database, so it can be tested on its own.
const Core = (() => {
  const BN = '০১২৩৪৫৬৭৮৯';
  const LANG = typeof Lang === 'undefined' ? {now: 'bn'} : Lang, isBn = () => LANG.now === 'bn'; // tests run in Bangla unless they say otherwise
  const bn = n => String(n).replace(/\d/g, d => BN[d]), nf = n => isBn() ? bn(n) : String(n);
  const en = s => String(s ?? '').replace(/[০-৯]/g, d => BN.indexOf(d));
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const MONTHS = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
  const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const DAYS = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
  const at = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d || 1); };
  const isDate = s => /^\d{4}-\d\d-\d\d$/.test(s || '');
  const addDays = (s, n) => { const d = at(s); d.setDate(d.getDate() + n); return iso(d); };
  const addMonths = (ym, n) => { const d = at(ym + '-01'); d.setMonth(d.getMonth() + n); return iso(d).slice(0, 7); };
  const daysBetween = (a, b) => Math.round((at(b) - at(a)) / 864e5);
  const day = s => !isDate(s) ? '' : isBn() ? `${bn(+s.slice(8))} ${MONTHS[+s.slice(5, 7) - 1]}` : `${+s.slice(8)} ${MONTHS_EN[+s.slice(5, 7) - 1].slice(0, 3)}`;
  const weekday = s => (isBn() ? DAYS : DAYS_EN)[at(s).getDay()];
  const monthName = ym => /^\d{4}-\d\d$/.test(ym || '') ? `${(isBn() ? MONTHS : MONTHS_EN)[+ym.slice(5) - 1]} ${nf(ym.slice(0, 4))}` : '';

  // ---- names used by the old site, kept exactly
  const COLUMNS = ['Editing', 'Thumbnail/Poster', 'Direction', 'Camera', 'Script', 'With Assigned', 'Light'];
  const CATEGORIES = ['হারিয়ে যাওয়া সুন্নাহ', 'নাটিকা', 'ডকুমেন্টারি', 'প্রমো / ওভিসি', 'টিভিসি', 'টাইটেল ও ক্যাপশন', 'নাটিকা স্ক্রিপ্ট', 'প্রেস রিলিজ', 'জুমার প্রশ্নোত্তর', 'শর্টস', 'লেকচার', 'গ্রাফিক ডিজাইন', 'কন্টেন্ট পাবলিশ', 'অন্যান্য'];
  const PLATFORMS = ['Ahmadullah (FB)', 'Ahmadullah (YT)', 'As-Sunnah Foundation (FB)', 'As-Sunnah Foundation (YT)', 'ইসলামী প্রশ্নোত্তর (FB)', 'ইসলামী প্রশ্নোত্তর (YT)', 'শরয়ী সমাধান (FB)', 'শরয়ী সমাধান (YT)', 'As-Sunnah (LinkedIn)', 'Internal / All Platforms'];
  // Names kept in Bangla in the database, shown in English when the site is in English.
  const NAME_EN = {'হারিয়ে যাওয়া সুন্নাহ': 'Lost Sunnah', 'নাটিকা': 'Short Drama', 'ডকুমেন্টারি': 'Documentary', 'প্রমো / ওভিসি': 'Promo / OVC', 'টিভিসি': 'TVC', 'টাইটেল ও ক্যাপশন': 'Titles & Captions', 'নাটিকা স্ক্রিপ্ট': 'Drama Script', 'প্রেস রিলিজ': 'Press Release', 'জুমার প্রশ্নোত্তর': 'Friday Q&A', 'শর্টস': 'Shorts', 'লেকচার': 'Lecture', 'গ্রাফিক ডিজাইন': 'Graphic Design', 'কন্টেন্ট পাবলিশ': 'Content Publishing', 'অন্যান্য': 'Others', 'বড় ভিডিও': 'Long Video', 'ইসলামী প্রশ্নোত্তর (FB)': 'Islamic Q&A (FB)', 'ইসলামী প্রশ্নোত্তর (YT)': 'Islamic Q&A (YT)', 'শরয়ী সমাধান (FB)': 'Shariah Solutions (FB)', 'শরয়ী সমাধান (YT)': 'Shariah Solutions (YT)', 'ভিডিও এডিটর': 'Video Editor', 'গ্রাফিক ডিজাইনার': 'Graphic Designer', 'সোশ্যাল মিডিয়া এক্সিকিউটিভ': 'Social Media Executive', 'ক্যামেরা': 'Camera', 'স্ক্রিপ্ট রাইটার': 'Script Writer'};
  const NAME_BN = {Editing: 'এডিটিং', 'Thumbnail/Poster': 'থাম্বনেইল/পোস্টার', Direction: 'নির্দেশনা', Camera: 'ক্যামেরা', Script: 'স্ক্রিপ্ট', 'With Assigned': 'সহযোগী', Light: 'লাইট', OutSourcing: 'বাইরের কেউ', Others: 'অন্য কেউ', Cameraman: 'ক্যামেরাম্যান', 'Script Writer': 'স্ক্রিপ্ট রাইটার', 'Media Director': 'মিডিয়া ডিরেক্টর', 'Content Manager': 'কন্টেন্ট ম্যানেজার', 'Production Manager': 'প্রোডাকশন ম্যানেজার'};
  const show = n => (isBn() ? NAME_BN : NAME_EN)[n] || n || '';
  // the order in which a production is really made, used for the board
  const FLOW = ['Script', 'Direction', 'Camera', 'Light', 'With Assigned', 'Editing', 'Thumbnail/Poster'];

  const HOME = ['month', 'people', 'works', 'channels'], JOBS = ['Video Editor', 'Graphic Designer', 'Social Media Executive', 'Cameraman', 'Script Writer', 'Others'];
  const CHECKS = ['Title', 'Thumbnail', 'Description', 'Tags'], LINKS = [{name: 'As-Sunnah Foundation', url: 'https://assunnahfoundation.org'}, {name: 'Shaikh Ahmadullah', url: 'https://ahmadullah.info'}];
  const settings = (raw = {}) => ({
    planTargetCount: 50, ...raw,
    platforms: raw.platforms?.length ? raw.platforms.map(platform) : PLATFORMS,
    portfolioCategories: [...new Set([...(raw.portfolioCategories?.length ? raw.portfolioCategories : CATEGORIES).map(cleanCat), 'অন্যান্য'])],
    sheetColumns: raw.sheetColumns?.length ? raw.sheetColumns : COLUMNS,
    pubChecks: raw.pubChecks || CHECKS, footLinks: raw.footLinks || LINKS,
    approvers: {first: '', final: '', ...raw.approvers}, homeShow: {month: true, people: true, pending: true, works: true, channels: true, credit: true, ...raw.homeShow},
    homeOrder: [...new Set([...(raw.homeOrder || []).filter(k => HOME.includes(k)), ...HOME])], menuHide: raw.menuHide || [], menuLinks: raw.menuLinks || [], jobs: raw.jobs?.length ? raw.jobs : JOBS, heroScene: raw.heroScene || 'studio', roles: roles(raw.roles), texts: raw.texts || {}
  });
  // The production sheet: every column, in the order the admin chose. Role columns come from `sheetColumns`, which the old
  // site reads too; `sheetExtra` are columns the admin added.
  const FIXED = {date: ['Starting Date', 'date'], title: ['Content Name', 'title'], cat: ['Category', 'cat'], platform: ['Platform', 'platform'], ready: ['Ready Date', 'date'], publish: ['Publish Date', 'date'], days: ['Working Day', 'days'], coord: ['Co-Ord', 'tick'], final: ['Final', 'tick'], shoot: ['Shooting Date', 'date'], due: ['Due Date', 'date'], archiving: ['Archiving', 'archiving'], rating: ['Rating', 'rating'], status: ['Status', 'status']};
  function sheetCols(s) {
    const r = s.sheetColumns.map(c => 'r:' + c), x = (s.sheetExtra || []).map(c => 'x:' + c.k);
    const base = ['date', 'title', 'cat', 'platform', ...r.slice(0, 1), 'ready', 'publish', 'days', ...r.slice(1, 2), 'coord', 'final', 'shoot', 'due', ...r.slice(2), ...x, 'archiving', 'rating', 'status'], order = (s.sheetOrder || base).filter(k => base.includes(k));
    for (const k of base) if (!order.includes(k)) { const at = order.indexOf('archiving'); order.splice(at < 0 ? order.length : at, 0, k); }
    const hide = s.sheetHide || ['archiving', 'rating'], names = s.sheetNames || {};
    return order.map(k => { const e = k[0] === 'x' && k[1] === ':' ? s.sheetExtra.find(c => 'x:' + c.k === k) : null, role = k.startsWith('r:') ? k.slice(2) : ''; return {k, role, x: e?.k || '', type: role ? 'people' : e ? e.type : FIXED[k][1], name: names[k] || (role ? show(role) : e ? e.n : ''), fixed: FIXED[k]?.[0] || '', on: k === 'title' || !hide.includes(k)}; });
  }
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
    return cleanCat(exact || cats.find(x => matches(c, x)) || (/^lecture$/i.test(c) ? 'লেকচার' : c)) || 'অন্যান্য';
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
  // the same words as the old sheet: published, ready, pending, upcoming or running
  const status = (t, on = iso(new Date())) => { const p = phase(t); return p !== 'running' ? p : t.status === 'Pending' ? 'pending' : t.date && t.date > on ? 'upcoming' : 'running'; };
  const workDays = (t, on) => { const e = t.readyDate || t.publishDate || on; return isDate(t.date) && isDate(e) ? Math.max(1, daysBetween(t.date, e) + 1) : ''; };
  const isDone = t => DONE.includes(t.status) || READY.includes(t.status);
  const month = t => String(t.publishDate || '').length >= 7 ? t.publishDate.slice(0, 7) : t.month || String(t.date || '').slice(0, 7);
  const key = name => { let h = 5381; for (const c of String(name)) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return 'k' + h.toString(36); };
  const names = v => String(v || '').split(',').map(s => s.trim()).filter(Boolean);
  const label = show;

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
      push(k, {n: label(s.col), col: s.col, o: s.o, due: s.due || '', uids: moved ? legacy(s.col) : s.uids || [], out: others(s.col)});
    }
    const have = new Set(out.map(s => s.col)), list = Object.keys(roles).filter(c => names(roles[c]).length && !have.has(c));
    list.sort((a, b) => (COLUMNS.indexOf(a) + 99) % 99 - (COLUMNS.indexOf(b) + 99) % 99);
    for (const col of list) push(key(col), {n: label(col), col, o: out.length, due: '', uids: legacy(col), out: others(col)});
    if (!list.length && !out.length) for (const c of t.crewList || []) { const col = c.role || 'কাজ'; if (c.uid) push(key(col + c.uid), {n: label(col), col, o: out.length, due: '', uids: [c.uid], out: []}); }
    if (!out.length) for (const u of t.crewUids || []) push(key('কাজ' + u), {n: isBn() ? 'কাজ' : 'Work', col: rawCat(t), o: out.length, due: '', uids: [u], out: []});
    const at = s => (FLOW.indexOf(s.col) + 99) % 99;
    return out.filter(s => s.uids.length || s.out.length).sort((a, b) => at(a) - at(b) || a.o - b.o);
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

  // Every piece of work, one row per person. Reports, lists and profiles all use this, so own work and production are
  // counted once and in the same way everywhere. A production counts for everybody on it when it is published.
  const norm = t => en(cleanTitle(t)).toLowerCase().replace(/[\s\-–—_:;,.।'"“”|()[\]]+/g, '');
  function credits(tasks, users, cats) {
    const rows = [], sheet = new Map();
    for (const t of tasks) if (t.isPipeline) {
      const p = phase(t), state = {published: 'done', ready: 'ready'}[p] || (status(t) === 'running' ? 'run' : 'wait'), title = cleanTitle(t.title), date = p === 'published' ? t.publishDate || t.readyDate || t.date || '' : p === 'ready' ? t.readyDate || t.date || '' : t.date || '';
      for (const s of stages(t, users)) for (const uid of s.uids) {
        rows.push({id: t.id, k: s.k, uid, title, cat: category(roleCat(t, s.col), cats), base: category(rawCat(t), cats), qty: qty(t), date, month: month(t), done: p === 'published', state, stage: s.n, col: s.col, due: t.dueDate || '', t});
        const n = norm(title); if (n) (sheet.get(uid + n) || sheet.set(uid + n, []).get(uid + n)).push(t);
      }
    }
    for (const t of tasks) if (!t.isPipeline) {
      // the same work written twice, on the sheet and by the person: the sheet counts
      if (!t.notDup && sheet.get(t.uid + norm(t.title))?.some(p => near(p, t.date))) continue;
      const done = isDone(t); rows.push({id: t.id, uid: t.uid, title: cleanTitle(t.title), cat: category(rawCat(t), cats), qty: qty(t), date: t.date || '', month: month(t), done, state: done ? 'done' : t.status === 'Pending' ? 'wait' : 'run', t});
    }
    return rows;
  }
  const near = (p, d) => !isDate(d) || !isDate(p.date) || (d >= addDays(p.date, -31) && d <= addDays(p.publishDate || p.readyDate || d, 14));
  // Is this title already on the sheet with this person's name? 'same' when the names match, 'like' when they are close.
  function onSheet(title, uid, tasks, users, date) {
    const n = norm(title), w = words(title), nums = x => (en(x).match(/\d+/g) || []).join(); let like = null, best = .59; if (!n) return null;
    for (const t of tasks) {
      if (!t.isPipeline || !near(t, date) || !stages(t, users).some(s => s.uids.includes(uid))) continue;
      const x = cleanTitle(t.title); if (norm(x) === n) return {how: 'same', t};
      if (nums(x) && nums(title) && nums(x) !== nums(title)) continue;
      const v = words(x), k = w.filter(y => v.includes(y)).length / Math.max(1, Math.min(w.length, v.length)); if (v.length && w.length > 1 && k > best) { best = k; like = {how: 'like', t}; }
    }
    return like;
  }
  const sum = rows => rows.reduce((n, r) => n + r.qty, 0);
  // {total, cats: {category: n}, days: {day: n}, members: {uid: {total, cats, days}}} for one month.
  // Everyone on a production gets it on their own count; the team's total has it once, under the production's own category.
  function stats(rows, ym) {
    const out = {total: 0, cats: {}, days: {}, members: {}}, seen = new Set(), add = (o, k, n) => o[k] = (o[k] || 0) + n;
    for (const r of rows) if (r.done && r.month === ym) {
      const m = out.members[r.uid] ||= {total: 0, cats: {}, days: {}}, d = r.date?.startsWith(ym) ? +r.date.slice(8) : 1;
      m.total += r.qty; add(m.cats, r.cat, r.qty); add(m.days, d, r.qty);
      if (seen.has(r.id)) continue; seen.add(r.id);
      out.total += r.qty; add(out.cats, r.base || r.cat, r.qty); add(out.days, d, r.qty);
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
  // A date as people write it in a spreadsheet: 2026-12-03, 03/12/2026, 3 Dec 2026 or 3-Dec-26.
  function readDate(v, year = new Date().getFullYear()) {
    const s = en(v).trim(); let m, y, mo, d;
    if ((m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/))) [, y, mo, d] = m;
    else if ((m = s.match(/^(\d{1,2})[-/.](\d{1,2})(?:[-/.](\d{2,4}))?$/))) [, d, mo, y] = m;
    else if ((m = s.match(/^(\d{1,2})[-\s]([A-Za-z]{3,})[-,\s]*(\d{2,4})?$/))) { d = m[1]; mo = MONTHS_EN.findIndex(x => x.toLowerCase().startsWith(m[2].slice(0, 3).toLowerCase())) + 1; y = m[3]; }
    else return '';
    y = +(y || year); if (y < 100) y += 2000; const out = `${y}-${pad(mo)}-${pad(d)}`;
    return +mo >= 1 && +mo <= 12 && iso(at(out)) === out ? out : '';
  }
  // What to write when a production is moved to another place on the board. `to` is a stage column, or ok (finished, waiting
  // for the two ticks), ready (both given) or published.
  function move(t, users, to, uid, on) {
    const st = stages(t, users), end = ['ok', 'ready', 'published'].includes(to), i = end ? st.length : st.findIndex(s => s.col === to), up = {};
    if (i < 0) return null;
    st.forEach((s, j) => { const has = t.stageDone?.[s.k]; if (j < i && !has) up['stageDone.' + s.k] = {at: s.done || on, by: uid}; if (j >= i && has) up['stageDone.' + s.k] = null; });
    const put = (k, v) => { if ((t[k] ?? (typeof v === 'boolean' ? false : '')) !== v) up[k] = v; }, both = to === 'ready' || to === 'published';
    put('coordApproved', both); put('finalApproved', both); put('readyDate', end ? t.readyDate || on : ''); put('publishDate', to === 'published' ? t.publishDate || on : '');
    put('status', to === 'published' ? 'Completed' : end ? 'Ready' : 'Ongoing');
    return up;
  }

  // ---- who may do what. The super admin may do everything; other roles can be renamed, changed and added in the panel.
  const PERMS = [['prod', 'Add and edit the production sheet, assign people'], ['approve', 'Give the Co-Ord and Final ticks'], ['publish', 'Mark work as published'], ['export', 'Download the sheet and everybody’s reports'], ['ideas', 'Read the idea box'], ['others', 'Correct other people’s work and profiles'], ['lists', 'Change sheet columns, categories and platforms'], ['site', 'Change the website’s words and pictures'], ['data', 'Trash, change history and backup']];
  const ROLES = {
    member: {name: 'Member', note: '', can: []},
    producer: {name: 'Production Manager', note: '', can: ['prod', 'publish', 'export']},
    content: {name: 'Content Manager', note: '', can: ['prod', 'publish', 'export', 'site']},
    director: {name: 'Media Director', note: '', can: PERMS.map(p => p[0])}
  };
  const roles = raw => { const out = {}; for (const k of new Set([...Object.keys(ROLES), ...Object.keys(raw || {})])) { const r = {...ROLES[k], ...raw?.[k]}; if (!r.off) out[k] = {name: r.name || k, note: r.note || '', can: k === 'member' ? raw?.member?.can || [] : r.can || [], own: !ROLES[k]}; } return out; };

  // ---- every sentence an admin can change. [key, where it is, first value]. A key without a dot is also used by the old site.
  const TEXT = [
    ['Name', [['title', 'Site name', 'ASF Dawah Media'], ['subtitle', 'Organisation', 'As-Sunnah Foundation']]],
    ['Top menu', [['menu.home', 'Home', 'Home'], ['menu.production', 'Production', 'Production'], ['menu.monthly', 'Monthly', 'Monthly'], ['menu.team', 'Team', 'Team'], ['menu.works', 'Our Work', 'Our Work'], ['menu.login', 'Login button', 'Team login']]],
    ['Home page', [['notice', 'Announcement at the top (empty hides it)', ''], ['heroLine1', 'Big heading, first line', 'As-Sunnah Foundation'], ['heroLine2', 'Big heading, second line', 'Dawah Media'], ['heroDesc', 'Introduction', 'Lectures, short dramas, documentaries and designs that carry a good word to people.'], ['hero.btn', 'First button', 'See our work'], ['month.h', 'Heading of the month’s work', 'works finished by the team'], ['people.h', 'Heading of the member list', 'Who is doing what'], ['people.p', 'Line under the member list', 'Tap a name to open that person’s page.'], ['works.h', 'Heading of selected work', 'Our Work'], ['works.all', 'Button of selected work', 'See all work'], ['chan.h', 'Heading of social media', 'Follow Us']]],
    ['Team page', [['team.h', 'Heading', 'Our Team'], ['team.p', 'Description', 'Everyone has a page. Tap a name to see the work.']]],
    ['Footer', [['addressBn', 'Address', ''], ['foot.links', 'Heading of the links', 'Foundation'], ['foot.copy', 'Copyright', '© As-Sunnah Foundation'], ['foot.credit', 'Contributor heading', 'Website made by'], ['creditName', 'Contributor name', ''], ['creditRole', 'Contributor position', '']]],
    ['Login', [['login.h', 'Login heading', 'Welcome'], ['login.p', 'Login description', 'Use the same email and password as before.'], ['signup.h', 'New account heading', 'New account'], ['signup.p', 'New account description', 'Send your details. You can enter once the super admin approves.'], ['pending.p', 'While waiting for approval', 'Your request is with the super admin. This page opens by itself once you are approved.']]],
    ['Inside pages', [['nav.work', 'Menu: My Work', 'My Work'], ['work.hi', 'Greeting', 'Assalamu Alaikum'], ['work.ask', 'Hint in the work box', 'What did you do? Write it here']]]
  ];
  const TEXTS = Object.fromEntries(TEXT.flatMap(g => g[1].map(([k, , v]) => [k, v])));
  // Each sentence has an English and a Bangla version. What the old site saved is used for both unless it is in Bangla only.
  const hasBn = v => /[\u0980-\u09FF]/.test(v || '');
  const text = (s, k, lang = LANG.now) => {
    const old = k.includes('.') ? s.texts?.[k] : s[k], own = s.texts?.['en:' + k], first = TEXTS[k] ?? '';
    if (lang === 'en') return own ?? (old && !hasBn(old) ? old : first || old || '');
    return old ?? (first && LANG.bn ? LANG.bn(first) : first);
  };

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
  return {names, readDate, bn, nf, en, iso, at, isDate, addDays, addMonths, daysBetween, day, weekday, monthName, show, FLOW, CATEGORIES, COLUMNS, settings, sheetCols, FIXED, platform, cleanTitle, cleanCat, category, rawCat, roleCat, qty, phase, status, workDays, isDone, month, key, label, stages, stageFields, credits, onSheet, norm, sum, stats, parseLines, youtube, link, nextTitle, guess, move, PERMS, ROLES, TEXT, text, LOOK, look, contrast};
})();
if (typeof module !== 'undefined') module.exports = Core;
