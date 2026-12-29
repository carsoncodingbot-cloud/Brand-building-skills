import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { SITE, LOGO, LOGO_ASPECT, LOGO_LIGHT, LOGO_LIGHT_ASPECT, PHOTOS, TYPES, SIZES, STATES, STATES_INDEXABLE, REGIONS, PRICES, PRICE_INFO, CARPORTS, BARN_LAYOUT } from './data.mjs';
import { RATING, REVIEWS } from './proof.mjs';

// Long lists (town chips, town tables) open short and grow on a tap: five more, or all of them.
// Every item stays in the HTML as a normal link. The extra ones are hidden only while JavaScript is running, so nothing is lost without it.
const PLUS = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
export const moreList = (items, { show = 9, step = 5, noun = 'towns', wrap = 'chips', head = '', tail = '' } = {}) => {
  if (items.length <= show + 3) return `<div class="${wrap}">${head}${items.join('')}${tail}</div>`;
  const rest = items.length - show, hide = (h) => h.replace('class="', 'class="more__x ');
  return `<div class="more" data-more data-step="${step}" data-total="${items.length}"><div class="${wrap}">${head}${items.slice(0, show).join('')}${items.slice(show).map(hide).join('')}${tail}</div>
<div class="more__bar"><p class="more__count" aria-live="polite"><span><b data-more-n>${show}</b> of ${items.length} ${noun}</span><i class="more__track" aria-hidden="true"><i data-more-fill style="width:${Math.round((show / items.length) * 100)}%"></i></i></p><div class="more__btns"><button type="button" class="more__btn more__btn--go" data-more-step>${PLUS}<span>${Math.min(step, rest)} more</span></button><button type="button" class="more__btn" data-more-all>Show all ${items.length}</button><button type="button" class="more__btn more__btn--less" data-more-less hidden>Show fewer</button></div></div></div>`;
};
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const vf = (t) => (SITE.preview ? `<span class="vf">${t}</span>` : t);
// Internal notes to the owner (things to confirm before launch). They render ONLY in preview mode; a customer never sees one.
export const todo = (t, wrap = (x) => x) => (SITE.preview ? wrap(`<span class="vf">${t}</span>`) : '');
// One URL form everywhere (canonical, og:url, sitemap, breadcrumbs): no trailing slash, the way GoHighLevel serves pages. The home page stays "/".
export const abs = (p) => SITE.domain + (p.length > 1 && p.endsWith('/') ? p.slice(0, -1) : p);
export const num = (n) => n.toLocaleString('en-US');
const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
export { ARROW };

// ---------- Photo block. The frame takes the photo's own shape (`ar`), so a building is never cut off by its frame.
// Pass `ratio` only where a row of frames must match (type tiles); the focal point then decides what little is trimmed. ----------
export function photo(key, { ratio = '', cls = '', eager = false, sizes = '' } = {}) {
  const p = PHOTOS[key];
  if (!p) return '';
  const list = p.set ? p.set.map(([u, w]) => `${u} ${w}w`).join(', ') : p.small ? `${p.small} ${p.big / 2}w, ${p.src} ${p.big}w` : '';
  const set = list && (!p.set || p.set.length > 1) ? ` srcset="${list}" sizes="${sizes || '(max-width:700px) 100vw, (max-width:1100px) 50vw, 640px'}"` : '';
  // width/height give the browser the picture's own shape; the frame (.ph img) still sets the size on screen
  const wh = p.wh ? ` width="${p.wh[0]}" height="${p.wh[1]}"` : '';
  return `<figure class="ph ${cls}" style="--ar:${ratio || p.ar || '3/2'};--fp:${p.fp}"><img src="${p.src}"${set}${wh} alt="${esc(p.alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'}></figure>`;
}

// ---------- To-scale plan view (static SVG; JS only toggles which one is visible) ----------
export function planSVG(s, { id = '' } = {}) {
  const W = 800, H = 440, ml = 70, mr = 90, mt = 84, mb = 76, aw = W - ml - mr, ah = H - mt - mb;
  const sc = Math.min(aw / s.l, ah / s.w), bw = s.l * sc, bh = s.w * sc, x = ml + (aw - bw) / 2, y = mt + (ah - bh) / 2;
  let bays = '';   // 10-ft floor grid, to scale (a true reference, not a parking estimate)
  for (let f = 10; f < s.l; f += 10) bays += `<line class="p-grid" x1="${(x + f * sc).toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x + f * sc).toFixed(1)}" y2="${(y + bh).toFixed(1)}"/>`;
  for (let f = 10; f < s.w; f += 10) bays += `<line class="p-grid" x1="${x.toFixed(1)}" y1="${(y + f * sc).toFixed(1)}" x2="${(x + bw).toFixed(1)}" y2="${(y + f * sc).toFixed(1)}"/>`;
  const t = y - 30, rx = x + bw + 34, tick = 7;
  return `<svg class="plan" ${id ? `id="${id}"` : ''} viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Plan view of a ${s.w} by ${s.l} foot steel building, drawn to scale">
<rect class="p-wall" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="2"/>${bays}
<g class="p-dim"><line x1="${x.toFixed(1)}" y1="${t}" x2="${(x + bw).toFixed(1)}" y2="${t}"/><line x1="${x.toFixed(1)}" y1="${t - tick}" x2="${x.toFixed(1)}" y2="${t + tick}"/><line x1="${(x + bw).toFixed(1)}" y1="${t - tick}" x2="${(x + bw).toFixed(1)}" y2="${t + tick}"/>
<line x1="${rx.toFixed(1)}" y1="${y.toFixed(1)}" x2="${rx.toFixed(1)}" y2="${(y + bh).toFixed(1)}"/><line x1="${(rx - tick).toFixed(1)}" y1="${y.toFixed(1)}" x2="${(rx + tick).toFixed(1)}" y2="${y.toFixed(1)}"/><line x1="${(rx - tick).toFixed(1)}" y1="${(y + bh).toFixed(1)}" x2="${(rx + tick).toFixed(1)}" y2="${(y + bh).toFixed(1)}"/></g>
<text class="p-lbl" x="${(x + bw / 2).toFixed(1)}" y="${t - 12}" text-anchor="middle">${s.l}′</text><text class="p-lbl" x="${(rx + 14).toFixed(1)}" y="${(y + bh / 2 + 6).toFixed(1)}">${s.w}′</text></svg>`;
}

// ---------- Header / footer ----------
// The light logo is a 791 px PNG shown 116 to 166 px wide. Browsers that read srcset take a lossless WebP sized for the screen
// (307 px covers 1x and most 2x, 531 px the rest; both keep the PNG's shape, see tools/img-variants.py); `w` is the widest the logo is drawn there.
// The browser rounds a srcset candidate's density-corrected size to whole pixels, which bends the
// ratio by a fraction of a pixel; pinning the PNG's own ratio keeps width:auto exactly as before.
const logoSet = (w) => ` srcset="/brand/logo-light-307.webp 307w, /brand/logo-light-531.webp 531w" sizes="${w}px" style="aspect-ratio:791/286"`;
const nav = [['Bundles', '/bundles/'], ['Sizes & Prices', '/sizes-and-prices/'], ['Concrete', '/concrete-slabs/']];
const company = [['Financing', '/financing/', 'Payment calculator and how to apply'], ['About', '/about/', 'Who we are and how we work'], ['How it’s built', '/how-its-built/', 'Frame, panels, slab and install'], ['Blog', '/blog/', 'Plain-English steel building guides'], ['Dealer program', '/dealer-program/', 'Sell steel buildings, zero inventory'], ['Contact', '/contact/', 'Call, text or visit']];
function header(path) {
  // Buildings menu: two plain lists and one photo stage. The stage shows the building for whichever row is pointed at.
  const typeShot = { 'steel-garages': 's30x35', 'steel-workshops': 's30x60x14', 'commercial-steel-buildings': 's40x60' };
  // Types with no size cover of their own show one of our own drawn designs: the raised-center barn, a carport, a tall carport.
  const carp = (id) => CARPORTS.find((c) => c.id === id);
  const layShot = { 'steel-barns': [BARN_LAYOUT.views[0], `A ${BARN_LAYOUT.name[0].toLowerCase()}${BARN_LAYOUT.name.slice(1)}`],
    'steel-carports': [carp('carport-30x40').views[0], `A ${carp('carport-30x40').name} on ${carp('carport-30x40').kicker}`],
    'rv-covers': [carp('carport-30x50x16-double-legs').views[0], `A 30×50×16 carport on ${carp('carport-30x50x16-double-legs').kicker}`] };
  const sizeOf = (key) => SIZES.find((s) => s.photo === key);
  const dims = (s) => `${s.w}′ × ${s.l}′ × ${s.h}′`;
  const types = TYPES.map((t) => `<a class="mtype" href="/${t.slug}/"${typeShot[t.slug] || layShot[t.slug] ? ` data-show="t-${t.slug}"` : ' data-show=""'}><span><b>${t.short}</b><small>${t.blurb}</small></span><i aria-hidden="true">${ARROW}</i></a>`).join('');
  const sizes = SIZES.map((s) => `<a class="mega__row" href="/steel-buildings/${s.slug}/" data-show="s-${s.slug}"><b class="n">${dims(s)}</b><span>${num(s.w * s.l)} sq ft</span></a>`).join('');
  const shot = (id, key, href, on = false) => { const p = PHOTOS[key], wide = key === 'hero';
    return `<a class="mstage__shot${on ? ' is-in on' : ''}" data-shot="${id}" href="${href}"${on ? '' : ' tabindex="-1"'}><img src="${wide ? p.wide : p.small}" srcset="${wide ? `${p.wide} 800w, /covers/hero-1600.webp 1600w` : `${p.small} 640w, ${p.mid} 960w, ${p.src} 1280w`}" sizes="460px" width="${wide ? 800 : 640}" height="${wide ? 500 : 425}" alt="${esc(p.alt)}" loading="lazy" decoding="async"></a>`; };
  const lshot = (id, v, href) => `<a class="mstage__shot mstage__shot--w" data-shot="${id}" href="${href}" tabindex="-1"><img src="${v.small}" srcset="${v.small} 640w, ${v.src} 1280w" sizes="460px" width="640" height="360" alt="${esc(v.alt)}" loading="lazy" decoding="async"></a>`;
  const cap = (id, head, sub, on = false) => `<p class="mstage__cap${on ? ' on' : ''}" data-cap="${id}"><b${/′/.test(head) ? ' class="n"' : ''}>${head}</b><span>${sub}</span></p>`;
  const stage = `<div class="mstage" data-stage><div class="mstage__ph">${shot('', 'hero', '/steel-buildings/30x35/', true)}${TYPES.filter((t) => typeShot[t.slug] || layShot[t.slug]).map((t) => (typeShot[t.slug] ? shot(`t-${t.slug}`, typeShot[t.slug], `/${t.slug}/`) : lshot(`t-${t.slug}`, layShot[t.slug][0], `/${t.slug}/`))).join('')}${SIZES.map((s) => shot(`s-${s.slug}`, s.photo, `/steel-buildings/${s.slug}/`)).join('')}</div>
<div class="mstage__caps">${cap('', 'Not sure what you need?', 'Tell us what you’re building and your ZIP. We’ll send the whole number in writing.', true)}${TYPES.filter((t) => typeShot[t.slug] || layShot[t.slug]).map((t) => cap(`t-${t.slug}`, t.short, typeShot[t.slug] ? `A ${dims(sizeOf(typeShot[t.slug]))} shown in Pewter Gray` : layShot[t.slug][1])).join('')}${SIZES.map((s) => cap(`s-${s.slug}`, dims(s), `${s.label} · ${num(s.w * s.l)} sq ft`)).join('')}</div>
<a class="btn" href="/#sg-quote">Get my price ${ARROW}</a></div>`;
  const states = STATES.map((s) => `<a href="/service-areas/#${s.slug}">${s.name}</a>`).join('');
  return `<header class="hdr" id="hdr">
<div class="wrap hdr__bar">
<a class="logo" href="/" aria-label="${esc(SITE.name)} — home"><img src="${LOGO_LIGHT}"${logoSet(144)} alt="${esc(SITE.name)} — ${esc(SITE.tagline)}" width="${Math.round(52 * LOGO_LIGHT_ASPECT)}" height="52"></a>
<nav class="nav" aria-label="Primary"><ul>
<li class="nav__item has-mega"><button type="button" aria-expanded="false" aria-controls="m-b">Buildings<svg viewBox="0 0 10 6" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M1 1l4 4 4-4"/></svg></button>
<div class="mega mega--b" id="m-b"><div class="mega__col"><p class="mega__h">What we build</p><div class="mtypes">${types}</div><a class="mega__all" href="/steel-buildings/">All steel buildings ${ARROW}</a><a class="mega__all mega__all--2" href="/metal-garage-layouts/">Layouts with prices ${ARROW}</a></div>
<div class="mega__col"><p class="mega__h">By size</p>${sizes}<a class="mega__all" href="/sizes-and-prices/">All sizes &amp; prices ${ARROW}</a></div>
${stage}</div></li>
${nav.slice(0, 2).map(([n, h]) => `<li class="nav__item"><a href="${h}"${path === h ? ' aria-current="page"' : ''}>${n.replace('&', '&amp;')}</a></li>`).join('')}
<li class="nav__item has-mega"><button type="button" aria-expanded="false" aria-controls="m-a">Service Areas<svg viewBox="0 0 10 6" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M1 1l4 4 4-4"/></svg></button>
<div class="mega mega--a" id="m-a"><div class="mega__col"><p class="mega__h">We install in</p><div class="mega__states">${states}</div><a class="mega__all" href="/service-areas/">Service area details ${ARROW}</a></div>
<div class="mega__cta"><p class="mega__h">Check your ZIP</p><p>Yes or no, before you fill out anything.</p><form class="zipmini" data-zip><input inputmode="numeric" maxlength="5" placeholder="ZIP code" aria-label="ZIP code"><button class="btn btn--sm" type="submit">Check</button></form><p class="zipmini__res" aria-live="polite"></p></div></div></li>
${nav.slice(2).map(([n, h]) => `<li class="nav__item"><a href="${h}"${path === h ? ' aria-current="page"' : ''}>${n}</a></li>`).join('')}
<li class="nav__item has-mega is-small"><button type="button" aria-expanded="false" aria-controls="m-c">Company<svg viewBox="0 0 10 6" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M1 1l4 4 4-4"/></svg></button>
<div class="mega mega--s" id="m-c">${company.map(([n, h, d]) => `<a class="mega__row mega__row--s" href="${h}"><b>${n}</b><span>${d}</span></a>`).join('')}</div></li>
</ul></nav>
<div class="hdr__cta"><a class="hdr__tel" href="${SITE.phoneHref}" data-phone-location="header"><small>Talk to a builder</small>${SITE.phone}</a><a class="btn btn--sm" href="/#sg-quote">Get My Price</a></div>
<button class="burger" type="button" id="burger" aria-label="Open menu" aria-expanded="false"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M3 7h18M3 12h18M3 17h18"/></svg></button>
</div></header>
<div class="drawer" id="drawer" aria-hidden="true"><div class="drawer__top"><img src="${LOGO_LIGHT}"${logoSet(116)} alt="${esc(SITE.name)}" width="${Math.round(42 * LOGO_LIGHT_ASPECT)}" height="42"><button type="button" id="closeDrawer" aria-label="Close menu"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M5.5 5.5l13 13M18.5 5.5l-13 13"/></svg></button></div>
<details><summary>Buildings</summary>${TYPES.map((t) => `<a href="/${t.slug}/">${t.short}</a>`).join('')}</details>
<a class="drawer__big" href="/bundles/">Bundles</a><a class="drawer__big" href="/sizes-and-prices/">Sizes &amp; Prices</a><a class="drawer__big" href="/metal-garage-layouts/">Layouts</a>
<details><summary>Service Areas</summary>${STATES.map((s) => `<a href="/service-areas/#${s.slug}">${s.name}</a>`).join('')}<a href="/service-areas/">All service areas</a></details>
${nav.slice(2).map(([n, h]) => `<a class="drawer__big" href="${h}">${n}</a>`).join('')}
<details><summary>Company</summary>${company.map(([n, h]) => `<a href="${h}">${n}</a>`).join('')}</details>
<a class="btn" href="/#sg-quote">Get My Price</a><a class="btn btn--ghost" href="${SITE.phoneHref}" data-phone-location="header">Call ${SITE.phone}</a></div>`;
}

// The 25 to 28 ft two-door garages and the slab-and-building bundles: buildings people ask for most, which the Sizes column
// above (the nine list-price sizes) does not reach. One line in the footer puts a link to each on every page.
// Owner decision, Dec 22 2026.
const FOOT_MORE = [['25′ × 30′ garage', '/steel-buildings/25x30/'], ['25′ × 35′ garage', '/steel-buildings/25x35/'], ['26′ × 30′ garage', '/steel-buildings/26x30/'], ['28′ × 35′ garage', '/steel-buildings/28x35/'],
  ['30′ × 30′ with slab', '/bundles/30x30/'], ['30′ × 35′ with slab', '/bundles/30x35/'], ['30′ × 50′ with slab', '/bundles/30x50/'], ['30′ × 60′ with slab', '/bundles/30x60/'], ['All bundles', '/bundles/']];
function footer() {
  const col = (h, links) => `<div><h2>${h}</h2>${links.map(([n, u]) => `<a href="${u}">${n}</a>`).join('')}</div>`;
  return `<footer class="ftr"><div class="wrap">
<div class="ftr__grid">
<div class="ftr__brand"><img src="${LOGO_LIGHT}"${logoSet(166)} alt="${esc(SITE.name)}, ${esc(SITE.tagline)}" width="${Math.round(54 * LOGO_LIGHT_ASPECT)}" height="54" loading="lazy"><a class="ftr__tel" href="${SITE.phoneHref}" data-phone-location="footer">${SITE.phone}</a><address>${SITE.street}<br>${SITE.city}, ${SITE.region} ${SITE.zip}<br>${vf(SITE.hours)}</address></div>
${col('Buildings', TYPES.map((t) => [t.short, `/${t.slug}/`]))}
${col('Sizes', [...SIZES.map((s) => [`${s.w}′ × ${s.l}′`, `/steel-buildings/${s.slug}/`]), ['All sizes & prices', '/sizes-and-prices/']])}
${col('Company', [['About', '/about/'], ['Concrete slabs', '/concrete-slabs/'], ['How it’s built', '/how-its-built/'], ['Financing', '/financing/'], ['Rent-to-own', '/rent-to-own/'], ['Service areas', '/service-areas/'], ['Blog', '/blog/'], ['Dealer program', '/dealer-program/'], ['Contact', '/contact/']])}
</div>
<div class="ftr__states ftr__more"><h2>More garages &amp; slab bundles</h2><p>${FOOT_MORE.map(([n, u]) => `<a href="${u}">${n}</a>`).join('')}</p></div>
<div class="ftr__states"><h2>We install in</h2><p>${STATES.map((s) => `<a href="/service-areas/#${s.slug}">${s.name}</a>`).join('')}</p></div>
<div class="ftr__legal"><p>© ${new Date().getFullYear()} ${SITE.legal} All rights reserved. Financing is subject to approved credit; payment varies. By requesting a price you agree ${SITE.name} may contact you by phone, text or email about your quote; consent is not a condition of purchase; message and data rates may apply; reply STOP to opt out. Size images are illustrations made from our 3D building designer; your building is built to your own design.</p><p><a href="#" data-sg-popup>Ask a builder</a> · <a href="/privacy/">Privacy</a> · <a href="/terms/">Terms</a> · <a href="/sitemap.xml">Sitemap</a></p></div>
</div></footer>`;
}

// ---------- Reusable blocks ----------
export const breadcrumbs = (trail) => `<nav class="crumbs" aria-label="Breadcrumb"><ol>${trail.map(([n, u], i) => (i < trail.length - 1 ? `<li><a href="${u}">${n}</a></li>` : `<li aria-current="page">${n}</li>`)).join('')}</ol></nav>`;
export const crumbLD = (trail) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: trail.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n.replace(/&amp;/g, '&'), item: abs(u) })) });
export const faqLD = (items) => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
export const faqBlock = (items) => `<div class="faq">${items.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>`;

// The Google "G" (its real four colours, the owner's one exception to orange-only) and the review star. pages.mjs imports both.
export const GLOGO = '<svg class="g" viewBox="0 0 48 48" role="img" aria-label="Google"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
export const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.95 5.98 6.6.96-4.78 4.65 1.13 6.57L12 17.02 6.1 20.13l1.13-6.57L2.45 8.94l6.6-.96L12 2z"/></svg>';
// Proof beside the ask (owner's pick "E", Dec 20 2026): the Google rating and one of his real reviews above the contact fields.
// No price here (owner: "I don't like that at all where it shows the price"). The review is looked up by its own words, never retyped.
const QPROOF_REVIEW = REVIEWS.find((r) => r.text.startsWith('Quote over the phone matched the final invoice to the dollar.'));
if (!QPROOF_REVIEW) throw new Error('quizCard: the real review quoted beside the contact step is missing from proof.mjs');
const QPROOF = `<div class="qproof"><div class="qproof__g" role="img" aria-label="Rated ${RATING.value} on Google from ${RATING.count} reviews">${GLOGO.replace(' role="img" aria-label="Google"', ' aria-hidden="true"')}<div aria-hidden="true"><b><span class="n">${RATING.value}</span><span class="stars">${STAR.repeat(5)}</span></b><small>${RATING.count} Google reviews</small></div></div><p>“${QPROOF_REVIEW.text.match(/^[^.]+\./)[0]}”</p></div>`;
// The quiz card: markup only; logic is /assets/quiz.js (ported from the live site, behavior unchanged).
// The quote funnel card: three steps at most (size and slab, ZIP, contact). `bundle` (one of BUNDLES) switches it to the two-step bundle funnel.
// The track, the meter and the stamps are filled in by /assets/quiz.js; the hidden bar is the progress value other scripts read.
// `bundle.pick` (the Concrete page) is the three-step funnel starting on "Building + concrete slab".
// The off-screen company_website input is the second robot trap (see guard.js); a person never sees or reaches it.
export const quizCard = (bundle = null) => `<div class="sgq${bundle ? ' sgq--bundle' : ''}" id="sg-quote"><div class="qcard">
<div class="qhead"><div><h2>${bundle ? (bundle.pick ? 'Get Your Slab + Building Price' : `Get the <span class="nw">${bundle.w}×${bundle.l}</span> bundle price`) : 'See What Your Building Costs'}</h2><p class="qsub">${bundle && !bundle.pick ? 'Two quick steps' : 'About 30 seconds'} · a builder sends your price in writing · locked ${SITE.priceLockMonths} months</p></div><span class="qmeter" id="sgq-meter" aria-hidden="true"></span></div>
<div class="qprog" hidden><i id="sgq-bar"></i></div><ol class="qtrack" id="sgq-track" aria-hidden="true"></ol>
<div class="qbody" id="sgq-body"></div><template id="sgq-proof">${QPROOF}</template><div class="sg-hp" aria-hidden="true"><input type="text" name="company_website" tabindex="-1" autocomplete="off" data-lpignore="true" data-1p-ignore="true" data-bwignore="true" data-form-type="other" aria-hidden="true"></div>
<div class="qwin"><b>In your number</b><ol class="qstamps" id="sgq-stamps" aria-label="What your written quote covers"></ol></div>
<div class="qfoot"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>Your info is secure &amp; never shared.</div></div></div>`;

export const ctaBand = (h = 'Get your whole number in writing.', p = `Pick a size, add your ZIP and your contact. About 30 seconds. Your price is locked for ${SITE.priceLockMonths} months.`, btn = ['/#sg-quote', 'See What My Building Costs']) =>
  `<section class="band"><div class="wrap band__in"><div><h2>${h}</h2><p>${p}</p></div><div class="band__btns"><a class="btn btn--lg" href="${btn[0]}" data-preset="">${btn[1]} ${ARROW}</a><a class="btn btn--ghost btn--lg" href="${SITE.phoneHref}" data-phone-location="cta-band">Call ${SITE.phone}</a></div></div></section>`;

export const usd = (n) => `$${num(n)}`;
// The two prices of a size, formatted. Always shown with "plus tax" beside them; never reworded as a sale or a lowest price.
export const priceOf = (slug) => { const p = PRICES[slug]; return p ? { only: usd(p.only), slab: usd(p.slab), raw: p } : null; };
export const PRICE_DATE = new Date(PRICE_INFO.effective + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
export const anyPrices = Object.keys(PRICES).length > 0;

// ---------- "Building Experts" popup (markup; behavior in /assets/popup.js) ----------
// Two faces, one form. Default: the Building Experts quote popup. When SITE.offer is switched on with real terms,
// popup.js fills the .pop__offer block (name, offer line, countdown to the real end date) and the same form captures the lead.
export const popupMarkup = () => `<div class="pop" id="sg-pop" role="dialog" aria-modal="true" aria-labelledby="pop-h" aria-hidden="true" hidden>
<div class="pop__scrim" data-close></div>
<div class="pop__card"><button type="button" class="pop__x" data-close aria-label="Close"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M5.5 5.5l13 13M18.5 5.5l-13 13"/></svg></button>
<div class="pop__side">
<div class="pop__sidein"><img class="pop__logo" src="${LOGO_LIGHT}"${logoSet(127)} alt="${esc(SITE.name)}" width="${Math.round(46 * LOGO_LIGHT_ASPECT)}" height="46"><div class="pop__phw"><img class="pop__ph" src="${PHOTOS.s30x50.small}" srcset="${PHOTOS.s30x50.small} 640w, ${PHOTOS.s30x50.mid} 960w, ${PHOTOS.s30x50.src} 1280w" sizes="(max-width:760px) 100vw, 340px" alt="${esc(PHOTOS.s30x50.alt)}" loading="lazy" decoding="async" width="640" height="425"><span class="pop__size n">30×50×12</span></div>
<div class="pop__offer" hidden><span class="pop__tag"></span><b class="pop__big"></b><p class="pop__sub"></p>
<div class="pop__cd" role="timer" aria-label="Time left"><small>Ends in</small><ol><li><b data-cd="d">00</b><span>days</span></li><li><b data-cd="h">00</b><span>hrs</span></li><li><b data-cd="m">00</b><span>min</span></li><li><b data-cd="s">00</b><span>sec</span></li></ol></div></div>
<div class="pop__pitch"><span class="pop__tag">Building Experts</span><b class="pop__big">One number.<br>Everything in it.</b></div>
<ul class="pop__benes"><li>Slab, steel, delivery and install</li><li>Priced for your ZIP</li><li>Locked in writing for ${SITE.priceLockMonths} months</li></ul></div></div>
<div class="pop__body"><div class="pop__main"><h2 id="pop-h">Get your building price in writing.</h2>
<p class="pop__lead">Tell us where to send it. A building expert will call with your number and answer anything you ask. No pressure.</p>
<p class="pop__rate" hidden><b></b><span></span></p>
<div class="pop__inst" hidden><p>Recent installs</p><div class="pop__thumbs"></div></div>
<form novalidate><div class="sg-hp" aria-hidden="true"><input type="text" name="company_website" tabindex="-1" autocomplete="off" data-lpignore="true" data-1p-ignore="true" data-bwignore="true" data-form-type="other" aria-hidden="true"></div><div class="pop__f"><label><span>Name</span><input name="name" placeholder="First and last" autocomplete="name"></label><label><span>Phone</span><input name="phone" type="tel" inputmode="tel" placeholder="(555) 555-5555" autocomplete="tel"></label><label><span>Email</span><input name="email" type="email" placeholder="you@example.com" autocomplete="email"></label><label><span>ZIP code</span><input name="zip" inputmode="numeric" maxlength="5" placeholder="35045" autocomplete="postal-code"></label></div>
<div class="pop__err" role="alert"></div><button class="btn btn--lg pop__cta" type="submit"><span class="pop__ctal">Send my price</span> <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></form>
<p class="pop__terms" hidden></p>
<p class="pop__fine">By submitting, you agree we may call or text you about your quote. Consent is not a condition of purchase.</p></div>
<div class="pop__done" hidden><h3>You’re all set.</h3><p>We’ve got your info. You’ll hear from us within minutes, and your exact pricing follows. Talk soon.</p><a class="btn" href="${SITE.phoneHref}">Need it faster? Call ${SITE.phone}</a></div></div></div></div>`;

// ---------- Offer bar: thin black strip pinned to the bottom of every page, with a moving line of the things we put in writing ----------
// On quiz pages it carries the ids the funnel script expects (it hides the bar while the quiz itself is on screen).
// On a phone (768px and under) the moving line is hidden and the bar is two equal buttons, 56px tall: call on the left, the price on the right.
const OBAR = [`Price locked ${SITE.priceLockMonths} months, in writing`, 'Slab, steel, delivery &amp; install on one invoice', `Installed in ${STATES.length} states`, 'Financing on approved credit', 'Design yours free in 3D', 'Installed by our own crew'];
// `bar` (the dealer page) swaps the button and the moving line for that page's own.
const offerBar = (quiz, bar = null) => { const run = (bar ? bar.items : OBAR).map((t) => `<span>${t}</span>`).join('');
  return `<div class="obar" id="${quiz ? 'sgq-sticky' : 'sg-obar'}"><a class="obar__btn" href="${bar ? bar.href : '/#sg-quote'}"${quiz ? ' id="sgq-stickybtn"' : ''} data-cta="sticky-quote">${bar ? bar.label : 'Get My Price'}</a><div class="obar__mq"><div class="obar__run">${run}</div><div class="obar__run" aria-hidden="true">${run}</div></div><a class="obar__tel" href="${SITE.phoneHref}" data-cta="sticky-call" data-phone-location="sticky-bar"><span class="obar__call">Call </span>${SITE.phone}</a></div>`; };

// ---------- Bottom banner, settled before the first paint ----------
// The head script decides the Christmas season (SITE.xmas, visitor's own calendar; ?xmas=1 previews it) so the banner has its
// seasonal height from the start. BAR_JS runs right after the banner's markup: it adds the Christmas lines, lights, snow,
// sleigh and hats and the sale line (SITE.offer), so its contents do not change after the first paint. Hiding the banner
// while the quote card is on screen stays with quiz.js's watcher, unchanged (the banner is fixed, so that never shifts layout).
const headScript = () => `<script>(function(h){h.classList.add('js')${SITE.xmas ? `;var X=${JSON.stringify(SITE.xmas)},d=new Date(),md=(d.getMonth()+1)*100+d.getDate(),n=function(s){return +String(s).replace('-','')};if(/[?&]xmas=1/.test(location.search)||(md>=n(X[0])&&md<=n(X[1])))h.classList.add('xmas')` : ''};var J=/\\/assets\\/site\\.js/,ok=function(){return document.querySelector('.rv.in')},off=function(){h.classList.remove('js')},seen=function(e){var b=e.getBoundingClientRect(),v=Math.min(b.bottom,innerHeight*.96)-Math.max(b.top,0);return b.width>0&&b.height>0&&b.right>0&&b.left<innerWidth&&v>=b.height*.08+2},check=function(){if(ok())return 1;var r=document.querySelectorAll('.rv'),i=0;if(!r.length)return 1;for(;i<r.length;i++)if(seen(r[i])){off();return 1}return 0};addEventListener('error',function(e){var t=e.target;if(t&&t.tagName==='SCRIPT'&&J.test(t.src||''))off();else if(e.filename&&J.test(e.filename)&&!ok())off()},true);addEventListener('load',function(){setTimeout(function(){if(check())return;var f=function(){setTimeout(function(){if(check())removeEventListener('scroll',f)},500)};addEventListener('scroll',f,{passive:true})},3500)})})(document.documentElement)</script>`;
const BAR_JS = `(function(){var CFG=window.SG_CONFIG||{},bar=document.querySelector('.obar');if(!bar)return;var runs=[].slice.call(bar.querySelectorAll('.obar__run'));
if(CFG.xmas&&document.documentElement.classList.contains('xmas')){var now=new Date(),days=Math.round((new Date(now.getFullYear(),11,25)-new Date(now.getFullYear(),now.getMonth(),now.getDate()))/864e5),lines=['Merry Christmas from our crew in Clanton, Alabama'];
if(days>1)lines.push(days+' days until Christmas');else if(days===1)lines.push('Christmas is tomorrow');
runs.forEach(function(r){lines.slice().reverse().forEach(function(t){var s=document.createElement('span');s.className='obar__xmas';s.textContent=t;r.insertBefore(s,r.firstChild);});});
var hat='<svg class="xhat" viewBox="0 0 44 38" aria-hidden="true"><path d="M7 28C7 15 15 5 27 5c6 0 10 4 11 9l-4 3c-2-3-5-4-7-2 2 4 3 9 3 13z" fill="#E5261F" stroke="#14100C" stroke-width="2.4" stroke-linejoin="round"/><circle cx="37" cy="16.5" r="4.6" fill="#fff" stroke="#14100C" stroke-width="2.4"/><rect x="3" y="25" width="31" height="9.5" rx="4.75" fill="#fff" stroke="#14100C" stroke-width="2.4"/></svg>';
['obar__snow','obar__lights','obar__sleigh'].forEach(function(c){var i=document.createElement('i');i.className=c;i.setAttribute('aria-hidden','true');if(c==='obar__sleigh')i.appendChild(document.createElement('b'));bar.appendChild(i);});
var btn=bar.querySelector('.obar__btn');if(btn)btn.insertAdjacentHTML('beforeend',hat);var tag=document.querySelector('.pop__pitch .pop__tag');if(tag)tag.insertAdjacentHTML('beforeend',hat);}
var o=CFG.offer;if(o&&o.on&&o.name&&o.line&&/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(o.ends||'')){var end=new Date(o.ends+'T23:59:59-06:00').getTime();if(!isNaN(end)&&end>Date.now()){var when=new Date(o.ends+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'});
runs.forEach(function(r){var s=document.createElement('span');s.className='obar__offer';s.textContent=o.name+': '+o.line+' · ends '+when;r.insertBefore(s,r.firstChild);});}}})()`;

// ---------- Quote card, drawn at build time ----------
// quiz.js itself, run in a sandbox with this page's SG_CONFIG, writes the card's first screen (and the track, stamps and meter)
// exactly as it draws them in the browser, preset included. The page ships with it, so the hero does not grow when the script
// arrives; quiz.js then takes the markup over instead of drawing it again (see "data-ssr" there).
const QUIZ_SRC = readFileSync(new URL('./quiz.js', import.meta.url), 'utf8');
function quizFirstScreen(html, cfg) {
  if (!html.includes('<div class="qbody" id="sgq-body"></div>')) return html;
  const tpl = (html.match(/<template id="sgq-types">([\s\S]*?)<\/template>/) || [])[1];
  const box = { window: { SG_CONFIG: JSON.parse(JSON.stringify(cfg)), SGQ_SSR: {} }, document: { getElementById: (id) => (id === 'sgq-types' && tpl != null ? { innerHTML: tpl } : null) } };
  runInNewContext(QUIZ_SRC, box);
  const q = box.window.SGQ_SSR.out, plain = (t) => t.replaceAll('<abbr class="x">×</abbr>', '×');   // sharpX() wraps every × again, once
  const swap = (a, b) => { if (html.split(a).length !== 2) throw new Error('quiz card markup changed: ' + a); html = html.replace(a, () => b); };
  swap('<span class="qmeter" id="sgq-meter" aria-hidden="true"></span>', `<span class="qmeter" id="sgq-meter" aria-hidden="true">${q.meter}</span>`);
  swap('<i id="sgq-bar"></i>', `<i id="sgq-bar" style="width: ${+parseFloat(q.width).toPrecision(6)}%;"></i>`);   // 6 digits, as the browser writes it
  swap('<ol class="qtrack" id="sgq-track" aria-hidden="true"></ol>', `<ol class="qtrack" id="sgq-track" aria-hidden="true" data-live="1" style="--p: ${q.p};">${plain(q.track)}</ol>`);
  swap('<div class="qbody" id="sgq-body"></div>', `<div class="qbody" id="sgq-body" data-ssr="${q.step}">${plain(q.body).replaceAll('<img ', '<img loading="lazy" ')}</div>`);
  swap('<ol class="qstamps" id="sgq-stamps" aria-label="What your written quote covers"></ol>', `<ol class="qstamps" id="sgq-stamps" aria-label="What your written quote covers">${plain(q.stamps)}</ol>`);
  return html;
}

// ---------- Page shell ----------
export function page({ path, title, desc, body, ld = [], noindex = false, quiz = false, ogImage = null, bodyClass = '', preset = null, states = {}, popup = true, bundle = null, bar = null }) {
  const url = abs(path);
  // Indexable pages allow the large picture preview in search results; without this tag Google may show only a small thumbnail.
  const robots = noindex ? '<meta name="robots" content="noindex,follow">' : '<meta name="robots" content="index,follow,max-image-preview:large">';
  const ldAll = `<script type="application/ld+json">${JSON.stringify(graphLD({ ld, url, title, desc }))}</script>`;
  const cfg = { webhook: SITE.ghlWebhook, metaPixel: SITE.metaPixel, gtm: SITE.gtm, phone: SITE.phone, phoneHref: SITE.phoneHref, preset, states, popup: SITE.popup, ...(bundle ? { bundle: bundle.pick ? { pick: bundle.pick } : { label: `${bundle.w}x${bundle.l}x${bundle.h} Bundle`, size: `${bundle.w}x${bundle.l}x${bundle.h} Bundle`, type: 'Garage' } } : {}), ...(SITE.offer && SITE.offer.on ? { offer: SITE.offer } : {}), ...(SITE.xmas ? { xmas: SITE.xmas } : {}) };
  const html = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="msvalidate.01" content="97657A214E7242BD2B9EECD6EE83AD26" />
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}">${robots}
<meta property="og:type" content="website"><meta property="og:site_name" content="${esc(SITE.name)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${ogImage ? (ogImage[0] === '/' ? abs(ogImage) : ogImage) : abs('/og.png')}"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#100D0A"><link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png"><link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/fonts/montserrat-latin-900-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/montserrat-latin-500-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/site.css">
${ldAll}
${headScript()}
</head><body class="${bodyClass}">
<a class="skip" href="#top">Skip to content</a>
${header(path)}
<main id="top">${body}</main>
${footer()}
${popup ? popupMarkup() : ''}
${offerBar(quiz, bar)}
<script>window.SG_CONFIG=${JSON.stringify(cfg)}</script>
<script>${BAR_JS}</script>
<script src="/assets/track.js" defer></script>
<script src="/assets/guard.js" defer></script>
${quiz ? `<script src="/assets/quiz.js" defer></script>` : ''}
${popup ? `<script src="/assets/popup.js" defer></script>` : ''}
<script src="/assets/site.js" defer></script>
<script src="/assets/local.js" defer></script>
</body></html>`.replaceAll(quiz ? 'href="/#sg-quote"' : '\u0000', 'href="#sg-quote"');
  return quiz ? quizFirstScreen(html, cfg) : html;
}

export const localBusinessLD = () => ({ '@context': 'https://schema.org', '@type': 'HomeAndConstructionBusiness', '@id': abs('/#business'), name: SITE.name, alternateName: `${SITE.name} — ${SITE.tagline}`, url: abs('/'), logo: abs(LOGO), image: abs('/og.png'), telephone: '+1-205-941-6115',
  description: 'Custom steel garages, workshops, barns and carports. Slab, steel, delivery and install on one invoice.',
  address: { '@type': 'PostalAddress', streetAddress: SITE.street, addressLocality: SITE.city, addressRegion: SITE.region, postalCode: SITE.zip, addressCountry: 'US' }, areaServed: STATES.map((s) => ({ '@type': 'State', name: s.name })), sameAs: sameAs() });

// The business's own profiles on other sites. Facebook and the Google Maps listing are confirmed; the rest are read from
// SITE.profiles in src/data.mjs and are left out while they are blank, so nothing unverified is ever published.
export const sameAs = () => [...new Set([SITE.facebook, SITE.mapUrl, ...Object.values(SITE.profiles || {})].filter((u) => typeof u === 'string' && /^https:\/\//.test(u)))];

// ---------- Structured data: one connected graph per page ----------
// Every page carries one JSON-LD block whose parts point at each other by address (@id):
//   the business  https://southerngarage.com/#business     (the same on every page)
//   the website   https://southerngarage.com/#website      (the same on every page)
//   this page     <page address>#webpage                   (part of the website, about the business)
//   its trail     <page address>#breadcrumb                (when the page has one)
// plus whatever the page itself describes (a service, a priced building, its questions, an article), each tied to the page.
// The site does not mark up its own star rating or review count: Google does not allow a business to do that for itself,
// and tools/verify.mjs stops the build if one appears.
export const BUSINESS_ID = abs('/#business'), WEBSITE_ID = abs('/#website');
export function graphLD({ ld = [], url, title, desc }) {
  const nodes = [];
  const add = (o) => { if (!o) return; if (Array.isArray(o)) return o.forEach(add); if (Array.isArray(o['@graph'])) return o['@graph'].forEach(add); const { '@context': _c, ...rest } = o; nodes.push(rest); };
  ld.forEach(add);
  if (!nodes.some((n) => n['@id'] === BUSINESS_ID)) add(localBusinessLD());
  const is = (n, t) => [].concat(n['@type'] || []).includes(t);
  let site = nodes.find((n) => is(n, 'WebSite'));
  if (!site) { site = { '@type': 'WebSite', name: SITE.name, url: abs('/') }; nodes.push(site); }
  Object.assign(site, { '@id': WEBSITE_ID, inLanguage: 'en-US', publisher: { '@id': BUSINESS_ID } });
  const crumb = nodes.find((n) => is(n, 'BreadcrumbList'));
  if (crumb && !crumb['@id']) crumb['@id'] = `${url}#breadcrumb`;
  const webpage = { '@type': 'WebPage', '@id': `${url}#webpage`, url, name: title, inLanguage: 'en-US', isPartOf: { '@id': WEBSITE_ID }, about: { '@id': BUSINESS_ID }, ...(crumb ? { breadcrumb: { '@id': crumb['@id'] } } : {}) };
  for (const n of nodes) {
    if (is(n, 'FAQPage') && !n['@id']) { n['@id'] = `${url}#faq`; if (!n.isPartOf) n.isPartOf = { '@id': webpage['@id'] }; }
    if ((is(n, 'Product') || is(n, 'Service') || is(n, 'Article')) && !n.mainEntityOfPage) n.mainEntityOfPage = { '@id': webpage['@id'] };
  }
  const business = nodes.find((n) => n['@id'] === BUSINESS_ID);
  const ordered = [business, site, webpage, ...(crumb ? [crumb] : []), ...nodes.filter((n) => n !== business && n !== site && n !== crumb)];
  return { '@context': 'https://schema.org', '@graph': ordered };
}

// The font's own multiplication sign is blunt. Every visible "×" is wrapped so CSS can draw a sharp, pointed one in its place
// (see .x in site.css). The character itself stays in the HTML, so search engines and screen readers still read "30×100".
export const sharpX = (html) => html.split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<title>[\s\S]*?<\/title>|<[^>]+>)/).map((seg, i) => (i % 2 ? seg : seg.replace(/×/g, '<abbr class="x">×</abbr>'))).join('');
