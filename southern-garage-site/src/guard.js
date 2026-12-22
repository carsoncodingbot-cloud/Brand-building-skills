/* Southern Garage Co. form guard: keeps robots out of the lead forms without getting in a customer's way.
   It is its own small file (not part of track.js) on purpose: a browser that blocks tracking scripts must still be able to
   send a lead.

   Two checks, both checked again on the server (functions/api/lead.js):
   1. A field a person never sees (sg_leave_blank). A robot that fills in every field fills this one too; a person cannot.
   2. Cloudflare Turnstile, the invisible "are you a person" check. It runs only when the site was built with a Turnstile
      site key (SG_CONFIG.turnstile, set by tools/cf.mjs from the TURNSTILE_SITE_KEY build variable). With no key, nothing
      loads and the forms work exactly as before. The site key is public by design; the secret key never leaves the server.

   SG_GUARD.stamp(payload, cb) is what the three forms call just before sending: it adds where the visitor came from
   (SG_TRACK.attr(), when tracking loaded), the hidden field's value and the Turnstile token, then hands the payload back. */
(function () {
  var C = window.SG_CONFIG || {}, KEY = C.turnstile || '', G = window.SG_GUARD = {};
  var HP = 'sg_leave_blank';

  // The hidden field is added here, once, at the end of the page (not inside a form, so no form's layout or styling can
  // change). display:none, no tab stop, no autofill: a person cannot reach it; a robot filling in every input does.
  function trap() {
    try {
      if (document.querySelector('input[name="' + HP + '"]')) return;
      var i = document.createElement('input');
      i.type = 'text'; i.name = HP; i.tabIndex = -1; i.autocomplete = 'off'; i.setAttribute('aria-hidden', 'true'); i.style.cssText = 'display:none!important';
      // tell browsers' and password managers' autofill to leave it alone, so a real customer can never trip it
      i.setAttribute('data-lpignore', 'true'); i.setAttribute('data-1p-ignore', 'true'); i.setAttribute('data-bwignore', 'true'); i.setAttribute('data-form-type', 'other');
      document.body.appendChild(i);
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', trap); else trap();
  G.trap = function () { var v = ''; try { [].forEach.call(document.querySelectorAll('input[name="' + HP + '"]'), function (i) { if (i.value) v = i.value; }); } catch (e) {} return v; };

  // Turnstile: loaded the first time it is needed (a form is started or about to send), never on a plain page view.
  var loading = null, wid = null, box = null;
  function load(cb) {
    if (!KEY) return cb(false);
    if (window.turnstile) return cb(true);
    if (loading) { loading.push(cb); return; }
    loading = [cb];
    var mine = loading, fin = function (ok) { if (loading !== mine) return; loading = null; mine.forEach(function (f) { try { f(ok); } catch (e) {} }); };
    try {
      window.__sgTs = function () { fin(true); };
      var s = document.createElement('script'); s.async = true; s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=__sgTs';
      s.onerror = function () { fin(false); }; document.head.appendChild(s);
      setTimeout(function () { fin(!!window.turnstile); }, 6000);
    } catch (e) { fin(false); }
  }
  G.warm = function () { load(function () {}); };
  // cb(token): '' when there is no key, or the check could not finish in time (the relay then decides; see TURNSTILE_MODE there).
  // The check is given 12 seconds. If Cloudflare decides to show its tick box, the visitor gets up to 90 seconds to tick it.
  // One error from the check does not end the wait: Cloudflare retries by itself (after 2 seconds here), and a token that
  // arrives in time is used. A second error ends it, so a check that cannot work (wrong site, bad key) costs seconds, not 12.
  // When the wait ends the check is taken off the page: nothing is left on screen, and nothing keeps running.
  G.token = function (cb) {
    var done = false, tm = null, errs = 0, fin = function (t) { if (done) return; done = true; clearTimeout(tm);
      try { if (wid !== null && window.turnstile) window.turnstile.remove(wid); } catch (e) {} wid = null; cb(t || ''); };
    load(function (ok) {
      if (!ok || !window.turnstile) return fin('');
      try {
        tm = setTimeout(function () { fin(''); }, 12000);
        if (!box) { box = document.createElement('div'); box.style.cssText = 'position:fixed;left:0;bottom:0;z-index:2147483000'; document.body.appendChild(box); }
        if (wid !== null) { try { window.turnstile.remove(wid); } catch (e) {} wid = null; }   // a token works once: every send gets a fresh one
        wid = window.turnstile.render(box, { sitekey: KEY, appearance: 'interaction-only', 'retry-interval': 2000, callback: function (t) { fin(t); },
          'before-interactive-callback': function () { clearTimeout(tm); tm = setTimeout(function () { fin(''); }, 90000); },
          'error-callback': function () { if (++errs >= 2) fin(''); return true; }, 'timeout-callback': function () {}, 'unsupported-callback': function () { fin(''); } });
      } catch (e) { fin(''); }
    });
  };

  G.stamp = function (payload, cb) {
    try { if (window.SG_TRACK && SG_TRACK.attr) { var a = SG_TRACK.attr(); for (var k in a) if (!(k in payload) || k === 'landing_page') payload[k] = a[k]; } } catch (e) {}
    payload[HP] = G.trap();
    G.token(function (t) { if (t) payload.cf_turnstile_token = t; cb(payload); });
  };

  // A form that is being started is about to need the check: fetch it early so sending does not wait.
  document.addEventListener('focusin', function w(ev) { try { if (ev.target && ev.target.closest && ev.target.closest('#sg-pop,#sg-quote,.qcard')) { document.removeEventListener('focusin', w); G.warm(); } } catch (e) {} });
})();
