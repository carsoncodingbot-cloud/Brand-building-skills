// node tools/preview-audit.mjs BASE_URL
// Gate 2 audit of a deployed Southern Garage build (a Cloudflare *.pages.dev preview, or a local `wrangler pages dev`).
// Read-only by default. It sends NO lead unless --leads is given. The lead probes it does send by default are ones the
// relay refuses before anything is forwarded (wrong origin, no contact, hidden field filled in).
// Tag Manager, Analytics and the Meta pixel are blocked in the test browser, so no hit lands in the ad or analytics accounts.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const BASE = (process.argv[2] || '').replace(/\/$/, '');
if (!/^https?:\/\//.test(BASE)) { console.error('usage: node preview-audit.mjs https://<preview>.pages.dev'); process.exit(2); }
const TOWN = '/steel-buildings/alabama/clanton';
let pass = 0; const fails = [], notes = [];
const ok = (c, what) => { if (c) { pass++; console.log('  pass  ' + what); } else { fails.push(what); console.log('  FAIL  ' + what); } };
const note = (t) => { notes.push(t); console.log('  note  ' + t); };
const head = (p, init = {}) => fetch(BASE + p, { redirect: 'manual', ...init });
const BOTS = ['Googlebot', 'Bingbot', 'PerplexityBot', 'Perplexity-User', 'OAI-SearchBot', 'GPTBot', 'ClaudeBot', 'Applebot'];

console.log(`\nAudit of ${BASE}\n`);

console.log('2. Pages answer 200 with no redirect');
for (const p of ['/', '/steel-buildings/30x40', TOWN]) {
  const r = await head(p); ok(r.status === 200, `${p} -> ${r.status}`);
  const html = r.status === 200 ? await r.text() : '';
  const canon = (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1] || '';
  ok(canon === 'https://southerngarage.com' + (p === '/' ? '/' : p), `${p} canonical is the production address (${canon})`);
  if (p !== '/') { const s = await head(p + '/'); ok([301, 308].includes(s.status) && new URL(s.headers.get('location'), BASE).pathname === p, `${p}/ -> ${s.status} to the slash-less address in one hop`); }
}

console.log('\n3. Old addresses redirect in one hop');
for (const [from, to] of [['/25x40-steel-garage-overview', '/steel-buildings/25x35'], ['/30x40-steel-garage-overview', '/steel-buildings/30x40'], ['/dealerprogram', '/dealer-program'], ['/location1', '/service-areas']]) {
  const r = await head(from); const loc = r.headers.get('location') || '';
  ok(r.status === 301 && new URL(loc, BASE).pathname === to, `${from} -> ${r.status} ${loc}`);
  const r2 = await head(new URL(loc || '/', BASE).pathname); ok(r2.status === 200, `   and ${to} answers ${r2.status} (single hop)`);
}
for (const p of ['/about', '/contact']) { const r = await head(p); note(`${p} answers ${r.status}${r.headers.get('location') ? ' -> ' + r.headers.get('location') : ''} (in this build these are real pages, listed in the sitemap, not redirects)`); }

console.log('\n4. robots.txt, sitemaps, caching');
{ const r = await head('/robots.txt'); const t = await r.text(); ok(r.status === 200, `/robots.txt -> ${r.status}`);
  for (const b of BOTS) ok(new RegExp(`^User-agent: ${b}$`, 'mi').test(t), `robots.txt names ${b}`);
  ok(/^Allow: \/$/m.test(t) && !/^Disallow: \/$/m.test(t), 'robots.txt allows the whole site (only /api/ is closed)');
  ok(/^Sitemap: https:\/\/southerngarage\.com\/sitemap-index\.xml$/m.test(t), 'robots.txt points at the sitemap index'); }
{ const r = await head('/sitemap-index.xml'); const t = await r.text(); ok(r.status === 200 && /<sitemapindex/.test(t), `/sitemap-index.xml -> ${r.status}, a sitemap index`);
  ok(/xml/.test(r.headers.get('content-type') || ''), `   served as XML (${r.headers.get('content-type')})`);
  const kids = [...t.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname); let total = 0;
  for (const k of kids) { const c = await head(k); const x = await c.text(); const n = (x.match(/<loc>/g) || []).length; total += n; ok(c.status === 200 && /<urlset/.test(x) && n > 0, `${k} -> ${c.status}, ${n} addresses`); }
  ok(kids.length === 6 && total === 345, `6 child sitemaps, ${total} addresses in all (want 345)`); }
{ const home = await (await head('/')).text(); const a = [...home.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
  ok(a.length > 0, `home page links ${a.length} fingerprinted /assets/ files`);
  for (const u of a.slice(0, 3)) { const r = await head(u); ok(r.status === 200 && r.headers.get('cache-control') === 'public, max-age=31536000, immutable', `${u.split('?')[0]} cache-control: ${r.headers.get('cache-control')}`); }
  const r = await head('/'); ok(/max-age=31536000/.test(r.headers.get('strict-transport-security') || ''), 'security headers are on (HSTS)');
  ok(!/noindex/i.test(r.headers.get('x-robots-tag') || '') || /pages\.dev|localhost|127\.0\.0\.1/.test(BASE), `home X-Robots-Tag: ${r.headers.get('x-robots-tag') || 'none'}`);
  if (/noindex/i.test(r.headers.get('x-robots-tag') || '')) note('this host sends X-Robots-Tag: noindex (Cloudflare adds it on preview addresses; production must not)'); }

console.log('\n5a. Lead relay refuses what it should (nothing is forwarded by these)');
{ const post = (q, body, hdr = {}) => fetch(`${BASE}/api/lead${q}`, { method: 'POST', headers: { 'content-type': 'application/json', origin: BASE, ...hdr }, body: JSON.stringify(body) });
  let r = await fetch(`${BASE}/api/lead`, { redirect: 'manual' }); ok(r.status === 405, `GET /api/lead -> ${r.status}`);
  r = await post('?f=quote', { name: 'x', phone: '2055550100' }, { origin: 'https://example.org' }); ok(r.status === 403, `post from another site -> ${r.status}`);
  r = await post('?f=quote', { name: 'x' }); ok(r.status === 400, `post with no phone or email -> ${r.status}`);
  r = await post('?f=quote', { name: 'x', phone: '2055550100', sg_leave_blank: 'robot' }); ok(r.status === 200, `robot trap filled in -> ${r.status} and dropped`);
  // No token: with the person check enforced this is refused (403 turnstile). With no webhook saved it is 503. Either way nothing is forwarded.
  r = await post('?f=quote', { name: 'Audit no token', email: 'audit@example.invalid' }); const j = await r.json().catch(() => ({}));
  if (r.status === 403 && j.error === 'turnstile') ok(true, 'post with no person-check token -> 403 turnstile (enforced)');
  else if (r.status === 503) note('post with no token -> 503 not-configured: the lead webhook secret is not set on this deployment yet');
  else if (process.argv.includes('--leads')) note(`post with no token -> ${r.status} ${j.error || ''}`);
  else ok(false, `post with no person-check token -> ${r.status} ${j.error || ''} (expected 403 turnstile once TURNSTILE_MODE=enforce and the keys are set). NOTE: this probe may have been forwarded.`); }

console.log('\n1. Ad click is remembered across pages, and the server sets the 90-day cookies');
{ const viaProxy = BASE.startsWith('https') && process.env.HTTPS_PROXY; const b = await chromium.launch(viaProxy ? { proxy: { server: process.env.HTTPS_PROXY } } : {}); const ctx = await b.newContext({ ignoreHTTPSErrors: !!viaProxy }); const page = await ctx.newPage();
  const BLOCK = /googletagmanager\.com|google-analytics\.com|analytics\.google\.com|doubleclick\.net|googleadservices\.com|facebook\.(com|net)|connect\.facebook\.net|bing\.com\/|clarity\.ms/;
  const blocked = new Set(); await page.route('**/*', (rt) => { const u = rt.request().url(); if (BLOCK.test(u)) { blocked.add(new URL(u).hostname); return rt.abort(); } return rt.continue(); });
  const touches = []; page.on('response', async (r) => { if (new URL(r.url()).pathname === '/api/touch') touches.push({ status: r.status(), cookies: (await r.allHeaders())['set-cookie'] || '' }); });
  const Q = '?gclid=TEST_GCLID&gbraid=TEST_GBRAID&gad_source=1&gad_campaignid=99999&utm_source=google&utm_medium=cpc&utm_campaign=30x40_triple_wide';
  await page.goto(BASE + '/' + Q, { waitUntil: 'load' }); await page.waitForTimeout(2500);
  const read = () => page.evaluate(() => { const g = (n) => { try { return JSON.parse(localStorage.getItem(n) || 'null'); } catch (e) { return null; } }; const c = (n) => { const m = document.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)')); try { return m ? JSON.parse(decodeURIComponent(m[1])) : null; } catch (e) { return null; } }; return { ls_ft: g('sg_ft'), ls_lt: g('sg_lt'), ck_ft: c('sg_ft'), ck_lt: c('sg_lt') }; });
  const want = { gclid: 'TEST_GCLID', gbraid: 'TEST_GBRAID', gad_source: '1', gad_campaignid: '99999', utm_source: 'google', utm_medium: 'cpc', utm_campaign: '30x40_triple_wide' };
  const has = (o) => !!o && Object.entries(want).every(([k, v]) => String(o[k]) === v);
  let s = await read(); ok(has(s.ls_ft) && has(s.ls_lt), 'landing page: first and last touch saved in the browser with every ad field');
  ok(has(s.ck_ft) && has(s.ck_lt), 'landing page: the same two touches are in first-party cookies');
  ok(touches.length >= 1 && [200, 204].includes(touches[0].status), `/api/touch answered ${touches[0] ? touches[0].status : 'nothing'}`);
  ok(touches[0] && /sg_ft=/.test(touches[0].cookies) && /sg_lt=/.test(touches[0].cookies) && /Max-Age=7776000/.test(touches[0].cookies), '/api/touch set both cookies from the server for 90 days');
  if (BASE.startsWith('https')) ok(touches[0] && /Secure/.test(touches[0].cookies), '   and they are marked Secure');
  const n0 = touches.length;
  for (const p of ['/steel-buildings/30x40', TOWN]) {
    const link = page.locator(`a[href="${p}"]`).first();
    if (await link.count()) await Promise.all([page.waitForURL('**' + p), link.evaluate((a) => a.click())]); else await page.goto(BASE + p, { waitUntil: 'load' });
    await page.waitForTimeout(1200); s = await read();
    ok(new URL(page.url()).pathname === p && has(s.ls_ft) && has(s.ck_ft) && has(s.ls_lt), `${p}: the ad click is still there (browser storage and cookie)`);
  }
  ok(touches.length === n0, `no extra /api/touch calls on the inner pages (${touches.length} in all)`);
  const jar = (await ctx.cookies()).filter((c) => c.name === 'sg_ft' || c.name === 'sg_lt');
  ok(jar.length === 2 && jar.every((c) => c.expires - Date.now() / 1000 > 80 * 86400), 'both cookies live about 90 days');
  note(`blocked in the test browser, so nothing was recorded in your accounts: ${[...blocked].join(', ') || 'no tracking host was requested'}`);
  const forms = await page.evaluate(() => ({ turnstile: !!document.querySelector('script[src*="challenges.cloudflare.com/turnstile"]') || /turnstile/i.test(document.documentElement.innerHTML) }));
  note(`person check (Turnstile) on the page: ${forms.turnstile ? 'present' : 'not present (no TURNSTILE_SITE_KEY at build time)'}`);
  await b.close(); }

console.log(`\naudit: ${pass} checks passed, ${fails.length} failed`);
if (fails.length) { console.log('FAILED:\n  ' + fails.join('\n  ')); process.exit(1); }
