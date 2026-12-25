// hisaab-kit 2
// Builds one page from standard input, for the preview and the PDF in Hisaab.
// Usage: node scripts/reel-preview.js <out folder> < page.json
const fs = require('fs');
const path = require('path');
const ejs = require('ejs');
const { locals, okSlug } = require('../lib/reels');

const ROOT = path.join(__dirname, '..');
const VIEWS = path.join(ROOT, 'views');

async function main() {
  const reel = JSON.parse(fs.readFileSync(0, 'utf8'));
  if (!okSlug(reel.slug)) throw new Error('the slug is not usable');
  const profile = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'profile.json'), 'utf8'));
  const socials = [['website_url', 'Website'], ['instagram_url', 'Instagram'], ['linkedin_url', 'LinkedIn'], ['twitter_url', 'Twitter'], ['substack_url', 'Substack'], ['soundcloud_url', 'SoundCloud'], ['spotify_url', 'Spotify'], ['imdb_url', 'IMDb']]
    .filter(([k]) => profile[k]).map(([k, label]) => ({ url: profile[k], label }));
  const base = { navProfiles: [{ name: profile.name, slug: profile.slug, token: null, user_id: 1 }], navIsAdmin: false, loggedIn: false };
  const l = locals(reel, { base, profile, socials, origin: 'https://2w12.one', preview: true });
  for (const [tpl, rel] of [['reel.ejs', 'index.html'], ['reel-print.ejs', 'print/index.html']]) {
    const abs = path.join(process.argv[2], `@${profile.slug}`, reel.slug, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, await ejs.renderFile(path.join(VIEWS, tpl), l, { views: [VIEWS] }));
  }
}
main().catch((e) => { console.error(e.message); process.exit(1); });
