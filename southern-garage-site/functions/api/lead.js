// Lead relay for Cloudflare Pages (runs on the server, never in the browser).
//
// The quote form, the popup and the dealer form post their answers here as JSON. This function checks the post and forwards
// it to the CRM's inbound webhook. The webhook addresses are NOT in this file and NOT in the repository: they are encrypted
// secrets set in the Cloudflare Pages project (Settings > Variables and secrets):
//   GHL_LEAD_WEBHOOK_URL     the quote form's webhook (required)
//   GHL_POPUP_WEBHOOK_URL    the popup's webhook (optional; falls back to the quote form's)
//   GHL_DEALER_WEBHOOK_URL   the dealer form's webhook (optional; falls back to the quote form's)
//   LEAD_ALLOWED_HOSTS       optional, comma separated; extra hosts allowed to post (a preview address, for a test)
//
// The form shows "sent" only on a 2xx answer. Anything else shows its "that didn't send, call or text us" line, so a lead is
// never dropped silently: if the secret is missing or the CRM does not answer, the customer is told to call.
const HOSTS = ['southerngarage.com', 'www.southerngarage.com'];
const MAX_BYTES = 20000;
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const hostOf = (u) => { try { return new URL(u).hostname.toLowerCase(); } catch (e) { return ''; } };

export async function onRequestPost({ request, env }) {
  const url = new URL(request.url);
  const allowed = new Set([...HOSTS, url.hostname.toLowerCase(), ...String(env.LEAD_ALLOWED_HOSTS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)]);
  // A browser always sends Origin on a POST from a page. No Origin and no Referer means it did not come from one of our pages.
  const from = hostOf(request.headers.get('origin') || '') || hostOf(request.headers.get('referer') || '');
  if (!from || !allowed.has(from)) return json(403, { ok: false, error: 'origin' });

  const raw = await request.text();
  if (!raw || raw.length > MAX_BYTES) return json(400, { ok: false, error: 'size' });
  let lead;
  try { lead = JSON.parse(raw); } catch (e) { return json(400, { ok: false, error: 'json' }); }
  if (!lead || typeof lead !== 'object' || Array.isArray(lead)) return json(400, { ok: false, error: 'shape' });
  // A lead we can answer has a phone number or an email address.
  const phone = String(lead.phone || '').replace(/\D/g, ''), email = String(lead.email || '');
  if (phone.length < 10 && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json(400, { ok: false, error: 'contact' });
  for (const k of Object.keys(lead)) { const v = lead[k]; if (typeof v === 'string' && v.length > 2000) lead[k] = v.slice(0, 2000); }

  const form = url.searchParams.get('f') || 'quote';
  const hook = (form === 'popup' && env.GHL_POPUP_WEBHOOK_URL) || (form === 'dealer' && env.GHL_DEALER_WEBHOOK_URL) || env.GHL_LEAD_WEBHOOK_URL;
  if (!hook || !/^https:\/\//.test(hook)) return json(503, { ok: false, error: 'not-configured' });

  const body = JSON.stringify({ ...lead, relay_form: form, relay_host: from, relay_received_at: new Date().toISOString() });
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await fetch(hook, { method: 'POST', headers: { 'content-type': 'application/json' }, body });
      if (r.ok) return json(200, { ok: true });
    } catch (e) { /* try once more */ }
  }
  return json(502, { ok: false, error: 'upstream' });
}

// Anything that is not a POST: nothing to see.
export async function onRequest({ request }) {
  return request.method === 'POST' ? json(405, { ok: false }) : new Response(null, { status: 405, headers: { allow: 'POST' } });
}
