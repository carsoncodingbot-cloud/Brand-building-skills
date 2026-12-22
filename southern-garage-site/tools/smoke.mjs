// End-to-end smoke test of tracking, the three lead forms and the lead relay, against the local Cloudflare build (cf/).
//
//   node build.mjs && node tools/verify.mjs && node tools/cf.mjs && node tools/smoke.mjs
//
// It serves cf/ on localhost, runs the REAL functions/api/lead.js for POST /api/lead, and drives a real (headless) browser.
// NOTHING LEAVES THIS MACHINE: the CRM webhook, Meta, Turnstile, Tag Manager, the pixel script and the ZIP lookup are all
// replaced by stand-ins here, and any other outside request fails the test. No real webhook, token or key is used or needed.
import http from 'node:http';
import vm from 'node:vm';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import * as relay from '../functions/api/lead.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), CF = join(root, 'cf');
if (!existsSync(join(CF, 'index.html'))) { console.error('smoke: cf/ is missing. Run node build.mjs && node tools/cf.mjs first.'); process.exit(1); }
const { chromium } = createRequire(import.meta.url)('playwright');
const sha = (s) => createHash('sha256').update(s).digest('hex');
const fake = (n) => `smoke-${n}-not-real`;

let pass = 0; const fails = [];
const ok = (cond, what) => { if (cond) pass++; else { fails.push(what); console.log('  FAIL  ' + what); } };
const eq = (a, b, what) => ok(JSON.stringify(a) === JSON.stringify(b), `${what} (got ${JSON.stringify(a)}, want ${JSON.stringify(b)})`);
const section = (t) => console.log('\n' + t);

// ---------- stand-ins for everything outside ----------
const CRM = 'https://crm.smoke.invalid';
const S = { upstream: 200, verifyDown: false, crm: [], meta: [], verify: [], pending: [], env: {} };
const browserEnv = () => ({ GHL_LEAD_WEBHOOK_URL: `${CRM}/quote`, GHL_POPUP_WEBHOOK_URL: `${CRM}/popup`, GHL_DEALER_WEBHOOK_URL: `${CRM}/dealer`, META_PIXEL_ID: '1234567890', META_CAPI_ACCESS_TOKEN: fake('token'), META_TEST_EVENT_CODE: 'TEST00000' });
globalThis.fetch = async (u, init = {}) => {
  const url = String(u);
  if (url.startsWith(CRM)) { S.crm.push({ url, body: JSON.parse(init.body) }); return new Response('{}', { status: S.upstream }); }
  if (url.startsWith('https://graph.facebook.com/')) { S.meta.push({ url, body: JSON.parse(init.body) }); return new Response('{"events_received":1}', { status: 200 }); }
  if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') { if (S.verifyDown) throw new Error('down'); const t = init.body.get('response'); S.verify.push(t); return new Response(JSON.stringify({ success: t === 'GOOD-TOKEN' }), { status: 200 }); }
  throw new Error('smoke: unexpected outside request to ' + url.split('?')[0]);
};
const settle = async () => { await Promise.all(S.pending.splice(0)); };

// ---------- the local server: cf/ as Cloudflare Pages serves it (slash-less pages), plus the real function ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain' };
const server = http.createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(req.url.split('?')[0]);
    if (path === '/api/lead') {
      const chunks = []; for await (const c of req) chunks.push(c);
      const headers = {}; for (const h of ['origin', 'referer', 'user-agent', 'content-type']) if (req.headers[h]) headers[h] = req.headers[h];
      headers['cf-connecting-ip'] = '203.0.113.7';   // a documentation-only address
      const request = new Request(`http://localhost:${PORT}${req.url}`, { method: req.method, headers, body: req.method === 'POST' ? Buffer.concat(chunks) : undefined });
      const r = req.method === 'POST' ? await relay.onRequestPost({ request, env: S.env, waitUntil: (p) => S.pending.push(p) }) : await relay.onRequest({ request });
      res.writeHead(r.status, Object.fromEntries(r.headers)); return res.end(await r.text());
    }
    let f = join(CF, path === '/' ? 'index.html' : path);
    if (!existsSync(f) || statSync(f).isDirectory()) f = join(CF, path + '.html');
    if (!existsSync(f)) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
  } catch (e) { res.writeHead(500); res.end('server error'); console.log('  server error: ' + e.message); }
});
let PORT = 0;
await new Promise((r) => server.listen(0, '127.0.0.1', r)); PORT = server.address().port;
const O = `http://localhost:${PORT}`;

// ---------- the browser ----------
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const outside = [];
await ctx.route((u) => !String(u).startsWith(O), (route) => {
  const u = route.request().url();
  if (u.startsWith('https://api.zippopotam.us/us/35045')) return route.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ 'post code': '35045', country: 'United States', places: [{ 'place name': 'Clanton', state: 'Alabama', 'state abbreviation': 'AL' }] }) });
  outside.push(u.split('?')[0]); return route.abort();   // Tag Manager, the pixel script, anything else: blocked, and listed
});
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
// what the page told Meta (the pixel's queue; the real pixel script is blocked, so calls stay readable) and Google (dataLayer)
const fb = () => page.evaluate(() => (window.fbq && window.fbq.queue ? [...window.fbq.queue].map((a) => JSON.parse(JSON.stringify([...a]))) : []));
const ga = () => page.evaluate(() => (window.dataLayer || []).filter((a) => a && a[0] === 'event').map((a) => JSON.parse(JSON.stringify([a[1], a[2] || {}]))));
const named = (list, n) => list.filter((e) => e[1] === n);
const touches = async () => {
  const ls = await page.evaluate(() => ({ ft: localStorage.getItem('sg_ft'), lt: localStorage.getItem('sg_lt') }));
  const ck = Object.fromEntries((await ctx.cookies(O)).filter((c) => /^sg_[fl]t$/.test(c.name)).map((c) => [c.name, c]));
  return { ls, ck };
};
const TAGS = { gclid: 'TEST_GCLID', gbraid: 'TEST_GBRAID', gad_source: '1', gad_campaignid: '12345', utm_source: 'google', utm_medium: 'cpc', utm_campaign: '30x40_triple_wide' };
const PERSON = { name: 'Smoke Tester', phone: '(205) 555-0123', email: 'Smoke@Example.com', zip: '35045' };

try {
  S.env = browserEnv();
  // ===== 1. landing with the ad tags =====
  section('1. Landing on /?gclid=TEST_GCLID&gbraid=TEST_GBRAID&gad_source=1&gad_campaignid=12345&utm_source=google&utm_medium=cpc&utm_campaign=30x40_triple_wide');
  await page.goto(`${O}/?${new URLSearchParams(TAGS)}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.SG_TRACK && window.SG_GUARD);
  let t = await touches();
  const ft0 = JSON.parse(t.ls.ft), lt0 = JSON.parse(t.ls.lt);
  for (const [k, v] of Object.entries(TAGS)) { eq(ft0[k], v, `first touch keeps ${k}`); eq(lt0[k], v, `last touch keeps ${k}`); }
  eq(ft0.landing_page, `${O}/`, 'first touch landing_page is the clean landing address');
  ok(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(ft0.ts), 'first touch carries an ISO timestamp');
  for (const n of ['sg_ft', 'sg_lt']) { const c = t.ck[n]; ok(!!c, `${n} cookie is set`); if (!c) continue;
    eq(JSON.parse(decodeURIComponent(c.value)), n === 'sg_ft' ? ft0 : lt0, `${n} cookie holds the same touch as localStorage`);
    eq(c.path, '/', `${n} cookie path`); eq(c.sameSite, 'Lax', `${n} cookie SameSite`);
    ok(Math.abs(c.expires - (Date.now() / 1000 + 7776000)) < 120, `${n} cookie lasts 90 days (max-age=7776000)`); }
  let q = await fb();
  eq(q.filter((e) => e[0] === 'init').length, 1, 'the pixel is initialised once');
  eq(named(q, 'PageView').length, 1, 'one PageView');
  eq(named(q, 'Lead').length, 0, 'no Lead on a page view');
  eq(named(q, 'ViewContent').length, 0, 'no ViewContent on the home page');

  // ===== 2. two internal pages =====
  section('2. Two internal pages: the touches survive, ViewContent describes the page');
  await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.evaluate(() => location.assign('/steel-buildings/30x40'))]);   // like a link click: same-site referrer, no tags
  await page.waitForFunction(() => window.SG_TRACK);
  t = await touches();
  eq(JSON.parse(t.ls.ft), ft0, 'page 2: first touch unchanged in localStorage'); eq(JSON.parse(t.ls.lt), lt0, 'page 2: last touch unchanged in localStorage');
  eq(JSON.parse(decodeURIComponent(t.ck.sg_ft.value)), ft0, 'page 2: first touch unchanged in the cookie'); eq(JSON.parse(decodeURIComponent(t.ck.sg_lt.value)), lt0, 'page 2: last touch unchanged in the cookie');
  q = await fb(); let vc = named(q, 'ViewContent');
  eq(vc.length, 1, 'size page: one ViewContent');
  eq(vc[0] && vc[0][2], { content_name: '30x40', content_category: 'size', content_ids: ['30x40'], content_type: 'product' }, 'size page: ViewContent says what was viewed and carries no price');
  let g = (await ga()).filter((e) => e[0] === 'view_item');
  eq(g.length === 1 && g[0][1].sg_tier, 'tier1', 'size page: 30x40 is marked tier 1 for Google Analytics');
  ok(g[0] && !('value' in g[0][1]) && !('price' in g[0][1]), 'size page: view_item carries no value');

  await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.evaluate(() => location.assign('/steel-buildings/alabama/clanton'))]);
  await page.waitForFunction(() => window.SG_TRACK);
  t = await touches();
  eq(JSON.parse(t.ls.ft), ft0, 'page 3: first touch unchanged in localStorage'); eq(JSON.parse(t.ls.lt), lt0, 'page 3: last touch unchanged in localStorage');
  eq(JSON.parse(decodeURIComponent(t.ck.sg_ft.value)), ft0, 'page 3: first touch unchanged in the cookie'); eq(JSON.parse(decodeURIComponent(t.ck.sg_lt.value)), lt0, 'page 3: last touch unchanged in the cookie');
  // localStorage wiped (a privacy tool, another browser profile): the cookie alone still carries the touch
  await page.evaluate(() => { localStorage.removeItem('sg_ft'); localStorage.removeItem('sg_lt'); });
  eq((await page.evaluate(() => SG_TRACK.attr())).gclid, 'TEST_GCLID', 'with localStorage wiped, the cookie still supplies the click id');
  await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.SG_TRACK);
  eq(JSON.parse((await touches()).ls.ft), ft0, 'and the next page load restores localStorage from the cookie');
  vc = named(await fb(), 'ViewContent');
  eq(vc[0] && vc[0][2].content_category, 'town', 'town page: ViewContent category is town');

  // ===== 3. the quote form, filled in two pages after the landing =====
  section('3. Quote form on the third page (CRM answers 200)');
  const quiz = async () => { for (let i = 0; i < 12; i++) {
    if (await page.locator('#sgq-name').isVisible().catch(() => false)) { await page.fill('#sgq-name', PERSON.name); await page.fill('#sgq-phone', PERSON.phone); await page.fill('#sgq-email', PERSON.email); await page.click('#sgq-next'); return true; }
    if (await page.locator('#sgq-zip').isVisible().catch(() => false)) { await page.fill('#sgq-zip', PERSON.zip); await page.click('#sgq-next'); }
    else await page.locator('#sg-quote .qopt').first().click();
    await page.waitForTimeout(350); } return false; };
  ok(await quiz(), 'the quote form reaches its contact step and sends');
  await page.waitForFunction(() => window.fbq.queue && [...window.fbq.queue].some((a) => a[1] === 'Lead'), null, { timeout: 15000 }).catch(() => {});
  await settle();
  eq(S.crm.length, 1, 'the CRM received exactly one post');
  const L = (S.crm[0] || { body: {} }).body;
  eq(S.crm[0] && S.crm[0].url, `${CRM}/quote`, 'it went to the quote form webhook');
  for (const [k, v] of Object.entries(TAGS)) { eq(L[k], v, `payload ${k}`); eq(L.sg_ft && L.sg_ft[k], v, `payload sg_ft.${k}`); eq(L.sg_lt && L.sg_lt[k], v, `payload sg_lt.${k}`); eq(L[`ft_${k}`], v, `payload ft_${k}`); eq(L[`lt_${k}`], v, `payload lt_${k}`); }
  eq(L.landing_page, `${O}/`, 'payload landing_page is the page the ad click landed on');
  eq(L.current_page, `${O}/steel-buildings/alabama/clanton`, 'payload current_page is the page the form was filled in on');
  ok(/^sg\.\d+\.[a-z0-9]+$/.test(L.event_id || ''), 'payload carries an event_id');
  eq([L.relay_form, L.relay_turnstile, L.relay_client_ip], ['quote', 'off', '203.0.113.7'], 'relay adds form, person-check result and client address');
  ok(!('company_website' in L) && !('cf_turnstile_token' in L), 'the hidden field and the Turnstile token are not passed on to the CRM');
  ok(/^fb\.1\.\d+\./.test(L.fbc || '') === false, 'no fbc is invented when there was no Facebook click id');
  q = await fb(); let leads = named(q, 'Lead');
  eq(leads.length, 1, 'browser: exactly one Lead');
  eq(leads[0] && leads[0][3], { eventID: L.event_id }, 'browser Lead uses the same event_id as the payload');
  ok(leads[0] && !('value' in leads[0][2]) && !('currency' in leads[0][2]), 'browser Lead carries no value (never a building price)');
  eq(named(q, 'InitiateCheckout').length, 1, 'browser: exactly one InitiateCheckout for the started quote');
  g = await ga(); eq(g.filter((e) => e[0] === 'generate_lead').map((e) => e[1].event_id), [L.event_id], 'Google Analytics: one generate_lead with the same event_id');
  eq(S.meta.length, 1, 'server: one event reported to Meta, in the background');
  const M = S.meta[0] ? S.meta[0].body.data[0] : { user_data: {}, custom_data: {} };
  eq([M.event_name, M.event_id, M.action_source], ['Lead', L.event_id, 'website'], 'server event is a Lead with the SAME event_id (so Meta counts browser + server once)');
  eq(M.user_data.em, [sha('smoke@example.com')], 'server: email is lower-cased and SHA-256 hashed');
  eq(M.user_data.ph, [sha('12055550123')], 'server: phone is digits with country code, hashed');
  eq([M.user_data.fn, M.user_data.ln], [[sha('smoke')], [sha('tester')]], 'server: first and last name hashed');
  eq([M.user_data.ct, M.user_data.st, M.user_data.zp, M.user_data.country], [[sha('clanton')], [sha('al')], [sha('35045')], [sha('us')]], 'server: city, state, ZIP, country hashed');
  eq(M.user_data.client_ip_address, '203.0.113.7', 'server: client address passed'); ok(/Chrome|Mozilla/.test(M.user_data.client_user_agent || ''), 'server: browser user agent passed');
  ok(!('value' in M.custom_data) && !('currency' in M.custom_data), 'server Lead carries no value');
  ok(S.meta[0] && /\/v26\.0\/1234567890\/events$/.test(S.meta[0].url) && !/token/i.test(S.meta[0].url), 'server: current Meta API version, and no token in the address');
  eq(S.meta[0] && S.meta[0].body.test_event_code, 'TEST00000', 'server: the test event code is passed when set');
  ok(!JSON.stringify(M).includes('smoke@example.com') && !JSON.stringify(M).includes('5550123'), 'server: no plain email or phone goes to Meta');

  // ===== 4. popup: success =====
  section('4. Popup (CRM answers 200)');
  const openPopup = async (path) => { await page.goto(O + path, { waitUntil: 'load' }); await page.waitForFunction(() => window.SGPopup && window.SG_TRACK && window.SG_GUARD);
    const b = page.locator('[data-sg-popup]:visible').first(); if (await b.count()) await b.click(); else await page.evaluate(() => SGPopup.open());
    await page.waitForSelector('#sg-pop.is-on'); for (const k of ['name', 'phone', 'email', 'zip']) await page.fill(`#sg-pop input[name=${k}]`, PERSON[k]); };
  S.crm.length = 0; S.meta.length = 0;
  await openPopup('/sizes-and-prices');
  await page.click('#sg-pop .pop__cta'); await page.waitForSelector('#sg-pop .pop__done:not([hidden])', { timeout: 15000 }).catch(() => {}); await settle();
  ok(await page.locator('#sg-pop .pop__done').isVisible(), 'popup shows its thank-you');
  eq(S.crm.map((c) => c.url), [`${CRM}/popup`], 'the CRM received one post on the popup webhook');
  const P = (S.crm[0] || { body: {} }).body;
  eq([P.gclid, P.gbraid, P.sg_ft && P.sg_ft.gad_campaignid, P.sg_lt && P.sg_lt.utm_campaign, P.landing_page, P.current_page], ['TEST_GCLID', 'TEST_GBRAID', '12345', '30x40_triple_wide', `${O}/`, `${O}/sizes-and-prices`], 'popup payload carries the same first/last touch from the landing page');
  leads = named(await fb(), 'Lead');
  eq(leads.map((e) => e[3]), [{ eventID: P.event_id }], 'browser: one Lead, same event_id as the popup payload');
  eq(S.meta.map((m) => [m.body.data[0].event_name, m.body.data[0].event_id]), [['Lead', P.event_id]], 'server: one Lead to Meta with the same event_id');

  // ===== 5. popup: the send fails =====
  section('5. Popup when the send fails (CRM answers 500): a real error, and no phantom Lead');
  S.crm.length = 0; S.meta.length = 0; S.upstream = 500;
  await openPopup('/steel-buildings/30x40');
  const [resp] = await Promise.all([page.waitForResponse((r) => r.url().includes('/api/lead')), page.click('#sg-pop .pop__cta')]);
  await page.waitForSelector('#sg-pop .pop__err.is-vis', { timeout: 15000 }).catch(() => {}); await settle();
  eq(resp.status(), 502, 'the relay answers 502 when the CRM did not take the lead');
  ok((await page.locator('#sg-pop .pop__err').innerText()).includes('(205) 941-6115'), 'popup shows "that didn’t send" with the phone number');
  ok(await page.locator('#sg-pop .pop__done').isHidden(), 'popup does NOT show its thank-you');
  ok(await page.locator('#sg-pop .pop__cta').isEnabled() && (await page.locator('#sg-pop .pop__ctal').innerText()).trim().toLowerCase() === 'send my price', 'the button is live again for another try');
  q = await fb(); g = await ga();
  eq(named(q, 'Lead').length, 0, 'ZERO Lead fired in the browser after the failed send');
  eq(g.filter((e) => e[0] === 'generate_lead').length, 0, 'ZERO generate_lead after the failed send');
  eq(S.meta.length, 0, 'ZERO server events to Meta after the failed send');
  // the relay itself down (a plain 500 from /api/lead), and the network cut
  await page.route('**/api/lead*', (r) => r.fulfill({ status: 500, body: 'x' })); await page.click('#sg-pop .pop__cta'); await page.waitForTimeout(900);
  eq(named(await fb(), 'Lead').length, 0, 'ZERO Lead when /api/lead itself answers 500'); ok(await page.locator('#sg-pop .pop__err.is-vis').isVisible(), 'and the error shows again');
  await page.unroute('**/api/lead*'); await page.route('**/api/lead*', (r) => r.abort()); await page.click('#sg-pop .pop__cta'); await page.waitForTimeout(900);
  eq(named(await fb(), 'Lead').length, 0, 'ZERO Lead when the connection drops'); ok(await page.locator('#sg-pop .pop__done').isHidden(), 'and still no thank-you');
  await page.unroute('**/api/lead*');
  // the customer tries again and it goes through: counted once
  S.upstream = 200; S.crm.length = 0;
  await page.click('#sg-pop .pop__cta'); await page.waitForSelector('#sg-pop .pop__done:not([hidden])', { timeout: 15000 }).catch(() => {}); await settle();
  eq([S.crm.length, named(await fb(), 'Lead').length, S.meta.length], [1, 1, 1], 'the retry is delivered and counted exactly once (CRM, browser, server)');

  // ===== 6. quote form: the send fails =====
  section('6. Quote form when the send fails');
  S.crm.length = 0; S.meta.length = 0; S.upstream = 500;
  await page.goto(`${O}/steel-buildings/30x50`, { waitUntil: 'load' }); await page.waitForFunction(() => window.SG_TRACK && window.SG_GUARD);
  await quiz(); await page.waitForFunction(() => /try again/i.test((document.querySelector('#sgq-next') || {}).textContent || ''), null, { timeout: 15000 }).catch(() => {}); await settle();
  ok(/try again/i.test(await page.locator('#sgq-next').innerText()), 'the quote form offers "try again"');
  eq([named(await fb(), 'Lead').length, S.meta.length], [0, 0], 'ZERO Lead in the browser and on the server');
  S.upstream = 200;

  // ===== 7. dealer form =====
  section('7. Dealer application: SubmitApplication, never Lead');
  S.crm.length = 0; S.meta.length = 0;
  await page.goto(`${O}/dealer-program`, { waitUntil: 'load' }); await page.waitForFunction(() => window.SG_TRACK && window.SG_GUARD);
  for (let i = 0; i < 12 && !(await page.locator('#dlr-name').isVisible().catch(() => false)); i++) { await page.locator('.qcard .qopt').first().click(); await page.waitForTimeout(350); }
  await page.fill('#dlr-name', PERSON.name); await page.fill('#dlr-biz', 'Smoke Test Supply'); await page.fill('#dlr-phone', PERSON.phone); await page.fill('#dlr-email', PERSON.email); await page.fill('#dlr-zip', PERSON.zip);
  await page.click('#dlr-next');
  await page.waitForFunction(() => [...window.fbq.queue].some((a) => a[1] === 'SubmitApplication'), null, { timeout: 15000 }).catch(() => {}); await settle();
  eq(S.crm.map((c) => c.url), [`${CRM}/dealer`], 'the CRM received one post on the dealer webhook');
  const D = (S.crm[0] || { body: {} }).body;
  eq([D.relay_form, D.gclid, D.sg_ft && D.sg_ft.gbraid, D.landing_page], ['dealer', 'TEST_GCLID', 'TEST_GBRAID', `${O}/`], 'dealer payload carries the form name and the touches');
  ok(/^sg\./.test(D.event_id || ''), 'dealer payload carries an event_id (SG_TRACK.ids())');
  q = await fb(); g = await ga();
  eq(named(q, 'SubmitApplication').map((e) => e[3]), [{ eventID: D.event_id }], 'browser: one SubmitApplication with the same event_id');
  eq(named(q, 'Lead').length, 0, 'browser: ZERO Lead on the dealer form');
  eq([g.filter((e) => e[0] === 'dealer_application').length, g.filter((e) => e[0] === 'generate_lead').length], [1, 0], 'Google Analytics: dealer_application, not generate_lead');
  eq(S.meta.map((m) => [m.body.data[0].event_name, m.body.data[0].event_id]), [['SubmitApplication', D.event_id]], 'server: SubmitApplication to Meta with the same event_id');

  // ===== 8. a robot that fills in the hidden field =====
  section('8. The hidden field');
  S.crm.length = 0; S.meta.length = 0;
  await openPopup('/financing');
  eq(await page.locator('input[name=company_website]').count(), 1, 'one hidden field on the page'); ok(await page.locator('input[name=company_website]').isHidden(), 'a person cannot see it');
  await page.evaluate(() => { document.querySelector('input[name=company_website]').value = 'http://spam.example'; });
  const [hp] = await Promise.all([page.waitForResponse((r) => r.url().includes('/api/lead')), page.click('#sg-pop .pop__cta')]); await page.waitForTimeout(500); await settle();
  eq([hp.status(), S.crm.length, S.meta.length, named(await fb(), 'Lead').length], [200, 0, 0, 0], 'the robot is told "ok"; nothing reaches the CRM or Meta, and no Lead is counted');

  await page.goto(`${O}/dealer-program`, { waitUntil: 'load' }); await page.waitForFunction(() => window.SG_TRACK && window.SG_GUARD);
  for (let i = 0; i < 12 && !(await page.locator('#dlr-name').isVisible().catch(() => false)); i++) { await page.locator('.qcard .qopt').first().click(); await page.waitForTimeout(350); }
  await page.fill('#dlr-name', PERSON.name); await page.fill('#dlr-phone', PERSON.phone); await page.fill('#dlr-email', PERSON.email); await page.fill('#dlr-zip', PERSON.zip);
  await page.evaluate(() => { document.querySelector('input[name=company_website]').value = 'http://spam.example'; });
  await Promise.all([page.waitForResponse((r) => r.url().includes('/api/lead')), page.click('#dlr-next')]); await page.waitForTimeout(500); await settle();
  eq([S.crm.length, S.meta.length, named(await fb(), 'SubmitApplication').length, named(await fb(), 'Lead').length], [0, 0, 0, 0], 'the same on the dealer form: nothing forwarded, nothing counted');

  ok(errors.length === 0, `no JavaScript errors on any page (${errors.slice(0, 2).join(' | ')})`);
  const strangers = [...new Set(outside)].filter((u) => !/^https:\/\/(www\.googletagmanager\.com|connect\.facebook\.net|www\.facebook\.com|api\.zippopotam\.us|get\.geojs\.io)\//.test(u));
  eq(strangers, [], 'the pages asked for nothing outside except Tag Manager, the pixel and the two existing ZIP / area lookups (all blocked here)');
} catch (e) { fails.push('the browser run stopped: ' + e.message); console.log('  FAIL  the browser run stopped: ' + e.message.split('\n')[0]); }
await browser.close();

// ===== 9. the relay on its own =====
section('9. The lead relay on its own (person check, limits, money rule)');
const post = async (body, { env = {}, f = 'quote', origin = O, raw } = {}) => { S.crm.length = 0; S.meta.length = 0; S.verify.length = 0;
  const request = new Request(`${O}/api/lead?f=${f}`, { method: 'POST', headers: { 'content-type': 'application/json', ...(origin ? { origin } : {}), 'cf-connecting-ip': '203.0.113.7', 'user-agent': 'smoke' }, body: raw || JSON.stringify(body) });
  const r = await relay.onRequestPost({ request, env: { GHL_LEAD_WEBHOOK_URL: `${CRM}/quote`, ...env }, waitUntil: (p) => S.pending.push(p) }); await settle();
  return { status: r.status, json: await r.json(), crm: S.crm.slice(), meta: S.meta.slice() }; };
const base = { name: 'Smoke Tester', phone: '2055550123', email: 'smoke@example.com', zip: '35045', event_id: 'sg.1.abc' };
const TS = { TURNSTILE_SECRET_KEY: fake('turnstile-secret') }, META = { META_PIXEL_ID: '1234567890', META_CAPI_ACCESS_TOKEN: fake('token') };
let r = await post(base);
eq([r.status, r.crm.length, r.crm[0] && r.crm[0].body.relay_turnstile, r.meta.length], [200, 1, 'off', 0], 'no Turnstile secret and no Meta token (local preview): the lead is forwarded, the check is off, Meta is not called');
r = await post(base, { env: TS }); eq([r.status, r.json.error, r.crm.length], [403, 'turnstile', 0], 'Turnstile on, no token: refused, nothing forwarded');
r = await post({ ...base, cf_turnstile_token: 'BAD' }, { env: TS }); eq([r.status, r.crm.length], [403, 0], 'Turnstile on, bad token: refused');
r = await post({ ...base, cf_turnstile_token: 'GOOD-TOKEN' }, { env: { ...TS, ...META } }); eq([r.status, r.crm.length, r.crm[0] && r.crm[0].body.relay_turnstile, r.meta.length], [200, 1, 'pass', 1], 'Turnstile on, good token: forwarded as "pass" and reported to Meta');
r = await post(base, { env: { ...TS, ...META, TURNSTILE_MODE: 'flag' } }); eq([r.status, r.crm.length, r.crm[0] && r.crm[0].body.relay_turnstile, r.meta.length], [200, 1, 'missing', 0], 'flag mode, no token: still forwarded to the CRM, marked "missing", NOT reported to Meta');
S.verifyDown = true; r = await post({ ...base, cf_turnstile_token: 'GOOD-TOKEN' }, { env: TS }); S.verifyDown = false;
eq([r.status, r.crm.length, r.crm[0] && r.crm[0].body.relay_turnstile], [200, 1, 'unverified'], 'Cloudflare\'s check unreachable: the lead is NOT lost, it is forwarded marked "unverified"');
r = await post({ ...base, company_website: 'http://spam.example' }, { env: META }); eq([r.status, r.json.ok, r.crm.length, r.meta.length], [200, true, 0, 0], 'hidden field filled: answered "ok", nothing forwarded');
r = await post(base, { env: { GHL_LEAD_WEBHOOK_URL: '' } }); eq([r.status, r.json.error], [503, 'not-configured'], 'no webhook set: 503, so the form shows its error instead of a false thank-you');
r = await post(base, { env: { GHL_LEAD_WEBHOOK_URL: '', GHL_WEBHOOK_URL: `${CRM}/quote` } }); eq([r.status, r.crm.length], [200, 1], 'GHL_WEBHOOK_URL is accepted as the webhook name too');
r = await post(base, { origin: 'https://evil.example' }); eq([r.status, r.crm.length], [403, 0], 'a post from another website is refused');
r = await post(base, { origin: '' }); eq(r.status, 403, 'a post with no origin is refused');
r = await post({ name: 'x' }); eq([r.status, r.json.error], [400, 'contact'], 'no phone and no email: refused');
r = await post(null, { raw: 'x'.repeat(20001) }); eq(r.status, 400, 'an oversized post is refused');
r = await post(null, { raw: '{not json' }); eq(r.status, 400, 'a malformed post is refused');
r = await post({ ...base, price: 22999, total: '$22,999', size: '30x40', slab: true }, { env: META });
eq([r.meta.length, r.meta[0] && 'value' in r.meta[0].body.data[0].custom_data], [1, false], 'money rule: a lead that mentions a $22,999 building sends NO value to Meta');
ok(r.meta[0] && !JSON.stringify(r.meta[0].body.data[0]).includes('22999') && !JSON.stringify(r.meta[0].body.data[0]).includes('22,999'), 'money rule: the price appears nowhere in the Meta event');
r = await post({ ...base, price: 22999 }, { env: { ...META, META_LEAD_VALUE: '75' } }); eq([r.meta[0].body.data[0].custom_data.value, r.meta[0].body.data[0].custom_data.currency], [75, 'USD'], 'a flat stand-in set by the owner (META_LEAD_VALUE) is the only value ever sent');
r = await post({ ...base, price: 22999 }, { env: { ...META, META_LEAD_VALUE: '75' }, f: 'dealer' }); eq([r.meta[0].body.data[0].event_name, 'value' in r.meta[0].body.data[0].custom_data], ['SubmitApplication', false], 'a dealer application never carries a value');
r = await post({ ...base, event_id: undefined }, { env: META }); eq([r.status, r.crm.length, r.meta.length], [200, 1, 0], 'no event_id from the browser: forwarded to the CRM, not reported to Meta (nothing to match it with)');
r = await post({ ...base, fbp: 'fb.1.1700000000000.1234567890', sg_ft: { fbclid: 'FBCLICK', ts: '2026-12-01T10:00:00.000Z', evil: '<script>', utm_source: 'x'.repeat(900), nested: { a: 1 } }, sg_lt: 'not-an-object' }, { env: META });
eq([Object.keys(r.crm[0].body.sg_ft).sort(), r.crm[0].body.sg_ft.utm_source.length, 'sg_lt' in r.crm[0].body, r.crm[0].body.ft_fbclid], [['fbclid', 'ts', 'utm_source'], 300, false, 'FBCLICK'], 'first/last touch are cleaned: unknown keys dropped, long text cut, junk ignored');
eq([r.meta[0].body.data[0].user_data.fbp, r.meta[0].body.data[0].user_data.fbc], ['fb.1.1700000000000.1234567890', `fb.1.${Date.parse('2026-12-01T10:00:00.000Z')}.FBCLICK`], 'fbp is passed, and fbc is built from the stored Facebook click id in Meta\'s format');
S.upstream = 500; r = await post(base, { env: META }); S.upstream = 200; eq([r.status, r.json.error, r.crm.length, r.meta.length], [502, 'upstream', 2, 0], 'CRM answers 500: tried twice, 502 to the form, nothing to Meta');
{ const g = await relay.onRequest({ request: new Request(`${O}/api/lead`) }); eq(g.status, 405, 'a GET to the relay is refused'); }

// ===== 10. the cookie on the real (https) site =====
section('10. The cookie as written on https');
{ const jar = []; const store = {};
  const sandbox = { window: null, document: { referrer: 'https://www.google.com/search?q=steel+garage', querySelector: () => null, getElementsByTagName: () => [{ parentNode: { insertBefore() {} } }], createElement: () => ({}), addEventListener() {}, get cookie() { return jar.map((c) => c.split(';')[0]).join('; '); }, set cookie(v) { jar.push(v); } },
    location: { protocol: 'https:', origin: 'https://southerngarage.com', pathname: '/steel-buildings/30x40', hostname: 'southerngarage.com', search: '?gclid=G1&wbraid=W1&gclsrc=aw.ds&fbclid=F1&msclkid=M1&cq_cmp=C1&utm_content=ad1&utm_term=30x40+garage' },
    URLSearchParams, URL, Date, JSON, Math, RegExp, String, Object, decodeURIComponent, encodeURIComponent, isFinite, console };
  sandbox.window = { SG_CONFIG: { metaPixel: '', gtm: '' }, localStorage: { getItem: (k) => store[k] || null, setItem: (k, v) => { store[k] = v; } } }; sandbox.window.window = sandbox.window;
  vm.runInNewContext(readFileSync(join(root, 'src/track.js'), 'utf8'), sandbox);
  const c = jar.find((x) => x.startsWith('sg_ft=')) || '';
  ok(/; path=\/; max-age=7776000; SameSite=Lax; Secure$/.test(c), 'on https the cookie is written with path=/; max-age=7776000; SameSite=Lax; Secure');
  const ft = JSON.parse(store.sg_ft || '{}');
  eq([ft.gclid, ft.wbraid, ft.gclsrc, ft.fbclid, ft.msclkid, ft.cq_cmp, ft.utm_content, ft.utm_term, ft.referrer, ft.landing_page], ['G1', 'W1', 'aw.ds', 'F1', 'M1', 'C1', 'ad1', '30x40 garage', 'https://www.google.com/search', 'https://southerngarage.com/steel-buildings/30x40'], 'every remaining click id and tag is captured (wbraid, gclsrc, fbclid, msclkid, cq_cmp, utm_content, utm_term), with the outside referrer');
  ok(/^fb\.1\.\d+\.F1$/.test(sandbox.window.SG_TRACK.ids().fbc || ''), 'a Facebook click id becomes fbc in Meta\'s format when the pixel cookie is absent');
  eq(sandbox.window.SG_TRACK.page(), { type: 'size', id: '30x40', name: '30x40', tier: 'tier1' }, '30x40 is read as a tier 1 size page'); }

server.close();
console.log(`\nsmoke: ${pass} checks passed, ${fails.length} failed`);
if (fails.length) { console.log(fails.map((f) => ' - ' + f).join('\n')); process.exit(1); }
