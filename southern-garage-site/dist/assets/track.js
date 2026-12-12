/* Southern Garage Co. tracking: the Meta pixel, the Google tag (through Tag Manager) and Google Analytics events.
   The pixel lives here and nowhere else. Do not also add it in GoHighLevel's pixel field or in Tag Manager,
   or every visit and lead is counted twice.
   - every page: PageView
   - a form that sent (quiz, bundle, popup, dealer): Lead to Meta, generate_lead to Google Analytics
   - a tap on the business phone number: Contact to Meta, click_to_call to Google Analytics
   No name, phone number, email or ZIP is passed to either tool from this file.
   The Tag Manager container has Google's own automatic detection of typed contact details switched on; the privacy page says so. */
(function () {
  var C = window.SG_CONFIG || {}, ID = C.metaPixel || '', T = window.SG_TRACK = {};
  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) window.gtag = function () { window.dataLayer.push(arguments); };

  // Google Tag Manager, Google's standard loader. It carries the Google Analytics tag. Skipped when the same container is
  // already on the page (for example in GoHighLevel's site-wide head code), so it never loads twice.
  var GT = C.gtm || '';
  if (GT && !(window.google_tag_manager && window.google_tag_manager[GT]) && !document.querySelector('script[src*="googletagmanager.com/gtm.js?id=' + GT + '"]')) {
    try {
      window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
      var gs = document.createElement('script'), g0 = document.getElementsByTagName('script')[0];
      gs.async = true; gs.src = 'https://www.googletagmanager.com/gtm.js?id=' + GT;
      g0.parentNode.insertBefore(gs, g0);
    } catch (e) {}
  }

  // Meta's standard loader. Skipped when a pixel is already on the page, so a visit is never counted twice from here.
  if (ID && !window.fbq) {
    try {
      !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('init', ID);
      window.fbq('track', 'PageView');
    } catch (e) {}
  }

  function cookie(n) { try { var m = document.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : ''; } catch (e) { return ''; } }
  function newId() { return 'sg.' + Date.now() + '.' + Math.random().toString(36).slice(2, 10); }

  // Sent along with the form so the same lead can be matched later if leads are also reported from the CRM.
  T.ids = function () { var o = { event_id: newId() }, p = cookie('_fbp'), c = cookie('_fbc'); if (p) o.fbp = p; if (c) o.fbc = c; return o; };

  T.lead = function (form, id) {
    id = id || newId();
    try { if (window.fbq) window.fbq('track', 'Lead', { content_name: form }, { eventID: id }); } catch (e) {}
    try { window.gtag('event', 'generate_lead', { form_name: form, event_id: id }); } catch (e) {}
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
      if (a && C.phoneHref && a.getAttribute('href') === C.phoneHref) T.call();
    } catch (e) {}
  }, true);
})();
