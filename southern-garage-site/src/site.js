/* Southern Garage Co. — site behavior (no dependencies). */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var CFG = window.SG_CONFIG || {};

  /* ---- Mega menus. They open on purpose only: the pointer has to rest on the menu's own button for a moment
          (a pass across the header does nothing), or the button is clicked, tapped or opened from the keyboard.
          Once open, a menu stays open while the pointer is on its button or its panel and closes shortly after it leaves.
          A closed panel takes no pointer events at all (site.css), so nothing on the page can open one. ---- */
  var megas = $$('.nav__item.has-mega'), hdr = $('#hdr');
  function mark() { if (hdr) hdr.classList.toggle('is-menu', megas.some(function (li) { return li.classList.contains('open'); })); }
  function shut(li) { clearTimeout(li._in); clearTimeout(li._out); li.classList.remove('open'); var b = $('button', li); if (b) b.setAttribute('aria-expanded', 'false'); mark(); }
  function closeAll(except) { megas.forEach(function (li) { if (li !== except) shut(li); }); }
  var hoverOK = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  megas.forEach(function (li) {
    var b = $('button', li), at = 0;
    function open() { clearTimeout(li._in); clearTimeout(li._out); if (li.classList.contains('open')) return; closeAll(li); li.classList.add('open'); b.setAttribute('aria-expanded', 'true'); at = Date.now(); mark(); }
    if (hoverOK) {
      b.addEventListener('mouseenter', function () { clearTimeout(li._out); clearTimeout(li._in); li._in = setTimeout(open, megas.some(function (x) { return x !== li && x.classList.contains('open'); }) ? 0 : 110); });
      li.addEventListener('mouseenter', function () { clearTimeout(li._out); });
      li.addEventListener('mouseleave', function () { clearTimeout(li._in); clearTimeout(li._out); li._out = setTimeout(function () { var f = document.activeElement; if (f && f.tagName === 'INPUT' && li.contains(f)) return; shut(li); }, 220); });   /* typing a ZIP in the panel keeps it open */
    }
    /* a click right after the pointer opened it keeps it open (a tap on a touch laptop fires both) */
    b.addEventListener('click', function () { if (!li.classList.contains('open')) open(); else if (Date.now() - at > 450) shut(li); });
    li.addEventListener('focusout', function (e) { if (e.relatedTarget && !li.contains(e.relatedTarget)) shut(li); });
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

  /* ---- ZIP coverage check. Answered on the page from the ZIP's first three digits, which the Postal Service ties to a state.
          No outside service, so it cannot be "down". Florida ZIPs are sent to the phone, not given a yes (the owner's call, Dec 2026). ---- */
  var Z3 = '005NY 006-007PR 008VI 009PR 010-027MA 028-029RI 030-038NH 039-049ME 050-054VT 055MA 056-059VT 060-069CT 070-089NJ 100-149NY 150-196PA 197-199DE 200DC 201VA 202-205DC 206-219MD 220-246VA 247-268WV 270-289NC 290-299SC 300-319GA 320-339FL 341-349FL 350-369AL 370-385TN 386-397MS 398-399GA 400-427KY 430-459OH 460-479IN 480-499MI 500-528IA 530-549WI 550-567MN 569DC 570-577SD 580-588ND 590-599MT 600-629IL 630-658MO 660-679KS 680-693NE 700-714LA 716-729AR 730-732OK 733TX 734-749OK 750-799TX 800-816CO 820-831WY 832-838ID 840-847UT 850-865AZ 870-884NM 885TX 889-898NV 900-961CA 967-968HI 970-979OR 980-994WA 995-999AK';
  var ZNAME = { AK: 'Alaska', AZ: 'Arizona', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DC: 'Washington, D.C.', DE: 'Delaware', HI: 'Hawaii', IA: 'Iowa', ID: 'Idaho', IL: 'Illinois', MA: 'Massachusetts', MD: 'Maryland', ME: 'Maine', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MT: 'Montana', ND: 'North Dakota', NE: 'Nebraska', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NV: 'Nevada', NY: 'New York', OR: 'Oregon', PA: 'Pennsylvania', PR: 'Puerto Rico', RI: 'Rhode Island', SD: 'South Dakota', UT: 'Utah', VI: 'the U.S. Virgin Islands', VT: 'Vermont', WA: 'Washington', WI: 'Wisconsin', WY: 'Wyoming' };
  var zipState = function (z) { var n = +z.slice(0, 3), hit = ''; Z3.split(' ').some(function (r) { var m = /^(\d{3})(?:-(\d{3}))?([A-Z]{2})$/.exec(r); if (n >= +m[1] && n <= +(m[2] || m[1])) { hit = m[3]; return true; } }); return hit; };
  $$('form[data-zip]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = $('input', f), z = input.value.trim(), root = f.closest('[data-zip-main]') || f.parentNode, res = $('.zip__res, .zipmini__res', root) || $('.zipmini__res', f.parentNode);
      var S = CFG.states || {}, tel = '<a href="' + (CFG.phoneHref || '#') + '">' + (CFG.phone || 'us') + '</a>', quote = $('#sg-quote') ? '#sg-quote' : '/#sg-quote';
      $$('.st').forEach(function (s) { s.classList.remove('hit'); });
      if (!/^\d{5}$/.test(z)) { res.textContent = 'Enter a 5-digit ZIP.'; return; }
      var ab = zipState(z);
      if (!ab) res.innerHTML = 'We couldn’t place ZIP <b>' + z + '</b>. Call ' + tel + ' and we’ll tell you straight.';
      else if (ab === 'FL') res.innerHTML = 'That is a <b>Florida</b> ZIP. Call ' + tel + ' and we’ll tell you straight.';
      else if (S[ab]) {
        res.innerHTML = '<b class="yes">Yes.</b> We deliver and install in <b>' + S[ab] + '</b>. <a href="' + quote + '">Get my price →</a>';
        var h = $('.st[data-state="' + ab + '"]'); if (h) h.classList.add('hit');
        document.dispatchEvent(new CustomEvent('sg:state', { detail: ab })); if (window.SGQ) window.SGQ.preset({ zip: z });
      }
      else res.innerHTML = 'We don’t list <b>' + (ZNAME[ab] || ab) + '</b> yet. Call ' + tel + ' and we’ll tell you straight.';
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

  /* ---- Payment estimate with Hearth (an estimate, never an offer). The rules arrive on the card's data-fin
          attribute from SITE.fin in data.mjs: APR per credit band, the dollar range, and the amount where the
          term steps from the short one to the long one. They match the customer quote page. ---- */
  $$('[data-fin]').forEach(function (root) {
    var R; try { R = JSON.parse(root.getAttribute('data-fin')); } catch (e) { return; }
    var APR = R.apr, LABEL = { excellent: 'Excellent', good: 'Good', fair: 'Fair', building: 'Rebuilding' };
    var money = function (v) { return '$' + Math.round(v).toLocaleString('en-US'); };
    var pay = function (P, apr, n) { var r = apr / 1200; return money((P * r) / (1 - Math.pow(1 + r, -n))); };
    var amtEl = $('[data-fin-amt]', root), rng = $('[data-fin-range]', root), live = $('[data-fin-live]', root);
    var tiers = $$('[data-fin-tier]', root), kinds = $$('[data-fin-kind]', root), sizeBtns = $$('[data-fin-size]', root);
    /* size: the amount is that size's typical price (building only, or building + slab). Typing or sliding clears it. A link may ask for one: ?size=30x40&kind=bundle */
    var SZ = R.sizes || {}, size = root.getAttribute('data-size') || '';
    var tier = '', kind = root.getAttribute('data-kind') || 'building', spoke, typed, set = false, talk = false;   /* set: they changed the amount; talk: they touched anything */
    var fillPrice = function () { amtEl.value = SZ[size][kind === 'bundle' ? 1 : 0].toLocaleString('en-US'); };
    var q = /[?&]size=([0-9x]+)/.exec(location.search), qk = /[?&]kind=(bundle|building)/.exec(location.search);
    if (!SZ[size]) size = '';
    if (q && SZ[q[1]]) { size = q[1]; if (qk) kind = qk[1]; kinds.forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-fin-kind') === kind); }); fillPrice(); }
    var amount = function () { return Math.round(parseFloat(String(amtEl.value).replace(/[^0-9.]/g, '')) || 0); };
    var out = function (k, v) { $$('[data-fin-o="' + k + '"]', root).forEach(function (e) { e.textContent = v; }); };
    var thumb = function (P) { rng.value = Math.min(R.max, Math.max(R.min, P || R.min)); fill(P); };
    /* the slider moves in steps, so it speaks the typed amount when there is one in range */
    var fill = function (P) { rng.style.setProperty('--p', ((rng.value - rng.min) / (rng.max - rng.min)) * 100 + '%'); rng.setAttribute('aria-valuetext', money(P >= R.min && P <= R.max ? P : +rng.value)); };
    function draw(from) {
      var P = amount(), low = P < R.min, ok = !low && P <= R.max;
      if (low && from === 'typing') return;                 /* mid-number: keep the last estimate until they finish */
      var n = P >= R.longAt ? R.long : R.short, what = kind === 'bundle' ? 'building and slab' : 'building';
      root.classList.toggle('is-bad', !ok); root.classList.toggle('is-set', set); $$('[data-fin-bad]', root).forEach(function (e) { e.hidden = ok; });
      amtEl.setAttribute('aria-invalid', !ok); root.setAttribute('data-tier', tier); root.setAttribute('data-kind', kind); root.setAttribute('data-size', size);
      sizeBtns.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-fin-size') === size); });
      tiers.forEach(function (b) { b.disabled = !ok; });
      if (from === 'range') fill(); else thumb(P);
      var say = 'Enter an amount from ' + money(R.min) + ' to ' + money(R.max);
      if (!ok) {                                            /* nothing stale stays on screen: the lines fall back to the plain rules */
        out('lead', 'Check the amount'); out('term', R.short + ' or ' + R.long + ' months'); out('tnote', R.long + ' months from ' + money(R.longAt) + '.');
        out('fine', '*Estimates run from ' + money(R.min) + ' to ' + money(R.max) + '. Not an offer of credit. Your rate comes from Hearth’s lenders.');
      }
      else {
        var a = pay(P, APR.excellent, n), b = pay(P, APR.good, n), one = tier ? pay(P, APR[tier], n) : '', rate = tier ? APR[tier] + '%' : APR.excellent + '% to ' + APR.good + '%';
        out('lo', one || a); out('hi', one ? '' : b);
        out('lead', tier ? LABEL[tier] + ' credit estimate' : 'Estimated monthly payment');
        out('sub1', n + ' months' + (tier ? '' : ',')); out('sub2', tier ? 'at ' + APR[tier] + '% APR' : 'excellent to good credit');
        out('for1', size ? 'Typical price: ' + money(P) + ' plus tax' : set ? 'on ' + money(P) : 'Example: ' + money(P)); out('for2', (size ? SZ[size][2] + ' ' : set ? 'for your ' : 'for a ') + what);
        out('term', n + ' months'); out('tnote', n === R.long ? R.short + ' months under ' + money(R.longAt) + '.' : R.long + ' months from ' + money(R.longAt) + '.');
        out('fine', '*Estimated with Hearth over ' + n + ' months at ' + rate + ' APR' + (size ? ' on the typical price before tax' : '') + '. Not an offer of credit. Your rate comes from Hearth’s lenders.');
        Object.keys(APR).forEach(function (k) { out('pay-' + k, pay(P, APR[k], n)); });
        say = (one || a + ' to ' + b) + ' a month over ' + n + ' months, on ' + (size ? 'the typical price of ' + money(P) + ' for a ' + SZ[size][2].replace(/×/g, ' by ') + ' ' + what + ', plus tax' : money(P) + ' for your ' + what);
        out('say', (one || a + ' to ' + b) + ' a month');
      }
      if (talk && live) { clearTimeout(spoke); spoke = setTimeout(function () { live.textContent = say; }, 700); }
    }
    /* Typing: the slider follows at once, the figures wait for a pause so half-typed amounts never show as an estimate. */
    amtEl.addEventListener('input', function () {
      set = talk = true; if (size) { size = ''; root.setAttribute('data-size', ''); root.classList.add('is-set'); sizeBtns.forEach(function (b) { b.setAttribute('aria-pressed', false); }); }
      amtEl.value = amtEl.value.replace(/[^0-9.,]/g, '').slice(0, 9);
      var P = amount(); if (P >= R.min && P <= R.max) thumb(P);
      clearTimeout(typed); typed = setTimeout(function () { draw('typing'); }, 450);
    });
    amtEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') amtEl.blur(); });
    amtEl.addEventListener('blur', function () { clearTimeout(typed); var P = amount(); if (P) amtEl.value = P.toLocaleString('en-US'); draw(); });
    rng.addEventListener('input', function () { clearTimeout(typed); set = talk = true; size = ''; amtEl.value = (+rng.value).toLocaleString('en-US'); draw('range'); });
    tiers.forEach(function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-fin-tier'); tier = tier === k ? '' : k; talk = true; tiers.forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-fin-tier') === tier); }); draw(); }); });
    kinds.forEach(function (b) { b.addEventListener('click', function () { kind = b.getAttribute('data-fin-kind'); kinds.forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-fin-kind') === kind); }); if (size) fillPrice(); talk = true; draw(); }); });
    sizeBtns.forEach(function (b) { b.addEventListener('click', function () { clearTimeout(typed); size = b.getAttribute('data-fin-size'); set = false; talk = true; fillPrice(); draw(); }); });
    draw();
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
  /* ---- Long lists (town chips, town tables): open short, then "5 more" or "show all" ---- */
  [].forEach.call(document.querySelectorAll('[data-more]'), function (root) {
    var xs = [].slice.call(root.querySelectorAll('.more__x')), total = +root.getAttribute('data-total') || xs.length, base = total - xs.length, step = +root.getAttribute('data-step') || 5, n = 0;
    var q = function (sel) { return root.querySelector(sel); }, bStep = q('[data-more-step]'), bAll = q('[data-more-all]'), bLess = q('[data-more-less]'), num = q('[data-more-n]'), fill = q('[data-more-fill]');
    if (!xs.length || !bStep || !bAll || !bLess) return;
    function draw(from) {
      xs.forEach(function (x, i) { var on = i < n; if (on && !x.classList.contains('is-on')) x.style.animationDelay = Math.min(i - from, 16) * 26 + 'ms'; x.classList.toggle('is-on', on); });
      var left = xs.length - n;
      if (num) num.textContent = base + n; if (fill) fill.style.width = Math.round((base + n) / total * 100) + '%';
      bStep.hidden = !left; if (left) bStep.querySelector('span').textContent = Math.min(step, left) + ' more';
      bAll.hidden = left <= step; bLess.hidden = !n; root.classList.toggle('is-all', !left);
    }
    function grow(to) { var from = n; n = Math.min(xs.length, to); draw(from); if (xs[from] && xs[from].focus) xs[from].focus({ preventScroll: true }); }
    bStep.addEventListener('click', function () { grow(n + step); });
    bAll.addEventListener('click', function () { grow(xs.length); });
    bLess.addEventListener('click', function () {
      n = 0; draw(0); var top = root.getBoundingClientRect().top;
      if (top < 90) window.scrollTo({ top: window.pageYOffset + top - 120, behavior: 'smooth' });
      bStep.focus({ preventScroll: true });
    });
  });
  // Layout pictures: tap a thumbnail to see another view of the same layout.
  [].forEach.call(document.querySelectorAll('[data-lay]'), function (root) {
    var img = root.querySelector('[data-lay-img]'), nm = root.querySelector('[data-lay-name]'), bs = root.querySelectorAll('.lay__c');
    if (!img || !bs.length) return;
    [].forEach.call(bs, function (b) {
      b.addEventListener('click', function () {
        if (b.getAttribute('aria-pressed') === 'true') return;
        [].forEach.call(bs, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        var src = b.getAttribute('data-lay-src'), sm = b.getAttribute('data-lay-small'), bg = b.getAttribute('data-lay-big'), zm = root.querySelector('[data-lay-zoom]'), pre = new Image();
        img.classList.add('is-swap');
        pre.onload = pre.onerror = function () {
          img.srcset = sm + ' 640w, ' + src + ' 1280w' + (bg ? ', ' + bg + ' 2560w' : ''); img.src = src; if (zm && bg) zm.href = bg; img.alt = b.getAttribute('data-lay-alt');
          if (nm && b.getAttribute('data-lay-name')) nm.textContent = b.getAttribute('data-lay-name'); img.classList.remove('is-swap');
        };
        pre.src = window.innerWidth < 700 ? sm : src;
      });
    });
  });
})();
