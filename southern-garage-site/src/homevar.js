/* Home page drafts (/preview/ only). Size finder and site search, quiz hand-off, the layout rail, the map's keyboard use
   and its city dots, and the quiz pictures held back until the page is up.
   The search index (/assets/hv-search.json?v=<hash>, address read from the script tag) is built from the same data the
   pages print, and is fetched the first time someone uses a search field.
   Nothing here invents a price: every number shown comes from that file, as written. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var BEH = RM ? 'auto' : 'smooth';
  var ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var X = '<abbr class="x">×</abbr>';
  var xs = function (s) { return esc(s).replace(/×/g, X); };
  var sz = function (w, l, h) { return w + X + l + (h ? X + h : ''); };
  var BTN = 'Get my exact price';

  /* ---------- Quiz hand-off ----------
     Every hand-off states all three answers it sets, so nothing from an earlier tap carries over:
     building_type (Garage, Workshop / Shop, Carport, Barn, RV cover, Commercial Garage), size (empty: the quiz asks it),
     layout (the layout id when one was picked, else empty). The quiz copies these keys as they are. */
  /* What was handed over is shown in one line right above the quiz card ("Pricing: 30×40×12 garage · Change"), because the
     quiz itself only ticks its first steps. "Change" goes back to where the choice was made. */
  var WORD = { 'Garage': 'garage', 'Workshop / Shop': 'shop', 'Carport': 'carport', 'Barn': 'barn', 'Commercial Garage': 'commercial building' };
  var pk = null, back = null;
/*@r10*/
  /* Round 17. A scroll this script starts (a result card brought into view, the quiz after "Price this…") settles once and
     then lets go. It never fights the visitor: any wheel, touch, key or press (on the page, on a card, on the scrollbar) stops
     it and removes its listeners, and starting a new one (or the quiz hand-off) stops the one before. A scroll that ended
     somewhere other than where it was aimed (the visitor moved the page) is never corrected. */
  var USER = ['wheel', 'touchstart', 'touchmove', 'keydown', 'pointerdown', 'mousedown'], guards = [];
  /* Round 20 A1: this script is the one owner of page scrolling in the search sections. The field's lift is a scrollOnce like
     any other (never the browser's own smooth scroll, which a later tap could turn into a jump the other way), and once an
     answer is on its way (rest: when it was asked for) no lift starts; the answer's own move stops a lift still running. On
     page 3 (the answer bar over the row) the field never lifts at all: the answer's one resting move is the only move. */
  var rest = 0;
  function resting() { return rest && performance.now() - rest < 2500; }
  /* when the visitor last scrolled the page themselves (wheel, swipe, scroll keys) */
  var lastIn = -1e9, KEYS = /^(PageUp|PageDown|ArrowUp|ArrowDown|Home|End)$/;
  ['wheel', 'touchmove'].forEach(function (k) { window.addEventListener(k, function () { lastIn = performance.now(); }, { capture: true, passive: true }); });
  window.addEventListener('keydown', function (e) { if (KEYS.test(e.key)) lastIn = performance.now(); }, true);
  function stopAll() { guards.slice().forEach(function (g) { g(); }); }
  function guard(onStop) {
    var off = false;
    function g(ev) { if (off) return;
      /* Round 20: typing in a field is not the visitor moving the page (a key that scrolls, or any key outside a field, is) */
      if (ev && ev.type === 'keydown' && ev.target && ev.target.matches && ev.target.matches('input,textarea,select,[contenteditable]') && !/^(PageUp|PageDown)$/.test(ev.key)) return;
      off = true; USER.forEach(function (e) { window.removeEventListener(e, g, true); }); var i = guards.indexOf(g); if (i > -1) guards.splice(i, 1); if (onStop) onStop(ev); }
    /* Round 18 E1: not passive, so the browser lets this run before it applies a wheel or a swipe (with a passive listener it
       scrolled first and the next frame of ours undid part of it). It never cancels the event: the visitor's input scrolls the
       page in full, from where it is. Only installed while a scroll of ours is pending or running. */
    USER.forEach(function (e) { window.addEventListener(e, g, { capture: true, passive: false }); });
    guards.push(g); return g;
  }
  /* need(): how far the page still has to move (px, + is down). One scroll, then one check once it has ended (or after 1 s),
     then nothing more. */
  function scrollOnce(need, end) {
    stopAll();
    /* Round 18 E1: the page is moved by this script, frame by frame (ease-out, about 450 ms; at once under reduced motion),
       never by the browser's own smooth scroll, which swallowed a visitor's first wheel or touch. The first wheel, touch, key
       or press stops it where it is, for good, and the browser applies the visitor's input from there (passive listeners). */
    var raf = 0, t = 0, last = 0, g = guard(function () { cancelAnimationFrame(raf); clearTimeout(t); if (end) end(); });
    function to(y) { window.scrollTo({ top: y, left: window.scrollX, behavior: 'instant' }); last = window.scrollY; }
    /* the browser scrolls for a wheel or a swipe before the page hears of it: a scroll position this script did not write
       (or a scroll input just before it began) means the visitor is moving the page, so it stops there and writes nothing */
    if (performance.now() - lastIn < 600) { g(); return; }
    /* Round 19: the field's own lift (a short smooth scroll when it takes focus) may still be running when an answer is
       ready (a paste and Enter at once); the card's move waits for it to end, so it is not mistaken for the visitor's */
    /* Round 21 A2: a position this script did not write is the visitor's only when the visitor gave an input that scrolls
       (wheel, swipe, scroll key) just before. Anything else (the browser's own smooth scroll-into-view of a pressed button or
       a focused field, which html{scroll-behavior:smooth} animates and which starts just as an answer is asked for) is not
       the visitor: this move takes over from it (an instant write stops the browser's animation) and lands where it aims. */
    function moved() { return Math.abs(window.scrollY - last) > 2 && performance.now() - lastIn < 600; }
    /* two checks after the move (or after deciding not to move): each lands the page by need() if anything but the visitor
       moved it; then it lets go */
    var n = 0;
    function check() { if (guards.indexOf(g) < 0) return; if (moved()) { g(); return; } var d = need(); to(Math.abs(d) > 1 ? window.scrollY + d : window.scrollY);
      if (++n < 2) t = setTimeout(check, 350); else g(); }
    var d = need(); last = window.scrollY; if (Math.abs(d) <= 1) { to(window.scrollY); t = setTimeout(check, 100); return; }
    var y0 = last = window.scrollY, aim = Math.max(0, Math.min(y0 + d, document.documentElement.scrollHeight - innerHeight));
    if (RM) { to(aim); t = setTimeout(check, 120); return; }
    var t0 = 0, D = 450; to(y0);
    function step(now) { if (guards.indexOf(g) < 0) return; if (moved()) { g(); return; } if (!t0) t0 = now; var k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 3);
      to(Math.round(y0 + (aim - y0) * e)); if (k < 1) raf = requestAnimationFrame(step); else t = setTimeout(check, 80); }
    raf = requestAnimationFrame(step);
  }
/*@r10end*/
  function pickLine(q) {
    if (pk) return pk;
    pk = document.createElement('div');
    pk.className = 'hv-pk'; pk.hidden = true;
    pk.innerHTML = '<span>Pricing</span><b data-hv-pk-t></b><button type="button" data-hv-pk-back>Change</button><span class="sr" aria-live="polite" data-hv-pk-live></span>';
    q.parentNode.insertBefore(pk, q);
    $('[data-hv-pk-back]', pk).addEventListener('click', function () {
      var t = back;
      if (!t || !document.contains(t)) t = $('.hv-find__in');
      if (!t) return;
      var f = t.closest && t.closest('[data-hv-finder]');
      if (f) t = $('.hv-find__in', f);
/*@r10*/      /* Round 21 A2: back to the field by the one scroll owner (the field's box 10px under the header), never the browser's own smooth scroll */
      var bx = t.closest('.hv-find__box') || t; scrollOnce(function () { var z = room(); return bx.getBoundingClientRect().top - (z.top - 2); }); t.focus({ preventScroll: true });
/*@r10else*/      t.scrollIntoView({ behavior: BEH, block: 'center' }); t.focus({ preventScroll: true });
/*@r10end*/
    });
    return pk;
  }
  function label(o, name) {
    if (name) return name;
    var s = o.size ? String(o.size).replace(/x/g, '×') : '';
    var w = WORD[o.building_type] || String(o.building_type || 'building').toLowerCase();
    return s ? s + ' ' + w : 'A ' + w + ', size to be decided';
  }
  function handoff(o, name, from) {
    closeAll();
    var q = $('#sg-quote');
    if (!window.SGQ || !q) { location.href = '/#sg-quote'; return; }
    window.SGQuizStarted = true;   /* the timed popup stays away once someone is on their way into the quiz */
    window.SGQ.preset({ building_type: o.building_type || 'Garage', size: o.size || '', layout: o.layout || '' });
    var line = pickLine(q), txt = label(o, name);
    back = from || null;
    $('[data-hv-pk-t]', line).textContent = txt; line.hidden = false;
    $('[data-hv-pk-live]', line).textContent = 'Pricing ' + txt + '.';
/*@r10*/    /* Round 17: the "Pricing" line lands a few pixels under the header, the quiz card right under it (about where the live
       product card's button puts the quiz); any card fit still pending or running is dropped first */
    stopAll();
    scrollOnce(function () { var hd = $('.hdr'), top = hd ? Math.max(0, hd.getBoundingClientRect().bottom) : 0; return line.getBoundingClientRect().top - top - (innerWidth < 768 ? 4 : 10); });
/*@r10else*/    line.scrollIntoView({ behavior: BEH, block: 'start' });
/*@r10end*/
    /* Focus goes to the quiz heading (no ring: it is not a control), so the next Tab lands on the quiz's first answer */
    var h = $('.qhead h2', q) || q;
    if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1');
    h.focus({ preventScroll: true });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-hv-quote]');
    if (!b) return;
    e.preventDefault();
    var o; try { o = JSON.parse(b.getAttribute('data-hv-quote')); } catch (err) { o = {}; }
    /* where "Change" goes back to: the search field the row came from, or the button itself */
/*@r10*/    /* a button in a result panel came from that panel's search field: "Change" goes back to the field */
    var f = b.closest('[data-hv-finder]'), pn = !f && b.closest('[data-hv-panel]');
    if (pn) f = $('[data-hv-finder="' + pn.getAttribute('data-hv-panel') + '"]');
    var from = f ? $('.hv-find__in', f) : rowFrom(b);
/*@r10else*/    var f = b.closest('[data-hv-finder]'), from = f ? $('.hv-find__in', f) : b;
/*@r10end*/
    handoff(o, b.getAttribute('data-hv-pick'), from);
  });
/*@r10*/
  /* Round 10 pages: the live product card's "Price this building" (data-quote-size) ends like every other hand-off: the
     quiz at the right step with the full size, the "Pricing" line, focus on the quiz heading. Caught before site.js's own
     listener on the button; the hero's controls are left to the live scripts. */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-quote-size]');
    if (!b || b.hasAttribute('data-hv-quote') || b.closest('.hero')) return;
    e.preventDefault(); e.stopPropagation();
    var s = b.getAttribute('data-quote-size');
    handoff({ building_type: 'Garage', size: s }, s.replace(/x/g, '×') + ' garage', rowFrom(b));
  }, true);
  /* Round 18: the answer line's button, and the action of the card a search marked, came from that search field */
  function rowFrom(b) { var an = b.closest('[data-hv-ans]'), rw = b.closest('[data-hv-row]'), k = an ? an.getAttribute('data-hv-ans') : rw && b.closest('.hv-sel') ? rw.getAttribute('data-hv-row') : '';
    return (k && $('#' + k + '-q')) || b; }
  /* Round 13: no number ever shows another value (no count-up). The four proof figures rise into place once, the first time
     the block comes into view, each always showing its own true value; only their opacity and position move. Never at load
     (a block already on screen is left as it is), never under reduced motion, never without the observer. */
  if (!RM && 'IntersectionObserver' in window) $$('.hv-pf[data-hv-r10]').forEach(function (s) {
    var first = true;
    var io = new IntersectionObserver(function (es) {
      var e0 = es[0];
      if (first) { first = false; if (e0.isIntersecting || !e0.boundingClientRect.width) { io.disconnect(); return; } s.classList.add('hv-pf-wait'); return; }
      if (!e0.isIntersecting) return; io.disconnect();
      requestAnimationFrame(function () { s.classList.add('hv-pf-in'); s.classList.remove('hv-pf-wait'); setTimeout(function () { s.classList.remove('hv-pf-in'); }, 1200); });
    }, { threshold: 0.35 });
    io.observe(s);
  });
  /* The price list folded under the rail: a link to it, or into it, opens it first (the browser does this by itself for a
     link into it, not for one to the fold itself). Its button keeps its words; the arrow turns. */
  $$('[data-hv-pl]').forEach(function (d) {
    var sum = $('summary', d);
    function openTo(id) {
      if (!d.open) d.open = true;
      var t = document.getElementById(id) || d;
      requestAnimationFrame(function () { t.scrollIntoView({ behavior: BEH, block: id === d.id ? 'start' : 'center' }); });
    }
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
      var id = a.getAttribute('href').slice(1); if (!id) return;
      var t = document.getElementById(id); if (!t || (t !== d && !d.contains(t)) || t === sum) return;
      e.preventDefault(); history.replaceState(null, '', '#' + id); openTo(id);
    });
    /* Opened by its button: the table shows under it; when the page is near the end of the screen, bring the table's top up */
    d.addEventListener('toggle', function () {
      if (!d.open) return;
      var b = $('.hv-pl__body', d); if (!b) return;
      var r = b.getBoundingClientRect(), bar = $('.obar'), bt = bar ? bar.getBoundingClientRect().top : innerHeight;
      if (r.top > Math.min(innerHeight, bt) - 160) window.scrollBy({ top: r.top - Math.min(innerHeight, bt) + 260, behavior: BEH });
    });
  });
/*@r10end*/
/*@r10*/
  /* Round 22 F5 (Draft 3): the hero's dots are placed by the site's own code on load and on a window resize. Draft 3's styles
     can give the picture's box its final height after that, so when the box changes size without the window doing so, the
     site's placement is asked for again (one resize event) */
  (function () { var sp = $('.hero [data-spots]'); if (!sp || !$('.hv-pf') || !window.ResizeObserver) return; var w0 = -1, h0 = -1, vw = innerWidth, vh = innerHeight;
    new ResizeObserver(function () { var w = sp.clientWidth, h = sp.clientHeight, real = vw !== innerWidth || vh !== innerHeight; vw = innerWidth; vh = innerHeight;
      if (w === w0 && h === h0) return; w0 = w; h0 = h; if (!real) window.dispatchEvent(new Event('resize')); }).observe(sp); })();
/*@r10end*/
  /* ---------- Search index: fetched once, on first use; a failed fetch is tried again next time ---------- */
  var SCR = document.currentScript || $('script[data-hv-index]');
  var IDX_URL = SCR && SCR.getAttribute('data-hv-index');
  var IDX = null, loading = null;
  function load() {
    if (IDX) return Promise.resolve(IDX);
    if (!IDX_URL) return Promise.reject(new Error('no index'));
/*@r10*/    /* Round 14b: the page's first lines may have fetched it already, when the search was used before this script was in */
    if (!loading && window.hvIdx) { loading = window.hvIdx.then(function (d) { IDX = d; return d; }, function () { window.hvIdx = null; loading = null; return load(); }); return loading; }
/*@r10end*/
    if (!loading) loading = fetch(IDX_URL).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) { IDX = d; return d; }, function (e) { loading = null; throw e; });
    return loading;
  }

  /* Sizes, typed any way: 30x40, 30 x 40 x 12, 30 by 40, 30×40, 30' x 40', 40x30, "30x40 garage". The whole query must be the size. */
  var NUM = '(\\d{1,4}(?:\\.\\d+)?)';
  var SIZE_RE = new RegExp('^' + NUM + '\\s*x\\s*' + NUM + '(?:\\s*x\\s*' + NUM + ')?(?:\\s+[a-z][a-z\\s]*)?$');
  var PAIR_RE = new RegExp('^' + NUM + '\\s+' + NUM + '(?:\\s+' + NUM + ')?$');
  function parseSize(q) {
    var n = q.toLowerCase().replace(/[′'’‘"”“″]/g, ' ').replace(/\b(ft|feet|foot)\b\.?/g, ' ').replace(/[×*]/g, 'x').replace(/\bby\b/g, 'x')/*@r10*/.replace(/(\d)\s*by\s*(?=\d)/g, '$1x').replace(/(\d)\s*(?:ft|feet|foot)(?=\s*x|$)/g, '$1')/*@r10end*/.replace(/\s+/g, ' ').trim();
    var m = n.match(SIZE_RE) || n.match(PAIR_RE);
    if (m) { var a = +m[1], b = +m[2]; return { w: Math.min(a, b), l: Math.max(a, b), h: m[3] ? +m[3] : 0 }; }
    m = n.match(/^(\d{1,3})\s*x?$/);
    if (m) return { one: +m[1] };
    return null;
  }
  /* A footprint we could build: whole feet, 8 to 200 wide and 8 to 400 long */
  var sane = function (p) { return p.w >= 8 && p.l <= 400 && p.w <= 200 && p.w % 1 === 0 && p.l % 1 === 0; };
  var norm = function (s) { return String(s).toLowerCase().replace(/[’']/g, '').replace(/&amp;/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim(); };
  var stem = function (t) { return t.length > 3 && /s$/.test(t) && !/ss$/.test(t) ? t.slice(0, -1) : t; };
  var atWord = function (text, tk) { return (' ' + text).indexOf(' ' + tk) > -1; };

  /* ---------- Result rows. Every price shows "+ tax". ---------- */
  function priceRow(list, kind) {
    if (!list.length) return '<span class="hv-o__pr"><span>Priced on your written quote</span></span>';
    return '<span class="hv-o__pr">' + list.map(function (p) { return '<span>' + esc(p[0] || (kind === 'c' ? 'Carport only' : 'Building only')) + ' <b class="n">' + esc(p[1]) + '</b> + tax</span>'; }).join('') + '</span>';
  }
  function qBtn(o, what, pick) {
    return '<button type="button" class="hv-o hv-o--q" role="option" data-hv-quote="' + esc(JSON.stringify(o)) + '"' + (pick ? ' data-hv-pick="' + esc(pick) + '"' : '') + ' aria-label="' + esc(BTN + ': ' + what) + '">' + BTN + ' ' + ARROW + '</button>';
  }
/*@r10*/
  /* Round 16: a size in the suggestion list is its picture (whole), its name and one short label; no prices. Choosing it fills
     the field and shows that size's card in place (the page does not move on). A layout without a picture of its own is not
     offered here (typing its size still shows its card). */
  function szRow(v, name, sub, img, y) { return '<button type="button" class="hv-o hv-o--sz" role="option" data-hv-pickv="' + esc(v) + '"' + (y ? ' data-hv-y="' + esc(y) + '"' : '') + '><span class="hv-o__th"><img src="' + esc(img) + '" alt="" width="72" height="48" loading="lazy" decoding="async"></span><span class="hv-o__tx"><span class="hv-o__t n">' + xs(name) + '</span><span class="hv-o__s">' + xs(sub) + '</span></span></button>'; }
  function stdRow(s) { return szRow(s[0] + 'x' + s[1], s[0] + '×' + s[1] + '×' + s[2], s[3], '/covers/' + s[8] + '-480.webp'); }
  function layRow(y) { if (!y[12]) return ''; var n = String(y[3]).match(/^\d+×\d+×\d+/); n = n ? n[0] : y[0] + '×' + y[1] + '×' + y[2]; return szRow(n.replace(/×/g, 'x'), n, (y[8] === 'c' ? 'Carport · ' : y[8] === 'b' ? '' : '') + y[4], y[12][0], y[11]); }
/*@r10else*/
  /* h: the wall height to quote, when the visitor typed one we build */
  function stdRow(s, big, h) {
    var hh = h || s[2];
    return '<div class="hv-row" role="none"><a class="hv-o' + (big ? ' hv-o--big' : '') + '" role="option" href="/steel-buildings/' + esc(s[7]) + '/"><span class="hv-o__tx"><span class="hv-o__t n">' + sz(s[0], s[1], s[2]) + '</span><span class="hv-o__s">' + esc(s[3]) + ' · ' + xs(s[4]) + '</span>' +
      priceRow([['Building only', s[5]], ['Building + slab', s[6]]]) + '</span></a>' + qBtn({ building_type: 'Garage', size: s[0] + 'x' + s[1] + 'x' + hh }, s[0] + ' by ' + s[1] + ' by ' + hh) + '</div>';
  }
  var KIND = { g: 'layout', s: 'layout', w: 'layout', c: 'carport', b: 'barn' };
  /* w, l: the footprint searched. A layout listed under two sizes ("30×50×12 or 30×60×12") is quoted at the one searched. */
  function layRow(y, w, l) {
    var o = { building_type: y[10].building_type, size: y[10].size, layout: y[11] };
    if (w && !(y[0] === w && y[1] === l)) { var m = y[3].match(new RegExp('(?:^|\\D)' + w + '×' + l + '×(\\d+)')); if (m) o.size = w + 'x' + l + 'x' + m[1]; }
    return '<div class="hv-row" role="none"><a class="hv-o" role="option" href="' + esc(y[7]) + '"><span class="hv-o__tx"><span class="hv-o__t">' + xs(y[3]) + ' · ' + esc(y[4]) + '</span><span class="hv-o__s">' + xs(y[5]) + '</span>' + priceRow(y[6], y[8]) + '</span></a>' + qBtn(o, 'this ' + KIND[y[8]] + ', ' + o.size.replace(/x/g, ' by '), o.size.replace(/x/g, '×') + (y[8] === 'c' ? ' carport' : y[8] === 'b' ? ' barn' : ' · ' + y[4])) + '</div>';
  }
/*@r10end*/
  var GICON = {
    t: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 20V9l9-5 9 5v11"/><path d="M7 20v-8h10v8"/></svg>',
    c: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.4"/></svg>',
    b: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h10l4 4v12H5z"/><path d="M9 12h6M9 16h6"/></svg>',
    k: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>'
  };
  GICON.s = GICON.c;
  function pageRow(g) {
    var ext = /^https?:/.test(g[3]);
    return '<a class="hv-o" role="option" href="' + esc(g[3]) + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + '><span class="hv-o__ic">' + GICON[g[0]] + '</span><span class="hv-o__tx"><span class="hv-o__t">' + xs(g[1]) + '</span><span class="hv-o__s">' + xs(g[2]) + '</span></span></a>';
  }
  /* At most five rows a group; past that, a "See all" row to the page that lists them all */
  function group(label, rows, cls, more) {
/*@r10*/    rows = rows.filter(Boolean);
/*@r10end*/    if (!rows.length) return '';
    var cut = rows.length > 5;
    if (cut) rows = rows.slice(0, 5);
    return '<div class="hv-gr' + (cls ? ' ' + cls : '') + '" role="group" aria-label="' + esc(label) + '"><p class="hv-gr__h" aria-hidden="true">' + esc(label) + '</p>' + rows.join('') + (cut && more ? '<a class="hv-o hv-o--more" role="option" href="' + esc(more) + '">See all ' + esc(label.toLowerCase()) + '</a>' : '') + '</div>';
  }
  function sugGroup(d, label) { return group(label || 'Try one', d.q.slice(0, 5).map(function (s) { return '<button type="button" class="hv-o hv-o--sug" role="option" data-hv-fill="' + esc(s) + '">' + esc(s) + '</button>'; }), 'hv-gr--sug'); }
  /* One footnote for every list with prices, with the same effective date as the size table on the page */
  function foot(d) {
/*@r10*/    return '';
/*@r10end*/    return d.line + ' Every price is plus tax. Standard-size prices effective ' + d.pd + '.';
  }
  /* Layouts by what they are. A carport never sits under garages. */
  var TYPES = [['g', 'Garages', '/metal-garage-layouts/'], ['s', 'Shops and RV bays', '/metal-garage-layouts/#big-door'], ['w', 'Walk-in door buildings', '/metal-garage-layouts/#walk-in'], ['c', 'Carports', '/steel-carports/'], ['b', 'Barns', '/steel-barns/']];
  function byType(ys, first, w, l) {
    var html = '';
    TYPES.forEach(function (T) {
      var rows = ys.filter(function (y) { return y[8] === T[0]; }).map(function (y) { return layRow(y, w, l); });
      if (T[0] === 'g' && first) rows.unshift(first);
      html += group(T[1], rows, '', T[2]);
    });
    return html;
  }

  /* The price list marks the standard size you searched */
  function hit(k) { $$('[data-hv-size]').forEach(function (r) { var on = r.getAttribute('data-hv-size') === k; r.classList.toggle('is-hit', on); if (on) ladOpen(r); }); }
  /* On phones the price list opens with five rows; a searched size further down opens the whole list */
  function ladOpen(r) { var l = r.closest('[data-hv-lad]'); if (!l || l.classList.contains('is-open') || getComputedStyle(r).display !== 'none') return; ladSet(l, true); }
  function ladSet(l, on) { l.classList.toggle('is-open', on); var b = l.parentNode.querySelector('[data-hv-lad-more]'); if (b) { b.setAttribute('aria-expanded', on ? 'true' : 'false'); b.textContent = on ? 'Show fewer sizes' : b.getAttribute('data-hv-all'); } }
  $$('[data-hv-lad-more]').forEach(function (b) {
    var l = b.parentNode.querySelector('[data-hv-lad]'); if (!l) return;
    b.setAttribute('data-hv-all', b.textContent);
    b.addEventListener('click', function () { ladSet(l, !l.classList.contains('is-open')); });
  });

  /* Returns { msg, html, foot } */
  function search(d, raw) {
    var q = raw.trim();
    hit('');
    if (!q) return { msg: '<p>Type a size, like <b>30x40</b>, to see its price. Or a town, or a word like <b>slab</b> or <b>warranty</b>.</p>', html: sugGroup(d), foot: '', empty: true };
    var p = parseSize(q);
    if (p && p.w !== undefined) return sane(p) ? sizeSearch(d, p) : odd(d, q);
    if (p && p.one) {
      var hits = d.s.filter(function (s) { return s[0] === p.one || s[1] === p.one; });
      if (hits.length) return { msg: '<p>Sizes with a <b>' + p.one + '′</b> side. Type both sides, like <b>' + hits[0][0] + 'x' + hits[0][1] + '</b>.</p>', html: group('Standard sizes', hits.map(function (s) { return stdRow(s); }), '', '/sizes-and-prices/'), foot: foot(d) };
      return odd(d, q);
    }
    return wordSearch(d, q);
  }
  function odd(d, q) {
    return { msg: '<p><b>“' + esc(q) + '”</b> is not a building size we list.</p><p>Type the width and length in feet, like <b>30x40</b>, or <b>30x50x14</b> with the wall height.</p>', html: sugGroup(d, 'Try one of these'), foot: '', none: true };
  }
  function sizeSearch(d, p) {
    var w = p.w, l = p.l, h = p.h, tag = sz(w, l, h);
    var heights = {}; d.s.forEach(function (s) { heights[s[2]] = 1; }); d.y.forEach(function (y) { heights[y[2]] = 1; });
    var realH = !h || !!heights[h];
    var std = d.s.filter(function (s) { return s[0] === w && s[1] === l; })[0];
    var key = new RegExp('(?:^|\\D)' + w + '×' + l + '×');
    var lays = d.y.filter(function (y) { return (y[0] === w && y[1] === l) || key.test(y[3]); })
      .sort(function (a, b) { return (b[2] === h) - (a[2] === h); });
    var msg, hNote = '';
    if (h && !realH) hNote = '<p>We don’t list <b>' + h + '′</b> walls, so the prices below are for the wall heights shown.</p>';
    if (std) {
      msg = '<p><b class="n">' + sz(w, l) + '</b> is one of our standard sizes. Here is its typical price.</p>';
      if (h && realH && h !== std[2]) msg += '<p>That price is for <b>' + std[2] + '′ walls</b>. Your written quote will be for the <b>' + h + '′ walls</b> you typed.</p>';
      hit(w + 'x' + l);
      return { msg: msg + hNote, html: byType(lays, stdRow(std, true, realH ? h : 0), w, l), foot: foot(d) };
    }
    if (lays.length) {
      msg = '<p><b class="n">' + sz(w, l) + '</b> is not one of our ' + d.s.length + ' standard sizes, but we have a price for it below.</p>';
      return { msg: msg + hNote, html: byType(lays, null, w, l), foot: foot(d) };
    }
    var near = d.s.slice().sort(function (a, b) { return Math.hypot(a[0] - w, a[1] - l) - Math.hypot(b[0] - w, b[1] - l); }).slice(0, 3);
    var val = w + 'x' + l + (h && realH ? 'x' + h : '');
    var quote = '<button type="button" class="hv-o hv-o--q hv-o--wide" role="option" data-hv-quote="' + esc(JSON.stringify({ building_type: 'Garage', size: val })) + '" data-quote-size="' + esc(val) + '"><span>Get this exact size priced: <span class="hv-nw">' + sz(w, l, realH ? h : 0) + '</span></span>' + ARROW + '</button>';
    msg = '<p><b class="n">' + tag + '</b> is not on our price list, so there is no price for it here.</p><p>We can still price it for you in writing. Or look at the closest sizes we list.</p>' + hNote;
    return { msg: msg, html: group('Your size', [quote]) + group('Closest listed sizes', near.map(function (s) { return stdRow(s); })), foot: foot(d) };
  }
  /* Questions people type, with a short answer written from what the site already says */
  function intent(d, q) {
    var whole = ' ' + norm(q) + ' ', one = norm(q);
    return d.i.filter(function (it) {
      return it[0].some(function (k) { return whole.indexOf(' ' + k + ' ') > -1 || (one.length >= 4 && one.indexOf(' ') < 0 && k.indexOf(one) === 0); });
    })[0];
  }
  function intentBlock(it) {
    return '<div class="hv-ans"><p class="hv-ans__h">' + esc(it[1]) + '</p><p>' + it[2] + '</p>' + (it[3].length ? '<p class="hv-ans__l">' + it[3].map(function (a) { return '<a class="o" href="' + esc(a[1]) + '">' + esc(a[0]) + '</a>'; }).join('') + '</p>' : '') + '</div>';
  }
  var GROUPS = { p: ['With a price', '/sizes-and-prices/'], t: ['Building types', '/'], c: ['Towns', '/service-areas/'], s: ['States', '/service-areas/'], k: ['Pages', '/'], b: ['Guides', '/blog/'] };
  function wordSearch(d, q) {
    var it = intent(d, q);
    if (it) {
      var rs = it[4], rows = '', priced = false;
      if (rs) {
        var ss = d.s.filter(function (s) { return (rs.s || []).indexOf(s[7]) > -1; });
        var ys = d.y.filter(function (y) { return (rs.y || []).indexOf(y[11]) > -1; });
        priced = !!(ss.length || ys.length);
        rows = group('Standard sizes', ss.map(function (s) { return stdRow(s); }), '', '/sizes-and-prices/') + byType(ys);
      }
      return { msg: intentBlock(it), html: rows, foot: priced ? foot(d) : '', answer: true };
    }
    var toks = norm(q).split(' ').filter(function (t) { return t.length >= 2; }).map(stem);
    if (!toks.length) return none(d, q);
    var whole = norm(q);
    var items = [];
    d.s.forEach(function (s) { items.push({ g: 'p', t: s[3] + ' ' + s[0] + 'x' + s[1], k: 'garage building size ' + s[4], row: function () { return stdRow(s); } }); });
    d.y.forEach(function (y) { items.push({ g: 'p', t: (y[8] === 'c' ? 'carport ' : y[8] === 'b' ? 'barn ' : '') + y[4] + ' ' + y[3].replace(/×/g, 'x'), k: y[9] + ' ' + y[5], row: function () { return layRow(y); } }); });
    d.g.forEach(function (g) { items.push({ g: g[0], t: g[1], k: g[2] + ' ' + g[4], row: function () { return pageRow(g); } }); });
    var res = [];
    items.forEach(function (it2) {
      var t = norm(it2.t), k = norm(it2.k), sc = 0;
      for (var i = 0; i < toks.length; i++) {
        var tk = toks[i], long = tk.length >= 4;
        if (t.indexOf(tk) === 0) sc += 40;
        else if (atWord(t, tk)) sc += 25;
        else if (long && t.indexOf(tk) > -1) sc += 15;
        else if (atWord(k, tk)) sc += 6;
        else if (long && k.indexOf(tk) > -1) sc += 3;
        else return;
      }
      if (t.indexOf(whole) === 0) sc += 30;
      res.push({ it: it2, sc: sc - t.length / 100 });
    });
    if (!res.length) return none(d, q);
    res.sort(function (a, b) { return b.sc - a.sc; });
    /* groups in the order of their best match, so "Huntsville" opens on the town */
    var order = [], priced = false, html = '';
    res.forEach(function (r) { if (order.indexOf(r.it.g) < 0) order.push(r.it.g); });
    order.forEach(function (g) {
      var all = res.filter(function (r) { return r.it.g === g; });
      if (g === 'p') priced = true;
      html += group(GROUPS[g][0], all.slice(0, 6).map(function (r) { return r.it.row(); }), '', GROUPS[g][1]);
    });
    return { msg: '', html: html, foot: priced ? foot(d) : '' };
  }
  function none(d, q) {
    return { msg: '<p>Nothing matched <b>“' + esc(q) + '”</b>.</p><p>Try a size like 30x40, a town name, or a word like slab, warranty or carport. Or call <a class="o" href="' + esc(d.telHref) + '">' + esc(d.tel) + '</a> and ask a person.</p>', html: sugGroup(d, 'Try one of these'), foot: '', none: true };
  }

/*@r10*/
  /* Round 15: a price may break after its comma, and only there, when the text is enlarged (200%) */
  function wb(b, v) { b.textContent = ''; String(v).split(',').forEach(function (part, i) { if (i) { b.appendChild(document.createTextNode(',')); b.appendChild(document.createElement('wbr')); } b.appendChild(document.createTextNode(part)); }); }
  /* ---------- Round 10: the price panel beside a search field ----------
     A size typed in the field shows its two prices at once, in the panel (or, on page 3, in the strip over the product rail,
     which also scrolls to that size's card). Words still open the usual results list. Enter on a size hands it to the quiz
     with its wall height; Enter on a building type alone ("carport") hands over the type and the quiz asks the size. */
  var TYPEQ = { carport: 'Carport', carports: 'Carport', barn: 'Barn', barns: 'Barn', garage: 'Garage', garages: 'Garage', shop: 'Workshop / Shop', shops: 'Workshop / Shop', workshop: 'Workshop / Shop', workshops: 'Workshop / Shop' };
  function typeGo(v, from) { var t = TYPEQ[norm(v)]; if (!t) return false; handoff({ building_type: t, size: '', layout: '' }, null, from); return true; }
  var plain = function (s) { return String(s).replace(/x/g, ' by '); };
  /* Round 14. The part of the screen a result may use: under the sticky header, above the fixed bottom bar and the lights and
     sleigh drawn over its top edge (with the 7px the sleigh bobs, so its swing never reaches a result), and above the on-screen keyboard (visualViewport) when one is up. */
  function zone() {
    var h = $('.hdr'), top = h ? Math.max(0, h.getBoundingClientRect().bottom) : 0, bot = innerHeight, vv = window.visualViewport;
    if (vv) bot = Math.min(bot, vv.offsetTop + vv.height);
    var b = $('.obar');
    if (b) { var r = b.getBoundingClientRect(); if (r.height && r.top < bot && r.bottom > 0) { var t = r.top; $$('*', b).forEach(function (x) { var q = x.getBoundingClientRect(); if (q.height && q.top < t && q.bottom > r.top - 90 && getComputedStyle(x).visibility !== 'hidden') t = q.top; }); if (t < r.top && !RM) t -= 8; bot = Math.min(bot, t); } }
    return { top: top, bot: bot };
  }
  /* Round 17. The room an answer card is fitted into, from the window's size alone (never from what is on screen at that
     moment, so one answer always gets the same card, however it was asked for): under the sticky header with 12px to spare,
     and above the bottom bar, the sleigh drawn over it (with the 8px it bobs and tilts) and 8px more, whether the bar happens to be
     showing or not. The bar's and the sleigh's heights are read whenever they are laid out, and kept. */
  var BARH = 68, SLH = 0;
  function room() {
    var h = $('.hdr'), b = $('.obar'), sl = b && $('.obar__sleigh', b);
    /* Round 17: from the bar's and the sleigh's own CSS sizes, the same whether or not the bar is showing yet (it appears on
       scroll), so the card's layout never depends on when it was measured. The sleigh flies 5px over the bar
       (bottom: calc(100% + 5px)) at its picture's shape (365:148). */
    if (b) { var bh = parseFloat(getComputedStyle(b).height); BARH = b.offsetHeight || (bh > 0 ? bh : BARH); }
    if (sl && getComputedStyle(sl).display !== 'none') { var sw = parseFloat(getComputedStyle(sl).width); SLH = (sw > 0 ? Math.ceil(sw * 148 / 365) : 60) + 5 + 8; } else if (sl) SLH = 0;
    /* (2px more at the foot: layout pixels are whole numbers, the screen's are not) */
    return { top: (h ? h.offsetHeight : 0) + 12, bot: innerHeight - (b ? BARH : 0) - SLH - 10 };
  }
  /* The size in the address (?size=30x60), so a reload or the Back button brings the same answer back. The canonical address
     stays the plain one. Clearing the field takes it off. */
  function urlSize(v) { try { var u = new URL(location.href); if (v) u.searchParams.set('size', v); else u.searchParams.delete('size'); if (u.href !== location.href) history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch (e) {} }
  /* Round 14b: run once the drafts' full stylesheet is in (it is added with this script; a page without it runs at once) */
  function whenCss(f) { var l = $('link[rel=stylesheet][href*="/assets/hv-home-"]'), done = false, go = function () { if (!done) { done = true; f(); } };
    if (!l || l.sheet) { go(); return; } l.addEventListener('load', go); l.addEventListener('error', go); setTimeout(go, 4000); }
  function urlGet() { try { return (new URLSearchParams(location.search).get('size') || '').trim().slice(0, 40); } catch (e) { return ''; } }
  /* Round 16. Every answer is one picture-first card, the example's own markup filled with the answer's words, figures and
     picture (no answer shows a price without a large picture of a building):
       - a standard size: its card (when a wall height was typed that is not the one priced, the card says so at its top);
       - a size we only have as a priced layout (or carport, or barn): that layout's own picture, true name and price(s), and,
         where it has one price, the live line on the slab; a priced size with no picture of its own shows the closest size we
         have pictured, with a line under the picture saying so;
       - a size we do not list but could build: the closest standard size's card, headed "Closest standard size", with the live
         "Need a different size?" lines naming what was typed, and "Price my size" for the exact size;
       - anything else is no card at all: the search field says so in one short line (the finder does that). */
  var KW = { g: 'layout', s: 'layout', w: 'layout', c: 'carport', b: 'barn' };
  var KSEE = { g: 'See the layout', s: 'See the layout', w: 'See the layout', c: 'See the carport', b: 'See the layout' };
  function fullOf(y) { var m = String(y[3]).match(/^\d+×\d+×\d+/); return m ? m[0] : y[0] + '×' + y[1] + '×' + y[2]; }
  /* The sizes we could build: both sides inside the span of everything we list, with a fifth to a quarter to spare */
  function span(d) { var w = [], l = []; d.s.concat(d.y).forEach(function (x) { w.push(Math.min(x[0], x[1])); l.push(Math.max(x[0], x[1])); });
    return { w0: Math.floor(Math.min.apply(null, w) * 0.8), w1: Math.ceil(Math.max.apply(null, w) * 1.25), l0: Math.floor(Math.min.apply(null, l) * 0.8), l1: Math.ceil(Math.max.apply(null, l) * 1.25) }; }
  function plausible(d, p) { var r = span(d); return p.w >= r.w0 && p.w <= r.w1 && p.l >= r.l0 && p.l <= r.l1; }
  /* Closest: the width counts three times the length (a 40-wide building looks most like another 40-wide one) */
  function dist(a, w, l) { return Math.abs(Math.min(a[0], a[1]) - w) * 3 + Math.abs(Math.max(a[0], a[1]) - l); }
  function closest(list, w, l) { return list.slice().sort(function (a, b) { return dist(a, w, l) - dist(b, w, l); })[0]; }
  function sameFoot(y, w, l) { return (y[0] === w && y[1] === l) || (y[0] === l && y[1] === w) || new RegExp('(?:^|\\D)' + w + '×' + l + '×').test(y[3]); }
  /* the layouts listed at a footprint, best first: the wall height typed, then one with its own picture, then garages, then priced */
  function laysAt(d, w, l, h) { return d.y.filter(function (y) { return sameFoot(y, w, l); }).sort(function (a, b) { return ((b[2] === h) - (a[2] === h)) || ((!!b[12]) - (!!a[12])) || ((b[8] === 'g') - (a[8] === 'g')) || ((b[6].length > 0) - (a[6].length > 0)); }); }
  function coverPic(s) { return { src: '/covers/' + s[8] + '-640.webp', set: '/covers/' + s[8] + '-480.webp 480w, /covers/' + s[8] + '-640.webp 640w, /covers/' + s[8] + '-960.webp 960w, /covers/' + s[8] + '-1280.webp 1280w, /covers/' + s[8] + '-1920.webp 1920w', sm: '/covers/' + s[8] + '-480.webp', w: 1280, h: 850, alt: s[9] }; }
  function layPic(y) { return { src: y[12][0], set: y[12][0] + ' 640w, ' + y[12][1] + ' 1280w' + (y[12][3] ? ', ' + y[12][3] + ' 2560w' : ''), sm: y[12][0], w: 1280, h: 720, alt: y[12][2], wide: 1 }; }
  function stdSpec(s, extra) {
    var o = { building_type: 'Garage', size: s[0] + 'x' + s[1] + 'x' + s[2] };
    var c = { key: 's' + s[0] + 'x' + s[1], pic: coverPic(s), pill: 'Your size', label: s[3], name: s[0] + '×' + s[1] + '×' + s[2], meta: [Number(s[0] * s[1]).toLocaleString('en-US') + ' sq ft', s[4]],
      prices: [['Building only', s[5]], ['Building + slab', s[6]]], quote: { o: o, name: s[0] + '×' + s[1] + '×' + s[2] + ' garage', txt: 'Price this building' }, more: { href: '/steel-buildings/' + s[7] + '/', txt: 'See the specs', sr: 'of the ' + s[0] + ' by ' + s[1] } };
    for (var k in extra) c[k] = extra[k];
    return c;
  }
  /* What was typed, when the card is for something else: the live tall-wall lines and the live "Need a different size?" lines */
  function typed(w, l, h) { return '<b>' + w + '×' + l + (h ? '×' + h : '') + '</b>'; }
  function answer(d, v, force) {
    var p = parseSize(String(v).trim()); if (!p || p.w === undefined || !sane(p)) return null;
    var w = p.w, l = p.l, hs = {}; d.s.forEach(function (s) { hs[s[2]] = 1; }); d.y.forEach(function (y) { hs[y[2]] = 1; });
    /* Round 21 C1: a wall height typed inside the span of heights the data prices (9 to 16 ft) is quoted as typed; outside it
       (100, 1) it is not understood, and the listed building is what gets priced. Either way the note says which price is shown. */
    var hk = Object.keys(hs).map(Number), real = !p.h || (p.h % 1 === 0 && p.h >= Math.min.apply(null, hk) && p.h <= Math.max.apply(null, hk));
    var wn = function (h0) { if (!p.h || p.h === h0) return ''; return real ? h0 + '-ft price shown. Your quote covers ' + p.h + '-ft walls.' : 'We could not match a ' + p.h + '-ft wall. This is the ' + h0 + '-ft price.'; };
    var wall = function (h0) { var t = wn(h0); return t ? 'You typed ' + typed(w, l, p.h) + '. ' + t : ''; };
    var qh = function (h0) { return p.h && real ? p.h : h0; };
    var s = !force && d.s.filter(function (x) { return x[0] === w && x[1] === l; })[0];
    /* Round 19 A6: a standard footprint typed with another wall height that the index prices as a layout of its own (30x50x14,
       the camper bay): that layout's card, not the standard card with other walls. Only a layout whose one and only size is
       exactly the size typed: a layout sold in two sizes carries one "from" price that belongs to its smaller size, so it is
       never shown under the larger size's name. Carports are left out (a carport is not the building asked for); without
       such an entry the standard card stays, as before. */
    if (s && p.h && p.h !== s[2]) { var tl = laysAt(d, w, l, p.h).filter(function (y) { return y[8] !== 'c' && y[6].length && y[0] === w && y[1] === l && y[2] === p.h && !/ or /.test(String(y[3])); });
      if (tl.length) { s = null; force = tl[0][11]; } }
    /* Round 17: the note sits under the buttons, so the pill says on its own what the prices are for */
    var pill = function (h0) { return p.h && p.h !== h0 ? h0 + '-ft walls priced' : 'Your size'; };
    if (s) { var c = stdSpec(s, { head: wall(s[2]), wn: wn(s[2]), pill: pill(s[2]), you: p.h && p.h !== s[2] ? w + '×' + l + '×' + p.h : '' }); c.quote.o.size = w + 'x' + l + 'x' + qh(s[2]); c.quote.name = w + '×' + l + '×' + qh(s[2]) + ' garage'; c.std = s;
      c.say = plain(w + 'x' + l + 'x' + s[2]) + ', ' + s[3] + ': building only ' + s[5] + ' plus tax; building plus slab ' + s[6] + ' plus tax.' + (c.head ? ' ' + c.head.replace(/<[^>]+>/g, '') : ''); return c; }
    var ys = force ? d.y.filter(function (y) { return y[11] === force; }) : laysAt(d, w, l, p.h);
    if (ys.length) {
      var y = ys[0], full = fullOf(y), nm = String(y[3]), m = nm.match(new RegExp('(?:^|\\D)' + w + '×' + l + '×(\\d+)')), h0 = m ? +m[1] : y[2];
      var o = { building_type: y[10].building_type, size: (m ? w + 'x' + l + 'x' + qh(h0) : y[10].size), layout: y[11] };
      var pics = d.s.map(function (x) { return { a: x, pic: coverPic(x) }; }).concat(d.y.filter(function (x) { return x[12]; }).map(function (x) { return { a: x, pic: layPic(x) }; }));
      var near = y[12] ? null : closest(pics.map(function (x) { var a = x.a.slice(0, 2); a.pic = x.pic; a.h = x.a[2]; return a; }), w, l);
      var c2 = { key: 'y' + y[11], pic: y[12] ? layPic(y) : near.pic, cap: y[12] ? '' : 'Picture shows our ' + Math.min(near[0], near[1]) + '×' + Math.max(near[0], near[1]) + ', the closest size we have pictured.',
        pill: force ? 'Your size' : pill(h0), label: y[4], name: m ? w + '×' + l + '×' + h0 : full, meta: y[8] === 'c' ? [y[5]] : [Number(w * l).toLocaleString('en-US') + ' sq ft', y[5]],
        prices: y[6].map(function (q) { return [q[0] && q[0] !== 'From' ? q[0] : (y[8] === 'c' ? 'Carport only' : 'Building only') + (q[0] === 'From' ? ', from' : ''), q[1]]; }), slab: !!y[6].length && !y[6].some(function (q) { return /\+ slab$/.test(q[0]); }), unpriced: !y[6].length,
        head: force ? '' : wall(h0), wn: force ? '' : wn(h0), quote: { o: o, name: o.size.replace(/x/g, '×') + (y[8] === 'c' ? ' carport' : y[8] === 'b' ? ' barn' : ' · ' + y[4]), txt: 'Price this ' + KW[y[8]] }, more: { href: y[7], txt: KSEE[y[8]], sr: '' } };
      c2.grp = y[13]; c2.kind = y[8]; c2.you = !force && p.h && p.h !== h0 ? w + '×' + l + '×' + p.h : ''; c2.w = w; c2.l = l; c2.h = m ? h0 : y[2]; c2.door = y[5]; c2.dw = y[14]; c2.stand = near;
      if (!force && ys.length > 1) { var other = ys[1]; c2.also = { href: other[7], txt: (other[8] === 'c' ? 'Also at this size: a carport' : 'Also at this size: ' + other[4].charAt(0).toLowerCase() + other[4].slice(1)) }; }
      c2.say = plain(c2.name.replace(/×/g, 'x')) + ', ' + y[4] + ': ' + (y[6].length ? c2.prices.map(function (q) { return q[0].toLowerCase() + ' ' + q[1] + ' plus tax'; }).join('; ') + '.' : 'priced on your written quote.') + (c2.cap ? ' ' + c2.cap : '');
      return c2;
    }
    if (!plausible(d, p)) return { bad: true, w: w, l: l, h: p.h };
    var n = closest(d.s, w, l), tw = w + '×' + l + (p.h && real ? '×' + p.h : '');
    var c3 = stdSpec(n, { key: 'n' + w + 'x' + l, pill: 'Closest standard size',
      head: typed(w, l, p.h) + ' is not one of our ' + d.s.length + ' standard sizes. ' + d.t.askP.replace('built to order. Tell us', 'built to order, so tell us'),
      alt: { o: { building_type: 'Garage', size: w + 'x' + l + (p.h && real ? 'x' + p.h : '') }, name: tw + ' garage', txt: d.t.askB } });
    c3.near = n; c3.say = plain(w + 'x' + l) + ' is not one of our standard sizes. The closest is ' + plain(n[0] + 'x' + n[1] + 'x' + n[2]) + ': building only ' + n[5] + ' plus tax; building plus slab ' + n[6] + ' plus tax.';
    return c3;
  }
  /* Round 16: a size being typed ("30x", "30x5", "40 by 4"): the sizes that start that way, standard sizes first, each with its
     picture. Null when the text is not the start of a size or nothing starts that way. */
  function sizeHint(d, v) {
    var q = String(v).toLowerCase().replace(/[′'’‘"”“″]/g, ' ').replace(/[×*]/g, 'x').replace(/(\d)\s*by\s*/g, '$1x').replace(/\s+/g, '');
    if (!/^\d{1,3}(x\d{0,3}(x\d{0,2})?)?$/.test(q)) return null;
    var pre = q.split('x').slice(0, 2).join('x'), std = {}, items = [];
    d.s.forEach(function (s) { std[s[0] + 'x' + s[1]] = 1; items.push({ k: s[0] + 'x' + s[1], k2: s[1] + 'x' + s[0], a: s[0] * s[1], std: 1, row: stdRow(s) }); });
    d.y.forEach(function (y) { var w = Math.min(y[0], y[1]), l = Math.max(y[0], y[1]); if (!y[12] || std[w + 'x' + l]) return; items.push({ k: y[0] + 'x' + y[1], k2: y[1] + 'x' + y[0], a: w * l, std: 0, row: layRow(y) }); });
    /* the sizes whose first side is what was typed come first ("30x" lists 30x30 before 24x30) */
    items.forEach(function (x) { x.o = x.k.indexOf(pre) === 0 ? 0 : 1; });
    var hits = items.filter(function (x) { return x.k.indexOf(pre) === 0 || x.k2.indexOf(pre) === 0; }).sort(function (a, b) { return (a.o - b.o) || (b.std - a.std) || (a.a - b.a); });
    if (!hits.length) return null;
    return { msg: '', html: group(hits.length === 1 ? 'Size' : 'Sizes', hits.map(function (x) { return x.row; })), foot: '' };
  }
  function mkPanel(id) {
    /* Round 26a: Draft 3's spotlight is an inert template until this script runs (no picture, no first-paint cost, none without JavaScript) */
    $$('template[data-hv-spot-tpl]').forEach(function (t) { t.parentNode.insertBefore(t.content.cloneNode(true), t); t.parentNode.removeChild(t); });
    var el = $('[data-hv-panel="' + id + '"]'); if (!el) return null;
    /* Round 11: every page shows a standard size as its card beside the search, and marks the same card in the product rail */
    var def = el.getAttribute('data-hv-default') || '';
    /* Round 26a S4: the spotlight never marks, glides or adds to the product row (it is the answer on its own) */
    var spot = el.classList.contains('hv-res--spot');
    var tr = spot ? null : $('[data-hv-rail-track]'), other = $('[data-st="other"]', el);
    var orig = $$('[data-hv-quote]', el).map(function (b) { return [b, b.getAttribute('data-hv-quote'), b.getAttribute('data-hv-pick'), b.innerHTML]; });
    var tpl = $('[data-st]:not([data-st="other"])', el), dyn = null;
    /* The one card every answer is drawn in: a copy of the example's markup, filled for each answer */
    function card() {
      if (dyn) return dyn;
      dyn = tpl.cloneNode(true); dyn.setAttribute('data-st', 'dyn'); dyn.hidden = true; dyn.classList.remove('hv-enter'); $('img', dyn).loading = 'eager';
      var act = $('.hv-res__act', dyn), alt = document.createElement('button'); alt.type = 'button'; alt.className = 'hv-res__alt'; alt.hidden = true; act.appendChild(alt);
      var also = document.createElement('a'); also.className = 'hv-res__more hv-res__also'; also.hidden = true; act.appendChild(also);
      el.insertBefore(dyn, other); return dyn;
    }
    /* stand: the small copy of the picture shown for now (it is replaced by the sharp one in place, same shape) */
    function fill(c, stand) {
      var a = card(), img = $('img', a), ph = c.pic;
      a.classList.toggle('hv-res__s--w', !!ph.wide);
      img.removeAttribute('srcset'); img.width = ph.w; img.height = ph.h; img.alt = ph.alt || '';
      if (stand) img.src = stand; else { img.src = ph.src; img.srcset = ph.set; }
      var cap = $('.hv-res__cap', a); cap.textContent = c.cap || ''; cap.hidden = !c.cap;
      /* Round 24b: "12-ft" never splits at its hyphen */
      var hn = $('[data-hv-hnote]', a); hn.innerHTML = (c.head || '').replace(/\b(\d+-ft)\b/g, '<span class="hv-nw">$1</span>'); hn.hidden = !c.head;
      $('.hv-res__you', a).textContent = c.pill; $('.hv-res__lb', a).textContent = c.label;
      $('.hv-res__sz', a).textContent = c.name;
      var me = $('.hv-res__meta', a); me.hidden = !c.meta; if (c.meta) { var ms = $$('span', me); ms[0].textContent = c.meta[0]; ms[1].textContent = c.meta[1] || ''; ms[1].hidden = !c.meta[1]; }
      var dl = $('.hv-res__pr', a); dl.hidden = !c.prices.length; dl.classList.toggle('hv-res__pr--1', c.prices.length === 1); dl.innerHTML = '';
      c.prices.forEach(function (q) { var dv = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = q[0];
        dd.innerHTML = '<span class="hv-res__v"><b class="n"></b> <span class="hv-res__tx">+ tax</span></span>'; wb($('b', dd), q[1]); dv.appendChild(dt); dv.appendChild(dd); dl.appendChild(dv); });
      var sl = $('.hv-res__sl', a); sl.textContent = c.unpriced ? 'Priced on your written quote.' : c.slab ? IDXT.slab : ''; sl.hidden = !(c.unpriced || c.slab);
      /* Round 20 E1: a size we do not list: the orange button prices what was typed ("Price my 33×47", that size handed to the
         quiz); pricing the closest standard building shown on the card is the link beside it */
      /* Round 24b L1: a wall height typed that the card is not priced at: the button names the size handed over ("Price my 30×60×12") */
      var qs = String(c.quote.o.size || '').replace(/x/g, '×'), mine = !c.alt && c.you && qs && qs !== c.name;
      var q1 = c.alt ? { o: c.alt.o, name: c.alt.name, html: '<span>Price my <span class="hv-nw">' + esc(c.alt.name.replace(/ garage$/, '')) + '</span></span>' } : mine ? { o: c.quote.o, name: c.quote.name, html: '<span>Price my <span class="hv-nw">' + esc(qs) + '</span></span>' } : { o: c.quote.o, name: c.quote.name, html: esc(c.quote.txt) },
        q2 = c.alt ? { o: c.quote.o, name: c.quote.name, html: esc(c.quote.txt) } : null;
      var q = $('.hv-res__act > [data-hv-quote]', a); q.setAttribute('data-hv-quote', JSON.stringify(q1.o)); q.setAttribute('data-hv-pick', q1.name); q.innerHTML = q1.html + ' ' + ARROW;
      var al = $('.hv-res__alt', a); al.hidden = !q2; if (q2) { al.setAttribute('data-hv-quote', JSON.stringify(q2.o)); al.setAttribute('data-hv-pick', q2.name); al.innerHTML = q2.html + ' ' + ARROW; } else al.removeAttribute('data-hv-quote');
      var mo = $('.hv-res__more:not(.hv-res__also)', a); mo.href = c.more.href; mo.innerHTML = esc(c.more.txt) + (c.more.sr ? ' <span class="sr">' + esc(c.more.sr) + '</span>' : '') + ARROW;
      var ao = $('.hv-res__also', a); ao.hidden = !c.also; if (c.also) { ao.href = c.also.href; ao.innerHTML = esc(c.also.txt) + ARROW; }
      return a;
    }
    /* ---------- Round 26a: the spotlight (Draft 3). The same answer as the result card above, in its own order: the picture,
       whole and large (a layout's three views under it), the size name, the two prices, three facts, one button, one link. ---------- */
    var VIEWS = {}, vwN = 0; if (spot) try { VIEWS = JSON.parse(el.getAttribute('data-hv-views') || '{}'); } catch (e) {}
    function spX(t) { return esc(String(t).replace(/\s*×\s*/g, '×')).replace(/(\S*)×(\S*)/g, function (m, p, q) { return '<span class="hv-nw">' + p + X + q + '</span>'; }); }
    /* the live product card of a standard size (its facts are printed from the same data) */
    function spCard(k) { var b = $$('[data-hv-rail-track] [data-quote-size]').filter(function (x) { return x.getAttribute('data-quote-size').indexOf(k) === 0; })[0]; return b ? b.closest('.card') : null; }
    /* Round 25a A3's short form of a layout's door lines, for phones (the same rules as the row's layout cards) */
    function shortD(ls) {
      var ru = [], wi = 0, wn = 0, no = false, bad = false, cnt = function (s) { var m = /\((\d+)\)/.exec(s); return m ? +m[1] : /^\s*two\b/i.test(s) ? 2 : 1; };
      ls.forEach(function (t) { var m = /^([^:()]*):\s*(.*)$/.exec(String(t)), lab = m ? m[1] : '', body = m ? m[2] : String(t);
        body.split(/,\s+|\s+\+\s+/).forEach(function (sg, i) { var cx = sg + (i === 0 ? ' ' + lab : ''), r = /\((\d+)\)\s*(?:black\s+)?(\d+′)\s*×\s*(\d+′)/.exec(sg);
          if (/^\s*none\s*$/i.test(sg)) { if (/roll-up/i.test(cx)) no = true; else bad = true; }
          else if (r) ru.push('(' + r[1] + ') ' + r[2] + '×' + r[3]);
          else if (/walk-in/i.test(cx)) wi += cnt(sg);
          else if (/window/i.test(cx)) wn += cnt(sg);
          else if (/door|roll-up|lite\b.*door|opening/i.test(sg)) bad = true; }); });
      if (bad || (!ru.length && !wi && !wn)) return null;
      var tok = ru.map(function (s) { return { t: s, r: 1 }; });
      if (wi) tok.push({ t: wi > 1 ? '(' + wi + ') walk-ins' : 'walk-in' });
      if (wn) tok.push({ t: wn > 1 ? '(' + wn + ') windows' : 'window' });
      var out = [], cur = null;
      if (ru.length === 1 && tok.length === 2 && tok[1].t === 'walk-in') return [spX(tok[0].t) + ' <span class="hv-nw">+ walk-in</span>'];
      tok.forEach(function (k) { if (cur && cur.r === !!k.r && (cur.t + ' + ' + k.t).length <= 28) { cur.t += ' + ' + k.t; cur.h += ' <span class="hv-nw">+ ' + spX(k.t) + '</span>'; }
        else { var t0 = k.r ? k.t : k.t.charAt(0).toUpperCase() + k.t.slice(1); cur = { t: t0, r: !!k.r, h: spX(t0) }; out.push(cur); } });
      if (no) out.push({ h: 'No roll-up doors' });
      return out.map(function (x) { return x.h; });
    }
    function spChip(s) { var st = $('[data-hv-strip="' + id + '"]'); if (!st) return; var all = $$('.hv-sz', st), on = s ? all.filter(function (b) { return b.getAttribute('data-hv-fill') === s[0] + 'x' + s[1] + 'x' + s[2]; })[0] : null;
      all.forEach(function (b) { b.classList.toggle('hv-sz--sel', b === on); b.setAttribute('aria-pressed', b === on ? 'true' : 'false'); b.tabIndex = b === (on || all[0]) ? 0 : -1; }); }
    function spFill(c, a) {
      var s0 = c.std || c.near, k = $('.hv-res__k', a), dl = $('.hv-res__pr', a), act = $('.hv-res__act', a), cap = $('.hv-res__cap', a);
      /* the picture's column: the picture, the line under it and the views (one box, beside the words from 1024px) */
      if (!$('.hv-res__pc', a)) { var pc = document.createElement('div'), ph0 = $('.hv-res__ph', a); pc.className = 'hv-res__pc'; a.insertBefore(pc, ph0); pc.appendChild(ph0); pc.appendChild(cap); }
      if (c.near) $('.hv-res__you', a).textContent = 'Closest size';
      /* the label, then the floor area (the product card's pill), on the line under the size name */
      var sq = document.createElement('span'); sq.className = 'hv-res__sq n'; $('.hv-res__lb', a).appendChild(sq);
      sq.textContent = c.meta && /sq ft$/.test(c.meta[0]) ? c.meta[0] : ''; sq.hidden = !sq.textContent;
      /* a priced size with no picture of its own: the closest size we have pictured, named under the picture */
      var stn = c.cap && c.stand ? Math.min(c.stand[0], c.stand[1]) + '×' + Math.max(c.stand[0], c.stand[1]) + (c.stand.h ? '×' + c.stand.h : '') : '';
      if (stn) cap.innerHTML = '<b class="n">Pictured: ' + xs(stn) + '</b>, the closest size we have pictured.';
      a.classList.toggle('hv-res__s--cap', !!c.cap);
      /* one price in the index (a layout): the slab box says where its price is, as the layout cards do. Never a made-up price. */
      if (c.prices.length === 1) { var dv = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dv.className = 'hv-res__oq';
        dt.textContent = (c.kind === 'c' ? 'Carport' : 'Building') + ' + slab'; dd.innerHTML = '<span class="hv-res__v"><b>On your quote</b></span>'; dv.appendChild(dt); dv.appendChild(dd); dl.appendChild(dv); dl.classList.remove('hv-res__pr--1'); }
      /* the product card's line under its prices; a layout's slab sentence (the result card's) runs on in the same small print */
      var tl = $('.hv-res__tl', a), sl = $('.hv-res__sl', a); if (!tl) { tl = document.createElement('p'); tl.className = 'hv-res__tl'; dl.parentNode.insertBefore(tl, dl.nextSibling); }
      tl.textContent = 'Typical installed price, plus tax' + (c.slab && !sl.hidden ? '. ' + sl.textContent : ''); tl.hidden = !c.prices.length; if (c.prices.length && c.slab) sl.hidden = true;
      /* three facts at most, as the product card prints them */
      /* the facts and the button row share one box (beside the prices on tablets) */
      var fx = $('.hv-res__fx', a); if (!fx) { var sd = document.createElement('div'); sd.className = 'hv-res__side'; act.parentNode.insertBefore(sd, act); fx = document.createElement('ul'); fx.className = 'hv-res__fx'; sd.appendChild(fx); sd.appendChild(act); } fx.innerHTML = '';
      var add = function (h, cls, hide) { var li = document.createElement('li'); if (cls) li.className = cls; if (hide) li.setAttribute('aria-hidden', 'true'); li.innerHTML = '<span>' + h + '</span>'; fx.appendChild(li); };
      if (s0) { var pc = spCard(s0[0] + 'x' + s0[1] + 'x'), ls = pc ? $$('.bcard__in > li', pc).slice(0, 3) : [];
        if (ls.length) ls.forEach(function (li) { var w = $('.hv-wl', li); add(w ? w.innerHTML : li.textContent); }); else add(spX(s0[4])); }
      else { var dw = c.dw && c.dw.length ? c.dw : String(c.door || '').split(/,\s+/).filter(Boolean);
        if (c.kind === 'c') dw.slice(0, 3).forEach(function (t) { add(spX(t)); });
        else { add('<span class="n">' + c.h + '′ walls</span>');
          /* the door and window lines in the short form the row's layout cards use (two facts at most), the full lines for screen readers */
          var sh = dw.length ? shortD(dw) : null;
          if (sh && sh.length <= 2) { sh.forEach(function (h) { add(h, '', true); }); add(dw.map(spX).join('. '), 'sr'); }
          else if (dw.length) add(dw.map(function (t) { return '<span class="hv-fx__l">' + spX(t) + '</span>'; }).join('')); } }
      fx.hidden = !fx.children.length;
      spChip(c.std || null);
      /* a layout's three views (its own three pictures), under the large one */
      var vw = $('.hv-res__vw', a), m = c.pic.wide && /^\/?layouts\/(.+)-1-640\.webp$/.exec(c.pic.src), cm = !c.pic.wide && /^\/?covers\/(s[0-9x]+)-640\.webp$/.exec(c.pic.src), set = m ? VIEWS[m[1]] : cm && VIEWS['c:' + cm[1]], base = (m || cm || [])[1];
      a.classList.toggle('hv-res__s--vw', !!set);
      if (!set) { if (vw) { vw.hidden = true; vw.innerHTML = ''; vw._set = null; } return; }
      if (!vw) { vw = document.createElement('div'); vw.className = 'hv-res__vw'; vw.setAttribute('role', 'group'); vw.setAttribute('aria-label', 'Views of this building'); cap.parentNode.insertBefore(vw, cap.nextSibling); }
      vw.hidden = false; vw.innerHTML = ''; vw._set = { base: base, cov: !m, v: set, i: 0 }; vwN++;
      set.forEach(function (v, i) { var b = document.createElement('button'); b.type = 'button'; b.className = 'hv-vw__b'; b.setAttribute('data-hv-view', i + 1); b.setAttribute('aria-pressed', i ? 'false' : 'true');
        b.setAttribute('aria-label', 'View ' + (i + 1) + ' of 3, ' + String(v[0]).toLowerCase()); if (!m) b.className += ' hv-vw__b--c'; b.innerHTML = '<img src="' + vU(vw._set, i, 640) + '" alt="" width="640" height="' + (m ? 360 : 425) + '" decoding="async">'; vw.appendChild(b); });
      var vt = document.createElement('p'); vt.className = 'hv-vw__t'; vt.setAttribute('aria-hidden', 'true'); vt.innerHTML = '<b class="n">1 / 3</b> <span></span>'; $('span', vt).textContent = set[0][0]; vw.appendChild(vt);
    }
    /* Round 27 (judge 27): from 1024px the picture's column has ONE width per screen, the same for every answer, so the card
       never re-flows from one size to the next. It is as wide as lets the whole section head (eyebrow, heading, field) and the
       whole card share the screen; where that would take it under half the card, the card rests alone under the header instead
       and the picture keeps its full width (58% of the card). Where the words are taller than the picture's column, the facts
       go under the picture, and what is left is taken from the words' own top and bottom space. */
    var wide = window.matchMedia ? matchMedia('(min-width:1024px)') : { matches: true };
    /* Round 29: a phone turned sideways: picture left, words right (see the stylesheet) */
    var lsq = window.matchMedia ? matchMedia('(orientation:landscape) and (max-height:500px) and (min-width:560px) and (max-width:1023px)') : { matches: false };
    function headOf() { var sh = el.closest ? el.closest('section') : null; return sh ? $('.hv-st__hd', sh) : null; }
    /* under 1024px the Close button rests at the top of the words, clear of the picture */
    function xPos(a) { var x = $('.hv-res__x', el), bd = a && $('.hv-res__bd', a); if (!x) return; if (wide.matches || el.hidden || !bd) { x.style.removeProperty('top'); return; } x.style.top = (dTop(bd) - dTop(el) + 10) + 'px'; }
    function spSize(a) {
      if (!a || !spot) return; var bd = $('.hv-res__bd', a), pc = $('.hv-res__pc', a), fx = $('.hv-res__fx', a), sd = $('.hv-res__side', a);
      a.style.removeProperty('--spw'); a.classList.remove('hv-res__s--short', 'hv-res__s--fxl'); bd.style.removeProperty('padding-block');
      if (fx && sd && fx.parentNode !== sd) sd.insertBefore(fx, sd.firstChild);
      a.style.removeProperty('--lsw');
      if (lsq.matches && !el.hidden && pc) {
        /* the picture's column: as wide as lets the whole picture and its views (or caption) stand between the header and the bar */
        var lw = a.clientWidth, lh = $('.hdr'), lv = $('.hv-res__vw', a), lc = $('.hv-res__cap', a), ph0 = $('.hv-res__ph img', a); room();
        var lroom = innerHeight - (lh ? lh.offsetHeight : 0) - ($('.obar') ? BARH : 0) - 34, under = lv && !lv.hidden ? lv.offsetHeight : lc && !lc.hidden && lc.offsetHeight ? lc.offsetHeight : 0;
        var lr = a.classList.contains('hv-res__s--w') ? 16 / 9 : 1280 / 850;
        var lset = function () { under = lv && !lv.hidden ? lv.offsetHeight : lc && !lc.hidden && lc.offsetHeight ? lc.offsetHeight : 0; a.style.setProperty('--lsw', Math.round(Math.max(lw * 0.3, Math.min(lw * 0.5, (lroom - under - 2) * lr))) + 'px'); };
        lset(); lset();
        el.classList.remove('hv-res--stack'); stk(a); xPos(a); return;
      }
      if (!wide.matches || el.hidden || !pc) { el.classList.remove('hv-res--stack'); stk(a); xPos(a); return; }
      var W = a.clientWidth, hd = $('.hdr'), hx = headOf(), EX = 92, R = 16 / 9; room();
      /* the room between the header and the bottom bar; b1: what the card may take with the whole section head above it,
         b2: what it may take alone (EX: the strip of views under a 16:9 picture; 70: a caption or the facts under a 3:2 one) */
      var H0 = innerHeight - (hd ? hd.offsetHeight : 0) - ($('.obar') ? BARH : 0) - 5, b1 = H0 - 32 - (hx ? dTop(el) - dTop(hx) : 0), b2 = H0 - 28;
      /* Round 28 (judge 28): the ticked facts have one place per screen, the same for every answer: under the picture where the
         card is narrower than 1150px (the words' column is too narrow for them there), in the words' column from there up */
      var low = W < 1150 && fx && !fx.hidden, FX = low ? 64 : 0;
      var mx = Math.min(W * 0.58, W - 400), lo = W * 0.5, wf = function (b) { return Math.min((b - EX - FX - 4) * R, (b - (low ? 116 : 70)) * 1280 / 850); }, w1 = wf(b1);
      a.style.setProperty('--spw', Math.round(w1 >= lo ? Math.min(mx, w1) : Math.min(mx, Math.max(lo, wf(b2)))) + 'px');
      if (low) { a.classList.add('hv-res__s--fxl'); pc.appendChild(fx); }
      /* what is left is taken from the words' own top and bottom space, then the picture gets its foot rule */
      var gap = bd.offsetHeight - pc.offsetHeight; if (gap > 1) { var cs = getComputedStyle(bd), pt = parseFloat(cs.paddingTop), pb = parseFloat(cs.paddingBottom), cut = Math.min(gap, pt + pb - 32) / 2; if (cut > 0) bd.style.paddingBlock = (pt - cut) + 'px ' + (pb - cut) + 'px'; }
      if (bd.offsetHeight - pc.offsetHeight > 1) a.classList.add('hv-res__s--short');
      el.classList.remove('hv-res--stack'); stk(a); xPos(a);
    }
    if (spot) { var spT = 0; window.addEventListener('resize', function () { clearTimeout(spT); spT = setTimeout(function () { spSize($('[data-st="dyn"]', el)); }, 120); });
      /* Round 27: a phone or tablet turned on its side with the card on screen: the card is laid out for the new screen and
         placed once more (never when the visitor had scrolled away from it) */
      var spSeen = false, spO = window.matchMedia ? matchMedia('(orientation:portrait)') : null;
      if (window.IntersectionObserver) new IntersectionObserver(function (es) { spSeen = es[es.length - 1].isIntersecting; }).observe(el);
      var spTurn = function () { var was = spSeen; setTimeout(function () { if (!was || el.hidden || el.classList.contains('is-ex')) return; var a = $('[data-st="dyn"]', el); el.classList.remove('hv-res--o2'); order2(a); spSize(a); el._spNew = true; fit(null, true); }, 260); };
      if (spO) { if (spO.addEventListener) spO.addEventListener('change', spTurn); else if (spO.addListener) spO.addListener(spTurn); } }
    /* another view: the same box (16:9), its picture swapped once the sharp one is decoded (its 640 file, already loaded as the
       thumbnail, stands in after 450ms) */
    /* one view's file: a layout's own three pictures, or a standard size's cover and its two more corners */
    function vU(st, i, w) { return st.cov ? '/covers/' + st.base + (i ? '-v' + (i + 1) : '') + '-' + w + '.webp' : '/layouts/' + st.base + '-' + (i + 1) + '-' + w + '.webp'; }
    function spView(a, i, focus) {
      var vw = a && $('.hv-res__vw', a), st = vw && !vw.hidden && vw._set; if (!st) return;
      st.i = i; var bs = $$('.hv-vw__b', vw); bs.forEach(function (b, j) { b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); }); if (focus) bs[i].focus();
      var vt = $('.hv-vw__t', vw); $('b', vt).textContent = (i + 1) + ' / 3'; $('span', vt).textContent = st.v[i][0];
      var img = $('.hv-res__ph img', a), u6 = vU(st, i, 640), big = st.cov ? 1920 : 2560, sset = u6 + ' 640w, ' + vU(st, i, 1280) + ' 1280w' + (st.v[i][2] ? ', ' + vU(st, i, big) + ' ' + big + 'w' : ''), n = ++vwN, done = false;
      var swap = function (ss) { if (n !== vwN) return; img.removeAttribute('srcset'); if (ss) { img.sizes = SIZES; img.srcset = ss; } img.src = u6; img.alt = st.v[i][1]; };
      var im = new Image(); im.sizes = SIZES; im.srcset = sset; im.src = u6;
      var t = setTimeout(function () { if (!done) swap(null); }, 450);
      decoded(im).then(function () { done = true; clearTimeout(t); swap(sset); }, function () { done = true; clearTimeout(t); swap(null); });
    }
    if (spot) {
      el.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.hv-vw__b'); if (b) spView(b.closest('[data-st]'), +b.getAttribute('data-hv-view') - 1); });
      el.addEventListener('keydown', function (e) { var b = e.target.closest && e.target.closest('.hv-vw__b'); if (!b || !/^Arrow(Left|Right)$/.test(e.key)) return; e.preventDefault();
        spView(b.closest('[data-st]'), (+b.getAttribute('data-hv-view') - 1 + (e.key === 'ArrowRight' ? 1 : 2)) % 3, true); });
      /* a sideways swipe on the picture changes the view (the picture lets the page pan only up and down) */
      var sx = null, sy = 0;
      el.addEventListener('touchstart', function (e) { sx = e.touches.length === 1 && e.target.closest && e.target.closest('.hv-res__s--vw .hv-res__ph') ? e.touches[0].clientX : null; if (sx != null) sy = e.touches[0].clientY; }, { passive: true });
      el.addEventListener('touchend', function (e) { if (sx == null) return; var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy, a = e.target.closest('[data-st]'), vw = a && $('.hv-res__vw', a); sx = null;
        if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5 || !vw || !vw._set) return; spView(a, (vw._set.i + (dx < 0 ? 1 : 2)) % 3); }, { passive: true });
    }
    /* Round 26a S5: where the page settles after a commit. Phones: the picture's top just under the header. From 768px: the
       search field and the whole card together, when they fit between the header and the bottom bar (the page moves only as
       far as needed); otherwise the card's top under the header. */
    /* Round 27 (judge 27): where the search field stands BESIDE the heading (two columns), the page rests in one of two places
       only, so the header never cuts the heading through the middle: the whole section head and the whole card on screen, or,
       where they do not fit together, the card's top under the header. */
    function spNeed(a, lift) {
      var z = room(), hd = $('.hdr'), top = hd ? Math.max(0, hd.getBoundingClientRect().bottom) : 0, bot = innerHeight - ($('.obar') ? BARH : 0), g = 16;
      var ph = $('.hv-res__ph', a) || a, r = el.getBoundingClientRect(), ct = r.top - lift, cb = r.bottom - lift + 5;
      var fb = $('[data-hv-finder="' + id + '"] .hv-find__box'), fr = fb && fb.getBoundingClientRect(), ft = fr ? fr.top : ct;
      var hx = headOf(), hr = hx && hx.getBoundingClientRect(), two = !phone.matches && fr && hr && hr.height > 0 && fr.top < hr.bottom - 4;
      /* a second answer swaps in where the first one stands: the page stays put while its picture (with its caption and its
         views), name, prices and button are in view (the visitor chose this place to search from); otherwise it is placed anew */
      var seen = function (x, must, m) { var q = x && !x.hidden && x.getBoundingClientRect(); if (!q || !q.height) return !must; return q.top - lift >= top - 1 && q.bottom - lift <= bot + 1 - (m || 0); };
      if (!el._spNew && seen(ph, 1) && seen($('.hv-res__sz', a), 1) && seen($('.hv-res__pr > div', a), 1) && seen($('.hv-res__act > .btn', a), 1, 10) && seen($('.hv-res__cap', a)) && seen($('.hv-res__vw', a))) return 0;
      if (phone.matches) return ph.getBoundingClientRect().top - lift - (top + 8);
      if (two) {
        if (cb - hr.top <= bot - top - 16) { g = Math.min(g, (bot - top - (cb - hr.top)) / 2); if (hr.top >= top + 8 && cb <= bot - 8) return 0; return hr.top - (top + g); }
        return ct - (z.top - 2);
      }
      if (cb - ft <= bot - top - 8) { g = Math.min(g, (bot - top - (cb - ft)) / 2); if (ft >= top + g && cb <= bot - g) return 0; return cb > bot - g ? cb - (bot - g) : ft - (top + g); }
      return ct - (z.top - 2);
    }
    var IDXT = {};
    function show(k) { $$('[data-st]', el).forEach(function (x) { x.hidden = x.getAttribute('data-st') !== k; }); el.setAttribute('data-hv-state', k || 'empty'); }
    var phone = window.matchMedia ? matchMedia('(max-width:767px)') : { matches: false };
    function cardFor(k) { return k && tr ? $$('[data-quote-size]', tr).map(function (b) { return b.getAttribute('data-quote-size').indexOf(k + 'x') === 0 ? b.closest('.card') : null; }).filter(Boolean)[0] : null; }
    /* The rail's own card for a standard size found takes the orange ring. On big screens the rail also brings it to its
       start; on phones the rail stays where it is (the answer card above is that building, and no card before it is left
       out of reach). While the rail is not drawn yet (content-visibility), it is moved when it is. */
    var railSeen = false, pend = null, zero = false;
    function skipped() { return !!(tr && tr.checkVisibility && !tr.checkVisibility({ contentVisibilityAuto: true })); }
    function railTo(c) { if (!tr || !c) return null; var pad = parseFloat(getComputedStyle(tr).scrollPaddingLeft) || 0; return tr.scrollLeft + c.getBoundingClientRect().left - tr.getBoundingClientRect().left - pad; }
    function unpend() { if ((!pend && !zero) || skipped()) return; if (!pend) { zero = false; tr.scrollTo({ left: 0 }); return; } zero = false; var c = pend; pend = null; requestAnimationFrame(function () { if (c.classList.contains('is-hv')) mark(c, true, railTo(c)); }); }
    if (tr) { document.addEventListener('contentvisibilityautostatechange', function (e) { if ((pend || zero) && !e.skipped && e.target.contains(tr)) unpend(); }, true);
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { if (es[0].isIntersecting) { unpend(); setTimeout(function () { railSeen = true; }, 50); } }, { rootMargin: '200px 0px' }).observe(tr); else railSeen = true; }
    function mark(c, instant, to) {
      if (!tr) return;
      $$('.is-hv', tr).forEach(function (x) { if (x !== c) x.classList.remove('is-hv'); });
      if (c) c.classList.add('is-hv');
      if (phone.matches) return;
      if (c && to === false) { pend = c; return; }
      pend = null; var how = instant || !railSeen ? 'auto' : BEH;
      if (!c) { if (skipped()) zero = true; else if (tr.scrollLeft > 0) tr.scrollTo({ left: 0, behavior: how }); return; }
      zero = false; if (to == null) return;
      requestAnimationFrame(function () { requestAnimationFrame(function () { if (c.classList.contains('is-hv')) tr.scrollTo({ left: to, behavior: how }); }); });
    }
    var cur = '', enterT = 0;
    function unenter() { clearTimeout(enterT); $$('.hv-enter', el).forEach(function (x) { x.classList.remove('hv-enter'); }); }
    function pop(a) { var again = a && a.classList.contains('hv-enter'); unenter(); if (RM || !a) return; if (again) void a.offsetWidth; a.classList.add('hv-enter'); enterT = setTimeout(unenter, 1100); }
    function reset(hard) {
      /* Round 26a S5: the spotlight stays as it is while the visitor types; only a commit (Enter, Go, a chip, a pick, the
         address) or Close changes it, so nothing under it moves in between */
      if (spot && !hard && !(api && api.commit)) { cancel(); return; }
      cancel(); cur = ''; hit(''); mark(null); unenter();
      orig.forEach(function (o) { o[0].setAttribute('data-hv-quote', o[1]); o[0].setAttribute('data-hv-pick', o[2]); o[0].innerHTML = o[3]; });
      el.classList.toggle('is-ex', !!def); show(def || 'empty'); unfit(); stk($('[data-st]:not([hidden])', el));
      if (spot) { el.hidden = true; el.classList.remove('hv-spot-in'); spChip(null); }
    }
    /* Two prices side by side only while each fits its box; with large text (200%) they go one under the other */
    function over(a) { return $$('.hv-res__pr b', a).some(function (b) { var d = b.closest('.hv-res__pr > div'), r = b.getBoundingClientRect(), q = d && d.getBoundingClientRect(); return q && r.width && (r.right > q.right + 0.5 || r.left < q.left - 0.5); }); }
    function stk(a) { if (!el.classList.contains('hv-res--stack') && a && over(a)) el.classList.add('hv-res--stack'); }
    /* A card taller than the room between the header and the bottom bar is tightened one step at a time; the picture never gives */
    var STEPS = ['hv-res--t1', 'hv-res--t2', 'hv-res--t3'];
    function unfit() { el.classList.remove('hv-res--t1', 'hv-res--t2', 'hv-res--t3', 'hv-res--t4', 'hv-res--stack', 'hv-res--o2'); el.style.removeProperty('--hv-phw'); }
    /* Round 25b B3: on a phone, when the picture's top to the orange button's foot is more than the room between the header and
       the bottom bar, the notice and the building's facts go under the buttons (hv-res--o2) */
    /* Round 28 (judge 28): one order on phones for every answer and every phone: picture, tag and name, prices, button, then
       the smaller lines (it used to change with how tall the answer was) */
    function order2(a) { if (!a) return;
      if (spot) { if (!phone.matches) { el.classList.remove('hv-res--o2'); return; } if (!el.classList.contains('hv-res--o2')) { el.classList.add('hv-res--o2'); stk(a); } return; }
      if (!phone.matches) return; var ph = $('.hv-res__ph', a), q = $('.hv-res__act > .btn', a); if (!ph || !q) return;
      var z = room(), need = function () { return dTop(q) + q.offsetHeight - dTop(ph); }, r = innerHeight - BARH - 8 - (z.top - 2);
      if (need() > r) { el.classList.add('hv-res--o2'); stk(a); } }
    /* Round 17: what must be in view once the card has settled: from its label line (pill, size) down to the end of its
       button row (the button and its links). The head note sits under that row. On the shortest screens, where that is more
       than the room, the key part ends at the button itself (its links follow under it). */
    /* Measured in layout pixels (offsetTop), so an entrance animation still moving the card's parts never changes the answer:
       the same card gets the same layout however it was reached (round 17) */
    function dTop(x) { var y = 0; while (x) { y += x.offsetTop; x = x.offsetParent; } return y; }
    function keyOf(a, r) { var k = $('.hv-res__k', a) || a, b = $('.hv-res__act', a) || a, q = $('.hv-res__act > .btn', a), o = a.getBoundingClientRect().top - dTop(a),
      t = dTop(k) + o, bot = dTop(b) + b.offsetHeight + o;
      if (r != null && bot - t > r && q) bot = dTop(q) + q.offsetHeight + o; return { top: t, bot: bot }; }
    /* 0: not even the key part fits; 1: the key part fits; 2: the whole card down to its buttons fits */
    function fits(a, r) { var t = a.getBoundingClientRect().top, k = keyOf(a, r); return keyOf(a).bot - t <= r ? 2 : k.bot - k.top <= r ? 1 : 0; }
    /* at least 48px of the picture fits on screen above the key part */
    function pic(a, r) { var ph = $('.hv-res__ph', a); if (!ph) return true; var k = keyOf(a, r); return k.bot - Math.min(k.top, a.getBoundingClientRect().top - dTop(a) + dTop(ph) + ph.offsetHeight - 48) <= r; }
    function size(a) {
      unfit(); if (!a) return;
      var z = room(), r = z.bot - z.top;
      stk(a); if (fits(a, r) === 2) return;
      /* the whole card does not fit: the compact spacing, then (if still needed) one step more at a time; where even the
         tightest card is too tall, the compact one is kept and the page brings its prices and button into view instead */
      for (var i = 0; i < STEPS.length; i++) { el.classList.add(STEPS[i]); if (i === 1) { el.classList.remove('hv-res--stack'); stk(a); } if (fits(a, r) === 2) return; }
      el.classList.remove('hv-res--t2', 'hv-res--t3'); el.classList.remove('hv-res--stack'); stk(a);
      /* and where the key part would leave none of the picture on screen (small phones), the tighter steps too */
      if (fits(a, r) < 1 || !pic(a, r)) { el.classList.add('hv-res--t2'); if (fits(a, r) < 1 || !pic(a, r)) el.classList.add('hv-res--t3'); }
    }
    function stkNow() { if (!el.classList.contains('is-ex')) return; el.classList.remove('hv-res--stack'); stk($('[data-st]:not([hidden])', el)); }
    whenCss(stkNow); var stT = 0; window.addEventListener('resize', function () { clearTimeout(stT); stT = setTimeout(stkNow, 150); });
    function still() { if (el.classList.contains('hv-nohov')) return; el.classList.add('hv-nohov');
      window.addEventListener('pointermove', function m() { el.classList.remove('hv-nohov'); window.removeEventListener('pointermove', m); }, { passive: true }); }
    /* Once the answer has settled (a moment after the last key; at once after Enter, the button, a chip or a suggestion), the
       page brings the card's top to 12px under the header, measured where the card rests. Never while the on-screen keyboard
       is up (the page follows when it closes); instantly under reduced motion. The quiz is never touched. */
    /* Round 17: once per answer shown, and it lets go after one settle (scrollOnce): the visitor's own scroll, a press on the
       card, or the quiz hand-off stops it for good, waiting or running. */
    var fitT = 0, fitWait = null;
    function fit(field, fast) {
      clearTimeout(fitT); fitWait = null; stopAll();
      var g = guard(function () { clearTimeout(fitT); fitWait = null; });
      fitT = setTimeout(function () {
        g();
        var a = $('[data-st]:not([hidden])', el); if (!a || el.classList.contains('is-ex') || !a.getBoundingClientRect().height) return;
        /* a reveal still sliding in would move the card after it is placed: finish it now */
        for (var x = el; x; x = x.parentElement) if (x.classList.contains('rv') && x.style.transition !== 'none') { x.style.transition = 'none'; x.classList.add('in'); }
        var vv = window.visualViewport; if (vv && vv.height < innerHeight * 0.75) { fitWait = field; guard(function () { fitWait = null; }); return; }
        /* measured where the card rests (an entrance still lifting it is left out) */
        /* the card's top 12px under the header; when the card is taller than the room, its prices and button row end at the
           room's foot instead (the top of the picture then sits under the header) */
        /* Round 19 D1: the card's top (its picture's top) always rests 12px under the header; where the whole card does not fit,
           its prices and button run on below (they were brought up before, and the picture went above the screen) */
        rest = performance.now();
        var need = function () { var lift = 0; try { lift = new DOMMatrixReadOnly(getComputedStyle(el).transform).m42 || 0; } catch (e) {}
          if (spot) return spNeed(a, lift);
          var ph = $('.hv-res__ph', a) || a, z = room(), zz = zone();
          /* Round 21 A2: when the picture, the size name, the first price and the orange button are all in view between the
             header and the bottom bar already, the page stays where it is; otherwise one move, the card's top 10px under the header */
          var key = [ph, $('.hv-res__sz', a), $('.hv-res__pr > div', a), $('.hv-res__act > .btn', a)].filter(Boolean);
          if (key.every(function (x) { var r = x.getBoundingClientRect(); return r.height > 0 && r.top - lift >= zz.top - 1 && r.bottom - lift <= zz.bot + 1; })) return 0;
          return ph.getBoundingClientRect().top - lift - (z.top - 2); };
        if (Math.abs(need()) > 1) still();
        scrollOnce(need);
      }, fast ? 40 : 700);
    }
    if (window.visualViewport) visualViewport.addEventListener('resize', function () { if (fitWait && visualViewport.height >= innerHeight * 0.75) fit(fitWait, true); });
    /* Round 17: an answer's card is swapped in only once its picture is ready to paint, so the picture box is never empty:
       until then the card already showing stays as it is (the search shows it is busy). If the sharp picture takes longer than
       800ms, the small copy of the same picture (the one the suggestion list and the rail use) stands in, and the sharp one
       replaces it in place once decoded. */
    var SIZES = ($('img', tpl) && $('img', tpl).getAttribute('sizes')) || '100vw', picN = 0, api = null;
    function busy(on) { el.classList.toggle('hv-busy', on); if (on) el.setAttribute('aria-busy', 'true'); else el.removeAttribute('aria-busy'); if (api && api.onBusy) api.onBusy(on); }
    function cancel() { picN++; busy(false); }
    function decoded(im) { return im.decode ? im.decode() : new Promise(function (ok, no) { if (im.complete && im.naturalWidth) ok(); else { im.onload = ok; im.onerror = no; } }); }
    function picReady(ph, show2, sharp) {
      var n = ++picN, out = false, used = false, late = false, smOk = false, bigDone = false;
      var big = new Image(); big.sizes = SIZES; big.srcset = ph.set; big.src = ph.src;
      var sm = ph.sm && ph.sm !== ph.src ? new Image() : null;
      var go = function (stand) { if (out || n !== picN) return; out = true; used = !!stand; clearTimeout(tLate); clearTimeout(tBusy); clearTimeout(tEnd); busy(false); show2(stand); };
      var tBusy = setTimeout(function () { if (!out && n === picN) busy(true); }, 150);
      var tLate = setTimeout(function () { late = true; if (smOk && !bigDone) go(ph.sm); }, 800);
      var tEnd = setTimeout(function () { go(null); }, 12000);
      decoded(big).then(function () { bigDone = true; if (!out) go(null); else if (used && n === picN) sharp(); }, function () { bigDone = true; go(smOk ? ph.sm : null); });
      if (sm) { sm.src = ph.sm; decoded(sm).then(function () { smOk = true; if (late) go(ph.sm); }, function () {}); }
    }
    function run(d, v, force, done) {
      IDXT = d.t || {};
      var c = answer(d, v, force);
      if (!c) { cancel(); return null; }
      if (c.bad) { cancel(); return c; }
      /* Round 26a: typing alone never opens or changes the spotlight (the finder keeps its list of sizes meanwhile) */
      if (spot && !api.commit) { cancel(); return { wait: true, same: !el.hidden && cur === c.key }; }
      picReady(c.pic, function (stand) {
        var was = cur; el.classList.remove('is-ex'); unfit(); cur = c.key;
        var opening = spot && el.hidden; if (spot) { el.hidden = false; el._spNew = opening; }
        var a = fill(c, stand); show('dyn'); if (spot) { spFill(c, a); stk(a); } else size(a); order2(a); spSize(a); if (cur !== was && !spot) pop(a);
        if (opening && !RM) { el.classList.remove('hv-spot-in'); void el.offsetWidth; el.classList.add('hv-spot-in'); }
        var s = c.std; hit(s ? s[0] + 'x' + s[1] : '');
        var rc = s ? cardFor(s[0] + 'x' + s[1]) : null;
        mark(rc, false, rc && skipped() ? false : railTo(rc));
        var p = parseSize(v.trim()); urlSize(p && p.w ? p.w + 'x' + p.l + (p.h ? 'x' + p.h : '') : '');
        if (done) done(c);
      }, function () { var img = $('img', card()); if (cur === c.key) { img.srcset = c.pic.set; img.src = c.pic.src; } });
      return c;
    }
    /* While the suggestion list is open over the card, the card steps back */
    function under(pop) { var a = $('[data-st]:not([hidden])', el), on = false; if (pop && !pop.hidden && a) { var p = pop.getBoundingClientRect(), r = el.getBoundingClientRect(); on = p.bottom > r.top && p.top < r.bottom && p.right > r.left && p.left < r.right; } el.classList.toggle('hv-res--under', on); }
    /* Round 21 C3: the answer's own price button (ArrowDown from the field goes to it) */
    function act() { if (el.classList.contains('is-ex')) return null; var a = $('[data-st="dyn"]:not([hidden])', el); return a ? $('.hv-res__act > [data-hv-quote]', a) : null; }
    api = { run: run, reset: reset, cancel: cancel, fit: fit, el: el, under: under, onBusy: null, act: act };
    if (spot) { api.spot = true; api.live = $('[data-hv-spsay]', el.parentNode); api.onClose = null;
      $('[data-hv-close]', el).addEventListener('click', function () { if (api.onClose) api.onClose(); }); }
    reset(true);
    return api;
  }
  /* ---------- Round 18, page 3: the row is the answer ----------
     No separate result card. A size typed glides the rail of the live product cards sideways (the rail's own scrollTo, never
     the page) to that building's own card, which takes the orange ring and a "Your size" tab on its top edge; one line under the
     field says the size and the card's own prices, word for word as the card prints them. A priced size with no card in the
     rail gets one for as long as it is searched, made from a rail card's own markup and placed in size order; a size we do not
     list marks the closest standard card; anything else clears the mark and the rail goes back to its start. A card is marked
     at once on the commit (round 23: its picture paints in its sized box when it arrives), and the page moves
     at most once, only when the card's size and first price (big screens: the whole card) are not in view. */
  function mkRow(id) {
    var slot = $('[data-hv-ans="' + id + '"]'), tr = $('[data-hv-row="' + id + '"]');
    if (!slot || !tr) return null;
    var line = $('[data-hv-say]', slot), inp = $('#' + id + '-q'), root = $('[data-hv-finder="' + id + '"]');
    /* Round 19 A1: the answer bar. Its text box holds the answer (aria-live), the note for a search with no size, and the resting
       line; its button prices exactly the size searched (hidden at rest, its place kept) */
    var txt = $('.hv-ab__txt', slot) || slot, gob = $('[data-hv-abgo]', slot);
    var note = root && $('[data-hv-note]', root); if (note) txt.appendChild(note);
    /* Round 21 C1: the line under the answer that says which wall height the price is for, when another was typed */
    var wnEl = document.createElement('p'); wnEl.className = 'hv-ab__wn'; wnEl.hidden = true; wnEl.setAttribute('aria-live', 'polite'); txt.insertBefore(wnEl, note && note.parentNode === txt ? note : null);
    var api = { row: true, note: note, el: slot, onBusy: null, quiet: false, under: function () {} };
    var sel = null, tmp = null, picN = 0, pend = null, alt = null, IDXT = {};
    var tab = document.createElement('span'); tab.className = 'hv-sel__tab'; tab.setAttribute('aria-hidden', 'true');
    /* Round 25a A6: an unlisted size's answer holds the one lead that fits the screen (swapped in place if the screen changes) */
    var narrow = window.matchMedia ? matchMedia('(max-width:767px)') : { matches: false }, nearLd = null;
    if (narrow.addEventListener) narrow.addEventListener('change', function () { var ld = nearLd && $('.hv-say__l, .hv-say__s', line); if (ld) ld.outerHTML = narrow.matches ? nearLd.s : nearLd.l; });
    function cards() { return $$(':scope > .card', tr); }
    function sizeOf(c) { var b = $('[data-quote-size]', c); return b ? b.getAttribute('data-quote-size') : ''; }
    function cardFor(k) { return cards().filter(function (c) { return !c.hasAttribute('data-hv-tmp') && sizeOf(c).indexOf(k + 'x') === 0; })[0] || null; }
    function area(c) { var m = (sizeOf(c) || c.getAttribute('data-hv-wl') || '').split('x'); return (+m[0] || 0) * (+m[1] || 0); }
    /* the rail's start edge (its snap position) and how far it can go */
    function skipped() { return !!(tr.checkVisibility && !tr.checkVisibility({ contentVisibilityAuto: true })); }
    function target(c) { var pad = parseFloat(getComputedStyle(tr).scrollPaddingLeft) || 0, x = tr.scrollLeft + c.getBoundingClientRect().left - tr.getBoundingClientRect().left - pad; return Math.round(Math.max(0, Math.min(x, tr.scrollWidth - tr.clientWidth))); }
    /* one glide per target: asking again for the place it is already gliding to does not restart it */
    var aimX = null, aimT = 0;
    function glide(c, instant) {
      if (skipped()) { pend = { c: c }; return; }
      pend = null; var x = c ? target(c) : 0;
      if (Math.abs(tr.scrollLeft - x) < 1) { aimX = null; return; }
      if (!instant && aimX === x && Date.now() - aimT < 900) return;
      aimX = x; aimT = Date.now();
      tr.scrollTo({ left: x, behavior: instant || RM ? 'auto' : 'smooth' });
    }
    /* a glide that something stopped part-way is over: the next ask for the same place starts it again */
    tr.addEventListener('scrollend', function () { aimX = null; });
    document.addEventListener('contentvisibilityautostatechange', function (e) { if (pend && !e.skipped && e.target.contains(tr)) requestAnimationFrame(function () { if (pend) { var p = pend; pend = null; glide(p.c, true); } }); }, true);
    /* the tab rides on the marked card's top edge, in the rail's own top padding (never over the picture) */
    function posTab() { if (sel && tab.parentNode) tab.style.left = (sel.offsetLeft + (sel.offsetWidth < 240 ? 8 : 18)) + 'px'; evenTmp(); }
    window.addEventListener('resize', posTab); if (window.ResizeObserver) new ResizeObserver(posTab).observe(tr);
    var strip = $('[data-hv-strip="' + id + '"]'), onChip = null;
    function chipFor(c) { var lk = c && $('.card__ph', c); return strip && lk && $('[data-hv-href="' + lk.getAttribute('href') + '"]', strip) || null; }
    function selChip(c) { var ch = chipFor(c); if (onChip && onChip !== ch) { onChip.classList.remove('hv-sz--sel'); onChip.setAttribute('aria-pressed', 'false'); } onChip = ch; if (ch) { ch.classList.add('hv-sz--sel'); ch.setAttribute('aria-pressed', 'true'); }
      /* Round 23 C4: the chips' one Tab stop is the selected chip, or the first chip when none is selected */
      if (strip) { var all = $$('.hv-sz', strip), on = ch || all[0]; all.forEach(function (x) { x.tabIndex = x === on ? 0 : -1; }); } }
    if (strip) $$('.hv-sz', strip).forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
    function unmark() { if (sel) { sel.classList.remove('hv-sel'); sel.removeAttribute('aria-current'); } sel = null; if (tab.parentNode) tab.remove(); }
    /* the tab's words, and a shorter form for the narrow phone card ("Closest size") */
    function mark(c, words, short) { unmark(); sel = c; c.classList.add('hv-sel'); c.setAttribute('aria-current', 'true'); tab.innerHTML = '<span class="hv-tab__l">' + esc(words) + '</span><span class="hv-tab__s">' + esc(short || words) + '</span>'; c.parentNode.insertBefore(tab, c.nextSibling); posTab(); }
    function dropTmp() { if (tmp) { if (tmp === sel) unmark(); tmp.remove(); tmp = null; } }
    /* A card for a priced size that has no card of its own: a rail card's markup, its words, figures, picture and links
       replaced by the answer's (every one from the search index, as the answer card used them) */
    /* Round 25a A3: a layout's door lines in the standard cards' short form. Each part of each line is a roll-up door group
       ("(3) 12′ × 12′"), walk-in door(s), window(s), "none" for roll-up doors, or words that only describe (a wall, "9-lite",
       a width); anything else and the full lines are kept. Roll-up groups stay as listed; walk-ins and windows are summed. */
    function shortDoors(ls) {
      var ru = [], wi = 0, wn = 0, no = false, bad = false, cnt = function (s) { var m = /\((\d+)\)/.exec(s); return m ? +m[1] : /^\s*two\b/i.test(s) ? 2 : 1; };
      ls.forEach(function (t) { var m = /^([^:()]*):\s*(.*)$/.exec(String(t)), lab = m ? m[1] : '', body = m ? m[2] : String(t);
        body.split(/,\s+|\s+\+\s+/).forEach(function (sg, i) { var cx = sg + (i === 0 ? ' ' + lab : ''), r = /\((\d+)\)\s*(?:black\s+)?(\d+′)\s*×\s*(\d+′)/.exec(sg);
          if (/^\s*none\s*$/i.test(sg)) { if (/roll-up/i.test(cx)) no = true; else bad = true; }
          else if (r) ru.push('(' + r[1] + ') ' + r[2] + '×' + r[3]);
          else if (/walk-in/i.test(cx)) wi += cnt(sg);
          else if (/window/i.test(cx)) wn += cnt(sg);
          else if (/door|roll-up|lite\b.*door|opening/i.test(sg)) bad = true; }); });
      if (bad || (!ru.length && !wi && !wn)) return null;
      var tok = ru.map(function (s) { return { t: s, r: 1 }; });
      if (wi) tok.push({ t: wi > 1 ? '(' + wi + ') walk-ins' : 'walk-in' });
      if (wn) tok.push({ t: wn > 1 ? '(' + wn + ') windows' : 'window' });
      var fm = function (s) { return esc(s).replace(/(\S*)×(\S*)/g, function (m0, a, b) { return a + X + b; }); }, out = [], cur = null;
      /* one roll-up group and one walk-in read as the standard cards do: "(2) 10′×10′ + walk-in" */
      if (ru.length === 1 && tok.length === 2 && tok[1].t === 'walk-in') return ['<span class="hv-nw">' + fm(tok[0].t) + '</span> <span class="hv-wi">+ <span class="hv-nw">walk-in</span></span>'];
      tok.forEach(function (k) { if (cur && cur.r === !!k.r && (cur.t + ' + ' + k.t).length <= 21) { cur.t += ' + ' + k.t; cur.h += ' <span class="hv-wi">+ <span class="hv-nw">' + fm(k.t) + '</span></span>'; }
        else { var t0 = k.r ? k.t : k.t.charAt(0).toUpperCase() + k.t.slice(1); cur = { t: t0, r: !!k.r, h: '<span class="hv-nw">' + fm(t0) + '</span>' }; out.push(cur); } });
      if (no) out.push({ h: 'No roll-up doors' });
      return out.map(function (x) { return x.h; });
    }
    function build(c) {
      var base = cards().filter(function (x) { return !x.hasAttribute('data-hv-tmp'); })[0], a = base.cloneNode(true), ph = c.pic;
      a.classList.add('hv-tmp', 'in'); a.removeAttribute('aria-current'); a.classList.remove('hv-sel'); a.setAttribute('data-hv-tmp', c.key); a.setAttribute('data-hv-wl', c.w + 'x' + c.l);
      var lk = $('.card__ph', a); lk.href = c.more.href; lk.setAttribute('aria-label', c.name + ' ' + c.label + ': ' + c.more.txt.toLowerCase());
      var img = $('img', a); img.removeAttribute('srcset'); img.loading = 'eager'; img.width = ph.w; img.height = ph.h; img.alt = ph.alt || ''; img.srcset = ph.set; img.src = ph.src;
      /* Round 22 F3: a card whose picture is the closest size we have pictured says so in the picture's caption band (the band
         the layouts' wide pictures use), not in the card body; a standard picture sits whole in a layout picture's box (16:9) */
      var stn = c.cap && c.stand ? Math.min(c.stand[0], c.stand[1]) + '×' + Math.max(c.stand[0], c.stand[1]) + (c.stand.h ? '×' + c.stand.h : '') : '';
      a.classList.toggle('hv-tmp--w', !!ph.wide || !!stn); a.classList.toggle('hv-tmp--c', false);
      /* Round 20: the room a wide picture leaves over the size name is a labelled strip (words from 768px), not a blank band */
      var kk = $('.hv-tmp__kk', a); if (kk) kk.parentNode.removeChild(kk);
      if (ph.wide || stn) { kk = document.createElement('p'); kk.className = 'hv-tmp__kk'; kk.innerHTML = stn ? '<span class="hv-kk__l">Pictured: ' + stn + '</span><span class="hv-kk__s">Pictured: ' + stn + '</span>' : '<span class="hv-kk__l">One of our layouts</span><span class="hv-kk__s">Our layout</span>'; if (stn) kk.setAttribute('aria-hidden', 'true'); var lk0 = $('.card__ph', a); lk0.parentNode.insertBefore(kk, lk0.nextSibling); }
      /* Round 20 C1: a wide picture keeps its own shape (never cropped, no bands): its box takes the picture's proportions and
         the height left over is white card space under it (CSS), so the size name sits where the neighbours' do */
      var fg = $('.ph', a); if (fg) fg.style.setProperty('--ar', ph.w + '/' + ph.h); /* Round 23 C3: every picture spans the card at its own shape */
      var tg = $('.card__tag', a); if (tg) tg.textContent = c.grp || c.label;
      var bd = $('.card__bd', a), cap = document.createElement('p'); cap.className = 'hv-tmp__cap';
      /* Round 20 C2: the picture note follows the price note at every width, so the size name sits where its neighbours' do */
      if (stn) { cap.textContent = 'Picture shows our ' + stn + ', the closest size we have pictured.'; var tx0 = $('.cprice__tax', bd); if (tx0) tx0.parentNode.insertBefore(cap, tx0.nextSibling); else bd.insertBefore(cap, bd.firstChild); }
      $('.card__lock', a).innerHTML = xs(c.name) + '<span class="sr"> ' + esc(c.label) + '</span>';
      var dl = $('.cprice', a); dl.innerHTML = ''; dl.hidden = !c.prices.length; dl.classList.remove('hv-tmp__one');
      c.prices.forEach(function (q) { var dv = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = q[0]; dd.className = 'n'; dd.textContent = q[1]; dv.appendChild(dt); dv.appendChild(dd); dl.appendChild(dv); });
      /* Round 20: a layout the index prices one way (the building) keeps the neighbours' two cells: the second says where its
         slab price is, in the index's own words ("a separate line on your written quote"). Never a made-up price. */
      if (c.prices.length === 1) { var d2 = document.createElement('div'); d2.className = 'hv-tmp__q'; d2.innerHTML = '<dt>' + (c.kind === 'c' ? 'Carport' : 'Building') + ' + slab</dt><dd class="hv-tmp__qv"><span>On your quote</span></dd>'; dl.appendChild(d2); }
      var tx = $('.cprice__tax', a); if (tx && c.unpriced) tx.textContent = 'Priced on your written quote.';
      /* Round 22 F3: the size rank is not this card's, but its room is kept (hidden), so the sq-ft pill and the lines under it
         sit level with the neighbours' */
      var rk = $('.card__rank', a); if (rk) { rk.style.visibility = 'hidden'; rk.setAttribute('aria-hidden', 'true'); }
      var ar = $('.card__area', a); if (ar) ar.textContent = Number(c.w * c.l).toLocaleString('en-US') + ' sq ft';
      var ul = $('.bcard__in', a); ul.innerHTML = '';
      /* Round 20 C3: the neighbours' short form, one fact a line: the walls, then each part of the layout's door line as the
         index words it (split at its commas), with the sizes written 12′×12′ as on the standard cards. Nothing added. */
      /* Round 24 A3: a layout's whole door and window line (its own spec rows, word for word), where it has one */
      var facts = (c.kind === 'c' ? [] : [c.h + '′ walls']).concat(c.dw && c.dw.length ? c.dw : String(c.door || '').split(/,\s+/).filter(Boolean));
      facts.forEach(function (t) { var li = document.createElement('li'), sp = document.createElement('span');
        /* Round 22 F3: a line's last two words stay together, and so does a size (12′×12′), so no word sits alone on a line
           (lines with "walk-in" keep their own rule) */
        var t2 = String(t).replace(/\s*×\s*/g, '×'), k = /walk-in/.test(t2) ? -1 : t2.lastIndexOf(' ', t2.lastIndexOf(' ') - 1), fm = function (s) { return esc(s).replace(/(\S*)×(\S*)/g, function (m, a, b) { return '<span class="hv-nw">' + a + X + b + '</span>'; }).replace(/(\+ )?walk-in/g, '<span class="hv-wi">$1<span class="hv-nw">walk-in</span></span>'); };
        sp.innerHTML = k > 0 ? fm(t2.slice(0, k)) + ' <span class="hv-nw">' + fm(t2.slice(k + 1)) + '</span>' : fm(t2); if (/^\d+′ walls$/.test(t)) sp.className = 'n'; li.appendChild(sp); ul.appendChild(li); });
      /* Round 25a A3: on the compact phone card the door lines are the standard cards' own short form ("(2) 10′×10′ + walk-in"),
         read from the same lines (every roll-up door, walk-in door and window they list, counted as they count them); the full
         lines stay for 768px up and for screen readers */
      var shf = c.kind === 'c' ? null : shortDoors(facts.slice(1));
      if (shf) { $$('li', ul).slice(1).forEach(function (li) { li.className = 'hv-tf'; });
        shf.forEach(function (h) { var li = document.createElement('li'); li.className = 'hv-ts'; li.setAttribute('aria-hidden', 'true'); li.innerHTML = '<span>' + h + '</span>'; ul.appendChild(li); }); }
      /* Round 20 C5: on the narrow phone card the button says the short form ("The layout"), its full words kept for screen
         readers, so the label never runs to the button's edge */
      var sp = $('.card__btn', a); sp.href = c.more.href; var shortT = c.more.txt.replace(/^See t/, 'T');
      sp.innerHTML = '<span class="hv-bt__l">' + esc(c.more.txt) + '</span><span class="hv-bt__s" aria-hidden="true">' + esc(shortT) + '</span> ' + ARROW; sp.setAttribute('aria-label', c.more.txt + ', ' + c.name);
      var q = $('.card__more', a); q.removeAttribute('data-quote-size'); q.setAttribute('data-hv-quote', JSON.stringify(c.quote.o)); q.setAttribute('data-hv-pick', c.quote.name); q.setAttribute('aria-label', c.quote.txt);
      var qm = /^(Price this)( .+)$/.exec(c.quote.txt); q.innerHTML = (qm ? esc(qm[1]) + '<span class="hv-cw">' + esc(qm[2]) + '</span>' : esc(c.quote.txt)) + ' ' + ARROW;
      return a;
    }
    /* in size order (by floor area), after the cards of the same area */
    function place(a) { if (a.parentNode === tr) return; var ar = area(a), nx = cards().filter(function (x) { return x !== a && area(x) > ar; })[0]; tr.insertBefore(a, nx || null); evenTmp(); }
    /* Round 20 C4: a made card with one price keeps one price cell (the index has one), in the neighbours' cell style; the
       height the second cell would take is card spacing under the price notes, so its square feet, lines and buttons start
       where the neighbours' do */
    function evenTmp() { if (!tmp || !tmp.parentNode) return;
      /* Round 23 C3: a wide picture and its fixed caption band are shorter than a neighbour's picture: the rest is white card
         space over the size name, so the name sits where the neighbours' does (a taller picture leaves it the band lower) */
      var bd0 = $('.card__bd', tmp), nb0 = cards().filter(function (x) { return !x.hasAttribute('data-hv-tmp'); })[0], l0 = $('.card__lock', tmp), l1 = nb0 && $('.card__lock', nb0);
      if (bd0 && l0 && l1) { bd0.style.marginTop = ''; var dd = (l1.getBoundingClientRect().top - nb0.getBoundingClientRect().top) - (l0.getBoundingClientRect().top - tmp.getBoundingClientRect().top); if (dd > 0.5) bd0.style.marginTop = dd + 'px'; }
      var dl = $('.cprice.hv-tmp__one', tmp), rw = $('.card__row', tmp); if (!dl || !rw) return; rw.style.marginTop = '';
      var nb = cards().filter(function (x) { return !x.hasAttribute('data-hv-tmp'); })[0], q = nb && $('.cprice', nb), d = q ? q.offsetHeight - dl.offsetHeight : 0;
      if (d > 1) rw.style.marginTop = (parseFloat(getComputedStyle(rw).marginTop) + d) + 'px'; }
    /* The answer: the size, then the card's own prices as the card prints them, then "plus tax". The bar's button prices exactly what was asked: the marked card's size,
       the wall height typed, or (a size we do not list) the size typed. */
    function say(c, card) {
      var name = '<b class="n">' + xs(c.name) + '</b>', h = '', o, pick, lab; nearLd = null;
      var ps = $$('.cprice > div:not(.hv-tmp__q)', card).filter(function () { return !$('.cprice', card).hidden; }), n = ps.length; ps = ps.map(function (d, i) { var lb = $('dt', d).textContent, v = $('dd', d).textContent;
          lb = /^Building \+ slab$/i.test(lb) ? 'with our slab' : lb.charAt(0).toLowerCase() + lb.slice(1);
          /* Round 20 B2: under 360px the first price drops its label (the card under the bar labels both) */
          return /, from$/.test(lb) ? 'from <b class="n">' + esc(v) + '</b> ' + esc(lb.replace(/, from$/, '')) : '<b class="n">' + esc(v) + '</b>' + (i === 0 && n > 1 ? '<span class="hv-ab__pl1"> ' + esc(lb) + '</span>' : ' ' + esc(lb)); });
      if (c.near) { var tw = c.alt.name.replace(/ garage$/, '');
        /* Round 22 F6: the closest standard size's own prices, read from its card as the card prints them, after its name */
        /* Round 25a A6: one lead in the line (the phone's short one under 768px), so the answer is said once */
        nearLd = { l: '<span class="hv-say__l">We build <b class="n">' + xs(tw) + '</b> to order. Closest standard size: </span>', s: '<span class="hv-say__s">Closest to <b class="n">' + xs(tw) + '</b>: </span>' };
        h = (narrow.matches ? nearLd.s : nearLd.l) + name + (ps.length ? ' · ' + ps.join(' · ') + ' · plus tax' : '') + '.';
        o = c.alt.o; pick = c.alt.name; lab = 'Price my <span class="hv-nw">' + xs(tw) + '</span>';
      } else {
        o = c.quote.o; pick = c.quote.name;
        /* a wall height typed that the card is not priced at: the button names the size typed ("Price my 30×40×14"), the tab
           says which walls are priced ("12-ft walls priced") */
        var qs = String(o.size || '').replace(/x/g, '×'), mine = c.you && qs && qs !== c.name;
        h = name + (ps.length ? ' · ' + ps.join(' · ') + ' · plus tax' : ' · Priced on your written quote.');
        /* Round 25a A5: a layout (carport, barn) answer's button says what the card's own link says ("Price this layout") */
        lab = mine ? 'Price my <span class="hv-nw">' + xs(qs) + '</span>' : c.std ? 'Price this building' : esc(c.quote.txt);
      }
      line.innerHTML = '<span class="hv-st__t">' + h + '</span>';
      /* Round 22 F8: "12‑ft" with a non-breaking hyphen on screen, so it never splits; screen readers get the plain hyphen */
      /* Round 24 A4: one copy of the line in the live region ("12-ft" kept whole by a no-wrap span, not a second, hidden copy) */
      wnEl.innerHTML = c.wn ? esc(c.wn).replace(/(\d+-ft)\b/g, '<span class="hv-nw">$1</span>') : ''; wnEl.hidden = !c.wn;
      if (gob) { gob.setAttribute('data-hv-quote', JSON.stringify(o)); gob.setAttribute('data-hv-pick', pick); gob.innerHTML = '<span>' + lab + '</span> ' + ARROW;
        gob.setAttribute('aria-label', gob.textContent.trim() + (/^Price this/.test(lab) ? ', ' + String(c.name) : '')); gob.hidden = false; }
      slot.classList.add('is-on');
    }
    function busy(on) { if (api.onBusy) api.onBusy(on); }
    /* the card's picture is decoded before the card is marked (or placed): until then nothing in the rail changes */
    function whenPic(img, n, cb) {
      if (img.complete && img.naturalWidth) { cb(); return; }
      img.loading = 'eager';
      var fin = false, tB = setTimeout(function () { if (n === picN) busy(true); }, 150), tE = setTimeout(go, 12000);
      function go() { if (fin) return; fin = true; clearTimeout(tB); clearTimeout(tE); if (n === picN) { busy(false); cb(); } }
      (img.decode ? img.decode() : new Promise(function (ok) { img.onload = img.onerror = ok; })).then(go, go);
    }
    /* the rail's pictures are asked for once the search is first used, so a size typed rarely has to wait for one */
    var warm = false; function preload() { if (warm) return; warm = true; $$('img[loading=lazy]', tr).forEach(function (im) { im.loading = 'eager'; }); }
    if (inp) { inp.addEventListener('focus', preload); inp.addEventListener('input', preload); }
    if (root) root.addEventListener('click', preload, true);
    /* Round 22 F1: the first search is warmed before the visitor commits, at the first of: a press or focus on the field, the
       section coming within one screen, or an idle moment after load. Each step is its own idle task: the index (fetched and
       parsed once), the answer code run on a few sizes (nothing is drawn), then the row's loaded pictures decoded. */
    var warmed = false, idle = function (f) { return window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f, 60); };
    function warmUp() { if (warmed) return; warmed = true;
      load().then(function (d) { idle(function () { try { ['30x40', '30x40x16', '28x36', '24x40'].forEach(function (v) { answer(d, v); }); sizeHint(d, '30x4'); } catch (e) {}
        idle(function () { $$('img', tr).forEach(function (im) { if (im.complete && im.naturalWidth && im.decode) im.decode().catch(function () {}); }); }); }); }, function () { warmed = false; }); }
    if (inp) { inp.addEventListener('pointerdown', function () { preload(); warmUp(); }); inp.addEventListener('focus', warmUp); }
    if (window.IntersectionObserver) { var wio = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { wio.disconnect(); warmUp(); } }, { rootMargin: '100% 0px' }); wio.observe(slot.closest('section') || slot); }
    if (document.readyState === 'complete') idle(warmUp); else window.addEventListener('load', function () { idle(warmUp); });
    api.run = function (d, v, force, done) {
      IDXT = d.t || {};
      var c = answer(d, v, force);
      if (!c) { api.cancel(); return null; }
      if (c.bad) { api.cancel(); return c; }
      preload();
      var n = ++picN, card, isTmp = false, quiet = api.quiet;
      if (c.std) card = cardFor(c.std[0] + 'x' + c.std[1]);
      else if (c.near) card = cardFor(c.near[0] + 'x' + c.near[1]);
      else { isTmp = true; card = tmp && tmp.getAttribute('data-hv-tmp') === c.key ? tmp : build(c); }
      if (!card) return null;
      /* Round 23 C1: the answer, the bar button, the mark and the glide are written at once on the commit; the card's picture
         box already has its size, and the picture paints in it when it arrives (asked for first, before the rest of the row) */
      (function (im, cb) { if (im) { im.loading = 'eager'; if ('fetchPriority' in im) im.fetchPriority = 'high'; } if (n === picN) cb(); })($('img', card), function () {
        if (isTmp) { if (tmp !== card) dropTmp(); tmp = card; place(card); } else dropTmp();
        var pl = String(c.pill).replace(/^(\d+)-ft walls priced$/, 'Priced at $1 ft'); mark(card, c.near ? 'Closest standard size' : pl, c.near ? 'Closest size' : pl); selChip(c.std ? card : null);
        say(c, card);
        var s = c.std; hit(s ? s[0] + 'x' + s[1] : '');
        glide(card, quiet);
        var p = parseSize(v.trim()); urlSize(p && p.w ? p.w + 'x' + p.l + (p.h ? 'x' + p.h : '') : '');
        if (done) done(c);
      });
      return c;
    };
    api.cancel = function () { picN++; busy(false); };
    api.act = function () { return gob && !gob.hidden && slot.classList.contains('is-on') ? gob : null; };
    api.reset = function () { api.cancel(); stopFit(); unmark(); selChip(null); dropTmp(); hit(''); line.innerHTML = ''; wnEl.hidden = true; wnEl.textContent = ''; slot.classList.remove('is-on');
      if (gob) { gob.hidden = true; gob.removeAttribute('data-hv-quote'); gob.removeAttribute('aria-label'); } glide(null); };
    /* Round 19: no Tab trap any more. The bar's own button, right after the size chips, is the action for the size searched. */
    /* Round 19 A3: one page move, at most, after an answer: the answer bar's top 10px under the sticky header, and only when
       needed. Nothing moves when the bar, the tab and the marked card down to its first price (or, where the whole card fits
       under the bar, the whole card) are already in view between the header and the bottom bar with its sleigh. The bar never
       goes under the header. Round 17's scrollOnce: any wheel, touch, key or press stops it for good. */
    /* Round 20 A3: a note (nonsense or nothing typed) shows in the bar; the page moves only when the bar is not on screen, and
       then just enough to show it above the bottom bar (or 10px under the header, if it is above the screen) */
    api.noteFit = function () { stopFit(); stopAll(); rest = performance.now(); scrollOnce(function () { var z = room(), b = slot.getBoundingClientRect(), hb = z.top - 12;
      if (b.top >= hb && b.bottom <= z.bot + 1) return 0; return b.top < hb ? b.top - hb - 10 : Math.min(b.bottom - z.bot, b.top - hb - 10); }); };
    var fitT = 0, fitG = null, fitWait = false;
    function stopFit() { clearTimeout(fitT); if (fitG) { fitG(); fitG = null; } }
    function need() {
      if (!sel) return 0;
      var z = room(), hb = z.top - 12, bot = z.bot, aim = hb + 10, b = slot.getBoundingClientRect(), r = sel.getBoundingClientRect();
      var top = tab.parentNode ? Math.min(r.top, tab.getBoundingClientRect().top) : r.top;
      var pr = $('.cprice', sel), pe = pr && !pr.hidden ? ($('.cprice > div', sel) || pr) : $('.card__lock', sel);
      /* Round 20 A3: one rule however the size was asked for. The minimum is the bar, the tab, the whole picture, the size name
         and the first price; when all of it is in view nothing moves. Otherwise the search field's top goes 10px under the
         header when the minimum then still ends above the bottom bar and its sleigh, else the bar's top does. */
      var low = pe.getBoundingClientRect().bottom;
      if (b.top >= hb && top >= hb && low <= bot + 1) return 0;
      var fb = root && $('.hv-find__box', root), ft = fb ? fb.getBoundingClientRect().top : b.top;
      if (ft < b.top && low - ft <= bot - aim) return ft - aim;
      return b.top - aim;
    }
    api.fit = function (box, fast) {
      stopFit(); stopAll(); rest = performance.now();
      fitG = guard(function () { clearTimeout(fitT); fitG = null; });
      fitT = setTimeout(function () {
        if (fitG) { fitG(); fitG = null; }
        var vv = window.visualViewport; if (vv && vv.height < innerHeight * 0.75) { fitWait = true; return; }
        fitWait = false; rest = performance.now(); scrollOnce(need);
      }, fast ? 40 : 700);
    };
    if (window.visualViewport) visualViewport.addEventListener('resize', function () { if (fitWait && sel && visualViewport.height >= innerHeight * 0.75) { fitWait = false; api.fit(null, true); } });
    return api;
  }
/*@r10end*/
  /* ---------- One search field (combobox + listbox) ---------- */
  var finders = [];
  function closeAll() { finders.forEach(function (f) { f.close(); }); }
  function barState() { document.body.classList.toggle('hv-popopen', finders.some(function (f) { return f.isOpen(); })); }
  $$('[data-hv-finder]').forEach(function (root) {
    var id = root.getAttribute('data-hv-finder');
    var inp = $('.hv-find__in', root), pop = $('[data-hv-pop]', root), lb = $('[role=listbox]', root), msg = $('[data-hv-msg]', root), ft = $('[data-hv-foot]', root), live = $('[data-hv-live]', root), clr = $('[data-hv-clear]', root), go = $('[data-hv-go]', root);
    var hero = root.classList.contains('hv-find--hero');
    var opts = [], act = -1, open = false, timer = null, liveT = null, busyT = null, seq = 0;
    /* A shorter placeholder where the long one would be cut mid-word */
    var phL = inp.getAttribute('placeholder'), phS = inp.getAttribute('data-hv-short');
    if (phS && window.matchMedia) { var mq = matchMedia('(max-width:480px)'), ph = function () { inp.setAttribute('placeholder', mq.matches ? phS : phL); }; ph(); if (mq.addEventListener) mq.addEventListener('change', ph); }
    var api = { root: root, inp: inp, isOpen: function () { return open; } };
/*@r10*/    /* Round 21 B6: the clear button is not a Tab stop (Escape clears the field, as before) */
    clr.tabIndex = -1;
    var pan = mkPanel(id) || mkRow(id), how = 'type', force = null, note = $('[data-hv-note]', root) || (pan && pan.note), noteT = null;
    /* Round 26a: the spotlight's own live line says every answer and note, once */
    if (pan && pan.live) live = pan.live;
    inp.addEventListener('input', function () { how = 'type'; force = null; });
    /* Round 17: while an answer's picture is on its way, the field and its button say so (the card already there stays) */
    if (pan) pan.onBusy = function (on) { root.classList.toggle('hv-busy', on); if (on) { root.setAttribute('aria-busy', 'true'); live.textContent = 'Loading the answer…'; } else root.removeAttribute('aria-busy'); };
    /* Round 16: the short line under the field (a size we cannot place, or words that match nothing). It shows, and is read
       out, only once typing has stopped for 600ms (at once after Enter or the button), never mid-word. */
    /* Round 24 S2: the note is read out once, politely: no pending clear of the live line may wipe it, and it leaves the live
       line when the note goes (so the next answer is the only thing there) */
    var noteSaid = null;
    function tell(html, now) { clearTimeout(noteT); if (!note) return; if (!html) { note.hidden = true; note.innerHTML = ''; if (noteSaid !== null && live.textContent === noteSaid) live.textContent = ''; noteSaid = null; return; }
      var put = function () { note.innerHTML = html; note.hidden = false; clearTimeout(liveT); live.textContent = noteSaid = note.textContent; };
      if (now) put(); else { note.hidden = true; noteT = setTimeout(put, 650); } }
/*@r10end*/    function setOpen(v) {
      var was = open;
      open = v; inp.setAttribute('aria-expanded', v ? 'true' : 'false');
      root.classList.toggle('is-open', v);
      if (v) fit();
      pop.hidden = !v;
/*@r10*/      if (pan) pan.under(v ? pop : null);
/*@r10end*/      if (!v) setAct(-1);
      barState();
      /* Results always open in view: on a phone the field comes up under the header each time they open */
      if (v && !was/*@r10*/ && !(pan && pan.row)/*@r10end*/) lift();
    }
    function setAct(i) {
      if (opts[act]) { opts[act].classList.remove('is-act'); opts[act].setAttribute('aria-selected', 'false'); }
      act = i;
      if (opts[act]) {
        opts[act].classList.add('is-act'); opts[act].setAttribute('aria-selected', 'true'); inp.setAttribute('aria-activedescendant', opts[act].id);
        var o = opts[act], pr = pop.getBoundingClientRect(), r = o.getBoundingClientRect();
        if (r.top < pr.top + 6) pop.scrollTop -= pr.top + 6 - r.top; else if (r.bottom > pr.bottom - 6) pop.scrollTop += r.bottom - pr.bottom + 6;
      } else inp.removeAttribute('aria-activedescendant');
    }
    /* The list ends above the bottom of the screen. The site's bottom bar is hidden while it is open (draft CSS). */
    function fit() {
      var vh = window.visualViewport ? visualViewport.height : innerHeight;
      var bx = root.querySelector('.hv-find__box');
      /* the list opens right under the field, over the "Try" chips (hidden while it is open) */
      pop.style.top = (bx.offsetTop + bx.offsetHeight + 12) + 'px';
      var top = bx.getBoundingClientRect().bottom + 12;
/*@r10*/      /* Round 14: the list ends 12px above the bottom bar (the bar stays as it is) */
      var zb = zone().bot; pop.style.setProperty('--hv-maxh', Math.max(120, Math.min(vh * 0.7, 640, zb - top - 12)) + 'px');
/*@r10else*/      pop.style.setProperty('--hv-maxh', Math.max(220, Math.min(vh * 0.7, 640, vh - top - 16)) + 'px');
/*@r10end*/
    }
    function say(t/*@r10*/, ms/*@r10end*/) { clearTimeout(liveT); liveT = setTimeout(function () { live.textContent = t; }, /*@r10*/ms == null ? 450 : ms/*@r10else*/450/*@r10end*/); }
    function paint(r) {
      clearTimeout(busyT); pop.removeAttribute('aria-busy');
      msg.innerHTML = r.msg; lb.innerHTML = r.html; lb.hidden = !r.html;
      ft.textContent = r.foot; ft.hidden = !r.foot;
      opts = $$('[role=option]', lb);
      opts.forEach(function (o, i) { o.id = id + '-o' + i; o.setAttribute('tabindex', '-1'); o.setAttribute('aria-selected', 'false'); });
      act = -1; inp.removeAttribute('aria-activedescendant'); pop.scrollTop = 0;
      if (r.empty) { say(''); return; }
      var n = opts.length, text = $$('p:not(.hv-ans__l)', msg).map(function (x) { return x.textContent.trim(); }).join(' ');
      say((text ? text + ' ' : '') + (r.none || (r.answer && !n) ? '' : n + (n === 1 ? ' result.' : ' results.')));
    }
    /* go: once the results are in, open the first result. A size or layout with a price opens its quiz hand-off (as before);
       a town, page or guide opens that page. Suggestions ("Try one") and "See all" rows are not results, so with only those
       the list stays open. */
    function first() {
      var o = opts.filter(function (x) { return !x.hasAttribute('data-hv-fill') && !x.classList.contains('hv-o--more'); })[0];
      if (!o) return false;
      var row = o.closest('.hv-row'), q = o.hasAttribute('data-hv-quote') ? o : row && $('[data-hv-quote]', row);
      (q || o).click();
      return true;
    }
/*@r10*/    /* Round 19: one wording for words that match nothing, however they were asked (Enter, the button, the address); the words
       typed are shown up to 24 characters; page 3's answer bar keeps it to its size hint */
    function noMatch(v) { var t = String(v).trim(); if (t.length > 24) t = t.slice(0, 23) + '…'; return 'Nothing matched <b>“' + esc(t) + '”</b>. Try a size like <b>30x40</b>' + (pan && pan.row ? '.' : ', a town name, or a word like slab, warranty or carport.'); }
    /* Round 19 A1: Enter or the button with nothing typed says what to type (in the answer bar on page 3) */
    var EMPTYQ = 'Type the width and length in feet, like <b>30x40</b>.';
    function empty() { if (!pan) return; pan.commit = true; pan.reset(); urlSize(''); tell(EMPTYQ, true); if (pan.noteFit) pan.noteFit(); }
/*@r10end*/    function run(go) {
      var v = inp.value, me = ++seq;
      clr.hidden = !v;
/*@r10*/      if (pan) pan.commit = go === true || how === 'fast' || how === 'restore';
      if (!v && pan) { pan.reset(); urlSize(''); tell(''); }
/*@r10end*/      if (!v && hero) { setOpen(false); return; }
      clearTimeout(busyT);
/*@r10*/      if (!IDX && how !== 'restore') busyT = setTimeout(function () { if (me !== seq) return; pop.setAttribute('aria-busy', 'true');/*@r10else*/      if (!IDX) busyT = setTimeout(function () { if (me !== seq) return; pop.setAttribute('aria-busy', 'true');/*@r10end*/ msg.innerHTML = '<p>Loading…</p>'; lb.innerHTML = ''; opts = []; ft.hidden = true; setOpen(true); }, 300);
      load().then(function (d) { if (me !== seq || inp.value !== v) return; /*@r10*/var h0 = how, fast = go === true || h0 === 'fast', quiet = h0 === 'restore' || h0 === 'focus'; how = 'type';
        /* Round 16: Enter, the button, a pasted size, a chip and a suggestion all end the same way: the answer card, in place,
           its top brought to 12px under the header. The quiz is never touched and focus stays where it was. */
        /* Round 17: the card is shown (and the page brought to it) once its picture is ready; until then the card already there stays */
        if (pan) pan.quiet = quiet;
        var pr = pan && pan.run(d, v, force && force.v === v ? force.y : null, function (c) { if (me !== seq) return; if (!quiet) { if (!pan.row) say(c.say, fast ? 60 : 450); /* Round 21 A1: the page moves only on a commit, never on a live answer while typing */ if (fast) pan.fit(root.querySelector('.hv-find__box'), true); }
          /* Round 18 E6: a size in the address on first load: once the page has settled, the one A7 move brings its card into
             view, unless the visitor has already moved the page (any input stops it) */
          else if (h0 === 'restore' && urlLoad && pan.row) { urlLoad = false; if (window.scrollY < 40) pan.fit(root.querySelector('.hv-find__box'), false); } });
        /* Round 26a: a size typed but not yet committed leaves the spotlight as it is; the list of sizes shows meanwhile */
        if (pr && pr.wait) { clearTimeout(busyT); tell(''); var r1 = pr.same ? null : sizeHint(d, v); if (r1) { paint(r1); setOpen(true); } else setOpen(false); return; }
        if (pr && !pr.bad) { if (!quiet) rest = performance.now(); clearTimeout(busyT); tell(''); setOpen(false); return; }
        if (!pan) { paint(search(d, v)); setOpen(true); if (go === true) first(); return; }
        urlSize('');
        var NOQ = noMatch(v), BADQ = pan.row ? NOQ : '<b>“' + esc(v.trim().slice(0, 24)) + '”</b> is not a building size we list. Type the width and length in feet, like <b>30x40</b>.';
        /* Round 17: whatever does not give a card puts the example card back (no "Your size" or "You typed" left from before) */
        if (h0 === 'restore') { pan.reset(); setOpen(false); tell(parseSize(v.trim()) ? BADQ : NOQ, true); if (urlLoad && pan.row && pan.noteFit) { urlLoad = false; if (window.scrollY < 40) pan.noteFit(); } return; }
        var r = sizeHint(d, v);
        var p0 = parseSize(v.trim());
        if (!r && ((pr && pr.bad) || (p0 && p0.w !== undefined))) { clearTimeout(busyT); pan.reset(); setOpen(false); say(''); tell(pan.row && go !== true ? '' : BADQ, go === true); if (go === true && pan.noteFit) pan.noteFit(); return; }
        if (r) pan.cancel(); else { r = search(d, v); pan.reset(); }
        if (r.none) { clearTimeout(busyT); setOpen(false); say(''); tell(pan.row && go !== true ? '' : NOQ, go === true); if (go === true && pan.noteFit) pan.noteFit(); return; }
        tell(''); paint(r); setOpen(true); if (go === true) first(); })/*@r10else*/paint(search(d, v)); setOpen(true); if (go === true) first(); })/*@r10end*/
        .catch(function () {
          clearTimeout(busyT); if (me !== seq || inp.value !== v) return;
          pop.removeAttribute('aria-busy');
          msg.innerHTML = '<p>Search didn’t load. Check your connection and try again, or <a class="o" href="/sizes-and-prices/">see all sizes and prices</a>.</p>'; lb.innerHTML = ''; opts = []; ft.hidden = true; setOpen(true);
          say('Search didn’t load. Try again.');
        });
    }
    /* Bring the field up under the header so the results have room: always on a phone, and on a big screen when they would fall below the fold. */
/*@r10*/    /* Round 21 C3: focus to the answer's price button; the page moves (once) only if that button is not in view */
    function toAct(ab) { ab.focus({ preventScroll: true }); var z = zone(), r = ab.getBoundingClientRect(); if (r.top >= z.top && r.bottom <= z.bot) return;
      scrollOnce(function () { var q = ab.getBoundingClientRect(), y = zone(); return q.top < y.top ? q.top - y.top - 10 : q.bottom > y.bot ? q.bottom - y.bot + 12 : 0; }); }
/*@r10end*/    function lift() {
/*@r10*/      /* Round 21 A1: never on the round-10 pages. The page moves by script only on a commit (Enter, the button, a chip, a
         suggestion, the address, a price press); never when the field takes focus, never while typing. */
/*@r10else*/      var hdr = $('.hdr'), hh = hdr ? hdr.getBoundingClientRect().height : 0, box = root.querySelector('.hv-find__box').getBoundingClientRect();
      if (innerWidth > 900 && box.bottom + 340 < innerHeight) return;
      var y = box.top + scrollY - hh - 16;
      if (Math.abs(scrollY - y) > 8) {
        window.scrollTo({ top: y, behavior: BEH });
        var done = function () { window.removeEventListener('scrollend', done); clearTimeout(t); fit(); }, t = setTimeout(done, 700);
        window.addEventListener('scrollend', done);
      }
/*@r10end*/
    }
    inp.addEventListener('focus', function () { load().catch(function () {});/*@r10*/ if (!(pan && pan.row))/*@r10end*/ lift(); if (!open && inp.value) /*@r10*/{ how = 'focus'; run(); }/*@r10else*/run();/*@r10end*/ else if (!open && !hero) run(); });
    /* A tap on a field that still has focus (after scrolling away, which closed the list) opens the results again, in view */
    inp.addEventListener('click', function () { if (!open && (inp.value || !hero)) run(); else/*@r10*/ if (!(pan && pan.row))/*@r10end*/ lift(); });
    inp.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(run, 60); });
    inp.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k === 'ArrowDown') { e.preventDefault(); if (!open) {/*@r10*/ var p0 = parseSize(inp.value.trim()), ab = p0 && p0.w !== undefined && pan && pan.act && pan.act(); if (ab) { toAct(ab); return; }/*@r10end*/ run(); return; } setAct(act + 1 < opts.length ? act + 1 : act); }
      else if (k === 'ArrowUp') { e.preventDefault(); if (open) setAct(act > 0 ? act - 1 : -1); }
      /* Enter opens the highlighted result; with none highlighted, the first result with a price (its quiz hand-off) */
      else if (k === 'Enter') { e.preventDefault(); if (open && act > -1 && opts[act]) opts[act].click(); else if (inp.value) { clearTimeout(timer); run(true); }/*@r10*/ else { clearTimeout(timer); empty(); }/*@r10end*/ }
      else if (k === 'Escape') {
        if (open) { e.preventDefault(); e.stopPropagation(); setOpen(false); }
        else if (inp.value) { e.preventDefault(); e.stopPropagation(); inp.value = ''; clr.hidden = true; seq++; }
      }
      else if (k === 'Tab') setOpen(false);
      else if (k === 'Home' || k === 'End') setAct(-1);
    });
/*@r10*/    inp.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !inp.value && pan) { if (pan.spot && pan.onClose) pan.onClose(); else pan.reset(); } });
/*@r10end*/    clr.addEventListener('click', function () { inp.value = ''; inp.focus(); run(); });
    /* The form posts nowhere with JavaScript on: "See my price" opens the first result with a price, like Enter (without
       JavaScript it opens the sizes page); with nothing typed it brings the field into view */
    root.addEventListener('submit', function (e) { e.preventDefault(); clearTimeout(timer); if (inp.value) run(true); else {/*@r10*/ empty();/*@r10end*/ inp.focus({ preventScroll: true });/*@r10*/ if (!(pan && pan.row))/*@r10end*/ lift(); } });
    pop.addEventListener('mousedown', function (e) { if (e.target.closest('button')) e.preventDefault(); });
    pop.addEventListener('mousemove', function (e) { var o = e.target.closest('[role=option]'); if (o && opts.indexOf(o) !== act) setAct(opts.indexOf(o)); });
    pop.addEventListener('click', function (e) {
/*@r10*/      /* a size in the list: it fills the field and its card shows in place */
      var pk = e.target.closest('[data-hv-pickv]');
      if (pk) { e.preventDefault(); var pv = pk.getAttribute('data-hv-pickv'); if (document.activeElement !== inp) inp.focus({ preventScroll: true }); inp.value = pv; clr.hidden = false; force = pk.hasAttribute('data-hv-y') ? { v: pv, y: pk.getAttribute('data-hv-y') } : null; how = 'fast'; setOpen(false); clearTimeout(timer); run(); return; }
/*@r10end*/      var f = e.target.closest('[data-hv-fill]');
      if (f) { e.preventDefault(); inp.value = f.getAttribute('data-hv-fill'); inp.focus(); run(); }
    });
    document.addEventListener('pointerdown', function (e) { if (open && !root.contains(e.target)) setOpen(false); });
    if (window.visualViewport) visualViewport.addEventListener('resize', function () { if (open) fit(); });
    api.close = function () { if (open) setOpen(false); };
/*@r10*/    /* Round 14: a chip fills the field and shows its answer; focus stays on the chip (no on-screen keyboard on a phone) */
    api.fill = function (v) { how = 'fast'; inp.value = v; run(); };
    /* Round 26a: Close clears the spotlight and the field; focus goes back to the field (brought into view if it is not) */
    if (pan && pan.spot) pan.onClose = function () { clearTimeout(timer); seq++; inp.value = ''; clr.hidden = true; tell(''); clearTimeout(liveT); live.textContent = ''; setOpen(false); stopAll(); pan.reset(true); urlSize('');
      inp.focus({ preventScroll: true }); var bx = root.querySelector('.hv-find__box'), z = zone(), r = bx.getBoundingClientRect(); if (r.top < z.top || r.bottom > z.bot) scrollOnce(function () { return bx.getBoundingClientRect().top - (room().top + 4); }); };
    /* The size in the address comes back on a reload, and on Back from the page cache, without moving the page */
    var urlLoad = false;
    function restore() { var u = urlGet(); if (!pan || u === inp.value) return; how = 'restore'; inp.value = u; run(); }
    /* Round 14b: after the stylesheet is in (no unstyled answer), and not when the visitor already used this field before the
       script was ready (that is played back instead, below) */
    var early = window.hvPre && window.hvPre.q.some(function (e) { return e[0] !== 'r'; });
    if (pan) { if (!early) whenCss(function () { urlLoad = true; restore(); }); window.addEventListener('pageshow', function (e) { if (e.persisted) restore(); }); }
/*@r10else*/    api.fill = function (v) { inp.value = v; inp.focus(); run(); };
/*@r10end*/
    finders.push(api);
  });
/*@r10*/
  /* Round 21 B6: a strip of chips is one Tab stop. Left/Right (and Up/Down) move between its chips, Home/End to the first
     and last, Enter or Space presses one (they are buttons); the chip last focused keeps the Tab stop. */
  $$('[data-hv-strip], .hv-find__try').forEach(function (g) {
    var cs = $$('.hv-chip', g); if (cs.length < 2) return;
    if (!g.hasAttribute('role')) { g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Try one of these searches'); }
    function stop(c) { cs.forEach(function (x) { x.tabIndex = x === c ? 0 : -1; }); }
    stop(cs[0]);
    g.addEventListener('focusin', function (e) { if (cs.indexOf(e.target) > -1) stop(e.target); });
    g.addEventListener('keydown', function (e) {
      var on = cs.filter(function (c) { return c.offsetParent; }), i = on.indexOf(document.activeElement), n = on.length; if (i < 0) return;
      var j = /^(ArrowRight|ArrowDown)$/.test(e.key) ? (i + 1) % n : /^(ArrowLeft|ArrowUp)$/.test(e.key) ? (i - 1 + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
      if (j < 0) return; e.preventDefault(); stop(on[j]); on[j].focus();
    });
  });
/*@r10end*/
  /* Chips outside a search box fill the right one */
  document.addEventListener('click', function (e) {
    var c = e.target.closest && e.target.closest('[data-hv-fill]');
    if (!c || c.closest('[data-hv-pop]')) return;
    e.preventDefault();
    var fid = c.getAttribute('data-hv-for'), f = finders.filter(function (x) { return fid ? x.root.getAttribute('data-hv-finder') === fid : x.root.contains(c); })[0] || finders[0];
    if (f) f.fill(c.getAttribute('data-hv-fill'));
  });

  /* ---------- Rails: arrows scroll a card-width at a time; hidden when there is nothing to scroll ---------- */
  $$('[data-hv-rail-track]').forEach(function (tr) {
    var sec = tr.closest('section'), nav = $('[data-hv-railnav]', sec), bs = $$('[data-hv-rail]', sec);
    /* Rails with a count also show where you are: a thin bar and "1–3 of 9" (the cards at least 60% in view) */
    var n = +tr.getAttribute('data-hv-count') || 0, bar = n && $('[data-hv-prog-bar]', sec), pos = n && $('[data-hv-prog]', sec),/*@r10*/ poss = $$('[data-hv-prog]', sec),/*@r10end*/ raf = 0;
/*@r10*/    /* Round 18 D3: the size strip's chip of the card at the rail's left edge is shown as in view */
    var strip = $('[data-hv-strip]', sec), inV = null, whole = tr.hasAttribute('data-hv-row');/*@r10end*/
    function gap() { return parseFloat(getComputedStyle(tr).columnGap) || 0; }
    function prog() {
      raf = 0;
      var sw = tr.scrollWidth, cw = tr.clientWidth, r = tr.getBoundingClientRect(), a = 0, z = 0;
/*@r10*/      /* Round 14b: everything is read before the bar is moved, so a scrolling frame costs no extra layout pass */
      var sl = tr.scrollLeft, cs = $$(':scope > .card', tr); n = cs.length;
      /* Round 25a A4: page 3's row counts only the cards wholly in view (the arrows move by that many, so none is counted twice) */
      cs.forEach(function (c, i) { var b = c.getBoundingClientRect(), vis = Math.min(b.right, r.right) - Math.max(b.left, r.left); if (whole ? b.left >= r.left - 1 && b.right <= r.right + 1 : vis >= b.width * .6) { if (!a) a = i + 1; z = i + 1; } });
      bar.style.width = Math.min(100, cw / sw * 100) + '%'; bar.style.left = (sl / sw * 100) + '%';
/*@r10else*/      bar.style.width = Math.min(100, cw / sw * 100) + '%'; bar.style.left = (tr.scrollLeft / sw * 100) + '%';
      [].slice.call(tr.children, 0, n).forEach(function (c, i) { var b = c.getBoundingClientRect(), vis = Math.min(b.right, r.right) - Math.max(b.left, r.left); if (vis >= b.width * .6) { if (!a) a = i + 1; z = i + 1; } });
/*@r10end*/      if (!a) a = z = n;
/*@r10*/      var t = (a === z ? a : a + '–' + z) + ' of ' + n; poss.forEach(function (p) { if (p.textContent !== t) p.textContent = t; });
/*@r10else*/      pos.textContent = (a === z ? a : a + '–' + z) + ' of ' + n;
/*@r10end*/
/*@r10*/      if (strip) { var lc = cs[a - 1], lk = lc && $('.card__ph', lc), ch = lk && $('[data-hv-href="' + lk.getAttribute('href') + '"]', strip) || null;
        /* Round 19 A5: only once the row has been moved, and never beside a chip that is pressed */
        if (sl < 3 || $('.hv-sz--sel', strip) || $('.hv-sel', tr)) ch = null; /* Round 23 C4: and never beside an answer */
        if (ch !== inV) { if (inV) inV.classList.remove('hv-sz--in'); inV = ch; if (ch) ch.classList.add('hv-sz--in'); } }
/*@r10end*/
    }
    function upd() {
      var max = tr.scrollWidth - tr.clientWidth - 2;
      if (nav) nav.style.visibility = max > 0 ? '' : 'hidden';
      bs.forEach(function (b) { b.disabled = +b.getAttribute('data-hv-rail') < 0 ? tr.scrollLeft <= 2 : tr.scrollLeft >= max; });
      if (bar && pos && !raf) raf = requestAnimationFrame(prog);
/*@r10*/      /* Round 21 B4: the edge fade shows only while the row can still go further right (none at its end) */
      tr.classList.toggle('hv-fr', tr.scrollLeft < max);
      /* Round 24 A2: the card the row's right edge really cuts, if any (page 3 fades only that card, over its visible part) */
      var eR = tr.getBoundingClientRect().right, cut = null;
      for (var ci = 0; ci < tr.children.length && !cut; ci++) { var cq = tr.children[ci].getBoundingClientRect(); if (cq.width && cq.left < eR - 1 && cq.right > eR + 1) cut = cq; }
      tr.classList.toggle('hv-fc', !!cut); if (cut) tr.style.setProperty('--hv-fw', Math.min(48, Math.round(eR - cut.left)) + 'px');
/*@r10end*/    }
/*@r10*/    /* Round 12: an arrow moves exactly one card: to the start of the next card that is not yet at the rail's left edge (or the
       one before it). The rail's end padding is set so that, scrolled to the end, a whole card starts at that edge (no sliver of
       the card before it), and the last card still ends where the others would. */
    var padL = function () { return parseFloat(getComputedStyle(tr).scrollPaddingLeft) || 0; };
    // Card widths are a share of the track, so they are measured with the track's own padding, then held while the end padding is set
    var lastW = -1;
    function edge() { if (tr.clientWidth === lastW) return; lastW = tr.clientWidth; tr.style.paddingRight = ''; tr.style.gridAutoColumns = ''; var cs = [].slice.call(tr.children), c = cs[0]; if (!c) return;
      var pr = parseFloat(getComputedStyle(tr).paddingRight) || 0, view = tr.clientWidth - padL() - pr, cw = c.offsetWidth, step = cw + gap(), k = Math.max(1, Math.floor((view + gap() + 1) / step));
      // Round 18 D1: where one card fits (phones) the next one peeks in; the last card rests at the end, the one before it peeking
      if (k < 2) return;
      var fill = tr.clientWidth - padL() - (k * step - gap()); if (fill > pr + 1) { tr.style.gridAutoColumns = cw + 'px'; tr.style.paddingRight = Math.round(fill) + 'px'; } }
    /* Round 18 F1: on phones (two cards a screen) an arrow moves a whole screen of cards; wider, one card */
    /* Round 19 A7 (rows with a count): an arrow moves a whole page, as many cards as are fully in view (two on phones); the
       last move each way stops flush with the row's end or start (the browser holds the row at its end) */
    function move(dir) { var r = tr.getBoundingClientRect(), base = r.left + padL(), cs = $$(':scope > .card, :scope > .hv-rail__all, :scope > .hv-lc', tr), i0 = -1, k = 1, i;
      for (i = 0; i < cs.length; i++) { if (cs[i].getBoundingClientRect().left - base > -2) { i0 = i; break; } } if (i0 < 0) return;
      if (n || innerWidth < 768) k = Math.max(1, cs.filter(function (c) { var b = c.getBoundingClientRect(); return b.left >= r.left - 1 && b.right <= r.right + 1; }).length);
      var t;
      t = Math.max(0, Math.min(cs.length - 1, i0 + dir * k));
      var x = cs[t].getBoundingClientRect().left - base;
      if (dir < 0 && t === 0) x = -tr.scrollLeft;
      if (Math.abs(x) > 2) tr.scrollBy({ left: x, behavior: BEH }); }
    bs.forEach(function (b) { b.addEventListener('click', function () { move(+b.getAttribute('data-hv-rail')); }); });
    // Measured only when the rail comes near the screen, so the page's first seconds have no layout reads from it
    var started = false;
    function start() { if (started) return; started = true;
      edge(); tr.addEventListener('scroll', upd, { passive: true }); if (window.MutationObserver) new MutationObserver(function () { upd(); }).observe(tr, { childList: true }); window.addEventListener('resize', function () { edge(); upd(); }); upd();
      if (window.ResizeObserver) { var ro = new ResizeObserver(function () { edge(); upd(); }); ro.observe(tr, { box: 'border-box' }); if (tr.firstElementChild) ro.observe(tr.firstElementChild, { box: 'border-box' }); } }
    if ('IntersectionObserver' in window) { var rio = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { rio.disconnect(); start(); } }, { rootMargin: '800px 0px' }); rio.observe(tr); } else start();
    bs.forEach(function (b) { b.addEventListener('focus', start); });
/*@r10else*/    bs.forEach(function (b) { b.addEventListener('click', function () { var c = tr.firstElementChild; var step = c ? c.getBoundingClientRect().width + gap() : tr.clientWidth * .8; tr.scrollBy({ left: step * +b.getAttribute('data-hv-rail'), behavior: BEH }); }); });
    tr.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd); upd();
/*@r10end*/
  });

  /* ---------- The quiz's picture tiles: held back from the first paint (see fastPaint in homevar.mjs) ---------- */
  $$('img[data-hv-src]').forEach(function (img) { img.srcset = img.getAttribute('data-hv-srcset'); img.src = img.getAttribute('data-hv-src'); img.removeAttribute('data-hv-src'); img.removeAttribute('data-hv-srcset'); });

/*@r10*/
  /* Round 14b: what the visitor did before this script was ready (window.hvPre, the page's own first lines) is played back
     now, once the stylesheet is in: per search field only the last thing (a size typed, a chip, Enter or the button, the
     clear button), and the rail arrows one after another. From here on the first lines stand aside. */
  var PRE = window.hvPre;
  if (PRE) {
    PRE.ready = 1; PRE.t = window.performance ? performance.now() : 0;
    whenCss(function () {
      var last = {}, keys = [], rails = [];
      PRE.q.forEach(function (e) {
        if (e[0] === 'r') { rails.push(e[1]); return; }
        var el = e[1], f = el.closest && el.closest('[data-hv-finder]'), k = (el.getAttribute && el.getAttribute('data-hv-for')) || (f ? f.getAttribute('data-hv-finder') : '') || (finders[0] ? finders[0].root.getAttribute('data-hv-finder') : '');
        if (!(k in last)) keys.push(k); last[k] = e;
      });
      PRE.q.length = 0;
      keys.forEach(function (k) {
        var e = last[k], el = e[1];
        if (e[0] === 'c') el.click();
        else if (e[0] === 's') el.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
        else if (e[0] === 'i') el.dispatchEvent(new Event('input', { bubbles: true }));
      });
      rails.forEach(function (b, i) { setTimeout(function () { b.click(); }, 60 + i * 450); });
      /* Round 15: the pressed look a tapped chip or the search button got while this script was on its way goes now */
      $$('[data-hv-wait]').forEach(function (x) { x.removeAttribute('data-hv-wait'); });
    });
  }
/*@r10end*/
/*@r10*/
  /* Round 15: the reviews in columns: every card shown takes the tallest shown card's height, so the rows line up.
     Measured when the reviews come near the screen, again after "Show more" and when the width changes. */
  $$('.rwall').forEach(function (rw) {
    var mq = window.matchMedia ? matchMedia('(min-width:641px)') : null, t = 0;
    function eq() {
      if (!mq || !mq.matches) { rw.style.setProperty('--hv-rch', '0px'); return; }
      rw.style.setProperty('--hv-rch', '0px');
      var h = 0; $$('.rcard', rw).forEach(function (c) { if (c.offsetParent) h = Math.max(h, c.offsetHeight); });
      if (h) rw.style.setProperty('--hv-rch', h + 'px');
    }
    function later() { clearTimeout(t); t = setTimeout(eq, 120); }
    if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); eq(); } }, { rootMargin: '900px 0px' }); io.observe(rw); } else eq();
    window.addEventListener('resize', later, { passive: true });
    var more = rw.parentNode.querySelector('[data-rwall-more]'); if (more) more.addEventListener('click', function () { setTimeout(eq, 0); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
  });
/*@r10end*/
/*@r10*//*@r10else*/  /* ---------- Coverage map ----------
     The map's shapes and city dots come from /assets/hv-map.json (the page's loader puts the shapes in before this runs);
     the dots are drawn when the map nears the screen. They are for the mouse; each town is also in the
     state panel. The map is one Tab stop (the selected state); arrow keys move between states, Enter or Space selects
     (local.js). The focused state gets a 3px orange outline drawn on top of its neighbours. */
  var SVGNS = 'http://www.w3.org/2000/svg';
  $$('[data-hv-dots]').forEach(function (g) {
    var svg = g.ownerSVGElement, rows = window.HV_MAP && window.HV_MAP.dots;
    if (!rows) return;
    function draw() {
      var sel = svg.querySelector('.map__st.sel'), ab = sel ? sel.getAttribute('data-ab') : '', frag = document.createDocumentFragment();
      rows.forEach(function (c) {
        var a = document.createElementNS(SVGNS, 'a');
        a.setAttribute('href', c[0]); a.setAttribute('class', 'map__city' + (c[1] === ab ? ' in' : '')); a.setAttribute('data-in', c[1]);
        a.setAttribute('tabindex', '-1'); a.setAttribute('aria-hidden', 'true');
        a.innerHTML = '<circle cx="' + c[3] + '" cy="' + c[4] + '" r="9" class="map__hit"/><circle cx="' + c[3] + '" cy="' + c[4] + '" r="3.4"/><title>' + esc(c[2]) + '</title>';
        frag.appendChild(a);
      });
      g.appendChild(frag);
    }
    if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); draw(); } }, { rootMargin: '600px 0px' }); io.observe(svg); }
    else draw();
  });
  $$('[data-map] svg').forEach(function (svg) {
    var sts = $$('.map__st.on', svg);
    if (!sts.length) return;
    var mid = sts.map(function (s) { var b = s.getBBox(); return [b.x + b.width / 2, b.y + b.height / 2]; });
    var ring = null;
    function stop(s) { sts.forEach(function (x) { x.setAttribute('tabindex', x === s ? '0' : '-1'); }); }
    function unring() { if (ring) { ring.remove(); ring = null; } }
    function draw(s) {
      unring();
      ring = document.createElementNS(SVGNS, 'g'); ring.setAttribute('class', 'hv-mapring'); ring.setAttribute('aria-hidden', 'true');
      ['hv-mapring__h', 'hv-mapring__o'].forEach(function (c) { var p = document.createElementNS(SVGNS, 'path'); p.setAttribute('d', s.getAttribute('d')); p.setAttribute('class', c); ring.appendChild(p); });
      svg.appendChild(ring);
    }
    /* Nearest state in the arrow's direction, measured between the states' centres */
    function next(i, dx, dy) {
      var best = -1, bs = Infinity, o = mid[i];
      mid.forEach(function (m, j) {
        if (j === i) return;
        var x = m[0] - o[0], y = m[1] - o[1], along = x * dx + y * dy, across = Math.abs(x * dy - y * dx);
        if (along <= 0) return;
        var sc = along + across * 2;
        if (sc < bs) { bs = sc; best = j; }
      });
      return best;
    }
    var KEYS = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
    sts.forEach(function (s, i) {
      s.addEventListener('keydown', function (e) {
        var j = -1;
        if (KEYS[e.key]) j = next(i, KEYS[e.key][0], KEYS[e.key][1]);
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = sts.length - 1;
        else return;
        e.preventDefault();
        if (j < 0) return;
        stop(sts[j]); sts[j].focus();
      });
      s.addEventListener('focus', function () { stop(s); var kb = true; try { kb = s.matches(':focus-visible'); } catch (err) {} if (kb) draw(s); });
      s.addEventListener('blur', unring);
    });
    /* When the selection changes another way (a click, the state list, the visitor's own state), the Tab stop follows it */
    var mo = new MutationObserver(function () { if (svg.contains(document.activeElement)) return; var sel = svg.querySelector('.map__st.on[aria-pressed="true"]'); if (sel) stop(sel); });
    sts.forEach(function (s) { mo.observe(s, { attributes: true, attributeFilter: ['aria-pressed'] }); });
  });
/*@r10end*/})();
