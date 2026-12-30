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
  const SHORT = ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রি', 'মে', 'জুন', 'জুলা', 'আগ', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে'], monthShort = ym => isBn() ? SHORT[+ym.slice(5) - 1] : MONTHS_EN[+ym.slice(5) - 1].slice(0, 3);
  const day = s => !isDate(s) ? '' : isBn() ? `${bn(+s.slice(8))} ${MONTHS[+s.slice(5, 7) - 1]}` : `${+s.slice(8)} ${MONTHS_EN[+s.slice(5, 7) - 1].slice(0, 3)}`;
  const weekday = s => (isBn() ? DAYS : DAYS_EN)[at(s).getDay()];
  const monthName = ym => /^\d{4}-\d\d$/.test(ym || '') ? `${(isBn() ? MONTHS : MONTHS_EN)[+ym.slice(5) - 1]} ${nf(ym.slice(0, 4))}` : '';

  // ---- names used by the old site, kept exactly
  const COLUMNS = ['Editing', 'Thumbnail/Poster', 'Direction', 'Camera', 'Script', 'With Assigned', 'Light'];
  const CATEGORIES = ['হারিয়ে যাওয়া সুন্নাহ', 'নাটিকা', 'ডকুমেন্টারি', 'প্রমো / ওভিসি', 'টিভিসি', 'টাইটেল ও ক্যাপশন', 'নাটিকা স্ক্রিপ্ট', 'প্রেস রিলিজ', 'জুমার প্রশ্নোত্তর', 'শর্টস', 'লেকচার', 'গ্রাফিক ডিজাইন', 'কন্টেন্ট পাবলিশ', 'অন্যান্য'];
  const PLATFORMS = ['Ahmadullah (FB)', 'Ahmadullah (YT)', 'As-Sunnah Foundation (FB)', 'As-Sunnah Foundation (YT)', 'ইসলামী প্রশ্নোত্তর (FB)', 'ইসলামী প্রশ্নোত্তর (YT)', 'শরয়ী সমাধান (FB)', 'শরয়ী সমাধান (YT)', 'As-Sunnah (LinkedIn)', 'Internal / All Platforms'];
  // Seven kinds the foundation's monthly report counts apart. They join the list by themselves until the list is first changed in the dashboard.
  const SHOOT = ['অডিটোরিয়াম ও হালাকা শুটিং', 'স্টুডিও ও অন্যান্য শুটিং', 'শায়খের আউটডোর শুট', 'শায়খের আউটডোর লেকচার'], ADDED = [['শুটিং', SHOOT], ['গ্রাফিক ডিজাইন', ['হারিয়ে যাওয়া সুন্নাহ নিয়ে ফটোকার্ড']], ['', ['ইমাম প্রশিক্ষণ', 'হামিং']]];
  // Two more, so that graphic design stays for large design work. They join a list that was changed before they came (catsNew below 2) as well.
  const CARD = 'ফটোকার্ড', THUMB = 'থাম্বনেইল', CARDS = [['গ্রাফিক ডিজাইন', [CARD, THUMB]]];
  const NEW = ADDED.flatMap(a => a[1]);
  const withNew = (l, kinds) => { l = [...l]; for (const [after, add] of kinds) { const i = l.indexOf(after); l.splice(i < 0 ? l.length : i + 1, 0, ...add.filter(c => !l.includes(c))); } return l; };
  // Kinds whose titles are for the team only. Visitors see how many, not what.
  const QUIET = ['মিটিং', 'কপিরাইট ইস্যু সমাধান', 'কপিরাইট ও রাইটস ম্যানেজার সমাধান'];
  // Names kept in Bangla in the database, shown in English when the site is in English.
  const NAME_EN = {'ফটোকার্ড': 'Photocard', 'থাম্বনেইল': 'Thumbnail', 'হারিয়ে যাওয়া সুন্নাহ': 'Lost Sunnah', 'নাটিকা': 'Short Drama', 'ডকুমেন্টারি': 'Documentary', 'প্রমো / ওভিসি': 'Promo / OVC', 'টিভিসি': 'TVC', 'টাইটেল ও ক্যাপশন': 'Titles & Captions', 'নাটিকা স্ক্রিপ্ট': 'Drama Script', 'প্রেস রিলিজ': 'Press Release', 'জুমার প্রশ্নোত্তর': 'Friday Q&A', 'শর্টস': 'Shorts', 'লেকচার': 'Lecture', 'গ্রাফিক ডিজাইন': 'Graphic Design', 'কন্টেন্ট পাবলিশ': 'Content Publishing', 'অন্যান্য': 'Others', 'বড় ভিডিও': 'Long Video', 'শুটিং': 'Shooting', 'মিটিং': 'Meeting', 'বড় ভিডিও থেকে ক্লিপস বের করা': 'Clips from Long Videos', 'বড় আলোচনা থেকে ক্লিপস বের করা': 'Clips from Long Talks', 'কপিরাইট ইস্যু সমাধান': 'Copyright Resolution', 'কপিরাইট ও রাইটস ম্যানেজার সমাধান': 'Copyright and Rights Manager', 'শরয়ী সম্পাদনা': 'Sharia Editing', 'সেমিনার': 'Seminar', 'হালাকা': 'Halaqa', 'পুরাতন ভিডিও থেকে ইস্যুভিত্তিক কন্টেন্ট': 'Topical Content from Old Videos', 'পুরাতন কন্টেন্ট থেকে ইস্যু কন্টেন্ট বের করা': 'Topical Content from Old Content', 'কন্টেন্ট বের করা': 'Finding Content', 'রাফকাট': 'Rough Cut', 'টিম ম্যানেজমেন্ট ও কাজের তদারকি': 'Team Management and Supervision', 'স্ক্রিপ্ট রাইটিং ও গবেষণা': 'Script Writing and Research', 'ভিডিও শুটিং ও ক্যামেরা অপারেশন': 'Video Shooting and Camera', 'লং ভিডিও ও লেকচার এডিটিং': 'Long Video and Lecture Editing', 'পডকাস্ট': 'Podcast', 'কাজ': 'Work', 'অডিটোরিয়াম ও হালাকা শুটিং': 'Auditorium and Halaqa Shooting', 'স্টুডিও ও অন্যান্য শুটিং': 'Studio and Other Shooting', 'শায়খের আউটডোর শুট': 'Shaikh Outdoor Shoot', 'শায়খের আউটডোর লেকচার': 'Shaikh Outdoor Lecture', 'হারিয়ে যাওয়া সুন্নাহ নিয়ে ফটোকার্ড': 'Lost Sunnah Photocard', 'ইমাম প্রশিক্ষণ': 'Imam Training', 'হামিং': 'Humming',
    'ইসলামী প্রশ্নোত্তর': 'Islamic Q&A', 'শরয়ী সমাধান': 'Shariah Solutions', 'ভিডিও এডিটর': 'Video Editor', 'গ্রাফিক ডিজাইনার': 'Graphic Designer', 'সোশ্যাল মিডিয়া এক্সিকিউটিভ': 'Social Media Executive', 'ক্যামেরা': 'Camera', 'ক্যামেরাম্যান': 'Cameraman', 'স্ক্রিপ্ট রাইটার': 'Script Writer', 'ইন্টার্ন': 'Intern', 'সুপারভাইজার': 'Supervisor', 'মিডিয়া ডিরেক্টর': 'Media Director', 'কন্টেন্ট ম্যানেজার': 'Content Manager'};
  const NAME_BN = {Gimbal: 'গিম্বল', Drone: 'ড্রোন', Sound: 'সাউন্ড', Lens: 'লেন্স', Stand: 'স্ট্যান্ড', Microphone: 'মাইক্রোফোন', Battery: 'ব্যাটারি', Editing: 'এডিটিং', 'Thumbnail/Poster': 'থাম্বনেইল/পোস্টার', Direction: 'নির্দেশনা', Camera: 'ক্যামেরা', Script: 'স্ক্রিপ্ট', 'With Assigned': 'সহযোগী', Light: 'লাইট', OutSourcing: 'বাইরের কেউ', Others: 'অন্যান্য', Cameraman: 'ক্যামেরাম্যান', 'Script Writer': 'স্ক্রিপ্ট রাইটার', 'Media Director': 'মিডিয়া ডিরেক্টর', 'Media Supervisor': 'মিডিয়া সুপারভাইজার', 'Content Manager': 'কন্টেন্ট ম্যানেজার', 'Production Manager': 'প্রোডাকশন ম্যানেজার', 'Video Editor': 'ভিডিও এডিটর', 'Junior Video Editor': 'জুনিয়র ভিডিও এডিটর', 'Graphic Designer': 'গ্রাফিক ডিজাইনার', 'Social Media Executive': 'সোশ্যাল মিডিয়া এক্সিকিউটিভ', Executive: 'এক্সিকিউটিভ', 'Media Executive': 'মিডিয়া এক্সিকিউটিভ', 'Senior Executive': 'সিনিয়র এক্সিকিউটিভ', 'Junior Executive': 'জুনিয়র এক্সিকিউটিভ', Intern: 'ইন্টার্ন', 'Cinematographer & Video Editor': 'সিনেমাটোগ্রাফার ও ভিডিও এডিটর', 'Assistant Sharia Editor & Graphic Designer': 'সহকারী শরয়ী সম্পাদক ও গ্রাফিক ডিজাইনার',
    'Ai Video': 'এআই ভিডিও', 'Ai Song': 'এআই নাশিদ', Documentary: 'ডকুমেন্টারি', 'Short Film': 'শর্টফিল্ম', Lecture: 'লেকচার', Shorts: 'শর্টস', OVC: 'ওভিসি', 'Content from old videos': 'পুরাতন ভিডিও থেকে কন্টেন্ট', Ahmadullah: 'শায়খ আহমাদুল্লাহ', Ahamdullah: 'শায়খ আহমাদুল্লাহ', 'Shaikh Ahmadullah': 'শায়খ আহমাদুল্লাহ', 'As-Sunnah Foundation': 'আস-সুন্নাহ ফাউন্ডেশন', 'As-Sunnah': 'আস-সুন্নাহ', 'Internal / All Platforms': 'সব প্ল্যাটফর্ম', 'All Platforms': 'সব প্ল্যাটফর্ম', YouTube: 'ইউটিউব', Telegram: 'টেলিগ্রাম', 'FB Channel': 'ফেসবুক চ্যানেল', TikTok: 'টিকটক', X: 'এক্স', Facebook: 'ফেসবুক', LinkedIn: 'লিংকডইন', WhatsApp: 'হোয়াটসঅ্যাপ', Instagram: 'ইনস্টাগ্রাম', Title: 'টাইটেল', Thumbnail: 'থাম্বনেইল', Description: 'বিবরণ', Tags: 'ট্যাগ'};
  // Bangla letters such as ড় can be stored in two ways that look the same, so names are compared in one form.
  const same = s => String(s ?? '').normalize('NFC').replace(/[\u200b-\u200d\ufeff]/g, '').replace(/\s+/g, ' ').trim();
  const table = o => new Map(Object.entries(o).map(([k, v]) => [same(k), v])), EN_OF = table(NAME_EN), BN_OF = table(NAME_BN), SITE = {FB: 'ফেসবুক', YT: 'ইউটিউব', LinkedIn: 'লিংকডইন', WhatsApp: 'হোয়াটসঅ্যাপ', Telegram: 'টেলিগ্রাম', 'FB Channel': 'ফেসবুক চ্যানেল'};
  // The two names of anything in a fixed list. What the super admin wrote in the dashboard comes first. The stored name never changes.
  let own = new Map();
  const nameIn = (lang, n) => {
    const k = same(n), mine = own.get(k)?.[lang]; if (mine) return mine;
    const known = (lang === 'bn' ? BN_OF : EN_OF).get(k); if (known) return known;
    const m = k.match(/^(.+?) \((FB|YT|LinkedIn|WhatsApp|Telegram|FB Channel)\)$/); if (m) return `${nameIn(lang, m[1])} (${lang === 'bn' ? SITE[m[2]] : m[2]})`;
    return String(n ?? '');
  };
  const show = n => nameIn(isBn() ? 'bn' : 'en', n);
  // Kinds of equipment. People also write their own, in either language: "ক্যামেরা" and "camera" are the kind Camera, once.
  const GEAR = ['Camera', 'Stand', 'Light', 'Drone', 'Lens', 'Microphone'];
  const gearKind = (x, more = []) => { const k = same(x), low = k.toLowerCase(); return [...GEAR, 'Gimbal', 'Sound', 'Battery', ...more].find(n => [n, nameIn('en', n), nameIn('bn', n)].some(y => same(y).toLowerCase() === low)) || k; };
  const gearKinds = list => list.reduce((l, x) => { const k = gearKind(x, l); return k && !l.includes(k) ? [...l, k] : l; }, []);
  // One line of the list can be several of the same model: `qty` pieces, `fix` of them in repair, and on a slip `q` pieces.
  // Older lines have none of these numbers and are one piece.
  const gearCount = (g, slips) => {
    const all = Math.max(1, +g.qty || 1), fix = Math.min(all, g.fix ?? (g.state === 'repair' ? all : 0)), out = sum1(slips.flatMap(s => s.items.filter(i => i.id === g.id && !i.back)));
    return {all, fix, out, here: Math.max(0, all - fix - out)};
  };
  const sum1 = l => l.reduce((n, x) => n + (+x.q || 1), 0);
  // some of the pieces of one line came back: that line becomes two, so each keeps its own day
  const gearBack = (items, k, n, on, cond = 'good') => items.flatMap((i, x) => x !== k || i.back ? [i] : [{...i, ...(+i.q > 1 ? {q: n} : {}), back: on, cond: i.cond || cond}, ...(n < (+i.q || 1) ? [{...i, q: i.q - n}] : [])]);
  // Why a thing cannot be taken on a day: '' when a piece is left. `g` is a line as others may see it, `shoots` the plans of that day with it.
  const gearFull = (g, d, now, shoots) => {
    if (g.off) return 'repair'; const n = g.n || 1, lent = sum1(g.busy.filter(b => b.from <= d && (!b.to || (b.to < now ? now : b.to) >= d)));
    return lent >= n ? 'lent' : shoots && lent + shoots >= n ? 'shoot' : '';
  };
  // a name that has no version in this language yet
  const lacks = (lang, n) => { const v = nameIn(lang, n); return lang === 'en' ? /[\u0980-\u09FF]/.test(v) : !/[\u0980-\u09FF]/.test(v); };
  // the order in which a production is really made, used for the board
  const FLOW = ['Script', 'Direction', 'Camera', 'Light', 'With Assigned', 'Editing', 'Thumbnail/Poster'];

  // The pages and channels on which videos are published. Until the list is first changed it follows the links on the home page
  // ("where to find us"), with LinkedIn added, which has no link there. The key never changes, so old numbers keep their page.
  const SITES = ['Facebook', 'YouTube', 'WhatsApp', 'Telegram', 'FB Channel', 'LinkedIn', 'Instagram', 'TikTok', 'X'];
  const siteOf = u => [[/messenger\.com\/channel/i, 'FB Channel'], [/youtu\.?be/i, 'YouTube'], [/facebook|fb\./i, 'Facebook'], [/linkedin/i, 'LinkedIn'], [/instagram/i, 'Instagram'], [/tiktok/i, 'TikTok'], [/whatsapp|wa\.me/i, 'WhatsApp'], [/telegram|\/t\.me/i, 'Telegram'], [/twitter|\/\/(www\.)?x\.com/i, 'X']].find(x => x[0].test(u))?.[1] || '';
  const pageKey = (n, s) => 'p' + [...same(n) + '|' + s].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7).toString(36);
  const pageList = links => {
    const l = links.map(c => ({n: same(c.name).replace(/ \([^)]*\)$/, ''), s: siteOf(c.url || '')})).filter(p => p.n && p.s);
    if (l.length && !l.some(p => p.s === 'LinkedIn')) l.push({n: 'As-Sunnah Foundation', s: 'LinkedIn'});
    return l.map(p => ({k: pageKey(p.n, p.s), ...p})).filter((p, i, a) => a.findIndex(q => q.k === p.k) === i);
  };
  // One month of numbers: {days: {'05': {v: new videos, p: {page: posts}}}}
  const postSum = m => { const pages = {}, days = Object.entries(m?.days || {}).sort((a, b) => a[0].localeCompare(b[0])).map(([d, x]) => { let n = 0; for (const [k, c] of Object.entries(x.p || {})) { pages[k] = (pages[k] || 0) + c; n += c; } return {d, v: x.v || 0, n}; }); return {v: days.reduce((a, x) => a + x.v, 0), n: days.reduce((a, x) => a + x.n, 0), pages, days}; };

  const HOME = ['month', 'plan', 'people', 'works', 'channels'], JOBS = ['Video Editor', 'Graphic Designer', 'Social Media Executive', 'Cameraman', 'Script Writer', 'Others'];
  const CHECKS = ['Title', 'Thumbnail', 'Description', 'Tags'], LINKS = [{name: 'As-Sunnah Foundation', url: 'https://assunnahfoundation.org'}, {name: 'Shaikh Ahmadullah', url: 'https://ahmadullah.info'}];
  // The only settings a visitor's browser ever receives. Roles, duties, plans and targets stay with the team.
  // The same names stand in firestore.final.rules (openKeys).
  const OPEN = 'title subtitle notice logo siteLogo siteLogoLight look texts dict heroBadge heroHeading heroDesc heroLine1 heroLine2 heroScene addressBn addressEn channelLinks footLinks menuLinks menuHide creditLabel creditName creditRole creditPhoto creditLinkedin portfolioCategories catsNew quietCats platforms jobs sheetColumns sheetExtra sheetOrder sheetHide sheetNames homeShow homeOrder songs nasheed nasheedLink nasheedOff tvOff tvA tvB googleLogin signupOff offDays holidays'.split(' ');
  const openSettings = raw => Object.fromEntries(OPEN.filter(k => raw[k] !== undefined).map(k => [k, raw[k]]));
  const settings = (raw = {}) => { own = new Map(Object.entries(raw.dict || {}).map(([k, v]) => [same(k), v])); return {
    planTargetCount: 50, ...raw,
    platforms: raw.platforms?.length ? raw.platforms.map(platform) : PLATFORMS,
    portfolioCategories: (l => [...new Set([...withNew(l, [...(raw.catsNew ? [] : ADDED), ...(raw.catsNew >= 2 ? [] : CARDS)]), 'অন্যান্য'])])((raw.portfolioCategories?.length ? raw.portfolioCategories : CATEGORIES).map(cleanCat)),
    quietCats: raw.quietCats || QUIET,
    sheetColumns: raw.sheetColumns?.length ? raw.sheetColumns : COLUMNS,
    pubChecks: raw.pubChecks || CHECKS, footLinks: raw.footLinks || LINKS,
    approvers: {first: '', final: '', ...raw.approvers}, homeShow: {month: true, plan: true, people: true, pending: true, works: true, channels: true, credit: true, ...raw.homeShow},
    homeOrder: homeOrder(raw.homeOrder || []), menuHide: raw.menuHide || [], menuLinks: raw.menuLinks || [], jobs: raw.jobs?.length ? raw.jobs : JOBS, heroScene: raw.heroScene || 'studio', roles: roles(raw.roles), texts: raw.texts || {},
    pubPages: raw.pubPages || pageList(raw.channelLinks || []), grants: raw.grants || {}, keeper: raw.keeper || '', offDays: raw.offDays || [5], holidays: raw.holidays || [], days: raw.days || [],
    songs: raw.songs || (raw.nasheed ? [{k: 'nasheed', n: 'Nasheed', link: raw.nasheedLink || ''}] : [])
  }; };
  // a part added later takes its usual place among the ones already put in order
  const homeOrder = l => { const out = [...new Set(l.filter(k => HOME.includes(k)))]; HOME.forEach((k, i) => { if (!out.includes(k)) out.splice(i ? out.indexOf(HOME[i - 1]) + 1 : 0, 0, k); }); return out; };
  // The production sheet: every column, in the order the admin chose. Role columns come from `sheetColumns`, which the old
  // site reads too; `sheetExtra` are columns the admin added.
  const FIXED = {date: ['Starting Date', 'date'], title: ['Content Name', 'title'], cat: ['Category', 'cat'], platform: ['Platform', 'platform'], ready: ['Ready Date', 'date'], publish: ['Publish Date', 'date'], days: ['Working Day', 'days'], coord: ['Co-Ord', 'tick'], final: ['Final', 'tick'], shoot: ['Shooting Date', 'date'], due: ['Due Date', 'date'], archiving: ['Archiving', 'archiving'], rating: ['Rating', 'rating'], status: ['Status', 'status']};
  const colName = v => typeof v === 'string' ? (isBn() || !/[\u0980-\u09FF]/.test(v) ? v : '') : v?.[isBn() ? 'bn' : 'en'] || '';
  function sheetCols(s) {
    const r = s.sheetColumns.map(c => 'r:' + c), x = (s.sheetExtra || []).map(c => 'x:' + c.k);
    const base = ['date', 'title', 'cat', 'platform', ...r.slice(0, 1), 'ready', 'publish', 'days', ...r.slice(1, 2), 'coord', 'final', 'shoot', 'due', ...r.slice(2), ...x, 'archiving', 'rating', 'status'], order = (s.sheetOrder || base).filter(k => base.includes(k));
    for (const k of base) if (!order.includes(k)) { const at = order.indexOf('archiving'); order.splice(at < 0 ? order.length : at, 0, k); }
    const hide = s.sheetHide || ['archiving', 'rating'], names = s.sheetNames || {};
    return order.map(k => { const e = k[0] === 'x' && k[1] === ':' ? s.sheetExtra.find(c => 'x:' + c.k === k) : null, role = k.startsWith('r:') ? k.slice(2) : ''; return {k, role, x: e?.k || '', type: role ? 'people' : e ? e.type : FIXED[k][1], name: colName(names[k]) || (role ? show(role) : e ? show(e.n) : ''), fixed: FIXED[k]?.[0] || '', on: k === 'title' || !hide.includes(k)}; });
  }
  const platform = p => String(p || '').replace(/Facebook:\s*Ahmadullah/gi, 'Ahmadullah (FB)').replace(/YouTube:\s*Ahmadullah/gi, 'Ahmadullah (YT)').replace(/Facebook:\s*As-Sunnah Foundation/gi, 'As-Sunnah Foundation (FB)').replace(/YouTube:\s*As-Sunnah Foundation/gi, 'As-Sunnah Foundation (YT)');
  const cleanTitle = t => String(t || '').replace(/^\[.*?\]\s*/, '').replace(/\s*\(শুটিং:.*?\)\s*$/, '').trim();
  function cleanCat(c) {
    return String(c || '').replace(/\s*—\s*(শুটিং\s*)?সম্পন্ন/g, '').replace(/ভিডিও\s*\(প্রমো\/ডকুমেন্টারি\)/g, 'প্রমো / ওভিসি').replace(/প্রেস রিলিজ\/নিউজ আর্টিকেল/g, 'প্রেস রিলিজ').replace(/গ্রাফিক ডিজাইন\/পোস্টার/g, 'গ্রাফিক ডিজাইন').replace(/\s*\(Shorts\)/gi, '').replace(/\s*\(Lecture\)/gi, '').trim();
  }
  const newSet = new Set(NEW.map(c => same(c).toLowerCase())), isNew = k => newSet.has(k);
  const isQuiet = (c, list = QUIET) => !!c && list.some(q => same(q) === same(c));
  // Same category matching as the old site, so old entries land in the same column of the report.
  function matches(raw, name) {
    const r = same(cleanCat(raw)).toLowerCase(), t = same(cleanCat(name)).toLowerCase(), has = (...x) => x.some(w => r.includes(same(w)));
    if (!t || !r) return false;
    if (r === t) return true;
    if (isNew(r) || isNew(t)) return false; // these are never guessed from a part of a name
    if (t.includes(same('হারিয়ে যাওয়া সুন্নাহ'))) return has('হারিয়ে যাওয়া সুন্নাহ') || r === 'সুন্নাহ';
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
  // "শুটিং" was one kind before; where such an old work belongs now is read from its title. Not sure means studio.
  const shootOf = title => { const t = same(title), out = /আউটডোর|outdoor/i.test(t); return SHOOT[out ? /লেকচার|আলোচনা|lecture/i.test(t) ? 3 : 2 : HALL.test(t) ? 0 : 1]; };
  const HALL = new RegExp(['অডিটোরিয়াম', 'auditorium', 'হালাকা', 'halaqa', 'নাসিহা', 'নসীহা', 'নসিহা', 'জুমা', 'ফজর', 'মসজিদ', 'আলোচনা', 'প্রোগ্রাম', 'ইমাম প্রশিক্ষ', 'নামাজ', 'সালাত', 'রিইউনি'].map(same).join('|'), 'i');
  const isShoot = c => ['শুটিং', 'ভিডিও শুটিং ও ক্যামেরা অপারেশন'].some(x => same(x) === same(c));
  // "Lost Sunnah" is a project: its number is the number of episodes made, and those are the cards of the Production sheet.
  // Work written under that name that is not an episode is counted as what it really is. A clip is the usual one, so
  // that is also the answer when the title does not say. Nothing stored is changed.
  const LOST = same('হারিয়ে যাওয়া সুন্নাহ'), isLost = c => same(cleanCat(c)) === LOST, says = l => new RegExp(l.map(same).join('|'), 'i');
  const CLIP = says(['ক্লিপ', 'clip', 'রিল', 'reel', 'শর্ট', 'short']), CAM = says(['শুটিং', 'শ্যুটিং', 'শুট', 'shoot', 'স্টুডিও', 'studio', 'ক্যামেরা', 'camera', 'রেকর্ড', 'record', 'সেটআপ', 'সেটাপ', 'set ?up', 'সেট প্রস্তুত']), DRAWN = says(['থাম্বনেইল', 'thumb', 'পোস্টার', 'poster', 'ফটোকার্ড', 'photo ?card', 'গ্রাফিক', 'graphic', 'ডিজাইন', 'design']);
  const EPISODE = new RegExp(`(?:${LOST}|lost sunnah)[^\\d]{0,25}?(\\d+)|${same('পর্ব')}[\\s:_–—-]*(\\d+)|(\\d+)\\s*(?:ম|তম|${same('য়')})\\s*${same('পর্ব')}`, 'i');
  const episode = title => { const m = en(same(title)).match(EPISODE); return m ? +(m[1] || m[2] || m[3]) : 0; };
  function lostKind(t, cats) {
    const x = same(t.title), job = [t.category, t.contentType].find(c => c && !isLost(c)) || '', is = re => re.test(x) || re.test(same(job));
    if (CLIP.test(x)) return category('শর্টস', cats);
    if (t.isPipeline) return category(LOST, cats);
    if (is(CAM)) return cats.includes('শুটিং') ? 'শুটিং' : pickOf('শুটিং', x, cats);
    if (is(DRAWN)) return category('গ্রাফিক ডিজাইন', cats);
    return category(episode(x) ? LOST : 'শর্টস', cats);
  }
  const ofLost = title => /lost sunnah/i.test(title) || same(title).includes(LOST);
  const kindOf = (t, cats) => isLost(category(rawCat(t), cats)) ? lostKind(t, cats) : category(rawCat(t), cats);
  // the kinds a person can choose for their own work
  const ownCats = cats => cats.filter(c => !isLost(c));
  const pickOf = (cat, title, cats) => isShoot(cat) && cats.includes(shootOf(title)) ? shootOf(title) : cat;
  function category(raw, cats) {
    const c = cleanCat(raw), k = same(c).toLowerCase(), exact = cats.find(x => same(cleanCat(x)).toLowerCase() === k);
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
    const rows = [], sheet = new Map(), made = new Map();
    for (const t of tasks) if (t.isPipeline) {
      const p = phase(t), state = p === 'published' ? 'done' : openState(t), title = cleanTitle(t.title), base = kindOf(t, cats), date = p === 'published' ? t.publishDate || t.readyDate || t.date || '' : p === 'ready' ? t.readyDate || t.date || '' : t.date || '';
      const team = stages(t, users); if (isLost(base) && episode(title)) made.set(episode(title), team.flatMap(s => s.uids));
      // When this person worked on it: the own stage begins when the one before it was finished. Without dates of stages it is the whole
      // production, from its beginning until it was ready. A running one belongs to those whose turn it is.
      const ends = team.map(s => String(t.stageDone?.[s.k]?.at || '').slice(0, 10)), dated = ends.some(Boolean), turn = ends.findIndex(e => !e);
      team.forEach((s, i) => { for (const uid of s.uids) {
        const end = ends[i] || t.readyDate || t.publishDate || '', from = state === 'wait' || (dated && p === 'running' && !ends[i] && i !== turn) ? '' : ends.slice(0, i).filter(Boolean).sort().at(-1) || t.date || '', start = end && from > end ? '' : from;
        const c = category(roleCat(t, s.col), cats);
        rows.push({id: t.id, k: s.k, uid, title, cat: isLost(c) ? base : c, base, qty: qty(t), date, month: month(t), done: p === 'published', state, stage: s.n, col: s.col, due: t.dueDate || '', ...(start ? {start, end} : {}), t});
        const n = norm(title); if (n) (sheet.get(uid + n) || sheet.set(uid + n, []).get(uid + n)).push(t);
      } });
    }
    for (const t of tasks) if (!t.isPipeline) {
      // the same work written twice, on the sheet and by the person: the sheet counts
      if (!t.notDup && sheet.get(t.uid + norm(t.title))?.some(p => near(p, t.date))) continue;
      // An episode is one work for the team, whoever writes it: the card on the sheet, or the month's first entry when there is no card.
      const cat = kindOf(t, cats), n = isLost(cat) && isDone(t) ? episode(t.title) : 0, card = made.get(n), at = n + '|' + month(t), had = card || made.get(at); if (n && card?.includes(t.uid) && !t.notDup) continue;
      if (n && !had) made.set(at, [t.uid]);
      const done = isDone(t), start = t.start || (done || t.status === 'Pending' ? '' : t.date || ''); rows.push({id: t.id, uid: t.uid, title: cleanTitle(t.title), cat, ...(n && had ? {part: true} : {}), qty: qty(t), date: t.date || '', month: month(t), done, state: done ? 'done' : t.status === 'Pending' ? 'wait' : 'run', ...(start ? {start, end: done ? t.date || '' : '', ...(done && !t.loose ? {sure: true} : {})} : {}), t});
    }
    return rows;
  }
  // The days on which a work was going on, as [first, last] pairs. A forgotten work must not fill a calendar for weeks: it counts for seven
  // days from its beginning, and for seven more each time the person says it is still going on (`still`: those dates). `sure`: both ends were given by hand.
  function spans(r, still = [], on = iso(new Date())) {
    if (!isDate(r.start) || r.state === 'wait') return [];
    const last = isDate(r.end) && r.end < on ? r.end : on, out = [[r.start, r.sure ? last : addDays(r.start, 6)]];
    if (!r.sure) for (const c of [...still].sort()) { const x = out.at(-1); if (c < x[0]) continue; if (c <= addDays(x[1], 7)) x[1] = addDays(c, 6); else out.push([c, addDays(c, 6)]); }
    return out.filter(x => x[0] <= last).map(([a, z]) => [a, z > last ? last : z]);
  }
  // running, but not heard of for more than seven days
  const silent = (r, still, on) => r.state === 'run' && isDate(r.start) && !r.end && !!spans(r, still, on).length && spans(r, still, on).at(-1)[1] < on;
  // {day: [works]} of one person in a month: what was going on without being finished that day
  function goingOn(rows, uid, ym, still = {}, on) {
    const out = {}; for (const r of rows) if (r.uid === uid && r.start) for (const [a, z] of spans(r, still[r.id], on)) for (let d = a < ym ? ym + '-01' : a; d <= z && d.slice(0, 7) === ym; d = addDays(d, 1)) if (!(r.done && r.date === d) && !out[d]?.some(x => x.id === r.id)) (out[d] ||= []).push(r);
    return out;
  }
  const near = (p, d) => !isDate(d) || !isDate(p.date) || (d >= addDays(p.date, -31) && d <= addDays(p.publishDate || p.readyDate || d, 14));
  // what is compared of a production: its name in several forms, and the first and last day on which small works belong to it
  const numsIn = x => (en(x).match(/\d+/g) || []).join();
  const about = t => { const x = cleanTitle(t.title), end = t.publishDate || t.readyDate; return {n: norm(x), nums: numsIn(x), w: words(x), ...(isDate(t.date) ? {a: addDays(t.date, -31), z: end ? addDays(end, 14) : ''} : {})}; };
  // Is this title already on the sheet with this person's name? 'same' when the names match, 'like' when they are close.
  function onSheet(title, uid, tasks, users, date, known) { // `known`: the tasks are this person's own, already looked at
    const n = norm(title), w = words(title), nums = numsIn(title), day = isDate(date); let like = null, best = .59; if (!n) return null;
    for (const t of tasks) {
      if (!t.isPipeline) continue; const x = known ? known.get(t) : about(t); if (day && x.a && (date < x.a || (x.z && date > x.z))) continue;
      if (!known && !stages(t, users).some(s => s.uids.includes(uid))) continue; if (x.n === n) return {how: 'same', t};
      if (x.nums && nums && x.nums !== nums) continue;
      const v = x.w, k = w.filter(y => v.includes(y)).length / Math.max(1, Math.min(w.length, v.length)); if (v.length && w.length > 1 && k > best) { best = k; like = {how: 'like', t}; }
    }
    return like;
  }
  // Works that seem to stand twice: a person's own entry that is on the sheet in their name too, or that they wrote twice on one day
  // (`how` is then 'twice' and `t` the first one). A member's own word that it is different (notDup) does not take it from this list;
  // only the super admin's does (dupOk). Newest first.
  function doubled(tasks, users) {
    const sheet = new Map(), firsts = new Map(), out = [], known = new Map();
    for (const t of tasks) if (t.isPipeline) known.set(t, about(t)); for (const t of known.keys()) for (const u of new Set(stages(t, users).flatMap(s => s.uids))) (sheet.get(u) || sheet.set(u, []).get(u)).push(t);
    for (const t of tasks.filter(t => !t.isPipeline).sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''))) {
      const k = [t.uid, t.date, norm(t.title)].join('|'), had = norm(t.title) && firsts.get(k); if (!had) firsts.set(k, t); if (t.dupOk) continue;
      const hit = onSheet(t.title, t.uid, sheet.get(t.uid) || [], users, t.date, known) || (had && {how: 'twice', t: had}); if (hit) out.push({t, hit});
    }
    return out.sort((a, b) => (b.t.date || '').localeCompare(a.t.date || ''));
  }
  const sum = rows => rows.reduce((n, r) => n + r.qty, 0);
  // {total, cats: {category: n}, days: {day: n}, members: {uid: {total, cats, days}}} for one month.
  // Everyone on a production gets it on their own count; the team's total has it once, under the production's own category.
  function stats(rows, ym) {
    const out = {total: 0, cats: {}, days: {}, members: {}}, seen = new Set(), add = (o, k, n) => o[k] = (o[k] || 0) + n;
    for (const r of rows) if (r.done && r.month === ym) {
      const m = out.members[r.uid] ||= {total: 0, cats: {}, days: {}}, d = r.date?.startsWith(ym) ? +r.date.slice(8) : 1;
      m.total += r.qty; add(m.cats, r.cat, r.qty); add(m.days, d, r.qty);
      if (r.part || seen.has(r.id)) continue; seen.add(r.id);
      out.total += r.qty; add(out.cats, r.base || r.cat, r.qty); add(out.days, d, r.qty);
    }
    return out;
  }
  // Every finished work of a month, one line each with everybody on it. Counted like the team's total, so a list of one kind adds up to its number.
  function works(rows, ym, cat = '') {
    const m = new Map();
    for (const r of rows) if (r.done && r.month === ym && !r.part) {
      const x = m.get(r.id); if (x) { if (!x.uids.includes(r.uid)) x.uids.push(r.uid); continue; }
      m.set(r.id, {id: r.id, title: r.title, cat: r.base || r.cat, qty: r.qty, date: r.date, uids: [r.uid], pipe: !!r.stage, link: r.t?.isPipeline ? link(r.t.publishLink) || r.link || '' : open1(r.t?.link) || r.link || ''});
    }
    return [...m.values()].filter(x => !cat || x.cat === cat).sort((a, b) => (b.date || '').localeCompare(a.date || '') || a.title.localeCompare(b.title));
  }
  // Where an unfinished production stands, in the words used on every page: ready, running, or waiting (pending or not started).
  const openState = t => phase(t) === 'ready' ? 'ready' : status(t) === 'running' ? 'run' : 'wait';
  // The stage a running production is at now: the first one not marked done.
  const nowAt = (t, users) => status(t) === 'running' && stages(t, users).find(s => !s.done)?.col || '';
  // Everything the team has not finished yet, each work once however many people are on it, newest first. A production with
  // nobody on it has no row of its own, so it comes from the sheet. The copy visitors read
  // does not say which stages are done; it brings `at` with it instead (`copy`).
  function openWorks(rows, prods, cats, users, copy) {
    const m = new Map(), sheet = new Map(prods.filter(t => phase(t) !== 'published').map(t => [t.id, t]));
    const add = (id, x) => { const t = sheet.get(id), at = t ? copy ? t.at || '' : nowAt(t, users) : ''; m.set(id, {id, uids: [], pipe: !!t, soon: !!t && status(t) === 'upcoming', at, on: [], out: t ? [...new Set(stages(t, users).flatMap(s => s.out))] : [], ...x}); return m.get(id); };
    for (const r of rows) if (!r.done) {
      const x = m.get(r.id) || add(r.id, {title: r.title, cat: r.base || r.cat, qty: r.qty, date: r.date, state: r.state, ...(r.stage ? {pipe: true} : {})});
      if (!x.uids.includes(r.uid)) x.uids.push(r.uid); if (x.at && r.col === x.at && !x.on.includes(r.uid)) x.on.push(r.uid);
    }
    for (const t of sheet.values()) if (!m.has(t.id)) add(t.id, {title: cleanTitle(t.title), cat: kindOf(t, cats), qty: qty(t), date: phase(t) === 'ready' ? t.readyDate || t.date || '' : t.date || '', state: openState(t)});
    return [...m.values()].sort((a, b) => (b.date || '').localeCompare(a.date || '') || a.title.localeCompare(b.title));
  }
  // What came out of one long video. A work says so itself in `from` (the id of the long one, chosen by hand and never
  // asked for); a clip or card that names an episode of Lost Sunnah belongs to it without being told.
  const LONG = ['লেকচার', 'বড় ভিডিও', 'লং ভিডিও ও লেকচার এডিটিং', 'জুমার প্রশ্নোত্তর', 'সেমিনার', 'হালাকা', LOST].map(same), CUT = ['শর্টস', 'বড় ভিডিও থেকে ক্লিপস বের করা', 'বড় আলোচনা থেকে ক্লিপস বের করা', 'গ্রাফিক ডিজাইন', 'হারিয়ে যাওয়া সুন্নাহ নিয়ে ফটোকার্ড', 'পুরাতন ভিডিও থেকে ইস্যুভিত্তিক কন্টেন্ট'].map(same);
  const isLong = c => LONG.includes(same(cleanCat(c))), isCut = c => CUT.includes(same(cleanCat(c))), isClip = c => isCut(c) && !same(c).includes('গ্রাফিক') && !same(c).includes(same('ফটোকার্ড'));
  // [{id, ids, title, cat, date, uids, pipe, skip, parts: [works], clips}], newest first. The same title written by two people is one video.
  function made(rows) {
    const all = new Map(), byTitle = new Map(), byId = new Map(), byEp = new Map(), out = [];
    for (const r of rows) { const x = all.get(r.id); if (x) { if (!x.uids.includes(r.uid)) x.uids.push(r.uid); continue; } all.set(r.id, {id: r.id, title: r.title, cat: r.base || r.cat, qty: r.qty, date: r.date || '', uids: [r.uid], pipe: !!r.stage, from: r.t?.from || r.from || '', skip: !!r.t?.noClips}); }
    for (const w of all.values()) if (isLong(w.cat) && w.qty === 1 && w.title && !CLIP.test(same(w.title))) {
      const n = norm(w.title), ep = isLost(w.cat) ? episode(w.title) : 0; let s = byTitle.get(n) || (ep && byEp.get(ep));
      if (s) { s.ids.push(w.id); s.skip ||= w.skip; w.uids.forEach(u => s.uids.includes(u) || s.uids.push(u)); if (w.date < s.date) s.date = w.date; if (w.pipe && !s.pipe) Object.assign(s, {id: w.id, title: w.title, pipe: true}); }
      else out.push(s = {...w, uids: [...w.uids], ids: [w.id], parts: [], clips: 0});
      byTitle.set(n, s); byId.set(w.id, s); if (ep) byEp.set(ep, s);
    }
    for (const w of all.values()) { const s = byId.get(w.from) || (!w.from && isCut(w.cat) && ofLost(w.title) && byEp.get(episode(w.title))); if (s && !s.ids.includes(w.id)) { s.parts.push(w); if (isClip(w.cat)) s.clips += w.qty; } }
    out.forEach(s => s.parts.sort((a, b) => a.date.localeCompare(b.date)));
    return out.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
  }
  // the long videos a title may have come from: the most alike first, then the newest
  const alike = (title, list) => { const w = words(title), k = s => { const v = words(s.title); return w.filter(x => v.includes(x)).length; }; return list.map(s => [k(s), s]).sort((a, b) => b[0] - a[0] || b[1].date.localeCompare(a[1].date)).map(x => x[1]); };
  // a link everybody may open, and not a private folder or document
  const open1 = u => { const l = link(u), h = l && l.match(/^https?:\/\/([^/:?#]+)/i)?.[1].toLowerCase(); return h && /(^|\.)(youtube\.com|youtu\.be|facebook\.com|fb\.watch|instagram\.com|linkedin\.com|x\.com|twitter\.com)$/.test(h) ? l : ''; };
  // "জুমার বয়ান কাট x3" or "ফটোকার্ড ৫টি", one per line.
  // A word at either end sets the day or says it is still going on: "গতকাল পোস্টার ২টি", "রিলস এডিট চলছে".
  const parseLines = text => String(text).split('\n').map(l => l.trim()).filter(Boolean).map(l => {
    const x = {}, cut = (re, f) => { const s = l.replace(re, ' ').trim(); if (s && s !== l) { l = s; f(); } };
    cut(/^(গতকাল|গতকালের)\s+|\s+গতকাল$/, () => x.ago = 1); cut(/^(আজ|আজকে)\s+|\s+(আজ|আজকে)$/, () => x.ago = 0); cut(/\s+(চলছে|চলমান)$/, () => x.open = true);
    const m = en(l).match(/^(.*?\S)(?:(?:\s+x|\s*[×*])\s*(\d{1,3})|\s*[,\s]\s*(\d{1,3})\s*(?:টি|টা))$/i);
    return m ? {title: l.slice(0, m[1].length).replace(/[,،]\s*$/, ''), qty: Math.max(1, +(m[2] || m[3])), ...x} : {title: l, qty: 1, ...x};
  });
  // "পর্ব ৮" becomes "পর্ব ৯"; anything that is not a numbered series gives ''.
  const nextTitle = t => { const m = String(t || '').match(/^(.*(?:পর্ব|part|ep|episode|[-–#])\s*[-:]?\s*)([০-৯]+|\d+)$/i); if (!m) return ''; const n = String(+en(m[2]) + 1).padStart(m[2].length, '0'); return m[1] + (/\d/.test(m[2]) ? n : bn(n)); };
  const words = s => en(cleanTitle(s)).toLowerCase().split(/[\s,:;|()\-–/]+/).filter(w => w.length > 1 && !/^\d+$/.test(w));
  // Which category a new title most likely belongs to: the same or a similar earlier title first, then words in the
  // title itself, then what this person does most. Returns {cat, row}; row is the earlier work it was learned from.
  const LOSTCARD = 'হারিয়ে যাওয়া সুন্নাহ নিয়ে ফটোকার্ড', CARD_RE = says(['ফটো ?কার্ড', 'photo ?card']), THUMB_RE = says(['থাম্বনেইল', 'থাম্বনেল', 'thumbnail']), SHOOT_RE = says(['শ্যুট', 'শুট', 'shoot']);
  function guess(title, rows, cats) {
    const w = words(title), n = {}; let best, score = 0;
    if (ofLost(title) && CLIP.test(same(title)) && cats.includes('শর্টস')) return {cat: 'শর্টস', row: rows.find(r => r.cat === 'শর্টস')};
    rows.forEach(r => n[r.cat] = (n[r.cat] || 0) + 1);
    const clip = CLIP.test(same(title)); // a clip is never another lecture, however alike the names
    if (w.length) for (const r of rows) { if (clip && isLong(r.cat)) continue; const v = words(r.title), hit = w.filter(x => v.includes(x)).length, k = hit / Math.max(w.length, v.length) + (r.title === title ? 1 : 0); if (hit && k > score) { score = k; best = r; } }
    // these two were graphic design before, so earlier titles would lead the wrong way
    const card = THUMB_RE.test(same(title)) ? THUMB : CARD_RE.test(same(title)) ? (ofLost(title) && cats.includes(LOSTCARD) ? LOSTCARD : CARD) : ''; if (cats.includes(card)) return {cat: card, row: best || rows.find(r => r.cat === card)};
    if (best && score >= .5 && cats.includes(best.cat)) return {cat: best.cat, row: best};
    // the last word names the thing itself in Bangla ("জুমার পোস্টার" is a poster), so it is tried first
    const named = x => cats.find(c => c !== 'অন্যান্য' && (en(x).toLowerCase().includes(cleanCat(c).toLowerCase()) || matches(x, c)));
    const byWord = w.length && (named(w.at(-1)) || named(title) || (SHOOT_RE.test(same(title)) && cats.includes('শুটিং') && 'শুটিং'));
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
  const PERMS = [['prod', 'Add and edit the production sheet, assign people'], ['approve', 'Approve finished work'], ['publish', 'Mark work as published'], ['export', 'Download the sheet and everybody’s reports'], ['plan', 'Write the monthly plan and mark what is done'], ['ideas', 'Read the idea box'], ['notes', 'Write private notes to a member and see that person’s month'], ['report', 'Fill in the monthly report for the Google Sheet'], ['gear', 'See the lending slips of the equipment'], ['others', 'Correct other people’s work and profiles'], ['lists', 'Change sheet columns, categories and platforms'], ['site', 'Change the website’s words and pictures'], ['data', 'Trash, change history and backup']];
  const ROLES = {
    member: {name: 'Member', note: '', can: []},
    producer: {name: 'Production Manager', note: '', can: ['prod', 'publish', 'export']},
    content: {name: 'Content Manager', note: '', can: ['prod', 'publish', 'export', 'site']},
    director: {name: 'Media Director', note: '', can: PERMS.map(p => p[0]).filter(p => p !== 'gear')}
  };
  // Duties added after the Media Director's role was first saved. They count until that role is saved again (v: 2).
  const LATER = ['plan', 'notes', 'report'];
  const roles = raw => { const out = {}; for (const k of new Set([...Object.keys(ROLES), ...Object.keys(raw || {})])) { const r = {...ROLES[k], ...raw?.[k]}, more = k === 'director' && raw?.[k]?.can && !(raw[k].v >= 2) ? LATER : []; if (!r.off) out[k] = {name: r.name || k, note: r.note || '', can: k === 'member' ? raw?.member?.can || [] : [...new Set([...(r.can || []), ...more])], own: !ROLES[k]}; } return out; };

  // ---- every sentence an admin can change. [key, where it is, first value]. A key without a dot is also used by the old site.
  const TEXT = [
    ['Name', [['title', 'Site name', 'ASF Dawah Media'], ['subtitle', 'Organisation', 'As-Sunnah Foundation']]],
    ['Top menu', [['menu.home', 'Home', 'Home'], ['menu.production', 'Production', 'Production'], ['menu.monthly', 'Monthly', 'Monthly'], ['menu.team', 'Team', 'Team'], ['menu.works', 'Published Work', 'Published Work'], ['menu.login', 'Login button', 'Team login']]],
    ['Home page', [['notice', 'Announcement at the top (empty hides it)', ''], ['heroLine1', 'Big heading, first line', 'As-Sunnah Foundation'], ['heroLine2', 'Big heading, second line', 'Dawah Media'], ['heroDesc', 'Introduction', 'Lectures, short dramas, documentaries and designs that carry a good word to people.'], ['hero.btn', 'First button', 'See published work'], ['month.h', 'Heading of the month’s work', 'works finished by the team'], ['people.h', 'Heading of the member list', 'Who is doing what'], ['people.p', 'Line under the member list', 'Tap a name to open that person’s page.'], ['works.h', 'Heading of selected work', 'Published Work'], ['works.all', 'Button of selected work', 'See all work'], ['plan.h', 'Heading of the monthly plan', 'Plan of the month'], ['chan.h', 'Heading of social media', 'Follow Us']]],
    ['Team page', [['team.h', 'Heading', 'Our Team'], ['team.p', 'Description', 'Everyone has a page. Tap a name to see the work.']]],
    ['Footer', [['addressBn', 'Address', ''], ['foot.links', 'Heading of the links', 'Foundation'], ['foot.copy', 'Copyright', '© As-Sunnah Foundation'], ['foot.credit', 'Contributor heading', 'Website made by'], ['creditName', 'Contributor name', ''], ['creditRole', 'Contributor position', '']]],
    ['Login', [['login.h', 'Login heading', 'Welcome'], ['login.p', 'Login description', 'Use the same email and password as before.'], ['signup.h', 'New account heading', 'New account'], ['signup.p', 'New account description', 'Send your details. You can enter once the super admin approves.'], ['pending.p', 'While waiting for approval', 'Your request is with the super admin. This page opens by itself once you are approved.']]],
    ['Inside pages', [['nav.work', 'Menu: My Work', 'My Work'], ['work.hi', 'Greeting', 'Assalamu Alaikum'], ['work.ask', 'Hint in the work box', 'Write your work here']]]
  ];
  const TEXTS = Object.fromEntries(TEXT.flatMap(g => g[1].map(([k, , v]) => [k, v])));
  // Each sentence has an English and a Bangla version. What the old site saved is used for both unless it is in Bangla only.
  const hasBn = v => /[\u0980-\u09FF]/.test(v || '');
  const text = (s, k, lang = LANG.now) => {
    const old = k.includes('.') ? s.texts?.[k] : s[k], own = s.texts?.['en:' + k], first = TEXTS[k] ?? '';
    if (lang === 'en') return own ?? (k === 'addressBn' && s.addressEn ? s.addressEn : old && !hasBn(old) ? old : first || (old && nameIn('en', old)) || '');
    return old != null && old !== first ? (hasBn(old) ? old : nameIn('bn', old)) : first && LANG.bn ? LANG.bn(first) : first;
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
  // ---- the monthly plan. One month is {items: {key: {t, n, d, done, uid, due, o, ...}}}; n is how many, d how many are done.
  const planDone = x => x.n > 1 ? (x.d || 0) >= x.n : !!x.done;
  const planList = p => Object.entries(p?.items || {}).map(([k, x]) => ({k, ...x})).sort((a, b) => a.o - b.o || a.k.localeCompare(b.k));
  const planSum = p => { const l = planList(p), done = l.filter(planDone).length; return {n: l.length, done, left: l.filter(x => !planDone(x)), pct: l.length ? Math.round(l.reduce((a, x) => a + (planDone(x) ? 1 : x.n > 1 ? (x.d || 0) / x.n : 0), 0) / l.length * 100) : 0}; };
  // The old site kept a plan as plain lines: "3. ডকুমেন্টারি ২টি". The number in front goes; "২টি" becomes the amount.
  function planLines(text) {
    let head = ''; const out = [];
    for (const l of String(text || '').split('\n')) {
      const t = l.replace(/^\s*(?:[০-৯\d]+\s*[.)।]|[-•*])\s*/, '').replace(/[।\s]+$/, '').trim(); if (!t) continue;
      if (/:$/.test(t)) { head = t.replace(/\s*(পরিকল্পনা)?\s*:$/, ''); continue; }
      const m = [...en(t).matchAll(/(\d{1,4})\s*(?:টি|টা)(?![\u0980-\u09FF])/g)].at(-1); out.push({t: head ? `${head}: ${t}` : t, n: m ? Math.max(1, +m[1]) : 1});
    }
    return out;
  }
  const planItems = (list, from = 0) => Object.fromEntries(list.map((x, i) => ['p' + String(from + i + 1).padStart(3, '0') + key(x.t), {t: x.t, n: x.n || 1, d: 0, done: false, uid: x.uid || '', due: x.due || '', o: from + i + 1}]));

  // ---- the monthly report of the foundation: the rows of its sheet in their order, and which kinds of ours go in each.
  const KPIS = [['হারিয়ে যাওয়া সুন্নাহ', 'হারিয়ে যাওয়া সুন্নাহ'], ['নাটিকা', 'নাটিকা', 'Short Film', 'Drama'], ['নাটিকা স্ক্রিপ্ট', 'নাটিকা স্ক্রিপ্ট', 'স্ক্রিপ্ট রাইটিং ও গবেষণা'], ['ডকুমেন্টারি', 'ডকুমেন্টারি', 'Documentary', 'L. Documentary Editing'], ['OVC', 'প্রমো / ওভিসি', 'OVC', 'টিভিসি'], ['সেমিনার / হালাকা', 'সেমিনার', 'হালাকা'], ['গ্রাফিক / পোস্টার', 'গ্রাফিক ডিজাইন', CARD, THUMB], ['প্রেস রিলিজ', 'প্রেস রিলিজ'], ['অডিটোরিয়াম ও হালাকা শ্যুটিং', SHOOT[0]], ['স্টুডিও ও অন্যান্য শ্যুটিং', SHOOT[1]],
    ['ইস্যুভিত্তিক পুরাতন কন্টেন্ট', 'পুরাতন ভিডিও থেকে ইস্যুভিত্তিক কন্টেন্ট', 'পুরাতন কন্টেন্ট থেকে ইস্যু কন্টেন্ট বের করা', 'Content from old videos', 'কন্টেন্ট বের করা'], ['কপিরাইট', 'কপিরাইট ইস্যু সমাধান', 'কপিরাইট ও রাইটস ম্যানেজার সমাধান'], ['জুমার প্রশ্নোত্তর', 'জুমার প্রশ্নোত্তর'], ['শায়খের আউটডোর শুট', SHOOT[2]], ['শায়খের আউটডোর লেকচার', SHOOT[3]], ['শর্টস / রিলস', 'শর্টস', 'Shorts', 'বড় ভিডিও থেকে ক্লিপস বের করা', 'বড় আলোচনা থেকে ক্লিপস বের করা'], ['Standard Video', 'বড় ভিডিও', 'Ai Video', 'লেকচার', 'Lecture', 'লং ভিডিও ও লেকচার এডিটিং', 'G. Large Video Editing'], ['হারিয়ে যাওয়া সুন্নাহ নিয়ে ফটোকার্ড', 'হারিয়ে যাওয়া সুন্নাহ নিয়ে ফটোকার্ড'], ['মিটিং', 'মিটিং'], ['শরয়ী সম্পাদনা', 'শরয়ী সম্পাদনা'], ['ইমাম প্রশিক্ষণ', 'ইমাম প্রশিক্ষণ'], ['হামিং', 'হামিং', 'Ai Song'],
    ['রিচ / ভিউ (মিলিয়ন)'], ['Followers + Subscribes'], ['মোট কন্টেন্ট']].map(([name, ...cats]) => ({name, cats}));
  const kpiRow = new Map(KPIS.flatMap((k, i) => k.cats.map(c => [same(c).toLowerCase(), i])));
  const kpiOf = (cat, title) => kpiRow.get(same(isShoot(cat) ? shootOf(title) : cat).toLowerCase()) ?? -1;
  // {rows: [number for each of the 25 rows, '' where the team types it], from: {row: {kind: number}}, rest: {kind: number} without a row}
  function report(rows, ym) {
    const out = {rows: KPIS.map(k => k.cats.length ? 0 : ''), from: {}, rest: {}}, add = (o, w) => { o[w.cat] = (o[w.cat] || 0) + w.qty; };
    for (const w of works(rows, ym)) { const i = kpiOf(w.cat, w.title); if (i < 0) { add(out.rest, w); continue; } out.rows[i] += w.qty; add(out.from[i] ||= {}, w); }
    out.rows[KPIS.length - 1] = stats(rows, ym).total;
    return out;
  }

  // ---- today and tomorrow. The super admin and these roles see everybody's part and give work; all others see only their own.
  // Keep the same list in `overseer` of firestore.final.rules.
  const DAY_ALL = ['director'];
  // A given work is {uid, title, ref, day, time, note, done}; `ref` is the work on the site it stands for.
  const dayRow = (x, rows) => x.ref ? rows.find(r => r.id === x.ref && r.uid === x.uid) : null;
  // the day it was finished: ticked here, or finished on the site itself
  const dayEnd = (x, rows, on) => { const r = dayRow(x, rows); return x.done || (r && (r.done || r.state === 'ready') ? r.date || on : ''); };
  // One person's part. Today: `now` is what was given for today (or finished today), `run` the works of the site whose own date is
  // today. Tomorrow and later: `next` is what was given, `soon` the works with a date on the next day. In both `why` is Shooting, Due
  // or Starts. `old` is all that is unfinished from before today, newest first, each with `from`, the day it is waiting since; a given
  // one has `day`, a work of the site has not. `open` is all that can be picked. A production that begins later waits for its eve.
  function dayOf(list, rows, uid, on) {
    const by = (a, b) => !!a.end - !!b.end || a.day.localeCompare(b.day) || (a.time || '99').localeCompare(b.time || '99') || (a.at || '').localeCompare(b.at || '');
    const all = list.filter(x => x.uid === uid).map(x => { const r = dayRow(x, rows); return {...x, r, title: r?.title || x.title, end: dayEnd(x, rows, on)}; }).sort(by), now = all.filter(x => x.end ? x.day <= on && x.end === on : x.day === on);
    const open = [...new Map(rows.filter(r => r.uid === uid && (r.state === 'run' || r.state === 'wait')).map(r => [r.id, r])).values()].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const next = all.filter(x => x.day > on && (!x.end || x.end === on)), eve = addDays(on, 1), has = (l, r) => l.some(x => x.ref === r.id), begun = r => !isDate(r.date) || r.date <= on;
    const why = (r, d) => r.t?.shootingDate === d && (!r.t.plan?.who || r.t.plan.who.includes(uid)) ? 'Shooting' : r.due === d ? 'Due' : r.date === d && (d === on || r.state === 'wait') ? 'Starts' : '';
    const run = open.filter(r => why(r, on) && !has(now, r)).map(r => ({...r, why: why(r, on)})), first = (a, b) => isDate(a) && a < b ? a : b;
    const left = all.filter(x => x.day < on && !x.end && !(x.ref && (has(now, {id: x.ref}) || run.some(r => r.id === x.ref)))).map(x => ({...x, from: first(x.r?.date, x.day)}));
    const rest = open.filter(r => begun(r) && !has(now, r) && !has(left, r) && !run.some(x => x.id === r.id) && !(r.state === 'wait' && has(next, r))).map(r => ({...r, from: isDate(r.date) ? r.date : ''}));
    return {now, next, run, old: [...left, ...rest].sort((a, b) => b.from.localeCompare(a.from)), soon: open.filter(r => why(r, eve) && !next.some(x => x.ref === r.id && x.day === eve)).map(r => ({...r, why: why(r, eve)})), open};
  }
  const dayLate = (x, on, clock) => !x.end && !x.done && (x.day < on || (x.day === on && !!x.time && x.time < clock));
  // "15:30" is "3:30 PM", or "বিকাল ৩:৩০"
  const clock = t => { const m = /^(\d\d):(\d\d)$/.exec(t || ''); if (!m) return ''; const h = +m[1], n = h % 12 || 12, x = m[2] === '00' ? '' : ':' + m[2]; return isBn() ? `${h < 4 || h > 19 ? 'রাত' : h < 6 ? 'ভোর' : h < 12 ? 'সকাল' : h < 15 ? 'দুপুর' : h < 18 ? 'বিকাল' : 'সন্ধ্যা'} ${bn(n + x)}${x ? '' : 'টা'}` : `${n}${x} ${h < 12 ? 'AM' : 'PM'}`; };

  // ---- days to get ready for. The Islamic ones follow the calendar of Bangladesh, usually one day after Umm al-Qura, and may move with the moon.
  const HIJRI = {'9-1': 'First day of Ramadan', '10-1': 'Eid-ul-Fitr', '12-1': 'First ten days of Dhul Hijjah', '12-9': 'Day of Arafah', '12-10': 'Eid-ul-Adha', '1-10': 'Day of Ashura'}, SOLAR = {'12-31': '31st Night', '02-21': 'Language Day', '03-26': 'Independence Day', '12-16': 'Victory Day'};
  function special(on, list = [], span = 100) {
    const out = [], till = addDays(on, span), f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {month: 'numeric', day: 'numeric', timeZone: 'UTC'});
    for (let d = on; d <= till; d = addDays(d, 1)) {
      const y = addDays(d, -1), p = Object.fromEntries(f.formatToParts(new Date(y + 'T12:00:00Z')).map(x => [x.type, x.value])), h = HIJRI[`${p.month}-${p.day}`], s = SOLAR[d.slice(5)];
      if (h) out.push({date: d, n: h, moon: true}); if (s) out.push({date: d, n: s});
      for (const x of list) if (x.date === d || (x.yearly && x.date?.slice(5) === d.slice(5))) out.push({date: d, n: x.n, own: true});
    }
    return out;
  }

  // ---- how a given work went against its due date. `waited` is days spent waiting for somebody else; they are not counted.
  function pace(t, on, waited = 0) {
    if (!isDate(t.dueDate) || !isDate(t.date)) return null;
    const end = t.readyDate || t.publishDate || on, given = Math.max(1, daysBetween(t.date, t.dueDate) + 1), took = Math.max(1, daysBetween(t.date, end) + 1), late = Math.max(0, daysBetween(t.dueDate, end) - waited);
    return {given, took, late, done: phase(t) !== 'running', end};
  }
  // Is this a day on which no work is expected? {k: 'all'} for everybody (the weekly closing or a holiday, n is its name), {k: 'own'} for this
  // person's own leave: one day, or a day of every week from one date to another. Nothing back means a working day.
  function dayOff(d, s, own) {
    const h = s.holidays.find(h => d >= h.from && d <= h.to), w = at(d).getDay(); if (h) return {k: 'all', n: h.n}; if (s.offDays.includes(w)) return {k: 'all', n: ''};
    return own?.days?.[d] ? {k: 'own'} : own?.weekly?.some(x => x.d === w && d >= x.from && (!x.to || d <= x.to)) ? {k: 'own', week: true} : null;
  }
  const weekNow = own => (own?.weekly || []).filter(x => !x.to).map(x => x.d);
  // The own weekly day changed today. The first one counts for the past too; a later change leaves the past as it was. What was pressed today by mistake is simply undone.
  function weekSet(list = [], d, on) {
    const end = addDays(on, -1), i = list.findIndex(x => x.d === d && !x.to), j = list.findIndex(x => x.d === d && x.to === end), put = (n, up) => list.map((x, m) => m === n ? {...x, ...up} : x);
    if (i >= 0) return list[i].set === on ? list.filter((_, m) => m !== i) : put(i, {to: end});
    return j >= 0 ? put(j, {to: ''}) : [...list, {d, from: list.some(x => x.to) ? on : '', to: '', set: on}];
  }
  // One person's month for the private box: finished in time, late, sent back, own days off, and working days on which nothing was added.
  // `free` tells what kind of free day a date is, as dayOff does.
  function mine(rows, recs, uid, ym, on, free = () => null, since = '', still = {}) {
    const busy = goingOn(rows, uid, ym, still, on);
    const seen = new Map(), days = new Set(), out = {inTime: 0, late: [], backs: recs.filter(r => r.uid === uid && r.kind === 'back' && iso(new Date(r.at)).slice(0, 7) === ym), empty: [], leave: []};
    for (const r of rows) if (r.uid === uid) { if (!r.k && isDate(r.date)) days.add(r.date); if (r.done && isDate(r.date)) days.add(r.date); if (r.k) seen.set(r.id, r.t); }
    for (const [id, t] of seen) {
      const w = recs.filter(r => r.uid === uid && r.kind === 'why' && r.ref === id).reduce((n, r) => Math.max(n, +r.days || 0), 0), p = pace(t, on, w); if (!p || (p.done ? p.end.slice(0, 7) !== ym : !p.late || on.slice(0, 7) !== ym)) continue;
      if (p.late) out.late.push({id, t, ...p, waited: w}); else out.inTime++;
    }
    for (let d = ym + '-01'; d.slice(0, 7) === ym && d <= on; d = addDays(d, 1)) if (d >= since && !days.has(d)) { const o = free(d); if (o?.k === 'own') out.leave.push(d); else if (!o && d < on && !busy[d]) out.empty.push(d); }
    return out;
  }

  // ---- readable addresses: "Md. Rakib Mahmud" is team/rakib; the second Rakib gets both names.
  const slugify = s => String(s || '').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  function slugs(users) {
    const out = new Map(), used = new Set(), put = (id, s) => { used.add(s); out.set(id, s); };
    for (const u of users) { const s = slugify(u.slug); if (s && !used.has(s)) put(u.id, s); }
    for (const u of users) if (!out.has(u.id)) {
      const w = slugify(u.name).split('-').filter(x => x && !/^(md|mohammad|muhammad|mohammed|mst)$/.test(x)), tries = [w[0], w.slice(0, 2).join('-'), w.join('-')].filter(Boolean); let s = tries.find(x => !used.has(x)), n = 2;
      while (!s) { const x = `${w[0] || 'member'}-${n++}`; if (!used.has(x)) s = x; } put(u.id, s);
    }
    return out;
  }
  const youtube = u => String(u || '').match(/^https?:\/\/(?:www\.|m\.)?(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/i)?.[1] || '';
  // Published Work: what the team wrote by hand (`picks`), with the videos of the two channels (`tube`, from .github/published.mjs)
  // joined by themselves. These are only shown, never counted as anybody's work. A line of the team for the same video wins; its
  // `hidden` keeps a video off the page, and `star` means that the Popular mark was set by hand and not by the views.
  const tubeCat = (v, cats) => {
    const c = v.k === 'short' ? 'শর্টস' : [[/হারিয়ে যাওয়া সুন্নাহ/, 'হারিয়ে যাওয়া সুন্নাহ'], [/জুমা.*প্রশ্নোত্তর/, 'জুমার প্রশ্নোত্তর'], [/নাটিকা|শর্ট ?ফিল্ম|short ?film/i, 'নাটিকা'], [/ডকুমেন্টারি|ডকুফিল্ম|documentary/i, 'ডকুমেন্টারি'], [/ওভিসি|\bovc\b/i, 'প্রমো / ওভিসি']].find(([r]) => new RegExp(same(r.source), r.flags).test(same(v.t)))?.[1] || (v.k === 'live' ? '' : 'বড় ভিডিও');
    return cats.find(x => same(x) === same(c)) || 'অন্যান্য';
  };
  const tubeTitle = t => same(t).replace(/(^|\s)#[^\s#]+/g, '').split(/\s*\|+\s*/).filter(p => p && !/^((sh?aikh|sheikh) )?ahmadullah$|^as-sunnah foundation$/i.test(p.trim())).join(' | ').trim() || same(t);
  // Shorts are upright, so they stand apart (`short`) from the wide videos, whatever category or star somebody gave them.
  function published(picks, tube, cats) {
    const by = new Map((tube || []).map(v => [v.id, v])), seen = new Set(), out = [];
    for (const p of picks) { const v = by.get(youtube(p.url)); if (v) seen.add(v.id); if (!p.hidden) out.push(v ? {...p, popular: p.star ? p.popular !== false : !!v.pop, createdAt: v.d, month: v.d.slice(0, 7)} : p); }
    for (const v of by.values()) if (!seen.has(v.id)) out.push({id: 'yt-' + v.id, title: tubeTitle(v.t), url: 'https://youtu.be/' + v.id, category: tubeCat(v, cats), popular: !!v.pop, createdAt: v.d, month: v.d.slice(0, 7)});
    return out.map(w => by.get(youtube(w.url))?.k === 'short' || /youtube\.com\/shorts\//i.test(w.url || '') || same(category(w.category, cats)) === same('শর্টস') ? {...w, short: true} : w).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }
  const link = u => /^https?:\/\/[^\s"'<>]+$/i.test(String(u || '').trim()) ? String(u).trim() : '';
  return {SITES, pageKey, pageList, postSum, OPEN, GEAR, gearKind, gearKinds, gearCount, gearBack, gearFull, openSettings, DAY_ALL, dayOf, dayEnd, dayLate, clock, SHOOT, same, nameIn, lacks, planDone, planList, planSum, planLines, planItems, special, pace, spans, silent, goingOn, dayOff, weekNow, weekSet, mine, slugify, slugs, names, readDate, bn, nf, en, iso, at, isDate, addDays, addMonths, daysBetween, day, weekday, monthName, monthShort, show, FLOW, CATEGORIES, COLUMNS, settings, sheetCols, FIXED, platform, cleanTitle, cleanCat, category, rawCat, roleCat, qty, phase, status, workDays, isDone, month, key, label, stages, stageFields, credits, onSheet, doubled, norm, sum, stats, works, openWorks, nowAt, open1, isQuiet, isShoot, shootOf, isLost, ofLost, isLong, isCut, isClip, made, alike, episode, kindOf, ownCats, pickOf, KPIS, kpiOf, report, parseLines, published, tubeCat, youtube, link, nextTitle, guess, move, PERMS, ROLES, TEXT, text, LOOK, look, contrast};
})();
if (typeof module !== 'undefined') module.exports = Core;
