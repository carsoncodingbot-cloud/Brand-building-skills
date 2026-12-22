// Zero-dependency static site generator. `node build.mjs` -> dist/
import { mkdirSync, rmSync, writeFileSync, readFileSync, cpSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { contentPrint } from './tools/contentprint.mjs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE, REDIRECTS, STATES, BUNDLES, SIZES, PRICES, PRICE_INFO } from './src/data.mjs';
import { page, abs, sharpX, usd, PRICE_DATE } from './src/lib.mjs';
import { pages, notFound } from './src/pages.mjs';
import { clientData } from './src/local.mjs';
import { hvAssets } from './src/homevar.mjs';
import { cssGuard } from './tools/css-guard.mjs';
import { minifyCSS, minifyJS } from './tools/minify.mjs';
import { readdirSync } from 'node:fs';

const root = dirname(fileURLToPath(import.meta.url)), dist = join(root, 'dist');
rmSync(dist, { recursive: true, force: true }); mkdirSync(join(dist, 'assets'), { recursive: true });
cpSync(join(root, 'public'), dist, { recursive: true });

const cssSrc = readFileSync(join(root, 'src/site.css'), 'utf8');
cssGuard(cssSrc);   // fails the build if a component reuses a class name another component already styles
const css = cssSrc.replace('/*QUIZ_CSS*/', readFileSync(join(root, 'src/quiz.css'), 'utf8'));
writeFileSync(join(dist, 'assets/site.css'), minifyCSS(css));   // the guard above has already read the unminified source
writeFileSync(join(dist, 'assets/site.js'), minifyJS(readFileSync(join(root, 'src/site.js'), 'utf8')));
writeFileSync(join(dist, 'assets/track.js'), readFileSync(join(root, 'src/track.js'), 'utf8'));
writeFileSync(join(dist, 'assets/guard.js'), minifyJS(readFileSync(join(root, 'src/guard.js'), 'utf8')));   // the form guard (hidden field + Turnstile); see src/guard.js
writeFileSync(join(dist, 'assets/quiz.js'), minifyJS(readFileSync(join(root, 'src/quiz.js'), 'utf8')));
writeFileSync(join(dist, 'assets/popup.js'), minifyJS(readFileSync(join(root, 'src/popup.js'), 'utf8')));
for (const [f, txt] of Object.entries(hvAssets())) writeFileSync(join(dist, 'assets', f), txt);   // home page drafts only (/preview/)
writeFileSync(join(dist, 'assets/local.js'), clientData() + '\n' + readFileSync(join(root, 'src/local.js'), 'utf8'));

// /assets/ is cached for a year, so each page asks for its files by content: /assets/site.css?v=<hash>. A deploy that changes
// a file changes its address, and nobody keeps last month's stylesheet with this month's pages. track.js and guard.js are
// fingerprinted too (Dec 22 2026): they sit under the same one-year rule, so an unversioned address would have kept an old
// tracking script in browsers for up to a year after a tracking change.
const ver = Object.fromEntries(['site.css', 'site.js', 'quiz.js', 'popup.js', 'local.js', 'track.js', 'guard.js'].map((f) => [f, createHash('sha256').update(readFileSync(join(dist, 'assets', f))).digest('hex').slice(0, 10)]));
const versioned = (html) => html.replace(/"\/assets\/(site\.css|site\.js|quiz\.js|popup\.js|local\.js|track\.js|guard\.js)"/g, (_, f) => `"/assets/${f}?v=${ver[f]}"`);
const states = Object.fromEntries(STATES.map((s) => [s.ab, s.name]));
const out = (path, html) => { const f = path.endsWith('.html') ? join(dist, path) : join(dist, path, 'index.html'); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, html); };
const seen = new Set(), sm = [], contentPrints = new Map();
for (const p of [...pages, notFound]) {
  if (seen.has(p.path)) throw new Error('duplicate path ' + p.path); seen.add(p.path);
  let html = sharpX(page({ ...p, states }));
  if (p.post) html = p.post(html);   // a page may finish its own markup (used by /preview/home-c/ to add a header button)
  html = versioned(html);
  out(p.path, html);
  if (!p.noindex && p.path !== '/404.html') { sm.push(p.path); contentPrints.set(p.path, contentPrint(html)); }
}
// ---------- Sitemaps ----------
// One index (sitemap-index.xml) pointing at six lists, by kind of page, so Search Console and Bing report indexing per kind.
// /sitemap.xml serves the same index, so the address already known to search engines keeps working with no redirect.
// <lastmod> is the day a page's own content last changed, never today's build date: see lastmodFor() below.
const kindOf = (p) => (/^\/steel-buildings\/[a-z-]+\/[a-z0-9-]+\/$/.test(p) ? 'towns' : /^\/steel-buildings\/\d/.test(p) ? 'sizes' : STATES.some((s) => p === `/steel-buildings/${s.slug}/`) ? 'states'
  : /^\/bundles\//.test(p) ? 'bundles' : /^\/blog\//.test(p) ? 'guides' : 'core');
const SM_KINDS = ['core', 'states', 'towns', 'sizes', 'bundles', 'guides'];
// The ledger (src/lastmod.json, kept in Git) holds, for every page, a fingerprint of its title, description and main content
// and the time that fingerprint last changed. A build that does not change a page's content leaves its date alone, so the
// dates are the same on every machine for the same commit. A page whose content did change gets the time of this build, and
// the ledger is written back to be committed with the change. A page seen for the first time is dated from Git: the last
// commit that touched its built file.
const ledgerFile = join(root, 'src/lastmod.json');
const ledger = existsSync(ledgerFile) ? JSON.parse(readFileSync(ledgerFile, 'utf8')) : {};
const git = (...a) => { try { return execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 }).trim(); } catch (e) { return ''; } };
const iso = (d) => d.toISOString().replace(/\.\d{3}Z$/, '+00:00');
// The time given to a page whose content changed in this build:
// - SOURCE_DATE_EPOCH, when set (a reproducible build);
// - on a build server (Cloudflare Pages, any CI): the date of the commit being built, never the clock, so building the same
//   commit twice gives the same dates even if src/lastmod.json was not committed with the change;
// - on your own machine: now. Commit src/lastmod.json with the change.
const ON_SERVER = !!(process.env.CF_PAGES || process.env.CI);
const epoch = /^\d+$/.test(process.env.SOURCE_DATE_EPOCH || '') ? new Date(+process.env.SOURCE_DATE_EPOCH * 1000) : null;
const headDate = git('log', '-1', '--format=%cI');
const nowIso = epoch ? iso(epoch) : (ON_SERVER && headDate ? iso(new Date(headDate)) : iso(new Date()));
// The ledger as last committed: an edit that is tried and then undone must leave the page's date as it was.
let committed = null; const committedLedger = () => { if (committed === null) { try { committed = JSON.parse(git('show', 'HEAD:./src/lastmod.json') || '{}'); } catch (e) { committed = {}; } } return committed; };
const gitDate = (p) => { const d = git('log', '-1', '--format=%cI', '--', `dist${p === '/' ? '/' : p}index.html`); return /^\d{4}-\d{2}-\d{2}T/.test(d) ? iso(new Date(d)) : ''; };
const nextLedger = {}; let ledgerChanged = 0;
const lastmodFor = (p) => {
  const h = contentPrints.get(p), was = ledger[p], head = was && was.hash === h ? null : committedLedger()[p];
  if (was && was.hash === h) nextLedger[p] = was;
  else if (head && head.hash === h) { nextLedger[p] = head; ledgerChanged++; }
  else { nextLedger[p] = { hash: h, lastmod: was ? nowIso : (gitDate(p) || nowIso) }; ledgerChanged++; }
  return nextLedger[p].lastmod;
};
const urlset = (list) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${list.map((u) => `<url><loc>${abs(u)}</loc><lastmod>${lastmodFor(u)}</lastmod></url>`).join('\n')}\n</urlset>\n`;
const groups = Object.fromEntries(SM_KINDS.map((k) => [k, sm.filter((u) => kindOf(u) === k)]));
for (const k of SM_KINDS) writeFileSync(join(dist, `sitemap-${k}.xml`), urlset(groups[k]));
const newest = (list) => list.map((u) => nextLedger[u].lastmod).sort((a, b) => Date.parse(a) - Date.parse(b)).pop();
const smIndex = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${SM_KINDS.filter((k) => groups[k].length).map((k) => `<sitemap><loc>${abs(`/sitemap-${k}.xml`)}</loc><lastmod>${newest(groups[k])}</lastmod></sitemap>`).join('\n')}\n</sitemapindex>\n`;
writeFileSync(join(dist, 'sitemap-index.xml'), smIndex);
writeFileSync(join(dist, 'sitemap.xml'), smIndex);
// Not written by an experimental build (SG_HERO / SG_TOWN change the pages on purpose), nor on a build server (nothing there is kept).
const EXPERIMENT = !!(process.env.SG_HERO || process.env.SG_TOWN);
if (ON_SERVER && ledgerChanged) console.log(`WARNING: ${ledgerChanged} page(s) changed but src/lastmod.json was not committed with the change. They are dated with this commit's date. Run node build.mjs locally and commit src/lastmod.json.`);
if (!EXPERIMENT && !ON_SERVER && (ledgerChanged || Object.keys(ledger).length !== Object.keys(nextLedger).length)) writeFileSync(ledgerFile, JSON.stringify(Object.fromEntries(Object.keys(nextLedger).sort().map((k) => [k, nextLedger[k]])), null, 1) + '\n');
writeFileSync(join(dist, 'llms.txt'), `# ${SITE.name}\n\n> Custom steel garages, shops, barns and carports, with the concrete slab poured by the same crew. Based at ${SITE.street}, ${SITE.city}, ${SITE.region} ${SITE.zip}. Delivers and installs in ${STATES.length} states: ${STATES.map((s) => s.name).join(', ')}. Phone ${SITE.phone}.\n\n## What a quote covers\n- Slab, steel, delivery and install on one invoice, plus local sales tax\n- Price locked in writing for ${SITE.priceLockMonths} months\n- Free 3D design tool: ${SITE.designToolUrl}\n\n## Key pages\n${[['Bundle packages', '/bundles/'], ['Sizes and prices', '/sizes-and-prices/'], ['Cost guide', '/blog/how-much-does-a-steel-garage-cost/'], ['Concrete slabs', '/concrete-slabs/'], ['How it is built', '/how-its-built/'], ['Financing', '/financing/'], ['Service areas and city pages', '/service-areas/'], ['Guides', '/blog/'], ['Contact', '/contact/']].map(([n, u]) => `- [${n}](${abs(u)})`).join('\n')}\n\n## Typical prices (effective ${PRICE_DATE}, US dollars, plus tax)\n${PRICE_INFO.line} Building only covers the size shown, two garage doors, one walk-in door, delivery and install. Building + slab adds the concrete and is the bundle price. ${PRICE_INFO.extras}\n${SIZES.filter((s) => PRICES[s.slug]).map((s) => `- [${s.w}x${s.l}x${s.h}](${abs(`/steel-buildings/${s.slug}/`)}): two ${s.gd.replace(/′/g, ' ft').replace(/ ×/g, ' x')} garage doors, one walk-in door. Building only ${usd(PRICES[s.slug].only)} plus tax. Building + slab ${usd(PRICES[s.slug].slab)} plus tax.`).join('\n')}\n\n## Bundle packages\nSlab, steel building, doors, delivery and install on one invoice. The bundle price is the building + slab price above.\n${BUNDLES.map((b) => `- [${b.w}x${b.l}x${b.h} bundle](${abs(`/bundles/${b.slug}/`)}): ${b.pitch}`).join('\n')}\n`);
// ---------- robots.txt ----------
// Every crawler is welcome on every page. The search engines and the AI search / citation crawlers are also named, so there is
// no doubt they are allowed. They are named in the SAME group as "*": a crawler that finds its own name follows only that
// group, so a separate "Allow: /" group would let it skip the rules below.
// Not crawled: the lead relay, the thank-you page, and addresses that only differ by an ad or session tag (?gclid=, ?utm_...).
// Each of those is the same page as its clean address (the canonical says so); crawling them wastes visits on duplicates.
// The crawlers that CHECK AD LANDING PAGES (Google Ads, Meta, Microsoft Ads, OpenAI ads) and the ones that build link previews
// fetch the tagged address itself (?utm_source=..., ?gclid=...). They get their own group WITHOUT the tag rules: if they were
// kept off tagged addresses, an ad platform could report the landing page as unreachable and limit or reject the ad.
const BOTS = ['Googlebot', 'Bingbot', 'Applebot', 'OAI-SearchBot', 'ChatGPT-User', 'GPTBot', 'PerplexityBot', 'Perplexity-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User'];
const AD_BOTS = ['AdsBot-Google', 'AdsBot-Google-Mobile', 'Mediapartners-Google', 'AdIdxBot', 'facebookexternalhit', 'Facebot', 'meta-externalagent', 'meta-externalads', 'OAI-AdsBot',
  'Twitterbot', 'LinkedInBot', 'Pinterestbot', 'Pinterest', 'Slackbot', 'Slackbot-LinkExpanding', 'TelegramBot', 'Discordbot', 'WhatsApp', 'redditbot', 'Nextdoor', 'TikTokSpider', 'Applebot-Extended', 'iMessageBot'];
const TAGS = ['gclid=', 'gbraid=', 'wbraid=', 'gclsrc=', 'gad_source=', 'gad_campaignid=', 'fbclid=', 'msclkid=', 'cq_cmp=', 'utm_'];
writeFileSync(join(dist, 'robots.txt'), `User-agent: *\n${BOTS.map((b) => `User-agent: ${b}`).join('\n')}\nAllow: /\nDisallow: /api/\nDisallow: /thank-you\n${TAGS.map((t) => `Disallow: /*?*${t}`).join('\n')}\n\n${AD_BOTS.map((b) => `User-agent: ${b}`).join('\n')}\nAllow: /\nDisallow: /api/\n\nSitemap: ${abs('/sitemap-index.xml')}\n`);
writeFileSync(join(dist, '_redirects'), REDIRECTS.map(([a, b]) => `${a} ${b} 301`).join('\n') + '\n');
// Cache rules. /assets/ and /fonts/ keep their names for good, so they cache for a year. Pictures are not fingerprinted and are
// replaced under the same name (the layout pictures are being re-shot), so they get one day, then are served from cache while
// the browser re-checks them in the background for a week. A replaced picture reaches everyone within about a day.
// Blog covers sit next to the blog's pages, so each file gets its own rule: a /blog/* rule would also cache the articles.
const PIC = '  Cache-Control: public, max-age=86400, stale-while-revalidate=604800\n';
const blogPics = readdirSync(join(root, 'public/blog')).filter((f) => /\.(webp|jpe?g|png)$/.test(f)).sort();
writeFileSync(join(dist, '_headers'), '/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n/fonts/*\n  Cache-Control: public, max-age=31536000, immutable\n'
  + ['/covers/*', '/layouts/*', '/brand/*', ...blogPics.map((f) => `/blog/${f}`)].map((p) => `${p}\n${PIC}`).join(''));
console.log(`built ${pages.length + 1} pages, ${sm.length} in sitemap -> dist/`);
console.log(`sitemaps: ${SM_KINDS.map((k) => `${k} ${groups[k].length}`).join(', ')}; ${ledgerChanged} page date(s) updated in src/lastmod.json`);
