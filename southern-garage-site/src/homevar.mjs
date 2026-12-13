// Four home page drafts (/preview/home-a/ to /preview/home-d/) and a team page (/preview/meet-the-team/), for the owner to choose from.
// None of them is in the sitemap (noindex), and the live home page is untouched.
//
// Like the welcome page (src/welcome.mjs), everything new travels with these pages: the styles are inlined from
// src/homevar.css (only the blocks each page uses), the script is /assets/hv.js and the search index is
// /assets/hv-search.json, both written by build.mjs. site.css and site.js are not touched. Every new class starts "hv-".
//
// What is said here and where it comes from (no new claims):
//   - Prices: PRICES (sizes, via priceOf), LAYOUTS and CARPORTS (strings exactly as the owner wrote them), PRICE_INFO.line,
//     and the two effective dates (PRICE_INFO.effective, LAYOUT_PRICE.effective). Nothing is rounded, added up or "from".
//   - Numbers band: STATES.length, town pages with sourced permit rules (towndata.json), LAYOUTS with a price, RATING (Google),
//     SITE.priceLockMonths, SITE.deliveryWeeks and the warranty line the town pages already carry (WARRANTY in pages.mjs).
//   - "Family owned": the owner's own description (see welcome.mjs). "You talk to a person", "No call centers", "Building
//     Experts", one crew / one invoice, the slab spec, the process steps: About, Home, Concrete pages, the popup and STEPS.
//   - People: only from TEAM in src/team.mjs, which is empty until the owner sends a real roster.
//   - Hours: SITE.hours, the line the footer and Contact page already show (still marked unverified in data.mjs).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE, PHOTOS, TYPES, SIZES, STATES, PRICES, PRICE_INFO, LAYOUTS, LAYOUT_GROUPS, LAYOUT_PRICE, CARPORTS, POSTS, BARN_LAYOUT } from './data.mjs';
import { esc, num, ARROW, quizCard, priceOf, PRICE_DATE } from './lib.mjs';
import { PLACES, heroSpots } from './local.mjs';
import { RATING } from './proof.mjs';
import { MAP } from './usmap.mjs';
import { TEAM, teamCards } from './team.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const rv = ' rv';

// ---------- Styles: one file, cut into named blocks. Each page inlines only the blocks it uses. ----------
// Guard (same idea as tools/css-guard.mjs): every class this file styles must start with "hv-" or be one of the
// shared classes below, which it only ever touches inside an hv- block.
const SHARED = new Set(['btn', 'btn--ghost', 'btn--sm', 'btn--lg', 'n', 'x', 'o', 'sr', 'rv', 'in', 'eyebrow', 'lead', 'gchip', 'sgq', 'qcard', 'stars', 'g', 'hero', 'hero__copy', 'hero__tag', 'hero__media', 'hdr__bar', 'hdr__cta', 'hdr__tel', 'is-on', 'is-act', 'is-open', 'is-shut', 'is-hit', 'checks', 'note', 'sec', 'wrap', 'sh']);
const CSS_SRC = readFileSync(join(here, 'homevar.css'), 'utf8');
{
  const bad = [];
  const clean = CSS_SRC.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of clean.matchAll(/([^{}]+)\{/g)) {
    const sel = m[1].trim(); if (!sel || sel.startsWith('@') || /^(from|to|\d+%)/.test(sel)) continue;
    for (const c of sel.replace(/url\([^)]*\)|"[^"]*"|'[^']*'/g, '').matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) if (!c[1].startsWith('hv-') && !SHARED.has(c[1])) bad.push(`${c[1]} in "${sel.slice(0, 80)}"`);
  }
  if (bad.length) throw new Error('homevar.css styles classes outside the hv- namespace:\n  ' + [...new Set(bad)].join('\n  '));
}
const BLOCKS = Object.fromEntries(CSS_SRC.split(/\/\*@(\w+)\*\//).slice(1).reduce((a, x, i, arr) => (i % 2 ? a : [...a, [x, arr[i + 1]]]), []));
const css = (...names) => `<style>${['base', ...names].map((n) => { if (!(n in BLOCKS)) throw new Error('homevar.css: no block ' + n); return BLOCKS[n]; }).join('').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '\n').trim()}</style>`;
const JS_SRC = readFileSync(join(here, 'homevar.js'), 'utf8');
const script = '<script src="/assets/hv.js" defer></script>';

// ---------- Small helpers ----------
const S = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
const IC = {
  search: `<svg ${S}><circle cx="10.5" cy="10.5" r="6.5"/><path d="M20 20l-4.6-4.6"/></svg>`,
  close: `<svg ${S} stroke-width="2.6"><path d="M6 6l12 12M18 6L6 18"/></svg>`,
  phone: `<svg ${S}><path d="M5 4h3.5l1.6 4.2-2.2 1.5a11 11 0 006.4 6.4l1.5-2.2L20 15.5V19a1.5 1.5 0 01-1.6 1.5C10.6 20 4 13.4 3.5 5.6A1.5 1.5 0 015 4z"/></svg>`,
  text: `<svg ${S}><path d="M4 5h16v11H9l-5 4z"/></svg>`,
  pin: `<svg ${S}><path d="M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.4"/></svg>`,
  garage: `<svg ${S}><path d="M3 20V9l9-5 9 5v11"/><path d="M7 20v-8h10v8M7 15h10"/></svg>`,
  shop: `<svg ${S}><path d="M14.5 6.5a4 4 0 00-5.4 5L4 16.6 7.4 20l5.1-5.1a4 4 0 005-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/></svg>`,
  barn: `<svg ${S}><path d="M3 20v-9l4-5h10l4 5v9"/><path d="M3 11h18M9 20v-5h6v5"/></svg>`,
  carport: `<svg ${S}><path d="M2 10l10-6 10 6"/><path d="M5 9v11M19 9v11"/><path d="M8 18h8M9.5 18v-2.5h5V18"/></svg>`,
  rv: `<svg ${S}><path d="M3 16V7h13l4 4v5"/><path d="M3 16h18M7 10h4"/><circle cx="7.5" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/></svg>`,
  biz: `<svg ${S}><path d="M4 20V7l8-3 8 3v13"/><path d="M9 20v-5h6v5M8 10h2M14 10h2"/></svg>`,
};
const XS = (w, l, h) => `${w}×${l}${h ? `×${h}` : ''}`;
const dateOf = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const LAY_DATE = dateOf(LAYOUT_PRICE.effective);
const PRICE_LINE = PRICE_INFO.line;
const qAttr = (o) => esc(JSON.stringify(o));
const BY_AREA = [...SIZES].filter((s) => PRICES[s.slug]).sort((a, b) => a.w * a.l - b.w * b.l);
const PRICED_LAYOUTS = LAYOUTS.filter((l) => l.prices.length);
const TOWN = JSON.parse(readFileSync(new URL('./towndata.json', import.meta.url), 'utf8'));
// A town page counts only when it carries at least one permit rule read on an official page (the same test the town pages use).
const TOWNS_WITH_RULES = PLACES.filter((p) => (TOWN[p.key] && (TOWN[p.key].facts || []).length)).length;
const OPEN_PHOTO = SIZES.find((s) => s.slug === '30x35');

// ---------- Business hours, read from SITE.hours ("Mon–Fri, 8am–6pm"). No parse, no chip. ----------
const DAY = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const HOURS = (() => {
  const m = String(SITE.hours || '').match(/^(\w{3})\w*\s*[–-]\s*(\w{3})\w*,\s*(\d{1,2})(?::(\d\d))?\s*(am|pm)\s*[–-]\s*(\d{1,2})(?::(\d\d))?\s*(am|pm)$/i);
  if (!m) return null;
  const a = DAY.indexOf(m[1].toLowerCase()), b = DAY.indexOf(m[2].toLowerCase());
  const h24 = (h, mm, ap) => ((+h % 12) + (ap.toLowerCase() === 'pm' ? 12 : 0)) + (+(mm || 0)) / 60;
  if (a < 0 || b < 0) return null;
  const days = []; for (let d = a; ; d = (d + 1) % 7) { days.push(d); if (d === b) break; }
  return { d: days, o: h24(m[3], m[4], m[5]), c: h24(m[6], m[7], m[8]) };
})();
const hoursChip = (cls = '') => (HOURS ? `<p class="hv-open ${cls}" data-hv-hours='${JSON.stringify(HOURS)}'><i aria-hidden="true"></i><span data-hv-hours-t>${esc(SITE.hours)} CT</span></p>` : '');

// ---------- The search field (combobox). One per page. The index is fetched the first time it is used. ----------
const SUGGEST = ['30x40', '40 by 60', '30x50x14', 'Carports', 'Lean-to', 'Huntsville'];
const finder = ({ id, variant, label = 'Search sizes, prices, towns and guides', placeholder = 'Type a size, like 30x40', go = false, chips = false }) =>
  `<div class="hv-find hv-find--${variant}" data-hv-finder="${id}">
<label class="hv-find__lab${variant === 'hero' ? ' sr' : ''}" for="${id}-q">${label}</label>
<div class="hv-find__box">${IC.search}<input id="${id}-q" class="hv-find__in" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}-lb" aria-describedby="${id}-hint" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="${placeholder}"><button type="button" class="hv-find__clr" data-hv-clear aria-label="Clear the search" hidden>${IC.close}</button>${go ? `<button type="button" class="btn hv-find__go" data-hv-go>See prices ${ARROW}</button>` : ''}</div>
<p class="sr" id="${id}-hint">Results show as you type. Use the up and down arrow keys to move through them and Enter to open one.</p>
<div class="hv-pop" data-hv-pop${variant === 'ov' ? '' : ' hidden'}><div class="hv-pop__msg" data-hv-msg></div><div class="hv-pop__lb" role="listbox" id="${id}-lb" aria-label="Search results"></div><p class="hv-pop__foot" data-hv-foot hidden></p></div>
<p class="sr" aria-live="polite" data-hv-live></p>
${chips ? `<p class="hv-find__try"><span>Try</span>${SUGGEST.slice(0, 5).map((s) => `<button type="button" class="hv-chip" data-hv-fill="${esc(s)}">${esc(s)}</button>`).join('')}</p>` : ''}</div>`;

// ---------- Search index: one small JSON file, built from the same data the pages print. ----------
const doorLine = (l) => { const m = Object.fromEntries(l.spec);
  const roll = m['Roll-up doors'] || m['Roll-up door'];
  if (roll && roll !== 'None') return roll;
  if (m['End wall']) return `${m['End wall']} on the end, ${m['Side wall'].split(',')[0]} on the side`;
  if (m['Walk-in doors'] || m['Walk-in door']) return `${m['Walk-in doors'] || m['Walk-in door']} walk-in, no roll-up doors`;
  if (m['Leg height']) return `${m['Leg height']} legs, ${m['Covered area']} covered`;
  return ''; };
const sizeName = (l) => (l.name.match(/^\d+×\d+×\d+(?: or \d+×\d+×\d+)?/) || [XS(l.w, l.l, l.h)])[0];
const GROUP = Object.fromEntries(LAYOUT_GROUPS.map((g) => [g.id, g.nav]));
const layHref = (l, carport) => (carport ? `/steel-carports/#${l.id}` : `/metal-garage-layouts/#${l.id}`);
const KEY_PAGES = [
  ['Sizes & prices', 'All 9 standard sizes with both prices', '/sizes-and-prices/', 'price prices cost list table sizes'],
  ['Layouts with prices', 'Three doors, lean-tos, camper bays, insulated', '/metal-garage-layouts/', 'layout layouts three door lean to camper rv insulated walk in'],
  ['Bundles', 'Slab, steel, doors, delivery and install', '/bundles/', 'bundle bundles package slab concrete'],
  ['Concrete slabs', 'We pour the slab, too', '/concrete-slabs/', 'slab slabs concrete foundation footing pad pour'],
  ['Financing', 'Monthly payments through Hearth', '/financing/', 'financing finance monthly payment payments hearth loan credit'],
  ['How it’s built', 'Frame, panels, slab and install', '/how-its-built/', 'built frame gauge panels steel trusses wind snow specs'],
  ['3D designer', 'Design yours free, see it before you buy', SITE.designToolUrl, 'designer 3d design colors colours'],
  ['Service areas', `The ${STATES.length} states we install in`, '/service-areas/', 'service areas states zip coverage map where install deliver permit permits town towns'],
  ['Contact', `${SITE.phone} · ${SITE.street}, ${SITE.city}`, '/contact/', 'contact call phone text address hours office'],
  ['About', 'Who we are and how we work', '/about/', 'about company family'],
  ['Kit or installed', 'What a kit price leaves out', '/steel-garage-kits/', 'kit kits diy'],
  ['Guides', 'Plain-English steel building guides', '/blog/', 'blog guides articles'],
];
export const searchIndex = () => JSON.stringify({
  pd: PRICE_DATE, ld: LAY_DATE, line: PRICE_LINE, tel: SITE.phone, telHref: SITE.phoneHref,
  q: SUGGEST,
  // standard sizes: w, l, h, label, doors, building only, building + slab, slug, thumb
  s: BY_AREA.map((s) => { const p = priceOf(s.slug); return [s.w, s.l, s.h, s.label, s.doors, p.only, p.slab, s.slug, PHOTOS[s.photo].small]; }),
  // layouts and carports: w, l, h, size name, kicker, doors, [[label, price]], href, thumb, carport?, words
  y: [...PRICED_LAYOUTS.map((l) => [l.w, l.l, l.h, sizeName(l), l.kicker, doorLine(l), l.prices, layHref(l), l.views[0].small, 0, `${l.name} ${GROUP[l.group] || ''} garage building ${l.pitch}`]),
    ...CARPORTS.filter((c) => c.prices.length).map((c) => [c.w, c.l, c.h, XS(c.w, c.l, c.h), c.kicker, doorLine(c), c.prices, layHref(c, true), c.views[0].small, 1, `${c.name} carport carports cover open`])],
  // pages: group, title, line, href, words. t types · k pages · c towns · s states · b guides
  g: [...TYPES.map((t) => ['t', t.name, t.blurb, `/${t.slug}/`, `${t.short} ${t.lead}`]),
    ...KEY_PAGES.map(([n, d, h, k]) => ['k', n, d, h, k]),
    ...STATES.map((s) => ['s', `Steel buildings in ${s.name}`, `${s.ab} · state guide`, `/steel-buildings/${s.slug}/`, `${s.name} ${s.ab}`]),
    ...PLACES.map((p) => ['c', `${p.name}, ${p.ab}`, p.countyShort, p.path, `${p.state.name}`]),
    ...POSTS.map((p) => ['b', p.title.replace(/^./, (c) => c.toUpperCase()), `${p.read} min read`, `/blog/${p.slug}/`, `${p.seo} ${p.desc}`])],
});
export const hvAssets = () => ({ 'hv.js': JS_SRC, 'hv-search.json': searchIndex() });

// ---------- Priced layout card (rail and grid) ----------
const layCard = (l, carport = false, eager = false) => { const v = l.views[0], sn = sizeName(l);
  return `<article class="hv-lc" data-hv-g="${carport ? 'carport' : l.group}"><a class="hv-lc__ph" href="${layHref(l, carport)}" tabindex="-1" aria-hidden="true"><img src="${v.small}" srcset="${v.small} 640w, ${v.src} 1280w" sizes="(max-width:700px) 86vw, (max-width:1100px) 46vw, 380px" width="640" height="360" alt="" ${eager ? '' : 'loading="lazy" '}decoding="async"><span class="hv-lc__ill">Illustration</span></a>
<div class="hv-lc__bd"><p class="hv-lc__k">${carport ? 'Carport' : esc(GROUP[l.group] || 'Layout')}<span>${esc(l.kicker)}</span></p><h3 class="hv-lc__sz n${sn.length > 9 ? ' hv-lc__sz--2' : ''}"><a href="${layHref(l, carport)}">${sn}<span class="sr">: ${esc(l.name)}</span></a></h3><p class="hv-lc__dr">${doorLine(l)}</p>
<ul class="hv-lc__pr">${l.prices.map(([k, p]) => `<li><span>${k || (carport ? 'Carport only' : 'Building only')}</span><b class="n">${p}</b><i>+ tax</i></li>`).join('')}</ul>
<div class="hv-lc__act"><button type="button" class="btn btn--sm" data-hv-quote="${qAttr({ size: `${l.w}x${l.l}x${l.h}`, ...(carport ? { building_type: 'Carport' } : {}) })}">Price it ${ARROW}</button><a class="hv-lc__more" href="${layHref(l, carport)}">${carport ? 'See the carport' : 'See the layout'}</a></div></div></article>`; };
const layFoot = () => `<p class="note hv-lay__foot">${PRICE_LINE} Layout and carport prices are for the building only, delivered and installed, plus tax. The concrete slab is a separate line on your written quote. Effective ${LAY_DATE}. The pictures are illustrations made from our 3D drawings, not photos of a customer’s job.</p>`;

// B: every layout and carport, with a filter by kind. Without JavaScript all of them show.
const layoutsGrid = () => { const groups = [...LAYOUT_GROUPS.map((g) => [g.id, g.nav, PRICED_LAYOUTS.filter((l) => l.group === g.id).length]), ['carport', 'Carports', CARPORTS.length]];
  const all = PRICED_LAYOUTS.length + CARPORTS.length;
  return `<section class="sec hv-lay" id="layouts"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">Layouts with prices</div><h2>Every layout,<br>with its price.</h2></div><p class="lead">${PRICED_LAYOUTS.length} layouts and ${CARPORTS.length} carports from our own 3D drawings, each with its typical price, delivered and installed.</p></div>
<div class="hv-flt${rv}" role="group" aria-label="Show a kind of layout"><button type="button" class="hv-flt__b" data-hv-filter="" aria-pressed="true">All <span class="n">${all}</span></button>${groups.map(([id, n, c]) => `<button type="button" class="hv-flt__b" data-hv-filter="${id}" aria-pressed="false">${n} <span class="n">${c}</span></button>`).join('')}</div>
<div class="hv-lgrid hv-lgrid--cut" data-hv-lgrid>${PRICED_LAYOUTS.map((l) => layCard(l)).join('')}${CARPORTS.map((c) => layCard(c, true)).join('')}</div>
<noscript><style>.hv-lgrid--cut .hv-lc{display:flex!important}.hv-lgrid__more{display:none}</style></noscript><p class="hv-lgrid__more"><button type="button" class="btn btn--ghost" data-hv-lmore>Show all ${all}</button></p>${layFoot()}</div></section>`; };

// C and A: one of each kind, side by side, swipeable. The arrows only appear where they help.
const RAIL = ['three-door-30x50', 'lean-to-30x40', 'camper-bay-30x50', 'three-door-40x60', 'one-door-26x30', 'insulated-30x50', 'walk-in-30x30'];
const layoutsRail = ({ eyebrow = 'Layouts with prices', h = 'Real layouts. Real prices.', lead = `Same steel, laid out ${PRICED_LAYOUTS.length} ways. Each one is drawn from our own 3D design and carries its typical price for the building, delivered and installed.`, id = 'layouts' } = {}) =>
  `<section class="sec sec--dark2 hv-lay hv-lay--rail" id="${id}"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">${eyebrow}</div><h2>${h}</h2></div><div class="hv-rail__nav" data-hv-railnav><button type="button" class="hv-rail__b" data-hv-rail="-1" aria-label="Previous layouts"><svg ${S}><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" class="hv-rail__b" data-hv-rail="1" aria-label="Next layouts"><svg ${S}><path d="M9 5l7 7-7 7"/></svg></button></div></div>
<p class="lead hv-rail__lead${rv}">${lead}</p>
<div class="hv-rail" data-hv-rail-track tabindex="0" role="region" aria-label="Priced layouts, scroll sideways for more">${RAIL.map((id2) => layCard(LAYOUTS.find((l) => l.id === id2))).join('')}${layCard(CARPORTS[0], true)}<a class="hv-rail__all" href="/metal-garage-layouts/"><b class="n">${PRICED_LAYOUTS.length}</b><span>layouts with prices</span><i>See every one ${ARROW}</i></a></div>
${layFoot()}</div></section>`;

// ---------- The 9 standard sizes, each footprint drawn to the same scale on a 10-foot grid ----------
const ladder = ({ head = true } = {}) => `<div class="hv-lad${rv}">${head ? `<div class="hv-lad__h" aria-hidden="true"><span>To scale</span><span>Size</span><span>Building only</span><span>Building + slab</span><span></span></div>` : ''}
<ol>${BY_AREA.map((s) => { const p = priceOf(s.slug);
  return `<li class="hv-lad__r"><span class="hv-lad__fp" style="--w:${s.w};--l:${s.l}" role="img" aria-label="${s.w} by ${s.l} foot plan, drawn to scale"></span><a class="hv-lad__sz" href="/steel-buildings/${s.slug}/"><b class="n">${XS(s.w, s.l, s.h)}</b><span>${s.label} · <span class="n">${num(s.w * s.l)}</span> sq ft</span></a><span class="hv-lad__p hv-lad__p1"><small>Building only</small><b class="n">${p.only}</b></span><span class="hv-lad__p hv-lad__p2"><small>Building + slab</small><b class="n">${p.slab}</b></span><button type="button" class="hv-lad__go" data-hv-quote="${qAttr({ size: `${s.w}x${s.l}x${s.h}` })}" aria-label="Get my exact price for the ${s.w} by ${s.l}">Price it ${ARROW}</button></li>`; }).join('')}</ol>
<p class="hv-lad__tax">Typical installed prices, plus tax. Each grid square is 10′ × 10′.</p></div>`;
const priceFoot = () => `<p class="note">${PRICE_LINE} Every price is plus tax. Building only covers the size shown, its two garage doors, one walk-in door, delivery and install. Building + slab adds the concrete. ${PRICE_INFO.extras} Prices effective ${PRICE_DATE}.</p>`;

// ---------- By the numbers: only figures already in the data, each with what it counts ----------
const numbers = ({ warranty, h = `Family owned in ${SITE.city}.<br>Building in ${STATES.length} states.`, lead = 'Each number below counts something you can check on this site or on our Google listing.', paper = false }) => {
  const wm = String(warranty).match(/^(\d+)-year (.+)$/);
  const [wk, ...wr] = String(SITE.deliveryWeeks).split(/\s+to\s+/);
  const tile = (n, unit, what, href = '', ext = false) => `<${href ? `a href="${href}"${ext ? ' rel="noopener" target="_blank"' : ''}` : 'div'} class="hv-num__t${rv}"><b class="n">${n}${unit ? `<small>${unit}</small>` : ''}</b><span>${what}</span>${href ? `<i aria-hidden="true">${ARROW}</i>` : ''}</${href ? 'a' : 'div'}>`;
  return `<section class="sec hv-num${paper ? ' sec--paper' : ''}" id="numbers"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">By the numbers</div><h2>${h}</h2></div><p class="lead">${lead}</p></div>
<div class="hv-num__grid"><a class="hv-num__big${rv}" href="/service-areas/"><b class="n">${STATES.length}</b><span>states where we deliver and install</span><ul aria-label="The states">${STATES.map((s) => `<li class="n" title="${s.name}">${s.ab}</li>`).join('')}</ul><i>Check your ZIP ${ARROW}</i></a>
${tile(`${RATING.value}<span class="hv-num__star" aria-hidden="true">★</span>`, '', `${RATING.source} rating, from ${RATING.count} reviews`, SITE.mapUrl, true)}
${tile(SITE.priceLockMonths, 'months', 'your price stays locked, in writing')}
${tile(`${wk}–${wr.join('')}`, 'weeks', 'typical delivery')}
${wm ? tile(wm[1], 'years', wm[2].replace(/^./, (c) => c.toUpperCase()).replace('manufacturer-backed', 'manufacturer-backed')) : ''}
${tile(PRICED_LAYOUTS.length, 'layouts', 'published with a typical price', '/metal-garage-layouts/')}
${tile(TOWNS_WITH_RULES, 'town pages', 'with local permit rules, each linked to its official source', '/service-areas/')}</div></div></section>`; };

// ---------- Process: quote, slab, steel, walk-around ----------
const timeline = ({ dark = false } = {}) => `<section class="sec hv-tl${dark ? ' sec--dark2' : ''}" id="process"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">How it goes</div><h2>From quote to walk-around.<br>One crew.</h2></div><p class="lead">You can sit out most of it. Here is each step, and who does it.</p></div>
<ol class="hv-tl__ol">${[
  ['Your quote', `One written number for the slab, the steel, the doors, delivery and install. Locked for ${SITE.priceLockMonths} months.`, 'You and a building expert'],
  ['The slab', '4″ concrete, 3,000 PSI, poured in one piece with an 8″ × 8″ turn-down footing.', 'Our crew'],
  ['The steel', 'Your building is made to order, then delivered and put up on your slab.', 'Our crew', `Typical delivery is ${SITE.deliveryWeeks} weeks.`],
  ['The walk-around', 'We walk it with you before we leave.', 'Our crew and you'],
].map(([h, p, who, flag], i) => `<li class="hv-tl__s${rv}"><span class="hv-tl__n n" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><h3>${h}</h3><p>${p}</p>${flag ? `<p class="hv-tl__flag">${flag}</p>` : ''}<small>${who}</small></li>`).join('')}</ol></div></section>`;

// ---------- Who you'll talk to. People only from TEAM (src/team.mjs); with no one listed, the office and the line. ----------
const AL_SVG = (() => { const d = MAP.states.AL.d, pts = [...d.matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)].map((m) => [+m[1], +m[2]]).filter(([x, y]) => x > 600);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs) - 6, y0 = Math.min(...ys) - 6, w = Math.max(...xs) - x0 + 6, h = Math.max(...ys) - y0 + 6;
  return `<svg class="hv-office__al" viewBox="${x0.toFixed(1)} ${y0.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}" role="img" aria-label="Alabama, with ${SITE.city} marked"><path d="${d}"/><circle class="hv-office__ring" cx="${MAP.hq[0]}" cy="${MAP.hq[1]}" r="9"/><circle cx="${MAP.hq[0]}" cy="${MAP.hq[1]}" r="4.5"/></svg>`; })();
const officeCard = () => `<aside class="hv-office${rv}" aria-label="Our office"><div class="hv-office__top">${AL_SVG}<div><p class="hv-office__k">Home base</p><p class="hv-office__nm">${SITE.name}</p><address>${SITE.street}<br>${SITE.city}, ${SITE.region} ${SITE.zip}</address></div></div>
${hoursChip()}
<a class="btn hv-office__call" href="${SITE.phoneHref}">${IC.phone}Call ${SITE.phone}</a>
<div class="hv-office__row"><a class="btn btn--ghost btn--sm" href="${SITE.smsHref}">${IC.text}Text us</a><a class="btn btn--ghost btn--sm" href="${SITE.mapUrl}" rel="noopener" target="_blank">${IC.pin}Directions</a></div></aside>`;
const CALL_STEPS = [
  ['You talk to a person.', 'Someone who knows steel buildings and your area. Not a call center.'],
  ['Tell us the size and your ZIP.', 'Or send us your 3D design. Either works.'],
  ['You get one number, in writing.', `Slab, steel, delivery and install, priced for where it goes and locked for ${SITE.priceLockMonths} months.`],
];
const teamBand = ({ h = 'You’ll reach a person,<br>not a call center.', eyebrow = 'Who you’ll talk to', id = 'team', paper = true } = {}) => { const people = teamCards(TEAM);
  return `<section class="sec hv-team${paper ? ' sec--paper' : ''}" id="${id}"><div class="wrap"><div class="hv-team__grid"><div class="hv-team__copy"><div class="${rv.trim()}"><div class="eyebrow">${eyebrow}</div><h2>${h}</h2><p class="lead">Our <b>Building Experts</b> answer the phone and the quote form. Ask anything. No pressure, and no harm if the number just sits in a drawer.</p></div>
${people}<div class="hv-call${rv}"><p class="hv-call__h">What happens when you call</p><ol>${CALL_STEPS.map(([b, p], i) => `<li><span class="n" aria-hidden="true">${i + 1}</span><p><b>${b}</b> ${p}</p></li>`).join('')}</ol></div></div>
${officeCard()}</div></div></section>`; };

// ---------- A section that holds the quiz, for pages whose hero does not ----------
const quoteSection = ({ eyebrow, h, lead, checks, id = 'quote', paper = false, picked = false }) => `<section class="sec hv-q${paper ? ' sec--paper' : ''}" id="${id}"><div class="wrap hv-q__grid"><div class="hv-q__copy${rv}"><div class="eyebrow">${eyebrow}</div><h2>${h}</h2>${picked ? '<p class="hv-q__picked" data-hv-picked hidden><span>You picked</span><b data-hv-picked-t></b><a href="#top">Change</a></p>' : ''}<p class="lead">${lead}</p>
<ul class="checks">${checks.map((c) => `<li><span>${c}</span></li>`).join('')}</ul><p class="hv-q__call">Rather talk? <a class="o" href="${SITE.phoneHref}">Call ${SITE.phone}</a>. You’ll reach a person.</p></div><div class="hv-q__card">${quizCard()}</div></div></section>`;
const QUIZ_CHECKS = ['<b>Slab, steel, delivery and install</b> on one invoice.', '<b>Priced for your ZIP,</b> sent in writing by a builder.', `<b>Locked for ${SITE.priceLockMonths} months.</b> The number doesn’t move.`];

const gchip = (p, cls = '') => `<a class="gchip ${cls}" href="${SITE.mapUrl}" rel="noopener" target="_blank" aria-label="Rated ${RATING.value} on Google from ${RATING.count} reviews">${p.GLOGO}<b class="n">${RATING.value}</b><span class="stars">${p.STAR.repeat(5)}</span><small>${RATING.count} Google reviews</small></a>`;
const heroImg = (sizes, cls = '') => `<img class="${cls}" src="/covers/hero-1600.webp" srcset="${PHOTOS.hero.wide} 800w, /covers/hero-1600.webp 1600w" sizes="${sizes}" width="1600" height="1000" alt="${esc(PHOTOS.hero.alt)}" fetchpriority="high">`;
const OPEN_P = priceOf(OPEN_PHOTO.slug);

// =============== A: Find your size ===============
const heroA = (p) => `<section class="hv-ha" id="top"><div class="wrap hv-ha__grid"><div class="hv-ha__copy">
<p class="hv-kick"><span>Real prices, on the page</span></p>
<h1>What will your building <span class="o">really cost?</span></h1>
<p class="lead">Type a width and length, like 30x40. You will see the typical price for the building, and with the slab, before you talk to anyone.</p>
${finder({ id: 'hva', variant: 'hero', go: true, chips: true, placeholder: 'Size, like 30x40' })}
<p class="hv-ha__fine">${BY_AREA.length} standard sizes, ${PRICED_LAYOUTS.length} layouts and ${CARPORTS.length} carports, each with its price. Plus tax.</p></div>
<figure class="hv-ha__fig">${heroImg('(max-width:900px) 100vw, 48vw')}<a class="hv-tag" href="/steel-buildings/${OPEN_PHOTO.slug}/"><span class="hv-tag__k">Shown: <b class="n">${OPEN_PHOTO.w}′ × ${OPEN_PHOTO.l}′ × ${OPEN_PHOTO.h}′</b></span><span class="hv-tag__p"><small>Building only</small><b class="n">${OPEN_P.only}</b></span><span class="hv-tag__p"><small>With the slab</small><b class="n">${OPEN_P.slab}</b></span><span class="hv-tag__f">Plus tax · See this size ${ARROW}</span></a></figure></div></section>`;

// =============== B: Real prices first (the home hero, with the quiz) ===============
const heroB = (p) => `<section class="hero" id="top"><div class="hero__media"><picture><source media="(max-width:900px)" srcset="${PHOTOS.hero.wide} 800w, /covers/hero-1600.webp 1600w" sizes="100vw"><img src="${PHOTOS.hero.src}" srcset="${PHOTOS.hero.small} 700w, ${PHOTOS.hero.src} 1400w" sizes="60vw" alt="${esc(PHOTOS.hero.alt)}" width="1400" height="1400" fetchpriority="high"></picture><a class="hero__tag" href="/steel-buildings/${OPEN_PHOTO.slug}/"><b class="n">${OPEN_PHOTO.w}′ × ${OPEN_PHOTO.l}′ × ${OPEN_PHOTO.h}′</b><span><span class="n">${OPEN_P.only}</span> building only · <span class="n">${OPEN_P.slab}</span> with the slab, plus tax</span><i>See this size ${ARROW}</i></a>${heroSpots()}<span class="seal" aria-hidden="true"><svg viewBox="0 0 120 120"><defs><path id="seal-c" d="M60 60m-45 0a45 45 0 1 1 90 0a45 45 0 1 1-90 0"/></defs><text><textPath href="#seal-c" textLength="276">AMERICAN STEEL BUILDERS · CLANTON, ALABAMA ·</textPath></text></svg><b class="n">${STATES.length}<small>states</small></b></span></div>
<div class="wrap hero__grid"><div class="hero__copy">${gchip(p)}
<h1>Real prices, <span class="o">before you call.</span></h1>
<p class="lead">Every size and layout we build has its typical price on this site. Pick one, then get your exact number in writing, locked for ${SITE.priceLockMonths} months.</p>${quizCard()}</div></div></section>`;
const bandB = () => `<section class="hv-band" aria-label="Find a size and its price"><div class="wrap hv-band__in"><p class="hv-band__say"><b>Know your size?</b><span>Type it and see the price.</span></p>${finder({ id: 'hvb', variant: 'band', label: 'Search sizes, prices, towns and guides', placeholder: '30x40, 40 by 60, carport…' })}</div></section>`;

// =============== C: One crew, one invoice ===============
const heroC = (p) => `<section class="hv-hc" id="top"><div class="wrap hv-hc__grid"><div class="hv-hc__copy">
<p class="hv-kick"><span>Family owned in ${SITE.city}, Alabama</span><span>${STATES.length} states</span></p>
<h1>One crew pours the slab <span class="o">and puts up the steel.</span></h1>
<p class="lead">No concrete contractor to find. No second schedule to line up. Slab, steel, delivery and install come on one invoice, with your price locked in writing for ${SITE.priceLockMonths} months.</p>
<div class="hv-cta"><a class="btn btn--lg" href="#sg-quote">Get my price ${ARROW}</a><a class="btn btn--ghost btn--lg" href="${SITE.phoneHref}">Call ${SITE.phone}</a></div>${gchip(p, 'hv-hc__g')}</div>
<div class="hv-hc__media"><figure class="hv-hc__steel">${heroImg('(max-width:900px) 100vw, 52vw')}<figcaption><span class="n">02</span>The steel<small>A ${OPEN_PHOTO.w}×${OPEN_PHOTO.l}×${OPEN_PHOTO.h}, shown in Pewter Gray</small></figcaption></figure>
<figure class="hv-hc__slab"><img src="/pads/crew-800.webp" srcset="/pads/crew-800.webp 800w, /pads/crew-1600.webp 1600w" sizes="(max-width:900px) 40vw, 230px" width="800" height="853" alt="Southern Garage crew working a formed concrete pad cut into red clay under a blue sky"><figcaption><span class="n">01</span>The slab<small>Job photo, our crew</small></figcaption></figure></div></div></section>`;
const overlayC = () => `<div class="hv-ov" id="hv-ov" role="dialog" aria-modal="true" aria-labelledby="hv-ov-h" hidden data-hv-ov><div class="hv-ov__scrim" data-hv-close></div><div class="hv-ov__panel"><div class="wrap"><div class="hv-ov__top"><h2 id="hv-ov-h">Search sizes, prices and pages</h2><button type="button" class="hv-ov__x" data-hv-close aria-label="Close search">${IC.close}</button></div>
${finder({ id: 'hvc', variant: 'ov', label: 'Type a size, a town or a word', placeholder: '30x40, Huntsville, slab…' })}</div></div></div>`;
const HDR_SEARCH = `<button type="button" class="hv-hs" data-hv-open aria-haspopup="dialog" aria-controls="hv-ov" aria-label="Search sizes, prices and pages" title="Search (press /)">${IC.search}</button>`;
const withHeaderSearch = (html) => { const i = html.indexOf('<div class="hdr__cta">'); if (i < 0) throw new Error('header search: .hdr__cta not found'); const at = i + '<div class="hdr__cta">'.length; return html.slice(0, at) + HDR_SEARCH + html.slice(at); };

// =============== D: Guided path ===============
const TILE_PIC = {
  'steel-garages': ['/covers/s30x35-640.webp', 640, 425, PHOTOS.s30x35.alt],
  'steel-workshops': ['/covers/s30x60x14-640.webp', 640, 425, PHOTOS.s30x60x14.alt],
  'steel-barns': [BARN_LAYOUT.views[0].small, 640, 360, BARN_LAYOUT.views[0].alt],
  'steel-carports': [CARPORTS[0].views[0].small, 640, 360, CARPORTS[0].views[0].alt],
  'commercial-steel-buildings': ['/covers/c40x60x16-charcoal-640.webp', 640, 425, PHOTOS.commercial.alt],
};
const TILE_IC = { 'steel-garages': 'garage', 'steel-workshops': 'shop', 'steel-barns': 'barn', 'steel-carports': 'carport', 'rv-covers': 'rv', 'commercial-steel-buildings': 'biz' };
const heroD = (p) => `<section class="hv-hd" id="top"><div class="wrap"><div class="hv-hd__head"><p class="hv-kick"><span>Start here</span><span>About 30 seconds</span></p><h1>What are you building?</h1><p class="lead">Tap one. A few quick taps and your ZIP, and a builder sends your price in writing, locked for ${SITE.priceLockMonths} months.</p></div>
<ul class="hv-tiles">${TYPES.map((t, i) => { const pic = TILE_PIC[t.slug];
  return `<li><a class="hv-tile${pic ? '' : ' hv-tile--txt'}" href="#sg-quote" data-hv-type="${esc(t.quiz)}" data-hv-type-name="${esc(t.name)}"><span class="hv-tile__ph">${pic ? `<img src="${pic[0]}" width="${pic[1]}" height="${pic[2]}" alt="" ${i < 3 ? '' : 'loading="lazy" '}decoding="async">` : `<span class="hv-tile__ic">${IC[TILE_IC[t.slug]]}</span>`}</span><span class="hv-tile__bd"><b>${t.name}</b><small>${t.blurb}</small></span><i class="hv-tile__go" aria-hidden="true">${ARROW}</i></a></li>`; }).join('')}</ul>
<div class="hv-hd__foot">${gchip(p)}<p>Know the size already? <a class="o" href="#prices">See every size with its price</a></p></div></div></section>`;
const sizesD = () => `<section class="sec hv-sp" id="prices"><div class="wrap"><div class="hv-sp__top"><div class="${rv.trim()}"><div class="eyebrow">Sizes &amp; prices</div><h2>Know the size?<br>Type it.</h2><p class="lead">Every standard size, layout and carport we build has a typical price. Type a size to see it, or scan the list below.</p></div>
<div class="hv-sp__find${rv}">${finder({ id: 'hvd', variant: 'inline', label: 'Find a size, price or page' })}<p class="hv-sp__try">Try <button type="button" class="hv-chip" data-hv-fill="30x40" data-hv-for="hvd">30x40</button><button type="button" class="hv-chip" data-hv-fill="30 x 50 x 14" data-hv-for="hvd">30 x 50 x 14</button><button type="button" class="hv-chip" data-hv-fill="Carport" data-hv-for="hvd">Carport</button></p></div></div>
${ladder()}${priceFoot()}<p class="hv-sp__more${rv}"><a class="btn btn--ghost" href="/metal-garage-layouts/">See ${PRICED_LAYOUTS.length} layouts with prices ${ARROW}</a></p></div></section>`;

// =============== A, section 2 and 3 ===============
const ladderA = () => `<section class="sec sec--dark2 hv-sp hv-sp--a" id="prices"><div class="wrap"><div class="sh${rv}"><div><div class="eyebrow">All ${BY_AREA.length} standard sizes</div><h2>Every size, drawn to scale,<br>with its price.</h2></div><p class="lead">Smallest to largest. Every plan is drawn at the same scale, so you can compare them at a glance.</p></div>${ladder()}${priceFoot()}</div></section>`;

// =============== Team page ===============
const teamHero = () => `<section class="hv-tp" id="top"><div class="wrap hv-tp__in"><nav class="hv-tp__crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span>The people behind your building</span></nav>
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

// ================= Pages =================
export const homeVariations = (p) => {
  const common = { noindex: true, ld: [], desc: 'Preview of a home page draft for Southern Garage Co. Not linked from the site.' };
  const num = () => numbers({ warranty: p.WARRANTY });
  return [
    { ...common, path: '/preview/home-a/', quiz: true, title: 'Home draft A: Find your size | Southern Garage Co.',
      body: `${css('find', 'ha', 'q', 'lad', 'sp', 'num', 'lay')}${heroA(p)}
${quoteSection({ eyebrow: 'Next step', h: 'Found your size?<br>Get it in writing.', lead: `Four taps, a ZIP and your contact. About 30 seconds. A builder sends your whole number, locked for ${SITE.priceLockMonths} months.`, checks: QUIZ_CHECKS, paper: true })}
${ladderA()}${p.reviewsSection()}${num()}${layoutsRail({ h: 'Want more doors?<br>A lean-to? It’s priced.' })}${p.stackSection()}${p.slabSection()}${p.coverageMap()}${p.financeCalc()}${p.faqSection()}${p.ctaBand()}${script}` },
    { ...common, path: '/preview/home-b/', quiz: true, title: 'Home draft B: Real prices first | Southern Garage Co.',
      body: `${css('find', 'band', 'lay', 'hb')}${heroB(p)}${bandB()}${layoutsGrid()}${p.buildingsSection('The 9 standard sizes,<br>with both prices.', `${BY_AREA.length} common sizes, smallest to largest, with the price for the building and the price with the slab. Tap one for its spec sheet.`)}${p.reviewsSection()}${p.stackSection()}${p.financeCalc()}${p.localBar()}${p.coverageMap()}${p.threeD()}${p.faqSection()}${p.ctaBand()}${script}` },
    { ...common, path: '/preview/home-c/', quiz: true, title: 'Home draft C: One crew, one invoice | Southern Garage Co.', post: withHeaderSearch,
      body: `${css('find', 'ov', 'hc', 'num', 'team', 'tl', 'lay', 'q')}${heroC(p)}${num()}${p.localBar()}${p.coverageMap({ eyebrow: 'Where we build', h: `${SITE.city} is home.<br>We install in ${STATES.length} states.`, lead: 'Pick your state for local wind, soil and permit notes, or type your ZIP and we’ll tell you straight, yes or no.' })}${p.reviewsSection()}${teamBand()}${timeline({ dark: true })}${layoutsRail()}
${quoteSection({ eyebrow: 'Your number', h: 'Get your whole number<br>in writing.', lead: 'Tell us what you are building and where. About 30 seconds. A builder sends your price.', checks: QUIZ_CHECKS, paper: true })}${p.faqSection()}${p.ctaBand()}${overlayC()}${script}` },
    { ...common, path: '/preview/home-d/', quiz: true, title: 'Home draft D: Guided path | Southern Garage Co.',
      body: `${css('find', 'hd', 'q', 'lad', 'sp')}${heroD(p)}
${quoteSection({ eyebrow: 'Next', h: 'Next: the size,<br>the timing, your ZIP.', lead: 'We use these to price your building for where it goes. No size yet? Pick “Not sure yet” and we will help you decide.', checks: QUIZ_CHECKS, paper: true, picked: true })}
${p.reviewsSection()}${sizesD()}${p.stackSection()}${p.slabSection()}${p.financeCalc()}${p.coverageMap()}${p.faqSection()}${p.ctaBand()}${script}` },
    { ...common, path: '/preview/meet-the-team/', quiz: false, title: 'The people behind your building (preview) | Southern Garage Co.', desc: 'Preview of the team page for Southern Garage Co. Not linked from the site.',
      body: `${css('tp', 'team', 'tl', 'num')}${teamHero()}${teamBand({ eyebrow: TEAM.length ? 'Our team' : 'Who you’ll talk to', h: TEAM.length ? 'The people you’ll talk to.' : 'You’ll reach a person,<br>not a call center.' })}${howWeWork()}${timeline({ dark: true })}${numbers({ warranty: p.WARRANTY })}${p.reviewsSection()}${p.ctaBand()}${script}` },
  ];
};
