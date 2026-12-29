/* "Building Experts" lead popup, same mechanics as the live site (auto-open ~7s, once per visit, name/phone/email/ZIP, webhook),
   rebuilt for the new design system. Rating + install photos render ONLY when real values are set in SG_CONFIG.popup. */
(function () {
  var pop = document.getElementById('sg-pop'); if (!pop) return;
  var CFG = window.SG_CONFIG || {}, PC = CFG.popup || {};
  var $ = function (s) { return pop.querySelector(s); }, $$ = function (s) { return [].slice.call(pop.querySelectorAll(s)); };
  var form = $('form'), err = $('.pop__err'), btn = $('.pop__cta'), last = null, opened = false;
  var formTid = null;   /* one event id for this form however many times it is tried: a retry is then counted once */

  /* optional, real-data-only blocks */
  if (PC.rating && PC.ratingCount) { $('.pop__rate').hidden = false; $('.pop__rate b').textContent = PC.rating; $('.pop__rate span').textContent = 'Based on ' + PC.ratingCount + ' Google reviews'; }
  if (PC.installs && PC.installs.length) { var w = $('.pop__inst'); w.hidden = false; $('.pop__thumbs').innerHTML = PC.installs.slice(0, 5).map(function (u) { return '<i style="background-image:url(\'' + u + '\')"></i>'; }).join(''); }

  /* Sale campaign: shows only while SG_CONFIG.offer is on and its real end date has not passed.
     The clock counts down to midnight Central on that date; nothing resets it. */
  var OF = CFG.offer, endsAt = null;
  if (OF && OF.on && OF.name && OF.line && /^\d{4}-\d{2}-\d{2}$/.test(OF.ends || '')) {
    endsAt = new Date(OF.ends + 'T23:59:59-06:00').getTime();
    if (isNaN(endsAt) || endsAt <= Date.now()) endsAt = null;
  }
  if (endsAt) {
    pop.classList.add('pop--offer');
    var ob = $('.pop__offer'); ob.hidden = false; $('.pop__pitch').hidden = true;
    $('.pop__offer .pop__tag').textContent = OF.name; $('.pop__offer .pop__big').textContent = OF.line; $('.pop__offer .pop__sub').textContent = OF.sub || '';
    $('#pop-h').textContent = 'Lock in your ' + OF.name + ' price.';
    $('.pop__ctal').textContent = 'Lock in my price';
    if (OF.terms) { var tm = $('.pop__terms'); tm.hidden = false; tm.textContent = OF.terms; }
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var tick = function () {
      var t = Math.max(0, endsAt - Date.now()), d = Math.floor(t / 864e5), h = Math.floor(t % 864e5 / 36e5), m = Math.floor(t % 36e5 / 6e4), sec = Math.floor(t % 6e4 / 1e3);
      $('[data-cd=d]').textContent = pad(d); $('[data-cd=h]').textContent = pad(h); $('[data-cd=m]').textContent = pad(m); $('[data-cd=s]').textContent = pad(sec);
      if (!t) { clearInterval(iv); pop.classList.remove('pop--offer'); ob.hidden = true; $('.pop__pitch').hidden = false; }
    };
    var iv = setInterval(tick, 1000); tick();
  }

  function lock(v) { document.documentElement.style.overflow = v ? 'hidden' : ''; }
  function focusables() { return $$('a[href],button:not([disabled]),input,[tabindex]:not([tabindex="-1"])').filter(function (e) { return e.offsetParent !== null; }); }
  function open() {
    if (opened) return; opened = true; last = document.activeElement; pop.hidden = false; pop.setAttribute('aria-hidden', 'false'); lock(true);
    requestAnimationFrame(function () { requestAnimationFrame(function () { pop.classList.add('is-on'); var f = $('input'); f && f.focus({ preventScroll: true }); }); });
  }
  function close() {
    if (!opened) return; opened = false; pop.classList.remove('is-on'); pop.setAttribute('aria-hidden', 'true'); lock(false);
    try { sessionStorage.setItem('sgPopClosed', '1'); } catch (e) {}
    setTimeout(function () { pop.hidden = true; }, 260); if (last && last.focus) last.focus({ preventScroll: true });
  }
  window.SGPopup = { open: open, close: close };
  document.addEventListener('click', function (e) { var t = e.target.closest('[data-sg-popup]'); if (t) { e.preventDefault(); open(); } });
  $$('[data-close]').forEach(function (x) { x.addEventListener('click', close); });
  document.addEventListener('keydown', function (e) {
    if (!opened) return; if (e.key === 'Escape') return close();
    if (e.key === 'Tab') { var f = focusables(); if (!f.length) return; var a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  });

  /* auto-open: once per visit, about 7 seconds in; never once someone has started the quiz, is typing, or has a menu open */
  var closed = false; try { closed = sessionStorage.getItem('sgPopClosed') === '1'; } catch (e) {}
  if (!closed && PC.autoOpenMs !== 0) {
    var ready = false;
    var busy = function () {
      if (window.SGQuizStarted) return true;
      if (document.querySelector('.drawer.open,.nav__item.open')) return true;
      var a = document.activeElement; if (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) return true;
      return false;
    };
    var stop = function () { window.removeEventListener('scroll', tryOpen); document.removeEventListener('mouseout', onOut); };
    var tryOpen = function () { if (opened) { stop(); return; } if (!ready || busy()) return; stop(); open(); };
    var onOut = function (e) { if (!e.relatedTarget && e.clientY <= 0) tryOpen(); };
    /* opens after the wait. If the visitor is typing or has a menu open at that moment, it opens on their next scroll instead.
       Once they have started the quiz it stays out of the way. */
    setTimeout(function () { ready = true; tryOpen(); window.addEventListener('scroll', tryOpen, { passive: true }); document.addEventListener('mouseout', onOut); }, PC.autoOpenMs || 7000);
  }

  /* submit */
  function showErr(m) { err.textContent = m; err.classList.add('is-vis'); }
  $$('input').forEach(function (i) { i.addEventListener('input', function () { i.classList.remove('is-bad'); err.classList.remove('is-vis'); }); });
  function tracking() { var o = {}; try { if (window.SG_TRACK && SG_TRACK.attr) return SG_TRACK.attr(); } catch (e) {} try { var q = new URLSearchParams(location.search); ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid', 'wbraid', 'gbraid'].forEach(function (k) { if (q.get(k)) o[k] = q.get(k); }); o.landing_page = location.href.split('?')[0]; } catch (e) {} return o; }
  /* the same three rules as the quote form: a real ten-digit US number, a five-digit ZIP, and a ZIP in a state we build in */
  function cleanPhone(v) { var d = String(v || '').replace(/\D/g, ''); if (d.length === 11 && d.charAt(0) === '1') d = d.slice(1); if (d.length !== 10 || /^(\d)\1{9}$/.test(d) || d === '1234567890' || /^[01]/.test(d)) return ''; return d; }
  var AREA_HOME = ['AL', 'TN'], AREA_17 = ['GA', 'FL', 'LA', 'NC', 'SC', 'VA', 'WV', 'KY', 'OH', 'IN', 'TX', 'OK', 'KS', 'MO', 'AR'];
  function areaOf(geo) { var ab = String((geo && geo.state_abbr) || '').toUpperCase(); if (!/^[A-Z]{2}$/.test(ab)) return ''; return AREA_HOME.indexOf(ab) >= 0 ? 'AL_TN_PRIMARY' : AREA_17.indexOf(ab) >= 0 ? 'SERVICE_AREA_17' : 'OUT_OF_AREA'; }
  function lookupZip(zip, cb) { var d = false; function fin(v) { if (!d) { d = true; cb(v || {}); } } try { var t = setTimeout(function () { fin({}); }, 2500); fetch('https://api.zippopotam.us/us/' + zip).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { clearTimeout(t); var p = j && j.places && j.places[0]; fin(p ? { city: p['place name'], state: p['state'], state_abbr: p['state abbreviation'] } : {}); }).catch(function () { clearTimeout(t); fin({}); }); } catch (e) { fin({}); } }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = { name: form.name, phone: form.phone, email: form.email, zip: form.zip }, v = { name: f.name.value.trim(), phone: cleanPhone(f.phone.value), email: f.email.value.trim(), zip: f.zip.value.trim() }, bad = null;
    function mark(el, m) { el.classList.add('is-bad'); bad = bad || m; }
    if (v.name.length < 2) mark(f.name, 'Please enter your name.');
    if (!v.phone) mark(f.phone, 'Please enter a valid phone number.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) mark(f.email, 'Please enter a valid email.');
    if (!/^\d{5}$/.test(v.zip)) mark(f.zip, 'Please enter your 5-digit ZIP.');
    if (bad) return showErr(bad);
    var ctaText = $('.pop__ctal').textContent;
    btn.disabled = true; $('.pop__ctal').textContent = 'Sending…'; err.classList.remove('is-vis');
    lookupZip(v.zip, function (geo) {
      /* PC.webhook: optional separate GoHighLevel webhook for the popup. The extra keys
         (full_name, postal_code…) match the fields the earlier popup sent, so a workflow
         already mapped to them keeps working. */
      var hook = PC.webhook || CFG.webhook, nm = v.name.split(' '), area = areaOf(geo);
      /* a ZIP outside the states we build in: say so, send nothing, count nothing */
      if (area === 'OUT_OF_AREA') { btn.disabled = false; $('.pop__ctal').textContent = ctaText; f.zip.classList.add('is-bad'); return showErr('We currently build in 17 states and do not service ' + String(geo.state || 'that area').replace(/[&<>"]/g, '') + ' yet.'); }
      if (!formTid) { try { if (window.SG_TRACK) formTid = SG_TRACK.ids(); } catch (e) {} }
      if (!formTid) formTid = { event_id: 'sg.' + Date.now() + '.' + Math.random().toString(36).slice(2, 10) };   /* tracking blocked: still one id per form, so a retry is the same lead */
      var tid = formTid;
      var payload = Object.assign({}, v, geo, tracking(), tid, { full_name: v.name, first_name: nm[0], last_name: nm.slice(1).join(' '), postal_code: v.zip, page: location.href, source: PC.source || 'Southern Garage Popup, Building Experts', service_area_status: area });
      if (endsAt) payload.offer = OF.name + ': ' + OF.line;
      /* sent = the server (or the CRM) said yes. Only then is a lead counted. With no address to send to (a preview build)
         the thank-you screen still shows, and nothing is counted. */
      function done(sent) { $('.pop__main').hidden = true; $('.pop__done').hidden = false; if (sent !== true || (window.SG_GUARD && SG_GUARD.trap())) return; try { if (window.SG_TRACK) SG_TRACK.lead('popup', tid.event_id); else if (window.fbq) fbq('track', 'Lead'); } catch (e) {} }
      /* it did not send: say so, give the phone number, and let them try again. Never the thank-you screen, never a counted lead. */
      function fail() {
        btn.disabled = false; $('.pop__ctal').textContent = ctaText;
        err.innerHTML = 'That didn\u2019t send. Try again, or call or text <a href="' + (CFG.phoneHref || 'tel:+12059416115') + '">' + (CFG.phone || '(205) 941-6115') + '</a>.'; err.classList.add('is-vis');
      }
      if (!hook) return done(false);
      var same = hook.indexOf(location.origin + '/') === 0 || hook.charAt(0) === '/';
      var go = function (body) {
        var json = JSON.stringify(body);
        /* never left on "Sending…": after 25 seconds with no answer it stops and shows the error with the phone number */
        var ac = ('AbortController' in window) ? new AbortController() : null, late = false, tm = setTimeout(function () { late = true; if (ac) ac.abort(); }, 25000);
        fetch(hook, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: json, keepalive: true, signal: ac ? ac.signal : undefined })
          .then(function (r) { clearTimeout(tm); if (r && r.ok) return done(true); if (r && r.type === 'opaque' && !same) return done(true); fail(); })
          .catch(function () {
            /* our own relay: a network error means it did not arrive. A CRM address on another site may only have refused the
               browser's pre-check, so it is re-sent once as a simple request (the form's long-standing behaviour there). */
            clearTimeout(tm);
            if (same || late || navigator.onLine === false) return fail();
            try { var a2 = ('AbortController' in window) ? new AbortController() : null, t2 = setTimeout(function () { if (a2) a2.abort(); }, 15000);
              fetch(hook, { method: 'POST', mode: 'no-cors', body: json, signal: a2 ? a2.signal : undefined }).then(function () { clearTimeout(t2); done(true); }).catch(function () { clearTimeout(t2); fail(); }); } catch (e) { fail(); }
          });
      };
      if (window.SG_GUARD) SG_GUARD.stamp(payload, go); else go(payload);
    });
  });
})();
