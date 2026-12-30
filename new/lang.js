// English is written in the code; Bangla comes from bn.js. H`...` translates only the fixed words of a page,
// never names, titles or anything typed by people. T('...{0}...', x) does the same for one sentence.
const Lang = (() => {
  let now = 'bn'; try { if (localStorage.getItem('dm-lang') === 'en') now = 'en'; } catch {} // Bangla first; 'dm-lang' is saved only when somebody presses the language button
  const L = {now, miss: new Set()}, cache = new WeakMap(), dict = () => typeof BN === 'undefined' ? {} : BN;
  const look = k => { const v = dict()[k]; if (v === undefined && /[A-Za-z]{2}/.test(k.replace(/\{\d+\}/g, ''))) L.miss.add(k); return v ?? k; };
  // one run of text with \u0001n\u0002 where a value goes
  function run(s) {
    const lead = s.match(/^\s*/)[0], tail = s.trim() ? s.match(/\s*$/)[0] : '', core = s.trim(); if (!/[A-Za-z]{2}/.test(core.replace(/\u0001\d+\u0002/g, ''))) return s;
    const ids = []; const k = core.replace(/\u0001(\d+)\u0002/g, (_, i) => `{${ids.push(i) - 1}}`);
    return lead + look(k).replace(/\{(\d+)\}/g, (_, i) => `\u0001${ids[i]}\u0002`) + tail;
  }
  function compile(s) {
    const all = s.reduce((a, x, i) => a + `\u0001${i - 1}\u0002` + x);
    return all.replace(/((?:placeholder|aria-label|title|alt|label|data-l)=")([^"]*)"/g, (_, a, t) => a + run(t) + '"').replace(/(^|>)([^<>]+)(?=<|$)/g, (m, a, t) => /="|^\s*$/.test(t) ? m : a + run(t)).split(/\u0001(\d+)\u0002/);
  }
  L.H = (s, ...v) => {
    if (L.now === 'en') return s.reduce((a, x, i) => a + v[i - 1] + x);
    let p = cache.get(s); if (!p) cache.set(s, p = compile(s));
    let out = ''; for (let i = 0; i < p.length; i++) out += i % 2 ? v[p[i]] : p[i]; return out;
  };
  L.T = (k, ...v) => (L.now === 'en' ? k : look(k)).replace(/\{(\d+)\}/g, (_, i) => v[i]);
  L.bn = k => dict()[k] ?? k; // Bangla of a sentence, whatever the page is in
  // N(3, 'work') is "3 works" or "৩টি কাজ"
  L.N = (n, w) => L.now === 'en' ? `${n} ${n === 1 ? w : w === 'person' ? 'people' : w + 's'}` : `${Core.nf(n)}${look('#' + w)}`;
  L.set = v => { L.now = v; try { localStorage.setItem('dm-lang', v); } catch {} document.documentElement.lang = v; };
  if (typeof document !== 'undefined') document.documentElement.lang = now;
  return L;
})();
const {H, T, N} = Lang;
if (typeof module !== 'undefined') module.exports = Lang;
