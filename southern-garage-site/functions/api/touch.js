// Cloudflare Pages Function: POST /api/touch
//
// Keeps the visitor's first touch (sg_ft) and last touch (sg_lt) for the full 90 days in every browser.
//
// Why it exists: Safari (every iPhone browser, and the browsers inside the Facebook and Instagram apps on iPhone) deletes a
// cookie that a SCRIPT wrote after 7 days, and after 24 hours when the visit came from an ad click. A building is often
// bought weeks after the first visit; by then the ad that brought the customer would be forgotten. A cookie set by the
// SITE'S OWN SERVER in a response header is kept for its full life. So src/track.js, after it has written a new touch,
// posts it here once, and this answers with the same two cookies set from the server.
//
// It stores nothing, logs nothing and talks to no one: it only hands the caller's own two cookies back. It runs once per
// new touch (a first visit, or a later visit from an ad or another site), not on every page view.
// The cookies are readable by the page's script on purpose (the forms read them); they hold no personal details: ad click
// ids, UTM tags, the landing page, the referring page and the time.
import { cleanTouch, HOSTS, hostOf } from './lead.js';

const DAYS90 = 7776000, MAX_BYTES = 8000;
const SLIM = ['gclid', 'gbraid', 'wbraid', 'fbclid', 'msclkid', 'gad_source', 'gad_campaignid', 'utm_source', 'utm_medium', 'utm_campaign', 'landing_page', 'ts'];
const none = (status) => new Response(null, { status, headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });

// the cookie text for one touch, the same shape src/track.js writes: the whole touch, or the short form when it is too long
export function touchCookie(name, t, secure) {
  const o = cleanTouch(t); if (!o || !o.ts || isNaN(Date.parse(o.ts))) return '';
  let c = encodeURIComponent(JSON.stringify(o));
  if (c.length > 3600) { const s = {}; for (const k of SLIM) if (o[k]) s[k] = o[k]; c = encodeURIComponent(JSON.stringify(s)); }
  if (c.length > 3600) return '';
  return `${name}=${c}; Path=/; Max-Age=${DAYS90}; SameSite=Lax${secure ? '; Secure' : ''}`;
}

export async function onRequestPost({ request, env }) {
  const url = new URL(request.url);
  const allowed = new Set([...HOSTS, url.hostname.toLowerCase(), ...String(env.LEAD_ALLOWED_HOSTS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)]);
  const from = hostOf(request.headers.get('origin') || '') || hostOf(request.headers.get('referer') || '');
  if (!from || !allowed.has(from)) return none(403);
  if (Number(request.headers.get('content-length')) > MAX_BYTES) return none(400);
  const raw = await request.text();
  if (!raw || new TextEncoder().encode(raw).length > MAX_BYTES) return none(400);
  let b; try { b = JSON.parse(raw); } catch (e) { return none(400); }
  if (!b || typeof b !== 'object' || Array.isArray(b)) return none(400);
  const secure = url.protocol === 'https:', r = none(204);
  for (const name of ['sg_ft', 'sg_lt']) { const c = touchCookie(name, b[name], secure); if (c) r.headers.append('set-cookie', c); }
  return r;
}

export function onRequest() { return none(405); }
