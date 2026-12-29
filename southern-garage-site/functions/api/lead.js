// Lead relay for Cloudflare Pages (runs on the server, never in the browser).
//
// The quote form, the popup and the dealer form post their answers here as JSON. This function checks the post, forwards it
// to the CRM's inbound webhook and, when Meta's server-side reporting is switched on, reports the same lead to Meta with the
// same event id the browser used, so the two are counted as one.
//
// NOTHING SECRET IS IN THIS FILE OR IN THE REPOSITORY. Everything below is read from the Cloudflare Pages project
// (Settings > Variables and secrets). Secrets are marked (secret); the rest are plain variables.
//   GHL_LEAD_WEBHOOK_URL     (secret) the quote form's webhook. Required. GHL_WEBHOOK_URL is accepted as the same thing.
//   GHL_POPUP_WEBHOOK_URL    (secret) the popup's webhook (optional; falls back to the quote form's)
//   GHL_DEALER_WEBHOOK_URL   (secret) the dealer form's webhook (optional; falls back to the quote form's)
//   LEAD_ALLOWED_HOSTS       optional, comma separated; extra hosts allowed to post (a preview address, for a test)
//   TURNSTILE_SECRET_KEY     (secret) optional. When set, every post must carry a valid Cloudflare Turnstile token.
//                            CF_TURNSTILE_SECRET_KEY is accepted as the same thing.
//                            Not set (local preview, tests): the check is skipped and everything else works.
//   TURNSTILE_MODE           optional. Default ("flag"): a post with no token or a bad one is STILL forwarded to the CRM,
//                            marked relay_turnstile=missing|fail, and is not reported to Meta. No real customer is ever
//                            turned away because their browser blocked or was slow with the check; filter on the mark
//                            in the CRM. "enforce": such a post is refused (the form then shows its "call us" error).
//   CRM_TIMEOUT_MS           optional. How long to wait for the CRM on each of the two tries. Default 8000, most 9000.
//   META_PIXEL_ID            optional. The Meta dataset (pixel) id. With META_CAPI_ACCESS_TOKEN it switches on Meta's
//   META_CAPI_ACCESS_TOKEN   (secret) server-side reporting (Conversions API). META_CAPI_TOKEN is accepted as the same thing.
//   META_TEST_EVENT_CODE     optional. Sends the server events to Events Manager > Test events while testing a preview.
//   META_GRAPH_VERSION       optional. Meta API version; default below.
//   META_LEAD_VALUE          optional. ONE flat number (a profit-based stand-in) sent as the value of every buyer lead.
//                            Leave unset for no value. A building's price is never sent: see the money rule below.
//
// Rules this file keeps:
// - The form shows "sent" only on a 2xx answer. Anything else shows its "that didn't send, call or text us" line, so a lead
//   is never dropped silently: if a secret is missing or the CRM does not answer, the customer is told to call.
// - A robot that fills in a hidden field (sg_leave_blank or company_website) is answered "ok" and nothing is forwarded.
// - A phone number that cannot be real (not ten digits, one digit repeated, 1234567890, an area code starting 0 or 1) and a
//   ZIP that is not five digits are refused on the quote form and the popup; the form then shows its error.
// - Every lead is marked with where it came from (lead_source_tag) and whether its state is one we build in
//   (service_area_status), worked out here again so the CRM never depends on what a browser claimed.
// - Meta is told only after the CRM has taken the lead, in the background (waitUntil): a slow or failing Meta call can never
//   delay or break the customer's "sent" or the CRM delivery.
// - Money rule: the value sent to Meta is never the building's price or anything derived from it. Real profit per sale
//   belongs in the CRM's offline conversion upload, not here.
// - A dealer application is reported as SubmitApplication, never as Lead: a dealer is not a building buyer.
export const HOSTS = ['southerngarage.com', 'www.southerngarage.com'];
const MAX_BYTES = 20000;
const META_GRAPH_DEFAULT = 'v26.0';   // current on Dec 22 2026. v21.0 is switched off by Meta on Jan 21 2027; do not go back to it.
const TOUCH_KEYS = ['gclid', 'gbraid', 'wbraid', 'gad_source', 'gad_campaignid', 'gclsrc', 'fbclid', 'msclkid', 'cq_cmp', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'landing_page', 'referrer', 'ts'];
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
export const hostOf = (u) => { try { return new URL(u).hostname.toLowerCase(); } catch (e) { return ''; } };
const withTimeout = (ms) => { const c = new AbortController(); const t = setTimeout(() => c.abort(), ms); return { signal: c.signal, done: () => clearTimeout(t) }; };

// A touch (first or last) as the browser sent it: only the known fields, only short text. Anything else is dropped.
const CLICK_IDS = new Set(['gclid', 'gbraid', 'wbraid', 'fbclid', 'msclkid']);   // kept whole: an ad platform rejects a shortened id
export function cleanTouch(t) {
  if (!t || typeof t !== 'object' || Array.isArray(t)) return null;
  const o = {};
  for (const k of TOUCH_KEYS) { const v = t[k]; if (typeof v === 'string' && v) o[k] = v.slice(0, CLICK_IDS.has(k) ? 500 : 300); else if (typeof v === 'number' && isFinite(v)) o[k] = String(v); }
  return Object.keys(o).length ? o : null;
}

// Cloudflare Turnstile. Returns 'off' (no secret set), 'pass', 'fail', 'missing' (no token) or 'unverified' (Cloudflare's
// check could not be reached; the lead is not thrown away for that).
export async function turnstile(token, env, ip) {
  const secret = env.TURNSTILE_SECRET_KEY || env.CF_TURNSTILE_SECRET_KEY;
  if (!secret) return 'off';
  if (!token || typeof token !== 'string' || token.length > 2048) return 'missing';
  const t = withTimeout(5000);
  try {
    const body = new URLSearchParams({ secret, response: token }); if (ip) body.set('remoteip', ip);
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body, signal: t.signal });
    if (!r.ok) return 'unverified';
    const j = await r.json();
    return j && j.success === true ? 'pass' : 'fail';
  } catch (e) { return 'unverified'; } finally { t.done(); }
}

// ---------- Meta Conversions API ----------
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
export async function sha256(s) { return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))); }
const STATES = { alabama: 'al', arkansas: 'ar', florida: 'fl', georgia: 'ga', indiana: 'in', kansas: 'ks', kentucky: 'ky', louisiana: 'la', missouri: 'mo', 'north carolina': 'nc', ohio: 'oh', oklahoma: 'ok', 'south carolina': 'sc', tennessee: 'tn', texas: 'tx', virginia: 'va', 'west virginia': 'wv' };
// Meta's normalising rules, then SHA-256: lower case, no spaces; phone as digits with the country code; state as two letters.
export async function userData(lead, ip, ua) {
  const s = (v) => String(v == null ? '' : v).trim().toLowerCase();
  const name = s(lead.name || lead.full_name), parts = name.split(/\s+/).filter(Boolean);
  // last name: the last word ("Mary Ann Smith" is Smith), which is right far more often than everything after the first word
  const fn = (s(lead.first_name) || parts[0] || '').split(/\s+/)[0], lnAll = (s(lead.last_name) || (parts.length > 1 ? parts.slice(1).join(' ') : '')).split(/\s+/).filter(Boolean), ln = lnAll.length ? lnAll[lnAll.length - 1] : '';
  let ph = String(lead.phone || '').replace(/\D/g, ''); if (ph.length === 10) ph = '1' + ph; if (ph.length < 11) ph = '';
  const em = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s(lead.email)) ? s(lead.email) : '';
  const stRaw = s(lead.state_abbr) || s(lead.state), st = /^[a-z]{2}$/.test(stRaw) ? stRaw : (STATES[stRaw] || '');
  const zp = (String(lead.zip || lead.postal_code || '').match(/\d{5}/) || [''])[0];
  const plain = { em, ph, fn: fn.replace(/[^\p{L}\p{N}]/gu, ''), ln: ln.replace(/[^\p{L}\p{N}]/gu, ''), ct: s(lead.city).replace(/[^\p{L}]/gu, ''), st, zp, country: 'us' };
  const out = {};
  for (const [k, v] of Object.entries(plain)) if (v) out[k] = [await sha256(v)];
  if (ip) out.client_ip_address = ip;
  if (ua) out.client_user_agent = ua;
  const lt = lead.sg_lt && lead.sg_lt.fbclid ? lead.sg_lt : (lead.sg_ft || {});   // the newest touch that has a Facebook click id
  const fbc = typeof lead.fbc === 'string' && /^fb\.\d\.\d+\..+/.test(lead.fbc) ? lead.fbc : (lt.fbclid ? `fb.1.${Date.parse(lt.ts) || Date.now()}.${lt.fbclid}` : (typeof lead.fbclid === 'string' && lead.fbclid ? `fb.1.${Date.now()}.${lead.fbclid}` : ''));
  if (typeof lead.fbp === 'string' && /^fb\.\d\.\d+\.\d+/.test(lead.fbp)) out.fbp = lead.fbp.slice(0, 200);
  if (fbc) out.fbc = fbc.slice(0, 500);
  return out;
}
export async function metaEvent(lead, form, env, ip, ua, pageUrl) {
  const dealer = form === 'dealer';
  const ev = { event_name: dealer ? 'SubmitApplication' : 'Lead', event_time: Math.floor(Date.now() / 1000), event_id: String(lead.event_id).slice(0, 100), action_source: 'website',
    event_source_url: pageUrl, user_data: await userData(lead, ip, ua), custom_data: { content_name: form } };
  // a flat, profit-based stand-in if the owner set one. Never read from the lead: no price, no size-based number.
  const flat = Number(env.META_LEAD_VALUE);
  if (!dealer && isFinite(flat) && flat > 0) { ev.custom_data.value = flat; ev.custom_data.currency = 'USD'; }
  return ev;
}
async function sendMeta(ev, env) {
  const t = withTimeout(8000);
  try {
    const ver = /^v\d+\.\d+$/.test(env.META_GRAPH_VERSION || '') ? env.META_GRAPH_VERSION : META_GRAPH_DEFAULT;
    const token = env.META_CAPI_ACCESS_TOKEN || env.META_CAPI_TOKEN;
    // the token travels in the body of the request, never in the address, so it cannot end up in a log line
    const body = { data: [ev], access_token: token }; if (env.META_TEST_EVENT_CODE) body.test_event_code = env.META_TEST_EVENT_CODE;
    const r = await fetch(`https://graph.facebook.com/${ver}/${encodeURIComponent(env.META_PIXEL_ID)}/events`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: t.signal });
    if (!r.ok) console.log(`lead relay: Meta answered ${r.status} for ${ev.event_name}`);   // status only: no lead data, no token
  } catch (e) { console.log('lead relay: Meta could not be reached'); } finally { t.done(); }
}

// A real US number, as ten digits: a leading 1 is dropped; one digit repeated, 1234567890 and an area code starting 0 or 1 are not numbers.
export function cleanPhone(v) {
  let d = String(v == null ? '' : v).replace(/\D/g, '');
  if (d.length === 11 && d[0] === '1') d = d.slice(1);
  if (d.length !== 10 || /^(\d)\1{9}$/.test(d) || d === '1234567890' || /^[01]/.test(d)) return '';
  return d;
}
// Which ad account the lead belongs to, from the campaign name: "sg-..." is ours, "mm-..." is Mark's.
export function leadSourceTag(lead) {
  const c = String(lead.utm_campaign || '').toLowerCase();
  return c.startsWith('sg-') ? 'google-ads-sg' : c.startsWith('mm-') ? 'google-ads-mark' : (typeof lead.gclid === 'string' && lead.gclid) ? 'google-ads-other' : 'organic-or-other';
}
// AL and TN are home, fifteen more states are served, anywhere else is out of area. '' when the state is not known.
const AREA_HOME = new Set(['al', 'tn']), AREA_17 = new Set(['ga', 'fl', 'la', 'nc', 'sc', 'va', 'wv', 'ky', 'oh', 'in', 'tx', 'ok', 'ks', 'mo', 'ar']);
export function serviceArea(lead) {
  const s = (v) => String(v == null ? '' : v).trim().toLowerCase();
  const raw = s(lead.state_abbr) || s(lead.state), st = /^[a-z]{2}$/.test(raw) ? raw : (STATES[raw] || (raw ? 'xx' : ''));
  return !st ? '' : AREA_HOME.has(st) ? 'AL_TN_PRIMARY' : AREA_17.has(st) ? 'SERVICE_AREA_17' : 'OUT_OF_AREA';
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const allowed = new Set([...HOSTS, url.hostname.toLowerCase(), ...String(env.LEAD_ALLOWED_HOSTS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)]);
  // A browser always sends Origin on a POST from a page. No Origin and no Referer means it did not come from one of our pages.
  const from = hostOf(request.headers.get('origin') || '') || hostOf(request.headers.get('referer') || '');
  if (!from || !allowed.has(from)) return json(403, { ok: false, error: 'origin' });

  if (Number(request.headers.get('content-length')) > MAX_BYTES) return json(400, { ok: false, error: 'size' });
  const raw = await request.text();
  if (!raw || new TextEncoder().encode(raw).length > MAX_BYTES) return json(400, { ok: false, error: 'size' });
  let lead;
  try { lead = JSON.parse(raw); } catch (e) { return json(400, { ok: false, error: 'json' }); }
  if (!lead || typeof lead !== 'object' || Array.isArray(lead)) return json(400, { ok: false, error: 'shape' });

  // The hidden field. A person cannot see or reach it; a robot that fills in every field does. Answer as if all went well,
  // forward nothing, report nothing.
  if ((typeof lead.sg_leave_blank === 'string' && lead.sg_leave_blank.trim()) || (typeof lead.company_website === 'string' && lead.company_website.trim())) { console.log('lead relay: hidden field was filled in, post dropped'); return json(200, { ok: true }); }
  delete lead.sg_leave_blank; delete lead.company_website;

  const f = url.searchParams.get('f'), form = f === 'popup' || f === 'dealer' ? f : 'quote';

  // A lead we can answer has a phone number or an email address.
  const phone = String(lead.phone || '').replace(/\D/g, ''), email = String(lead.email || '');
  if (phone.length < 10 && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json(400, { ok: false, error: 'contact' });
  // The quote form and the popup: a number that cannot be real, or a ZIP that is not five digits, is refused. (The dealer
  // form keeps its own checks.) A good number is passed on as its ten digits.
  if (form !== 'dealer') {
    if (phone) { const good = cleanPhone(phone); if (!good) return json(400, { ok: false, error: 'phone' }); lead.phone = good; }
    const zipRaw = String(lead.zip == null ? '' : lead.zip).trim();
    if (zipRaw && !/^\d{5}$/.test(zipRaw)) return json(400, { ok: false, error: 'zip' });
  }
  for (const k of Object.keys(lead)) { const v = lead[k]; if (typeof v === 'string' && v.length > 2000) lead[k] = v.slice(0, 2000); }

  const ip = request.headers.get('cf-connecting-ip') || '', ua = (request.headers.get('user-agent') || '').slice(0, 500);

  // The person check, before anything is forwarded anywhere.
  const token = lead.cf_turnstile_token || lead.turnstile_token; delete lead.cf_turnstile_token; delete lead.turnstile_token;
  const human = await turnstile(token, env, ip);
  const enforce = String(env.TURNSTILE_MODE || '').toLowerCase() === 'enforce';
  if ((human === 'fail' || human === 'missing') && enforce) return json(403, { ok: false, error: 'turnstile' });

  const hook = (form === 'popup' && env.GHL_POPUP_WEBHOOK_URL) || (form === 'dealer' && env.GHL_DEALER_WEBHOOK_URL) || env.GHL_LEAD_WEBHOOK_URL || env.GHL_WEBHOOK_URL;
  if (!hook || !/^https:\/\//.test(hook)) return json(503, { ok: false, error: 'not-configured' });

  // Where the lead came from: the first and last touch as two tidy objects, and the same fields flat (ft_*, lt_*) so each can
  // be mapped to a CRM field by name.
  const ft = cleanTouch(lead.sg_ft), lt = cleanTouch(lead.sg_lt);
  delete lead.sg_ft; delete lead.sg_lt;
  const flat = {};
  if (ft) { lead.sg_ft = ft; for (const [k, v] of Object.entries(ft)) flat[`ft_${k}`] = v; }
  if (lt) { lead.sg_lt = lt; for (const [k, v] of Object.entries(lt)) flat[`lt_${k}`] = v; }
  const cf = request.cf || {};
  const relay = { relay_form: form, relay_host: from, relay_received_at: new Date().toISOString(), relay_turnstile: human,
    relay_client_ip: ip, relay_user_agent: ua, relay_cf_country: cf.country || request.headers.get('cf-ipcountry') || '', relay_cf_region: cf.regionCode || cf.region || '' };

  // The id the browser used for its own event. If the tracking script was blocked there is none: one is made here, so the
  // CRM still has a key for this lead and Meta can still be told (there was no browser event to double it).
  if (typeof lead.event_id !== 'string' || !lead.event_id) lead.event_id = 'sg.srv.' + crypto.randomUUID();

  // Two things every form's lead gets before it goes to the CRM, so a message built from it reads right:
  // - first_name / last_name / full_name, split from the one name box (the quote and dealer forms send only "name"; a
  //   greeting built from the full name reads "Hey there Jane Smith");
  // - the town as people write it: the ZIP lookup uses the post office's spelling "Mc Calla", "Mc Donough"; it is McCalla.
  const tidy = {};
  { const full = String(lead.name || lead.full_name || '').replace(/\s+/g, ' ').trim(), parts = full ? full.split(' ') : [];
    if (full && !String(lead.full_name || '').trim()) tidy.full_name = full;
    if (full && !String(lead.first_name || '').trim()) tidy.first_name = parts[0];
    if (full && !String(lead.last_name || '').trim() && !String(lead.first_name || '').trim()) tidy.last_name = parts.slice(1).join(' ');
    if (typeof lead.city === 'string' && /\bMc [A-Z]/.test(lead.city)) tidy.city = lead.city.replace(/\bMc ([A-Z])/g, 'Mc$1'); }
  // Marked here, on the server, whatever the browser sent: the ad account it belongs to, and whether we build in its state.
  const mark = { lead_source_tag: leadSourceTag(lead), service_area_status: serviceArea(lead) };
  if (mark.service_area_status === 'OUT_OF_AREA') mark.relay_tag = 'out-of-area';
  const body = JSON.stringify({ ...lead, ...tidy, ...flat, ...relay, ...mark });
  // two tries of at most 9 seconds each: with the person check that stays inside the form's own 25-second limit. Both tries
  // carry the same event_id, so if a slow CRM did take the first one, the CRM can drop the second (dedupe on event_id).
  const wait = Math.min(Number(env.CRM_TIMEOUT_MS) > 0 ? Number(env.CRM_TIMEOUT_MS) : 8000, 9000);
  let delivered = false;
  for (let attempt = 0; attempt < 2 && !delivered; attempt++) {
    const t = withTimeout(wait);   // a CRM that takes the connection and never answers must not leave the customer on "Sending…"
    try { const r = await fetch(hook, { method: 'POST', headers: { 'content-type': 'application/json' }, body, signal: t.signal }); delivered = r.ok; } catch (e) { /* try once more */ } finally { t.done(); }
  }
  if (!delivered) return json(502, { ok: false, error: 'upstream' });

  // The CRM has the lead. Now, in the background, tell Meta (when switched on, the person check did not fail, and the browser
  // sent the event id it used for its own Lead event).
  const metaOn = env.META_PIXEL_ID && (env.META_CAPI_ACCESS_TOKEN || env.META_CAPI_TOKEN);
  if (metaOn && human !== 'fail' && human !== 'missing') {
    const pageUrl = String(lead.current_page || lead.page || request.headers.get('referer') || `https://${from}/`).split('?')[0].slice(0, 500);
    const work = (async () => { try { await sendMeta(await metaEvent(lead, form, env, ip, ua, pageUrl), env); } catch (e) { console.log('lead relay: Meta event was not built'); } })();
    if (context.waitUntil) context.waitUntil(work); else work.catch(() => {});
  }
  return json(200, { ok: true });
}

// Anything that is not a POST: nothing to see.
export async function onRequest({ request }) {
  return request.method === 'POST' ? json(405, { ok: false }) : new Response(null, { status: 405, headers: { allow: 'POST' } });
}
