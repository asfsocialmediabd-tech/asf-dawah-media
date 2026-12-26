// Reads the newest videos of the team's two YouTube channels and writes them to the file given on the command line.
// The home page shows them on its drawn monitor. A channel that gives nothing keeps what it had.
import {readFile, writeFile} from 'node:fs/promises';
const HANDLES = ['sheikhahmadullahofficial', 'As-SunnahFoundationbd'], KEEP = 8, file = process.argv[2];
const get = async url => {
  for (let i = 0; ; i++) try {
    const r = await fetch(url, {headers: {'accept-language': 'en', cookie: 'SOCS=CAI', 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'}, signal: AbortSignal.timeout(20000)});
    if (!r.ok) throw new Error(`${r.status} ${url}`); return await r.text();
  } catch (e) { if (i > 1) { console.log(e.message); return ''; } await new Promise(ok => setTimeout(ok, 3000 * (i + 1))); }
};
const plain = s => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n)).replace(/&(amp|quot|lt|gt|apos);/g, (_, k) => ({amp: '&', quot: '"', lt: '<', gt: '>', apos: "'"})[k]);
const meta = (h, p) => plain(h.match(new RegExp(`<meta property="og:${p}" content="([^"]*)"`))?.[1] || '');
// the page itself holds the list as data, in one of two shapes
function fromPage(html) {
  const j = html.match(/var ytInitialData = (\{.*?\});<\/script>/s)?.[1], out = []; if (!j) return out;
  const walk = o => { if (!o || typeof o !== 'object') return;
    const a = o.videoRenderer, b = o.lockupViewModel;
    if (a?.videoId) out.push({id: a.videoId, t: a.title?.runs?.map(r => r.text).join('') || ''});
    else if (b?.contentId && b.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO') out.push({id: b.contentId, t: b.metadata?.lockupMetadataViewModel?.title?.content || ''});
    else Object.values(o).forEach(walk); };
  walk(JSON.parse(j)); return out;
}
const fromFeed = xml => [...xml.matchAll(/<entry>[\s\S]*?<yt:videoId>([\w-]{11})<\/yt:videoId>[\s\S]*?<title>([^<]*)<\/title>/g)].map(m => ({id: m[1], t: plain(m[2])}));

const old = JSON.parse(await readFile(file, 'utf8').catch(() => '{"channels":[]}')), channels = [];
for (const handle of HANDLES) {
  const was = old.channels.find(c => c.handle === handle) || {}, page = await get(`https://www.youtube.com/@${handle}/videos?hl=en`), uc = page.match(/"(?:externalId|channelId)":"(UC[\w-]{22})"/)?.[1] || was.uc || '';
  // UULF is the channel's own list of ordinary videos, without the shorts
  const feed = uc ? fromFeed(await get(`https://www.youtube.com/feeds/videos.xml?playlist_id=UULF${uc.slice(2)}`)) : [], list = feed.length ? feed : fromPage(page), seen = new Set();
  const videos = list.filter(v => /^[\w-]{11}$/.test(v.id) && !seen.has(v.id) && seen.add(v.id)).slice(0, KEEP);
  for (const v of videos) v.big = (await fetch(`https://i.ytimg.com/vi/${v.id}/maxresdefault.jpg`, {method: 'HEAD'}).catch(() => ({}))).ok || false;
  console.log(handle, uc, 'page', page.length, 'feed', feed.length, 'videos', videos.length);
  channels.push({handle, uc, name: meta(page, 'title') || was.name || '', logo: meta(page, 'image') || was.logo || '', videos: videos.length ? videos : was.videos || []});
}
const week = 7 * 864e5, same = JSON.stringify(old.channels) === JSON.stringify(channels);
// written once a week even without news: GitHub stops a timetable in a repository where nothing happens for 60 days
if (!same || !(Date.now() - Date.parse(old.at) < week)) await writeFile(file, JSON.stringify({at: new Date().toISOString(), channels}, null, 1) + '\n');
if (!channels.some(c => c.videos.length)) process.exitCode = 1;
