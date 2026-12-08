/* Southern Garage Co. — the local layer: where the visitor is, the live slab forecast, the coverage map, the hero callouts,
   the build-update phone and the quote checklist. No dependencies. window.SG_PLACES / SG_STATES / SG_HQ are written above this by build.mjs. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var P = (window.SG_PLACES || []).map(function (a) { return { key: a[0], name: a[1], ab: a[2], lat: a[3], lon: a[4], grid: a[5], county: a[6], rain: a[7], frz: a[8], hot: a[9] }; });
  var byKey = {}; P.forEach(function (p) { byKey[p.key] = p; });
  var ST = window.SG_STATES || {}, calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var store = function (k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };
  function miles(a, b, c, d) { var r = Math.PI / 180, x = (d - b) * r * Math.cos(((a + c) / 2) * r), y = (c - a) * r; return Math.sqrt(x * x + y * y) * 3959; }
  function nearest(lat, lon, ab) { var best = null, bd = 1e9; P.forEach(function (p) { if (ab && p.ab !== ab) return; var d = miles(lat, lon, p.lat, p.lon); if (d < bd) { bd = d; best = p; } }); return best && { p: best, mi: bd }; }

  /* ---- Where is the visitor? ?near= or ?st= in the address wins, then a saved answer, then an approximate lookup from the connection.
     Only the nearest city we have a page for is kept; no coordinates are stored. Outside our 16 states it resolves to nothing. ---- */
  var waiting = [], loc, started = false;
  function done(v) { loc = v || null; waiting.forEach(function (f) { f(loc); }); waiting = []; }
  function where(cb) {
    if (loc !== undefined) return cb(loc);
    waiting.push(cb); if (started) return; started = true;
    var q = new URLSearchParams(location.search), near = q.get('near'), st = (q.get('st') || '').toUpperCase();
    if (near && byKey[near]) return done({ p: byKey[near], label: byKey[near].name + ', ' + byKey[near].ab });
    if (ST[st]) { var f = P.filter(function (p) { return p.ab === st; })[0]; if (f) return done({ p: f, label: ST[st].n }); }
    var s = store('sg_loc');
    if (s && Date.now() - s.t < 6048e5) return done(s.k && byKey[s.k] ? { p: byKey[s.k], label: s.l } : null);
    var ctl = window.AbortController ? new AbortController() : null, to = setTimeout(function () { if (ctl) ctl.abort(); }, 3500);
    fetch('https://get.geojs.io/v1/ip/geo.json', ctl ? { signal: ctl.signal } : {}).then(function (r) { return r.json(); }).then(function (g) {
      clearTimeout(to);
      var lat = parseFloat(g.latitude), lon = parseFloat(g.longitude), out = null;
      if (g.country_code === 'US' && isFinite(lat) && isFinite(lon)) {
        var ab = Object.keys(ST).filter(function (k) { return ST[k].n === g.region; })[0], n = ab && nearest(lat, lon, ab);
        if (n) out = { p: n.p, label: (g.city && n.mi < 90 ? g.city : n.p.name) + ', ' + ab };
      }
      store('sg_loc', { t: Date.now(), k: out && out.p.key, l: out && out.label }); done(out);
    }).catch(function () { clearTimeout(to); done(null); });
  }

  /* ---- Slab forecast: National Weather Service 7-day forecast, graded for pouring concrete ---- */
  var DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], DAYL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function grade(d) {
    var w = d.pop >= 60 ? ['hold', 'Rain likely'] : d.hi < 40 ? ['hold', 'Too cold'] : d.lo != null && d.lo <= 25 ? ['hold', 'Hard freeze']
      : d.pop >= 30 ? ['watch', 'Rain chance'] : d.lo != null && d.lo <= 32 ? ['watch', 'Night freeze'] : d.hi < 50 ? ['watch', 'Slow cure'] : d.hi >= 93 ? ['watch', 'Dawn pour'] : d.wind >= 20 ? ['watch', 'Windy'] : ['go', 'Pour day'];
    d.g = w[0]; d.why = w[1]; return d;
  }
  function days(periods) {
    var out = [];
    for (var i = 0; i < periods.length && out.length < 6; i++) {
      var a = periods[i], b = periods[i + 1]; if (!a.isDaytime) continue;
      var t = new Date(a.startTime), wind = Math.max.apply(null, (String(a.windSpeed).match(/\d+/g) || [0]).map(Number));
      out.push(grade({ dow: t.getDay(), today: !out.length && /today|this/i.test(a.name), hi: a.temperature, lo: b && !b.isDaytime ? b.temperature : null, pop: (a.probabilityOfPrecipitation && a.probabilityOfPrecipitation.value) || 0, wind: wind, sky: a.shortForecast }));
    }
    return out;
  }
  var wxCache = {};
  function forecast(grid) {
    if (wxCache[grid]) return wxCache[grid];
    var key = 'sg_wx_' + grid, hit = null; try { hit = JSON.parse(sessionStorage.getItem(key)); } catch (e) {}
    if (hit && Date.now() - hit.t < 18e5) return (wxCache[grid] = Promise.resolve(hit));
    var snap = (window.SG_WX_SNAP || {})[grid];
    return (wxCache[grid] = fetch('https://api.weather.gov/gridpoints/' + grid + '/forecast', { headers: { Accept: 'application/geo+json' } }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
      var o = { t: Date.now(), d: days(j.properties.periods), up: j.properties.updateTime || j.properties.updated }; if (!o.d.length) throw 0;
      try { sessionStorage.setItem(key, JSON.stringify(o)); } catch (e) {} return o;
    }).catch(function () { if (snap) return snap; throw 0; }));
  }
  function callLine(d, where) {
    var i = -1; d.some(function (x, k) { if (x.g === 'go') { i = k; return true; } });
    if (i < 0) return 'No clear pour day in the next ' + d.length + ' days near ' + where + '. We watch the forecast and pick the window with you.';
    return d[i].today ? 'Today is a good day to pour in ' + where + '.' : 'Next good pour day near ' + where + ': <b>' + DAYL[d[i].dow] + '</b>.';
  }
  function stamp(o) { var t = new Date(o.up || o.t), s = isNaN(t) ? '' : t.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); return (o.snap ? 'National Weather Service forecast, saved ' : 'National Weather Service forecast, updated ') + s + '.'; }
  function paintWx(el, grid, label) {
    var list = $('[data-wx-days]', el), call = $('[data-wx-call]', el), pl = $('[data-wx-place]', el), mini = el.hasAttribute('data-wx-mini');
    if (pl) pl.textContent = label;
    forecast(grid).then(function (o) {
      var d = mini ? o.d.slice(0, 3) : o.d;
      list.innerHTML = d.map(function (x) { return '<li class="wx__d is-' + x.g + '"><b>' + (x.today ? 'Today' : DAY[x.dow]) + '</b><i></i><span class="n">' + x.hi + '°' + (x.lo != null && !mini ? '<small>' + x.lo + '°</small>' : '') + '</span><em>' + x.why + '</em>' + (mini ? '' : '<u class="n">' + x.pop + '% rain</u>') + '</li>'; }).join('');
      if (call) call.innerHTML = callLine(o.d, label.split(',')[0]);
      var st = $('[data-wx-stamp]', el); if (st) st.textContent = stamp(o);
      el.classList.add('is-live');
    }).catch(function () { if (call) call.textContent = 'The forecast is not loading right now. Call us and we will look at the week with you.'; el.classList.add('is-off'); });
  }
  $$('[data-wx]').forEach(function (el) {
    var geo = el.getAttribute('data-wx-geo'), grid = el.getAttribute('data-grid'), label = el.getAttribute('data-wx-label');
    if (!geo) return paintWx(el, grid, label);
    where(function (l) { if (l && (geo === '*' || geo === l.p.ab)) paintWx(el, l.p.grid, l.p.name + ', ' + l.p.ab); else paintWx(el, grid, label); });
  });

  /* ---- Local line under the hero: the visitor's nearest city, from the same NOAA numbers its page uses ---- */
  $$('[data-local]').forEach(function (el) {
    where(function (l) {
      if (!l) return; var p = l.p, set = function (k, v) { var n = $('[data-l=' + k + ']', el); if (n) n.textContent = v; };
      set('kick', 'Building near'); set('place', l.label); set('county', p.county); set('rain', p.rain); set('frz', p.frz); set('hot', p.hot);
      var a = $('[data-l=link]', el); if (a) { a.setAttribute('href', a.getAttribute('href').replace(window.SG_HQ, p.key)); $('span', a).textContent = p.name + ' page'; }
      el.classList.add('is-geo');
    });
  });
  $$('[data-geo-text]').forEach(function (el) { where(function (l) { if (l) el.textContent = el.getAttribute('data-geo-text').replace('{place}', l.label).replace('{state}', ST[l.p.ab].n); }); });

  /* ---- Coverage map ---- */
  $$('[data-map]').forEach(function (root) {
    var sts = $$('.map__st.on', root), panels = $$('[data-panel]', root), sel = $('[data-map-pick]', root), svg = $('svg', root);
    function pick(ab, quiet) {
      if (!ST[ab]) return;
      sts.forEach(function (s) { var on = s.getAttribute('data-ab') === ab; s.classList.toggle('sel', on); s.setAttribute('aria-pressed', on); });
      $$('[data-lb]', root).forEach(function (t) { t.classList.toggle('sel', t.getAttribute('data-lb') === ab); });
      $$('[data-in]', root).forEach(function (c) { c.classList.toggle('in', c.getAttribute('data-in') === ab); });
      panels.forEach(function (p) { p.classList.toggle('on', p.getAttribute('data-panel') === ab); });
      if (sel) sel.value = ab; if (!quiet) root.classList.add('is-touched');
    }
    sts.forEach(function (s) {
      s.addEventListener('click', function () { pick(s.getAttribute('data-ab')); });
      s.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(s.getAttribute('data-ab')); } });
      s.addEventListener('pointerenter', function () { var t = $('[data-lb="' + s.getAttribute('data-ab') + '"]', root); if (t) t.classList.add('hov'); });
      s.addEventListener('pointerleave', function () { var t = $('[data-lb="' + s.getAttribute('data-ab') + '"]', root); if (t) t.classList.remove('hov'); });
    });
    if (sel) sel.addEventListener('change', function () { pick(sel.value); });
    document.addEventListener('sg:state', function (e) { pick(e.detail); });
    pick(root.getAttribute('data-map') || 'AL', true);
    if (!root.getAttribute('data-map')) where(function (l) { if (l && !root.classList.contains('is-touched')) pick(l.p.ab, true); });
  });

  /* ---- Hero callouts: dots pinned to parts of the building in the photo. The photo is cropped to fill, so the dots are placed
     from the picture's own coordinates each time the frame changes size. They take turns opening until someone points at one. ---- */
  $$('[data-spots]').forEach(function (root) {
    var img = $('img', root.parentNode), spots = $$('.spot', root), timer = null, n = -1, touched = false;
    var ox = parseFloat(root.getAttribute('data-ox')) / 100, oy = parseFloat(root.getAttribute('data-oy')) / 100;
    function place() {
      var W = root.clientWidth, H = root.clientHeight, s = Math.max(W, H);   // the source photo is square
      spots.forEach(function (b) { var x = (W - s) * ox + (b.getAttribute('data-x') / 100) * s, y = (H - s) * oy + (b.getAttribute('data-y') / 100) * s;
        b.style.left = x + 'px'; b.style.top = y + 'px'; b.hidden = x < 90 || x > W - 24 || y < 130 || y > H - 24; b.classList.toggle('flip', x > W - 250); });
    }
    function open(i) { spots.forEach(function (b, k) { b.classList.toggle('on', k === i); }); }
    function stop() { touched = true; clearInterval(timer); }
    spots.forEach(function (b, i) { b.addEventListener('pointerenter', function () { stop(); open(i); }); b.addEventListener('focus', function () { stop(); open(i); }); b.addEventListener('click', function () { stop(); open(i); }); });
    root.addEventListener('pointerleave', function () { if (touched) open(-1); });
    place(); window.addEventListener('resize', place); if (img && !img.complete) img.addEventListener('load', place);
    root.classList.add('is-on');
    function turn() { var live = spots.filter(function (b) { return !b.hidden; }); if (!live.length) return; n++; if (n >= live.length) { clearInterval(timer); return open(-1); } open(spots.indexOf(live[n])); }   // one pass, then quiet
    if (!calm) setTimeout(function () { if (touched) return; turn(); timer = setInterval(turn, 2800); }, 1200);
  });

  /* ---- Build updates on a phone: the six steps arrive as notifications, one at a time, once the phone scrolls into view ---- */
  $$('[data-seq]').forEach(function (root) {
    var notes = $$('.nt', root), steps = $$('.seq__step', root), clock = $('[data-seq-clock]', root), date = $('[data-seq-date]', root), snd = $('[data-seq-sound]', root), again = $('[data-seq-again]', root);
    var timer = null, n = 0, sound = false, ac = null, ran = false;
    function tick() { var t = new Date(); if (clock) clock.textContent = t.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M/i, ''); if (date) date.textContent = t.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }); }
    tick(); setInterval(tick, 20000);
    function chime() { if (!sound) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); [[880, 0], [1318.5, .13]].forEach(function (f) { var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + f[1]; o.type = 'sine'; o.frequency.value = f[0]; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + .55); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + .6); }); } catch (e) {} }
    function show(k, quiet) { n = k; notes.forEach(function (x, i) { x.classList.toggle('on', i < k); x.classList.toggle('new', i === k - 1); }); steps.forEach(function (s, i) { s.classList.toggle('done', i < k - 1); s.classList.toggle('on', i === k - 1); }); if (k && !quiet) chime(); }
    function play() { clearInterval(timer); show(0, true); timer = setInterval(function () { if (n >= notes.length) return clearInterval(timer); show(n + 1); }, 1500); }
    steps.forEach(function (s, i) { s.addEventListener('click', function () { clearInterval(timer); show(i + 1); }); });
    if (again) again.addEventListener('click', play);
    if (snd) snd.addEventListener('click', function () { sound = !sound; snd.setAttribute('aria-pressed', sound); $('span', snd).textContent = sound ? 'Sound on' : 'Sound off'; if (sound) chime(); });
    if (calm || !('IntersectionObserver' in window)) return show(notes.length, true);
    new IntersectionObserver(function (es, io) { if (es[0].isIntersecting && !ran) { ran = true; io.disconnect(); play(); } }, { threshold: .45 }).observe($('.lock', root) || root);
  });

  /* ---- Quote checklist: each answered question ticks off one more thing the written quote covers. Reads the funnel's own progress bar. ---- */
  (function () {
    var bar = $('#sgq-bar'), items = $$('.qperks li'); if (!bar || !items.length || !('MutationObserver' in window)) return;
    function sync() { var pct = parseFloat(bar.style.width) || 20, k = pct >= 100 && $('.qdone') ? items.length : Math.round(pct / 20) - 1; items.forEach(function (li, i) { var was = li.classList.contains('on'); li.classList.toggle('on', i < k); if (!was && i < k) { li.classList.remove('pop'); void li.offsetWidth; li.classList.add('pop'); } }); }
    new MutationObserver(sync).observe(bar, { attributes: true, attributeFilter: ['style'] });
    var body = $('#sgq-body'); if (body) new MutationObserver(sync).observe(body, { childList: true });
    sync();
  })();
})();
