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
var WORD = { 'Garage': 'garage', 'Workshop / Shop': 'shop', 'Carport': 'carport', 'Barn': 'barn', 'Commercial Garage': 'commercial building' };
var pk = null, back = null;
var USER = ['wheel', 'touchstart', 'touchmove', 'keydown', 'pointerdown', 'mousedown'], guards = [];
var rest = 0;
function resting() { return rest && performance.now() - rest < 2500; }
var lastIn = -1e9, KEYS = /^(PageUp|PageDown|ArrowUp|ArrowDown|Home|End)$/;
['wheel', 'touchmove'].forEach(function (k) { window.addEventListener(k, function () { lastIn = performance.now(); }, { capture: true, passive: true }); });
window.addEventListener('keydown', function (e) { if (KEYS.test(e.key)) lastIn = performance.now(); }, true);
function stopAll() { guards.slice().forEach(function (g) { g(); }); }
function guard(onStop) {
var off = false;
function g(ev) { if (off) return;
if (ev && ev.type === 'keydown' && ev.target && ev.target.matches && ev.target.matches('input,textarea,select,[contenteditable]') && !/^(PageUp|PageDown)$/.test(ev.key)) return;
off = true; USER.forEach(function (e) { window.removeEventListener(e, g, true); }); var i = guards.indexOf(g); if (i > -1) guards.splice(i, 1); if (onStop) onStop(ev); }
USER.forEach(function (e) { window.addEventListener(e, g, { capture: true, passive: false }); });
guards.push(g); return g;
}
function scrollOnce(need, end) {
stopAll();
var raf = 0, t = 0, last = 0, g = guard(function () { cancelAnimationFrame(raf); clearTimeout(t); if (end) end(); });
function to(y) { window.scrollTo({ top: y, left: window.scrollX, behavior: 'instant' }); last = window.scrollY; }
if (performance.now() - lastIn < 600) { g(); return; }
function moved() { return Math.abs(window.scrollY - last) > 2 && performance.now() - lastIn < 600; }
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
var bx = t.closest('.hv-find__box') || t; scrollOnce(function () { var z = room(); return bx.getBoundingClientRect().top - (z.top - 2); }); t.focus({ preventScroll: true });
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
stopAll();
scrollOnce(function () { var hd = $('.hdr'), top = hd ? Math.max(0, hd.getBoundingClientRect().bottom) : 0; return line.getBoundingClientRect().top - top - (innerWidth < 768 ? 4 : 10); });
var h = $('.qhead h2', q) || q;
if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1');
h.focus({ preventScroll: true });
}
document.addEventListener('click', function (e) {
var b = e.target.closest && e.target.closest('[data-hv-quote]');
if (!b) return;
e.preventDefault();
var o; try { o = JSON.parse(b.getAttribute('data-hv-quote')); } catch (err) { o = {}; }
var f = b.closest('[data-hv-finder]'), pn = !f && b.closest('[data-hv-panel]');
if (pn) f = $('[data-hv-finder="' + pn.getAttribute('data-hv-panel') + '"]');
var from = f ? $('.hv-find__in', f) : rowFrom(b);
handoff(o, b.getAttribute('data-hv-pick'), from);
});
document.addEventListener('click', function (e) {
var b = e.target.closest && e.target.closest('[data-quote-size]');
if (!b || b.hasAttribute('data-hv-quote') || b.closest('.hero')) return;
e.preventDefault(); e.stopPropagation();
var s = b.getAttribute('data-quote-size');
handoff({ building_type: 'Garage', size: s }, s.replace(/x/g, '×') + ' garage', rowFrom(b));
}, true);
function rowFrom(b) { var an = b.closest('[data-hv-ans]'), rw = b.closest('[data-hv-row]'), k = an ? an.getAttribute('data-hv-ans') : rw && b.closest('.hv-sel') ? rw.getAttribute('data-hv-row') : '';
return (k && $('#' + k + '-q')) || b; }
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
d.addEventListener('toggle', function () {
if (!d.open) return;
var b = $('.hv-pl__body', d); if (!b) return;
var r = b.getBoundingClientRect(), bar = $('.obar'), bt = bar ? bar.getBoundingClientRect().top : innerHeight;
if (r.top > Math.min(innerHeight, bt) - 160) window.scrollBy({ top: r.top - Math.min(innerHeight, bt) + 260, behavior: BEH });
});
});
(function () { var sp = $('.hero [data-spots]'); if (!sp || !$('.hv-pf') || !window.ResizeObserver) return; var w0 = -1, h0 = -1, vw = innerWidth, vh = innerHeight;
new ResizeObserver(function () { var w = sp.clientWidth, h = sp.clientHeight, real = vw !== innerWidth || vh !== innerHeight; vw = innerWidth; vh = innerHeight;
if (w === w0 && h === h0) return; w0 = w; h0 = h; if (!real) window.dispatchEvent(new Event('resize')); }).observe(sp); })();
var SCR = document.currentScript || $('script[data-hv-index]');
var IDX_URL = SCR && SCR.getAttribute('data-hv-index');
var IDX = null, loading = null;
function load() {
if (IDX) return Promise.resolve(IDX);
if (!IDX_URL) return Promise.reject(new Error('no index'));
if (!loading && window.hvIdx) { loading = window.hvIdx.then(function (d) { IDX = d; return d; }, function () { window.hvIdx = null; loading = null; return load(); }); return loading; }
if (!loading) loading = fetch(IDX_URL).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) { IDX = d; return d; }, function (e) { loading = null; throw e; });
return loading;
}
var NUM = '(\\d{1,4}(?:\\.\\d+)?)';
var SIZE_RE = new RegExp('^' + NUM + '\\s*x\\s*' + NUM + '(?:\\s*x\\s*' + NUM + ')?(?:\\s+[a-z][a-z\\s]*)?$');
var PAIR_RE = new RegExp('^' + NUM + '\\s+' + NUM + '(?:\\s+' + NUM + ')?$');
function parseSize(q) {
var n = q.toLowerCase().replace(/[′'’‘"”“″]/g, ' ').replace(/\b(ft|feet|foot)\b\.?/g, ' ').replace(/[×*]/g, 'x').replace(/\bby\b/g, 'x').replace(/(\d)\s*by\s*(?=\d)/g, '$1x').replace(/(\d)\s*(?:ft|feet|foot)(?=\s*x|$)/g, '$1').replace(/\s+/g, ' ').trim();
var m = n.match(SIZE_RE) || n.match(PAIR_RE);
if (m) { var a = +m[1], b = +m[2]; return { w: Math.min(a, b), l: Math.max(a, b), h: m[3] ? +m[3] : 0 }; }
m = n.match(/^(\d{1,3})\s*x?$/);
if (m) return { one: +m[1] };
return null;
}
var sane = function (p) { return p.w >= 8 && p.l <= 400 && p.w <= 200 && p.w % 1 === 0 && p.l % 1 === 0; };
var norm = function (s) { return String(s).toLowerCase().replace(/[’']/g, '').replace(/&amp;/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim(); };
var stem = function (t) { return t.length > 3 && /s$/.test(t) && !/ss$/.test(t) ? t.slice(0, -1) : t; };
var atWord = function (text, tk) { return (' ' + text).indexOf(' ' + tk) > -1; };
function priceRow(list, kind) {
if (!list.length) return '<span class="hv-o__pr"><span>Priced on your written quote</span></span>';
return '<span class="hv-o__pr">' + list.map(function (p) { return '<span>' + esc(p[0] || (kind === 'c' ? 'Carport only' : 'Building only')) + ' <b class="n">' + esc(p[1]) + '</b> + tax</span>'; }).join('') + '</span>';
}
function qBtn(o, what, pick) {
return '<button type="button" class="hv-o hv-o--q" role="option" data-hv-quote="' + esc(JSON.stringify(o)) + '"' + (pick ? ' data-hv-pick="' + esc(pick) + '"' : '') + ' aria-label="' + esc(BTN + ': ' + what) + '">' + BTN + ' ' + ARROW + '</button>';
}
function szRow(v, name, sub, img, y) { return '<button type="button" class="hv-o hv-o--sz" role="option" data-hv-pickv="' + esc(v) + '"' + (y ? ' data-hv-y="' + esc(y) + '"' : '') + '><span class="hv-o__th"><img src="' + esc(img) + '" alt="" width="72" height="48" loading="lazy" decoding="async"></span><span class="hv-o__tx"><span class="hv-o__t n">' + xs(name) + '</span><span class="hv-o__s">' + xs(sub) + '</span></span></button>'; }
function stdRow(s) { return szRow(s[0] + 'x' + s[1], s[0] + '×' + s[1] + '×' + s[2], s[3], '/covers/' + s[8] + '-480.webp'); }
function layRow(y) { if (!y[12]) return ''; var n = String(y[3]).match(/^\d+×\d+×\d+/); n = n ? n[0] : y[0] + '×' + y[1] + '×' + y[2]; return szRow(n.replace(/×/g, 'x'), n, (y[8] === 'c' ? 'Carport · ' : y[8] === 'b' ? '' : '') + y[4], y[12][0], y[11]); }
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
function group(label, rows, cls, more) {
rows = rows.filter(Boolean);
if (!rows.length) return '';
var cut = rows.length > 5;
if (cut) rows = rows.slice(0, 5);
return '<div class="hv-gr' + (cls ? ' ' + cls : '') + '" role="group" aria-label="' + esc(label) + '"><p class="hv-gr__h" aria-hidden="true">' + esc(label) + '</p>' + rows.join('') + (cut && more ? '<a class="hv-o hv-o--more" role="option" href="' + esc(more) + '">See all ' + esc(label.toLowerCase()) + '</a>' : '') + '</div>';
}
function sugGroup(d, label) { return group(label || 'Try one', d.q.slice(0, 5).map(function (s) { return '<button type="button" class="hv-o hv-o--sug" role="option" data-hv-fill="' + esc(s) + '">' + esc(s) + '</button>'; }), 'hv-gr--sug'); }
function foot(d) {
return '';
return d.line + ' Every price is plus tax. Standard-size prices effective ' + d.pd + '.';
}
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
function hit(k) { $$('[data-hv-size]').forEach(function (r) { var on = r.getAttribute('data-hv-size') === k; r.classList.toggle('is-hit', on); if (on) ladOpen(r); }); }
function ladOpen(r) { var l = r.closest('[data-hv-lad]'); if (!l || l.classList.contains('is-open') || getComputedStyle(r).display !== 'none') return; ladSet(l, true); }
function ladSet(l, on) { l.classList.toggle('is-open', on); var b = l.parentNode.querySelector('[data-hv-lad-more]'); if (b) { b.setAttribute('aria-expanded', on ? 'true' : 'false'); b.textContent = on ? 'Show fewer sizes' : b.getAttribute('data-hv-all'); } }
$$('[data-hv-lad-more]').forEach(function (b) {
var l = b.parentNode.querySelector('[data-hv-lad]'); if (!l) return;
b.setAttribute('data-hv-all', b.textContent);
b.addEventListener('click', function () { ladSet(l, !l.classList.contains('is-open')); });
});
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
function wb(b, v) { b.textContent = ''; String(v).split(',').forEach(function (part, i) { if (i) { b.appendChild(document.createTextNode(',')); b.appendChild(document.createElement('wbr')); } b.appendChild(document.createTextNode(part)); }); }
var TYPEQ = { carport: 'Carport', carports: 'Carport', barn: 'Barn', barns: 'Barn', garage: 'Garage', garages: 'Garage', shop: 'Workshop / Shop', shops: 'Workshop / Shop', workshop: 'Workshop / Shop', workshops: 'Workshop / Shop' };
function typeGo(v, from) { var t = TYPEQ[norm(v)]; if (!t) return false; handoff({ building_type: t, size: '', layout: '' }, null, from); return true; }
var plain = function (s) { return String(s).replace(/x/g, ' by '); };
function zone() {
var h = $('.hdr'), top = h ? Math.max(0, h.getBoundingClientRect().bottom) : 0, bot = innerHeight, vv = window.visualViewport;
if (vv) bot = Math.min(bot, vv.offsetTop + vv.height);
var b = $('.obar');
if (b) { var r = b.getBoundingClientRect(); if (r.height && r.top < bot && r.bottom > 0) { var t = r.top; $$('*', b).forEach(function (x) { var q = x.getBoundingClientRect(); if (q.height && q.top < t && q.bottom > r.top - 90 && getComputedStyle(x).visibility !== 'hidden') t = q.top; }); if (t < r.top && !RM) t -= 8; bot = Math.min(bot, t); } }
return { top: top, bot: bot };
}
var BARH = 68, SLH = 0;
function room() {
var h = $('.hdr'), b = $('.obar'), sl = b && $('.obar__sleigh', b);
if (b) { var bh = parseFloat(getComputedStyle(b).height); BARH = b.offsetHeight || (bh > 0 ? bh : BARH); }
if (sl && getComputedStyle(sl).display !== 'none') { var sw = parseFloat(getComputedStyle(sl).width); SLH = (sw > 0 ? Math.ceil(sw * 148 / 365) : 60) + 5 + 8; } else if (sl) SLH = 0;
return { top: (h ? h.offsetHeight : 0) + 12, bot: innerHeight - (b ? BARH : 0) - SLH - 10 };
}
function urlSize(v) { try { var u = new URL(location.href); if (v) u.searchParams.set('size', v); else u.searchParams.delete('size'); if (u.href !== location.href) history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch (e) {} }
function whenCss(f) { var l = $('link[rel=stylesheet][href*="/assets/hv-home-"]'), done = false, go = function () { if (!done) { done = true; f(); } };
if (!l || l.sheet) { go(); return; } l.addEventListener('load', go); l.addEventListener('error', go); setTimeout(go, 4000); }
function urlGet() { try { return (new URLSearchParams(location.search).get('size') || '').trim().slice(0, 40); } catch (e) { return ''; } }
var KW = { g: 'layout', s: 'layout', w: 'layout', c: 'carport', b: 'barn' };
var KSEE = { g: 'See the layout', s: 'See the layout', w: 'See the layout', c: 'See the carport', b: 'See the layout' };
function fullOf(y) { var m = String(y[3]).match(/^\d+×\d+×\d+/); return m ? m[0] : y[0] + '×' + y[1] + '×' + y[2]; }
function span(d) { var w = [], l = []; d.s.concat(d.y).forEach(function (x) { w.push(Math.min(x[0], x[1])); l.push(Math.max(x[0], x[1])); });
return { w0: Math.floor(Math.min.apply(null, w) * 0.8), w1: Math.ceil(Math.max.apply(null, w) * 1.25), l0: Math.floor(Math.min.apply(null, l) * 0.8), l1: Math.ceil(Math.max.apply(null, l) * 1.25) }; }
function plausible(d, p) { var r = span(d); return p.w >= r.w0 && p.w <= r.w1 && p.l >= r.l0 && p.l <= r.l1; }
function dist(a, w, l) { return Math.abs(Math.min(a[0], a[1]) - w) * 3 + Math.abs(Math.max(a[0], a[1]) - l); }
function closest(list, w, l) { return list.slice().sort(function (a, b) { return dist(a, w, l) - dist(b, w, l); })[0]; }
function sameFoot(y, w, l) { return (y[0] === w && y[1] === l) || (y[0] === l && y[1] === w) || new RegExp('(?:^|\\D)' + w + '×' + l + '×').test(y[3]); }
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
function typed(w, l, h) { return '<b>' + w + '×' + l + (h ? '×' + h : '') + '</b>'; }
function answer(d, v, force) {
var p = parseSize(String(v).trim()); if (!p || p.w === undefined || !sane(p)) return null;
var w = p.w, l = p.l, hs = {}; d.s.forEach(function (s) { hs[s[2]] = 1; }); d.y.forEach(function (y) { hs[y[2]] = 1; });
var hk = Object.keys(hs).map(Number), real = !p.h || (p.h % 1 === 0 && p.h >= Math.min.apply(null, hk) && p.h <= Math.max.apply(null, hk));
var wn = function (h0) { if (!p.h || p.h === h0) return ''; return real ? h0 + '-ft price shown. Your quote covers ' + p.h + '-ft walls.' : 'We could not match a ' + p.h + '-ft wall. This is the ' + h0 + '-ft price.'; };
var wall = function (h0) { var t = wn(h0); return t ? 'You typed ' + typed(w, l, p.h) + '. ' + t : ''; };
var qh = function (h0) { return p.h && real ? p.h : h0; };
var s = !force && d.s.filter(function (x) { return x[0] === w && x[1] === l; })[0];
if (s && p.h && p.h !== s[2]) { var tl = laysAt(d, w, l, p.h).filter(function (y) { return y[8] !== 'c' && y[6].length && y[0] === w && y[1] === l && y[2] === p.h && !/ or /.test(String(y[3])); });
if (tl.length) { s = null; force = tl[0][11]; } }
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
function sizeHint(d, v) {
var q = String(v).toLowerCase().replace(/[′'’‘"”“″]/g, ' ').replace(/[×*]/g, 'x').replace(/(\d)\s*by\s*/g, '$1x').replace(/\s+/g, '');
if (!/^\d{1,3}(x\d{0,3}(x\d{0,2})?)?$/.test(q)) return null;
var pre = q.split('x').slice(0, 2).join('x'), std = {}, items = [];
d.s.forEach(function (s) { std[s[0] + 'x' + s[1]] = 1; items.push({ k: s[0] + 'x' + s[1], k2: s[1] + 'x' + s[0], a: s[0] * s[1], std: 1, row: stdRow(s) }); });
d.y.forEach(function (y) { var w = Math.min(y[0], y[1]), l = Math.max(y[0], y[1]); if (!y[12] || std[w + 'x' + l]) return; items.push({ k: y[0] + 'x' + y[1], k2: y[1] + 'x' + y[0], a: w * l, std: 0, row: layRow(y) }); });
items.forEach(function (x) { x.o = x.k.indexOf(pre) === 0 ? 0 : 1; });
var hits = items.filter(function (x) { return x.k.indexOf(pre) === 0 || x.k2.indexOf(pre) === 0; }).sort(function (a, b) { return (a.o - b.o) || (b.std - a.std) || (a.a - b.a); });
if (!hits.length) return null;
return { msg: '', html: group(hits.length === 1 ? 'Size' : 'Sizes', hits.map(function (x) { return x.row; })), foot: '' };
}
function mkPanel(id) {
$$('template[data-hv-spot-tpl]').forEach(function (t) { t.parentNode.insertBefore(t.content.cloneNode(true), t); t.parentNode.removeChild(t); });
var el = $('[data-hv-panel="' + id + '"]'); if (!el) return null;
var def = el.getAttribute('data-hv-default') || '';
var spot = el.classList.contains('hv-res--spot');
var tr = spot ? null : $('[data-hv-rail-track]'), other = $('[data-st="other"]', el);
var orig = $$('[data-hv-quote]', el).map(function (b) { return [b, b.getAttribute('data-hv-quote'), b.getAttribute('data-hv-pick'), b.innerHTML]; });
var tpl = $('[data-st]:not([data-st="other"])', el), dyn = null;
function card() {
if (dyn) return dyn;
dyn = tpl.cloneNode(true); dyn.setAttribute('data-st', 'dyn'); dyn.hidden = true; dyn.classList.remove('hv-enter'); $('img', dyn).loading = 'eager';
var act = $('.hv-res__act', dyn), alt = document.createElement('button'); alt.type = 'button'; alt.className = 'hv-res__alt'; alt.hidden = true; act.appendChild(alt);
var also = document.createElement('a'); also.className = 'hv-res__more hv-res__also'; also.hidden = true; act.appendChild(also);
el.insertBefore(dyn, other); return dyn;
}
function fill(c, stand) {
var a = card(), img = $('img', a), ph = c.pic;
a.classList.toggle('hv-res__s--w', !!ph.wide);
img.removeAttribute('srcset'); img.width = ph.w; img.height = ph.h; img.alt = ph.alt || '';
if (stand) img.src = stand; else { img.src = ph.src; img.srcset = ph.set; }
var cap = $('.hv-res__cap', a); cap.textContent = c.cap || ''; cap.hidden = !c.cap;
var hn = $('[data-hv-hnote]', a); hn.innerHTML = (c.head || '').replace(/\b(\d+-ft)\b/g, '<span class="hv-nw">$1</span>'); hn.hidden = !c.head;
$('.hv-res__you', a).textContent = c.pill; $('.hv-res__lb', a).textContent = c.label;
$('.hv-res__sz', a).textContent = c.name;
var me = $('.hv-res__meta', a); me.hidden = !c.meta; if (c.meta) { var ms = $$('span', me); ms[0].textContent = c.meta[0]; ms[1].textContent = c.meta[1] || ''; ms[1].hidden = !c.meta[1]; }
var dl = $('.hv-res__pr', a); dl.hidden = !c.prices.length; dl.classList.toggle('hv-res__pr--1', c.prices.length === 1); dl.innerHTML = '';
c.prices.forEach(function (q) { var dv = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = q[0];
dd.innerHTML = '<span class="hv-res__v"><b class="n"></b> <span class="hv-res__tx">+ tax</span></span>'; wb($('b', dd), q[1]); dv.appendChild(dt); dv.appendChild(dd); dl.appendChild(dv); });
var sl = $('.hv-res__sl', a); sl.textContent = c.unpriced ? 'Priced on your written quote.' : c.slab ? IDXT.slab : ''; sl.hidden = !(c.unpriced || c.slab);
var qs = String(c.quote.o.size || '').replace(/x/g, '×'), mine = !c.alt && c.you && qs && qs !== c.name;
var q1 = c.alt ? { o: c.alt.o, name: c.alt.name, html: '<span>Price my <span class="hv-nw">' + esc(c.alt.name.replace(/ garage$/, '')) + '</span></span>' } : mine ? { o: c.quote.o, name: c.quote.name, html: '<span>Price my <span class="hv-nw">' + esc(qs) + '</span></span>' } : { o: c.quote.o, name: c.quote.name, html: esc(c.quote.txt) },
q2 = c.alt ? { o: c.quote.o, name: c.quote.name, html: esc(c.quote.txt) } : null;
var q = $('.hv-res__act > [data-hv-quote]', a); q.setAttribute('data-hv-quote', JSON.stringify(q1.o)); q.setAttribute('data-hv-pick', q1.name); q.innerHTML = q1.html + ' ' + ARROW;
var al = $('.hv-res__alt', a); al.hidden = !q2; if (q2) { al.setAttribute('data-hv-quote', JSON.stringify(q2.o)); al.setAttribute('data-hv-pick', q2.name); al.innerHTML = q2.html + ' ' + ARROW; } else al.removeAttribute('data-hv-quote');
var mo = $('.hv-res__more:not(.hv-res__also)', a); mo.href = c.more.href; mo.innerHTML = esc(c.more.txt) + (c.more.sr ? ' <span class="sr">' + esc(c.more.sr) + '</span>' : '') + ARROW;
var ao = $('.hv-res__also', a); ao.hidden = !c.also; if (c.also) { ao.href = c.also.href; ao.innerHTML = esc(c.also.txt) + ARROW; }
return a;
}
var VIEWS = {}, vwN = 0; if (spot) try { VIEWS = JSON.parse(el.getAttribute('data-hv-views') || '{}'); } catch (e) {}
function spX(t) { return esc(String(t).replace(/\s*×\s*/g, '×')).replace(/(\S*)×(\S*)/g, function (m, p, q) { return '<span class="hv-nw">' + p + X + q + '</span>'; }); }
function spCard(k) { var b = $$('[data-hv-rail-track] [data-quote-size]').filter(function (x) { return x.getAttribute('data-quote-size').indexOf(k) === 0; })[0]; return b ? b.closest('.card') : null; }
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
if (!$('.hv-res__pc', a)) { var pc = document.createElement('div'), ph0 = $('.hv-res__ph', a); pc.className = 'hv-res__pc'; a.insertBefore(pc, ph0); pc.appendChild(ph0); pc.appendChild(cap); }
if (c.near) $('.hv-res__you', a).textContent = 'Closest size';
var sq = document.createElement('span'); sq.className = 'hv-res__sq n'; $('.hv-res__lb', a).appendChild(sq);
sq.textContent = c.meta && /sq ft$/.test(c.meta[0]) ? c.meta[0] : ''; sq.hidden = !sq.textContent;
var stn = c.cap && c.stand ? Math.min(c.stand[0], c.stand[1]) + '×' + Math.max(c.stand[0], c.stand[1]) + (c.stand.h ? '×' + c.stand.h : '') : '';
if (stn) cap.innerHTML = '<b class="n">Pictured: ' + xs(stn) + '</b>, the closest size we have pictured.';
a.classList.toggle('hv-res__s--cap', !!c.cap);
if (c.prices.length === 1) { var dv = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dv.className = 'hv-res__oq';
dt.textContent = (c.kind === 'c' ? 'Carport' : 'Building') + ' + slab'; dd.innerHTML = '<span class="hv-res__v"><b>On your quote</b></span>'; dv.appendChild(dt); dv.appendChild(dd); dl.appendChild(dv); dl.classList.remove('hv-res__pr--1'); }
var tl = $('.hv-res__tl', a), sl = $('.hv-res__sl', a); if (!tl) { tl = document.createElement('p'); tl.className = 'hv-res__tl'; dl.parentNode.insertBefore(tl, dl.nextSibling); }
tl.textContent = 'Typical installed price, plus tax' + (c.slab && !sl.hidden ? '. ' + sl.textContent : ''); tl.hidden = !c.prices.length; if (c.prices.length && c.slab) sl.hidden = true;
var fx = $('.hv-res__fx', a); if (!fx) { var sd = document.createElement('div'); sd.className = 'hv-res__side'; act.parentNode.insertBefore(sd, act); fx = document.createElement('ul'); fx.className = 'hv-res__fx'; sd.appendChild(fx); sd.appendChild(act); } fx.innerHTML = '';
var add = function (h, cls, hide) { var li = document.createElement('li'); if (cls) li.className = cls; if (hide) li.setAttribute('aria-hidden', 'true'); li.innerHTML = '<span>' + h + '</span>'; fx.appendChild(li); };
if (s0) { var pc = spCard(s0[0] + 'x' + s0[1] + 'x'), ls = pc ? $$('.bcard__in > li', pc).slice(0, 3) : [];
if (ls.length) ls.forEach(function (li) { var w = $('.hv-wl', li); add(w ? w.innerHTML : li.textContent); }); else add(spX(s0[4])); }
else { var dw = c.dw && c.dw.length ? c.dw : String(c.door || '').split(/,\s+/).filter(Boolean);
if (c.kind === 'c') dw.slice(0, 3).forEach(function (t) { add(spX(t)); });
else { add('<span class="n">' + c.h + '′ walls</span>');
var sh = dw.length ? shortD(dw) : null;
if (sh && sh.length <= 2) { sh.forEach(function (h) { add(h, '', true); }); add(dw.map(spX).join('. '), 'sr'); }
else if (dw.length) add(dw.map(function (t) { return '<span class="hv-fx__l">' + spX(t) + '</span>'; }).join('')); } }
fx.hidden = !fx.children.length;
spChip(c.std || null);
var vw = $('.hv-res__vw', a), m = c.pic.wide && /^\/?layouts\/(.+)-1-640\.webp$/.exec(c.pic.src), cm = !c.pic.wide && /^\/?covers\/(s[0-9x]+)-640\.webp$/.exec(c.pic.src), set = m ? VIEWS[m[1]] : cm && VIEWS['c:' + cm[1]], base = (m || cm || [])[1];
a.classList.toggle('hv-res__s--vw', !!set);
if (!set) { if (vw) { vw.hidden = true; vw.innerHTML = ''; vw._set = null; } return; }
if (!vw) { vw = document.createElement('div'); vw.className = 'hv-res__vw'; vw.setAttribute('role', 'group'); vw.setAttribute('aria-label', 'Views of this building'); cap.parentNode.insertBefore(vw, cap.nextSibling); }
vw.hidden = false; vw.innerHTML = ''; vw._set = { base: base, cov: !m, v: set, i: 0 }; vwN++;
set.forEach(function (v, i) { var b = document.createElement('button'); b.type = 'button'; b.className = 'hv-vw__b'; b.setAttribute('data-hv-view', i + 1); b.setAttribute('aria-pressed', i ? 'false' : 'true');
b.setAttribute('aria-label', 'View ' + (i + 1) + ' of 3, ' + String(v[0]).toLowerCase()); if (!m) b.className += ' hv-vw__b--c'; b.innerHTML = '<img src="' + vU(vw._set, i, 640) + '" alt="" width="640" height="' + (m ? 360 : 425) + '" decoding="async">'; vw.appendChild(b); });
var vt = document.createElement('p'); vt.className = 'hv-vw__t'; vt.setAttribute('aria-hidden', 'true'); vt.innerHTML = '<b class="n">1 / 3</b> <span></span>'; $('span', vt).textContent = set[0][0]; vw.appendChild(vt);
}
var wide = window.matchMedia ? matchMedia('(min-width:1024px)') : { matches: true };
var lsq = window.matchMedia ? matchMedia('(orientation:landscape) and (max-height:500px) and (min-width:560px) and (max-width:1023px)') : { matches: false };
function headOf() { var sh = el.closest ? el.closest('section') : null; return sh ? $('.hv-st__hd', sh) : null; }
function xPos(a) { var x = $('.hv-res__x', el), bd = a && $('.hv-res__bd', a); if (!x) return; if (wide.matches || el.hidden || !bd) { x.style.removeProperty('top'); return; } x.style.top = (dTop(bd) - dTop(el) + 10) + 'px'; }
function spSize(a) {
if (!a || !spot) return; var bd = $('.hv-res__bd', a), pc = $('.hv-res__pc', a), fx = $('.hv-res__fx', a), sd = $('.hv-res__side', a);
a.style.removeProperty('--spw'); a.classList.remove('hv-res__s--short', 'hv-res__s--fxl'); bd.style.removeProperty('padding-block');
if (fx && sd && fx.parentNode !== sd) sd.insertBefore(fx, sd.firstChild);
a.style.removeProperty('--lsw');
if (lsq.matches && !el.hidden && pc) {
var lw = a.clientWidth, lh = $('.hdr'), lv = $('.hv-res__vw', a), lc = $('.hv-res__cap', a), ph0 = $('.hv-res__ph img', a); room();
var lroom = innerHeight - (lh ? lh.offsetHeight : 0) - ($('.obar') ? BARH : 0) - 34, under = lv && !lv.hidden ? lv.offsetHeight : lc && !lc.hidden && lc.offsetHeight ? lc.offsetHeight : 0;
var lr = a.classList.contains('hv-res__s--w') ? 16 / 9 : 1280 / 850;
var lset = function () { under = lv && !lv.hidden ? lv.offsetHeight : lc && !lc.hidden && lc.offsetHeight ? lc.offsetHeight : 0; a.style.setProperty('--lsw', Math.round(Math.max(lw * 0.3, Math.min(lw * 0.5, (lroom - under - 2) * lr))) + 'px'); };
lset(); lset();
el.classList.remove('hv-res--stack'); stk(a); xPos(a); return;
}
if (!wide.matches || el.hidden || !pc) { el.classList.remove('hv-res--stack'); stk(a); xPos(a); return; }
var W = a.clientWidth, hd = $('.hdr'), hx = headOf(), EX = 92, R = 16 / 9; room();
var H0 = innerHeight - (hd ? hd.offsetHeight : 0) - ($('.obar') ? BARH : 0) - 5, b1 = H0 - 32 - (hx ? dTop(el) - dTop(hx) : 0), b2 = H0 - 28;
var low = W < 1150 && fx && !fx.hidden, FX = low ? 64 : 0;
var mx = Math.min(W * 0.58, W - 400), lo = W * 0.5, wf = function (b) { return Math.min((b - EX - FX - 4) * R, (b - (low ? 116 : 70)) * 1280 / 850); }, w1 = wf(b1);
a.style.setProperty('--spw', Math.round(w1 >= lo ? Math.min(mx, w1) : Math.min(mx, Math.max(lo, wf(b2)))) + 'px');
if (low) { a.classList.add('hv-res__s--fxl'); pc.appendChild(fx); }
var gap = bd.offsetHeight - pc.offsetHeight; if (gap > 1) { var cs = getComputedStyle(bd), pt = parseFloat(cs.paddingTop), pb = parseFloat(cs.paddingBottom), cut = Math.min(gap, pt + pb - 32) / 2; if (cut > 0) bd.style.paddingBlock = (pt - cut) + 'px ' + (pb - cut) + 'px'; }
if (bd.offsetHeight - pc.offsetHeight > 1) a.classList.add('hv-res__s--short');
el.classList.remove('hv-res--stack'); stk(a); xPos(a);
}
if (spot) { var spT = 0; window.addEventListener('resize', function () { clearTimeout(spT); spT = setTimeout(function () { spSize($('[data-st="dyn"]', el)); }, 120); });
var spSeen = false, spO = window.matchMedia ? matchMedia('(orientation:portrait)') : null;
if (window.IntersectionObserver) new IntersectionObserver(function (es) { spSeen = es[es.length - 1].isIntersecting; }).observe(el);
var spTurn = function () { var was = spSeen; setTimeout(function () { if (!was || el.hidden || el.classList.contains('is-ex')) return; var a = $('[data-st="dyn"]', el); el.classList.remove('hv-res--o2'); order2(a); spSize(a); el._spNew = true; fit(null, true); }, 260); };
if (spO) { if (spO.addEventListener) spO.addEventListener('change', spTurn); else if (spO.addListener) spO.addListener(spTurn); } }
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
var sx = null, sy = 0;
el.addEventListener('touchstart', function (e) { sx = e.touches.length === 1 && e.target.closest && e.target.closest('.hv-res__s--vw .hv-res__ph') ? e.touches[0].clientX : null; if (sx != null) sy = e.touches[0].clientY; }, { passive: true });
el.addEventListener('touchend', function (e) { if (sx == null) return; var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy, a = e.target.closest('[data-st]'), vw = a && $('.hv-res__vw', a); sx = null;
if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5 || !vw || !vw._set) return; spView(a, (vw._set.i + (dx < 0 ? 1 : 2)) % 3); }, { passive: true });
}
function spNeed(a, lift) {
var z = room(), hd = $('.hdr'), top = hd ? Math.max(0, hd.getBoundingClientRect().bottom) : 0, bot = innerHeight - ($('.obar') ? BARH : 0), g = 16;
var ph = $('.hv-res__ph', a) || a, r = el.getBoundingClientRect(), ct = r.top - lift, cb = r.bottom - lift + 5;
var fb = $('[data-hv-finder="' + id + '"] .hv-find__box'), fr = fb && fb.getBoundingClientRect(), ft = fr ? fr.top : ct;
var hx = headOf(), hr = hx && hx.getBoundingClientRect(), two = !phone.matches && fr && hr && hr.height > 0 && fr.top < hr.bottom - 4;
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
if (spot && !hard && !(api && api.commit)) { cancel(); return; }
cancel(); cur = ''; hit(''); mark(null); unenter();
orig.forEach(function (o) { o[0].setAttribute('data-hv-quote', o[1]); o[0].setAttribute('data-hv-pick', o[2]); o[0].innerHTML = o[3]; });
el.classList.toggle('is-ex', !!def); show(def || 'empty'); unfit(); stk($('[data-st]:not([hidden])', el));
if (spot) { el.hidden = true; el.classList.remove('hv-spot-in'); spChip(null); }
}
function over(a) { return $$('.hv-res__pr b', a).some(function (b) { var d = b.closest('.hv-res__pr > div'), r = b.getBoundingClientRect(), q = d && d.getBoundingClientRect(); return q && r.width && (r.right > q.right + 0.5 || r.left < q.left - 0.5); }); }
function stk(a) { if (!el.classList.contains('hv-res--stack') && a && over(a)) el.classList.add('hv-res--stack'); }
var STEPS = ['hv-res--t1', 'hv-res--t2', 'hv-res--t3'];
function unfit() { el.classList.remove('hv-res--t1', 'hv-res--t2', 'hv-res--t3', 'hv-res--t4', 'hv-res--stack', 'hv-res--o2'); el.style.removeProperty('--hv-phw'); }
function order2(a) { if (!a) return;
if (spot) { if (!phone.matches) { el.classList.remove('hv-res--o2'); return; } if (!el.classList.contains('hv-res--o2')) { el.classList.add('hv-res--o2'); stk(a); } return; }
if (!phone.matches) return; var ph = $('.hv-res__ph', a), q = $('.hv-res__act > .btn', a); if (!ph || !q) return;
var z = room(), need = function () { return dTop(q) + q.offsetHeight - dTop(ph); }, r = innerHeight - BARH - 8 - (z.top - 2);
if (need() > r) { el.classList.add('hv-res--o2'); stk(a); } }
function dTop(x) { var y = 0; while (x) { y += x.offsetTop; x = x.offsetParent; } return y; }
function keyOf(a, r) { var k = $('.hv-res__k', a) || a, b = $('.hv-res__act', a) || a, q = $('.hv-res__act > .btn', a), o = a.getBoundingClientRect().top - dTop(a),
t = dTop(k) + o, bot = dTop(b) + b.offsetHeight + o;
if (r != null && bot - t > r && q) bot = dTop(q) + q.offsetHeight + o; return { top: t, bot: bot }; }
function fits(a, r) { var t = a.getBoundingClientRect().top, k = keyOf(a, r); return keyOf(a).bot - t <= r ? 2 : k.bot - k.top <= r ? 1 : 0; }
function pic(a, r) { var ph = $('.hv-res__ph', a); if (!ph) return true; var k = keyOf(a, r); return k.bot - Math.min(k.top, a.getBoundingClientRect().top - dTop(a) + dTop(ph) + ph.offsetHeight - 48) <= r; }
function size(a) {
unfit(); if (!a) return;
var z = room(), r = z.bot - z.top;
stk(a); if (fits(a, r) === 2) return;
for (var i = 0; i < STEPS.length; i++) { el.classList.add(STEPS[i]); if (i === 1) { el.classList.remove('hv-res--stack'); stk(a); } if (fits(a, r) === 2) return; }
el.classList.remove('hv-res--t2', 'hv-res--t3'); el.classList.remove('hv-res--stack'); stk(a);
if (fits(a, r) < 1 || !pic(a, r)) { el.classList.add('hv-res--t2'); if (fits(a, r) < 1 || !pic(a, r)) el.classList.add('hv-res--t3'); }
}
function stkNow() { if (!el.classList.contains('is-ex')) return; el.classList.remove('hv-res--stack'); stk($('[data-st]:not([hidden])', el)); }
whenCss(stkNow); var stT = 0; window.addEventListener('resize', function () { clearTimeout(stT); stT = setTimeout(stkNow, 150); });
function still() { if (el.classList.contains('hv-nohov')) return; el.classList.add('hv-nohov');
window.addEventListener('pointermove', function m() { el.classList.remove('hv-nohov'); window.removeEventListener('pointermove', m); }, { passive: true }); }
var fitT = 0, fitWait = null;
function fit(field, fast) {
clearTimeout(fitT); fitWait = null; stopAll();
var g = guard(function () { clearTimeout(fitT); fitWait = null; });
fitT = setTimeout(function () {
g();
var a = $('[data-st]:not([hidden])', el); if (!a || el.classList.contains('is-ex') || !a.getBoundingClientRect().height) return;
for (var x = el; x; x = x.parentElement) if (x.classList.contains('rv') && x.style.transition !== 'none') { x.style.transition = 'none'; x.classList.add('in'); }
var vv = window.visualViewport; if (vv && vv.height < innerHeight * 0.75) { fitWait = field; guard(function () { fitWait = null; }); return; }
rest = performance.now();
var need = function () { var lift = 0; try { lift = new DOMMatrixReadOnly(getComputedStyle(el).transform).m42 || 0; } catch (e) {}
if (spot) return spNeed(a, lift);
var ph = $('.hv-res__ph', a) || a, z = room(), zz = zone();
var key = [ph, $('.hv-res__sz', a), $('.hv-res__pr > div', a), $('.hv-res__act > .btn', a)].filter(Boolean);
if (key.every(function (x) { var r = x.getBoundingClientRect(); return r.height > 0 && r.top - lift >= zz.top - 1 && r.bottom - lift <= zz.bot + 1; })) return 0;
return ph.getBoundingClientRect().top - lift - (z.top - 2); };
if (Math.abs(need()) > 1) still();
scrollOnce(need);
}, fast ? 40 : 700);
}
if (window.visualViewport) visualViewport.addEventListener('resize', function () { if (fitWait && visualViewport.height >= innerHeight * 0.75) fit(fitWait, true); });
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
function under(pop) { var a = $('[data-st]:not([hidden])', el), on = false; if (pop && !pop.hidden && a) { var p = pop.getBoundingClientRect(), r = el.getBoundingClientRect(); on = p.bottom > r.top && p.top < r.bottom && p.right > r.left && p.left < r.right; } el.classList.toggle('hv-res--under', on); }
function act() { if (el.classList.contains('is-ex')) return null; var a = $('[data-st="dyn"]:not([hidden])', el); return a ? $('.hv-res__act > [data-hv-quote]', a) : null; }
api = { run: run, reset: reset, cancel: cancel, fit: fit, el: el, under: under, onBusy: null, act: act };
if (spot) { api.spot = true; api.live = $('[data-hv-spsay]', el.parentNode); api.onClose = null;
$('[data-hv-close]', el).addEventListener('click', function () { if (api.onClose) api.onClose(); }); }
reset(true);
return api;
}
function mkRow(id) {
var slot = $('[data-hv-ans="' + id + '"]'), tr = $('[data-hv-row="' + id + '"]');
if (!slot || !tr) return null;
var line = $('[data-hv-say]', slot), inp = $('#' + id + '-q'), root = $('[data-hv-finder="' + id + '"]');
var txt = $('.hv-ab__txt', slot) || slot, gob = $('[data-hv-abgo]', slot);
var note = root && $('[data-hv-note]', root); if (note) txt.appendChild(note);
var wnEl = document.createElement('p'); wnEl.className = 'hv-ab__wn'; wnEl.hidden = true; wnEl.setAttribute('aria-live', 'polite'); txt.insertBefore(wnEl, note && note.parentNode === txt ? note : null);
var api = { row: true, note: note, el: slot, onBusy: null, quiet: false, under: function () {} };
var sel = null, tmp = null, picN = 0, pend = null, alt = null, IDXT = {};
var tab = document.createElement('span'); tab.className = 'hv-sel__tab'; tab.setAttribute('aria-hidden', 'true');
var narrow = window.matchMedia ? matchMedia('(max-width:767px)') : { matches: false }, nearLd = null;
if (narrow.addEventListener) narrow.addEventListener('change', function () { var ld = nearLd && $('.hv-say__l, .hv-say__s', line); if (ld) ld.outerHTML = narrow.matches ? nearLd.s : nearLd.l; });
function cards() { return $$(':scope > .card', tr); }
function sizeOf(c) { var b = $('[data-quote-size]', c); return b ? b.getAttribute('data-quote-size') : ''; }
function cardFor(k) { return cards().filter(function (c) { return !c.hasAttribute('data-hv-tmp') && sizeOf(c).indexOf(k + 'x') === 0; })[0] || null; }
function area(c) { var m = (sizeOf(c) || c.getAttribute('data-hv-wl') || '').split('x'); return (+m[0] || 0) * (+m[1] || 0); }
function skipped() { return !!(tr.checkVisibility && !tr.checkVisibility({ contentVisibilityAuto: true })); }
function target(c) { var pad = parseFloat(getComputedStyle(tr).scrollPaddingLeft) || 0, x = tr.scrollLeft + c.getBoundingClientRect().left - tr.getBoundingClientRect().left - pad; return Math.round(Math.max(0, Math.min(x, tr.scrollWidth - tr.clientWidth))); }
var aimX = null, aimT = 0;
function glide(c, instant) {
if (skipped()) { pend = { c: c }; return; }
pend = null; var x = c ? target(c) : 0;
if (Math.abs(tr.scrollLeft - x) < 1) { aimX = null; return; }
if (!instant && aimX === x && Date.now() - aimT < 900) return;
aimX = x; aimT = Date.now();
tr.scrollTo({ left: x, behavior: instant || RM ? 'auto' : 'smooth' });
}
tr.addEventListener('scrollend', function () { aimX = null; });
document.addEventListener('contentvisibilityautostatechange', function (e) { if (pend && !e.skipped && e.target.contains(tr)) requestAnimationFrame(function () { if (pend) { var p = pend; pend = null; glide(p.c, true); } }); }, true);
function posTab() { if (sel && tab.parentNode) tab.style.left = (sel.offsetLeft + (sel.offsetWidth < 240 ? 8 : 18)) + 'px'; evenTmp(); }
window.addEventListener('resize', posTab); if (window.ResizeObserver) new ResizeObserver(posTab).observe(tr);
var strip = $('[data-hv-strip="' + id + '"]'), onChip = null;
function chipFor(c) { var lk = c && $('.card__ph', c); return strip && lk && $('[data-hv-href="' + lk.getAttribute('href') + '"]', strip) || null; }
function selChip(c) { var ch = chipFor(c); if (onChip && onChip !== ch) { onChip.classList.remove('hv-sz--sel'); onChip.setAttribute('aria-pressed', 'false'); } onChip = ch; if (ch) { ch.classList.add('hv-sz--sel'); ch.setAttribute('aria-pressed', 'true'); }
if (strip) { var all = $$('.hv-sz', strip), on = ch || all[0]; all.forEach(function (x) { x.tabIndex = x === on ? 0 : -1; }); } }
if (strip) $$('.hv-sz', strip).forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
function unmark() { if (sel) { sel.classList.remove('hv-sel'); sel.removeAttribute('aria-current'); } sel = null; if (tab.parentNode) tab.remove(); }
function mark(c, words, short) { unmark(); sel = c; c.classList.add('hv-sel'); c.setAttribute('aria-current', 'true'); tab.innerHTML = '<span class="hv-tab__l">' + esc(words) + '</span><span class="hv-tab__s">' + esc(short || words) + '</span>'; c.parentNode.insertBefore(tab, c.nextSibling); posTab(); }
function dropTmp() { if (tmp) { if (tmp === sel) unmark(); tmp.remove(); tmp = null; } }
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
var stn = c.cap && c.stand ? Math.min(c.stand[0], c.stand[1]) + '×' + Math.max(c.stand[0], c.stand[1]) + (c.stand.h ? '×' + c.stand.h : '') : '';
a.classList.toggle('hv-tmp--w', !!ph.wide || !!stn); a.classList.toggle('hv-tmp--c', false);
var kk = $('.hv-tmp__kk', a); if (kk) kk.parentNode.removeChild(kk);
if (ph.wide || stn) { kk = document.createElement('p'); kk.className = 'hv-tmp__kk'; kk.innerHTML = stn ? '<span class="hv-kk__l">Pictured: ' + stn + '</span><span class="hv-kk__s">Pictured: ' + stn + '</span>' : '<span class="hv-kk__l">One of our layouts</span><span class="hv-kk__s">Our layout</span>'; if (stn) kk.setAttribute('aria-hidden', 'true'); var lk0 = $('.card__ph', a); lk0.parentNode.insertBefore(kk, lk0.nextSibling); }
var fg = $('.ph', a); if (fg) fg.style.setProperty('--ar', ph.w + '/' + ph.h); /* Round 23 C3: every picture spans the card at its own shape */
var tg = $('.card__tag', a); if (tg) tg.textContent = c.grp || c.label;
var bd = $('.card__bd', a), cap = document.createElement('p'); cap.className = 'hv-tmp__cap';
if (stn) { cap.textContent = 'Picture shows our ' + stn + ', the closest size we have pictured.'; var tx0 = $('.cprice__tax', bd); if (tx0) tx0.parentNode.insertBefore(cap, tx0.nextSibling); else bd.insertBefore(cap, bd.firstChild); }
$('.card__lock', a).innerHTML = xs(c.name) + '<span class="sr"> ' + esc(c.label) + '</span>';
var dl = $('.cprice', a); dl.innerHTML = ''; dl.hidden = !c.prices.length; dl.classList.remove('hv-tmp__one');
c.prices.forEach(function (q) { var dv = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = q[0]; dd.className = 'n'; dd.textContent = q[1]; dv.appendChild(dt); dv.appendChild(dd); dl.appendChild(dv); });
if (c.prices.length === 1) { var d2 = document.createElement('div'); d2.className = 'hv-tmp__q'; d2.innerHTML = '<dt>' + (c.kind === 'c' ? 'Carport' : 'Building') + ' + slab</dt><dd class="hv-tmp__qv"><span>On your quote</span></dd>'; dl.appendChild(d2); }
var tx = $('.cprice__tax', a); if (tx && c.unpriced) tx.textContent = 'Priced on your written quote.';
var rk = $('.card__rank', a); if (rk) { rk.style.visibility = 'hidden'; rk.setAttribute('aria-hidden', 'true'); }
var ar = $('.card__area', a); if (ar) ar.textContent = Number(c.w * c.l).toLocaleString('en-US') + ' sq ft';
var ul = $('.bcard__in', a); ul.innerHTML = '';
var facts = (c.kind === 'c' ? [] : [c.h + '′ walls']).concat(c.dw && c.dw.length ? c.dw : String(c.door || '').split(/,\s+/).filter(Boolean));
facts.forEach(function (t) { var li = document.createElement('li'), sp = document.createElement('span');
var t2 = String(t).replace(/\s*×\s*/g, '×'), k = /walk-in/.test(t2) ? -1 : t2.lastIndexOf(' ', t2.lastIndexOf(' ') - 1), fm = function (s) { return esc(s).replace(/(\S*)×(\S*)/g, function (m, a, b) { return '<span class="hv-nw">' + a + X + b + '</span>'; }).replace(/(\+ )?walk-in/g, '<span class="hv-wi">$1<span class="hv-nw">walk-in</span></span>'); };
sp.innerHTML = k > 0 ? fm(t2.slice(0, k)) + ' <span class="hv-nw">' + fm(t2.slice(k + 1)) + '</span>' : fm(t2); if (/^\d+′ walls$/.test(t)) sp.className = 'n'; li.appendChild(sp); ul.appendChild(li); });
var shf = c.kind === 'c' ? null : shortDoors(facts.slice(1));
if (shf) { $$('li', ul).slice(1).forEach(function (li) { li.className = 'hv-tf'; });
shf.forEach(function (h) { var li = document.createElement('li'); li.className = 'hv-ts'; li.setAttribute('aria-hidden', 'true'); li.innerHTML = '<span>' + h + '</span>'; ul.appendChild(li); }); }
var sp = $('.card__btn', a); sp.href = c.more.href; var shortT = c.more.txt.replace(/^See t/, 'T');
sp.innerHTML = '<span class="hv-bt__l">' + esc(c.more.txt) + '</span><span class="hv-bt__s" aria-hidden="true">' + esc(shortT) + '</span> ' + ARROW; sp.setAttribute('aria-label', c.more.txt + ', ' + c.name);
var q = $('.card__more', a); q.removeAttribute('data-quote-size'); q.setAttribute('data-hv-quote', JSON.stringify(c.quote.o)); q.setAttribute('data-hv-pick', c.quote.name); q.setAttribute('aria-label', c.quote.txt);
var qm = /^(Price this)( .+)$/.exec(c.quote.txt); q.innerHTML = (qm ? esc(qm[1]) + '<span class="hv-cw">' + esc(qm[2]) + '</span>' : esc(c.quote.txt)) + ' ' + ARROW;
return a;
}
function place(a) { if (a.parentNode === tr) return; var ar = area(a), nx = cards().filter(function (x) { return x !== a && area(x) > ar; })[0]; tr.insertBefore(a, nx || null); evenTmp(); }
function evenTmp() { if (!tmp || !tmp.parentNode) return;
var bd0 = $('.card__bd', tmp), nb0 = cards().filter(function (x) { return !x.hasAttribute('data-hv-tmp'); })[0], l0 = $('.card__lock', tmp), l1 = nb0 && $('.card__lock', nb0);
if (bd0 && l0 && l1) { bd0.style.marginTop = ''; var dd = (l1.getBoundingClientRect().top - nb0.getBoundingClientRect().top) - (l0.getBoundingClientRect().top - tmp.getBoundingClientRect().top); if (dd > 0.5) bd0.style.marginTop = dd + 'px'; }
var dl = $('.cprice.hv-tmp__one', tmp), rw = $('.card__row', tmp); if (!dl || !rw) return; rw.style.marginTop = '';
var nb = cards().filter(function (x) { return !x.hasAttribute('data-hv-tmp'); })[0], q = nb && $('.cprice', nb), d = q ? q.offsetHeight - dl.offsetHeight : 0;
if (d > 1) rw.style.marginTop = (parseFloat(getComputedStyle(rw).marginTop) + d) + 'px'; }
function say(c, card) {
var name = '<b class="n">' + xs(c.name) + '</b>', h = '', o, pick, lab; nearLd = null;
var ps = $$('.cprice > div:not(.hv-tmp__q)', card).filter(function () { return !$('.cprice', card).hidden; }), n = ps.length; ps = ps.map(function (d, i) { var lb = $('dt', d).textContent, v = $('dd', d).textContent;
lb = /^Building \+ slab$/i.test(lb) ? 'with our slab' : lb.charAt(0).toLowerCase() + lb.slice(1);
return /, from$/.test(lb) ? 'from <b class="n">' + esc(v) + '</b> ' + esc(lb.replace(/, from$/, '')) : '<b class="n">' + esc(v) + '</b>' + (i === 0 && n > 1 ? '<span class="hv-ab__pl1"> ' + esc(lb) + '</span>' : ' ' + esc(lb)); });
if (c.near) { var tw = c.alt.name.replace(/ garage$/, '');
nearLd = { l: '<span class="hv-say__l">We build <b class="n">' + xs(tw) + '</b> to order. Closest standard size: </span>', s: '<span class="hv-say__s">Closest to <b class="n">' + xs(tw) + '</b>: </span>' };
h = (narrow.matches ? nearLd.s : nearLd.l) + name + (ps.length ? ' · ' + ps.join(' · ') + ' · plus tax' : '') + '.';
o = c.alt.o; pick = c.alt.name; lab = 'Price my <span class="hv-nw">' + xs(tw) + '</span>';
} else {
o = c.quote.o; pick = c.quote.name;
var qs = String(o.size || '').replace(/x/g, '×'), mine = c.you && qs && qs !== c.name;
h = name + (ps.length ? ' · ' + ps.join(' · ') + ' · plus tax' : ' · Priced on your written quote.');
lab = mine ? 'Price my <span class="hv-nw">' + xs(qs) + '</span>' : c.std ? 'Price this building' : esc(c.quote.txt);
}
line.innerHTML = '<span class="hv-st__t">' + h + '</span>';
wnEl.innerHTML = c.wn ? esc(c.wn).replace(/(\d+-ft)\b/g, '<span class="hv-nw">$1</span>') : ''; wnEl.hidden = !c.wn;
if (gob) { gob.setAttribute('data-hv-quote', JSON.stringify(o)); gob.setAttribute('data-hv-pick', pick); gob.innerHTML = '<span>' + lab + '</span> ' + ARROW;
gob.setAttribute('aria-label', gob.textContent.trim() + (/^Price this/.test(lab) ? ', ' + String(c.name) : '')); gob.hidden = false; }
slot.classList.add('is-on');
}
function busy(on) { if (api.onBusy) api.onBusy(on); }
function whenPic(img, n, cb) {
if (img.complete && img.naturalWidth) { cb(); return; }
img.loading = 'eager';
var fin = false, tB = setTimeout(function () { if (n === picN) busy(true); }, 150), tE = setTimeout(go, 12000);
function go() { if (fin) return; fin = true; clearTimeout(tB); clearTimeout(tE); if (n === picN) { busy(false); cb(); } }
(img.decode ? img.decode() : new Promise(function (ok) { img.onload = img.onerror = ok; })).then(go, go);
}
var warm = false; function preload() { if (warm) return; warm = true; $$('img[loading=lazy]', tr).forEach(function (im) { im.loading = 'eager'; }); }
if (inp) { inp.addEventListener('focus', preload); inp.addEventListener('input', preload); }
if (root) root.addEventListener('click', preload, true);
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
api.noteFit = function () { stopFit(); stopAll(); rest = performance.now(); scrollOnce(function () { var z = room(), b = slot.getBoundingClientRect(), hb = z.top - 12;
if (b.top >= hb && b.bottom <= z.bot + 1) return 0; return b.top < hb ? b.top - hb - 10 : Math.min(b.bottom - z.bot, b.top - hb - 10); }); };
var fitT = 0, fitG = null, fitWait = false;
function stopFit() { clearTimeout(fitT); if (fitG) { fitG(); fitG = null; } }
function need() {
if (!sel) return 0;
var z = room(), hb = z.top - 12, bot = z.bot, aim = hb + 10, b = slot.getBoundingClientRect(), r = sel.getBoundingClientRect();
var top = tab.parentNode ? Math.min(r.top, tab.getBoundingClientRect().top) : r.top;
var pr = $('.cprice', sel), pe = pr && !pr.hidden ? ($('.cprice > div', sel) || pr) : $('.card__lock', sel);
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
var finders = [];
function closeAll() { finders.forEach(function (f) { f.close(); }); }
function barState() { document.body.classList.toggle('hv-popopen', finders.some(function (f) { return f.isOpen(); })); }
$$('[data-hv-finder]').forEach(function (root) {
var id = root.getAttribute('data-hv-finder');
var inp = $('.hv-find__in', root), pop = $('[data-hv-pop]', root), lb = $('[role=listbox]', root), msg = $('[data-hv-msg]', root), ft = $('[data-hv-foot]', root), live = $('[data-hv-live]', root), clr = $('[data-hv-clear]', root), go = $('[data-hv-go]', root);
var hero = root.classList.contains('hv-find--hero');
var opts = [], act = -1, open = false, timer = null, liveT = null, busyT = null, seq = 0;
var phL = inp.getAttribute('placeholder'), phS = inp.getAttribute('data-hv-short');
if (phS && window.matchMedia) { var mq = matchMedia('(max-width:480px)'), ph = function () { inp.setAttribute('placeholder', mq.matches ? phS : phL); }; ph(); if (mq.addEventListener) mq.addEventListener('change', ph); }
var api = { root: root, inp: inp, isOpen: function () { return open; } };
clr.tabIndex = -1;
var pan = mkPanel(id) || mkRow(id), how = 'type', force = null, note = $('[data-hv-note]', root) || (pan && pan.note), noteT = null;
if (pan && pan.live) live = pan.live;
inp.addEventListener('input', function () { how = 'type'; force = null; });
if (pan) pan.onBusy = function (on) { root.classList.toggle('hv-busy', on); if (on) { root.setAttribute('aria-busy', 'true'); live.textContent = 'Loading the answer…'; } else root.removeAttribute('aria-busy'); };
var noteSaid = null;
function tell(html, now) { clearTimeout(noteT); if (!note) return; if (!html) { note.hidden = true; note.innerHTML = ''; if (noteSaid !== null && live.textContent === noteSaid) live.textContent = ''; noteSaid = null; return; }
var put = function () { note.innerHTML = html; note.hidden = false; clearTimeout(liveT); live.textContent = noteSaid = note.textContent; };
if (now) put(); else { note.hidden = true; noteT = setTimeout(put, 650); } }
function setOpen(v) {
var was = open;
open = v; inp.setAttribute('aria-expanded', v ? 'true' : 'false');
root.classList.toggle('is-open', v);
if (v) fit();
pop.hidden = !v;
if (pan) pan.under(v ? pop : null);
if (!v) setAct(-1);
barState();
if (v && !was && !(pan && pan.row)) lift();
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
var vh = window.visualViewport ? visualViewport.height : innerHeight;
var bx = root.querySelector('.hv-find__box');
pop.style.top = (bx.offsetTop + bx.offsetHeight + 12) + 'px';
var top = bx.getBoundingClientRect().bottom + 12;
var zb = zone().bot; pop.style.setProperty('--hv-maxh', Math.max(120, Math.min(vh * 0.7, 640, zb - top - 12)) + 'px');
}
function say(t, ms) { clearTimeout(liveT); liveT = setTimeout(function () { live.textContent = t; }, ms == null ? 450 : ms); }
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
function first() {
var o = opts.filter(function (x) { return !x.hasAttribute('data-hv-fill') && !x.classList.contains('hv-o--more'); })[0];
if (!o) return false;
var row = o.closest('.hv-row'), q = o.hasAttribute('data-hv-quote') ? o : row && $('[data-hv-quote]', row);
(q || o).click();
return true;
}
function noMatch(v) { var t = String(v).trim(); if (t.length > 24) t = t.slice(0, 23) + '…'; return 'Nothing matched <b>“' + esc(t) + '”</b>. Try a size like <b>30x40</b>' + (pan && pan.row ? '.' : ', a town name, or a word like slab, warranty or carport.'); }
var EMPTYQ = 'Type the width and length in feet, like <b>30x40</b>.';
function empty() { if (!pan) return; pan.commit = true; pan.reset(); urlSize(''); tell(EMPTYQ, true); if (pan.noteFit) pan.noteFit(); }
function run(go) {
var v = inp.value, me = ++seq;
clr.hidden = !v;
if (pan) pan.commit = go === true || how === 'fast' || how === 'restore';
if (!v && pan) { pan.reset(); urlSize(''); tell(''); }
if (!v && hero) { setOpen(false); return; }
clearTimeout(busyT);
if (!IDX && how !== 'restore') busyT = setTimeout(function () { if (me !== seq) return; pop.setAttribute('aria-busy', 'true'); msg.innerHTML = '<p>Loading…</p>'; lb.innerHTML = ''; opts = []; ft.hidden = true; setOpen(true); }, 300);
load().then(function (d) { if (me !== seq || inp.value !== v) return; var h0 = how, fast = go === true || h0 === 'fast', quiet = h0 === 'restore' || h0 === 'focus'; how = 'type';
if (pan) pan.quiet = quiet;
var pr = pan && pan.run(d, v, force && force.v === v ? force.y : null, function (c) { if (me !== seq) return; if (!quiet) { if (!pan.row) say(c.say, fast ? 60 : 450); /* Round 21 A1: the page moves only on a commit, never on a live answer while typing */ if (fast) pan.fit(root.querySelector('.hv-find__box'), true); }
else if (h0 === 'restore' && urlLoad && pan.row) { urlLoad = false; if (window.scrollY < 40) pan.fit(root.querySelector('.hv-find__box'), false); } });
if (pr && pr.wait) { clearTimeout(busyT); tell(''); var r1 = pr.same ? null : sizeHint(d, v); if (r1) { paint(r1); setOpen(true); } else setOpen(false); return; }
if (pr && !pr.bad) { if (!quiet) rest = performance.now(); clearTimeout(busyT); tell(''); setOpen(false); return; }
if (!pan) { paint(search(d, v)); setOpen(true); if (go === true) first(); return; }
urlSize('');
var NOQ = noMatch(v), BADQ = pan.row ? NOQ : '<b>“' + esc(v.trim().slice(0, 24)) + '”</b> is not a building size we list. Type the width and length in feet, like <b>30x40</b>.';
if (h0 === 'restore') { pan.reset(); setOpen(false); tell(parseSize(v.trim()) ? BADQ : NOQ, true); if (urlLoad && pan.row && pan.noteFit) { urlLoad = false; if (window.scrollY < 40) pan.noteFit(); } return; }
var r = sizeHint(d, v);
var p0 = parseSize(v.trim());
if (!r && ((pr && pr.bad) || (p0 && p0.w !== undefined))) { clearTimeout(busyT); pan.reset(); setOpen(false); say(''); tell(pan.row && go !== true ? '' : BADQ, go === true); if (go === true && pan.noteFit) pan.noteFit(); return; }
if (r) pan.cancel(); else { r = search(d, v); pan.reset(); }
if (r.none) { clearTimeout(busyT); setOpen(false); say(''); tell(pan.row && go !== true ? '' : NOQ, go === true); if (go === true && pan.noteFit) pan.noteFit(); return; }
tell(''); paint(r); setOpen(true); if (go === true) first(); })
.catch(function () {
clearTimeout(busyT); if (me !== seq || inp.value !== v) return;
pop.removeAttribute('aria-busy');
msg.innerHTML = '<p>Search didn’t load. Check your connection and try again, or <a class="o" href="/sizes-and-prices/">see all sizes and prices</a>.</p>'; lb.innerHTML = ''; opts = []; ft.hidden = true; setOpen(true);
say('Search didn’t load. Try again.');
});
}
function toAct(ab) { ab.focus({ preventScroll: true }); var z = zone(), r = ab.getBoundingClientRect(); if (r.top >= z.top && r.bottom <= z.bot) return;
scrollOnce(function () { var q = ab.getBoundingClientRect(), y = zone(); return q.top < y.top ? q.top - y.top - 10 : q.bottom > y.bot ? q.bottom - y.bot + 12 : 0; }); }
function lift() {
}
inp.addEventListener('focus', function () { load().catch(function () {}); if (!(pan && pan.row)) lift(); if (!open && inp.value) { how = 'focus'; run(); } else if (!open && !hero) run(); });
inp.addEventListener('click', function () { if (!open && (inp.value || !hero)) run(); else if (!(pan && pan.row)) lift(); });
inp.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(run, 60); });
inp.addEventListener('keydown', function (e) {
var k = e.key;
if (k === 'ArrowDown') { e.preventDefault(); if (!open) { var p0 = parseSize(inp.value.trim()), ab = p0 && p0.w !== undefined && pan && pan.act && pan.act(); if (ab) { toAct(ab); return; } run(); return; } setAct(act + 1 < opts.length ? act + 1 : act); }
else if (k === 'ArrowUp') { e.preventDefault(); if (open) setAct(act > 0 ? act - 1 : -1); }
else if (k === 'Enter') { e.preventDefault(); if (open && act > -1 && opts[act]) opts[act].click(); else if (inp.value) { clearTimeout(timer); run(true); } else { clearTimeout(timer); empty(); } }
else if (k === 'Escape') {
if (open) { e.preventDefault(); e.stopPropagation(); setOpen(false); }
else if (inp.value) { e.preventDefault(); e.stopPropagation(); inp.value = ''; clr.hidden = true; seq++; }
}
else if (k === 'Tab') setOpen(false);
else if (k === 'Home' || k === 'End') setAct(-1);
});
inp.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !inp.value && pan) { if (pan.spot && pan.onClose) pan.onClose(); else pan.reset(); } });
clr.addEventListener('click', function () { inp.value = ''; inp.focus(); run(); });
root.addEventListener('submit', function (e) { e.preventDefault(); clearTimeout(timer); if (inp.value) run(true); else { empty(); inp.focus({ preventScroll: true }); if (!(pan && pan.row)) lift(); } });
pop.addEventListener('mousedown', function (e) { if (e.target.closest('button')) e.preventDefault(); });
pop.addEventListener('mousemove', function (e) { var o = e.target.closest('[role=option]'); if (o && opts.indexOf(o) !== act) setAct(opts.indexOf(o)); });
pop.addEventListener('click', function (e) {
var pk = e.target.closest('[data-hv-pickv]');
if (pk) { e.preventDefault(); var pv = pk.getAttribute('data-hv-pickv'); if (document.activeElement !== inp) inp.focus({ preventScroll: true }); inp.value = pv; clr.hidden = false; force = pk.hasAttribute('data-hv-y') ? { v: pv, y: pk.getAttribute('data-hv-y') } : null; how = 'fast'; setOpen(false); clearTimeout(timer); run(); return; }
var f = e.target.closest('[data-hv-fill]');
if (f) { e.preventDefault(); inp.value = f.getAttribute('data-hv-fill'); inp.focus(); run(); }
});
document.addEventListener('pointerdown', function (e) { if (open && !root.contains(e.target)) setOpen(false); });
if (window.visualViewport) visualViewport.addEventListener('resize', function () { if (open) fit(); });
api.close = function () { if (open) setOpen(false); };
api.fill = function (v) { how = 'fast'; inp.value = v; run(); };
if (pan && pan.spot) pan.onClose = function () { clearTimeout(timer); seq++; inp.value = ''; clr.hidden = true; tell(''); clearTimeout(liveT); live.textContent = ''; setOpen(false); stopAll(); pan.reset(true); urlSize('');
inp.focus({ preventScroll: true }); var bx = root.querySelector('.hv-find__box'), z = zone(), r = bx.getBoundingClientRect(); if (r.top < z.top || r.bottom > z.bot) scrollOnce(function () { return bx.getBoundingClientRect().top - (room().top + 4); }); };
var urlLoad = false;
function restore() { var u = urlGet(); if (!pan || u === inp.value) return; how = 'restore'; inp.value = u; run(); }
var early = window.hvPre && window.hvPre.q.some(function (e) { return e[0] !== 'r'; });
if (pan) { if (!early) whenCss(function () { urlLoad = true; restore(); }); window.addEventListener('pageshow', function (e) { if (e.persisted) restore(); }); }
finders.push(api);
});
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
document.addEventListener('click', function (e) {
var c = e.target.closest && e.target.closest('[data-hv-fill]');
if (!c || c.closest('[data-hv-pop]')) return;
e.preventDefault();
var fid = c.getAttribute('data-hv-for'), f = finders.filter(function (x) { return fid ? x.root.getAttribute('data-hv-finder') === fid : x.root.contains(c); })[0] || finders[0];
if (f) f.fill(c.getAttribute('data-hv-fill'));
});
$$('[data-hv-rail-track]').forEach(function (tr) {
var sec = tr.closest('section'), nav = $('[data-hv-railnav]', sec), bs = $$('[data-hv-rail]', sec);
var n = +tr.getAttribute('data-hv-count') || 0, bar = n && $('[data-hv-prog-bar]', sec), pos = n && $('[data-hv-prog]', sec), poss = $$('[data-hv-prog]', sec), raf = 0;
var strip = $('[data-hv-strip]', sec), inV = null, whole = tr.hasAttribute('data-hv-row');
function gap() { return parseFloat(getComputedStyle(tr).columnGap) || 0; }
function prog() {
raf = 0;
var sw = tr.scrollWidth, cw = tr.clientWidth, r = tr.getBoundingClientRect(), a = 0, z = 0;
var sl = tr.scrollLeft, cs = $$(':scope > .card', tr); n = cs.length;
cs.forEach(function (c, i) { var b = c.getBoundingClientRect(), vis = Math.min(b.right, r.right) - Math.max(b.left, r.left); if (whole ? b.left >= r.left - 1 && b.right <= r.right + 1 : vis >= b.width * .6) { if (!a) a = i + 1; z = i + 1; } });
bar.style.width = Math.min(100, cw / sw * 100) + '%'; bar.style.left = (sl / sw * 100) + '%';
if (!a) a = z = n;
var t = (a === z ? a : a + '–' + z) + ' of ' + n; poss.forEach(function (p) { if (p.textContent !== t) p.textContent = t; });
if (strip) { var lc = cs[a - 1], lk = lc && $('.card__ph', lc), ch = lk && $('[data-hv-href="' + lk.getAttribute('href') + '"]', strip) || null;
if (sl < 3 || $('.hv-sz--sel', strip) || $('.hv-sel', tr)) ch = null; /* Round 23 C4: and never beside an answer */
if (ch !== inV) { if (inV) inV.classList.remove('hv-sz--in'); inV = ch; if (ch) ch.classList.add('hv-sz--in'); } }
}
function upd() {
var max = tr.scrollWidth - tr.clientWidth - 2;
if (nav) nav.style.visibility = max > 0 ? '' : 'hidden';
bs.forEach(function (b) { b.disabled = +b.getAttribute('data-hv-rail') < 0 ? tr.scrollLeft <= 2 : tr.scrollLeft >= max; });
if (bar && pos && !raf) raf = requestAnimationFrame(prog);
tr.classList.toggle('hv-fr', tr.scrollLeft < max);
var eR = tr.getBoundingClientRect().right, cut = null;
for (var ci = 0; ci < tr.children.length && !cut; ci++) { var cq = tr.children[ci].getBoundingClientRect(); if (cq.width && cq.left < eR - 1 && cq.right > eR + 1) cut = cq; }
tr.classList.toggle('hv-fc', !!cut); if (cut) tr.style.setProperty('--hv-fw', Math.min(48, Math.round(eR - cut.left)) + 'px');
}
var padL = function () { return parseFloat(getComputedStyle(tr).scrollPaddingLeft) || 0; };
var lastW = -1;
function edge() { if (tr.clientWidth === lastW) return; lastW = tr.clientWidth; tr.style.paddingRight = ''; tr.style.gridAutoColumns = ''; var cs = [].slice.call(tr.children), c = cs[0]; if (!c) return;
var pr = parseFloat(getComputedStyle(tr).paddingRight) || 0, view = tr.clientWidth - padL() - pr, cw = c.offsetWidth, step = cw + gap(), k = Math.max(1, Math.floor((view + gap() + 1) / step));
if (k < 2) return;
var fill = tr.clientWidth - padL() - (k * step - gap()); if (fill > pr + 1) { tr.style.gridAutoColumns = cw + 'px'; tr.style.paddingRight = Math.round(fill) + 'px'; } }
function move(dir) { var r = tr.getBoundingClientRect(), base = r.left + padL(), cs = $$(':scope > .card, :scope > .hv-rail__all, :scope > .hv-lc', tr), i0 = -1, k = 1, i;
for (i = 0; i < cs.length; i++) { if (cs[i].getBoundingClientRect().left - base > -2) { i0 = i; break; } } if (i0 < 0) return;
if (n || innerWidth < 768) k = Math.max(1, cs.filter(function (c) { var b = c.getBoundingClientRect(); return b.left >= r.left - 1 && b.right <= r.right + 1; }).length);
var t;
t = Math.max(0, Math.min(cs.length - 1, i0 + dir * k));
var x = cs[t].getBoundingClientRect().left - base;
if (dir < 0 && t === 0) x = -tr.scrollLeft;
if (Math.abs(x) > 2) tr.scrollBy({ left: x, behavior: BEH }); }
bs.forEach(function (b) { b.addEventListener('click', function () { move(+b.getAttribute('data-hv-rail')); }); });
var started = false;
function start() { if (started) return; started = true;
edge(); tr.addEventListener('scroll', upd, { passive: true }); if (window.MutationObserver) new MutationObserver(function () { upd(); }).observe(tr, { childList: true }); window.addEventListener('resize', function () { edge(); upd(); }); upd();
if (window.ResizeObserver) { var ro = new ResizeObserver(function () { edge(); upd(); }); ro.observe(tr, { box: 'border-box' }); if (tr.firstElementChild) ro.observe(tr.firstElementChild, { box: 'border-box' }); } }
if ('IntersectionObserver' in window) { var rio = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { rio.disconnect(); start(); } }, { rootMargin: '800px 0px' }); rio.observe(tr); } else start();
bs.forEach(function (b) { b.addEventListener('focus', start); });
});
$$('img[data-hv-src]').forEach(function (img) { img.srcset = img.getAttribute('data-hv-srcset'); img.src = img.getAttribute('data-hv-src'); img.removeAttribute('data-hv-src'); img.removeAttribute('data-hv-srcset'); });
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
$$('[data-hv-wait]').forEach(function (x) { x.removeAttribute('data-hv-wait'); });
});
}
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
})();
