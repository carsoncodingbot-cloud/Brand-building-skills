// Size pages for the priced layouts whose footprint is not one of the nine standard sizes: /steel-buildings/<WxL>/.
// Built from LAYOUTS in data.mjs, nothing else. A layout gets a page when its width x length is not in SIZES and it has at
// least one picture. Add a layout with pictures to LAYOUTS and its page appears; the "also priced" lines of LAYOUT_GROUPS
// (no pictures yet) get none. Carports and the barn are not in LAYOUTS, so they never get one here.
//
// What these pages say, and where it comes from (no new claims):
//   - Size, wall height, doors, windows, colors as drawn, the price string and its date: that layout's own entry in LAYOUTS
//     and LAYOUT_PRICE. Prices are printed exactly as stored, always with "+ tax" / "plus tax" and the effective date.
//   - A layout with the owner's own with-slab price (`slab` in data.mjs) prints it as a second price card. Where none exists,
//     the slab is "a separate line on your written quote" (LAYOUT_PRICE.short).
//   - Lines the site already says of every building: delivery and install in the price, permits and stamped drawings extra
//     (PRICE_INFO.extras), the 6-month price lock, the typical delivery window, the warranty line, colors picked from the chart.
//   - Floor area is the spec's own figure. The only arithmetic is floor area differences against the standard sizes.
// Same page design as the nine standard size pages: hero with the building picture, price cards, spec sheet with the
// tap-through pictures (heroLayShot and layFig from pages.mjs). Reuses the site's own classes only; site.css is not touched.
import { SITE, SIZES, PRICES, PRICE_INFO, LAYOUTS, LAYOUT_GROUPS, LAYOUT_PRICE, layDate } from './data.mjs';
import { esc, num, abs, ARROW, crumbLD, faqLD, ctaBand } from './lib.mjs';

const rv = ' rv';
const LAY_DATE = new Date(`${LAYOUT_PRICE.effective}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const NOT_QUOTE = 'Not a quote: your exact price depends on where the building goes.';
const DELIVERY = `Typical delivery is ${SITE.deliveryWeeks} weeks.`;
const STD = new Set(SIZES.map((s) => `${s.w}x${s.l}`));
const key = (l) => `${l.w}x${l.l}`;

// Every layout whose footprint has no standard page and that has at least one picture, grouped by footprint (in LAYOUTS order).
const NEW = (() => { const m = new Map();
  for (const l of LAYOUTS) { if (STD.has(key(l)) || !(l.views || []).length) continue; if (!m.has(key(l))) m.set(key(l), []); m.get(key(l)).push(l); }
  return [...m].map(([slug, lays]) => ({ slug, w: lays[0].w, l: lays[0].l, lays, path: `/steel-buildings/${slug}/` })).sort((a, b) => a.w * a.l - b.w * b.l); })();
const BY_ID = new Map(NEW.flatMap((n) => n.lays.map((l) => [l.id, n])));

// The building's own word for itself, read from its picture's description ("a 40 by 50 steel shop ..."). Defaults to building.
const nounOf = (lay) => ((lay.views[0].alt.match(/steel (garage|shop|building)\b/) || [])[1] || 'building');
const dims = (l) => `${l.w}×${l.l}×${l.h}`;
const feet = (l) => `${l.w}′ × ${l.l}′ × ${l.h}′`;
const nw = (t) => `<span style="white-space:nowrap">${t}</span>`;
// Spec rows that describe openings (everything except the overall size and floor area).
const openRows = (lay) => lay.spec.filter(([k]) => !/^(Building|Floor area)$/.test(k));
const low = (v) => (/^[A-Z](?![A-Z0-9])/.test(v) ? v[0].toLowerCase() + v.slice(1) : v);
const openSay = (lay) => openRows(lay).map(([k, v]) => `${k.toLowerCase()}: ${low(v)}`).join('; ');
const areaRow = (lay) => (lay.spec.find(([k]) => k === 'Floor area') || [])[1] || `${num(lay.w * lay.l)} sq ft`;
const noPosts = (lay) => /no posts/.test(areaRow(lay));
// Wall by wall, read from the pictures' own descriptions ("... corner: the front gable wall with one 8 by 8 roll-up door, and
// the plain left side wall"). Only walls a picture shows are listed; anything that does not parse is left out.
const WALLS = ['front gable wall', 'right side wall', 'left side wall', 'back gable wall'];
const wallsOf = (lay) => { const m = new Map();
  for (const v of lay.views) { const d = (v.alt.split(/ corner: /)[1] || ''); for (const ph of d.split(/, and (?=the )/)) { const x = ph.match(/^the (plain )?((?:front|back) gable wall|(?:left|right) side wall)(?: with (.+))?$/); if (x && !m.has(x[2])) m.set(x[2], x[1] ? 'No openings' : x[3] ? x[3][0].toUpperCase() + x[3].slice(1) : ''); } }
  return WALLS.filter((w) => m.get(w)).map((w) => [w[0].toUpperCase() + w.slice(1), m.get(w)]); };
const amount = (p) => Number(p.replace(/[$,]/g, ''));
const quoteBtn = (lay, cls = 'btn') => `<button type="button" class="${cls}" data-quote-size="${lay.w}x${lay.l}x${lay.h}">Price this building ${ARROW}</button>`;

// Standard sizes nearest by floor area (ties: smaller first), shown smallest to largest.
const nearest = (n, k = 3) => [...SIZES].filter((s) => PRICES[s.slug]).sort((a, b) => Math.abs(a.w * a.l - n.w * n.l) - Math.abs(b.w * b.l - n.w * n.l) || a.w * a.l - b.w * b.l).slice(0, k).sort((a, b) => a.w * a.l - b.w * b.l);
const areaCmp = (n, s) => { const d = s.w * s.l - n.w * n.l; return d === 0 ? 'the same floor area' : `${num(Math.abs(d))} sq ft ${d > 0 ? 'more' : 'less'} floor`; };

// ---------- Links in from other pages ----------
// The page for a layout, if it has one (layouts page uses it for a text link).
export const newSizeHref = (lay) => { const n = lay && BY_ID.get(lay.id); return n && LAYOUTS.includes(lay) ? n.path : ''; };
// One compact block for /sizes-and-prices/: each extra building with its openings, its building-only price and its page.
// The rows for the picture price list on /sizes-and-prices/: each extra building with its first picture, what it is, its
// building-only price exactly as stored, and its page. One row per stored price.
export const newSizeRows = () => NEW.flatMap((n) => n.lays.flatMap((lay) => lay.prices.map(([k, p]) => ({ href: n.path, v: lay.views[0], name: dims(lay), sub: `${k ? `${k}. ` : ''}${lay.kicker}`, area: lay.w * lay.l, price: p }))));
export const NEW_SIZE_NOTE = `${LAYOUT_PRICE.short} ${NOT_QUOTE} Effective ${LAY_DATE}.`; // not used by any page since the Dec 19 sizes page

// ---------- The pages ----------
export const newSizePages = ({ interiorHero, heroLayShot, layFig, faqSection, reviewsSection, sizeCard, priceFoot, WARRANTY }) => NEW.map((n) => {
  const lay = n.lays[0], noun = nounOf(lay), name = `${n.w}×${n.l}`, plain = `${n.w}x${n.l}`, grp = LAYOUT_GROUPS.find((g) => g.id === lay.group);
  const trail = [['Home', '/'], ['Steel buildings', '/steel-buildings/'], [name, n.path]];
  const near = nearest(n), others = NEW.filter((x) => x !== n);
  const sib = others.filter((x) => x.lays.some((l) => l.group === lay.group)).sort((a, b) => Math.abs(a.w * a.l - n.w * n.l) - Math.abs(b.w * b.l - n.w * n.l))[0];
  const walls = wallsOf(lay), wallSay = walls.map(([w, d]) => `${w.toLowerCase()}: ${low(d)}`).join('; ');
  const price1 = lay.prices.length === 1 ? lay.prices[0][1] : '';
  // Two layouts on one footprint (26×30, Dec 20 2026): each gets its own price block, spec sheet, question and anchor, named by its doors.
  const multi = n.lays.length > 1, tail = (l) => l.name.replace(/^[\d×]+ /, ''), tailx = (l) => tail(l).replace(/×/g, 'x'), anc = (l, k) => (multi && l !== lay ? `${k}-${l.id}` : k);

  // Price: the building-only price as stored. The slab has no number for this size, so it says where it goes.
  const priceBlock = (l) => `<section class="sec sec--paper prc" id="${anc(l, 'price')}"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">The price</div><h2>What the ${nw(name)}${multi ? ` ${tail(l)}` : ''} costs.</h2></div><p class="lead">${PRICE_INFO.line}</p></div>
<div class="prc__grid${rv}">${l.prices.length ? l.prices.map(([k, p]) => `<div class="prc__card"><span class="twn__lab">${k || 'Building only'}</span><b class="prc__n n">${p}<small>plus tax</small></b><ul class="bcard__in"><li><span class="n">${feet(l)} steel ${noun}</span></li>${openRows(l).map(([a, b]) => `<li><span>${a}: ${b}</span></li>`).join('')}<li><span>Delivery and install</span></li></ul></div>`).join('') : `<div class="prc__card"><span class="twn__lab">Building only</span><p class="lead">On your written quote.</p></div>`}
${l.slab ? `<div class="prc__card"><span class="twn__lab">Building + concrete slab</span><b class="prc__n n">${l.slab}<small>plus tax</small></b><ul class="bcard__in"><li><span class="n">${feet(l)} steel ${noun}</span></li>${openRows(l).map(([a, b]) => `<li><span>${a}: ${b}</span></li>`).join('')}<li><span>Concrete slab</span></li><li><span>Delivery and install</span></li></ul><p style="margin-bottom:12px"><a class="lnk" style="min-height:44px" href="/concrete-slabs/">How we pour the slab ${ARROW}</a></p></div>` : `<div class="prc__card"><span class="twn__lab">Concrete slab</span><p class="lead" style="color:var(--t1)">A separate line on your written quote. We pour the concrete too: ask for the slab with your ${nw(name)} and it goes on the same invoice as the steel, the doors, delivery and install.</p><p style="margin-bottom:12px"><a class="lnk" style="min-height:44px" href="/concrete-slabs/">How we pour the slab ${ARROW}</a></p></div>`}</div>
<div class="prc__foot${rv}"><p class="twn__src">${l.slab ? LAYOUT_PRICE.shortSlab : LAYOUT_PRICE.short} ${PRICE_INFO.extras} ${NOT_QUOTE} Effective ${layDate(l)}.</p><div class="phero__cta">${quoteBtn(l)}<a class="btn btn--ghost" href="/financing/">Financing with Hearth</a></div></div></div></section>`;

  // Spec sheet, laid out like the nine standard size pages (Dec 19 2026, owner: "where is the photo ... why can't I tap through
  // the photos like other building pages ... the spec sheet is confusing and cluttered"): the pictures on the left on the same
  // tap-through switcher, ONE list of facts on the right. What the price covers is on the price cards above; it is not repeated here.
  const kvs = (rows) => `<dl class="kv">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd${/\d/.test(v) ? ' class="n"' : ''}>${v}</dd></div>`).join('')}</dl>`;
  const spec = (l) => `<section class="sec" id="${anc(l, 'spec')}"><div class="wrap split split--top"><div class="${rv.trim()}"><div class="eyebrow">Spec sheet</div><h2 class="n">${feet(l)}</h2><p class="lead" style="margin-top:18px">${l.kicker}. ${areaRow(l).replace(/^([\d,]+) sq ft/, '$1 sq ft of floor').replace(', no posts', ' with no posts in it')}.</p>${layFig({ ...l, noun }).replace('class="lay__media"', 'class="lay__media lay__media--sv lay__media--w"')}
<div class="phero__cta">${quoteBtn(l)}<a class="btn btn--ghost" href="/metal-garage-layouts/#${l.id}">See every layout</a></div></div><div class="${rv.trim()}">
${kvs([...l.spec.filter(([k]) => k !== 'Building'), ['Wall height', `${l.h}′`], ['Colors as drawn', l.shown[0].toUpperCase() + l.shown.slice(1)], ['Concrete slab', l.slab ? `${l.slab} plus tax with the building` : 'Separate line on your quote'], ['Price lock', `${SITE.priceLockMonths} months, in writing`], ['Typical delivery', `${SITE.deliveryWeeks} weeks`]])}
<p class="note" style="margin-top:14px">${WARRANTY[0].toUpperCase() + WARRANTY.slice(1)}. Walls, roof, trim and doors are each picked from our color chart, and your choice is written on your quote.</p></div></div></section>`;

  // Where it sits: the layouts page, the nearest standard sizes by floor area, and the other extra sizes.
  const compare = `<section class="sec sec--dark2" id="compare"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Compare</div><h2>The nearest standard sizes.</h2></div><p class="lead">The ${name} has ${areaRow(lay).replace(/, no posts$/, '')} of floor. ${near.map((s) => `The ${s.w}×${s.l} has ${areaCmp(n, s)}`).join('. ')}. Each one is priced building only and with the concrete slab.</p></div>
<div class="cards cards--3">${near.map((s) => sizeCard(s)).join('')}</div>${priceFoot('note cards__price')}<p class="note">Shown in Pewter Gray with a black roof and trim. The images are illustrations of each size.</p>
<p class="note">The ${name} is on our layouts page${grp ? `, under “${grp.name}”` : ''}.${others.length ? ` Other sizes with a layout price and their own page:` : ''}</p>
<nav class="chips" style="margin-top:14px" aria-label="More sizes">${others.map((x) => `<a class="chip n" href="${x.path}">${x.w}×${x.l}</a>`).join('')}<a class="chip" href="/metal-garage-layouts/#${grp ? grp.id : 'layouts'}">All layouts</a><a class="chip" href="/sizes-and-prices/">All sizes &amp; prices</a></nav></div></section>`;

  // Questions answered from this building's own facts.
  const nearTxt = near.map((s) => `the ${s.w}×${s.l} (${num(s.w * s.l)} sq ft)`);
  const faq = [
    ...n.lays.map((l) => [`How much does a ${plain} metal ${noun}${multi ? ` ${tailx(l)}` : ''} cost?`, l.prices.length
      ? `The ${dims(l)} on this page (${openSay(l)}) is typically ${l.prices.map(([k, p]) => `${p} plus tax${k ? ` ${k.toLowerCase()}` : ''}`).join(', or ')} for the building, delivered and installed, effective ${layDate(l)}. ${l.slab ? `With its concrete slab it is typically ${l.slab} plus tax. Typical prices, not a quote.` : 'Typical price, not a quote; the slab is a separate line.'}`
      : `It is priced on your written quote. Tell us where it goes and we will price it for you.`]),
    [`Is a concrete slab in the ${plain} price?`, multi ? n.lays.map((l) => (l.slab ? `The ${dims(l)} ${tail(l)} has two prices: ${l.prices[0][1]} plus tax for the building, delivered and installed, and ${l.slab} plus tax with its concrete slab, poured by our crew.` : `The ${dims(l)} ${tail(l)} price is for the building, delivered and installed, plus tax; its slab is a separate line on your written quote, and our crew can pour it.`)).join(' ') : lay.slab ? `There are two prices. ${price1} plus tax is the ${dims(lay)} building, delivered and installed. ${lay.slab} plus tax is the same building with its concrete slab, poured by our crew.` : `No. The ${dims(lay)} price is for the building, delivered and installed, plus tax. The slab is a separate line on your written quote, and our crew can pour it.`],
    [`What doors and windows does this ${plain} ${noun} have?`, multi ? `This page has ${n.lays.length} layouts as drawn. ${n.lays.map((l) => `The ${dims(l)} ${tail(l)}: ${openSay(l)}.`).join(' ')} More doors, taller doors and different placements are quoted on the same sheet.` : `As drawn: ${openSay(lay)}.${walls.length ? ` Wall by wall, the pictures show the ${wallSay}.` : ''} More doors, taller doors and different placements are quoted on the same sheet.`],
    ...(sib ? [[`What is the difference between the ${name} and the ${sib.w}×${sib.l}?`, (() => { const o = sib.lays[0], same = JSON.stringify(openRows(o)) === JSON.stringify(openRows(lay));
      return `The ${sib.w}×${sib.l}×${o.h} has ${num(sib.w * sib.l)} square feet of floor against ${num(n.w * n.l)} here${o.h === lay.h ? `, with the same ${lay.h}-foot walls` : `, with ${o.h}-foot walls instead of ${lay.h}-foot`}. ${same ? 'Its doors and windows are the same as drawn here.' : `As drawn, it has ${openSay(o)}.`}${o.prices.length === 1 && price1 ? ` Typical prices for the building: ${price1} plus tax for the ${name}, ${o.prices[0][1]} plus tax for the ${sib.w}×${sib.l}, ${layDate(lay) === layDate(o) ? `both effective ${layDate(lay)}` : `effective ${layDate(lay)} and ${layDate(o)}`}.` : ''}`; })()]] : []),
    [`How big is a ${plain} ${noun} inside?`, `${n.w} feet wide and ${n.l} feet long, with ${lay.h}-foot walls: ${areaRow(lay).replace(/^([\d,]+) sq ft/, '$1 square feet of floor').replace(', no posts', ', with no posts')}.`],
    [`How does the ${name} compare with your standard sizes?`, `It has ${num(n.w * n.l)} square feet of floor. The nearest of our ${SIZES.length} standard sizes are ${nearTxt.slice(0, -1).join(', ')} and ${nearTxt[nearTxt.length - 1]}. Each has a typical price building only and with the concrete slab.`],
    [`Are delivery, install, permits and plans in the ${plain} price?`, `Delivery and install are in the price. ${PRICE_INFO.extras}`],
    [`Can I change the colors on the ${name}?`, `Yes. The pictures show ${multi ? n.lays.map((l) => `${l.shown} on the layout ${tail(l)}`).join(', and ') : lay.shown}; yours are picked from our color chart and written on your quote.`],
  ];

  // Structured data: one Product per layout, one Offer per stored price (building only, plus tax), and a with-slab Offer only where the owner gave that price.
  const productLD = (l) => (l.prices.length ? { '@context': 'https://schema.org', '@type': 'Product', '@id': `${abs(n.path)}#product${n.lays.length > 1 ? `-${l.id}` : ''}`, name: `${l.w}x${l.l}x${l.h} steel ${noun}${multi ? ` ${tailx(l)}` : ''}`, description: `${l.pitch} ${PRICE_INFO.line}`, image: abs(l.views[0].src), url: abs(n.path), category: 'Steel buildings', brand: { '@type': 'Brand', name: SITE.name },
    additionalProperty: [['Width', l.w], ['Length', l.l], ['Wall height', l.h]].map(([nm, value]) => ({ '@type': 'PropertyValue', name: nm, value, unitCode: 'FOT' })),
    offers: l.prices.map(([k, p]) => ({ '@type': 'Offer', name: k || 'Building only', description: `${l.w} ft × ${l.l} ft × ${l.h} ft steel ${noun}, ${openSay(l).replace(/′/g, ' ft').replace(/″/g, ' in')}, delivered and installed. Plus tax. The concrete slab, permits and engineered plans are extra. Typical price, not a quote.`, price: amount(p), priceCurrency: 'USD', priceSpecification: { '@type': 'UnitPriceSpecification', price: amount(p), priceCurrency: 'USD', valueAddedTaxIncluded: false }, validFrom: l.eff || LAYOUT_PRICE.effective, availability: 'https://schema.org/MadeToOrder', url: `${abs(n.path)}#${anc(l, 'price')}`, seller: { '@id': abs('/#business') } })).concat(l.slab ? [{ '@type': 'Offer', name: 'Building + concrete slab', description: `${l.w} ft × ${l.l} ft × ${l.h} ft steel ${noun} with its concrete slab, delivered and installed. Plus tax. Permits and engineered plans are extra. Typical price, not a quote.`, price: amount(l.slab), priceCurrency: 'USD', priceSpecification: { '@type': 'UnitPriceSpecification', price: amount(l.slab), priceCurrency: 'USD', valueAddedTaxIncluded: false }, validFrom: l.eff || LAYOUT_PRICE.effective, availability: 'https://schema.org/MadeToOrder', url: `${abs(n.path)}#${anc(l, 'price')}`, seller: { '@id': abs('/#business') } }] : []) } : null);

  const lead = `${lay.pitch} ${price1 ? `Typically <b class="n">${price1}</b> plus tax for the building, delivered and installed${lay.slab ? `, or <b class="n">${lay.slab}</b> plus tax with its concrete slab` : ''}.` : lay.prices.length ? `${lay.prices.length} typical prices for the building, each plus tax, are listed below.` : ''}${multi ? n.lays.slice(1).map((l) => ` Also on this page: the ${dims(l)} ${tail(l)}${l.prices.length === 1 ? `, typically <b class="n">${l.prices[0][1]}</b> plus tax for the building${l.slab ? `, or <b class="n">${l.slab}</b> plus tax with its concrete slab` : ''}` : ''}.`).join('') : ''}`;
  const openShort = lay.name.replace(/^[\d×]+ /, '').replace(/×/g, 'x');
  return {
    path: n.path, quiz: true, preset: { size: `${lay.w}x${lay.l}x${lay.h}` }, ogImage: lay.views[0].src,
    ld: [crumbLD(trail), faqLD(faq), ...n.lays.map(productLD).filter(Boolean)],
    title: `${plain} Metal ${noun[0].toUpperCase() + noun.slice(1)}: Price & Specs | Southern Garage Co.`,
    desc: `${plain}x${lay.h} metal ${noun} ${openShort}: ${price1 ? `typically ${price1} plus tax for the building, delivered and installed` : 'priced on your written quote'}. ${areaRow(lay)}. ${lay.slab ? `With slab ${lay.slab} plus tax.` : 'Slab quoted separately.'}${multi ? n.lays.slice(1).map((l) => ` Also ${tailx(l)}${l.prices.length === 1 ? `: ${l.prices[0][1]} plus tax${l.slab ? `, ${l.slab} with slab` : ''}` : ''}.`).join('') : ''}`,
    body: `${interiorHero({ trail, h1: `${name} steel ${noun}`, lead, quiz: true, figure: heroLayShot(lay.views[0], feet(lay), `Steel ${noun} · ${areaRow(lay).replace(/, no posts$/, '')}`, '#spec', 'See the specs') })}
${n.lays.map((l) => priceBlock(l) + spec(l)).join('')}${reviewsSection()}${compare}
${faqSection(faq, true, `${name}: your questions.`)}${ctaBand()}`,
  };
});
