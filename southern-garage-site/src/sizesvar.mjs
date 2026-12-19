// Three drafts of the Sizes & Prices page (owner, Dec 19 2026: the price-list table "is very bad ... give me 2-4 more
// variations again more like the home page"). Preview only: /preview/sizes-1/, -2/, -3/, not linked, not indexed.
//
// No table anywhere. Every priced building is the home page's own product card (pages.mjs sizeCard, unchanged, for the nine
// standard sizes; the same markup, filled from LAYOUTS / CARPORTS / BARN_LAYOUT in data.mjs, for the rest). Nothing is
// computed: prices are printed exactly as stored, a multi-price layout shows its lowest stored price as "From", and a size
// with no with-slab price says "On your quote" (LAYOUT_PRICE.short: the slab is a separate line on the written quote).
//   1  One gallery: a size search and kind filters over one grid of cards.
//   2  Swipe rows: one sideways row per kind, like the home page's "Our buildings" row.
//   3  Showcase: tap a building and it opens large, with its three views and its prices.
import { SITE, SIZES, LAYOUTS, CARPORTS, BARN_LAYOUT, stdViews } from './data.mjs';
import { esc, num, ARROW, priceOf, crumbLD, ctaBand } from './lib.mjs';

const rv = ' rv';
const STD = new Set(SIZES.map((s) => `${s.w}x${s.l}`));
const dollars = (p) => +String(p).replace(/[^\d.]/g, '');
const sizeName = (l) => (l.name.match(/^\d+×\d+×\d+/) || [`${l.w}×${l.l}×${l.h}`])[0];
const S = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

// The kinds are the site's own six building types (the Buildings menu, data.mjs TYPES), so a tap here means what the menu
// means. A building can sit under more than one (a 40x60 is a workshop, a commercial building and a barn size on the site).
// Headings use the words people search, from the owner's Search Atlas pulls of December 11, 2026 (monthly searches, Alabama /
// Tennessee): "metal garage" 210, "metal carports near me" 320 / 320, "30x40 metal building" 170 / 260, "30x50 metal
// building" 90 / 140, "metal building prices" 70 / 90, "carports for rv" 90 / 140, "metal rv carports" 70 / 90,
// "carports prices" 50 (TN), "metal carports prices" 30, "metal shop building" 20 / 40. No volume is printed on the page.
const KINDS = [['garage', 'Garages', 'Metal garage prices', 'One, two and three roll-up doors, with or without a lean-to, from a 20×20 to a 30×70.', '/steel-garages/'],
  ['shop', 'Workshops', 'Metal shop building prices', 'Clear-span shops with room to work: longer buildings, taller walls, walk-in doors and windows.', '/steel-workshops/'],
  ['com', 'Commercial', 'Commercial metal building prices', '40 feet wide, 14-foot walls and 12-foot doors.', '/commercial-steel-buildings/'],
  ['carport', 'Carports', 'Metal carport prices', 'Clear-span carports on galvanized steel legs, 12 or 16 feet tall.', '/steel-carports/'],
  ['rv', 'RV & boat covers', 'RV carport and boat cover prices', 'Tall legs and 12-foot doors for campers, motorhomes, boats and trailers. Open or enclosed.', '/rv-covers/'],
  ['barn', 'Barns', 'Steel barn prices', 'Our raised-center barn, and the two sizes most often built as barns.', '/steel-barns/']];
const STD_KINDS = { '24x30': 'garage', '30x30': 'garage', '30x35': 'garage', '30x40': 'garage', '30x50': 'garage shop', '30x60': 'shop barn', '30x70': 'garage shop', '30x100': 'shop', '40x60': 'shop com barn' };
const LAY_KINDS = { 'three-door-30x50': 'garage', 'three-door-30x60': 'shop', 'three-door-30x70': 'shop', 'three-door-40x60': 'com', 'lean-to-30x40': 'garage', 'lean-to-30x50': 'garage rv', 'enclosed-lean-to-30x50': 'garage', 'lean-to-40x60': 'com',
  'camper-bay-30x50': 'rv', 'shop-40x60-end-side': 'com', 'shop-40x40': 'com rv', 'shop-40x50': 'com rv', 'one-door-26x30': 'garage', 'one-door-28x35': 'garage', 'one-door-20x20': 'garage', 'one-door-20x30': 'garage', 'two-door-24x40': 'garage',
  'insulated-30x50': 'garage', 'walk-in-30x30': 'shop', 'walk-in-30x40': 'shop', 'walk-in-30x50': 'shop',
  'carport-24x40': 'carport', 'carport-30x40': 'carport', 'carport-30x50': 'carport', 'carport-30x50x16-double-legs': 'carport rv', 'carport-30x50x16-ladder-legs': 'carport rv', 'raised-center-barn-44x41': 'barn' };
const has = (it, k) => it.kind.split(' ').includes(k);

// One line that says where the doors are, from the layout's own spec rows (word for word).
const doorLine = (l) => { const m = Object.fromEntries(l.spec);
  const roll = m['Roll-up doors'] || m['Roll-up door'];
  if (roll && roll !== 'None') return roll;
  if (m['End wall']) return `${m['End wall']} on the end`;
  if (m['Walk-in doors'] || m['Walk-in door']) return `${m['Walk-in doors'] || m['Walk-in door']} walk-in, no roll-up doors`;
  if (m['Center door']) return `${m['Center door']} in the center`;
  return ''; };
const extraLine = (l) => { const m = Object.fromEntries(l.spec);
  if (m['Lean-to']) return `${m['Lean-to']} lean-to`;
  if (m.Insulation) return m.Insulation;
  if (m['End wall'] && m['Side wall']) return `${m['Side wall'].split(',')[0]} on the side`;
  if (m.Legs) return m.Legs.split(',')[0];
  if (m['Side lean-tos']) return `${m['Side lean-tos'].split(',')[0]} lean-tos`;
  return ''; };

const priceBox = (cells, tax) => `<dl class="cprice${cells.length === 1 ? ' cprice--1' : ''}">${cells.map(([dt, dd, q]) => `<div><dt>${dt}</dt><dd class="${q ? 'sz-q' : 'n'}">${dd}</dd></div>`).join('')}</dl><p class="cprice__tax">${tax}</p>`;

// Every priced building as one record: the card, and what the showcase needs (views, prices, facts).
const items = (p) => {
  const out = [];
  for (const s of p.BY_AREA) { const pr = priceOf(s.slug), href = `/steel-buildings/${s.slug}/`, vs = stdViews(s);
    if (!STD_KINDS[s.slug]) throw new Error(`sizesvar: no kind for ${s.slug}`);
    out.push({ id: `s-${s.slug}`, kind: STD_KINDS[s.slug], key: `${s.w}x${s.l}x${s.h} ${s.w}x${s.l} ${s.label}`.toLowerCase(), name: `${s.w}×${s.l}×${s.h}`, tag: s.label, href, area: `${num(s.w * s.l)} sq ft`, sort: s.w * s.l,
      cells: [['Building only', pr.only], ['Building + slab', pr.slab]], tax: 'Typical installed price, plus tax', facts: [`${s.w}′ clear span`, `${s.h}′ walls`, s.doors], quote: `${s.w}x${s.l}x${s.h}`,
      views: vs || [{ small: `/covers/${s.photo}-640.webp`, src: `/covers/${s.photo}-1280.webp`, label: 'Front', alt: '' }], ar: '1280/850', wh: [1280, 850], thumb: `/covers/${s.photo}-480.webp`,
      shown: 'Pewter Gray walls, black roof and trim, white doors', card: p.sizeCard(s, true).replace('</h3>', `</h3><p class="sz-kick">${esc(s.label)}</p>`), blurb: s.use }); }
  const lay = (l, noun) => { const kind = LAY_KINDS[l.id]; if (!kind) throw new Error(`sizesvar: no kind for ${l.id}`); const many = l.prices.length > 1, none = !l.prices.length, sn = sizeName(l);
    const lo = many ? l.prices.reduce((a, b) => (dollars(b[1]) < dollars(a[1]) ? b : a)) : l.prices[0];
    const href = noun === 'carport' ? `/steel-carports/#${l.id}` : noun === 'barn' ? '/steel-barns/#barn-design' : STD.has(`${l.w}x${l.l}`) ? `/metal-garage-layouts/#${l.id}` : `/steel-buildings/${l.w}x${l.l}/`;
    const what = noun === 'carport' ? 'Carport' : 'Building';
    const cells = none ? [['Drawn for your site', 'Priced on your written quote', 1]] : many ? [['From', lo[1]], ['Options', `${l.prices.length} with prices`, 1]] : [[`${what} only`, lo[1]], [`${what} + slab`, 'On your quote', 1]];
    const m = Object.fromEntries(l.spec), posts = /no posts/.test(m['Floor area'] || '');
    // three lines a card, each from this building's own spec rows (carports: "every one is a clear span", the carport page's words)
    const facts = (noun === 'carport' ? [`${l.w}′ clear span`, `${l.h}′ legs`, m.Legs.split(',')[0]]
      : noun === 'barn' ? [`${m.Center} center`, `${m['Side lean-tos'].split(',').slice(0, 2).join(',')} lean-tos`, `${m['Center door']} in the center`]
      : posts ? [`${l.w}′ wide, no posts`, `${l.h}′ walls`, doorLine(l)] : [`${l.h}′ walls`, doorLine(l), extraLine(l)]).filter(Boolean);
    const area = noun === 'barn' ? `${l.w}′ × ${l.l}′` : `${num(l.w * l.l)} sq ft`;
    const o = { id: `l-${l.id}`, kind, key: `${l.w}x${l.l}x${l.h} ${l.w}x${l.l} ${l.name} ${l.kicker} ${noun}`.toLowerCase().replace(/×/g, 'x'), name: sn, tag: l.kicker, href, area, sort: l.w * l.l,
      cells, tax: none ? 'Yours is drawn for your site' : 'Typical installed price, plus tax', facts, quote: `${l.w}x${l.l}x${l.h}`, views: l.views, ar: '16/9', wh: [1280, 720], thumb: l.views[0].small, blurb: l.pitch, full: l.name, shown: l.shown, prices: many ? l.prices : null };
    const v = l.views[0];
    o.card = `<article class="card${rv}"><a class="card__ph" href="${href}" aria-label="${esc(l.name)}: full specs"><figure class="ph" style="--ar:16/9"><img src="${v.small}" srcset="${v.small} 640w, ${v.src} 1280w" sizes="(max-width:700px) 50vw, (max-width:1100px) 50vw, 400px" width="640" height="360" alt="${esc(v.alt)}" loading="lazy" decoding="async"></figure><span class="card__tag${l.kicker.length > 30 ? ' sz-tag--l' : ''}">${esc(l.kicker)}</span></a><div class="card__bd"><h3 class="card__lock n">${sn}<span class="sr"> ${esc(l.name)}</span></h3><p class="sz-kick">${esc(l.kicker)}</p>${priceBox(cells, o.tax)}<div class="card__row"><span class="card__area n">${area}</span></div><ul class="bcard__in">${facts.map((f) => `<li><span class="n">${f}</span></li>`).join('')}</ul><a class="btn card__btn" href="${href}">See the specs ${ARROW}</a><button type="button" class="card__more" data-quote-size="${o.quote}">Price this building ${ARROW}</button></div></article>`;
    out.push(o); };
  for (const l of LAYOUTS) lay(l, 'building');
  for (const c of CARPORTS) lay(c, 'carport');
  lay(BARN_LAYOUT, 'barn');
  // smallest floor first, then the lower price; a building with no price last among its size
  return out.sort((a, b) => a.sort - b.sort || (dollars(a.cells[0][1]) || 9e9) - (dollars(b.cells[0][1]) || 9e9)); };

// the card with what the page's script reads: its kind, its search words, and (phones) a shorter action
const tagCard = (it) => { const a = '<article class="card', act = '>Price this building <svg';
  if (!it.card.startsWith(a) || it.card.split(act).length !== 2) throw new Error(`sizesvar: card markup changed (${it.id})`);
  return it.card.replace(a, `<article data-sz-k="${it.kind}" data-sz-s="${esc(it.key)}" class="card`).replace(act, ' aria-label="Price this building">Price this<span class="sz-cw"> building</span> <svg'); };

const FOOT = (p) => `<div class="sz-foot">${p.priceFoot('note')}<p class="note">Layout and carport prices are for the building or carport only, delivered and installed, plus tax. The concrete slab is a separate line on your written quote. Layout and carport prices effective ${p.LAY_DATE}. The pictures are illustrations made from our 3D drawings, not photos of a customer’s job. Standard sizes are shown in Pewter Gray with a black roof and trim.</p></div>`;
const ASK = `<aside class="sz-ask${rv}"><div><h3>Need a different size?</h3><p>Every building is built to order. Tell us the width and length and we’ll price it.</p></div><a class="btn" href="#sg-quote">Price my size ${ARROW}</a></aside>`;
const finder = (id) => `<form class="sz-find" role="search" data-sz-find onsubmit="return false"><label class="sr" for="${id}">Type a size, like 30x40</label><svg ${S}><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg><input id="${id}" type="search" inputmode="search" autocomplete="off" placeholder="Type a size, like 30x40" data-sz-q><button type="button" class="sz-find__x" data-sz-clr aria-label="Clear" hidden><svg ${S}><path d="M6 6l12 12M18 6L6 18"/></svg></button></form>`;
const count = (its, k) => its.filter((x) => has(x, k)).length;
const chips = (its, { all = true, links = false } = {}) => `<div class="sz-chips" role="group" aria-label="Kinds of building">${KINDS.map(([k, n], i) => (links ? `<a class="sz-chip" href="#k-${k}">${n} <b class="n">${count(its, k)}</b></a>` : `<button type="button" class="sz-chip${!all && !i ? ' is-on' : ''}" data-sz-f="${k}" aria-pressed="${!all && !i ? 'true' : 'false'}">${n} <b class="n">${count(its, k)}</b></button>`)).join('')}${all ? `<button type="button" class="sz-chip is-on" data-sz-f="all" aria-pressed="true">All <b class="n">${its.length}</b></button>` : ''}</div>`;
// one heading per kind, in the page's own HTML (the script shows the one that is tapped; without it they all read as a list)
const kindHeads = (its) => `<div class="sz-kh" data-sz-kh><div class="sz-kh__i" data-sz-h="all"><h3>All ${its.length} buildings, smallest to largest</h3><p>Tap a kind above to narrow it down.</p></div>${KINDS.map(([k, , h, l, href]) => `<div class="sz-kh__i" data-sz-h="${k}"><h3>${h}</h3><p>${l} <a class="o" href="${href}">About our ${k === 'rv' ? 'RV and boat covers' : k === 'com' ? 'commercial buildings' : `${KINDS.find((x) => x[0] === k)[1].toLowerCase()}`} ${ARROW}</a></p></div>`).join('')}</div>`;
const more = `<button type="button" class="btn btn--ghost sz-more" data-sz-more hidden></button>`;
const head = (eyebrow, h, lead, right) => `<div class="sz-top"><div class="sz-top__hd${rv}"><div class="eyebrow">${eyebrow}</div><h2>${h}</h2><p class="lead">${lead}</p></div><div class="sz-top__tool${rv}">${right}</div></div>`;

// ---------- 1: one gallery ----------
const gallery = (p, its) => `<section class="sec sz sz--1" id="sizes"><div class="wrap">${head('Sizes and prices', 'Every building. <span class="o">Every price.</span>', `${its.length} buildings, each with its typical price on the card. Tap a kind, or type a size.`, `${finder('sz1q')}${chips(its)}`)}
${kindHeads(its)}<p class="sz-say" data-sz-say aria-live="polite"></p>
<div class="cards cards--3 sz-grid" data-sz-list>${its.map(tagCard).join('')}</div>${more}
<p class="sz-none" data-sz-none hidden>No building with that size on the list. Every building is built to order: <a class="o" href="#sg-quote">tell us the size and we’ll price it</a>.</p>
${ASK}${FOOT(p)}</div></section>`;

// ---------- 2: swipe rows ----------
const arrows = (n) => `<div class="sz-nav" data-sz-nav><span class="sz-nav__pos n" data-sz-pos>1 of ${n}</span><button type="button" class="sz-nav__b" data-sz-go="-1" aria-label="Previous"><svg ${S}><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" class="sz-nav__b" data-sz-go="1" aria-label="Next"><svg ${S}><path d="M9 5l7 7-7 7"/></svg></button></div>`;
const rails = (p, its) => `<section class="sec sz sz--2" id="sizes"><div class="wrap">${head('Sizes and prices', 'Pick a kind. <span class="o">See every price.</span>', `${its.length} buildings in ${KINDS.length} rows, one row for each kind we build. Swipe a row, or jump to one.`, chips(its, { all: false, links: true }))}
${KINDS.map(([k, n, h, l, href]) => { const xs = its.filter((x) => has(x, k)); return `<div class="sz-row" id="k-${k}" data-sz-row><div class="sz-row__h${rv}"><div><h3>${h} <span class="n">${xs.length}</span></h3><p>${l} <a class="o" href="${href}">More on ${n.toLowerCase().replace('rv', 'RV')} ${ARROW}</a></p></div>${arrows(xs.length)}</div><div class="cards sz-rail" data-sz-track tabindex="0" role="region" aria-label="${n}, scroll sideways for more">${xs.map(tagCard).join('')}</div><div class="sz-bar" aria-hidden="true"><i data-sz-bar></i></div></div>`; }).join('')}
${ASK}${FOOT(p)}</div></section>`;

// ---------- 3: showcase ----------
const stage = (it, on) => { const v = it.views[0];
  const pr = it.prices ? `<ul class="sz-st__opts">${it.prices.map(([lb, pz]) => `<li><span>${esc(lb)}</span><b class="n">${pz}</b></li>`).join('')}</ul>` : `<div class="sz-st__pr">${it.cells.map(([dt, dd, q]) => `<div${q ? ' class="is-q"' : ''}><span>${dt}</span><b class="${q ? '' : 'n'}">${dd}</b></div>`).join('')}</div>`;
  return `<article class="sz-st" id="st-${it.id}" data-sz-stage${on ? '' : ' hidden'}><div class="sz-st__media"><figure class="ph" style="--ar:${it.ar}"><img src="${v.src}" srcset="${v.small} 640w, ${v.src} 1280w" sizes="(max-width:900px) calc(100vw - 40px), 700px" width="${it.wh[0]}" height="${it.wh[1]}" alt="${esc(v.alt)}" ${on ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" data-sz-main></figure>${it.views.length > 1 ? `<div class="sz-st__views" role="group" aria-label="Views">${it.views.map((w, i) => `<button type="button" class="sz-st__v${i ? '' : ' is-on'}" data-sz-view data-src="${w.src}" data-small="${w.small}" data-alt="${esc(w.alt)}" aria-pressed="${i ? 'false' : 'true'}"><img src="${w.small}" width="640" height="${Math.round((640 * it.wh[1]) / it.wh[0])}" alt="" loading="lazy" decoding="async"><span>${esc(w.label)}</span></button>`).join('')}</div>` : ''}${it.shown ? `<p class="sz-st__cap">Shown: ${esc(it.shown)}. You pick the colors.</p>` : ''}</div>
<div class="sz-st__bd"><p class="sz-st__tag">${esc(it.tag)}</p><h3 class="n">${it.name}</h3><p class="sz-st__say">${esc(it.blurb || '')}</p>${pr}<p class="sz-st__tax">${it.tax}</p><ul class="bcard__in sz-st__facts"><li><span class="n">${it.area}</span></li>${it.facts.map((f) => `<li><span class="n">${f}</span></li>`).join('')}</ul>${it.cells[0][2] ? '' : INC}<div class="sz-st__act"><button type="button" class="btn" data-quote-size="${it.quote}">Price this building ${ARROW}</button><a class="btn btn--ghost" href="${it.href}">See the specs ${ARROW}</a></div></div></article>`; };
const INC = `<ul class="sz-st__inc"><li><b>Delivered and installed</b><span>in the price</span></li><li><b class="n">${SITE.priceLockMonths}-month price lock</b><span>in writing</span></li><li><b class="n">${SITE.deliveryWeeks} weeks</b><span>typical delivery</span></li></ul>`;
const pick = (it, on) => `<a class="sz-pk${on ? ' is-on' : ''}" href="${it.href}" data-sz-pick="st-${it.id}" data-sz-k="${it.kind}" data-sz-s="${esc(it.key)}"><img src="${it.thumb}" width="${it.thumb.includes('-480') ? 480 : 640}" height="${it.thumb.includes('-480') ? 319 : 360}" alt="" loading="lazy" decoding="async"><span class="sz-pk__n n">${it.name}</span><span class="sz-pk__t">${esc(it.tag)}</span><span class="sz-pk__p">${it.cells[0][2] ? 'On your quote' : `${it.cells[0][0] === 'From' ? 'From ' : ''}<b class="n">${it.cells[0][1]}</b> <i>+ tax</i>`}</span></a>`;
const showcase = (p, its) => `<section class="sec sz sz--3" id="sizes"><div class="wrap">${head('Sizes and prices', 'Tap a building. <span class="o">See it priced.</span>', `${its.length} buildings. Tap one and it opens large, with its three views, its prices and what is on it.`, `${finder('sz3q')}${chips(its)}`)}
<div class="sz-show${rv}" data-sz-show>${its.map((it) => stage(it, it.id === 's-30x40')).join('')}</div>
${kindHeads(its)}<p class="sz-say" data-sz-say aria-live="polite"></p>
<div class="sz-pks" data-sz-list>${its.map((it) => pick(it, it.id === 's-30x40')).join('')}</div>${more}
<p class="sz-none" data-sz-none hidden>No building with that size on the list. Every building is built to order: <a class="o" href="#sg-quote">tell us the size and we’ll price it</a>.</p>
${ASK}${FOOT(p)}</div></section>`;

const CSS = `<style>
.sz{background:#fff;color:var(--t1)}
.sz-top{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:28px 64px;align-items:end;margin-bottom:34px}
.sz-top h2{font-size:clamp(34px,4.4vw,56px);line-height:1;letter-spacing:-.035em}.sz-top h2 .o{display:block}
.sz-top .lead{margin-top:18px;max-width:46ch}
.sz-find{display:flex;align-items:center;gap:10px;min-height:60px;padding:0 8px 0 16px;border:2px solid var(--t1);border-radius:14px;background:#fff;box-shadow:0 4px 0 var(--t1);margin-bottom:14px}
.sz-find:focus-within{outline:3px solid var(--orange);outline-offset:3px}.sz-find>svg{flex:none;width:22px;height:22px}
.sz-find input{flex:1;min-width:0;height:56px;border:0;background:none;outline:none;color:var(--t1);font:700 18px/1 Montserrat,"Montserrat Fallback",sans-serif;-webkit-appearance:none;appearance:none}
.sz-find input::placeholder{color:#7A6E63;font-weight:600}.sz-find input::-webkit-search-cancel-button{display:none}
.sz-find__x{display:grid;place-items:center;flex:none;width:44px;height:44px;border:0;border-radius:12px;background:none;color:var(--t1);cursor:pointer}.sz-find__x[hidden]{display:none}.sz-find__x svg{width:18px;height:18px}.sz-find__x:hover{background:#F3EFEA}
.sz-chips{display:flex;flex-wrap:wrap;gap:8px}
.sz-chip{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 15px;border:2px solid var(--t1);border-radius:99px;background:#fff;color:var(--t1);font:800 13.5px/1 Montserrat,"Montserrat Fallback",sans-serif;cursor:pointer;white-space:nowrap;transition:background .15s,transform .1s}
.sz-chip b{display:inline-grid;place-items:center;min-width:22px;height:22px;padding:0 6px;border-radius:99px;background:#F3EFEA;font-size:11.5px;font-weight:900}
.sz-chip:hover{background:#FFF1EA}.sz-chip.is-on{background:var(--orange);box-shadow:0 3px 0 var(--t1)}.sz-chip.is-on b{background:#fff}
.sz-say{min-height:22px;margin:0 0 6px;font-size:14px;font-weight:800;color:var(--t1)}.sz-say:empty{display:none}
.sz-kh{margin:0 0 22px;padding-bottom:14px;border-bottom:2px solid var(--t1)}
.sz-kh__i{display:flex;align-items:baseline;gap:6px 18px;flex-wrap:wrap}.sz-kh__i[hidden]{display:none}.sz-kh__i+.sz-kh__i{margin-top:10px}
.sz-kh__i h3{font-size:clamp(22px,2.4vw,30px);letter-spacing:-.025em;line-height:1.05}.sz-kh__i p{font-size:14.5px;font-weight:600;color:var(--mute);max-width:78ch}
.sz-kh__i a{display:inline-flex;align-items:center;gap:4px;font-weight:800;color:var(--t1);white-space:nowrap}.sz-kh__i a svg{width:14px;height:14px;color:var(--orange)}
.sz-kick{display:none}
.sz .card__ph .ph{aspect-ratio:16/9}.sz .card__rank{display:none}.sz .sz-tag--l{font-size:10px;letter-spacing:.05em}
.sz-more{display:flex;width:100%;max-width:420px;margin:26px auto 0}.sz-more[hidden]{display:none}
.sz .card[hidden]{display:none}.js .sz .sz-grid>.rv,.js .sz .sz-rail>.rv{opacity:1;transform:none}
.sz .cprice--1{grid-template-columns:minmax(0,1fr)}.sz .cprice--1 dt{white-space:normal}.sz .cprice dd.sz-q{font-size:13.5px;font-weight:800;letter-spacing:0;line-height:1.2;white-space:normal;min-height:23px;display:flex;align-items:center}
.sz .card .bcard__in li span{overflow-wrap:anywhere}
.sz-none{margin-top:28px;padding:22px 24px;border:2px dashed var(--t1);border-radius:16px;font-size:16px;font-weight:700}.sz-none[hidden]{display:none}
.sz-ask{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:16px 40px;margin-top:44px;padding:28px 32px;border:2px solid var(--t1);border-radius:20px;box-shadow:0 5px 0 var(--t1);background:linear-gradient(160deg,#FFF3EC,#fff 70%)}
.sz-ask h3{font-size:24px;letter-spacing:-.02em}.sz-ask p{margin-top:8px;font-size:15px;color:var(--t3)}.sz-ask .btn{min-width:240px}
.sz-foot{margin-top:26px;max-width:92ch}.sz-foot .note+.note{margin-top:8px}
/* 2: rows */
.sz-row{margin-top:46px;scroll-margin-top:90px}.sz-top+.sz-row{margin-top:8px}
.sz-row__h{display:flex;justify-content:space-between;align-items:flex-end;gap:14px 28px;margin-bottom:6px;padding-bottom:14px;border-bottom:2px solid var(--t1)}
.sz-row__h h3{font-size:clamp(22px,2.4vw,30px);letter-spacing:-.025em;line-height:1.05}.sz-row__h h3 span{display:inline-grid;place-items:center;min-width:30px;height:30px;margin-left:6px;padding:0 8px;border:2px solid var(--t1);border-radius:99px;background:var(--orange);font-size:14px;letter-spacing:0;vertical-align:4px}
.sz-row__h p{margin-top:6px;font-size:14.5px;font-weight:600;color:var(--mute);max-width:70ch}.sz-row__h p a{display:inline-flex;align-items:center;gap:4px;font-weight:800;color:var(--t1);white-space:nowrap}.sz-row__h p a svg{width:14px;height:14px;color:var(--orange)}
.sz-nav{display:flex;align-items:center;gap:10px;flex:none}.sz-nav__pos{margin-right:4px;font-size:13px;font-weight:800;white-space:nowrap}
.sz-nav__b{display:grid;place-items:center;width:46px;height:46px;border:2px solid var(--t1);border-radius:50%;background:#fff;color:var(--t1);box-shadow:0 3px 0 var(--t1);cursor:pointer;transition:transform .09s,box-shadow .09s,opacity .15s}
.sz-nav__b svg{width:20px;height:20px}.sz-nav__b:hover{background:#FFF1EA}.sz-nav__b:active{transform:translateY(3px);box-shadow:0 0 0 var(--t1)}.sz-nav__b[disabled]{opacity:.32;cursor:default;box-shadow:none}
.sz .sz-rail{display:grid;grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:calc((100% - 72px) / 3.22);gap:24px;align-items:stretch;position:relative;overflow-x:auto;overscroll-behavior-x:contain;scroll-snap-type:x mandatory;margin-inline:-6px;padding:18px 6px 14px;scroll-padding-inline:6px;scrollbar-width:none}
.sz .sz-rail::-webkit-scrollbar{display:none}.sz .sz-rail>.card{min-width:0;scroll-snap-align:start}.sz-rail:focus-visible{outline:3px solid var(--orange);outline-offset:4px}
.sz-bar{height:4px;margin-top:6px;border-radius:99px;background:#E7E1D8;overflow:hidden}.sz-bar i{display:block;height:100%;width:33%;border-radius:99px;background:var(--t1);transition:width .2s}
/* 3: showcase */
.sz-show{margin-bottom:30px}
.sz-st{display:grid;grid-template-columns:minmax(0,1.32fr) minmax(0,1fr);border:2px solid var(--t1);border-radius:24px;box-shadow:0 7px 0 var(--t1);background:#fff;overflow:hidden}.sz-st[hidden]{display:none}
.sz-st__media{display:flex;flex-direction:column;background:#14100C;border-right:2px solid var(--t1)}
.sz-st__media>.ph{flex:none}
.sz-st__views{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:12px 12px 0}
.sz-st__cap{margin:auto 0;padding:12px 16px 14px;color:#D9D2C8;font-size:12.5px;font-weight:600;line-height:1.45}
.sz-st__v{position:relative;display:block;padding:0;border:2px solid transparent;border-radius:12px;background:none;overflow:hidden;cursor:pointer;opacity:.62;transition:opacity .15s}
.sz-st__v img{display:block;width:100%;height:auto}.sz-st__v span{position:absolute;left:0;right:0;bottom:0;padding:14px 8px 6px;background:linear-gradient(transparent,rgba(20,16,12,.86));color:#fff;font:800 10.5px/1.15 Montserrat,"Montserrat Fallback",sans-serif;letter-spacing:.05em;text-transform:uppercase;text-align:left}
.sz-st__v:hover{opacity:.9}.sz-st__v.is-on{opacity:1;border-color:var(--orange)}
.sz-st__bd{display:flex;flex-direction:column;padding:clamp(22px,2.6vw,34px)}
.sz-st__tag{align-self:flex-start;padding:7px 12px 6px;border-radius:99px;background:var(--orange);border:2px solid var(--t1);box-shadow:0 3px 0 var(--t1);font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;line-height:1.15;transform:rotate(-2deg)}
.sz-st__bd h3{margin-top:16px;font-size:clamp(40px,4.6vw,64px);font-weight:900;letter-spacing:-.045em;line-height:.95;white-space:nowrap}
.sz-st__say{margin-top:12px;font-size:15px;line-height:1.5;color:var(--t3);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.sz-st__pr{display:grid;grid-template-columns:1fr 1fr;margin-top:18px;border:2px solid var(--t1);border-radius:14px;overflow:hidden}
.sz-st__pr div{min-width:0;padding:12px 14px 11px}.sz-st__pr div+div{border-left:2px dashed var(--line)}.sz-st__pr div:only-child{grid-column:1/-1}
.sz-st__pr span{display:block;font-size:11px;font-weight:800;letter-spacing:.09em;text-transform:uppercase;color:var(--mute)}
.sz-st__pr b{display:block;margin-top:4px;font-size:clamp(26px,2.9vw,38px);font-weight:900;letter-spacing:-.03em;line-height:1.05;white-space:nowrap}.sz-st__pr .is-q b{font-size:15px;letter-spacing:0;line-height:1.25;white-space:normal;padding-top:6px}
.sz-st__opts{margin-top:18px;border:2px solid var(--t1);border-radius:14px;overflow:hidden}.sz-st__opts li{display:flex;justify-content:space-between;align-items:baseline;gap:14px;padding:10px 14px}.sz-st__opts li+li{border-top:2px dashed var(--line)}
.sz-st__opts span{font-size:13px;font-weight:700;color:var(--t3)}.sz-st__opts b{font-size:19px;font-weight:900;letter-spacing:-.02em;white-space:nowrap}
.sz-st__tax{margin-top:8px;font-size:12px;font-weight:700;color:var(--mute)}
.sz .sz-st__facts{grid-template-columns:1fr 1fr;gap:8px 16px;margin:16px 0 20px}
.sz-st__inc{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0 0 20px}.sz-st__inc li{padding:10px 10px 9px;border-radius:12px;background:#F6F2EC}.sz-st__inc b{display:block;font-size:13px;font-weight:900;line-height:1.2;letter-spacing:-.01em}.sz-st__inc span{display:block;margin-top:3px;font-size:11.5px;font-weight:700;color:var(--mute)}
.sz-st__act{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:auto}.sz-st__act .btn{width:100%;padding:0 12px;white-space:nowrap}
.sz-pks{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:14px}
.sz-pk{display:flex;flex-direction:column;border:2px solid var(--t1);border-radius:14px;background:#fff;box-shadow:0 3px 0 var(--t1);overflow:hidden;color:var(--t1);transition:transform .12s,box-shadow .12s}.sz-pk[hidden]{display:none}
.sz-pk img{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;object-position:50% 58%;border-bottom:2px solid var(--t1)}
.sz-pk__n{padding:9px 10px 0;font-size:17px;font-weight:900;letter-spacing:-.03em;line-height:1}.sz-pk__t{padding:4px 10px 0;font-size:11px;font-weight:700;line-height:1.25;color:var(--mute);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:28px}
.sz-pk__p{margin-top:auto;padding:7px 10px 10px;font-size:12px;font-weight:800}.sz-pk__p b{font-size:15px;font-weight:900;letter-spacing:-.02em}.sz-pk__p i{font-style:normal;font-size:10.5px;color:var(--mute)}
.sz-pk:hover{transform:translateY(-3px);box-shadow:0 6px 0 var(--t1)}.sz-pk.is-on{box-shadow:0 0 0 3px var(--orange),0 4px 0 var(--t1)}
@media(max-width:1100px){.sz .sz-rail{grid-auto-columns:calc((100% - 20px) / 2);gap:20px}.sz-pks{grid-template-columns:repeat(4,minmax(0,1fr))}.sz-st{grid-template-columns:minmax(0,1fr)}.sz-st__media{border-right:0;border-bottom:2px solid var(--t1)}}
@media(max-width:900px){.sz-top{grid-template-columns:minmax(0,1fr);gap:22px;margin-bottom:26px}}
@media(max-width:767px){
  .sz .sz-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
  .sz .sz-rail{grid-auto-columns:calc((100vw - var(--gut) - 20px - 24px) / 2);gap:10px;margin-inline:calc(var(--gut) * -1);padding:14px var(--gut) 12px;scroll-padding-inline:var(--gut)}
  .sz .card{border-radius:16px;box-shadow:0 4px 0 var(--t1)}.sz .card:hover{transform:none;box-shadow:0 4px 0 var(--t1)}.sz .card:hover .ph img{transform:none}
  .sz .card .card__tag{display:none}.sz .card .card__bd{padding:12px 11px 8px}
  .sz .card .card__bd h3.card__lock{font-size:clamp(17px,15.5cqi,26px)}
  .sz .card .cprice{grid-template-columns:minmax(0,1fr);margin-top:10px}.sz .card .cprice div{padding:6px 9px 7px}.sz .card .cprice div+div{border-left:0;border-top:2px dashed var(--line)}
  .sz .card .cprice dt{font-size:10px;letter-spacing:.06em}.sz .card .cprice dd{margin-top:2px;font-size:clamp(19px,15cqi,22px)}.sz .card .cprice dd.sz-q{font-size:12.5px;min-height:22px}
  .sz .card .cprice__tax{margin-top:6px;font-size:11px;line-height:1.3}
  .sz .card .card__row{flex-wrap:wrap;align-items:center;gap:8px;margin-top:10px}.sz .card .card__area{min-height:26px;padding:1px 8px 0;border-radius:12px;box-shadow:0 2px 0 var(--t1);font-size:10.5px;letter-spacing:.06em}
  .sz .card .card__rank{display:none}
  .sz .card .bcard__in{gap:5px;margin:10px 0 12px;padding-top:10px}.sz .card .bcard__in li{padding-left:21px;font-size:12px;line-height:1.3}.sz .card .bcard__in li::before{width:15px;height:15px;background-size:10px}
  .sz .card .card__btn{min-height:44px;padding:0 8px;border-radius:12px;box-shadow:0 3px 0 var(--t1);font-size:12px;letter-spacing:.05em;white-space:nowrap}
  .sz .sz-rail .card .card__btn{font-size:11.5px;letter-spacing:.03em;gap:6px}
  .sz .card .card__more{min-height:40px;margin-top:6px;font-size:12px;letter-spacing:.05em;color:var(--t1)}.sz .sz-cw{display:none}
  .sz-kh{margin-bottom:14px;padding-bottom:10px}.sz-kh__i p{font-size:13.5px}
  .sz .card .sz-kick{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:29px;margin-top:5px;font-size:11.5px;font-weight:700;line-height:1.25;color:var(--mute)}
  .sz-chips{display:grid;grid-template-columns:1fr 1fr;gap:8px}.sz-chip{justify-content:space-between;padding:0 12px 0 15px;font-size:13px}.sz-chip[data-sz-f=all]{grid-column:1/-1;justify-content:center}
  .sz-ask{grid-template-columns:minmax(0,1fr);padding:22px 20px}.sz-ask .btn{width:100%;min-width:0}
  .sz-row{margin-top:36px}.sz-row__h{align-items:flex-end}.sz-row__h p{display:none}.sz-nav__pos{display:none}.sz-nav__b{width:44px;height:44px}
  .sz-st{border-radius:18px;box-shadow:0 5px 0 var(--t1)}.sz-st__views{gap:6px;padding:8px 8px 0}.sz-st__cap{padding:9px 12px 10px;font-size:11.5px}.sz-st__v span{font-size:9px;padding:10px 5px 4px;letter-spacing:.02em}
  .sz-st__bd{padding:18px 16px 18px}.sz-st__bd h3{font-size:clamp(34px,11vw,48px)}.sz-st__say{font-size:14px;-webkit-line-clamp:2}
  .sz-st__inc{gap:6px}.sz-st__inc li{padding:8px 8px 7px}.sz-st__inc b{font-size:11.5px}.sz-st__inc span{font-size:10.5px}
  .sz-st__act{grid-template-columns:minmax(0,1fr)}.sz .sz-st__facts{gap:6px 12px}
  .sz-pks{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.sz-pk{border-radius:12px}.sz-pk__n{padding:7px 7px 0;font-size:14px}.sz-pk__t{padding:3px 7px 0;font-size:10px;min-height:25px}.sz-pk__p{padding:4px 7px 8px;font-size:10.5px}.sz-pk__p b{font-size:13px}.sz-pk__p i{display:none}
}
@media(max-width:374px){.sz .card .card__btn{font-size:11.5px;letter-spacing:.02em;gap:6px}.sz .card .card__btn svg{width:13px;height:13px}}
@media(max-width:359px){.sz .sz-rail{grid-auto-columns:calc((100vw - var(--gut) - 20px - 14px) / 2)}.sz .card .card__bd{padding:11px 9px 8px}.sz .card .cprice div{padding:6px 5px 7px 6px}}
@media(prefers-reduced-motion:reduce){.sz-pk,.sz-chip,.sz-nav__b{transition:none}}
</style>`;

const JS = `<script>(function(){
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
$$('.sz').forEach(function(sec){
  var list=sec.querySelector('[data-sz-list]'),its=list?$$('[data-sz-s]',list):[],heads=$$('[data-sz-h]',sec),chips=$$('[data-sz-f]',sec),q=sec.querySelector('[data-sz-q]'),clr=sec.querySelector('[data-sz-clr]'),say=sec.querySelector('[data-sz-say]'),none=sec.querySelector('[data-sz-none]'),moreB=sec.querySelector('[data-sz-more]');
  var kind='all',open=false,LIM=list&&list.classList.contains('sz-pks')?18:12;
  function norm(t){return t.toLowerCase().replace(/[×*]/g,'x').replace(/\s*x\s*/g,'x').replace(/ by /g,'x').replace(/[^a-z0-9 x-]/g,' ').replace(/\s+/g,' ').trim()}
  function apply(){
    var t=q?norm(q.value):'',n=0;
    its.forEach(function(c){var ok=t?t.split(' ').every(function(w){return c.getAttribute('data-sz-s').indexOf(w)>-1}):(kind==='all'||(' '+c.getAttribute('data-sz-k')+' ').indexOf(' '+kind+' ')>-1);if(ok)n++;c.hidden=!ok||(!t&&!open&&n>LIM)});
    heads.forEach(function(h){h.hidden=!!t||h.getAttribute('data-sz-h')!==kind});
    if(moreB){moreB.hidden=!!t||open||n<=LIM;moreB.textContent='Show all '+n+' buildings'}
    if(none)none.hidden=!!n||!list;if(clr)clr.hidden=!t;
    if(say)say.textContent=t?(n?n+(n===1?' building matches “':' buildings match “')+q.value.trim()+'”.':''):'';
    return n;
  }
  function setKind(k){kind=k;open=false;chips.forEach(function(x){var on=x.getAttribute('data-sz-f')===k;x.classList.toggle('is-on',on);x.setAttribute('aria-pressed',on?'true':'false')})}
  chips.forEach(function(b){b.addEventListener('click',function(){if(q)q.value='';setKind(b.getAttribute('data-sz-f'));apply();var f=its.filter(function(c){return !c.hidden})[0];if(f&&f.hasAttribute('data-sz-pick'))pickIt(f,false)})});
  if(q)q.addEventListener('input',function(){if(q.value&&kind!=='all')setKind('all');apply()});
  if(clr)clr.addEventListener('click',function(){q.value='';apply();q.focus()});
  if(moreB)moreB.addEventListener('click',function(){open=true;apply()});
  $$('[data-sz-row]',sec).forEach(function(row){var tr=row.querySelector('[data-sz-track]'),bar=row.querySelector('[data-sz-bar]'),pos=row.querySelector('[data-sz-pos]'),bs=$$('[data-sz-go]',row),n=tr.children.length;
    function step(){var c=tr.children[0];return c?c.getBoundingClientRect().width+parseFloat(getComputedStyle(tr).columnGap||0):300}
    function upd(){var per=Math.max(1,Math.round(tr.clientWidth/step())),i=Math.min(n-per,Math.round(tr.scrollLeft/step())),max=tr.scrollWidth-tr.clientWidth;if(i<0)i=0;
      if(bar)bar.style.width=Math.min(100,((i+per)/n)*100)+'%';if(pos)pos.textContent=per>1&&n>per?(i+1)+'–'+(i+per)+' of '+n:per>=n?'All '+n:(i+1)+' of '+n;
      if(bs[0])bs[0].disabled=tr.scrollLeft<4;if(bs[1])bs[1].disabled=tr.scrollLeft>max-4;var nav=row.querySelector('[data-sz-nav]');if(nav)nav.style.visibility=max<4?'hidden':''}
    bs.forEach(function(b){b.addEventListener('click',function(){var per=Math.max(1,Math.round(tr.clientWidth/step()));tr.scrollBy({left:+b.getAttribute('data-sz-go')*per*step(),behavior:'smooth'})})});
    tr.addEventListener('scroll',function(){requestAnimationFrame(upd)},{passive:true});addEventListener('resize',upd);upd()});
  var show=sec.querySelector('[data-sz-show]');
  function pickIt(a,move){var st=document.getElementById(a.getAttribute('data-sz-pick'));if(!st||!show)return false;
    $$('[data-sz-stage]',show).forEach(function(x){x.hidden=x!==st});its.forEach(function(x){x.classList.toggle('is-on',x===a)});
    if(move){var r=show.getBoundingClientRect();if(r.top<70||r.top>innerHeight*.4)scrollTo({top:scrollY+r.top-84,behavior:'smooth'})}return true}
  if(show){its.forEach(function(a){a.addEventListener('click',function(e){if(pickIt(a,true))e.preventDefault()})});
    show.addEventListener('click',function(e){var b=e.target.closest('[data-sz-view]');if(!b)return;var st=b.closest('[data-sz-stage]'),im=st.querySelector('[data-sz-main]');
      im.srcset=b.getAttribute('data-small')+' 640w, '+b.getAttribute('data-src')+' 1280w';im.src=b.getAttribute('data-src');im.alt=b.getAttribute('data-alt');
      $$('[data-sz-view]',st).forEach(function(x){var on=x===b;x.classList.toggle('is-on',on);x.setAttribute('aria-pressed',on?'true':'false')})})}
  apply();
});
})();</script>`;

export const sizeVariations = (p) => { const its = items(p);
  const common = { noindex: true, quiz: true, popup: false, ld: [crumbLD([['Home', '/'], ['Sizes & Prices', '/sizes-and-prices/']])] };
  const hero = p.interiorHero({ trail: [['Home', '/'], ['Sizes & Prices', '/sizes-and-prices/']], h1: 'Sizes &amp; prices.', lead: `Every building we price, with its typical price on it: ${p.BY_AREA.length} standard sizes, ${LAYOUTS.length} drawn layouts and ${CARPORTS.length} carports. From ${priceOf(p.BY_AREA[0].slug).only} for a ${p.BY_AREA[0].w}×${p.BY_AREA[0].l}×${p.BY_AREA[0].h}, building only. Plus tax.`, quiz: true, shot: 's30x50' });
  const tail = `${p.threeD()}${p.insideNumber(true)}${p.quoteCheck()}${p.faqSection(p.SP_FAQ, true, 'Prices: your questions.')}${ctaBand()}`;
  const mk = (n, name, sec) => ({ ...common, path: `/preview/sizes-${n}/`, title: `Sizes & Prices, draft ${n}: ${name} (preview) | Southern Garage Co.`, desc: `Preview ${n} of the Sizes & Prices page for ${SITE.name}. Not linked from the site.`, body: `${hero}${CSS}${sec}${tail}${JS}` });
  return [mk(1, 'one gallery', gallery(p, its)), mk(2, 'swipe rows', rails(p, its)), mk(3, 'showcase', showcase(p, its))]; };
