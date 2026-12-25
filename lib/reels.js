// hisaab-kit 1
// Showreels, one-pagers and CVs made in Hisaab. One file each in data/reels/,
// built to /r/<name>/ with the same head, menu, colours and cards as the site.
// They are not in the menu and search engines are told to leave them out
// (public/_headers), but this repository is public, so nothing in them is secret.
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
  return { ...reel, blocks: blocks.filter((b) => !b.works || b.works.length), works };
}

function locals(reel, { base, profile, socials, origin, preview }) {
  const r = view(reel);
  const url = `${origin}/r/${reel.slug}/`;
  return {
    ...base,
    currentPath: `/r/${reel.slug}`,
    reel: r,
    profile,
    socials,
    preview: !!preview,
    shareUrl: url,
    pageTitle: `${reel.title} — ${profile.name}`,
    ogTitle: `${reel.title} — ${profile.name}`,
    ogDescription: (reel.brief || '').replace(/\s+/g, ' ').slice(0, 180),
    ogUrl: url,
    ogType: 'website',
    ogImage: `${origin}/images/og/${profile.slug}.jpg`,
    // "<" is escaped so that no title can close the script element.
    reelJson: JSON.stringify(r.works).replace(/</g, '\\u003c'),
    playerJson: JSON.stringify(r.blocks.filter((b) => b.type === 'player').map((b) => b.works.map((w) => w.i)))
  };
}

const okSlug = (s) => /^[a-z0-9][a-z0-9-]{0,60}$/.test(s || '');

async function pages({ render, base, root, view: site, origin }) {
  const dir = path.join(root, 'data', 'reels');
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    const reel = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    if (!okSlug(reel.slug)) throw new Error(`data/reels/${f}: the slug is not usable`);
    out.push({
      out: path.join('r', reel.slug, 'index.html'),
      html: await render('reel.ejs', locals(reel, { base, profile: site.profile, socials: site.socials, origin }))
    });
  }
  return out;
}

module.exports = { pages, locals, okSlug, work };
