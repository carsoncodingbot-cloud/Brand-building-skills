// Size pages for the priced layouts whose footprint is not one of the nine standard sizes: /steel-buildings/<WxL>/.
// Built from LAYOUTS in data.mjs, nothing else. A layout gets a page when its width x length is not in SIZES and it has at
// least one picture. Add a layout with pictures to LAYOUTS and its page appears; the "also priced" lines of LAYOUT_GROUPS
// (no pictures yet) get none. Carports and the barn are not in LAYOUTS, so they never get one here.
//
// What these pages say, and where it comes from (no new claims):
//   - Size, wall height, doors, windows, colors as drawn, the price string and its date: that layout's own entry in LAYOUTS
//     and LAYOUT_PRICE. Prices are printed exactly as stored, always with "+ tax" / "plus tax" and the effective date.
//   - No with-slab price exists for these sizes, so the slab is "a separate line on your written quote" (LAYOUT_PRICE.short).
//   - Lines the site already says of every building: delivery and install in the price, permits and stamped drawings extra
//     (PRICE_INFO.extras), the 6-month price lock, the typical delivery window, the warranty line, colors picked from the chart.
//   - Floor area is the spec's own figure. The only arithmetic is floor area differences against the standard sizes.
// Reuses the site's own classes only (sec, kv, prc, lay__fig, lay__pr, cards, checks); site.css is not touched.
import { SITE, SIZES, PRICES, PRICE_INFO, LAYOUTS, LAYOUT_GROUPS, LAYOUT_PRICE } from './data.mjs';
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
export const newSizeList = () => (NEW.length ? `<div class="lay__pr${rv}" style="margin-top:28px"><p class="lay__prh">More buildings with a typical price, building only</p><ul>${NEW.flatMap((n) => n.lays.flatMap((lay) => lay.prices.map(([k, p]) => `<li><span class="lay__lbl"><a href="${n.path}" class="o"><b class="n">${dims(lay)}</b></a> ${k ? `${k}. ` : ''}${openRows(lay).map(([a, b]) => `${a}: ${b}`).join(' · ')}</span><span class="lay__amt"><b class="n">${p}</b> <small>+ tax</small></span></li>`))).join('')}</ul><p class="lay__prn">${LAYOUT_PRICE.short} ${NOT_QUOTE} Effective ${LAY_DATE}. These sizes have one typical price each, for the building only.</p></div>` : '');

// ---------- The pages ----------
export const newSizePages = ({ interiorHero, faqSection, reviewsSection, sizeCard, priceFoot, WARRANTY }) => NEW.map((n) => {
  const lay = n.lays[0], noun = nounOf(lay), name = `${n.w}×${n.l}`, plain = `${n.w}x${n.l}`, grp = LAYOUT_GROUPS.find((g) => g.id === lay.group);
  const trail = [['Home', '/'], ['Steel buildings', '/steel-buildings/'], [name, n.path]];
  const near = nearest(n), others = NEW.filter((x) => x !== n);
  const sib = others.filter((x) => x.lays.some((l) => l.group === lay.group)).sort((a, b) => Math.abs(a.w * a.l - n.w * n.l) - Math.abs(b.w * b.l - n.w * n.l))[0];
  const walls = wallsOf(lay), wallSay = walls.map(([w, d]) => `${w.toLowerCase()}: ${low(d)}`).join('; ');
  const price1 = lay.prices.length === 1 ? lay.prices[0][1] : '';

  // Pictures: every view, whole, at its own shape (lay__fig: width 100%, height auto). Each one says it is an illustration.
  const fig = (l, v) => `<figure class="lay__fig${rv}"><a href="${v.big}" target="_blank" rel="noopener" aria-label="Open the ${esc(v.label.toLowerCase())} view full size"><img src="${v.src}" srcset="${v.small} 640w, ${v.src} 1280w, ${v.big} 2560w" sizes="${l.views.length > 2 ? '(max-width:640px) 100vw, (max-width:1100px) 50vw, 400px' : '(max-width:1100px) 100vw, 600px'}" width="1280" height="720" alt="${esc(v.alt)}" loading="lazy" decoding="async"></a><figcaption><b>Illustration</b>, ${esc(v.label.toLowerCase())}: ${esc(v.alt.replace(/^Illustration: /, '').replace(/^an? /, 'the '))}.</figcaption></figure>`;
  const gallery = (l) => `<section class="sec sec--paper" id="pictures"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">${l.views.length > 1 ? `${l.views.length} views` : 'The picture'}</div><h2>The ${nw(name)}, ${l.views.length > 1 ? `from ${l.views.length === 2 ? 'two' : l.views.length === 3 ? 'three' : num(l.views.length)} corners` : 'as drawn'}.</h2></div><p class="lead">${l.views.length > 1 ? `Seen from ${l.views.map((v) => `the ${v.label.toLowerCase()}`).join(l.views.length > 2 ? ', ' : ' and ').replace(/, (the [^,]+)$/, ' and $1')}` : `Seen from the ${l.views[0].label.toLowerCase()}`}. These are all the views we have drawn of the ${dims(l)}.</p></div>
<div class="${l.views.length > 2 ? 'cards cards--3' : l.views.length === 2 ? 'split' : ''}"${l.views.length === 1 ? ' style="max-width:760px"' : ''}>${l.views.map((v) => fig(l, v)).join('')}</div>
<p class="note">Illustrations made from our 3D drawing of this ${noun}, not a photo of a customer’s job. Shown: ${l.shown}. Tap one to open it full size.</p></div></section>`;

  // Price: the building-only price as stored. The slab has no number for this size, so it says where it goes.
  const priceBlock = (l) => `<section class="sec prc" id="price"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">The price</div><h2>What the ${nw(name)} costs.</h2></div><p class="lead">${PRICE_INFO.line}</p></div>
<div class="prc__grid${rv}">${l.prices.length ? l.prices.map(([k, p]) => `<div class="prc__card"><span class="twn__lab">${k || 'Building only'}</span><b class="prc__n n">${p}<small>plus tax</small></b><ul class="bcard__in"><li><span class="n">${feet(l)} steel ${noun}</span></li>${openRows(l).map(([a, b]) => `<li><span>${a}: ${b}</span></li>`).join('')}<li><span>Delivery and install</span></li></ul></div>`).join('') : `<div class="prc__card"><span class="twn__lab">Building only</span><p class="lead">On your written quote.</p></div>`}
<div class="prc__card"><span class="twn__lab">Concrete slab</span><p class="lead" style="color:var(--t1)">A separate line on your written quote. We pour the concrete too: ask for the slab with your ${nw(name)} and it goes on the same invoice as the steel, the doors, delivery and install.</p><p style="margin-bottom:12px"><a class="lnk" style="min-height:44px" href="/concrete-slabs/">How we pour the slab ${ARROW}</a></p></div></div>
<div class="prc__foot${rv}"><p class="twn__src">${LAYOUT_PRICE.short} ${NOT_QUOTE} Effective ${LAY_DATE}.</p><div class="phero__cta">${quoteBtn(l)}<a class="btn btn--ghost" href="/financing/">Financing with Hearth</a></div></div></div></section>`;

  // Spec sheet, what is in the price and what is not.
  const kvs = (rows) => `<dl class="kv">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd${/\d/.test(v) ? ' class="n"' : ''}>${v}</dd></div>`).join('')}</dl>`;
  const spec = (l) => `<section class="sec sec--paper" id="spec"><div class="wrap split split--top"><div class="${rv.trim()}"><div class="eyebrow">Spec sheet</div><h2 class="n">${feet(l)}</h2><p class="lead" style="margin-top:18px">${l.kicker}. ${areaRow(l).replace(/^([\d,]+) sq ft/, '$1 square feet of floor').replace(', no posts', ' with no posts in it')}.</p>
${kvs([...l.spec, ['Wall height', `${l.h}′`], ['Colors as drawn', l.shown[0].toUpperCase() + l.shown.slice(1)]])}
${wallsOf(l).length ? `<div class="eyebrow" style="margin-top:34px">Wall by wall, as drawn</div>${kvs(wallsOf(l))}${wallsOf(l).length < 4 ? '<p class="note">Only the walls our pictures show are listed.</p>' : ''}` : ''}
<div class="phero__cta" style="margin-top:26px">${quoteBtn(l)}<a class="btn btn--ghost" href="/metal-garage-layouts/#${l.id}">See every layout</a></div></div>
<div class="${rv.trim()}"><div class="eyebrow">In the price</div><ul class="checks" style="margin-top:14px"><li><span><b>The ${noun}</b>, ${feet(l)}${noPosts(l) ? ', with no posts inside' : ''}.</span></li>${openRows(l).map(([a, b]) => `<li><span><b>${a}:</b> ${b}.</span></li>`).join('')}<li><span><b>Delivery and install</b> by our crew.</span></li></ul>
<div class="eyebrow" style="margin-top:34px">Not in the price</div>${kvs([['Concrete slab', 'Separate line on your quote'], ['Permits', 'Extra'], ['Engineer-stamped drawings', 'Typically $300 to $500'], ['Drawings for your exact site', 'Quoted per job'], ['Sales tax', 'Added to the price']])}
<div class="eyebrow" style="margin-top:34px">With every order</div><ul class="checks" style="margin-top:14px"><li><span>Your written quote is locked for ${SITE.priceLockMonths} months.</span></li><li><span>${DELIVERY}</span></li><li><span>${WARRANTY[0].toUpperCase() + WARRANTY.slice(1)}.</span></li><li><span>Walls, roof, trim and doors are each picked from our color chart, and your choice is written on your quote.</span></li></ul></div></div></section>`;

  // Where it sits: the layouts page, the nearest standard sizes by floor area, and the other extra sizes.
  const compare = `<section class="sec sec--dark2" id="compare"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Compare</div><h2>The nearest standard sizes.</h2></div><p class="lead">The ${name} has ${areaRow(lay).replace(/, no posts$/, '')} of floor. ${near.map((s) => `The ${s.w}×${s.l} has ${areaCmp(n, s)}`).join('. ')}. Each one is priced building only and with the concrete slab.</p></div>
<div class="cards cards--3">${near.map((s) => sizeCard(s)).join('')}</div>${priceFoot('note cards__price')}<p class="note">Shown in Pewter Gray with a black roof and trim. The images are illustrations of each size.</p>
<p class="note">The ${name} is on our layouts page${grp ? `, under “${grp.name}”` : ''}.${others.length ? ` Other sizes with a layout price and their own page:` : ''}</p>
<nav class="chips" style="margin-top:14px" aria-label="More sizes">${others.map((x) => `<a class="chip n" href="${x.path}">${x.w}×${x.l}</a>`).join('')}<a class="chip" href="/metal-garage-layouts/#${grp ? grp.id : 'layouts'}">All layouts</a><a class="chip" href="/sizes-and-prices/">All sizes &amp; prices</a></nav></div></section>`;

  // Questions answered from this building's own facts.
  const nearTxt = near.map((s) => `the ${s.w}×${s.l} (${num(s.w * s.l)} sq ft)`);
  const faq = [
    ...n.lays.map((l) => [`How much does a ${plain} metal ${noun} cost?`, l.prices.length
      ? `The ${dims(l)} on this page (${openSay(l)}) is typically ${l.prices.map(([k, p]) => `${p} plus tax${k ? ` ${k.toLowerCase()}` : ''}`).join(', or ')} for the building, delivered and installed, effective ${LAY_DATE}. Typical price, not a quote; the slab is a separate line.`
      : `It is priced on your written quote. Tell us where it goes and we will price it for you.`]),
    [`Is a concrete slab in the ${plain} price?`, `No. The ${dims(lay)} price is for the building, delivered and installed, plus tax. The slab is a separate line on your written quote, and our crew can pour it.`],
    [`What doors and windows does this ${plain} ${noun} have?`, `As drawn: ${openSay(lay)}.${walls.length ? ` Wall by wall, the pictures show the ${wallSay}.` : ''} More doors, taller doors and different placements are quoted on the same sheet.`],
    ...(sib ? [[`What is the difference between the ${name} and the ${sib.w}×${sib.l}?`, (() => { const o = sib.lays[0], same = JSON.stringify(openRows(o)) === JSON.stringify(openRows(lay));
      return `The ${sib.w}×${sib.l}×${o.h} has ${num(sib.w * sib.l)} square feet of floor against ${num(n.w * n.l)} here${o.h === lay.h ? `, with the same ${lay.h}-foot walls` : `, with ${o.h}-foot walls instead of ${lay.h}-foot`}. ${same ? 'Its doors and windows are the same as drawn here.' : `As drawn, it has ${openSay(o)}.`}${o.prices.length === 1 && price1 ? ` Typical prices for the building: ${price1} plus tax for the ${name}, ${o.prices[0][1]} plus tax for the ${sib.w}×${sib.l}, both effective ${LAY_DATE}.` : ''}`; })()]] : []),
    [`How big is a ${plain} ${noun} inside?`, `${n.w} feet wide and ${n.l} feet long, with ${lay.h}-foot walls: ${areaRow(lay).replace(/^([\d,]+) sq ft/, '$1 square feet of floor').replace(', no posts', ', with no posts')}.`],
    [`How does the ${name} compare with your standard sizes?`, `It has ${num(n.w * n.l)} square feet of floor. The nearest of our ${SIZES.length} standard sizes are ${nearTxt.slice(0, -1).join(', ')} and ${nearTxt[nearTxt.length - 1]}. Each has a typical price building only and with the concrete slab.`],
    [`Are delivery, install, permits and plans in the ${plain} price?`, `Delivery and install are in the price. ${PRICE_INFO.extras}`],
    [`Can I change the colors on the ${name}?`, `Yes. The pictures show ${lay.shown}; yours are picked from our color chart and written on your quote.`],
  ];

  // Structured data: one Product per layout, one Offer per stored price (building only, plus tax). No slab offer: none was given.
  const productLD = (l) => (l.prices.length ? { '@context': 'https://schema.org', '@type': 'Product', '@id': `${abs(n.path)}#product${n.lays.length > 1 ? `-${l.id}` : ''}`, name: `${l.w}x${l.l}x${l.h} steel ${noun}`, description: `${l.pitch} ${PRICE_INFO.line}`, image: abs(l.views[0].src), url: abs(n.path), category: 'Steel buildings', brand: { '@type': 'Brand', name: SITE.name },
    additionalProperty: [['Width', l.w], ['Length', l.l], ['Wall height', l.h]].map(([nm, value]) => ({ '@type': 'PropertyValue', name: nm, value, unitCode: 'FOT' })),
    offers: l.prices.map(([k, p]) => ({ '@type': 'Offer', name: k || 'Building only', description: `${l.w} ft × ${l.l} ft × ${l.h} ft steel ${noun}, ${openSay(l).replace(/′/g, ' ft').replace(/″/g, ' in')}, delivered and installed. Plus tax. The concrete slab, permits and engineered plans are extra. Typical price, not a quote.`, price: amount(p), priceCurrency: 'USD', priceSpecification: { '@type': 'UnitPriceSpecification', price: amount(p), priceCurrency: 'USD', valueAddedTaxIncluded: false }, validFrom: LAYOUT_PRICE.effective, availability: 'https://schema.org/MadeToOrder', url: `${abs(n.path)}#price`, seller: { '@id': abs('/#business') } })) } : null);

  const lead = `${lay.pitch} ${price1 ? `Typically <b class="n">${price1}</b> plus tax for the building, delivered and installed.` : lay.prices.length ? `${lay.prices.length} typical prices for the building, each plus tax, are listed below.` : ''}`;
  const openShort = lay.name.replace(/^[\d×]+ /, '').replace(/×/g, 'x');
  return {
    path: n.path, quiz: true, preset: { size: `${lay.w}x${lay.l}x${lay.h}` }, ogImage: lay.views[0].src,
    ld: [crumbLD(trail), faqLD(faq), ...n.lays.map(productLD).filter(Boolean)],
    title: `${plain} Metal ${noun[0].toUpperCase() + noun.slice(1)}: Price & Specs | Southern Garage Co.`,
    desc: `${plain}x${lay.h} metal ${noun} ${openShort}: ${price1 ? `typically ${price1} plus tax for the building, delivered and installed` : 'priced on your written quote'}. ${areaRow(lay)}. Slab quoted as a separate line.`,
    body: `${interiorHero({ trail, h1: `${name} steel ${noun}`, lead, quiz: true })}
${n.lays.map((l) => gallery(l) + priceBlock(l) + spec(l)).join('')}${reviewsSection()}${compare}
${faqSection(faq, true, `${name}: your questions.`)}${ctaBand()}`,
  };
});
