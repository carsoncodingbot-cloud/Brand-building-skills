/* Southern Garage Co. tracking: the Meta pixel, the Google tag (through Tag Manager) and Google Analytics events.
   The pixel lives here and nowhere else. Do not also add it in GoHighLevel's pixel field or in Tag Manager,
   or every visit and lead is counted twice.
   - every page: PageView
   - a form that sent (quiz, bundle, popup, dealer): Lead to Meta, generate_lead to Google Analytics
   - a tap on the business phone number: Contact to Meta, click_to_call to Google Analytics, and a phone_click entry in the
     dataLayer (phone_number, click_location, page_path) for Tag Manager
   - a size, bundle, state or town page: ViewContent to Meta, view_item to Google Analytics (what was looked at, never a price)
   - the quote form started or a "get my price" button tapped: InitiateCheckout to Meta, begin_quote to Google Analytics (once a page)
   - the dealer form sent: SubmitApplication to Meta, dealer_application to Google Analytics. Never "Lead": a dealer is not a buyer.
   No name, phone number, email or ZIP is passed to either tool from this file.
   The Tag Manager container has Google's own automatic detection of typed contact details switched on; the privacy page says so.

   Where a visitor came from (first touch sg_ft, last touch sg_lt) is kept in this browser for up to 90 days and sent with the
   form, so a lead that lands on one page and fills the form on another still carries its ad click. See "attribution" below.
   (Safari on iPhone and Mac keeps anything a SCRIPT stores for 7 days at most, whatever is asked for; that is Apple's rule.
   On the Cloudflare build the touches are therefore also set by the site's own server, functions/api/touch.js, which Safari
   keeps for the full 90 days. This script then leaves those cookies alone.)

   Money rule: no event from this file carries a building's price. A Lead has no value unless a flat or profit-based number is
   passed in on purpose (opts.profitProxy). The ticket price of a building is never a conversion value. */
(function () {
  var C = window.SG_CONFIG || {}, ID = C.metaPixel || '', T = window.SG_TRACK = {};
  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) window.gtag = function () { window.dataLayer.push(arguments); };

  /* The two outside scripts (Tag Manager and Meta's fbevents.js) are fetched AFTER the page has painted, never before:
     on a slow phone they froze the page for a third to half a second while it was still drawing (lab run, Dec 22 2026).
     Nothing is lost by waiting: the queues below exist at once, so PageView and every later event are held and sent the
     moment the scripts arrive, and the visitor's ad click (sg_ft / sg_lt, further down) is saved straight away with no
     outside script involved. They start at whichever comes first:
       - the visitor touches, scrolls, clicks or types;
       - the page has finished loading and the browser is idle;
       - 2 seconds after the first frame was drawn.
     A visitor who leaves before any of those is not counted as a page view; a lead can never be missed this way,
     because filling a form is an interaction. */
  var GT = C.gtm || '';
  // Skipped when the same container is already on the page (for example in site-wide head code), so it never loads twice.
  var wantGT = !!GT && !(window.google_tag_manager && window.google_tag_manager[GT]) && !document.querySelector('script[src*="googletagmanager.com/gtm.js?id=' + GT + '"]');
  var wantFB = false;

  // Meta's standard queue. Skipped when a pixel is already on the page, so a visit is never counted twice from here.
  if (ID && !window.fbq) {
    try {
      !function (f, n) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; }(window);
      window.fbq('init', ID);
      window.fbq('track', 'PageView');
      wantFB = true;
    } catch (e) {}
  }

  var tagsStarted = false, TAG_EVENTS = ['pointerdown', 'touchstart', 'keydown', 'scroll', 'wheel'];
  function startTags() {
    if (tagsStarted) return; tagsStarted = true;
    try { for (var i = 0; i < TAG_EVENTS.length; i++) window.removeEventListener(TAG_EVENTS[i], startTags, true); } catch (e) {}
    var s0 = document.getElementsByTagName('script')[0];
    if (wantGT) {
      try {
        window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
        var gs = document.createElement('script'); gs.async = true; gs.src = 'https://www.googletagmanager.com/gtm.js?id=' + GT;
        s0.parentNode.insertBefore(gs, s0);
      } catch (e) {}
    }
    if (wantFB) {
      try { var fs = document.createElement('script'); fs.async = true; fs.src = 'https://connect.facebook.net/en_US/fbevents.js'; s0.parentNode.insertBefore(fs, s0); } catch (e) {}
    }
  }
  T.startTags = startTags;
  if (wantGT || wantFB) {
    try {
      for (var ti = 0; ti < TAG_EVENTS.length; ti++) window.addEventListener(TAG_EVENTS[ti], startTags, { capture: true, passive: true });
      var whenIdle = function () { if (window.requestIdleCallback) window.requestIdleCallback(startTags, { timeout: 500 }); else setTimeout(startTags, 1); };
      if (document.readyState === 'complete') whenIdle(); else window.addEventListener('load', whenIdle);
      var armed = false, arm = function () { if (armed) return; armed = true; setTimeout(startTags, 2000); };
      if (window.requestAnimationFrame) window.requestAnimationFrame(arm);
      setTimeout(arm, 1000);                                   // a tab opened in the background draws no frame: start the count anyway
    } catch (e) { startTags(); }
  }

  function cookie(n) { try { var m = document.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : ''; } catch (e) { return ''; } }
  function newId() { return 'sg.' + Date.now() + '.' + Math.random().toString(36).slice(2, 10); }

  /* ---------- attribution: first touch (sg_ft) and last touch (sg_lt) ----------
     A touch is what the address and the referrer said when the visitor arrived: the ad click ids, the UTM tags, the page they
     landed on, where they came from, and when. It is written to localStorage and to a first-party cookie (90 days), so it is
     still there on the next page and on the next visit.
     - sg_ft is written once and kept: how this person first found us.
     - sg_lt is rewritten whenever a visit arrives with a click id, a UTM tag or from another website: the latest real source.
       A plain visit with none of those never wipes it. */
  var KEYS = ['gclid', 'gbraid', 'wbraid', 'gad_source', 'gad_campaignid', 'gclsrc', 'fbclid', 'msclkid', 'cq_cmp', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  var DAYS90 = 7776000;
  var CLICK = ['gclid', 'gbraid', 'wbraid', 'fbclid', 'msclkid'];
  function clip(v) { return String(v == null ? '' : v).slice(0, 200); }
  // synced: a cookie was (re)written by this script on this page. Such a cookie is short-lived in Safari, so the touches are
  // then handed to the site's own server once (see the end of capture), which sets them again for the full 90 days.
  var synced = false;
  function sameTouch(a, b) { try { var x = JSON.parse(a); return !!x && x.ts === b.ts && x.landing_page === b.landing_page; } catch (e) { return false; } }
  function put(name, o) {
    var j = JSON.stringify(o);
    try { window.localStorage.setItem(name, j); } catch (e) {}
    try {
      // a cookie holds about 4,000 characters. A touch with unusually long tags is written to the cookie with only what
      // matters most (the click ids, source, medium, campaign, landing page, time); localStorage keeps all of it.
      var c = encodeURIComponent(j);
      if (c.length > 3600) { var s = {}; CLICK.concat(['gad_source', 'gad_campaignid', 'utm_source', 'utm_medium', 'utm_campaign', 'landing_page', 'ts']).forEach(function (k) { if (o[k]) s[k] = o[k]; }); c = encodeURIComponent(JSON.stringify(s)); }
      // a cookie that already holds this touch is left alone: rewriting it from a script would shorten the life the server gave it
      if (sameTouch(cookie(name), o)) return;
      synced = true;
      if (c.length <= 3600) document.cookie = name + '=' + c + '; path=/; max-age=' + DAYS90 + '; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
    } catch (e) {}
  }
  function touch(name) {
    var j = ''; try { j = window.localStorage.getItem(name) || ''; } catch (e) {}
    if (!j) j = cookie(name);
    try { var o = j ? JSON.parse(j) : null; if (!o || typeof o !== 'object') return null;
      if (o.ts && Date.now() - Date.parse(o.ts) > DAYS90 * 1000) return null;   // older than 90 days: no longer counts
      return o; } catch (e) { return null; }
  }
  function here() { return location.origin + location.pathname; }
  (function capture() {
    try {
      var q = new URLSearchParams(location.search), t = {}, hit = false, ref = '', ext = false;
      // a click id is kept whole (a cut one is worthless); the other tags are cut at 200 characters
      KEYS.forEach(function (k) { var v = q.get(k); if (v) { t[k] = CLICK.indexOf(k) >= 0 ? String(v).slice(0, 500) : clip(v); hit = true; } });
      try { if (document.referrer) { var rh = new URL(document.referrer).hostname; if (rh && rh !== location.hostname) { ext = true; ref = clip(document.referrer.split('?')[0]); } } } catch (e) {}
      t.landing_page = clip(here()); t.referrer = ref; t.ts = new Date().toISOString();
      var ft = touch('sg_ft'), lt = touch('sg_lt');
      if (!ft) put('sg_ft', t); else put('sg_ft', ft);   // written once; re-saved so the cookie and localStorage copies stay in step
      if (hit || ext) put('sg_lt', t); else if (lt) put('sg_lt', lt);
      // only on the Cloudflare build (C.touch is set there), only when a cookie was just written, and only after the page has
      // loaded, so it never competes with the page itself
      if (synced && C.touch && window.fetch) { var send = function () { setTimeout(function () { try {
        fetch(C.touch, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', keepalive: true, body: JSON.stringify({ sg_ft: touch('sg_ft'), sg_lt: touch('sg_lt') }) }).catch(function () {});
      } catch (e) {} }, 0); }; if (document.readyState === 'complete') send(); else window.addEventListener('load', send); }
    } catch (e) {}
  })();

  /* ---------- sg_attr: the ad click as one small record, for this visit and for 90 days ----------
     The click ids and UTM tags from the address, plus the first page this visitor landed on, in sessionStorage AND in a
     first-party cookie (sg_attr, 90 days). A value in the address replaces the stored one; an address WITHOUT a value never
     wipes it, so a gclid survives every later page and visit. The forms send these whenever a touch above has none. */
  var ATTR = ['gclid', 'wbraid', 'gbraid', 'fbclid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  function readAttr() {
    var j = ''; try { j = window.sessionStorage.getItem('sg_attr') || ''; } catch (e) {}
    if (!j) j = cookie('sg_attr');
    try { var o = j ? JSON.parse(j) : null; return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; }
  }
  function saveAttr() {
    var o = readAttr(), q = null, changed = false;
    try { q = new URLSearchParams(location.search); } catch (e) {}
    ATTR.forEach(function (k) { var v = q ? q.get(k) : ''; if (!v) return; v = CLICK.indexOf(k) >= 0 ? String(v).slice(0, 500) : clip(v); if (o[k] !== v) { o[k] = v; changed = true; } });
    if (!o.first_landing_page) { var f0 = touch('sg_ft'); o.first_landing_page = (f0 && f0.landing_page) || clip(here()); changed = true; }
    var j = JSON.stringify(o);
    try { window.sessionStorage.setItem('sg_attr', j); } catch (e) {}
    try {
      var c = encodeURIComponent(j);
      if (c.length > 3600) { var s = {}; ['gclid', 'wbraid', 'gbraid', 'fbclid', 'utm_source', 'utm_medium', 'utm_campaign', 'first_landing_page'].forEach(function (k) { if (o[k]) s[k] = o[k]; }); c = encodeURIComponent(JSON.stringify(s)); }
      if ((changed || !cookie('sg_attr')) && c.length <= 3600) document.cookie = 'sg_attr=' + c + '; Max-Age=7776000; Path=/; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
    } catch (e) {}
    return o;
  }
  var sgAttr = {}; try { sgAttr = saveAttr(); } catch (e) {}
  // Which ad account a lead belongs to, read from the campaign name: "sg-..." is ours, "mm-..." is Mark's.
  function sourceTag(o) { var c = String(o.utm_campaign || '').toLowerCase(); return c.indexOf('sg-') === 0 ? 'google-ads-sg' : c.indexOf('mm-') === 0 ? 'google-ads-mark' : o.gclid ? 'google-ads-other' : 'organic-or-other'; }
  T.sourceTag = sourceTag;

  // What the forms send. The top-level fields are the LAST touch (the names the CRM already maps: gclid, fbclid, utm_*),
  // sg_ft and sg_lt carry both touches whole, and current_page is the page the form was filled in on.
  T.attr = function () {
    var o = {};
    try {
      var ft = touch('sg_ft'), lt = touch('sg_lt') || ft || {};
      KEYS.forEach(function (k) { if (lt[k]) o[k] = lt[k]; });
      // an ad click id still counts after a later plain or organic visit: if the last touch has none, the first touch's is sent
      if (ft && !CLICK.some(function (k) { return lt[k]; })) CLICK.forEach(function (k) { if (ft[k]) o[k] = ft[k]; });
      o.landing_page = lt.landing_page || here(); if (lt.referrer) o.referrer = lt.referrer;
      o.current_page = here();
      if (ft) o.sg_ft = ft; if (touch('sg_lt')) o.sg_lt = touch('sg_lt');
    } catch (e) {}
    // the stored ad click fills what the touches left empty, and what is in this page's own address wins over both
    try {
      ATTR.forEach(function (k) { if (!o[k] && sgAttr[k]) o[k] = sgAttr[k]; });
      var q = new URLSearchParams(location.search);
      ATTR.forEach(function (k) { var v = q.get(k); if (v) o[k] = CLICK.indexOf(k) >= 0 ? String(v).slice(0, 500) : clip(v); });
      o.first_landing_page = sgAttr.first_landing_page || o.landing_page || here();
    } catch (e) {}
    try { o.lead_source_tag = sourceTag(o); } catch (e) {}
    return o;
  };

  /* ---------- what was looked at, and the start of a quote ----------
     The page type is read from the address, so no page needs extra markup. Sizes 25 to 30 ft wide are the volume buildings
     (tier 1); the rest are tier 2. No price is sent: these events describe interest, they are not money. */
  function pageMeta() {
    var p = location.pathname.replace(/\/+$/, ''), m;
    if ((m = p.match(/^\/steel-buildings\/(\d+)x(\d+)([^/]*)$/))) { var w = +m[1]; return { type: 'size', id: m[1] + 'x' + m[2], name: m[1] + 'x' + m[2] + m[3], tier: w >= 25 && w <= 30 ? 'tier1' : 'tier2' }; }
    if ((m = p.match(/^\/bundles\/(\d+)x(\d+)([^/]*)$/))) { var bw = +m[1]; return { type: 'bundle', id: m[1] + 'x' + m[2] + '-bundle', name: m[1] + 'x' + m[2] + m[3] + ' bundle', tier: bw >= 25 && bw <= 30 ? 'tier1' : 'tier2' }; }
    if ((m = p.match(/^\/steel-buildings\/([a-z-]+)\/([a-z0-9-]+)$/))) return { type: 'town', id: m[1] + '/' + m[2], name: m[2], state: m[1] };
    if ((m = p.match(/^\/steel-buildings\/([a-z-]+)$/))) return { type: 'state', id: m[1], name: m[1], state: m[1] };
    return null;
  }
  T.page = pageMeta;
  T.view = function (meta) {
    meta = meta || pageMeta(); if (!meta) return;
    try { if (window.fbq) window.fbq('track', 'ViewContent', { content_name: meta.name, content_category: meta.type, content_ids: [meta.id], content_type: 'product' }); } catch (e) {}
    try { window.gtag('event', 'view_item', { item_id: meta.id, item_name: meta.name, item_category: meta.type, sg_tier: meta.tier || '', sg_state: meta.state || '' }); } catch (e) {}
  };
  // Once a page, however many buttons are tapped: the visitor started toward a price.
  var started = false;
  T.quoteStart = function (meta) {
    if (started) return; started = true; meta = meta || {};
    var pm = pageMeta() || {}, name = meta.form || 'quote';
    try { if (window.fbq) window.fbq('track', 'InitiateCheckout', { content_name: name, content_category: pm.type || 'page', content_ids: pm.id ? [pm.id] : [] }); } catch (e) {}
    try { window.gtag('event', 'begin_quote', { form_name: name, item_id: pm.id || '', item_category: pm.type || 'page' }); } catch (e) {}
  };
  T.view();

  // Sent along with the form so the same lead can be matched later if leads are also reported from the CRM.
  T.ids = function () {
    var o = { event_id: newId() }, p = cookie('_fbp'), c = cookie('_fbc');
    if (!c) { try { var l = touch('sg_lt'), f1 = touch('sg_ft'); if (!(l && l.fbclid)) l = f1; if (l && l.fbclid) c = 'fb.1.' + (Date.parse(l.ts) || Date.now()) + '.' + l.fbclid; } catch (e) {} }   // Meta's documented format for a click id seen in the address
    if (p) o.fbp = p; if (c) o.fbc = c; return o;
  };

  // A form that SENT (the caller only calls this after the server said yes).
  // form 'dealer' is a business applying to resell: its own events, so ad delivery for buyers never learns from it.
  // opts.profitProxy: an optional flat or profit-based number. Never a building's price.
  T.lead = function (form, id, opts) {
    id = id || newId(); opts = opts || {};
    var dealer = form === 'dealer', fb = { content_name: form }, ga = { form_name: form, event_id: id };
    if (typeof opts.profitProxy === 'number' && opts.profitProxy > 0) { fb.value = ga.value = opts.profitProxy; fb.currency = ga.currency = 'USD'; }
    try { if (window.fbq) window.fbq('track', dealer ? 'SubmitApplication' : 'Lead', fb, { eventID: id }); } catch (e) {}
    try { window.gtag('event', dealer ? 'dealer_application' : 'generate_lead', ga); } catch (e) {}
    return id;
  };

  T.call = function () {
    try { if (window.fbq) window.fbq('track', 'Contact'); } catch (e) {}
    try { window.gtag('event', 'click_to_call', { link_url: C.phoneHref || '' }); } catch (e) {}
  };

  // Only the business number counts as a call; the permit-office numbers on town pages do not.
  document.addEventListener('click', function (ev) {
    try {
      var a = ev.target && ev.target.closest ? ev.target.closest('a[href^="tel:"]') : null;
      if (a && C.phoneHref && a.getAttribute('href') === C.phoneHref) {
        T.call();
        // the same tap, named for Tag Manager: which phone link it was (header, hero, sticky-bar, footer ...) and on which page
        var where = a.getAttribute('data-phone-location') || (a.closest('.hdr,.mnav') ? 'header' : a.closest('.ftr') ? 'footer' : a.closest('.obar') ? 'sticky-bar' : a.closest('.hero,.phero,.chero') ? 'hero' : 'page');
        window.dataLayer.push({ event: 'phone_click', phone_number: String(C.phoneHref).replace(/^tel:/, ''), click_location: where, page_path: location.pathname });
      }
      // a "get my price" button: one that opens the popup or jumps to the quote form
      var c = ev.target && ev.target.closest ? ev.target.closest('[data-sg-popup],a[href$="#sg-quote"]') : null;
      if (c) T.quoteStart({ form: c.hasAttribute('data-sg-popup') ? 'popup' : 'quiz' });
    } catch (e) {}
  }, true);
})();
