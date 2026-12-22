(function () {
var C = window.SG_CONFIG || {}, KEY = C.turnstile || '', G = window.SG_GUARD = {};
var HP = 'sg_leave_blank';
function trap() {
try {
if (document.querySelector('input[name="' + HP + '"]')) return;
var i = document.createElement('input');
i.type = 'text'; i.name = HP; i.tabIndex = -1; i.autocomplete = 'off'; i.setAttribute('aria-hidden', 'true'); i.style.cssText = 'display:none!important';
i.setAttribute('data-lpignore', 'true'); i.setAttribute('data-1p-ignore', 'true'); i.setAttribute('data-bwignore', 'true'); i.setAttribute('data-form-type', 'other');
document.body.appendChild(i);
} catch (e) {}
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', trap); else trap();
G.trap = function () { var v = ''; try { [].forEach.call(document.querySelectorAll('input[name="' + HP + '"]'), function (i) { if (i.value) v = i.value; }); } catch (e) {} return v; };
var loading = null, wid = null, box = null;
function load(cb) {
if (!KEY) return cb(false);
if (window.turnstile) return cb(true);
if (loading) { loading.push(cb); return; }
loading = [cb];
var mine = loading, fin = function (ok) { if (loading !== mine) return; loading = null; mine.forEach(function (f) { try { f(ok); } catch (e) {} }); };
try {
window.__sgTs = function () { fin(true); };
var s = document.createElement('script'); s.async = true; s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=__sgTs';
s.onerror = function () { fin(false); }; document.head.appendChild(s);
setTimeout(function () { fin(!!window.turnstile); }, 6000);
} catch (e) { fin(false); }
}
G.warm = function () { load(function () {}); };
G.token = function (cb) {
var done = false, tm = null, errs = 0, fin = function (t) { if (done) return; done = true; clearTimeout(tm);
try { if (wid !== null && window.turnstile) window.turnstile.remove(wid); } catch (e) {} wid = null; cb(t || ''); };
load(function (ok) {
if (!ok || !window.turnstile) return fin('');
try {
tm = setTimeout(function () { fin(''); }, 12000);
if (!box) { box = document.createElement('div'); box.style.cssText = 'position:fixed;left:0;bottom:0;z-index:2147483000'; document.body.appendChild(box); }
if (wid !== null) { try { window.turnstile.remove(wid); } catch (e) {} wid = null; }   // a token works once: every send gets a fresh one
wid = window.turnstile.render(box, { sitekey: KEY, appearance: 'interaction-only', 'retry-interval': 2000, callback: function (t) { fin(t); },
'before-interactive-callback': function () { clearTimeout(tm); tm = setTimeout(function () { fin(''); }, 90000); },
'error-callback': function () { if (++errs >= 2) fin(''); return true; }, 'timeout-callback': function () {}, 'unsupported-callback': function () { fin(''); } });
} catch (e) { fin(''); }
});
};
G.stamp = function (payload, cb) {
try { if (window.SG_TRACK && SG_TRACK.attr) { var a = SG_TRACK.attr(); for (var k in a) if (!(k in payload) || k === 'landing_page') payload[k] = a[k]; } } catch (e) {}
payload[HP] = G.trap();
G.token(function (t) { if (t) payload.cf_turnstile_token = t; cb(payload); });
};
document.addEventListener('focusin', function w(ev) { try { if (ev.target && ev.target.closest && ev.target.closest('#sg-pop,#sg-quote,.qcard')) { document.removeEventListener('focusin', w); G.warm(); } } catch (e) {} });
})();
