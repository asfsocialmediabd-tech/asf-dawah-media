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

  const settings = (raw = {}) => ({
    heroLine1: 'আস-সুন্নাহ ফাউন্ডেশন', heroLine2: 'দাওয়াহ মিডিয়া', heroDesc: '', notice: '', planTargetCount: 50, ...raw,
    platforms: raw.platforms?.length ? raw.platforms.map(platform) : PLATFORMS,
    portfolioCategories: [...new Set([...(raw.portfolioCategories?.length ? raw.portfolioCategories : CATEGORIES).map(cleanCat), 'অন্যান্য'])],
    sheetColumns: raw.sheetColumns?.length ? raw.sheetColumns : COLUMNS,
    prodTemplates: raw.prodTemplates?.length ? raw.prodTemplates : TEMPLATES,
    approvers: {first: '', final: '', ...raw.approvers}, homeShow: {month: true, works: true, team: true, ...raw.homeShow}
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
  const parseLines = text => String(text).split('\n').map(l => l.trim()).filter(Boolean).map(l => {
    const m = en(l).match(/^(.*?\S)\s*(?:[x×*]\s*(\d{1,3})|[,\s]\s*(\d{1,3})\s*(?:টি|টা))$/i);
    return m ? {title: l.slice(0, m[1].length).replace(/[,،]\s*$/, ''), qty: Math.max(1, +(m[2] || m[3]))} : {title: l, qty: 1};
  });
  const youtube = u => String(u || '').match(/^https?:\/\/(?:www\.|m\.)?(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/i)?.[1] || '';
  const link = u => /^https?:\/\/[^\s"'<>]+$/i.test(String(u || '').trim()) ? String(u).trim() : '';
  return {bn, en, iso, at, isDate, addDays, addMonths, daysBetween, day, weekday, monthName, MONTHS, CATEGORIES, COLUMNS, TEMPLATES, settings, platform, cleanTitle, cleanCat, category, rawCat, roleCat, qty, phase, isDone, month, key, label, stages, stageFields, credits, sum, stats, parseLines, youtube, link};
})();
if (typeof module !== 'undefined') module.exports = Core;
