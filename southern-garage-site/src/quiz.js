
(function(){
/* ══════════════ CONFIG ══════════════ */
var CFG = window.SG_CONFIG || {};
var SG_WEBHOOK_URL = CFG.webhook || '';   /* set at deploy; blank = nothing is sent */
var SG_PHONE = CFG.phone || '(205) 941-6115';
var SG_PHONE_HREF = CFG.phoneHref || 'tel:+12059416115';

/* ══════════════ STATE ══════════════ */
var answers = {building_type:'', size:'', timeline:'', zip:'', name:'', phone:'', email:''};
var step = 0;
var BUNDLE = CFG.bundle || null;   /* bundle pages: size and type are already chosen, so the funnel is two steps */
var PICK = BUNDLE && BUNDLE.pick;   /* the Concrete page: the three steps, starting on "Building + concrete slab" */
if(BUNDLE && !PICK){ answers.building_type = BUNDLE.type || 'Garage'; answers.size = BUNDLE.size; }
/* Three steps at most (Dec 28 2026): size and slab, then ZIP, then contact. The old "what are you building" and "when" steps are gone.
   slab  = "Building + concrete slab" is chosen. It is sent the way a bundle page has always sent it (see submit).
   FIXED = a size page: the size is already chosen, so step one is slab or no slab plus the ZIP, and there are two steps.
   skipped = a size card elsewhere on the page chose the size: the ZIP step then also asks slab or no slab. */
var slab = !!BUNDLE;
var FIXED = !BUNDLE && !!(CFG.preset && CFG.preset.size);
var skipped = false;
var baseType = (CFG.preset && CFG.preset.building_type) || (BUNDLE && BUNDLE.type) || '';

/* Where we build. AL and TN are home; the other fifteen are served; anywhere else is told so at the ZIP step and no lead is sent. */
var AREA_HOME = ['AL','TN'], AREA_17 = ['GA','FL','LA','NC','SC','VA','WV','KY','OH','IN','TX','OK','KS','MO','AR'];
function areaOf(geo){
  var ab = String((geo && geo.state_abbr) || '').toUpperCase();
  if(!/^[A-Z]{2}$/.test(ab)) return '';   /* the ZIP could not be looked up: nobody is turned away on a guess */
  return AREA_HOME.indexOf(ab) >= 0 ? 'AL_TN_PRIMARY' : AREA_17.indexOf(ab) >= 0 ? 'SERVICE_AREA_17' : 'OUT_OF_AREA';
}
function outMsg(geo){ return 'We currently build in 17 states and do not service '+String((geo && geo.state) || 'that area').replace(/[&<>"]/g,'')+' yet.'; }
/* A real US number: ten digits (a leading 1 is dropped), not one digit repeated, not 1234567890, area code not starting 0 or 1. */
function cleanPhone(v){
  var d = String(v || '').replace(/\D/g,'');
  if(d.length === 11 && d.charAt(0) === '1') d = d.slice(1);
  if(d.length !== 10 || /^(\d)\1{9}$/.test(d) || d === '1234567890' || /^[01]/.test(d)) return '';
  return d;
}
/* the size as it is sent: a slab request carries " Bundle", exactly as the bundle pages have always sent it */
function sizeOut(){
  var s = answers.size;
  if(!slab) return s;
  if(s === 'Not sure yet') return 'Slab + building, size not decided';
  return / Bundle$/.test(s) ? s : s + ' Bundle';
}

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
/* Building only, or building and slab: two buttons, one always on. Tapping one never moves the form on. */
function slabToggle(){
  return '<div class="qslab" role="group" aria-label="What should we price?">'+
    '<button type="button" class="qslab__b'+(slab?'':' on')+'" data-slab="0" aria-pressed="'+(slab?'false':'true')+'">Building only</button>'+
    '<button type="button" class="qslab__b'+(slab?' on':'')+'" data-slab="1" aria-pressed="'+(slab?'true':'false')+'">Building + concrete slab</button>'+
  '</div>';
}
/* the six standard sizes of the price book; a commercial page keeps its wide, 14-foot-wall sizes */
var SIZES_STD = [['24x30x10','24×30','10','720'],['30x30x12','30×30','12','900'],['30x35x12','30×35','12','1,050'],['30x40x12','30×40','12','1,200'],['30x50x12','30×50','12','1,500'],['30x60x14','30×60','14','1,800']];
var SIZES_COM = [['30x60x14','30×60','14','1,800'],['36x50x14','36×50','14','1,800'],['40x50x14','40×50','14','2,000'],['40x60x14','40×60','14','2,400']];
var S_PICK = { name:'Size', stamp:'Delivery + install', html:function(){
  var com = /commercial/i.test(baseType);
  return '<div class="qq">'+(com?'Pick a commercial size.':'Pick a size.')+hint(com?'All with 14′ walls. Close is fine, we’ll dial it in.':'Close is fine. We’ll dial it in.')+'</div>'+
    slabToggle()+
    '<div class="qopts" data-key="size">'+
      (com?SIZES_COM:SIZES_STD).map(function(s){ return sizeBtn(s[0],s[1],s[2],s[3]); }).join('')+
      optBtn('Carport / RV Cover','Carport / RV cover',null,'qopt--alt')+
      optBtn('Not sure yet','Custom size',null,'qopt--alt')+
    '</div>';
}};
var S_ZIP = { name:'ZIP', stamp:'Priced for your ZIP', kind:'zip', html:function(){
  var ask = FIXED || skipped;
  return '<div class="qq">'+(ask?'What should we price, and where?':'Where is it going?')+hint('Price and delivery change by area.')+'</div>'+
    (ask ? slabToggle() : '')+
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
    '<button type="button" class="qnext" id="sgq-next">GET MY WRITTEN PRICE '+ic.arrow+'</button>'+
    '<p class="qconsent">By submitting, you agree Southern Garage may contact you by phone, text, or email about your quote, including via automated technology. Consent is not a condition of purchase. Msg &amp; data rates may apply. Reply STOP to opt out.</p>';
}};
var steps = (BUNDLE && !PICK) || FIXED ? [S_ZIP, S_YOU] : [S_PICK, S_ZIP, S_YOU];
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

  var togs = body.querySelectorAll('.qslab__b');
  [].forEach.call(togs, function(b){
    b.addEventListener('click', function(){
      slab = b.getAttribute('data-slab') === '1';
      [].forEach.call(togs, function(x){ var on = (x.getAttribute('data-slab') === '1') === slab; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      window.SGQuizStarted = true;
      try{ if(window.SG_TRACK && SG_TRACK.quoteStart) SG_TRACK.quoteStart({form: BUNDLE ? 'bundle' : 'quiz'}); }catch(e){}
    });
  });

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
        if(key === 'size') answers.building_type = answers.size === 'Carport / RV Cover' ? 'Carport / RV Cover' : (baseType || 'Garage');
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
        if(!/^\d{5}$/.test(zip)){ showErr('sgq-zip', 'Please enter a valid 5-digit ZIP code.'); return; }
        if(next.disabled) return;
        answers.zip = zip;
        /* the service-area check. The lookup started when the fifth digit was typed, so the answer is normally already here. */
        var label = next.innerHTML; next.disabled = true; next.innerHTML = 'Checking\u2026';
        lookupZip(zip, function(geo){
          next.disabled = false; next.innerHTML = label;
          if(areaOf(geo) === 'OUT_OF_AREA'){ showErr('sgq-zip', outMsg(geo)); return; }
          step++; render();
        });
      } else if(steps[step].kind === 'contact'){
        var n = document.getElementById('sgq-name'), p = document.getElementById('sgq-phone'), e = document.getElementById('sgq-email');
        var digits = cleanPhone(p.value);
        var ok = true;
        [n,p,e].forEach(function(f){ f.classList.remove('err'); });
        if(n.value.trim().length < 2){ n.classList.add('err'); ok=false; }
        if(!digits){ p.classList.add('err'); ok=false; }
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
    var zf = document.getElementById('sgq-zip');
    if(zf) zf.addEventListener('input', function(){
      window.SGQuizStarted = true;
      zf.classList.remove('err'); var er = document.getElementById('sgq-err'); if(er) er.classList.remove('show');
      if(/^\d{5}$/.test(zf.value.trim())) lookupZip(zf.value.trim(), function(){});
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

function showErr(id, msg){
  var f = document.getElementById(id);
  if(f) f.classList.add('err');
  var er = document.getElementById('sgq-err');
  if(er){ if(msg) er.textContent = msg; er.classList.add('show'); }
}

/* capture UTMs + click ids for attribution */
function tracking(){
  var out = {};
  /* first and last touch, kept across pages by track.js; the lines below are the fallback when that script is blocked */
  try{ if(window.SG_TRACK && SG_TRACK.attr) return SG_TRACK.attr(); }catch(e){}
  try{
    var q = new URLSearchParams(window.location.search);
    ['utm_source','utm_medium','utm_campaign','utm_content','utm_term','fbclid','gclid','wbraid','gbraid'].forEach(function(k){
      if(q.get(k)) out[k] = q.get(k);
    });
    out.landing_page = window.location.href.split('?')[0];
  }catch(e){}
  return out;
}

/* ZIP -> city/state enrichment: resolves {city,state,state_abbr} from the
   ZIP via a free, no-key lookup. Non-blocking, 2.5s cap, and on any miss
   the lead still fires with city left blank. */
var geoSeen = {}, geoWait = {};
function lookupZip(zip, cb){
  var done = false;
  function finish(v){ if(done) return; done = true; v = v || {};
    if(v.state_abbr) geoSeen[zip] = v;   /* a found ZIP is kept; a miss is asked again next time */
    var w = geoWait[zip] || []; delete geoWait[zip]; w.forEach(function(f){ try{ f(v); }catch(e){} }); }
  try{
    if(!/^\d{5}$/.test(zip || '')){ cb({}); return; }
    if(geoSeen[zip]){ cb(geoSeen[zip]); return; }
    if(geoWait[zip]){ geoWait[zip].push(cb); return; }
    geoWait[zip] = [cb];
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
    /* A ZIP outside the states we build in (its lookup only now answered): say so, send nothing, count nothing. */
    var area = areaOf(geo);
    if(area === 'OUT_OF_AREA'){
      sgSending = false; if(bk) bk.disabled = false;
      btn.disabled = false; btn.innerHTML = 'GET MY WRITTEN PRICE '+ic.arrow;
      btn.insertAdjacentHTML('beforebegin','<p class="qerr show" role="alert">'+outMsg(geo)+'</p>');
      return;
    }
    if(!answers.building_type) answers.building_type = baseType || 'Garage';
    /* A slab request goes out the way a bundle page has always sent it: the bundle source, " Bundle" on the size, the bundle line. */
    var payload = Object.assign({}, answers, {size: sizeOut(), slab_choice: slab ? 'Building + Concrete Slab' : 'Building Only'}, geo, tracking(), tid,
      {source: slab ? 'Southern Garage Bundle Funnel' : 'Southern Garage Hero Quote Form', service_area_status: area});
    if(slab) payload.bundle = (BUNDLE && BUNDLE.label) || sizeOut();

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
      try{ if(window.SG_TRACK) SG_TRACK.lead(slab ? 'bundle' : 'quiz', tid.event_id); else if(window.fbq) fbq('track','Lead'); }catch(e){}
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
  for(var k in o) answers[k]=o[k];
  if(o.building_type) baseType = o.building_type;
  if(BUNDLE && !PICK) return;
  if(o.size){
    if(!answers.building_type) answers.building_type = baseType || 'Garage';
    if(!FIXED && step < 1){ skipped = true; step = 1; }   /* a size card chose the size: on to the ZIP, which also asks slab or no slab */
  }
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
