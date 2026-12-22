(function(){
/* Dealer program page: the application funnel, the "run a lead" walk-through and the lead check.
   Everything here is scoped to elements that only exist on that page.
   This script sits in the page body, above the line that sets window.SG_CONFIG, so it waits for the page to finish loading
   before it reads the config. (Reading it straight away would find no webhook and nothing would ever be sent.) */
if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
function start(){
var CFG = window.SG_CONFIG || {};
var PHONE = CFG.phone || '(205) 941-6115', PHONE_HREF = CFG.phoneHref || 'tel:+12059416115';
var $ = function(s, r){ return (r || document).querySelector(s); };
var $$ = function(s, r){ return [].slice.call((r || document).querySelectorAll(s)); };
var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
var TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
var LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8.5 11V8a3.5 3.5 0 017 0v3"/></svg>';
var ARROW = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
var CHECK = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>';

/* ══════════════ APPLICATION FUNNEL ══════════════ */
var body = $('#dlr-body');
if(body){
  var bar = $('#dlr-bar'), track = $('#dlr-track'), stampsEl = $('#dlr-stamps'), meter = $('#dlr-meter');
  var answers = {business_type:'', monthly_leads:'', lead_handling:'', crm:'', investment:'', name:'', business_name:'', phone:'', email:'', zip:''};
  var step = 0;
  function opt(v, label, sub, cls){ return '<button type="button" class="qopt'+(cls?' '+cls:'')+'" data-v="'+v+'"><span>'+label+(sub?'<small>'+sub+'</small>':'')+'</span></button>'; }
  function hint(t){ return ' <span class="qhint">'+t+'</span>'; }
  function pick(q, key, opts, one){ return '<div class="qq">'+q+'</div><div class="qopts'+(one?' qopts--one':'')+'" data-key="'+key+'">'+opts.join('')+'</div>'; }
  var steps = [
    { name:'Type', stamp:'The speed-to-lead system', html:function(){ return pick('What do you run today?', 'business_type', [
        opt('Building or carport dealer','Building or carport dealer'), opt('Contractor or builder','Contractor or builder'),
        opt('Concrete crew','Concrete crew'), opt('Sales or marketing team','Sales or marketing team'),
        opt('New to steel buildings','New to steel buildings',null,'wide')]); }},
    { name:'Leads', stamp:'CRM connection', html:function(){ return pick('How many leads do you get a month?'+hint('A rough number is fine.'), 'monthly_leads', [
        opt('Under 25','Under 25'), opt('25 to 100','25 to 100'), opt('100 to 300','100 to 300'), opt('Over 300','Over 300'),
        opt('None yet','None yet',null,'wide')]); }},
    { name:'Today', stamp:'3D Builder connection', html:function(){ return pick('Who answers a new lead right now?', 'lead_handling', [
        opt('I do','I do'), opt('A sales team','A sales team'), opt('An office or call center','An office or call center'), opt('Whoever gets to it','Whoever gets to it')]); }},
    { name:'CRM', stamp:'Hands-off purchase orders', html:function(){ return pick('Which CRM do you run?'+hint('The system ties into any major CRM.'), 'crm', [
        opt('GoHighLevel','GoHighLevel'), opt('HubSpot','HubSpot'), opt('Salesforce','Salesforce'), opt('Another CRM','Another one'),
        opt('No CRM yet','None yet',null,'wide')]); }},
    { name:'Budget', stamp:'Our crews, 10 states', html:function(){ return pick('The buy-in starts at __BUYIN__. The technology is __TECH__, one time. Where are you?', 'investment', [
        opt('Ready now','Ready now','I want the terms in writing'), opt('Ready within 90 days','Within 90 days','Planning for it'),
        opt('Need to talk first','I need to talk it through first','Questions before numbers')], true); }},
    { name:'You', stamp:'Terms in writing', kind:'contact', html:function(){
        return '<div class="qq">Who should we call?</div>'+
          '<div class="qrow"><div class="qfield"><label for="dlr-name">Full name</label><input id="dlr-name" autocomplete="name" placeholder="First and last name" value="'+esc(answers.name)+'"></div>'+
          '<div class="qfield"><label for="dlr-biz">Business name</label><input id="dlr-biz" autocomplete="organization" placeholder="Optional" value="'+esc(answers.business_name)+'"></div></div>'+
          '<div class="qrow"><div class="qfield"><label for="dlr-phone">Phone</label><input id="dlr-phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="(555) 555-5555" value="'+esc(answers.phone)+'"></div>'+
          '<div class="qfield"><label for="dlr-email">Email</label><input id="dlr-email" type="email" autocomplete="email" placeholder="you@example.com" value="'+esc(answers.email)+'"></div></div>'+
          '<div class="qfield"><label for="dlr-zip">ZIP code of the market you would sell in</label><input id="dlr-zip" inputmode="numeric" autocomplete="postal-code" maxlength="5" placeholder="e.g. 35045" value="'+esc(answers.zip)+'"></div>'+
          '<div class="qerr" id="dlr-err">Please fill in your name, a valid phone and email, and a 5-digit ZIP.</div>'+
          '<button type="button" class="qnext" id="dlr-next">SEND MY APPLICATION '+ARROW+'</button>'+
          '<p class="qconsent">By submitting, you agree Southern Garage may contact you by phone, text, or email about the dealer program, including via automated technology. Consent is not a condition of purchase. Msg &amp; data rates may apply. Reply STOP to opt out.</p>';
    }}
  ];
  var TOTAL = steps.length;
  function esc(s){ return String(s||'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'); }

  function paint(done){
    if(track){
      if(!track.firstChild) track.innerHTML = steps.map(function(s, i){ return '<li><i>'+TICK+'<b>'+(i+1)+'</b></i><span>'+s.name+'</span></li>'; }).join('');
      [].forEach.call(track.children, function(li, i){
        var was = li.classList.contains('done'); li.className = (done || i < step) ? 'done' : (i === step ? 'now' : '');
        if(li.className === 'done' && !was && track.getAttribute('data-live')) li.classList.add('hit');
      });
      track.setAttribute('data-live','1');
      track.style.setProperty('--p', done ? 1 : step/(TOTAL-1));
    }
    if(stampsEl){
      if(!stampsEl.firstChild) stampsEl.innerHTML = steps.map(function(s){ return '<li><i>'+LOCK+TICK+'</i>'+s.stamp+'</li>'; }).join('');
      [].forEach.call(stampsEl.children, function(li, i){ var on = done || i < step; if(on && !li.classList.contains('on')) li.classList.add('on'); if(!on) li.classList.remove('on'); });
    }
    if(meter) meter.textContent = done ? 'Sent' : (step+1)+' of '+TOTAL;
    if(bar) bar.style.width = (done ? 100 : (step+1)/TOTAL*100)+'%';
  }
  function render(focus){
    body.innerHTML = '<div class="qpane">'+(step>0?'<button type="button" class="qback" id="dlr-back">&#8592; Back</button>':'')+'<div class="qstep-label">Step '+(step+1)+' of '+TOTAL+'</div>'+steps[step].html()+'</div>';
    paint(false); wire();
    var f = body.querySelector('input'); if(f && focus) f.focus({preventScroll:true});
  }
  function wire(){
    var back = $('#dlr-back'); if(back) back.addEventListener('click', function(){ step--; render(); });
    var grid = body.querySelector('.qopts');
    if(grid){
      var key = grid.getAttribute('data-key'), busy = false;
      $$('.qopt', grid).forEach(function(btn){
        if(answers[key] && answers[key] === btn.getAttribute('data-v')) btn.classList.add('was');
        btn.addEventListener('click', function(){
          if(busy) return; busy = true;
          answers[key] = btn.getAttribute('data-v'); btn.classList.add('picked');
          setTimeout(function(){ step++; render(true); }, 190);
        });
      });
    }
    var next = $('#dlr-next');
    if(next){
      next.addEventListener('click', function(){
        var n = $('#dlr-name'), b = $('#dlr-biz'), p = $('#dlr-phone'), e = $('#dlr-email'), z = $('#dlr-zip');
        var digits = p.value.replace(/\D/g,''), ok = true;
        [n,p,e,z].forEach(function(f){ f.classList.remove('err'); });
        if(n.value.trim().length < 2){ n.classList.add('err'); ok = false; }
        if(digits.length < 10){ p.classList.add('err'); ok = false; }
        if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.value.trim())){ e.classList.add('err'); ok = false; }
        if(!/^\d{5}$/.test(z.value.trim())){ z.classList.add('err'); ok = false; }
        answers.name = n.value.trim(); answers.business_name = b.value.trim(); answers.phone = digits; answers.email = e.value.trim(); answers.zip = z.value.trim();
        if(!ok){ $('#dlr-err').classList.add('show'); return; }
        send(next);
      });
      $$('input', body).forEach(function(f){ f.addEventListener('keydown', function(ev){ if(ev.key === 'Enter'){ ev.preventDefault(); next.click(); } }); });
    }
  }
  function tracking(){
    var out = {};
    try{ if(window.SG_TRACK && SG_TRACK.attr) return SG_TRACK.attr(); }catch(e){}
    try{
      var q = new URLSearchParams(window.location.search);
      ['utm_source','utm_medium','utm_campaign','utm_content','utm_term','fbclid','gclid'].forEach(function(k){ if(q.get(k)) out[k] = q.get(k); });
      out.landing_page = window.location.href.split('?')[0];
    }catch(e){}
    return out;
  }
  function burst(){
    try{
      if(calm) return;
      var card = body.closest('.qcard'); if(!card) return;
      var box = document.createElement('div'); box.className = 'qburst'; box.setAttribute('aria-hidden','true');
      var cols = ['#FA5F1E','#17120E','#FFB48F','#E9E2D8','#FA5F1E'];
      for(var i=0;i<26;i++){
        var p = document.createElement('i'), a = (Math.PI*2*i/26) + (i%2?.2:-.15), d = 90 + (i*37%110);
        p.style.cssText = 'background:'+cols[i%cols.length]+';--x:'+Math.round(Math.cos(a)*d)+'px;--y:'+Math.round(Math.sin(a)*d - 40)+'px;--r:'+(i*47%360)+'deg;animation-delay:'+(i%5*18)+'ms;'+(i%3?'':'border-radius:50%;');
        box.appendChild(p);
      }
      card.appendChild(box); setTimeout(function(){ box.remove(); }, 1500);
    }catch(e){}
  }
  /* one send at a time, and one event id for this form however many times it is tried */
  var sending = false, formTid = null;
  function send(btn){
    if(sending) return; sending = true;
    btn.disabled = true; btn.innerHTML = 'Sending…';
    var bk = document.getElementById('dlr-back'); if(bk) bk.disabled = true;
    var old = body.querySelector('.qerr[role]'); if(old) old.parentNode.removeChild(old);   /* a new try starts clean */
    /* read at the moment of sending, never earlier: set at deploy; blank (the preview) = nothing is sent */
    var C = window.SG_CONFIG || {}, HOOK = C.dealerWebhook || C.webhook || '';
    /* the same event id goes to the server and to the browser event, so the two are counted as one */
    if(!formTid){ try{ if(window.SG_TRACK) formTid = SG_TRACK.ids(); }catch(e){} }
    if(!formTid) formTid = {event_id: 'sg.' + Date.now() + '.' + Math.random().toString(36).slice(2, 10)};   /* tracking blocked: still one id per form */
    var tid = formTid;
    var payload = Object.assign({}, answers, tracking(), tid, {lead_type:'dealer', source:'Southern Garage Dealer Application'});
    /* sent = the server (or the CRM) said yes; only then is it counted. A dealer application is its own event (never a
       buyer's "Lead"): SG_TRACK.lead('dealer', ...) sends SubmitApplication / dealer_application. */
    function done(sent){
      paint(true); burst();
      try{ if(sent === true && window.SG_TRACK && !(window.SG_GUARD && SG_GUARD.trap())) SG_TRACK.lead('dealer', tid.event_id); }catch(e){}
      body.innerHTML = '<div class="qpane qdone"><div class="ok">'+CHECK+'</div><h3>Application in, '+esc(answers.name.split(' ')[0]||'')+'.</h3>'+
        '<p>We will call you to talk about your market, fit and terms.</p><a href="'+PHONE_HREF+'">Want to talk now? Call '+PHONE+'</a></div>';
    }
    function fail(){
      sending = false; if(bk) bk.disabled = false;
      btn.disabled = false; btn.innerHTML = 'TRY AGAIN '+ARROW;
      btn.insertAdjacentHTML('beforebegin','<p class="qerr show" role="alert">That didn’t send. Check your connection and try again, or call or text <a href="'+PHONE_HREF+'">'+PHONE+'</a>.</p>');
    }
    if(HOOK.indexOf('http') !== 0){ done(false); return; }
    var same = HOOK.indexOf(window.location.origin + '/') === 0;
    function go(p){
      var json = JSON.stringify(p);
      /* never left on "Sending…": after 25 seconds with no answer it stops and shows the error with the phone number */
      var ac = ('AbortController' in window) ? new AbortController() : null, late = false, tm = setTimeout(function(){ late = true; if(ac) ac.abort(); }, 25000);
      fetch(HOOK, {method:'POST', headers:{'Content-Type':'application/json'}, body: json, keepalive: true, signal: ac ? ac.signal : undefined})
        .then(function(r){
          clearTimeout(tm);
          if(same){ if(r && r.ok) done(true); else fail(); return; }
          if(r && r.ok === false && r.type !== 'opaque') fail(); else done(true);
        })
        .catch(function(){
          clearTimeout(tm);
          if(same || late || navigator.onLine === false){ fail(); return; }
          try{ var a2 = ('AbortController' in window) ? new AbortController() : null, t2 = setTimeout(function(){ if(a2) a2.abort(); }, 15000);
            fetch(HOOK, {method:'POST', mode:'no-cors', body: json, signal: a2 ? a2.signal : undefined}).then(function(){ clearTimeout(t2); done(true); }).catch(function(){ clearTimeout(t2); fail(); }); }catch(e){ fail(); }
        });
    }
    if(window.SG_GUARD) SG_GUARD.stamp(payload, go); else go(payload);
  }
  /* the lead check can hand its number to step 2 */
  window.DLR = { leads:function(n){ answers.monthly_leads = n < 25 ? 'Under 25' : n <= 100 ? '25 to 100' : n <= 300 ? '100 to 300' : 'Over 300'; if(step === 1) render(); } };
  render();
}

/* links to the application: scroll the card into view instead of jumping */
$$('a[href="#dlr-apply"]').forEach(function(a){ a.addEventListener('click', function(ev){ var c = $('#dlr-apply'); if(!c) return; ev.preventDefault(); c.scrollIntoView({behavior: calm ? 'auto' : 'smooth', block:'center'}); }); });

/* ══════════════ RUN A LEAD: the six agents, one after another ══════════════ */
var team = $('[data-dlr-team]');
if(team){
  var cards = $$('.dlr-ag', team), rows = $$('.dlr-run__log li', team), fill = $('.dlr-run__bar i', team), end = $('.dlr-run__end', team), runBtn = $('.dlr-run__btn', team), timer = null, ran = false;
  var label = function(c, t){ var s = $('.dlr-ag__st', c); if(s) s.textContent = t; };
  var reset = function(){ clearTimeout(timer); cards.forEach(function(c){ c.classList.remove('is-on','is-done'); c.setAttribute('aria-pressed','false'); }); rows.forEach(function(r){ r.classList.remove('is-on','is-done'); }); if(fill) fill.style.width = '0'; if(end) end.classList.remove('is-on'); };
  /* rows[0] is "a lead lands"; rows[i+1] belongs to cards[i] */
  var show = function(i){
    rows.forEach(function(r, k){ r.classList.toggle('is-done', k <= i); r.classList.toggle('is-on', k === i + 1); });
    cards.forEach(function(c, k){ c.classList.toggle('is-done', k < i); c.classList.toggle('is-on', k === i); if(k < i) label(c, 'Done'); if(k === i) label(c, 'Working'); });
    if(fill) fill.style.width = Math.round((i + 1) / (cards.length + 1) * 100) + '%';
  };
  var finish = function(){ rows.forEach(function(r){ r.classList.add('is-done'); r.classList.remove('is-on'); }); cards.forEach(function(c){ c.classList.remove('is-on'); c.classList.add('is-done'); label(c, 'Done'); }); if(fill) fill.style.width = '100%'; if(end) end.classList.add('is-on'); if(runBtn) runBtn.firstChild.textContent = 'Run it again '; };
  var run = function(){
    reset(); ran = true; var i = -1;
    (function tick(){ if(i >= cards.length){ finish(); return; } show(i); i++; timer = setTimeout(tick, calm ? 0 : (i === 0 ? 600 : 850)); })();
  };
  if(runBtn) runBtn.addEventListener('click', run);
  cards.forEach(function(c, k){ c.addEventListener('click', function(){ clearTimeout(timer); ran = true; if(end) end.classList.remove('is-on'); show(k); rows.forEach(function(r, j){ r.classList.toggle('is-on', j === k + 1); }); c.setAttribute('aria-pressed','true'); cards.forEach(function(o){ if(o !== c) o.setAttribute('aria-pressed','false'); }); }); });
  if('IntersectionObserver' in window){
    var io = new IntersectionObserver(function(es){ if(es[0].isIntersecting && !ran){ run(); io.disconnect(); } }, {threshold:.35});
    io.observe($('.dlr-run', team) || team);
  } else finish();
}

/* ══════════════ LEAD CHECK: their two numbers, plain arithmetic ══════════════ */
var leak = $('[data-dlr-leak]');
if(leak){
  var a = $('#dlr-leads'), m = $('#dlr-mins'), b = $('#dlr-fast');
  var fmt = function(n){ return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  var put = function(id, v){ var e = $(id); if(e) e.textContent = v; };
  var calc = function(){
    var L = +a.value, M = +m.value, F = +b.value, W = Math.round(L * (100 - F) / 100), H = Math.round(L * M / 60);
    put('#dlr-leads-o', fmt(L)); put('#dlr-mins-o', M); put('#dlr-fast-o', F + '%');
    put('#dlr-hours', fmt(H)); put('#dlr-days', fmt(Math.round(H * 12 / 8)));   /* a working day counted as eight hours */
    put('#dlr-wait', fmt(W)); put('#dlr-wait-yr', fmt(W * 12));
    [a, m, b].forEach(function(r){ r.style.setProperty('--v', (r.value - r.min) / (r.max - r.min) * 100 + '%'); });
  };
  [a, m, b].forEach(function(r){ r.addEventListener('input', calc); }); calc();
  var go = $('[data-dlr-go]', leak); if(go) go.addEventListener('click', function(){ if(window.DLR) window.DLR.leads(+a.value); });
}

/* ══════════════ how long this visitor has been on the page ══════════════ */
var clock = $('#dlr-clock');
if(clock){
  var t0 = Date.now();
  var beat = function(){ var s = Math.floor((Date.now() - t0) / 1000); clock.textContent = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); };
  beat(); setInterval(beat, 1000);
}
}
})();
