// Turns the built site (dist/) into paste-ready blocks for GoHighLevel.
// One .txt file per page (text, so it opens in an editor ready to copy). Each file is a single block for ONE Custom Code element:
// the stylesheet, the page markup and the scripts are all inside it.
//
//   node build.mjs
//   GHL_OUT=/some/folder GHL_WEBHOOK=https://… node tools/ghl.mjs
//
// GHL_OUT      where the paste files go (default ./ghl-out, which is git-ignored)
// GHL_WEBHOOK  the GoHighLevel inbound webhook the quote form posts to.
//              Never commit it. Left blank, the form shows the call-us fallback.
// GHL_POPUP_WEBHOOK  optional second webhook for the popup form (falls back to
//              GHL_WEBHOOK). GHL_POPUP_SOURCE overrides the popup's "source" value.
// GHL_ASSETS   absolute base URL that serves the files in dist/ (images, fonts,
//              video). Default: this repository at the current commit.
// GHL_ONLY     comma list of page paths to build, e.g. "/,/financing/"
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, rmSync, existsSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
import { REDIRECTS } from '../src/data.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const OUT = process.env.GHL_OUT || join(ROOT, 'ghl-out');
const WEBHOOK = process.env.GHL_WEBHOOK || '';
const POPUP_WEBHOOK = process.env.GHL_POPUP_WEBHOOK || '';
const POPUP_SOURCE = process.env.GHL_POPUP_SOURCE || '';
// Optional: a separate webhook for dealer applications. Without it they go to GHL_WEBHOOK, marked source "Southern Garage Dealer Application".
const DEALER_WEBHOOK = process.env.GHL_DEALER_WEBHOOK || '';
const ONLY = process.env.GHL_ONLY ? process.env.GHL_ONLY.split(',').map((s) => s.trim()) : null;

const sha = () => execSync('git log -1 --format=%H -- dist', { cwd: ROOT }).toString().trim();
const BASE = (process.env.GHL_ASSETS
  || `https://raw.githubusercontent.com/carsoncodingbot-cloud/Brand-building-skills/${sha()}/southern-garage-site/dist`).replace(/\/$/, '');

// Folders in dist/ that hold files, not pages.
const ASSET_DIRS = readdirSync(DIST).filter((d) => {
  const p = join(DIST, d);
  if (!statSync(p).isDirectory() || d === 'assets') return false;
  const hasPage = (dir) => readdirSync(dir).some((f) => f === 'index.html'
    || (statSync(join(dir, f)).isDirectory() && hasPage(join(dir, f))));
  return !hasPage(p);
});
const ROOT_FILES = readdirSync(DIST).filter((f) => /\.(png|jpe?g|webp|svg|ico)$/.test(f));
const dirAlt = ASSET_DIRS.join('|');

// "/pads/x.webp" -> "https://host/pads/x.webp" wherever it appears (HTML, CSS, JS, JSON-LD).
const absAssets = (s) => s
  .replace(new RegExp(`https://southerngarage\\.com/(?=(?:${dirAlt})/)`, 'g'), BASE + '/')
  .replace(new RegExp(`(^|["'(=,\\s])/(?=(?:${dirAlt})/)`, 'g'), `$1${BASE}/`)
  .replace(new RegExp(`(["'(=])/(${ROOT_FILES.map((f) => f.replace(/\./g, '\\.')).join('|')})(?=["')?])`, 'g'), `$1${BASE}/$2`)
  // Picture files that sit in a folder that also holds pages (the guide covers in /blog/).
  .replace(/(https:\/\/southerngarage\.com|(?<=^|["'(=,\s]))\/((?:[\w-]+\/)+[\w.-]+\.(?:webp|png|jpe?g|svg|gif|avif))(?=["')?\s,]|$)/g,
    (m, host, rel) => (existsSync(join(DIST, rel)) ? `${BASE}/${rel}` : m));

// GHL page paths have no trailing slash: "/financing/#calc" -> "/financing#calc".
const ghlLinks = (html) => html.replace(/href="(\/[^"#?]*?)\/((?:[#?][^"]*)?)"/g, (m, p, tail) => `href="${p || '/'}${tail}"`.replace('href="/#', 'href="/#'));

const css = absAssets(readFileSync(join(DIST, 'assets/site.css'), 'utf8'));
const js = (name) => absAssets(readFileSync(join(DIST, 'assets', name), 'utf8')).replace(/<\/script/gi, '<\\/script');

// GoHighLevel wraps a Custom Code element in section > row > column boxes that
// carry a max width and padding. This clears those boxes for this page only, so
// the site runs edge to edge exactly as built.
// The page's own body rule, re-applied to the wrapper: GoHighLevel sets its own
// font and line height on <body>, and everything on the site inherits from here.
const bodyRule = css.match(/(?:^|[}\n])body\{([^}]*)/)[1].replace(/overflow-x:[^;]*;?/, '');
// Goes BEFORE the site stylesheet: undoes GHL class names that collide with ours
// without outranking the site's own rules.
const SHIM_PRE = ':where(#sg-site) .drawer{display:block}';
const SHIM_CSS = `
#sg-site{${bodyRule};display:block;width:100%;max-width:none;margin:0;padding:0;text-align:left;overflow:visible}
:where(#sg-site) p+p{margin-top:0}
html.sg-ghl{overflow-x:visible!important}
html.sg-ghl body{overflow-x:clip!important;margin:0!important}
`.trim();
const SHIM_JS = `(function(){try{
var d=document,r=d.getElementById('sg-site');d.documentElement.classList.add('js','sg-ghl');
var P=[['max-width','none'],['width','100%'],['min-width','0'],['padding','0'],['margin','0'],['border','0'],['background','transparent'],['box-shadow','none'],['overflow','visible'],['transform','none'],['filter','none'],['display','block'],['opacity','1'],['animation','none'],['min-height','0'],['height','auto']];
for(var n=r.parentElement;n&&n!==d.body;n=n.parentElement){for(var i=0;i<P.length;i++)n.style.setProperty(P[i][0],P[i][1],'important');}
}catch(e){}})();`;

const pick = (re, s, i = 1) => (s.match(re) || [])[i] || '';
const unesc = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

function pages(dir = DIST, acc = []) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) pages(p, acc);
    else if (f === 'index.html') acc.push(p);
  }
  return acc;
}

function convert(file) {
  const html = readFileSync(file, 'utf8');
  const rel = relative(DIST, dirname(file)).split('\\').join('/');
  const path = rel ? `/${rel}` : '/';
  const head = html.slice(0, html.indexOf('</head>'));
  const title = unesc(pick(/<title>([\s\S]*?)<\/title>/, head));
  const desc = unesc(pick(/<meta name="description" content="([^"]*)"/, head));
  const noindex = /<meta name="robots" content="[^"]*noindex/.test(head);
  // GoHighLevel pages carry no canonical tag of their own. The page's own address (one form, no trailing slash) is taken
  // from the build and added to <head> when the page loads, unless a canonical is already there. Hidden pages get none.
  const canonical = noindex ? '' : pick(/<link rel="canonical" href="([^"]*)"/, head);
  // The same goes for the robots tag: GoHighLevel's page head has none. A page that is hidden in the build gets "noindex" here as a
  // second lock (the first is the page's own "hide from search" setting in GoHighLevel); every other page allows the large
  // picture preview in search results. Neither is added when the page head already carries a robots tag.
  const robotsWant = noindex ? 'noindex,follow' : 'index,follow,max-image-preview:large';
  const canonJS = `<script>(function(){try{var d=document,h=d.head;if(!h)return;${canonical ? `if(!h.querySelector('link[rel="canonical"]')){var l=d.createElement('link');l.rel='canonical';l.href=${JSON.stringify(canonical)};h.appendChild(l);}` : ''}if(!h.querySelector('meta[name="robots"]')){var m=d.createElement('meta');m.name='robots';m.content=${JSON.stringify(robotsWant)};h.appendChild(m);}}catch(e){}})();</script>`;
  // The picture shown when the page is shared (Facebook, iMessage, Slack). Those services do not run scripts, so it cannot be
  // added from inside the paste: it goes in the page's own settings in GoHighLevel, from the "Social image" column of pages.csv.
  const social = absAssets(`"${pick(/<meta property="og:image" content="([^"]*)"/, head)}"`).slice(1, -1);
  const ld = (head.match(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g) || []).map(absAssets);
  const bodyOpen = html.match(/<body([^>]*)>/);
  const bodyClass = pick(/class="([^"]*)"/, bodyOpen[1]).trim();
  let body = html.slice(html.indexOf(bodyOpen[0]) + bodyOpen[0].length, html.lastIndexOf('</body>'));

  // the config line carries the webhook; everything else in it stays as built
  body = body.replace(/<script>window\.SG_CONFIG=(\{[\s\S]*?\})<\/script>/, (m, json) => {
    const cfg = JSON.parse(json);
    cfg.webhook = WEBHOOK;
    if (DEALER_WEBHOOK && path === '/dealer-program') cfg.dealerWebhook = DEALER_WEBHOOK;
    if (POPUP_WEBHOOK) cfg.popup = { ...cfg.popup, webhook: POPUP_WEBHOOK, ...(POPUP_SOURCE ? { source: POPUP_SOURCE } : {}) };
    return `<script>window.SG_CONFIG=${JSON.stringify(cfg).replace(/</g, '\\u003c')}</script>`;
  });
  // external scripts become inline, in the same order
  // (the build adds "?v=<hash>" to script addresses; the paste carries the script itself, so the hash is dropped)
  body = body.replace(/<script src="\/assets\/([a-z0-9-]+\.js)(?:\?v=[0-9a-f]+)?" defer><\/script>/g, (m, name) => `<script>\n${js(name)}\n</script>`);
  // a script or stylesheet still pointing at /assets/ would be a dead file on GoHighLevel: stop instead of writing a broken page
  const left = body.match(/<(?:script|link)[^>]+(?:src|href)="\/assets\/[^"]*"/);
  if (left) throw new Error(`${path}: not packed into the paste file: ${left[0]}`);
  body = ghlLinks(absAssets(body));

  const slug = rel ? rel.replace(/\//g, '__') : 'home';
  const block = [
    `<!-- Southern Garage Co. | page path: ${path} | paste this whole file into ONE Custom Code element -->`,
    `<div id="sg-site"${bodyClass ? ` class="${bodyClass}"` : ''}>`,
    `<style>\n${SHIM_PRE}\n${css}\n${SHIM_CSS}\n</style>`,
    `<script>${SHIM_JS}</script>`,
    ...(canonJS ? [canonJS] : []),
    body.trim(),
    ...ld,
    `</div>`,
  ].join('\n');
  return { path, slug, title, desc, noindex, canonical, social, block };
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, 'pages'), { recursive: true });
const rows = [];
for (const f of pages()) {
  const p = convert(f);
  if (ONLY && !ONLY.includes(p.path === '/' ? '/' : p.path + '/') && !ONLY.includes(p.path)) continue;
  writeFileSync(join(OUT, 'pages', `${p.slug}.txt`), p.block);
  rows.push(p);
}
const depth = (p) => (p.path === '/' ? 0 : p.path.split('/').length - 1);
rows.sort((a, b) => depth(a) - depth(b) || a.path.localeCompare(b.path));
const q = (s) => `"${String(s).replace(/"/g, '""')}"`;
writeFileSync(join(OUT, 'pages.csv'), ['GHL page path,Paste file,SEO title,SEO description,Hide from search,Canonical,Social image',
  ...rows.map((p) => [p.path, `pages/${p.slug}.txt`, p.title, p.desc, p.noindex ? 'yes' : 'no', p.canonical, p.social].map(q).join(','))].join('\n') + '\n');
// For GoHighLevel's own search settings: the robots.txt text, and the full list of addresses that belong in the sitemap
// (hidden pages left out). GoHighLevel writes its own robots.txt and sitemap.xml, so these two files are the text to match.
// (GoHighLevel serves one /sitemap.xml of its own and has no /api/ relay; the sitemap index is for the Cloudflare build.)
writeFileSync(join(OUT, 'robots.txt'), readFileSync(join(DIST, 'robots.txt'), 'utf8').replace('/sitemap-index.xml', '/sitemap.xml'));
writeFileSync(join(OUT, 'sitemap-addresses.txt'), rows.filter((p) => !p.noindex && p.path !== '/404.html').map((p) => p.canonical).join('\n') + '\n');
// Old addresses that must forward (301) to their new page, for GoHighLevel's Settings > URL Redirects. An old path that
// keeps its address on the new site (for example /about) needs no redirect and is left out.
const noSlash = (u) => (u.length > 1 && u.endsWith('/') ? u.slice(0, -1) : u);
const live = new Set(rows.map((p) => p.path));
writeFileSync(join(OUT, 'redirects.csv'), ['Old path,New path,Type', ...REDIRECTS.filter(([a]) => !live.has(noSlash(a))).map(([a, b]) => [a, noSlash(b), '301'].map(q).join(','))].join('\n') + '\n');
writeFileSync(join(OUT, 'START-HERE.txt'), `SOUTHERN GARAGE CO. - GOHIGHLEVEL PASTE FILES

What is in this folder
  pages/      one .txt file per page. Each file is the whole page: design (CSS),
              content and behaviour (JavaScript) are all inside it. One paste per page.
  pages.csv   the list: which file goes on which page path, with the SEO title and
              description to type into that page's settings, whether it is hidden
              from search, its canonical address (already inside the paste file) and
              the picture to set as the page's social sharing image.
  redirects.csv   old page addresses and the new page each one forwards to (301).
  robots.txt  the text for the site's robots.txt setting in GoHighLevel.
  sitemap-addresses.txt   every address that belongs in the sitemap. Hidden pages
              and old addresses that now forward are not in it.

Put a page live (do the home page first: pages/home.txt)
  1. In GoHighLevel open your website and add a NEW blank page. Give it a test
     path first, for example  new-home , so the current site is untouched.
  2. Add one section, full width, one column. Drop in ONE "Custom Code"
     (Custom JS / HTML) element. Remove any GHL header, menu or footer from the
     page: the paste has its own.
  3. Open the .txt file, select all, copy. Open the element's code editor, paste, save.
  4. Page settings > SEO: copy the title and description for that page from pages.csv.
     If the settings offer a canonical address and a social sharing image, fill them
     from the same row. A row marked "Hide from search: yes" must be hidden there too.
  5. Save, publish, open the test address on your phone and your computer.
     Send yourself one test quote and check it lands in GoHighLevel.
  6. Happy with it? Change the page path to the real one from pages.csv
     (the home page becomes the site's home page).

Rules that keep it working
  - One Custom Code element per page, and nothing else on the page. Do not keep the
    old quiz, popup or banner blocks on the same page: the new page already has them
    and two copies will clash.
  - Menu links point at the page paths in pages.csv (for example /financing). A link
    only works once that page exists at that path.
  - Pictures, fonts and the hero video load from:
    ${BASE}
    If that address ever changes, the files need to be regenerated.
`);
console.log(`${rows.length} paste files -> ${OUT}`);
console.log(`assets from ${BASE}`);
console.log(`quote webhook ${WEBHOOK ? 'set' : 'BLANK (form shows the call-us fallback)'}; popup webhook ${POPUP_WEBHOOK ? 'set' : 'same as quote'}`);
console.log(`home block ${(rows.find((p) => p.path === '/')?.block.length / 1024 || 0).toFixed(0)} KB`);
