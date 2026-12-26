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
import * as touchFn from '../functions/api/touch.js';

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
const S = { upstream: 200, delay: 0, crmHang: false, metaHang: false, verifyDown: false, crm: [], meta: [], verify: [], pending: [], touch: [], env: {} };
// a touch with its empty fields dropped and its keys in order, so the browser's copy and the server-set cookie compare equal
const nz = (o) => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => v !== '' && v != null).sort(([a], [b]) => (a < b ? -1 : 1)));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const never = (signal) => new Promise((_, rej) => { if (signal) signal.addEventListener('abort', () => rej(new Error('aborted'))); });   // answers only when the caller gives up
const browserEnv = () => ({ GHL_LEAD_WEBHOOK_URL: `${CRM}/quote`, GHL_POPUP_WEBHOOK_URL: `${CRM}/popup`, GHL_DEALER_WEBHOOK_URL: `${CRM}/dealer`, META_PIXEL_ID: '1234567890', META_CAPI_ACCESS_TOKEN: fake('token'), META_TEST_EVENT_CODE: 'TEST00000' });
globalThis.fetch = async (u, init = {}) => {
  const url = String(u);
  if (url.startsWith(CRM)) { S.crm.push({ url, body: JSON.parse(init.body) }); if (S.crmHang) return never(init.signal); if (S.delay) await sleep(S.delay); return new Response('{}', { status: S.upstream }); }
  if (url.startsWith('https://graph.facebook.com/')) { S.meta.push({ url, body: JSON.parse(init.body) }); if (S.metaHang) return never(init.signal); return new Response('{"events_received":1}', { status: 200 }); }
  if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') { if (S.verifyDown) throw new Error('down'); const t = init.body.get('response'); S.verify.push(t); return new Response(JSON.stringify({ success: t === 'GOOD-TOKEN' }), { status: 200 }); }
  throw new Error('smoke: unexpected outside request to ' + url.split('?')[0]);
};
const settle = async () => { await Promise.all(S.pending.splice(0)); };

// ---------- the local server: cf/ as Cloudflare Pages serves it (slash-less pages), plus the real function ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain' };
const server = http.createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(req.url.split('?')[0]);
    if (path === '/api/touch') {
      const chunks = []; for await (const c of req) chunks.push(c);
      const headers = {}; for (const h of ['origin', 'referer', 'content-type', 'content-length']) if (req.headers[h]) headers[h] = req.headers[h];
      const request = new Request(`http://localhost:${PORT}${req.url}`, { method: req.method, headers, body: req.method === 'POST' ? Buffer.concat(chunks) : undefined });
      const r = req.method === 'POST' ? await touchFn.onRequestPost({ request, env: S.env }) : touchFn.onRequest();
      const set = r.headers.getSetCookie(); S.touch.push({ status: r.status, set, body: Buffer.concat(chunks).toString() });
      const h = Object.fromEntries(r.headers); delete h['set-cookie']; if (set.length) h['set-cookie'] = set;
      res.writeHead(r.status, h); return res.end();
    }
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
    eq(nz(JSON.parse(decodeURIComponent(c.value))), nz(n === 'sg_ft' ? ft0 : lt0), `${n} cookie holds the same touch as localStorage`);
    eq(c.path, '/', `${n} cookie path`); eq(c.sameSite, 'Lax', `${n} cookie SameSite`);
    ok(Math.abs(c.expires - (Date.now() / 1000 + 7776000)) < 120, `${n} cookie lasts 90 days (max-age=7776000)`); }
  // the touches are handed to the site's own server once, which sets the same two cookies from its side (kept 90 days by Safari too)
  await page.waitForFunction(() => true); for (let i = 0; i < 40 && !S.touch.length; i++) await sleep(50);
  eq([S.touch.length, S.touch[0] && S.touch[0].status, S.touch[0] && S.touch[0].set.length], [1, 204, 2], 'one post to /api/touch after the page loaded, answered with two server-set cookies');
  ok((S.touch[0] ? S.touch[0].set : []).every((c) => /^sg_[fl]t=[^;]+; Path=\/; Max-Age=7776000; SameSite=Lax$/.test(c)), 'each is set for 90 days, path /, SameSite=Lax (plus Secure on https)');
  eq(nz(JSON.parse(decodeURIComponent(((S.touch[0] || { set: [''] }).set[0].match(/^sg_ft=([^;]+)/) || [])[1] || '%7B%7D'))), nz(ft0), 'and it holds exactly the first touch');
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
  eq(nz(JSON.parse(decodeURIComponent(t.ck.sg_ft.value))), nz(ft0), 'page 2: first touch unchanged in the cookie'); eq(nz(JSON.parse(decodeURIComponent(t.ck.sg_lt.value))), nz(lt0), 'page 2: last touch unchanged in the cookie');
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
  eq(nz(JSON.parse(decodeURIComponent(t.ck.sg_ft.value))), nz(ft0), 'page 3: first touch unchanged in the cookie'); eq(nz(JSON.parse(decodeURIComponent(t.ck.sg_lt.value))), nz(lt0), 'page 3: last touch unchanged in the cookie');
  eq(S.touch.length, 1, 'no further post to /api/touch on pages 2 and 3: the cookies already hold these touches and are not rewritten');
  // localStorage wiped (a privacy tool, another browser profile): the cookie alone still carries the touch
  await page.evaluate(() => { localStorage.removeItem('sg_ft'); localStorage.removeItem('sg_lt'); });
  eq((await page.evaluate(() => SG_TRACK.attr())).gclid, 'TEST_GCLID', 'with localStorage wiped, the cookie still supplies the click id');
  await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.SG_TRACK);
  eq(nz(JSON.parse((await touches()).ls.ft)), nz(ft0), 'and the next page load restores localStorage from the cookie');
  eq(S.touch.length, 1, 'restoring from the cookie does not rewrite it (a script-written cookie would be short-lived in Safari)');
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
  ok(!('sg_leave_blank' in L) && !('cf_turnstile_token' in L), 'the hidden field and the Turnstile token are not passed on to the CRM');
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
  const failedId = (S.crm[0] || { body: {} }).body.event_id;
  ok((await page.locator('#sg-pop .pop__err').innerText()).includes('(205) 941-6115'), 'popup shows "that didn’t send" with the phone number');
  ok(await page.locator('#sg-pop .pop__done').isHidden(), 'popup does NOT show its thank-you');
  ok(await page.locator('#sg-pop .pop__cta').isEnabled() && (await page.locator('#sg-pop .pop__ctal').innerText()).trim().toLowerCase() === 'send my price', 'the button is live again for another try');
  q = await fb(); g = await ga();
  eq(named(q, 'Lead').length, 0, 'ZERO Lead fired in the browser after the failed send');
  eq(g.filter((e) => e[0] === 'generate_lead').length, 0, 'ZERO generate_lead after the failed send');
  eq(S.meta.length, 0, 'ZERO server events to Meta after the failed send');
  // the relay itself down (a plain 500 from /api/lead), and the network cut
  const failedTry = async (how, label) => { let release; const held = new Promise((r) => { release = r; });
    await page.route('**/api/lead*', async (r) => { await held; return how(r); });
    await page.click('#sg-pop .pop__cta'); await page.waitForFunction(() => /sending/i.test(document.querySelector('#sg-pop .pop__ctal').textContent));
    ok(await page.locator('#sg-pop .pop__err.is-vis').count() === 0, `${label}: the old error is cleared while the new try is on its way`);
    release(); await page.waitForSelector('#sg-pop .pop__err.is-vis', { timeout: 15000 }).catch(() => {}); await page.unroute('**/api/lead*');
    eq([named(await fb(), 'Lead').length, await page.locator('#sg-pop .pop__err.is-vis').count(), await page.locator('#sg-pop .pop__done').isHidden(), await page.locator('#sg-pop .pop__cta').isEnabled()], [0, 1, true, true], `${label}: ZERO Lead, the error shows again, no thank-you, the button is live`); };
  await failedTry((r) => r.fulfill({ status: 500, body: 'x' }), '/api/lead itself answers 500');
  await failedTry((r) => r.abort(), 'the connection drops');
  // the customer tries again and it goes through: counted once
  S.upstream = 200; S.crm.length = 0;
  await page.click('#sg-pop .pop__cta'); await page.waitForSelector('#sg-pop .pop__done:not([hidden])', { timeout: 15000 }).catch(() => {}); await settle();
  eq([S.crm.length, named(await fb(), 'Lead').length, S.meta.length], [1, 1, 1], 'the retry is delivered and counted exactly once (CRM, browser, server)');
  eq(S.crm[0] && S.crm[0].body.event_id, failedId, 'the retry carries the SAME event_id as the failed try (a lost answer can never become two leads at Meta)');

  // ===== 6. quote form: the send fails =====
  section('6. Quote form when the send fails');
  S.crm.length = 0; S.meta.length = 0; S.upstream = 500;
  await page.goto(`${O}/steel-buildings/30x50`, { waitUntil: 'load' }); await page.waitForFunction(() => window.SG_TRACK && window.SG_GUARD);
  await quiz(); await page.waitForFunction(() => /try again/i.test((document.querySelector('#sgq-next') || {}).textContent || ''), null, { timeout: 15000 }).catch(() => {}); await settle();
  ok(/try again/i.test(await page.locator('#sgq-next').innerText()), 'the quote form offers "try again"');
  ok(await page.locator('#sg-quote .qerr[role=alert]').isVisible() && (await page.locator('#sg-quote .qerr[role=alert]').innerText()).includes('(205) 941-6115'), 'the quote form SHOWS "that didn’t send" with the phone number');
  eq([named(await fb(), 'Lead').length, S.meta.length], [0, 0], 'ZERO Lead in the browser and on the server');
  const qFailedId = (S.crm[0] || { body: {} }).body.event_id;
  // a slow CRM: while the send is on its way the customer cannot go back and send a second copy
  S.upstream = 200; S.crm.length = 0; S.delay = 3000;
  await page.click('#sgq-next'); await page.waitForFunction(() => /sending/i.test(document.querySelector('#sgq-next').textContent));
  eq([await page.locator('#sgq-back').isDisabled(), await page.locator('#sgq-next').isDisabled()], [true, true], 'while sending, Back and Send are both off');
  await page.evaluate(() => { const b = document.getElementById('sgq-back'); b.disabled = false; b.click(); }); await page.waitForTimeout(300);   // even if Back is forced
  for (let i = 0; i < 3; i++) { if (await page.locator('#sgq-zip').isVisible().catch(() => false)) await page.click('#sgq-next').catch(() => {}); else if (await page.locator('#sgq-name').isVisible().catch(() => false)) { await page.click('#sgq-next').catch(() => {}); break; } await page.waitForTimeout(250); }
  await page.waitForFunction(() => [...window.fbq.queue].some((a) => a[1] === 'Lead'), null, { timeout: 15000 }).catch(() => {}); await settle(); S.delay = 0;
  eq([S.crm.length, named(await fb(), 'Lead').length, S.meta.length, S.crm[0] && S.crm[0].body.event_id === qFailedId], [1, 1, 1, true], 'one post, one Lead, one server event, and the same event_id as the failed try');
  // the same visitor now asks about another size: the form must work a second time, as a new lead
  S.crm.length = 0; S.meta.length = 0;
  await page.evaluate(() => window.SGQ.preset({ size: '30x50' })); await page.waitForSelector('#sg-quote .qopt, #sgq-zip, #sgq-name');
  await quiz(); await page.waitForSelector('#sg-quote .qdone', { timeout: 15000 }).catch(() => {}); await settle();
  eq([S.crm.length, named(await fb(), 'Lead').length, S.crm[0] && S.crm[0].body.event_id !== qFailedId], [1, 2, true], 'a second quote from the same page is sent and counted, with its own event_id');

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
  eq(await page.locator('input[name=sg_leave_blank]').count(), 1, 'one hidden field on the page'); ok(await page.locator('input[name=sg_leave_blank]').isHidden(), 'a person cannot see it');
  await page.evaluate(() => { document.querySelector('input[name=sg_leave_blank]').value = 'http://spam.example'; });
  const [hp] = await Promise.all([page.waitForResponse((r) => r.url().includes('/api/lead')), page.click('#sg-pop .pop__cta')]); await page.waitForTimeout(500); await settle();
  eq([hp.status(), S.crm.length, S.meta.length, named(await fb(), 'Lead').length], [200, 0, 0, 0], 'the robot is told "ok"; nothing reaches the CRM or Meta, and no Lead is counted');

  await page.goto(`${O}/dealer-program`, { waitUntil: 'load' }); await page.waitForFunction(() => window.SG_TRACK && window.SG_GUARD);
  for (let i = 0; i < 12 && !(await page.locator('#dlr-name').isVisible().catch(() => false)); i++) { await page.locator('.qcard .qopt').first().click(); await page.waitForTimeout(350); }
  await page.fill('#dlr-name', PERSON.name); await page.fill('#dlr-phone', PERSON.phone); await page.fill('#dlr-email', PERSON.email); await page.fill('#dlr-zip', PERSON.zip);
  await page.evaluate(() => { document.querySelector('input[name=sg_leave_blank]').value = 'http://spam.example'; });
  await Promise.all([page.waitForResponse((r) => r.url().includes('/api/lead')), page.click('#dlr-next')]); await page.waitForTimeout(500); await settle();
  eq([S.crm.length, S.meta.length, named(await fb(), 'SubmitApplication').length, named(await fb(), 'Lead').length], [0, 0, 0, 0], 'the same on the dealer form: nothing forwarded, nothing counted');

  // ===== 9. the person check (Cloudflare Turnstile) switched on =====
  section('9. Turnstile switched on (site key in the page, secret at the relay)');
  // the page exactly as tools/cf.mjs writes it when TURNSTILE_SITE_KEY is set, and a stand-in for Cloudflare's script
  const SITE_KEY = '1x00000000000000000000AA';   // Cloudflare's published always-passes TEST key, not a real one
  const withKey = async (route) => { const r = await route.fetch(); let body = await r.text(); const mark = '})(window.SG_CONFIG,location.origin)</script>';
    if (body.includes(mark)) body = body.replace(mark, `c.turnstile=${JSON.stringify(SITE_KEY)};` + mark); return route.fulfill({ response: r, body }); };
  const isPage = (u) => String(u).startsWith(O) && !/\.[a-z0-9]+(\?|$)/.test(String(u).slice(O.length)) && !String(u).includes('/api/');
  await page.route(isPage, withKey);
  let tsScript = 'ok', rendered = 0;
  await ctx.route('https://challenges.cloudflare.com/**', (route) => { if (tsScript !== 'ok') return route.abort(); rendered++;
    return route.fulfill({ contentType: 'text/javascript', body: 'window.turnstile={render:function(b,o){window.__tsKey=o.sitekey;setTimeout(function(){o.callback("GOOD-TOKEN")},40);return "w"+Math.random()},remove:function(){}};window.__sgTs&&window.__sgTs();' }); });
  S.env = { ...browserEnv(), TURNSTILE_SECRET_KEY: fake('turnstile-secret') };
  S.crm.length = 0; S.meta.length = 0; S.verify.length = 0;
  await openPopup('/concrete-slabs');
  eq(await page.evaluate(() => window.SG_CONFIG.turnstile), SITE_KEY, 'the page carries the site key');
  await page.click('#sg-pop .pop__cta'); await page.waitForSelector('#sg-pop .pop__done:not([hidden])', { timeout: 15000 }).catch(() => {}); await settle();
  eq([S.verify, S.crm.length, S.crm[0] && S.crm[0].body.relay_turnstile, 'cf_turnstile_token' in ((S.crm[0] || {}).body || {}), named(await fb(), 'Lead').length, S.meta.length], [['GOOD-TOKEN'], 1, 'pass', false, 1, 1], 'a real visitor: token made in the page, checked at the relay, lead delivered as "pass" and counted once');
  eq(await page.evaluate(() => window.__tsKey), SITE_KEY, 'the check was rendered with the site key');
  eq(rendered, 1, 'Cloudflare\'s script was fetched once, for the form');
  { const before = rendered; await page.goto(`${O}/steel-buildings/30x30`, { waitUntil: 'load' }); await page.waitForFunction(() => window.SG_GUARD); await page.waitForTimeout(400);
    eq(rendered, before, 'a plain page view does not fetch Cloudflare\'s script (only a form in use does)'); }
  // the visitor's browser blocks Cloudflare's script (an ad blocker). With TURNSTILE_MODE=enforce the post is refused, and
  // the form says so with the phone number
  tsScript = 'blocked'; S.crm.length = 0; S.meta.length = 0; S.env.TURNSTILE_MODE = 'enforce';
  await openPopup('/rv-covers');
  await page.click('#sg-pop .pop__cta'); await page.waitForSelector('#sg-pop .pop__err.is-vis', { timeout: 15000 }).catch(() => {}); await settle();
  eq([S.crm.length, named(await fb(), 'Lead').length, await page.locator('#sg-pop .pop__done').isHidden(), (await page.locator('#sg-pop .pop__err').innerText()).includes('(205) 941-6115')], [0, 0, true, true], 'check script blocked, enforce mode: not forwarded, not counted, the visitor is told to call or text');
  // the same visitor in the default mode: the lead is kept
  delete S.env.TURNSTILE_MODE;
  await page.click('#sg-pop .pop__cta'); await page.waitForSelector('#sg-pop .pop__done:not([hidden])', { timeout: 15000 }).catch(() => {}); await settle();
  eq([S.crm.length, S.crm[0] && S.crm[0].body.relay_turnstile, named(await fb(), 'Lead').length, S.meta.length], [1, 'missing', 1, 0], 'check script blocked, default mode: the lead still reaches the CRM, marked "missing"; Meta\'s server event is held back');
  // Cloudflare's check reports an error first and delivers its token a moment later (it retries by itself): the token is used
  tsScript = 'ok'; S.crm.length = 0; S.verify.length = 0; S.env.TURNSTILE_MODE = 'enforce';
  await ctx.unroute('https://challenges.cloudflare.com/**');
  await ctx.route('https://challenges.cloudflare.com/**', (route) => route.fulfill({ contentType: 'text/javascript', body: 'window.turnstile={render:function(b,o){setTimeout(function(){o["error-callback"]("110600")},30);setTimeout(function(){o.callback("GOOD-TOKEN")},900);return "w"},remove:function(){}};window.__sgTs&&window.__sgTs();' }));
  await openPopup('/steel-barns');
  await page.click('#sg-pop .pop__cta'); await page.waitForSelector('#sg-pop .pop__done:not([hidden])', { timeout: 15000 }).catch(() => {}); await settle();
  eq([S.verify, S.crm.length, S.crm[0] && S.crm[0].body.relay_turnstile], [['GOOD-TOKEN'], 1, 'pass'], 'an early error from the check does not send the form without its token');
  // ----- a lead is never held up by the check -----
  // (a) the check starts while the form is being filled in, so the token is ready before send is pressed
  await ctx.unroute('https://challenges.cloudflare.com/**'); delete S.env.TURNSTILE_MODE;
  const tsStub = (body) => ctx.route('https://challenges.cloudflare.com/**', (route) => route.fulfill({ contentType: 'text/javascript', body: 'window.__tsN=0;window.turnstile={render:function(b,o){window.__tsN++;' + body + 'return "w"+window.__tsN},remove:function(){}};window.__sgTs&&window.__sgTs();' }));
  const sendAndTime = async () => { const t0 = Date.now(); await page.click('#sg-pop .pop__cta'); await page.waitForSelector('#sg-pop .pop__done:not([hidden])', { timeout: 20000 }).catch(() => {}); const ms = Date.now() - t0; await settle(); return ms; };
  await tsStub('setTimeout(function(){o.callback("GOOD-TOKEN")},40);');
  S.crm.length = 0; S.verify.length = 0;
  await openPopup('/steel-carports'); await page.waitForFunction(() => window.__tsN >= 1, null, { timeout: 5000 }).catch(() => {});
  eq(await page.evaluate(() => window.__tsN), 1, 'the check has already run while the form was being filled in, before send is pressed');
  { const ms = await sendAndTime();
    eq([S.verify, S.crm.length, S.crm[0] && S.crm[0].body.relay_turnstile, await page.evaluate(() => window.__tsN)], [['GOOD-TOKEN'], 1, 'pass', 1], 'the ready token is used: delivered as "pass" with no second check');
    ok(ms < 2500, `with the token ready, sending does not wait for the check (${ms} ms)`); }
  // (b) a token goes stale after about five minutes: a form left open that long gets a new one at send, not a refused one
  S.crm.length = 0; S.verify.length = 0;
  await openPopup('/steel-garages'); await page.waitForFunction(() => window.__tsN >= 1, null, { timeout: 5000 }).catch(() => {}); await page.waitForTimeout(300);   // the token has arrived
  await page.evaluate(() => { const real = Date.now.bind(Date); Date.now = () => real() + 6 * 60 * 1000; });
  { await sendAndTime();
    eq([await page.evaluate(() => window.__tsN), S.verify, S.crm.length, S.crm[0] && S.crm[0].body.relay_turnstile], [2, ['GOOD-TOKEN'], 1, 'pass'], 'a form left open six minutes: the stale token is replaced by a new one, lead delivered as "pass"'); }
  // (c) the check never answers (a browser that Cloudflare keeps waiting): the lead is sent anyway, within a few seconds
  await ctx.unroute('https://challenges.cloudflare.com/**'); await tsStub('');
  S.crm.length = 0; S.meta.length = 0;
  await openPopup('/commercial-steel-buildings');
  { const ms = await sendAndTime();
    eq([S.crm.length, S.crm[0] && S.crm[0].body.relay_turnstile, S.meta.length], [1, 'missing', 0], 'check never answers: the lead still reaches the CRM, marked "missing"');
    ok(ms < 5500, `check never answers: the form waits at most a few seconds before sending (${ms} ms)`); }
  // (d) the same, on a form that has been open longer than the check is ever given: no wait at all
  S.crm.length = 0;
  await openPopup('/steel-workshops'); await page.waitForTimeout(10300);
  { const ms = await sendAndTime();
    eq([S.crm.length, S.crm[0] && S.crm[0].body.relay_turnstile], [1, 'missing'], 'check never answered while the form was filled in: the lead is delivered');
    ok(ms < 2500, `check never answered while the form was filled in: sending does not wait for it again (${ms} ms)`); }
  await ctx.unroute('https://challenges.cloudflare.com/**'); await page.unroute(isPage); S.env = browserEnv();

  // ===== the tracking script is blocked (an ad blocker): the lead must still arrive, and the server still tells Meta =====
  section('9b. track.js blocked by the visitor\'s browser');
  S.crm.length = 0; S.meta.length = 0;
  await page.route('**/assets/track.js*', (r) => r.abort());
  await page.goto(`${O}/financing`, { waitUntil: 'load' }); await page.waitForFunction(() => window.SGPopup && window.SG_GUARD);
  eq(await page.evaluate(() => [typeof window.SG_TRACK, typeof window.fbq]), ['undefined', 'undefined'], 'no tracking script, no pixel');
  await page.evaluate(() => SGPopup.open()); await page.waitForSelector('#sg-pop.is-on'); for (const k of ['name', 'phone', 'email', 'zip']) await page.fill(`#sg-pop input[name=${k}]`, PERSON[k]);
  await page.click('#sg-pop .pop__cta'); await page.waitForSelector('#sg-pop .pop__done:not([hidden])', { timeout: 15000 }).catch(() => {}); await settle();
  eq([S.crm.length, S.meta.length, /^sg\.\d+\.[a-z0-9]+$/.test((S.crm[0] || { body: {} }).body.event_id || ''), S.meta[0] && S.meta[0].body.data[0].event_id === S.crm[0].body.event_id], [1, 1, true, true], 'the lead reaches the CRM with an event id the form made itself, and the relay reports the Lead to Meta');
  { S.crm.length = 0; S.meta.length = 0; await page.goto(`${O}/financing`, { waitUntil: 'load' }); await page.waitForFunction(() => window.SGPopup && window.SG_GUARD);
    await page.evaluate(() => SGPopup.open()); await page.waitForSelector('#sg-pop.is-on'); for (const k of ['name', 'phone', 'email', 'zip']) await page.fill(`#sg-pop input[name=${k}]`, PERSON[k]);
    let drop = true; await page.route('**/api/lead*', async (r) => { if (!drop) return r.fallback(); drop = false; await r.fetch().catch(() => {}); return r.abort(); });   // the relay delivers, the answer is lost
    await page.click('#sg-pop .pop__cta'); await page.waitForSelector('#sg-pop .pop__err.is-vis', { timeout: 15000 }).catch(() => {});
    await page.click('#sg-pop .pop__cta'); await page.waitForSelector('#sg-pop .pop__done:not([hidden])', { timeout: 15000 }).catch(() => {}); await settle(); await page.unroute('**/api/lead*');
    eq([S.crm.length, S.crm[0] && S.crm[1] && S.crm[0].body.event_id === S.crm[1].body.event_id, /^sg\.\d+\./.test((S.crm[0] || { body: {} }).body.event_id || ''), S.meta[0] && S.meta[1] && S.meta[0].body.data[0].event_id === S.meta[1].body.data[0].event_id], [2, true, true, true], 'tracking blocked and the answer lost: the retry carries the same event_id, so the CRM and Meta can treat the two as one lead'); }
  await page.unroute('**/assets/track.js*');

  // ===== a later visit from somewhere else: the ad click id is not lost =====
  section('9c. The customer comes back later from a plain search result');
  await page.goto(`${O}/financing`, { waitUntil: 'load', referer: 'https://www.google.com/' }); await page.waitForFunction(() => window.SG_TRACK);
  const back = await page.evaluate(() => ({ a: SG_TRACK.attr(), ids: SG_TRACK.ids() }));
  eq([back.a.sg_lt.referrer, 'gclid' in back.a.sg_lt, back.a.sg_ft.gclid, back.a.gclid, back.a.gbraid], ['https://www.google.com/', false, 'TEST_GCLID', 'TEST_GCLID', 'TEST_GBRAID'], 'last touch is now the search visit, first touch still holds the ad click, and the click ids are still sent with the form');

  // ===== the older set-up: the form posts straight to a CRM address on another site =====
  section('9d. Posting straight to a CRM on another site (the GoHighLevel build\'s way) still works');
  const LEGACY = 'https://legacy-crm.smoke.invalid/hook'; const legacy = [];
  await ctx.route('https://legacy-crm.smoke.invalid/**', (route) => { const rq = route.request(); legacy.push(rq.method());
    return rq.method() === 'OPTIONS' ? route.fulfill({ status: 200, body: '' }) : route.fulfill({ status: 200, body: 'ok' }); });   // no cross-site permission headers, like the real CRM
  await page.route(isPage, async (route) => { const r = await route.fetch(); const body = (await r.text()).replace('webhook:o+"/api/lead?f=popup"', `webhook:${JSON.stringify(LEGACY)}`); return route.fulfill({ response: r, body }); });
  await openPopup('/how-its-built');
  eq(await page.evaluate(() => window.SG_CONFIG.popup.webhook), LEGACY, 'the page is set to post to the outside address');
  await page.click('#sg-pop .pop__cta'); await page.waitForSelector('#sg-pop .pop__done:not([hidden])', { timeout: 15000 }).catch(() => {});
  eq([await page.locator('#sg-pop .pop__done').isVisible(), legacy.includes('POST'), named(await fb(), 'Lead').length], [true, true, 1], 'it is re-sent as a simple request, the thank-you shows and one Lead is counted');
  await page.unroute(isPage);

  section('9e. Tag Manager and the pixel script wait for the page to paint; the ad click is saved at once');
  { const tagRun = async (name, { slowPicture, touchAt }, check) => {
      const c2 = await browser.newContext({ viewport: { width: 390, height: 844 } }); const asked = [];
      await c2.route((u) => !String(u).startsWith(O), (route) => { asked.push(route.request().url().split('?')[0]); return route.abort(); });
      if (slowPicture) await c2.route((u) => String(u).startsWith(O + '/covers/hero'), async (route) => { await new Promise((r) => setTimeout(r, 3500)); return route.continue().catch(() => {}); });
      await c2.addInitScript(() => { const t = window.__t = {}; requestAnimationFrame(() => { t.frame = performance.now(); }); addEventListener('load', () => { t.load = performance.now(); });
        new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.tagName === 'SCRIPT' && n.src) { if (/googletagmanager\.com\/gtm\.js/.test(n.src)) t.gtm = performance.now(); if (/connect\.facebook\.net/.test(n.src)) t.fb = performance.now(); } }).observe(document, { childList: true, subtree: true }); });
      const p2 = await c2.newPage(); const errs = []; p2.on('pageerror', (e) => errs.push(e.message));
      await p2.goto(O + '/?gclid=TAG_TIMING&utm_source=google', { waitUntil: 'commit' });
      await p2.waitForFunction(() => window.SG_TRACK && window.__t && window.__t.frame, null, { timeout: 10000 });
      const early = await p2.evaluate(() => ({ ft: JSON.parse(localStorage.getItem('sg_ft') || '{}').gclid, cookie: /(?:^|; )sg_ft=/.test(document.cookie), queue: [...window.fbq.queue].map((a) => a[0] + ':' + (a[1] === 'PageView' ? a[1] : 'id')), started: !!(window.__t.gtm || window.__t.fb), gtmStart: (window.dataLayer || []).some((e) => e && e.event === 'gtm.js') }));
      if (touchAt != null) { await p2.waitForTimeout(touchAt); await p2.mouse.move(100, 300); await p2.mouse.down(); await p2.mouse.up(); }
      await p2.waitForFunction(() => window.__t.gtm && window.__t.fb, null, { timeout: 8000 }).catch(() => {});
      await p2.waitForTimeout(300);
      const t = await p2.evaluate(() => ({ ...window.__t, n: document.querySelectorAll('script[src*="googletagmanager.com/gtm.js"],script[src*="connect.facebook.net"]').length, gtmStart: (window.dataLayer || []).filter((e) => e && e.event === 'gtm.js').length, queue: [...window.fbq.queue].map((a) => a[1]) }));
      check(early, t, asked, errs); await c2.close(); };
    await tagRun('slow page, no touch', { slowPicture: true }, (early, t, asked, errs) => {
      eq([early.ft, early.cookie, early.queue, early.started, early.gtmStart], ['TAG_TIMING', true, ['init:id', 'track:PageView'], false, false], 'slow page: the ad click is saved and PageView is queued before either outside script is asked for');
      ok(t.gtm - t.frame >= 1900 && t.gtm - t.frame <= 3200 && t.fb - t.frame >= 1900 && t.gtm < (t.load || 1e9), `slow page: both scripts start about 2 s after the first frame, without waiting for the slow picture (${Math.round(t.gtm - t.frame)} ms after the frame)`);
      eq([t.n, t.gtmStart, asked.filter((u) => /gtm\.js|fbevents\.js/.test(u)).length, errs.length], [2, 1, 2, 0], 'slow page: each script is asked for exactly once, and nothing breaks'); });
    await tagRun('fast page, no touch', {}, (early, t) => {
      ok(t.load && t.gtm >= t.load && t.fb >= t.load && t.gtm - t.load < 1500, `fast page: both scripts start right after the page has finished loading (${Math.round(t.gtm - (t.load || 0))} ms after load), not during it`);
      eq([t.n, t.queue.includes('PageView')], [2, true], 'fast page: one copy of each script, PageView still queued for it'); });
    await tagRun('slow page, early touch', { slowPicture: true, touchAt: 250 }, (early, t) => {
      ok(t.gtm - t.frame < 1500 && t.fb - t.frame < 1500 && t.n === 2 && t.gtmStart === 1, `a touch starts both scripts at once (${Math.round(t.gtm - t.frame)} ms after the first frame), once each`); }); }

  ok(errors.length === 0, `no JavaScript errors on any page (${errors.slice(0, 2).join(' | ')})`);
  const strangers = [...new Set(outside)].filter((u) => !/^https:\/\/(www\.googletagmanager\.com|connect\.facebook\.net|www\.facebook\.com|api\.zippopotam\.us|get\.geojs\.io)\//.test(u));
  eq(strangers, [], 'the pages asked for nothing outside except Tag Manager, the pixel and the two existing ZIP / area lookups (all blocked here)');
} catch (e) { fails.push('the browser run stopped: ' + e.message); console.log('  FAIL  the browser run stopped: ' + e.message.split('\n')[0]); }
await browser.close();

// ===== 10. the relay on its own =====
section('10. The lead relay on its own (person check, limits, money rule)');
const post = async (body, { env = {}, f = 'quote', origin = O, raw, hold } = {}) => { S.crm.length = 0; S.meta.length = 0; S.verify.length = 0;
  const request = new Request(`${O}/api/lead?f=${f}`, { method: 'POST', headers: { 'content-type': 'application/json', ...(origin ? { origin } : {}), 'cf-connecting-ip': '203.0.113.7', 'user-agent': 'smoke' }, body: raw || JSON.stringify(body) });
  const r = await relay.onRequestPost({ request, env: { GHL_LEAD_WEBHOOK_URL: `${CRM}/quote`, ...env }, waitUntil: (p) => S.pending.push(p) }); if (!hold) await settle();
  return { status: r.status, json: await r.json(), crm: S.crm.slice(), meta: S.meta.slice() }; };
const base = { name: 'Smoke Tester', phone: '2055550123', email: 'smoke@example.com', zip: '35045', event_id: 'sg.1.abc' };
const TS = { TURNSTILE_SECRET_KEY: fake('turnstile-secret') }, META = { META_PIXEL_ID: '1234567890', META_CAPI_ACCESS_TOKEN: fake('token') };
let r = await post(base);
eq([r.status, r.crm.length, r.crm[0] && r.crm[0].body.relay_turnstile, r.meta.length], [200, 1, 'off', 0], 'no Turnstile secret and no Meta token (local preview): the lead is forwarded, the check is off, Meta is not called');
const ENF = { ...TS, TURNSTILE_MODE: 'enforce' };
r = await post(base, { env: ENF }); eq([r.status, r.json.error, r.crm.length], [403, 'turnstile', 0], 'Turnstile in enforce mode, no token: refused, nothing forwarded');
r = await post({ ...base, cf_turnstile_token: 'BAD' }, { env: ENF }); eq([r.status, r.crm.length], [403, 0], 'Turnstile in enforce mode, bad token: refused');
r = await post({ ...base, cf_turnstile_token: 'BAD' }, { env: { ...TS, ...META } }); eq([r.status, r.crm.length, r.crm[0] && r.crm[0].body.relay_turnstile, r.meta.length], [200, 1, 'fail', 0], 'default mode, bad token: forwarded to the CRM marked "fail", NOT reported to Meta');
r = await post({ ...base, cf_turnstile_token: 'GOOD-TOKEN' }, { env: { ...TS, ...META } }); eq([r.status, r.crm.length, r.crm[0] && r.crm[0].body.relay_turnstile, r.meta.length], [200, 1, 'pass', 1], 'Turnstile on, good token: forwarded as "pass" and reported to Meta');
{ const q = await post({ ...base, name: '  Jane  Anne Smith ', city: 'Mc Calla', first_name: undefined, last_name: undefined, full_name: undefined }, { env: {} }); const b = (q.crm[0] || {}).body || {};
  eq([b.first_name, b.last_name, b.full_name, b.city], ['Jane', 'Anne Smith', 'Jane Anne Smith', 'McCalla'], 'a form that sends only one name box: the CRM gets first, last and full name, and the town as people write it');
  const k = await post({ ...base, name: 'Jane Smith', first_name: 'Janie', last_name: 'S', full_name: 'Jane Smith', city: 'Clanton' }, { env: {} }); const c = (k.crm[0] || {}).body || {};
  eq([c.first_name, c.last_name, c.city], ['Janie', 'S', 'Clanton'], 'a form that already sends first and last name: they are passed on unchanged'); }
r = await post(base, { env: { ...TS, ...META } }); eq([r.status, r.crm.length, r.crm[0] && r.crm[0].body.relay_turnstile, r.meta.length], [200, 1, 'missing', 0], 'default mode, no token: still forwarded to the CRM, marked "missing", NOT reported to Meta');
S.verifyDown = true; r = await post({ ...base, cf_turnstile_token: 'GOOD-TOKEN' }, { env: TS }); S.verifyDown = false;
eq([r.status, r.crm.length, r.crm[0] && r.crm[0].body.relay_turnstile], [200, 1, 'unverified'], 'Cloudflare\'s check unreachable: the lead is NOT lost, it is forwarded marked "unverified"');
r = await post({ ...base, sg_leave_blank: 'http://spam.example' }, { env: META }); eq([r.status, r.json.ok, r.crm.length, r.meta.length], [200, true, 0, 0], 'hidden field filled: answered "ok", nothing forwarded');
r = await post(base, { env: { GHL_LEAD_WEBHOOK_URL: '' } }); eq([r.status, r.json.error], [503, 'not-configured'], 'no webhook set: 503, so the form shows its error instead of a false thank-you');
r = await post(base, { env: { GHL_LEAD_WEBHOOK_URL: '', GHL_WEBHOOK_URL: `${CRM}/quote` } }); eq([r.status, r.crm.length], [200, 1], 'GHL_WEBHOOK_URL is accepted as the webhook name too');
r = await post(base, { origin: 'https://evil.example' }); eq([r.status, r.crm.length], [403, 0], 'a post from another website is refused');
r = await post(base, { origin: '' }); eq(r.status, 403, 'a post with no origin is refused');
r = await post({ name: 'x' }); eq([r.status, r.json.error], [400, 'contact'], 'no phone and no email: refused');
r = await post({ ...base, note: 'x'.repeat(21000) }); eq([r.status, r.json.error, r.crm.length], [400, 'size', 0], 'an oversized post is refused (valid JSON, over 20,000 bytes)');
r = await post({ ...base, note: 'é'.repeat(10500) }); eq([r.status, r.json.error], [400, 'size'], 'the limit counts bytes, not characters');
r = await post({ ...base, note: 'x'.repeat(15000) }); eq([r.status, r.crm[0] && r.crm[0].body.note.length], [200, 2000], 'a post under the limit goes through, with long text cut to 2,000 characters');
r = await post(base, { f: 'anything-else' }); eq([r.status, r.crm[0] && r.crm[0].body.relay_form], [200, 'quote'], 'an unknown form name is treated as the quote form');
r = await post({ ...base, name: 'Mary Ann Smith-Jones' }, { env: META }); eq([r.meta[0].body.data[0].user_data.fn, r.meta[0].body.data[0].user_data.ln], [[sha('mary')], [sha('smithjones')]], 'a three-word name: first word and last word are the first and last name');
r = await post(null, { raw: '{not json' }); eq(r.status, 400, 'a malformed post is refused');
r = await post({ ...base, price: 22999, total: '$22,999', size: '30x40', slab: true }, { env: META });
eq([r.meta.length, r.meta[0] && 'value' in r.meta[0].body.data[0].custom_data], [1, false], 'money rule: a lead that mentions a $22,999 building sends NO value to Meta');
ok(r.meta[0] && !JSON.stringify(r.meta[0].body.data[0]).includes('22999') && !JSON.stringify(r.meta[0].body.data[0]).includes('22,999'), 'money rule: the price appears nowhere in the Meta event');
r = await post({ ...base, price: 22999 }, { env: { ...META, META_LEAD_VALUE: '75' } }); eq([r.meta[0].body.data[0].custom_data.value, r.meta[0].body.data[0].custom_data.currency], [75, 'USD'], 'a flat stand-in set by the owner (META_LEAD_VALUE) is the only value ever sent');
r = await post({ ...base, price: 22999 }, { env: { ...META, META_LEAD_VALUE: '75' }, f: 'dealer' }); eq([r.meta[0].body.data[0].event_name, 'value' in r.meta[0].body.data[0].custom_data], ['SubmitApplication', false], 'a dealer application never carries a value');
r = await post({ ...base, event_id: undefined }, { env: META }); eq([r.status, r.crm.length, r.meta.length, /^sg\.srv\.[0-9a-f-]{36}$/.test(r.crm[0].body.event_id), r.meta[0] && r.meta[0].body.data[0].event_id === r.crm[0].body.event_id], [200, 1, 1, true, true], 'no event_id from the browser (tracking blocked): the relay makes one, gives it to the CRM and reports to Meta with it');
r = await post({ ...base, sg_ft: { fbclid: 'OLDCLICK', ts: '2026-12-01T10:00:00.000Z' }, sg_lt: { utm_source: 'google', ts: '2026-12-10T10:00:00.000Z' } }, { env: META });
eq(r.meta[0].body.data[0].user_data.fbc, `fb.1.${Date.parse('2026-12-01T10:00:00.000Z')}.OLDCLICK`, 'fbc comes from the newest touch that has a Facebook click id, even when the last touch has none');
r = await post({ ...base, sg_lt: { gclid: 'G'.repeat(480), utm_campaign: 'c'.repeat(480) } }); eq([r.crm[0].body.sg_lt.gclid.length, r.crm[0].body.lt_gclid.length, r.crm[0].body.sg_lt.utm_campaign.length], [480, 480, 300], 'a long ad click id reaches the CRM whole; other text is cut to 300');
{ S.metaHang = true; const t0 = Date.now(); r = await post(base, { env: META, hold: true }); const ms = Date.now() - t0;
  await sleep(150); S.metaHang = false;   // the background call starts after the answer has gone out, and is left hanging
  ok(r.status === 200 && ms < 1500 && S.pending.length === 1 && S.meta.length === 1, `Meta never answers: the form still gets its 200 at once (${ms} ms); the Meta call is left to finish in the background`); S.pending.length = 0; }
{ S.crmHang = true; const t0 = Date.now(); r = await post(base, { env: { ...META, CRM_TIMEOUT_MS: '200' } }); const ms = Date.now() - t0; S.crmHang = false;
  eq([r.status, r.json.error, r.crm.length, r.meta.length], [502, 'upstream', 2, 0], 'the CRM takes the connection and never answers: two timed tries, then 502 so the form shows its error'); ok(ms < 3000, `and it does not hang (${ms} ms)`); }
r = await post({ ...base, fbp: 'fb.1.1700000000000.1234567890', sg_ft: { fbclid: 'FBCLICK', ts: '2026-12-01T10:00:00.000Z', evil: '<script>', utm_source: 'x'.repeat(900), nested: { a: 1 } }, sg_lt: 'not-an-object' }, { env: META });
eq([Object.keys(r.crm[0].body.sg_ft).sort(), r.crm[0].body.sg_ft.utm_source.length, 'sg_lt' in r.crm[0].body, r.crm[0].body.ft_fbclid], [['fbclid', 'ts', 'utm_source'], 300, false, 'FBCLICK'], 'first/last touch are cleaned: unknown keys dropped, long text cut, junk ignored');
eq([r.meta[0].body.data[0].user_data.fbp, r.meta[0].body.data[0].user_data.fbc], ['fb.1.1700000000000.1234567890', `fb.1.${Date.parse('2026-12-01T10:00:00.000Z')}.FBCLICK`], 'fbp is passed, and fbc is built from the stored Facebook click id in Meta\'s format');
S.upstream = 500; r = await post(base, { env: META }); S.upstream = 200; eq([r.status, r.json.error, r.crm.length, r.meta.length], [502, 'upstream', 2, 0], 'CRM answers 500: tried twice, 502 to the form, nothing to Meta');
{ const g = await relay.onRequest({ request: new Request(`${O}/api/lead`) }); eq(g.status, 405, 'a GET to the relay is refused'); }

// ===== 11. the cookie on the real (https) site =====
section('10b. /api/touch on its own');
{ const call = async (body, { origin = O, url = `${O}/api/touch`, raw } = {}) => touchFn.onRequestPost({ request: new Request(url, { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: raw !== undefined ? raw : JSON.stringify(body) }), env: {} });
  const T1 = { gclid: 'G'.repeat(480), utm_source: 'google', landing_page: 'https://southerngarage.com/', referrer: '', ts: '2026-12-22T10:00:00.000Z', evil: '<script>', nested: { a: 1 } };
  let r = await call({ sg_ft: T1, sg_lt: T1 }, { url: 'https://southerngarage.com/api/touch', origin: 'https://southerngarage.com' }); let set = r.headers.getSetCookie();
  eq([r.status, set.length, set.every((c) => /; Path=\/; Max-Age=7776000; SameSite=Lax; Secure$/.test(c))], [204, 2, true], 'on https both cookies are set for 90 days with Secure');
  const back = JSON.parse(decodeURIComponent(set[0].match(/^sg_ft=([^;]+)/)[1]));
  eq([back.gclid.length, back.utm_source, 'evil' in back, 'nested' in back, 'referrer' in back], [480, 'google', false, false, false], 'the click id is whole; unknown and empty fields are dropped');
  r = await call({ sg_ft: T1 }, { origin: 'https://evil.example' }); eq([r.status, r.headers.getSetCookie().length], [403, 0], 'a post from another site is refused, no cookie');
  r = await call(null, { raw: 'not json' }); eq([r.status, r.headers.getSetCookie().length], [400, 0], 'text that is not JSON: refused');
  r = await call({ sg_ft: { utm_source: 'x' } }); eq([r.status, r.headers.getSetCookie().length], [204, 0], 'a touch with no time is not turned into a cookie');
  r = await call({ sg_ft: { ...T1, note: 'x'.repeat(9000) } }); eq(r.status, 400, 'an oversized post is refused');
  const long = { ...T1, utm_campaign: 'c'.repeat(300), utm_content: 'd'.repeat(300), utm_term: 'e'.repeat(300), referrer: 'https://r.example/' + 'f'.repeat(280), landing_page: 'https://southerngarage.com/' + 'g'.repeat(270), gbraid: 'B'.repeat(500), wbraid: 'W'.repeat(500), fbclid: 'F'.repeat(500), msclkid: 'M'.repeat(500), gclid: 'G'.repeat(500) };
  r = await call({ sg_ft: long }); set = r.headers.getSetCookie();
  ok(set.length === 1 && set[0].length < 4096 && JSON.parse(decodeURIComponent(set[0].match(/^sg_ft=([^;]+)/)[1])).gclid.length === 500 && !/utm_term/.test(decodeURIComponent(set[0])), 'a touch too long for a cookie is set in short form: every click id whole, the long extras left out');
  eq((touchFn.onRequest()).status, 405, 'anything but POST gets 405'); }

section('11. The cookie as written on https');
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
