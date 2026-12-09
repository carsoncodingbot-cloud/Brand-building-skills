/* Southern Garage Co. — site behavior (no dependencies). */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var CFG = window.SG_CONFIG || {};

  /* ---- Mega menus: hover on pointer devices, click/tap elsewhere, Esc closes ---- */
  var megas = $$('.nav__item.has-mega');
  function closeAll(except) { megas.forEach(function (li) { if (li !== except) { li.classList.remove('open'); var b = $('button', li); if (b) b.setAttribute('aria-expanded', 'false'); } }); }
  var hoverOK = window.matchMedia('(hover:hover)').matches;
  megas.forEach(function (li) {
    var b = $('button', li), t;
    function open() { clearTimeout(t); closeAll(li); li.classList.add('open'); b.setAttribute('aria-expanded', 'true'); }
    function close() { t = setTimeout(function () { li.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); }, 120); }
    if (hoverOK) { li.addEventListener('mouseenter', open); li.addEventListener('mouseleave', close); }
    b.addEventListener('click', function () { li.classList.contains('open') ? (li.classList.remove('open'), b.setAttribute('aria-expanded', 'false')) : open(); });
  });
  /* ---- Buildings menu: the photo follows the row under the pointer (or the keyboard focus) and stays put while you move to it ---- */
  var stage = $('[data-stage]');
  if (stage) {
    var rows = $$('[data-show]'), want = '';
    var showShot = function (id, row) {
      var a = $('[data-shot="' + id + '"]', stage); if (!a) { id = ''; a = $('[data-shot=""]', stage); }
      want = id; rows.forEach(function (r) { r.classList.toggle('is-on', r === row && !!id); });
      $$('[data-cap]', stage).forEach(function (c) { c.classList.toggle('on', c.getAttribute('data-cap') === id); });
      a.classList.add('is-in'); var img = $('img', a);
      var swap = function () { if (want !== id) return; $$('[data-shot]', stage).forEach(function (o) { o.classList.toggle('on', o === a); o.tabIndex = o === a ? 0 : -1; }); };
      if (img.complete && img.naturalWidth) requestAnimationFrame(swap); else { img.addEventListener('load', swap, { once: true }); }
    };
    rows.forEach(function (r) { var go = function () { showShot(r.getAttribute('data-show'), r); }; r.addEventListener('mouseenter', go); r.addEventListener('focus', go); });
  }
  document.addEventListener('click', function (e) { if (!e.target.closest('.nav')) closeAll(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeAll(); closeDrawer(); } });

  /* ---- Mobile drawer ---- */
  var drawer = $('#drawer'), burger = $('#burger');
  function closeDrawer() { if (!drawer) return; drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); burger && burger.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; }
  if (burger) burger.addEventListener('click', function () { drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); burger.setAttribute('aria-expanded', 'true'); document.body.style.overflow = 'hidden'; });
  var cd = $('#closeDrawer'); if (cd) cd.addEventListener('click', closeDrawer);
  if (drawer) drawer.addEventListener('click', function (e) { if (e.target.closest('a')) closeDrawer(); });

  /* ---- Size picker: plans are pre-rendered; JS only swaps which is visible + the readout ---- */
  var picker = $('#picker');
  if (picker) {
    var data = JSON.parse(picker.getAttribute('data-sizes')), cur = null;
    var set = function (slug) {
      cur = slug; var d = data[slug];
      $$('.chip', picker).forEach(function (c) { c.setAttribute('aria-pressed', c.getAttribute('data-size') === slug); });
      $$('.plan-wrap', picker).forEach(function (p) { p.hidden = p.getAttribute('data-plan') !== slug; });
      $('[data-r=size]', picker).innerHTML = d.size; $('[data-r=sqft]', picker).textContent = d.sqft; $('[data-r=span]', picker).textContent = d.span; $('[data-r=doors]', picker).textContent = d.doors;
    };
    $$('.chip', picker).forEach(function (c) { c.addEventListener('click', function () { set(c.getAttribute('data-size')); }); if (c.getAttribute('aria-pressed') === 'true') cur = c.getAttribute('data-size'); });
    var cta = $('[data-r=cta]', picker);
    cta.addEventListener('click', function () { if (window.SGQ && cur) window.SGQ.preset({ size: data[cur].preset }); });
    $$('[data-pick]').forEach(function (a) { a.addEventListener('click', function () { set(a.getAttribute('data-pick')); }); });
  }

  /* ---- ZIP coverage check ---- */
  $$('form[data-zip]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = $('input', f), z = input.value.trim(), root = f.closest('[data-zip-main]') || f.parentNode, res = $('.zip__res, .zipmini__res', root) || $('.zipmini__res', f.parentNode);
      $$('.st').forEach(function (s) { s.classList.remove('hit'); });
      if (!/^\d{5}$/.test(z)) { res.textContent = 'Enter a 5-digit ZIP.'; return; }
      res.textContent = 'Checking…';
      fetch('https://api.zippopotam.us/us/' + z).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        var p = d && d.places && d.places[0]; if (!p) { res.textContent = 'We couldn’t find that ZIP.'; return; }
        var ab = p['state abbreviation'], city = p['place name'], S = CFG.states || {};
        if (S[ab]) { res.innerHTML = '<b class="yes">Yes</b> — we install in <b>' + city + ', ' + ab + '</b>. <a href="#sg-quote">Get your price →</a>'; var h = $('.st[data-state="' + ab + '"]'); if (h) h.classList.add('hit'); document.dispatchEvent(new CustomEvent('sg:state', { detail: ab })); if (window.SGQ) window.SGQ.preset({ zip: z }); }
        else res.innerHTML = 'We don’t list <b>' + p['state'] + '</b> yet. Call <a href="' + (CFG.phoneHref || '#') + '">' + (CFG.phone || '') + '</a> and we’ll tell you straight.';
      }).catch(function () { res.textContent = 'Couldn’t check right now — please call us.'; });
    });
  });

  /* ---- Top-selling carousel: arrows scroll one card; "Get this price" presets the quiz and brings it into view ---- */
  $$('[data-car]').forEach(function (b) { b.addEventListener('click', function () { var sec = b.closest('section'), track = sec && $('[data-car-track]', sec); if (!track) return; var card = $('.car__rail > *', track), step = (card ? card.getBoundingClientRect().width : 300) + 20; track.scrollBy({ left: step * Number(b.getAttribute('data-car')), behavior: 'smooth' }); }); });
  $$('[data-quote-size]').forEach(function (b) { b.addEventListener('click', function () { if (window.SGQ) window.SGQ.preset({ size: b.getAttribute('data-quote-size') }); var q = $('#sg-quote'); if (q) q.scrollIntoView({ behavior: 'smooth', block: 'center' }); }); });

  /* ---- Build stages: tabs swap the designer capture; gently auto-advances until someone touches it ---- */
  $$('[data-stages]').forEach(function (root) {
    var tabs = $$('.stg__tab', root), imgs = $$('.stg__img', root), timer = null, touched = false;
    function show(k) { tabs.forEach(function (t) { t.setAttribute('aria-selected', t.getAttribute('data-stage') === k); }); imgs.forEach(function (i) { i.classList.toggle('on', i.getAttribute('data-stage') === k); }); }
    function stop() { touched = true; clearInterval(timer); }
    tabs.forEach(function (t) { t.addEventListener('click', function () { stop(); show(t.getAttribute('data-stage')); }); });
    root.addEventListener('pointerenter', function () { clearInterval(timer); });
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
      var n = tabs.length - 1;
      new IntersectionObserver(function (es) { clearInterval(timer); if (es[0].isIntersecting && !touched) timer = setInterval(function () { n = (n + 1) % tabs.length; show(tabs[n].getAttribute('data-stage')); }, 3200); }, { threshold: .35 }).observe(root);
    }
  });

  /* ---- Phone colour chart: each swatch swaps in a real designer capture for that part of the building ---- */
  $$('[data-designer]').forEach(function (root) {
    var cfg = JSON.parse(root.getAttribute('data-designer')), bld = $('.bld', root), base = $('.bld__base', root);
    var dir = base.getAttribute('src').replace(/[^\/]+$/, ''), parts = Object.keys(cfg.start), state = {}, layers = {}, part = 'wall', touched = false, timer = null, n = 0, warmed = {};
    var tabs = $$('.cp__tab', root), sws = $$('.sw', root), combos = $$('.combo', root);
    parts.forEach(function (p) { state[p] = cfg.start[p]; layers[p] = { cur: $('.bld__layer[data-part=' + p + ']', bld), want: '' }; });
    function url(p, c) { return dir + p + '-' + c + '.webp'; }
    function warm(list) { list.forEach(function (u) { if (!warmed[u]) { warmed[u] = 1; new Image().src = u; } }); }
    function paint(p, c) {
      var L = layers[p], u = url(p, c), im = new Image();
      L.want = u; im.alt = ''; im.className = 'bld__layer'; im.decoding = 'async';
      im.onload = function () {
        if (L.want !== u) return;
        var old = L.cur; L.cur = im; bld.appendChild(im);
        requestAnimationFrame(function () { requestAnimationFrame(function () { im.classList.add('on'); }); });
        if (old) setTimeout(function () { if (old.parentNode) old.parentNode.removeChild(old); }, 520);
      };
      im.src = u;
    }
    function sync() {
      tabs.forEach(function (t) { var p = t.getAttribute('data-part'); t.setAttribute('aria-selected', p === part); t.firstChild.style.setProperty('--c', cfg.colors[state[p]][1]); });
      sws.forEach(function (s) { s.setAttribute('aria-pressed', s.getAttribute('data-color') === state[part]); });
      var c = cfg.colors[state[part]];
      $('[data-cp-part]', root).textContent = cfg.labels[part];
      $('[data-cp-name]', root).textContent = c[0] + (c[2] ? ' · premium' : '');
      parts.forEach(function (p) { var d = $('[data-dot=' + p + ']', root), nm = $('[data-name=' + p + ']', root); if (d) d.style.setProperty('--c', cfg.colors[state[p]][1]); if (nm) nm.textContent = cfg.colors[state[p]][0]; });
      combos.forEach(function (b, i) { var k = cfg.combos[i]; b.setAttribute('aria-pressed', parts.every(function (p) { return k[p] === state[p]; })); });
    }
    function set(p, c) { if (state[p] === c) return; state[p] = c; paint(p, c); }
    function combo(i) { var k = cfg.combos[i]; parts.forEach(function (p) { set(p, k[p]); }); sync(); }
    function stop() { if (touched) return; touched = true; clearInterval(timer); root.classList.add('is-live'); warm(Object.keys(cfg.colors).map(function (c) { return url(part, c); })); }
    tabs.forEach(function (t) { t.addEventListener('click', function () { stop(); part = t.getAttribute('data-part'); warm(Object.keys(cfg.colors).map(function (c) { return url(part, c); })); sync(); }); });
    sws.forEach(function (s) { s.addEventListener('click', function () { stop(); set(part, s.getAttribute('data-color')); sync(); }); });
    combos.forEach(function (b, i) { b.addEventListener('click', function () { stop(); combo(i); }); });
    if ('IntersectionObserver' in window) {
      var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      new IntersectionObserver(function (es) {
        clearInterval(timer);
        if (!es[0].isIntersecting || touched) return;
        cfg.combos.forEach(function (k) { warm(parts.map(function (p) { return url(p, k[p]); })); });
        if (!calm) timer = setInterval(function () { n = (n + 1) % cfg.combos.length; combo(n); }, 2000);
      }, { threshold: .3 }).observe(root);
    }
  });

  /* ---- Payment calculator (estimate only; the APR is an example the visitor controls) ---- */
  $$('[data-calc]').forEach(function (root) {
    var term = 120, money = function (v) { return '$' + Math.round(v).toLocaleString('en-US'); };
    var I = function (k) { return $('[data-i=' + k + ']', root); }, O = function (k) { return $('[data-o=' + k + ']', root); };
    function fill(el) { el.style.setProperty('--p', ((el.value - el.min) / (el.max - el.min)) * 100 + '%'); }
    function calc() {
      var cost = +I('cost').value, downPct = +I('down').value, apr = +I('apr').value, down = (cost * downPct) / 100, P = cost - down, r = apr / 1200;
      var pay = r ? (P * r) / (1 - Math.pow(1 + r, -term)) : P / term;
      O('cost').textContent = money(cost); O('down').textContent = downPct + '% (' + money(down) + ')'; O('term').textContent = term + ' months';
      var a = O('apr'), tgt = a.querySelector('.vf') || a; tgt.textContent = apr.toFixed(2) + '%';
      O('pay').textContent = Math.round(pay).toLocaleString('en-US');
      O('sum').textContent = 'Based on a ' + money(cost) + ' building, ' + money(down) + ' down, ' + term + ' months at ' + apr.toFixed(2) + '% APR.';
      ['cost', 'down', 'apr'].forEach(function (k) { fill(I(k)); });
    }
    ['cost', 'down', 'apr'].forEach(function (k) { I(k).addEventListener('input', calc); });
    $$('[data-term]', root).forEach(function (b) { b.addEventListener('click', function () { term = +b.getAttribute('data-term'); $$('[data-term]', root).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); calc(); }); });
    calc();
  });

  /* ---- Page preset for the quiz (type / size pages) ---- */
  if (CFG.preset && window.SGQ) window.SGQ.preset(CFG.preset);

  /* ---- Reveal on scroll (once) ---- */
  // "Show all" toggles for the stacked size grid and the review wall on phones
  $$('[data-more-btn]').forEach(function (b) { b.addEventListener('click', function () { var g = $('[data-more]', b.parentNode); if (g) g.classList.add('is-open'); }); });
  $$('[data-rwall-more]').forEach(function (b) { b.addEventListener('click', function () { var w = $('[data-rwall]', b.closest('section')); if (w) w.classList.add('is-open'); }); });
  // Proof numbers count up once when they scroll into view
  (function () { var els = $$('[data-count]'); if (!els.length || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; io.unobserve(e.target); var el = e.target, end = parseFloat(el.getAttribute('data-count')), dec = (el.getAttribute('data-count').split('.')[1] || '').length, t0 = null; if (!(end > 1)) return;
      (function tick(t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0) / 1100), v = end * (1 - Math.pow(1 - k, 3)); el.textContent = v.toFixed(dec); if (k < 1) requestAnimationFrame(tick); else el.textContent = end.toFixed(dec); })(performance.now()); }); }, { threshold: .6 });
    els.forEach(function (e) { io.observe(e); }); })();
  // Hero loop: the photo paints first; the video is fetched only after load, on a real connection, and never for reduced motion
  (function () { var v = $('[data-hero-video]'); if (!v) return; var c = navigator.connection || {};
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || window.matchMedia('(max-width: 900px)').matches || c.saveData || /2g/.test(c.effectiveType || '')) return;
    function go() { v.src = v.getAttribute('data-hero-video'); v.addEventListener('playing', function () { v.classList.add('on'); }, { once: true }); var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    if (document.readyState === 'complete') setTimeout(go, 600); else window.addEventListener('load', function () { setTimeout(go, 600); }); })();
  var rv = $$('.rv'), calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calm || !('IntersectionObserver' in window)) rv.forEach(function (e) { e.classList.add('in'); });
  else { var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: .08, rootMargin: '0px 0px -4% 0px' }); rv.forEach(function (e) { io.observe(e); }); }
  /* ---- Christmas layer: lights, snow and Santa's sleigh on the bottom banner. Shows itself between the two dates in SG_CONFIG.xmas
     (month-day, visitor's own calendar) and is gone the day after. ?xmas=1 previews it out of season. ---- */
  (function () {
    var X = CFG.xmas, bar = $('.obar'); if (!X || !bar) return;
    var now = new Date(), md = (now.getMonth() + 1) * 100 + now.getDate(), num = function (s) { return +String(s).replace('-', ''); };
    if (!/[?&]xmas=1/.test(location.search) && (md < num(X[0]) || md > num(X[1]))) return;
    document.documentElement.classList.add('xmas');
    var days = Math.round((new Date(now.getFullYear(), 11, 25) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
    var lines = ['Merry Christmas from our crew in Clanton, Alabama'];
    if (days > 1) lines.push(days + ' days until Christmas'); else if (days === 1) lines.push('Christmas is tomorrow');
    $$('.obar__run', bar).forEach(function (r) { lines.slice().reverse().forEach(function (t) { var s = document.createElement('span'); s.className = 'obar__xmas'; s.textContent = t; r.insertBefore(s, r.firstChild); }); });
    var hat = '<svg class="xhat" viewBox="0 0 44 38" aria-hidden="true"><path d="M7 28C7 15 15 5 27 5c6 0 10 4 11 9l-4 3c-2-3-5-4-7-2 2 4 3 9 3 13z" fill="#E5261F" stroke="#14100C" stroke-width="2.4" stroke-linejoin="round"/><circle cx="37" cy="16.5" r="4.6" fill="#fff" stroke="#14100C" stroke-width="2.4"/><rect x="3" y="25" width="31" height="9.5" rx="4.75" fill="#fff" stroke="#14100C" stroke-width="2.4"/></svg>';
    ['obar__snow', 'obar__lights', 'obar__sleigh'].forEach(function (c) { var i = document.createElement('i'); i.className = c; i.setAttribute('aria-hidden', 'true'); if (c === 'obar__sleigh') i.appendChild(document.createElement('b')); bar.appendChild(i); });
    var btn = $('.obar__btn', bar); if (btn) btn.insertAdjacentHTML('beforeend', hat);
    var tag = $('.pop__pitch .pop__tag'); if (tag) tag.insertAdjacentHTML('beforeend', hat);
  })();
  /* Sale campaign: while SG_CONFIG.offer is on and before its real end date, the bottom banner leads with it. */
  (function () {
    var o = CFG.offer; if (!o || !o.on || !o.name || !o.line || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(o.ends || '')) return;
    var end = new Date(o.ends + 'T23:59:59-06:00').getTime(); if (isNaN(end) || end <= Date.now()) return;
    var when = new Date(o.ends + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    [].forEach.call(document.querySelectorAll('.obar__run'), function (r) { var s = document.createElement('span'); s.className = 'obar__offer'; s.textContent = o.name + ': ' + o.line + ' · ends ' + when; r.insertBefore(s, r.firstChild); });
  })();
})();
