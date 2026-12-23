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
// Cloudflare Turnstile's SITE key (the public half; it is meant to be in the page). It comes from the build variable
// TURNSTILE_SITE_KEY and is never written in the repository. With no variable the forms carry no check, exactly as before.
// The SECRET key is only ever read by functions/api/lead.js, on the server, from an encrypted Cloudflare secret.
const TS_KEY = /^[0-9A-Za-z_-]{10,80}$/.test(process.env.TURNSTILE_SITE_KEY || '') ? process.env.TURNSTILE_SITE_KEY : '';
if (process.env.TURNSTILE_SITE_KEY && !TS_KEY) throw new Error('cf: TURNSTILE_SITE_KEY does not look like a Turnstile site key');
const fixHtml = (html, path) => {
  html = html.replace(/(\s(?:href|action|data-href)=")(\/[^"]*)"/g, (all, a, h) => { const n = strip(h); if (n !== h) relinked++; return `${a}${n}"`; });
  // the forms post to the relay on whatever host the page is on (production or a preview address), so it is always same-origin
  html = html.replace(/<script>window\.SG_CONFIG=(\{[\s\S]*?\})<\/script>/, (all, cfg) => { cfgSet++;
    return `<script>window.SG_CONFIG=${cfg};(function(c,o){c.webhook=o+"/api/lead?f=quote";c.popup=Object.assign({},c.popup,{webhook:o+"/api/lead?f=popup"});${path === '/dealer-program' ? 'c.dealerWebhook=o+"/api/lead?f=dealer";' : ''}c.touch=o+"/api/touch";${TS_KEY ? `c.turnstile=${JSON.stringify(TS_KEY)};` : ''}})(window.SG_CONFIG,location.origin)</script>`; });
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
// Pictures (every folder, matched by file type): the browser keeps one for a day without asking, and for a week after that
// shows its copy at once while it checks for a newer one in the background. A remade picture therefore reaches a returning
// visitor within a day, and nobody waits on a picture they already have. They are not "cached for a year" like /assets/*,
// because a picture keeps its name when it is remade and several are addressed by script, so they carry no fingerprint.
// /assets/* comes AFTER the picture rules and first drops their header ("! Cache-Control"): two matching rules would
// otherwise be joined into one conflicting header (Cloudflare Pages joins, it does not override).
const PIC_EXT = ['webp', 'avif', 'jpg', 'jpeg', 'png', 'svg', 'ico', 'gif', 'mp4', 'webm'], PIC_CACHE = 'public, max-age=86400, stale-while-revalidate=604800';
{ const other = files.map((f) => relative(SRC, f).split(sep).join('/')).filter((r) => /\.(bmp|tiff?|mov|ogv|heic)$/i.test(r)); if (other.length) throw new Error(`cf: a media file type has no cache rule: ${other[0]}`); }
// Cloudflare also serves every build at <project>.pages.dev. Those copies are told to stay out of search engines, so only
// southerngarage.com is ever indexed (the rule names the pages.dev host, so it never applies on the real domain).
writeFileSync(join(OUT, '_headers'), `/*
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: SAMEORIGIN
  Permissions-Policy: camera=(), microphone=(), geolocation=()

https://:project.pages.dev/*
  X-Robots-Tag: noindex

${PIC_EXT.map((x) => `/*.${x}\n  Cache-Control: ${PIC_CACHE}`).join('\n\n')}

/assets/*
  ! Cache-Control
  Cache-Control: public, max-age=31536000, immutable

/fonts/*
  Cache-Control: public, max-age=31536000, immutable

/preview/*
  X-Robots-Tag: noindex

/api/*
  X-Robots-Tag: noindex
  Cache-Control: no-store
`);

// /assets/* is cached for a year and never re-checked (the rule above), so every page must ask for its scripts and styles by
// fingerprint (?v=<hash>). A file asked for by its bare name would stay stale in browsers for a year: stop the build instead.
{ const bare = new Set(); for (const f of walk(OUT).filter((x) => x.endsWith('.html'))) for (const m of readFileSync(f, 'utf8').matchAll(/(?:src|href)="(\/assets\/[^"?]+)"/g)) bare.add(m[1]);
  if (bare.size) throw new Error(`cf: asset(s) linked without a fingerprint, but /assets/* is cached for a year: ${[...bare].join(', ')}`); }

// IndexNow (Bing, Yandex and others): the key must be served as /<key>.txt. It comes from the build variable INDEXNOW_KEY and
// is written only into the output folder. tools/indexnow.mjs sends the changed addresses; nothing is sent from here.
const INKEY = process.env.INDEXNOW_KEY || '';
if (INKEY) { if (!/^[0-9A-Za-z-]{8,128}$/.test(INKEY)) throw new Error('cf: INDEXNOW_KEY must be 8 to 128 letters, digits or dashes'); writeFileSync(join(OUT, `${INKEY}.txt`), INKEY); }

// The sitemaps must list exactly the addresses this folder serves, slash-less, one hop.
{ const xml = (n) => readFileSync(join(OUT, n), 'utf8'), locs = (t) => [...t.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const kids = locs(xml('sitemap-index.xml')), origin = 'https://southerngarage.com';
  if (xml('sitemap.xml') !== xml('sitemap-index.xml')) throw new Error('cf: /sitemap.xml must serve the sitemap index');
  for (const k of kids) for (const u of locs(xml(k.replace(origin + '/', '')))) { const p = u.replace(origin, '') || '/'; if (!pages.has(p)) throw new Error(`cf: sitemap lists an address that is not served: ${u}`); } }

if (cfgSet !== nPages + 1 && cfgSet !== nPages) console.log(`cf: note, ${cfgSet} pages carry the form settings out of ${nPages}`);
console.log(`cf: ${nPages} pages, ${nAssets} other files, ${relinked} links made slash-less, ${redirects.length} redirects -> ${relative(root, OUT)}/`);
console.log(`cf: form check ${TS_KEY ? 'ON (Turnstile site key from the build variable)' : 'off (no TURNSTILE_SITE_KEY)'}; IndexNow key file ${INKEY ? 'written' : 'not written (no INDEXNOW_KEY)'}`);
