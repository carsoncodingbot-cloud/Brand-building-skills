import { readFileSync } from 'node:fs';
import { SITE, PHOTOS, TYPES, SIZES, STATES, REGIONS, STATES_INDEXABLE, STEPS, FAQ_CORE, POSTS, DESIGNER, BUNDLES, BUNDLE_STACK, PRICES, PRICE_INFO, LAYOUTS, LAYOUT_GROUPS, LAYOUT_PRICE, layDate, layBaseDate, layIns, layLead, insQuote, layQuoteSize, CARPORTS, BARN_LAYOUT, stdViews } from './data.mjs';
import { REVIEWS, RATING, BUILDS, JOBS } from './proof.mjs';
import { dealerPage } from './dealer.mjs';
import { guideData } from './guides.mjs';
import { welcomePages } from './welcome.mjs';
import { homeVariations } from './homevar.mjs';
import { STATE_INFO, CITY_INFO } from './states.mjs';
import { LI } from './lineicons.mjs';
const XG = '<abbr class="x">×</abbr>';   // for strings that script writes into the page; static HTML is wrapped by sharpX
import { esc, vf, todo, abs, num, ARROW, moreList, photo, planSVG, page, breadcrumbs, crumbLD, faqLD, faqBlock, quizCard, GLOGO, STAR, ctaBand, priceOf, anyPrices, usd, PRICE_DATE, localBusinessLD } from './lib.mjs';

import { padRatio, PLACES, placesIn, HQ, list, coverageMap, heroSpots, localBar, slabSection, phoneSequence, shot, padSrc } from './local.mjs';
const DELIVERY = `Typical delivery is ${SITE.deliveryWeeks} weeks.`;

const widthPreset = (s) => `${s.w}x${s.l}x${s.h}`;
const typeBySlug = (slug) => TYPES.find((t) => t.slug === slug);
const rv = ' rv';

// ---------- Shared sections ----------
const ICON = {
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>',
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10M7 13h10M7 17h6"/></svg>',
  crew: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17V9l9-5 9 5v8"/><path d="M3 17h18M8 17v-4h8v4"/></svg>',
  coin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 9.5c0-1 1-1.7 2.5-1.7s2.5.7 2.5 1.7-1 1.5-2.5 1.8-2.5.8-2.5 1.8 1 1.7 2.5 1.7 2.5-.7 2.5-1.7"/></svg>',
};
// The hero loop must be made from the current hero still. Leave this off unless public/covers/hero-sq.mp4 matches hero-sq-1400.webp frame for frame.
const HERO_VIDEO = false;
const strip = () => `<div class="strip"><div class="wrap strip__grid">
<a class="strip__it" href="${SITE.mapUrl}" rel="noopener" target="_blank"><b class="n"><span data-count="${RATING.value}">${RATING.value}</span>${GLOGO}</b><span>Google rating, ${RATING.count} reviews</span></a>
<div class="strip__it"><b class="n"><span data-count="${STATES.length}">${STATES.length}</span> states</b><span>Delivered and installed</span></div>
<div class="strip__it"><b class="n"><span data-count="${SITE.priceLockMonths}">${SITE.priceLockMonths}</span> months</b><span>Price locked, in writing</span></div>
<div class="strip__it"><b class="n"><span data-count="1">1</span> invoice</b><span>Slab, steel, delivery, install</span></div></div></div>`;

function pickerSection(defaultSlug = '30x50') {
  const chips = SIZES.map((s) => `<button class="chip" type="button" data-size="${s.slug}" aria-pressed="${s.slug === defaultSlug}">${s.w}×${s.l}</button>`).join('');
  const plans = SIZES.map((s) => `<div class="plan-wrap" data-plan="${s.slug}" ${s.slug === defaultSlug ? '' : 'hidden'}>${planSVG(s)}</div>`).join('');
  const data = JSON.stringify(Object.fromEntries(SIZES.map((s) => [s.slug, { size: `${s.w}′${XG}${s.l}′<small>${XG}${s.h}′</small>`, sqft: `${num(s.w * s.l)} sq ft`, span: `${s.w}′, no posts`, doors: s.doors, preset: widthPreset(s), href: `/steel-buildings/${s.slug}/` }])));
  const d = SIZES.find((s) => s.slug === defaultSlug);
  return `<section class="sec" id="sizes"><div class="wrap">
<div class="sh${rv}"><div><div class="eyebrow">Sizes &amp; prices</div><h2>See it to scale.<br>Then see the number.</h2></div><p class="lead">Pick a footprint. We draw it to scale on a 10-foot grid and send the whole price in writing.</p></div>
<div class="picker${rv}" id="picker" data-sizes='${esc(data)}'>
<div class="picker__stage"><div class="chips" role="group" aria-label="Choose a size">${chips}</div><div class="plans">${plans}</div><p class="picker__cap">Plan view, drawn to scale. Each grid square is 10′ × 10′.</p></div>
<div class="readout"><div class="readout__size n" data-r="size">${d.w}′×${d.l}′<small>×${d.h}′</small></div>
<dl><div><dt>Floor area</dt><dd class="n" data-r="sqft">${num(d.w * d.l)} sq ft</dd></div><div><dt>Clear span</dt><dd class="n" data-r="span">${d.w}′, no posts</dd></div><div><dt>Doors in package</dt><dd data-r="doors">${d.doors}</dd></div><div><dt>Frame / panels</dt><dd>14-gauge / 29-gauge</dd></div>${s.siding ? `<div><dt>Siding</dt><dd>${s.siding} panels</dd></div>` : ''}</dl>
<a class="btn" data-r="cta" href="/#sg-quote">Price this building ${ARROW}</a><p class="readout__fine">Sent in writing. Locked for ${SITE.priceLockMonths} months.</p></div></div></div></section>`;
}

// Top-selling buildings: a stacked grid (no side-scrolling). Phones show the first four and a "show all" button.
// ---------- Bundles ----------
// Sticker icons: solid, chunky, two-tone. Drawn for this site.
// Line icons for the six things on a bundle invoice (owner, Dec 19 2026: picked "C, new line icons" for the One invoice card).
// One hand-drawn set on a 24 px grid: ink outline, one orange part each (class "o"). The building has a real low gable roof.
const BI_S = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
const BI = {
  slab: `<svg ${BI_S}><path class="o" d="M2.8 10.4L12 6l9.2 4.4-9.2 4.4z"/><path d="M2.8 10.4L12 6l9.2 4.4-9.2 4.4z"/><path d="M2.8 10.4v4.4l9.2 4.4 9.2-4.4v-4.4M12 14.8v4.4"/></svg>`,
  steel: `<svg ${BI_S}><path class="o" d="M8.4 12.8h7.2v7.6H8.4z"/><path d="M1.8 10.3L12 6.2l10.2 4.1"/><path d="M3.8 9.7v10.7h16.4V9.7"/><path d="M8.4 20.4v-7.6h7.2v7.6M8.4 16.2h7.2"/></svg>`,
  doors: `<svg ${BI_S}><path class="o" d="M16 8h5.6v12.4H16z"/><path d="M2.4 20.4V6h10.2v14.4"/><path d="M2.4 10.8h10.2M2.4 15.6h10.2"/><path d="M16 20.4V8h5.6v12.4"/><path d="M18 14.4v.1"/><path d="M1.2 20.4h21.6"/></svg>`,
  truck: `<svg ${BI_S}><path class="o" d="M2.2 6.8h11.6v9H2.2z"/><path d="M2.2 6.8h11.6v9H2.2z"/><path d="M13.8 10h4l3.9 3.6v2.2h-7.9"/><circle cx="7" cy="17.2" r="2.1" fill="#fff"/><circle cx="17.6" cy="17.2" r="2.1" fill="#fff"/></svg>`,
  cube: `<svg ${BI_S}><path class="o" d="M12 3.2l7.6 4.3v9L12 20.8l-7.6-4.3v-9z"/><path d="M12 3.2l7.6 4.3v9L12 20.8l-7.6-4.3v-9z"/><path d="M4.6 7.6L12 12l7.4-4.4M12 12v8.6"/></svg>`,
  lock: `<svg ${BI_S}><rect class="o" x="4.5" y="10.5" width="15" height="10" rx="2.2"/><rect x="4.5" y="10.5" width="15" height="10" rx="2.2"/><path d="M8 10.5V8a4 4 0 018 0v2.5M12 14.4v2.2"/></svg>`,
};
// Optical centring (Dec 20): same nudge as lineicons.mjs. The drawings are unchanged.
for (const [k, dy] of Object.entries({ slab: -0.6, steel: -1.3, doors: -1.2, truck: -1.05 })) BI[k] = BI[k].replace(/^(<svg [^>]*>)([\s\S]*)<\/svg>$/, `$1<g transform="translate(0 ${dy})">$2</g></svg>`);

// Keeps a hyphenated pair on one line in the short tile labels ("walk-in doors").
// Keeps "6 months", "6 to 10 weeks" and "8″ × 8″" on one line in the short step and row copy.
const nbs = (h) => h.replace(/(\d) months/g, '$1\u00A0months').replace(/(\d+) to (\d+) weeks/g, '$1\u00A0to\u00A0$2\u00A0weeks').replace(/\d+″ × \d+″|\d+-gauge|cut-and-fill|turn-down|[Ee]ngineer-stamped|Dallas–Fort Worth|well-drained|well-built|tornado-season|Tri-Cities/g, (m) => `<span class="nw">${m}</span>`);
const noSplit = (h) => h.replace('walk-in doors', '<span style="white-space:nowrap">walk-in doors</span>');
const bName = (b) => `${b.w}×${b.l}×${b.h}`;
const bundleCard = (b) => `<article class="bcard${rv}"><a class="bcard__ph" href="/bundles/${b.slug}/" aria-label="The ${b.w} by ${b.l} bundle">${photo(b.photo, { sizes: '(max-width:700px) 100vw, (max-width:1100px) 50vw, 600px' })}<span class="bcard__tag">${b.kicker}</span></a>
<div class="bcard__bd"><h3 class="n">${b.w}×${b.l}×${b.h}</h3><p class="bcard__k"><span>Concrete bundle</span></p><p class="bcard__p">${b.pitch}</p>${PRICES[b.slug] ? `<p class="bcard__pr"><b class="n">${usd(PRICES[b.slug].slab)}</b><span>Typical bundle price, plus tax</span></p>` : ''}
<ul class="bcard__in"><li>Concrete slab</li><li>${b.doors[0]}</li><li>Delivery + install</li></ul>
<a class="btn bcard__btn" href="/bundles/${b.slug}/">Get this bundle price ${ARROW}</a></div></article>`;
const bundlesSection = (h = 'Pick a bundle. Get one number.', lead = 'Slab, steel, doors, delivery and install, already put together. Pick the size and we send one price in writing.', eyebrow = 'Bundle packages') => `<section class="sec sec--dark2 bnd" id="bundles"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">${eyebrow}</div><h2>${h}</h2></div><p class="lead">${lead}</p></div>
<div class="bcards">${BUNDLES.map(bundleCard).join('')}</div>${bundleFoot()}
<p class="bnd__alt${rv}">Need a different size? <a class="lnk" href="/sizes-and-prices/">See every size ${ARROW}</a></p></div></section>`;
// "Six things. One invoice." (owner, Dec 19 2026: "Option b is my winner", then "we have to change every other section that
// has that ... I hate the old design"): on EVERY page that carries the section, the six things are a numbered path in the order
// they happen (design, price, slab, building, doors, crew), in two parts, with no icons and no black tiles, beside a picture.
// The six titles and sentences are BUNDLE_STACK's, word for word; a bundle page names that bundle's own doors.
const PATH_ORDER = ['cube', 'lock', 'slab', 'steel', 'doors', 'truck'];
const pthNw = (t) => t.replace(/(\d+-(?:gauge|month)|\d+″ × \d+″)/g, '<span class="pth__nw">$1</span>');
const pathList = (b = null) => { const its = PATH_ORDER.map((k) => BUNDLE_STACK.find(([x]) => x === k));
  if (BUNDLE_STACK.length !== 6 || its.some((x) => !x)) throw new Error('pathList: BUNDLE_STACK changed');
  const li = ([k, t, d], i) => `<li><span class="pth__n n">${i + 1}</span><div><b>${pthNw(t)}</b><p>${pthNw(k === 'doors' && b ? `${list(b.doors.map((x, j) => (j ? x[0].toLowerCase() + x.slice(1) : x)))}, placed where you want them.` : d)}</p></div></li>`;
  return `<div class="pth__b${rv}"><p class="pth__lb">Before you order</p><ol>${its.slice(0, 2).map(li).join('')}</ol><p class="pth__lb">The build</p><ol start="3">${its.slice(2).map((x, i) => li(x, i + 2)).join('')}</ol></div>`; };
const PTH_SIZES = '(max-width:900px) calc(100vw - 36px), 700px';
const PTH_NOTE = 'The picture is an illustration made from our 3D drawings, not a photo of a customer’s job.';
const pathSection = ({ eyebrow = 'What you get', lead, cta = '', media = '', note = PTH_NOTE, b = null, cls = 'stk' }) => { const pic = media || `<div class="pth__ph${rv}">${photo('s30x40drive', { sizes: PTH_SIZES })}</div>`;
  if (!media && !pic.includes('<img')) throw new Error('pathSection: picture missing');
  return `<section class="sec ${cls ? cls + ' ' : ''}pth"><div class="wrap"><div class="pth__hd${rv}"><div class="eyebrow">${eyebrow}</div><h2>Six things.<br>One invoice.</h2><p class="lead" style="margin-top:18px">${lead}</p>${cta ? `<div class="phero__cta">${cta}</div>` : ''}</div><div class="pth__g${media.includes('pth__md') ? ' pth__g--md' : ''}">${pic}${pathList(b)}</div>
${note ? `<p class="note pth__note">${note}</p>` : ''}</div></section>`; };
const stackSection = () => pathSection({ lead: 'Most quotes stop at the steel and leave you to find a concrete crew. Every number we write covers all six.', cta: `<a class="btn" href="/#sg-quote">Get my number ${ARROW}</a><a class="btn btn--ghost" href="/bundles/">See the bundles</a>` });
// A bundle page shows its own building from a second corner beside the path (the page's hero already shows the cover).
const bundlePthPic = (b) => { const sz = SIZES.find((x) => x.photo === b.photo), vs = sz && stdViews(sz), v = vs && vs[1];
  return `<div class="pth__ph${rv}">${v ? `<figure class="ph" style="--ar:1280/850;--fp:50% 50%"><img src="${v.src}" srcset="${v.small} 640w, ${v.src} 1280w, ${v.big} 1920w" sizes="${PTH_SIZES}" width="1280" height="850" alt="${esc(v.alt)}" loading="lazy" decoding="async"></figure>` : photo(b.photo, { sizes: PTH_SIZES })}</div>`; };

// One size card for the whole site. Photo whole (never cropped), size as the headline on one line,
// and a row of bars that shows where this size sits in the lineup by floor area.
const BY_AREA = [...SIZES].sort((a, b) => a.w * a.l - b.w * b.l);
const SIZE_RANK = Object.fromEntries(BY_AREA.map((s, i) => [s.slug, i + 1]));
// ---- Prices. One source (PRICES in data.mjs), two names everywhere: "Building only" and "Building + slab". Always "plus tax".
const PRICE_LINE = PRICE_INFO.line;
const sName = (s) => `${s.w}×${s.l}×${s.h}`;
const gdoors = (s) => `two ${s.gd} garage doors`;
const priceSay = (s) => { const p = priceOf(s.slug); return `A ${sName(s)} steel building with ${gdoors(s)} and one walk-in door is typically ${p.only} plus tax, delivered and installed. With the concrete slab it is typically ${p.slab} plus tax.`; };
const PRICE_EXTRAS = PRICE_INFO.extras;
const STATE_OPEN = { tennessee: '30x40', alabama: '24x30' };
// The slab page's opening price: the building with its concrete slab, same wording, same price book.
const slabOpen = (slug) => { const s = SIZES.find((x) => x.slug === slug), p = priceOf(slug); return `A ${sName(s)} with the concrete slab is typically ${p.slab} plus tax, delivered and installed.`; };
// One opening price sentence, in the approved typical-price wording, read from the price book.
const openPrice = (slug) => { const s = SIZES.find((x) => x.slug === slug), p = priceOf(slug); return `A ${sName(s)} is typically ${p.only} building only, or ${p.slab} with the concrete slab, plus tax.`; };
const PRICE_COVERS = 'Building only covers the size shown, its two garage doors, one walk-in door, delivery and install. Building + slab adds the concrete.';
const S3040 = SIZES.find((s) => s.slug === '30x40');
const priceFoot = (cls = 'note') => `<p class="${cls}">${PRICE_LINE} Every price is plus tax. ${PRICE_COVERS} ${PRICE_EXTRAS} Prices effective ${PRICE_DATE}.</p>`;
const cardPrice = (s) => { const p = priceOf(s.slug); return p ? `<dl class="cprice"><div><dt>Building only</dt><dd class="n">${p.only}</dd></div><div><dt>Building + slab</dt><dd class="n">${p.slab}</dd></div></dl><p class="cprice__tax">Typical installed price, plus tax</p>` : ''; };
const priceTable = () => `<div class="ltab ltab--price"><div class="ltab__h"><span>Size</span><span>Building only</span><span>Building + slab</span></div>${SIZES.filter((s) => PRICES[s.slug]).map((s) => { const p = priceOf(s.slug); return `<a class="ltab__r" href="/steel-buildings/${s.slug}/"><b><em class="n">${sName(s)}</em><small>${gdoors(s).replace(/^t/, 'T')}, one walk-in door</small></b><span class="n"><i>Building only</i>${p.only}</span><span class="n"><i>Building + slab</i>${p.slab}</span></a>`; }).join('')}</div>`;
const BUNDLE_COVERS = 'The bundle price covers the size shown, its two garage doors, one walk-in door, the concrete slab, delivery and install.';
const bundleFoot = (cls = 'note cards__price') => `<p class="${cls}">${PRICE_LINE} Every price is plus tax. ${BUNDLE_COVERS} ${PRICE_EXTRAS} Prices effective ${PRICE_DATE}.</p>`;
const priceSection = (s, bundle = false) => { const p = priceOf(s.slug); if (!p) return '';
  const col = (lab, amt, extra) => `<div class="prc__card"><span class="twn__lab">${lab}</span><b class="prc__n n">${amt}<small>plus tax</small></b><ul class="bcard__in"><li><span class="n">${s.w}′ × ${s.l}′ × ${s.h}′ steel building</span></li><li><span class="n">${gdoors(s).replace(/^t/, 'T')}</span></li><li><span>One walk-in door</span></li>${extra}<li><span>Delivery and install</span></li></ul></div>`;
  return `<section class="sec sec--paper prc" id="price"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">The price</div><h2>What the <span style="white-space:nowrap">${s.w}×${s.l}</span>${bundle ? ' bundle' : ''} costs.</h2></div><p class="lead">${bundle ? 'The bundle is the building with its slab. ' : ''}${PRICE_LINE}</p></div>
<div class="prc__grid${rv}">${bundle ? col('Building + slab', p.slab, '<li><span>Concrete slab</span></li>') + col('Building only', p.only, '') : col('Building only', p.only, '') + col('Building + slab', p.slab, '<li><span>Concrete slab</span></li>')}</div>
<div class="prc__foot${rv}"><p class="twn__src">Prices effective ${PRICE_DATE}. Both are plus tax. ${PRICE_EXTRAS}</p><div class="phero__cta">${bundle ? `<a class="btn" href="#sg-quote">Get my exact price ${ARROW}</a>` : `<button type="button" class="btn" data-quote-size="${esc(widthPreset(s))}">Get my exact price ${ARROW}</button>`}<a class="btn btn--ghost" href="${bundle ? '#payment' : `/financing/?size=${s.slug}#payment`}">See monthly payments</a></div></div></div></section>`; };
// Structured data for a priced size: one Product, two Offers. Only the owner's numbers, in US dollars, tax not included.
const productLD = (s) => { const p = PRICES[s.slug]; if (!p) return null; const url = abs(`/steel-buildings/${s.slug}/`);
  const offer = (name, price, description) => ({ '@type': 'Offer', name, description, price, priceCurrency: 'USD', priceSpecification: { '@type': 'UnitPriceSpecification', price, priceCurrency: 'USD', valueAddedTaxIncluded: false }, validFrom: PRICE_INFO.effective, availability: 'https://schema.org/MadeToOrder', url: `${url}#price`, seller: { '@id': abs('/#business') } });
  const what = `${s.w} ft × ${s.l} ft × ${s.h} ft steel building, ${gdoors(s).replace(/′/g, ' ft')}, one walk-in door`;
  return { '@context': 'https://schema.org', '@type': 'Product', '@id': `${url}#product`, name: `${s.w}x${s.l}x${s.h} steel building`, description: `${s.use} ${PRICE_LINE}`, image: abs(PHOTOS[s.photo].src), url, category: 'Steel buildings', brand: { '@type': 'Brand', name: SITE.name },
    additionalProperty: [['Width', s.w], ['Length', s.l], ['Wall height', s.h]].map(([name, value]) => ({ '@type': 'PropertyValue', name, value, unitCode: 'FOT' })),
    offers: [offer('Building only', p.only, `${what}, delivered and installed. Plus tax. Permits and engineered plans are extra. Typical price, not a quote.`), offer('Building + slab', p.slab, `${what}, with the concrete slab, delivered and installed. Plus tax. Permits and engineered plans are extra. Typical price, not a quote.`)] }; };
const bundleLD = (b) => { const p = PRICES[b.slug], url = abs(`/bundles/${b.slug}/`), s = SIZES.find((x) => x.slug === b.slug);
  return { '@context': 'https://schema.org', '@type': 'Product', '@id': `${url}#product`, name: `${b.w}x${b.l}x${b.h} steel building and concrete slab bundle`, description: `${b.pitch} ${PRICE_LINE}`, image: abs(PHOTOS[b.photo].src), url, category: 'Steel buildings', brand: { '@type': 'Brand', name: SITE.name },
    offers: { '@type': 'Offer', name: 'Building + slab', description: `${b.w} ft × ${b.l} ft × ${b.h} ft steel building, ${gdoors(s).replace(/′/g, ' ft')}, one walk-in door, with the concrete slab, delivered and installed. Plus tax. Permits and engineered plans are extra. Typical price, not a quote.`, price: p.slab, priceCurrency: 'USD', priceSpecification: { '@type': 'UnitPriceSpecification', price: p.slab, priceCurrency: 'USD', valueAddedTaxIncluded: false }, validFrom: PRICE_INFO.effective, availability: 'https://schema.org/MadeToOrder', url: `${url}#price`, seller: { '@id': abs('/#business') } } }; };
const priceListLD = (name, path) => ({ '@context': 'https://schema.org', '@type': 'ItemList', name, url: abs(path), numberOfItems: SIZES.filter((s) => PRICES[s.slug]).length, itemListElement: SIZES.filter((s) => PRICES[s.slug]).map((s, i) => { const { '@context': _c, ...prod } = productLD(s); return { '@type': 'ListItem', position: i + 1, item: prod }; }) });
// The Sizes & Prices showcase (sizeshow.mjs). Built here because the home page says how many buildings are on it.
const SHOW = sizeShowcase({ BY_AREA, priceFoot, productLD });
const sizeBars = (s) => { const r = SIZE_RANK[s.slug], n = SIZES.length; return `<span class="card__rank" role="img" aria-label="Size ${r} of ${n} by floor area"><span class="card__bars" aria-hidden="true">${SIZES.map((_, i) => `<i${i < r ? ' class="on"' : ''} style="--h:${Math.round(34 + (66 * i) / (n - 1))}%"></i>`).join('')}</span><small class="n" aria-hidden="true">Size ${r} of ${n}</small></span>`; };
const sizeCard = (s, tap = false) => `<article class="card${rv}"><a class="card__ph" href="/steel-buildings/${s.slug}/" aria-label="${s.w} by ${s.l} ${s.label}: full specs">${photo(s.photo, { sizes: '(max-width:700px) 100vw, (max-width:1100px) 50vw, 400px' })}<span class="card__tag">${s.label}</span></a><div class="card__bd"><h3 class="card__lock n">${s.w}×${s.l}×${s.h}<span class="sr"> ${s.label}</span></h3>${cardPrice(s)}<div class="card__row"><span class="card__area n">${num(s.w * s.l)} sq ft</span>${sizeBars(s)}</div><ul class="bcard__in"><li><span class="n">${s.w}′ clear span</span></li><li><span class="n">${s.h}′ walls</span></li><li><span>${s.doors}</span></li></ul>${tap === true ? `<a class="btn card__btn" href="/steel-buildings/${s.slug}/">See the specs ${ARROW}</a><button type="button" class="card__more" data-quote-size="${esc(widthPreset(s))}">Price this building ${ARROW}</button>` : `<button type="button" class="btn card__btn" data-quote-size="${esc(widthPreset(s))}">Price this building ${ARROW}</button><a class="card__more" href="/steel-buildings/${s.slug}/">Full specs ${ARROW}</a>`}</div></article>`;
// Home, state and city pages: the buildings first. Every card opens its spec page; the bundle offer lives on that page.
const buildingsSection = (h = 'Pick a building.<br>See the specs.', lead = `${SIZES.length} standard sizes with typical prices, smallest to largest. They are ${SIZES.length} of the ${SHOW.n} buildings on our sizes and prices page. Tap one for its spec sheet. Every one is built to your doors, colors and layout.`) => `<section class="sec sec--dark2 top" id="sizes"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Our buildings</div><h2>${h}</h2></div><p class="lead">${lead}</p></div>
<div class="cards cards--3" data-more>${BY_AREA.map((s) => sizeCard(s, true)).join('')}<article class="card card--ask${rv}"><div><h3>Need a different size?</h3><p>Every building is built to order. Tell us the width and length and we’ll price it.</p></div><a class="btn" href="#sg-quote">Price my size ${ARROW}</a><a class="card__more" href="/sizes-and-prices/">All ${SHOW.n} buildings &amp; prices ${ARROW}</a></article></div>
<button type="button" class="btn btn--ghost cards__more" data-more-btn>Show all ${SIZES.length} sizes</button>
${priceFoot('note cards__price')}<p class="note">Shown in Pewter Gray with a black roof and trim. The images are illustrations of each size.</p></div></section>`;
// Size pages: the step up from a building to a bundle. Sizes with a ready-made bundle link straight to it.
const bundleUpsell = (s) => { const b = BUNDLES.find((x) => x.slug === s.slug), n = `<span style="white-space:nowrap">${s.w}×${s.l}</span>`;
  return `<section class="sec ups"><div class="wrap"><div class="ups__card${rv}"><div class="ups__copy"><p class="bcard__k"><span>${b ? 'Make it a bundle' : 'Add the slab'}</span></p><h2>Add the slab.<br>Keep one\u00A0invoice.</h2><p class="lead">${b ? `The ${n} also comes as a bundle: the concrete, the steel, the doors, delivery and install on one written price, locked for ${SITE.priceLockMonths} months.` : `We pour the concrete too. Ask for the slab with your ${n} and it goes on the same invoice as the steel, the doors, delivery and install.`}</p>${PRICES[s.slug] ? `<p class="ups__pr"><span>Building only <b class="n">${usd(PRICES[s.slug].only)}</b></span><i aria-hidden="true"> · </i><span>${b ? 'The bundle, building + slab' : 'Building + slab'} <b class="n">${usd(PRICES[s.slug].slab)}</b></span><small>Typical prices, plus tax.</small></p>` : ''}
<div class="phero__cta">${b ? `<button type="button" class="btn" data-quote-size="${esc(widthPreset(s))}">Get my exact price ${ARROW}</button><a class="btn btn--ghost" href="/bundles/${b.slug}/" aria-label="See the ${s.w} by ${s.l} bundle">See this bundle</a>` : `<button type="button" class="btn" data-quote-size="${esc(widthPreset(s))}">Get my exact price ${ARROW}</button><a class="btn btn--ghost" href="/concrete-slabs/">How we pour the slab</a>`}</div><p class="ups__nt">About 30 seconds. A builder sends your price in writing, locked for ${SITE.priceLockMonths} months.</p></div>
<ul class="ups__in"><li class="ups__lb">On the same invoice</li>${BUNDLE_STACK.map(([k, h]) => `<li><span class="ups__ic">${BI[k]}</span><b>${noSplit(h)}</b></li>`).join('')}</ul></div></div></section>`; };

const typeTiles = () => { const withPh = TYPES.filter((t) => t.photo), rest = TYPES.filter((t) => !t.photo);
  return `<div class="tiles">${withPh.map((t) => `<a class="tile${rv}" href="/${t.slug}/">${photo(t.photo, { ratio: '1.91/1' })}<div class="tile__bd"><h3>${t.name}</h3><p>${t.lead.split(/ — |\. /)[0].replace(/\.$/, '')}.</p><span class="tile__go">View ${t.short.toLowerCase()} ${ARROW}</span></div></a>`).join('')}${rest.map((t) => `<a class="tile tile--txt${rv}" href="/${t.slug}/"><div class="tile__bd"><h3>${t.name}</h3><p>${t.lead.split(/ — |\. /)[0].replace(/\.$/, '')}.</p><span class="tile__go">View ${t.short.toLowerCase()} ${ARROW}</span></div></a>`).join('')}</div>`; };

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
  ['finished', 'The finished building', '29-gauge steel panels, your doors and trim, delivered and installed by our own crew.'],
];
const insideNumber = () => `<section class="sec stg" id="inside"><div class="wrap">
<div class="sh${rv}"><div><div class="eyebrow">What’s inside the number</div><h2>Slab. Steel. Finished.<br>One quote, one invoice.</h2></div><p class="lead">Most quotes stop at the steel. Ours covers all three stages below, for one number plus local sales tax.</p></div>
<div class="stg__grid${rv}" data-stages><div class="stg__tabs" role="tablist" aria-label="Build stages">${STAGES.map(([k, h, d], i) => `<button type="button" class="stg__tab" role="tab" aria-selected="${i === 2}" data-stage="${k}"><span class="stg__n n">${String(i + 1).padStart(2, '0')}</span><span><b>${h}</b><span>${d}</span></span></button>`).join('')}</div>
<div class="win"><div class="win__bar"><span>3D building designer · 30′ W × 40′ L × 12′ H</span></div><div class="win__view">${STAGES.map(([k, h], i) => `<img class="stg__img${i === 2 ? ' on' : ''}" data-stage="${k}" src="/designer/${k}.webp" alt="${h} of a 30 by 40 foot steel garage, shown in our 3D building designer" loading="lazy" decoding="async" width="1000" height="500">`).join('')}</div></div></div>
<div class="stg__foot${rv}"><p class="note">Captured from our own 3D building designer. Every building is custom, so yours can look different.</p><div class="phero__cta"><a class="btn" href="${SITE.designToolUrl}" rel="noopener" target="_blank">Design yours in 3D ${ARROW}</a><a class="btn btn--ghost" href="/#sg-quote">Price this building</a></div></div></div></section>`;

const STEP_WHO = ['Your part', 'Our part', 'Your part', 'Our part', 'Our part', 'Together'];
const processSection = (dark2 = false) => `<section class="sec${dark2 ? ' sec--dark2' : ''}"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">How it works</div><h2>Six steps. Two are yours.</h2></div></div>
<ol class="np np--6${rv}">${STEPS.map(([h, p], i) => `<li><span class="np__n n">${i + 1}</span><div><span class="np__who${STEP_WHO[i] === 'Your part' ? ' np__who--you' : ''}">${STEP_WHO[i]}</span><h3>${h === 'Get your quote' ? 'We send your quote' : h}</h3><p>${nbs(h === 'Delivered & installed' ? `${p} ${DELIVERY}` : p)}</p></div></li>`).join('')}</ol><div class="np__cta${rv}"><a class="btn" href="#sg-quote">Get my price ${ARROW}</a><a class="btn btn--ghost" href="${SITE.designToolUrl}" rel="noopener" target="_blank">Open the 3D designer</a></div></div></section>`;

const stateBySlug = (slug) => STATES.find((s) => s.slug === slug);
const areasSection = () => `<section class="sec" id="areas"><div class="wrap areas"><div class="${rv.trim()}"><div class="eyebrow">Service areas</div><h2>Do we install where you are?</h2><p class="lead" style="margin-top:18px">We deliver and install in ${STATES.length} states. Type your ZIP and we’ll tell you straight, yes or no, before you fill out anything.</p>
<div class="zip" data-zip-main><label for="zipin">Your ZIP code</label><form class="zip__row" data-zip><input id="zipin" inputmode="numeric" maxlength="5" placeholder="e.g. 35045" autocomplete="postal-code"><button class="btn" type="submit">Check</button></form><div class="zip__res" aria-live="polite"></div></div></div>
<div class="regions ${rv.trim()}">${REGIONS.map(([n, slugs]) => `<div class="region"><h3>${n}</h3>${slugs.map((sl) => { const s = stateBySlug(sl); return `<a class="st" data-state="${s.ab}" href="/service-areas/#${s.slug}"><span>${s.name}</span>${ARROW}</a>`; }).join('')}</div>`).join('')}</div></div></section>`;

// 3D designer showcase: a phone running the designer, centred, with the steps underneath
const LAUREL = (() => { let s = ''; const cx = 64, cy = 50, R = 46; for (let k = 0; k < 9; k++) { const deg = 118 + k * 15.5, a = (deg * Math.PI) / 180, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a), x2 = cx + (R - 10) * Math.cos(a + 0.1), y2 = cy + (R - 10) * Math.sin(a + 0.1); s += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="8.6" ry="3.3" transform="rotate(${(deg + 50).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/><ellipse cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" rx="6.4" ry="2.6" transform="rotate(${(deg + 130).toFixed(0)} ${x2.toFixed(1)} ${y2.toFixed(1)})"/>`; } return `<svg viewBox="0 0 54 100" aria-hidden="true">${s}</svg>`; })();
/*D3*/
// The phone runs a working colour chart: every swatch swaps in a real capture from our 3D designer (public/designer/c).
const PART_LABEL = { roof: 'Roof', wall: 'Walls', trim: 'Trim', wainscot: 'Wainscot' };
const COLOR = Object.fromEntries(DESIGNER.colors.map((c) => [c.slug, c]));
const COMBOS = [
  ['Barn red', { roof: 'galvalume', wall: 'barn-red', trim: 'white', wainscot: 'white' }],
  ['Charcoal', { roof: 'galvalume', wall: 'charcoal', trim: 'black', wainscot: 'black' }],
  ['Blackout', { roof: 'black', wall: 'black', trim: 'black', wainscot: 'charcoal' }],
  ['Navy & silver', { roof: 'galvalume', wall: 'gallery-blue', trim: 'galvalume', wainscot: 'galvalume' }],
];
const D3_DIMS = '30′ W × 40′ L × 12′ H';
const threeD = () => {
  // The base capture is the designer's default (Charcoal). The phone opens on the first combo, so its layers are in the markup from the start.
  const base = DESIGNER.start, st = COMBOS[0][1], first = 'wall';
  const startLayers = DESIGNER.parts.filter((p) => st[p] !== base[p]).map((p) => `<img class="bld__layer on" data-part="${p}" src="/designer/c/${p}-${st[p]}.webp" alt="" loading="lazy" decoding="async">`).join('');
  const cfg = esc(JSON.stringify({ start: st, labels: PART_LABEL, colors: Object.fromEntries(DESIGNER.colors.map((c) => [c.slug, [c.name, c.hex, c.premium ? 1 : 0]])), combos: COMBOS.map(([, c]) => c) }));
  const tabs = DESIGNER.parts.map((p) => `<button type="button" class="cp__tab" role="tab" aria-selected="${p === first}" data-part="${p}"><i style="--c:${COLOR[st[p]].hex}"></i>${PART_LABEL[p]}</button>`).join('');
  const swatches = DESIGNER.colors.map((c) => `<button type="button" class="sw" data-color="${c.slug}" style="--c:${c.hex}" aria-pressed="${c.slug === st[first]}" aria-label="${c.name}${c.premium ? ' (premium color)' : ''}"></button>`).join('');
  const spec = DESIGNER.parts.map((p) => `<li><i data-dot="${p}" style="--c:${COLOR[st[p]].hex}"></i><span>${PART_LABEL[p]}</span><b data-name="${p}">${COLOR[st[p]].name}</b></li>`).join('');
  const combos = COMBOS.map(([n, c], i) => `<button type="button" class="combo" data-combo="${i}" aria-pressed="${i === 0}"><span class="combo__chip"><i style="background:${COLOR[c.roof].hex}"></i><i style="background:${COLOR[c.wall].hex}"></i><i style="background:${COLOR[c.wainscot].hex}"></i></span>${n}</button>`).join('');
  return `<section class="sec d3" id="design-3d"><div class="wrap"><div class="d3__head${rv}"><div class="eyebrow">3D building designer</div><h2>Build it on your phone. See it before you buy.</h2><p class="lead">Four steps. Then we price the building you designed.</p></div>
<div class="d3__stage${rv}" data-designer="${cfg}">
<div class="d3__tag d3__tag--l"><small>Your colors</small><ul class="spec">${spec}</ul></div>
<div class="phone"><div class="phone__screen"><div class="phone__bar"><div class="phone__status"><span>9:41</span><i></i><span>5G</span></div><div class="phone__url"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>3D Building Designer</div></div>
<div class="phone__studio"><span class="n">${D3_DIMS}</span></div>
<div class="cp"><div class="cp__tabs" role="tablist" aria-label="Part of the building to color">${tabs}</div>
<p class="cp__sel"><span data-cp-part>${PART_LABEL[first]}</span><b data-cp-name>${COLOR[st[first]].name}</b></p>
<div class="cp__grid">${swatches}</div>
<a class="cp__cta" href="${SITE.designToolUrl}" rel="noopener" target="_blank">Open the 3D designer ${ARROW}</a></div></div>
<div class="bld" role="img" aria-label="3D rendering of a 30 by 40 foot steel garage. Its colors change as you pick them."><img class="bld__base" src="/designer/c/start.webp" width="${DESIGNER.w}" height="${DESIGNER.h}" alt="" loading="lazy" decoding="async">${startLayers}</div></div>
<div class="d3__tag d3__tag--r"><small>Try a combo</small><div class="combos">${combos}</div></div></div>
<p class="d3__cap">Tap a color. Every view is a real capture from our 3D building designer. Screen colors vary from painted steel.</p>
<ol class="d3__steps${rv}"><li><span class="d3__n n">1</span><div><h3>Size &amp; style</h3><span>Width, length, wall height and roof.</span></div></li><li><span class="d3__n n">2</span><div><h3>Walls, doors &amp; windows</h3><span>Place every opening where you want it.</span></div></li><li><span class="d3__n n">3</span><div><h3>Colors</h3><span>Roof, walls and trim.</span></div></li><li><span class="d3__n n">4</span><div><h3>Send it for a price</h3><span>Your design comes straight to our team. You get your number in writing, locked for ${SITE.priceLockMonths} months.</span></div></li></ol>
<div class="phero__cta"><a class="btn btn--lg" href="${SITE.designToolUrl}" rel="noopener" target="_blank">Open the 3D designer ${ARROW}</a><a class="btn btn--ghost btn--lg" href="/#sg-quote">Just get my price</a></div><p class="d3__free">Free to design. No obligation.</p></div></section>`;
};
/*END_D3*/
// Financing with Hearth: co-brand lockup, payment estimate, what checking gets you.
// The rules live in SITE.fin (data.mjs) and ride to the script on the card's data-fin attribute, so the
// numbers printed here at build time and the numbers the script draws always come from one place.
const FIN_BANDS = [['excellent', 'Excellent'], ['good', 'Good'], ['fair', 'Fair'], ['building', 'Rebuilding']];
const finPay = (P, apr, n) => { const r = apr / 1200; return '$' + Math.round((P * r) / (1 - (1 + r) ** -n)).toLocaleString('en-US'); };
const hearthLock = (eager = false) => { const l = eager ? 'eager' : 'lazy'; return `<p class="hlock" role="img" aria-label="Southern Garage, financing with Hearth"><img class="hlock__sg" src="/brand/logo-wide.webp" width="660" height="150" alt="" loading="${l}" decoding="async"><i></i><img class="hlock__h" src="/brand/hearth.webp" width="312" height="102" alt="" loading="${l}" decoding="async"></p>`; };
// kind: which choice the card opens on ('bundle' on the bundle pages). steps: the three-step strip, and the plaque loads eagerly (financing page, where the section is near the top).
// The Concrete page's funnel: the five-step funnel in its bundle version. These are the residential sizes; values match the bundle pages' own ("30x30x12 Bundle").
const SLAB_PICK = { pick: BUNDLES.map((b) => [`${b.w}x${b.l}x${b.h} Bundle`, `${b.w}×${b.l}`, String(b.h), num(b.w * b.l)]) };
// `size` starts the calculator on that size's typical price (PRICES): building only, or building + slab when kind is 'bundle'.
const FIN_SIZES = Object.fromEntries(SIZES.filter((s) => PRICES[s.slug]).map((s) => [s.slug, [PRICES[s.slug].only, PRICES[s.slug].slab, `${s.w}×${s.l}×${s.h}`]]));
const financeCalc = ({ steps = false, kind = 'building', size = '30x40' } = {}) => {
  const F = SITE.fin, Z = FIN_SIZES[size], P = Z ? Z[kind === 'bundle' ? 1 : 0] : F.example, n = P >= F.longAt ? F.long : F.short, usd = (v) => '$' + v.toLocaleString('en-US');
  const lo = finPay(P, F.apr.excellent, n), hi = finPay(P, F.apr.good, n);
  const fine = `*Estimated with Hearth over ${n} months at ${F.apr.excellent}% to ${F.apr.good}% APR${Z ? ' on the typical price before tax' : ''}. Not an offer of credit. Your rate comes from Hearth’s lenders.`;
  return `<section class="sec sec--dark2 fin" id="payment" aria-labelledby="fin-h"><div class="wrap fin__grid">
<div class="fin__intro${rv}">${hearthLock(steps)}<div class="eyebrow">Financing with Hearth</div><h2 id="fin-h">Build it now.<br> <span class="o">Pay monthly.</span></h2></div>
<p class="lead fin__lead${rv}">We partner with Hearth so you can pay monthly. You still work with us. Hearth only helps arrange the financing.</p>
<div class="fin__card${rv}" data-fin='${JSON.stringify({ ...F, sizes: FIN_SIZES })}' data-kind="${kind}" data-size="${Z ? size : ''}" data-tier="">
<div class="fin__f"><div class="fin__lab"><span class="fin__k" id="fin-kind-l">What are you financing?</span></div>
<div class="fin__seg" role="group" aria-labelledby="fin-kind-l"><button type="button" data-fin-kind="building" aria-pressed="${kind !== 'bundle'}">Building</button><button type="button" data-fin-kind="bundle" aria-pressed="${kind === 'bundle'}">Building + slab</button></div></div>
<div class="fin__f"><div class="fin__lab"><span class="fin__k" id="fin-size-l">Start from a size</span><span class="fin__hint">Typical prices</span></div>
<div class="fin__sz" role="group" aria-labelledby="fin-size-l">${Object.entries(FIN_SIZES).map(([k, z]) => `<button type="button" class="n" data-fin-size="${k}" aria-pressed="${!!Z && k === size}" aria-label="${z[2].replace(/×/g, ' by ')}">${z[2].split('×').slice(0, 2).join('×')}</button>`).join('')}</div></div>
<div class="fin__f"><div class="fin__lab"><label class="fin__k" for="fin-amt">Project amount</label><span class="fin__hint" id="fin-amt-h"><span class="fin__ex">Example amount</span><span class="fin__ty">Typical price<i>, plus tax</i></span><span class="fin__yr">Your amount</span></span></div>
<label class="fin__amt" for="fin-amt"><span aria-hidden="true">$</span><input class="n" id="fin-amt" data-fin-amt inputmode="decimal" autocomplete="off" aria-describedby="fin-amt-h fin-bad" value="${P.toLocaleString('en-US')}"></label>
<input class="fin__range" type="range" data-fin-range min="${F.min}" max="${F.max}" step="250" value="${P}" aria-label="Project amount" style="--p:${(((P - F.min) / (F.max - F.min)) * 100).toFixed(2)}%">
<div class="fin__ends n" aria-hidden="true"><span>${usd(F.min)}</span><span>${usd(F.max)}</span></div></div>
<div class="fin__out"><div class="fin__res"><p class="fin__olead" data-fin-o="lead">Estimated monthly payment</p>
<p class="fin__pay"><span class="sr" data-fin-o="say">${lo} to ${hi} a month</span><span class="fin__num" data-fin-num aria-hidden="true"><span class="fin__ln"><span data-fin-o="lo">${lo}</span><em>to</em><span class="fin__per fin__per--1">/mo*</span></span><span class="fin__ln fin__ln--hi"><span data-fin-o="hi">${hi}</span><span class="fin__per">/mo*</span></span></span></p>
<p class="fin__bad n" id="fin-bad" data-fin-bad hidden>Enter an amount from ${usd(F.min)} to ${usd(F.max)}</p>
<p class="fin__sub n"><span data-fin-o="sub1">${n} months,</span> <span data-fin-o="sub2">excellent to good credit</span></p>
<p class="fin__for n"><span data-fin-o="for1">${Z ? `Typical price: ${usd(P)} plus tax` : `Example: ${usd(P)}`}</span> <span data-fin-o="for2">${Z ? Z[2] : 'for a'} ${kind === 'bundle' ? 'building and slab' : 'building'}</span></p></div>
<a class="btn btn--lg fin__go" href="${SITE.hearthUrl}" target="_blank" rel="noopener">Get monthly payments ${ARROW}<span class="sr"> on Hearth, opens in a new tab</span></a>
<p class="fin__safe"><span>No impact to your credit score.</span> <span>About 60 seconds.</span></p>
<p class="fin__goes" aria-hidden="true">Opens Hearth’s site in a new tab.</p>
<p class="fin__fine n" data-fin-o="fine">${fine}</p>
<p class="sr" aria-live="polite" data-fin-live></p></div>
<div class="fin__f"><div class="fin__lab"><span class="fin__k" id="fin-tier-l">Your credit</span><span class="fin__hint">Optional</span></div>
<div class="fin__chips" role="group" aria-labelledby="fin-tier-l">${FIN_BANDS.map(([k, label]) => `<button type="button" data-fin-tier="${k}" aria-pressed="false"><b>${label}</b><span><span data-fin-o="pay-${k}">${finPay(P, F.apr[k], n)}</span>/mo</span><small class="n">${F.apr[k]}% APR</small></button>`).join('')}</div>
<p class="fin__term n"><b>Estimated over <span data-fin-o="term">${n} months</span></b><span><span data-fin-o="tnote">${n === F.long ? `${F.short} months under ${usd(F.longAt)}.` : `${F.long} months from ${usd(F.longAt)}.`}</span> <span>Hearth offers 2 to 12 years.</span></span></p></div>
<div class="fin__alt"><span>No number yet?</span><a class="btn btn--ghost btn--sm fin__b" href="/#sg-quote">Get my price ${ARROW}</a><a class="btn btn--ghost btn--sm fin__s" href="/bundles/#bundles">Get my price ${ARROW}</a></div></div>
<div class="fin__more${rv}"><div class="fin__trust"><a class="gchip" href="${SITE.mapUrl}" rel="noopener" target="_blank" aria-label="Google rating ${RATING.value}, ${RATING.count} Google reviews">${GLOGO}<b class="n">${RATING.value}</b> <span class="stars">${STAR.repeat(5)}</span> <small>${RATING.count} Google reviews</small></a><p class="fin__call">Questions? <a class="n" href="${SITE.phoneHref}">Call ${SITE.phone}</a></p>
<p class="fin__hr n"><span>Hearth’s ratings, as shown on Hearth:</span> <span><i><b>4.6 out of 5</b> from 1K reviews.</i> <i><b>A+</b> with the BBB.</i></span></p></div>
<div class="fin__gets"><h3 class="fin__kick">What checking gets you</h3>
<ul class="checks fin__ck">${[['About 60 seconds', 'to see your options'], ['No impact', 'to your credit score'], ['One application,', 'and lenders compete'], ['0% promotional financing', 'on approved credit'], ['Terms from 2 to 12 years', ''], ['Pick the offer you like,', 'or walk away']].map(([b, t]) => `<li><span class="n"><b>${b}</b>${t ? ` <i>${t}</i>` : ''}</span></li>`).join('')}</ul>
<p class="fin__zero"><span>What it costs to check</span><b class="n">$0</b></p></div></div></div>${steps ? `
<div class="wrap"><ol class="np np--3 fin__steps${rv}"><li><span class="np__n n">1</span><div><h3>Tap “Get monthly payments”</h3><p>About 60 seconds. No impact to your credit score.</p></div></li><li><span class="np__n n">2</span><div><h3>Pick the offer you like</h3><p>Or pick none. Checking is free either way.</p></div></li><li><span class="np__n n">3</span><div><h3>You still work with us</h3><p>We get your building started. Your price is in writing and locked for ${SITE.priceLockMonths} months.</p></div></li></ol>
<p class="fin__again"><a class="btn" href="${SITE.hearthUrl}" target="_blank" rel="noopener">Get monthly payments ${ARROW}<span class="sr"> on Hearth, opens in a new tab</span></a><span>Opens Hearth’s site in a new tab.</span></p></div>` : ''}</section>`;
};

// "Ask every builder", six questions; our answers only (no claims about anyone else)
const quoteCheck = () => `<section class="sec sec--paper" id="quote-check"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">The quote check</div><h2>Ask every builder these six questions.</h2></div><p class="lead">Compare any steel building quote line by line. Here are our answers.</p></div>
<ol class="qc${rv}">${[
  ['Is the slab in the number?', 'Yes, when you bundle it: a 4″ slab with an 8″ × 8″ turn-down footing, on the same invoice.'],
  ['Is delivery included?', 'Yes. Delivery and install by our own crew.'],
  ['Who installs it?', 'Our own crew. Delivery and install are in the price, and the slab can go on the same quote.'],
  ['How long is the price good?', `${SITE.priceLockMonths} months, locked in writing.`],
  ['When do I pay?', vf('10–17% to order; the balance once installed.')],
  ['Do you provide engineer-stamped drawings?', 'Yes, as an add-on. The standard engineer-stamped set is typically $300 to $500. Drawings made for your exact site are quoted per job. Your permit office tells you which one it needs.'],
].map(([q, a], i) => `<li class="qc__row"><span class="qc__n n">${i + 1}</span><h3>${nbs(q)}</h3><p>${nbs(a)}</p></li>`).join('')}</ol>
<div class="qc__cta${rv}"><a class="btn" href="#sg-quote">Get my price ${ARROW}</a><p class="note">Want the longer list? <a href="/blog/questions-to-ask-before-buying-a-steel-building/" class="o" style="font-weight:800">10 questions to ask before you buy a steel building →</a></p></div></div></section>`;

const firstSentence = (s) => { const m = s.match(/^.*?[.?!](?=\s|$)/); const o = (m ? m[0] : s); return o.length > 110 ? o.slice(0, 107).replace(/\s+\S*$/, '') + '…' : o; };
const fmtDate = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const AV = ['#1A73E8', '#D93025', '#188038', '#E37400', '#8430CE', '#00838F'];
const rcard = (r, i) => `<figure class="rcard"><figcaption><i aria-hidden="true" style="background:${AV[i % AV.length]}">${esc(r.name[0])}</i><b>${esc(r.name)}</b>${GLOGO}</figcaption><span class="stars" role="img" aria-label="${r.rating} out of 5 stars">${STAR.repeat(r.rating)}<span class="stars__off">${STAR.repeat(5 - r.rating)}</span></span><blockquote>${esc(r.text)}</blockquote></figure>`;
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
const postCard = (p) => `<a class="post${rv}" href="/blog/${p.slug}/"><div class="post__top">${photo('post-' + p.slug)}</div><div class="post__bd"><h3>${p.title}</h3><p>${p.desc}</p><span class="post__meta">${p.read} min read</span></div></a>`;

const faqSection = (items = FAQ_CORE, paper = true, h = 'Questions we get every day.') => `<section class="sec${paper ? ' sec--paper' : ''}" id="faq"><div class="wrap split"><div class="${rv.trim()}"><div class="eyebrow">Before you ask</div><h2>${h}</h2><p class="lead" style="margin-top:18px">Can’t find yours? Call <a href="${SITE.phoneHref}" class="o" style="font-weight:800">${SITE.phone}</a>. You’ll reach a person.</p></div><div class="${rv.trim()}">${faqBlock(items)}</div></div></section>`;

const heroPhoto = (key) => `style="background-image:url('${PHOTOS[key].src}');background-position:${PHOTOS[key].fp}"`;

// The building beside the quiz on inside pages. It is always one of the size covers and always says which size it is.
const HERO_STYLE = process.env.SG_HERO || '1';   // 1 scene that runs off the page edge · 2 framed photo
function heroShot(key, self = false) {
  const s = SIZES.find((x) => x.photo === key), p = PHOTOS[key];
  if (!s || !p) return '';
  const head = `<b class="n">${s.w}′ × ${s.l}′ × ${s.h}′</b><span>${s.label} · ${num(s.w * s.l)} sq ft</span>`;
  const tag = self ? `<p class="ptag">${head}<i>Shown in Pewter Gray</i></p>` : `<a class="ptag" href="/steel-buildings/${s.slug}/">${head}<i>See this size ${ARROW}</i></a>`;
  const img = (sizes, first = '') => `<img src="${p.src}" srcset="${p.small} 640w, ${p.mid} 960w, ${p.src} 1280w, ${p.xl} 1920w" sizes="${sizes}" width="1280" height="850" alt="${esc(p.alt)}" ${first || 'loading="lazy" decoding="async"'}>`;
  if (HERO_STYLE === '2') return `<figure class="pframe">${img('(max-width:900px) 100vw, 600px')}${tag}</figure>`;
  // The scene is the largest thing in the first screen on desktop, so it loads first. Below 1100px it is hidden (site.css), and the
  // blank source keeps phones from downloading a picture they never show.
  return `<figure class="pscene"><picture><source media="(max-width:1100px)" srcset="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==">${img('(max-width:900px) 100vw, 70vw', 'fetchpriority="high"')}</picture>${tag}</figure>`;
}
// The same hero scene for a type with no size cover of its own: one of our own drawn designs (a carport, the raised-center barn),
// shown whole, with a tag that says exactly what it is and links to where its details are.
function heroLayShot(v, head, sub, href, cta) {
  const tag = `<a class="ptag" href="${href}"><b class="n">${head}</b><span>${sub}</span><i>${cta} ${ARROW}</i></a>`;
  const img = (sizes, first = '') => `<img src="${v.src}" srcset="${v.small} 640w, ${v.src} 1280w, ${v.big} 2560w" sizes="${sizes}" width="1280" height="720" alt="${esc(v.alt)}" ${first || 'loading="lazy" decoding="async"'}>`;
  if (HERO_STYLE === '2') return `<figure class="pframe">${img('(max-width:900px) 100vw, 600px')}${tag}</figure>`;
  return `<figure class="pscene pscene--w"><picture><source media="(max-width:1100px)" srcset="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==">${img('(max-width:900px) 100vw, 70vw', 'fetchpriority="high"')}</picture>${tag}</figure>`;
}
const carportOf = (id) => CARPORTS.find((c) => c.id === id);
const TYPE_LAY = {
  'steel-carports': () => { const c = carportOf('carport-30x40'); return heroLayShot(c.views[0], `${c.w}′ × ${c.l}′ × ${c.h}′`, `Carport on ${c.kicker} · ${num(c.w * c.l)} sq ft`, '#carport-prices', 'See carport prices'); },
  'rv-covers': () => { const c = carportOf('carport-30x50x16-double-legs'); return heroLayShot(c.views[0], `${c.w}′ × ${c.l}′ × ${c.h}′`, `Carport on ${c.kicker} · ${num(c.w * c.l)} sq ft`, '/steel-carports/#carport-prices', 'See carport prices'); },
  'steel-barns': () => heroLayShot(BARN_LAYOUT.views[0], BARN_LAYOUT.kicker, `${BARN_LAYOUT.w} feet wide · drawn to size`, '#barn-design', 'See this design'),
};
const LOCAL_SHOTS = ['s30x50', 's30x35', 's30x60x14', 's30x40', 's40x60', 's30x30', 's24x30'];
const TYPE_SHOT = { 'steel-garages': 's30x35', 'steel-workshops': 's30x60x14', 'commercial-steel-buildings': 's40x60' };
let localN = 0;
const nextLocalShot = () => LOCAL_SHOTS[localN++ % LOCAL_SHOTS.length];
// One compact line of proof under the hero of every quote page (owner's Claims Ledger wording, Dec 28 2026).
// The rating is read from RATING and the lock from SITE, never retyped.
const trustStrip = (cls = '') => `<ul class="tstrip${cls}" aria-label="Why Southern Garage"><li><b>${RATING.value}★</b> (${RATING.count} Google Reviews)</li><li>${SITE.installCount} Installs</li><li>15-Year Manufacturer-Backed Warranty</li><li>Own Crew Comes To Your Property</li><li>Price Locked ${SITE.priceLockMonths} Months</li></ul>`;
// Links every state, town and size page carries to the three building pages people search for by name.
const alsoSee = () => `<section class="sec sec--tight"><div class="wrap"><p class="plinks${rv}" style="margin-top:0"><span>Also see:</span><a class="lnk" href="/steel-garages/">Metal garages ${ARROW}</a><a class="lnk" href="/steel-carports/">Metal carports ${ARROW}</a><a class="lnk" href="/rv-covers/">Metal RV carports ${ARROW}</a></p></div></section>`;
function interiorHero({ trail, h1, lead, quiz = false, aside = '', cta = '', chip = false, shot = '', self = false, foot = '', figure = '', strip = quiz }) {
  const fig = quiz && figure ? figure : quiz && shot ? heroShot(shot, self) : '';
  return `<section class="phero${quiz || aside ? '' : ' phero--solo'}${aside && !quiz ? ' phero--bh' : ''}${fig ? ` phero--shot phero--v${HERO_STYLE}` : ''}"><div class="wrap phero__grid"><div class="phero__copy"><div class="phero__txt">${breadcrumbs(trail)}<h1>${h1}</h1><p class="lead">${lead}</p>${chip ? `<a class="gchip gchip--in" href="${SITE.mapUrl}" rel="noopener" target="_blank" aria-label="Google rating ${RATING.value}, ${RATING.count} Google reviews">${GLOGO}<b class="n">${RATING.value}</b> <span class="stars">${STAR.repeat(5)}</span> <small>${RATING.count} Google reviews</small></a>` : ''}${cta ? `<div class="phero__cta">${cta}</div>` : ''}${strip ? trustStrip() : ''}${foot}</div>${fig}</div>${quiz ? quizCard() : aside}</div></section>`;
}

// Bundles landing hero, right-hand side: one invoice card. The building (never covered), the six lines, the number.
// Lower half (owner, Dec 19 2026: "completely redo the icons ... cleaner, more premium"; he picked version C): the six things
// in white tiles with the BI line icons, two columns, then one line saying the same six are on all four sizes.
// Black bar (owner, Dec 20 2026: "B is great"): the shown size's own bundle price from PRICES, never derived.
const bundleHeroSizes = () => `<nav class="bh__sz" aria-label="Bundle sizes"><span>Four sizes</span>${BUNDLES.map((b) => `<a class="n" href="/bundles/${b.slug}/" aria-label="The ${b.w} by ${b.l} bundle">${b.w}×${b.l}</a>`).join('')}</nav>`;
const bundleHeroAside = () => { const b = BUNDLES[2];
  return `<aside class="inv${rv}" aria-label="What is on one bundle invoice"><div class="inv__hd"><small>Shown: the <span class="n">${b.w}×${b.l}×${b.h}</span> bundle</small><b>One invoice <span class="inv__tag">Six things</span></b></div>
<div class="inv__ph">${photo(b.photo, { eager: true, sizes: '(max-width:1000px) 100vw, 46vw' })}</div>
<ul class="inv__ls">${BUNDLE_STACK.map(([k, h]) => `<li><span class="inv__ic">${BI[k]}</span><b>${noSplit(h)}</b></li>`).join('')}</ul>
<p class="inv__all">The same six on all four sizes</p>
${PRICES[b.slug] ? `<a class="inv__tot" href="#bundles" aria-label="Typical ${b.w} by ${b.l} by ${b.h} bundle price, ${usd(PRICES[b.slug].slab)} plus tax. See the four bundles."><span>Typical bundle price</span><b><span class="n">${usd(PRICES[b.slug].slab)}</span> <em>plus tax</em></b><i aria-hidden="true">${ARROW}</i></a>` : `<a class="inv__tot" href="#bundles" aria-label="Your number, sent in writing for your ZIP. See the four bundles."><span>Your number</span><b>Sent in writing for your ZIP</b><i aria-hidden="true">${ARROW}</i></a>`}</aside>`; };

// ================= PAGES =================
export const pages = [];
const add = (p) => pages.push(p);

// ---- Home ----
// The live home page's hero (with the quiz funnel) and its "What we build" section, as functions so the home drafts reuse the same markup
const homeHero = () => `<section class="hero"><div class="hero__media"><picture><source media="(max-width:900px)" srcset="${PHOTOS.hero.wide} 800w, /covers/hero-1600.webp 1600w" sizes="100vw"><img src="${PHOTOS.hero.src}" srcset="${PHOTOS.hero.small} 700w, ${PHOTOS.hero.src} 1400w" sizes="60vw" alt="${esc(PHOTOS.hero.alt)}" width="1400" height="1400" fetchpriority="high"></picture>${HERO_VIDEO ? '<video muted loop playsinline preload="none" tabindex="-1" aria-hidden="true" data-hero-video="/covers/hero-sq.mp4"></video>' : ''}<a class="hero__tag" href="#design-3d"><b class="n">30′ × 35′ × 12′</b><span>Pewter Gray · black roof and trim</span><i>Build yours in 3D ${ARROW}</i></a>${heroSpots()}<span class="seal" aria-hidden="true"><svg viewBox="0 0 120 120"><defs><path id="seal-c" d="M60 60m-45 0a45 45 0 1 1 90 0a45 45 0 1 1-90 0"/></defs><text><textPath href="#seal-c" textLength="276">AMERICAN STEEL BUILDERS · CLANTON, ALABAMA ·</textPath></text></svg><b class="n">${STATES.length}<small>states</small></b></span></div>
<div class="wrap hero__grid"><div class="hero__copy"><a class="gchip" href="${SITE.mapUrl}" rel="noopener" target="_blank" aria-label="Rated ${RATING.value} on Google from ${RATING.count} reviews">${GLOGO}<b class="n">${RATING.value}</b><span class="stars">${STAR.repeat(5)}</span><small>${RATING.count} Google reviews</small></a>
<h1>Steel garages &amp; shops, <span class="o">built on your land.</span></h1>
<p class="lead">Garages, shops, barns and carports. We come to you. Delivered and installed on your property by our own crew. Slab and building on one quote, with your price locked in writing for ${SITE.priceLockMonths} months.</p>${trustStrip(' tstrip--hero')}${quizCard()}</div></div></section>`;
const whatWeBuild = () => `<section class="sec sec--dark2" id="buildings"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">What we build</div><h2>Steel built for how you use it.</h2></div><p class="lead">Each one drawn up for your site and put up by our own crew.</p></div>${typeTiles()}</div></section>`;
// The home page's head data (structured data with its FAQ, description, picture), also used by the home drafts so their heads match
const HOME_META = { ld: [localBusinessLD(), { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.name, url: abs('/') }, faqLD(FAQ_CORE)], ogImage: '/covers/og-hero.jpg',
  desc: 'Custom steel garages, shops and barns: slab, steel, delivery and install on one invoice. Price locked in writing for 6 months. Clanton, AL.' };
add({ path: '/', quiz: true, ld: HOME_META.ld,
  title: `Steel Garages, Shops & Barns in ${STATES.length} States | Southern Garage Co.`, ogImage: HOME_META.ogImage,
  desc: HOME_META.desc,
  body: `${homeHero()}
${buildingsSection()}${reviewsSection()}${financeCalc()}${threeD()}${localBar()}${coverageMap()}${stackSection()}${slabSection()}
${whatWeBuild()}
${buildsSection()}${postsTeaser()}${faqSection(FAQ_CORE, true)}${ctaBand()}` });

// ---- Buildings hub ----
add({ path: '/steel-buildings/', quiz: true, ld: [crumbLD([['Home', '/'], ['Steel buildings', '/steel-buildings/']])],
  title: 'Prefab Metal Buildings & Steel Garages | Southern Garage Co.', desc: 'Prefab metal buildings and steel garages, fabricated to order and installed on your property by our own crew. Nine common sizes with typical prices.',
  body: `${interiorHero({ trail: [['Home', '/'], ['Steel buildings', '/steel-buildings/']], h1: 'Prefab metal buildings &amp; steel garages, built on your land.', lead: `We come to your property. Delivered and installed by our own crew. ${openPrice('24x30')}`, quiz: true, shot: 's30x35' })}
<section class="sec"><div class="wrap">${typeTiles()}</div></section>
<section class="sec sec--paper"><div class="wrap"><div class="sh sh--pair${rv}"><div><div class="eyebrow">Installed, not shipped</div><h2>Prefab metal garages, installed — no DIY kit hassle</h2></div><p class="lead">Your building is fabricated to order, delivered, and installed on-site by our own crew. You do not unload a truck, sort parts or put anything up yourself. Delivery and install are in the price.</p></div><div class="conds__cta${rv}"><a class="btn" href="#sg-quote">Get my price ${ARROW}</a></div></div></section>
<section class="sec sec--dark2"><div class="wrap"><div class="sh"><div><div class="eyebrow">By size</div><h2>Every size, with its typical price.</h2></div></div><div class="cards cards--3">${BY_AREA.map(sizeCard).join('')}</div>${priceFoot('note cards__price')}<p class="note">Shown in Pewter Gray with a black roof and trim. The images are illustrations of each size.</p></div></section>${ctaBand()}` });

// ---- Layouts: the owner's sizes, doors and prices (Dec 13 2026). Pictures are labelled illustrations made from his 3D drawings. ----
const LAY_DATE = new Date(`${LAYOUT_PRICE.effective}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const layPriceOf = (id) => (LAYOUTS.find((l) => l.id === id) || { prices: [['', '']] }).prices[0][1];
const layFig = (lay) => { const v0 = lay.views[0];
  const sw = lay.views.length > 1 ? `<div class="lay__sw lay__sw--v" role="group" aria-label="More views of this ${lay.noun || 'layout'}">${lay.views.map((v, i) => `<button type="button" class="lay__c lay__v" aria-pressed="${i ? 'false' : 'true'}" data-lay-src="${v.src}" data-lay-small="${v.small}" data-lay-big="${v.big}" data-lay-alt="${esc(v.alt)}"><img src="${v.small}" alt="" width="96" height="54" loading="lazy" decoding="async"><span>${v.label}</span></button>`).join('')}</div>` : '';
  return `<div class="lay__media" data-lay><figure class="lay__fig"><a class="lay__zoom" data-lay-zoom href="${v0.big}" target="_blank" rel="noopener" aria-label="Open this picture full size"><img data-lay-img src="${v0.src}" srcset="${v0.small} 640w, ${v0.src} 1280w, ${v0.big} 2560w" sizes="(max-width:900px) 100vw, 760px" width="1280" height="720" alt="${esc(v0.alt)}" loading="lazy" decoding="async"></a><figcaption><b>Illustration</b> made from our 3D drawing of this ${lay.noun || 'layout'}, not a photo of a customer’s job. Shown: ${lay.shown}. Tap the picture to open it full size.</figcaption></figure>${sw}</div>`; };
// A standard size from three corners (Dec 18 2026): the size's cover and its two more views, on the layout pictures' own switcher.
// A size whose two extra pictures are not in place yet keeps its one cover picture, exactly as before.
const stdFig = (s) => { const vs = stdViews(s); if (!vs) return `<div class="m-only" style="margin-top:22px">${photo(s.photo)}</div>`;
  const v0 = vs[0];
  return `<div class="lay__media lay__media--sv" data-lay><figure class="lay__fig"><a class="lay__zoom" data-lay-zoom href="${v0.big}" target="_blank" rel="noopener" aria-label="Open this picture full size"><img data-lay-img src="${v0.src}" srcset="${v0.small} 640w, ${v0.src} 1280w, ${v0.big} 1920w" sizes="(max-width:1100px) 100vw, 560px" width="1280" height="850" alt="${esc(v0.alt)}" loading="lazy" decoding="async"></a></figure><div class="lay__sw lay__sw--v" role="group" aria-label="Three views of the ${s.w} by ${s.l}">${vs.map((v, i) => `<button type="button" class="lay__c lay__v" aria-pressed="${i ? 'false' : 'true'}" data-lay-src="${v.src}" data-lay-small="${v.small}" data-lay-big="${v.big}" data-lay-alt="${esc(v.alt)}"><img src="${v.small}" alt="" width="96" height="64" loading="lazy" decoding="async"><span>${v.label}</span></button>`).join('')}</div></div>`; };
// A layout the owner priced both ways (`slab` in data.mjs) prints two rows: the building, and the building with its concrete slab.
// A layout priced plain and insulated (layIns): the plain building first, with its slab where it has that price, then each insulated price.
const layRows = (lay) => { const ins = layIns(lay), lead = layLead(lay);
  // the insulated building: its insulated prices first, then the same building without insulation
  if (lead) return [...lead.map(([k, p]) => [`Insulated: ${k.charAt(0).toLowerCase()}${k.slice(1)}`, p]), ['Not insulated, building only', lay.prices[0][1]], ...(lay.slab ? [['Not insulated, building + concrete slab', lay.slab]] : [])];
  return ins ? [['Building only', lay.prices[0][1]], ...(lay.slab ? [['Building + concrete slab', lay.slab]] : []), ...ins.map(([k, p]) => [`Insulated: ${k.charAt(0).toLowerCase()}${k.slice(1)}`, p])]
    : lay.slab ? [['Building only', lay.prices[0][1]], ['Building + concrete slab', lay.slab]] : lay.prices; };
const layPrice = (lay) => (lay.prices.length
  ? `<div class="lay__pr"><p class="lay__prh">${lay.slab ? 'Typical prices' : `Typical price${lay.prices.length > 1 ? 's' : ''}, ${lay.noun === 'carport' ? 'carport' : 'building'} only`}</p><ul>${layRows(lay).map(([k, p]) => `<li>${k ? `<span class="lay__lbl">${k}</span>` : ''}<span class="lay__amt"><b class="n">${p}</b> <small>+ tax</small></span></li>`).join('')}</ul><p class="lay__prn">${lay.slab ? (layLead(lay) ? LAYOUT_PRICE.shortSlab.replace('The second price includes', 'Only the last price includes') : LAYOUT_PRICE.shortSlab) : lay.noun === 'carport' ? LAYOUT_PRICE.short.replace('the building', 'the carport') : LAYOUT_PRICE.short} Not a quote: your exact price depends on where the building goes. ${lay.baseEff ? `Building-only and with-slab prices effective ${layBaseDate(lay)}; insulated prices effective ${layDate(lay)}.` : `Effective ${layDate(lay)}.`}</p></div>`
  : `<div class="lay__pr"><p class="lay__prh">Price</p><p class="lay__prn">On your written quote. Tell us where it goes and we will price this one for you.</p></div>`);
const layoutBlock = (lay, i = 0, tag = 'h3') => `<article class="lay${i % 2 ? ' lay--flip' : ''}${rv}" id="${lay.id}">${layFig(lay)}<div class="lay__bd"><p class="lay__k">${lay.kicker}</p><${tag} class="n">${lay.name.replace(/(\d+(?:×\d+)+)/g, '<span style="white-space:nowrap">$1</span>')}</${tag}><p class="lead">${lay.pitch}</p>
<dl class="kv">${lay.spec.map(([k, v]) => `<div><dt>${k}</dt><dd class="n">${v}</dd></div>`).join('')}</dl>${layPrice(lay)}
<div class="phero__cta"><button type="button" class="btn" data-quote-size="${esc(layQuoteSize(lay))}">Price this ${lay.noun || 'layout'} ${ARROW}</button></div><p class="note lay__note">Pick the size in the quote form, then tell us you want this ${lay.noun || 'layout'}.${newSizeHref(lay) ? ` <a class="o" href="${newSizeHref(lay)}" style="font-weight:800">The ${lay.w}×${lay.l} page: price, specs and every view →</a>` : ''}</p></div></article>`;
// Layout card: the product card's own parts (tag, big size, price box, area pill, ticks, "Price this building") carrying the layout's prices.
// Owner, Dec 21 2026: "improve the cards we already have … more branded". One or two prices sit in the product card's price box; three or more stack inside it.
const LAY_TAG = { 'big-door': 'RV & big doors', 'walk-in': 'Workshop', insulated: 'Insulated garage', 'lean-to': 'Garage + lean-to' };
const layTag = (l) => (l.w >= 40 ? 'Clear-span shop' : LAY_TAG[l.group] || 'Garage');
const layWhat = (l) => { const m = l.name.match(/^\S+ (?:with (?:an? )?)?(.+)$/), t = m ? m[1] : l.kicker; return t.charAt(0).toUpperCase() + t.slice(1); };
const layBox = (l) => { const rows = layRows(l).map(([k, p]) => [(k || 'Building only').replace('concrete slab', 'slab'), p]);
  if (rows.length === 1) rows.push(['Building + slab', '']);
  return `<dl class="cprice${rows.length > 2 || rows.some(([k]) => k.length > 16) ? ' cprice--rows' : ''}">${rows.map(([k, p]) => `<div><dt>${k}</dt>${p ? `<dd class="n">${p}</dd>` : '<dd class="is-q">On your quote</dd>'}</div>`).join('')}</dl><p class="cprice__tax">Typical installed price${rows.filter((r) => r[1]).length > 1 ? 's' : ''}, plus tax</p>`; };
const layTicks = (l) => l.spec.filter(([k, v]) => !/^(Building|Floor area)$/.test(k) && v !== 'None').slice(0, 3).map(([k, v]) => `<li><span class="n"><b>${k}:</b> ${v}</span></li>`).join('');
const layCard = (l) => { const href = `/metal-garage-layouts/#${l.id}`, v = l.views[0];
  return `<article class="card laycard${rv}"><a class="card__ph laycard__ph" href="${href}" aria-label="${esc(l.name)}: every view and the full spec"><img src="${v.small}" srcset="${v.small} 640w, ${v.src} 1280w" sizes="(max-width:700px) 100vw, (max-width:1100px) 50vw, 400px" width="640" height="360" alt="${esc(v.alt)}" loading="lazy" decoding="async"><span class="card__tag">${layTag(l)}</span></a><div class="card__bd"><h3 class="card__lock n">${l.w}×${l.l}×${l.h}<span class="sr"> ${esc(l.name.replace(/^\S+ /, ''))}</span></h3><p class="laycard__what n" aria-hidden="true">${layWhat(l)}</p>${layBox(l)}<div class="card__row"><span class="card__area n">${num(l.w * l.l)} sq ft</span><span class="laycard__span n">${l.w}′ clear span</span></div><ul class="bcard__in">${layTicks(l)}</ul><button type="button" class="btn card__btn" data-quote-size="${esc(layQuoteSize(l))}">Price this ${l.noun || 'building'} ${ARROW}</button><a class="card__more" href="${href}">${l.views.length === 3 ? 'See all three views' : 'See this layout'} ${ARROW}</a></div></article>`; };
// Layouts priced after the first set carry their own date (`eff`); the footer names them so every number has its date.
const LAY_LATER = (() => { const by = new Map(); for (const l of LAYOUTS) if (l.eff && l.eff !== LAYOUT_PRICE.effective) { const d = layDate(l); by.set(d, [...(by.get(d) || []), `${l.w}×${l.l}×${l.h}`]); }
  return [...by].map(([d, ns]) => `; the ${ns.length > 1 ? `${ns.slice(0, -1).join(', ')} and ${ns[ns.length - 1]}` : ns[0]} effective ${d}`).join(''); })();
const layFoot = (cls = 'note') => `<p class="${cls}">${PRICE_LINE} Layout prices are for the building, delivered and installed, and every price is plus tax. ${LAYOUT_PRICE.slabRule} ${PRICE_EXTRAS} Layout prices effective ${LAY_DATE}${LAY_LATER}. The pictures are illustrations made from our 3D drawings, not photos of a customer’s job.</p>`;
// A priced building the owner has not sent drawings for yet: shown as a price line, with no picture, until he does.
const layAlso = (g) => (g.also ? `<div class="lay__pr${rv}"><p class="lay__prh">Also priced in this family</p><ul>${g.also.map(([size, what, p]) => `<li><span class="lay__lbl"><b class="n">${size}</b> with ${what}</span><span class="lay__amt"><b class="n">${p}</b> <small>+ tax</small></span></li>`).join('')}</ul><p class="lay__prn">${LAYOUT_PRICE.short} Not a quote: your exact price depends on where the building goes. Effective ${LAY_DATE}. ${new Set(g.also.map(([size]) => size)).size > 1 ? 'Their pictures are' : 'Its picture is'} being drawn.</p><div class="phero__cta">${g.also.every((a) => a[3]) ? g.also.map(([size, , , ins]) => `<button type="button" class="btn" data-quote-size="${esc(`${size.replace(/×/g, 'x')} ${insQuote(ins)}`)}">Price with ${ins.split(',')[0].replace(/^\d+-inch /, '').toLowerCase()} ${ARROW}</button>`).join('') : [...new Set(g.also.map(([size]) => size))].map((size) => `<button type="button" class="btn" data-quote-size="${size.replace(/×/g, 'x')}">Price the ${size} ${ARROW}</button>`).join('')}</div></div>` : '');
const layoutsFor = (slug) => LAYOUTS.filter((l) => l.size === slug);
const sizeLayouts = (s) => { const ls = layoutsFor(s.slug); if (!ls.length) return '';
  return `<section class="sec sec--paper" id="layouts"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Layouts with prices</div><h2>The ${s.w}×${s.l}, laid out another way.</h2></div><p class="lead">Same footprint, different doors, lean-tos or insulation. Each one has its own typical price for the building.</p></div><div class="cards cards--3${ls.length === 1 ? ' cards--solo' : ''}">${ls.map(layCard).join('')}</div>${layFoot('note cards__price')}<p class="lays__all${rv}"><a class="btn btn--ghost" href="/metal-garage-layouts/">See every layout ${ARROW}</a></p></div></section>`; };
// Commercial page: the owner's priced 40-foot-wide layouts, on the same card the size pages use. (Until Dec 21 2026 this page
// showed three older un-priced cards. Owner: "Where … are the prices … you're mirroring the OLD … setup".)
const COM_LAYS = LAYOUTS.filter((l) => l.w >= 40 && l.views && l.views.length).sort((a, b) => a.w - b.w || a.l - b.l || parseInt(a.prices[0][1].replace(/\D/g, ''), 10) - parseInt(b.prices[0][1].replace(/\D/g, ''), 10));
const NUM_WORD = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
const commercialLayouts = () => `<section class="sec sec--paper" id="layouts"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Layouts with prices</div><h2>${NUM_WORD[COM_LAYS.length] || COM_LAYS.length} 40-foot-wide shops, priced.</h2></div><p class="lead">Every one is a clear span with 14-foot walls and 12-foot roll-up doors. Each has its own typical price for the building, delivered and installed.</p></div><div class="cards cards--3">${COM_LAYS.map(layCard).join('')}</div>${layFoot('note cards__price')}<p class="lays__all${rv}"><a class="btn btn--ghost" href="/metal-garage-layouts/">See every layout ${ARROW}</a></p></div></section>`;
const carportSection = () => `<section class="sec sec--paper" id="carport-prices"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Carports with prices</div><h2>Five carports, priced.</h2></div><p class="lead">Every one is a clear span: a row of galvanized steel legs down each side and nothing in the middle. 12-foot legs for trucks and boats, 16-foot legs for campers and equipment.</p></div><div class="lays">${CARPORTS.map((c, i) => layoutBlock({ ...c, noun: 'carport' }, i)).join('')}</div><p class="note lays__foot">${PRICE_LINE} Carport prices are for the carport only, delivered and installed, and every price is plus tax. A concrete slab is a separate line on your written quote. Carport prices effective ${LAY_DATE}. The pictures are illustrations made from our 3D drawings, not photos of a customer’s job.</p></div></section>`;
const barnSection = () => `<section class="sec sec--paper" id="barn-design"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Drawn to size</div><h2>A raised-center barn, from three sides.</h2></div><p class="lead">One of our own raised-center designs. Yours is drawn for your site and priced on a written quote.</p></div><div class="lays">${layoutBlock({ ...BARN_LAYOUT, noun: 'barn' })}</div></div></section>`;

// ---- Type pages ----
// A carport page's opening price: the carport's own price from CARPORTS, in the same typical-price wording as its FAQ.
const carportOpen = (id) => { const c = CARPORTS.find((x) => x.id === id); if (!c) throw new Error('carportOpen: no carport ' + id); return `A ${c.w}×${c.l} carport on ${c.h}-foot legs is typically ${c.prices[0][1]} plus tax, delivered and installed.`; };
for (const t of TYPES) {
  const related = t.sizes.map((sl) => SIZES.find((s) => s.slug === sl)).filter(Boolean);
  add({ path: `/${t.slug}/`, quiz: true, preset: { building_type: t.quiz }, ld: [crumbLD([['Home', '/'], ['Steel buildings', '/steel-buildings/'], [t.name, `/${t.slug}/`]]), faqLD([...t.faq, ...FAQ_CORE.slice(0, 2)])],
    title: `${t.title || t.h1} | Southern Garage Co.`, desc: `${t.h1} from Southern Garage Co.: slab, steel, delivery and install on one invoice. Price locked in writing for 6 months.`, ogImage: t.og || (t.photo ? PHOTOS[t.photo].og || PHOTOS[t.photo].src : undefined),
    body: `${interiorHero({ trail: [['Home', '/'], ['Steel buildings', '/steel-buildings/'], [t.name, `/${t.slug}/`]], h1: t.hero || `${(t.h1[0] + t.h1.slice(1).toLowerCase()).replace(/\brv\b/g, 'RV').replace(/&/g, '&amp;')}.`, lead: t.lead + (t.open ? ` ${openPrice(t.open)}` : '') + (t.openCarport ? ` ${carportOpen(t.openCarport)}` : ''), quiz: true, shot: TYPE_SHOT[t.slug] || '', figure: TYPE_LAY[t.slug] ? TYPE_LAY[t.slug]() : '' })}
<section class="sec"><div class="wrap${t.photo ? ' split' : ''}">${t.photo ? `<div class="${rv.trim()}">${photo(t.photo)}${t.shown ? `<p class="shown"><b class="n">${t.shown[0]}</b><span>${t.shown[1]}</span><span>${t.shown[2]}</span></p>` : ''}</div>` : ''}
<div class="${rv.trim()}"${t.photo ? '' : ' style="max-width:760px"'}><div class="eyebrow">Why steel</div><h2>${t.short === 'Garages' ? 'Built to park, work and last.' : `Built for ${t.short.toLowerCase()}.`}</h2><ul class="checks">${t.why.map((w) => `<li><span>${w}</span></li>`).join('')}</ul></div></div></section>
${t.slug === 'steel-garages' ? `<section class="sec sec--paper"><div class="wrap"><div class="sh sh--pair${rv}"><div><div class="eyebrow">We come to you</div><h2>Metal building builders that come to you.</h2></div><p class="lead">Our own crew builds your metal garage on your property across <a class="lnk" href="/steel-buildings/alabama/">Alabama</a> and <a class="lnk" href="/steel-buildings/tennessee/">Tennessee</a>, and in ${STATES.length - 2} more states. Delivery and install are in the price, and the slab and building go on one quote.</p></div><div class="conds__cta${rv}"><a class="btn" href="#sg-quote">Get my price ${ARROW}</a></div></div></section>` : ''}${t.slug === 'commercial-steel-buildings' ? commercialLayouts() : ''}${t.slug === 'steel-carports' ? carportSection() : ''}${t.slug === 'steel-barns' ? barnSection() : ''}
${related.length ? `<section class="sec sec--dark2"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Popular sizes</div><h2>Common ${t.short.toLowerCase().replace(/s$/, '')} sizes.</h2></div><a class="btn btn--ghost" href="/sizes-and-prices/${KIND_LINK[t.slug] ? `#k-${KIND_LINK[t.slug][0]}` : ''}">${KIND_LINK[t.slug] ? KIND_LINK[t.slug][1] : 'All sizes'} ${ARROW}</a></div><div class="cards cards--3${related.length === 1 ? ' cards--solo' : ''}">${related.map(sizeCard).join('')}${related.length === 1 ? `<article class="card card--ask${rv}"><div><h3>Need a different size?</h3><p>Every building is built to order. Tell us the width and length and we’ll price it.</p></div><a class="btn" href="#sg-quote">Price my size ${ARROW}</a><a class="card__more" href="/sizes-and-prices/">All sizes &amp; prices ${ARROW}</a></article>` : ''}</div>${priceFoot('note cards__price')}<p class="note">Shown in Pewter Gray with a black roof and trim. The images are illustrations of each size.</p></div></section>` : ''}
${insideNumber(true)}${faqSection([...t.faq, ...FAQ_CORE.slice(0, 3)], false, `${t.short} questions, answered.`)}${ctaBand()}` });
}

// ---- Kit or installed ----
// One comparison page for people searching for a kit. We do not sell kits, so there is no Product data here: an article, its questions and the price book.
{
  const KIT_PATH = '/steel-garage-kits/', KIT_TRAIL = [['Home', '/'], ['Steel garages', '/steel-garages/'], ['Kit or installed', KIT_PATH]];
  const KIT_H1 = 'Thinking about a steel garage kit?', KIT_TITLE = 'Steel Garage Kits vs Installed: What You Really Pay';
  const KIT_DESC = 'A steel garage kit is the steel shipped to you to put up yourself. See what a kit price leaves to you, and our typical installed prices with the concrete slab.';
  const KIT_ROWS = [
    ['Unloading the truck', 'You, with your own help and equipment.', 'Our crew.'],
    ['Putting up the frame and panels', 'You, or a crew you find and pay.', 'Our crew. It is in the price.'],
    ['Lifts, ladders and tools', 'Yours to own, borrow or rent.', 'Our crew brings what the install takes.'],
    ['Garage doors and walk-in door', 'Depends on the kit. Ask what is on the truck.', 'Two garage doors and one walk-in door are in our typical prices.'],
    ['The concrete slab', 'Not part of a kit. You hire a concrete contractor.', 'On the same quote as the building, when you want it.'],
    ['Engineer-stamped drawings', 'Depends on the seller. Ask before you pay.', 'An add-on. The standard stamped set is typically $300 to $500.'],
    ['What the price covers', 'The steel and its hardware.', `The building, its doors, delivery and install, in one written quote locked for ${SITE.priceLockMonths} months.`],
  ];
  const KIT_ASK = [
    ['Is delivery to my address in the price?', 'And who unloads the truck when it gets there.'],
    ['Are the garage doors and the walk-in door on the truck?', 'Some kits price them separately.'],
    ['Are the anchors for my slab included?', 'And what slab the building is made to sit on.'],
    ['Are engineer-stamped drawings included?', 'Your permit office may ask for them before you build.'],
    ['What wind and snow rating is the building made for?', 'It has to match your county.'],
    ['What equipment does the install take?', 'A lift is a rental bill if you do not own one.'],
    ['Who do I call if a part is missing or bent?', 'Get the answer in writing.'],
  ];
  const KIT_FAQ = [
    ['What does a steel garage kit leave out?', 'A kit is the steel and its hardware. The rest is left to you: unloading the truck, putting the building up, the lifts and tools, and the concrete slab under it. Some kits also price the garage doors separately. Ask the seller for the full list in writing before you compare prices.'],
    ['Is a kit cheaper than an installed steel garage?', 'The kit number is lower because it covers less. Add the slab, the equipment, the labor and your own time, then compare the totals. Our typical installed prices are on this page so you can do that math.'],
    ['How long does a kit take to put up compared with your crew?', 'That depends on the size, your help and your equipment, so we will not guess at your weekends. With us the install is our crew’s job, not yours, and we tell you the date the steel goes up.'],
    ['Can you install a kit I already bought?', `Our prices and our install are for the buildings we supply. If you already have a kit on the ground, call ${SITE.phone} and we will tell you straight whether we can help.`],
    ['Do you sell steel garage kits?', 'No. We sell the building installed: delivered, put up by our own crew, with the concrete slab on the same quote when you want it.'],
  ];
  add({ path: KIT_PATH, quiz: true, preset: { building_type: 'Garage' },
    ld: [crumbLD(KIT_TRAIL), { '@context': 'https://schema.org', '@type': 'Article', headline: KIT_TITLE, description: KIT_DESC, datePublished: '2026-12-12', dateModified: '2026-12-12', author: { '@type': 'Organization', name: SITE.name }, publisher: { '@type': 'Organization', name: SITE.name, logo: { '@type': 'ImageObject', url: abs('/brand/logo.png') } }, mainEntityOfPage: abs(KIT_PATH), image: abs(PHOTOS.s24x30.src) }, faqLD(KIT_FAQ)],
    title: KIT_TITLE, desc: KIT_DESC, ogImage: PHOTOS.s24x30.src,
    body: `${interiorHero({ trail: KIT_TRAIL, h1: KIT_H1, lead: `A kit is the steel, shipped to you to put up yourself. We do it the other way: we deliver the building, our own crew installs it, and the slab can go on the same quote. ${openPrice('24x30')}`, quiz: true, shot: 's24x30' })}
<section class="sec"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Kit or installed</div><h2>Same steel. Who does the work?</h2></div><p class="lead">A kit price and an installed price are not the same list. Here is the list, line by line.</p></div>
<div class="kvs${rv}"><div class="kvs__h"><span>The job</span><span>With a kit</span><span>With Southern Garage</span></div>${KIT_ROWS.map(([j, k, u]) => `<div class="kvs__r"><b>${j}</b><span><i>With a kit</i>${k}</span><span class="kvs__us"><i>With us</i>${u}</span></div>`).join('')}</div>
<p class="note">The kit column describes kits in general. Every seller is different, so ask yours for the list in writing.</p></div></section>
<section class="sec sec--paper"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Installed prices</div><h2>What installed costs with us.</h2></div><p class="lead">${PRICE_LINE} Put a kit quote next to these and compare the whole job.</p></div>
<div class="${rv.trim()}">${priceTable()}</div>${priceFoot('note cards__price')}</div></section>
<section class="sec"><div class="wrap split"><div class="${rv.trim()}"><div class="eyebrow">Before you buy</div><h2>Seven questions for any kit seller.</h2><p class="lead" style="margin-top:18px">Get these answered in writing and you will know what the kit really costs.</p><ul class="checks">${KIT_ASK.map(([q, why]) => `<li><span><b>${q}</b> ${why}</span></li>`).join('')}</ul></div>
<div class="${rv.trim()}"><div class="eyebrow">Straight talk</div><h2>When a kit is the right call.</h2><p class="lead" style="margin-top:18px">If you have a slab already, a lift, a few people who have put up steel before and the weekends to spare, a kit can work for you.</p><p class="lead" style="margin-top:14px">If you would rather have it delivered and installed in the price by our own crew, with one quote in writing, that is what we do. We deliver and install in ${STATES.length} states, and the slab can go on the same quote.</p><div class="phero__cta" style="margin-top:26px"><a class="btn" href="#sg-quote">Get my installed price ${ARROW}</a><a class="btn btn--ghost" href="/bundles/">See slab + building bundles</a></div></div></div></section>
${faqSection(KIT_FAQ, true, 'Kit questions, answered.')}${ctaBand()}` });
}

const DOOR_RULES = [['Two on the end wall, at most', 'We put no more than two roll-up doors on an end wall. Two doors on the end, with a walk-in door on the side, is the layout on our price list.'],
  ['Three or more go on the long wall', 'A 50-foot side wall takes three 10-foot doors. A 60-foot side wall takes three 12-foot doors. Both leave room for a walk-in door and a window on the same wall.'],
  ['Door height plus 2 feet is the wall', 'A 10-foot door needs a 12-foot wall. A 12-foot door needs a 14-foot wall. The 2 feet above the opening is where the door rolls up.']];

// ---- Size pages ----
// Exact-size studio renders captured from the 3D designer (public/designer/size-<slug>.webp). Only sizes listed here show one.
const SIZE_RENDER = { '30x40': [1000, 500], '30x100': [1000, 500] };
const sizeRender = (s) => { const d = SIZE_RENDER[s.slug]; return d ? `<section class="sec sec--dark2"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">In 3D</div><h2>The ${s.w}×${s.l}, rendered.</h2></div><p class="lead">A ${s.w}′ × ${s.l}′ × ${s.h}′ garage in our 3D designer. Doors, windows and colors are yours to move and change.</p></div>
<div class="win${rv}" style="max-width:1000px;margin-inline:auto"><div class="win__bar"><span>3D building designer · ${s.w}′ W × ${s.l}′ L × ${s.h}′ H</span></div><div class="win__view" style="aspect-ratio:${d[0]}/${d[1]}"><img class="stg__img on" src="/designer/size-${s.slug}.webp" alt="3D rendering of a ${s.w} by ${s.l} foot steel garage with a vertical roof" loading="lazy" decoding="async" width="${d[0]}" height="${d[1]}"></div></div>
<div class="stg__foot${rv}"><p class="note">Captured from our own 3D designer with its starting door layout. Your doors go where you put them.</p><div class="phero__cta"><a class="btn" href="${SITE.designToolUrl}" rel="noopener" target="_blank">Design this size in 3D ${ARROW}</a><button type="button" class="btn btn--ghost" data-quote-size="${esc(widthPreset(s))}">Price this building</button></div></div></div></section>` : ''; };
for (const s of SIZES) {
  const idx = SIZES.indexOf(s), rel = [SIZES[idx - 1], SIZES[idx + 1]].filter(Boolean);
  const pr = priceOf(s.slug);
  const faq = [
    ...(pr ? [[`How much does a ${s.w}x${s.l} metal building cost?`, `${priceSay(s)} ${PRICE_LINE} Prices effective ${PRICE_DATE}.`],
      [`How much does a ${s.w}x${s.l} metal building with a slab cost?`, `${pr.slab} plus tax is the typical price with the concrete slab: the ${sName(s)} building, ${gdoors(s)}, one walk-in door, the slab, delivery and install. ${pr.only} plus tax is the same building without the slab. ${PRICE_LINE}`],
      [`Are delivery, install, permits and plans in the ${s.w}x${s.l} price?`, `Delivery and install are in both prices. ${PRICE_EXTRAS}`]] : []),
    [`Are there posts inside a ${s.w} by ${s.l} steel building?`, `No. It is a clear-span building: the trusses carry the roof across the full ${s.w}-foot width, so all ${num(s.w * s.l)} square feet of floor are open.`],
    [`What size doors come with a ${s.w}×${s.l} building?`, `${s.doors}${s.okDoors ? '' : ' (confirm for this size)'}. More doors, taller doors and different placements are quoted on the same sheet.`],
    ['Is the slab included?', 'You can bundle a 4″ concrete slab with an 8″ × 8″ turn-down footing into the same quote, so the slab and the building are one number.'],
    ...(LAYOUTS.some((l) => l.size === s.slug && l.id.startsWith('three-door')) ? [[`Can a ${s.w}x${s.l} metal building have three garage doors?`, `Yes. Three ${s.h === 14 ? '12′ × 12′' : '10′ × 10′'} roll-up doors go on the ${s.l}-foot side wall, with a walk-in door and a window on the same wall. We put no more than two roll-up doors on the ${s.w}-foot end wall. The three-door layout is typically ${layPriceOf('three-door-' + s.slug)} plus tax for the building, delivered and installed. The slab is quoted separately. ${PRICE_LINE} Price effective ${LAY_DATE}.`]] : []),
  ];
  add({ path: `/steel-buildings/${s.slug}/`, quiz: true, preset: { size: widthPreset(s) }, ld: [crumbLD([['Home', '/'], ['Steel buildings', '/steel-buildings/'], [`${s.w}×${s.l}`, `/steel-buildings/${s.slug}/`]]), faqLD(faq), ...(pr ? [productLD(s)] : [])],
    title: pr ? `${s.w}x${s.l} Metal Building With Slab Cost | Southern Garage Co.` : `${s.w}x${s.l} Steel Garage: Price & Specs | Southern Garage Co.`, ogImage: PHOTOS[s.photo].src,
    desc: pr ? `${s.w}x${s.l} metal building with slab cost: typically ${pr.slab} plus tax, installed. Building only: ${pr.only} plus tax. ${num(s.w * s.l)} sq ft, ${gdoors(s)}.` : `${s.w}′ × ${s.l}′ × ${s.h}′ steel building, ${num(s.w * s.l)} sq ft of clear-span floor. Slab, steel, delivery and install on one invoice. Price locked in writing for 6 months.`,
    body: `${interiorHero({ trail: [['Home', '/'], ['Steel buildings', '/steel-buildings/'], [`${s.w}×${s.l}`, `/steel-buildings/${s.slug}/`]], h1: `${s.w}×${s.l} metal building &amp; steel garage`, lead: pr ? `Typically <b class="n">${pr.only}</b> plus tax building only, or <b class="n">${pr.slab}</b> plus tax with the concrete slab. We come to you. Delivered and installed on your property by our own crew. ${s.use}` : `We come to you. Delivered and installed on your property by our own crew. ${s.use}`, quiz: true, shot: s.photo, self: true })}
${priceSection(s)}<section class="sec"><div class="wrap split split--top"><div class="${rv.trim()}"><div class="eyebrow">Spec sheet</div><h2 class="n">${s.w}′ × ${s.l}′ × ${s.h}′</h2><p class="lead" style="margin-top:18px">${s.label}. ${num(s.w * s.l)} sq ft of floor with no posts in it.</p>${stdFig(s)}<p class="note" style="margin-top:14px">The ${s.w}×${s.l} pictured is in Pewter Gray with a black roof and trim. ${stdViews(s) ? 'The three pictures are illustrations of one building from three corners' : 'The image is an illustration'}; your colors, doors and layout are yours to choose.</p>
<div class="phero__cta"><button type="button" class="btn" data-quote-size="${esc(widthPreset(s))}">Price this building ${ARROW}</button></div></div><div class="${rv.trim()}">
<dl class="kv"><div><dt>Floor area</dt><dd class="n">${num(s.w * s.l)} sq ft</dd></div><div><dt>Clear span</dt><dd class="n">${s.w}′, no interior posts</dd></div><div><dt>Doors in package</dt><dd>${s.okDoors ? s.doors : vf(s.doors)}</dd></div><div><dt>Frame / panels</dt><dd>14-gauge / 29-gauge</dd></div>${s.siding ? `<div><dt>Siding</dt><dd>${s.siding} panels</dd></div>` : ''}<div><dt>Wall height</dt><dd class="n">${s.h}′</dd></div><div><dt>Roof load</dt><dd>${vf('35 PSF standard')}</dd></div></dl>
</div></div></section>
${sizeLayouts(s)}${bundleUpsell(s)}${sizeRender(s)}${reviewsSection()}${s.slug === '30x40' ? insideNumber(false) : ''}
${rel.length ? `<section class="sec sec--dark2"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Compare</div><h2>Next sizes.</h2></div><a class="btn btn--ghost" href="/sizes-and-prices/">All sizes ${ARROW}</a></div><div class="cards cards--3">${rel.map(sizeCard).join('')}</div>${priceFoot('note cards__price')}<p class="note">Shown in Pewter Gray with a black roof and trim. The images are illustrations of each size.</p></div></section>` : ''}
${faqSection(faq, true, `${s.w}×${s.l}: your questions.`)}${alsoSee()}${ctaBand()}` });
}

// ---- Layouts ----
{
  const s50 = SIZES.find((s) => s.slug === '30x50'), s60 = SIZES.find((s) => s.slug === '30x60');
  const P = layPriceOf, ins = layIns(LAYOUTS.find((l) => l.id === 'insulated-30x50'));
  const LAY_FAQ = [
    ['Can a 30x50 metal building have three garage doors?', 'Yes. Three 10′ × 10′ roll-up doors go on the 50-foot side wall, with a walk-in door and a window on the same wall. We put no more than two roll-up doors on the 30-foot end wall.'],
    ['Is a 30x50 metal building big enough for a 3 car garage?', 'Yes. With three 10-foot doors on the long wall, three vehicles each get their own door, and all 1,500 square feet of floor are open because there are no posts inside.'],
    ['How much does a 3 door 30x50 metal garage cost?', `A 30×50×12 with three 10′ × 10′ roll-up doors, a walk-in door and a window on the long wall is typically ${P('three-door-30x50')} plus tax for the building, delivered and installed. The concrete slab is quoted separately. ${PRICE_LINE} Price effective ${LAY_DATE}.`],
    ['How much does a 30x60x14 metal building with three 12x12 doors cost?', `Typically ${P('three-door-30x60')} plus tax for the building, delivered and installed, with a walk-in door and a window on the same wall. The concrete slab is quoted separately. ${PRICE_LINE}`],
    ['How much does a metal garage with a lean-to cost?', `A 30×40×12 garage with a 12×40 open lean-to is typically ${P('lean-to-30x40')} plus tax, and a 30×50×12 with a 12×50 open lean-to is typically ${P('lean-to-30x50')} plus tax. Both are for the building, delivered and installed, with two 10′ × 10′ roll-up doors and a walk-in door. ${PRICE_LINE}`],
    ['How much does an insulated 30x50 metal garage cost?', `A 30×50×12 with two 10′ × 10′ roll-up doors and a walk-in door is typically ${ins[0][1]} plus tax with 2-inch fiberglass insulation on the whole building, or ${ins[1][1]} plus tax with double bubble insulation in the roof only. Both are for the building, delivered and installed. ${PRICE_LINE}`],
    ['What size garage doors fit a 30x60x14 metal building?', 'Up to 12′ × 12′. A 12-foot door needs a 14-foot wall, which leaves 2 feet above the opening for the door to roll up. Three of them fit on the 60-foot side wall.'],
    ['Can I get these layouts in a different color?', 'Yes. Walls, roof, trim and doors are each picked from our color chart, and your choice is written on your quote.'],
    ['Are these photos of real buildings?', 'No. They are illustrations made from our own 3D drawings of each layout, with the same size, wall height, doors and windows. Photos of jobs we have built are in our guides and on our Facebook page.'],
  ];
  const trail = [['Home', '/'], ['Steel buildings', '/steel-buildings/'], ['Layouts', '/metal-garage-layouts/']];
  add({ path: '/metal-garage-layouts/', quiz: true, preset: { size: widthPreset(s50) }, ld: [crumbLD(trail), faqLD(LAY_FAQ)], ogImage: LAYOUTS[0].views[0].src,
    title: '3 Car Metal Garage Layouts, Lean-Tos & Prices | Southern Garage Co.',
    desc: `${LAYOUTS.length} metal building layouts with typical prices: three-door garages, lean-tos, camper bays, insulated garages and walk-in-door buildings. Building only, plus tax.`,
    body: `${interiorHero({ trail, h1: 'Metal garage layouts, with prices.', lead: `${LAYOUTS.length} ways to lay out a steel building. Each one comes from our own 3D drawing and carries a typical price for the building, delivered and installed: three-door garages, lean-tos, camper bays, insulated garages and walk-in-door buildings.`, quiz: true, shot: 's30x50' })}
<section class="sec sec--paper" id="layouts"><div class="wrap"><nav class="laynav${rv}" aria-label="Jump to a kind of layout">${LAYOUT_GROUPS.map((g) => `<a href="#${g.id}">${g.nav}</a>`).join('')}</nav>
${LAYOUT_GROUPS.map((g) => `<div class="laygrp" id="${g.id}"><div class="sh${rv}"><div><div class="eyebrow">Layouts</div><h2>${g.name}.</h2></div><p class="lead">${g.lead}</p></div><div class="lays">${LAYOUTS.filter((l) => l.group === g.id).map((l, i) => layoutBlock(l, i)).join('')}</div>${layAlso(g)}</div>`).join('\n')}
${layFoot('note lays__foot')}</div></section>
<section class="sec sec--paper"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Door rules</div><h2>How we place the doors.</h2></div><p class="lead">Three rules decide where roll-up doors can go. They are why the three-door layouts put the doors on the long wall.</p></div>
<ol class="rules">${DOOR_RULES.map(([h, t], i) => `<li class="rule${rv}"><b class="n" aria-hidden="true">${i + 1}</b><h3>${h}</h3><p>${t}</p></li>`).join('')}</ol><p class="note" style="margin-top:22px">Not sure how tall to go? <a href="/blog/how-tall-should-a-metal-garage-be/" class="o" style="font-weight:800">How tall should a metal garage be →</a></p></div></section>
<section class="sec sec--dark2"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">On the price list</div><h2>The two-door layouts, with typical prices.</h2></div><a class="btn btn--ghost" href="/sizes-and-prices/">All sizes ${ARROW}</a></div><div class="cards cards--3">${[s50, s60, SIZES.find((s) => s.slug === '40x60')].map((s) => sizeCard(s)).join('')}</div>${priceFoot('note cards__price')}<p class="note">Shown in Pewter Gray with a black roof and trim. The images are illustrations of each size.</p></div></section>
${faqSection(LAY_FAQ, true, 'Layouts: your questions.')}${ctaBand()}` });
}

// ---- Sizes & prices ----
// The page is the showcase the owner picked (Dec 19 2026, "Draft 3"): every building we price, tappable by kind. See sizeshow.mjs (SHOW, above).
const SP_FAQ = [['How much does a steel building cost?', `It depends on the size. ${priceSay(SIZES[0])} ${priceSay(SIZES.find((s) => s.slug === '30x40'))} Every building we have a typical price for is on this page. ${PRICE_LINE}`],
  ['What do the two prices include?', `${PRICE_COVERS} Every price is plus tax. ${PRICE_EXTRAS}`],
  ['Why do some buildings not show a slab price?', `Most layouts and all carports are priced for the building or carport alone, delivered and installed, plus tax. The concrete slab is a separate line on your written quote. The ${SIZES.length} standard sizes${LAYOUTS.some((l) => l.slab) ? ` and ${LAYOUTS.filter((l) => l.slab).length === 1 ? `the ${LAYOUTS.find((l) => l.slab).name.split(' ')[0]}` : `${LAYOUTS.filter((l) => l.slab).length} of the layouts`}` : ''} show both prices.`],
  ['Are permits and plans included?', `No. ${PRICE_EXTRAS} Delivery and install are included.`],
  ['Are these sale prices?', `No. They are our typical prices, effective ${PRICE_DATE}. ${PRICE_LINE}`],
  ['What if I need a different size?', 'Every building is built to order. Tell us the width, length and wall height and we will price it.']];
add({ path: '/sizes-and-prices/', quiz: true, ld: [crumbLD([['Home', '/'], ['Sizes & Prices', '/sizes-and-prices/']]), SHOW.ld, faqLD(SP_FAQ)],
  title: 'Metal Building Prices & Sizes | Southern Garage Co.', desc: `${SHOW.n} steel garages, workshops, carports and barns. Typical prices from ${SHOW.lo[0]} plus tax for a ${SHOW.lo[1]}. Tap a building to see its three views and its prices.`,
  body: `${interiorHero({ trail: [['Home', '/'], ['Sizes & Prices', '/sizes-and-prices/']], h1: 'Metal building sizes &amp; real prices.', lead: `24x30 to 30x60 standard sizes, delivered and installed on your property by our own crew. Typical prices run from ${SHOW.lo[0]} for a ${SHOW.lo[1]}${SHOW.lo[2]} to ${SHOW.hi[0]} for a ${SHOW.hi[1]}${SHOW.hi[2]}. Plus tax.`, quiz: true, shot: 's30x50' })}
${SHOW.css}${SHOW.section.replace('</div></section>', `<p class="plinks${rv}"><span>Helpful next:</span><a class="lnk" href="/metal-garage-layouts/">All ${LAYOUTS.length} layouts, with drawings ${ARROW}</a><a class="lnk" href="/blog/how-big-a-steel-garage-do-you-need/">How big a garage you need ${ARROW}</a><a class="lnk" href="/blog/how-much-does-a-steel-garage-cost/">Steel garage cost by size ${ARROW}</a></p></div></section>`)}
${threeD()}${insideNumber(true)}${quoteCheck()}${faqSection(SP_FAQ, true, 'Prices: your questions.')}${ctaBand()}${SHOW.js}` });

// ---- How it's built ----
const specs = [['What does “gauge” mean?', FAQ_CORE[0][1]], ['What is a clear-span building?', FAQ_CORE[1][1]], ['What’s a turn-down footing?', FAQ_CORE[2][1]], ['Regular, A-frame or vertical roof?', FAQ_CORE[3][1]],
  ['How much snow or wind can it take?', `Standard is a ${vf('35 PSF')} roof load, built to ${vf('145 mph wind')} ratings per the current site. Tell us your ZIP and we confirm what your site requires. Engineer-stamped drawings are an add-on, and drawings made for your exact site are quoted per job.`]];
add({ path: '/how-its-built/', quiz: true, ld: [crumbLD([['Home', '/'], ['How it’s built', '/how-its-built/']]), faqLD(specs.slice(0, 4))],
  title: 'How Our Steel Buildings Are Built | Southern Garage Co.', desc: 'Slab, footing, frame, trusses, panels and doors, how a Southern Garage steel building goes together, and what is inside the number.',
  body: `${interiorHero({ trail: [['Home', '/'], ['How it’s built', '/how-its-built/']], h1: 'How it’s built.', lead: 'From the footing up: slab, frame, trusses, panels and doors, and exactly what is inside your number.', quiz: true, shot: 's30x40' })}${insideNumber(true)}${processSection(false)}${faqSection(specs, false, 'The specs, in plain English.')}${ctaBand()}` });

// ---- Financing ----
add({ path: '/financing/', ld: [crumbLD([['Home', '/'], ['Financing', '/financing/']])], title: 'Steel Building Financing with Hearth | Southern Garage Co.', desc: 'Pay monthly for your steel building with Hearth. Estimate your payment here, then check your options in about 60 seconds. No impact to your credit score.',
  body: `${interiorHero({ trail: [['Home', '/'], ['Financing', '/financing/']], h1: 'Financing with Hearth.', lead: 'We come to you. Delivered and installed on your property by our own crew. You get the full price first, then the monthly payment. Financing is arranged through Hearth, on approved credit.', cta: `<a class="btn" href="#payment">See my payment ${ARROW}</a>`, strip: true })}
${financeCalc({ steps: true })}<section class="sec sec--paper"><div class="wrap"><div class="sh sh--pair${rv}"><div><div class="eyebrow">Another way to pay</div><h2>Rent-to-own and monthly payments.</h2></div><p class="lead">Ask about rent-to-own and monthly payment options on your metal building or garage. Either way you get the full price in writing first, and your building is delivered and installed in the price by our own crew.</p></div><div class="conds__cta${rv}"><a class="btn" href="/rent-to-own/">See rent-to-own ${ARROW}</a></div></div></section><section class="sec"><div class="wrap"><div class="sh"><div><div class="eyebrow">How payment works</div><h2>When you pay.</h2></div></div><dl class="kvc${rv}"><div><dt><span class="ict">${BI.lock}</span>Before you order</dt><dd>${nbs(`Price locked ${SITE.priceLockMonths} months`)}, in writing</dd></div><div><dt><span class="ict">${LI.invoice}</span>To order</dt><dd>${vf('10–17% deposit')}</dd></div><div><dt><span class="ict">${LI.paid}</span>Once installed</dt><dd>${vf('Final payment')}</dd></div></dl><div class="conds__cta${rv}"><a class="btn" href="/#sg-quote">Get my price ${ARROW}</a></div>${todo('Deposit and payment-timing terms are from the current site’s contact page, confirm before publishing.', (x) => `<p class="note">${x}</p>`)}</div></section>${ctaBand()}` });

// ---- Service areas ----
add({ path: '/service-areas/', quiz: false, ld: [crumbLD([['Home', '/'], ['Service areas', '/service-areas/']])], title: 'Steel Building Service Areas | Southern Garage Co.', desc: `Southern Garage delivers and installs custom steel buildings in ${STATES.length} states, from Texas to the Carolinas. Check your ZIP.`,
  body: `${interiorHero({ trail: [['Home', '/'], ['Service areas', '/service-areas/']], h1: 'Where we install.', lead: `We deliver and install steel buildings in ${STATES.length} states. Pick yours on the map, or type your ZIP to find out for sure.` })}${coverageMap({ h: 'Pick your state.', eyebrow: 'Coverage map' }).replace('sec sec--dark2 cov', 'sec cov')}
<section class="sec sec--dark2"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">State by state</div><h2>What changes where you build.</h2></div><p class="lead">Wind, snow, ground and permit rules are different in every state. Pick yours.</p></div>
${REGIONS.map(([n, slugs]) => `<h3 class="stdir__h${rv}">${n}</h3><div class="stdir">${slugs.map((sl) => { const st = stateBySlug(sl); return `<a class="stcard${rv}" id="${st.slug}" href="/steel-buildings/${st.slug}/"><b class="n">${st.ab}</b><h4>${st.name}</h4><p>${STATE_INFO[st.slug].blurb}</p><i>${st.name} steel buildings ${ARROW}</i></a>`; }).join('')}</div>`).join('')}</div></section>${ctaBand()}` });

// ---- City pages: one per city in src/localdata.json. County, permit notes and nearby towns are that city's own;
// where a real job is on record (proof.mjs), the page leads with it. ----
const JOB_CITY = { 'georgia/athens': 'in', 'alabama/huntsville': 'near' };
const COND_IC = { Wind: LI.wind, Snow: LI.snow, Ice: LI.ice, Ground: LI.ground, Moisture: LI.moisture, Terrain: LI.terrain, Seismic: LI.seismic, Hail: LI.hail, Storms: LI.storms, Heat: LI.heat, Flood: LI.flood, Slab: BI.slab, 'One invoice': LI.invoice, 'One layout': LI.layout, 'One answer': LI.answer };
// The one sentence in a row that asks the buyer for something ("Tell us your county ...") is set bold.
const doBold = (p) => p.replace(/[^.!?]+[.!?]+/g, (m) => (/\b(tell us|ask about|add insulation|plan on insulation|insulate (it )?when|check your flood zone|look up your zone|pick the building spot|worth settling|worth pricing|get the grading looked at)\b/i.test(m) ? m.replace(/^(\s*)([\s\S]*)$/, '$1<b>$2</b>') : m));
const condRows = (conds) => `<div class="conds">${conds.map(([tag, h, p], i) => `<article class="cond${rv}">${COND_IC[tag] ? `<span class="cond__ic ict">${COND_IC[tag]}</span>` : `<span class="cond__n n">${String(i + 1).padStart(2, '0')}</span>`}<span class="cond__tag">${tag}</span><div class="cond__bd"><h3>${h}</h3><p>${nbs(doBold(p))}</p></div></article>`).join('')}</div>`;
const permitBlock = (place, code) => `<section class="sec sec--paper"><div class="wrap split"><div class="${rv.trim()}"><div class="eyebrow">Permits</div><h2>Permits in ${place}.</h2><p class="lead" style="margin-top:18px">${code}</p></div><div class="${rv.trim()}"><ul class="checks" style="margin-top:0"><li><span><b>Engineer-stamped drawings, typically $300 to $500.</b> The standard stamped set for your building, and the one to take to your permit office.</span></li><li><span><b>Site-specific drawings, quoted per job.</b> If the office wants drawings made for your exact site, that is a separate set and we price it for you.</span></li><li><span><b>Ask before you order.</b> Setbacks, size limits and inspections are set locally, and a five-minute call settles them.</span></li><li><span><b>Call 811 before anyone digs.</b> Utility lines get marked for free before slab work starts.</span></li></ul><a class="btn btn--ghost" style="margin-top:26px" href="/blog/steel-building-permits/">Permit questions ${ARROW}</a></div></div></section>`;
const serviceLD = (name, type, path, geo) => ({ '@context': 'https://schema.org', '@type': 'Service', serviceType: 'Steel building sales, concrete slab and installation', name: `Steel buildings in ${name}`, url: abs(path), provider: { '@id': abs('/#business') }, areaServed: { '@type': type, name, ...(geo ? { geo: { '@type': 'GeoCoordinates', latitude: geo[0], longitude: geo[1] } } : {}) } });
const r0 = (n) => Math.round(n);
const stat = (v, unit, label) => `<div class="stat"><b class="n"><span data-count="${v}">${v}</span>${unit ? `<small>${unit}</small>` : ''}</b><span>${label}</span></div>`;

// ---- Town numbers: src/towndata.json. Wind and snow are the ASCE 7-16 map values at each town's coordinates (ASCE Hazard
// Tool map services). Permit-office facts are added to that file only after each quote is found again on its official page. ----
const TOWN = JSON.parse(readFileSync(new URL('./towndata.json', import.meta.url), 'utf8'));
// What people in each town search for, by building type (src/demand.json, built from Search Atlas keyword lookups by tools
// outside the repo). It only decides which extra questions a town page answers. No search number is shown on the site.
const DEMAND = JSON.parse(readFileSync(new URL('./demand.json', import.meta.url), 'utf8'));
const ASCE_URL = 'https://ascehazardtool.org/';
// Our own delivered jobs, from the owner's order records (src/townjobs.json). Size, type, county and month only: never a name, address or price.
// The section appears only where a real record exists. An empty file means no page shows it.
const TJOBS = JSON.parse(readFileSync(new URL('./townjobs.json', import.meta.url), 'utf8'));
const MONS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const jobWhen = (m) => `${MONS[+m.split('-')[1] - 1]} ${m.split('-')[0]}`;
const jobRows = (rows) => `<div class="ttab ttab--jobs${rv}">${[...rows].sort((a, b) => (a.month < b.month ? 1 : -1)).slice(0, 12).map((j) => `<div class="ttab__r"><b>${esc(j.size.replace(/x/gi, '×'))} ${esc(j.type.toLowerCase())}</b><span>${j.slab ? 'Slab and building' : 'Building'}${(j.extras || []).length ? `, ${esc(list(j.extras))}` : ''}</span><span>${esc(j.county)} County</span><span class="n">${jobWhen(j.month)}</span></div>`).join('')}</div>`;
const jobsSection = (rows, h, where) => (rows.length ? `<section class="sec"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Our jobs</div><h2>${h}</h2></div><p class="lead">From our own order records: ${rows.length} ${rows.length === 1 ? 'building' : 'buildings'} delivered in ${where}. No customer details are shown.</p></div>${jobRows(rows)}</div></section>` : '');
function localLoads(p, t) { const fig = (f) => /\d\s?(mph|miles per hour|psf|pounds|lbs|inch)/i.test(f.claim); return [...(t.facts || []).filter((f) => ['wind_speed', 'snow_load', 'frost_depth'].includes(f.topic) && fig(f)), ...(TOWN._states[p.st] || []).filter((f) => ['wind_speed', 'snow_load'].includes(f.topic) && fig(f))]; }
const snowLine = (t) => (t.snowCase ? 'set locally' : `${t.snow} psf`);
// Who issues the permit. Each half is said only when that office passed the check (town data): a city office we verified, a county building office we verified.
// Where the county office is not verified, the page does not say the county issues permits: some counties have no permit office at all.
const JOINT_OFFICE = /County|Metro|Consolidated|Vanderburgh|Lexington-Fayette/;
// "Oklahoma City limits", not "Oklahoma City city limits".
const cityLim = (p) => (/ City$/.test(p.name) ? `${p.name} limits` : `${p.name} city limits`);
const countyBuilds = (t) => !!t.county && !/floodplain/i.test(t.county.name);
const permitArea = (p, t) => {
  if (p.independent) return `${p.name} is an independent city, so the city runs its own permits.`;
  const ask = `ask ${p.countyShort} what applies to your address`;
  if (t.office && JOINT_OFFICE.test(t.office.name)) return `${p.name} permits go through the office named below. Outside city limits, ${ask}.`;
  if (t.office) return `Inside ${cityLim(p)} the city issues the permit. Outside them, ${countyBuilds(t) ? `${p.countyShort} does.` : `${ask}.`}`;
  if (countyBuilds(t)) return `Outside ${cityLim(p)}, ${p.countyShort} issues the permit. Inside them, check with the city.`;
  return `The office depends on whether the address is inside ${cityLim(p)}. Confirm it before you order.`; };
const townCards = (p, t) => `<div class="twn__grid${rv}"><div class="twn__card"><span class="twn__lab">Code wind speed</span><b class="twn__n n">${t.wind}<small>mph</small></b><p class="twn__sub">The ASCE 7-16 map value at ${p.name} for a standard building. Farm and storage-only buildings: ${t.windI} mph.</p></div>
<div class="twn__card"><span class="twn__lab">Ground snow load</span>${t.snowCase ? `<b class="twn__n twn__n--txt">Set locally</b><p class="twn__sub">${p.name} is in a case-study area on the snow map, so the permit office gives the number.</p>` : `<b class="twn__n n">${t.snow}<small>psf</small></b><p class="twn__sub">${t.snow === 0 ? `No design snow load on the map at ${p.name}. Wind sizes the frame here.` : `Pounds of snow per square foot the roof is designed around in ${p.name}${t.snowElev ? `, up to ${num(t.snowElev)} ft of elevation` : ''}.`}</p>`}</div>
<div class="twn__card"><span class="twn__lab">Permit area</span><b class="twn__n twn__n--txt">${p.independent ? `City of ${p.name}` : p.countyShort}</b><p class="twn__sub">${permitArea(p, t)}</p></div></div>
<p class="twn__src${rv}">Wind and snow are the ASCE 7-16 map values at ${p.name}, from the <a href="${ASCE_URL}" rel="noopener" target="_blank">ASCE Hazard Tool</a> data, checked ${TOWN._checked}. Your permit office confirms the numbers for your address. <a href="/blog/metal-building-wind-and-snow-loads/">Compare all ${Object.keys(TOWN).filter((k) => !k.startsWith('_')).length} towns.</a></p>${localLoads(p, t).length ? `<div class="twn__loc${rv}"><span class="twn__lab">Published by the local office</span>${localLoads(p, t).map((f) => `<p>${esc(dot(f.claim))} <a href="${esc(f.url)}" rel="noopener nofollow" target="_blank">Source</a></p>`).join('')}<p class="twn__locn">Where the office’s figure and the map differ, the office’s figure governs.</p></div>` : ''}`;
// ---- Town numbers, four layouts (SG_TOWN=1..4). Every figure is the town's own: the ASCE map, the USGS ground elevation
// (tools/elevation.py) and the straight-line distance from our base, worked out from the two sets of coordinates. ----
const TOWN_STYLE = process.env.SG_TOWN || '4';
const TOWN_KEYS = Object.keys(TOWN).filter((k) => !k.startsWith('_'));
const WINDS = TOWN_KEYS.map((k) => TOWN[k].wind), W_MIN = Math.min(...WINDS), W_MAX = Math.max(...WINDS);
const S_MAX = Math.max(...TOWN_KEYS.filter((k) => !TOWN[k].snowCase).map((k) => TOWN[k].snow)), ELEVS = TOWN_KEYS.filter((k) => TOWN[k].elev != null).map((k) => TOWN[k].elev), E_MIN = Math.min(...ELEVS), E_MAX = Math.max(...ELEVS);
const COMPASS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
const fromBase = (p) => { const r = Math.PI / 180, x = (p.lon - HQ.lon) * r * Math.cos(((p.lat + HQ.lat) / 2) * r), y = (p.lat - HQ.lat) * r; return { mi: Math.round((3958.8 * Math.hypot(x, y)) / 5) * 5, dir: COMPASS[Math.round((((Math.atan2(x, y) / r) + 360) % 360) / 45) % 8] }; };
// The covered towns nearest to this one (any state), with the straight-line distance and direction from this town.
const nearestCovered = (p, k = 4) => PLACES.filter((x) => x.key !== p.key).map((x) => { const r = Math.PI / 180, dx = (x.lon - p.lon) * r * Math.cos(((p.lat + x.lat) / 2) * r), dy = (x.lat - p.lat) * r; return { x, mi: Math.round(3958.8 * Math.hypot(dx, dy)), dir: COMPASS[Math.round((((Math.atan2(dx, dy) / r) + 360) % 360) / 45) % 8] }; }).sort((m, n) => m.mi - n.mi).slice(0, k);
const townCompare = (p, t) => { const rows = nearestCovered(p, 5); const el = (tt) => (tt.elev != null ? `${num(tt.elev)} ft` : '');
  return `<div class="tcmp${rv}"><h3 class="tcmp__h">${p.name} next to the nearest towns we cover.</h3><div class="ttab ttab--cmp"><div class="ttab__h"><span>Town</span><span>From ${p.name}</span><span>Wind</span><span>Snow</span><span>Elevation</span><span></span></div>
<div class="ttab__r ttab__r--me"><b>${p.name}</b><span>This page</span><span class="n">${t.wind} mph</span><span class="n">${snowLine(t)}</span><span class="n">${el(t)}</span><i></i></div>${rows.map(({ x, mi, dir }) => `<a class="ttab__r" href="${x.path}"><b>${x.name}${x.st !== p.st ? `, ${x.ab}` : ''}</b><span><span class="n">${num(mi)} mi</span> ${dir}</span><span class="n">${TOWN[x.key].wind} mph</span><span class="n">${snowLine(TOWN[x.key])}</span><span class="n">${el(TOWN[x.key])}</span><i>${ARROW}</i></a>`).join('')}</div>
<p class="twn__src">Straight-line miles between town centers. Wind and snow are ASCE 7-16 map values, and elevation is from the U.S. Geological Survey. Tap a town for its snow load, elevation, permit office and rules.</p></div>`; };
const baseName = (p) => (p.st === HQ.st ? HQ.name : `${HQ.name}, Alabama`);
const windRank = (t) => { const below = WINDS.filter((w) => w < t.wind).length, n = WINDS.length; const tie = WINDS.filter((w) => w === W_MIN).length - 1; return t.wind === W_MIN ? (tie ? `the lowest figure among the ${n} towns we cover, shared with ${tie} other${tie > 1 ? 's' : ''}` : `the lowest figure among the ${n} towns we cover`) : below >= n * 0.85 ? `one of the highest among the ${n} towns we cover` : below < n * 0.25 ? `near the low end of the ${n} towns we cover` : `higher than ${below} of the ${n} towns we cover`; };
const townBrief = (p, t, noDist) => { const d = fromBase(p);
  return [p.key === HQ.key ? `${p.name} is home${noDist ? '' : `. Our base is at ${SITE.street}`}.` : noDist ? `${p.inCounty}.` : `${p.inCounty}, about ${num(d.mi)} miles ${d.dir} of our base in ${baseName(p)}.`,
    `The wind map puts it at ${t.wind} mph, ${windRank(t)}.`,
    t.snowCase ? 'The snow map gives no single number here, so the permit office sets it.' : t.snow === 0 ? `There is no snow load on the map${t.elev != null ? `, and the ground sits about ${num(t.elev)} ft above sea level` : ''}.` : `Ground snow is ${t.snow} psf${t.elev != null ? `, on ground about ${num(t.elev)} ft above sea level` : ''}.`].join(' '); };
const townSrc = (p, t) => `<p class="twn__src${rv}" data-brand>Sources, checked ${TOWN._checked}. Wind and snow map values: <a href="${ASCE_URL}" rel="noopener" target="_blank">ASCE 7-16 Hazard Tool</a>, Risk Category II.${t.elev != null ? ' Elevation: <a href="https://apps.nationalmap.gov/epqs/" rel="noopener" target="_blank">U.S. Geological Survey</a>.' : ''} Rain and freezing nights: <a href="https://www.ncei.noaa.gov/products/land-based-station/us-climate-normals" rel="noopener" target="_blank">NOAA 1991 to 2020 normals</a>.${p.key === HQ.key ? '' : ' Road miles: the driving route on <a href="https://www.openstreetmap.org/" rel="noopener" target="_blank">OpenStreetMap</a> road data.'} Your permit office confirms the figures for your address. <a href="/blog/metal-building-wind-and-snow-loads/">Compare all ${TOWN_KEYS.length} towns.</a></p>`;
const tcWind = (p, t) => `<div class="twn__card"><span class="twn__lab">Code wind speed</span><b class="twn__n n">${t.wind}<small>mph</small></b><p class="twn__sub">The ASCE 7-16 map value at ${p.name} for a standard building. Farm and storage-only buildings: ${t.windI} mph.</p></div>`;
const tcSnow = (p, t) => `<div class="twn__card"><span class="twn__lab">Ground snow load</span>${t.snowCase ? `<b class="twn__n twn__n--txt">Set locally</b><p class="twn__sub">${p.name} is in a case-study area on the snow map, so the permit office gives the number.</p>` : `<b class="twn__n n">${t.snow}<small>psf</small></b><p class="twn__sub">${t.snow === 0 ? `No design snow load on the map at ${p.name}. Wind sizes the frame here.` : `Pounds of snow per square foot the roof is designed around in ${p.name}${t.snowElev ? `, up to ${num(t.snowElev)} ft of elevation` : ''}.`}</p>`}</div>`;
const tcArea = (p, t) => `<div class="twn__card"><span class="twn__lab">Permit area</span><b class="twn__n twn__n--txt">${p.independent ? `City of ${p.name}` : p.countyShort}</b><p class="twn__sub">${permitArea(p, t)}</p></div>`;
const tcElev = (p, t) => (t.elev == null ? '' : `<div class="twn__card"><span class="twn__lab">Ground elevation</span><b class="twn__n n">${num(t.elev)}<small>ft</small></b><p class="twn__sub">Above sea level at ${p.name}.${t.snowElev && t.snow ? ` The snow number covers sites up to ${num(t.snowElev)} ft.` : ''}</p></div>`);
const tcBase = (p) => { const d = fromBase(p); return p.key === HQ.key ? `<div class="twn__card"><span class="twn__lab">From our base</span><b class="twn__n twn__n--txt">Home</b><p class="twn__sub">Our base is at ${SITE.street}, ${p.name}.</p></div>` : `<div class="twn__card"><span class="twn__lab">From our base</span><b class="twn__n n">${num(d.mi)}<small>mi</small></b><p class="twn__sub">${d.dir[0].toUpperCase() + d.dir.slice(1)} of ${baseName(p)}, in a straight line.</p></div>`; };
const gauge = (v, lo, hi, unit) => { const x = Math.max(0, Math.min(100, ((v - lo) / (hi - lo || 1)) * 100)).toFixed(1); return `<div class="tga__bar" aria-hidden="true"><b style="width:${x}%"></b><i style="left:${x}%;transform:translate(-${x}%,-50%)"></i></div><div class="tga__ends" data-brand><span>Lowest <span class="n">${num(lo)}</span>${unit}</span><span>Highest <span class="n">${num(hi)}</span>${unit}</span></div>`; };
// ---- Town Page Standard v2. The figure the local office publishes (when it publishes one) and the ASCE 7-16 map value, next to our wind rating;
// road miles from the yard; the price anchor as a brand block. Anything marked data-brand is the same on every town page on purpose.
const RATED = 145, W_TOP = Math.max(W_MAX, RATED);   // 145 mph is the one wind rating on the Claims Ledger
const ANCHOR = SIZES.find((s) => s.slug === '30x35'), ANCHOR_P = priceOf('30x35');
const WARRANTY = '15-year manufacturer-backed warranty';
const Cap = (s) => s[0].toUpperCase() + s.slice(1);
const pubFacts = (p, t) => [...(t.facts || []).map((f) => ({ f, who: 'the local office' })), ...(TOWN._states[p.st] || []).map((f) => ({ f, who: 'the state code' }))];
// A wind or ground-snow figure read out of a sourced fact. The fact itself is linked next to the number.
// When one fact prints more than one figure (two risk categories, or an old and a new basis), the higher one is used.
const OUTSIDE = /outside (?:the )?(?:[A-Z][\w.’'-]+ ){0,3}(?:city|town) limits|unincorporated/i;
const COUNTY_LED = /^(?:In unincorporated |The )?(?:[A-Z][\w.]+ ){1,2}County\b/;
// Who published it: the state code, the town's own office, or the county office (with the "outside city limits" scope when the fact states one).
const pubWho = (f, who) => who !== 'the local office' ? { who, scope: '', local: false } : { who: OUTSIDE.test(f.claim) || COUNTY_LED.test(f.claim) ? 'the county office' : who, scope: OUTSIDE.test(f.claim) ? ' for land outside city limits' : '', local: true };
// A standard garage is Risk Category II, so that figure is used when the fact names it. Otherwise the highest printed figure.
const officeWind = (p, t) => { for (const { f, who } of pubFacts(p, t)) { if (!/wind/i.test(f.claim)) continue; const c2 = f.claim.match(/(\d{2,3})\s?mph(?: ultimate)? for Risk Category II\b(?!I)/); const all = [...f.claim.matchAll(/(\d{2,3})\s?(?:mph|miles per hour)/gi)].map((m) => +m[1]); const m = f.claim.match(/wind (?:design )?speed (?:of|is) (\d{2,3})\b/i); const v = c2 ? +c2[1] : all.length ? Math.max(...all) : m ? +m[1] : 0; if (v) return { v, f, ...pubWho(f, who) }; } return null; };
const officeSnow = (p, t) => { for (const { f, who } of pubFacts(p, t)) { const m = f.claim.match(/ground snow load[^.\d]{0,24}?(\d{1,3})\b/i) || f.claim.match(/(\d{1,3})\s?(?:psf|pounds per square foot)\s+ground snow load/i); if (m) return { v: +m[1], f, ...pubWho(f, who) }; } return null; };
const windReq = (p, t) => { const o = officeWind(p, t); return { o, map: t.wind, head: o ? o.v : t.wind, top: Math.max(t.wind, o ? o.v : 0) }; };
const over = (p, t) => windReq(p, t).top > RATED;
const srcA = (x) => `<a href="${esc(x.f.url)}" rel="noopener nofollow" target="_blank">source</a>`;
const codeSay = (p, t, link = true) => { const { o, map, top } = windReq(p, t);
  const figs = o ? `${Cap(o.who)} publishes ${o.v} mph${o.scope} and the ASCE 7-16 map reads ${map} mph.` : `The ASCE 7-16 map reads ${map} mph at ${p.name} for a standard building.`;
  return top > RATED ? `${figs} That is above our standard ${RATED} mph wind rating. Your building has to be engineered for ${top} mph, so call ${link ? `<a href="${SITE.phoneHref}">${SITE.phone}</a>` : SITE.phone} before you compare prices.` : `${figs} <span data-brand>Our buildings carry a ${RATED} mph wind rating.</span>`; };
const roadSay = (p, t) => (p.key === HQ.key ? `Our yard is at ${SITE.street} in ${p.name}.` : `${p.name} is ${num(t.drive)} miles by road from our yard in ${baseName(p)}. <span data-brand>${DELIVERY}</span>`);
const overPrice = (p) => `These typical prices are for our standard ${RATED} mph building. ${p.name}’s figure is higher, so your price is quoted for your address.`;
const trustLine = () => `<p class="t2__trust${rv}" data-brand><span>Price locked in writing for ${SITE.priceLockMonths} months</span><span>${Cap(WARRANTY)}</span><span>${RATING.value} stars, ${RATING.count} Google reviews</span><a href="/sizes-and-prices/">All ${SIZES.length} sizes</a><a href="/bundles/">Slab bundles</a></p>`;
const telA = (o) => (o.phone ? `, <a href="${telHref(o.phone)}">${telFmt(o.phone)}</a>` : '');
// Who issues the permit, with the office named. Same rules as permitArea: a half is said only when that office passed the check.
const whoIssues = (p, t) => { if (!t.office && !countyBuilds(t)) return permitArea(p, t);
  if (p.independent) return `${t.office ? `${esc(t.office.name)}${telA(t.office)}. ` : ''}${p.name} is an independent city and runs its own permits.`;
  const ask = `ask ${p.countyShort} what applies to your address`;
  if (t.office && JOINT_OFFICE.test(t.office.name)) return `${esc(t.office.name)}${telA(t.office)}. Outside city limits, ${ask}.`;
  if (t.office) return `Inside ${cityLim(p)}: ${esc(t.office.name)}${telA(t.office)}. Outside them: ${countyBuilds(t) ? `${esc(t.county.name)}${telA(t.county)}` : ask}.`;
  return `Outside ${cityLim(p)}: ${esc(t.county.name)}${telA(t.county)}. Inside them, check with the city.`; };
const ANS = (p, t) => [[`Will it meet ${p.name}’s code?`, codeSay(p, t)], [`Who issues the permit in ${p.name}?`, whoIssues(p, t)]];
const ansTiles = (p, t) => ANS(p, t).map(([q, a], i) => `<article class="t2a__it"><span class="t2a__n n">0${i + 1}</span><h3>${q}</h3><p>${a}</p></article>`).join('');
const pct = (v, lo, hi) => Math.max(0, Math.min(100, ((v - lo) / (hi - lo || 1)) * 100)).toFixed(1);
const gaugeR = (p, t) => { const x = pct(t.wind, W_MIN, W_TOP), r = pct(RATED, W_MIN, W_TOP); return `<div class="tga__bar" aria-hidden="true"><b style="width:${x}%"></b><u style="left:${r}%"></u><i style="left:${x}%;transform:translate(-${x}%,-50%)"></i></div><div class="tga__ends" data-brand><span>Lowest <span class="n">${num(W_MIN)}</span> mph</span><span>Highest <span class="n">${num(W_TOP)}</span> mph</span></div><p class="tga__key"><span><i></i>${p.name}</span><span><u></u>Our rating</span></p>`; };
const duel = (p, t) => { const { o, map, top } = windReq(p, t);
  return `<div class="t2d"><div class="t2d__side"><span class="twn__lab">Local code requirement</span><b class="twn__n n">${o ? o.v : map}<small>mph</small></b><p class="twn__sub">${o ? `${Cap(o.who)}’s published figure${o.scope} (${srcA(o)}). ASCE 7-16 map: ${map} mph.` : `ASCE 7-16 map, standard building. Farm and storage-only: ${t.windI} mph.`}</p></div><div class="t2d__side"><span class="twn__lab" data-brand>Our wind rating</span><b class="twn__n n" data-brand>${RATED}<small>mph</small></b><p class="twn__sub">${top > RATED ? `Below ${p.name}’s figure. Call before you compare prices.` : top === RATED ? `The same as ${p.name}’s figure.` : o ? 'Above both figures.' : `Above ${p.name}’s figure.`}</p></div></div>`; };
const priceBand = (p, t) => `<div class="t2p" data-brand><span class="twn__lab">Typical installed price</span><p>${over(p, t) ? overPrice(p) : `A ${sName(ANCHOR)} with ${gdoors(ANCHOR)} and one walk-in door, delivered and installed.`}</p><div class="t2p__n"><b class="n">${ANCHOR_P.only}</b><small>building only, plus tax</small></div><div class="t2p__n"><b class="n">${ANCHOR_P.slab}</b><small>with the slab, plus tax</small></div><a class="btn" href="#sg-quote">Get my price ${ARROW}</a></div>`;
const windCount = (t) => { const n = WINDS.length, below = WINDS.filter((w) => w < t.wind).length, above = WINDS.filter((w) => w > t.wind).length; return below === 0 ? `No town we cover has a lower map wind speed` : above === 0 ? `No town we cover has a higher map wind speed` : below <= above ? `${below} of our ${n} towns sit lower on the wind map` : `${above} of our ${n} towns sit higher on the wind map`; };
const townHead = (p, t) => { const { head, top } = windReq(p, t), os = officeSnow(p, t), sn = t.snowCase ? null : os ? os.v : t.snow;
  return top >= 130 ? `${p.name} is a ${top} mph wind zone.` : sn == null ? `${p.name}: ${head} mph wind. Snow load set locally.` : sn ? `${p.name}: ${head} mph wind, ${sn} psf snow.` : `${p.name}: ${head} mph wind, no snow load.`; };
const townDeck = (p, t) => `${p.inCounty}. ${windCount(t)}.`;
const pourSay = (p) => { const rain = r0(p.normals.rain.reduce((a, b) => a + b, 0)), frz = r0(p.normals.frzNights.reduce((a, b) => a + (b || 0), 0));
  return `<div class="tga__row tga__row--two"><div><span class="twn__lab">Rain a year</span><b class="twn__n n">${rain}<small>in</small></b></div><div><span class="twn__lab">Freezing nights a year</span><b class="twn__n n">${frz}</b></div><p class="twn__sub">NOAA 30-year normals near ${p.name}. ${frz >= 60 ? 'Slab pours are planned around the cold months.' : frz >= 15 ? 'Winter slab pours get scheduled around cold snaps.' : 'Concrete can go down in nearly any month.'}</p></div>`; };
const townNumbers = (p, t) => {
  if (TOWN_STYLE === '2') { const d = fromBase(p), row = (k, v, u, n) => `<div><dt>${k}</dt><dd><b class="n">${v}${u ? `<small>${u}</small>` : ''}</b><span>${n}</span></dd></div>`;
    return `<div class="tsp${rv}"><div class="tsp__say"><p>${townBrief(p, t)}</p><p><b>Who issues the permit.</b> ${permitArea(p, t)}</p></div><dl class="tsp__dl">${row('Code wind speed', t.wind, 'mph', `Standard building. Farm and storage-only: ${t.windI} mph.`)}${t.snowCase ? row('Ground snow load', 'Set locally', '', 'The permit office gives the number.') : row('Ground snow load', t.snow, 'psf', t.snow === 0 ? 'Wind sizes the frame here.' : `What the roof is designed around${t.snowElev ? `, up to ${num(t.snowElev)} ft` : ''}.`)}${t.elev != null ? row('Ground elevation', num(t.elev), 'ft', 'Above sea level.') : ''}${p.key === HQ.key ? '' : row('From our base', num(d.mi), 'mi', `${d.dir[0].toUpperCase() + d.dir.slice(1)} of ${baseName(p)}, straight line.`)}${row('Permit area', p.independent ? `City of ${p.name}` : p.countyShort, '', p.independent ? 'The city runs its own permits.' : `${p.name} is the reference point for this page.`)}</dl></div>${townSrc(p, t)}`; }
  if (TOWN_STYLE === '3') return `<p class="twn__brief${rv}">${townBrief(p, t)}</p><div class="twn__grid twn__grid--5${rv}">${tcWind(p, t)}${tcSnow(p, t)}${tcElev(p, t)}${tcBase(p)}${tcArea(p, t)}</div>${townSrc(p, t)}`;
  if (TOWN_STYLE === '4') { const os = officeSnow(p, t);
    const card = `<div class="tga__card"><span class="tga__cap">${p.name} next to the ${TOWN_KEYS.length} towns we cover</span>
<div class="tga__row">${duel(p, t)}${gaugeR(p, t)}</div>
<div class="tga__row"><div class="tga__hd"><span class="twn__lab">Ground snow load</span>${t.snowCase && !os ? '<b class="twn__n twn__n--txt">Set locally</b>' : `<b class="twn__n n">${os ? os.v : t.snow}<small>psf</small></b>`}</div>${t.snowCase ? '' : gauge(t.snow, 0, S_MAX, ' psf')}<p class="twn__sub">${os ? `${Cap(os.who)}’s published figure${os.scope} (${srcA(os)}).${t.snowCase ? '' : ` ASCE 7-16 map: ${t.snow} psf.`}` : t.snowCase ? `${p.name} is in a case-study area on the snow map, so the permit office gives the number.` : t.snow === 0 ? `No design snow load on the ASCE 7-16 map. Wind sizes the frame here.` : `ASCE 7-16 map${t.snowElev ? `, for sites up to ${num(t.snowElev)} ft of elevation` : ''}.${t.snowEdge ? ` ${p.name} sits on the line between the ${t.snowEdge[0]} and ${t.snowEdge[t.snowEdge.length - 1]} psf zones, so the higher figure is shown.` : ''}`}</p></div>
${t.elev != null ? `<div class="tga__row"><div class="tga__hd"><span class="twn__lab">Ground elevation</span><b class="twn__n n">${num(t.elev)}<small>ft</small></b></div>${gauge(t.elev, E_MIN, E_MAX, ' ft')}</div>` : ''}
${pourSay(p)}</div>`;
    return `<div class="tga${rv}"><div class="tga__say">${ansTiles(p, t)}${priceBand(p, t)}</div>
${card}</div>${trustLine()}${townSrc(p, t)}`; }
  return townCards(p, t); };
const townSay = (p, t) => {
  const w = t.wind, rain = r0(p.normals.rain.reduce((a, b) => a + b, 0)), frz = r0(p.normals.frzNights.reduce((a, b) => a + (b || 0), 0));
  const wind = w >= 130 ? ['Wind', `${w} mph. Hurricane wind zone.`, `${p.name} is in a coastal hurricane wind zone. The engineered plans, the anchors and the frame spacing are all set by that number. Give us the address before you compare prices: a building priced for 105 mph is not the same building. Ask your permit office whether they want signed and sealed drawings.`]
    : w >= 115 ? ['Wind', `${w} mph. Above the inland baseline.`, `${p.name} sits where the wind map starts climbing toward the coast. Expect the engineer to call for more anchors and bracing than the same building needs farther inland. Give us the exact address so the building is quoted for the right number.`]
      : ['Wind', `${w} mph is the number to meet.`, `That is the design wind speed for a standard building at ${p.name}. It is close to the inland baseline, so wind rarely adds cost here. A farm or storage-only building can fall under Risk Category I, which is ${t.windI} mph. Your permit office says which one applies.`];
  const snow = t.snowCase ? ['Snow', 'Snow load is set locally.', `The national snow map gives no single number for ${p.name}. Your permit office gives the ground snow load, and the building has to be engineered to it.`]
    : t.snow === 0 ? ['Snow', 'No snow load on the map.', `The map shows 0 psf at ${p.name}. Snow does not size the frame here. Wind does.`]
      : t.snow <= 10 ? ['Snow', `${t.snow} psf. Light.`, `At ${t.snow} psf, snow almost never decides the frame in ${p.name}. Wind does.`]
        : t.snow <= 15 ? ['Snow', `${t.snow} psf. Moderate.`, `Tell us about anything that makes snow pile up in ${p.name}: a lean-to under a taller roof, or a building tucked against the house.`]
          : ['Snow', `${t.snow} psf. Snow is part of the engineering.`, `The roof and frame in ${p.name} are sized for it, and drifting against a taller roof or a lean-to adds to it. A vertical roof sheds snow better than a horizontal one.${t.snowElev ? ` Above ${num(t.snowElev)} ft of elevation the permit office sets a higher number.` : ''}`];
  const slab = ['Slab', `Pouring concrete in ${p.name}.`, `NOAA’s 30-year record near ${p.name} shows about ${rain} inches of rain a year and about ${frz} ${frz === 1 ? 'night' : 'nights'} at or below freezing. ${frz >= 60 ? 'Pours are planned around the cold months.' : frz >= 15 ? 'Winter pours get scheduled around cold snaps.' : 'Concrete can go down in nearly any month.'} ${rain >= 50 ? 'With that much rain, the pad is graded so water runs away from the slab.' : 'The pad is graded and compacted before any concrete arrives.'}`];
  const loc = localLoads(p, t), own = ' The local office publishes its own figure, shown above, and the office’s figure governs.';
  if (loc.some((f) => f.topic === 'wind_speed' || /wind/i.test(f.claim))) { wind[1] = `${w} mph on the national map.`; wind[2] += own; }
  if (!t.snowCase && loc.some((f) => f.topic === 'snow_load' && /snow/i.test(f.claim) && /\d/.test(f.claim))) { snow[1] = `${t.snow} psf on the national map.`; snow[2] += own; }
  return condRows([wind, snow, slab]);
};
const TOPIC = { permit_required: 'Permit', permit_exempt: 'Exempt size', plans_required: 'Plans', setback: 'Setbacks', placement: 'Placement', max_size: 'Size limit', max_height: 'Height limit', materials: 'Materials', code_edition: 'Code', wind_speed: 'Wind', snow_load: 'Snow', frost_depth: 'Frost depth', fee: 'Fee', inspection: 'Inspections', sales_tax: 'Sales tax', contractor_license: 'Licensing', state_code: 'State code', farm_exemption: 'Farm use', homeowner_permit: 'Owner-built', other: 'Good to know' };
const TOPIC_ORDER = Object.keys(TOPIC);
// A permit-office number can carry "option 1" or "ext. 1521". The number is the FIRST ten digits; whatever follows is kept as words and never dialled.
const telParts = (ph) => { const m = ph.match(/^\s*(?:\+?1[\s.-]*)?\(?(\d{3})\)?[\s.-]*(\d{3})[\s.-]*(\d{4})(.*)$/); if (m) return { d: m[1] + m[2] + m[3], rest: m[4].replace(/^[\s,;]+/, '').trim() }; const a = ph.replace(/\D/g, ''), d = a.length === 11 && a[0] === '1' ? a.slice(1) : a; return d.length === 10 ? { d, rest: '' } : null; };
const telHref = (ph) => { const t = telParts(ph); return t ? `tel:+1${t.d}` : `tel:${ph.replace(/[^\d+]/g, '')}`; };
const telFmt = (ph) => { const t = telParts(ph); return t ? `(${t.d.slice(0, 3)}) ${t.d.slice(3, 6)}-${t.d.slice(6)}${t.rest ? `, ${t.rest}` : ''}` : ph; };
const curl = (x) => x.replace(/(\w)(?:'|&#39;|&#x27;)(\w)/g, '$1’$2').replace(/(\d)\s?x\s?(\d)/g, '$1 × $2');
for (const v of [...Object.values(TOWN).filter((x) => x && x.facts), ...Object.values(TOWN._states).map((facts) => ({ facts }))]) for (const f of v.facts) f.claim = curl(f.claim);
const dot = (x) => (/[.!?]$/.test(x.trim()) ? x.trim() : `${x.trim()}.`);
const factRows = (facts) => `<div class="tfacts">${[...facts].sort((a, b) => TOPIC_ORDER.indexOf(a.topic) - TOPIC_ORDER.indexOf(b.topic)).map((f) => `<article class="tfact${rv}"><span class="tfact__tag">${TOPIC[f.topic] || TOPIC.other}</span><div><p class="tfact__claim">${curl(esc(dot(f.claim)))}</p><a class="tfact__src" href="${esc(f.url)}" rel="noopener nofollow" target="_blank">Source: ${esc(f.source_name || 'official page')}</a></div></article>`).join('')}</div>`;
const officeCard = (o, label) => `<div class="toffice${rv}"><span class="twn__lab">${label}</span><b class="toffice__n">${esc(o.name)}</b>${o.phone ? `<a class="toffice__tel n" href="${telHref(o.phone)}">${telFmt(o.phone)}</a>` : ''}${o.address ? `<span class="toffice__ad">${esc(o.address)}</span>` : ''}<a class="toffice__go" href="${esc(o.url)}" rel="noopener nofollow" target="_blank">Official page ${ARROW}</a></div>`;
const factNote = `<p class="twn__src" data-brand>Each rule above was read on the official page it links to, in ${TOWN._checked}. Rules change, so your permit office has the final word.</p>`;
// Town permit section: the researched office and rules when they passed the second check, the general block otherwise.
const townPermit = (p, t, info) => (!t.office && !(t.facts || []).length ? permitBlock(p.name, `${p.inCounty}. ${info.code}`)
  : `<section class="sec sec--paper tpm"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Permits</div><h2>Permits in ${p.name}.</h2></div><p class="lead">${(t.facts || []).length ? `${(t.facts || []).length} local ${(t.facts || []).length === 1 ? 'rule' : 'rules'} for a detached garage, shop or carport, each linked to the official page it was read on.` : `${p.inCounty}.`}</p></div>
<div class="tpm__grid"><div class="tpm__side">${t.office ? officeCard(t.office, p.independent ? 'Permit office' : 'Inside city limits') : ''}${t.county ? officeCard(t.county, countyBuilds(t) ? 'Outside city limits' : 'County office') : ''}${t.portal ? `<a class="btn btn--ghost${rv}" href="${esc(t.portal)}" rel="noopener nofollow" target="_blank">Apply online ${ARROW}</a>` : ''}<ul class="checks tpm__ck${rv}" data-brand><li><span><b>Engineer-stamped drawings, typically $300 to $500.</b> The standard stamped set for your building, and the one to take to your permit office.</span></li><li><span><b>Site-specific drawings, quoted per job.</b> If the office wants drawings made for your exact site, that is a separate set and we price it for you.</span></li><li><span><b>Call 811 before anyone digs.</b> Utility lines get marked for free before slab work starts.</span></li></ul></div>
<div>${(t.facts || []).length ? factRows(t.facts) + factNote : `<p class="lead">${info.code}</p>`}</div></div></div></section>`);
const townFaq = (p, loc, brand) => `<section class="sec" id="faq"><div class="wrap split"><div class="${rv.trim()}"><div class="eyebrow">Before you ask</div><h2>${p.name} questions, answered.</h2><p class="lead" style="margin-top:18px" data-brand>Can’t find yours? Call <a href="${SITE.phoneHref}" class="o" style="font-weight:800">${SITE.phone}</a>. You’ll reach a person.</p></div><div class="${rv.trim()}">${faqBlock(loc)}<div class="faq__more" data-brand><h3 class="faq__sub">On every job</h3>${faqBlock(brand)}</div></div></div></section>`;
const factOf = (t, ...topics) => (t.facts || []).filter((f) => topics.includes(f.topic));
const reviewTrio = (seed, where) => { const n = REVIEWS.length, a = (seed * 5) % n, pick = [a, (a + 7) % n, (a + 14) % n];
  return `<section class="sec" id="reviews"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Reviews</div><h2>What owners say.</h2></div><a class="rsum__g" href="${SITE.mapUrl}" rel="noopener" target="_blank" aria-label="See our reviews on Google">${GLOGO}<span><b>Google Reviews</b><span class="rsum__line"><b class="n">${RATING.value}</b><span class="stars">${STAR.repeat(5)}</span><small>${RATING.count} reviews</small></span></span></a></div>
<div class="rtrio${rv}">${pick.map((i) => rcard(REVIEWS[i], i)).join('')}</div><p class="note rtrio__foot"><a href="${SITE.mapUrl}" rel="noopener" target="_blank" class="o" style="font-weight:800">Read all our reviews on Google →</a></p></div></section>`; };

for (const p of PLACES) {
  const st = p.state, info = STATE_INFO[st.slug], jobPrep = JOB_CITY[p.key], jobs = jobPrep ? JOBS[p.slug] : null, ci = jobPrep ? CITY_INFO[p.slug] : null, t = TOWN[p.key], ti = PLACES.indexOf(p);
  const trail = [['Home', '/'], ['Service areas', '/service-areas/'], [st.name, `/steel-buildings/${st.slug}/`], [p.name, p.path]];
  const others = placesIn(st.slug).filter((x) => x.key !== p.key);
  const pf = factOf(t, 'permit_exempt', 'permit_required'), sf = factOf(t, 'setback', 'placement'), mf = factOf(t, 'materials');
  // The property-line question is only answered by a rule that actually gives a distance or a yard.
  const sfq = sf.filter((f) => /property line|lot line|setback|set back|\byards?\b|\d+ (?:feet|foot|ft\.?) (?:side|rear|front)|street|road|right.of.way|easement/i.test(f.claim));
  const ow = officeWind(p, t), osn = officeSnow(p, t);
  // No permit rule on file but the office is known and publishes a fee or plan rule for these buildings: answer with that, not the state-wide line.
  const pfq = pf.length ? pf : t.office ? factOf(t, 'fee', 'plans_required').slice(0, 1) : [];
  const faqLocal = [[`Do I need a permit for a metal building in ${p.name}?`, pfq.length ? `${pfq.slice(0, 2).map((f) => dot(f.claim)).join(' ')}${t.office ? ` Permits are issued by ${t.office.name}${t.office.phone ? `, ${telFmt(t.office.phone)}` : ''}.` : ''}` : `${p.inCounty}. ${info.code}`],
    ...(sfq.length ? [[`How close to the property line can I build a garage in ${p.name}?`, `${sfq.slice(0, 2).map((f) => dot(f.claim)).join(' ')}`]] : []),
    ...(mf.length ? [[`Can I put a metal building on a residential lot in ${p.name}?`, `${mf.slice(0, 2).map((f) => dot(f.claim)).join(' ')}`]] : []),
    ...(ow && ow.local ? [[ow.who === 'the county office' ? `What wind speed does the county publish near ${p.name}?` : `What wind speed does ${p.name} publish for buildings?`, `${dot(ow.f.claim)} The ASCE 7-16 map reads ${t.wind} mph for a standard building and ${t.windI} mph for farm storage.`]] : []),
    ...(osn && osn.local && osn.f !== (ow || {}).f ? [[osn.who === 'the county office' ? `What snow load does the county publish near ${p.name}?` : `What is the snow load in ${p.name}?`, `${dot(osn.f.claim)}${t.snowCase ? '' : ` The ASCE 7-16 map shows ${t.snow} psf.`}`]] : []),
    ...((DEMAND[p.key] || {}).storage && factOf(t, 'permit_exempt').length ? [[`What is the smallest storage building you put up in ${p.name}?`, `${SIZES[0].w}×${SIZES[0].l}×${SIZES[0].h}, put up on your lot by our crew, so it is not a portable shed.${factOf(t, 'permit_exempt').slice(0, 1).map((f) => ` ${dot(f.claim)}`).join('')}`]] : []),
    [`Do you deliver and install near ${p.name}?`, `Yes${p.key === HQ.key ? `, our yard is in ${p.name}` : `, ${num(t.drive)} road miles from the yard`}. Our own crew covers ${p.countyFull}, including ${list(p.near.slice(0, 6))}.`]];
  const faqBrand = [[`How much does a metal building cost in ${p.name}?`, `${priceSay(ANCHOR)} All ${SIZES.length} sizes are on our sizes and prices page. ${PRICE_LINE}${over(p, t) ? ` ${overPrice(p)}` : ''}`],
    ...((DEMAND[p.key] || {}).carports ? [['Do you build metal carports?', 'Yes. Many are anchored to a prepared gravel or concrete pad, and we tell you which one fits your site when we quote it. See our <a href="/steel-carports/">steel carports</a>.']] : []),
    ['Do you pour the concrete slab, too?', 'Yes. The slab and the building go on one quote, and our own crew puts up the building.'],
    ['Is delivery and install in the price?', `Yes. Delivery and install are in the price, plus local sales tax. ${DELIVERY} The price is locked in writing for ${SITE.priceLockMonths} months.`]];
  const faq = [...ANS(p, t).map(([q, a]) => [q, a.replace(/<[^>]+>/g, '')]), ...faqLocal, ...faqBrand];
  add({ path: p.path, quiz: true, ld: [localBusinessLD(), serviceLD(`${p.name}, ${st.name}`, 'City', p.path, [p.lat, p.lon]), crumbLD(trail), faqLD(faq)], ogImage: jobs ? abs(jobs[0].img) : padSrc('joints-field'),
    title: `Metal Buildings in ${p.name}, ${p.ab} | Southern Garage Co.`, desc: `Metal garages, shops and carports in ${p.name}, ${p.ab}, with the slab and building on one quote. ${p.name} is ${t.wind} mph on the wind map.`,
    body: `${interiorHero({ trail, h1: `Steel buildings ${jobPrep === 'near' ? 'near' : 'in'} ${p.name}, ${st.name}.`, lead: jobs ? `${p.slug === 'huntsville' ? 'We finished a 30×50×12 with a full-length lean-to, concrete and insulation just outside Huntsville.' : 'We poured the slab and put up the building on a job in Athens, on one invoice.'} Here it is, straight from the job site.` : `Yes, we build in ${p.name}. ${roadSay(p, t)} <span data-brand>${over(p, t) ? `Buildings here are engineered above our standard ${RATED} mph rating and quoted for your address.` : `A ${sName(ANCHOR)} is typically ${ANCHOR_P.only} building only, or ${ANCHOR_P.slab} with the concrete slab, plus tax, delivered and installed by our own crew.`}</span>`, quiz: true, chip: true, shot: jobs ? '' : nextLocalShot() })}
${jobs ? `<section class="sec"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">From the job site</div><h2>A job we built ${jobPrep} ${p.name}.</h2></div><p class="lead">Photos and notes exactly as our crew posted them.</p></div>
<div class="joblog">${jobs.map((j) => `<article class="job${rv}"><a href="${j.url}" rel="noopener" target="_blank"><img src="${j.img}" alt="Southern Garage job ${jobPrep} ${p.name}, ${st.name}" loading="lazy" decoding="async" width="720" height="720"></a><div class="job__bd"><small>Posted ${fmtDate(j.date)}</small>${j.text.split(/\n+/).map((x) => `<p>${esc(x)}</p>`).join('')}</div></article>`).join('')}</div></div></section>
<section class="sec sec--dark2"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">${ci.county}, ${st.name}</div><h2>Building around ${p.name}.</h2></div><p class="lead">${ci.note}</p></div>${condRows(ci.conds)}</div></section>` : ''}
<section class="sec sec--dark2 twn"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">${p.independent ? st.name : `${p.countyShort}, ${st.name}`}</div><h2>${townHead(p, t)}</h2></div><p class="lead">${townDeck(p, t)}</p></div>${townNumbers(p, t)}<a class="btn btn--ghost${rv}" style="margin-top:28px" href="/steel-buildings/${st.slug}/">${st.name} guide ${ARROW}</a></div></section>
${jobsSection(TJOBS.filter((j) => j.state === st.slug && j.county === p.county), `Built in ${p.independent ? p.name : p.countyShort}.`, p.independent ? p.name : p.countyShort)}${buildingsSection(`Pick a building<br>for ${p.name}.`, `${SIZES.length} common sizes with typical prices, smallest to largest. Tap one for its spec sheet, or get your exact price for ${p.name}.`)}
${pathSection({ eyebrow: `Delivered to ${p.name}`, lead: `You do not hire a concrete contractor and line them up with a steel delivery. Our crew brings all of it to ${p.countyFull}.`, media: `<div class="pth__md${rv}">${shot('crew', 'On the same quote.', 'Our crew on a slab, before the steel arrives.', { cls: 'shot--wide', sizes: '(max-width:900px) 100vw, 56vw' })}</div>`, note: '', cls: '' })}
${townPermit(p, t, info)}
<section class="sec"><div class="wrap"><div class="sh sh--pair${rv}"><div><div class="eyebrow">Around ${p.name}</div><h2>Towns we deliver to near ${p.name}.</h2></div><p class="lead">If you are between towns, type your ZIP and we will tell you yes or no before you fill out anything.</p></div>
<div class="near${rv}" style="margin-top:0"><b>Close by</b><div class="chips">${p.near.map((n) => `<span class="chip">${n}</span>`).join('')}</div></div>
${townCompare(p, t)}
${others.length ? `<div class="near${rv}"><b>More in ${st.name}</b>${moreList(others.map((x) => `<a class="chip chip--go" href="${x.path}">${x.name}</a>`), { show: 8, tail: `<a class="chip chip--go chip--all" href="/steel-buildings/${st.slug}/">All of ${st.name}</a>` })}<a class="near__zip" href="/service-areas/#areas">Check your ZIP ${ARROW}</a></div>` : ''}</div></section>
${reviewTrio(ti, p.name)}${townFaq(p, faqLocal, faqBrand)}${alsoSee()}${ctaBand()}` });
}

// ---- Bundle funnel: a landing page and one page per bundle, each with its own three-step funnel ----
const BUNDLE_FAQ = (b) => [
  ...(PRICES[b.slug] ? [[`How much does the ${b.w}×${b.l}×${b.h} bundle cost?`, `Typically ${usd(PRICES[b.slug].slab)} plus tax. That is the ${b.w}×${b.l}×${b.h} steel building with ${list(b.doors).toLowerCase()}, the concrete slab, delivery and install. ${PRICE_LINE} ${PRICE_EXTRAS}`]] : []),
  [`What is in the ${b.w}×${b.l}×${b.h} bundle?`, `A 4″ concrete slab with an 8″ × 8″ turn-down footing, the ${b.w}′ × ${b.l}′ × ${b.h}′ steel building with ${list(b.doors).toLowerCase()}, delivery, install and a free 3D design. It comes on one invoice. ${PRICE_EXTRAS}`],
  ['Can I change the doors or the colors?', 'Yes. The bundle is a starting point. Move the doors, add windows or a lean-to, and pick your colors in the 3D designer. The quote is updated to match.'],
  ['How do I get my exact price?', `Answer three quick questions on this page. We send your exact bundle price for your ZIP in writing, and it is locked for ${SITE.priceLockMonths} months.`],
  ['Do I have to find my own concrete crew?', 'No. Our crew pours the slab and puts up the building.'],
  ['Can I finance a bundle?', 'Yes, on approved credit. The financing page has a payment calculator and the application link.'],
];
add({ path: '/bundles/', ld: [crumbLD([['Home', '/'], ['Bundles', '/bundles/']]), faqLD(BUNDLE_FAQ(BUNDLES[2]).slice(2))],
  title: 'Steel Building Bundles: Slab, Steel & Install | Southern Garage Co.', ogImage: PHOTOS[BUNDLES[2].photo].src,
  desc: `Bundle packages in four sizes: concrete slab, steel building, doors, delivery and install on one invoice. Price locked in writing for ${SITE.priceLockMonths} months.`,
  body: `${interiorHero({ trail: [['Home', '/'], ['Bundles', '/bundles/']], h1: '<span class="bh__k">Bundle packages</span>One number,<br><span class="o">everything in it.</span>', lead: 'Four sizes, already put&nbsp;together: slab, steel, doors, delivery and&nbsp;install. One&nbsp;price for your&nbsp;ZIP, in&nbsp;writing.', chip: true, aside: bundleHeroAside(), foot: bundleHeroSizes(), cta: `<a class="btn btn--lg" href="#bundles">Pick a bundle ${ARROW}</a><a class="btn btn--ghost btn--lg" href="${SITE.phoneHref}">Call ${SITE.phone}</a>` })}
${bundlesSection('Four sizes. Pick yours.', 'Every bundle carries the same six things. The only question is how much room you want.', 'The bundles')}${stackSection()}${reviewsSection()}${slabSection()}${financeCalc({ kind: 'bundle', size: BUNDLES[2].slug })}${faqSection(BUNDLE_FAQ(BUNDLES[2]).slice(2), true, 'Bundle questions, answered.')}${ctaBand()}` });
for (const b of BUNDLES) {
  const trail = [['Home', '/'], ['Bundles', '/bundles/'], [`${b.w}×${b.l}`, `/bundles/${b.slug}/`]], faq = BUNDLE_FAQ(b), rest = BUNDLES.filter((x) => x !== b), bp = priceOf(b.slug), bs = SIZES.find((s) => s.slug === b.slug);
  add({ path: `/bundles/${b.slug}/`, quiz: true, bundle: b, ld: [crumbLD(trail), faqLD(faq), ...(bp ? [bundleLD(b)] : [])], ogImage: PHOTOS[b.photo].src,
    title: `${b.w}x${b.l}x${b.h} Steel Garage Concrete Bundle | Southern Garage Co.`,
    desc: bp ? `The ${b.w}′ × ${b.l}′ × ${b.h}′ bundle, typically ${bp.slab} plus tax: concrete slab, steel building, two ${bs.gd} garage doors, one walk-in door, delivery and install.` : `The ${b.w}′ × ${b.l}′ × ${b.h}′ bundle: concrete slab, steel building, ${list(b.doors).toLowerCase()}, delivery and install on one invoice.`,
    body: `<section class="bhero"><div class="wrap bhero__grid"><div class="bhero__copy">${breadcrumbs(trail)}<p class="bhero__k"><span>${b.kicker}</span></p><h1 class="lockup"><span class="lockup__size n">${b.w}×${b.l}×${b.h}</span><span class="lockup__sub">Concrete bundle.</span></h1><p class="lead">${b.pitch} Slab, steel, doors, delivery and install on one invoice, locked in writing for ${SITE.priceLockMonths} months.${bp ? ` Typically <b class="n">${bp.slab}</b> plus tax.` : ''}</p>
<ul class="bhero__facts"><li><b class="n">${num(b.w * b.l)}</b><span>sq ft</span></li><li><b class="n">${b.h}′</b><span>walls</span></li><li><b class="n">6</b><span>things in it</span></li></ul>${quizCard(b)}</div>
<div class="bhero__media">${photo(b.photo, { eager: true, sizes: '(max-width:1000px) 100vw, 50vw' })}<p class="note">A ${b.w}×${b.l} shown in Pewter Gray with a black roof and trim. The image is an illustration. Your colors, doors and layout are yours to choose.</p></div></div></section>
${bp ? priceSection(bs, true) : ''}
${pathSection({ eyebrow: `In the ${b.w}×${b.l} bundle`, lead: 'Nothing to line up and nobody to chase. This is everything your number covers.', cta: `<a class="btn" href="#sg-quote">Get this bundle price ${ARROW}</a>`, media: bundlePthPic(b), b })}
${slabSection()}${threeD()}${reviewsSection()}${financeCalc({ kind: 'bundle', size: b.slug })}
<section class="sec sec--dark2 bnd"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Other bundles</div><h2>More room, or less.</h2></div><a class="btn btn--ghost" href="/bundles/">All bundles ${ARROW}</a></div><div class="bcards bcards--3">${rest.map(bundleCard).join('')}</div></div></section>
${faqSection(faq, true, `The ${b.w}×${b.l} bundle: your questions.`)}${ctaBand('Get the bundle price in writing.', `Three quick steps. Your number is locked for ${SITE.priceLockMonths} months.`)}` });
}

// ---- State pages: real state-specific content from states.mjs ----
// The cities named on the two home-state pages. We deliver and install there; no job in a named city is claimed by this line.
const AREAS_SERVED = { alabama: ['Huntsville', 'Montgomery', 'Birmingham', 'Mobile'], tennessee: ['Knoxville', 'Nashville', 'Chattanooga', 'Memphis'] };
for (const st of STATES) {
  const info = STATE_INFO[st.slug], path = `/steel-buildings/${st.slug}/`, jobs = PLACES.filter((c) => c.st === st.slug && JOB_CITY[c.key]), cities = placesIn(st.slug);
  const trail = [['Home', '/'], ['Service areas', '/service-areas/'], [st.name, path]];
  const sfx = TOWN._states[st.slug] || [], sOf = (...tp) => sfx.filter((f) => tp.includes(f.topic)).slice(0, 2).map((f) => dot(f.claim)).join(' ');
  const faq = [[`Do I need a permit for a metal building or carport in ${st.name}?`, sOf('permit_required', 'permit_exempt') ? `${sOf('permit_required', 'permit_exempt')} ${info.code}` : info.code],
    ...(sOf('farm_exemption') ? [[`Are farm buildings exempt from building permits in ${st.name}?`, `${sOf('farm_exemption')} Ask your county before you count on it.`]] : []),
    ...(sOf('contractor_license') ? [[`Does a contractor need a license to put up a metal building in ${st.name}?`, sOf('contractor_license')]] : []),
    [`How much does a metal building cost in ${st.name}?`, `${priceSay(S3040)} The same typical prices apply across ${st.name}, and all ${SIZES.length} sizes are on our sizes and prices page. ${PRICE_LINE}`],
    ...info.faq, ...FAQ_CORE.slice(0, 2)];
  add({ path, quiz: true, noindex: !STATES_INDEXABLE, ld: [crumbLD(trail), faqLD(faq), serviceLD(st.name, 'State', path)],
    title: `Metal Buildings in ${st.name} | Southern Garage Co.`, desc: ((d) => (d.length <= 158 ? d : `Metal garages, shops and carports in ${st.name}. ${info.blurb} Slab and steel on one invoice.`))(`Metal garages, shops and carports in ${st.name}. ${info.blurb} Slab, steel and install on one invoice.`),
    body: `${interiorHero({ trail, h1: `Metal &amp; steel buildings in ${st.name}.`, lead: `We come to your property anywhere in ${st.name}. Delivered and installed in the price by our own crew. ` + info.lead + (STATE_OPEN[st.slug] ? ` ${openPrice(STATE_OPEN[st.slug])}` : ''), quiz: true, shot: nextLocalShot() })}
<section class="sec"><div class="wrap"><div class="sh sh--pair${rv}"><div><div class="eyebrow">Built for ${st.name}</div><h2>Building in ${st.name}.</h2></div><p class="lead">${info.intro}</p></div>${condRows(info.conds)}<div class="conds__cta${rv}"><a class="btn" href="#sg-quote">Get my ${st.name} price ${ARROW}</a></div><p class="ups__nt">About 30 seconds. A builder sends your price in writing, locked for ${SITE.priceLockMonths} months.</p></div></section>
${buildingsSection(`Pick a building<br>for ${st.name}.`, `${SIZES.length} common sizes with typical prices, smallest to largest. Tap one for its spec sheet, or get your exact price for your ${st.name} ZIP.`)}
<section class="sec"><div class="wrap split"><div class="${rv.trim()}"><div class="eyebrow">Where we install</div><h2>Across ${st.name}.</h2><p class="lead" style="margin-top:18px">We deliver and install in ${st.name}. Type your ZIP and we will tell you yes or no before you fill out anything.</p>${AREAS_SERVED[st.slug] ? `<p class="note" style="margin-top:14px"><b>Areas we serve:</b> ${list(AREAS_SERVED[st.slug])}, and the rest of ${st.name}.</p>` : ''}<a class="btn" style="margin-top:26px" href="/service-areas/#areas">Check your ZIP ${ARROW}</a></div>
<div class="${rv.trim()}">${jobs.length ? `<div class="joblinks">${jobs.map((c) => `<a class="joblink" href="${c.path}"><img src="${JOBS[c.slug][0].img}" alt="Southern Garage job ${c.slug === 'huntsville' ? 'near' : 'in'} ${c.name}, ${st.name}" loading="lazy" decoding="async" width="160" height="160"><span><small>Real job, ${fmtDate(JOBS[c.slug][0].date)}</small><b>${c.name}, ${st.ab}</b><i>See the photos ${ARROW}</i></span></a>`).join('')}</div>` : ''}${moreList(cities.map((c) => `<a class="chip chip--go" href="${c.path}">${c.name}</a>`), { show: 12, tail: '<span class="chip chip--more">and the towns between</span>' })}</div></div></section>
<section class="sec sec--paper"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Town by town</div><h2>Wind and snow numbers across ${st.name}.</h2></div><p class="lead">The numbers a building is engineered to change from town to town. These are the ASCE 7-16 map values for the ${st.name} towns we cover.</p></div>
${moreList(cities.map((c) => `<a class="ttab__r" href="${c.path}"><b>${c.name}</b><span>${c.independent ? 'Independent city' : c.countyShort}</span><span class="n">${TOWN[c.key].wind} mph</span><span class="n">${snowLine(TOWN[c.key])}</span><i>${ARROW}</i></a>`), { show: 8, wrap: `ttab${rv}`, head: '<div class="ttab__h"><span>Town</span><span>Permit area</span><span>Wind</span><span>Snow</span><span></span></div>' })}<p class="twn__src">ASCE 7-16 map values for a standard (Risk Category II) building, from the <a href="${ASCE_URL}" rel="noopener" target="_blank">ASCE Hazard Tool</a> data, checked ${TOWN._checked}. Your permit office confirms the numbers for your address. <a href="/blog/metal-building-wind-and-snow-loads/">Compare every town we cover.</a></p></div></section>
${jobsSection(TJOBS.filter((j) => j.state === st.slug), `Built in ${st.name}.`, st.name)}${(TOWN._states[st.slug] || []).length ? `<section class="sec tpm"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Statewide rules</div><h2>${st.name} rules, from the source.</h2></div><p class="lead">What ${st.name} law says about permits, licenses and farm buildings, with a link to each official page.</p></div>${factRows(TOWN._states[st.slug])}${factNote}<p class="twn__src"><a href="/blog/steel-building-permits/">Permit rules in every state we serve</a> · <a href="/blog/garage-setback-rules-by-town/">Property-line rules by town</a></p></div></section>` : ''}${permitBlock(st.name, info.code)}${reviewTrio(STATES.indexOf(st) + 3, st.name)}${typeTiles().replace('<div class="tiles">', `<section class="sec sec--dark2"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">What we build</div><h2>Every kind of steel building, in ${st.name}.</h2></div></div><div class="tiles">`) + '</div></section>'}${faqSection(faq, true, `${st.name} questions, answered.`)}${alsoSee()}${ctaBand()}` });
}

// ---- Rent-to-own ----
// Owner's Claims Ledger (Dec 28 2026): rent-to-own is offered. This page states no term, rate, payment or approval rule: none
// is on the ledger. A monthly figure may only ever appear here beside "with approved financing" / "on approved credit".
{ const path = '/rent-to-own/', trail = [['Home', '/'], ['Financing', '/financing/'], ['Rent-to-own', path]];
  const RTO_FAQ = [
    ['Is delivery and installation in the price?', 'Yes. We come to your property. Your building is delivered and installed in the price by our own crew.'],
    ['Can the concrete slab be on the same quote?', 'Yes. The slab and building go on one quote, so you see one number for both.'],
    ['How long is my price good for?', `Your price is locked in writing for ${SITE.priceLockMonths} months.`],
    ['What warranty comes with the building?', 'Every building carries a 15-year manufacturer-backed warranty.']];
  add({ path, quiz: true, ld: [crumbLD(trail), faqLD(RTO_FAQ)],
    title: 'Rent-To-Own Metal Buildings & Garages | Southern Garage Co.', desc: 'Rent-to-own metal buildings and garages with monthly payment options. Delivered and installed on your property in the price by our own crew. Price locked 6 months.',
    body: `${interiorHero({ trail, h1: 'Rent-to-own metal buildings &amp; garages.', lead: 'We come to your property. Your building is delivered and installed in the price by our own crew, with rent-to-own and monthly payment options.', quiz: true, shot: 's30x40' })}
<section class="sec"><div class="wrap"><div class="sh sh--pair${rv}"><div><div class="eyebrow">How it works</div><h2>Three steps to your building.</h2></div><p class="lead">Rated ${RATING.value} stars (${RATING.count} Google reviews), with ${SITE.installCount} installs. Family owned, in Clanton, Alabama.</p></div>
${condRows([['Step 1', 'Get your price in writing.', `Pick a size and add your ZIP. A builder sends your whole number, with a ${SITE.priceLockMonths}-month price lock.`], ['Step 2', 'Ask for rent-to-own.', 'Tell your builder you want rent-to-own or a monthly payment, and they go over the options for your building.'], ['Step 3', 'We come to you.', 'Your building is delivered and installed on your property by our own crew. Delivery and install are in the price.']])}
<div class="conds__cta${rv}"><a class="btn" href="#sg-quote">Get my price ${ARROW}</a><a class="btn btn--ghost" href="${SITE.phoneHref}">Call ${SITE.phone}</a></div></div></section>
<section class="sec sec--paper"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">In every building</div><h2>What you get, however you pay.</h2></div></div>
<dl class="kv${rv}" style="max-width:760px"><div><dt>Frame</dt><dd>14-gauge standard, 12-gauge upgrade</dd></div><div><dt>Wind</dt><dd>145 mph wind rated</dd></div><div><dt>Warranty</dt><dd>15-year manufacturer-backed warranty</dd></div><div><dt>Price</dt><dd>${nbs(`Price locked ${SITE.priceLockMonths} months`)}, in writing</dd></div><div><dt>Install</dt><dd>Delivered and installed in the price</dd></div><div><dt>Concrete</dt><dd>Slab and building on one quote</dd></div></dl>
<p class="plinks${rv}"><span>Helpful next:</span><a class="lnk" href="/financing/">Financing with Hearth, on approved credit ${ARROW}</a><a class="lnk" href="/sizes-and-prices/">Sizes and prices ${ARROW}</a></p></div></section>
${faqSection(RTO_FAQ, true, 'Rent-to-own: your questions.')}${ctaBand()}` });
}

// ---- Concrete slabs ----
const SLAB_FAQ = [
  ['Do you pour the concrete slab, or do I have to find someone?', 'It goes on your quote. The slab and the building are on one quote, and our own crew puts up your building. You do not have to find, schedule or pay a separate concrete contractor.'],
  ['How thick is the slab under a steel building?', 'It depends on the building and what goes inside it. Slab thickness, footings and reinforcement are set for your building and your site, and we go over them with you before you order.'],
  ['Can you put a building on a slab I already have?', 'Often, yes. We look at its size, how level it is and what shape it is in before we say so. Tell us about it when you ask for your price.'],
  ['What weather can you pour concrete in?', 'A good pour day is dry, above about 50°F, with no freeze that night. In summer heat the crew pours early in the day. If the forecast turns, the pour moves to the next good day.'],
  ['How long after the pour does the steel go up?', 'Concrete keeps gaining strength for weeks, and most of it comes in the first several days. Your crew will tell you the date the steel goes up and when you can drive on it.'],
  ['Is the slab included in the price?', `Yes. Your number covers the slab, the steel, delivery and install, plus local sales tax. It is locked in writing for ${SITE.priceLockMonths} months.`],
];
const SLAB_STORY = [['crew', 'Formed.', 'Pad cut into the clay and boxed square before a truck ever shows up.', 'a'], ['edge', 'Poured.', 'The whole pad placed in one pour, with a thickened edge all the way round.', 'b'], ['trowel', 'Finished.', 'Power-troweled to a hard, smooth floor.', 'c'], ['joints', 'Cut.', 'Control joints tell the slab where to crack, so it does not choose for itself.', 'd'], ['stubs', 'Plumbed.', 'Stub-ups go in before the pour for shops that need water or a drain.', 'e'], ['apron', 'Ready.', 'Apron at the door. Steel goes up next.', 'f']];
{ const path = '/concrete-slabs/', trail = [['Home', '/'], ['Concrete slabs', path]];
  add({ path, quiz: true, bundle: SLAB_PICK, ogImage: padSrc('joints-field'), ld: [crumbLD(trail), faqLD(SLAB_FAQ), { '@context': 'https://schema.org', '@type': 'Service', serviceType: 'Concrete slab for steel buildings', name: 'Concrete slabs for steel buildings', url: abs(path), provider: { '@id': abs('/#business') }, areaServed: STATES.map((x) => ({ '@type': 'State', name: x.name })) }],
    title: 'Metal Buildings With Concrete Slab, One Invoice | Southern Garage Co.', desc: 'Metal buildings with a concrete slab, on one quote and one invoice. Delivered and installed on your property by our own crew. See real slabs from our own job sites.',
    body: `<section class="chero"><img src="${padSrc('joints-field')}" srcset="${padSrc('joints-field', 800)} 800w, ${padSrc('joints-field')} 1600w" sizes="100vw" alt="New concrete slab with saw-cut control joints in an open field, on a Southern Garage job site" width="1600" height="1152" fetchpriority="high">
<div class="wrap chero__in">${breadcrumbs(trail)}<p class="chero__kw">Slab and building on one quote</p><h1>Metal Buildings With Concrete Slab — One Invoice</h1><p class="lead">Most steel quotes stop at the steel and leave the concrete to you. Ours puts the slab and building on one quote. We come to you. Delivered and installed on your property by our own crew. ${slabOpen('24x30')}</p><div class="phero__cta"><a class="btn btn--lg" href="#sg-quote">Price slab + building ${ARROW}</a><a class="btn btn--ghost btn--lg" href="${SITE.phoneHref}" data-phone-location="hero">Call ${SITE.phone}</a></div>${trustStrip(' tstrip--lt')}</div><small class="chero__cap">Southern Garage Co. · Job photo</small></section>
<section class="sec say"><div class="wrap"><p class="say__big${rv}">One quote. <span>One invoice.</span> One slab that fits the building standing on it.</p></div></section>
<section class="sec sec--dark2"><div class="wrap"><div class="sh sh--pair${rv}"><div><div class="eyebrow">From our job sites</div><h2>Six stages of a slab.</h2></div><p class="lead">These are our own pads, photographed by our own crew. Nothing here is staged or stock.</p></div>
<div class="story">${[0, 2, 4].map((r) => `<div class="story__row">${SLAB_STORY.slice(r, r + 2).map(([k, w, l], j) => `<div class="story__it${rv}" style="--r:${padRatio(k)}">${shot(k, w, l, { sizes: '(max-width:900px) 100vw, 55vw', tag: `Stage ${String(r + j + 1).padStart(2, '0')}` })}</div>`).join('')}</div>`).join('')}</div></div></section>
<section class="sec"><div class="wrap"><div class="sh sh--pair${rv}"><div><div class="eyebrow">Why one quote</div><h2>Two contractors means two schedules. We do both.</h2></div><p class="lead">Buy the steel from one company and the concrete from another, and you become the project manager between them.</p></div>
${condRows([['One invoice', 'Nobody to chase.', 'You do not hire a concrete contractor, line their schedule up with the steel delivery, or pay two companies. One quote, one date, one bill.'], ['One layout', 'The slab fits the building.', 'The pad is formed to the building’s footprint, with the door openings and anchor lines where the frame needs them, because the same people are about to stand steel on it.'], ['One answer', 'No finger-pointing.', 'When two companies split a job, a problem where they meet is always the other one’s fault. Here one company answers for all of it.']])}<div class="conds__cta${rv}"><a class="btn" href="#sg-quote">Get one price for both ${ARROW}</a></div></div></section>
<section class="sec"><div class="wrap split"><div class="${rv.trim()}"><div class="eyebrow">Your number</div><h2>Price the slab and the building together.</h2><p class="lead" style="margin-top:18px">Three taps, a ZIP and your contact. The number you get back covers the concrete, the steel, the doors, delivery and install.</p>${shot('yard', '', 'A back-yard pad, stubbed for plumbing and ready for steel.', { cls: 'shot--wide', sizes: '(max-width:900px) 100vw, 50vw' })}</div><div class="${rv.trim()}">${quizCard(SLAB_PICK)}</div></div></section>
${reviewsSection()}${faqSection(SLAB_FAQ, true, 'Slab questions, answered.')}${ctaBand('Get the slab and the steel in one number.', `Locked in writing for ${SITE.priceLockMonths} months.`, ['#sg-quote', 'Price Slab + Building'])}` }); }

// ---- About ----
add({ path: '/about/', ld: [crumbLD([['Home', '/'], ['About', '/about/']]), localBusinessLD()], title: 'About Southern Garage Co. | American Steel Builders', desc: 'Southern Garage Co. builds custom steel garages, shops and barns from Clanton, Alabama: installed by our own crew, slab and building on one quote, one number in writing.',
  body: `${interiorHero({ trail: [['Home', '/'], ['About', '/about/']], h1: 'We build steel buildings. And we put the number in writing.', lead: 'Southern Garage Co. is a steel building company in Clanton, Alabama. We design, deliver and install custom steel garages, shops, barns and carports for homeowners, landowners and businesses.', cta: `<a class="btn" href="/#sg-quote">Get my price ${ARROW}</a><a class="btn btn--ghost" href="${SITE.phoneHref}">Call ${SITE.phone}</a>` })}
<section class="sec"><div class="wrap split"><div class="${rv.trim()}"><div class="eyebrow">How we work</div><h2>No call centers. No surprises.</h2><p class="pts__cta pts__cta--a"><a class="btn" href="/#sg-quote">Get my price ${ARROW}</a></p></div><div class="${rv.trim()}"><ul class="pts"><li><span class="ict">${LI.person}</span><span><b>You talk to a person.</b> When you reach out, you reach someone who knows steel buildings and your area.</span></li><li><span class="ict">${LI.invoice}</span><span><b>Our own crew, one quote.</b> Slab and building on one quote, so you don’t coordinate contractors.</span></li><li><span class="ict">${LI.stamp}</span><span><b>Engineer-stamped drawings: an add-on.</b> A standard stamped set is extra, and drawings made for your exact site are quoted per job.</span></li><li><span class="ict">${BI.lock}</span><span><b>The number doesn’t move.</b> Your price is locked in writing for ${SITE.priceLockMonths} months.</span></li></ul><p class="pts__cta pts__cta--b"><a class="btn" href="/#sg-quote">Get my price ${ARROW}</a></p></div></div></section>
${SITE.preview ? `<section class="sec sec--dark2"><div class="wrap split"><div class="${rv.trim()}"><div class="eyebrow">Our team</div><h2>The people you’ll talk to.</h2></div><div class="slot${rv}"><h3>Real team photos and names go here</h3><p>${todo('Only real staff photos and accurate titles will appear here. The current About page shows team members whose details conflict across the site (for example the name and the bio under one photo), we’ll rebuild this section from your confirmed roster.')}</p></div></div></section>` : ''}
<section class="sec"><div class="wrap split"><div class="${rv.trim()}"><div class="eyebrow">Our promise</div><h2>If it’s on this site, it’s true.</h2></div><div class="${rv.trim()}"><p class="lead">Size pictures are illustrations made from our 3D designer, and they say so. Job and slab photos are our own jobs. Reviews come from our Google listing. If we can’t put it in writing, we don’t say it.</p></div></div></section>${ctaBand()}` });

// ---- Contact ----
add({ path: '/contact/', quiz: true, popup: false, ld: [crumbLD([['Home', '/'], ['Contact', '/contact/']]), localBusinessLD()], title: 'Contact Southern Garage Co. | Get Your Price', desc: `Call ${SITE.phone}, text us, or get your whole number online. ${SITE.street}, ${SITE.city}, ${SITE.region} ${SITE.zip}.`,
  body: `${interiorHero({ trail: [['Home', '/'], ['Contact', '/contact/']], h1: 'Talk to a builder.', lead: 'We come to you. Delivered and installed on your property by our own crew. Get your whole number online in about 30 seconds, or call or text. You’ll reach a person.', quiz: true, shot: 's30x30' })}
<section class="sec"><div class="wrap split ct"><div class="ct__reach ${rv.trim()}"><div class="eyebrow">Reach us</div><dl class="kv"><div><dt>Phone</dt><dd><a href="${SITE.phoneHref}">${SITE.phone}</a></dd></div><div><dt>Text</dt><dd><a href="${SITE.smsHref}">${SITE.phone}</a></dd></div><div><dt>Address</dt><dd><a href="${SITE.mapUrl}" rel="noopener">${SITE.street}, ${SITE.city}, ${SITE.region} ${SITE.zip}</a></dd></div><div><dt>Hours</dt><dd>${vf(SITE.hours)}</dd></div></dl></div>
<div class="ct__next ${rv.trim()}"><div class="panel"><h3>What happens next</h3><ol class="np np--v"><li><span class="np__n n">1</span><div><b>You hear from us within minutes</b><p>We message you as soon as your request lands. Then we call, and you talk to a person who knows steel buildings.</p></div></li><li><span class="np__n n">2</span><div><b>You get your&nbsp;number, in writing</b><p>Locked for ${SITE.priceLockMonths} months.</p></div></li></ol><p class="np__end"><b>No pressure.</b> No harm if it just sits in a drawer.</p><p class="ct__call">Rather talk now? <a href="${SITE.phoneHref}">Call ${SITE.phone}</a></p></div></div></div></section>` });

// ---- Dealer program ---- (its own module: src/dealer.mjs)
add(dealerPage({ GLOGO }));

// ---- Welcome page for Facebook form leads ---- (its own module: src/welcome.mjs)
welcomePages({ GLOGO, STAR, cardPrice, priceFoot, bundleFoot, reviewsSection, financeCalc, coverageMap }).forEach(add);

// ---- Home page drafts for the owner to pick from (noindex, not linked) ---- (their own module: src/homevar.mjs)
homeVariations({ ALL_N: SHOW.n, HOME_META, homeHero, whatWeBuild, buildsSection, postsTeaser, GLOGO, STAR, WARRANTY, reviewsSection, financeCalc, coverageMap, localBar, slabSection, stackSection, buildingsSection, sizeCard, threeD, faqSection, ctaBand }).forEach(add);
import { trustPages } from './trust.mjs';
trustPages({ pages, quoteCheck, rcard, GLOGO, STAR }).forEach(add);
// ---- Six drafts of the "Six things. One invoice." section for the owner to pick from (noindex, not linked) ---- (src/stackvar.mjs)
import { stackVariations } from './stackvar.mjs';
stackVariations().forEach(add);
import { sizeShowcase, KIND_LINK } from './sizeshow.mjs';
import { newSizePages, newSizeHref } from './newsizes.mjs';
newSizePages({ interiorHero, heroLayShot, layFig, faqSection, reviewsSection, sizeCard, priceFoot, WARRANTY }).forEach(add);
// Three drafts of the Sizes & Prices page, built from the home page's product card (preview only, not linked, not indexed).

// ---- Blog ----
add({ path: '/blog/', ld: [crumbLD([['Home', '/'], ['Blog', '/blog/']])], title: 'Steel Building Guides & Advice | Southern Garage Co.', desc: 'Plain-English guides on steel garage costs, gauge, slabs, permits and sizing, from the crew that builds them.',
  body: `${interiorHero({ trail: [['Home', '/'], ['Blog', '/blog/']], h1: 'Straight answers on steel buildings.', lead: 'No jargon, no fluff. What things cost, what the specs mean, and what to ask before you order.' })}<section class="sec"><div class="wrap"><div class="posts">${POSTS.map(postCard).join('')}</div></div></section>${ctaBand()}` });
// Data articles: the tables are built from the same checked town data the town pages use, so an article and a town page can never disagree.
const stOf = (slug) => STATES.find((x) => x.slug === slug);
const townRows = PLACES.map((c) => ({ c, t: TOWN[c.key] })).filter((x) => x.t);
const byState = (rows) => STATES.map((st) => [st, rows.filter((x) => x.c.st === st.slug)]).filter(([, r]) => r.length);
const loadsData = () => {
  const w = townRows.map((x) => x.t.wind), sn = townRows.filter((x) => !x.t.snowCase).map((x) => x.t.snow);
  const top = [...townRows].sort((a, b) => b.t.wind - a.t.wind).slice(0, 5), snowy = [...townRows].filter((x) => !x.t.snowCase).sort((a, b) => b.t.snow - a.t.snow).slice(0, 5);
  const nm = (x) => `<a href="${x.c.path}">${x.c.name}, ${x.c.ab}</a>`;
  return { short: `The wind speed and snow load your building has to meet are set by where you build, not by the building company. Across the ${townRows.length} towns below, the design wind speed runs from ${Math.min(...w)} to ${Math.max(...w)} mph and the ground snow load from ${Math.min(...sn)} to ${Math.max(...sn)} pounds per square foot.`,
    body: `<h2>Where the numbers run highest</h2><p><strong>Wind:</strong> ${list(top.map((x) => `${nm(x)} (${x.t.wind} mph)`))}.</p><p><strong>Snow:</strong> ${list(snowy.map((x) => `${nm(x)} (${x.t.snow} psf)`))}.</p>
${byState(townRows).map(([st, rows]) => `<h2 id="${st.slug}">${st.name}</h2><div class="ltab"><div class="ltab__h"><span>Town</span><span>Wind</span><span>Farm</span><span>Snow</span></div>${rows.map((x) => `<a class="ltab__r" href="${x.c.path}"><b>${x.c.name}</b><span class="n">${x.t.wind} mph</span><span class="n">${x.t.windI} mph</span><span class="n">${x.t.snowCase ? 'Set locally' : `${x.t.snow} psf`}</span></a>`).join('')}</div>`).join('\n')}
<p class="twn__src">Wind is the ASCE 7-16 design wind speed for Risk Category II. Farm is the Risk Category I speed. Snow is the ASCE 7-16 ground snow load. Each value was read at the center of the town from the <a href="${ASCE_URL}" rel="noopener" target="_blank">ASCE Hazard Tool</a> map data in ${TOWN._checked}.</p>
<h2>What we do with your number</h2><p>Give us the address and the building is quoted for it, with the slab on the same quote. Engineer-stamped drawings are an add-on: the standard set is typically $300 to $500, and drawings made for your exact site are quoted per job. <a href="/#sg-quote">Get your whole number in about 30 seconds</a>, or read <a href="/blog/steel-building-permits/">what each state says about permits</a>.</p>` };
};
const SETBACK_TOPICS = ['setback', 'placement', 'max_size', 'max_height'];
const setbackData = () => {
  const rows = townRows.map((x) => ({ ...x, f: factOf(x.t, ...SETBACK_TOPICS) })).filter((x) => x.f.length);
  return { short: `Your city or county zoning rules set the distance, and it changes from town to town. Below are the setback, size and height rules we could read on official pages for ${rows.length} towns, each with a link to its source. Get the rule for your own zoning district in writing before you grade a pad.`,
    body: `${byState(rows).map(([st, r]) => `<h2 id="${st.slug}">${st.name}</h2>${r.map((x) => `<h3 class="prose__h3"><a href="${x.c.path}">${x.c.name}, ${x.c.ab}</a></h3>${factRows(x.f)}`).join('')}`).join('\n')}
${factNote}
<h2>Not on the list?</h2><p>We publish a rule only after reading it on the official page, and some city code libraries cannot be read that way. Each <a href="/steel-buildings/">town page</a> names the permit office to call. Once you know your spot, <a href="/#sg-quote">get your whole number in about 30 seconds</a>.</p>` };
};
const PERMIT_TOPICS = ['permit_required', 'permit_exempt', 'farm_exemption', 'state_code', 'homeowner_permit', 'contractor_license'];
const permitsData = () => {
  const rows = STATES.map((st) => [st, (TOWN._states[st.slug] || []).filter((f) => PERMIT_TOPICS.includes(f.topic))]).filter(([, f]) => f.length);
  return { body: `<h2>State by state</h2><p>These are the statewide rules we could read on each state’s official pages. Your city or county adds its own on top, and each state guide lists the permit offices town by town.</p>
${rows.map(([st, f]) => `<h3 class="prose__h3" id="${st.slug}"><a href="/steel-buildings/${st.slug}/">${st.name}</a></h3>${factRows(f)}`).join('\n')}
${factNote}
<h2>How close to the property line?</h2><p>Setbacks are a zoning rule, separate from the building permit. <a href="/blog/garage-setback-rules-by-town/">See the setback rules we found, town by town.</a></p>` };
};
// Cost guide: every number comes from PRICES, so the article, the size pages and the cards can never disagree.
const costData = () => { const priced = SIZES.filter((s) => PRICES[s.slug]), a = priced[0], b = S3040;
  const qa = priced.map((s) => [`How much does a ${s.w}x${s.l} metal building cost?`, priceSay(s)]);
  const sqft = (s) => (s.w * s.l).toLocaleString('en-US');
  const perSq = ['How much does a metal building cost per square foot?', 'We price by the building, not by the square foot, because the doors, the wall height and the slab do not grow in step with the floor. The table on this page shows the square feet of each size beside its two prices, so you can divide for yourself and compare it with a per-square-foot quote. Check that both quotes cover the same things first.'];
  const more = [perSq, ['Do these prices include the concrete slab?', `Each size has two prices. ${PRICE_COVERS} Every price is plus tax.`], ['Do the prices include delivery, install, permits and plans?', `Delivery and install are in both prices. ${PRICE_EXTRAS}`], ['Why would my quote be different from the typical price?', PRICE_LINE]];
  return { short: `${priceSay(a)} ${priceSay(b)} All ${priced.length} sizes are in the table below. ${PRICE_LINE}`,
    top: `<p>Here are our typical prices for ${priced.length} common sizes, each one as the building only and as the building with its concrete slab. After the table: what each price covers, each size in plain words, and what moves a quote up or down from there.</p>
<h2 id="prices">Typical prices for ${priced.length} sizes</h2>${priceTable()}${priceFoot('twn__src')}
<h2>What the two prices cover</h2><ul><li><strong>Building only:</strong> the steel building at the size shown, its two garage doors and one walk-in door, delivered and installed.</li><li><strong>Building + slab:</strong> the same building with the concrete slab. This is the bundle price.</li><li>Both are plus tax.</li><li><strong>Extra:</strong> permits and engineer-stamped drawings. The standard stamped set is typically $300 to $500, and drawings made for your exact site are quoted per job.</li></ul>
<h2 id="by-size">The price of each size, in plain words</h2>${qa.map(([q, an], i) => `<h3 class="prose__h3">${q}</h3><p>${an} <a href="/steel-buildings/${priced[i].slug}/">See the ${priced[i].w}×${priced[i].l} spec sheet.</a></p>`).join('')}
<h2 id="per-square-foot">What about cost per square foot?</h2><p>${perSq[1]}</p><div class="ptab__w"><table class="ptab"><thead><tr><th>Size</th><th>Floor</th><th>Building only</th><th>Building + slab</th></tr></thead><tbody>${priced.map((s) => { const p = priceOf(s.slug); return `<tr><th scope="row"><a href="/steel-buildings/${s.slug}/">${sName(s)}</a></th><td>${sqft(s)} sq ft</td><td>${p.only}</td><td>${p.slab}</td></tr>`; }).join('')}</tbody></table></div>${priceFoot('twn__src')}<p>A per-square-foot number hides what is in the price. A bigger building usually works out lower per square foot, and a quote without doors, install or a slab will always look lower than one with them. <a href="/blog/questions-to-ask-before-buying-a-steel-building/">Use these questions to line two quotes up.</a></p>
<h2 id="price-questions">Common questions about these prices</h2>${more.map(([q, an]) => `<h3 class="prose__h3">${q}</h3><p>${an}</p>`).join('')}`,
    ld: [faqLD([...qa, ...more]), priceListLD('Typical steel garage prices by size', '/blog/how-much-does-a-steel-garage-cost/')] }; };
const POST_DATA = { loads: loadsData, setbacks: setbackData, permits: permitsData, cost: costData, ...guideData({ SITE, SIZES, PRICES, DESIGNER, BUILDS, priceOf, faqLD, esc, fmtDate }) };
// Every guide ends with a short list of the guides and pages a reader of that guide is most likely to want next.
// (Dec 19 audit: six guides had only the blog index pointing at them.)
const KIT_LINK = ['/steel-garage-kits/', 'Steel garage kits vs installed: what you really pay'];
const SIZES_LINK = ['/sizes-and-prices/', 'Sizes and typical prices, side by side'];
const LAYOUTS_LINK = ['/metal-garage-layouts/', 'Metal garage layouts with typical prices'];
const GUIDE_NEXT = {
  'metal-building-insulation': ['metal-building-colors', 'how-tall-should-a-metal-garage-be', 'how-much-does-a-steel-garage-cost', LAYOUTS_LINK],
  'metal-building-with-lean-to': ['how-big-a-steel-garage-do-you-need', 'vertical-roof-vs-a-frame-roof', 'how-much-does-a-steel-garage-cost', LAYOUTS_LINK],
  'metal-building-colors': ['vertical-roof-vs-a-frame-roof', 'metal-building-insulation', 'steel-gauge-explained', 'how-much-does-a-steel-garage-cost'],
  'vertical-roof-vs-a-frame-roof': ['steel-gauge-explained', 'metal-building-wind-and-snow-loads', 'clear-span-vs-post-frame', 'how-much-does-a-steel-garage-cost'],
  'how-tall-should-a-metal-garage-be': ['how-big-a-steel-garage-do-you-need', 'metal-building-with-lean-to', 'how-much-does-a-steel-garage-cost', LAYOUTS_LINK],
  'questions-to-ask-before-buying-a-steel-building': ['how-much-does-a-steel-garage-cost', KIT_LINK, 'clear-span-vs-post-frame', 'slab-footing-or-gravel'],
  'how-much-does-a-steel-garage-cost': ['how-big-a-steel-garage-do-you-need', KIT_LINK, 'slab-footing-or-gravel', 'questions-to-ask-before-buying-a-steel-building'],
  'steel-gauge-explained': ['clear-span-vs-post-frame', 'vertical-roof-vs-a-frame-roof', 'metal-building-wind-and-snow-loads', 'how-much-does-a-steel-garage-cost'],
  'slab-footing-or-gravel': ['how-much-does-a-steel-garage-cost', 'steel-building-permits', 'how-big-a-steel-garage-do-you-need', KIT_LINK],
  'clear-span-vs-post-frame': ['steel-gauge-explained', 'vertical-roof-vs-a-frame-roof', 'how-much-does-a-steel-garage-cost', KIT_LINK],
  'how-big-a-steel-garage-do-you-need': ['how-tall-should-a-metal-garage-be', 'how-much-does-a-steel-garage-cost', 'clear-span-vs-post-frame', SIZES_LINK],
  'steel-building-permits': ['garage-setback-rules-by-town', 'metal-building-wind-and-snow-loads', 'slab-footing-or-gravel', 'questions-to-ask-before-buying-a-steel-building'],
  'metal-building-wind-and-snow-loads': ['steel-building-permits', 'steel-gauge-explained', 'vertical-roof-vs-a-frame-roof', 'clear-span-vs-post-frame'],
  'garage-setback-rules-by-town': ['steel-building-permits', 'how-big-a-steel-garage-do-you-need', 'metal-building-wind-and-snow-loads', 'slab-footing-or-gravel'],
};
const relatedGuides = (slug) => {
  const rows = (GUIDE_NEXT[slug] || []).map((r) => { if (Array.isArray(r)) return r; const g = POSTS.find((x) => x.slug === r); if (!g) throw new Error(`related guide not found: ${r}`); return [`/blog/${g.slug}/`, g.title]; });
  return rows.length ? `<h2 id="read-next">Read next</h2><ul>${rows.map(([href, t]) => `<li><a href="${href}">${esc(t)}</a></li>`).join('')}</ul>` : '';
};
for (const p0 of POSTS) {
  const extra = p0.data ? POST_DATA[p0.data]() : {}, p = { ...p0, short: extra.short || p0.short, body: (extra.top || '') + p0.body + (extra.body || '') };
  add({ path: `/blog/${p.slug}/`, quiz: true, ld: [crumbLD([['Home', '/'], ['Blog', '/blog/'], [p.title, `/blog/${p.slug}/`]]), { '@context': 'https://schema.org', '@type': 'Article', headline: p.title, description: p.desc, datePublished: p.date, dateModified: p.date, author: { '@type': 'Organization', name: SITE.name }, publisher: { '@type': 'Organization', name: SITE.name, logo: { '@type': 'ImageObject', url: abs('/brand/logo.png') } }, mainEntityOfPage: abs(`/blog/${p.slug}/`), image: abs(`/blog/${p.slug}-1280.webp`) }, ...(extra.ld || [])], ogImage: `/blog/${p.slug}-1280.webp`,
    title: p.seo, desc: p.desc,
    body: `<section class="phero phero--solo"><div class="wrap phero__grid"><div>${breadcrumbs([['Home', '/'], ['Blog', '/blog/'], [p.title, `/blog/${p.slug}/`]])}<h1 style="font-size:clamp(32px,4vw,50px)">${p.title}</h1><div class="article-meta"><span>${p.read} min read</span><span>Updated ${fmtDate(p.date)}</span></div></div></div></section>
<section class="sec"><div class="wrap split split--post"><article class="prose">${photo('post-' + p.slug, { cls: 'prose__cover', eager: true })}${p.short ? `<div class="tldr"><b>The short answer</b><p>${p.short}</p></div>` : ''}${p.body}${relatedGuides(p.slug)}</article><aside class="aside">${quizCard()}</aside></div></section>${postsTeaser()}` });
}

// ---- Legal / utility ----
const legal = (title, h1, body) => ({ path: `/${title}/`, popup: false, ld: [crumbLD([['Home', '/'], [h1, `/${title}/`]])], title: `${h1} | Southern Garage Co.`, desc: `${h1} for southerngarage.com, the website of Southern Garage Co. in Clanton, Alabama.`, body: `${interiorHero({ trail: [['Home', '/'], [h1, `/${title}/`]], h1, lead: vf('Draft for legal review before launch.') })}<section class="sec"><div class="wrap"><div class="prose">${body}</div></div></section>` });
add(legal('privacy', 'Privacy policy', `<p>This policy explains what ${SITE.name} collects through southerngarage.com and how it is used.</p><h2>What we collect</h2><p>Information you enter in our forms, name, phone number, email address, ZIP code, and what you are looking to build, plus basic analytics such as pages visited and the ad or link that brought you here.</p><h2>Analytics and advertising tools</h2><p>We use Google Analytics and the Meta (Facebook) pixel to count visits, taps on our phone number and form submissions and to measure our advertising. We may also use these tools to show our ads to people who have visited this site. You can turn off personalized ads in your Google and Meta ad settings. These tools set cookies and receive the pages you view and a general location from your internet connection. Our own code does not send the name, phone number, email or ZIP you type into a form to these tools. Google’s tag on this site is set to detect an email address, phone number or address typed into a form and send it to Google in scrambled (hashed) form, to help match visits to enquiries.</p><h2>Your approximate location</h2><p>To show the nearest city we serve, the site looks up an approximate location from your internet connection (through GeoJS). We keep only the name of the nearest city, in your own browser, and do not store your coordinates.</p><h2>How we use it</h2><p>To prepare and send your quote, to contact you by phone, text or email about it, and to improve the site and our advertising. Consent to be contacted is not a condition of purchase. Reply STOP to any text to opt out.</p><h2>Who we share it with</h2><p>Service providers that help us run our business (such as our customer-management and messaging tools and financing partners you choose to apply with). We do not sell your personal information.</p><h2>Your choices</h2><p>To see, correct or delete your information, call ${SITE.phone}.</p>`));
add(legal('terms', 'Terms of use', `<p>By using southerngarage.com you agree to these terms.</p><h2>Prices and quotes</h2><p>Prices shown are effective on the date listed and are not an offer until confirmed in a written quote. Financing is subject to approved credit.</p><h2>Photos and content</h2><p>Photos labeled as real builds show work we performed. Images labeled “concept only” are illustrations.</p><h2>Limitation</h2><p>This site is provided as is. Nothing here is a substitute for a written quote and engineered plans for your site.</p>`));
add({ path: '/thank-you/', noindex: true, quiz: false, popup: false, ld: [], title: 'Thank you | Southern Garage Co.', desc: 'Your request was received. A Southern Garage Building Expert will reach out with your price, in writing.', body: `<section class="sec"><div class="wrap"><div class="eyebrow">Received</div><h1>You’re all set.</h1><p class="lead" style="margin:18px 0 28px">You’ll hear from us within minutes. A Building Expert will reach out with your number, in writing, locked for ${SITE.priceLockMonths} months.</p><a class="btn" style="max-width:100%;white-space:normal;text-align:center;line-height:1.3;padding:12px 22px" href="${SITE.phoneHref}">Need it faster? Call ${SITE.phone}</a></div></section>` });
export const notFound = { path: '/404.html', popup: false, noindex: true, ld: [], title: 'Page not found | Southern Garage Co.', desc: 'That page moved or never existed. Try the sizes and prices page, or call Southern Garage Co. and we will point you right.', body: `<section class="sec"><div class="wrap"><div class="eyebrow">404</div><h1>That page moved.</h1><p class="lead" style="margin:18px 0 28px">Try the sizes page, or call and we’ll point you right.</p><div class="phero__cta"><a class="btn" href="/sizes-and-prices/">Sizes &amp; prices</a><a class="btn btn--ghost" href="/">Home</a></div></div></section>` };
