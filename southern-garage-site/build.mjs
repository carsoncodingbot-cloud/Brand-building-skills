// Zero-dependency static site generator. `node build.mjs` -> dist/
import { mkdirSync, rmSync, writeFileSync, readFileSync, cpSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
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
writeFileSync(join(dist, 'assets/quiz.js'), minifyJS(readFileSync(join(root, 'src/quiz.js'), 'utf8')));
writeFileSync(join(dist, 'assets/popup.js'), minifyJS(readFileSync(join(root, 'src/popup.js'), 'utf8')));
for (const [f, txt] of Object.entries(hvAssets())) writeFileSync(join(dist, 'assets', f), txt);   // home page drafts only (/preview/)
writeFileSync(join(dist, 'assets/local.js'), clientData() + '\n' + readFileSync(join(root, 'src/local.js'), 'utf8'));

// /assets/ is cached for a year, so each page asks for its files by content: /assets/site.css?v=<hash>. A deploy that changes
// a file changes its address, and nobody keeps last month's stylesheet with this month's pages. (track.js is left as it is.)
const ver = Object.fromEntries(['site.css', 'site.js', 'quiz.js', 'popup.js', 'local.js'].map((f) => [f, createHash('sha256').update(readFileSync(join(dist, 'assets', f))).digest('hex').slice(0, 10)]));
const versioned = (html) => html.replace(/"\/assets\/(site\.css|site\.js|quiz\.js|popup\.js|local\.js)"/g, (_, f) => `"/assets/${f}?v=${ver[f]}"`);
const states = Object.fromEntries(STATES.map((s) => [s.ab, s.name]));
const out = (path, html) => { const f = path.endsWith('.html') ? join(dist, path) : join(dist, path, 'index.html'); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, html); };
const seen = new Set(), sm = [];
for (const p of [...pages, notFound]) {
  if (seen.has(p.path)) throw new Error('duplicate path ' + p.path); seen.add(p.path);
  let html = sharpX(page({ ...p, states }));
  if (p.post) html = p.post(html);   // a page may finish its own markup (used by /preview/home-c/ to add a header button)
  html = versioned(html);
  out(p.path, html);
  if (!p.noindex && p.path !== '/404.html') sm.push(p.path);
}
writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sm.map((u) => `<url><loc>${abs(u)}</loc></url>`).join('\n')}\n</urlset>\n`);
writeFileSync(join(dist, 'llms.txt'), `# ${SITE.name}\n\n> Custom steel garages, shops, barns and carports, with the concrete slab poured by the same crew. Based at ${SITE.street}, ${SITE.city}, ${SITE.region} ${SITE.zip}. Delivers and installs in ${STATES.length} states: ${STATES.map((s) => s.name).join(', ')}. Phone ${SITE.phone}.\n\n## What a quote covers\n- Slab, steel, delivery and install on one invoice, plus local sales tax\n- Price locked in writing for ${SITE.priceLockMonths} months\n- Free 3D design tool: ${SITE.designToolUrl}\n\n## Key pages\n${[['Bundle packages', '/bundles/'], ['Sizes and prices', '/sizes-and-prices/'], ['Cost guide', '/blog/how-much-does-a-steel-garage-cost/'], ['Concrete slabs', '/concrete-slabs/'], ['How it is built', '/how-its-built/'], ['Financing', '/financing/'], ['Service areas and city pages', '/service-areas/'], ['Guides', '/blog/'], ['Contact', '/contact/']].map(([n, u]) => `- [${n}](${abs(u)})`).join('\n')}\n\n## Typical prices (effective ${PRICE_DATE}, US dollars, plus tax)\n${PRICE_INFO.line} Building only covers the size shown, two garage doors, one walk-in door, delivery and install. Building + slab adds the concrete and is the bundle price. ${PRICE_INFO.extras}\n${SIZES.filter((s) => PRICES[s.slug]).map((s) => `- [${s.w}x${s.l}x${s.h}](${abs(`/steel-buildings/${s.slug}/`)}): two ${s.gd.replace(/′/g, ' ft').replace(/ ×/g, ' x')} garage doors, one walk-in door. Building only ${usd(PRICES[s.slug].only)} plus tax. Building + slab ${usd(PRICES[s.slug].slab)} plus tax.`).join('\n')}\n\n## Bundle packages\nSlab, steel building, doors, delivery and install on one invoice. The bundle price is the building + slab price above.\n${BUNDLES.map((b) => `- [${b.w}x${b.l}x${b.h} bundle](${abs(`/bundles/${b.slug}/`)}): ${b.pitch}`).join('\n')}\n`);
writeFileSync(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /thank-you\n\n${['OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Bingbot'].map((b) => `User-agent: ${b}\nAllow: /`).join('\n')}\n\nSitemap: ${abs('/sitemap.xml')}\n`);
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
