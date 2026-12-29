(function () {
var C = window.SG_CONFIG || {}, KEY = C.turnstile || '', G = window.SG_GUARD = {};
var HP = 'sg_leave_blank';
var HP2 = 'company_website';
function hp2() {
var v = '';
try { [].forEach.call(document.querySelectorAll('input[name="' + HP2 + '"]'), function (i) {
if (!i.value) return;
var auto = false; try { auto = i.matches(':autofill'); } catch (e) {} if (!auto) { try { auto = i.matches(':-webkit-autofill'); } catch (e) {} }
if (auto) { i.value = ''; return; }
v = i.value;
}); } catch (e) {}
return v;
}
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
G.trap = function () { var v = ''; try { [].forEach.call(document.querySelectorAll('input[name="' + HP + '"]'), function (i) { if (i.value) v = i.value; }); } catch (e) {} return v || hp2(); };
var loading = null, box = null;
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
var SEND_WAIT = 3500, GIVE_UP = 10000, FRESH = 240000;
var st = null;   // the one running check: { wid, token, at, started, errs, dead, tick, waiters, onTick }
function drop() { var o = st; st = null; if (o) { try { if (o.wid !== null && window.turnstile) window.turnstile.remove(o.wid); } catch (e) {} } }
function wake(me) { var w = me.waiters; me.waiters = []; w.forEach(function (f) { try { f(); } catch (e) {} }); }
function begin() {
if (!KEY) return null;
if (st && (st.dead || !st.token || Date.now() - st.at < FRESH)) return st;   // running, finished for good, or holding a fresh token
drop();
var me = st = { wid: null, token: '', at: 0, started: Date.now(), errs: 0, dead: false, tick: false, waiters: [], onTick: null };
load(function (ok) {
if (st !== me) return;
if (!ok || !window.turnstile) { me.dead = true; return wake(me); }
try {
if (!box) { box = document.createElement('div'); box.style.cssText = 'position:fixed;left:0;bottom:0;z-index:2147483000'; document.body.appendChild(box); }
me.wid = window.turnstile.render(box, { sitekey: KEY, appearance: 'interaction-only', 'retry-interval': 2000,
callback: function (t) { me.token = t || ''; me.at = Date.now(); wake(me); },
'expired-callback': function () { me.token = ''; },
'before-interactive-callback': function () { me.tick = true; if (me.onTick) me.onTick(); },
'error-callback': function () { if (++me.errs >= 2) { me.dead = true; wake(me); } return true; },
'timeout-callback': function () {}, 'unsupported-callback': function () { me.dead = true; wake(me); } });
} catch (e) { me.dead = true; wake(me); }
});
return me;
}
G.warm = function () { begin(); };
G.token = function (cb) {
var me = begin(); if (!me) return cb('');
if (me.dead && !me.token) { drop(); me = begin(); }   // an earlier try failed for good: a new send gets one new try
var done = false, tm = null;
function fin() {
if (done) return; done = true; clearTimeout(tm); me.onTick = null;
var t = (me.token && Date.now() - me.at < FRESH + 30000) ? me.token : '';
if (st === me) drop();   // the token is spent (or was never made): the next send starts a new check
cb(t);
}
if (me.token || me.dead) return fin();
me.waiters.push(fin);
me.onTick = function () { clearTimeout(tm); tm = setTimeout(fin, 90000); };
if (me.tick) return me.onTick();
tm = setTimeout(fin, Math.min(SEND_WAIT, Math.max(0, GIVE_UP - (Date.now() - me.started))));
};
G.stamp = function (payload, cb) {
try { if (window.SG_TRACK && SG_TRACK.attr) { var a = SG_TRACK.attr(); for (var k in a) if (!(k in payload) || k === 'landing_page') payload[k] = a[k]; } } catch (e) {}
payload[HP2] = hp2();
payload[HP] = G.trap();
G.token(function (t) { if (t) payload.cf_turnstile_token = t; cb(payload); });
};
function used(ev) { try { if (ev.target && ev.target.closest && ev.target.closest('#sg-pop,#sg-quote,.qcard')) G.warm(); } catch (e) {} }
document.addEventListener('focusin', used); document.addEventListener('pointerdown', used, { passive: true });
})();
