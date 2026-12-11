// Welcome pages: where someone lands after filling out our Facebook form and tapping "View website".
// They already gave us their name and number, so nothing here asks for it again: no quiz, no popup, no form.
// Their styles and script travel inside the page itself (not in site.css / site.js), so every other page stays
// byte-for-byte what it was.
//
// FIVE DRAFTS for the owner to choose from (A to E). Once he picks, keep that one at /welcome/ and delete the rest
// together with the draft strip at the top.
//
// What is said here and where it came from:
//   - Prices: PRICES in data.mjs through cardPrice()/priceOf(). Never restated, rounded or subtracted.
//   - "Family owned" and "we take pride in going above and beyond": the owner's own description of his company
//     (Dec 11 2026). No years in business, no names, no generations: none were given.
//   - A person calls, one crew, one invoice, price locked in writing for 6 months, we pour the slab: already on the About,
//     Home and Concrete pages.
//   - "Delivered and installed in 17 states": STATES in data.mjs, the list the owner confirmed. The map and ZIP check are the
//     same ones the Home and Service areas pages use (coverageMap in local.mjs).
//   - No promise of how fast we call and no "we call from this number": neither has been confirmed.
//   - Which sizes go with which use (the three questions): the size lists on the site's own garage, workshop, barn and
//     commercial pages.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE, SIZES, BUNDLES, BUNDLE_STACK, STATES, TYPES } from './data.mjs';
import { ARROW, esc, photo, priceOf, num } from './lib.mjs';
import { RATING } from './proof.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const CSS = readFileSync(join(here, 'welcome.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n+/g, '\n').trim();
const JS = readFileSync(join(here, 'welcome.js'), 'utf8').replaceAll('__SMS__', SITE.smsHref).replace(/<\/script/gi, '<\\/script');

const rv = ' rv';
const S = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
const CHECK = `<svg ${S} stroke-width="3.4"><path d="M6 12.5l4 4 8-9"/></svg>`;
const IC = {
  cars: `<svg ${S}><path d="M4 16v-3l2-5h12l2 5v3"/><path d="M3 16h18v2H3z"/><circle cx="7.5" cy="16" r="1.6"/><circle cx="16.5" cy="16" r="1.6"/></svg>`,
  shop: `<svg ${S}><path d="M14.5 6.5a4 4 0 00-5.4 5L4 16.6 7.4 20l5.1-5.1a4 4 0 005-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/></svg>`,
  gear: `<svg ${S}><path d="M3 9l9-5 9 5v10H3z"/><path d="M8 19v-6h8v6"/></svg>`,
  biz: `<svg ${S}><path d="M4 20V7l8-3 8 3v13"/><path d="M9 20v-5h6v5M8 10h2M14 10h2"/></svg>`,
  yes: CHECK, no: `<svg ${S}><path d="M12 5v14M5 12h14"/></svg>`, unsure: `<svg ${S}><path d="M9.2 9a3 3 0 115 2.2c-1 .8-2.2 1.4-2.2 3"/><path d="M12 18.5v.1"/></svg>`,
  cash: `<svg ${S}><rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/></svg>`,
  monthly: `<svg ${S}><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/></svg>`,
  both: `<svg ${S}><path d="M7 7h13l-3-3M17 17H4l3 3"/></svg>`,
};
const sName = (s) => `${s.w}×${s.l}×${s.h}`;
const plain = (s) => `${s.w}x${s.l}x${s.h}`;
const byArea = [...SIZES].sort((a, b) => a.w * a.l - b.w * b.l);
const sizeOf = (slug) => SIZES.find((s) => s.slug === slug);
const typeSizes = (slug) => TYPES.find((t) => t.slug === slug).sizes.map(sizeOf).filter(Boolean);

// ---- pieces every draft shares ----
const tick = (t = 'Request received') => `<div class="wl-top"><p class="wl-tick">${CHECK}${t}</p><a class="wl-fo" href="#areas">Delivered &amp; installed in ${STATES.length} states</a></div>`;
const call = (label = `Call ${SITE.phone}`) => `<a class="btn btn--lg" href="${SITE.phoneHref}">${label} ${ARROW}</a>`;
const text = (label = 'Text us', attrs = '', cls = 'btn btn--ghost btn--lg') => `<a class="${cls}" href="${SITE.smsHref}" data-wl-sms${attrs}>${label}</a>`;
const actions = (textLabel = 'Text us', attrs = '', center = false) => `<div class="wl-act${center ? ' wl-act--c' : ''}">${call()}${text(textLabel, attrs)}</div>`;
const gchip = (GLOGO, STAR) => `<a class="gchip" href="${SITE.mapUrl}" rel="noopener" target="_blank" aria-label="Rated ${RATING.value} on Google from ${RATING.count} reviews">${GLOGO}<b class="n">${RATING.value}</b><span class="stars">${STAR.repeat(5)}</span><small>${RATING.count} Google reviews</small></a>`;
const proofRow = (p) => `<div class="wl-proof">${gchip(p.GLOGO, p.STAR)}<span class="wl-fo">Family owned · ${SITE.city}, Alabama</span></div>`;

const STEPS = [
  ['We call you', `You talk to a person who knows steel buildings. Not a call center. Rather not wait? <a href="${SITE.phoneHref}">Call ${SITE.phone}</a>.`],
  ['You get one number, in writing', `Your building, priced for where it goes and locked for ${SITE.priceLockMonths} months.`],
  ['We pour the slab', 'Want the concrete too? Our crew pours it, on the same invoice as the steel.'],
  ['We put it up', `Delivered to your land and installed by our own crew. We do this in ${STATES.length} states.`],
];
const nextBand = (h = 'What happens from here.') => `<section class="wl-next"><div class="wrap"><div class="eyebrow">Next</div><h2>${h}</h2>
<div class="wl-next__grid">${STEPS.map(([b, p], i) => `<div class="wl-next__it${rv}"><i>0${i + 1}</i><b>${b}</b><p>${p}</p></div>`).join('')}</div></div></section>`;

// The reach band sits right under every hero: family owned, and big enough to build where the visitor lives.
// Each state opens that state on the map further down (welcome.js); without JavaScript it simply jumps to the map.
const reachBand = () => `<section class="wl-reach" aria-label="Where we deliver and install"><div class="wrap wl-reach__in"><div class="wl-reach__hd"><b class="wl-reach__n n">${STATES.length}</b><p><b>states we deliver to and install in.</b><span>Family owned in ${SITE.city}, Alabama</span></p></div>
<ul class="wl-reach__st">${STATES.map((s) => `<li><a href="#areas" data-wl-st="${s.ab}" aria-label="${s.name}: show on the map"><span class="wl-nm" aria-hidden="true">${s.name}</span><span class="wl-ab n" aria-hidden="true">${s.ab}</span></a></li>`).join('')}<li class="wl-reach__zip"><a href="#areas">Check my ZIP ${ARROW}</a></li></ul></div></section>`;
const mapSection = (p) => p.coverageMap({ eyebrow: 'Where we build', h: `${SITE.city} is home.<br>We install in ${STATES.length} states.`, lead: 'Pick your state for local wind, soil and permit notes, or type your ZIP and we’ll tell you straight, yes or no.' });

const sizeCard = (p, s) => `<article class="card${rv}"><a class="card__ph" href="/steel-buildings/${s.slug}/" aria-label="${s.w} by ${s.l} ${s.label}: full specs">${photo(s.photo, { sizes: '(max-width:700px) 100vw, (max-width:1100px) 50vw, 400px' })}<span class="card__tag">${s.label}</span></a><div class="card__bd"><h3 class="card__lock n">${sName(s)}<span class="sr"> ${s.label}</span></h3>${p.cardPrice(s)}<ul class="bcard__in"><li><span class="n">${num(s.w * s.l)} sq ft</span></li><li><span class="n">${s.h}′ walls</span></li><li><span>${s.doors}</span></li></ul><a class="btn card__btn" href="${SITE.smsHref}" data-wl-sms data-wl-msg="I am looking at the ${plain(s)}.">Text us this one ${ARROW}</a><a class="card__more" href="/steel-buildings/${s.slug}/">Full specs ${ARROW}</a></div></article>`;
const cardsSection = (p, h = 'Every size. Both prices.', lead = `${SIZES.length} common sizes, smallest to largest. Each card shows the building by itself and the building with the slab.`) => `<section class="sec sec--dark2 wl-cards" id="sizes"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Our buildings</div><h2>${h}</h2></div><p class="lead">${lead}</p></div>
<div class="cards cards--3" data-more>${byArea.map((s) => sizeCard(p, s)).join('')}</div>
<button type="button" class="btn btn--ghost cards__more" data-more-btn>Show all ${SIZES.length} sizes</button>
${p.priceFoot('note cards__price')}<p class="note">Shown in Pewter Gray with a black roof and trim. The images are illustrations of each size.</p></div></section>`;

const bundleSection = (p, stack = false) => `<section class="sec wl-bun" id="bundle"><div class="wrap"><div class="wl-bun__grid"><div class="${rv.trim()}"><p class="bcard__k"><span>Make it a bundle</span></p><h2>Add the slab.<br>Keep one invoice.</h2><p class="lead" style="margin-top:18px">We pour the concrete too. One crew pours your slab and puts up your steel, on one written price, locked for ${SITE.priceLockMonths} months.</p><div class="wl-act">${text(`Text us: add the slab ${ARROW}`, ' data-wl-msg="I would like my price with the slab too."', 'btn btn--lg')}<a class="btn btn--ghost btn--lg" href="/bundles/">See the bundles</a></div></div>
<div class="wl-rows${rv}"><div class="wl-rows__h"><span>Size</span><span>Building only</span><span>Building + slab</span><span></span></div>${BUNDLES.map((b) => { const pr = priceOf(b.slug); return `<a class="wl-row" href="/bundles/${b.slug}/" aria-label="The ${b.w} by ${b.l} bundle"><b class="n">${b.w}×${b.l}×${b.h}</b><span class="n">${pr.only}</span><span class="n">${pr.slab}</span>${ARROW}</a>`; }).join('')}</div></div>
${stack ? `<ul class="wl-stack">${BUNDLE_STACK.map(([k, h]) => `<li><span>${p.BI[k]}</span>${h}</li>`).join('')}</ul>` : ''}
${p.bundleFoot('note')}</div></section>`;

const familySection = (p) => `<section class="sec sec--paper wl-fam"><div class="wrap wl-fam__grid"><div class="${rv.trim()}"><div class="eyebrow">Who you asked</div><h2>Family owned. ${STATES.length} states. One number in writing.</h2><p class="lead">${SITE.name} is a family-owned steel building company in ${SITE.city}, Alabama. We deliver and install in ${STATES.length} states, and we take pride in going above and beyond on every job. We would rather show you than say it.</p><p class="wl-fam__addr"><b>${SITE.name}</b> · ${SITE.street}, ${SITE.city}, ${SITE.region} · <a href="${SITE.phoneHref}" class="o" style="font-weight:800">${SITE.phone}</a></p><div class="wl-proof">${gchip(p.GLOGO, p.STAR)}</div></div>
<ul class="checks${rv}"><li><span><b>You talk to a person.</b> Someone who knows steel buildings and your area.</span></li><li><span><b>One crew, one invoice.</b> Slab, steel, delivery and install, so you are not lining up contractors.</span></li><li><span><b>The number doesn’t move.</b> Your price is locked in writing for ${SITE.priceLockMonths} months.</span></li><li><span><b>If it’s on this site, it’s true.</b> Job photos are our own jobs. Reviews come from our Google listing.</span></li></ul></div></section>`;

const SITE_LINKS = [['The front page', 'Start at the top', '/'], ['Sizes & prices', `All ${SIZES.length} sizes in one table`, '/sizes-and-prices/'], ['Bundles', 'Slab and building together', '/bundles/'], ['Concrete slabs', 'How we pour yours', '/concrete-slabs/'], ['Financing', 'Monthly payments through Hearth', '/financing/'], ['How it’s built', 'Frame, panels, slab and install', '/how-its-built/']];
const siteSection = () => `<section class="sec sec--dark2 wl-site"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">The whole website</div><h2>Look around. Take your time.</h2></div><p class="lead">Your request is already in. Nothing here asks for your details again.</p></div>
<div class="wl-site__grid">${SITE_LINKS.map(([b, s, href]) => `<a class="wl-site__it${rv}" href="${href}"><b>${b}</b><small>${s}</small>${ARROW}</a>`).join('')}</div></div></section>`;

// ---- A: the receipt. Leads with what happens next. ----
const heroA = (p) => `<section class="wl-hero"><div class="wrap wl-a__grid"><div>${tick()}<h1>Got it. Your request <span class="o">is in.</span></h1><p class="lead">A building specialist will reach out with your price. Here is what happens from here, and what our buildings cost, so nothing on the call is a surprise.</p>${actions()}${proofRow(p)}</div>
<aside class="wl-ticket" aria-label="What happens next"><div class="wl-ticket__top"><b>What happens next</b><span>4 steps</span></div><ol class="wl-steps">${STEPS.map(([b, t]) => `<li><b>${b}</b><p>${t}</p></li>`).join('')}</ol><p class="wl-ticket__foot">Slab, steel, delivery and install on one invoice, in ${STATES.length} states.</p></aside></div></section>`;

// ---- B: the price board. Leads with the numbers. ----
const board = (p) => { const first = '30x40';
  return `<div class="wl-board" data-wl-root data-wl-tabs data-wl-kind="slab" data-wl-size="${plain(sizeOf(first))}"><div class="wl-tabs" role="tablist" aria-label="Building sizes">${byArea.map((s) => `<button type="button" class="wl-tab" role="tab" data-wl-tab="${s.slug}" aria-selected="${s.slug === first}" aria-controls="wl-p-${s.slug}"${s.slug === first ? '' : ' tabindex="-1"'}><b class="n">${s.w}×${s.l}</b><small>${s.label}</small><i aria-hidden="true"></i></button>`).join('')}</div>
${byArea.map((s) => { const pr = priceOf(s.slug); return `<div class="wl-pan" role="tabpanel" id="wl-p-${s.slug}" data-wl-panel="${s.slug}" data-wl-name="${plain(s)}"${s.slug === first ? '' : ' hidden'}><div class="wl-pan__ph">${photo(s.photo, { sizes: '(max-width:760px) 100vw, 520px', eager: s.slug === first })}<ul class="bcard__in wl-pan__in"><li><span class="n">${s.w}′ clear span, ${s.h}′ walls</span></li><li><span>${s.doors}</span></li><li><span>Delivery and install by our crew</span></li></ul><p class="wl-pan__cap">An illustration of this size, in Pewter Gray with a black roof and trim.</p></div>
<div class="wl-pan__bd"><h2 class="n">${sName(s)}</h2><p class="wl-pan__k">${s.label} · ${num(s.w * s.l)} sq ft</p>
<div class="wl-opts"><button type="button" class="wl-opt" data-wl-opt="only" aria-pressed="false"><span>Building only</span><b class="n">${pr.only}</b></button><button type="button" class="wl-opt" data-wl-opt="slab" aria-pressed="true"><span>Building + slab</span><b class="n">${pr.slab}</b></button></div><p class="wl-tax">Typical installed price, plus tax</p><ul class="bcard__in wl-pan__m"><li><span class="n">${s.w}′ clear span, ${s.h}′ walls</span></li><li><span>${s.doors}</span></li><li><span>Delivery and install by our crew</span></li></ul>
<dl class="wl-cov"><div><dt>Building only</dt><dd>The building, its two garage doors, one walk-in door, delivery and install.</dd></div><div><dt>Building + slab</dt><dd>All of that, plus the concrete slab poured by our crew.</dd></div></dl>
<div class="wl-act">${text(`Text us this one ${ARROW}`, '', 'btn')}<a class="btn btn--ghost" href="${SITE.phoneHref}">Call ${SITE.phone}</a></div><a class="wl-more" href="/steel-buildings/${s.slug}/">Full specs ${ARROW}</a></div></div>`; }).join('')}</div>`; };
const heroB = (p) => `<section class="wl-hero"><div class="wrap">${tick()}<div class="wl-b__head"><h1>The prices. <span class="o">Before the call.</span></h1><p class="lead">${SIZES.length} common sizes, each as the building by itself or with the slab. Pick yours and text it to us, so the call starts where you are.</p></div>${board(p)}${p.priceFoot('note cards__price')}</div></section>`;

// ---- C: three questions. The visitor tells us the job before we call. ----
const qa = (key, val, label) => `<button type="button" class="wl-qa" data-wl-a="${key}:${val}">${IC[val]}<span>${label}</span></button>`;
const mini = (p, s) => `<article class="wl-mini"><a href="/steel-buildings/${s.slug}/" aria-label="${s.w} by ${s.l} ${s.label}: full specs">${photo(s.photo, { sizes: '(max-width:760px) 100vw, 300px' })}</a><div class="wl-mini__bd"><h3 class="n">${sName(s)}</h3><small>${s.label}</small>${p.cardPrice(s)}</div></article>`;
const USE = { cars: typeSizes('steel-garages'), shop: typeSizes('steel-workshops'), gear: ['30x60', '30x100', '40x60'].map(sizeOf), biz: typeSizes('commercial-steel-buildings') };
const heroC = (p) => `<section class="wl-hero"><div class="wrap wl-c__in">${tick()}<h1>Three questions, so the call is <span class="o">about your building.</span></h1><p class="lead">Your request is in. Answer these and you will see where we would start, with real prices. Nothing is sent unless you text it to us.</p>
<div class="wl-q" data-wl-root data-wl-quiz><div class="wl-q__top"><b data-wl-count>Question 1 of 3</b><div class="wl-q__bar" aria-hidden="true"><i data-wl-bar></i></div></div>
<div class="wl-q__step" data-wl-step><h2>What is going inside?</h2><p class="wl-q__why">It decides the width, the wall height and the door size.</p><div class="wl-q__opts">${qa('use', 'cars', 'Cars and trucks')}${qa('use', 'shop', 'A workshop')}${qa('use', 'gear', 'Equipment or storage')}${qa('use', 'biz', 'A business')}</div></div>
<div class="wl-q__step" data-wl-step hidden><h2>Is the concrete already there?</h2><p class="wl-q__why">A steel building needs a slab under it. We can pour it, or build on yours.</p><div class="wl-q__opts wl-q__opts--3">${qa('slab', 'yes', 'Yes, it is poured')}${qa('slab', 'no', 'No, I need a slab')}${qa('slab', 'unsure', 'Not sure yet')}</div><button type="button" class="wl-q__back" data-wl-back>Back</button></div>
<div class="wl-q__step" data-wl-step hidden><h2>How would you rather pay?</h2><p class="wl-q__why">Either way the price of the building is the same.</p><div class="wl-q__opts wl-q__opts--3">${qa('pay', 'cash', 'All at once')}${qa('pay', 'monthly', 'Monthly payments')}${qa('pay', 'both', 'Show me both')}</div><button type="button" class="wl-q__back" data-wl-back>Back</button></div>
<div class="wl-q__step" data-wl-step hidden><h2>Here is where we would start.</h2><p class="wl-res__sum"><span data-wl-say="use"></span><span data-wl-say="slab"></span><span data-wl-say="pay"></span></p>
${Object.entries(USE).map(([k, list]) => `<div class="wl-res__grid" data-wl-for="${k}" hidden>${list.map((s) => mini(p, s)).join('')}</div>`).join('')}
<div class="wl-res__n"><p data-wl-if="use:biz" hidden><b>Need it wider or longer?</b> Tell us on the call. Every building is drawn for its site.</p><p data-wl-if="slab:no|unsure" hidden><b>We pour the slab too.</b> The second price on each card is the building with the concrete, from one crew, on one invoice.</p><p data-wl-if="slab:yes" hidden><b>We can build on your slab.</b> The first price on each card is the building by itself. We will check the slab’s size with you on the call.</p><p data-wl-if="pay:monthly|both" hidden><b>Monthly payments are through Hearth,</b> on approved credit. <a class="o" style="font-weight:800" href="#payment">See what a payment could look like</a>.</p></div>
${p.priceFoot('note')}<div class="wl-act">${text(`Text us my answers ${ARROW}`, '', 'btn btn--lg')}<a class="btn btn--ghost btn--lg" href="${SITE.phoneHref}">Call ${SITE.phone}</a></div><button type="button" class="wl-q__back" data-wl-back="start">Start over</button></div></div></div></section>`;

// ---- D: the bundle choice. Leads with the slab. ----
const heroD = (p) => { const first = '30x50';
  return `<section class="wl-hero"><div class="wrap wl-d__in">${tick()}<h1>Before we call: <span class="o">do you want the slab too?</span></h1><p class="lead">Most quotes stop at the steel and leave you to find a concrete crew. We pour it ourselves. Here are both prices, side by side.</p>
<div data-wl-root data-wl-tabs data-wl-kind="slab" data-wl-size="${plain(sizeOf(first))}"><div class="wl-chips" role="tablist" aria-label="Bundle sizes">${BUNDLES.map((b) => `<button type="button" class="wl-chip n" role="tab" data-wl-tab="${b.slug}" aria-selected="${b.slug === first}" aria-controls="wl-d-${b.slug}"${b.slug === first ? '' : ' tabindex="-1"'}>${b.w}×${b.l}</button>`).join('')}</div>
${BUNDLES.map((b) => { const pr = priceOf(b.slug), s = sizeOf(b.slug); return `<div class="wl-duo" role="tabpanel" id="wl-d-${b.slug}" data-wl-panel="${b.slug}" data-wl-name="${plain(s)}"${b.slug === first ? '' : ' hidden'}>
<div class="wl-choice"><span class="wl-choice__k">Building only</span><h2 class="n">${sName(s)}</h2><p class="wl-choice__p n">${pr.only}</p><p class="wl-choice__t">Typical installed price, plus tax</p><ul class="wl-list"><li>Steel building, ${s.h}′ walls</li><li>${b.doors[0]}, ${b.doors[1].toLowerCase()}</li><li>Delivery and install by our crew</li><li class="wl-no">Concrete not included</li></ul>${text(`Text us: building only`, ' data-wl-kind="only"', 'btn btn--ghost')}</div>
<div class="wl-choice wl-choice--on"><span class="wl-choice__k">Building + slab</span><h2 class="n">${sName(s)}</h2><p class="wl-choice__p n">${pr.slab}</p><p class="wl-choice__t">Typical bundle price, plus tax</p><ul class="wl-list"><li>Steel building, ${s.h}′ walls</li><li>${b.doors[0]}, ${b.doors[1].toLowerCase()}</li><li>Delivery and install by our crew</li><li>Concrete slab, poured by our crew</li><li>One invoice, locked ${SITE.priceLockMonths} months in writing</li></ul>${text(`Text us: I want the bundle ${ARROW}`, ' data-wl-kind="slab"', 'btn')}</div></div>`; }).join('')}</div>
${p.bundleFoot('note cards__price')}<p class="wl-sub">Rather talk it through? <a href="${SITE.phoneHref}">Call ${SITE.phone}</a>.</p></div></section>`; };

// ---- E: the family letter. Leads with who we are. ----
// Two of our own slab job photos (the same files the Concrete page uses), shown whole.
const JOB = [['trowel', 914, 'Power trowel on a freshly poured concrete slab with the crew in the background'], ['stubs', 936, 'Finished concrete slab with plumbing stub-ups and an entry apron on red clay']];
const heroE = (p) => `<section class="wl-hero"><div class="wrap wl-e__grid"><div class="wl-shots">${JOB.map(([k, h, alt], i) => `<figure class="wl-shot${i ? '' : ' wl-shot--w'}"><img src="/pads/${k}-1600.webp" srcset="/pads/${k}-800.webp 800w, /pads/${k}-1600.webp 1600w" sizes="${i ? '(max-width:1100px) 50vw, 280px' : '(max-width:1100px) 100vw, 560px'}" alt="${esc(alt)}" width="1600" height="${h}" decoding="async"${i ? ' loading="lazy"' : ' fetchpriority="high"'}></figure>`).join('')}<div class="wl-seal"><b>Family owned.</b><span>${SITE.city}, Alabama · ${STATES.length} states</span></div><p class="wl-shots__cap">Our own job-site photos.</p></div>
<div class="wl-letter">${tick()}<h1>Family owned. <span class="o">Building in ${STATES.length} states.</span></h1><p>You just asked us for a price, so here is who you asked.</p><p>We are a family-owned steel building company in ${SITE.city}, Alabama, and we deliver and install in ${STATES.length} states. <b>We pour the slab, deliver the steel and put it up with our own crew,</b> and we put your number in writing, locked for ${SITE.priceLockMonths} months.</p><p>We take pride in going above and beyond. The job photos here are our own, the reviews are from our Google listing, and the prices below are real.</p><p class="wl-sign"><b>${SITE.name}</b>${SITE.street}, ${SITE.city}, ${SITE.region}</p>${actions()}<div class="wl-proof">${gchip(p.GLOGO, p.STAR)}</div></div></div></section>`;

const DRAFTS = [
  ['a', '', 'The receipt', (p) => `${heroA(p)}${reachBand()}${cardsSection(p)}${bundleSection(p)}${p.reviewsSection()}${familySection(p)}${mapSection(p)}${p.financeCalc()}${p.threeD()}${p.buildsSection()}${siteSection()}`],
  ['b', 'prices/', 'The price board', (p) => `${heroB(p)}${reachBand()}${nextBand()}${bundleSection(p, true)}${p.reviewsSection()}${p.financeCalc()}${familySection(p)}${mapSection(p)}${p.threeD()}${siteSection()}`],
  ['c', 'questions/', 'Three questions', (p) => `${heroC(p)}${reachBand()}${nextBand()}${p.reviewsSection()}${p.financeCalc()}${bundleSection(p)}${familySection(p)}${mapSection(p)}${cardsSection(p, 'Or look at every size.')}${siteSection()}`],
  ['d', 'bundle/', 'The bundle choice', (p) => `${heroD(p)}${reachBand()}${nextBand()}${p.reviewsSection()}${p.financeCalc({ kind: 'bundle', size: '30x50' })}${cardsSection(p, 'Need a different size?', `All ${SIZES.length} sizes, each with both prices.`)}${familySection(p)}${mapSection(p)}${p.buildsSection()}${siteSection()}`],
  ['e', 'family/', 'The family letter', (p) => `${heroE(p)}${reachBand()}${p.reviewsSection()}${mapSection(p)}${nextBand()}${cardsSection(p, 'What our buildings cost.')}${bundleSection(p, true)}${p.financeCalc()}${p.threeD()}${siteSection()}`],
];
const draftStrip = (cur) => `<nav class="wl-draft" aria-label="Drafts"><span>Draft ${cur.toUpperCase()} of ${DRAFTS.length} · for review</span>${DRAFTS.map(([k, path, name]) => `<a href="/welcome/${path}"${k === cur ? ' aria-current="page"' : ''} title="${name}">${k.toUpperCase()}</a>`).join('')}</nav>`;

export const welcomePages = (parts) => DRAFTS.map(([k, path, name, body]) => ({
  path: `/welcome/${path}`, noindex: true, quiz: false, popup: false, ld: [],
  bar: { href: SITE.phoneHref, label: 'Call Now', items: ['Your request is in', `Delivered and installed in ${STATES.length} states`, `Price locked ${SITE.priceLockMonths} months, in writing`, 'Slab, steel, delivery &amp; install on one invoice', `Family owned in ${SITE.city}, Alabama`, 'Financing on approved credit', 'Design yours free in 3D'] },
  title: 'Your request is in | Southern Garage Co.',
  desc: `We got your request. See what happens next and what our steel buildings cost, with or without the slab. (${name})`,
  body: `<style>${CSS}</style>${draftStrip(k)}${body(parts)}<script>${JS}</script>`,
}));
