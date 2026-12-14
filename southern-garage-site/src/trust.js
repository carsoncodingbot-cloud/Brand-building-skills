// Trust page drafts. Inlined by src/trust.mjs. Without it every review and every question is on the page; these only filter.
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  // Reviews: star rating AND one "mentions" word group. Both come from the review data; nothing is added.
  var rv = $('[data-tr-reviews]');
  if (rv) {
    var tools = $('[data-tr-tools]'), live = $('[data-tr-live]'), cards = $$('[data-tr-r]', rv), on = { r: '', m: '' };
    var show = function () {
      var n = 0;
      cards.forEach(function (c) {
        var ok = (!on.r || c.getAttribute('data-tr-r') === on.r) && (!on.m || (' ' + c.getAttribute('data-tr-m') + ' ').indexOf(' ' + on.m + ' ') > -1);
        c.hidden = !ok; if (ok) n++;
      });
      live.textContent = n === cards.length ? 'Showing all ' + n + ' reviews.' : 'Showing ' + n + ' of ' + cards.length + ' reviews.';
    };
    tools.hidden = false;
    $$('[data-tr-f]', tools).forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-tr-f'), v = b.getAttribute('data-tr-v');
        on[k] = v;
        $$('[data-tr-f="' + k + '"]', tools).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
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
  }
})();
