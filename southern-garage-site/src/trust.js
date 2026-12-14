// Trust page drafts. Inlined by src/trust.mjs. Without it every review and every question is on the page; these only filter.
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  // Reviews: star rating AND one "mentions" word group. Both come from the review data; nothing is added.
  var rv = $('[data-tr-reviews]');
  if (rv) {
    var tools = $('[data-tr-tools]'), live = $('[data-tr-live]'), cards = $$('[data-tr-r]', rv), on = { r: '', m: '' }, none = $('[data-tr-rnone]'), gt = $('[data-tr-gt]', rv), n = 0;
    var fits = function (c, k, v) { return k === 'r' ? (!v || c.getAttribute('data-tr-r') === v) : (!v || (' ' + c.getAttribute('data-tr-m') + ' ').indexOf(' ' + v + ' ') > -1); };
    // The Google tile takes what is left of the last row, at whatever number of columns the grid has
    var tile = function () {
      if (!gt) return;
      var cols = getComputedStyle(rv).gridTemplateColumns.split(' ').filter(Boolean).length || 1, left = n % cols;
      gt.hidden = n === 0;
      gt.style.gridColumn = cols === 1 ? 'auto' : left ? 'span ' + (cols - left) : '1 / -1';
    };
    // Each button's count is what it would show with the other filter as it is now; a choice that would show nothing is disabled
    var counts = function () {
      $$('[data-tr-f]', tools).forEach(function (b) {
        var k = b.getAttribute('data-tr-f'), o = k === 'r' ? 'm' : 'r', v = b.getAttribute('data-tr-v');
        var c = cards.filter(function (x) { return fits(x, k, v) && fits(x, o, on[o]); }).length;
        $('.n', b).textContent = c;
        b.disabled = c === 0 && b.getAttribute('aria-pressed') !== 'true';
      });
    };
    var show = function () {
      n = 0;
      cards.forEach(function (c) { var ok = fits(c, 'r', on.r) && fits(c, 'm', on.m); c.hidden = !ok; if (ok) n++; });
      tile(); counts();
      none.hidden = n > 0;
      // the box below says it on screen; the line stays for screen readers only, so it is not shown twice
      live.classList.toggle('sr', n === 0);
      live.textContent = n === 0 ? 'No review matches both of those filters. Use Clear filters to see all ' + cards.length + '.' : n === cards.length ? 'Showing all ' + n + ' reviews.' : 'Showing ' + n + ' of ' + cards.length + ' reviews.';
    };
    var set = function (k, v) { on[k] = v; $$('[data-tr-f="' + k + '"]', tools).forEach(function (x) { x.setAttribute('aria-pressed', String(x.getAttribute('data-tr-v') === v)); }); };
    $('[data-tr-reset]').addEventListener('click', function () { set('r', ''); set('m', ''); show(); var a = $('[data-tr-f="r"]', tools); if (a) a.focus(); });
    show(); live.textContent = '';
    tools.hidden = false;
    window.addEventListener('resize', tile);
    $$('[data-tr-f]', tools).forEach(function (b) {
      b.addEventListener('click', function () {
        set(b.getAttribute('data-tr-f'), b.getAttribute('data-tr-v'));
        show();
      });
    });
  }

  // FAQ: type to filter. Every word typed must appear in the question or its answer.
  var fq = $('[data-tr-faq]');
  if (fq) {
    var box = $('[data-tr-find]'), inp = $('input', box), clr = $('[data-tr-clear]', box), out = $('[data-tr-live]'), none = $('[data-tr-none]');
    var items = $$('details', fq).map(function (d) { return { d: d, t: d.textContent.toLowerCase().replace(/\s+/g, ' ') }; });
    var groups = $$('[data-tr-grp]', fq), toc = $$('[data-tr-toc]');
    var run = function () {
      var q = inp.value.toLowerCase().trim(), words = q ? q.split(/\s+/) : [], n = 0;
      items.forEach(function (it) { var ok = words.every(function (w) { return it.t.indexOf(w) > -1; }); it.d.hidden = !ok; if (ok) n++; });
      groups.forEach(function (g) {
        var k = $$('details', g).filter(function (d) { return !d.hidden; }).length, a = $('[data-tr-toc="' + g.id + '"]');
        g.hidden = k === 0;
        if (a) { a.classList.toggle('tr-off', k === 0); $('.n', a).textContent = k; }
      });
      clr.hidden = !q; none.hidden = n > 0;
      out.textContent = q ? (n === 1 ? '1 question matches.' : n + ' questions match.') : '';
    };
    box.hidden = false;
    inp.addEventListener('input', run);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Escape' && inp.value) { inp.value = ''; run(); } });
    clr.addEventListener('click', function () { inp.value = ''; run(); inp.focus(); });
    toc.forEach(function (a) { a.addEventListener('click', function () { if (a.classList.contains('tr-off')) { inp.value = ''; run(); } }); });
    // Phones: the chip row scrolls sideways; its edge fade and arrow go once it is scrolled to the end (trust.css)
    var nav = $('.tr-toc'), row = nav && $('ul', nav);
    if (row) { var edge = function () { nav.classList.toggle('tr-end', row.scrollLeft >= row.scrollWidth - row.clientWidth - 2); }; row.addEventListener('scroll', edge, { passive: true }); window.addEventListener('resize', edge); edge(); }
  }
})();
