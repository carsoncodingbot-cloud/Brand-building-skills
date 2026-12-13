/* Home page drafts (/preview/ only). Size finder and site search, quiz handoff, open-now chip, layout filters and rail, search overlay.
   The search index (/assets/hv-search.json) is built from the same data the pages print, and is fetched the first time someone uses a search field.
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

  /* ---------- Quiz handoff ---------- */
  function handoff(o) {
    closeAll();
    var q = $('#sg-quote');
    if (!window.SGQ || !q) { location.href = '/#sg-quote'; return; }
    window.SGQ.preset(o);
    q.scrollIntoView({ behavior: BEH, block: 'start' });
    if (!q.hasAttribute('tabindex')) q.setAttribute('tabindex', '-1');
    q.focus({ preventScroll: true });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-hv-quote]');
    if (!b) return;
    e.preventDefault();
    try { handoff(JSON.parse(b.getAttribute('data-hv-quote'))); } catch (err) { location.href = '/#sg-quote'; }
  });

  /* ---------- Open now (Central Time), from the hours the site already lists ---------- */
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var SHORT = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  function hm(h) { var H = Math.floor(h), m = Math.round((h - H) * 60); return (H % 12 || 12) + (m ? ':' + (m < 10 ? '0' : '') + m : '') + (H < 12 ? 'am' : 'pm'); }
  function hours() {
    $$('[data-hv-hours]').forEach(function (el) {
      var H; try { H = JSON.parse(el.getAttribute('data-hv-hours')); } catch (e) { return; }
      var p; try { p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()); } catch (e) { return; }
      var g = {}; p.forEach(function (x) { g[x.type] = x.value; });
      var d = SHORT[g.weekday], t = (+g.hour % 24) + (+g.minute) / 60, open = H.d.indexOf(d) > -1 && t >= H.o && t < H.c, txt;
      if (open) txt = 'Open now · until ' + hm(H.c) + ' CT';
      else {
        var k = 0, nd = d;
        if (!(H.d.indexOf(d) > -1 && t < H.o)) { do { k++; nd = (d + k) % 7; } while (H.d.indexOf(nd) < 0 && k < 7); }
        txt = 'Closed now · opens ' + (k === 0 ? 'today' : k === 1 ? 'tomorrow' : DAYS[nd]) + ' at ' + hm(H.o) + ' CT';
      }
      el.setAttribute('data-st', open ? 'open' : 'shut');
      var s = $('[data-hv-hours-t]', el); if (s) s.textContent = txt;
    });
  }
  hours(); setInterval(hours, 60000);

  /* ---------- Search index (fetched once, on first use) ---------- */
  var IDX = null, loading = null;
  function load() {
    if (IDX) return Promise.resolve(IDX);
    if (!loading) loading = fetch('/assets/hv-search.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) { IDX = d; return d; });
    return loading;
  }

  /* Sizes, typed any way: 30x40, 30 x 40 x 12, 30 by 40, 30×40, 30' x 40', 40x30 */
  function parseSize(q) {
    var n = q.toLowerCase().replace(/[′'’‘]/g, ' ').replace(/["”“″]/g, ' ').replace(/\b(ft|feet|foot)\b/g, ' ').replace(/[×*]/g, 'x').replace(/\bby\b/g, 'x');
    var m = n.match(/(\d{1,3})\s*x\s*(\d{1,3})(?:\s*x\s*(\d{1,2}))?/) || n.match(/^\s*(\d{1,3})\s+(\d{1,3})(?:\s+(\d{1,2}))?\s*$/);
    if (m) { var a = +m[1], b = +m[2]; return { w: Math.min(a, b), l: Math.max(a, b), h: m[3] ? +m[3] : 0 }; }
    m = n.match(/^\s*(\d{1,3})\s*x?\s*$/);
    if (m) return { one: +m[1] };
    return null;
  }
  var norm = function (s) { return String(s).toLowerCase().replace(/[’']/g, '').replace(/&amp;/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim(); };
  var stem = function (t) { return t.length > 3 && /s$/.test(t) && !/ss$/.test(t) ? t.slice(0, -1) : t; };

  /* ---------- Result rows ---------- */
  function priceRow(list, carport) {
    return '<span class="hv-o__pr">' + list.map(function (p) { return '<span>' + esc(p[0] || (carport ? 'Carport only' : 'Building only')) + ' <b class="n">' + esc(p[1]) + '</b>\u00a0+\u00a0tax</span>'; }).join('') + '</span>';
  }
  function stdRow(s, big) {
    var q = JSON.stringify({ size: s[0] + 'x' + s[1] + 'x' + s[2] });
    return '<div class="hv-row" role="none"><a class="hv-o' + (big ? ' hv-o--big' : '') + '" role="option" href="/steel-buildings/' + esc(s[7]) + '/"><img class="hv-o__ph" src="' + esc(s[8]) + '" alt="" width="640" height="425" loading="lazy"><span class="hv-o__tx"><span class="hv-o__t n">' + sz(s[0], s[1], s[2]) + '</span><span class="hv-o__s">' + esc(s[3]) + ' · ' + xs(s[4]) + '</span>' +
      priceRow([['Building only', s[5]], ['Building + slab', s[6]]]) + '</span></a><button type="button" class="hv-o hv-o--q" role="option" data-hv-quote="' + esc(q) + '" aria-label="Get my exact price for a ' + s[0] + ' by ' + s[1] + '">Price it ' + ARROW + '</button></div>';
  }
  function layRow(y) {
    var o = { size: y[0] + 'x' + y[1] + 'x' + y[2] }; if (y[9]) o.building_type = 'Carport';
    return '<div class="hv-row" role="none"><a class="hv-o" role="option" href="' + esc(y[7]) + '"><img class="hv-o__ph hv-o__ph--l" src="' + esc(y[8]) + '" alt="" width="640" height="360" loading="lazy"><span class="hv-o__tx"><span class="hv-o__t">' + xs(y[3]) + ' · ' + esc(y[4]) + '</span><span class="hv-o__s">' + xs(y[5]) + '</span>' + priceRow(y[6], y[9]) + '</span></a><button type="button" class="hv-o hv-o--q" role="option" data-hv-quote="' + esc(JSON.stringify(o)) + '" aria-label="Get my exact price for this ' + (y[9] ? 'carport' : 'layout') + '">Price it ' + ARROW + '</button></div>';
  }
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
  function group(label, rows, cls) { return rows.length ? '<div class="hv-gr' + (cls ? ' ' + cls : '') + '" role="group" aria-label="' + esc(label) + '"><p class="hv-gr__h" aria-hidden="true">' + esc(label) + '</p>' + rows.join('') + '</div>' : ''; }
  function sugGroup(d, label) { return group(label || 'Try one', d.q.map(function (s) { return '<button type="button" class="hv-o hv-o--sug" role="option" data-hv-fill="' + esc(s) + '">' + esc(s) + '</button>'; }), 'hv-gr--sug'); }
  function foot(d, std, lay) {
    var t = [d.line];
    if (std) t.push('Size prices effective ' + d.pd + '.');
    if (lay) t.push('Layout and carport prices are for the building only, effective ' + d.ld + '.');
    t.push('Every price is plus tax.');
    return t.join(' ');
  }

  /* Returns { msg, html, foot, n } */
  function search(d, raw) {
    var q = raw.trim();
    if (!q) return { msg: '<p>Type a size, like <b>30x40</b>, to see its price. Or a town, or a word like <b>slab</b>.</p>', html: sugGroup(d), foot: '', n: 0, empty: true };
    var p = parseSize(q);
    if (p && p.w) return sizeSearch(d, p);
    if (p && p.one) {
      var hits = d.s.filter(function (s) { return s[0] === p.one || s[1] === p.one; });
      if (hits.length) return { msg: '<p>Sizes with a <b>' + p.one + '′</b> side. Type both sides, like <b>' + hits[0][0] + 'x' + hits[0][1] + '</b>.</p>', html: group('Standard sizes', hits.map(function (s) { return stdRow(s); })), foot: foot(d, true, false), n: hits.length };
    }
    return wordSearch(d, q);
  }
  function sizeSearch(d, p) {
    var w = p.w, l = p.l, h = p.h, tag = sz(w, l, h);
    var std = d.s.filter(function (s) { return s[0] === w && s[1] === l; })[0];
    var key = w + '×' + l + '×';
    var lays = d.y.filter(function (y) { return (y[0] === w && y[1] === l) || y[3].indexOf(key) > -1; })
      .sort(function (a, b) { return (b[2] === h) - (a[2] === h) || a[9] - b[9]; });
    var html = '', msg, n = 0;
    if (std) {
      msg = '<p><b class="n">' + sz(w, l) + '</b> is one of our standard sizes. Here is its typical price.</p>';
      if (h && h !== std[2]) msg += '<p>That price is for <b>' + std[2] + '′ walls</b>. For ' + h + '′ walls, ask for them in your written quote.</p>';
      html += group('Standard size', [stdRow(std, true)]); n++;
      if (lays.length) { html += group('Layouts on this footprint', lays.map(layRow)); n += lays.length; }
      return { msg: msg, html: html, foot: foot(d, true, !!lays.length), n: n };
    }
    var near = d.s.slice().sort(function (a, b) { return Math.hypot(a[0] - w, a[1] - l) - Math.hypot(b[0] - w, b[1] - l); }).slice(0, 3);
    var quote = '<button type="button" class="hv-o hv-o--q hv-o--wide" role="option" data-hv-quote="' + esc(JSON.stringify({ size: w + 'x' + l + (h ? 'x' + h : '') })) + '"><span>Get a written quote for a <span class="hv-nw">' + tag + '</span></span>' + ARROW + '</button>';
    if (lays.length) {
      msg = '<p><b class="n">' + tag + '</b> is not one of our standard sizes, but it is on our layout price list.</p>';
      html += group('Priced layouts', lays.map(layRow)); n += lays.length;
      html += group('Closest standard sizes', near.map(function (s) { return stdRow(s); })); n += near.length;
      return { msg: msg, html: html, foot: foot(d, true, true), n: n };
    }
    msg = '<p><b class="n">' + tag + '</b> is not on our price list, so we can’t show you a price for it here.</p><p>We can still quote it. Or look at the closest sizes we list.</p>';
    html += group('Your size', [quote]) + group('Closest sizes with a price', near.map(function (s) { return stdRow(s); }));
    return { msg: msg, html: html, foot: foot(d, true, false), n: near.length + 1 };
  }
  var GROUPS = [['p', 'With a price', 6], ['t', 'Building types', 3], ['c', 'Towns', 5], ['s', 'States', 3], ['k', 'Pages', 4], ['b', 'Guides', 4]];
  function wordSearch(d, q) {
    var toks = norm(q).split(' ').filter(function (t) { return t.length >= 2; }).map(stem);
    if (!toks.length) return none(d, q);
    var whole = norm(q);
    var items = [];
    d.s.forEach(function (s) { items.push({ g: 'p', t: s[3] + ' ' + s[0] + 'x' + s[1], k: 'garage building size ' + s[4], row: function () { return stdRow(s); }, std: 1 }); });
    d.y.forEach(function (y) { items.push({ g: 'p', t: y[4] + ' ' + y[3].replace(/×/g, 'x'), k: y[10] + ' ' + y[5], row: function () { return layRow(y); }, lay: 1 }); });
    d.g.forEach(function (g) { items.push({ g: g[0], t: g[1], k: g[2] + ' ' + g[4], row: function () { return pageRow(g); } }); });
    var res = [];
    items.forEach(function (it) {
      var t = norm(it.t), k = norm(it.k), words = t.split(' '), sc = 0;
      for (var i = 0; i < toks.length; i++) {
        var tk = toks[i];
        if (t.indexOf(tk) === 0) sc += 40;
        else if (words.some(function (w) { return w.indexOf(tk) === 0; })) sc += 25;
        else if (t.indexOf(tk) > -1) sc += 15;
        else if (k.indexOf(tk) > -1) sc += 6;
        else return;
      }
      if (t.indexOf(whole) > -1) sc += 30;
      res.push({ it: it, sc: sc - t.length / 100 });
    });
    if (!res.length) return none(d, q);
    res.sort(function (a, b) { return b.sc - a.sc; });
    var html = '', n = 0, std = false, lay = false;
    GROUPS.forEach(function (G) {
      var rows = res.filter(function (r) { return r.it.g === G[0]; }).slice(0, G[2]);
      rows.forEach(function (r) { if (r.it.std) std = true; if (r.it.lay) lay = true; });
      n += rows.length;
      html += group(G[1], rows.map(function (r) { return r.it.row(); }));
    });
    return { msg: '', html: html, foot: std || lay ? foot(d, std, lay) : '', n: n };
  }
  function none(d, q) {
    return { msg: '<p>Nothing matched <b>“' + esc(q) + '”</b>.</p><p>Try a size like 30x40, a town name, or a word like slab or carport. Or call <a class="o" href="' + esc(d.telHref) + '">' + esc(d.tel) + '</a> and ask a person.</p>', html: sugGroup(d, 'Try one of these'), foot: '', n: 0, none: true };
  }

  /* ---------- One search field (combobox + listbox) ---------- */
  var finders = [];
  function closeAll() { finders.forEach(function (f) { f.close(); }); closeOv(); }
  $$('[data-hv-finder]').forEach(function (root) {
    var id = root.getAttribute('data-hv-finder');
    var inp = $('.hv-find__in', root), pop = $('[data-hv-pop]', root), lb = $('[role=listbox]', root), msg = $('[data-hv-msg]', root), ft = $('[data-hv-foot]', root), live = $('[data-hv-live]', root), clr = $('[data-hv-clear]', root), go = $('[data-hv-go]', root);
    var ov = root.classList.contains('hv-find--ov'), hero = root.classList.contains('hv-find--hero');
    var opts = [], act = -1, open = false, timer = null, liveT = null;
    function setOpen(v) {
      open = v; inp.setAttribute('aria-expanded', v ? 'true' : 'false');
      if (!ov) pop.hidden = !v;
      if (!v) setAct(-1);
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
    function fit() {
      var vh = window.visualViewport ? visualViewport.height : innerHeight, ob = $('.obar') ? 64 : 16;
      var top = (ov ? pop : root.querySelector('.hv-find__box')).getBoundingClientRect()[ov ? 'top' : 'bottom'] + (ov ? 0 : 12);
      pop.style.setProperty('--hv-maxh', Math.max(240, vh - top - ob) + 'px');
    }
    function paint(r) {
      msg.innerHTML = r.msg; lb.innerHTML = r.html; lb.hidden = !r.html;
      ft.textContent = r.foot; ft.hidden = !r.foot;
      opts = $$('[role=option]', lb);
      opts.forEach(function (o, i) { o.id = id + '-o' + i; o.setAttribute('tabindex', '-1'); o.setAttribute('aria-selected', 'false'); });
      act = -1; inp.removeAttribute('aria-activedescendant'); pop.scrollTop = 0;
      clearTimeout(liveT);
      liveT = setTimeout(function () { live.textContent = r.empty ? '' : r.none ? 'No results.' : r.n + (r.n === 1 ? ' result.' : ' results.'); }, 500);
    }
    function run() {
      var v = inp.value;
      clr.hidden = !v;
      if (!v && hero && !ov) { setOpen(false); return; }
      load().then(function (d) { if (inp.value !== v) return; paint(search(d, v)); setOpen(true); fit(); })
        .catch(function () { msg.innerHTML = '<p>Search didn’t load. <a class="o" href="/sizes-and-prices/">See all sizes and prices</a>.</p>'; lb.innerHTML = ''; opts = []; ft.hidden = true; setOpen(true); });
    }
    /* Bring the field up under the header so the results have room: always on a phone, and on a big screen when they would fall below the fold. */
    function lift() {
      if (ov) return;
      var hdr = $('.hdr'), hh = hdr ? hdr.getBoundingClientRect().height : 0, box = root.querySelector('.hv-find__box').getBoundingClientRect();
      if (innerWidth > 900 && box.bottom + 340 < innerHeight) return;
      var y = box.top + scrollY - hh - 16;
      if (Math.abs(scrollY - y) > 8) window.scrollTo({ top: y, behavior: BEH });
      setTimeout(fit, RM ? 0 : 400);
    }
    inp.addEventListener('focus', function () { load().catch(function () {}); lift(); if (!open) run(); });
    inp.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(run, 60); });
    inp.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k === 'ArrowDown') { e.preventDefault(); if (!open) { run(); return; } setAct(act + 1 < opts.length ? act + 1 : act); }
      else if (k === 'ArrowUp') { e.preventDefault(); if (open) setAct(act > 0 ? act - 1 : -1); }
      else if (k === 'Enter') { e.preventDefault(); if (!open) { run(); return; } var o = opts[act] || opts[0]; if (o) o.click(); }
      else if (k === 'Escape') { if (open && !ov) { e.preventDefault(); e.stopPropagation(); setOpen(false); } else if (inp.value) { e.preventDefault(); e.stopPropagation(); inp.value = ''; run(); } }
      else if (k === 'Tab' && !ov) setOpen(false);
      else if (k === 'Home' || k === 'End') setAct(-1);
    });
    clr.addEventListener('click', function () { inp.value = ''; inp.focus(); run(); });
    if (go) go.addEventListener('click', function () { inp.focus(); if (inp.value) run(); });
    pop.addEventListener('mousedown', function (e) { if (e.target.closest('button')) e.preventDefault(); });
    pop.addEventListener('mousemove', function (e) { var o = e.target.closest('[role=option]'); if (o && opts.indexOf(o) !== act) setAct(opts.indexOf(o)); });
    pop.addEventListener('click', function (e) {
      var f = e.target.closest('[data-hv-fill]');
      if (f) { e.preventDefault(); inp.value = f.getAttribute('data-hv-fill'); inp.focus(); run(); }
    });
    document.addEventListener('pointerdown', function (e) { if (open && !ov && !root.contains(e.target)) setOpen(false); });
    if (window.visualViewport) visualViewport.addEventListener('resize', function () { if (open) fit(); });
    var api = { root: root, inp: inp, run: run, close: function () { if (!ov) setOpen(false); }, fill: function (v) { inp.value = v; inp.focus(); run(); } };
    finders.push(api);
  });
  /* Chips outside a search box fill the right one */
  document.addEventListener('click', function (e) {
    var c = e.target.closest && e.target.closest('[data-hv-fill]');
    if (!c || c.closest('[data-hv-pop]')) return;
    e.preventDefault();
    var fid = c.getAttribute('data-hv-for'), f = finders.filter(function (x) { return fid ? x.root.getAttribute('data-hv-finder') === fid : x.root.contains(c); })[0] || finders[0];
    if (f) f.fill(c.getAttribute('data-hv-fill'));
  });

  /* ---------- Search overlay (draft C) ---------- */
  var OV = $('[data-hv-ov]'), opener = null;
  function openOv(from) {
    if (!OV || !OV.hidden) return;
    opener = from || document.activeElement;
    OV.hidden = false; document.body.classList.add('hv-lock');
    $$('[data-hv-open]').forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
    var f = finders.filter(function (x) { return OV.contains(x.root); })[0];
    if (f) { f.inp.focus(); f.run(); }
  }
  function closeOv() {
    if (!OV || OV.hidden) return;
    OV.hidden = true; document.body.classList.remove('hv-lock');
    $$('[data-hv-open]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
    if (opener && opener.focus && document.contains(opener)) opener.focus();
  }
  if (OV) {
    $$('[data-hv-open]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); b.addEventListener('click', function () { openOv(b); }); });
    $$('[data-hv-close]', OV).forEach(function (b) { b.addEventListener('click', closeOv); });
    OV.addEventListener('click', function (e) { var a = e.target.closest('a[href]'); if (a && a.getAttribute('href').charAt(0) !== '#') closeOv(); });
    document.addEventListener('keydown', function (e) {
      if (OV.hidden) {
        var t = e.target, typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
        if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); openOv($('[data-hv-open]')); }
        return;
      }
      if (e.key === 'Escape') { e.preventDefault(); closeOv(); return; }
      if (e.key === 'Tab') {
        var f = $$('button:not([hidden]), input, a[href]', OV).filter(function (x) { return x.tabIndex >= 0 && x.offsetParent !== null; });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ---------- Draft D: pick a type, the quiz opens on the size step ---------- */
  $$('[data-hv-type]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      $$('[data-hv-type]').forEach(function (x) { x.classList.toggle('is-on', x === a); });
      var pk = $('[data-hv-picked]'), pt = $('[data-hv-picked-t]');
      if (pk && pt) { pt.textContent = a.getAttribute('data-hv-type-name'); pk.hidden = false; }
      handoff({ building_type: a.getAttribute('data-hv-type') });
    });
  });

  /* ---------- Draft B: layout filter and "show all" ---------- */
  $$('[data-hv-lgrid]').forEach(function (grid) {
    var sec = grid.closest('section'), more = $('[data-hv-lmore]', sec), btns = $$('[data-hv-filter]', sec), all = false;
    function apply(f) {
      $$('.hv-lc', grid).forEach(function (c) { c.hidden = !!f && c.getAttribute('data-hv-g') !== f; });
      grid.classList.toggle('hv-lgrid--cut', !f && !all);
      if (more) more.parentNode.hidden = !!f || all;
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); apply(b.getAttribute('data-hv-filter')); }); });
    if (more) more.addEventListener('click', function () { all = true; apply(''); var c = $$('.hv-lc', grid)[6]; var l = c && $('h3 a', c); if (l) l.focus(); });
  });

  /* ---------- Rails: arrows scroll a card-width at a time; hidden when there is nothing to scroll ---------- */
  $$('[data-hv-rail-track]').forEach(function (tr) {
    var sec = tr.closest('section'), nav = $('[data-hv-railnav]', sec), bs = $$('[data-hv-rail]', sec);
    function upd() {
      var max = tr.scrollWidth - tr.clientWidth - 2;
      if (nav) nav.style.visibility = max > 0 ? '' : 'hidden';
      bs.forEach(function (b) { b.disabled = +b.getAttribute('data-hv-rail') < 0 ? tr.scrollLeft <= 2 : tr.scrollLeft >= max; });
    }
    bs.forEach(function (b) { b.addEventListener('click', function () { var c = tr.firstElementChild; var step = c ? c.getBoundingClientRect().width + 24 : tr.clientWidth * .8; tr.scrollBy({ left: step * +b.getAttribute('data-hv-rail'), behavior: BEH }); }); });
    tr.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd); upd();
  });
})();
