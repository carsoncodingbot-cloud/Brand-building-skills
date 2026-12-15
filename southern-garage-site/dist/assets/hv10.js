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
t.scrollIntoView({ behavior: BEH, block: 'center' }); t.focus({ preventScroll: true });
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
line.scrollIntoView({ behavior: BEH, block: 'start' });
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
var from = f ? $('.hv-find__in', f) : b;
handoff(o, b.getAttribute('data-hv-pick'), from);
});
document.addEventListener('click', function (e) {
var b = e.target.closest && e.target.closest('[data-quote-size]');
if (!b || b.hasAttribute('data-hv-quote') || b.closest('.hero')) return;
e.preventDefault(); e.stopPropagation();
var s = b.getAttribute('data-quote-size');
handoff({ building_type: 'Garage', size: s }, s.replace(/x/g, '×') + ' garage', b);
}, true);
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
var n = q.toLowerCase().replace(/[′'’‘"”“″]/g, ' ').replace(/\b(ft|feet|foot)\b\.?/g, ' ').replace(/[×*]/g, 'x').replace(/\bby\b/g, 'x').replace(/\s+/g, ' ').trim();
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
function stdRow(s, big, h) {
var hh = h || s[2];
return '<div class="hv-row" role="none"><a class="hv-o' + (big ? ' hv-o--big' : '') + '" role="option" href="/steel-buildings/' + esc(s[7]) + '/"><span class="hv-o__tx"><span class="hv-o__t n">' + sz(s[0], s[1], s[2]) + '</span><span class="hv-o__s">' + esc(s[3]) + ' · ' + xs(s[4]) + '</span>' +
priceRow([['Building only', s[5]], ['Building + slab', s[6]]]) + '</span></a>' + qBtn({ building_type: 'Garage', size: s[0] + 'x' + s[1] + 'x' + hh }, s[0] + ' by ' + s[1] + ' by ' + hh) + '</div>';
}
var KIND = { g: 'layout', s: 'layout', w: 'layout', c: 'carport', b: 'barn' };
function layRow(y, w, l) {
var o = { building_type: y[10].building_type, size: y[10].size, layout: y[11] };
if (w && !(y[0] === w && y[1] === l)) { var m = y[3].match(new RegExp('(?:^|\\D)' + w + '×' + l + '×(\\d+)')); if (m) o.size = w + 'x' + l + 'x' + m[1]; }
return '<div class="hv-row" role="none"><a class="hv-o" role="option" href="' + esc(y[7]) + '"><span class="hv-o__tx"><span class="hv-o__t">' + xs(y[3]) + ' · ' + esc(y[4]) + '</span><span class="hv-o__s">' + xs(y[5]) + '</span>' + priceRow(y[6], y[8]) + '</span></a>' + qBtn(o, 'this ' + KIND[y[8]] + ', ' + o.size.replace(/x/g, ' by '), o.size.replace(/x/g, '×') + (y[8] === 'c' ? ' carport' : y[8] === 'b' ? ' barn' : ' · ' + y[4])) + '</div>';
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
function group(label, rows, cls, more) {
if (!rows.length) return '';
var cut = rows.length > 5;
if (cut) rows = rows.slice(0, 5);
return '<div class="hv-gr' + (cls ? ' ' + cls : '') + '" role="group" aria-label="' + esc(label) + '"><p class="hv-gr__h" aria-hidden="true">' + esc(label) + '</p>' + rows.join('') + (cut && more ? '<a class="hv-o hv-o--more" role="option" href="' + esc(more) + '">See all ' + esc(label.toLowerCase()) + '</a>' : '') + '</div>';
}
function sugGroup(d, label) { return group(label || 'Try one', d.q.slice(0, 5).map(function (s) { return '<button type="button" class="hv-o hv-o--sug" role="option" data-hv-fill="' + esc(s) + '">' + esc(s) + '</button>'; }), 'hv-gr--sug'); }
function foot(d) {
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
function urlSize(v) { try { var u = new URL(location.href); if (v) u.searchParams.set('size', v); else u.searchParams.delete('size'); if (u.href !== location.href) history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch (e) {} }
function whenCss(f) { var l = $('link[rel=stylesheet][href*="/assets/hv-home-"]'), done = false, go = function () { if (!done) { done = true; f(); } };
if (!l || l.sheet) { go(); return; } l.addEventListener('load', go); l.addEventListener('error', go); setTimeout(go, 4000); }
function urlGet() { try { var v = new URLSearchParams(location.search).get('size') || ''; return /^\d{1,3}x\d{1,3}(x\d{1,2})?$/.test(v) ? v : ''; } catch (e) { return ''; } }
function mkPanel(id) {
var el = $('[data-hv-panel="' + id + '"]'); if (!el) return null;
var def = el.getAttribute('data-hv-default') || '';
var tr = $('[data-hv-rail-track]'), other = $('[data-st="other"]', el);
var orig = $$('[data-hv-quote]', el).map(function (b) { return [b, b.getAttribute('data-hv-quote'), b.getAttribute('data-hv-pick'), b.innerHTML]; });
var rows = {}; try { JSON.parse(el.getAttribute('data-hv-sizes') || '[]').forEach(function (r) { rows[r[0]] = r; }); } catch (e) {}
var tpl = $('[data-st]:not([data-st="other"])', el);
function art(k) {
var a = $('[data-st="' + k + '"]', el); if (a || !rows[k] || !tpl) return a;
var r = rows[k], wl = k.split('x'), name = wl[0] + '×' + wl[1] + '×' + r[1], o = JSON.stringify({ building_type: 'Garage', size: k + 'x' + r[1] });
a = tpl.cloneNode(true); a.setAttribute('data-st', k); a.hidden = true; a.classList.remove('hv-enter');
var img = $('img', a); img.alt = r[11]; img.srcset = '/covers/' + r[8] + '-480.webp 480w, ' + r[9] + ' 640w, ' + r[10] + ' 960w, /covers/' + r[8] + '-1280.webp 1280w'; img.src = r[9];
var ks = $$('.hv-res__k>span', a); ks[ks.length - 1].textContent = r[3];
$('.hv-res__sz', a).textContent = name;
var me = $$('.hv-res__meta>span', a); me[0].textContent = r[4] + ' sq ft'; me[1].textContent = r[5];
var bs = $$('.hv-res__pr b', a); wb(bs[0], r[6]); wb(bs[1], r[7]);
var hn = $('[data-hv-hnote]', a); hn.textContent = ''; hn.hidden = true;
var q = $('[data-hv-quote]', a); q.setAttribute('data-hv-quote', o); q.setAttribute('data-hv-pick', name + ' garage'); orig.push([q, o, name + ' garage', q.innerHTML]);
var mo = $('.hv-res__more', a); mo.href = '/steel-buildings/' + r[2] + '/'; $('.sr', mo).textContent = 'of the ' + wl[0] + ' by ' + wl[1];
el.insertBefore(a, other); return a;
}
function show(k) { $$('[data-st]', el).forEach(function (x) { x.hidden = x.getAttribute('data-st') !== k; }); el.setAttribute('data-hv-state', k || 'empty'); }
var mini = el.classList.contains('hv-res--mini'), phone = window.matchMedia ? matchMedia('(max-width:767px)') : { matches: false };
function cardFor(k) { return k && tr ? $$('[data-quote-size]', tr).map(function (b) { return b.getAttribute('data-quote-size').indexOf(k + 'x') === 0 ? b.closest('.card') : null; }).filter(Boolean)[0] : null; }
var railSeen = false;
var pend = null, zero = false;
function skipped() { return !!(tr && tr.checkVisibility && !tr.checkVisibility({ contentVisibilityAuto: true })); }
function unpend() { if ((!pend && !zero) || skipped()) return; if (!pend) { zero = false; tr.scrollTo({ left: 0 }); return; } zero = false; var c = pend; pend = null; requestAnimationFrame(function () { if (c.classList.contains('is-hv')) mark(c, true, railTo(c)); }); }
if (tr) { document.addEventListener('contentvisibilityautostatechange', function (e) { if ((pend || zero) && !e.skipped && e.target.contains(tr)) unpend(); }, true);
if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { if (es[0].isIntersecting) unpend(); }, { rootMargin: '200px 0px' }).observe(tr); }
function railTo(c) { if (!tr || !c) return null; var pad = parseFloat(getComputedStyle(tr).scrollPaddingLeft) || 0; return tr.scrollLeft + c.getBoundingClientRect().left - tr.getBoundingClientRect().left - pad; }
function mark(c, instant, to) {
if (!tr) return;
if (c && to === false) { pend = c; $$('.is-hv', tr).forEach(function (x) { if (x !== c) x.classList.remove('is-hv'); }); c.classList.add('is-hv'); return; }
pend = null; if (c) zero = false;
if (c && to != null) { $$('.is-hv', tr).forEach(function (x) { if (x !== c) x.classList.remove('is-hv'); }); c.classList.add('is-hv'); var bh = instant || !railSeen ? 'auto' : BEH;
requestAnimationFrame(function () { requestAnimationFrame(function () { if (c.classList.contains('is-hv')) tr.scrollTo({ left: to, behavior: bh }); }); }); return; }
if (!c && mini && phone.matches && def) c = cardFor(def);
var had = $$('.is-hv', tr);
had.forEach(function (x) { if (x !== c) x.classList.remove('is-hv'); });
var how = instant || !railSeen ? 'auto' : BEH;
if (!c) { if (had.length && skipped()) zero = true; else if (had.length && tr.scrollLeft > 0) tr.scrollTo({ left: 0, behavior: how }); return; }
c.classList.add('is-hv');
var pad = parseFloat(getComputedStyle(tr).scrollPaddingLeft) || 0, dx = c.getBoundingClientRect().left - tr.getBoundingClientRect().left - pad;
if (Math.abs(dx) > 1) tr.scrollBy({ left: dx, behavior: how });
}
if (tr && mini && 'IntersectionObserver' in window) { var mio = new IntersectionObserver(function (es) { if (!es[0].isIntersecting) return; mio.disconnect(); if (!cur) mark(null, true); setTimeout(function () { railSeen = true; }, 50); }, { rootMargin: '400px 0px' }); mio.observe(tr); }
else railSeen = true;
var cur = '', enterT = 0;
function unenter() { clearTimeout(enterT); $$('.hv-enter', el).forEach(function (x) { x.classList.remove('hv-enter'); }); }
function pop(a) { var again = a && a.classList.contains('hv-enter'); unenter(); if (RM || !a) return; if (again) void a.offsetWidth; a.classList.add('hv-enter'); enterT = setTimeout(unenter, 1100); }
function reset() {
cur = ''; hit(''); mark(null); unenter();
orig.forEach(function (o) { o[0].setAttribute('data-hv-quote', o[1]); o[0].setAttribute('data-hv-pick', o[2]); o[0].innerHTML = o[3]; });
$$('[data-hv-hnote]', el).forEach(function (n) { n.textContent = ''; n.hidden = true; });
other.innerHTML = '';
el.classList.toggle('is-ex', !!def); show(def || 'empty'); unfit(); stk($('[data-st]:not([hidden])', el));
}
var mk = art;
function over(a) { return $$('.hv-res__pr b', a).some(function (b) { var d = b.closest('.hv-res__pr > div'), r = b.getBoundingClientRect(), q = d && d.getBoundingClientRect(); return q && r.width && (r.right > q.right + 0.5 || r.left < q.left - 0.5); }); }
function stk(a) { if (!el.classList.contains('hv-res--stack') && a && a !== other && over(a)) el.classList.add('hv-res--stack'); }
var STEPS = ['hv-res--t1', 'hv-res--t2', 'hv-res--t3'];
function unfit() { el.classList.remove('hv-res--t1', 'hv-res--t2', 'hv-res--t3', 'hv-res--t4', 'hv-res--stack'); el.style.removeProperty('--hv-phw'); }
function span(a) { var r = a.getBoundingClientRect(), b = $('.hv-res__act .btn', a); return (b ? b.getBoundingClientRect().bottom : r.bottom) - r.top; }
function size(a) {
unfit(); if (!a || a === other) return;
var z = zone(), room = z.bot - z.top - 24;
stk(a); if (span(a) <= room) return;
for (var i = 0; i < STEPS.length; i++) { el.classList.add(STEPS[i]); if (i === 1) { el.classList.remove('hv-res--stack'); stk(a); } if (span(a) <= room) return; }
}
function stkNow() { if (!el.classList.contains('is-ex')) return; el.classList.remove('hv-res--stack'); stk($('[data-st]:not([hidden])', el)); }
whenCss(stkNow); var stT = 0; window.addEventListener('resize', function () { clearTimeout(stT); stT = setTimeout(stkNow, 150); });
function still() { if (el.classList.contains('hv-nohov')) return; el.classList.add('hv-nohov');
window.addEventListener('pointermove', function m() { el.classList.remove('hv-nohov'); window.removeEventListener('pointermove', m); }, { passive: true }); }
var fitT = 0, fitWait = null;
function fit(field, fast) {
clearTimeout(fitT); fitWait = null;
fitT = setTimeout(function () {
var a = $('[data-st]:not([hidden])', el); if (!a || el.classList.contains('is-ex')) return;
var vv = window.visualViewport; if (vv && vv.height < innerHeight * 0.75) { fitWait = field; return; }
var z = zone(), room = z.bot - z.top - 28, r = a.getBoundingClientRect(), lift = 0;
try { lift = new DOMMatrixReadOnly(getComputedStyle(el).transform).m42 || 0; } catch (e) {}
var top = r.top - lift, bottom = r.bottom - lift;
if (a !== other) { var dy0 = top - z.top - 12; if (Math.abs(dy0) > 2) { still(); window.scrollBy({ top: dy0, behavior: BEH }); } return; }
if (r.height > room) { var key = $('.hv-res__ly li', a) || $('.hv-res__act', a) || $('.btn', a), y = 0, n = key; while (n && n !== a) { y += n.offsetTop; n = n.offsetParent; } if (key) bottom = n === a ? r.top + a.clientTop + y + key.offsetHeight : key.getBoundingClientRect().bottom; if (bottom - top > room) top = bottom - room; }
if (field) { var f = field.getBoundingClientRect(); if (f.height && bottom - Math.min(f.top, top) <= room) top = Math.min(f.top, top); }
var dy = top < z.top + 12 ? top - z.top - 14 : bottom > z.bot - 12 ? bottom - z.bot + 14 : 0;
if (Math.abs(dy) > 2) { still(); window.scrollBy({ top: dy, behavior: BEH }); }
}, fast ? 80 : 700);
}
if (window.visualViewport) visualViewport.addEventListener('resize', function () { if (fitWait && visualViewport.height >= innerHeight * 0.75) fit(fitWait, true); });
function quoteBtn(o, name, txt, cls) { return '<button type="button" class="btn' + (cls ? ' ' + cls : '') + '" data-hv-quote="' + esc(JSON.stringify(o)) + '" data-hv-pick="' + esc(name) + '">' + txt + ' ' + ARROW + '</button>'; }
function run(d, v) {
var fo = other.contains(document.activeElement), r0 = run0(d, v);
if (fo && r0) { var a = $('[data-st]:not([hidden])', el), h = a && $('.hv-res__sz, .hv-res__h', a); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }
return r0;
}
function run0(d, v) {
var p = parseSize(v.trim());
if (!p || p.w === undefined || !sane(p)) { reset(); return null; }
var hs = {}; d.s.forEach(function (s) { hs[s[2]] = 1; }); d.y.forEach(function (y) { hs[y[2]] = 1; });
var real = !p.h || !!hs[p.h], w = p.w, l = p.l;
var s = d.s.filter(function (x) { return x[0] === w && x[1] === l; })[0];
var rc = s && tr ? $$('[data-quote-size]', tr).map(function (b) { return b.getAttribute('data-quote-size') === s[0] + 'x' + s[1] + 'x' + s[2] ? b.closest('.card') : null; }).filter(Boolean)[0] : null;
if (s) {
var h = p.h && real ? p.h : s[2], o = { building_type: 'Garage', size: w + 'x' + l + 'x' + h }, name = w + '×' + l + '×' + h + ' garage';
var note = h !== s[2] ? 'Prices shown are for ' + s[2] + '′ walls. Your quote will be for ' + h + '′.' : (p.h && !real ? 'We don’t list ' + p.h + '′ walls, so these prices are for ' + s[2] + '′ walls.' : '');
var was = cur; reset(); el.classList.remove('is-ex'); cur = 's' + w + 'x' + l;
var art = mk(w + 'x' + l);
$$('[data-hv-quote]', art).forEach(function (b) { b.setAttribute('data-hv-quote', JSON.stringify(o)); b.setAttribute('data-hv-pick', name); });
var hn = $('[data-hv-hnote]', art); if (hn) { hn.textContent = note; hn.hidden = !note; }
show(w + 'x' + l); size(art); var rto = rc && skipped() ? false : railTo(rc); if (cur !== was) pop(art);
hit(w + 'x' + l); urlSize(w + 'x' + l + (p.h ? 'x' + p.h : ''));
if (tr) mark(rc, false, rto);
return { say: plain(w + 'x' + l + 'x' + s[2]) + ', ' + s[3] + ': building only ' + s[5] + ' plus tax; building plus slab ' + s[6] + ' plus tax.' + (note ? ' ' + note : ''), o: o, name: name };
}
var was2 = cur; reset(); el.classList.remove('is-ex'); cur = 'o' + w + 'x' + l;
var key = new RegExp('(?:^|\\D)' + w + '×' + l + '×');
var lays = d.y.filter(function (y) { return (y[0] === w && y[1] === l) || key.test(y[3]); }).sort(function (a, b) { return ((b[2] === p.h) - (a[2] === p.h)) || ((b[8] === 'g') - (a[8] === 'g')); }).slice(0, 3);
var near = d.s.slice().sort(function (a, b) { return Math.hypot(a[0] - w, a[1] - l) - Math.hypot(b[0] - w, b[1] - l); }).slice(0, 3);
var lo = function (y) { var m = y[3].match(new RegExp('(?:^|\\D)' + w + '×' + l + '×(\\d+)')); return { building_type: y[10].building_type, size: m ? w + 'x' + l + 'x' + m[1] : y[10].size, layout: y[11] }; };
var lname = function (y, o) { return o.size.replace(/x/g, '×') + (y[8] === 'c' ? ' carport' : y[8] === 'b' ? ' barn' : ' · ' + y[4]); };
var exact = { building_type: 'Garage', size: w + 'x' + l + (p.h && real ? 'x' + p.h : '') }, ename = exact.size.replace(/x/g, '×') + ' garage';
var html = '<p class="hv-res__h"><b class="n">' + sz(w, l, p.h) + '</b> is not one of our ' + d.s.length + ' standard sizes.</p>' +
(lays.length ? '<p class="hv-res__m">' + (lays.length === 1 ? 'It has a typical price as a layout:' : 'It has typical prices as a layout:') + '</p><ul class="hv-res__ly">' + lays.map(function (y) { var o = lo(y); return '<li><span class="hv-res__lt">' + xs(y[3]) + ' · ' + esc(y[4]) + '</span>' + priceRow(y[6], y[8]) + quoteBtn(o, lname(y, o), 'Price this ' + KIND[y[8]], 'btn--sm') + '</li>'; }).join('') + '</ul>'
: '<p class="hv-res__m">There is no listed price for it, but we price any size. Send it and a builder prices this exact size for you.</p>' + quoteBtn(exact, ename, 'Price ' + exact.size.replace(/x/g, '×'), 'hv-res__go')) +
'<p class="hv-res__nh">Closest standard sizes</p><p class="hv-res__near">' + near.map(function (n) { return '<button type="button" class="hv-chip" data-hv-fill="' + n[0] + 'x' + n[1] + '" data-hv-for="' + id + '">' + sz(n[0], n[1]) + '</button>'; }).join('') + '</p>';
other.innerHTML = html; show('other'); size(other); mark(null); if (cur !== was2) pop(other); urlSize(w + 'x' + l + (p.h ? 'x' + p.h : ''));
var go = lays.length ? lo(lays[0]) : exact;
return { say: plain(w + 'x' + l) + ' is not one of our standard sizes. ' + (lays.length ? lays.length + (lays.length === 1 ? ' layout has' : ' layouts have') + ' a typical price.' : 'There is no listed price for it.'), o: go, name: lays.length ? lname(lays[0], go) : ename };
}
reset();
return { run: run, reset: reset, fit: fit, el: el };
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
var pan = mkPanel(id), how = 'type';
inp.addEventListener('input', function () { how = 'type'; });
function setOpen(v) {
var was = open;
open = v; inp.setAttribute('aria-expanded', v ? 'true' : 'false');
root.classList.toggle('is-open', v);
if (v) fit();
pop.hidden = !v;
if (!v) setAct(-1);
barState();
if (v && !was) lift();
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
function say(t) { clearTimeout(liveT); liveT = setTimeout(function () { live.textContent = t; }, 450); }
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
function run(go) {
var v = inp.value, me = ++seq;
clr.hidden = !v;
if (!v && pan) { pan.reset(); urlSize(''); }
if (!v && hero) { setOpen(false); return; }
clearTimeout(busyT);
if (!IDX && how !== 'restore') busyT = setTimeout(function () { if (me !== seq) return; pop.setAttribute('aria-busy', 'true'); msg.innerHTML = '<p>Loading…</p>'; lb.innerHTML = ''; opts = []; ft.hidden = true; setOpen(true); }, 300);
load().then(function (d) { if (me !== seq || inp.value !== v) return; var pr = pan && pan.run(d, v), h0 = how; how = 'type'; if (pr) { clearTimeout(busyT); setOpen(false); if (h0 !== 'restore') say(pr.say); if (go === true) handoff(pr.o, pr.name, inp); else if (h0 !== 'restore') pan.fit(root.querySelector('.hv-find__box'), h0 === 'fast'); return; } if (pan) urlSize(''); if (h0 === 'restore') return; paint(search(d, v)); setOpen(true); if (go === true && !typeGo(v, inp)) first(); })
.catch(function () {
clearTimeout(busyT); if (me !== seq || inp.value !== v) return;
pop.removeAttribute('aria-busy');
msg.innerHTML = '<p>Search didn’t load. Check your connection and try again, or <a class="o" href="/sizes-and-prices/">see all sizes and prices</a>.</p>'; lb.innerHTML = ''; opts = []; ft.hidden = true; setOpen(true);
say('Search didn’t load. Try again.');
});
}
function lift() {
var hdr = $('.hdr'), hh = hdr ? hdr.getBoundingClientRect().height : 0, box = root.querySelector('.hv-find__box').getBoundingClientRect();
if (innerWidth > 900 && box.bottom + 340 < innerHeight) return;
var pnl = innerWidth > 900 && $('[data-hv-panel="' + root.getAttribute('data-hv-finder') + '"]'), pr = pnl && pnl.getBoundingClientRect();
var y = Math.min(box.top, pr && pr.height && pr.left >= box.right ? pr.top : box.top) + scrollY - hh - 16;
if (Math.abs(scrollY - y) > 8) {
window.scrollTo({ top: y, behavior: BEH });
var done = function () { window.removeEventListener('scrollend', done); clearTimeout(t); fit(); }, t = setTimeout(done, 700);
window.addEventListener('scrollend', done);
}
}
inp.addEventListener('focus', function () { load().catch(function () {}); lift(); if (!open && inp.value) run(); else if (!open && !hero) run(); });
inp.addEventListener('click', function () { if (!open && (inp.value || !hero)) run(); else lift(); });
inp.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(run, 60); });
inp.addEventListener('keydown', function (e) {
var k = e.key;
if (k === 'ArrowDown') { e.preventDefault(); if (!open) { run(); return; } setAct(act + 1 < opts.length ? act + 1 : act); }
else if (k === 'ArrowUp') { e.preventDefault(); if (open) setAct(act > 0 ? act - 1 : -1); }
else if (k === 'Enter') { e.preventDefault(); if (open && act > -1 && opts[act]) opts[act].click(); else if (inp.value) { clearTimeout(timer); run(true); } }
else if (k === 'Escape') {
if (open) { e.preventDefault(); e.stopPropagation(); setOpen(false); }
else if (inp.value) { e.preventDefault(); e.stopPropagation(); inp.value = ''; clr.hidden = true; seq++; }
}
else if (k === 'Tab') setOpen(false);
else if (k === 'Home' || k === 'End') setAct(-1);
});
inp.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !inp.value && pan) pan.reset(); });
clr.addEventListener('click', function () { inp.value = ''; inp.focus(); run(); });
root.addEventListener('submit', function (e) { e.preventDefault(); clearTimeout(timer); if (inp.value) run(true); else { inp.focus({ preventScroll: true }); lift(); } });
pop.addEventListener('mousedown', function (e) { if (e.target.closest('button')) e.preventDefault(); });
pop.addEventListener('mousemove', function (e) { var o = e.target.closest('[role=option]'); if (o && opts.indexOf(o) !== act) setAct(opts.indexOf(o)); });
pop.addEventListener('click', function (e) {
var f = e.target.closest('[data-hv-fill]');
if (f) { e.preventDefault(); inp.value = f.getAttribute('data-hv-fill'); inp.focus(); run(); }
});
document.addEventListener('pointerdown', function (e) { if (open && !root.contains(e.target)) setOpen(false); });
if (window.visualViewport) visualViewport.addEventListener('resize', function () { if (open) fit(); });
api.close = function () { if (open) setOpen(false); };
api.fill = function (v) { how = 'fast'; inp.value = v; run(); };
function restore() { var u = urlGet(); if (!pan || u === inp.value) return; how = 'restore'; inp.value = u; run(); }
var early = window.hvPre && window.hvPre.q.some(function (e) { return e[0] !== 'r'; });
if (pan) { if (!early) whenCss(restore); window.addEventListener('pageshow', function (e) { if (e.persisted) restore(); }); }
finders.push(api);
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
var n = +tr.getAttribute('data-hv-count') || 0, bar = n && $('[data-hv-prog-bar]', sec), pos = n && $('[data-hv-prog]', sec), raf = 0;
function gap() { return parseFloat(getComputedStyle(tr).columnGap) || 0; }
function prog() {
raf = 0;
var sw = tr.scrollWidth, cw = tr.clientWidth, r = tr.getBoundingClientRect(), a = 0, z = 0;
var sl = tr.scrollLeft;
[].slice.call(tr.children, 0, n).forEach(function (c, i) { var b = c.getBoundingClientRect(), vis = Math.min(b.right, r.right) - Math.max(b.left, r.left); if (vis >= b.width * .6) { if (!a) a = i + 1; z = i + 1; } });
bar.style.width = Math.min(100, cw / sw * 100) + '%'; bar.style.left = (sl / sw * 100) + '%';
if (!a) a = z = n;
pos.textContent = (a === z ? a : a + '–' + z) + ' of ' + n;
}
function upd() {
var max = tr.scrollWidth - tr.clientWidth - 2;
if (nav) nav.style.visibility = max > 0 ? '' : 'hidden';
bs.forEach(function (b) { b.disabled = +b.getAttribute('data-hv-rail') < 0 ? tr.scrollLeft <= 2 : tr.scrollLeft >= max; });
if (bar && pos && !raf) raf = requestAnimationFrame(prog);
}
var padL = function () { return parseFloat(getComputedStyle(tr).scrollPaddingLeft) || 0; };
var lastW = -1;
function edge() { if (tr.clientWidth === lastW) return; lastW = tr.clientWidth; tr.style.paddingRight = ''; tr.style.gridAutoColumns = ''; var cs = [].slice.call(tr.children), c = cs[0]; if (!c) return;
var pr = parseFloat(getComputedStyle(tr).paddingRight) || 0, view = tr.clientWidth - padL() - pr, cw = c.offsetWidth, step = cw + gap(), k = Math.max(1, Math.floor((view + gap() + 1) / step));
var fill = tr.clientWidth - padL() - (k * step - gap()); if (fill > pr + 1) { tr.style.gridAutoColumns = cw + 'px'; tr.style.paddingRight = Math.round(fill) + 'px'; } }
function move(dir) { var base = tr.getBoundingClientRect().left + padL(), cs = [].slice.call(tr.children), x = null, i, d;
if (dir < 0) { for (i = cs.length - 1; i >= 0; i--) { d = cs[i].getBoundingClientRect().left - base; if (d < -2) { x = d; break; } } }
else { for (i = 0; i < cs.length; i++) { d = cs[i].getBoundingClientRect().left - base; if (d > 2) { x = d; break; } } }
if (x !== null) tr.scrollBy({ left: x, behavior: BEH }); }
bs.forEach(function (b) { b.addEventListener('click', function () { move(+b.getAttribute('data-hv-rail')); }); });
var started = false;
function start() { if (started) return; started = true;
edge(); tr.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', function () { edge(); upd(); }); upd();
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
