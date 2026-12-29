// Build check: reads every built page in dist/ and stops (exit code 1) if something that must never ship is there.
//
//   node build.mjs && node tools/verify.mjs
//
// What it checks, on every page:
//   - the Google review count is the one in the site data, everywhere (owner, Dec 19 2026: "345+ ... very very consistent")
//   - wording that is not allowed on the site, and anything that looks like a lead webhook address
//   - the site's own phone number is on the page
//   - structured data parses; every picture has a description; every internal link goes to a page or file that exists
// and on every page Google may index:
//   - exactly one title, one description, one main heading and one canonical address, and the canonical is the page's address
//   - no two pages share a title or a description
//   - the sitemap lists exactly those pages
// and, since Dec 22 2026 (the block near the end of this file):
//   - a form can only count a lead after the server said yes (no ".catch(done)"), and sends its event id, first/last touch
//     and the form guard's fields; the dealer form never fires the buyer events
//   - track.js keeps the first and last touch with every click id, in localStorage and a 90-day cookie, with one pixel
//   - the sitemap index and its six lists are valid XML, list every indexable page once, with a real date on every line
//   - every redirect is one hop to a live page
//   - no rating markup, no "Mississippi" as a place served, one connected structured-data graph per page
//   - no webhook address, access token or key anywhere in the source, the functions, the tools or the built site
import { contentPrint } from './contentprint.mjs';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RATING } from '../src/proof.mjs';
import { SITE } from '../src/data.mjs';

const DIST = process.env.VERIFY_DIR || join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const pathOf = (f) => { const r = relative(DIST, f).split(sep).join('/'); return r === 'index.html' ? '/' : '/' + r.replace(/\/index\.html$/, '').replace(/\.html$/, ''); };
const files = walk(DIST).filter((f) => f.endsWith('.html'));
const BANNED = [[/\b20[- ]year\b/i, '20-year (the warranty is 15-year)'], [/gadsden\s+hwy/i, 'the old Birmingham address'], [/barndominium/i, 'barndominium'], [/NEEDS PRICE|\bTBD\b|\bTODO\b/, 'a placeholder'],
  [/guaranteed best price/i, 'a best-price guarantee'], [/poured by us/i, '"poured by us" (Claims Ledger, Dec 28 2026)'], [/\bone crew\b/i, '"one crew" (Claims Ledger, Dec 28 2026)'], [/\blimited[- ]time\b|\bhurry\b|\bact now\b/i, 'fake urgency'], [new RegExp(['lead' + 'connectorhq\\.com', 'hooks\\.zap' + 'ier\\.com', 'msgsndr\\.com/hooks'].join('|'), 'i'), 'a webhook address'], [/lorem ipsum/i, 'filler text']];
const count = String(RATING.count), tel = SITE.phoneHref;
const errs = [], add = (p, m) => errs.push(`${p}  ${m}`);
const titles = new Map(), descs = new Map(), indexable = new Set();
const exists = (p) => { const c = p.replace(/[?#].*$/, ''); if (c === '/' || c === '') return true; const t = join(DIST, c); return (existsSync(t) && (statSync(t).isFile() || existsSync(join(t, 'index.html')))) || existsSync(t.replace(/\/$/, '') + '.html'); };

for (const f of files) { const h = readFileSync(f, 'utf8'), p = pathOf(f), text = h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ');
  for (const m of h.matchAll(/(\d{3,4}\+?)\s+(?:Google\s+)?reviews\b/gi)) if (m[1] !== count) add(p, `review count "${m[0]}" is not ${count}`);
  for (const m of h.matchAll(/"reviewCount":\s*"?(\d+)/g)) add(p, `structured data carries a review count (${m[1]}); the site does not mark up its own rating`);
  for (const [re, what] of BANNED) if (re.test(text) || (what === 'a webhook address' && re.test(h))) add(p, `contains ${what}`);
  if (p !== '/404' && !h.includes(`href="${tel}"`)) add(p, 'the phone number link is missing');
  for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { try { JSON.parse(m[1]); } catch (e) { add(p, 'structured data does not parse'); } }
  for (const m of h.matchAll(/<img\b[^>]*>/g)) if (!/\salt="/.test(m[0])) add(p, `picture with no description: ${m[0].slice(0, 80)}`);
  for (const m of h.matchAll(/\s(?:href|src)="(\/[^"]*)"/g)) if (!exists(m[1])) add(p, `link to nothing: ${m[1]}`);
  const noindex = /<meta name="robots" content="[^"]*noindex/.test(h);
  if (noindex || p === '/404') continue;
  indexable.add(p);
  const head = h.slice(0, h.indexOf('</head>')), n = (re, where = h) => (where.match(re) || []).length;
  const title = (head.match(/<title>([^<]*)<\/title>/) || [])[1] || '', desc = (h.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
  if (n(/<title>/g, head) !== 1 || !title) add(p, 'needs exactly one title');
  if (n(/<meta name="description"/g) !== 1 || !desc) add(p, 'needs exactly one description');
  if (n(/<h1[\s>]/g) !== 1) add(p, `has ${n(/<h1[\s>]/g)} main headings, needs one`);
  const canon = [...h.matchAll(/<link rel="canonical" href="([^"]*)"/g)].map((m) => m[1]);
  if (canon.length !== 1 || canon[0] !== `${SITE.domain}${p === '/' ? '/' : p}`) add(p, `canonical is ${JSON.stringify(canon)}`);
  titles.set(title, [...(titles.get(title) || []), p]); descs.set(desc, [...(descs.get(desc) || []), p]); }
for (const [t, ps] of titles) if (ps.length > 1) add(ps.join(' , '), `share the title "${t}"`);
for (const [d, ps] of descs) if (ps.length > 1) add(ps.join(' , '), `share the description "${d.slice(0, 60)}…"`);
// /sitemap.xml now serves the sitemap index; the pages themselves are listed in the six sitemap-*.xml files beside it.
const sm = readdirSync(DIST).filter((n) => /^sitemap-(?!index)[a-z]+\.xml$/.test(n)).flatMap((n) => [...readFileSync(join(DIST, n), 'utf8').matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1].replace(SITE.domain, '') || '/'));
for (const p of sm) if (!indexable.has(p)) add(p, 'is in the sitemap but is hidden from Google or missing');
for (const p of indexable) if (!sm.includes(p)) add(p, 'can be indexed but is not in the sitemap');
for (const need of ['robots.txt', 'sitemap.xml']) if (!existsSync(join(DIST, need))) add('/' + need, 'is missing');

// ================= Added Dec 22 2026: tracking, lead relay, sitemaps, redirects, claims, secrets =================
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = (f) => (existsSync(join(ROOT, f)) ? readFileSync(join(ROOT, f), 'utf8') : '');
const code = (s) => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"\\])\/\/[^\n]*/g, '$1');   // the code without its comments
const must = (ok, where, msg) => { if (!ok) add(where, msg); };

// ---- 1. A form may only count a lead after the server said yes ----
{ const pop = code(src('src/popup.js')), quiz = code(src('src/quiz.js')), dealer = code(src('src/dealer.js'));
  must(pop, 'src/popup.js', 'is missing');
  must(!/\.catch\(\s*done\s*\)/.test(pop), 'src/popup.js', 'a failed send still runs done(): .catch(done) shows "sent" and counts a lead that never arrived');
  must(!/\.then\(\s*done\s*\)/.test(pop), 'src/popup.js', 'a send that came back with an error still runs done(): .then(done) does not look at the answer');
  must(/r\s*&&\s*r\.ok/.test(pop) && /function fail\s*\(/.test(pop), 'src/popup.js', 'must check the answer (r.ok) and have a fail() path that shows an error');
  { const m = pop.match(/function fail\s*\(\)\s*\{([\s\S]*?)\n\s*\}/); must(m && !/SG_TRACK\.lead|fbq\(/.test(m[1]) && /phone/i.test(m[1]), 'src/popup.js', 'fail() must show the phone number and must not count a lead'); }
  for (const [name, s] of [['src/popup.js', pop], ['src/quiz.js', quiz], ['src/dealer.js', dealer]]) {
    must(/sent\s*(!==|===)\s*true/.test(s), name, 'a lead may only be counted when the send was confirmed (done(true))');
    must(!/\.(?:catch|finally)\(\s*(?:function\s*\([^)]*\)\s*\{\s*(?:return\s+)?)?done\s*[()]/.test(s), name, 'a failed send must not run done()');
    { const m = s.match(/function fail\s*\(\)\s*\{([\s\S]*?)\n\s*\}/); must(m && /phone/i.test(m[1]) && !/SG_TRACK\.lead|fbq\(/.test(m[1]), name, 'fail() must show the phone number and must not count a lead'); }
    must(/setTimeout\([^\n]*abort\(\)[^\n]*\},\s*25000\)/.test(s), name, 'the send needs a time limit, so the form never sits on "Sending…"');
    must(/SG_TRACK\.ids\(\)/.test(s) && /tid\.event_id/.test(s), name, 'must send SG_TRACK.ids() (event_id, fbp, fbc) and reuse that event_id for its browser event');
    must(/SG_TRACK\.attr\(\)/.test(s), name, 'must send SG_TRACK.attr() (first and last touch)');
    must(/SG_GUARD\.stamp\(/.test(s), name, 'must pass its payload through SG_GUARD.stamp (hidden field + Turnstile token)');
  }
  // the dealer form is not a buyer lead
  must(/SG_TRACK\.lead\(\s*'dealer'\s*,\s*tid\.event_id/.test(dealer), 'src/dealer.js', "must report SG_TRACK.lead('dealer', tid.event_id)");
  must(!/fbq\(\s*'track'\s*,\s*'Lead'/.test(dealer) && !/generate_lead/.test(dealer), 'src/dealer.js', 'the dealer form must never fire the buyer events (Lead / generate_lead)'); }

// ---- 2. track.js: first/last touch, every click id, the right events ----
{ const raw = src('src/track.js'), t = code(raw);
  for (const k of ['sg_ft', 'sg_lt', 'gclid', 'gbraid', 'wbraid', 'gad_source', 'gad_campaignid', 'gclsrc', 'fbclid', 'msclkid', 'cq_cmp', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'landing_page', 'referrer'])
    must(t.includes(`'${k}'`) || t.includes(`${k}:`) || t.includes(`.${k}`), 'src/track.js', `does not capture ${k}`);
  must(/localStorage\.setItem/.test(t) && /document\.cookie\s*=/.test(t), 'src/track.js', 'the touches must be kept in localStorage and in a cookie');
  must(/7776000/.test(t) && /path=\//.test(t) && /SameSite=Lax/.test(t) && /Secure/.test(t), 'src/track.js', 'the cookie must be path=/; max-age=7776000; SameSite=Lax; Secure');
  must(/toISOString\(\)/.test(t), 'src/track.js', 'a touch must carry an ISO timestamp');
  must(/if \(ID && !window\.fbq\)/.test(t), 'src/track.js', 'the single-pixel guard (if (ID && !window.fbq)) is gone');
  must((t.match(/fbq\('init'/g) || []).length === 1, 'src/track.js', 'the pixel must be initialised exactly once');
  // the two outside scripts are fetched after the page has painted, never while it is drawing (owner, Dec 22 2026)
  { const at = t.indexOf('function startTags()'), end = t.indexOf('T.startTags = startTags');
    must(at > 0 && end > at, 'src/track.js', 'startTags() (the delayed loader of Tag Manager and the pixel script) is gone');
    for (const [src, what] of [["src = 'https://www.googletagmanager.com/gtm.js?id=' + GT", 'Tag Manager'], ["src = 'https://connect.facebook.net/en_US/fbevents.js'", 'the pixel script']]) {
      const i = t.indexOf(src);
      must(i > at && i < end && t.indexOf(src, i + 1) < 0 && t.split(src.slice(15, 45)).length === 2, 'src/track.js', what + ' must be fetched once, inside startTags() only (after the page has painted)'); }
    must(/setTimeout\(startTags, 2000\)/.test(t) && /addEventListener\('load', whenIdle\)/.test(t) && /TAG_EVENTS = \['pointerdown', 'touchstart', 'keydown', 'scroll', 'wheel'\]/.test(t), 'src/track.js', 'the three starts of the outside scripts (first touch, page loaded and idle, 2 s after the first frame) must all be there');
    must(t.indexOf('(function capture()') > 0 && !/startTags|tagsStarted/.test(t.slice(t.indexOf('(function capture()'), t.indexOf('(function capture()') + 1600)), 'src/track.js', 'saving the ad click (sg_ft / sg_lt) must not wait for the outside scripts'); }
  must(/'ViewContent'/.test(t) && /'InitiateCheckout'/.test(t), 'src/track.js', 'ViewContent and InitiateCheckout are missing');
  must(/dealer \? 'SubmitApplication' : 'Lead'/.test(t) && /dealer \? 'dealer_application' : 'generate_lead'/.test(t), 'src/track.js', 'a dealer application must go to SubmitApplication / dealer_application, never Lead / generate_lead');
  must((t.match(/'Lead'/g) || []).length === 1, 'src/track.js', 'Lead must be fired from one place only');
  // money rule: nothing in the browser may turn a price into an event value
  must(!/value\s*[:=][^;\n]*(price|PRICES|\$\d)/i.test(t), 'src/track.js', 'an event value is built from a price; only a flat or profit-based number may be a value');
  // every page loads the fingerprinted file
  for (const f of files) { const h = readFileSync(f, 'utf8'); const bare = [...h.matchAll(/(.{0,9})\/assets\/[A-Za-z0-9_.-]+\.(?:json|js|css)(?![A-Za-z0-9])(?!\?v=[0-9a-f]{10})/g)].filter((m) => !/indexOf\('$/.test(m[1])); if (bare.length) { add(pathOf(f), `asks for ${bare[0][0].slice(bare[0][1].length)} without its ?v= fingerprint (assets are cached for a year)`); break; } }
  for (const f of files) { const h = readFileSync(f, 'utf8'); if (/"\/assets\/(track|guard)\.js"/.test(h)) { add(pathOf(f), 'loads track.js or guard.js without its ?v= fingerprint'); break; } }
  for (const f of files) { const h = readFileSync(f, 'utf8'); if (!/"\/assets\/track\.js\?v=[0-9a-f]{10}"/.test(h) || !/"\/assets\/guard\.js\?v=[0-9a-f]{10}"/.test(h)) { add(pathOf(f), 'does not load the fingerprinted track.js and guard.js'); break; } } }

// ---- 3. the lead relay ----
{ const raw = src('functions/api/lead.js'), l = code(raw);
  must(/sg_leave_blank/.test(l) && /turnstile\/v0\/siteverify/.test(l) && /TURNSTILE_SECRET_KEY/.test(l), 'functions/api/lead.js', 'the hidden-field check or the Turnstile check is missing');
  must(/waitUntil/.test(l) && /event_id/.test(l) && /SHA-256/.test(l), 'functions/api/lead.js', 'Meta must be reported in the background (waitUntil) with the browser event_id and SHA-256 hashed details');
  must(/'SubmitApplication' : 'Lead'/.test(l), 'functions/api/lead.js', 'a dealer application must be reported as SubmitApplication');
  must(!/value\s*[:=][^;\n]*lead\./.test(l), 'functions/api/lead.js', 'an event value is read from the lead; it may only be the flat META_LEAD_VALUE');
  must(!/access_token=/.test(l), 'functions/api/lead.js', 'the Meta token must not travel in an address'); }

// ---- 4. sitemaps: one index, six lists, every indexable page exactly once, a real date on every line ----
{ const KIDS = ['sitemap-core.xml', 'sitemap-states.xml', 'sitemap-towns.xml', 'sitemap-sizes.xml', 'sitemap-bundles.xml', 'sitemap-guides.xml'];
  const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})$/;
  const read = (n) => (existsSync(join(DIST, n)) ? readFileSync(join(DIST, n), 'utf8') : null);
  // a small well-formedness check: declaration, one root, every tag closed in order
  const wellFormed = (x, rootName) => { if (!/^<\?xml version="1\.0" encoding="UTF-8"\?>\n/.test(x)) return false; const stack = []; let rootSeen = 0;
    for (const m of x.replace(/^<\?xml[^>]*\?>/, '').matchAll(/<(\/?)([A-Za-z:]+)([^>]*?)(\/?)>/g)) { if (m[4]) continue; if (!m[1]) { if (!stack.length) { rootSeen++; if (m[2] !== rootName) return false; } stack.push(m[2]); } else if (stack.pop() !== m[2]) return false; }
    return stack.length === 0 && rootSeen === 1 && !/&(?!amp;|lt;|gt;|quot;|apos;)/.test(x); };
  const idx = read('sitemap-index.xml');
  must(idx, '/sitemap-index.xml', 'is missing');
  if (idx) {
    must(wellFormed(idx, 'sitemapindex'), '/sitemap-index.xml', 'is not valid XML');
    must(read('sitemap.xml') === idx, '/sitemap.xml', 'must serve the same sitemap index (the address search engines already know)');
    const listed = [...idx.matchAll(/<sitemap><loc>([^<]*)<\/loc><lastmod>([^<]*)<\/lastmod><\/sitemap>/g)];
    must(listed.length === KIDS.length && KIDS.every((k) => listed.some((m) => m[1] === `${SITE.domain}/${k}`)), '/sitemap-index.xml', `must list exactly the six sitemaps: ${KIDS.join(', ')}`);
    for (const m of listed) must(ISO.test(m[2]) && !isNaN(Date.parse(m[2])), '/sitemap-index.xml', `bad lastmod "${m[2]}"`);
    const all = [];
    for (const k of KIDS) { const x = read(k); if (!x) { add('/' + k, 'is missing'); continue; }
      must(wellFormed(x, 'urlset'), '/' + k, 'is not valid XML');
      const rows = [...x.matchAll(/<url><loc>([^<]*)<\/loc><lastmod>([^<]*)<\/lastmod><\/url>/g)];
      must(rows.length === (x.match(/<url>/g) || []).length && rows.length > 0, '/' + k, 'every <url> needs a <loc> and a <lastmod>');
      for (const r of rows) { const p = r[1].replace(SITE.domain, '') || '/'; all.push(p);
        if (!ISO.test(r[2]) || isNaN(Date.parse(r[2])) || Date.parse(r[2]) > Date.now() + 864e5) add(p, `sitemap lastmod "${r[2]}" is not a real ISO-8601 date`);
        if (/\/preview\//.test(p) || !indexable.has(p)) add(p, `is in ${k} but is hidden from Google or missing`); } }
    for (const p of indexable) { const n = all.filter((q) => q === p).length; if (n !== 1) add(p, `is in the child sitemaps ${n} times, needs exactly once`); }
  }
  const ledger = src('src/lastmod.json'); must(ledger, 'src/lastmod.json', 'is missing: run node build.mjs and commit it (it holds each page\'s last-changed date)');
  // the ledger, the pages and the sitemaps must agree: same fingerprint as the built page, same date as the sitemap line
  // (on a build server a page whose ledger line was not committed is dated with the commit's date by build.mjs, so the
  //  fingerprint and date comparisons run on a developer's machine only; a missing or stray line fails everywhere)
  const onServer = !!(process.env.CF_PAGES || process.env.CI);
  if (ledger && !process.env.SG_HERO && !process.env.SG_TOWN) { let L = {}; try { L = JSON.parse(ledger); } catch (e) { add('src/lastmod.json', 'does not parse'); }
    const dates = new Map(); for (const k of KIDS) for (const r of (read(k) || '').matchAll(/<url><loc>([^<]*)<\/loc><lastmod>([^<]*)<\/lastmod><\/url>/g)) dates.set(r[1].replace(SITE.domain, '') || '/', r[2]);
    for (const f of files) { const p = pathOf(f); if (!indexable.has(p)) continue; const key = p === '/' ? '/' : p + '/', e = L[key];
      if (!e) { add(p, 'has no entry in src/lastmod.json (run node build.mjs and commit the file)'); continue; }
      if (onServer) continue;
      if (e.hash !== contentPrint(readFileSync(f, 'utf8'))) add(p, 'changed since src/lastmod.json was written (run node build.mjs and commit the file)');
      if (dates.get(p) !== e.lastmod) add(p, `sitemap date ${dates.get(p)} is not the ledger's ${e.lastmod}`); }
    for (const k of Object.keys(L)) if (!indexable.has(k.length > 1 ? k.replace(/\/$/, '') : k)) add('src/lastmod.json', `lists ${k}, which is not an indexable page`); }
  const rb = read('robots.txt') || '';
  must(/Sitemap: https:\/\/southerngarage\.com\/sitemap-index\.xml/.test(rb), '/robots.txt', 'must point at /sitemap-index.xml');
  for (const b of ['Googlebot', 'Bingbot', 'Applebot', 'OAI-SearchBot', 'OAI-AdsBot', 'GPTBot', 'PerplexityBot', 'Perplexity-User', 'ClaudeBot']) must(new RegExp(`^User-agent: ${b}$`, 'm').test(rb), '/robots.txt', `does not name ${b}`);
  must(!/^Disallow: \/\s*$/m.test(rb), '/robots.txt', 'blocks the whole site');
  // owner decision, Dec 22 2026: nothing stands between a crawler and a page. The only rule is the lead relay.
  { for (const b of ['AdsBot-Google', 'AdIdxBot', 'facebookexternalhit', 'meta-externalagent', 'Twitterbot', 'LinkedInBot']) must(new RegExp(`^User-agent: ${b}$`, 'm').test(rb), '/robots.txt', `does not name ${b}`);
    const dis = [...rb.matchAll(/^Disallow:\s*(.*)$/gm)].map((m) => m[1].trim());
    must(dis.length === 1 && dis[0] === '/api/', '/robots.txt', `keeps crawlers off ${dis.filter((d) => d !== '/api/').join(', ') || 'nothing, not even /api/'}: the only rule allowed is "Disallow: /api/"`);
    must(/^Allow: \/$/m.test(rb), '/robots.txt', 'must say "Allow: /"');
    must(rb.split(/\n\s*\n/).filter((gr) => /^User-agent:/m.test(gr)).length === 1, '/robots.txt', 'must be one group of rules, so every crawler gets the same ones');
    const names = [...rb.matchAll(/^User-agent: (.+)$/gm)].map((m) => m[1].toLowerCase()); must(new Set(names).size === names.length, '/robots.txt', 'a crawler is named twice'); } }

// ---- 5. redirects: one hop, to a page that exists, never from a page that exists ----
{ let list = []; try { list = JSON.parse(src('src/redirects.json') || '[]'); } catch (e) { add('src/redirects.json', 'does not parse'); }
  const norm = (p) => (p.length > 1 ? p.replace(/\/$/, '') : p), froms = new Map();
  for (const r of list) { const a = norm(r.from || ''), b = norm(r.to || '');
    if (!a.startsWith('/') || !b.startsWith('/')) { add('src/redirects.json', `bad entry ${JSON.stringify(r).slice(0, 80)}`); continue; }
    if (froms.has(a)) add('src/redirects.json', `${a} is redirected twice`); froms.set(a, b);
    if (a === b) add('src/redirects.json', `${a} redirects to itself`);
    if (!indexable.has(b)) add('src/redirects.json', `${a} -> ${b}: the target is not a page Google may index (a redirect must land on a live page in one hop)`);
    if (exists(a) && a !== '/') add('src/redirects.json', `${a} is a live page and a redirect source at once`); }
  for (const [a, b] of froms) if (froms.has(b)) add('src/redirects.json', `chain: ${a} -> ${b} -> ${froms.get(b)} (every redirect must be one hop)`);
  // the copy of the list that dist/_redirects is written from (src/data.mjs) must not chain either
  const dr = (existsSync(join(DIST, '_redirects')) ? readFileSync(join(DIST, '_redirects'), 'utf8') : '').split('\n').map((l) => l.trim().split(/\s+/)).filter((x) => x.length >= 2 && x[0].startsWith('/'));
  const dmap = new Map(dr.map((x) => [norm(x[0]), norm(x[1])]));
  // exact addresses here: on the trailing-slash build "/about -> /about/" is one hop, but anything that points AT "/about" is two
  const draw = new Map(dr.map((x) => [x[0], x[1]]));
  for (const [a, b] of draw) if (draw.has(b)) add('dist/_redirects', `chain: ${a} -> ${b} -> ${draw.get(b)} (every redirect must be one hop)`);
  for (const [a, b] of froms) if (dmap.get(a) !== b) add('src/redirects.json', `${a} goes to ${b} here but to ${dmap.get(a) || 'nothing'} in src/data.mjs (REDIRECTS): keep the two lists the same`);
  // the other way round, apart from the trailing-slash build's own "/about -> /about/" kind of entry
  for (const [a, b] of dmap) { if (a === b) continue; if (!froms.has(a)) add('src/data.mjs', `REDIRECTS sends ${a} to ${b}, but src/redirects.json has no such entry`); if (!indexable.has(b)) add('src/data.mjs', `REDIRECTS sends ${a} to ${b}, which is not a live page`); } }

// ---- 6. claims ledger on every page, and secrets anywhere ----
{ // an optional private list of maker names (one per line), kept OUTSIDE the repository: MAKER_NAMES_FILE=/path/to/list
  const mf = process.env.MAKER_NAMES_FILE && existsSync(process.env.MAKER_NAMES_FILE) ? readFileSync(process.env.MAKER_NAMES_FILE, 'utf8').split('\n').map((s) => s.trim()).filter((s) => s.length > 2 && !s.startsWith('#')) : [];
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const f of files) { const h = readFileSync(f, 'utf8'), p = pathOf(f), text = h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ');
    // one company phone number. Town pages also list their permit office's number (public offices, not ours); nowhere else
    // may any other number appear, and the structured data's telephone is always ours.
    { const ours = SITE.phoneHref.replace(/\D/g, '').slice(-10), town = /^\/steel-buildings\/[a-z-]+\/[a-z0-9-]+$/.test(p);
      for (const m of h.matchAll(/"telephone":"([^"]*)"/g)) if (m[1].replace(/\D/g, '').slice(-10) !== ours) add(p, `structured data carries another phone number (${m[1]})`);
      if (!town) { for (const m of h.matchAll(/href="tel:([^"]*)"/g)) if (m[1].replace(/\D/g, '').slice(-10) !== ours) add(p, `links to a phone number that is not ${SITE.phone}`);
        for (const m of text.matchAll(/\(?\b\d{3}\)?[ .-]\d{3}[ .-]\d{4}\b/g)) if (m[0].replace(/\D/g, '') !== ours) add(p, `shows a phone number that is not ${SITE.phone} (${m[0]})`); } }
    if (/\bMississippi\b(?!\s+(?:River|County))/.test(text)) add(p, 'names Mississippi (not a state the company serves); only "Mississippi River" or "Mississippi County" may appear');
    for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { if (/"aggregateRating"|"ratingValue"|"reviewCount"|"ratingCount"/.test(m[1])) add(p, 'structured data carries a rating or review count; the site does not mark up its own rating');
      try { const j = JSON.parse(m[1]); if (!Array.isArray(j['@graph']) || j['@context'] !== 'https://schema.org') add(p, 'structured data is not one @graph'); else {
      const ids = j['@graph'].map((n) => n['@id']).filter(Boolean), has = (id) => ids.includes(id);
      if (!has(`${SITE.domain}/#business`) || !has(`${SITE.domain}/#website`) || !ids.some((i) => i.endsWith('#webpage'))) add(p, 'the structured data graph is missing the business, the website or the page');
      if (new Set(ids).size !== ids.length) add(p, 'two parts of the structured data graph share an @id');
      // every {"@id": ...} pointer must point at a part that is in this graph
      { const refs = []; (function walk(x) { if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') { const k = Object.keys(x); if (k.length === 1 && k[0] === '@id') refs.push(x['@id']); else k.forEach((kk) => walk(x[kk])); } })(j['@graph']);
        for (const r of new Set(refs)) if (!has(r)) add(p, `structured data points at ${r}, which is not in the graph`); }
      for (const n of j['@graph']) if (Array.isArray(n.sameAs) && n.sameAs.some((u) => !/^https:\/\/[^\s]+\.[^\s]+/.test(u))) add(p, 'sameAs carries something that is not a real https address'); } } catch (e) { /* already reported above */ } }
    if ((h.match(/<script type="application\/ld\+json">/g) || []).length !== 1) add(p, 'needs exactly one structured data block');
    for (const m of text.matchAll(/as low as\s+\$[\d,]+\s*(?:\/|per|a)\s*mo/gi)) if (!/with approved (?:credit|financing)|subject to (?:credit )?approval|estimate|not an offer of credit/i.test(text)) add(p, `"${m[0]}" without the financing wording beside it`);
    for (const name of mf) if (new RegExp(`\\b${esc(name)}\\b`, 'i').test(text)) add(p, 'names a manufacturer (see the private list)'); }
  // secrets and webhook addresses: nowhere in the source, the functions, the tools or the built site
  const SECRET = [[new RegExp(['lead' + 'connectorhq\\.com', 'hooks\\.zap' + 'ier\\.com', 'msgsndr\\.com/hooks', 'services\\.lead' + 'connector'].join('|'), 'i'), 'a webhook address'],
    [/\bEAA[A-Za-z0-9]{30,}/, 'something that looks like a Meta access token'], [/\b0x4AAAAAAA[A-Za-z0-9_-]{20,}/, 'something that looks like a Turnstile key'],
    [/access_token=[A-Za-z0-9]{12,}/, 'an access token in an address'], [/(GHL_[A-Z_]*WEBHOOK_URL|META_CAPI_(?:ACCESS_)?TOKEN|TURNSTILE_SECRET_KEY)\s*[:=]\s*['"][^'"]{8,}['"]/, 'a secret written into a file']];
  const scan = [...walk(join(ROOT, 'src')), ...walk(join(ROOT, 'functions')), ...walk(join(ROOT, 'tools')).filter((f) => !f.includes(`${sep}massing${sep}`)), join(ROOT, 'build.mjs'), ...walk(DIST)].filter((f) => /\.(m?js|cjs|json|html|txt|xml|css|py)$/.test(f) || /_redirects$|_headers$/.test(f));
  for (const f of scan) { let s; try { s = readFileSync(f, 'utf8'); } catch (e) { continue; } for (const [re, what] of SECRET) if (re.test(s)) add(relative(ROOT, f), `contains ${what}`); } }

if (errs.length) { console.error(`verify: ${errs.length} problem(s)\n` + errs.slice(0, 60).join('\n') + (errs.length > 60 ? `\n… and ${errs.length - 60} more` : '')); process.exit(1); }
console.log(`verify: ${files.length} pages checked, ${indexable.size} indexable, review count ${count} everywhere, 0 problems`);
