// Cloudflare Pages output: turns the built site (dist/) into the folder Cloudflare serves (cf/).
//
//   node build.mjs && node tools/cf.mjs        (Cloudflare Pages: root directory southern-garage-site, output directory cf)
//
// Why a second step: the site's canonical addresses have no trailing slash (https://southerngarage.com/steel-buildings/30x40).
// Cloudflare Pages serves "30x40.html" at exactly that address, and would redirect "30x40/index.html" to ".../30x40/".
// So every page is written as a flat .html file and every internal link loses its trailing slash: the address in the link,
// the address served, the canonical and the sitemap are then the same string, with no redirect in between.
//
// It also writes _redirects (the old GoHighLevel addresses, one hop each, from src/redirects.json), _headers (security and
// caching), and points the three forms at the lead relay on the same host (functions/api/lead.js). No webhook address is
// written anywhere: the relay reads it from an encrypted secret in the Cloudflare project.
//
// Nothing here publishes anything. It only writes the cf/ folder.
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, statSync, copyFileSync, existsSync } from 'node:fs';
import { join, dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(root, 'dist'), OUT = join(root, process.env.CF_OUT || 'cf');
if (!existsSync(join(SRC, 'index.html'))) throw new Error('cf: run node build.mjs first (dist/index.html is missing)');
rmSync(OUT, { recursive: true, force: true });

const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk(SRC);
// every page address the build made: "/" and "/a/b" (no trailing slash)
const pages = new Set(files.filter((f) => f.endsWith(`${sep}index.html`) || f === join(SRC, 'index.html')).map((f) => '/' + relative(SRC, dirname(f)).split(sep).join('/')).map((p) => (p === '/.' || p === '/' ? '/' : p)));

// "/a/b/" -> "/a/b" for links to our own pages; the home page stays "/". Anything else is left exactly as written.
const strip = (href) => { const m = href.match(/^(\/[^?#]*?)\/([?#].*)?$/); if (!m) return href; return pages.has(m[1]) ? m[1] + (m[2] || '') : href; };
let relinked = 0, cfgSet = 0;
const fixHtml = (html, path) => {
  html = html.replace(/(\s(?:href|action|data-href)=")(\/[^"]*)"/g, (all, a, h) => { const n = strip(h); if (n !== h) relinked++; return `${a}${n}"`; });
  // the forms post to the relay on whatever host the page is on (production or a preview address), so it is always same-origin
  html = html.replace(/<script>window\.SG_CONFIG=(\{[\s\S]*?\})<\/script>/, (all, cfg) => { cfgSet++;
    return `<script>window.SG_CONFIG=${cfg};(function(c,o){c.webhook=o+"/api/lead?f=quote";c.popup=Object.assign({},c.popup,{webhook:o+"/api/lead?f=popup"});${path === '/dealer-program' ? 'c.dealerWebhook=o+"/api/lead?f=dealer";' : ''}})(window.SG_CONFIG,location.origin)</script>`; });
  return html; };

let nPages = 0, nAssets = 0;
for (const f of files) {
  const rel = relative(SRC, f).split(sep).join('/');
  if (rel === '_redirects' || rel === '_headers') continue;
  let to = rel, path = null;
  if (rel === 'index.html') path = '/';
  else if (rel.endsWith('/index.html')) { path = '/' + rel.slice(0, -'/index.html'.length); to = rel.slice(0, -'/index.html'.length) + '.html'; }
  mkdirSync(dirname(join(OUT, to)), { recursive: true });
  if (rel.endsWith('.html')) { writeFileSync(join(OUT, to), fixHtml(readFileSync(f, 'utf8'), path)); if (path) nPages++; }
  else if (/\.(js|json)$/.test(rel)) { writeFileSync(join(OUT, to), readFileSync(f, 'utf8').replace(/(["'])(\/[a-z0-9][a-z0-9\/-]*)\/((?:[?#][^"']*)?)\1/g, (all, q, p, tail) => (pages.has(p) ? `${q}${p}${tail}${q}` : all))); nAssets++; }
  else { copyFileSync(f, join(OUT, to)); nAssets++; }
}

// Old GoHighLevel addresses, one hop each. A target must be a page this build made, or the build stops.
const redirects = JSON.parse(readFileSync(join(root, 'src', 'redirects.json'), 'utf8'));
for (const r of redirects) { if (!pages.has(r.to)) throw new Error(`cf: redirect target is not a page: ${r.from} -> ${r.to}`); if (pages.has(r.from)) throw new Error(`cf: redirect source is a live page: ${r.from}`); }
writeFileSync(join(OUT, '_redirects'), `# Old addresses from the GoHighLevel site, one hop each. Source: src/redirects.json\n${redirects.map((r) => `${r.from} ${r.to} 301`).join('\n')}\n`);

// Security and caching. HSTS is set without "preload" on purpose: preload is close to permanent and covers every subdomain.
writeFileSync(join(OUT, '_headers'), `/*
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: SAMEORIGIN
  Permissions-Policy: camera=(), microphone=(), geolocation=()

/fonts/*
  Cache-Control: public, max-age=31536000, immutable

/covers/*
  Cache-Control: public, max-age=2592000

/layouts/*
  Cache-Control: public, max-age=2592000

/pads/*
  Cache-Control: public, max-age=2592000

/preview/*
  X-Robots-Tag: noindex

/api/*
  X-Robots-Tag: noindex
  Cache-Control: no-store
`);

if (cfgSet !== nPages + 1 && cfgSet !== nPages) console.log(`cf: note, ${cfgSet} pages carry the form settings out of ${nPages}`);
console.log(`cf: ${nPages} pages, ${nAssets} other files, ${relinked} links made slash-less, ${redirects.length} redirects -> ${relative(root, OUT)}/`);
