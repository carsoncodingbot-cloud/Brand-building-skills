import { SITE, PHOTOS, TYPES, SIZES, STATES, REGIONS, STATES_INDEXABLE, STEPS, FAQ_CORE, POSTS, DESIGNER } from './data.mjs';
import { REVIEWS, RATING, BUILDS, JOBS } from './proof.mjs';
import { STATE_INFO, CITY_INFO } from './states.mjs';
import { esc, vf, todo, abs, num, ARROW, elev, photo, planSVG, page, breadcrumbs, crumbLD, faqLD, faqBlock, quizCard, ctaBand, sizeRow, sizeHead, priceOf, anyPrices, localBusinessLD } from './lib.mjs';

const widthPreset = (s) => (s.w >= 40 ? 'Commercial (40′+)' : 'Triple (26–30′ wide)');
const typeBySlug = (slug) => TYPES.find((t) => t.slug === slug);
const rv = ' rv';

// ---------- Shared sections ----------
const ICON = {
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>',
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10M7 13h10M7 17h6"/></svg>',
  crew: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17V9l9-5 9 5v8"/><path d="M3 17h18M8 17v-4h8v4"/></svg>',
  coin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 9.5c0-1 1-1.7 2.5-1.7s2.5.7 2.5 1.7-1 1.5-2.5 1.8-2.5.8-2.5 1.8 1 1.7 2.5 1.7 2.5-.7 2.5-1.7"/></svg>',
};
const strip = () => `<div class="strip"><div class="wrap strip__grid">
<a class="strip__it" href="${SITE.mapUrl}" rel="noopener" target="_blank"><b class="n"><span data-count="${RATING.value}">${RATING.value}</span>${GLOGO}</b><span>Google rating, ${RATING.count} reviews</span></a>
<div class="strip__it"><b class="n"><span data-count="${STATES.length}">${STATES.length}</span> states</b><span>Delivered and installed</span></div>
<div class="strip__it"><b class="n"><span data-count="${SITE.priceLockMonths}">${SITE.priceLockMonths}</span> months</b><span>Price locked, in writing</span></div>
<div class="strip__it"><b class="n"><span data-count="1">1</span> invoice</b><span>Slab, steel, delivery, install</span></div></div></div>`;

function pickerSection(defaultSlug = '30x50') {
  const chips = SIZES.map((s) => `<button class="chip" type="button" data-size="${s.slug}" aria-pressed="${s.slug === defaultSlug}">${s.w}×${s.l}</button>`).join('');
  const plans = SIZES.map((s) => `<div class="plan-wrap" data-plan="${s.slug}" ${s.slug === defaultSlug ? '' : 'hidden'}>${planSVG(s)}</div>`).join('');
  const data = JSON.stringify(Object.fromEntries(SIZES.map((s) => [s.slug, { size: `${s.w}′×${s.l}′<small>×${s.h}′</small>`, sqft: `${num(s.w * s.l)} sq ft`, span: `${s.w}′ — no posts`, doors: s.doors, preset: widthPreset(s), href: `/steel-buildings/${s.slug}/` }])));
  const d = SIZES.find((s) => s.slug === defaultSlug);
  return `<section class="sec" id="sizes"><div class="wrap">
<div class="sh${rv}"><div><div class="eyebrow">Sizes &amp; prices</div><h2>See it to scale.<br>Then see the number.</h2></div><p class="lead">Pick a footprint. We draw it to scale on a 10-foot grid and send the whole price in writing.</p></div>
<div class="picker${rv}" id="picker" data-sizes='${esc(data)}'>
<div class="picker__stage"><div class="chips" role="group" aria-label="Choose a size">${chips}</div><div class="plans">${plans}</div><p class="picker__cap">Plan view, drawn to scale. Each grid square is 10′ × 10′.</p></div>
<div class="readout"><div class="readout__size n" data-r="size">${d.w}′×${d.l}′<small>×${d.h}′</small></div>
<dl><div><dt>Floor area</dt><dd class="n" data-r="sqft">${num(d.w * d.l)} sq ft</dd></div><div><dt>Clear span</dt><dd class="n" data-r="span">${d.w}′ — no posts</dd></div><div><dt>Doors in package</dt><dd data-r="doors">${d.doors}</dd></div><div><dt>Frame / panels</dt><dd>14-gauge / 29-gauge</dd></div></dl>
<a class="btn" data-r="cta" href="/#sg-quote">Price this building ${ARROW}</a><p class="readout__fine">Sent in writing. Locked for ${SITE.priceLockMonths} months.</p></div></div></div></section>`;
}

// Top-selling buildings: a stacked grid (no side-scrolling). Phones show the first four and a "show all" button.
const sizeCard = (s) => `<article class="card${rv}"><a class="card__ph" href="/steel-buildings/${s.slug}/" aria-label="${s.w} by ${s.l} ${s.label}: specs and floor plan">${photo(s.photo, { ratio: '3/2', sizes: '(max-width:700px) 100vw, (max-width:1100px) 50vw, 400px' })}<span class="card__size n">${s.w}×${s.l}</span></a><div class="card__bd"><div><h3>${s.label}</h3><p class="card__dim n">${s.w}′ W × ${s.l}′ L × ${s.h}′ H</p></div><ul class="card__facts"><li><b class="n">${num(s.w * s.l)}</b><span>sq ft</span></li><li><b class="n">${s.w}′</b><span>clear span</span></li><li><b class="n">${s.h}′</b><span>walls</span></li></ul><button type="button" class="btn card__btn" data-quote-size="${esc(widthPreset(s))}">Price this building ${ARROW}</button><a class="card__more" href="/steel-buildings/${s.slug}/">Specs &amp; floor plan ${ARROW}</a></div></article>`;
const topSelling = () => `<section class="sec sec--dark2 top" id="top-selling"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Top-selling buildings</div><h2>Start with a size people actually buy.</h2></div><p class="lead">Shown in Charcoal with a black wainscot. Every one is built to your doors, colors and layout.</p></div>
<div class="cards" data-more>${SIZES.map(sizeCard).join('')}<article class="card card--ask${rv}"><div><h3>Need a different size?</h3><p>Every building is drawn for your site. Tell us the width and length and we’ll price it.</p></div><a class="btn" href="#sg-quote">Price my size ${ARROW}</a><a class="card__more" href="/sizes-and-prices/">All sizes &amp; prices ${ARROW}</a></article></div>
<button type="button" class="btn btn--ghost cards__more" data-more-btn>Show all ${SIZES.length} sizes</button></div></section>`;

const typeTiles = () => { const withPh = TYPES.filter((t) => t.photo), rest = TYPES.filter((t) => !t.photo);
  return `<div class="tiles">${withPh.map((t) => `<a class="tile${rv}" href="/${t.slug}/">${photo(t.photo, { ratio: '3/2' })}<div class="tile__bd"><h3>${t.name}</h3><p>${t.lead.split(' — ')[0].replace(/\.$/, '')}.</p><span class="tile__go">View ${t.short.toLowerCase()} ${ARROW}</span></div></a>`).join('')}${rest.map((t) => `<a class="tile tile--txt${rv}" href="/${t.slug}/"><div class="tile__bd"><h3>${t.name}</h3><p>${t.lead.split(' — ')[0].replace(/\.$/, '')}.</p><span class="tile__go">View ${t.short.toLowerCase()} ${ARROW}</span></div></a>`).join('')}</div>`; };

const ANAT = `<svg viewBox="-90 0 1040 380" role="img" aria-label="Cross-section of a steel building showing roof panels, frame, trusses, doors, slab and turn-down footing"><g fill="none" stroke-linecap="round" stroke-linejoin="round">
<line x1="150" y1="300" x2="710" y2="300" stroke="#5a4c3f" stroke-width="2"/><rect x="190" y="300" width="480" height="9" fill="rgba(250,95,30,.28)" stroke="#FA5F1E" stroke-width="2"/><rect x="190" y="309" width="18" height="24" fill="rgba(250,95,30,.28)" stroke="#FA5F1E" stroke-width="2"/><rect x="652" y="309" width="18" height="24" fill="rgba(250,95,30,.28)" stroke="#FA5F1E" stroke-width="2"/>
<rect x="190" y="150" width="480" height="150" fill="#16120e" stroke="#e9e1d8" stroke-width="2"/><path d="M178 152L430 82L682 152" stroke="#e9e1d8" stroke-width="3"/><path d="M190 150L430 84L670 150" stroke="#FA5F1E" stroke-width="2" opacity=".9"/>
<path d="M190 150L430 84L670 150M190 150H670M310 150L370 117M550 150L490 117M430 150V84M310 150L430 100M550 150L430 100" stroke="#8d8176" stroke-width="1.5"/><line x1="196" y1="150" x2="196" y2="300" stroke="#e9e1d8" stroke-width="5"/><line x1="664" y1="150" x2="664" y2="300" stroke="#e9e1d8" stroke-width="5"/>
<rect x="290" y="206" width="120" height="94" fill="#1f1a15" stroke="#e9e1d8" stroke-width="1.5"/><path d="M290 224H410M290 242H410M290 260H410M290 278H410" stroke="#5a4c3f" stroke-width="1.2"/><rect x="470" y="237" width="38" height="63" fill="#1f1a15" stroke="#e9e1d8" stroke-width="1.5"/><circle cx="500" cy="270" r="2" fill="#e9e1d8"/></g>
<g font-size="13" font-weight="700" fill="#E4DDD5"><g text-anchor="end"><text x="128" y="106" font-weight="800" fill="#fff">Roof panels</text><text x="128" y="124" fill="#9a9087" font-size="12">29-gauge · 26-gauge commercial</text><text x="128" y="220" font-weight="800" fill="#fff">Steel frame</text><text x="128" y="238" fill="#9a9087" font-size="12">14-gauge · 12-gauge upgrade</text><text x="128" y="325" font-weight="800" fill="#fff">Turn-down footing</text><text x="128" y="343" fill="#9a9087" font-size="12">8″ × 8″ · poured with the slab</text></g>
<g><text x="732" y="106" font-weight="800" fill="#fff">Roof load</text><text x="732" y="124" fill="#9a9087" font-size="12">35 PSF standard</text><text x="732" y="241" font-weight="800" fill="#fff">Doors included</text><text x="732" y="259" fill="#9a9087" font-size="12">(2) 10′×10′ + walk-in</text><text x="732" y="308" font-weight="800" fill="#fff">4″ concrete slab</text><text x="732" y="326" fill="#9a9087" font-size="12">3,000 PSI · monolithic</text></g></g>
<g stroke="#FA5F1E" stroke-width="1.5" fill="#FA5F1E"><line x1="136" y1="110" x2="329" y2="110"/><circle cx="329" cy="110" r="4"/><line x1="136" y1="216" x2="196" y2="216"/><circle cx="196" cy="216" r="4"/><line x1="136" y1="321" x2="208" y2="321"/><circle cx="208" cy="321" r="4"/><line x1="724" y1="110" x2="531" y2="110"/><circle cx="531" cy="110" r="4"/><line x1="724" y1="237" x2="508" y2="237"/><circle cx="508" cy="237" r="4"/><line x1="724" y1="304" x2="670" y2="304"/><circle cx="670" cy="304" r="4"/></g></svg>`;

// "What's inside the number": the same 30x40x12 garage captured in the owner's own 3D designer at three stages
const STAGES = [
  ['slab', 'The slab', '4″ concrete, 3,000 PSI, poured in one piece with an 8″ × 8″ turn-down footing. Our crew pours it.'],
  ['frame', 'The steel frame', 'Galvanized steel, 14-gauge standard and 12-gauge on request. Clear span, so there are no posts inside.'],
  ['finished', 'The finished building', '29-gauge steel panels, your doors and trim, delivered and installed by the same crew.'],
];
const insideNumber = () => `<section class="sec stg" id="inside"><div class="wrap">
<div class="sh${rv}"><div><div class="eyebrow">What’s inside the number</div><h2>Slab. Steel. Finished.<br>One crew, one invoice.</h2></div><p class="lead">Most quotes stop at the steel. Ours covers all three stages below, for one number plus local sales tax.</p></div>
<div class="stg__grid${rv}" data-stages><div class="stg__tabs" role="tablist" aria-label="Build stages">${STAGES.map(([k, h, d], i) => `<button type="button" class="stg__tab" role="tab" aria-selected="${i === 2}" data-stage="${k}"><span class="stg__n n">${String(i + 1).padStart(2, '0')}</span><span><b>${h}</b><span>${d}</span></span></button>`).join('')}</div>
<div class="win"><div class="win__bar"><i></i><i></i><i></i><span>3D building designer · 30′ W × 40′ L × 12′ H</span></div><div class="win__view">${STAGES.map(([k, h], i) => `<img class="stg__img${i === 2 ? ' on' : ''}" data-stage="${k}" src="/designer/${k}.webp" alt="${h} of a 30 by 40 foot steel garage, shown in our 3D building designer" loading="lazy" decoding="async" width="1000" height="500">`).join('')}</div></div></div>
<div class="stg__foot${rv}"><p class="note">Captured from our own 3D building designer. Every building is custom, so yours can look different.</p><div class="phero__cta"><a class="btn" href="${SITE.designToolUrl}" rel="noopener" target="_blank">Design yours in 3D ${ARROW}</a><a class="btn btn--ghost" href="/#sg-quote">Price this building</a></div></div></div></section>`;

const processSection = (dark2 = false) => `<section class="sec${dark2 ? ' sec--dark2' : ''}"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">How it works</div><h2>Six steps. You can sit out most of them.</h2></div></div>
<div class="steps${rv}">${STEPS.map(([h, p]) => `<div class="step"><h3>${h}</h3><p>${h === 'Delivered & installed' ? `${p}${todo('[Add your real lead time here, e.g. 4–6 weeks.]', (x) => ' ' + x)}` : p}</p></div>`).join('')}</div></div></section>`;

const stateBySlug = (slug) => STATES.find((s) => s.slug === slug);
const areasSection = () => `<section class="sec" id="areas"><div class="wrap areas"><div class="${rv.trim()}"><div class="eyebrow">Service areas</div><h2>Do we install where you are?</h2><p class="lead" style="margin-top:18px">We deliver and install in ${STATES.length} states. Type your ZIP and we’ll tell you straight — yes or no — before you fill out anything.</p>
<div class="zip" data-zip-main><label for="zipin">Your ZIP code</label><form class="zip__row" data-zip><input id="zipin" inputmode="numeric" maxlength="5" placeholder="e.g. 35045" autocomplete="postal-code"><button class="btn" type="submit">Check</button></form><div class="zip__res" aria-live="polite"></div></div></div>
<div class="regions ${rv.trim()}">${REGIONS.map(([n, slugs]) => `<div class="region"><h3>${n}</h3>${slugs.map((sl) => { const s = stateBySlug(sl); return `<a class="st" data-state="${s.ab}" href="/service-areas/#${s.slug}"><span>${s.name}</span>${ARROW}</a>`; }).join('')}</div>`).join('')}</div></div></section>`;

// 3D designer showcase: a phone running the designer, centred, with the steps underneath
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.95 5.98 6.6.96-4.78 4.65 1.13 6.57L12 17.02 6.1 20.13l1.13-6.57L2.45 8.94l6.6-.96L12 2z"/></svg>';
const LAUREL = (() => { let s = ''; const cx = 64, cy = 50, R = 46; for (let k = 0; k < 9; k++) { const deg = 118 + k * 15.5, a = (deg * Math.PI) / 180, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a), x2 = cx + (R - 10) * Math.cos(a + 0.1), y2 = cy + (R - 10) * Math.sin(a + 0.1); s += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="8.6" ry="3.3" transform="rotate(${(deg + 50).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/><ellipse cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" rx="6.4" ry="2.6" transform="rotate(${(deg + 130).toFixed(0)} ${x2.toFixed(1)} ${y2.toFixed(1)})"/>`; } return `<svg viewBox="0 0 54 100" aria-hidden="true">${s}</svg>`; })();
/*D3*/
// The phone runs a working colour chart: every swatch swaps in a real capture from our 3D designer (public/designer/c).
const PART_LABEL = { roof: 'Roof', wall: 'Walls', trim: 'Trim', wainscot: 'Wainscot' };
const COLOR = Object.fromEntries(DESIGNER.colors.map((c) => [c.slug, c]));
const COMBOS = [
  ['Charcoal', { roof: 'galvalume', wall: 'charcoal', trim: 'black', wainscot: 'black' }],
  ['Blackout', { roof: 'black', wall: 'black', trim: 'black', wainscot: 'charcoal' }],
  ['Barn red', { roof: 'galvalume', wall: 'barn-red', trim: 'white', wainscot: 'white' }],
  ['Navy & silver', { roof: 'galvalume', wall: 'gallery-blue', trim: 'galvalume', wainscot: 'galvalume' }],
];
const D3_DIMS = '30′ W × 40′ L × 12′ H';
const threeD = () => {
  const st = DESIGNER.start, first = 'wall';
  const cfg = esc(JSON.stringify({ start: st, labels: PART_LABEL, colors: Object.fromEntries(DESIGNER.colors.map((c) => [c.slug, [c.name, c.hex, c.premium ? 1 : 0]])), combos: COMBOS.map(([, c]) => c) }));
  const tabs = DESIGNER.parts.map((p) => `<button type="button" class="cp__tab" role="tab" aria-selected="${p === first}" data-part="${p}"><i style="--c:${COLOR[st[p]].hex}"></i>${PART_LABEL[p]}</button>`).join('');
  const swatches = DESIGNER.colors.map((c) => `<button type="button" class="sw" data-color="${c.slug}" style="--c:${c.hex}" aria-pressed="${c.slug === st[first]}" aria-label="${c.name}${c.premium ? ' (premium color)' : ''}"></button>`).join('');
  const spec = DESIGNER.parts.map((p) => `<li><i data-dot="${p}" style="--c:${COLOR[st[p]].hex}"></i><span>${PART_LABEL[p]}</span><b data-name="${p}">${COLOR[st[p]].name}</b></li>`).join('');
  const combos = COMBOS.map(([n, c], i) => `<button type="button" class="combo" data-combo="${i}" aria-pressed="${i === 0}"><span class="combo__chip"><i style="background:${COLOR[c.roof].hex}"></i><i style="background:${COLOR[c.wall].hex}"></i><i style="background:${COLOR[c.wainscot].hex}"></i></span>${n}</button>`).join('');
  return `<section class="sec d3" id="design-3d"><div class="wrap"><div class="d3__head${rv}"><div class="eyebrow">3D building designer</div><h2>Build it on your phone. See it before you buy.</h2><p class="lead">Open our 3D designer, pick your size and roof, drop in doors and windows, choose your colors, and send it to us for a price. Free to design. No obligation.</p></div>
<div class="d3__stage${rv}" data-designer="${cfg}">
<div class="d3__tag d3__tag--l"><small>Your colors</small><ul class="spec">${spec}</ul></div>
<div class="phone"><div class="phone__screen"><div class="phone__bar"><div class="phone__status"><span>9:41</span><i></i><span>5G</span></div><div class="phone__url"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>3D Building Designer</div></div>
<div class="phone__studio"><span class="n">${D3_DIMS}</span></div>
<div class="cp"><div class="cp__tabs" role="tablist" aria-label="Part of the building to color">${tabs}</div>
<p class="cp__sel"><span data-cp-part>${PART_LABEL[first]}</span><b data-cp-name>${COLOR[st[first]].name}</b></p>
<div class="cp__grid">${swatches}</div>
<a class="cp__cta" href="${SITE.designToolUrl}" rel="noopener" target="_blank">Design yours in 3D ${ARROW}</a></div></div>
<div class="bld" role="img" aria-label="3D rendering of a 30 by 40 foot steel garage. Its colors change as you pick them."><img class="bld__base" src="/designer/c/start.webp" width="${DESIGNER.w}" height="${DESIGNER.h}" alt="" loading="lazy" decoding="async"></div></div>
<div class="d3__tag d3__tag--r"><small>Try a combo</small><div class="combos">${combos}</div></div></div>
<p class="d3__cap">Tap a color. Every view is a real capture from our 3D building designer. Screen colors vary from painted steel.</p>
<ol class="d3__steps${rv}"><li><b>Size &amp; style</b><span>Width, length, wall height and roof.</span></li><li><b>Walls, doors &amp; windows</b><span>Place every opening where you want it.</span></li><li><b>Colors</b><span>Roof, walls and trim.</span></li><li><b>Request a quote</b><span>Your design comes straight to our team.</span></li></ol>
<div class="phero__cta"><a class="btn btn--lg" href="${SITE.designToolUrl}" rel="noopener" target="_blank">Open the 3D designer ${ARROW}</a><a class="btn btn--ghost btn--lg" href="/#sg-quote">Just get my price</a></div></div></section>`;
};
/*END_D3*/
// Payment calculator. The APR is an example the visitor can move; the real rate comes from the lender.
const financeCalc = () => `<section class="sec sec--dark2 fin" id="payment"><div class="wrap fin__grid"><div class="${rv.trim()}"><div class="eyebrow">Financing</div><h2>See what it runs a month.</h2>
<p class="lead" style="margin-top:18px">Move the sliders to estimate a monthly payment, then check your real rate with our financing partner. The whole number always comes first.</p>
<ul class="checks"><li><span><b>Whole number first.</b> You get the full price in writing before any monthly figure.</span></li><li><span><b>Your rate comes from the lender.</b> It depends on approved credit, not on this calculator.</span></li><li><span><b>Rent-to-own is available too.</b> <a href="/financing/" class="o" style="font-weight:800">See both options →</a></span></li></ul></div>
<div class="calc${rv}" data-calc>
<div class="calc__row"><label class="calc__lab" for="calc-cost">Building cost <b data-o="cost">$20,000</b></label><input id="calc-cost" type="range" min="5000" max="80000" step="500" value="20000" data-i="cost"></div>
<div class="calc__row"><label class="calc__lab" for="calc-down">Down payment <b data-o="down">10% ($2,000)</b></label><input id="calc-down" type="range" min="0" max="50" step="1" value="10" data-i="down"></div>
<div class="calc__row"><div class="calc__lab">Term <b data-o="term">120 months</b></div><div class="calc__terms" role="group" aria-label="Loan term">${[36, 60, 84, 120, 180].map((m) => `<button type="button" data-term="${m}" aria-pressed="${m === 120}">${m} mo</button>`).join('')}</div></div>
<div class="calc__row"><label class="calc__lab" for="calc-apr">Example APR <b data-o="apr">${vf('12.00%')}</b></label><input id="calc-apr" type="range" min="5" max="25" step="0.25" value="12" data-i="apr"></div>
<div class="calc__out"><small>Estimated monthly payment</small><div class="calc__pay"><sup>$</sup><b data-o="pay">258</b><span>/mo</span></div><p class="calc__sum" data-o="sum">Based on a $20,000 building, $2,000 down, 120 months at 12.00% APR.</p></div>
<a class="btn btn--lg" href="${SITE.hearthUrl || SITE.financingUrl}" rel="noopener" target="_blank">See my rates ${ARROW}</a>
<p class="calc__fine">Estimate only, before taxes. Not an offer of credit. The APR above is an example you can change. Your actual rate, term and payment come from the lender after you apply.</p></div></div></section>`;

// "Ask every builder" — six questions; our answers only (no claims about anyone else)
const quoteCheck = () => `<section class="sec sec--paper" id="quote-check"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">The quote check</div><h2>Ask every builder these six questions.</h2></div><p class="lead">Compare any steel building quote on the same page. Here are our answers.</p></div>
<div class="qc${rv}">${[
  ['Is the slab in the number?', 'Yes — bundle a 4″ slab with an 8″ × 8″ turn-down footing on the same invoice.'],
  ['Is delivery included?', 'Yes. Delivery and install by our own crew.'],
  ['Who installs it?', 'The same crew that built your slab. One crew, one invoice.'],
  ['How long is the price good?', `${SITE.priceLockMonths} months, locked in writing.`],
  ['When do I pay?', vf('10–17% to order; the balance once installed.')],
  ['Are the plans engineered for my site?', vf('Yes — engineered to your ZIP code’s wind and load requirements.')],
].map(([q, a], i) => `<div class="qc__row"><span class="qc__n n">${String(i + 1).padStart(2, '0')}</span><b>${q}</b><p>${a}</p></div>`).join('')}</div>
<p class="note">Want the longer list? <a href="/blog/questions-to-ask-before-buying-a-steel-building/" class="o" style="font-weight:800">10 questions to ask before you buy a steel building →</a></p></div></section>`;

const firstSentence = (s) => { const m = s.match(/^.*?[.?!](?=\s|$)/); const o = (m ? m[0] : s); return o.length > 110 ? o.slice(0, 107).replace(/\s+\S*$/, '') + '…' : o; };
const fmtDate = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const GLOGO = '<svg class="g" viewBox="0 0 48 48" role="img" aria-label="Google"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
const AV = ['#1A73E8', '#D93025', '#188038', '#E37400', '#8430CE', '#00838F'];
const rcard = (r, i) => `<figure class="rcard"><figcaption><i aria-hidden="true" style="background:${AV[i % AV.length]}">${esc(r.name[0])}</i><b>${esc(r.name)}</b>${GLOGO}</figcaption><span class="stars" aria-label="${r.rating} out of 5 stars">${STAR.repeat(r.rating)}<span class="stars__off">${STAR.repeat(5 - r.rating)}</span></span><blockquote>${esc(r.text)}</blockquote></figure>`;
const reviewsSection = () => { const cols = [0, 1, 2].map((c) => REVIEWS.map((r, i) => [r, i]).filter(([, i]) => i % 3 === c).map(([r, i]) => rcard(r, i)).join(''));
  return `<section class="sec rwall-sec" id="reviews"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Reviews</div><h2>What owners say, in their own words.</h2></div><a class="rsum__g" href="${SITE.mapUrl}" rel="noopener" target="_blank" aria-label="See our reviews on Google">${GLOGO}<span><b>Google Reviews</b><span class="rsum__line"><b class="n">${RATING.value}</b><span class="stars">${STAR.repeat(5)}</span><small>${RATING.count} reviews</small></span></span></a></div>
<div class="rwall" data-rwall>${cols.map((c, k) => `<div class="rwall__col rwall__col--${k}"><div class="rwall__run">${c}</div><div class="rwall__run" aria-hidden="true">${c}</div></div>`).join('')}</div>
<p class="note rwall__foot"><button type="button" class="btn btn--ghost rwall__more" data-rwall-more>Show more reviews</button><a href="${SITE.mapUrl}" rel="noopener" target="_blank" class="o" style="font-weight:800">Read all our reviews on Google →</a></p></div></section>`; };

const buildsSection = () => `<section class="sec sec--paper" id="builds"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Real builds</div><h2>Straight from our job sites.</h2></div><p class="lead">Recent jobs from our crews, as posted on our Facebook page. Tap any one to see the full post.</p></div>
<div class="builds">${BUILDS.slice(0, 8).map((b) => `<a class="build${rv}" href="${b.url}" rel="noopener" target="_blank"><img src="${b.img}" alt="${esc(firstSentence(b.caption))}" loading="lazy" decoding="async" width="720" height="720"><span class="build__cap"><b>${esc(firstSentence(b.caption))}</b><small>${fmtDate(b.date)}</small></span></a>`).join('')}</div>
<p class="note"><a href="${SITE.facebook}" rel="noopener" target="_blank" class="o" style="font-weight:800">See every build on Facebook →</a></p></div></section>`;

const postsTeaser = () => `<section class="sec sec--dark2"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Learn before you buy</div><h2>Straight answers on steel buildings.</h2></div><a class="btn btn--ghost" href="/blog/">All articles ${ARROW}</a></div>
<div class="posts">${POSTS.slice(0, 3).map(postCard).join('')}</div></div></section>`;
const POST_ICON = ['steel-garages', 'steel-workshops', 'rv-covers', 'steel-barns', 'steel-carports', 'commercial-steel-buildings'];
const postCard = (p) => `<a class="post${rv}" href="/blog/${p.slug}/"><div class="post__top">${photo(p.photo, { ratio: '16/9' })}</div><div class="post__bd"><h3>${p.title}</h3><p>${p.desc}</p><span class="post__meta">${p.read} min read</span></div></a>`;

const faqSection = (items = FAQ_CORE, paper = true, h = 'Questions we get every day.') => `<section class="sec${paper ? ' sec--paper' : ''}" id="faq"><div class="wrap split"><div class="${rv.trim()}"><div class="eyebrow">Straight answers</div><h2>${h}</h2><p class="lead" style="margin-top:18px">Can’t find yours? Call <a href="${SITE.phoneHref}" class="o" style="font-weight:800">${SITE.phone}</a> — you’ll reach a person.</p></div><div class="${rv.trim()}">${faqBlock(items)}</div></div></section>`;

const heroPhoto = (key) => `style="background-image:url('${PHOTOS[key].src}');background-position:${PHOTOS[key].fp}"`;

function interiorHero({ trail, h1, lead, quiz = false, aside = '', cta = '' }) {
  return `<section class="phero${quiz || aside ? '' : ' phero--solo'}"><div class="wrap phero__grid"><div>${breadcrumbs(trail)}<h1>${h1}</h1><p class="lead">${lead}</p>${cta ? `<div class="phero__cta">${cta}</div>` : ''}</div>${quiz ? quizCard() : aside}</div></section>`;
}

// ================= PAGES =================
export const pages = [];
const add = (p) => pages.push(p);

// ---- Home ----
add({ path: '/', quiz: true, ld: [localBusinessLD(), { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.name, url: abs('/') }, faqLD(FAQ_CORE)],
  title: 'Custom Steel Garages, Shops & Barns | Southern Garage Co.', ogImage: '/covers/og-hero.jpg',
  desc: 'Custom steel garages, shops and barns — slab, steel, delivery and install on one invoice. Price locked in writing for 6 months. Clanton, AL.',
  body: `<section class="hero"><div class="hero__media"><picture><source media="(max-width:900px)" srcset="${PHOTOS.hero.wide} 800w, /covers/hero-1600.webp 1600w" sizes="100vw"><img src="${PHOTOS.hero.src}" srcset="${PHOTOS.hero.small} 700w, ${PHOTOS.hero.src} 1400w" sizes="60vw" alt="${esc(PHOTOS.hero.alt)}" width="1400" height="1400" fetchpriority="high"></picture><video muted loop playsinline preload="none" tabindex="-1" aria-hidden="true" data-hero-video="/covers/hero-sq.mp4"></video><a class="hero__tag" href="#design-3d"><b class="n">30′ × 35′ × 12′</b><span>Charcoal · black wainscot · Galvalume roof</span><i>Build yours in 3D ${ARROW}</i></a></div>
<div class="wrap hero__grid"><div class="hero__copy"><a class="gchip" href="${SITE.mapUrl}" rel="noopener" target="_blank" aria-label="Rated ${RATING.value} on Google from ${RATING.count} reviews">${GLOGO}<b class="n">${RATING.value}</b><span class="stars">${STAR.repeat(5)}</span><small>${RATING.count} Google reviews</small></a>
<h1>Steel garages &amp; shops, <span class="o">built on your land.</span></h1>
<p class="lead">Garages, shops, barns and carports. Slab, steel, delivery and install on one invoice, from one crew, with your price locked in writing for ${SITE.priceLockMonths} months.</p>${quizCard()}</div></div></section>
${strip()}${topSelling()}${threeD()}${reviewsSection()}
<section class="sec sec--dark2" id="buildings"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">What we build</div><h2>Steel built for how you use it.</h2></div><p class="lead">Six building types, each drawn up for your site and delivered by our own crew.</p></div>${typeTiles()}</div></section>
${insideNumber()}${financeCalc()}${buildsSection()}${areasSection()}${postsTeaser()}${faqSection(FAQ_CORE, true)}${ctaBand()}` });

// ---- Buildings hub ----
add({ path: '/steel-buildings/', quiz: true, ld: [crumbLD([['Home', '/'], ['Steel buildings', '/steel-buildings/']])],
  title: 'Custom Steel Buildings & Garages | Southern Garage Co.', desc: 'Browse steel garages, workshops, barns, carports, RV covers and commercial buildings. Every size priced as one whole number and installed by our crew.',
  body: `${interiorHero({ trail: [['Home', '/'], ['Steel buildings', '/steel-buildings/']], h1: 'Steel buildings, built your way.', lead: 'Pick a building type or a size. Every one is priced as one whole number — slab, steel, delivery and install.', quiz: true })}
<section class="sec"><div class="wrap">${typeTiles()}</div></section>
<section class="sec sec--dark2"><div class="wrap"><div class="sh"><div><div class="eyebrow">By size</div><h2>Every size, one whole number.</h2></div></div><div class="stable">${sizeHead()}${SIZES.map(sizeRow).join('')}</div></div></section>${ctaBand()}` });

// ---- Type pages ----
for (const t of TYPES) {
  const related = t.sizes.map((sl) => SIZES.find((s) => s.slug === sl)).filter(Boolean);
  add({ path: `/${t.slug}/`, quiz: true, preset: { building_type: t.quiz }, ld: [crumbLD([['Home', '/'], ['Steel buildings', '/steel-buildings/'], [t.name, `/${t.slug}/`]]), faqLD([...t.faq, ...FAQ_CORE.slice(0, 2)])],
    title: `${t.h1} | Southern Garage Co.`, desc: `${t.h1} from Southern Garage Co.: slab, steel, delivery and install on one invoice. Price locked in writing for 6 months.`, ogImage: t.photo ? PHOTOS[t.photo].src : undefined,
    body: `${interiorHero({ trail: [['Home', '/'], ['Steel buildings', '/steel-buildings/'], [t.name, `/${t.slug}/`]], h1: t.h1, lead: t.lead, quiz: true })}
<section class="sec"><div class="wrap${t.photo ? ' split' : ''}">${t.photo ? `<div class="${rv.trim()}">${photo(t.photo, { ratio: '4/3', eager: false })}</div>` : ''}
<div class="${rv.trim()}"${t.photo ? '' : ' style="max-width:760px"'}><div class="eyebrow">Why steel</div><h2>${t.short === 'Garages' ? 'Built to park, work and last.' : `Built for ${t.short.toLowerCase()}.`}</h2><ul class="checks">${t.why.map((w) => `<li><span>${w}</span></li>`).join('')}</ul></div></div></section>
${related.length ? `<section class="sec sec--dark2"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Popular sizes</div><h2>Common ${t.short.toLowerCase()} sizes.</h2></div><a class="btn btn--ghost" href="/sizes-and-prices/">All sizes ${ARROW}</a></div><div class="stable${rv}">${related.map(sizeRow).join('')}</div></div></section>` : ''}
${insideNumber(true)}${faqSection([...t.faq, ...FAQ_CORE.slice(0, 3)], false, `${t.short}: your questions.`)}${ctaBand()}` });
}

// ---- Size pages ----
// Exact-size studio renders captured from the 3D designer (public/designer/size-<slug>.webp). Only sizes listed here show one.
const SIZE_RENDER = { '30x40': [1000, 500], '30x100': [947, 473] };
const sizeRender = (s) => { const d = SIZE_RENDER[s.slug]; return d ? `<section class="sec sec--dark2"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">In 3D</div><h2>The ${s.w}×${s.l}, rendered.</h2></div><p class="lead">A ${s.w}′ × ${s.l}′ × ${s.h}′ garage in our 3D designer. Doors, windows and colors are yours to move and change.</p></div>
<div class="win${rv}" style="max-width:1000px;margin-inline:auto"><div class="win__bar"><i></i><i></i><i></i><span>3D building designer · ${s.w}′ W × ${s.l}′ L × ${s.h}′ H</span></div><div class="win__view" style="aspect-ratio:${d[0]}/${d[1]}"><img class="stg__img on" src="/designer/size-${s.slug}.webp" alt="3D rendering of a ${s.w} by ${s.l} foot steel garage with a vertical roof" loading="lazy" decoding="async" width="${d[0]}" height="${d[1]}"></div></div>
<div class="stg__foot${rv}"><p class="note">Captured from our own 3D designer with its starting door layout. Your doors go where you put them.</p><div class="phero__cta"><a class="btn" href="${SITE.designToolUrl}" rel="noopener" target="_blank">Design this size in 3D ${ARROW}</a><button type="button" class="btn btn--ghost" data-quote-size="${esc(widthPreset(s))}">Price this building</button></div></div></div></section>` : ''; };
for (const s of SIZES) {
  const idx = SIZES.indexOf(s), rel = [SIZES[idx - 1], SIZES[idx + 1]].filter(Boolean);
  const faq = [
    [`Are there posts inside a ${s.w} by ${s.l} steel building?`, `No. It is a clear-span building: the trusses carry the roof across the full ${s.w}-foot width, so all ${num(s.w * s.l)} square feet of floor are open.`],
    [`What size doors come with a ${s.w}×${s.l} building?`, `${s.doors}${s.okDoors ? '' : ' (confirm for this size)'}. More doors, taller doors and different placements are quoted on the same sheet.`],
    ['Is the slab included?', 'You can bundle a 4″ concrete slab with an 8″ × 8″ turn-down footing into the same invoice, so one crew handles the concrete and the steel.'],
  ];
  add({ path: `/steel-buildings/${s.slug}/`, quiz: true, preset: { size: widthPreset(s) }, ld: [crumbLD([['Home', '/'], ['Steel buildings', '/steel-buildings/'], [`${s.w}×${s.l}`, `/steel-buildings/${s.slug}/`]]), faqLD(faq)],
    title: `${s.w}x${s.l} Steel Garage: Specs & Price | Southern Garage Co.`, ogImage: PHOTOS[s.photo].src,
    desc: `${s.w}′ × ${s.l}′ × ${s.h}′ steel building — ${num(s.w * s.l)} sq ft of clear-span floor. Slab, steel, delivery and install on one invoice. Price locked in writing for 6 months.`,
    body: `${interiorHero({ trail: [['Home', '/'], ['Steel buildings', '/steel-buildings/'], [`${s.w}×${s.l}`, `/steel-buildings/${s.slug}/`]], h1: `${s.w}×${s.l} steel garage &amp; workshop`, lead: s.use, quiz: true })}
<section class="sec"><div class="wrap split"><div class="${rv.trim()}">${photo(s.photo, { ratio: '3/2' })}<p class="note" style="margin-top:12px">A ${s.w}×${s.l} shown in Charcoal with a black wainscot. Image is an illustration; your colors, doors and layout are yours to choose.</p></div><div class="${rv.trim()}"><div class="eyebrow">Spec sheet</div><h2 class="n">${s.w}′ × ${s.l}′ × ${s.h}′</h2>
<dl class="kv" style="margin-top:24px"><div><dt>Floor area</dt><dd class="n">${num(s.w * s.l)} sq ft</dd></div><div><dt>Clear span</dt><dd class="n">${s.w}′ — no interior posts</dd></div><div><dt>Doors in package</dt><dd>${s.okDoors ? s.doors : vf(s.doors)}</dd></div><div><dt>Frame / panels</dt><dd>14-gauge / 29-gauge</dd></div><div><dt>Roof load</dt><dd>${vf('35 PSF standard')}</dd></div>${(() => { const p = priceOf(s.slug); return p ? `<div><dt>Whole number</dt><dd>${p.whole}</dd></div>${p.monthly ? `<div><dt>Monthly</dt><dd>${p.monthly}</dd></div>` : ''}` : ''; })()}</dl>
<div class="phero__cta"><button type="button" class="btn" data-quote-size="${esc(widthPreset(s))}">Price this building ${ARROW}</button></div></div></div></section>
${sizeRender(s)}${reviewsSection()}${insideNumber(false)}
${rel.length ? `<section class="sec sec--dark2"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Compare</div><h2>Next sizes.</h2></div><a class="btn btn--ghost" href="/sizes-and-prices/">All sizes ${ARROW}</a></div><div class="stable${rv}">${rel.map(sizeRow).join('')}</div></div></section>` : ''}
${faqSection(faq, true, `${s.w}×${s.l}: your questions.`)}${ctaBand()}` });
}

// ---- Sizes & prices ----
add({ path: '/sizes-and-prices/', quiz: true, ld: [crumbLD([['Home', '/'], ['Sizes & Prices', '/sizes-and-prices/']])],
  title: 'Steel Building Sizes & Prices | Southern Garage Co.', desc: 'Every steel building size we build — 30×35 to 30×100 and 40×60 — priced as one whole number with slab, steel, doors, delivery and install.',
  body: `${interiorHero({ trail: [['Home', '/'], ['Sizes & Prices', '/sizes-and-prices/']], h1: 'Sizes &amp; prices.', lead: 'One whole number per size — slab, steel, doors, delivery and install — with the monthly beside it.', quiz: true })}
<section class="sec sec--dark2"><div class="wrap"><div class="stable${rv}">${sizeHead()}${SIZES.map(sizeRow).join('')}</div><p class="note">Every building is priced as one whole number — slab, steel, doors, delivery and install — and locked in writing for ${SITE.priceLockMonths} months.</p><p class="note">Need another size, height, roof style or door setup? Every building is custom. <a href="/#sg-quote" class="o" style="font-weight:800">Get the whole number →</a></p></div></section>${threeD()}${insideNumber(true)}${quoteCheck()}${ctaBand()}` });

// ---- How it's built ----
const specs = [['What does “gauge” mean?', FAQ_CORE[0][1]], ['What is a clear-span building?', FAQ_CORE[1][1]], ['What’s a turn-down footing?', FAQ_CORE[2][1]], ['Regular, A-frame or vertical roof?', FAQ_CORE[3][1]],
  ['How much snow or wind can it take?', `Standard is a ${vf('35 PSF')} roof load, built to ${vf('145 mph wind')} ratings per the current site. Tell us your ZIP and we confirm what your site requires — your plans are engineered to it.`]];
add({ path: '/how-its-built/', quiz: true, ld: [crumbLD([['Home', '/'], ['How it’s built', '/how-its-built/']]), faqLD(specs.slice(0, 4))],
  title: 'How Our Steel Buildings Are Built | Southern Garage Co.', desc: 'Slab, footing, frame, trusses, panels and doors — how a Southern Garage steel building goes together, and what is inside the number.',
  body: `${interiorHero({ trail: [['Home', '/'], ['How it’s built', '/how-its-built/']], h1: 'How it’s built.', lead: 'From the footing up: slab, frame, trusses, panels and doors — and exactly what is inside your number.', quiz: true })}${insideNumber(true)}${processSection(false)}${faqSection(specs, false, 'The specs, in plain English.')}${ctaBand()}` });

// ---- Financing ----
add({ path: '/financing/', ld: [crumbLD([['Home', '/'], ['Financing', '/financing/']])], title: 'Steel Building Financing & Rent-to-Own | Southern Garage Co.', desc: 'Finance or rent-to-own your steel building with approved credit. Whole number first, monthly beside it.',
  body: `${interiorHero({ trail: [['Home', '/'], ['Financing', '/financing/']], h1: 'Financing &amp; rent-to-own.', lead: 'The whole number comes first and the monthly sits beside it. Programs below are subject to approved credit.', cta: `<a class="btn" href="/#sg-quote">Get my price ${ARROW}</a>` })}
${financeCalc()}<section class="sec"><div class="wrap split"><div class="panel${rv}"><div class="eyebrow">Financing</div><h3>Finance your building</h3><p>Spread the cost with monthly payments through our financing partner.</p><p>Use the calculator above to estimate a payment. Your rate depends on approved credit.</p><a class="btn" style="margin-top:22px" href="${SITE.financingUrl}" rel="noopener">Check my financing ${ARROW}</a></div>
<div class="panel${rv}"><div class="eyebrow">Rent-to-own</div><h3>Rent-to-own</h3><p>No-credit-needed style options may be available. Terms are set by the program provider.</p>${todo('[Confirm RTO terms before publishing any claim about credit requirements.]', (x) => `<p>${x}</p>`)}<a class="btn btn--ghost" style="margin-top:22px" href="${SITE.rtoUrl}" rel="noopener">See rent-to-own ${ARROW}</a></div></div></section>
<section class="sec sec--dark2"><div class="wrap"><div class="sh"><div><div class="eyebrow">How payment works</div><h2>When you pay.</h2></div></div><dl class="kv"><div><dt>To order</dt><dd>${vf('10–17% deposit')}</dd></div><div><dt>After install</dt><dd>${vf('Final payment once installed')}</dd></div><div><dt>Price lock</dt><dd>${SITE.priceLockMonths} months, in writing</dd></div></dl>${todo('Deposit and payment-timing terms are from the current site’s contact page — confirm before publishing.', (x) => `<p class="note">${x}</p>`)}</div></section>${ctaBand()}` });

// ---- Service areas ----
add({ path: '/service-areas/', quiz: false, ld: [crumbLD([['Home', '/'], ['Service areas', '/service-areas/']])], title: 'Steel Building Service Areas | Southern Garage Co.', desc: `Southern Garage delivers and installs custom steel buildings in ${STATES.length} states, from Texas to the Carolinas. Check your ZIP.`,
  body: `${interiorHero({ trail: [['Home', '/'], ['Service areas', '/service-areas/']], h1: 'Where we install.', lead: `We deliver and install steel buildings in ${STATES.length} states. Type your ZIP to find out for sure.` })}${areasSection()}
<section class="sec sec--dark2"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">State by state</div><h2>What changes where you build.</h2></div><p class="lead">Wind, snow, ground and permit rules are different in every state. Pick yours.</p></div>
${REGIONS.map(([n, slugs]) => `<h3 class="stdir__h${rv}">${n}</h3><div class="stdir">${slugs.map((sl) => { const st = stateBySlug(sl); return `<a class="stcard${rv}" id="${st.slug}" href="/steel-buildings/${st.slug}/"><b class="n">${st.ab}</b><h4>${st.name}</h4><p>${STATE_INFO[st.slug].blurb}</p><i>${st.name} steel buildings ${ARROW}</i></a>`; }).join('')}</div>`).join('')}</div></section>${ctaBand()}` });

// ---- City pages: only where a real job is on record (the page is that job, in the crew's own words) ----
const CITIES = [
  { slug: 'athens', name: 'Athens', st: 'georgia', ab: 'GA', h1: 'Steel buildings in Athens, Georgia.', lead: 'We poured the slab and put up the building on a job in Athens, with one crew and one invoice. Here it is, straight from the job site.' },
  { slug: 'huntsville', name: 'Huntsville', st: 'alabama', ab: 'AL', h1: 'Steel buildings near Huntsville, Alabama.', lead: 'We finished a 30×50×12 with a full-length lean-to, concrete and insulation just outside Huntsville. Here it is, straight from the job site.' },
];
const cityPath = (c) => `/steel-buildings/${c.st}/${c.slug}/`;
const condRows = (conds) => `<div class="conds">${conds.map(([tag, h, p], i) => `<article class="cond${rv}"><span class="cond__n n">${String(i + 1).padStart(2, '0')}</span><span class="cond__tag">${tag}</span><div class="cond__bd"><h3>${h}</h3><p>${p}</p></div></article>`).join('')}</div>`;
const LOCAL_SIZES = ['30x40', '30x50', '30x60', '40x60'].map((sl) => SIZES.find((x) => x.slug === sl));
const localSizes = (place) => `<section class="sec sec--dark2"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Sizes</div><h2>Sizes we build in ${place}.</h2></div><p class="lead">Shown in Charcoal with a black wainscot. Every one is built to your doors, colors and layout.</p></div><div class="cards">${LOCAL_SIZES.map(sizeCard).join('')}</div><a class="lnk" style="margin-top:28px" href="/sizes-and-prices/">See all ${SIZES.length} sizes ${ARROW}</a></div></section>`;
const permitBlock = (place, code) => `<section class="sec sec--paper"><div class="wrap split"><div class="${rv.trim()}"><div class="eyebrow">Permits</div><h2>Permits in ${place}.</h2><p class="lead" style="margin-top:18px">${code}</p></div><div class="${rv.trim()}"><ul class="checks" style="margin-top:0"><li><span><b>Engineered plans come with it.</b> Drawn for your site, ready to hand to your permit office.</span></li><li><span><b>Ask before you order.</b> Setbacks, size limits and inspections are set locally, and a five-minute call settles them.</span></li><li><span><b>Call 811 before anyone digs.</b> Utility lines get marked for free before slab work starts.</span></li></ul><a class="btn btn--ghost" style="margin-top:26px" href="/blog/steel-building-permits/">What to ask your county ${ARROW}</a></div></div></section>`;
const serviceLD = (name, type, path) => ({ '@context': 'https://schema.org', '@type': 'Service', serviceType: 'Steel building sales, concrete slab and installation', name: `Steel buildings in ${name}`, url: abs(path), provider: { '@id': abs('/#business') }, areaServed: { '@type': type, name } });

for (const c of CITIES) {
  const st = STATES.find((s) => s.slug === c.st), info = STATE_INFO[st.slug], ci = CITY_INFO[c.slug], prep = c.slug === 'huntsville' ? 'near' : 'in';
  const trail = [['Home', '/'], ['Service areas', '/service-areas/'], [st.name, `/steel-buildings/${st.slug}/`], [c.name, cityPath(c)]];
  const faq = [[`Do I need a permit for a steel building in ${c.name}?`, `${c.name} is in ${ci.county}. ${info.code}`], [`Do you pour the concrete slab in ${c.name}, too?`, 'Yes. The same crew pours the slab and puts up the building, and it comes on one invoice.'], ...info.faq.slice(1), ...FAQ_CORE.slice(0, 2)];
  add({ path: cityPath(c), quiz: true, ld: [crumbLD(trail), faqLD(faq), serviceLD(`${c.name}, ${st.name}`, 'City', cityPath(c))], ogImage: abs(JOBS[c.slug][0].img),
    title: `Steel Buildings in ${c.name}, ${c.ab} | Southern Garage Co.`, desc: `Custom steel garages and shops in ${c.name}, ${st.name}. See a real job we built there: slab, steel and install by one crew, on one invoice.`,
    body: `${interiorHero({ trail, h1: c.h1, lead: c.lead, quiz: true })}
<section class="sec"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">From the job site</div><h2>A job we built ${prep} ${c.name}.</h2></div><p class="lead">Photos and notes exactly as our crew posted them.</p></div>
<div class="joblog">${JOBS[c.slug].map((j) => `<article class="job${rv}"><a href="${j.url}" rel="noopener" target="_blank"><img src="${j.img}" alt="Southern Garage job ${prep} ${c.name}, ${st.name}" loading="lazy" decoding="async" width="720" height="720"></a><div class="job__bd"><small>Posted ${fmtDate(j.date)}</small>${j.text.split(/\n+/).map((x) => `<p>${esc(x)}</p>`).join('')}</div></article>`).join('')}</div></div></section>
<section class="sec sec--dark2"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">${ci.county}, ${st.name}</div><h2>Building around ${c.name}.</h2></div><p class="lead">${ci.note}</p></div>${condRows(ci.conds)}
<div class="near${rv}"><b>Also close by</b><div class="chips">${ci.near.map((n) => `<span class="chip">${n}</span>`).join('')}</div><a class="near__zip" href="/service-areas/#areas">Check your ZIP ${ARROW}</a></div></div></section>
${localSizes(c.name).replace('sec sec--dark2', 'sec')}${permitBlock(c.name, info.code)}${reviewsSection()}${faqSection(faq, false, `${c.name}: your questions.`)}${ctaBand()}` });
}

// ---- State pages: real state-specific content from states.mjs ----
for (const st of STATES) {
  const info = STATE_INFO[st.slug], path = `/steel-buildings/${st.slug}/`, jobs = CITIES.filter((c) => c.st === st.slug);
  const trail = [['Home', '/'], ['Service areas', '/service-areas/'], [st.name, path]];
  const faq = [...info.faq, [`Do I need a permit for a steel building in ${st.name}?`, info.code], ...FAQ_CORE.slice(0, 2)];
  add({ path, quiz: true, noindex: !STATES_INDEXABLE, ld: [crumbLD(trail), faqLD(faq), serviceLD(st.name, 'State', path)],
    title: `Steel Buildings in ${st.name} | Southern Garage Co.`, desc: `Steel garages, shops and barns delivered and installed in ${st.name}. ${info.blurb} Slab, steel and install on one invoice.`,
    body: `${interiorHero({ trail, h1: `Steel buildings in ${st.name}.`, lead: info.lead, quiz: true })}
<section class="sec"><div class="wrap"><div class="sh sh--pair${rv}"><div><div class="eyebrow">Built for ${st.name}</div><h2>What ${st.name} asks of a steel building.</h2></div><p class="lead">${info.intro}</p></div>${condRows(info.conds)}</div></section>
${localSizes(st.name)}
<section class="sec"><div class="wrap split"><div class="${rv.trim()}"><div class="eyebrow">Where we install</div><h2>Across ${st.name}.</h2><p class="lead" style="margin-top:18px">We deliver and install in ${st.name}. Type your ZIP and we will tell you yes or no before you fill out anything.</p><a class="btn" style="margin-top:26px" href="/service-areas/#areas">Check your ZIP ${ARROW}</a></div>
<div class="${rv.trim()}">${jobs.length ? `<div class="joblinks">${jobs.map((c) => `<a class="joblink" href="${cityPath(c)}"><img src="${JOBS[c.slug][0].img}" alt="Southern Garage job ${c.slug === 'huntsville' ? 'near' : 'in'} ${c.name}, ${st.name}" loading="lazy" decoding="async" width="160" height="160"><span><small>Real job, ${fmtDate(JOBS[c.slug][0].date)}</small><b>${c.name}, ${st.ab}</b><i>See the photos ${ARROW}</i></span></a>`).join('')}</div>` : ''}<div class="chips">${info.metros.map((m) => `<span class="chip">${m}</span>`).join('')}<span class="chip chip--more">and the towns between</span></div></div></div></section>
${permitBlock(st.name, info.code)}${reviewsSection()}${typeTiles().replace('<div class="tiles">', `<section class="sec sec--dark2"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">What we build</div><h2>Every kind of steel building, in ${st.name}.</h2></div></div><div class="tiles">`) + '</div></section>'}${faqSection(faq, true, `${st.name}: your questions.`)}${ctaBand()}` });
}

// ---- About ----
add({ path: '/about/', ld: [crumbLD([['Home', '/'], ['About', '/about/']]), localBusinessLD()], title: 'About Southern Garage Co. | American Steel Builders', desc: 'Southern Garage Co. builds custom steel garages, shops and barns from Clanton, Alabama — one crew, one invoice, one number in writing.',
  body: `${interiorHero({ trail: [['Home', '/'], ['About', '/about/']], h1: 'We build steel buildings. And we put the number in writing.', lead: 'Southern Garage Co. is a steel building company in Clanton, Alabama. We design, deliver and install custom steel garages, shops, barns and carports for homeowners, landowners and businesses.', cta: `<a class="btn" href="/#sg-quote">Get my price ${ARROW}</a><a class="btn btn--ghost" href="${SITE.phoneHref}">Call ${SITE.phone}</a>` })}
<section class="sec"><div class="wrap split"><div class="${rv.trim()}"><div class="eyebrow">How we work</div><h2>No call centers. No surprises.</h2></div><ul class="checks${rv}"><li><span><b>You talk to a person.</b> When you reach out, you reach someone who knows steel buildings and your area.</span></li><li><span><b>One crew, one invoice.</b> Design, engineering, delivery and install — we handle it, so you don’t coordinate contractors.</span></li><li><span><b>Engineered for your site.</b> ${vf('Plans designed to your ZIP code’s wind and load requirements.')}</span></li><li><span><b>The number doesn’t move.</b> Your price is locked in writing for ${SITE.priceLockMonths} months.</span></li></ul></div></section>
${SITE.preview ? `<section class="sec sec--dark2"><div class="wrap split"><div class="${rv.trim()}"><div class="eyebrow">Our team</div><h2>The people you’ll talk to.</h2></div><div class="slot${rv}"><h3>Real team photos and names go here</h3><p>${todo('Only real staff photos and accurate titles will appear here. The current About page shows team members whose details conflict across the site (for example the name and the bio under one photo) — we’ll rebuild this section from your confirmed roster.')}</p></div></div></section>` : ''}
<section class="sec"><div class="wrap split"><div class="${rv.trim()}"><div class="eyebrow">Our promise</div><h2>If it’s on this site, it’s true.</h2></div><div class="${rv.trim()}"><p class="lead">Every photo on this site is an unedited Southern Garage build or it says “concept only.” Every price carries an effective date. Every review is a real one. If we can’t prove it in writing, it doesn’t ship.</p></div></div></section>${ctaBand()}` });

// ---- Contact ----
add({ path: '/contact/', quiz: true, popup: false, ld: [crumbLD([['Home', '/'], ['Contact', '/contact/']]), localBusinessLD()], title: 'Contact Southern Garage Co. | Get Your Price', desc: `Call ${SITE.phone}, text us, or get your whole number online. ${SITE.street}, ${SITE.city}, ${SITE.region}.`,
  body: `${interiorHero({ trail: [['Home', '/'], ['Contact', '/contact/']], h1: 'Talk to a builder.', lead: 'Get your whole number online in about 30 seconds, or call or text. You’ll reach a person.', quiz: true })}
<section class="sec"><div class="wrap split"><div class="${rv.trim()}"><div class="eyebrow">Reach us</div><dl class="kv"><div><dt>Phone</dt><dd><a href="${SITE.phoneHref}">${SITE.phone}</a></dd></div><div><dt>Text</dt><dd><a href="${SITE.smsHref}">${SITE.phone}</a></dd></div><div><dt>Address</dt><dd><a href="${SITE.mapUrl}" rel="noopener">${SITE.street}, ${SITE.city}, ${SITE.region}</a></dd></div><div><dt>Hours</dt><dd>${vf(SITE.hours)}</dd></div></dl></div>
<div class="${rv.trim()}"><div class="panel"><h3>What happens next</h3><p>A specialist reaches out ${vf('within 1 business day')} with your custom price, locked in writing for ${SITE.priceLockMonths} months. No harm if it just sits in a drawer.</p></div></div></div></section>` });

// ---- Dealer program ----
add({ path: '/dealer-program/', quiz: false, ld: [crumbLD([['Home', '/'], ['Dealer program', '/dealer-program/']])], title: 'Steel Building Dealer Program | Southern Garage Co.', desc: 'Sell custom steel buildings with no inventory and no franchise fee. We engineer, deliver and install. Apply to become a Southern Garage dealer.',
  body: `${interiorHero({ trail: [['Home', '/'], ['Dealer program', '/dealer-program/']], h1: 'Become a Southern Garage dealer.', lead: 'Sell a full catalog of custom steel buildings with zero inventory. You sell. We engineer, deliver and install.', cta: `<a class="btn" href="/contact/">Apply — takes 2 minutes ${ARROW}</a>` })}
<section class="sec"><div class="wrap split"><div class="${rv.trim()}"><div class="eyebrow">Why it works</div><h2>A second revenue line, without the stock.</h2></div><ul class="checks${rv}"><li><span><b>Zero inventory.</b> Every building is fabricated to order. Nothing sits on your books.</span></li><li><span><b>We handle the hard part.</b> Engineered drawings, delivery and professional install crews are on us.</span></li><li><span><b>Financing and rent-to-own</b> to close buyers who can’t write a check today.</span></li><li><span><b>A direct line to our team.</b> Dealers don’t wait in a customer-service queue.</span></li></ul></div></section>
<section class="sec sec--dark2"><div class="wrap"><div class="sh"><div><div class="eyebrow">The process</div><h2>From application to your first sale.</h2></div></div><div class="steps">${[['Apply', 'Four quick questions, about two minutes. No documents, no commitment.'], ['Review call', 'If the area and fit look right, we schedule a call within two business days.'], ['Onboard & train', 'Pricing, quoting, the product line, and how orders flow from sale to install.'], ['Sell with backup', 'Your first deals aren’t alone — we work them with you.']].map(([h, p]) => `<div class="step"><h3>${h}</h3><p>${p}</p></div>`).join('')}</div>${todo('No franchise fee and no inventory purchase, per the current dealer page — confirm terms in writing.', (x) => `<p class="note">${x}</p>`)}</div></section>${ctaBand('Ready to talk dealer terms?', 'Tell us where you’d sell and we’ll take it from there.')}` });

// ---- Blog ----
add({ path: '/blog/', ld: [crumbLD([['Home', '/'], ['Blog', '/blog/']])], title: 'Steel Building Guides & Advice | Southern Garage Co.', desc: 'Plain-English guides on steel garage costs, gauge, slabs, permits and sizing — from the crew that builds them.',
  body: `${interiorHero({ trail: [['Home', '/'], ['Blog', '/blog/']], h1: 'Straight answers on steel buildings.', lead: 'No jargon, no fluff. What things cost, what the specs mean, and what to ask before you order.' })}<section class="sec"><div class="wrap"><div class="posts">${POSTS.map(postCard).join('')}</div></div></section>${ctaBand()}` });
for (const p of POSTS) {
  add({ path: `/blog/${p.slug}/`, quiz: true, ld: [crumbLD([['Home', '/'], ['Blog', '/blog/'], [p.title, `/blog/${p.slug}/`]]), { '@context': 'https://schema.org', '@type': 'Article', headline: p.title, description: p.desc, datePublished: p.date, dateModified: p.date, author: { '@type': 'Organization', name: SITE.name }, publisher: { '@type': 'Organization', name: SITE.name, logo: { '@type': 'ImageObject', url: abs('/') } }, mainEntityOfPage: abs(`/blog/${p.slug}/`) }],
    title: p.seo, desc: p.desc,
    body: `<section class="phero phero--solo"><div class="wrap phero__grid"><div>${breadcrumbs([['Home', '/'], ['Blog', '/blog/'], [p.title, `/blog/${p.slug}/`]])}<h1 style="font-size:clamp(32px,4vw,50px)">${p.title}</h1><div class="article-meta"><span>${p.read} min read</span><span>Updated ${p.date}</span></div></div></div></section>
<section class="sec"><div class="wrap split" style="grid-template-columns:minmax(0,720px) minmax(0,1fr)"><article class="prose">${photo(p.photo, { ratio: '16/9', cls: 'prose__cover' })}${p.body}</article><aside class="aside">${quizCard()}</aside></div></section>${postsTeaser()}` });
}

// ---- Legal / utility ----
const legal = (title, h1, body) => ({ path: `/${title}/`, popup: false, ld: [], title: `${h1} | Southern Garage Co.`, desc: `${h1} for southerngarage.com, the website of Southern Garage Co. in Clanton, Alabama.`, body: `${interiorHero({ trail: [['Home', '/'], [h1, `/${title}/`]], h1, lead: vf('Draft for legal review before launch.') })}<section class="sec"><div class="wrap"><div class="prose">${body}</div></div></section>` });
add(legal('privacy', 'Privacy policy', `<p>This policy explains what ${SITE.name} collects through southerngarage.com and how it is used.</p><h2>What we collect</h2><p>Information you enter in our forms — name, phone number, email address, ZIP code, and what you are looking to build — plus basic analytics such as pages visited and the ad or link that brought you here.</p><h2>How we use it</h2><p>To prepare and send your quote, to contact you by phone, text or email about it, and to improve the site and our advertising. Consent to be contacted is not a condition of purchase. Reply STOP to any text to opt out.</p><h2>Who we share it with</h2><p>Service providers that help us run our business (such as our customer-management and messaging tools and financing partners you choose to apply with). We do not sell your personal information.</p><h2>Your choices</h2><p>To see, correct or delete your information, call ${SITE.phone}.</p>`));
add(legal('terms', 'Terms of use', `<p>By using southerngarage.com you agree to these terms.</p><h2>Prices and quotes</h2><p>Prices shown are effective on the date listed and are not an offer until confirmed in a written quote. Financing is subject to approved credit.</p><h2>Photos and content</h2><p>Photos labeled as real builds show work we performed. Images labeled “concept only” are illustrations.</p><h2>Limitation</h2><p>This site is provided as is. Nothing here is a substitute for a written quote and engineered plans for your site.</p>`));
add({ path: '/thank-you/', noindex: true, quiz: false, popup: false, ld: [], title: 'Thank you | Southern Garage Co.', desc: 'Your request was received. A Southern Garage building specialist will reach out shortly with your price.', body: `<section class="sec"><div class="wrap"><div class="eyebrow">Received</div><h1>You’re all set.</h1><p class="lead" style="margin:18px 0 28px">A building specialist will reach out shortly with your custom price — locked in writing for ${SITE.priceLockMonths} months.</p><a class="btn" href="${SITE.phoneHref}">Need it faster? Call ${SITE.phone}</a></div></section>` });
export const notFound = { path: '/404.html', popup: false, noindex: true, ld: [], title: 'Page not found | Southern Garage Co.', desc: 'That page moved or never existed. Try the sizes and prices page, or call Southern Garage Co. and we will point you right.', body: `<section class="sec"><div class="wrap"><div class="eyebrow">404</div><h1>That page moved.</h1><p class="lead" style="margin:18px 0 28px">Try the sizes page, or call and we’ll point you right.</p><div class="phero__cta"><a class="btn" href="/sizes-and-prices/">Sizes &amp; prices</a><a class="btn btn--ghost" href="/">Home</a></div></div></section>` };
