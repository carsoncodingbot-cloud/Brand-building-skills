// Home page drafts (/preview/home-a/, /preview/home-c/, /preview/home-e/) for the owner to choose from, and the team page
// (/preview/meet-the-team/), which is only built once src/team.mjs holds real people. None is in the sitemap (noindex),
// and the live home page is untouched.
//
// Each draft's styles are the blocks of src/homevar.css it uses, written as /assets/hv-<page>.css; the rules its first screen
// needs are inlined (fastPaint), and site.css, that file and the page's scripts load right after the first paint. The script is
// /assets/hv.js, the search index /assets/hv-search.json and the map's city dots /assets/hv-map.json, all written by build.mjs
// and asked for by content hash (?v=). site.css, site.js, quiz.js and the live sections are not touched. New classes start "hv-".
//
// What is said here and where it comes from (no new claims):
//   - Prices: PRICES (sizes, via priceOf), LAYOUTS, LAYOUT_GROUPS[].also and CARPORTS (strings exactly as the owner wrote
//     them), PRICE_INFO.line and .extras, and one effective date (PRICE_DATE, the size table's). Nothing is rounded or added up. "From" is used only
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
import { SITE, PHOTOS, TYPES, SIZES, STATES, PRICES, PRICE_INFO, LAYOUTS, LAYOUT_GROUPS, CARPORTS, POSTS, BARN_LAYOUT, FAQ_CORE } from './data.mjs';
import { esc, num, ARROW, quizCard, priceOf, PRICE_DATE, page } from './lib.mjs';
import { PLACES, heroSpots, shot, padRatio } from './local.mjs';
import { RATING, REVIEWS } from './proof.mjs';
import { MAP } from './usmap.mjs';
import { TEAM, teamCards, teamPageBody, DEMO_TEAM } from './team.mjs';
import { minifyJS, minifyCSS } from '../tools/minify.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const rv = ' rv';

// ---------- Styles: one file, cut into named blocks. Each page inlines only the blocks it uses. ----------
// Guard (same idea as tools/css-guard.mjs): every class this file styles must start with "hv-" or be one of the
// shared classes below, which it only ever touches inside an hv- block.
const SHARED = new Set(['rcard', 'rwall__foot', 'rwall__more', 'rsum__line', 'cov', 'cov__grid', 'cov__side', 'cov__map', 'zip', 'map__panels', 'map__st', 'sel', 'btn', 'btn--ghost', 'btn--sm', 'btn--lg', 'n', 'x', 'o', 'sr', 'rv', 'in', 'eyebrow', 'lead', 'gchip', 'sgq', 'qcard', 'stars', 'g', 'hero', 'hero__copy', 'hero__tag', 'hero__media', 'hero__grid', 'spot', 'seal', 'obar', 'hdr__bar', 'hdr__cta', 'hdr__tel', 'js', 'on', 'is-on', 'is-act', 'is-open', 'is-shut', 'is-hit', 'checks', 'note', 'sec', 'wrap', 'sh', 'slab__grid', 'shot', 'slab__pair', 'map__city', 'fin__more', 'qhead']);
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
// A real form: without JavaScript, the button opens the sizes and prices page (the query rides along and is ignored there).
const SUGGEST = ['30x40', '40 by 60', '30x50x14', 'Carports', 'Warranty', 'Huntsville'];
const finder = ({ id, variant, label = 'Search sizes, prices, towns and guides', placeholder = 'Type a size, like 30x40', short = 'Like 30x40', go = '', chips = false }) =>
  `<form class="hv-find hv-find--${variant}" data-hv-finder="${id}" action="/sizes-and-prices/" method="get" role="search">
<label class="hv-find__lab${variant === 'hero' ? ' sr' : ''}" for="${id}-q">${label}</label>
<div class="hv-find__box">${IC.search}<input id="${id}-q" name="q" class="hv-find__in" type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}-lb" aria-describedby="${id}-hint" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="${placeholder}"${short && short !== placeholder ? ` data-hv-short="${esc(short)}"` : ''}><button type="button" class="hv-find__clr" data-hv-clear aria-label="Clear the search" hidden>${IC.close}</button>${go ? `<button type="submit" class="btn hv-find__go" data-hv-go aria-label="${esc(go)}"><span class="hv-find__gt">${go}</span> ${ARROW}</button>` : ''}</div>
<p class="sr" id="${id}-hint">Results show as you type. Use the up and down arrow keys to move through them and Enter to open one.</p>
<div class="hv-pop" data-hv-pop hidden><div class="hv-pop__msg" data-hv-msg></div><div class="hv-pop__lb" role="listbox" id="${id}-lb" aria-label="Search results"></div><p class="hv-pop__foot" data-hv-foot hidden></p></div>
<p class="sr" aria-live="polite" data-hv-live></p>
${chips ? `<p class="hv-find__try"><span>Try</span>${SUGGEST.slice(0, 4).map((s) => `<button type="button" class="hv-chip" data-hv-fill="${esc(s)}">${esc(s)}</button>`).join('')}</p>` : ''}</form>`;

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
  ['Sizes & prices', `All ${BY_AREA.length} standard sizes with both prices`, '/sizes-and-prices/', 'price prices cost list table sizes'],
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
  [['2 car', 'two car', '2car', 'double garage', '2 bay', 'two bay'], 'Two-car garages', `${typeFaq('steel-garages', 'How wide is a two-car')} Each of our ${num(BY_AREA.length)} standard sizes comes with two garage doors.`, [['All sizes and prices', '/sizes-and-prices/']], { s: TYPES.find((t) => t.slug === 'steel-garages').sizes }],
  [['3 car', 'three car', '3car', 'triple', '3 bay', 'three bay', 'three door'], 'Three-car garages', typeFaq('steel-garages', 'How wide is a two-car'), [['Three-door layouts', '/metal-garage-layouts/#three-door']], { y: ids('three-door') }],
  [['rv', 'camper', 'motorhome', 'motor home', 'boat', 'rv cover', 'rv covers'], 'RVs and campers', typeFaq('rv-covers', 'How tall does an RV'), [['RV & boat covers', '/rv-covers/']], { y: [...ids('big-door'), ...ALSO.filter((a) => a.group === 'big-door').map((a) => a.id)] }],
  [['delivery', 'deliver', 'how long', 'lead time', 'install', 'installation', 'weeks'], 'Delivery and install', `${DELIVERY} ${coreFaq('Do I have to be there')}`, [['How it’s built', '/how-its-built/']]],
  [['financing', 'finance', 'monthly', 'payment', 'payments', 'loan', 'credit', 'hearth'], 'Financing', FIN, [['Financing with Hearth', '/financing/']]],
  [['concrete', 'slab', 'slabs', 'foundation', 'footing', 'pad'], 'The concrete slab', `We pour it. ${SLAB_LEAD} ${coreFaq('What is a turn-down footing')}`, [['Concrete slabs', '/concrete-slabs/'], ['Bundles', '/bundles/']], { s: BY_AREA.slice(2, 5).map((s) => s.slug) }],
  [['permit', 'permits', 'permitting', 'setback', 'setbacks', 'zoning', 'inspection'], 'Permits', `${PERMIT} ${PRICE_INFO.extras}`, [['Permit guide', `/blog/steel-building-permits/`], ['Setback rules', '/blog/garage-setback-rules-by-town/']]],
  [['level', 'slope', 'sloped', 'grading', 'site prep', 'uneven'], 'Ground that is not level', `${PREP} ${PRICE_LINE}`, [['Slab, footing or gravel?', '/blog/slab-footing-or-gravel/']]],
];
export const searchIndex = (warranty) => JSON.stringify({
  pd: PRICE_DATE, line: PRICE_LINE, tel: SITE.phone, telHref: SITE.phoneHref,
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
export const hvAssets = () => { if (!ASSETS || !ASSETS.map) throw new Error('hvAssets: homeVariations has not run'); return { 'hv.js': ASSETS.js, 'hv-search.json': ASSETS.idx, 'hv-map.json': ASSETS.map, ...Object.fromEntries(Object.entries(HV_CSS).map(([k, v]) => [`hv-${k}.css`, v])) }; };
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
const layFoot = () => `<p class="note hv-lay__foot">${PRICE_LINE} Layout and carport prices are for the building only, delivered and installed, plus tax. The concrete slab is a separate line on your written quote. The pictures are illustrations made from our 3D drawings, not photos of a customer’s job.</p>`;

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
// What each price covers, as one table, so both columns line up at every width.
const INC_ROWS = [['The size shown', 1, 1], ['Two garage doors', 1, 1], ['One walk-in door', 1, 1], ['Delivery and install', 1, 1], ['The concrete slab, poured by our crew', 0, 1]];
const TICK = `<svg ${S} stroke-width="3"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
const INCLUDES = `<div class="hv-inc${rv}"><table><caption class="sr">What each price covers</caption><thead><tr><th scope="col"><span class="sr">Item</span></th><th scope="col">Building only</th><th scope="col">Building + slab</th></tr></thead><tbody>${INC_ROWS.map(([t, a, b]) => `<tr><th scope="row">${t}</th>${[a, b].map((x) => `<td>${x ? `${TICK}<span class="sr">Included</span>` : '<span aria-hidden="true">–</span><span class="sr">Not included</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="hv-inc__note">Building + slab puts the slab and the steel on one invoice.</p></div>`;
// The two small slab photos sit side by side on a phone, so their labels keep only "Job photo" there (the company name
// stays on wider screens); without this the long label wraps to three lines under one photo and two under the other.
const slabPair = (h) => { const n = (h.match(/<small>Southern Garage Co\. · Job photo<\/small>/g) || []).length; if (n < 2) throw new Error('slab pair labels'); return h.replace(/<small>Southern Garage Co\. · Job photo<\/small>/g, '<small><em class="hv-by">Southern Garage Co. ·&nbsp;</em>Job photo</small>'); };
const priceFoot = () => `<p class="note">${PRICE_LINE} Every price is plus tax. Building only covers the size shown, its two garage doors, one walk-in door, delivery and install. Building + slab adds the concrete. ${PRICE_INFO.extras} Prices effective ${PRICE_DATE}.</p>`;
const ladderSection = ({ dark = true, inc = false, id = 'prices' } = {}) => `<section class="sec${dark ? ' sec--dark2' : ''} hv-sp hv-sp--a" id="${id}"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">All ${BY_AREA.length} standard sizes</div><h2>Every standard size,<br>drawn to scale, with its price.</h2></div><p class="lead">Smallest to largest. Every plan is drawn at the same scale, so you can compare them at a glance.</p></div>${ladder()}${inc ? INCLUDES : ''}${priceFoot()}</div></section>`;

// ---------- By the numbers: only figures already in the data. Each tile says where the number can be checked. ----------
const CHK = { site: 'Check it on this site', google: 'Check it on our Google listing', quote: 'Written on your quote' };
const numbers = ({ h = `Family owned in ${SITE.city}.<br>Building in ${STATES.length} states.`, lead = 'Under each number: where you can check it. Some you can see on this site or on our Google listing today; the rest are written on the quote we send you.', paper = false } = {}) => {
  const tile = (n, unit, what, src) => `<div class="hv-num__t${rv}"><b class="n">${n}${unit ? `<small>${unit}</small>` : ''}</b><span>${what}</span><small class="hv-num__src">${CHK[src]}</small></div>`;
  return `<section class="sec hv-num${paper ? ' sec--paper' : ''}" id="numbers"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">By the numbers</div><h2>${h}</h2></div><p class="lead">${lead}</p></div>
<div class="hv-num__grid"><div class="hv-num__big${rv}"><div><b class="n">${STATES.length}</b><span>states where we deliver and install</span></div><ul class="hv-num__st" aria-label="The states">${STATES.map((s) => `<li>${s.name}</li>`).join('')}</ul><small class="hv-num__src">${CHK.site}</small></div>
${tile(`${RATING.value}<span class="hv-num__star" aria-hidden="true">★</span>`, '', `${RATING.source} rating, from ${RATING.count} reviews`, 'google')}
${tile(BY_AREA.length, 'sizes', 'standard sizes, each with a typical price', 'site')}
${tile(PRICED_LAYOUTS.length, 'layouts', 'published with a typical price', 'site')}
${tile(SITE.priceLockMonths, 'months', 'your price stays locked', 'quote')}
${tile(SITE.deliveryWeeks.replace(' to ', '–'), 'weeks', 'typical delivery', 'quote')}
${tile(WARRANTY_YEARS, 'years', 'manufacturer-backed warranty', 'quote')}</div></div></section>`; };

// ---------- Process: quote, slab, steel, walk-around ----------
const STEPS4 = [
  ['Your quote', `One written number for the slab, the steel, the doors, delivery and install. Locked for ${SITE.priceLockMonths} months.`, 'You and a building expert'],
  ['The slab', '4″ concrete, 3,000 PSI, poured in one piece with an 8″ × 8″ turn-down footing.', 'Our crew'],
  ['The steel', 'Your building is made to order, then delivered and put up on your slab.', 'Our crew', DELIVERY],
  ['The walk-around', 'We walk it with you before we leave.', 'Our crew and you'],
];
const steps = () => `<ol class="hv-tl__ol">${STEPS4.map(([h, p, who, flag], i) => `<li class="hv-tl__s${rv}"><span class="hv-tl__n n" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><h3>${h}</h3><p>${p}</p>${flag ? `<p class="hv-tl__flag">${flag}</p>` : ''}<small>${who}</small></li>`).join('')}</ol>`;
const timeline = ({ dark = false } = {}) => `<section class="sec hv-tl${dark ? ' sec--dark2' : ''}" id="process"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">How it goes</div><h2>From quote to walk-around.<br>One crew.</h2></div><p class="lead">You can sit out most of it. Here is each step, and who does it.</p></div>${steps()}</div></section>`;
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

// ---------- Reviews: every review in REVIEWS, word for word, in one even grid ----------
// The live wall (pages.mjs) prints each review twice for its scrolling columns and draws every star and Google mark in full.
// Here each card is drawn once, in rows of equal height, and the star and the Google mark are drawn once and reused (<use>).
// Avatars are one neutral style (ink circle, white initial) and the stars are the brand orange, so orange stays the only accent.
const reviewsSection = (p) => {
  if (!REVIEWS.length) throw new Error('homevar: REVIEWS is empty');
  const gInner = need((p.GLOGO.match(/^<svg[^>]*>([\s\S]*)<\/svg>$/) || [])[1], 'Google mark markup');
  const starPath = need((p.STAR.match(/<path d="([^"]+)"/) || [])[1], 'star markup');
  const star = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#hv-star"/></svg>';
  const g = '<svg class="g" viewBox="0 0 48 48" role="img" aria-label="Google"><use href="#hv-g"/></svg>';
  const n = REVIEWS.length, fill3 = (3 - (n % 3)) % 3;
  const card = (r) => `<li><figure class="rcard"><figcaption><i aria-hidden="true">${esc(r.name[0])}</i><b>${esc(r.name)}</b>${g}</figcaption><span class="stars" role="img" aria-label="${r.rating} out of 5 stars">${star.repeat(r.rating)}<span class="stars__off">${star.repeat(5 - r.rating)}</span></span><blockquote>${esc(r.text)}</blockquote></figure></li>`;
  return `<section class="sec rwall-sec hv-rv" id="reviews"><svg class="hv-defs" aria-hidden="true" focusable="false"><defs><symbol id="hv-star" viewBox="0 0 24 24"><path d="${starPath}"/></symbol><symbol id="hv-g" viewBox="0 0 48 48">${gInner}</symbol></defs></svg><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Reviews</div><h2>What owners say, in their own words.</h2></div><a class="rsum__g" href="${SITE.mapUrl}" rel="noopener" target="_blank" aria-label="See our reviews on Google">${g}<span><b>Google Reviews</b><span class="rsum__line"><b class="n">${RATING.value}</b><span class="stars">${star.repeat(5)}</span><small>${RATING.count} reviews</small></span></span></a></div>
<ul class="hv-rw" data-rwall>${REVIEWS.map(card).join('')}<li class="hv-rw__all hv-rw__all--${fill3 || 3} hv-rw__all--b${n % 2 ? 1 : 2}"><a href="${SITE.mapUrl}" rel="noopener" target="_blank"><b>${RATING.value} on Google, from ${RATING.count} reviews</b><span>Read every review on our Google listing ${ARROW}</span></a></li></ul>
<p class="note rwall__foot"><button type="button" class="btn btn--ghost rwall__more" data-rwall-more>Show all ${n} reviews</button><a href="${SITE.mapUrl}" rel="noopener" target="_blank" class="o hv-rw__g">Read all our reviews on Google <span aria-hidden="true">→</span></a></p></div></section>`; };

// ---------- A section that holds the quiz, for pages whose hero does not ----------
// lean: the lead only repeats the quiz card's own line ("About 30 seconds · a builder sends your price…"), so phones skip it
const quoteSection = ({ eyebrow, h, lead, checks = QUIZ_CHECKS, id = 'quote', paper = false, lean = false }) => `<section class="sec hv-q${paper ? ' sec--paper' : ''}${lean ? ' hv-q--lean' : ''}" id="${id}"><div class="wrap hv-q__grid"><div class="hv-q__copy${rv}"><div class="eyebrow">${eyebrow}</div><h2>${h}</h2><p class="lead">${lead}</p>
<ul class="checks">${checks.map((c) => `<li><span>${c}</span></li>`).join('')}</ul><p class="hv-q__call">Rather talk? <a class="o" href="${SITE.phoneHref}">Call ${SITE.phone}</a>. You’ll reach a person.</p></div><div class="hv-q__card">${quizCard()}</div></div></section>`;
const CTA_LINE = `A few taps, your ZIP and your contact. Your price is locked in writing for ${SITE.priceLockMonths} months.`;
const QUIZ_CHECKS = ['<b>Slab, steel, delivery and install</b> on one invoice.', '<b>Priced for your ZIP,</b> sent in writing by a builder.', `<b>Locked for ${SITE.priceLockMonths} months.</b> The number doesn’t move.`];

// =============== The full-bleed photo hero (A and E): the live home's treatment, with the search as the main action ===============
// The tooltips on the photo stay closed until someone points at one (draft CSS); the live script that cycles them is unchanged.
// The copy comes first in the page, so the search is the first stop after the menu; on phones CSS shows the picture above it.
const SEAL = `<span class="seal" aria-hidden="true"><svg viewBox="0 0 120 120"><defs><path id="seal-c" d="M60 60m-45 0a45 45 0 1 1 90 0a45 45 0 1 1-90 0"/></defs><text><textPath href="#seal-c" textLength="276">AMERICAN STEEL BUILDERS · CLANTON, ALABAMA ·</textPath></text></svg><b class="n">${STATES.length}<small>states</small></b></span>`;
// Phones get a 760px cut of the same hero picture (16:10, shown whole in a 16:10 frame); big screens get the square picture in a
// square frame, so the illustration is never cropped.
const HERO_M = '/covers/hero-760.webp 760w, /covers/hero-1600.webp 1600w';
const HERO_D_SIZES = '(max-width:1600px) 55vw, 900px';
const heroFull = ({ copy, cls = '' }) => `<section class="hero hv-xh${cls ? ` ${cls}` : ''}"><div class="wrap hero__grid"><div class="hero__copy">${copy}</div></div>
<div class="hero__media"><picture><source media="(max-width:900px)" srcset="${HERO_M}" sizes="100vw"><img src="${PHOTOS.hero.src}" srcset="${PHOTOS.hero.small} 700w, ${PHOTOS.hero.src} 1400w" sizes="${HERO_D_SIZES}" alt="${esc(PHOTOS.hero.alt)}" width="1400" height="1400" fetchpriority="high"></picture>${ILL('hv-ill--hero')}<a class="hero__tag" href="/steel-buildings/${OPEN_PHOTO.slug}/"><b class="n">Shown: ${OPEN_PHOTO.w}′ × ${OPEN_PHOTO.l}′ × ${OPEN_PHOTO.h}′</b><span>Building only <span class="n">${OPEN_P.only}</span> + tax · With our slab <span class="n">${OPEN_P.slab}</span> + tax</span><i>See this size ${ARROW}</i></a>${heroSpots()}${SEAL}</div></section>`;

// The hero picture is the first thing painted: ask for it from the head, at the size the page will use.
const PRELOAD_FULL = `<link rel="preload" as="image" media="(max-width:900px)" imagesrcset="${HERO_M}" imagesizes="100vw" fetchpriority="high"><link rel="preload" as="image" media="(min-width:901px)" imagesrcset="${PHOTOS.hero.small} 700w, ${PHOTOS.hero.src} 1400w" imagesizes="${HERO_D_SIZES}" fetchpriority="high">`;
// hero-480 and crew-400 are smaller cuts of the same pictures, for C's side-by-side pair on phones.
const C_SET = `/covers/hero-480.webp 480w, /covers/hero-760.webp 760w, ${PHOTOS.hero.wide} 800w, /covers/hero-1600.webp 1600w`, C_SIZES = '(max-width:900px) 60vw, 44vw';
const PRELOAD_C = `<link rel="preload" as="image" imagesrcset="${C_SET}" imagesizes="${C_SIZES}" fetchpriority="high">`;

// =============== A: Find your size ===============
const heroA = (p) => heroFull({ cls: 'hv-xh--a', copy: `<p class="hv-kick"><span>Real prices, on the page</span></p>
<h1>What will your building <span class="o">really cost?</span></h1>
<p class="lead">Type a width and length, like 30x40. You will see the typical price for the building, and with the slab, before you talk to anyone.</p>
${finder({ id: 'hva', variant: 'hero', go: 'See my price', chips: true, placeholder: 'Like 30x40' })}
${proofRow(p)}` });

// =============== C: One crew, one invoice ===============
// The search is the first action. The two pictures read in the order the work happens: 01 the slab (our job photo), 02 the steel
// (an illustration, labelled once). Both are shown whole, with their labels under them, never on the picture.
const heroC = (p) => `<section class="hv-hc"><div class="wrap hv-hc__grid"><div class="hv-hc__copy">
<p class="hv-kick"><span>Family owned in ${SITE.city}, Alabama · ${STATES.length} states</span></p>
<h1>One crew pours the slab <span class="o">and puts up the steel.</span></h1>
<p class="lead">Slab, steel, delivery and install on one invoice. Type your size to see its price<span class="hv-hc__more">, then get your whole number in writing, locked for ${SITE.priceLockMonths} months</span>.</p>
${finder({ id: 'hvc', variant: 'hero', go: 'See my price', chips: true, placeholder: 'Like 30x40' })}
<p class="hv-xh__alt hv-hc__alt"><a class="o" href="#sg-quote">Not sure of the size? Answer a few quick questions</a><a class="o hv-hc__tel" href="${SITE.phoneHref}">Or call ${SITE.phone}</a></p>
${proofRow(p)}</div>
<div class="hv-hc__media"><figure class="hv-hc__slab"><img src="/pads/crew-800.webp" srcset="/pads/crew-400.webp 400w, /pads/crew-800.webp 800w, /pads/crew-1600.webp 1600w" sizes="(max-width:900px) 34vw, 280px" width="800" height="853" decoding="async" alt="Southern Garage crew working a formed concrete pad cut into red clay under a blue sky"><figcaption><span class="n">01</span><span><b>The slab</b><small>Job photo</small></span></figcaption></figure>
<p class="hv-hc__note"><b>Same crew stands the steel.</b> ${SLAB_LEAD} Nobody to chase, nothing to line up.</p>
<figure class="hv-hc__steel"><img src="/covers/hero-1600.webp" srcset="${C_SET}" sizes="${C_SIZES}" width="1600" height="1000" alt="${esc(PHOTOS.hero.alt)}" fetchpriority="high"><figcaption><span class="n">02</span><span><b>The steel</b><small>Illustration, <span class="hv-nw">${OPEN_PHOTO.w}×${OPEN_PHOTO.l}×${OPEN_PHOTO.h}</span></small></span></figcaption></figure></div></div></section>`;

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

// =============== Fast first paint (A, C, E) ===============
// The first screen is drawn from CSS inlined in the head: the rules of site.css and of the page's own styles that can match the
// header, the hero and the bottom bar (picked by class and id from that markup). The full site.css and the page's styles
// (/assets/hv-<page>.css) are asked for right after the first paint (once the hero picture has loaded and painted), with a <noscript> copy for browsers without JavaScript, and
// the page's scripts follow them in their usual order. Everything below the hero is styled by the time anyone scrolls to it.
const SITE_CSS = minifyCSS(readFileSync(join(here, 'site.css'), 'utf8').replace('/*QUIZ_CSS*/', readFileSync(join(here, 'quiz.css'), 'utf8')));
// Top-level rules of minified CSS: [{ pre, body }], body null for a statement such as @import.
const cssRules = (t) => { const out = []; let i = 0, start = 0; const n = t.length;
  const skipStr = (j) => { const q = t[j]; j++; while (j < n && t[j] !== q) { if (t[j] === '\\') j++; j++; } return j + 1; };
  while (i < n) { const c = t[i];
    if (c === '"' || c === "'") { i = skipStr(i); continue; }
    if (c === '{') { let d = 1, j = i + 1; while (j < n && d) { const k = t[j]; if (k === '"' || k === "'") { j = skipStr(j); continue; } if (k === '{') d++; else if (k === '}') d--; j++; }
      out.push({ pre: t.slice(start, i).trim(), body: t.slice(i + 1, j - 1) }); i = start = j; continue; }
    if (c === ';' && t.slice(start, i).trim().startsWith('@')) { out.push({ pre: t.slice(start, i).trim(), body: null }); start = i + 1; }
    i++; }
  return out; };
const splitSel = (s) => { const r = []; let d = 0, cur = ''; for (const c of s) { if (c === '(') d++; if (c === ')') d--; if (c === ',' && !d) { r.push(cur); cur = ''; } else cur += c; } r.push(cur); return r; };
// Classes that scripts add to first-screen elements after the first paint (site.js, local.js, quiz.js, popup.js, hv.js, the head script)
const LIVE = ['js', 'xmas', 'obar__snow', 'obar__lights', 'obar__sleigh', 'obar__xmas', 'obar__offer', 'xhat', 'done', 'err', 'flip', 'hit', 'hov', 'in', 'is-act', 'is-all', 'is-bad', 'is-geo', 'is-hit', 'is-in', 'is-live', 'is-menu', 'is-on', 'is-open', 'is-set', 'is-swap', 'is-touched', 'is-vis', 'new', 'on', 'open', 'picked', 'sel', 'show', 'was', 'hv-popopen'];
const critical = (css, html) => {
  const C = new Set(LIVE), I = new Set();
  for (const m of html.matchAll(/\sclass="([^"]*)"/g)) m[1].split(/\s+/).forEach((c) => c && C.add(c));
  for (const m of html.matchAll(/\sid="([^"]*)"/g)) I.add(m[1]);
  const ok = (sel) => { const s = sel.replace(/:not\((?:[^()]|\([^()]*\))*\)/g, '').replace(/\[[^\]]*\]/g, '').replace(/"[^"]*"|'[^']*'/g, '');
    for (const m of s.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) if (!C.has(m[1])) return false;
    for (const m of s.matchAll(/#(-?[_a-zA-Z][\w-]*)/g)) if (!I.has(m[1])) return false;
    return true; };
  const walk = (t) => cssRules(t).map(({ pre, body }) => {
    if (body === null) return '';
    if (/^@(font-face|keyframes|-webkit-keyframes)/.test(pre)) return `${pre}{${body}}`;
    if (/^@(media|supports|layer|container)/.test(pre)) { const inner = walk(body); return inner ? `${pre}{${inner}}` : ''; }
    if (pre.startsWith('@')) return '';
    const keep = splitSel(pre).filter(ok);
    return keep.length ? `${keep.join(',')}{${body}}` : ''; }).join('');
  return walk(css); };
// While the full sheets load, nothing below the hero can widen the page (a phone would zoom out to fit it).
const FIRST_GUARD = 'html,body{overflow-x:clip}';
// Until both sheets are in, what lies under the hero stays invisible (it keeps its place), so nothing on screen moves when its
// styles arrive. Only with JavaScript on (html.js, set by the head script); the loader lifts it as soon as the sheets load.
const HOLD = '<style data-hv-hold>html.js main>:not(:first-child),html.js body>footer{visibility:hidden}</style>';
const SITE_LINK = '<link rel="stylesheet" href="/assets/site.css">';
const fastPaint = (slug) => (html) => {
  const hvText = HV_CSS[slug], hvUrl = `/assets/hv-${slug}.css?v=${hash(hvText)}`;
  if (html.split(SITE_LINK).length !== 2) throw new Error('fastPaint: site.css link not found once');
  const main = html.indexOf('<main'), heroEnd = html.indexOf('</section>', main) + 10, bar = html.indexOf('<div class="obar"'), cfg = html.indexOf('<script>window.SG_CONFIG');
  if (main < 0 || heroEnd < 10 || bar < 0 || cfg < bar) throw new Error('fastPaint: page markup changed');
  const first = html.slice(html.indexOf('<body'), heroEnd) + html.slice(bar, cfg);
  html = html.replace(SITE_LINK, () => `<style>${critical(SITE_CSS, first)}</style><noscript>${SITE_LINK}<link rel="stylesheet" href="${hvUrl}"></noscript><style data-hv-crit>${FIRST_GUARD}${critical(hvText, first)}</style>${HOLD}`);
  const js = [];
  html = html.replace(/<script src="([^"]+)"(?: data-hv-index="([^"]*)")? defer><\/script>\n?/g, (m, u, d) => { js.push([u, d || '']); return ''; });
  if (js.length !== 6) throw new Error('fastPaint: expected 6 scripts, found ' + js.length);
  // The quiz's two picture tiles sit just under the hero: they are fetched once the page is up (hv.js), not before the hero.
  const qn = (html.match(/<img loading="lazy" src="/g) || []).length;
  if (qn !== 2) throw new Error('fastPaint: quiz pictures not found');
  html = html.replace(/<img loading="lazy" src="([^"]+)" srcset="([^"]+)"/g, '<img loading="lazy" data-hv-src="$1" data-hv-srcset="$2"');
  const loader = `(function(d){var C=${JSON.stringify(['/assets/site.css', hvUrl])},J=${JSON.stringify(js)},done=0;function go(){if(done)return;done=1;var a=d.querySelector('style[data-hv-crit]'),n=C.length,lift=function(){var h=d.querySelector('style[data-hv-hold]');if(h)h.remove()},one=function(){if(!--n)lift()};setTimeout(lift,4000);C.forEach(function(u,i){var l=d.createElement('link');l.rel='stylesheet';l.onload=l.onerror=one;l.href=u;if(i)d.head.appendChild(l);else d.head.insertBefore(l,a)});var js=function(){J.forEach(function(x){var s=d.createElement('script');s.src=x[0];s.async=false;if(x[1])s.setAttribute('data-hv-index',x[1]);d.body.appendChild(s)})},M=d.querySelector('svg[data-hv-svg]');if(!M||!window.fetch)return js();fetch(M.getAttribute('data-hv-svg')).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){M.innerHTML=j.svg;window.HV_MAP=j}).catch(function(){}).then(js)}var w=2,later=function(){if(!--w)setTimeout(go,0)},im=d.querySelector('img[fetchpriority=high]');if(location.hash)return go();setTimeout(go,3000);if(im&&!im.complete){im.addEventListener('load',later);im.addEventListener('error',later)}else later();try{new PerformanceObserver(function(l,o){if(l.getEntriesByName('first-contentful-paint').length){o.disconnect();requestAnimationFrame(later)}}).observe({type:'paint',buffered:true})}catch(e){requestAnimationFrame(function(){requestAnimationFrame(later)})}})(document)`;
  return html.replace('</body>', () => `<script>${loader}</script>\n</body>`); };

// The coverage map: its 268 city dots are drawn by hv.js from /assets/hv-map.json when the map comes near the screen (they are
// for the mouse only; the state panel is the route to the town pages). The whole map is one tab stop: the selected state.
let MAP_DOTS = null;
const DOT_RE = /<a href="([^"]+)" class="map__city" data-in="([A-Z]{2})" aria-label="([^"]+)"><circle cx="([\d.]+)" cy="([\d.]+)" r="9" class="map__hit"\/><circle cx="\4" cy="\5" r="3\.4"\/><title>\3<\/title><\/a>/g;
const mapDots = (mapHtml) => { const rows = [...mapHtml.matchAll(DOT_RE)].map((m) => [m[1], m[2], m[3], +m[4], +m[5]]);
  if (rows.length < 50 || rows.length !== (mapHtml.match(/class="map__city"/g) || []).length) throw new Error('homevar: map city dots changed');
  return rows; };
// The map's drawing (17 state shapes and their neighbours, about 19 KB compressed) is not in the page either: the loader fetches
// /assets/hv-map.json ({ svg, dots }) right after the first paint, puts the shapes into the empty <svg>, which already holds its
// place by its viewBox, and only then adds the page's scripts, so local.js finds the map as before.
const MAP_SVG_RE = /(<svg class="map" viewBox="[^"]+" role="group" aria-label="[^"]+")>([\s\S]*?)<\/svg>/;
const mapInner = (html) => {
  const all = [...html.matchAll(DOT_RE)];
  if (all.length < 50 || all.length !== (html.match(/class="map__city"/g) || []).length) throw new Error('mapPost: city dots not found');
  let first = true;
  html = html.replace(DOT_RE, () => { if (!first) return ''; first = false; return '<g data-hv-dots></g>'; });
  const sel = (html.match(/<div class="cov__grid[^"]*" data-map(?:="([A-Z]{2})")?/) || [])[1] || 'AL';
  let n = 0;
  html = html.replace(/(<path class="map__st on" data-ab="([A-Z]{2})" d="[^"]*") tabindex="0" role="button"/g, (m, a, ab) => { n++; return `${a} tabindex="${ab === sel ? 0 : -1}" role="button"`; });
  if (n < 10) throw new Error('mapPost: state paths not found');
  if (html.split('class="map__hq"').length !== 2) throw new Error('mapPost: home-base link not found');
  html = html.replace('class="map__hq"', 'class="map__hq" tabindex="-1" aria-hidden="true"');
  const m = html.match(MAP_SVG_RE);
  if (!m || m[2].includes('<svg')) throw new Error('mapPost: map drawing not found');
  return { html, open: m[1], inner: m[2] }; };
let MAP_SVG = null;
const mapPost = (html) => {
  if (!html.includes('class="cov__grid')) return html;
  const r = mapInner(html);
  if (r.inner !== MAP_SVG) throw new Error('mapPost: this page\'s map differs from /assets/hv-map.json');
  return r.html.replace(MAP_SVG_RE, () => `${r.open} data-hv-svg="/assets/hv-map.json?v=${ASSETS.mv}"></svg>`); };
const inHead = (tags) => (html) => { if (!html.includes('</head>')) throw new Error('preload: no </head>'); return html.replace('</head>', `${tags}\n</head>`); };
// The quiz card's heading in sentence case, like every other heading on these drafts (the card itself is unchanged)
const sentence = (html) => { const a = '<h2>See What Your Building Costs</h2>'; if (html.split(a).length !== 2) throw new Error('sentence: quiz heading not found'); return html.replace(a, '<h2>See what your building costs</h2>'); };
const finish = (...fns) => (html) => fns.reduce((h, f) => f(h), html);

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
// Each draft's own styles: the blocks of homevar.css it uses, as one file (/assets/hv-<page>.css), written by build.mjs.
const PAGE_CSS = { 'home-a': ['find', 'xh', 'q', 'lad', 'sp', 'num', 'lay', 'slab', 'rv', 'map'], 'home-c': ['find', 'hc', 'q', 'lad', 'sp', 'num', 'lay', 'rv', 'map', 'team', 'tl'], 'home-e': ['find', 'xh', 'q', 'lad', 'sp', 'inc', 'num', 'lay', 'rv', 'map', 'e'] };
const cssText = (names) => minifyCSS(['base', ...names].map((n) => { if (!(n in BLOCKS)) throw new Error('homevar.css: no block ' + n); return BLOCKS[n]; }).join(''));
// The two slab thumbnails (trowel, joints) share a row: each column is as wide as its photo's width-to-height ratio, so both
// photos show whole at the same height.
const SLAB_COLS = `@media(min-width:0px){.slab__pair{grid-template-columns:minmax(0,${padRatio('trowel').toFixed(4)}fr) minmax(0,${padRatio('joints').toFixed(4)}fr)}}`;
const HV_CSS = {};
const NEXT_Q = { eyebrow: 'Next step', h: 'Found your size?<br>Get it in writing.', lead: `A few taps, your ZIP and your contact. About 30 seconds. A builder sends your whole number, locked for ${SITE.priceLockMonths} months.`, paper: true, lean: true };
const BAND_BTN = ['#sg-quote', 'See what my building costs'];
export const homeVariations = (p) => {
  WARRANTY_YEARS = need((String(p.WARRANTY).match(/^(\d+)-year/) || [])[1], 'warranty years');
  assets(p.WARRANTY);
  if (!MAP_DOTS) { const cm = p.coverageMap(); MAP_DOTS = mapDots(cm); MAP_SVG = mapInner(cm).inner; ASSETS.map = JSON.stringify({ svg: MAP_SVG, dots: MAP_DOTS }); ASSETS.mv = hash(ASSETS.map); }
  for (const [slug, names] of Object.entries(PAGE_CSS)) HV_CSS[slug] = cssText(names) + (names.includes('slab') ? SLAB_COLS : '');
  const common = { noindex: true, ld: [], desc: 'Preview of a home page draft for Southern Garage Co. Not linked from the site.' };
  const band = () => p.ctaBand(undefined, CTA_LINE, BAND_BTN);
  const pages = [
    { ...common, path: '/preview/home-a/', quiz: true, post: finish(inHead(PRELOAD_FULL), mapPost, sentence, fastPaint('home-a')), title: 'Home draft A: Find your size | Southern Garage Co.',
      body: `${heroA(p)}
${quoteSection(NEXT_Q)}
${ladderSection()}${reviewsSection(p)}${numbers()}${layoutsRail({ h: 'Want more doors?<br>A lean-to? It’s priced.' })}${slabPair(p.slabSection())}${p.coverageMap()}${p.financeCalc()}${p.faqSection()}${band()}${script()}` },
    { ...common, path: '/preview/home-c/', quiz: true, post: finish(inHead(PRELOAD_C), mapPost, sentence, fastPaint('home-c')), title: 'Home draft C: One crew, one invoice | Southern Garage Co.',
      body: `${heroC(p)}${ladderSection({ id: 'prices' })}
${quoteSection({ eyebrow: 'Your number', h: 'Tell us the size and where.<br>A builder prices it.', lead: 'About 30 seconds. A builder sends your price for the slab and the steel, in writing.', paper: true })}
${reviewsSection(p)}${numbers()}${p.localBar()}${p.coverageMap({ eyebrow: 'Where we build', h: `${SITE.city} is home.<br>We install in ${STATES.length} states.`, lead: 'Pick your state for local wind, soil and permit notes, or type your ZIP and we’ll tell you straight, yes or no.' })}${teamBand()}${timeline({ dark: true })}${layoutsRail()}${p.faqSection()}${band()}${script()}` },
    { ...common, path: '/preview/home-e/', quiz: true, post: finish(inHead(PRELOAD_FULL), mapPost, sentence, fastPaint('home-e')), title: 'Home draft E: See your price | Southern Garage Co.',
      body: `${heroFull({ cls: 'hv-xh--e', copy: `<h1>See your price. <span class="o">Slab and all.</span></h1>
<p class="lead">Type a size like 30x40. See the price for the building, and with the slab our own crew pours. Then get your exact number in writing, locked for ${SITE.priceLockMonths} months.</p>
${finder({ id: 'hve', variant: 'hero', go: 'See my price', chips: true, placeholder: 'Like 30x40' })}
<p class="hv-xh__alt"><a class="o" href="#sg-quote">Not sure of the size? Answer a few quick questions</a></p>
${proofRow(p)}` })}
${quoteSection(NEXT_Q)}
${reviewsSection(p)}${ladderSection({ inc: true })}${numbers({ paper: true })}${layoutsRail()}${p.stackSection().replace('href="/#sg-quote"', 'href="#sg-quote"')}${p.coverageMap()}${p.financeCalc()}${p.faqSection(FAQ_E(p.WARRANTY), true, 'The questions people ask before they buy.')}${band()}${script()}` },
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
