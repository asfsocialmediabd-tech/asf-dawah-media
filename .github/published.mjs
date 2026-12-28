// Keeps every video the two YouTube channels have published since SINCE, for the page "Published Work" of the site.
// The series Lost Sunnah is kept whole, from its first episode, by its playlist; its name is added to a title that lacks it.
// Written to the file given on the command line; what was found before stays, only views and titles are renewed.
import {readFile, writeFile} from 'node:fs/promises';
const CHANNELS = [['a', 'UCuxth2BimHUigZ344JhcFPw'], ['f', 'UCt0CuBEsH6mAjSUaH2jCCow']], LISTS = [['long', 'UULF'], ['short', 'UUSH'], ['live', 'UULV']];
const SINCE = '2026-11-28', KEEP = 1500, SERIES = 'PLLiucWRP0jd4', NAME = 'হারিয়ে যাওয়া সুন্নাহ', POPULAR = 1.5, file = process.argv[2];
const get = async url => {
  for (let i = 0; ; i++) try {
    const r = await fetch(url, {headers: {'accept-language': 'en', cookie: 'SOCS=CAI', 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'}, signal: AbortSignal.timeout(20000)});
    if (r.status === 404) return ''; if (!r.ok) throw new Error(`${r.status} ${url}`); return await r.text();
  } catch (e) { if (i > 1) { console.log(e.message); return ''; } await new Promise(ok => setTimeout(ok, 2000 * (i + 1))); }
};
const plain = s => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n)).replace(/&(amp|quot|lt|gt|apos);/g, (_, k) => ({amp: '&', quot: '"', lt: '<', gt: '>', apos: "'"})[k]);
const day = d => new Date(+new Date(d) + 6 * 36e5).toISOString().slice(0, 10); // the day in Dhaka
const count = s => { const m = String(s).match(/([\d.,]+)\s*(K|M|B|thousand|million|billion)?\s*views?/i); return m ? Math.round(parseFloat(m[1].replace(/,/g, '')) * ({k: 1e3, t: 1e3, m: 1e6, b: 1e9}[m[2]?.[0].toLowerCase()] || 1)) : /no views/i.test(s) ? 0 : null; };
// the newest 15 with exact day and views
const feed = async list => [...(await get(`https://www.youtube.com/feeds/videos.xml?playlist_id=${list}`)).matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => ({id: e.match(/<yt:videoId>([\w-]{11})/)?.[1], t: plain(e.match(/<title>([^<]*)/)?.[1] || ''), at: e.match(/<published>([^<]*)/)?.[1], views: +(e.match(/views="(\d+)"/)?.[1] ?? NaN)})).filter(v => v.id);
// the newest 100 with rounded views, newest first
async function page(list) {
  const j = (await get(`https://www.youtube.com/playlist?list=${list}&hl=en`)).match(/var ytInitialData = (\{.*?\});<\/script>/s)?.[1], out = new Map(); if (!j) return [];
  const add = (id, text) => { if (/^[\w-]{11}$/.test(id || '') && !out.has(id)) out.set(id, {id, views: count(text)}); };
  const walk = o => { if (!o || typeof o !== 'object') return; const a = o.shortsLockupViewModel, b = o.lockupViewModel;
    if (a) add(a.onTap?.innertubeCommand?.reelWatchEndpoint?.videoId, a.accessibilityText?.match(/[\d.,]+[^,]*views?(?= - play)|no views(?= - play)/i)?.[0]);
    else if (b) add(b.contentId, JSON.stringify(b.metadata || {}).match(/"accessibilityLabel":"([^"]*views?)"/i)?.[1]);
    else Object.values(o).forEach(walk); };
  walk(JSON.parse(j)); return [...out.values()];
}
const title = async id => { try { return JSON.parse(await get(`https://www.youtube.com/oembed?format=json&url=https://youtu.be/${id}`)).title || ''; } catch { return ''; } };
const dayOf = async id => { const d = (await get(`https://www.youtube.com/watch?v=${id}&hl=en`)).match(/"dateText":\{"simpleText":"[^"]*?([A-Z][a-z]{2} \d{1,2}, \d{4})"/)?.[1]; return d ? new Date(d + ' UTC').toISOString().slice(0, 10) : ''; };
const middle = l => { const s = l.filter(n => n >= 0 && n !== null).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };

const same = s => s.normalize('NFC'), named = t => same(t).includes(same(NAME)) ? t : `${t} | ${NAME}`;
const series = await page(SERIES), ours = new Set(series.map(v => v.id)); console.log('series', series.length);

const old = JSON.parse(await readFile(file, 'utf8').catch(() => '{"videos":[]}')), all = new Map(old.videos.map(v => [v.id, v]));
for (const [ch, uc] of CHANNELS) for (const [kind, p] of LISTS) {
  const list = p + uc.slice(2), f = await feed(list), g = await page(list), ids = [...new Set([...f, ...g, ...(ch === 'a' && kind === 'long' ? series : [])].map(v => v.id))]; let added = 0, before = 0;
  for (const id of ids) {
    const x = f.find(v => v.id === id), y = g.find(v => v.id === id) || series.find(v => v.id === id), whole = ours.has(id), title1 = t => whole ? named(t) : t, was = all.get(id), views = x?.views >= 0 ? x.views : y?.views ?? was?.views ?? 0;
    if (was) { was.views = Math.max(views, was.views); was.t = title1(x?.t || was.t); continue; }
    if (before > 2 && !whole) continue; // the lists run from new to old
    const d = x?.at ? day(x.at) : await dayOf(id); if (!d) { console.log('no day', id); before++; continue; } if (d < SINCE && !whole) { before++; continue; }
    const t = x?.t || await title(id); if (!t) { console.log('no title', id); continue; }
    if ([...all.values()].some(v => v.ch !== ch && v.k === kind && same(v.t) === same(t))) continue; // the same video on the other channel shows once
    all.set(id, {id, t: title1(t), d, ch, k: kind, views}); added++;
  }
  // Popular: clearly more than is usual for this channel and this kind of video, judged by its newest 100.
  const usual = middle((g.length ? g : f).map(v => v.views));
  if (usual) for (const v of all.values()) if (v.ch === ch && v.k === kind) { if (v.views >= usual * POPULAR) v.pop = 1; else delete v.pop; }
  console.log(ch, kind, 'feed', f.length, 'page', g.length, 'new', added, 'usual views', usual);
}
const videos = [...all.values()].sort((a, b) => b.d.localeCompare(a.d) || a.id.localeCompare(b.id)).slice(0, KEEP);
if (!videos.length) process.exitCode = 1;
else if (JSON.stringify(videos) !== JSON.stringify(old.videos)) await writeFile(file, JSON.stringify({at: new Date().toISOString(), videos}).replace(/\{"id"/g, '\n{"id"') + '\n');
