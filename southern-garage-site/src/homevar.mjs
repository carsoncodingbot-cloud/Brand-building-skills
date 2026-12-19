// Home page drafts (/preview/home-a/, /preview/home-c/, /preview/home-e/, and the two hero candidates /preview/hero-picture/ and
// /preview/hero-photo/) for the owner to choose from, and the team page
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
//   - Pictures: size covers, layout views and the hero are made from our 3D drawings. No label sits on the picture (owner's call); the small print under the section says they are illustrations.
//     Slab photos are our crew's jobs (public/pads, as the live Concrete section shows them, whole); all say "Job photo".
//     The hero of /preview/hero-photo/ is a photograph whose origin is not confirmed: no "Illustration" label, and its caption
//     only says what it shows (not "Job photo", not our work, no place).
//   - People: only from TEAM in src/team.mjs, which is empty until the owner sends a real roster.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { SITE, PHOTOS, TYPES, SIZES, STATES, PRICES, PRICE_INFO, LAYOUTS, LAYOUT_GROUPS, CARPORTS, POSTS, BARN_LAYOUT, FAQ_CORE, BUNDLE_STACK, stdViews } from './data.mjs';
import { esc, num, ARROW, quizCard, priceOf, PRICE_DATE, page, photo } from './lib.mjs';
import { PLACES, heroSpots, shot, padRatio } from './local.mjs';
import { RATING, REVIEWS } from './proof.mjs';
import { MAP } from './usmap.mjs';
import { TEAM, teamCards, teamPageBody, DEMO_TEAM } from './team.mjs';
import { newSizeHref } from './newsizes.mjs';
import { minifyJS, minifyCSS } from '../tools/minify.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const rv = ' rv';

// ---------- Styles: one file, cut into named blocks. Each page inlines only the blocks it uses. ----------
// Guard (same idea as tools/css-guard.mjs): every class this file styles must start with "hv-" or be one of the
// shared classes below, which it only ever touches inside an hv- block.
const SHARED = new Set(['rcard', 'rwall__foot', 'rwall__more', 'rsum__line', 'cov', 'cov__grid', 'cov__side', 'cov__map', 'zip', 'map__panels', 'map__st', 'sel', 'btn', 'btn--ghost', 'btn--sm', 'btn--lg', 'n', 'x', 'o', 'sr', 'rv', 'in', 'eyebrow', 'lead', 'gchip', 'sgq', 'qcard', 'stars', 'g', 'hero', 'hero__copy', 'hero__tag', 'hero__media', 'hero__grid', 'spot', 'seal', 'obar', 'hdr__bar', 'hdr__cta', 'hdr__tel', 'js', 'on', 'is-on', 'is-act', 'is-open', 'is-shut', 'is-hit', 'checks', 'note', 'sec', 'wrap', 'sh', 'slab__grid', 'shot', 'slab__pair', 'map__city', 'fin__more', 'qhead', 'band__in', 'band__btns', 'split', 'faq', 'slab__checks', 'fin__term', 'fin__ck', 'fin__zero', 'fin__lead', 'fin__intro', 'fin__hr', 'hlock', 'slab', 'cards', 'card', 'card--ask', 'card__ph', 'stack', 'stack__it', 'stack__ic', 'stack__n', 'stk', 'is-hv', 'is-ex', 'sec--dark2', 'sec--paper', 'tile', 'tiles', 'ph', 'tile__bd', 'tile--txt', 'slab__main', 'posts', 'builds', 'chip--go', 'lbar', 'lbar__in', 'lbar__go', 'rwall', 'fin', 'fin__grid', 'fin__trust', 'fin__card', 'fin__alt', 'd3__head', 'd3__tag', 'spec', 'phone__studio', 'cp__cta', 'map__tags', 'map__panel', 'map__kick', 'band', 'more__btn', 'more__btn--less', 'more__btn--go', 'ftr', 'ftr__grid', 'ftr__states', 'ftr__legal', 'ftr__tel', 'phero__cta', 'd3__stage', 'qmeter', 'qtrack', 'qbody', 'qq', 'qsub', 'qstep-label', 'card__btn', 'card__more', 'card__row', 'cprice', 'bcard__in', 'card__area', 'card__bars', 'card__bd', 'card__lock', 'card__rank', 'card__tag', 'cprice__tax']);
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
  const radii = [...clean.matchAll(/border-radius:([^;}]+)/g)].flatMap((m) => m[1].trim().split(/\s+/)).filter((r) => !['0', '2px', '12px', '13px', '14px', '16px', '20px', '24px', '99px', '50%', 'inherit'].includes(r));
  if (radii.length) throw new Error('homevar.css: radius outside the tokens: ' + [...new Set(radii)].join(', '));
}
const BLOCKS = Object.fromEntries(CSS_SRC.split(/\/\*@(\w+)\*\//).slice(1).reduce((a, x, i, arr) => (i % 2 ? a : [...a, [x, arr[i + 1]]]), []));
const css = (...names) => `<style>${['base', ...names].map((n) => { if (!(n in BLOCKS)) throw new Error('homevar.css: no block ' + n); return BLOCKS[n]; }).join('').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '\n').trim()}</style>`;
// homevar.js holds the round 10 additions between /*@r10*/ and /*@r10end*/ (with the older text after /*@r10else*/ where a line
// differs). /assets/hv.js (the earlier drafts) is built without them, so those pages and their script stay exactly as they were;
// /assets/hv10.js (the round 10 pages) is built with them.
const JS_SRC = readFileSync(join(here, 'homevar.js'), 'utf8');
const r10 = (src, on) => src.replace(/\/\*@r10\*\/([\s\S]*?)\/\*@r10end\*\//g, (m, body) => { const [a, b = ''] = body.split('/*@r10else*/'); return on ? a : b; });
const JS_OUT = minifyJS(r10(JS_SRC, false));
const JS10 = minifyJS(r10(JS_SRC, true));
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
// The price table lists the sizes by width, then length (it does not promise that each price is higher than the one above it).
const BY_WL = [...BY_AREA].sort((a, b) => a.w - b.w || a.l - b.l);
const PRICED_LAYOUTS = LAYOUTS.filter((l) => l.prices.length);
const OPEN_PHOTO = SIZES.find((s) => s.slug === '30x35');
const OPEN_P = priceOf(OPEN_PHOTO.slug);
// Owner's call (Dec 14 2026): no "Illustration" label on top of any picture. The plain small-print line under each picture section says it instead.
const ILL = () => '';
const BTN = 'Get my exact price';
const DELIVERY = `Typical delivery is ${SITE.deliveryWeeks} weeks.`;
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const dollars = (p) => +String(p).replace(/[^\d.]/g, '');

// Facts quoted from elsewhere on the site. Each lookup fails the build if its source moved, so nothing here goes stale quietly.
const need = (v, what) => { if (!v) throw new Error(`homevar: source text not found: ${what}`); return v; };
// The Google "G" exactly as the live site draws it (pages.mjs GLOGO, four colours). Where it repeats next to words that already
// say "Google" it is decorative: same artwork, hidden from screen readers, so the name "Google" is read once per component.
export const gDeco = (svg) => { const out = svg.replace(' role="img" aria-label="Google"', ' aria-hidden="true" focusable="false"');
  if (out === svg || !/fill="#4285F4"/.test(out)) throw new Error('gDeco: Google mark markup changed'); return out; };
const typeFaq = (slug, q) => need((TYPES.find((t) => t.slug === slug)?.faq || []).find(([x]) => x.startsWith(q)), `${slug} FAQ "${q}"`)[1];
const coreFaq = (q) => need(FAQ_CORE.find(([x]) => x.startsWith(q)), `FAQ_CORE "${q}"`)[1];
const post = (slug) => need(POSTS.find((p) => p.slug === slug), `post ${slug}`);
const PREP = need((post('slab-footing-or-gravel').body.match(/The ground has to be level, compacted and accessible\. [^.<]*\./) || [])[0], 'site prep line');
const PERMIT = post('steel-building-permits').short;
const SLAB_LEAD = 'Formed, poured, troweled and cut by our own crew before the steel arrives, to the same plans the building is made from.';
need(readFileSync(join(here, 'local.mjs'), 'utf8').includes(SLAB_LEAD), 'Concrete section lead');
const FIN = need((readFileSync(join(here, 'pages.mjs'), 'utf8') + readFileSync(join(here, 'lib.mjs'), 'utf8')).includes('subject to approved credit; payment varies') && 'Pay monthly for your steel building with Hearth. Check your options in about 60 seconds, with no impact to your credit score. Financing is subject to approved credit; payment varies.', 'financing lines');

// ---------- The search field (combobox). The index is fetched the first time it is used. ----------
// Round 14b: on the round-10 pages the four chips come in two pairs, so a row that must wrap breaks 2 + 2, never 3 + 1.
// A real form: without JavaScript, the button opens the sizes and prices page (the query rides along and is ignored there).
const SUGGEST = ['30x40', '40 by 60', '30x50x14', 'Carports', 'Warranty', 'Huntsville'];
const finder = ({ id, variant, label = 'Search sizes, prices, towns and guides', placeholder = 'Type a size, like 30x40', short = 'Like 30x40', go = '', chips = false, hint = 'Results show as you type. Use the up and down arrow keys to move through them and Enter to open one.' }) =>
  `<form class="hv-find hv-find--${variant}" data-hv-finder="${id}" action="/sizes-and-prices/" method="get" role="search">
<label class="hv-find__lab${variant === 'hero' ? ' sr' : ''}" for="${id}-q">${label}</label>
<div class="hv-find__box">${IC.search}<input id="${id}-q" name="q" class="hv-find__in" type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}-lb" aria-describedby="${id}-hint" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="${placeholder}"${short && short !== placeholder ? ` data-hv-short="${esc(short)}"` : ''}><button type="button" class="hv-find__clr" data-hv-clear aria-label="Clear the search" hidden>${IC.close}</button>${go ? `<button type="submit" class="btn hv-find__go" data-hv-go aria-label="${esc(go)}"><span class="hv-find__gt">${go}</span> ${ARROW}</button>` : ''}</div>
<p class="hv-find__note" data-hv-note hidden></p>
<p class="sr" id="${id}-hint">${hint}</p>
<div class="hv-pop" data-hv-pop hidden><div class="hv-pop__msg" data-hv-msg></div><div class="hv-pop__lb" role="listbox" id="${id}-lb" aria-label="Search results"></div><p class="hv-pop__foot" data-hv-foot hidden></p></div>
<p class="sr" aria-live="polite" data-hv-live></p>
${chips ? `<p class="hv-find__try"><span>Try</span>${chips === 'pairs' ? [0, 2].map((i) => `<span class="hv-find__pair">${SUGGEST.slice(i, i + 2).map(chip).join('')}</span>`).join('') : SUGGEST.slice(0, 4).map(chip).join('')}</p>` : ''}</form>`;
const chip = (s) => `<button type="button" class="hv-chip" data-hv-fill="${esc(s)}">${esc(s)}</button>`;

// ---------- Search index: one small JSON file, built from the same data the pages print. ----------
const doorLine = (l) => { const m = Object.fromEntries(l.spec);
  const roll = m['Roll-up doors'] || m['Roll-up door'];
  if (roll && roll !== 'None') return roll;
  if (m['End wall']) return `${m['End wall']} on the end, ${m['Side wall'].split(',')[0]} on the side`;
  if (m['Walk-in doors'] || m['Walk-in door']) return `${m['Walk-in doors'] || m['Walk-in door']} walk-in, no roll-up doors`;
  if (m['Leg height']) return `${m['Leg height']} legs, ${m['Covered area']} covered`;
  if (m['Center door']) return `${m['Center door']} center door, ${m['Side doors']} side doors`;
  return ''; };
// Round 24 A3: a layout's whole door and window line for its temporary card: its own spec rows that name a door or a window,
// word for word as its page prints them ("Side wall: Walk-in door"); a family's other priced size, its own words split at commas
const dwRows = (l) => l.spec.filter(([k, v]) => !/^(Building|Floor area)$/.test(k) && /door|window/i.test(`${k} ${v}`)).map(([k, v]) => `${k}: ${v}`);
const sizeName = (l) => (l.name.match(/^\d+×\d+×\d+(?: or \d+×\d+×\d+)?/) || [XS(l.w, l.l, l.h)])[0];
const GROUP = Object.fromEntries(LAYOUT_GROUPS.map((g) => [g.id, g.nav]));
const layHref = (l, carport) => (carport ? `/steel-carports/#${l.id}` : `/metal-garage-layouts/#${l.id}`);
// What kind of building a layout is, for grouping: g garages, s shops and RV bays, w walk-in door buildings, c carports, b barns.
const KIND = { 'three-door': 'g', 'lean-to': 'g', 'one-door': 'g', 'two-door': 'g', insulated: 'g', 'big-door': 's', 'walk-in': 'w' };
const QTYPE = { g: 'Garage', w: 'Garage', s: 'Workshop / Shop', c: 'Carport', b: 'Barn' };
const layQuote = (l, k) => ({ building_type: QTYPE[k], size: `${l.w}x${l.l}x${l.h}` });
// Round 16: a layout's own picture for the search answer (its first view, 640 and 1280 wide, 16:9), or 0 when it has none.
const layPic = (l) => { const v = l.views && l.views[0]; if (!v) return 0; for (const u of [v.small, v.src]) need(existsSync(join(here, '..', 'public', u)), u); const big = v.src.replace(/-1280\.webp$/, '-2560.webp'); return [v.small, v.src, v.alt, big !== v.src && existsSync(join(here, '..', 'public', big)) ? big : '']; };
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
  // Round 16: lines the answer card reuses, word for word from the live site (checked below)
  t: LIVE_LINES,
  q: SUGGEST,
  // standard sizes: w, l, h, label, doors, building only, building + slab, slug
  s: BY_AREA.map((s) => { const p = priceOf(s.slug); need(existsSync(join(here, '..', 'public', 'covers', s.photo + '-1920.webp')), s.photo + '-1920'); return [s.w, s.l, s.h, s.label, s.doors, p.only, p.slab, s.slug, s.photo, PHOTOS[s.photo].alt]; }),
  // layouts, price lines, carports and the barn: w, l, h, size name, kicker, doors, [[label, price]], href, kind, words, quiz preset, id
  y: [...PRICED_LAYOUTS.map((l) => { const k = KIND[l.group]; return [l.w, l.l, l.h, sizeName(l), l.kicker, doorLine(l), onePrice(l.prices), layHref(l), k, `${l.name} ${GROUP[l.group] || ''} ${k === 'g' ? 'garage' : k === 's' ? 'shop rv camper big door' : 'walk in building'} ${l.pitch}`, layQuote(l, k), l.id, layPic(l), GROUP[l.group] || 'Layout', dwRows(l)]; }),
    ...ALSO.map((a) => [a.w, a.l, a.h, a.n, GROUP[a.group], a.d.replace(/^\((\d)\) black /, '($1) ').split(',')[0], [['', a.pr]], `/metal-garage-layouts/#${a.group}`, 's', `${a.d} shop rv camper big door`, layQuote(a, 's'), a.id, 0, GROUP[a.group], a.d.split(/,\s+/)]),
    ...CARPORTS.filter((c) => c.prices.length).map((c) => [c.w, c.l, c.h, XS(c.w, c.l, c.h), c.kicker, doorLine(c), onePrice(c.prices), layHref(c, true), 'c', `${c.name} carport carports cover open`, layQuote(c, 'c'), c.id, layPic(c), 'Carport', dwRows(c)]),
    [BARN_LAYOUT.w, BARN_LAYOUT.l, BARN_LAYOUT.h, XS(BARN_LAYOUT.w, BARN_LAYOUT.l, BARN_LAYOUT.h), BARN_LAYOUT.kicker, doorLine(BARN_LAYOUT), BARN_LAYOUT.prices, '/steel-barns/#barn-design', 'b', `${BARN_LAYOUT.name} barn barns raised center`, layQuote(BARN_LAYOUT, 'b'), BARN_LAYOUT.id, layPic(BARN_LAYOUT), 'Barn', dwRows(BARN_LAYOUT)]],
  i: intents(warranty),
  // pages: group, title, line, href, words. t types · k pages · c towns · s states · b guides
  g: [...TYPES.map((t) => ['t', t.name, t.blurb, `/${t.slug}/`, `${t.short} ${t.lead}`]),
    ...KEY_PAGES.map(([n, d, h, k]) => ['k', n, d, h, k]),
    ...STATES.map((s) => ['s', `Steel buildings in ${s.name}`, `${s.ab} · state guide`, `/steel-buildings/${s.slug}/`, `${s.name} ${s.ab}`]),
    ...PLACES.map((p) => ['c', `${p.name}, ${p.ab}`, p.countyShort, p.path, `${p.state.name}`]),
    ...POSTS.map((p) => ['b', p.title.replace(/^./, (c) => c.toUpperCase()), `${p.read} min read`, `/blog/${p.slug}/`, `${p.seo} ${p.desc}`])],
});
// Round 16: the answer card's extra lines, each said word for word on the live site (pages.mjs): the slab line of the layout
// pages, and the live "Need a different size?" card's heading, line and button.
const LIVE_LINES = (() => { const src = readFileSync(join(here, 'pages.mjs'), 'utf8');
  const t = { slab: 'The concrete slab is a separate line on your written quote.', askH: 'Need a different size?', askP: 'Every building is built to order. Tell us the width and length and we’ll price it.', askB: 'Price my size' };
  for (const [k, v] of Object.entries(t)) need(src.includes(k === 'askB' ? `${v} \${ARROW}` : v), 'live line ' + k);
  return t; })();
// Filled in by homeVariations (it needs the warranty line from pages.mjs), then written by build.mjs.
let ASSETS = null;
const assets = (warranty) => { if (!ASSETS) { const idx = searchIndex(warranty); ASSETS = { js: JS_OUT, idx, jv: hash(JS_OUT), iv: hash(idx), j10: hash(JS10) }; } return ASSETS; };
export const hvAssets = () => { if (!ASSETS || !ASSETS.map) throw new Error('hvAssets: homeVariations has not run'); return { 'hv.js': ASSETS.js, 'hv10.js': JS10, 'hv-search.json': ASSETS.idx, 'hv-map.json': ASSETS.map, 'hv-map.svg': ASSETS.mapSvg, ...Object.fromEntries(Object.entries(HV_CSS).map(([k, v]) => [`hv-${k}.css`, v])) }; };
const script = () => `<script src="/assets/hv.js?v=${ASSETS.jv}" data-hv-index="/assets/hv-search.json?v=${ASSETS.iv}" defer></script>`;
// The drafts' own script and full stylesheet are added by draftAssets (below): see PRE for when.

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
const layoutsRail = ({ eyebrow = 'Layouts with prices', h = 'Real layouts. Real prices.', lead = `Past the ${BY_AREA.length} standard sizes: the same steel, laid out ${PRICED_LAYOUTS.length} ways, with more doors, lean-tos and camper bays. Each one is drawn from our own 3D design and carries its typical price for the building, delivered and installed.`, id = 'layouts' } = {}) =>
  `<section class="sec sec--dark2 hv-lay hv-lay--rail" id="${id}"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">${eyebrow}</div><h2>${h}</h2></div><div class="hv-rail__nav" data-hv-railnav><button type="button" class="hv-rail__b" data-hv-rail="-1" aria-label="Previous layouts"><svg ${S}><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" class="hv-rail__b" data-hv-rail="1" aria-label="Next layouts"><svg ${S}><path d="M9 5l7 7-7 7"/></svg></button></div></div>
<p class="lead hv-rail__lead${rv}">${lead}</p>
<div class="hv-rail" data-hv-rail-track tabindex="0" role="region" aria-label="Priced layouts, scroll sideways for more">${RAIL.map((x) => layCard(need(LAYOUTS.find((l) => l.id === x), x))).join('')}<a class="hv-rail__all" href="/metal-garage-layouts/"><b class="n">${PRICED_LAYOUTS.length}</b><span>layouts with prices</span><i>See every one ${ARROW}</i></a></div>
${layFoot()}</div></section>`;

// ---------- Our buildings: the live home page's product cards (pages.mjs sizeCard, unchanged), one per standard size, in a
// sideways rail. Only the picture's `sizes` changes, to the rail's card width, and a 480px copy of the same picture (whole,
// only smaller: public/covers/<key>-480.webp) joins its srcset, so a desktop's 350px card does not fetch the 640px file.
// Every price, number and line on a card comes from the live card. The small print stays with the price list (#prices-note).
const LIVE_SIZES = 'sizes="(max-width:700px) 100vw, (max-width:1100px) 50vw, 400px"';
const RAIL_SIZES = 'sizes="(max-width:767px) calc(50vw - 22px), (max-width:1100px) 50vw, 400px"';
const productCard = (p, s, phone = false) => { const h = p.sizeCard(s, true), small = `/covers/${s.photo}-480.webp`, set = `srcset="/covers/${s.photo}-640.webp 640w`;
  if (h.split(LIVE_SIZES).length !== 2 || h.split(set).length !== 2 || !h.includes(`data-quote-size=`) || !h.includes('loading="lazy"')) throw new Error(`productCard: live card markup changed (${s.slug})`);
  need(existsSync(join(here, '..', 'public', small)), small);
  // Round 18 E4/F3: the live card's own srcset; its sizes as live from 768px up, and on phones the compact card's real width
  // (two cards a screen: just over half the screen less the gutter), so the browser picks a file at least that wide times the
  // screen's pixel density. F2: the action's last word can fold away on the compact phone card; its name stays whole.
  // the older preview pages keep their round 17 picture choice, unchanged
  if (!phone) return h.replace(LIVE_SIZES, 'sizes="(max-width:640px) max(322px, 82vw), (max-width:1000px) max(322px, 41vw), 350px"').replace(set, `srcset="${small} 480w, /covers/${s.photo}-640.webp 640w`);
  const act = '>Price this building <svg';
  if (h.split(act).length !== 2) throw new Error(`productCard: live card action changed (${s.slug})`);
  // Round 19 C2: "walk-in" never breaks at its hyphen (the door line, as the live card prints it)
  const wi = /<li><span>([^<]*?)(\+ )?walk-in<\/span><\/li>/;
  if (!wi.test(h)) throw new Error(`productCard: door line changed (${s.slug})`);
  return h.replace(LIVE_SIZES, RAIL_SIZES).replace(act, ' aria-label="Price this building">Price this<span class="hv-cw"> building</span> <svg').replace(wi, '<li><span><span class="hv-wl">$1$2walk-in</span><span class="hv-wp">$1<span class="hv-wi">$2<span class="hv-nw">walk-in</span></span></span></span></li>'); };
const ASK = `<article class="card card--ask${rv}"><div><h3>Need a different size?</h3><p>Every building is built to order. Tell us the width and length and we’ll price it.</p></div><a class="btn" href="#sg-quote">Price my size ${ARROW}</a><a class="card__more" href="#prices">All sizes &amp; prices ${ARROW}</a></article>`;
// Round 9 pages: the same end card (same words, same two links), with a plan drawing (a footprint with its width and length
// marked, decorative) where the other cards have their picture, so the card is filled from top to bottom like its neighbours.
const PLAN = `<svg viewBox="0 0 320 230" preserveAspectRatio="xMidYMid meet" focusable="false">
<rect x="70" y="62" width="170" height="122" rx="2" fill="#fff" stroke="#14100C" stroke-width="3"/><path d="M92 184h44M164 184h44" stroke="#FA5F1E" stroke-width="7"/><path d="M216 184h12" stroke="#14100C" stroke-width="7"/>
<g stroke="#14100C" stroke-width="2"><path d="M70 36h170M70 28v16M240 28v16M266 62v122M258 62h16M258 184h16"/></g>
<g font-family="Montserrat,Arial,sans-serif" font-weight="900" font-size="17" fill="#14100C" text-anchor="middle"><rect x="139" y="24" width="32" height="24" rx="12" fill="#FA5F1E" stroke="#14100C" stroke-width="2"/><text x="155" y="42">W</text><rect x="250" y="111" width="32" height="24" rx="12" fill="#FA5F1E" stroke="#14100C" stroke-width="2"/><text x="266" y="129">L</text></g></svg>`;
const ASK9 = `<article class="card card--ask hv-ask${rv}"><div class="hv-ask__plan" aria-hidden="true">${PLAN}</div><div class="hv-ask__bd"><div><h3>Need a different size?</h3><p>Every building is built to order. Tell us the width and length and we’ll price it.</p></div><a class="btn" href="#sg-quote">Price my size ${ARROW}</a><a class="card__more" href="#prices">All sizes &amp; prices ${ARROW}</a></div></article>`;
const productRail = (p, { h = 'Pick a building.<br>See both prices.', lead = `Our ${BY_AREA.length} standard sizes, smallest to largest, each with its price for the building alone and with our slab.`, ask = ASK } = {}) => {
  const n = BY_AREA.length;
  return `<section class="sec sec--dark2 hv-pr" id="sizes"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Our buildings</div><h2>${h}</h2></div><div class="hv-rail__nav" data-hv-railnav><button type="button" class="hv-rail__b" data-hv-rail="-1" aria-label="Previous buildings"><svg ${S}><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" class="hv-rail__b" data-hv-rail="1" aria-label="Next buildings"><svg ${S}><path d="M9 5l7 7-7 7"/></svg></button></div></div>
<p class="lead hv-rail__lead${rv}">${lead}</p>
<div class="cards hv-prail" data-hv-rail-track data-hv-count="${n}" tabindex="0" role="region" aria-label="Our ${n} standard buildings, scroll sideways for more">${BY_AREA.map((s) => productCard(p, s)).join('')}${ask}</div>
<div class="hv-pr__foot"><div class="hv-pr__prog" aria-hidden="true"><span class="hv-pr__bar"><i data-hv-prog-bar></i></span><span class="hv-pr__pos n" data-hv-prog>1 of ${n}</span></div><a class="hv-pr__all" href="#prices">See all sizes and prices ${ARROW}</a></div>
<p class="note hv-pr__note">Typical prices, plus tax. Pictures are illustrations of each size. <a class="o" href="#prices-note">What each price covers</a></p></div></section>`; };

// ---------- The 9 standard sizes: one calm row each (size, what it is, both prices, one button), hairlines between rows ----------
const ladder = ({ head = true } = {}) => `<div class="hv-lad${rv}" data-hv-lad>${head ? `<div class="hv-lad__h" aria-hidden="true"><span>Size</span><span>Building only</span><span>Building + slab</span><span></span></div>` : ''}
<ol id="hv-lad-list">${BY_WL.map((s) => { const p = priceOf(s.slug);
  return `<li class="hv-lad__r" data-hv-size="${s.w}x${s.l}"><a class="hv-lad__sz" href="/steel-buildings/${s.slug}/"><b class="n">${XS(s.w, s.l, s.h)}</b><span>${esc(s.label)} · <span class="n">${num(s.w * s.l)}</span> sq ft</span></a><span class="hv-lad__p hv-lad__p1"><small>Building only</small><span><b class="n">${p.only}</b><i>+ tax</i></span></span><span class="hv-lad__p hv-lad__p2"><small>Building + slab</small><span><b class="n">${p.slab}</b><i>+ tax</i></span></span><a class="hv-lad__go" href="#sg-quote" data-hv-quote="${qAttr({ building_type: 'Garage', size: `${s.w}x${s.l}x${s.h}` })}" aria-label="${BTN}: ${s.w} by ${s.l}"><span class="hv-lad__gt">${BTN}</span> ${ARROW}</a></li>`; }).join('')}</ol></div>
<button type="button" class="btn btn--ghost hv-lad__more" data-hv-lad-more aria-expanded="false" aria-controls="hv-lad-list">Show all ${BY_WL.length} sizes</button>
<p class="hv-lad__cta"><a class="btn" href="#sg-quote">${BTN} ${ARROW}</a></p>`;
// What each price covers, as one table, so both columns line up at every width.
const INC_ROWS = [['The size shown', 1, 1], ['The doors on its card', 1, 1], ['Delivery and install', 1, 1], ['The concrete slab, poured by our crew', 0, 1]];
const TICK = `<svg ${S} stroke-width="3"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
const INCLUDES = `<div class="hv-inc rv"><table><caption class="sr">What each price covers</caption><thead><tr><th scope="col"><span class="sr">Item</span></th><th scope="col">Building only</th><th scope="col">Building + slab</th></tr></thead><tbody>${INC_ROWS.map(([t, a, b]) => `<tr><th scope="row">${t}</th>${[a, b].map((x) => `<td>${x ? `${TICK}<span class="sr">Included</span>` : '<span aria-hidden="true">–</span><span class="sr">Not included</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="hv-inc__note">Building + slab puts the slab and the steel on one invoice.</p></div>`;
// The two small slab photos keep only "Job photo" under them at every width (with the company name the label wrapped onto two
// lines under the narrower photo); the big photo keeps the full label. Its quiz button stays on this page.
const slabPair = (h) => { const n = (h.match(/<small>Southern Garage Co\. · Job photo<\/small>/g) || []).length; if (n < 3) throw new Error('slab pair labels');
  if (h.split('href="/#sg-quote"').length !== 2) throw new Error('slab quiz link');
  // Picture sizes as the drafts lay them out (the big photo is 530px wide above 1100px, the small ones 360px), with smaller
  // copies of the same photos, so a desktop visit does not fetch 800px files for 360px boxes.
  const PADS = [['crew', 'srcset="/pads/crew-800.webp 800w, /pads/crew-1600.webp 1600w" sizes="(max-width:900px) 100vw, 46vw"', 'srcset="/pads/crew-640.webp 640w, /pads/crew-800.webp 800w, /pads/crew-1600.webp 1600w" sizes="(max-width:900px) 100vw, (max-width:1100px) 800px, 530px"'],
    ...['trowel', 'joints'].map((k) => [k, `srcset="/pads/${k}-800.webp 800w, /pads/${k}-1600.webp 1600w" sizes="(max-width:900px) 50vw, 24vw"`, `srcset="/pads/${k}-480.webp 480w, /pads/${k}-800.webp 800w, /pads/${k}-1600.webp 1600w" sizes="(max-width:1100px) 50vw, 360px"`])];
  for (const [k, a, b] of PADS) { if (h.split(a).length !== 2) throw new Error(`slab photo ${k}`); h = h.replace(a, b); }
  return h.replace('href="/#sg-quote"', 'href="#sg-quote"').replace(/<small>Southern Garage Co\. · Job photo<\/small>/g, '<small><em class="hv-by">Southern Garage Co. ·&nbsp;</em>Job photo</small>'); };
const priceFoot = () => `<p class="note" id="prices-note">${PRICE_LINE} Every price is plus tax. Building only covers the size shown, its two garage doors, one walk-in door, delivery and install. Building + slab adds the concrete. ${PRICE_INFO.extras} Prices effective ${PRICE_DATE}.</p>`;
const ladderSection = ({ dark = true, inc = false, id = 'prices' } = {}) => `<section class="sec${dark ? ' sec--dark2' : ''} hv-sp hv-sp--a" id="${id}"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Price list</div><h2>All ${BY_AREA.length} sizes,<br>side by side.</h2></div><p class="lead">The same sizes in one table, listed by width, then length, with both typical prices.</p></div>${ladder()}${inc ? INCLUDES : ''}${priceFoot()}</div></section>`;

// ---------- By the numbers: only figures already in the data, each with one short caption saying where it comes from ----------
// Delivery: the owner's figure of Dec 12, 2026 (SITE.deliveryWeeks). Prices: PRICES, effective PRICE_DATE. Slab: the slab spec the
// site already publishes (STEPS4 below, the slab guide). Rating: RATING, as the live site states it (it carries no date).
const SMALLEST = BY_AREA[0], SMALLEST_P = priceOf(SMALLEST.slug);
need(POSTS.some((x) => x.body.includes('3,000 PSI')), 'slab spec (3,000 PSI) in the slab guide');
need(readFileSync(join(here, 'data.mjs'), 'utf8').includes(`deliveryWeeks: '${SITE.deliveryWeeks}',   // owner, Dec 12 2026`), 'the date of the delivery figure');
const numbers = ({ h = `Family owned in ${SITE.city}.<br>Building in ${STATES.length} states.`, lead = `We pour the slab and put up the steel ourselves, with one crew and one invoice, from ${SITE.city}, Alabama.`, paper = false, ids = false } = {}) => {
  const tile = (n, unit, what, src, id = '') => `<div class="hv-num__t${rv}"${ids && id ? ` id="${id}"` : ''}><b class="n">${n}${unit ? `<small>${unit}</small>` : ''}</b><span>${what}</span><small class="hv-num__src">${src}</small></div>`;
  return `<section class="sec hv-num${paper ? ' sec--paper' : ''}" id="numbers"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">By the numbers</div><h2>${h}</h2></div><p class="lead">${lead}</p></div>
<div class="hv-num__grid"><div class="hv-num__big${rv}"><div><b class="n">${STATES.length}</b><span>states where we deliver and install</span></div><ul class="hv-num__st" aria-label="The states">${STATES.map((s) => `<li>${s.name}</li>`).join('')}</ul><small class="hv-num__src">Our service areas</small></div>
${tile(`${RATING.value}<span class="hv-num__star" aria-hidden="true">★</span>`, '', `${RATING.source} rating, from ${RATING.count} reviews`, `${RATING.source} listing`)}
${tile(SITE.priceLockMonths, 'months', 'your written price stays locked', 'On your written quote')}
${tile(SMALLEST_P.only, '+ tax', `a <span class="hv-nw">${XS(SMALLEST.w, SMALLEST.l, SMALLEST.h)}</span>, our smallest standard size, installed`, `Our price list, ${PRICE_DATE}`)}
${tile('3,000', 'PSI', `concrete in the 4″ slab ${ids ? 'our crew' : 'our own crew'} pours`, 'Our standard slab')}
${tile(SITE.deliveryWeeks.replace(' to ', '–'), 'weeks', 'typical delivery', 'Typical as of Dec 12, 2026', 'num-delivery')}
${tile(WARRANTY_YEARS, 'years', 'manufacturer-backed warranty', 'Terms on your quote', 'num-warranty')}</div></div></section>`; };

// ---------- Process: quote, slab, steel, walk-around ----------
const STEPS4 = [
  ['Your quote', `One written number for the slab, the steel, the doors, delivery and install. Locked for ${SITE.priceLockMonths} months.`, 'You and a building expert'],
  ['The slab', '4″ concrete, 3,000 PSI, poured in one piece with an 8″ × 8″ turn-down footing.', 'Our crew'],
  ['The steel', 'Your building is made to order, then delivered and put up on your slab.', 'Our crew', DELIVERY],
  ['The walk-around', 'We walk it with you before we leave.', 'Our crew and you'],
];
// Every row is built the same way (number, step, what happens, who), so the four rows line up and come out the same height.
const steps = () => `<ol class="hv-tl__ol">${STEPS4.map(([h, p, who, flag], i) => `<li class="hv-tl__s${rv}"><span class="hv-tl__n n" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><h3>${h}</h3><p>${p}${flag ? ` <b>${flag}</b>` : ''}</p><small>${who}</small></li>`).join('')}</ol>`;
const timeline = ({ dark = false, fig = false } = {}) => `<section class="sec hv-tl${dark ? ' sec--dark2' : ''}${fig ? ' hv-tl--fig' : ''}" id="process"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">How it goes</div><h2>From quote to walk-around.<br>One crew.</h2></div><p class="lead">You can sit out most of it. Here is each step, and who does it.</p></div>${fig ? `<div class="hv-tl__grid">${steps()}${jobFigs()}</div>` : steps()}</div></section>`;
// ---------- Who you'll talk to. People only from TEAM (src/team.mjs); with no one listed, the office and the line. ----------
const AL_SVG = (() => { const d = MAP.states.AL.d, pts = [...d.matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)].map((m) => [+m[1], +m[2]]).filter(([x]) => x > 600);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs) - 6, y0 = Math.min(...ys) - 6, w = Math.max(...xs) - x0 + 6, h = Math.max(...ys) - y0 + 6;
  return `<svg class="hv-office__al" viewBox="${x0.toFixed(1)} ${y0.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}" role="img" aria-label="Alabama, with ${SITE.city} marked"><path d="${d}"/><circle class="hv-office__ring" cx="${MAP.hq[0]}" cy="${MAP.hq[1]}" r="9"/><circle cx="${MAP.hq[0]}" cy="${MAP.hq[1]}" r="4.5"/></svg>`; })();
const officeCard = () => `<aside class="hv-office${rv}" aria-label="Our office"><div class="hv-office__top">${AL_SVG}<div><p class="hv-office__k">Home base</p><p class="hv-office__nm">${SITE.name}</p><address>${SITE.street}<br>${SITE.city}, ${SITE.region} ${SITE.zip}</address></div></div>
<a class="btn hv-office__call" href="${SITE.phoneHref}">${IC.phone}Call ${SITE.phone}</a>
<div class="hv-office__row"><a class="btn btn--ghost btn--sm" href="${SITE.smsHref}">${IC.text}Text us</a><a class="btn btn--ghost btn--sm" href="${SITE.mapUrl}" rel="noopener" target="_blank">${IC.pin}Directions</a></div></aside>`;
const CALL_STEPS = [
  ['You talk to a person.', 'Someone who knows steel buildings and your area.'],
  ['Tell us the size and your ZIP.', 'Or send us your 3D design. Either works.'],
  ['You get one number, in writing.', `Slab, steel, delivery and install, priced for where it goes and locked for ${SITE.priceLockMonths} months.`],
];
const teamBand = ({ h = 'You’ll reach a person,<br>not a call center.', eyebrow = 'Who you’ll talk to', id = 'team', paper = true, team = TEAM } = {}) =>
  `<section class="sec hv-team${paper ? ' sec--paper' : ''}" id="${id}"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">${eyebrow}</div><h2>${h}</h2></div><p class="lead">Our <b>Building Experts</b> answer the phone and the quote form. Ask anything. No pressure, and no harm if the number just sits in a drawer.</p></div>
${teamCards(team)}<div class="hv-team__grid"><div class="hv-call${rv}"><p class="hv-call__h">What happens when you call</p><ol>${CALL_STEPS.map(([b, p], i) => `<li><span class="n" aria-hidden="true">${i + 1}</span><p><b>${b}</b> ${p}</p></li>`).join('')}</ol></div>
${officeCard()}</div></div></section>`;

// ---------- Reviews: every review in REVIEWS (as src/proof.mjs holds them), in one even grid ----------
// The live wall (pages.mjs) prints each review twice for its scrolling columns and draws every star and Google mark in full.
// Here each card is drawn once, in rows of equal height, and the star is drawn once and reused (<use>). The Google mark shows
// in its own four colours, as on the live site: once with its name in the header, and on each card (hidden from screen readers
// there, as the header already says Google). Avatars are one neutral style (ink circle, white initial) and the stars are the brand orange,
// so orange stays the only accent.
const reviewsSection = (p) => {
  if (!REVIEWS.length) throw new Error('homevar: REVIEWS is empty');
  const gInner = need((p.GLOGO.match(/^<svg[^>]*>([\s\S]*)<\/svg>$/) || [])[1], 'Google mark markup');
  const starPath = need((p.STAR.match(/<path d="([^"]+)"/) || [])[1], 'star markup');
  const star = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#hv-star"/></svg>';
  const g = '<svg class="g" viewBox="0 0 48 48" role="img" aria-label="Google"><use href="#hv-g"/></svg>';
  const gCard = '<svg class="g" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><use href="#hv-g"/></svg>';
  const n = REVIEWS.length, fill3 = (3 - (n % 3)) % 3;
  // Each card carries the mark, as the live cards do (pages.mjs rcard).
  const card = (r) => `<li><figure class="rcard"><figcaption><i aria-hidden="true">${esc(r.name[0])}</i><b>${esc(r.name)}</b>${gCard}</figcaption><span class="stars" role="img" aria-label="${r.rating} out of 5 stars">${star.repeat(r.rating)}<span class="stars__off">${star.repeat(5 - r.rating)}</span></span><blockquote>${esc(r.text)}</blockquote></figure></li>`;
  return `<section class="sec rwall-sec hv-rv" id="reviews"><svg class="hv-defs" aria-hidden="true" focusable="false"><defs><symbol id="hv-star" viewBox="0 0 24 24"><path d="${starPath}"/></symbol><symbol id="hv-g" viewBox="0 0 48 48">${gInner}</symbol></defs></svg><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Reviews</div><h2>What owners say on Google.</h2></div><a class="rsum__g" href="${SITE.mapUrl}" rel="noopener" target="_blank" aria-label="See our reviews on Google">${g}<span><b>Google Reviews</b><span class="rsum__line"><b class="n">${RATING.value}</b><span class="stars">${star.repeat(5)}</span><small>${RATING.count} reviews</small></span></span></a></div>
<ul class="hv-rw" data-rwall>${REVIEWS.map(card).join('')}<li class="hv-rw__all hv-rw__all--${fill3 || 3} hv-rw__all--b${n % 2 ? 1 : 2}"><a href="${SITE.mapUrl}" rel="noopener" target="_blank"><b>${RATING.value} on Google, from ${RATING.count} reviews</b><span>Read every review on our Google listing ${ARROW}</span></a></li></ul>
<p class="note rwall__foot"><button type="button" class="btn btn--ghost rwall__more" data-rwall-more>Show all ${n} reviews</button><a href="${SITE.mapUrl}" rel="noopener" target="_blank" class="o hv-rw__g">Read all our reviews on Google <span aria-hidden="true">→</span></a></p></div></section>`; };

// ---------- A section that holds the quiz, for pages whose hero does not ----------
// lean: the lead only repeats the quiz card's own line ("About 30 seconds · a builder sends your price…"), so phones skip it
// Big screens: under the copy, what happens once the quiz is sent (the same three steps as "What happens when you call"), so the
// copy column reaches down beside the quiz card instead of stopping half way. Without JavaScript the quiz cannot run, so a line
// above it gives the phone number as the way to a price.
const AFTER_STEPS = [['A person picks it up.', CALL_STEPS[0][1]], ['One number for the whole job.', CALL_STEPS[2][1]], ['No pressure.', 'No harm if the number just sits in a drawer.']];
const AFTER = `<div class="hv-q__next"><p class="hv-q__nh">After you send it</p><ol>${AFTER_STEPS.map(([b, p], i) => `<li><span class="n" aria-hidden="true">${i + 1}</span><p><b>${b}</b> ${p}</p></li>`).join('')}</ol></div>`;
const NOJS_Q = `<noscript><p class="hv-nojs">This quick form needs JavaScript. To get your price, call <a href="${SITE.phoneHref}">${SITE.phone}</a>.</p></noscript>`;
const quoteSection = ({ eyebrow, h, lead, checks = QUIZ_CHECKS, id = 'quote', paper = false, lean = false }) => `<section class="sec hv-q${paper ? ' sec--paper' : ''}${lean ? ' hv-q--lean' : ''}" id="${id}"><div class="wrap hv-q__grid"><div class="hv-q__copy${rv}"><div class="eyebrow">${eyebrow}</div><h2>${h}</h2><p class="lead">${lead}</p>
<ul class="checks">${checks.map((c) => `<li><span>${c}</span></li>`).join('')}</ul>${AFTER}<p class="hv-q__call">Rather talk? <a class="o" href="${SITE.phoneHref}">Call ${SITE.phone}</a>.</p></div><div class="hv-q__card">${NOJS_Q}${quizCard()}</div></div></section>`;
export const CTA_LINE = `A few taps, your ZIP and your contact. Your price is locked for ${SITE.priceLockMonths} months.`;
const QUIZ_CHECKS = ['<b>Slab, steel, delivery and install</b> on one invoice.', '<b>Priced for your ZIP</b> by a builder.', `<b>Locked for ${SITE.priceLockMonths} months.</b> The number doesn’t move.`];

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
// =============== Round 9: two candidates for the final home hero (/preview/hero-picture/, /preview/hero-photo/) ===============
// Both pages are Home A below the hero. Their hero copy is the same: A's kicker, E's headline and lead, the size search, the
// four proof chips with the Google mark, then the "not sure" link with the phone line (C's wording). The proof chips come
// straight after the search so that, on a 390 × 844 phone, the headline, the search and the Google chip are all on the first screen.
//
// HERO_PICTURE is the picture set of /preview/hero-picture/. To swap the picture, drop the new files into public/covers/ and edit
// this object only: file names with their real pixel sizes (the build reads each file and stops if a size is wrong), the alt
// text, the focal point (object-position, in % of the picture) and the four hotspots (in % of the big-screen picture, in the
// order heroSpots() lists them; their words stay as they are). Two shapes are fixed by the frames the pictures sit in:
//   - wide: square. Big screens show it whole in a square frame, and local.js places the hotspots on a square picture.
//   - phone: 16:10. Phones and tablets show it whole in a 16:10 frame (no hotspots there).
// "shown" is the standard size the pictured building is, for the "Shown: ..." card on the picture.
const HERO_PICTURE = {
  wide: [['/covers/hero-sq-700.webp', 700, 700], ['/covers/hero-sq-1400.webp', 1400, 1400]],
  phone: [['/covers/hero-760.webp', 760, 475], ['/covers/hero-1600.webp', 1600, 1000]],
  alt: 'Pewter gray steel garage with a black roof and two white roll-up doors on a concrete slab, in a green pasture with a wooded ridge behind',
  focal: [50, 66],
  spots: [[62, 42], [44.5, 57], [62, 60], [73, 65.8]],
  shown: '30x35',
};
// The real photograph of /preview/hero-photo/: shown whole at its own shape, never wider than its pixels allow (public/covers,
// resized down from the 1400px original, nothing else changed). Its origin is not confirmed, so the caption only says what it shows.
const HERO_PHOTO = {
  files: [['/covers/hero-photo-480.webp', 480, 251], ['/covers/hero-photo-700.webp', 700, 366], ['/covers/hero-photo-960.webp', 960, 502], ['/covers/hero-photo-1400.webp', 1400, 732]],
  alt: 'Charcoal steel garage with black trim and two white roll-up doors on a concrete slab beside a grass field.',
  caption: 'Steel garage on a concrete slab.',
  // The rendered width at each screen size, matching the CSS of the hv-hp block (never above 700 CSS px)
  sizes: '(max-width:1023px) min(700px, calc(100vw - 48px)), (max-width:1599px) min(660px, calc(94vw - 498px)), 680px',
};
// Pixel size of a WebP file (VP8, VP8L or VP8X), so the manifests above cannot drift from the files they name.
const webpSize = (url) => { const f = join(here, '..', 'public', url); need(existsSync(f), url); const b = readFileSync(f);
  if (b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WEBP') throw new Error(`${url}: not a WebP file`);
  const k = b.toString('latin1', 12, 16);
  if (k === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (k === 'VP8L') { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; }
  if (k === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  throw new Error(`${url}: unknown WebP chunk ${k}`); };
const checkSet = (set, what, ratio) => { for (const [u, w, h] of set) { const [rw, rh] = webpSize(u);
  if (rw !== w || rh !== h) throw new Error(`${what}: ${u} is ${rw}×${rh}, the manifest says ${w}×${h}`);
  if (ratio && Math.abs(w / h - ratio) > 0.01) throw new Error(`${what}: ${u} must be ${ratio === 1 ? 'square' : '16:10'} (see HERO_PICTURE)`); } };
checkSet(HERO_PICTURE.wide, 'HERO_PICTURE.wide', 1); checkSet(HERO_PICTURE.phone, 'HERO_PICTURE.phone', 1.6); checkSet(HERO_PHOTO.files, 'HERO_PHOTO');
if (!SIZES.some((s) => s.slug === HERO_PICTURE.shown && PRICES[s.slug])) throw new Error('HERO_PICTURE.shown: no priced size ' + HERO_PICTURE.shown);
const srcset = (set) => set.map(([u, w]) => `${u} ${w}w`).join(', ');
const HP = { m: srcset(HERO_PICTURE.phone), d: srcset(HERO_PICTURE.wide), big: HERO_PICTURE.wide[HERO_PICTURE.wide.length - 1] };
const heroCopy9 = (p, id) => `<p class="hv-kick"><span>Family owned in ${SITE.city}, Alabama</span></p>
<h1>See your price. <span class="o">Slab and all.</span></h1>
<p class="lead">Type a size like 30x40. See the price for the building, and with the slab our own crew pours. Then get your exact number in writing, locked for ${SITE.priceLockMonths} months.</p>
${finder({ id, variant: 'hero', go: 'See my price', chips: true, placeholder: 'Like 30x40' })}
${proofRow(p)}
<p class="hv-xh__alt hv-h9__alt"><a class="o" href="#sg-quote">Not sure of the size? Answer a few quick questions</a><a class="o hv-h9__tel" href="${SITE.phoneHref}">Or call ${SITE.phone}</a></p>`;
// The live home's hotspots (heroSpots, words unchanged) at the positions HERO_PICTURE gives.
const spots9 = () => { let i = 0; const h = heroSpots().replace(/data-x="[^"]*" data-y="[^"]*"/g, () => { const s = HERO_PICTURE.spots[i++]; if (!s) throw new Error('HERO_PICTURE.spots: fewer positions than hotspots'); return `data-x="${s[0]}" data-y="${s[1]}"`; });
  if (i !== HERO_PICTURE.spots.length) throw new Error('HERO_PICTURE.spots: more positions than hotspots'); return h; };
// 1. The new-style picture: the full-bleed hero of A and E (heroFull), its picture read from HERO_PICTURE.
const heroPicture = (p) => { const s = SIZES.find((x) => x.slug === HERO_PICTURE.shown), pr = priceOf(s.slug), [bu, bw, bh] = HP.big;
  return `<section class="hero hv-xh hv-xh--p"><div class="wrap hero__grid"><div class="hero__copy">${heroCopy9(p, 'hvp')}</div></div>
<div class="hero__media"><picture><source media="(max-width:900px)" srcset="${HP.m}" sizes="100vw"><img src="${bu}" srcset="${HP.d}" sizes="${HERO_D_SIZES}" alt="${esc(HERO_PICTURE.alt)}" width="${bw}" height="${bh}" style="object-position:${HERO_PICTURE.focal[0]}% ${HERO_PICTURE.focal[1]}%" fetchpriority="high"></picture>${ILL('hv-ill--hero')}<a class="hero__tag" href="/steel-buildings/${s.slug}/"><b class="n">Shown: ${s.w}′ × ${s.l}′ × ${s.h}′</b><span>Building only <span class="n">${pr.only}</span> + tax · With our slab <span class="n">${pr.slab}</span> + tax</span><i>See this size ${ARROW}</i></a>${spots9()}${SEAL}</div></section>`; };
const PRELOAD_PICTURE = `<link rel="preload" as="image" media="(max-width:900px)" imagesrcset="${HP.m}" imagesizes="100vw" fetchpriority="high"><link rel="preload" as="image" media="(min-width:901px)" imagesrcset="${HP.d}" imagesizes="${HERO_D_SIZES}" fetchpriority="high">`;
// 2. The real photo: a composed hero. Big screens: the copy on the left, the photo on the right as a framed print with its
// caption under it. Phones and tablets: one column, the photo right under the headline. Nothing is laid over the photo.
const heroPhoto = (p) => { const bu = HERO_PHOTO.files[2][0];
  return `<section class="hv-hp"><div class="wrap hv-hp__grid">${heroCopy9(p, 'hvf').replace('</h1>\n', () => `</h1>\n<figure class="hv-hp__ph"><img src="${bu}" srcset="${srcset(HERO_PHOTO.files)}" sizes="${HERO_PHOTO.sizes}" width="${HERO_PHOTO.files[3][1]}" height="${HERO_PHOTO.files[3][2]}" alt="${esc(HERO_PHOTO.alt)}" fetchpriority="high"><figcaption>${HERO_PHOTO.caption}</figcaption></figure>\n`)}</div></section>`; };
const PRELOAD_PHOTO = `<link rel="preload" as="image" imagesrcset="${srcset(HERO_PHOTO.files)}" imagesizes="${HERO_PHOTO.sizes}" fetchpriority="high">`;

// C's hero is a finished job from the owner's posts: ask for it from the head.
const PRELOAD_C = `<link rel="preload" as="image" imagesrcset="/pads/crew-400.webp 400w, /pads/crew-640.webp 640w, /pads/crew-800.webp 800w, /pads/crew-1600.webp 1600w" imagesizes="(max-width:900px) min(280px, 50vw), 600px" fetchpriority="high"><link rel="preload" href="/fonts/montserrat-latin-500-normal.woff2" as="font" type="font/woff2" crossorigin>`;

// =============== A: Find your size ===============
const heroA = (p) => heroFull({ cls: 'hv-xh--a', copy: `<p class="hv-kick"><span>Family owned in ${SITE.city}, Alabama</span></p>
<h1>Know the cost <span class="o">before you call.</span></h1>
<p class="lead">Type a width and length, like 30x40. You will see the typical price for the building, and with the slab our crew pours.</p>
${finder({ id: 'hva', variant: 'hero', go: 'See my price', chips: true, placeholder: 'Like 30x40' })}
<p class="hv-xh__alt"><a class="o" href="#sg-quote">Not sure of the size? Answer a few quick questions</a></p>
${proofRow(p)}` });

// =============== C: One crew, one invoice ===============
// One large picture: our crew on a slab (public/pads, the slab photos the live Concrete section shows), whole at its own
// shape, labelled "Job photo". The owner's job posts (public/builds) are not used here: each is a social-media graphic with
// words and a button set into the picture. No clean photo of a finished building is published yet. Phones get the photo small
// beside its caption, so the headline and the search are on the first screen.
const CREW = { set: '/pads/crew-400.webp 400w, /pads/crew-640.webp 640w, /pads/crew-800.webp 800w, /pads/crew-1600.webp 1600w', sizes: '(max-width:900px) min(280px, 50vw), 600px', alt: 'Southern Garage crew working a formed concrete pad cut into red clay under a blue sky' };
need(readFileSync(join(here, 'local.mjs'), 'utf8').includes(`crew: [1707, '${CREW.alt}']`), 'crew photo');
const heroC = (p) => `<section class="hv-hc"><div class="wrap hv-hc__grid"><div class="hv-hc__copy">
<p class="hv-kick"><span>Family owned in ${SITE.city}, Alabama · ${STATES.length} states</span></p>
<h1>Slab and steel, <span class="o">one crew.</span></h1>
<p class="lead">We pour the slab and put up the steel, on one invoice. Type your size to see its price<span class="hv-hc__more">, then get your whole number in writing, locked for ${SITE.priceLockMonths} months</span>.</p>
${finder({ id: 'hvc', variant: 'hero', go: 'See my price', chips: true, placeholder: 'Like 30x40' })}
<p class="hv-xh__alt hv-hc__alt"><a class="o" href="#sg-quote">Not sure of the size? Answer a few quick questions</a><a class="o hv-hc__tel" href="${SITE.phoneHref}">Or call ${SITE.phone}</a></p>
${proofRow(p)}</div>
<figure class="hv-hc__ph"><img src="/pads/crew-640.webp" srcset="${CREW.set}" sizes="${CREW.sizes}" width="1600" height="1707" alt="${CREW.alt}" fetchpriority="high"><figcaption><small>Job photo</small><span>Our own crew on a slab. The same crew comes back to put up the steel.</span></figcaption></figure></div></section>`;
// "How it goes" on C: two of our slab photos beside the steps, each whole at its own shape: the trowel on a fresh pour next to
// the slab, and a finished slab with its stub-ups next to the steel.
const jobFig = (cls, img, w, h, alt, word, line, set = '', sizes = '') => `<figure class="hv-jf ${cls}${rv}"><div class="hv-jf__ph" style="--ar:${w}/${h}"><img src="${img}"${set ? ` srcset="${set}" sizes="${sizes}"` : ''} width="${w}" height="${h}" alt="${esc(alt)}" loading="lazy" decoding="async"></div><figcaption><small>Job photo</small><b>${word}</b> ${line}</figcaption></figure>`;
const jobFigs = () => `<div class="hv-jfs">${jobFig('hv-jf--slab', '/pads/trowel-480.webp', 1600, 914, 'Power trowel on a freshly poured concrete slab with the crew in the background', 'The slab.', 'Our crew finishing a fresh pour, before the steel arrives.', '/pads/trowel-480.webp 480w, /pads/trowel-800.webp 800w, /pads/trowel-1600.webp 1600w', '(max-width:640px) 44vw, (max-width:1100px) 40vw, 240px')}
${jobFig('hv-jf--steel', '/pads/stubs-800.webp', 1600, 936, 'Finished concrete slab with plumbing stub-ups and an entry apron on red clay', 'Ready for the steel.', 'A finished slab with its stub-ups and entry apron.', '/pads/stubs-800.webp 800w, /pads/stubs-1600.webp 1600w', '(max-width:640px) 44vw, (max-width:1100px) 40vw, 240px')}</div>`;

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
const FIRST_GUARD = 'html,body{overflow-x:clip}img[data-hv-src]{color:transparent;background:#F6F4F1}';
const TILE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='640' height='425'%3E%3Crect width='640' height='425' fill='%23F6F4F1'/%3E%3C/svg%3E";
// While the sheets load, what lies under the hero is never hidden: it stays in the page, in the accessibility tree and in
// find-in-page. Sections off screen are only skipped by the browser (content-visibility:auto) and hold a fixed estimate of their
// height (and their icons a small fixed size), so the page does not grow to tens of thousands of pixels while it is still
// unstyled; that lifts once both sheets load.
// The one section that can peek under the hero on a big screen fades in instead of moving when its styles arrive; that fade
// lifts when the sheets load, or after 1.5 s at the latest, whatever the network does. Only with JavaScript on (html.js).
const HOLD = '<style data-hv-cv>html.js main>:not(:first-child),html.js body>footer{content-visibility:auto;contain-intrinsic-size:1px 900px}html.js main>:not(:first-child) svg{max-width:28px;max-height:28px}</style><style data-hv-hold>html.js main>:nth-child(2){opacity:0}</style>';
const SITE_LINK = '<link rel="stylesheet" href="/assets/site.css">';
const fastPaint = (slug, { tiles = true, hold = true } = {}) => (html) => {
  const hvText = HV_CSS[slug], hvUrl = `/assets/hv-${slug}.css?v=${hash(hvText)}`;
  if (html.split(SITE_LINK).length !== 2) throw new Error('fastPaint: site.css link not found once');
  const main = html.indexOf('<main'), heroEnd = html.indexOf('</section>', main) + 10, bar = html.indexOf('<div class="obar"'), cfg = html.indexOf('<script>window.SG_CONFIG');
  if (main < 0 || heroEnd < 10 || bar < 0 || cfg < bar) throw new Error('fastPaint: page markup changed');
  const first = html.slice(html.indexOf('<body'), heroEnd) + html.slice(bar, cfg);
  html = html.replace(SITE_LINK, () => `<style>${critical(SITE_CSS, first)}</style><noscript>${SITE_LINK}<link rel="stylesheet" href="${hvUrl}"></noscript><style data-hv-crit>${FIRST_GUARD}${critical(hvText, first)}</style>${hold ? HOLD : HOLD.replace(/<style data-hv-hold>.*?<\/style>/, '')}`);
  const js = [];
  html = html.replace(/<script src="([^"]+)"(?: data-hv-index="([^"]*)")? defer><\/script>\n?/g, (m, u, d) => { js.push([u, d || '']); return ''; });
  if (js.length !== 6) throw new Error('fastPaint: expected 6 scripts, found ' + js.length);
  // The quiz's two picture tiles sit just under the hero: with JavaScript on they are fetched once the page is up (hv.js), not
  // before the hero. Without it, a <noscript> copy of each picture shows instead (the held-back one is hidden by the page CSS).
  const qn = (html.match(/<img loading="lazy" src="/g) || []).length;
  if (qn !== 2) throw new Error('fastPaint: quiz pictures not found');
  // Without the swap (the round-10 pages keep the hero's markup byte for byte) the same wait is done with a style alone: the
  // two lazy tile pictures (and the lazy pictures of the two sections under the hero, each in a box of its own size, so nothing moves) are
  // not laid out, so not fetched, until the loader below drops this style after the first paint.
  // Each tile keeps its own sized box meanwhile, so nothing moves. Only with JavaScript on.
  if (!tiles) html = html.replace('</head>', () => '<style data-hv-tiles>html.js .hero .qpick__ph img,html.js main>:nth-child(-n+3) img[loading=lazy]{display:none}</style>\n</head>');
  if (tiles)
  // Until hv.js swaps in the real picture, each tile shows a plain paper-coloured block of the same shape (a real src, so no alt
  // text and no broken-image box shows while the scripts are slow).
  html = html.replace(/(<img loading="lazy" )src="([^"]+)" srcset="([^"]+)"([^>]*>)/g, (m, a, src, set, rest) => `${a}src="${TILE}" data-hv-src="${src}" data-hv-srcset="${set}"${rest}<noscript>${a}src="${src}" srcset="${set}"${rest}</noscript>`);
  // The loader. It asks for the two sheets right after the first paint, lifts the hold above (the fade at 1.5 s at the latest,
  // the height estimate once both sheets are in), then adds the page's scripts in their usual order.
  // If site.js fails, or has not run 2.5 s after the page's load event, every block that waits for it to fade in (.rv, hidden
  // by site.css until site.js marks it) is shown at once, so nothing stays invisible.
  const loader = `(function(d){var C=${JSON.stringify(['/assets/site.css', hvUrl])},J=${JSON.stringify(js)},done=0,ran=0,inj=0;
function q(s){return d.querySelector(s)}function drop(s){var h=q(s);if(h)h.remove()}
function fade(){drop('style[data-hv-hold]')}setTimeout(fade,1500);
function shown(){[].forEach.call(d.querySelectorAll('.rv:not(.in)'),function(e){e.classList.add('in')})}
function check(){setTimeout(function(){if(!ran)shown()},2500)}if(d.readyState==='complete')check();else addEventListener('load',check);
function js(){if(inj)return;inj=1;J.forEach(function(x){var s=d.createElement('script');s.src=x[0];s.async=false;if(x[1])s.setAttribute('data-hv-index',x[1]);if(x[0].indexOf('/assets/site.js')===0){s.onload=function(){ran=1};s.onerror=shown}d.body.appendChild(s)})}
function go(){if(done)return;done=1;${tiles ? '' : "drop('style[data-hv-tiles]');"}var a=q('style[data-hv-crit]'),n=C.length,bad=0,one=function(e){if(e&&e.type==='error')bad=1;if(--n)return;fade();if(!bad)drop('style[data-hv-cv]')};C.forEach(function(u,i){var l=d.createElement('link');l.rel='stylesheet';l.onload=l.onerror=one;l.href=u;if(i)d.head.appendChild(l);else d.head.insertBefore(l,a)});var M=q('svg[data-hv-svg]');if(!M||!window.fetch)return js();setTimeout(js,4000);fetch(M.getAttribute('data-hv-svg')).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){if(!inj){M.innerHTML=j.svg;window.HV_MAP=j}}).catch(function(){}).then(js)}
var w=2,later=function(){if(!--w)setTimeout(go,0)},im=q('img[fetchpriority=high]');if(location.hash)return go();setTimeout(go,2000);if(im&&!im.complete){im.addEventListener('load',later);im.addEventListener('error',later)}else later();try{new PerformanceObserver(function(l,o){if(l.getEntriesByName('first-contentful-paint').length){o.disconnect();requestAnimationFrame(later)}}).observe({type:'paint',buffered:true})}catch(e){requestAnimationFrame(function(){requestAnimationFrame(later)})}})(document)`.replace(/\n/g, '');
  return html.replace('</body>', () => `<script>${loader}</script>\n</body>`); };

// Round 13 (home-1/2/3): the page is the live home page's shell, unchanged: site.css in the head as live has it, then track,
// quiz, popup, site and local scripts at the end of the body, in that order, with the same attributes, so the quiz is ready as
// early as on live and the bottom bar never flashes. The draft's own two files are added and nothing else:
//   - its stylesheet, asked for without blocking the first paint or any script (media="print" until it has loaded; it styles
//     nothing on the first screen, which is the live hero), with a <noscript> copy;
//   - its script, deferred, after the live ones.
const LIVE_TAIL = '<script src="/assets/local.js" defer></script>';
// Round 14 (measured with a performance trace on slow 4G and a 4x slower CPU, see the round's report): the extra time before
// the quiz answered on the drafts was the browser laying out and painting the drafts' own new sections on every pause of the
// HTML parser, while those sections had no styles yet (their stylesheet came last) and sat below the screen. Now:
//   - the rules that the drafts' own sections need as the page is served are in the head (the rest, the states the script
//     sets, follow in the stylesheet, which still never blocks anything), so no draft section is ever seen unstyled;
//   - those sections (and only those: no live section) are drawn by the browser only when they come near the screen
//     (content-visibility: auto, with a remembered size), so the parser no longer waits on them.
// The funnel's own files load exactly as on the live page.
const splitRules = (css) => { const out = []; let i = 0;
  while (i < css.length) { const o = css.indexOf('{', i); if (o < 0) break; let d = 1, j = o + 1; while (d && j < css.length) { if (css[j] === '{') d++; else if (css[j] === '}') d--; j++; } out.push([css.slice(i, o).trim(), css.slice(o + 1, j - 1)]); i = j; }
  return out; };
// Selector lists are split on their top-level commas only (a comma inside :is() or :has() belongs to that selector).
const topSplit = (t) => { const o = []; let d = 0, cur = ''; for (const ch of t) { if (ch === '(') d++; else if (ch === ')') d--; if (ch === ',' && !d) { o.push(cur); cur = ''; } else cur += ch; } o.push(cur); return o; };
// Round 15c: the phone hero tightening (homevar.css block h15c), inlined whole in the drafts' head, never in a stylesheet.
const HERO_15C = minifyCSS(BLOCKS.h15c || '');
const critRules = (css, used, loose) => splitRules(css).map(([pre, body]) => {
  if (/^@(media|container|supports)/.test(pre)) { const inner = critRules(body, used, loose); return inner ? `${pre}{${inner}}` : ''; }
  if (pre.startsWith('@')) return /^@keyframes/.test(pre) ? '' : `${pre}{${body}}`;
  const keep = topSplit(pre).filter((sel) => [...(loose ? sel.replace(/:is\([^()]*\)/g, '') : sel).matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].every((m) => used.has(m[1])));
  return keep.length ? `${keep.join(',')}{${body}}` : ''; }).join('');
/* Round 14. The drafts' own sections below the first screen are laid out and painted only as they come near the screen
   (content-visibility), so the browser does not lay them out again on every pause of the page download while the visitor is
   already tapping the quiz. Each keeps a placeholder height close to its real one at that width (measured), and the real
   height is remembered once drawn, so nothing jumps and links to #sizes land where they should. */
const CV = {
  'home-1': '#price{contain-intrinsic-block-size:auto 925px}#sizes{contain-intrinsic-block-size:auto 1665px}@media(max-width:374px){#price{contain-intrinsic-block-size:auto 912px}#sizes{contain-intrinsic-block-size:auto 1807px}}@media(min-width:641px){#price{contain-intrinsic-block-size:auto 1362px}#sizes{contain-intrinsic-block-size:auto 1506px}}@media(min-width:768px){#sizes{contain-intrinsic-block-size:auto 1609px}}@media(min-width:1024px){#price{contain-intrinsic-block-size:auto 840px}#sizes{contain-intrinsic-block-size:auto 1691px}}@media(min-width:1280px){#price{contain-intrinsic-block-size:auto 900px}#sizes{contain-intrinsic-block-size:auto 1675px}}',
  'home-2': '#price{contain-intrinsic-block-size:auto 1216px}#sizes{contain-intrinsic-block-size:auto 1665px}@media(max-width:374px){#price{contain-intrinsic-block-size:auto 1181px}#sizes{contain-intrinsic-block-size:auto 1807px}}@media(min-width:641px){#price{contain-intrinsic-block-size:auto 1492px}#sizes{contain-intrinsic-block-size:auto 1506px}}@media(min-width:768px){#sizes{contain-intrinsic-block-size:auto 1609px}}@media(min-width:1024px){#price{contain-intrinsic-block-size:auto 935px}#sizes{contain-intrinsic-block-size:auto 1691px}}@media(min-width:1280px){#price{contain-intrinsic-block-size:auto 970px}#sizes{contain-intrinsic-block-size:auto 1675px}}',
  'home-3': '.hv-st__rail{overflow-clip-margin:2000px}#sizes{contain-intrinsic-block-size:auto 2508px}.hv-st__rail{contain-intrinsic-block-size:auto 1874px}@media(max-width:374px){#sizes{contain-intrinsic-block-size:auto 2949px}.hv-st__rail{contain-intrinsic-block-size:auto 2196px}}@media(min-width:641px){#sizes{contain-intrinsic-block-size:auto 2323px}.hv-st__rail{contain-intrinsic-block-size:auto 1716px}}@media(min-width:768px){#sizes{contain-intrinsic-block-size:auto 2408px}.hv-st__rail{contain-intrinsic-block-size:auto 1795px}}@media(min-width:1024px){#sizes{contain-intrinsic-block-size:auto 2423px}.hv-st__rail{contain-intrinsic-block-size:auto 1857px}}@media(min-width:1280px){#sizes{contain-intrinsic-block-size:auto 2387px}.hv-st__rail{contain-intrinsic-block-size:auto 1806px}}' };
const CV_SEL = { 'home-1': '#price,#sizes', 'home-2': '#price,#sizes', 'home-3': '#sizes,.hv-st__rail' };
/* Round 14b, page 2 only: its rail and price list stand right under the price block, close enough to the screen that the
   browser lays them out again on every pause of the download (about 150 ms of the quiz's first seconds at 4x CPU, measured).
   They are held back entirely (same placeholder height) until the page is scrolled to within 600px of them, a key is used,
   or the page's first idle moment after its scripts (PRE adds hv-cv); never without JavaScript. */
const CV_HOLD = { 'home-2': '.js:not(.hv-cv) #sizes{content-visibility:hidden}' };
/* Round 14: the inline block above already holds every rule the page's own markup uses, so the full stylesheet (for the
   states the script sets: a found size, the compact card, the ring, the entrances) is asked for together with hv10.js by PRE
   (above), after the live scripts, so neither shares the quiz's first seconds. */
/* Round 14b: the drafts' script and full stylesheet are asked for at the EARLIEST of: the first scroll of the page (not of a box inside it), touch move or key; the
   price blocks coming within 1200px of the screen (then at the first idle moment, within 600 ms); focus going into them; an
   address with a #part or a ?size=; or, failing all of these, the page's load plus a moment of idle. Never before the live
   scripts have run (DOMContentLoaded: the quiz's own files are in by then), and never on a tap on the hero or the quiz. Until hv10.js is ready, a size typed, a chip, a
   submit, the clear button or a rail arrow is kept (the form does not leave the page) and played back once it is, after the
   stylesheet is in; the search index (12 KB) is fetched with them, or at once when the search is used. Without JavaScript the form still goes to
   the sizes page. */
const PRE = `(function(w,d){var on=0,Q=[],P=w.hvPre={q:Q,ready:0},io=null,T=['scroll','touchmove','keydown'],O={passive:true};
function inj(){if(on>1)return;on=2;var l=d.createElement('link');l.rel='stylesheet';l.href='@CSS';d.head.appendChild(l);var s=d.createElement('script');s.fetchPriority='high';s.src='@JS';s.setAttribute('data-hv-index','@IX');d.body.appendChild(s);ix()}
function cv(){d.documentElement.classList.add('hv-cv')}
function go(e){if(!(e&&(e.type=='scroll'||e.type=='touchmove')))cv();if(on)return;on=1;if(io)io.disconnect();T.forEach(function(t){w.removeEventListener(t,go,O)});d.readyState=='loading'?d.addEventListener('DOMContentLoaded',inj):inj()}
function soon(){var f=function(){w.requestIdleCallback?requestIdleCallback(go,{timeout:600}):setTimeout(go,200)};d.readyState=='loading'?d.addEventListener('DOMContentLoaded',f):f()}
function ix(){if(!w.hvIdx){w.hvIdx=fetch('@IX').then(function(r){if(!r.ok)throw 0;return r.json()});w.hvIdx.catch(function(){})}}
function q(e,k,el){if(P.ready)return;if(e.cancelable)e.preventDefault();Q.push([k,el]);if(k!='r'){ix();el.setAttribute('data-hv-wait','')}go()}
T.forEach(function(t){w.addEventListener(t,go,O)});
d.addEventListener('focusin',function(e){var t=e.target;if(t.closest&&t.closest('#proof,#price,#sizes,[data-hv-finder]'))go()});
d.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('[data-hv-fill],[data-hv-rail],[data-hv-clear]');if(t&&!t.closest('[data-hv-pop]'))q(e,t.hasAttribute('data-hv-rail')?'r':'c',t)},true);
d.addEventListener('submit',function(e){var f=e.target.closest&&e.target.closest('[data-hv-finder]');if(f)q(e,'s',f)},true);
d.addEventListener('input',function(e){var t=e.target;if(!P.ready&&t.classList&&t.classList.contains('hv-find__in')){Q.push(['i',t]);ix();go()}},true);
if('IntersectionObserver' in w){io=new IntersectionObserver(function(es){if(es.some(function(x){return x.isIntersecting})){io.disconnect();soon()}},{rootMargin:'1200px 0px'});['#proof','#price'].forEach(function(s){var e=d.querySelector(s);if(e)io.observe(e)});var h=d.querySelector('#sizes');if(h){var hio=new IntersectionObserver(function(es){if(es[0].isIntersecting){hio.disconnect();cv()}},{rootMargin:'600px 0px'});hio.observe(h)}}
if(location.hash||/[?&]size=/.test(location.search)){if(/[?&]size=/.test(location.search))ix();go()}
function idle(){w.requestIdleCallback?requestIdleCallback(go,{timeout:1200}):setTimeout(go,300)}
d.readyState=='complete'?idle():w.addEventListener('load',idle)})(window,document)`.replace(/\n/g, '');
// Round 21e E5, Draft 1 only: its script and full stylesheet wait for the price section itself to come within 300px of the
// screen (or the first scroll, touch move, key, focus or use of the search), not for the proof card in the hero or the page's
// load plus a moment of idle. Draft 1's script measures its answer card as it starts, which was main-thread work during load.
const PRE_FOR = { 'home-1': (pre) => { const one = (t, a, b) => { if (t.split(a).length !== 2) throw new Error('PRE_FOR: ' + a); return t.replace(a, b); };
  pre = one(pre, ",{rootMargin:'1200px 0px'});['#proof','#price']", ",{rootMargin:'300px 0px'});['#price']");
  return one(pre, "d.readyState=='complete'?idle():w.addEventListener('load',idle)", ''); } };
const draftAssets = (slug, own) => (html) => {
  const hvUrl = `/assets/hv-${slug}.css?v=${hash(HV_CSS[slug])}`;
  if (html.split(SITE_LINK).length !== 2 || html.split(LIVE_TAIL).length !== 2 || html.split('</head>').length !== 2) throw new Error('draftAssets: page shell changed');
  // Round 26a: a <template> (Draft 3's spotlight) is not drawn at first paint, so its classes do not ask for first-paint rules
  const used = new Set(['js', ...[...own.replace(/<template[\s>][\s\S]*?<\/template>/g, '').matchAll(/class="([^"]+)"/g)].flatMap((m) => m[1].split(/\s+/))]);
  // Round 23b P1 (Drafts 1 and 2; Draft 1's stylesheet waits for the price section): the first-paint rules also hold every rule
  // for the hero's own markup (the live hero, with the proof card in it), so nothing above the price section moves when the sheet arrives
  // Round 24c: Draft 3 too (its proof card moved as the sheet arrived on screens tall enough to show it at load)
  { const i = html.indexOf('<section class="hero">'), j = html.indexOf('</section>', i); if (i < 0 || j < 0) throw new Error('draftAssets: hero not found');
    for (const m of html.slice(i, j).matchAll(/class="([^"]+)"/g)) m[1].split(/\s+/).forEach((c) => used.add(c)); }
  const crit = critRules(HV_CSS[slug], used, slug !== 'home-3');
  if (HERO_15C.length < 200 || !CV[slug] || crit.length < 2000) throw new Error('draftAssets: no critical rules for ' + slug);
  // Round 21 E2: one chip format on these pages ("40 by 60" reads 40x60, like its neighbours; it searches the same size).
  html = html.replace(/<button type="button" class="hv-chip" data-hv-fill="(\d+) by (\d+)">\1 by \2<\/button>/g, '<button type="button" class="hv-chip" data-hv-fill="$1x$2">$1x$2</button>');
  return html.replace('</head>', () => `<style data-hv-crit>${CV_SEL[slug]}{content-visibility:auto}${CV[slug]}${CV_HOLD[slug] || ''}${crit}${HERO_15C}</style>\n<noscript><link rel="stylesheet" href="${hvUrl}"></noscript>\n</head>`)
    .replace(LIVE_TAIL, () => `${LIVE_TAIL}\n<script>${(PRE_FOR[slug] || ((x) => x))(PRE).replace('@CSS', hvUrl).replace('@JS', `/assets/hv10.js?v=${ASSETS.j10}`).replaceAll('@IX', `/assets/hv-search.json?v=${ASSETS.iv}`)}</script>`); };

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
  // Without JavaScript nothing fetches the drawing, so a <noscript> picture of the same map (hv-map.svg) stands in for it.
  const alt = need((r.open.match(/aria-label="([^"]+)"/) || [])[1], 'map label');
  return r.html.replace(MAP_SVG_RE, () => `${r.open} data-hv-svg="/assets/hv-map.json?v=${ASSETS.mv}"></svg><noscript><img class="map" src="/assets/hv-map.svg?v=${ASSETS.msv}" width="1000" height="660" alt="${alt}"></noscript>`); };
// The map as a picture, for browsers without JavaScript: the same shapes, coloured as on the page (no links, no city dots).
const MAP_PIC_CSS = '.map__st{fill:#ECE7DF;stroke:#fff;stroke-width:1.2;stroke-linejoin:round}.map__st.on{fill:#D9CBB9}.map__lb{font:900 19px Montserrat,Arial,sans-serif;letter-spacing:.03em;fill:#7A6E62;text-anchor:middle;dominant-baseline:central}.map__hq circle{fill:#14100C;stroke:#fff;stroke-width:2.2}.map__hq .map__pulse{display:none}.map__hq text{font:900 20px Montserrat,Arial,sans-serif;fill:#14100C;paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round}';
const mapPicture = (open, inner) => { const vb = need((open.match(/viewBox="([^"]+)"/) || [])[1], 'map viewBox');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"><style>${MAP_PIC_CSS}</style>${inner.replace(/<g data-hv-dots><\/g>/, '').replace(/<a [^>]*class="map__hq"[^>]*>/, '<g class="map__hq">').replace(/<\/a>/, '</g>').replace(/ (tabindex|role|aria-[a-z]+)="[^"]*"/g, '')}</svg>`; };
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

// =============== Rounds 10 and 11: /preview/home-1/, /preview/home-2/, /preview/home-3/ ===============
// The owner's order: the live home page's hero with the quiz funnel, exactly as the live home builds it (pages.mjs homeHero, same
// function, same markup, no draft CSS on it); then the four proof boxes; then "See your price. Slab and all." with the size search;
// then every section of the live home, with the product rail in place of the size grid and the price list after it.
// The sections the owner perfected (reviews, financing, 3D, the map, the stack, the slab pair, what we build, builds, guides,
// FAQ and the closing band) are the live functions' own markup, with no draft CSS on them.
// The four boxes say the same four facts in the same words as the proof chips (proofRow): RATING, the warranty years,
// SITE.deliveryWeeks and STATES.length. They sit in one full-width block right under the hero on every page (2 x 2 on phones,
// one column only below 300px, four across from 768px), with room under it for the bottom bar. Each page joins them differently:
//   1 · the boxes are one white plate, in the quiz card's own paper, radius and shadow; a dark price section opens on an example.
//   2 · the boxes are a dark band of big numerals, each with one line of source the live site already says; a split price section.
//   3 · the boxes are four stops on one line that runs down into the price section, where the search and the product rail sit
//       side by side (one section, id "sizes").
// The hand-off from every price button is the same everywhere (hv10.js): quiz at the right step, full size, "Pricing" line, focus.
// Each source line is said word for word somewhere on the live site; the build stops if one is gone.
const LIVE_SRC = ['pages.mjs', 'local.mjs', 'lib.mjs'].map((f) => readFileSync(join(here, f), 'utf8')).join('\n');
// Each box leads only where the live site states that same fact right where the link lands (checked at build time):
//   - 4.8 · 345+ Google reviews: the Google listing.
//   - 15-year warranty: no link. The live site states it only deep inside one size page's spec sheet (24x40, "With every
//     order"), far from any anchor, so the box is plain text (round 13).
//   - 6 to 10 weeks: the How it's built page, at the very sentence (a text fragment: browsers scroll to and mark "Typical
//     delivery is 6 to 10 weeks." in its "How it works" steps).
//   - 17 states: the map of the states on this page (#areas).
// The whole box is the link; its name is its visible words.
const DELIVERY_SENTENCE = `Typical delivery is ${SITE.deliveryWeeks} weeks`;
need(LIVE_SRC.includes("path: '/how-its-built/'") && readFileSync(join(here, 'data.mjs'), 'utf8').includes("deliveryWeeks: '6 to 10'") && /Typical delivery is \$\{SITE\.deliveryWeeks\} weeks/.test(LIVE_SRC), 'delivery line on the How it is built page');
const DELIVERY_HREF = `/how-its-built/#:~:text=${encodeURIComponent(DELIVERY_SENTENCE)}`;
const FACTS = () => [
  { g: true, num: RATING.value, unit: '', label: `${RATING.count} Google reviews`, href: SITE.mapUrl, ext: true, src: need(LIVE_SRC.includes('>Read all our reviews on Google →</a>') && 'Read all our reviews on Google', 'reviews link') },
  { num: `${WARRANTY_YEARS}-year`, unit: '', label: 'warranty', href: '', src: need(LIVE_SRC.includes("const WARRANTY = '15-year manufacturer-backed warranty'") && 'Manufacturer-backed.', 'warranty line') },
  { num: SITE.deliveryWeeks, unit: 'weeks', label: 'typical delivery', href: DELIVERY_HREF, src: need(LIVE_SRC.includes('Yes. Delivery and install are in the price, plus local sales tax.') && 'Delivery and install are in the price.', 'delivery FAQ') },
  { num: String(STATES.length), unit: 'states', label: '', href: '#areas', src: need(LIVE_SRC.includes('Slab, steel, delivery and install by our own crew.') && 'Slab, steel, delivery and install by our own crew.', 'install line') },
];
need(!/–/.test(SITE.deliveryWeeks), 'delivery weeks written with "to"');
const gMark = (p) => gDeco(p.GLOGO);
// One box: the figure (the Google mark before the rating), then what it is, then (page 2, 600px and up) one line the live site
// says about it. The box is one link, named by its own words; a small arrow says it goes somewhere. "Google →" never parts.
const factBox = (p, f, { src = false } = {}) => {
  const line = src && f.src ? ` <span class="hv-pf__s">${f.g ? f.src.replace(/ on Google$/, ' on <span class="hv-nw">Google&nbsp;<span aria-hidden="true">→</span></span>') : f.src}</span>` : '';
  // The label's last word and the arrow never part. A box that is not a link has no arrow.
  const words = `${f.unit ? `${f.unit} ` : ''}${f.label}`.replace(/(^| )(\S+)$/, f.href ? '$1<span class="hv-nw">$2<span class="hv-pf__go" aria-hidden="true">&nbsp;→</span></span>' : '$1$2');
  const inner = `<b class="hv-pf__n n">${f.g ? gMark(p) : ''}<span>${f.num}</span></b> <span class="hv-pf__t">${words}</span>${line}${f.ext ? '<span class="sr"> (opens Google)</span>' : ''}`;
  return `<li class="hv-pf__i hv-pf__a">${f.href ? `<a class="hv-pf__c" href="${esc(f.href)}"${f.ext ? ' rel="noopener" target="_blank"' : ''}>${inner}</a>` : `<p class="hv-pf__c hv-pf__c--txt">${inner}</p>`}</li>`; };
// Round 14: three proof blocks that cannot be taken for one another, each from ink, paper, the brand orange and its pale tint.
//   1 · one elevated card on the paper (ink edge, the site's hard offset shadow): the Google cell leads (wider, pale orange, the
//       real G, 4.8 and five stars drawn in the brand orange, "345+ Google reviews"), then the three facts, split by hairlines.
//   2 · the dark band of big numerals (round 13), each with its one source line from 600px up.
//   3 · a full-width band in the pale tint between two ink rules, figures in ink, labels in tracked capitals, thin orange
//       dividers, running straight into the white price section.
// Each box (each card on page 1) rises into place as one unit, figure and words together (hv10.js), never one without the other.
// Round 17: each fact is its figure with its unit ("6 to 10 weeks"), then its words ("typical delivery"): same words, same order.
// Round 16: one raised white card on all three pages, inside the hero, under the quiz card (page 2 on wide screens: under the
// hero's picture). Only the Google cell is a link (the warranty has no page of its own to point to, so the three facts are
// plain words, none with an arrow).
const proof1 = (p, k = 1) => { const f = FACTS(), g = f[0], stars = `<span class="hv-pf1__st" aria-hidden="true">${p.STAR.repeat(5)}</span>`;
  return `<div class="hv-pf hv-pf--${k}" id="proof" role="group" aria-label="At a glance"><div class="hv-pf1 hv-pf__a">
<a class="hv-pf1__g" href="${esc(g.href)}" rel="noopener" target="_blank"><span class="hv-pf1__gr">${gMark(p)}<b class="n">${g.num}</b>${stars}</span><span class="hv-pf1__gt">${g.label.replace(/ (\S+)$/, ' <span class="hv-nw">$1<span class="hv-pf__go" aria-hidden="true">&nbsp;→</span></span>')}</span><span class="sr"> (opens Google)</span></a>
<ul class="hv-pf__l">${f.slice(1).map((x) => `<li class="hv-pf__i hv-pf__a"><p class="hv-pf__c hv-pf__c--txt"><b class="hv-pf__n n"><span>${x.num}${x.unit ? ` ${x.unit}` : ''}</span></b>${x.label ? ` <span class="hv-pf__t">${x.label}</span>` : ''}</p></li>`).join('')}</ul>${voice(p)}</div></div>`; };
// Round 18, page 3: one real voice under the facts. The shortest five-star review on the live wall (REVIEWS, the list the live
// home page's review wall prints), whole and word for word, its name as the wall prints it, five stars in the brand orange, and
// a jump to the review section. The build stops if no whole review is short enough (about three lines on a 390px phone).
const VOICE = (() => { const r = [...REVIEWS].filter((x) => x.rating === 5 && /[.!]$/.test(x.text)).sort((a, b) => a.text.length - b.text.length)[0];
  return need(r && r.text.length <= 150 && r, 'a five-star review of 150 characters or fewer'); })();
// Round 20 D3/D4: the review is on all three drafts (where the card has room). Its words are split, unchanged, after its second
// sentence, so a short card can show the first two sentences whole (never a cut mid-sentence, never an ellipsis).
// Round 21 B2: the first sentence is its own span too, so Draft 3's phone card can show that one sentence, whole.
const voiceQ = () => { const m = VOICE.text.match(/^((?:[^.!?]+[.!?]\s+){2})([\s\S]+)$/); if (!m) return esc(VOICE.text);
  const a = m[1].trim(), s1 = need(a.match(/^[^.!?]+[.!?]/), 'first review sentence')[0], s2 = a.slice(s1.length).trim();
  return `<span class="hv-vo__a"><span class="hv-vo__a1">${esc(s1)}</span><span class="hv-vo__a2"> ${esc(s2)}</span></span><span class="hv-vo__b"> ${esc(m[2].trim())}</span>`; };
const voice = (p) => `<figure class="hv-vo"><blockquote class="hv-vo__q">${voiceQ()}</blockquote><figcaption class="hv-vo__by"><span class="hv-vo__st" role="img" aria-label="5 out of 5 stars">${p.STAR.repeat(5)}</span><b>${esc(VOICE.name)}</b><span class="hv-vo__src">on Google</span><a class="hv-vo__go" href="#reviews">Read the reviews<span aria-hidden="true">&nbsp;→</span></a></figcaption></figure>`;
// Round 14d: one proof block on all three pages (the owner's pick); the pages differ in its surface (homevar.css).
const proof = (p, k) => proof1(p, k);

// The result panel beside each search: one card per standard size, made at build time from the same data as the product cards.
// Before anything is typed it shows a real size (EXAMPLE), labelled "Example"; a typed standard size shows its own card; a size
// that is not standard fills the last box (hv10.js: its layout prices, if any, and the nearest standard sizes). On phones the
// picture comes first, then the two prices, then the button.
const EXAMPLE = '30x40';
need(BY_AREA.some((s) => `${s.w}x${s.l}` === EXAMPLE), 'example size');
const resItem = (s, sizes) => { const pr = priceOf(s.slug), ph = PHOTOS[s.photo], o = { building_type: 'Garage', size: `${s.w}x${s.l}x${s.h}` }, ex = `${s.w}x${s.l}` === EXAMPLE;
  need(existsSync(join(here, '..', 'public', `covers/${s.photo}-480.webp`)) && existsSync(join(here, '..', 'public', `covers/${s.photo}-1280.webp`)), s.photo);
  const tax = (v) => `<dd><span class="hv-res__v"><b class="n">${String(v).replace(/,/g, ',<wbr>')}</b> <span class="hv-res__tx">+ tax</span></span></dd>`;
  return `<article class="hv-res__s" data-st="${s.w}x${s.l}"${ex ? '' : ' hidden'}><div class="hv-res__ph"><img src="${ph.small}" srcset="/covers/${s.photo}-480.webp 480w, ${ph.small} 640w, ${ph.mid} 960w, /covers/${s.photo}-1280.webp 1280w${existsSync(join(here, '..', 'public', 'covers', s.photo + '-1920.webp')) ? `, /covers/${s.photo}-1920.webp 1920w` : ''}" sizes="${sizes}" width="1280" height="850" alt="${esc(ph.alt)}" loading="lazy" decoding="async"></div><p class="hv-res__cap" hidden></p>
<div class="hv-res__bd"><p class="hv-res__hn" data-hv-hnote hidden></p><p class="hv-res__k"><span class="hv-res__ex">Example</span><span class="hv-res__you">Your size</span><span class="hv-res__lb">${esc(s.label)}</span></p><h3 class="hv-res__sz n">${XS(s.w, s.l, s.h)}</h3><p class="hv-res__meta"><span class="n">${num(s.w * s.l)} sq ft</span><span>${s.doors}</span></p>
<dl class="hv-res__pr"><div><dt>Building only</dt>${tax(pr.only)}</div><div><dt>Building + slab</dt>${tax(pr.slab)}</div></dl>
<p class="hv-res__sl" hidden></p>
<div class="hv-res__act"><button type="button" class="btn" data-hv-quote="${qAttr(o)}" data-hv-pick="${XS(s.w, s.l, s.h)} garage">Price this building ${ARROW}</button><a class="hv-res__more" href="/steel-buildings/${s.slug}/">See the specs <span class="sr">of the ${s.w} by ${s.l}</span>${ARROW}</a></div></div></article>`; };
// Round 14: only the example's card is in the page (with JavaScript off it is the answer shown, and the rail and the price list
// carry all nine sizes with both prices and their links). hv10.js makes the card for any other size from the example's own
// markup and this list (data-hv-sizes: the same data the cards print), so the page carries one card, not nine.
const resRows = () => BY_AREA.filter((s) => `${s.w}x${s.l}` !== EXAMPLE).map((s) => { const pr = priceOf(s.slug), ph = PHOTOS[s.photo];
  need(existsSync(join(here, '..', 'public', `covers/${s.photo}-480.webp`)) && existsSync(join(here, '..', 'public', `covers/${s.photo}-1280.webp`)), s.photo);
  return [`${s.w}x${s.l}`, s.h, s.slug, s.label, num(s.w * s.l), s.doors, pr.only, pr.slab, s.photo, ph.small, ph.mid, ph.alt]; });
const resPanel = ({ id, cls, sizes }) => `<div class="hv-res is-ex ${cls}" data-hv-panel="${id}" data-hv-default="${EXAMPLE}" data-hv-sizes="${qAttr(resRows())}">
${BY_AREA.filter((s) => `${s.w}x${s.l}` === EXAMPLE).map((s) => resItem(s, sizes)).join('')}<div class="hv-res__o" data-st="other" hidden></div></div>`;
const PM_LEAD = 'Type a width and length, like 30x40. You see two typical prices at once: the building on its own, and the building with the slab our crew pours.';
// Round 14, page 1 on phones and tablets (the table is for big screens): the same rows as the table, as two short ticked lists.
const COV = () => { const only = INC_ROWS.filter((r) => r[1]).map((r) => r[0]), slab = INC_ROWS.filter((r) => !r[1] && r[2]).map((r) => r[0]);
  need(only.length === 3 && slab.length === 1, 'covers rows');
  return `<div class="hv-cov" role="group" aria-label="What each price covers"><p class="hv-cov__h">What each price covers</p><div class="hv-cov__c"><p class="hv-cov__t">Building only</p><ul>${only.map((t) => `<li>${TICK}${t}</li>`).join('')}</ul></div><div class="hv-cov__c hv-cov__c--s"><p class="hv-cov__t">Building + slab</p><ul><li>${TICK}All of that, plus</li>${slab.map((t) => `<li>${TICK}${t}</li>`).join('')}</ul></div></div>`; };
const pmNote = () => `<p class="note hv-pm__note">Typical prices, plus tax. The images are illustrations of each size. <a class="o" href="#prices-note">What each price&nbsp;covers</a></p>`;
// Round 20 B4: the screen-reader hint says what each draft does: a full size shows its price (Drafts 1 and 2: in the result
// card; Draft 3: in the bar above the buildings); a list opens only for the start of a size or for words.
const HINT_LIST = 'While you type, a list of matching sizes or pages can open: use the up and down arrow keys to move through it and Enter to open one.';
const HINT12 = `Type a width and length in feet, like 30x40, and its price shows in the result card. ${HINT_LIST}`;
const HINT3 = `Type a width and length in feet, like 30x40, and press Enter: its picture and both prices open under the search. ${HINT_LIST}`;
const PM_HEAD = '<div class="eyebrow">Your price</div><h2>See your price. <span class="o">Slab and all.</span></h2>';
// 1 · Dark, full width. The search and what each price covers on the left; the example, large, on the right (under it on phones).
// Round 16, 1 · "statement": dark; the words, the search and what each price covers on the left, the answer card on the right.
// Phones: heading, search, the card and one line under it (its link opens what each price covers in the price list).
// Round 21e E3: the dark section is an inset panel inside the content grid (the cream page shows round it), the site's card
// radius and hard shadow; what each price covers is the two short ticked lists (COV), at the foot of the words column.
const price1 = () => `<section class="sec hv-pm hv-pm--1" id="price"><div class="wrap"><div class="hv-pm__panel hv-pm__grid"><div class="hv-pm__copy">${PM_HEAD}<p class="lead">${PM_LEAD}</p>
${finder({ id: 'hv1', variant: 'hero', go: 'See my price', chips: 'pairs', placeholder: 'Like 30x40', hint: HINT12 })}${COV()}</div>
<div class="hv-pm__out rv">${resPanel({ id: 'hv1', cls: 'hv-res--card', sizes: '(max-width:640px) calc(100vw - 56px), (max-width:900px) calc(100vw - 148px), (max-width:1279px) 480px, 560px' })}${pmNote()}</div></div></div></section>`;
// 2 · Split, on white. The search, its chips and three steps on one side; the example as a price tag on the other.
// Round 16, 2 · "centre stage": on the hero's own paper, one centred column: the heading, one line, the search, then the answer
// card as the centre piece (picture across the top, the two prices side by side under it, the button), and what each price
// covers as a slim two-column note under it (a fold on phones).
const PM2_LEAD = need(PM_LEAD.match(/You see two typical prices at once: [^.]+\./), 'page 2 lead')[0];
const cov2 = () => { const head = '<div class="hv-cov" role="group" aria-label="What each price covers"><p class="hv-cov__h">What each price covers</p>', all = COV();
  if (!all.startsWith(head) || !all.endsWith('</div>')) throw new Error('cov2: covers markup changed');
  const cols = all.slice(head.length, -6);
  return `<div class="hv-cov hv-cov--2" role="group" aria-label="What each price covers"><p class="hv-cov__h">What each price covers</p>${cols}</div>
<details class="hv-cov--fold"><summary class="hv-cov__sum">What each price covers${CHEV}</summary><div class="hv-cov hv-cov--2b">${cols}</div></details>`; };
// Round 21e E4: one raised white panel inside the content grid: the search centred at its top, the answer under it (picture
// left, words right from 1024px; picture first, stacked, below that), what each price covers at its foot.
const price2 = () => `<section class="sec hv-pm hv-pm--2" id="price"><div class="wrap"><div class="hv-pm__panel hv-pm__col"><div class="hv-pm__copy">${PM_HEAD}<p class="lead">${PM2_LEAD}</p>
${finder({ id: 'hv2', variant: 'hero', go: 'See my price', chips: 'pairs', placeholder: 'Like 30x40', hint: HINT12 })}</div>
<div class="hv-pm__out rv">${resPanel({ id: 'hv2', cls: 'hv-res--tag', sizes: '(max-width:640px) calc(100vw - 56px), (max-width:1023px) 680px, 580px' })}${cov2()}</div></div></div></section>`;
// 3 · One section: the search and its answer on the left, the live product rail on the right (under it below 1100px). Typing
// a size shows its card on the left and brings the same card into view in the rail, marked.
// Round 18 D2/E2: one position control, over the row (beside its heading on wide screens, right above the cards on phones, so it
// shares the screen with the first card's picture): previous, "3 of 9" (where several fit, "1–3 of 9"), a thin track, next.
const railArrows = `<div class="hv-rail__nav" data-hv-railnav><button type="button" class="hv-rail__b" data-hv-rail="-1" aria-label="Previous buildings"><svg ${S}><path d="M15 5l-7 7 7 7"/></svg></button><div class="hv-rail__ctr" aria-hidden="true"><span class="hv-rail__pos n" data-hv-prog>1 of ${BY_AREA.length}</span><span class="hv-pr__bar"><i data-hv-prog-bar></i></span></div><button type="button" class="hv-rail__b" data-hv-rail="1" aria-label="Next buildings"><svg ${S}><path d="M9 5l7 7-7 7"/></svg></button></div>`;
// Round 13. The rail of the live product cards, then the price list folded into the same section: one button under the rail
// ("See all 9 sizes side by side") opens the compact table in place (a native <details>, so it works without JavaScript and
// opens by itself when a link or find-in-page lands inside it). The rail's end card is the live "Need a different size?" card,
// taken from the live sizes section byte for byte. The scroller is not a tab stop (every card inside is), and a skip link
// lets keyboard users step over the 29 stops of the nine cards.
const liveAsk = (p) => { const m = p.buildingsSection().match(/<article class="card card--ask rv">[\s\S]*?<\/article>/); if (!m) throw new Error('round 13: live "Need a different size?" card not found'); return m[0]; };
// Round 14: the live "Need a different size?" card sits under the rail and its price list, not in the scroller, in a grid with
// the live grid's own classes (cards cards--3), so the live rules give it the live look at every width: the full-width banner
// from 641px, the stacked card on phones.
const askRow = (p) => `<div class="cards cards--3 hv-askrow">${liveAsk(p)}</div>`;
const CHEV = `<svg ${S} stroke-width="2.6"><path d="M6 9l6 6 6-6"/></svg>`;
// Round 26c (judge 26): the list runs in the row's own order, smallest to largest by floor area (BY_AREA), as the cards above it do
// Round 26 (owner, Dec 17: the list must show each building): the product card's own picture, small, inside the size link
const ladPh = (s) => { need(existsSync(join(here, '..', 'public', `covers/${s.photo}-480.webp`)), s.photo);
  return `<img class="hv-lad__ph" src="/covers/${s.photo}-480.webp" width="480" height="319" alt="" loading="lazy" decoding="async">`; };
const priceTable = () => `<div class="hv-lad hv-lad--c is-open" data-hv-lad><div class="hv-lad__h" aria-hidden="true"><span>Size</span><span>Building only</span><span>Building + slab</span><span></span></div>
<ol>${BY_AREA.map((s) => { const p = priceOf(s.slug);
  return `<li class="hv-lad__r" data-hv-size="${s.w}x${s.l}"><a class="hv-lad__sz" href="/steel-buildings/${s.slug}/">${ladPh(s)}<b class="n">${XS(s.w, s.l, s.h)}</b><span><span>${esc(s.label)}</span> · <span class="n hv-nw">${num(s.w * s.l)} sq ft</span></span></a><span class="hv-lad__p hv-lad__p1"><small>Building only</small><span><b class="n">${p.only}</b><i>+ tax</i></span></span><span class="hv-lad__p hv-lad__p2"><small>Building + slab</small><span><b class="n">${p.slab}</b><i>+ tax</i></span></span><a class="hv-lad__go" href="#sg-quote" data-hv-quote="${qAttr({ building_type: 'Garage', size: `${s.w}x${s.l}x${s.h}` })}" data-hv-pick="${XS(s.w, s.l, s.h)} garage" aria-label="${BTN}: ${s.w} by ${s.l}"><span class="hv-lad__gt">${BTN}</span> ${ARROW}</a></li>`; }).join('')}</ol></div>`;
// Round 17: the fold holds the table only; the small print under it is the live section's own, shown (liveNotes)
const priceFold = () => `<details class="hv-pl" id="prices" data-hv-pl><summary class="hv-pl__btn"><span>All ${BY_AREA.length} prices in one list</span>${CHEV}</summary>
<div class="hv-pl__body">${priceTable()}</div></details>`;
// Round 17: the live sizes section's two lines of small print, word for word and shown as on live (the price note, with its
// effective date, and "Shown in Pewter Gray with a black roof and trim. The images are illustrations of each size."), taken
// from pages.mjs buildingsSection at build time. The build stops if either is gone.
const liveNotes = (p) => { const m = p.buildingsSection().match(/<p class="note cards__price">([^<]*)<\/p><p class="note">(Shown in Pewter Gray with a black roof and trim\. The images are illustrations of each size\.)<\/p><\/div><\/section>$/);
  if (!m || !m[1].startsWith(PRICE_LINE) || !m[1].includes(`Prices effective ${PRICE_DATE}.`)) throw new Error('round 17: live sizes notes not found');
  // Round 23 S3: a search can answer with a one-door or a three-door building, so the drafts' line says "the doors on its card"
  const DOORS = 'Building only covers the size shown, its two garage doors, one walk-in door, delivery and install.';
  if (m[1].split(DOORS).length !== 2) throw new Error('round 23: live doors sentence not found once');
  m[1] = m[1].replace(DOORS, () => 'Building only covers the size shown, the doors on its card, delivery and install.');
  // Round 24 S5: a search can put a layout picture of another colour in the row, so the drafts' line says which pictures
  const SHOWN = 'Shown in Pewter Gray with a black roof and trim.';
  if (m[2].split(SHOWN).length !== 2) throw new Error('round 24: live Pewter Gray sentence not found once');
  m[2] = m[2].replace(SHOWN, () => 'Standard sizes are shown in Pewter Gray with a black roof and trim.');
  return `<div class="hv-pr__notes"><p class="note cards__price" id="prices-note">${m[1]}</p><p class="note">${m[2]}</p></div>`; };
// Round 18 E5: in the live section's order and words: the cards, "Need a different size?", "Show all 9 sizes", the small print
// (Draft 3 adds what each price covers, over the small print)
const railBlock = (p, { kicker = '', row = '', sub = '' } = {}) => { const n = BY_AREA.length;
  return `${kicker}<div class="cards hv-prail" data-hv-rail-track data-hv-count="${n}"${row ? ` data-hv-row="${row}"` : ''} role="region" aria-label="Our ${n} standard buildings, scroll sideways for more">${BY_AREA.map((s) => productCard(p, s, true)).join('')}</div>
${askRow(p)}
<div class="hv-pr__row">${priceFold()}</div>
${liveNotes(p)}`; };
// Round 16: the live sizes section's own heading and lead, word for word (pages.mjs buildingsSection)
const liveSizesHead = (p) => { const m = p.buildingsSection().match(/<div class="eyebrow">Our buildings<\/div><h2>([^]*?)<\/h2><\/div><p class="lead">([^<]*)<\/p>/); if (!m) throw new Error('round 16: live sizes heading not found'); return { h: m[1], lead: m[2] }; };
// Pages 1 and 2: the rail as its own section, under the live heading the owner kept ("Our buildings / Pick a building. See both prices.")
const rail13 = (p) => { const n = BY_AREA.length, lv = liveSizesHead(p);
  return `<section class="sec sec--dark2 hv-pr" id="sizes"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Our buildings</div><h2>${lv.h}</h2></div></div>
<div class="hv-rail__hd"><p class="lead hv-rail__lead${rv}">${lv.lead}</p>${railArrows}</div>
${railBlock(p)}</div></section>`; };
// Page 3: one object, on white. Round 18: the row is the answer. The search, one answer line under it (aria-live), then the rail
// of the live product cards: a size typed glides the rail to that building's own card and marks it (hv10.js, mkRow); a priced
// size with no card of its own gets a card of the same markup for as long as it is searched. Under the rail: what each price
// covers, the live small print (shown), the price list folded, and the live "Need a different size?" card.
// Round 18 D3: the nine standard sizes at a glance, in size order, between the search and the row. Each chip is the start of its
// card's own size name (width × length; the card's name adds the wall height, carried in the chip's label). A chip searches its
// size exactly as typing it would. Phones wrap them (two rows at 390), never a hidden sideways scroll.
const sizeStrip = (id) => `<div class="hv-st__strip" data-hv-strip="${id}" role="group" aria-label="Our ${BY_AREA.length} standard sizes">${BY_AREA.map((s) =>
  `<button type="button" class="hv-chip hv-sz n" data-hv-fill="${s.w}x${s.l}x${s.h}" data-hv-for="${id}" data-hv-href="/steel-buildings/${s.slug}/" aria-label="${s.w}×${s.l}×${s.h} ${esc(s.label)}">${s.w}×${s.l}</button>`).join('')}</div>`;
// Round 19 A1: one answer bar directly above the cards: the answer (at rest, the live lead's first sentence and how to see
// more), the price button for exactly the size searched (none at rest), and the position control. Same height in every state.
// Round 20 B1: the live heading and its lead are back above the bar, so at rest the bar only says what to do (phones: in the
// button's place, beside the arrows).
const ansBar = (id) => {
  return `<div class="hv-ab" data-hv-ans="${id}"><div class="hv-ab__txt"><p class="hv-ab__rest"><span class="hv-ab__sw">Swipe for more.</span><span class="hv-ab__sc">Use the arrows for more.</span></p><p class="hv-st__say" data-hv-say aria-live="polite"></p></div><button type="button" class="btn hv-ab__go" data-hv-abgo hidden>Price this building ${ARROW}</button>${railArrows}</div>`; };
// Round 19 A4: heading and lead on the left, the search, its hint and the nine sizes on the right (one column on phones); then
// the answer bar and the row; under the row the live sizes heading and lead (word for word) open "What each price covers".
const story3 = (p) => { const n = BY_AREA.length, lv = liveSizesHead(p);
  return `<section class="sec hv-st hv-pr" id="sizes" data-hv-r10><div class="wrap"><div class="hv-st__top"><div class="hv-st__tool"><div class="hv-st__hd">${PM_HEAD}<p class="lead">Type a size, or pick one of our ${n} buildings below. Each shows its price on its own and with our slab.</p>
<p class="hv-st__hint">Or type any size, like <span class="n hv-nw">28x36</span> or <span class="n hv-nw">30x50x14</span>. Need a carport? <a class="o" href="/steel-carports/">See our carports</a></p></div>
<div class="hv-st__ask">${finder({ id: 'hv3', variant: 'hero', go: 'See my price', placeholder: 'Like 30x40', hint: HINT3 })}
${sizeStrip('hv3')}</div></div></div>
${spot3()}<div class="hv-st__rail">${subHead(lv)}${ansBar('hv3')}${railBlock(p, { row: 'hv3' })}</div></div></section>`; };
// Round 26a S1-S3: the spotlight. A committed search on Draft 3 opens one answer card between the search and "Our buildings":
// the result panel of Drafts 1 and 2 (resPanel, hv10.js mkPanel: same answers, same words) in its own skin (hv-res--spot).
// It is a <template> (inert, so its picture never loads and it adds nothing to the first paint; without JavaScript there is no
// spotlight) with one live line beside it, and the three views of every priced layout (their own files, labels and alt text).
const VIEWS3 = () => JSON.stringify(Object.fromEntries(PRICED_LAYOUTS.filter((l) => l.views && l.views.length === 3 && l.views.every((v, i) => v.small === l.views[0].small.replace(/-1-640\.webp$/, `-${i + 1}-640.webp`) && existsSync(join(here, '..', 'public', v.small)) && existsSync(join(here, '..', 'public', v.src))))
  .map((l) => [l.views[0].small.replace(/^\/layouts\/|-1-640\.webp$/g, ''), l.views.map((v) => [v.label, v.alt, existsSync(join(here, '..', 'public', v.big)) ? 1 : 0])])
  // the standard sizes' three views (their cover and two more corners), keyed 'c:' + the cover's name
  .concat(SIZES.map((z) => [z, stdViews(z)]).filter(([, vs]) => vs).map(([z, vs]) => [`c:${z.photo}`, vs.map((v) => [v.label, v.alt, 1])]))));
const spot3 = () => { const pn = resPanel({ id: 'hv3', cls: 'hv-res--spot', sizes: '(max-width:767px) calc(100vw - 28px), (max-width:1023px) calc(100vw - 52px), 700px' });
  const a = `<div class="hv-res is-ex hv-res--spot" data-hv-panel="hv3" data-hv-default="${EXAMPLE}"`; if (!pn.startsWith(a)) throw new Error('round 26a: result panel markup changed');
  const t = pn.replace(a, `<div class="hv-res hv-res--spot" data-hv-panel="hv3" data-hv-default="" data-hv-views="${esc(VIEWS3())}" role="region" aria-label="Your building" hidden`), e = t.indexOf('>') + 1;
  return `<div class="hv-spot"><p class="sr" aria-live="polite" data-hv-spsay></p><template data-hv-spot-tpl>${t.slice(0, e)}<button type="button" class="hv-res__x" data-hv-close aria-label="Close">${IC.close}</button>${t.slice(e)}</template></div>`; };
// Round 20 B1: the live sizes head, complete and word for word (the eyebrow "Our buildings", the heading, its sentence), as a
// compact sub-head right above the answer bar. The heading's line break is the live one; where the heading runs on one line
// (wide screens) the break is not drawn and the space after it reads instead.
const subHead = (lv) => `<div class="hv-st__sub hv-st__sub--top"><div class="hv-st__skh"><div class="eyebrow">Our buildings</div><h3 class="hv-st__rk">${lv.h.replace(/<br>/g, '<br class="hv-br"> ')}</h3></div><p class="hv-st__rl">${lv.lead}</p></div>`;

// ================= Pages =================
// Each draft's own styles: the blocks of homevar.css it uses, as one file (/assets/hv-<page>.css), written by build.mjs.
const PAGE_CSS = { 'home-a': ['find', 'xh', 'q', 'pr', 'lad', 'sp', 'num', 'lay', 'stk', 'slab', 'rv', 'map', 'team', 'fq', 'a'], 'home-c': ['find', 'hc', 'q', 'pr', 'lad', 'sp', 'num', 'lay', 'rv', 'map', 'team', 'tl', 'fq'], 'home-e': ['find', 'xh', 'q', 'pr', 'lad', 'sp', 'inc', 'num', 'lay', 'stk', 'slab', 'rv', 'map', 'team', 'fq', 'e'],
  // Round 9: A's blocks, then the hero's own (hv-hp for the photo) and h9 (the hero line with the phone, the rail at 360 and below)
  'hero-picture': ['find', 'xh', 'q', 'pr', 'lad', 'sp', 'num', 'lay', 'stk', 'slab', 'rv', 'map', 'team', 'fq', 'a', 'h9'],
  'hero-photo': ['find', 'hp', 'q', 'pr', 'lad', 'sp', 'num', 'lay', 'stk', 'slab', 'rv', 'map', 'team', 'fq', 'a', 'h9'],
  // Round 10: no "base" (it restyles the hero's Google chip and the closing band); r10base carries what these blocks need.
  // Round 11: none of the blocks that restyle a live section (map, slab), and no numbers or layouts block (those sections are gone).
  'home-1': ['find', 'pr', 'lad', 'inc', 'r10', 'v1', 'r15', 'r15p', 'r16', 'r16a', 'r17', 'r17a', 'r18d', 'r19', 'r20', 'r21', 'r21e', 'r21e1', 'r23b', 'r23b1', 'r24s', 'r24b', 'r24b1', 'r25b', 'r25b1', 'r26s'], 'home-2': ['find', 'pr', 'lad', 'r10', 'v2', 'r15', 'r15p', 'r16', 'r16b', 'r17', 'r17b', 'r18d', 'r19', 'r19b', 'r20', 'r21', 'r21e', 'r21e2', 'r23b', 'r23b2', 'r24s', 'r24b', 'r24b2', 'r25b', 'r25b2', 'r26s'], 'home-3': ['find', 'pr', 'lad', 'inc', 'r10', 'v3', 'r15', 'r15p', 'r16', 'r16c', 'r17', 'r17c', 'r18c', 'r18d', 'r19', 'r19c', 'r20', 'r20c', 'r21', 'r21c', 'r24s', 'r26s', 'r28p'] };
// The FAQ section (pages.mjs) is two columns: a short heading beside a long list. On A and E the office card (call, text,
// directions) goes under the heading, so the left column is not a short block over a tall empty space; on C, which already has
// the office card in its team section, the heading sits above the list instead (hv-faq--stack).
const faqWith = (html, { office = false } = {}) => {
  const at = '</p></div><div class="rv"><div class="faq">';
  if (html.split(at).length !== 2 || !html.startsWith('<section class="sec')) throw new Error('faqWith: FAQ section markup changed');
  html = html.replace('<section class="sec', `<section class="sec hv-faq${office ? '' : ' hv-faq--stack'}`);
  if (!office) return html;
  const lead = /<p class="lead" style="margin-top:18px">Can’t find yours\? Call <a [^>]+>[^<]+<\/a>\. You’ll reach a person\.<\/p>/;
  if (!lead.test(html)) throw new Error('faqWith: FAQ lead changed');
  return html.replace(lead, '<p class="lead" style="margin-top:18px">Can’t find yours? Call, text or stop by. You’ll reach a person.</p>').replace(at, `</p>${officeCard()}</div><div class="rv"><div class="faq">`); };
// One orange on the round-10 pages (home-1/2/3): the finder's quote button keeps the brand orange on hover and when active
// (the older drafts keep their lighter hover shade, so their styles do not change).
const ONE_ORANGE = (n, b) => { if (n !== 'find') return b; const out = b.replace('.hv-o--q:hover{background:#FF7A3D}\n', '').replace('.hv-o--q.is-act{outline:3px solid var(--t1);outline-offset:2px;background:#FF7A3D}', '.hv-o--q.is-act{outline:3px solid var(--t1);outline-offset:2px}'); if (/#FF7A3D/i.test(out)) throw new Error('homevar.css: the find block has another orange shade'); return out; };
// Round 13, on the round-10 pages only (the older drafts keep their styles as they are):
//   - the search dropdown's rules match the dropdown alone (the direct child of the search form), so no other element that
//     happens to carry its class can take its position, height and scrolling (round 12's result card did, and vanished);
//   - the rail's end card is the live "Need a different size?" card with the live styles: the older drafts' two rules that
//     re-spaced it are left out.
//   - round 14: nor the older drafts' extra ring round a rail card holding the focus: the live card's own focus style stays.
const scopeOne = (b, from, to, what) => { const n = b.split(from).length - 1; if (!n) throw new Error(`homevar.css: ${what} not found`); return b.split(from).join(to); };
const R10_FIX = (n, b) => {
  b = ONE_ORANGE(n, b);
  if (n === 'find') { for (const s of ['.hv-pop{', '.hv-pop::after{', '.hv-pop[hidden]{']) b = scopeOne(b, '\n' + s, '\n.hv-find>' + s, s); b = scopeOne(b, '  .hv-pop{', '  .hv-find>.hv-pop{', 'phone dropdown rule');
    if (/(^|[^>])\.hv-pop[{:[]/m.test(b.replace(/\.hv-find>\.hv-pop/g, ''))) throw new Error('homevar.css: an unscoped .hv-pop rule is left'); }
  if (n === 'pr') { b = scopeOne(b, '.hv-prail>.card--ask{justify-content:center;gap:18px}\n', '', 'rail end-card spacing'); b = scopeOne(b, '.hv-prail>.card--ask .btn{margin-top:0}\n', '', 'rail end-card button'); b = scopeOne(b, '.hv-prail>.card:has(:focus-visible){outline:3px solid var(--orange);outline-offset:2px}\n', '', 'rail card focus ring'); }
  return b; };
const cssText = (names) => minifyCSS([names.includes('r10') ? 'r10base' : 'base', ...names].map((n) => { if (!(n in BLOCKS)) throw new Error('homevar.css: no block ' + n); return names.includes('r10') ? R10_FIX(n, BLOCKS[n]) : BLOCKS[n]; }).join(''));
// The two slab thumbnails (trowel, joints) share a row: each column is as wide as its photo's width-to-height ratio, so both
// photos show whole at the same height.
const SLAB_COLS = `@media(min-width:0px){.slab__pair{grid-template-columns:minmax(0,${padRatio('trowel').toFixed(4)}fr) minmax(0,${padRatio('joints').toFixed(4)}fr)}}`;
const HV_CSS = {};
const NEXT_Q = { eyebrow: 'Next step', h: 'Found your size?<br>Get your exact price.', lead: `A few taps, your ZIP and your contact. About 30 seconds. A builder sends your whole number, locked for ${SITE.priceLockMonths} months.`, paper: true, lean: true };
const BAND_BTN = ['#sg-quote', 'See what my building costs'];
// "Six things. One invoice." (pages.mjs), with its button pointing at the quiz on this page.
const stack = (p) => { const h = p.stackSection(); if (h.split('href="/#sg-quote"').length !== 2 || !h.startsWith('<section class="sec stk">')) throw new Error('stack: section markup changed'); return h.replace('href="/#sg-quote"', 'href="#sg-quote"').replace('<section class="sec stk">', '<section class="sec stk hv-stk">'); };
// Draft 3 (owner, Dec 19: "Option b is my winner"): the same section with the six items as a numbered path in the order they
// happen (design, price, slab, building, doors, crew), in two parts, with no icons, beside the 30x40 building picture.
// The heading, lead and buttons are the live section's; the six titles and sentences are BUNDLE_STACK's, word for word.
const PATH_ORDER = ['cube', 'lock', 'slab', 'steel', 'doors', 'truck'];
const pathStack = (p) => { const h = stack(p), a = h.indexOf('<div><ol class="stack">'), z = '</ol></div></div></section>', open = '<section class="sec stk hv-stk"><div class="wrap split split--top"><div class="rv">';
  if (a < 0 || !h.endsWith(z) || !h.startsWith(open) || BUNDLE_STACK.length !== 6) throw new Error('pathStack: section markup changed');
  const its = PATH_ORDER.map((k) => BUNDLE_STACK.find(([x]) => x === k)); if (its.some((x) => !x)) throw new Error('pathStack: item missing');
  const pic = photo('s30x40drive', { sizes: '(max-width:900px) calc(100vw - 36px), 700px' }); if (!pic) throw new Error('pathStack: picture missing');
  const nw = (t) => t.replace(/(\d+-(?:gauge|month)|\d+″ × \d+″)/g, '<span class="hv-pth__nw">$1</span>');
  const li = ([, t, d], i) => `<li><span class="hv-pth__n n">${i + 1}</span><div><b>${nw(t)}</b><p>${nw(d)}</p></div></li>`;
  return `<section class="sec stk hv-pth"><div class="wrap"><div class="hv-pth__hd rv">${h.slice(open.length, a)}<div class="hv-pth__g"><div class="hv-pth__ph rv">${pic}</div><div class="hv-pth__b rv"><p class="hv-pth__lb">Before you order</p><ol>${its.slice(0, 2).map(li).join('')}</ol><p class="hv-pth__lb">The build</p><ol start="3">${its.slice(2).map((x, i) => li(x, i + 2)).join('')}</ol></div></div>
<p class="note hv-pth__note">The picture is an illustration made from our 3D drawings, not a photo of a customer’s job.</p></div></section>`; };
// The financing section (pages.mjs). Its term note ("84 months from $20,100.") is the estimate's rule from SITE.fin (data.mjs:
// "The estimate runs `short` months under `longAt` dollars and `long` months from there up"). Here that rule is written out in
// full once, in a line that is true for every amount, and the note site.js rewrites as the amount changes is kept but hidden.
const fin = (p) => { const F = SITE.fin, usd = (v) => '$' + v.toLocaleString('en-US'), h = p.financeCalc();
  const m = h.match(/<span data-fin-o="tnote">([^<]*)<\/span>/); if (!m || h.split('data-fin-o="tnote"').length !== 2) throw new Error('fin: term note not found');
  need(readFileSync(join(here, 'data.mjs'), 'utf8').includes('`short` months under `longAt` dollars and `long` months from there up.'), 'the financing term rule');
  return h.replace(m[0], `<span data-fin-o="tnote" hidden>${m[1]}</span><span class="hv-fin__tn">Amounts under ${usd(F.longAt)} are estimated over ${F.short} months; ${usd(F.longAt)} and up, over ${F.long}.</span>`); };
export const homeVariations = (p) => {
  WARRANTY_YEARS = need((String(p.WARRANTY).match(/^(\d+)-year/) || [])[1], 'warranty years');
  assets(p.WARRANTY);
  if (!MAP_DOTS) { const cm = p.coverageMap(), mi = mapInner(cm); MAP_DOTS = mapDots(cm); MAP_SVG = mi.inner; ASSETS.map = JSON.stringify({ svg: MAP_SVG, dots: MAP_DOTS }); ASSETS.mv = hash(ASSETS.map); ASSETS.mapSvg = mapPicture(mi.open, MAP_SVG); ASSETS.msv = hash(ASSETS.mapSvg); }
  for (const [slug, names] of Object.entries(PAGE_CSS)) HV_CSS[slug] = cssText(names) + (names.includes('slab') ? SLAB_COLS : '');
  const common = { noindex: true, ld: [], desc: 'Preview of a home page draft for Southern Garage Co. Not linked from the site.' };
  const band = () => p.ctaBand(undefined, CTA_LINE, BAND_BTN);
  const pages = [
    { ...common, path: '/preview/home-a/', quiz: true, post: finish(inHead(PRELOAD_FULL), mapPost, sentence, fastPaint('home-a')), title: 'Home draft A: Find your size | Southern Garage Co.',
      body: `${heroA(p)}
${quoteSection(NEXT_Q)}
${productRail(p)}${ladderSection({ dark: false })}${slabPair(p.slabSection())}${reviewsSection(p)}${numbers()}${layoutsRail({ h: 'Want more doors?<br>A lean-to? It’s priced.' })}${stack(p)}${p.coverageMap()}${fin(p)}${faqWith(p.faqSection(), { office: true })}${band()}${script()}` },
    { ...common, path: '/preview/home-c/', quiz: true, post: finish(inHead(PRELOAD_C), mapPost, sentence, fastPaint('home-c')), title: 'Home draft C: One crew, one invoice | Southern Garage Co.',
      body: `${heroC(p)}
${quoteSection({ eyebrow: 'Your number', h: 'Tell us the size and where.<br>A builder prices it.', lead: 'About 30 seconds. A builder sends your price for the slab and the steel.', paper: true })}
${productRail(p)}${ladderSection({ dark: false })}${reviewsSection(p)}${numbers()}${p.localBar()}${p.coverageMap({ eyebrow: 'Where we build', h: `${SITE.city} is home.<br>We install in ${STATES.length} states.`, lead: 'Pick your state for local wind, soil and permit notes, or type your ZIP and we’ll tell you straight, yes or no.' })}${teamBand()}${timeline({ dark: true, fig: true })}${layoutsRail()}${fin(p)}${faqWith(p.faqSection())}${band()}${script()}` },
    { ...common, path: '/preview/home-e/', quiz: true, post: finish(inHead(PRELOAD_FULL), mapPost, sentence, fastPaint('home-e')), title: 'Home draft E: See your price | Southern Garage Co.',
      body: `${heroFull({ cls: 'hv-xh--e', copy: `<h1>See your price. <span class="o">Slab and all.</span></h1>
<p class="lead">Type a size like 30x40. See the price for the building, and with the slab our own crew pours. Then get your exact number in writing, locked for ${SITE.priceLockMonths} months.</p>
${finder({ id: 'hve', variant: 'hero', go: 'See my price', chips: true, placeholder: 'Like 30x40' })}
<p class="hv-xh__alt"><a class="o" href="#sg-quote">Not sure of the size? Answer a few quick questions</a></p>
${proofRow(p)}` })}
${quoteSection(NEXT_Q)}
${productRail(p)}${reviewsSection(p)}${ladderSection({ inc: true })}${slabPair(p.slabSection())}${numbers({ paper: true })}${layoutsRail()}${stack(p)}${p.coverageMap()}${fin(p)}${faqWith(p.faqSection(FAQ_E(p.WARRANTY), true, 'The questions people ask before they buy.'), { office: true })}${band()}${script()}` },
    // Round 9: the two candidates for the final home page, Home A below the hero, each with its own hero
    ...[['hero-picture', 'Home hero: new-style picture', heroPicture, PRELOAD_PICTURE], ['hero-photo', 'Home hero: real photo', heroPhoto, PRELOAD_PHOTO]].map(([slug, name, hero, pre]) => ({ ...common, path: `/preview/${slug}/`, quiz: true, post: finish(inHead(pre), mapPost, sentence, fastPaint(slug)), title: `${name} | Southern Garage Co.`,
      body: `${hero(p)}
${quoteSection(NEXT_Q)}
${productRail(p, { ask: ASK9 })}${ladderSection({ dark: false })}${slabPair(p.slabSection())}${reviewsSection(p)}${numbers()}${layoutsRail({ h: 'Want more doors?<br>A lean-to? It’s priced.' })}${stack(p)}${p.coverageMap()}${fin(p)}${faqWith(p.faqSection(), { office: true })}${band()}${script()}` })),
  ];
  // Rounds 10 and 11: three home pages on the live hero (see "Round 10" above). Every section of the live home is on each, in
  // its live markup; the product rail stands where the live size grid is, and the price list follows it.
  // 15d — owner approved Dec 15 2026: three repeated lines hidden on phones, drafts only. Two of them need a hook in the draft's
  // copy of the live hero (the live page's markup is not touched): the lead's first sentence and the repeated part of the quiz
  // card's sub-line each get a span, hidden at <= 767px by the h15c block (HERO_15C). Same words everywhere; >= 768px nothing changes.
  const HERO_15D = (h) => {
    const one = (s, a, b, what) => { if (s.split(a).length !== 2) throw new Error('homevar 15d: ' + what + ' not found'); return s.replace(a, () => b); };
    h = one(h, '<p class="lead">Garages, shops, barns and carports. Slab,', '<p class="lead"><span class="hv-l1">Garages, shops, barns and carports. </span>Slab,', 'hero lead');
    const rest = ` · a builder sends your price in writing · locked ${SITE.priceLockMonths} months`;
    return one(h, `<p class="qsub">About 30 seconds${rest}</p>`, `<p class="qsub">About 30 seconds<span class="hv-qs2">${rest}</span></p>`, 'quiz sub-line'); };
  const HERO = HERO_15D(p.homeHero());
  // Round 15: two small markup changes in the live sections, on the drafts only: the map's 268 city dots leave the Tab order
  // (they are for the mouse; the state shapes and the "Local pages" links are the keyboard route), and the two text links that
  // ended in a typed "→" get the same drawn arrow as every other link.
  const once = (html, a, b, what) => { if (html.split(a).length !== 2) throw new Error('homevar: ' + what + ' not found'); return html.replace(a, () => b); };
  const tl = (html, words, what) => once(html, `class="o" style="font-weight:800">${words} →</a>`, `class="o hv-tl" style="font-weight:800">${words}${ARROW}</a>`, what);
  const dotsOut = (html) => { let n = 0; const out = html.replace(/<a href="([^"]+)" class="map__city" /g, (m) => { n++; return m.replace('class="map__city" ', 'class="map__city" tabindex="-1" aria-hidden="true" '); }); if (n < 50) throw new Error('homevar: map dots not found'); return out; };
  const L = { rail: rail13(p), reviews: tl(p.reviewsSection(), 'Read all our reviews on Google', 'reviews link'), fin: p.financeCalc(), d3: p.threeD(), lbar: p.localBar(), map: dotsOut(p.coverageMap()), stk: p.stackSection(), slab: p.slabSection(), what: p.whatWeBuild(), builds: tl(p.buildsSection(), 'See every build on Facebook', 'builds link'), posts: p.postsTeaser(), faq: p.faqSection(), band: p.ctaBand() };
  // Round 13: three different arguments after the hero and its proof. Each live section keeps its live markup.
  //   1 · price, then people: the dark price section (an example and what each price covers), the real reviews at once, then
  //       the rail with its price list, then the payments.
  //   2 · the dark base: the numeral band reads as the base of the quiz card; the white price section (steps and an example),
  //       the rail with its price list, the reviews, the payments.
  //   3 · one object: search and rail as one white section, the reviews, the payments.
  // After the payments, as round 12: what we build, how it goes together (the stack and the slab), where we build, the 3D
  // designer, the local bar, recent builds, guides, the FAQ and the closing band.
  const TAIL = ['fin', 'what', 'stk', 'slab', 'map', 'd3', 'lbar', 'builds', 'posts', 'faq', 'band'];
  const ORDER = {
    1: [price1(), 'reviews', 'rail', ...TAIL],
    2: [price2(), 'rail', 'reviews', ...TAIL],
    // Round 28 (owner, Dec 19): Draft 3 shows the six things as a numbered path (pathStack), not the live black-tile list
    3: [story3(p), 'reviews', ...TAIL.map((x) => (x === 'stk' ? pathStack(p) : x))],
  };
  // Round 16: the proof card sits inside the hero's copy column, right after the quiz card (homevar.css r16 places it)
  const END = '</div></div></section>';
  if (!HERO.endsWith(END) || HERO.split('id="sg-quote"').length !== 2) throw new Error('homevar 16: hero end not found');
  const heroWith = (k) => HERO.slice(0, -END.length) + proof(p, k) + END;
  const NAMES = { 1: 'Price, then people', 2: 'The dark base', 3: 'One object' };
  // The head and the funnel's scripts are the live home page's, tag for tag (its description, picture, structured data with
  // the FAQ, site.css, then track, quiz, popup, site and local scripts): only the title, the canonical address and noindex
  // differ, plus the draft's own two files, neither of which can hold anything up: the rules its own first sections need
  // are inline (every rule its own markup uses, so no draft section is ever drawn unstyled, even when the menu's "Sizes &
  // Prices" link is followed at once), and its full stylesheet and script are asked for once the page has loaded and the
  // browser is idle, or sooner when the visitor heads for the drafts' own blocks (PRE, draftAssets).
  const M = p.HOME_META;
  for (const k of [1, 2, 3]) pages.push({ ...common, ld: M.ld, desc: M.desc, ogImage: M.ogImage, path: `/preview/home-${k}/`, quiz: true, post: draftAssets(`home-${k}`, proof(p, k) + ORDER[k].filter((x) => !(x in L) || x === 'rail').map((x) => (x in L ? L[x] : x)).join('')), title: `Home draft ${k}: ${NAMES[k]} | Southern Garage Co.`,
    body: `${heroWith(k)}\n${ORDER[k].map((x) => (x in L ? L[x] : x)).join('')}` });
  // Round 22 F10a (Draft 3 only, nothing visible changes): a live control whose accessible name left out its visible words
  // gets a name that starts with them: the payment sizes ("24×30, 24 by 30 by 10"); the reviews' Google summary link is named
  // by its own words ("Google Reviews 4.8 345+ reviews", its Google mark labelled "Google").
  { const d3 = pages.find((x) => x.path === '/preview/home-3/'); let n = 0;
    d3.body = d3.body.replace(/(data-fin-size="\d+x\d+" aria-pressed="(?:true|false)" aria-label=")(\d+) by (\d+) by (\d+)"/g, (m, a, w, l, h) => { n++; return `${a}${w}×${l}, ${w} by ${l} by ${h}"`; });
    const rs = 'class="rsum__g" href="' + SITE.mapUrl + '" rel="noopener" target="_blank" aria-label="See our reviews on Google"';
    if (n < 5 || d3.body.split(rs).length !== 2) throw new Error('round 22: payment sizes or review summary link not found');
    d3.body = d3.body.replace(rs, rs.replace(' aria-label="See our reviews on Google"', '')); }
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
