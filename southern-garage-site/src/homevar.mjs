// Home page drafts (/preview/home-a/ to /preview/home-e/) for the owner to choose from, and the team page
// (/preview/meet-the-team/), which is only built once src/team.mjs holds real people. None is in the sitemap (noindex),
// and the live home page is untouched.
//
// Like the welcome page (src/welcome.mjs), everything new travels with these pages: the styles are inlined from
// src/homevar.css (only the blocks each page uses), the script is /assets/hv.js and the search index is
// /assets/hv-search.json, both written by build.mjs and asked for by content hash (?v=), like site.css.
// site.css, site.js, quiz.js and the live sections are not touched. Every new class starts "hv-".
//
// What is said here and where it comes from (no new claims):
//   - Prices: PRICES (sizes, via priceOf), LAYOUTS, LAYOUT_GROUPS[].also and CARPORTS (strings exactly as the owner wrote
//     them), PRICE_INFO.line and .extras, and the two effective dates. Nothing is rounded or added up. "From" is used only
//     where a layout has more than one price, and then names the lowest of them. Every price shows "+ tax".
//   - Proof chips and numbers: RATING (Google), SITE.deliveryWeeks, SITE.priceLockMonths, STATES.length, the count of
//     standard sizes and priced layouts, and the warranty line the live pages already carry (WARRANTY in pages.mjs).
//   - Answers in search and the FAQ: TYPES[].faq, FAQ_CORE, the slab and site-prep lines of the Concrete section and the
//     slab guide, PRICE_INFO.extras, the permit guide's summary, and the financing page's own lines. Each is looked up at
//     build time and the build stops if its source text is gone.
//   - Pictures: size covers, layout views and the hero are made from our 3D drawings and say "Illustration" on the picture.
//     Slab photos are our crew's jobs and say "Job photo".
//   - People: only from TEAM in src/team.mjs, which is empty until the owner sends a real roster.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { SITE, PHOTOS, TYPES, SIZES, STATES, PRICES, PRICE_INFO, LAYOUTS, LAYOUT_GROUPS, LAYOUT_PRICE, CARPORTS, POSTS, BARN_LAYOUT, FAQ_CORE } from './data.mjs';
import { esc, num, ARROW, quizCard, priceOf, PRICE_DATE, page } from './lib.mjs';
import { PLACES, heroSpots, shot } from './local.mjs';
import { RATING } from './proof.mjs';
import { MAP } from './usmap.mjs';
import { TEAM, teamCards, teamPageBody, DEMO_TEAM } from './team.mjs';
import { minifyJS } from '../tools/minify.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const rv = ' rv';

// ---------- Styles: one file, cut into named blocks. Each page inlines only the blocks it uses. ----------
// Guard (same idea as tools/css-guard.mjs): every class this file styles must start with "hv-" or be one of the
// shared classes below, which it only ever touches inside an hv- block.
const SHARED = new Set(['btn', 'btn--ghost', 'btn--sm', 'btn--lg', 'n', 'x', 'o', 'sr', 'rv', 'in', 'eyebrow', 'lead', 'gchip', 'sgq', 'qcard', 'stars', 'g', 'hero', 'hero__copy', 'hero__tag', 'hero__media', 'hero__grid', 'spot', 'seal', 'obar', 'hdr__bar', 'hdr__cta', 'hdr__tel', 'js', 'on', 'is-on', 'is-act', 'is-open', 'is-shut', 'is-hit', 'checks', 'note', 'sec', 'wrap', 'sh', 'slab__grid', 'shot', 'slab__pair', 'map__city', 'fin__more', 'qhead']);
const CSS_SRC = readFileSync(join(here, 'homevar.css'), 'utf8');
{
  const bad = [];
  const clean = CSS_SRC.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of clean.matchAll(/([^{}]+)\{/g)) {
    const sel = m[1].trim(); if (!sel || sel.startsWith('@') || /^(from|to|\d+%)/.test(sel)) continue;
    for (const c of sel.replace(/url\([^)]*\)|"[^"]*"|'[^']*'/g, '').matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) if (!c[1].startsWith('hv-') && !SHARED.has(c[1])) bad.push(`${c[1]} in "${sel.slice(0, 80)}"`);
  }
  if (bad.length) throw new Error('homevar.css styles classes outside the hv- namespace:\n  ' + [...new Set(bad)].join('\n  '));
  // Radii: only the site's tokens (cards 16, inputs and buttons 12 to 14, pills 99, circles 50%), plus 0 and the 2px plan lines.
  const radii = [...clean.matchAll(/border-radius:([^;}]+)/g)].flatMap((m) => m[1].trim().split(/\s+/)).filter((r) => !['0', '2px', '12px', '13px', '14px', '16px', '99px', '50%', 'inherit'].includes(r));
  if (radii.length) throw new Error('homevar.css: radius outside the tokens: ' + [...new Set(radii)].join(', '));
}
const BLOCKS = Object.fromEntries(CSS_SRC.split(/\/\*@(\w+)\*\//).slice(1).reduce((a, x, i, arr) => (i % 2 ? a : [...a, [x, arr[i + 1]]]), []));
const css = (...names) => `<style>${['base', ...names].map((n) => { if (!(n in BLOCKS)) throw new Error('homevar.css: no block ' + n); return BLOCKS[n]; }).join('').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '\n').trim()}</style>`;
const JS_OUT = minifyJS(readFileSync(join(here, 'homevar.js'), 'utf8'));
const hash = (t) => createHash('sha256').update(t).digest('hex').slice(0, 10);

// ---------- Small helpers ----------
const S = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
const IC = {
  search: `<svg ${S}><circle cx="10.5" cy="10.5" r="6.5"/><path d="M20 20l-4.6-4.6"/></svg>`,
  close: `<svg ${S} stroke-width="2.6"><path d="M6 6l12 12M18 6L6 18"/></svg>`,
  phone: `<svg ${S}><path d="M5 4h3.5l1.6 4.2-2.2 1.5a11 11 0 006.4 6.4l1.5-2.2L20 15.5V19a1.5 1.5 0 01-1.6 1.5C10.6 20 4 13.4 3.5 5.6A1.5 1.5 0 015 4z"/></svg>`,
  text: `<svg ${S}><path d="M4 5h16v11H9l-5 4z"/></svg>`,
  pin: `<svg ${S}><path d="M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.4"/></svg>`,
};
const XS = (w, l, h) => `${w}×${l}${h ? `×${h}` : ''}`;
const dateOf = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const LAY_DATE = dateOf(LAYOUT_PRICE.effective);
const PRICE_LINE = PRICE_INFO.line;
const qAttr = (o) => esc(JSON.stringify(o));
const BY_AREA = [...SIZES].filter((s) => PRICES[s.slug]).sort((a, b) => a.w * a.l - b.w * b.l);
const PRICED_LAYOUTS = LAYOUTS.filter((l) => l.prices.length);
const OPEN_PHOTO = SIZES.find((s) => s.slug === '30x35');
const OPEN_P = priceOf(OPEN_PHOTO.slug);
const ILL = (cls = '') => `<span class="hv-ill${cls ? ` ${cls}` : ''}">Illustration</span>`;
const BTN = 'Get my exact price';
const DELIVERY = `Typical delivery is ${SITE.deliveryWeeks} weeks.`;
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const dollars = (p) => +String(p).replace(/[^\d.]/g, '');

// Facts quoted from elsewhere on the site. Each lookup fails the build if its source moved, so nothing here goes stale quietly.
const need = (v, what) => { if (!v) throw new Error(`homevar: source text not found: ${what}`); return v; };
const typeFaq = (slug, q) => need((TYPES.find((t) => t.slug === slug)?.faq || []).find(([x]) => x.startsWith(q)), `${slug} FAQ "${q}"`)[1];
const coreFaq = (q) => need(FAQ_CORE.find(([x]) => x.startsWith(q)), `FAQ_CORE "${q}"`)[1];
const post = (slug) => need(POSTS.find((p) => p.slug === slug), `post ${slug}`);
const PREP = need((post('slab-footing-or-gravel').body.match(/The ground has to be level, compacted and accessible\. [^.<]*\./) || [])[0], 'site prep line');
const PERMIT = post('steel-building-permits').short;
const SLAB_LEAD = 'Formed, poured, troweled and cut by our own crew before the steel arrives, to the same plans the building is made from.';
need(readFileSync(join(here, 'local.mjs'), 'utf8').includes(SLAB_LEAD), 'Concrete section lead');
const FIN = need((readFileSync(join(here, 'pages.mjs'), 'utf8') + readFileSync(join(here, 'lib.mjs'), 'utf8')).includes('subject to approved credit; payment varies') && 'Pay monthly for your steel building with Hearth. Check your options in about 60 seconds, with no impact to your credit score. Financing is subject to approved credit; payment varies.', 'financing lines');

// ---------- The search field (combobox). The index is fetched the first time it is used. ----------
const SUGGEST = ['30x40', '40 by 60', '30x50x14', 'Carports', 'Warranty', 'Huntsville'];
const finder = ({ id, variant, label = 'Search sizes, prices, towns and guides', placeholder = 'Type a size, like 30x40', short = 'Like 30x40', go = '', chips = false }) =>
  `<div class="hv-find hv-find--${variant}" data-hv-finder="${id}">
<label class="hv-find__lab${variant === 'hero' ? ' sr' : ''}" for="${id}-q">${label}</label>
<div class="hv-find__box">${IC.search}<input id="${id}-q" class="hv-find__in" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}-lb" aria-describedby="${id}-hint" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="${placeholder}"${short && short !== placeholder ? ` data-hv-short="${esc(short)}"` : ''}><button type="button" class="hv-find__clr" data-hv-clear aria-label="Clear the search" hidden>${IC.close}</button>${go ? `<button type="button" class="btn hv-find__go" data-hv-go aria-label="${esc(go)}"><span class="hv-find__gt">${go}</span> ${ARROW}</button>` : ''}</div>
<p class="sr" id="${id}-hint">Results show as you type. Use the up and down arrow keys to move through them and Enter to open one.</p>
<div class="hv-pop" data-hv-pop hidden><div class="hv-pop__msg" data-hv-msg></div><div class="hv-pop__lb" role="listbox" id="${id}-lb" aria-label="Search results"></div><p class="hv-pop__foot" data-hv-foot hidden></p></div>
<p class="sr" aria-live="polite" data-hv-live></p>
${chips ? `<p class="hv-find__try"><span>Try</span>${SUGGEST.slice(0, 4).map((s) => `<button type="button" class="hv-chip" data-hv-fill="${esc(s)}">${esc(s)}</button>`).join('')}</p>` : ''}</div>`;

// ---------- Search index: one small JSON file, built from the same data the pages print. ----------
const doorLine = (l) => { const m = Object.fromEntries(l.spec);
  const roll = m['Roll-up doors'] || m['Roll-up door'];
  if (roll && roll !== 'None') return roll;
  if (m['End wall']) return `${m['End wall']} on the end, ${m['Side wall'].split(',')[0]} on the side`;
  if (m['Walk-in doors'] || m['Walk-in door']) return `${m['Walk-in doors'] || m['Walk-in door']} walk-in, no roll-up doors`;
  if (m['Leg height']) return `${m['Leg height']} legs, ${m['Covered area']} covered`;
  if (m['Center door']) return `${m['Center door']} center door, ${m['Side doors']} side doors`;
  return ''; };
const sizeName = (l) => (l.name.match(/^\d+×\d+×\d+(?: or \d+×\d+×\d+)?/) || [XS(l.w, l.l, l.h)])[0];
const GROUP = Object.fromEntries(LAYOUT_GROUPS.map((g) => [g.id, g.nav]));
const layHref = (l, carport) => (carport ? `/steel-carports/#${l.id}` : `/metal-garage-layouts/#${l.id}`);
// What kind of building a layout is, for grouping: g garages, s shops and RV bays, w walk-in door buildings, c carports, b barns.
const KIND = { 'three-door': 'g', 'lean-to': 'g', 'one-door': 'g', 'two-door': 'g', insulated: 'g', 'big-door': 's', 'walk-in': 'w' };
const QTYPE = { g: 'Garage', w: 'Garage', s: 'Workshop / Shop', c: 'Carport', b: 'Barn' };
const layQuote = (l, k) => ({ building_type: QTYPE[k], size: `${l.w}x${l.l}x${l.h}` });
// One price to show in a search row: the only one, or "From" the lowest when a layout truly has several.
const onePrice = (prices) => { if (prices.length < 2) return prices; const lo = prices.reduce((a, b) => (dollars(b[1]) < dollars(a[1]) ? b : a)); return [['From', lo[1]]]; };
const ALSO = LAYOUT_GROUPS.flatMap((g) => (g.also || []).map(([n, d, pr]) => { const [w, l, h] = n.split('×').map(Number); return { id: `${g.id}-${w}x${l}`, group: g.id, w, l, h, n, d, pr }; }));
const KEY_PAGES = [
  ['Sizes & prices', 'All 9 standard sizes with both prices', '/sizes-and-prices/', 'price prices cost list table sizes'],
  ['Layouts with prices', 'Three doors, lean-tos, camper bays, insulated', '/metal-garage-layouts/', 'layout layouts three door lean to camper rv insulated walk in'],
  ['Bundles', 'Slab, steel, doors, delivery and install', '/bundles/', 'bundle bundles package slab concrete'],
  ['Concrete slabs', 'We pour the slab, too', '/concrete-slabs/', 'slab slabs concrete foundation footing pad pour'],
  ['Financing', 'Monthly payments with Hearth', '/financing/', 'financing finance monthly payment payments hearth loan credit'],
  ['How it’s built', 'Frame, panels, slab and install', '/how-its-built/', 'built frame gauge panels steel trusses wind snow specs'],
  ['3D designer', 'Design yours free, see it before you buy', SITE.designToolUrl, 'designer 3d design colors colours'],
  ['Service areas', `The ${STATES.length} states we install in`, '/service-areas/', 'service areas states zip coverage map where install deliver permit permits town towns'],
  ['Contact', `${SITE.phone} · ${SITE.street}, ${SITE.city}`, '/contact/', 'contact call phone text address office'],
  ['About', 'Who we are and how we work', '/about/', 'about company'],
  ['Kit or installed', 'What a kit price leaves out', '/steel-garage-kits/', 'kit kits diy'],
  ['Guides', 'Plain-English steel building guides', '/blog/', 'blog guides articles'],
];
const ids = (group) => PRICED_LAYOUTS.filter((l) => l.group === group).map((l) => l.id);
// Questions people type instead of a size. [keys, heading, answer, links, rows to show]
const intents = (warranty) => [
  [['warranty', 'warrantee', 'guarantee'], 'The warranty', `${cap(warranty)}. Ask us for the full terms before you order.`, [['How it’s built', '/how-its-built/']]],
  [['2 car', 'two car', '2car', 'double garage', '2 bay', 'two bay'], 'Two-car garages', `${typeFaq('steel-garages', 'How wide is a two-car')} Each of our nine standard sizes comes with two garage doors.`, [['All sizes and prices', '/sizes-and-prices/']], { s: TYPES.find((t) => t.slug === 'steel-garages').sizes }],
  [['3 car', 'three car', '3car', 'triple', '3 bay', 'three bay', 'three door'], 'Three-car garages', typeFaq('steel-garages', 'How wide is a two-car'), [['Three-door layouts', '/metal-garage-layouts/#three-door']], { y: ids('three-door') }],
  [['rv', 'camper', 'motorhome', 'motor home', 'boat', 'rv cover', 'rv covers'], 'RVs and campers', typeFaq('rv-covers', 'How tall does an RV'), [['RV & boat covers', '/rv-covers/']], { y: [...ids('big-door'), ...ALSO.filter((a) => a.group === 'big-door').map((a) => a.id)] }],
  [['delivery', 'deliver', 'how long', 'lead time', 'install', 'installation', 'weeks'], 'Delivery and install', `${DELIVERY} ${coreFaq('Do I have to be there')}`, [['How it’s built', '/how-its-built/']]],
  [['financing', 'finance', 'monthly', 'payment', 'payments', 'loan', 'credit', 'hearth'], 'Financing', FIN, [['Financing with Hearth', '/financing/']]],
  [['concrete', 'slab', 'slabs', 'foundation', 'footing', 'pad'], 'The concrete slab', `We pour it. ${SLAB_LEAD} ${coreFaq('What is a turn-down footing')}`, [['Concrete slabs', '/concrete-slabs/'], ['Bundles', '/bundles/']], { s: BY_AREA.slice(2, 5).map((s) => s.slug) }],
  [['permit', 'permits', 'permitting', 'setback', 'setbacks', 'zoning', 'inspection'], 'Permits', `${PERMIT} ${PRICE_INFO.extras}`, [['Permit guide', `/blog/steel-building-permits/`], ['Setback rules', '/blog/garage-setback-rules-by-town/']]],
  [['level', 'slope', 'sloped', 'grading', 'site prep', 'uneven'], 'Ground that is not level', `${PREP} ${PRICE_LINE}`, [['Slab, footing or gravel?', '/blog/slab-footing-or-gravel/']]],
];
export const searchIndex = (warranty) => JSON.stringify({
  pd: PRICE_DATE, ld: LAY_DATE, line: PRICE_LINE, tel: SITE.phone, telHref: SITE.phoneHref,
  q: SUGGEST,
  // standard sizes: w, l, h, label, doors, building only, building + slab, slug
  s: BY_AREA.map((s) => { const p = priceOf(s.slug); return [s.w, s.l, s.h, s.label, s.doors, p.only, p.slab, s.slug]; }),
  // layouts, price lines, carports and the barn: w, l, h, size name, kicker, doors, [[label, price]], href, kind, words, quiz preset, id
  y: [...PRICED_LAYOUTS.map((l) => { const k = KIND[l.group]; return [l.w, l.l, l.h, sizeName(l), l.kicker, doorLine(l), onePrice(l.prices), layHref(l), k, `${l.name} ${GROUP[l.group] || ''} ${k === 'g' ? 'garage' : k === 's' ? 'shop rv camper big door' : 'walk in building'} ${l.pitch}`, layQuote(l, k), l.id]; }),
    ...ALSO.map((a) => [a.w, a.l, a.h, a.n, GROUP[a.group], a.d.replace(/^\((\d)\) black /, '($1) ').split(',')[0], [['', a.pr]], `/metal-garage-layouts/#${a.group}`, 's', `${a.d} shop rv camper big door`, layQuote(a, 's'), a.id]),
    ...CARPORTS.filter((c) => c.prices.length).map((c) => [c.w, c.l, c.h, XS(c.w, c.l, c.h), c.kicker, doorLine(c), onePrice(c.prices), layHref(c, true), 'c', `${c.name} carport carports cover open`, layQuote(c, 'c'), c.id]),
    [BARN_LAYOUT.w, BARN_LAYOUT.l, BARN_LAYOUT.h, XS(BARN_LAYOUT.w, BARN_LAYOUT.l, BARN_LAYOUT.h), BARN_LAYOUT.kicker, doorLine(BARN_LAYOUT), BARN_LAYOUT.prices, '/steel-barns/#barn-design', 'b', `${BARN_LAYOUT.name} barn barns raised center`, layQuote(BARN_LAYOUT, 'b'), BARN_LAYOUT.id]],
  i: intents(warranty),
  // pages: group, title, line, href, words. t types · k pages · c towns · s states · b guides
  g: [...TYPES.map((t) => ['t', t.name, t.blurb, `/${t.slug}/`, `${t.short} ${t.lead}`]),
    ...KEY_PAGES.map(([n, d, h, k]) => ['k', n, d, h, k]),
    ...STATES.map((s) => ['s', `Steel buildings in ${s.name}`, `${s.ab} · state guide`, `/steel-buildings/${s.slug}/`, `${s.name} ${s.ab}`]),
    ...PLACES.map((p) => ['c', `${p.name}, ${p.ab}`, p.countyShort, p.path, `${p.state.name}`]),
    ...POSTS.map((p) => ['b', p.title.replace(/^./, (c) => c.toUpperCase()), `${p.read} min read`, `/blog/${p.slug}/`, `${p.seo} ${p.desc}`])],
});
// Filled in by homeVariations (it needs the warranty line from pages.mjs), then written by build.mjs.
let ASSETS = null;
const assets = (warranty) => { if (!ASSETS) { const idx = searchIndex(warranty); ASSETS = { js: JS_OUT, idx, jv: hash(JS_OUT), iv: hash(idx) }; } return ASSETS; };
export const hvAssets = () => { if (!ASSETS) throw new Error('hvAssets: homeVariations has not run'); return { 'hv.js': ASSETS.js, 'hv-search.json': ASSETS.idx }; };
const script = () => `<script src="/assets/hv.js?v=${ASSETS.jv}" data-hv-index="/assets/hv-search.json?v=${ASSETS.iv}" defer></script>`;

// ---------- Proof chips: the same four facts on every draft ----------
let WARRANTY_YEARS = '';
const proofRow = (p, cls = '') => `<ul class="hv-proof${cls ? ` ${cls}` : ''}" aria-label="At a glance"><li><a href="${SITE.mapUrl}" rel="noopener" target="_blank" aria-label="Rated ${RATING.value} on Google from ${RATING.count} reviews">${p.GLOGO}<b class="n">${RATING.value}</b><span>${RATING.count} Google reviews</span></a></li><li><b class="n">${WARRANTY_YEARS}-year</b><span>warranty</span></li><li><b class="n">${SITE.deliveryWeeks} weeks</b><span>typical delivery</span></li><li><b class="n">${STATES.length} states</b><span>we install in</span></li></ul>`;

// ---------- Priced layout card (rail and grid) ----------
// A layout with several prices shows the lowest as "from" and links to all of them, so every card in the rail is the same height.
const layCard = (l, carport = false, eager = false) => { const v = l.views[0], sn = sizeName(l), k = carport ? 'c' : KIND[l.group], many = l.prices.length > 1;
  const rows = many ? onePrice(l.prices) : l.prices;
  return `<article class="hv-lc" data-hv-g="${carport ? 'carport' : l.group}"><a class="hv-lc__ph" href="${layHref(l, carport)}" tabindex="-1" aria-hidden="true"><img src="${v.small}" srcset="${v.small} 640w, ${v.src} 1280w" sizes="(max-width:700px) 86vw, (max-width:1100px) 46vw, 380px" width="640" height="360" alt="" ${eager ? '' : 'loading="lazy" '}decoding="async">${ILL()}</a>
<div class="hv-lc__bd"><p class="hv-lc__k">${carport ? 'Carport' : esc(GROUP[l.group] || 'Layout')}<span>${esc(l.kicker)}</span></p><h3 class="hv-lc__sz n${sn.length > 9 ? ' hv-lc__sz--2' : ''}"><a href="${layHref(l, carport)}">${sn}<span class="sr">: ${esc(l.name)}</span></a></h3><p class="hv-lc__dr">${doorLine(l)}</p>
<div class="hv-lc__price"><ul class="hv-lc__pr">${rows.map(([lb, p]) => `<li><span>${lb || (carport ? 'Carport only' : 'Building only')}</span><b class="n">${p}</b><i>+ tax</i></li>`).join('')}</ul>
<div class="hv-lc__act"><a class="btn btn--sm" href="#sg-quote" data-hv-quote="${qAttr({ ...layQuote(l, k), layout: l.id })}" data-hv-pick="${esc(carport ? `${sn} carport` : `${sn} · ${GROUP[l.group] || 'Layout'}`)}" aria-label="${BTN}: ${esc(sn)} ${carport ? 'carport' : 'layout'}">${BTN} ${ARROW}</a><a class="hv-lc__more" href="${layHref(l, carport)}">${many ? `See all ${l.prices.length} options` : carport ? 'See the carport' : 'See the layout'}</a></div></div></div></article>`; };
const layFoot = () => `<p class="note hv-lay__foot">${PRICE_LINE} Layout and carport prices are for the building only, delivered and installed, plus tax, effective ${LAY_DATE}. The concrete slab is a separate line on your written quote. The pictures are illustrations made from our 3D drawings, not photos of a customer’s job.</p>`;

// One of each kind, side by side, swipeable. The arrows only appear where they help.
const RAIL = ['three-door-30x50', 'lean-to-30x40', 'camper-bay-30x50', 'three-door-40x60', 'one-door-26x30', 'two-door-24x40', 'insulated-30x50', 'walk-in-30x30'];
const layoutsRail = ({ eyebrow = 'Layouts with prices', h = 'Real layouts. Real prices.', lead = `Same steel, laid out ${PRICED_LAYOUTS.length} ways. Each one is drawn from our own 3D design and carries its typical price for the building, delivered and installed.`, id = 'layouts' } = {}) =>
  `<section class="sec sec--dark2 hv-lay hv-lay--rail" id="${id}"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">${eyebrow}</div><h2>${h}</h2></div><div class="hv-rail__nav" data-hv-railnav><button type="button" class="hv-rail__b" data-hv-rail="-1" aria-label="Previous layouts"><svg ${S}><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" class="hv-rail__b" data-hv-rail="1" aria-label="Next layouts"><svg ${S}><path d="M9 5l7 7-7 7"/></svg></button></div></div>
<p class="lead hv-rail__lead${rv}">${lead}</p>
<div class="hv-rail" data-hv-rail-track tabindex="0" role="region" aria-label="Priced layouts, scroll sideways for more">${RAIL.map((x) => layCard(need(LAYOUTS.find((l) => l.id === x), x))).join('')}<a class="hv-rail__all" href="/metal-garage-layouts/"><b class="n">${PRICED_LAYOUTS.length}</b><span>layouts with prices</span><i>See every one ${ARROW}</i></a></div>
${layFoot()}</div></section>`;

// ---------- The 9 standard sizes, each footprint drawn to the same scale on a 10-foot grid ----------
const ladder = ({ head = true } = {}) => `<div class="hv-lad${rv}">${head ? `<div class="hv-lad__h" aria-hidden="true"><span>To scale</span><span>Size</span><span>Building only</span><span>Building + slab</span><span></span></div>` : ''}
<ol>${BY_AREA.map((s) => { const p = priceOf(s.slug);
  return `<li class="hv-lad__r" data-hv-size="${s.w}x${s.l}"><span class="hv-lad__fp" style="--w:${s.w};--l:${s.l}" role="img" aria-label="${s.w} by ${s.l} foot plan, drawn to scale"></span><a class="hv-lad__sz" href="/steel-buildings/${s.slug}/"><b class="n">${XS(s.w, s.l, s.h)}</b><span>${esc(s.label)} · <span class="n">${num(s.w * s.l)}</span> sq ft</span></a><span class="hv-lad__p hv-lad__p1"><small>Building only</small><b class="n">${p.only}</b><i>+ tax</i></span><span class="hv-lad__p hv-lad__p2"><small>Building + slab</small><b class="n">${p.slab}</b><i>+ tax</i></span><a class="hv-lad__go" href="#sg-quote" data-hv-quote="${qAttr({ building_type: 'Garage', size: `${s.w}x${s.l}x${s.h}` })}" aria-label="${BTN}: ${s.w} by ${s.l}">${BTN} ${ARROW}</a></li>`; }).join('')}</ol>
<p class="hv-lad__tax">Each grid square is 10′ × 10′.</p></div>`;
const INCLUDES = `<div class="hv-inc${rv}"><div><p class="hv-inc__h">Building only</p><ul><li>The size shown</li><li>Two garage doors</li><li>One walk-in door</li><li>Delivery and install</li></ul></div><div><p class="hv-inc__h">Building + slab</p><ul><li>All of that</li><li>The concrete slab, poured by our crew</li><li>One invoice</li></ul></div></div>`;
const priceFoot = () => `<p class="note">${PRICE_LINE} Every price is plus tax. Building only covers the size shown, its two garage doors, one walk-in door, delivery and install. Building + slab adds the concrete. ${PRICE_INFO.extras} Prices effective ${PRICE_DATE}.</p>`;
const ladderSection = ({ dark = true, inc = false, id = 'prices' } = {}) => `<section class="sec${dark ? ' sec--dark2' : ''} hv-sp hv-sp--a" id="${id}"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">All ${BY_AREA.length} standard sizes</div><h2>Every standard size,<br>drawn to scale, with its price.</h2></div><p class="lead">Smallest to largest. Every plan is drawn at the same scale, so you can compare them at a glance.</p></div>${ladder()}${inc ? INCLUDES : ''}${priceFoot()}</div></section>`;

// ---------- By the numbers: only figures already in the data. None of the tiles is a link. ----------
const numbers = ({ h = `Family owned in ${SITE.city}.<br>Building in ${STATES.length} states.`, lead = 'Each number below counts something you can check on this site or on our Google listing.', paper = false } = {}) => {
  const tile = (n, unit, what) => `<div class="hv-num__t${rv}"><b class="n">${n}${unit ? `<small>${unit}</small>` : ''}</b><span>${what}</span></div>`;
  return `<section class="sec hv-num${paper ? ' sec--paper' : ''}" id="numbers"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">By the numbers</div><h2>${h}</h2></div><p class="lead">${lead}</p></div>
<div class="hv-num__grid"><div class="hv-num__big${rv}"><div><b class="n">${STATES.length}</b><span>states where we deliver and install</span></div><ul class="hv-num__st" aria-label="The states">${STATES.map((s) => `<li>${s.name}</li>`).join('')}</ul></div>
${tile(`${RATING.value}<span class="hv-num__star" aria-hidden="true">★</span>`, '', `${RATING.source} rating, from ${RATING.count} reviews`)}
${tile(SITE.priceLockMonths, 'months', 'your price stays locked, in writing')}
${tile(SITE.deliveryWeeks.replace(' to ', '–'), 'weeks', 'typical delivery')}
${tile(WARRANTY_YEARS, 'years', 'manufacturer-backed warranty')}
${tile(BY_AREA.length, 'sizes', 'standard sizes, each with a typical price')}
${tile(PRICED_LAYOUTS.length, 'layouts', 'published with a typical price')}</div></div></section>`; };

// ---------- Process: quote, slab, steel, walk-around ----------
const STEPS4 = [
  ['Your quote', `One written number for the slab, the steel, the doors, delivery and install. Locked for ${SITE.priceLockMonths} months.`, 'You and a building expert'],
  ['The slab', '4″ concrete, 3,000 PSI, poured in one piece with an 8″ × 8″ turn-down footing.', 'Our crew'],
  ['The steel', 'Your building is made to order, then delivered and put up on your slab.', 'Our crew', DELIVERY],
  ['The walk-around', 'We walk it with you before we leave.', 'Our crew and you'],
];
const steps = () => `<ol class="hv-tl__ol">${STEPS4.map(([h, p, who, flag], i) => `<li class="hv-tl__s${rv}"><span class="hv-tl__n n" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><h3>${h}</h3><p>${p}</p>${flag ? `<p class="hv-tl__flag">${flag}</p>` : ''}<small>${who}</small></li>`).join('')}</ol>`;
const timeline = ({ dark = false } = {}) => `<section class="sec hv-tl${dark ? ' sec--dark2' : ''}" id="process"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">How it goes</div><h2>From quote to walk-around.<br>One crew.</h2></div><p class="lead">You can sit out most of it. Here is each step, and who does it.</p></div>${steps()}</div></section>`;
// One crew, one invoice: the slab (our own photos) and the four steps, as one section.
const crewSection = () => `<section class="sec hv-crew" id="concrete"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">One crew, one invoice</div><h2>From quote to walk-around.<br>One crew.</h2></div><p class="lead">We pour the slab and put up the steel. ${SLAB_LEAD}</p></div>
<div class="hv-crew__grid"><div class="hv-crew__main${rv}">${shot('crew', 'Poured by us.', 'Our crew on a slab, before the steel arrives.', { sizes: '(max-width:900px) 100vw, 46vw' })}</div>
<div class="hv-crew__side${rv}"><ul class="checks"><li><span><b>4″ slab, 8″ × 8″ turn-down footing.</b> Poured as one piece.</span></li><li><span><b>Formed to the building’s plans.</b> Door openings and anchor lines land where the frame needs them.</span></li><li><span><b>Same crew stands the steel.</b> Nobody to chase, nothing to line up.</span></li></ul><div class="hv-crew__pair">${shot('trowel', '', 'Troweled smooth', { sizes: '(max-width:900px) 50vw, 24vw' })}${shot('joints', '', 'Joints cut', { sizes: '(max-width:900px) 50vw, 24vw' })}</div></div></div>
<h3 class="hv-crew__h">The four steps, and who does each one</h3>${steps()}</div></section>`;

// ---------- Who you'll talk to. People only from TEAM (src/team.mjs); with no one listed, the office and the line. ----------
const AL_SVG = (() => { const d = MAP.states.AL.d, pts = [...d.matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)].map((m) => [+m[1], +m[2]]).filter(([x]) => x > 600);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs) - 6, y0 = Math.min(...ys) - 6, w = Math.max(...xs) - x0 + 6, h = Math.max(...ys) - y0 + 6;
  return `<svg class="hv-office__al" viewBox="${x0.toFixed(1)} ${y0.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}" role="img" aria-label="Alabama, with ${SITE.city} marked"><path d="${d}"/><circle class="hv-office__ring" cx="${MAP.hq[0]}" cy="${MAP.hq[1]}" r="9"/><circle cx="${MAP.hq[0]}" cy="${MAP.hq[1]}" r="4.5"/></svg>`; })();
const officeCard = () => `<aside class="hv-office${rv}" aria-label="Our office"><div class="hv-office__top">${AL_SVG}<div><p class="hv-office__k">Home base</p><p class="hv-office__nm">${SITE.name}</p><address>${SITE.street}<br>${SITE.city}, ${SITE.region} ${SITE.zip}</address></div></div>
<a class="btn hv-office__call" href="${SITE.phoneHref}">${IC.phone}Call ${SITE.phone}</a>
<div class="hv-office__row"><a class="btn btn--ghost btn--sm" href="${SITE.smsHref}">${IC.text}Text us</a><a class="btn btn--ghost btn--sm" href="${SITE.mapUrl}" rel="noopener" target="_blank">${IC.pin}Directions</a></div></aside>`;
const CALL_STEPS = [
  ['You talk to a person.', 'Someone who knows steel buildings and your area. Not a call center.'],
  ['Tell us the size and your ZIP.', 'Or send us your 3D design. Either works.'],
  ['You get one number, in writing.', `Slab, steel, delivery and install, priced for where it goes and locked for ${SITE.priceLockMonths} months.`],
];
const teamBand = ({ h = 'You’ll reach a person,<br>not a call center.', eyebrow = 'Who you’ll talk to', id = 'team', paper = true, team = TEAM } = {}) =>
  `<section class="sec hv-team${paper ? ' sec--paper' : ''}" id="${id}"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">${eyebrow}</div><h2>${h}</h2></div><p class="lead">Our <b>Building Experts</b> answer the phone and the quote form. Ask anything. No pressure, and no harm if the number just sits in a drawer.</p></div>
${teamCards(team)}<div class="hv-team__grid"><div class="hv-call${rv}"><p class="hv-call__h">What happens when you call</p><ol>${CALL_STEPS.map(([b, p], i) => `<li><span class="n" aria-hidden="true">${i + 1}</span><p><b>${b}</b> ${p}</p></li>`).join('')}</ol></div>
${officeCard()}</div></div></section>`;

// ---------- A section that holds the quiz, for pages whose hero does not ----------
// lean: the lead only repeats the quiz card's own line ("About 30 seconds · a builder sends your price…"), so phones skip it
const quoteSection = ({ eyebrow, h, lead, checks = QUIZ_CHECKS, id = 'quote', paper = false, lean = false }) => `<section class="sec hv-q${paper ? ' sec--paper' : ''}${lean ? ' hv-q--lean' : ''}" id="${id}"><div class="wrap hv-q__grid"><div class="hv-q__copy${rv}"><div class="eyebrow">${eyebrow}</div><h2>${h}</h2><p class="lead">${lead}</p>
<ul class="checks">${checks.map((c) => `<li><span>${c}</span></li>`).join('')}</ul><p class="hv-q__call">Rather talk? <a class="o" href="${SITE.phoneHref}">Call ${SITE.phone}</a>. You’ll reach a person.</p></div><div class="hv-q__card">${quizCard()}</div></div></section>`;
const CTA_LINE = `A few taps, your ZIP and your contact. Your price is locked in writing for ${SITE.priceLockMonths} months.`;
const QUIZ_CHECKS = ['<b>Slab, steel, delivery and install</b> on one invoice.', '<b>Priced for your ZIP,</b> sent in writing by a builder.', `<b>Locked for ${SITE.priceLockMonths} months.</b> The number doesn’t move.`];

// =============== The full-bleed photo hero (A, B and E): the live home's treatment, with the search as the main action ===============
// The tooltips on the photo stay closed until someone points at one (draft CSS); the live script that cycles them is unchanged.
const SEAL = `<span class="seal" aria-hidden="true"><svg viewBox="0 0 120 120"><defs><path id="seal-c" d="M60 60m-45 0a45 45 0 1 1 90 0a45 45 0 1 1-90 0"/></defs><text><textPath href="#seal-c" textLength="276">AMERICAN STEEL BUILDERS · CLANTON, ALABAMA ·</textPath></text></svg><b class="n">${STATES.length}<small>states</small></b></span>`;
// Phones get a 760px cut of the same hero photo (44 KB instead of 85 KB); larger high-density phones still get the 1600px file.
const HERO_M = '/covers/hero-760.webp 760w, /covers/hero-1600.webp 1600w';
const heroFull = ({ copy, cls = '' }) => `<section class="hero hv-xh${cls ? ` ${cls}` : ''}"><div class="hero__media"><picture><source media="(max-width:900px)" srcset="${HERO_M}" sizes="100vw"><img src="${PHOTOS.hero.src}" srcset="${PHOTOS.hero.small} 700w, ${PHOTOS.hero.src} 1400w" sizes="(max-width:1600px) 60vw, 1000px" alt="${esc(PHOTOS.hero.alt)}" width="1400" height="1400" fetchpriority="high"></picture>${ILL('hv-ill--hero')}<a class="hero__tag" href="/steel-buildings/${OPEN_PHOTO.slug}/"><b class="n">Shown: ${OPEN_PHOTO.w}′ × ${OPEN_PHOTO.l}′ × ${OPEN_PHOTO.h}′</b><span>Building only <span class="n">${OPEN_P.only}</span> + tax · With our slab <span class="n">${OPEN_P.slab}</span> + tax</span><i>See this size ${ARROW}</i></a>${heroSpots()}${SEAL}</div>
<div class="wrap hero__grid"><div class="hero__copy">${copy}</div></div></section>`;

// The hero picture is the first thing painted: ask for it from the head, at the size the page will use.
const PRELOAD_FULL = `<link rel="preload" as="image" media="(max-width:900px)" imagesrcset="${HERO_M}" imagesizes="100vw" fetchpriority="high"><link rel="preload" as="image" media="(min-width:901px)" imagesrcset="${PHOTOS.hero.small} 700w, ${PHOTOS.hero.src} 1400w" imagesizes="(max-width:1600px) 60vw, 1000px" fetchpriority="high">`;
const PRELOAD_C = `<link rel="preload" as="image" imagesrcset="/covers/hero-760.webp 760w, ${PHOTOS.hero.wide} 800w, /covers/hero-1600.webp 1600w" imagesizes="(max-width:900px) 100vw, 52vw" fetchpriority="high">`;
const inHead = (tags) => (html) => { if (!html.includes('</head>')) throw new Error('preload: no </head>'); return html.replace('</head>', `${tags}\n</head>`); };
// The coverage map's 269 city dots stay for the mouse, but leave the tab order and the screen reader: on these drafts the state
// panel beside the map is the route to the town pages (one tab stop per state, 44px chips). The shared map code is unchanged.
const quietMap = (html) => { const n = (html.match(/<a href="[^"]*" class="map__city"/g) || []).length;
  if (html.includes('class="cov__grid') && n < 50) throw new Error('quietMap: city links not found');
  return html.replace(/(<a href="[^"]*" class="map__city")/g, '$1 tabindex="-1" aria-hidden="true"'); };
const finish = (...fns) => (html) => fns.reduce((h, f) => f(h), html);

// =============== A: Find your size ===============
const heroA = (p) => heroFull({ cls: 'hv-xh--a', copy: `<p class="hv-kick"><span>Real prices, on the page</span></p>
<h1>What will your building <span class="o">really cost?</span></h1>
<p class="lead">Type a width and length, like 30x40. You will see the typical price for the building, and with the slab, before you talk to anyone.</p>
${finder({ id: 'hva', variant: 'hero', go: 'See my price', chips: true, placeholder: 'Like 30x40' })}
${proofRow(p)}` });

// =============== B: Real prices first (the home hero, with the search and the quiz) ===============
const heroB = (p) => heroFull({ cls: 'hv-xh--b', copy: `<h1>Real prices, <span class="o">before you call.</span></h1>
<p class="lead">Typical prices for our ${BY_AREA.length} standard sizes and ${PRICED_LAYOUTS.length} popular layouts are on this site. Find yours, then get your exact number in writing, locked for ${SITE.priceLockMonths} months.</p>
${finder({ id: 'hvb', variant: 'hero', go: 'See my price', placeholder: '30x40, 40 by 60, carport…' })}
${proofRow(p)}` });

// =============== C: One crew, one invoice ===============
const heroC = (p) => `<section class="hv-hc"><div class="wrap hv-hc__grid"><div class="hv-hc__copy">
<p class="hv-kick"><span>Family owned in ${SITE.city}, Alabama · ${STATES.length} states</span></p>
<h1>One crew pours the slab <span class="o">and puts up the steel.</span></h1>
<p class="lead">No concrete contractor to find. No second schedule to line up. Slab, steel, delivery and install come on one invoice, with your price locked in writing for ${SITE.priceLockMonths} months.</p>
<div class="hv-cta"><a class="btn btn--lg" href="#sg-quote">Get my price ${ARROW}</a><a class="btn btn--ghost btn--lg" href="${SITE.phoneHref}">Call ${SITE.phone}</a></div>
${finder({ id: 'hvc', variant: 'inline', label: 'Know your size? Type it to see its price.', placeholder: '30x40, Huntsville, slab…', go: 'See my price' })}
${proofRow(p)}</div>
<div class="hv-hc__media"><figure class="hv-hc__steel"><img src="/covers/hero-1600.webp" srcset="/covers/hero-760.webp 760w, ${PHOTOS.hero.wide} 800w, /covers/hero-1600.webp 1600w" sizes="(max-width:900px) 100vw, 52vw" width="1600" height="1000" alt="${esc(PHOTOS.hero.alt)}" fetchpriority="high">${ILL('hv-ill--br')}<figcaption><span class="n">02</span>The steel<small>Illustration of a <span class="hv-nw">${OPEN_PHOTO.w}×${OPEN_PHOTO.l}×${OPEN_PHOTO.h}</span></small></figcaption></figure>
<figure class="hv-hc__slab"><img src="/pads/crew-800.webp" srcset="/pads/crew-800.webp 800w, /pads/crew-1600.webp 1600w" sizes="(max-width:900px) 40vw, 230px" width="800" height="853" fetchpriority="low" decoding="async" alt="Southern Garage crew working a formed concrete pad cut into red clay under a blue sky"><figcaption><span class="n">01</span>The slab<small>Job photo, our crew</small></figcaption></figure></div></div></section>`;

// =============== D: Guided path. Pick a type, then one of its own sizes; the quiz opens past both. ===============
const view = (id) => need(LAYOUTS.find((l) => l.id === id), id).views[0];
const TILES = {
  'steel-garages': ['/covers/s30x35-640.webp', 640, 425, 'A 30×35 garage'],
  'steel-workshops': ['/covers/s30x60x14-640.webp', 640, 425, 'A 30×60×14 workshop'],
  'steel-barns': [BARN_LAYOUT.views[0].small, 640, 360, 'A 44′ raised-center barn'],
  'steel-carports': [CARPORTS[0].views[0].small, 640, 360, 'A 24×40 carport'],
  'rv-covers': [view('camper-bay-30x50').small, 640, 360, 'A 30×50 camper bay'],
  'commercial-steel-buildings': ['/covers/c40x60x16-charcoal-640.webp', 640, 425, 'A 40×60×16 commercial building'],
};
// The RV tile shows what its picture and its sizes are: enclosed camper bays and big-door shops (the "RV & big doors" layouts),
// not an open cover. It hands off the same building type the search gives those layouts, and links to them.
const TILE_AS = { 'rv-covers': { name: 'RV & camper bays', short: 'big-door layouts', blurb: '14′ walls and 12′ doors', href: '/metal-garage-layouts/#big-door', type: QTYPE.s } };
const tileOf = (t) => ({ name: t.name, short: t.short.toLowerCase(), blurb: t.blurb, href: `/${t.slug}/`, type: t.quiz, ...(TILE_AS[t.slug] || {}) });
const opt = (t, size, title, sub, price, layout = '') => { const type = tileOf(t).type;
  return `<li><a class="hv-dop" href="#sg-quote" data-hv-quote="${qAttr({ building_type: type, size, ...(layout ? { layout } : {}) })}" data-hv-pick="${esc(`${title} · ${tileOf(t).name}`)}"><b class="n">${title}</b><span>${esc(sub)}</span><em>${price}</em><i aria-hidden="true">${ARROW}</i></a></li>`; };
const plus = (p, lb = '') => `${lb ? `${lb} ` : ''}<b class="n">${p}</b> + tax`;
const tileOptions = (t) => {
  const T = tileOf(t), type = T.type;
  let rows;
  if (t.slug === 'steel-carports') rows = CARPORTS.map((c) => opt(t, `${c.w}x${c.l}x${c.h}`, XS(c.w, c.l, c.h), c.kicker, plus(c.prices[0][1], 'Carport only'), c.id));
  else if (t.slug === 'steel-barns') rows = [opt(t, `${BARN_LAYOUT.w}x${BARN_LAYOUT.l}x${BARN_LAYOUT.h}`, XS(BARN_LAYOUT.w, BARN_LAYOUT.l, BARN_LAYOUT.h), BARN_LAYOUT.kicker, 'Priced on your written quote', BARN_LAYOUT.id)];
  else if (t.slug === 'rv-covers') rows = PRICED_LAYOUTS.filter((l) => l.group === 'big-door').map((l) => opt(t, `${l.w}x${l.l}x${l.h}`, sizeName(l), l.kicker, plus(onePrice(l.prices)[0][1], onePrice(l.prices)[0][0] || 'Building only'), l.id));
  else rows = t.sizes.filter((sl) => PRICES[sl]).map((sl) => { const s = SIZES.find((x) => x.slug === sl), p = priceOf(sl); return opt(t, `${s.w}x${s.l}x${s.h}`, XS(s.w, s.l, s.h), s.label, plus(p.only, 'Building only')); });
  return `<div class="hv-dpan" id="hvd-${t.slug}" role="region" aria-label="${esc(T.name)}: pick a size" hidden><div class="hv-dpan__top"><p><b>${esc(T.name)}.</b> Pick a size. Your price comes in writing.</p><a class="o" href="${T.href}">See ${esc(T.short)}</a></div>
<ul class="hv-dpan__l">${rows.join('')}<li><a class="hv-dop hv-dop--any" href="#sg-quote" data-hv-quote="${qAttr({ building_type: type })}" data-hv-pick="${esc(`${T.name}, size to be decided`)}"><b>Another size</b><span>Or not sure yet. We will help you pick.</span><i aria-hidden="true">${ARROW}</i></a></li></ul></div>`; };
const heroD = (p) => { const tiles = TYPES.filter((t) => TILES[t.slug]);
  return `<section class="hv-hd"><div class="wrap"><div class="hv-hd__grid"><div class="hv-hd__head"><p class="hv-kick"><span>Start here</span></p><h1>What are you building?</h1><p class="lead">Tap one, then pick a size. Add your timing and ZIP, and a builder sends your price in writing, locked for ${SITE.priceLockMonths} months.</p>${proofRow(p)}<p class="hv-hd__alt">Know the size already? <a class="o" href="#prices">See every standard size with its price</a></p></div>
<ul class="hv-tiles" id="hvd-types">${tiles.map((t, i) => { const pic = TILES[t.slug];
  const T = tileOf(t);
  return `<li><a class="hv-tile" href="${T.href}" role="button" aria-expanded="false" aria-controls="hvd-${t.slug}" data-hv-tile><span class="hv-tile__ph"><img src="${pic[0]}" width="${pic[1]}" height="${pic[2]}" alt="${esc(pic[3])}, illustration" loading="lazy" fetchpriority="low" decoding="async">${ILL()}</span><span class="hv-tile__bd"><b>${esc(T.name)}</b><small>${esc(T.blurb)}</small></span><i class="hv-tile__go" aria-hidden="true">${ARROW}</i></a></li>`; }).join('')}</ul></div>
${tiles.map(tileOptions).join('')}</div></section>`; };
// Right under D's first screen: who builds it, with two of our own slab job photos. Facts only from the site's own lines.
const proofD = () => `<section class="hv-dpr" aria-labelledby="hvd-pr-h"><div class="wrap hv-dpr__in"><div class="hv-dpr__ph${rv}">${shot('edge', '', '', { sizes: '(max-width:640px) 46vw, 230px' })}${shot('stubs', '', '', { sizes: '(max-width:640px) 46vw, 230px' })}</div>
<div class="hv-dpr__tx${rv}"><p class="hv-kick"><span>Family owned in ${SITE.city}, Alabama</span></p><h2 id="hvd-pr-h">Our own crew pours the slab, <span class="hv-nw">then puts up the steel.</span></h2>
<ul class="hv-dpr__f"><li><b>One invoice</b><span>Slab, steel, delivery and install</span></li><li><b class="n">${STATES.length} states</b><span>Where we deliver and install</span></li><li><a href="${SITE.mapUrl}" rel="noopener" target="_blank"><b class="n">${RATING.value} on Google</b><span>From ${RATING.count} reviews</span></a></li></ul></div></div></section>`;
const sizesD = () => `<section class="sec hv-sp" id="prices"><div class="wrap"><div class="hv-sp__top"><div class="${rv.trim()}"><div class="eyebrow">Sizes &amp; prices</div><h2>Know the size?<br>Type it.</h2><p class="lead">Our ${BY_AREA.length} standard sizes, ${PRICED_LAYOUTS.length} layouts and ${CARPORTS.length} carports each have a typical price. Type a size to see it, or scan the list below.</p></div>
<div class="hv-sp__find${rv}">${finder({ id: 'hvd', variant: 'inline', label: 'Find a size, price or page' })}<p class="hv-sp__try">Try <button type="button" class="hv-chip" data-hv-fill="30x40" data-hv-for="hvd">30x40</button><button type="button" class="hv-chip" data-hv-fill="30 x 50 x 14" data-hv-for="hvd">30 x 50 x 14</button><button type="button" class="hv-chip" data-hv-fill="Carport" data-hv-for="hvd">Carport</button></p></div></div>
${ladder()}${priceFoot()}<p class="hv-sp__more${rv}"><a class="btn btn--ghost" href="/metal-garage-layouts/">See ${PRICED_LAYOUTS.length} layouts with prices ${ARROW}</a></p></div></section>`;

// =============== E: the FAQ, built around what buyers worry about. Every answer is a line the site already says. ===============
const FAQ_E = (warranty) => [
  ['Will the price change after I get my quote?', `Your written price is locked for ${SITE.priceLockMonths} months. The prices on this page are typical, not a quote: your exact price depends on where the building goes, so we price it for your ZIP. ${PRICE_INFO.extras}`],
  ['Who pours the slab?', `We do. ${SLAB_LEAD} ${coreFaq('What is a turn-down footing')} The slab and the steel come on one invoice.`],
  ['Do I need a permit?', `${PERMIT} ${PRICE_INFO.extras} Our <a class="o" href="/blog/steel-building-permits/">permit guide</a> goes state by state.`],
  ['What if my ground is not level?', `${PREP} Tell us about your site when we talk. One crew and one invoice for the slab and the steel means one company answers for it.`],
  ['How long does it take?', `${DELIVERY} ${coreFaq('Do I have to be there')}`],
  ['What does the warranty cover?', `Your building comes with a ${warranty}. Ask us for the full terms before you order, and read them before you sign.`],
  ...FAQ_CORE.filter(([q]) => q.startsWith('What if I am just looking')),
];

// =============== Team page (built only when TEAM holds real people) ===============
const teamHero = () => `<section class="hv-tp"><div class="wrap hv-tp__in"><nav class="hv-tp__crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span>The people behind your building</span></nav>
<p class="hv-kick"><span>Family owned in ${SITE.city}, Alabama</span></p><h1>The people and the office <span class="o">behind your building.</span></h1>
<p class="lead">${SITE.name} is a steel building company in ${SITE.city}, Alabama. We design, deliver and install custom steel garages, shops, barns and carports in ${STATES.length} states.</p>
<div class="hv-cta"><a class="btn btn--lg" href="${SITE.phoneHref}">${IC.phone}Call ${SITE.phone}</a><a class="btn btn--ghost btn--lg" href="/#sg-quote">Get my price</a></div></div></section>`;
const howWeWork = () => `<section class="sec hv-how"><div class="wrap"><div class="hv-how__grid"><div class="${rv.trim()}"><div class="eyebrow">How we work</div><h2>No call centers.<br>No surprises.</h2><p class="lead">If we can’t put it in writing, we don’t say it.</p></div>
<ul class="hv-how__l">${[
  ['You talk to a person.', 'When you reach out, you reach someone who knows steel buildings and your area.'],
  ['One crew, one invoice.', 'We pour the slab and put up the steel, so you don’t coordinate contractors.'],
  ['The number doesn’t move.', `Your price is locked in writing for ${SITE.priceLockMonths} months.`],
  ['If it’s on this site, it’s true.', 'Size pictures are illustrations and say so. Job and slab photos are our own jobs. Reviews come from our Google listing.'],
].map(([b, p], i) => `<li class="${rv.trim()}"><span class="n" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><b>${b}</b><p>${p}</p></li>`).join('')}</ul></div></div></section>`;
const teamPage = (p, team, common) => ({ ...common, path: '/preview/meet-the-team/', quiz: false, title: 'The people behind your building (preview) | Southern Garage Co.', desc: 'Preview of the team page for Southern Garage Co. Not linked from the site.',
  body: `${css('tp', 'team', 'tl', 'num')}${teamHero()}${teamPageBody(team)}${teamBand({ team: [], eyebrow: 'Reach us', h: 'Call, text<br>or stop by.' })}${howWeWork()}${timeline({ dark: true })}${numbers()}${p.reviewsSection()}${p.ctaBand(undefined, CTA_LINE)}${script()}` });

// ================= Pages =================
export const homeVariations = (p) => {
  WARRANTY_YEARS = need((String(p.WARRANTY).match(/^(\d+)-year/) || [])[1], 'warranty years');
  assets(p.WARRANTY);
  const common = { noindex: true, ld: [], desc: 'Preview of a home page draft for Southern Garage Co. Not linked from the site.' };
  const pages = [
    { ...common, path: '/preview/home-a/', quiz: true, post: finish(inHead(PRELOAD_FULL), quietMap), title: 'Home draft A: Find your size | Southern Garage Co.',
      body: `${css('find', 'xh', 'q', 'lad', 'sp', 'num', 'lay', 'slab')}${heroA(p)}
${quoteSection({ eyebrow: 'Next step', h: 'Found your size?<br>Get it in writing.', lead: `A few taps, your ZIP and your contact. About 30 seconds. A builder sends your whole number, locked for ${SITE.priceLockMonths} months.`, paper: true, lean: true })}
${ladderSection()}${p.reviewsSection()}${numbers()}${layoutsRail({ h: 'Want more doors?<br>A lean-to? It’s priced.' })}${p.slabSection()}${p.coverageMap()}${p.financeCalc()}${p.faqSection()}${p.ctaBand(undefined, CTA_LINE)}${script()}` },
    { ...common, path: '/preview/home-b/', quiz: true, post: finish(inHead(PRELOAD_FULL), quietMap), title: 'Home draft B: Real prices first | Southern Garage Co.',
      body: `${css('find', 'xh', 'q', 'lay', 'lad', 'sp', 'num', 'slab')}${heroB(p)}
${quoteSection({ eyebrow: 'Next step', h: 'Found your size?<br>Get it in writing.', lead: `A few taps, your ZIP and your contact. About 30 seconds. A builder sends your whole number, locked for ${SITE.priceLockMonths} months.`, paper: true, lean: true })}
${ladderSection({ dark: false })}${layoutsRail({ h: 'Every popular layout,<br>with its price.' })}${p.reviewsSection()}${p.slabSection()}${numbers({ paper: true })}${p.stackSection()}${p.financeCalc()}${p.localBar()}${p.coverageMap()}${p.faqSection()}${p.ctaBand(undefined, CTA_LINE)}${script()}` },
    { ...common, path: '/preview/home-c/', quiz: true, post: finish(inHead(PRELOAD_C), quietMap), title: 'Home draft C: One crew, one invoice | Southern Garage Co.',
      body: `${css('find', 'hc', 'lad', 'sp', 'num', 'team', 'tl', 'lay', 'q')}${heroC(p)}${ladderSection({ id: 'prices' })}${numbers()}${p.reviewsSection()}${p.localBar()}${p.coverageMap({ eyebrow: 'Where we build', h: `${SITE.city} is home.<br>We install in ${STATES.length} states.`, lead: 'Pick your state for local wind, soil and permit notes, or type your ZIP and we’ll tell you straight, yes or no.' })}${teamBand()}${timeline({ dark: true })}${layoutsRail()}
${quoteSection({ eyebrow: 'Your number', h: 'Get your whole number<br>in writing.', lead: 'Tell us what you are building and where. About 30 seconds. A builder sends your price.', paper: true })}${p.faqSection()}${p.ctaBand(undefined, CTA_LINE)}${script()}` },
    { ...common, path: '/preview/home-d/', quiz: true, post: quietMap, title: 'Home draft D: Guided path | Southern Garage Co.',
      body: `${css('find', 'hd', 'q', 'lad', 'sp', 'slab')}${heroD(p)}${proofD()}
${quoteSection({ eyebrow: 'Your price', h: 'Get it in writing.', lead: 'Picked a size above? The quiz starts after it: your timing, then your ZIP, so we can price your building for where it goes. Not sure yet? Start here and we will help you decide.', paper: true })}
${sizesD()}${p.reviewsSection()}${p.stackSection()}${p.slabSection()}${p.financeCalc()}${p.coverageMap()}${p.faqSection()}${p.ctaBand(undefined, CTA_LINE)}${script()}` },
    { ...common, path: '/preview/home-e/', quiz: true, post: finish(inHead(PRELOAD_FULL), quietMap), title: 'Home draft E: See your price | Southern Garage Co.',
      body: `${css('find', 'xh', 'q', 'lad', 'sp', 'num', 'lay', 'crew', 'tl', 'team')}${heroFull({ cls: 'hv-xh--e', copy: `<h1>See your price. <span class="o">Slab and all.</span></h1>
<p class="lead">Type a size like 30x40. See the price for the building, and with the slab our own crew pours. Then get your exact number in writing, locked for ${SITE.priceLockMonths} months.</p>
${finder({ id: 'hve', variant: 'hero', go: 'See my price', chips: true, placeholder: 'Like 30x40' })}
<p class="hv-xh__alt"><a class="o" href="#sg-quote">Not sure of the size? Answer a few quick questions</a></p>
${proofRow(p)}` })}
${quoteSection({ eyebrow: 'Next step', h: 'Found your size?<br>Get it in writing.', lead: `A few taps, your ZIP and your contact. About 30 seconds. A builder sends your whole number, locked for ${SITE.priceLockMonths} months.`, paper: true, lean: true })}
${p.reviewsSection()}${ladderSection({ inc: true })}${numbers({ paper: true })}${layoutsRail()}${crewSection()}${teamBand({ paper: false })}${p.coverageMap()}${p.financeCalc()}${p.faqSection(FAQ_E(p.WARRANTY), true, 'The questions people ask before they buy.')}${p.ctaBand(undefined, CTA_LINE)}${script()}` },
  ];
  // The team page waits for real people. Until then there is no page and nothing links to it.
  if (TEAM.length) pages.push(teamPage(p, TEAM, common));
  // Layout sample for review only: HV_TEAM_DEMO=1 HV_TEAM_DEMO_OUT=<a folder outside this repo>. Fake entries, never written to dist.
  if (process.env.HV_TEAM_DEMO === '1') {
    const out = resolve(process.env.HV_TEAM_DEMO_OUT || '');
    const repo = resolve(here, '..');
    if (!process.env.HV_TEAM_DEMO_OUT || out === repo || out.startsWith(repo + '/') || repo.startsWith(out + '/')) throw new Error('HV_TEAM_DEMO_OUT must be a folder outside the repository');
    const d = teamPage(p, DEMO_TEAM, common);
    mkdirSync(out, { recursive: true });
    writeFileSync(join(out, 'meet-the-team-demo.html'), page({ ...d, states: {} }));
  }
  return pages;
};
