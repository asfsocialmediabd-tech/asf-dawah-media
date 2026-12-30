// Draws a page again without rebuilding it. Only what really changed is touched: every button, tick and box that stays is the
// same one as before, so a press reaches it, and a box being written in keeps its words, its cursor and the keyboard's half-made letter.
const Patch = (() => {
  // What tells one thing from another among its neighbours. A row is never turned into another row.
  const own = e => e.id ? '#' + e.id : e.dataset?.k ? 'k' + e.dataset.k : e.dataset?.d ? 'd' + e.dataset.d : e.dataset?.a ? 'a' + e.dataset.a + '|' + (e.dataset.v ?? '') : e.localName === 'a' ? 'h' + e.getAttribute('href') : e.dataset?.f ? 'f' + e.dataset.f + (e.dataset.id || '') : e.dataset?.col ? 'c' + e.dataset.col : '';
  const HOLDS = /^(li|tr|article|section|details|fieldset|label)$/, NAMED = '[id],[data-k],[data-d],[data-v],a[href]';
  function name(n) {
    if (n.nodeType !== 1) return '' + n.nodeType; const k = own(n); if (k) return n.localName + k;
    if (HOLDS.test(n.localName)) { const c = n.localName === 'section' ? n.querySelector('h2,h3')?.textContent.replace(/[\d\u09E6-\u09EF]+/g, '') : (x => x && own(x))(n.querySelector(NAMED)); if (c) return n.localName + '>' + c; }
    return n.localName + '.' + (n.classList[0] || '');
  }
  const names = l => { const seen = new Map(); return l.map(n => { const k = name(n), i = seen.get(k) || 0; seen.set(k, i + 1); return k + '~' + i; }); };
  // the picture at the top moves by itself and is kept as it is
  const same = (a, b) => a.isEqualNode(b) || (a.dataset?.hero && a.dataset.hero === b.dataset?.hero);
  let fresh, soft;
  function attrs(a, b) {
    const box = a.localName === 'details', size = a.classList.contains('grow');
    for (const {name: n, value: v} of [...b.attributes]) if (a.getAttribute(n) !== v && !(size && n === 'style')) a.setAttribute(n, v);
    for (const {name: n} of [...a.attributes]) if (!b.hasAttribute(n) && !(box && n === 'open') && !(size && n === 'style')) a.removeAttribute(n);
  }
  // A box gets what the page says stands in it, unless somebody is in it while the change came from elsewhere. Typed words are put back by render().
  function field(a, b, typed) {
    const t = a.localName, busy = soft && a === document.activeElement; if (a.id && a.id in typed && a.type !== 'file') return;
    if (t === 'select') { if (!busy) { const v = b.value; if (a.value !== v) a.value = v; } return; }
    if (t === 'input' && /^(checkbox|radio)$/.test(a.type)) { if (a.checked !== b.defaultChecked) a.checked = b.defaultChecked; return; }
    if (t === 'input' && a.type === 'password') return; if (t === 'input' && a.type === 'file') { if (a.files.length && !busy) a.value = ''; return; }
    if (!busy && a.value !== b.defaultValue) { a.value = b.defaultValue; fresh.add(a); }
  }
  function node(a, b, typed) {
    if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
    const t = a.localName, input = t === 'input' || t === 'textarea' || t === 'select';
    if (same(a, b)) { if (input) field(a, b, typed); else if (a.firstElementChild) a.querySelectorAll('input,textarea,select').forEach((x, i, l) => field(x, (b.boxes ||= b.querySelectorAll('input,textarea,select'))[i], typed)); return; }
    if (soft && t === 'select' && a === document.activeElement) return; // its list may be open
    attrs(a, b); if (t !== 'textarea') kids(a, b, typed); else if (a.defaultValue !== b.defaultValue) { const v = a.value, was = a.selectionStart; a.defaultValue = b.defaultValue; if (a.value !== v && a === document.activeElement) { a.value = v; a.setSelectionRange(was, was); } }
    if (input) field(a, b, typed);
  }
  function kids(a, b, typed) {
    const old = [...a.childNodes], now = [...b.childNodes]; if (!old.length && !now.length) return;
    const on = names(old), nn = names(now), have = new Map(on.map((k, i) => [k, old[i]])), want = new Set(nn);
    old.forEach((n, i) => { if (!want.has(on[i])) n.remove(); });
    let at = a.firstChild; const act = document.activeElement;
    now.forEach((n, i) => {
      const m = have.get(nn[i]); if (!m) { a.insertBefore(n, at); if (n.nodeType === 1) fresh.add(n); return; }
      if (m !== at) { if (m.contains(act)) while (at !== m) { const x = at.nextSibling; a.append(at); at = x; } else a.insertBefore(m, at); } // the one being written in is never lifted out
      if (m === at) at = at.nextSibling; node(m, n, typed);
    });
  }
  // `quiet`: the change came from the database, not from the person at this screen. Answers with what is new on the page.
  return {name, to(box, html, typed = {}, quiet = false) { const t = document.createElement('template'); t.innerHTML = html; const d = document.importNode(t.content, true); fresh = new Set(); soft = quiet; kids(box, d, typed); return fresh; }};
})();
