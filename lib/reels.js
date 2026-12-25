// hisaab-kit 6
// Showreels, one-pagers and CVs made in Hisaab. One file each in data/reels/,
// built to /@handle/<name>/ with the same head, menu, colours and cards as the site.
// They are not in the menu and search engines are told to leave them out
// (_headers). A page with a last day is left out of the build after it.
const fs = require('fs');
const path = require('path');
const { classify, soundcloudWidgetUrl, youtubeId, vimeoId, youtubeThumbnail } = require('./sourceType');

const PLAYS = ['youtube', 'vimeo', 'soundcloud', 'direct_audio', 'direct_video'];
const web = (u) => (/^https?:\/\//.test(u || '') ? u : '');

// Everything a template needs to know about one work, worked out from its link.
function work(w) {
  const src = web(w.url);
  const audio = web(w.audio);
  // A page that cannot be played (IMDb, a gallery) falls back to its audio.
  const first = src && PLAYS.includes(classify(src)) ? src : audio || src;
  const kind = first ? classify(first) : 'none';
  const list = kind === 'youtube' && !youtubeId(first);
  return {
    title: w.title || '',
    role: w.role || '',
    year: w.year || '',
    who: w.who || '',
    note: w.note || '',
    url: src || audio,
    cover: w.cover || (src && classify(src) === 'youtube' ? youtubeThumbnail(src) : '') || '',
    kind: list ? 'link' : kind,
    youtubeId: kind === 'youtube' ? youtubeId(first) : null,
    vimeoId: kind === 'vimeo' ? vimeoId(first) : null,
    widgetUrl: kind === 'soundcloud' ? soundcloudWidgetUrl(first) : null,
    src: first,
    start: Number(w.start) || 0,
    play: Number(w.play) || 0,
    plays: PLAYS.includes(kind) && !list
  };
}

function view(reel) {
  const works = [];
  const blocks = (reel.blocks || []).map((b) => {
    if (!b.works) return b;
    const v = b.works.map((w) => ({ ...work(w), i: 0 }));
    const own = b.type === 'player' ? v.filter((w) => w.plays) : v;
    own.forEach((w) => { w.i = works.length; works.push(w); });
    return { ...b, works: own };
  });
  // Wide and narrow parts that follow each other stand side by side.
  const rows = [];
  blocks.filter((b) => (!b.works || b.works.length) && (b.type !== 'facts' || (b.groups || []).length)).forEach((b, n) => {
    b.n = n;
    if (b.col !== 'main' && b.col !== 'side') { rows.push({ full: b }); return; }
    const last = rows[rows.length - 1];
    const row = last && !last.full ? last : { main: [], side: [] };
    if (row !== last) rows.push(row);
    row[b.col].push(b);
  });
  // His other kinds of work, small, at the side. They open in the same window.
  const groups = ((reel.also || {}).groups || []).map((g) => ({ title: g.title, works: g.works.map((w) => ({ ...work(w), i: 0 })).filter((w) => w.cover) })).filter((g) => g.works.length);
  groups.forEach((g) => g.works.forEach((w) => { w.i = works.length; works.push(w); }));
  const also = groups.length ? { title: reel.also.title, groups } : null;
  return { ...reel, blocks: blocks.filter((b) => !b.works || b.works.length), rows, works, also };
}

function locals(reel, { base, profile, socials, origin, preview }) {
  // The PDF leaves out what is only for the website, and the other way round.
  const forWeb = view({ ...reel, blocks: (reel.blocks || []).filter((b) => b.on !== 'pdf') });
  const forPdf = view({ ...reel, blocks: (reel.blocks || []).filter((b) => b.on !== 'web') });
  const here = `/@${profile.slug}/${reel.slug}`;
  const url = `${origin}${here}/`;
  // People know him by his first name. A CV carries the full one, and he can type another.
  const who = reel.name || (reel.kind === 'CV' ? profile.name : profile.name.split(' ')[0]);
  return {
    ...base,
    currentPath: here,
    reel: forWeb,
    pdf: forPdf,
    profile,
    who,
    socials,
    preview: !!preview,
    shareUrl: url,
    pageTitle: `${who}, ${reel.title}`,
    ogTitle: `${who}, ${reel.title}`,
    ogDescription: (reel.brief || '').replace(/\s+/g, ' ').slice(0, 180),
    ogUrl: url,
    ogType: 'website',
    ogImage: `${origin}/images/og/${profile.slug}.jpg`,
    // "<" is escaped so that no title can close the script element.
    reelJson: JSON.stringify(forWeb.works).replace(/</g, '\\u003c'),
    playerJson: JSON.stringify(forWeb.blocks.filter((b) => b.type === 'player').map((b) => b.works.map((w) => w.i)))
  };
}

const okSlug = (s) => /^[a-z0-9][a-z0-9-]{0,60}$/.test(s || '');

async function pages({ render, base, root, view: site, origin }) {
  const dir = path.join(root, 'data', 'reels');
  if (!fs.existsSync(dir)) return [];
  const out = [];
  const today = new Date().toISOString().slice(0, 10);
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    const reel = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    if (!okSlug(reel.slug)) throw new Error(`data/reels/${f}: the slug is not usable`);
    if (reel.until && reel.until < today) continue;
    out.push({
      out: path.join(`@${site.profile.slug}`, reel.slug, 'index.html'),
      html: await render('reel.ejs', locals(reel, { base, profile: site.profile, socials: site.socials, origin }))
    });
  }
  if (out.length) out.push({ out: '_headers', html: out.map((p) => `/${p.out.replace('/index.html', '')}/*\n  X-Robots-Tag: noindex\n`).join('') });
  return out;
}

module.exports = { pages, locals, okSlug, work };
