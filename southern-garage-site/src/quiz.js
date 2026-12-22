
(function(){
/* ══════════════ CONFIG ══════════════ */
var CFG = window.SG_CONFIG || {};
var SG_WEBHOOK_URL = CFG.webhook || '';   /* set at deploy; blank = nothing is sent */
var SG_PHONE = CFG.phone || '(205) 941-6115';
var SG_PHONE_HREF = CFG.phoneHref || 'tel:+12059416115';

/* ══════════════ STATE ══════════════ */
var answers = {building_type:'', size:'', timeline:'', zip:'', name:'', phone:'', email:''};
var step = 0;
var BUNDLE = CFG.bundle || null;   /* bundle pages: size and type are already chosen, so the funnel is three steps */
var PICK = BUNDLE && BUNDLE.pick;   /* the Concrete page: the full five steps (Residential or Commercial, then a size), sent as a slab-and-building request */
if(BUNDLE && !PICK){ answers.building_type = BUNDLE.type || 'Garage'; answers.size = BUNDLE.size; }

var body = document.getElementById('sgq-body');
var bar  = document.getElementById('sgq-bar');
var track = document.getElementById('sgq-track');
var stampsEl = document.getElementById('sgq-stamps');
var meter = document.getElementById('sgq-meter');

/* inline icons */
var S = 'fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"';
var ic = {
  garage:'<svg width="26" height="26" viewBox="0 0 24 24" '+S+'><path d="M3 21V9l9-6 9 6v12"/><path d="M7 21v-8h10v8"/><path d="M7 16h10"/></svg>',
  carport:'<svg width="26" height="26" viewBox="0 0 24 24" '+S+'><path d="M2 10l10-6 10 6"/><path d="M4 9v12M20 9v12"/><path d="M7 19h10M9 19v-3h6v3"/></svg>',
  barn:'<svg width="26" height="26" viewBox="0 0 24 24" '+S+'><path d="M3 21V10l4-5h10l4 5v11"/><path d="M9 21v-6h6v6"/><path d="M3 10h18"/></svg>',
  shop:'<svg width="26" height="26" viewBox="0 0 24 24" '+S+'><path d="M14.5 5.5a4 4 0 00-5.2 5.2L3 17l4 4 6.3-6.3a4 4 0 005.2-5.2l-2.8 2.8-2.5-.7-.7-2.5z"/></svg>',
  check:'<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>',
  tick:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  lock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8.5 11V8a3.5 3.5 0 017 0v3"/></svg>',
  arrow:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
};

function optBtn(value, label, icon, cls){
  return '<button type="button" class="qopt'+(cls?' '+cls:'')+'" data-v="'+value+'">'+(icon||'')+'<span>'+label+'</span></button>';
}
var XG = '<abbr class="x">×</abbr>';   /* the site's pointed multiplication sign, same markup the build writes */
function sizeBtn(value, dims, walls, sqft){
  return '<button type="button" class="qopt qopt--size" data-v="'+value+'"><b>'+dims.replace(/×/g, XG)+'</b><span>'+walls+'′ walls &middot; '+sqft+' sq ft</span></button>';
}
function backBtn(){
  return step>0 ? '<button type="button" class="qback" id="sgq-back">&#8592; Back</button>' : '';
}
function hint(t){ return ' <span class="qhint">'+t+'</span>'; }

/* ══════════════ STEPS ══════════════
   Each step: a short name for the progress track, the stamp it earns (something
   every written quote already includes), and its markup. */
var S_TYPE = { name:'Type', stamp:'Free 3D design', html:function(){
  var tpl = document.getElementById('sgq-types');
  return '<div class="qq">What are you building?'+(PICK?hint('Slab and building, priced together.'):'')+'</div>'+
    (tpl ? tpl.innerHTML :
    '<div class="qopts" data-key="building_type">'+
      optBtn('Residential Garage','Residential Garage',ic.garage)+
      optBtn('Commercial Garage','Commercial Garage',ic.shop)+
    '</div>');
}};
/* the size list follows the answer to step 1: commercial buyers see the wide, 14-foot-wall sizes */
var SIZES_RES = [['24x30x10','24×30','10','720'],['30x35x12','30×35','12','1,050'],['30x50x12','30×50','12','1,500'],['30x60x14','30×60','14','1,800']];
var SIZES_COM = [['30x60x14','30×60','14','1,800'],['36x50x14','36×50','14','1,800'],['40x50x14','40×50','14','2,000'],['40x60x14','40×60','14','2,400']];
var S_SIZE = { name:'Size', stamp:'Slab in the price', html:function(){
  var com = /commercial/i.test(answers.building_type);
  return '<div class="qq">'+(com?'Pick a commercial size.':'Pick a size.')+hint(com?'All with 14′ walls. Close is fine, we’ll dial it in.':'Close is fine. We’ll dial it in.')+'</div>'+
    '<div class="qopts" data-key="size">'+
      (com?SIZES_COM:SIZES_RES).map(function(s){ return sizeBtn(s[0],s[1],s[2],s[3]); }).join('')+
      optBtn('Not sure yet','Not sure yet, help me decide',null,'wide')+
    '</div>';
}};
var S_BSIZE = { name:'Size', stamp:'Slab in the price', html:function(){
  var com = /commercial/i.test(answers.building_type);
  var list = com ? SIZES_COM.map(function(s){ return [s[0]+' Bundle',s[1],s[2],s[3]]; }) : PICK;
  return '<div class="qq">'+(com?'Pick a commercial size.':'Pick a size.')+hint(com?'Slab and building, all with 14′ walls. Close is fine.':'Slab and building. Close is fine, we’ll dial it in.')+'</div>'+
    '<div class="qopts" data-key="size">'+
      list.map(function(s){ return sizeBtn(s[0],s[1],s[2],s[3]); }).join('')+
      optBtn('Slab + building, size not decided','Another size, help me decide',null,'wide')+
    '</div>';
}};
var S_WHEN = { name:'Timing', stamp:'Delivery + install', html:function(){
  return '<div class="qq">When do you want it up?'+hint('“Just looking” is a fine answer.')+'</div>'+
    '<div class="qopts" data-key="timeline">'+
      optBtn('As soon as possible','As soon as possible')+
      optBtn('1–3 months','1–3 months')+
      optBtn('3–6 months','3–6 months')+
      optBtn('Just getting prices','Just getting prices')+
    '</div>';
}};
var S_ZIP = { name:'ZIP', stamp:'Priced for your ZIP', kind:'zip', html:function(){
  return '<div class="qq">Where is it going?'+hint('Price and delivery change by area.')+'</div>'+
    '<div class="qfield"><label for="sgq-zip">Installation ZIP code</label>'+
    '<input id="sgq-zip" inputmode="numeric" autocomplete="postal-code" maxlength="5" placeholder="e.g. 35210" value="'+answers.zip+'"></div>'+
    '<div class="qerr" id="sgq-err">Please enter a valid 5-digit ZIP code.</div>'+
    '<button type="button" class="qnext" id="sgq-next">Continue '+ic.arrow+'</button>';
}};
var S_YOU = { name:'Price', stamp:'6-month price lock', kind:'contact', html:function(){
  var pf = document.getElementById('sgq-proof'); /* Google rating + one real review, written by the build (lib.mjs) */
  return '<div class="qq">Where should we send your number?</div>'+(pf ? pf.innerHTML : '')+
    '<div class="qfield"><label for="sgq-name">Full name</label>'+
    '<input id="sgq-name" autocomplete="name" placeholder="First and last name" value="'+answers.name+'"></div>'+
    '<div class="qrow"><div class="qfield"><label for="sgq-phone">Phone</label>'+
    '<input id="sgq-phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="(555) 555-5555" value="'+answers.phone+'"></div>'+
    '<div class="qfield"><label for="sgq-email">Email</label>'+
    '<input id="sgq-email" type="email" autocomplete="email" placeholder="you@example.com" value="'+answers.email+'"></div></div>'+
    '<div class="qerr" id="sgq-err">Please fill in all three fields with a valid phone and email.</div>'+
    '<button type="button" class="qnext" id="sgq-next">'+(BUNDLE?'SEND MY BUNDLE PRICE ':'SEND ME MY PRICE ')+ic.arrow+'</button>'+
    '<p class="qconsent">By submitting, you agree Southern Garage may contact you by phone, text, or email about your quote, including via automated technology. Consent is not a condition of purchase. Msg &amp; data rates may apply. Reply STOP to opt out.</p>';
}};
var steps = PICK ? [S_TYPE, S_BSIZE, S_WHEN, S_ZIP, S_YOU] : BUNDLE ? [S_WHEN, S_ZIP, S_YOU] : [S_TYPE, S_SIZE, S_WHEN, S_ZIP, S_YOU];
var TOTAL = steps.length;

/* progress track + stamps: built once, then only classes change */
function paintTrack(done){
  if(track){
    if(!track.firstChild) track.innerHTML = steps.map(function(s, i){ return '<li><i>'+ic.tick+'<b>'+(i+1)+'</b></i><span>'+s.name+'</span></li>'; }).join('');
    [].forEach.call(track.children, function(li, i){
      var was = li.classList.contains('done'); li.className = (done || i < step) ? 'done' : (i === step ? 'now' : '');
      if(li.className === 'done' && !was && track.getAttribute('data-live')) li.classList.add('hit');
    });
    track.setAttribute('data-live','1');
    track.style.setProperty('--p', done ? 1 : (TOTAL > 1 ? step/(TOTAL-1) : 1));
  }
  if(stampsEl){
    if(!stampsEl.firstChild) stampsEl.innerHTML = steps.map(function(s){ return '<li><i>'+ic.lock+ic.tick+'</i>'+s.stamp+'</li>'; }).join('');
    [].forEach.call(stampsEl.children, function(li, i){ var on = done || i < step; if(on && !li.classList.contains('on')) li.classList.add('on'); if(!on) li.classList.remove('on'); });
  }
  if(meter) meter.textContent = done ? 'Done' : (step+1)+' of '+TOTAL;
}

function paneHTML(){
  return '<div class="qpane">'+backBtn()+'<div class="qstep-label">Step '+(step+1)+' of '+TOTAL+'</div>'+steps[step].html()+'</div>';
}

function render(){
  bar.style.width = ((step+1)/TOTAL*100)+'%';
  body.innerHTML = paneHTML();
  paintTrack(false);
  wire();
  var firstInput = body.querySelector('input');
  if(firstInput && step>0) firstInput.focus({preventScroll:true});
}

function wire(){
  var back = document.getElementById('sgq-back');
  if(back) back.addEventListener('click', function(){ step--; render(); });

  var grid = body.querySelector('.qopts');
  if(grid){
    var key = grid.getAttribute('data-key'), busy = false;
    grid.querySelectorAll('.qopt').forEach(function(btn){
      if(answers[key] && answers[key] === btn.getAttribute('data-v')) btn.classList.add('was');
      btn.addEventListener('click', function(){
        window.SGQuizStarted = true;
        try{ if(window.SG_TRACK && SG_TRACK.quoteStart) SG_TRACK.quoteStart({form: BUNDLE ? 'bundle' : 'quiz'}); }catch(e){}
        if(busy) return; busy = true;
        answers[key] = btn.getAttribute('data-v');
        btn.classList.add('picked');
        setTimeout(function(){ step++; render(); }, 190);   /* long enough to see the press land */
      });
    });
  }

  var next = document.getElementById('sgq-next');
  if(next){
    next.addEventListener('click', function(){
      if(steps[step].kind === 'zip'){
        var zip = document.getElementById('sgq-zip').value.trim();
        if(!/^\d{5}$/.test(zip)){ showErr('sgq-zip'); return; }
        answers.zip = zip; step++; render();
      } else if(steps[step].kind === 'contact'){
        var n = document.getElementById('sgq-name'), p = document.getElementById('sgq-phone'), e = document.getElementById('sgq-email');
        var digits = p.value.replace(/\D/g,'');
        var ok = true;
        [n,p,e].forEach(function(f){ f.classList.remove('err'); });
        if(n.value.trim().length < 2){ n.classList.add('err'); ok=false; }
        if(digits.length < 10){ p.classList.add('err'); ok=false; }
        if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.value.trim())){ e.classList.add('err'); ok=false; }
        if(!ok){ document.getElementById('sgq-err').classList.add('show'); return; }
        answers.name = n.value.trim();
        answers.phone = digits;
        answers.email = e.value.trim();
        submit(next);
      }
    });
    body.querySelectorAll('input').forEach(function(f){
      f.addEventListener('keydown', function(ev){ if(ev.key==='Enter'){ ev.preventDefault(); next.click(); }});
    });
  }
}

/* a short burst of brand-coloured confetti when the quote is sent */
function burst(){
  try{
    if(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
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

function showErr(id){
  var f = document.getElementById(id);
  if(f) f.classList.add('err');
  var er = document.getElementById('sgq-err');
  if(er) er.classList.add('show');
}

/* capture UTMs + click ids for attribution */
function tracking(){
  var out = {};
  /* first and last touch, kept across pages by track.js; the lines below are the fallback when that script is blocked */
  try{ if(window.SG_TRACK && SG_TRACK.attr) return SG_TRACK.attr(); }catch(e){}
  try{
    var q = new URLSearchParams(window.location.search);
    ['utm_source','utm_medium','utm_campaign','utm_content','utm_term','fbclid','gclid'].forEach(function(k){
      if(q.get(k)) out[k] = q.get(k);
    });
    out.landing_page = window.location.href.split('?')[0];
  }catch(e){}
  return out;
}

/* ZIP -> city/state enrichment: resolves {city,state,state_abbr} from the
   ZIP via a free, no-key lookup. Non-blocking, 2.5s cap, and on any miss
   the lead still fires with city left blank. */
function lookupZip(zip, cb){
  var done = false;
  function finish(v){ if(!done){ done = true; cb(v || {}); } }
  try{
    if(!/^\d{5}$/.test(zip || '')){ finish({}); return; }
    var ctrl = ('AbortController' in window) ? new AbortController() : null;
    var timer = setTimeout(function(){ if(ctrl) ctrl.abort(); finish({}); }, 2500);
    fetch('https://api.zippopotam.us/us/' + zip, ctrl ? {signal: ctrl.signal} : {})
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(d){
        clearTimeout(timer);
        var p = d && d.places && d.places[0];
        finish(p ? {
          city: p['place name'] || '',
          state: p['state'] || '',
          state_abbr: p['state abbreviation'] || ''
        } : {});
      })
      .catch(function(){ clearTimeout(timer); finish({}); });
  }catch(e){ finish({}); }
}

/* one send at a time, and one event id for this form however many times it is tried: a retry after a lost answer is then
   counted once by Meta and can be matched in the CRM */
var sgSending = false, sgTid = null;
function submit(btn){
  if(sgSending) return; sgSending = true;
  btn.disabled = true;
  btn.innerHTML = 'Sending\u2026';
  var bk = document.getElementById('sgq-back'); if(bk) bk.disabled = true;   /* no going back and sending a second copy while this one is on its way */
  var old = body.querySelector('.qerr[role]'); if(old) old.parentNode.removeChild(old);   /* a new try starts clean; a second failure is announced again */

  lookupZip(answers.zip, function(geo){
    if(!sgTid){ try{ if(window.SG_TRACK) sgTid = SG_TRACK.ids(); }catch(e){} }
    if(!sgTid) sgTid = {event_id: 'sg.' + Date.now() + '.' + Math.random().toString(36).slice(2, 10)};   /* tracking blocked: still one id per form, so a retry is the same lead */
    var tid = sgTid;
    var payload = Object.assign({}, answers, geo, tracking(), tid, {source: BUNDLE ? 'Southern Garage Bundle Funnel' : 'Southern Garage Hero Quote Form'});
    if(BUNDLE) payload.bundle = BUNDLE.label || answers.size;

    /* sent = the server (or the CRM) said yes; only then is a lead counted. A preview build with no address shows the
       thank-you screen and counts nothing. */
    function done(sent){
      sgSending = false; sgTid = null;   /* this form is finished and replaced below; a later quote (another size) is a new lead with a new id */
      bar.style.width = '100%'; paintTrack(true); burst();
      body.innerHTML =
        '<div class="qpane qdone">'+
          '<div class="ok">'+ic.check+'</div>'+
          '<h3>You\u2019re all set, '+String(answers.name.split(' ')[0]||'').replace(/[&<>"]/g,'')+'!</h3>'+
          '<p>You\u2019ll hear from us within minutes. A building specialist will call or text you with your price in writing, locked for 6 months.</p>'+ /* owner fact, Dec 20 2026: every new lead is messaged within minutes */
          '<a href="'+SG_PHONE_HREF+'">Need it faster? Call '+SG_PHONE+'</a>'+
        '</div>';
      if(sent !== true || (window.SG_GUARD && SG_GUARD.trap())) return;
      try{ if(window.SG_TRACK) SG_TRACK.lead(BUNDLE ? 'bundle' : 'quiz', tid.event_id); else if(window.fbq) fbq('track','Lead'); }catch(e){}
    }

    function fail(){
      sgSending = false; if(bk) bk.disabled = false;
      btn.disabled = false; btn.innerHTML = 'TRY AGAIN '+ic.arrow;
      /* its own line (role=alert), shown: the field-error box above is hidden unless a field is wrong */
      btn.insertAdjacentHTML('beforebegin','<p class="qerr show" role="alert">That didn\u2019t send. Check your connection and try again, or call or text <a href="'+SG_PHONE_HREF+'">'+SG_PHONE+'</a>.</p>');
    }

    if(SG_WEBHOOK_URL.indexOf('http') !== 0){ done(false); return; }

    /* our own relay (same site) answers plainly: 2xx is sent, anything else is not. A CRM address on another site keeps the
       long-standing behaviour: a blocked pre-check is re-sent once as a simple request before giving up. */
    var same = SG_WEBHOOK_URL.indexOf(window.location.origin + '/') === 0;
    function go(p){
      var json = JSON.stringify(p);
      /* never left on "Sending…": after 25 seconds with no answer it stops and shows the error with the phone number */
      var ac = ('AbortController' in window) ? new AbortController() : null, late = false, tm = setTimeout(function(){ late = true; if(ac) ac.abort(); }, 25000);
      fetch(SG_WEBHOOK_URL, {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body: json, keepalive: true, signal: ac ? ac.signal : undefined
      }).then(function(r){
          clearTimeout(tm);
          if(same){ if(r && r.ok) done(true); else fail(); return; }
          if(r && r.ok === false && r.type !== 'opaque') fail(); else done(true);
        })
        .catch(function(){
          clearTimeout(tm);
          if(same || late || navigator.onLine === false){ fail(); return; }
          /* the simple re-send gets its own 15-second limit */
          try{ var a2 = ('AbortController' in window) ? new AbortController() : null, t2 = setTimeout(function(){ if(a2) a2.abort(); }, 15000);
            fetch(SG_WEBHOOK_URL, {method:'POST', mode:'no-cors', body: json, signal: a2 ? a2.signal : undefined}).then(function(){ clearTimeout(t2); done(true); }).catch(function(){ clearTimeout(t2); fail(); }); }catch(e){ fail(); }
        });
    }
    if(window.SG_GUARD) SG_GUARD.stamp(payload, go); else go(payload);
  });
}

/* page presets move the funnel past the questions the page already answers */
function applyPreset(o){
  for(var k in o) if(!(PICK && k==='size')) answers[k]=o[k];
  if(PICK){ if(o.building_type && step===0) step=1; return; }
  if(BUNDLE) return;
  if(o.size){if(!answers.building_type)answers.building_type='Garage';step=2;}
  else if(o.building_type){step=1;}
}

/* Build time (lib.mjs runs this file in a sandbox with window.SGQ_SSR set): hand back the card exactly as it looks once this
   script and the page preset have run, so the page ships with it and nothing moves when the script arrives. The track and the
   stamps are the markup paintTrack() writes; a preset's steps carry "hit", as they do when the preset lands after the first paint. */
if(window.SGQ_SSR){
  if(CFG.preset) applyPreset(CFG.preset);
  window.SGQ_SSR.out = {
    step: step,
    body: paneHTML(),
    track: steps.map(function(s, i){ return '<li class="'+(i < step ? 'done hit' : i === step ? 'now' : '')+'"><i>'+ic.tick+'<b>'+(i+1)+'</b></i><span>'+s.name+'</span></li>'; }).join(''),
    stamps: steps.map(function(s, i){ return '<li'+(i < step ? ' class="on"' : '')+'><i>'+ic.lock+ic.tick+'</i>'+s.stamp+'</li>'; }).join(''),
    p: TOTAL > 1 ? step/(TOTAL-1) : 1,
    width: ((step+1)/TOTAL*100)+'%',
    meter: (step+1)+' of '+TOTAL
  };
  return;
}

/* sticky bar: smooth-scroll to form, hide once form is on screen */
var sticky = document.getElementById('sgq-sticky');
document.getElementById('sgq-stickybtn').addEventListener('click', function(ev){
  ev.preventDefault();
  document.getElementById('sg-quote').scrollIntoView({behavior:'smooth', block:'start'});
});
if('IntersectionObserver' in window){
  new IntersectionObserver(function(entries){
    sticky.style.display = entries[0].isIntersecting ? 'none' : '';
  },{threshold:.25}).observe(document.getElementById('sg-quote'));
}

/* preset hook: size cards and type pages pre-answer the first questions */
/* The page ships with the first screen already in the card (data-ssr holds its step): take it over as it is, with the same
   state and listeners and no second paint. If it does not match what this script would draw, draw it fresh the old way. */
var adopted = false;
window.SGQ={preset:function(o){
  if(adopted && o === CFG.preset){ adopted = false; return; }   /* site.js hands over the page preset once; it is already applied */
  adopted = false;
  applyPreset(o);
  render();}};
var shipped = body.getAttribute('data-ssr');
if(shipped !== null){
  var a0 = Object.assign({}, answers);
  body.removeAttribute('data-ssr');
  if(CFG.preset) applyPreset(CFG.preset);
  if(+shipped === step && body.firstChild){
    adopted = !!CFG.preset;
    /* the shipped pictures wait as lazy so they do not compete with the page's main image; from here they load as drawn */
    [].forEach.call(body.querySelectorAll('img[loading="lazy"]'), function(im){ im.removeAttribute('loading'); });
    wire();
    var firstIn = body.querySelector('input');
    if(firstIn && step>0) firstIn.focus({preventScroll:true});
  } else {
    answers = a0; step = 0;
    track.innerHTML = ''; track.removeAttribute('data-live'); stampsEl.innerHTML = '';
    render();
  }
} else render();
})();
