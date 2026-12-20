// Two trust page drafts for the owner to choose from: /preview/reviews/ and /preview/faq/.
// Neither is in the sitemap (noindex), nothing links to them, and every live page is untouched.
//
// Like the home page drafts (src/homevar.mjs), everything new travels with these pages: the styles are inlined from
// src/trust.css (only the blocks each page uses) and the small filter script from src/trust.js. site.css and site.js are
// not touched. Every new class starts "tr-".
//
// What is said here and where it comes from (no new claims):
//   - Reviews: REVIEWS in src/proof.mjs, every one, as that file holds them, drawn with the site's own review card (rcard in
//     pages.mjs). The page only says they are reviews customers left on our Google listing (src/proof.mjs: carried over from the
//     live site, where they mirror the listing); it does not claim they are copied word for word.
//     The rating line is RATING as given, with its source. The Google link is SITE.mapUrl, the link the site already uses for
//     "Read all our reviews on Google". No Review or AggregateRating markup (self-serving review markup breaks Google's rules).
//   - "Mentions" filters: a review counts for a topic only when its own text contains one of the words listed in MENTIONS below.
//     A topic is offered as a filter only when at least two reviews mention it.
//     The cards carry no per-card "Mentions" line (not every review mentions a topic, and the line has to be on all or none).
//   - FAQ: questions the site already answers, read at build time from the FAQPage data of the pages that publish them
//     (and the "quote check" list on /sizes-and-prices/), so an answer changed there changes here. Where an answer is
//     tightened for this page, the exact words replaced are listed beside it, and the build stops if they are not found.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE, PRICE_INFO } from './data.mjs';
import { esc, ARROW, breadcrumbs, crumbLD, faqLD, faqBlock, ctaBand, PRICE_DATE } from './lib.mjs';
import { REVIEWS, RATING } from './proof.mjs';
import { gDeco, CTA_LINE } from './homevar.mjs';

const here = dirname(fileURLToPath(import.meta.url));

// ---------- Styles: one file, cut into named blocks (same guard as homevar.mjs) ----------
const SHARED = new Set(['btn', 'btn--ghost', 'n', 'g', 'stars', 'stars__off', 'rcard', 'faq', 'lead', 'crumbs', 'band__in', 'band__btns', 'sh']);
const CSS_SRC = readFileSync(join(here, 'trust.css'), 'utf8');
{
  const bad = [];
  const clean = CSS_SRC.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of clean.matchAll(/([^{}]+)\{/g)) {
    const sel = m[1].trim(); if (!sel || sel.startsWith('@') || /^(from|to|\d+%)/.test(sel)) continue;
    for (const c of sel.replace(/url\([^)]*\)|"[^"]*"|'[^']*'/g, '').matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) if (!c[1].startsWith('tr-') && !SHARED.has(c[1])) bad.push(`${c[1]} in "${sel.slice(0, 80)}"`);
  }
  if (bad.length) throw new Error('trust.css styles classes outside the tr- namespace:\n  ' + [...new Set(bad)].join('\n  '));
}
const BLOCKS = Object.fromEntries(CSS_SRC.split(/\/\*@(\w+)\*\//).slice(1).reduce((a, x, i, arr) => (i % 2 ? a : [...a, [x, arr[i + 1]]]), []));
const css = (...names) => `<style>${['base', ...names].map((n) => { if (!(n in BLOCKS)) throw new Error('trust.css: no block ' + n); return BLOCKS[n]; }).join('').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '\n').trim()}</style>`;
const JS_SRC = readFileSync(join(here, 'trust.js'), 'utf8').replace(/^\s*\/\/.*$/gm, '').replace(/\n\s*/g, '\n').trim();
const script = `<script>${JS_SRC}</script>`;

const SEARCH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M20 20l-4.6-4.6"/></svg>';
// The closing band, worded as on the home page drafts ("A few taps, your ZIP and your contact. …").
const band = ctaBand(undefined, CTA_LINE, ['/#sg-quote', 'See what my building costs']);
const hero = (trail, eyebrow, h1, lead, aside = '') => `<section class="phero tr-hero"><div class="wrap ${aside ? 'tr-rh__grid' : ''}"><div>${breadcrumbs(trail)}<div class="eyebrow">${eyebrow}</div><h1>${h1}</h1><p class="lead">${lead}</p></div>${aside}</div></section>`;

// =============== Reviews ===============
// Each word group is matched against the review's own text, whole words only, case ignored.
const MENTIONS = [
  ['price', 'Price and quote', ['price', 'priced', 'quote', 'quoted', 'quotes', 'invoice', 'dollar', 'penny', 'money', 'cheapest', 'discounts', 'charge']],
  ['crew', 'The crew', ['crew', 'foreman', 'install team']],
  ['calls', 'Calls and questions', ['call', 'called', 'phone', 'question', 'questions', 'explain', 'answered']],
  ['timing', 'Timing', ['schedule', 'showed up', 'date', 'delivery', 'behind']],
  ['permits', 'Permits', ['permit', 'inspector', 'prints']],
  ['concrete', 'Concrete', ['concrete', 'slab']],
];
const hit = (text, w) => new RegExp(`\\b${w.replace(/ /g, '\\s+')}\\b`, 'i').test(text);
const mentionsOf = (r) => MENTIONS.filter(([, , words]) => words.some((w) => hit(r.text, w)));

const reviewsPage = (p) => {
  if (!REVIEWS.length) throw new Error('trust: REVIEWS is empty');
  const trail = [['Home', '/'], ['Reviews', '/preview/reviews/']];
  const tagged = REVIEWS.map((r, i) => ({ r, i, m: mentionsOf(r) }));
  const stars = [...new Set(REVIEWS.map((r) => r.rating))].sort((a, b) => b - a);
  // One avatar style on the drafts (ink circle, white initial, from trust.css): the per-card colour is dropped here. The Google
  // mark is the live four-colour one: named once in the rating tile, and on each card and the Google tile as decoration
  // (hidden from screen readers, as the words beside it already say Google), the way the live cards carry it.
  const G = gDeco(p.GLOGO);
  const card = ({ r, i, m }) => { const c0 = p.rcard(r, i), c = c0.replace(/<i aria-hidden="true" style="background:[^"]*">/, '<i aria-hidden="true">').replace(p.GLOGO, G);
    if (!c.endsWith('</figure>') || c.includes('style=') || !c.includes(G)) throw new Error('trust: review card markup changed');
    return `<li data-tr-r="${r.rating}" data-tr-m="${m.map(([k]) => k).join(' ')}">${c}</li>`; };
  const btn = (k, v, label, n, on = false) => `<button type="button" class="tr-flt__b" data-tr-f="${k}" data-tr-v="${v}" aria-pressed="${on}">${label} <span class="n">${n}</span></button>`;
  const rate = `<aside class="tr-rate" aria-label="Our ${esc(RATING.source)} rating"><div class="tr-rate__top">${p.GLOGO}<p class="tr-rate__src">${esc(RATING.source)} rating<small>${esc(SITE.name)}, ${esc(SITE.city)}, ${esc(SITE.region)}</small></p></div>
<p class="tr-rate__big"><b class="n">${esc(RATING.value)}<span class="sr"> out of 5</span></b><span class="stars" aria-hidden="true">${p.STAR.repeat(5)}</span></p>
<p class="tr-rate__line">From <span class="n">${esc(RATING.count)}</span> reviews.</p>
<a class="btn btn--ghost" href="${SITE.mapUrl}" rel="noopener" target="_blank">Read our reviews on ${esc(RATING.source)} ${ARROW}<span class="sr"> (opens in a new tab)</span></a></aside>`;
  const body = `${css('rv')}${hero(trail, 'Reviews', 'What owners say <span class="o">on Google.</span>', `These are reviews customers left on our ${esc(RATING.source)} listing${REVIEWS.some((r) => r.rating < 5) ? ', the four-star ones included' : ''}.`, rate)}
<section class="sec tr-rv" id="reviews"><div class="wrap"><div class="sh"><div><div class="eyebrow">In their words</div><h2><span class="n">${REVIEWS.length}</span> reviews from our ${esc(RATING.source)} listing.</h2></div>
<div class="tr-rv__tools" data-tr-tools hidden><div class="tr-flt" role="group" aria-label="Show reviews by stars"><span class="tr-flt__k" aria-hidden="true">Stars</span>${btn('r', '', 'All', REVIEWS.length, true)}${stars.map((s) => btn('r', s, `${s} stars`, REVIEWS.filter((r) => r.rating === s).length)).join('')}</div>
<div class="tr-flt" role="group" aria-label="Show reviews that mention a topic"><span class="tr-flt__k" aria-hidden="true">Mentions</span>${btn('m', '', 'Any topic', REVIEWS.length, true)}${MENTIONS.map(([k, label]) => [k, label, tagged.filter((t) => t.m.some(([x]) => x === k)).length]).filter(([, , n]) => n >= 2).map(([k, label, n]) => btn('m', k, label, n)).join('')}</div></div></div>
<p class="tr-live" data-tr-live aria-live="polite"></p>
<ul class="tr-rgrid" data-tr-reviews>${tagged.map(card).join('')}<li class="tr-gt tr-gt--a${(3 - (REVIEWS.length % 3)) % 3 || 3} tr-gt--b${REVIEWS.length % 2 ? 1 : 2}" data-tr-gt><a href="${SITE.mapUrl}" rel="noopener" target="_blank">${G}<span><b>${esc(RATING.value)} on ${esc(RATING.source)}, from ${esc(RATING.count)} reviews</b><span>Read every review on our ${esc(RATING.source)} listing ${ARROW}</span></span><span class="sr"> (opens in a new tab)</span></a></li></ul>
<div class="tr-empty tr-rnone" data-tr-rnone hidden><p><b>No review matches both of those filters.</b> Clear them to see all <span class="n">${REVIEWS.length}</span>.</p><button type="button" class="tr-clr" data-tr-reset>Clear filters</button></div>
<div class="tr-how"><h2>Where these come from</h2><p>These are reviews customers left on our Google listing. This page shows <span class="n">${REVIEWS.length}</span> of them; <a href="${SITE.mapUrl}" rel="noopener" target="_blank">read every one on Google<span class="sr"> (opens in a new tab)</span></a>.</p></div></div></section>
${band}${script}`;
  const font500 = '<link rel="preload" href="/fonts/montserrat-latin-500-normal.woff2" as="font" type="font/woff2" crossorigin>';
  return { path: '/preview/reviews/', quiz: false, noindex: true, post: (html) => { if (!html.includes('</head>')) throw new Error('reviews: no </head>'); return html.replace('</head>', `${font500}\n</head>`); }, ld: [crumbLD(trail)], title: 'Reviews (preview) | Southern Garage Co.', desc: 'Preview of a reviews page for Southern Garage Co. Not linked from the site.', body };
};

// =============== FAQ ===============
// [source page, question as published there, { q: new question, fix: [[exact words, replacement], ...] }]
// '#quote-check' is the six-question list on /sizes-and-prices/ (pages.mjs quoteCheck), which has no FAQ data of its own.
const TO_SIZES = 'on our <a href="/sizes-and-prices/">sizes and prices page</a>';
const GROUPS = [
  ['price', 'Price and financing', [
    ['/sizes-and-prices/', 'How much does a steel building cost?', { fix: [['is on this page', `is ${TO_SIZES}`]] }],
    ['/sizes-and-prices/', 'What do the two prices include?'],
    ['/sizes-and-prices/', 'Are these sale prices?', { q: 'Are the prices on this site sale prices?' }],
    ['#quote-check', 'How long is the price good?'],
    ['/sizes-and-prices/', 'What if I need a different size?'],
    ['/metal-garage-layouts/', 'How much does a 3 door 30x50 metal garage cost?'],
    ['/metal-garage-layouts/', 'How much does a 30x60x14 metal building with three 12x12 doors cost?'],
    ['/metal-garage-layouts/', 'How much does a metal garage with a lean-to cost?'],
    ['/metal-garage-layouts/', 'How much does an insulated 30x50 metal garage cost?'],
    ['/steel-carports/', 'How much does a 24x40 metal carport cost?'],
    ['/steel-garage-kits/', 'Is a kit cheaper than an installed steel garage?', { fix: [['on this page', TO_SIZES]] }],
    ['/bundles/', 'Can I finance a bundle?', { fix: [['The financing page', 'The <a href="/financing/">financing page</a>']] }],
    ['/', 'What if I am just looking?'],
  ]],
  ['concrete', 'Concrete and site', [
    ['/concrete-slabs/', 'Do you pour the concrete slab, or do I have to find someone?'],
    // The footing size is left out here: /concrete-slabs/ says footings are set per building and site (see the report).
    ['/', 'What is a turn-down footing?', { fix: [[' (8″ × 8″) as one piece', ', as one piece']] }],
    ['/concrete-slabs/', 'Can you put a building on a slab I already have?'],
    ['/concrete-slabs/', 'What weather can you pour concrete in?'],
    ['/concrete-slabs/', 'How long after the pour does the steel go up?'],
    ['/steel-carports/', 'Do I need a concrete slab for a carport?'],
  ]],
  ['permits', 'Permits and plans', [
    ['/sizes-and-prices/', 'Are permits and plans included?'],
    ['#quote-check', 'Do you provide engineer-stamped drawings?'],
  ]],
  ['install', 'Delivery and install', [
    ['#quote-check', 'Is delivery included?'],
    ['#quote-check', 'Who installs it?'],
    ['/', 'Do I have to be there for the install?'],
    ['/steel-garages/', 'What does prefab mean for a metal garage?'],
    ['/steel-garage-kits/', 'Do you sell steel garage kits?'],
    ['/steel-garage-kits/', 'What does a steel garage kit leave out?'],
    ['/steel-garage-kits/', 'How long does a kit take to put up compared with your crew?'],
    ['/steel-garage-kits/', 'Can you install a kit I already bought?'],
  ]],
  ['building', 'The building', [
    ['/', 'What does steel gauge mean?'],
    ['/', 'What is a clear-span building?'],
    ['/', 'Regular, A-frame or vertical roof — which is better?'],
    ['/steel-garages/', 'How wide is a two-car steel garage?'],
    ['/steel-garages/', 'Can I add a workshop area to a garage?'],
    ['/steel-workshops/', 'How tall should a workshop be?'],
    ['/steel-workshops/', 'What door size do I need?'],
    ['/metal-garage-layouts/', 'Can a 30x50 metal building have three garage doors?'],
    ['/metal-garage-layouts/', 'Is a 30x50 metal building big enough for a 3 car garage?'],
    ['/metal-garage-layouts/', 'What size garage doors fit a 30x60x14 metal building?'],
    ['/metal-garage-layouts/', 'Can I get these layouts in a different color?', { q: 'Can I get a layout in a different color?' }],
    ['/bundles/', 'Can I change the doors or the colors?', { q: 'Can I change the doors or the colors on a bundle?' }],
    ['/steel-barns/', 'What is a raised-center barn?'],
    ['/steel-carports/', 'Do your carports have posts in the middle?'],
    ['/steel-carports/', 'How tall can a carport be?', { fix: [['The carports on this page stand', 'The carports on our <a href="/steel-carports/">carports page</a> stand']] }],
    ['/rv-covers/', 'How tall does an RV cover need to be?'],
    ['/commercial-steel-buildings/', 'Do commercial buildings need heavier steel?'],
  ]],
  ['about', 'About us', [
    ['/steel-buildings/alabama/', 'Where is Southern Garage located in Alabama?', { q: 'Where are you located?' }],
    ['/metal-garage-layouts/', 'Are these photos of real buildings?', { q: 'Are the layout pictures photos of real buildings?' }],
  ]],
];

const harvest = (pages, quoteCheck) => {
  const qc = Object.fromEntries([...quoteCheck().matchAll(/<li class="qc__row">.*?<h3>([\s\S]*?)<\/h3><p>([\s\S]*?)<\/p><\/li>/g)].map((m) => [m[1].replace(/<span class="nw">(.*?)<\/span>/g, '$1'), m[2].replace(/<span class="nw">(.*?)<\/span>/g, '$1')]));
  const answerOf = (path, q) => {
    if (path === '#quote-check') { if (!(q in qc)) throw new Error(`trust FAQ: "${q}" is no longer in the quote check`); return qc[q]; }
    const pg = pages.find((x) => x.path === path); if (!pg) throw new Error('trust FAQ: no page ' + path);
    const ld = (pg.ld || []).find((o) => o['@type'] === 'FAQPage'); if (!ld) throw new Error('trust FAQ: no FAQ data on ' + path);
    const e = ld.mainEntity.find((x) => x.name === q); if (!e) throw new Error(`trust FAQ: "${q}" is no longer on ${path}`);
    return e.acceptedAnswer.text; };
  const seen = new Set();
  return GROUPS.map(([id, name, rows]) => [id, name, rows.map(([path, q0, o = {}]) => {
    let a = answerOf(path, q0);
    for (const [from, to] of o.fix || []) { if (!a.includes(from)) throw new Error(`trust FAQ: "${from}" not found in the answer to "${q0}"`); a = a.replace(from, to); }
    const q = o.q || q0, key = q.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (seen.has(key)) throw new Error('trust FAQ: duplicate question ' + q); seen.add(key);
    // One effective date on the page: the size table's (PRICE_DATE), in the note at the foot. An answer that carries a different
    // date (layout and carport prices) keeps its price and drops the date line, as the layout notes on the home drafts do.
    a = a.replace(/ ?Prices? effective ([A-Z][a-z]+ \d{1,2}, \d{4})\./g, (m, d) => (d === PRICE_DATE ? m : ''));
    return [q, a]; })]);
};

// "Most asked": six questions already in the list below. Each card is a short link that jumps to its answer in the group below
// and opens it (trust.js); the answer is not repeated.
const TOP = ['How much does a steel building cost?', 'Do you pour the concrete slab, or do I have to find someone?', 'Are permits and plans included?', 'What do the two prices include?', 'How long is the price good?', 'Who installs it?'];
const faqPage = (p) => {
  const trail = [['Home', '/'], ['Questions', '/preview/faq/']];
  const groups = harvest(p.pages, p.quoteCheck), all = groups.flatMap(([, , items]) => items);
  const top = TOP.map((q) => { const it = all.find(([x]) => x === q); if (!it) throw new Error('trust FAQ: most-asked question not in the list: ' + q); return it; });
  // Every answer gets an id from its question, so a card can link straight to it.
  const qid = (q) => 'q-' + q.toLowerCase().replace(/<[^>]+>/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
  const ids = new Set(all.map(([q]) => qid(q))); if (ids.size !== all.length) throw new Error('trust FAQ: two questions share an id');
  const block = (items) => { let h = faqBlock(items); for (const [q] of items) { const a = `<details><summary>${q}</summary>`; if (h.split(a).length !== 2) throw new Error('trust FAQ: question markup changed: ' + q); h = h.replace(a, `<details id="${qid(q)}"><summary>${q}</summary>`); } return h; };
  const most = `<section class="tr-top" aria-labelledby="tr-top-h"><h2 id="tr-top-h" class="tr-top__h">Most asked</h2><ul class="tr-top__l">${top.map(([q]) => `<li><a class="tr-top__q" href="#${qid(q)}" data-tr-open><span>${q}</span>${ARROW}</a></li>`).join('')}</ul></section>`;
  const plain = all.map(([q, a]) => [q, a.replace(/<[^>]+>/g, '')]);
  const body = `${css('fq')}${hero(trail, 'Questions', 'Straight answers, <span class="o">all in one place.</span>', `The <span class="n">${all.length}</span> questions we answer across this site, sorted into <span class="n">${groups.length}</span> groups. Can’t find yours? Call <a class="tr-lk" href="${SITE.phoneHref}">${SITE.phone}</a>. You’ll reach a person.`)}
<section class="sec tr-fq" id="questions"><div class="wrap">${most}<div class="tr-fq__tools">
<div class="tr-find" data-tr-find hidden><label for="tr-q">Filter the questions</label><div class="tr-find__box">${SEARCH}<input id="tr-q" type="search" autocomplete="off" spellcheck="false" placeholder="Try slab, permit or price" aria-describedby="tr-q-hint"><button type="button" class="tr-find__clr" data-tr-clear hidden>Clear</button></div><p class="sr" id="tr-q-hint">The list below narrows as you type.</p></div></div>
<nav class="tr-toc" aria-label="Question groups"><ul>${groups.map(([id, name, items]) => `<li><a href="#${id}" data-tr-toc="${id}">${name} <span class="n">${items.length}</span></a></li>`).join('')}</ul></nav>
<p class="tr-live" data-tr-live aria-live="polite"></p><p class="tr-empty" data-tr-none hidden>No question matches those words. Call <a href="${SITE.phoneHref}">${SITE.phone}</a> and ask us.</p>
<div data-tr-faq>${groups.map(([id, name, items]) => `<section class="tr-grp" id="${id}" data-tr-grp aria-labelledby="${id}-h"><div class="tr-grp__h"><h2 id="${id}-h">${name}</h2><p><span class="n">${items.length}</span> question${items.length === 1 ? '' : 's'}</p></div>${block(items)}</section>`).join('\n')}</div>
<p class="note tr-fq__note">${PRICE_INFO.line} Every price is plus tax. Standard-size prices effective ${PRICE_DATE}.</p></div></section>
${band}${script}`;
  // The body weight is preloaded so the first phone screen does not reflow when the font arrives.
  const font500 = '<link rel="preload" href="/fonts/montserrat-latin-500-normal.woff2" as="font" type="font/woff2" crossorigin>';
  return { path: '/preview/faq/', quiz: false, noindex: true, post: (html) => { if (!html.includes('</head>')) throw new Error('faq: no </head>'); return html.replace('</head>', `${font500}\n</head>`); }, ld: [crumbLD(trail), faqLD(plain)], title: 'Questions, answered (preview) | Southern Garage Co.', desc: 'Preview of a questions page for Southern Garage Co. Not linked from the site.', body };
};

// ================= Pages =================
// p: { pages (built so far), quoteCheck, rcard, GLOGO, STAR } from pages.mjs
export const trustPages = (p) => [reviewsPage(p), faqPage(p)];
