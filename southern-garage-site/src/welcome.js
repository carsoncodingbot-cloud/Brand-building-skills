/* Welcome pages (Facebook form leads). Nothing here sends a lead anywhere: the visitor already gave their details on Facebook.
   The "text us" buttons open the visitor's own Messages app with a message already written, so their pick lands in the
   same text thread as their phone number. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var SMS = '__SMS__', BASE = 'Hi, I just sent in a request on Facebook.';

  function words(el) {
    var own = el.getAttribute('data-wl-msg'); if (own) return BASE + ' ' + own;
    var root = el.closest('[data-wl-root]'); if (!root) return BASE;
    var size = el.getAttribute('data-wl-size') || root.getAttribute('data-wl-size'), kind = el.getAttribute('data-wl-kind') || root.getAttribute('data-wl-kind'), note = root.getAttribute('data-wl-note'), t = BASE;
    if (size) t += ' I am looking at the ' + size + (kind === 'slab' ? ', building + slab.' : kind === 'only' ? ', building only.' : '.');
    if (note) t += ' ' + note;
    return t;
  }
  function wire(el) { el.setAttribute('href', SMS + '?&body=' + encodeURIComponent(words(el))); }
  function rewire(scope) { $$('[data-wl-sms]', scope || document).forEach(wire); }
  rewire();
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-wl-sms]'); if (a) wire(a); }, true);

  /* The state names under the hero open that state on the coverage map (the map listens for sg:state). */
  $$('[data-wl-st]').forEach(function (a) { a.addEventListener('click', function () { document.dispatchEvent(new CustomEvent('sg:state', { detail: a.getAttribute('data-wl-st') })); }); });

  /* ZIP check: the shared checker ends a "yes" with a link to the price quiz. This visitor already asked for a price,
     so here that link becomes a text to us with the ZIP in it. This script runs before the shared one, so it waits a
     tick for the shared handler to write its answer. */
  $$('form[data-zip]').forEach(function (f) {
    f.addEventListener('submit', function () {
      setTimeout(function () {
        var root = f.closest('[data-zip-main]') || f.parentNode, a = $('.zip__res a[href$="#sg-quote"]', root), z = ($('input', f).value || '').trim();
        if (!a || !/^\d{5}$/.test(z)) return;
        a.setAttribute('data-wl-sms', ''); a.setAttribute('data-wl-msg', 'My ZIP is ' + z + '.'); a.textContent = 'Text us my ZIP \u2192'; wire(a);
      }, 0);
    });
  });

  /* Tabs: one panel on screen at a time (the price board and the bundle choice). */
  $$('[data-wl-tabs]').forEach(function (root) {
    var tabs = $$('[data-wl-tab]', root), pans = $$('[data-wl-panel]', root);
    function show(slug, focus) {
      tabs.forEach(function (t) { var on = t.getAttribute('data-wl-tab') === slug; t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); if (on && t.scrollIntoView && t.parentNode.scrollWidth > t.parentNode.clientWidth) t.parentNode.scrollTo({ left: t.offsetLeft - 16, behavior: 'smooth' }); });
      pans.forEach(function (p) { var on = p.getAttribute('data-wl-panel') === slug; p.hidden = !on; if (on) root.setAttribute('data-wl-size', p.getAttribute('data-wl-name')); });
      rewire(root);
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { show(t.getAttribute('data-wl-tab')); });
      t.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0; if (!d) return; e.preventDefault(); show(tabs[(i + d + tabs.length) % tabs.length].getAttribute('data-wl-tab'), true); });
    });
    $$('[data-wl-opt]', root).forEach(function (o) { o.addEventListener('click', function () { var k = o.getAttribute('data-wl-opt'); root.setAttribute('data-wl-kind', k); $$('[data-wl-opt]', root).forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-wl-opt') === k ? 'true' : 'false'); }); rewire(root); }); });
  });

  /* Three questions. The answers stay on this page until the visitor chooses to text them. */
  $$('[data-wl-quiz]').forEach(function (root) {
    var steps = $$('[data-wl-step]', root), bar = $('[data-wl-bar]', root), count = $('[data-wl-count]', root), ans = {}, at = 0;
    var SAY = { use: { cars: 'cars and trucks', shop: 'a workshop', gear: 'equipment or storage', biz: 'a business' }, slab: { yes: 'The slab is already poured.', no: 'I need the slab too.', unsure: 'Not sure about the slab yet.' }, pay: { cash: 'Paying all at once.', monthly: 'I would like monthly payments.', both: 'Show me both ways to pay.' } };
    function go(n) {
      at = n; steps.forEach(function (s, i) { s.hidden = i !== n; });
      var done = n >= steps.length - 1;
      if (bar) bar.style.width = (done ? 100 : Math.round((n / (steps.length - 1)) * 100)) + '%';
      if (count) count.textContent = done ? 'Your starting point' : 'Question ' + (n + 1) + ' of ' + (steps.length - 1);
      if (done) result();
      var h = $('h2', steps[n]); if (h && n) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    }
    function result() {
      root.setAttribute('data-wl-slab', ans.slab || '');
      $$('[data-wl-for]', root).forEach(function (g) { g.hidden = g.getAttribute('data-wl-for') !== ans.use; });
      $$('[data-wl-if]', root).forEach(function (p) { var kv = p.getAttribute('data-wl-if').split(':'); p.hidden = kv[1].split('|').indexOf(ans[kv[0]]) < 0; });
      $$('[data-wl-say]', root).forEach(function (s) { var k = s.getAttribute('data-wl-say'); s.textContent = k === 'use' ? 'For ' + SAY.use[ans.use] : SAY[k][ans[k]].replace(/\.$/, ''); });
      root.setAttribute('data-wl-note', 'It is for ' + SAY.use[ans.use] + '. ' + SAY.slab[ans.slab] + ' ' + SAY.pay[ans.pay]);
      rewire(root);
    }
    $$('[data-wl-a]', root).forEach(function (b) { b.addEventListener('click', function () { var kv = b.getAttribute('data-wl-a').split(':'); ans[kv[0]] = kv[1]; go(at + 1); }); });
    $$('[data-wl-back]', root).forEach(function (b) { b.addEventListener('click', function () { go(b.getAttribute('data-wl-back') === 'start' ? 0 : Math.max(0, at - 1)); }); });
    go(0);
  });
})();
