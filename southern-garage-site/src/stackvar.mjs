// Eight drafts of the "Six things. One invoice." section for the owner to choose from: /preview/what-you-get/.
// Noindex, not linked from the site, not in the sitemap. The live section (stackSection in pages.mjs) is not touched.
// Every draft shows the same six items with the same words (BUNDLE_STACK in data.mjs) and the same heading, lead and
// buttons as the live section; only the design changes. Styles live in src/stackvar.css (sv- classes only) and are
// inlined on this page; icons come from src/stackicons.mjs.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BUNDLE_STACK } from './data.mjs';
import { ARROW, photo } from './lib.mjs';
import { LINE, DUO, CHECK, RECEIPT } from './stackicons.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const CSS = readFileSync(join(here, 'stackvar.css'), 'utf8');
// Every rule must start from an sv- class, so nothing here can restyle the rest of the site.
{ const bad = CSS.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media[^{]*\{/g, '').split('}').map((r) => r.split('{')[0].trim()).filter(Boolean).flatMap((sel) => sel.split(',')).map((x) => x.trim()).filter((x) => !x.startsWith('.sv-'));
  if (bad.length) throw new Error('stackvar.css: selectors that do not start with an sv- class: ' + [...new Set(bad)].join(' | ')); }
const style = `<style>${CSS.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '')}</style>`;

// The order things happen for a customer (owner, Dec 19): design it, lock the price, pour the slab, the building, its doors, the crew.
// The live section still uses the order in data.mjs until the owner picks a design.
const ORDER = ['cube', 'lock', 'slab', 'steel', 'doors', 'truck'];
if (ORDER.some((k) => !BUNDLE_STACK.find(([x]) => x === k))) throw new Error('stackvar: ORDER names an item that is not in BUNDLE_STACK');
const ITEMS = ORDER.map((k) => BUNDLE_STACK.find(([x]) => x === k)).map(([k, h, d], i) => ({ k, h, d, n: String(i + 1).padStart(2, '0') }));
if (ITEMS.length !== 6) throw new Error('stackvar: the section says "Six things" and BUNDLE_STACK has ' + ITEMS.length);

// The heading block of the live section, word for word.
const copy = (cls = '') => `<div class="sv-copy ${cls}"><div class="eyebrow">What you get</div><h2>Six things.<br>One invoice.</h2><p class="lead">Most quotes stop at the steel and leave you to find a concrete crew. Every number we write covers all six.</p><div class="sv-cta"><a class="btn" href="/#sg-quote">Get my number ${ARROW}</a><a class="btn btn--ghost" href="/bundles/">See the bundles</a></div></div>`;
// keep "29-gauge" and "6-month" on one line: a break after the hyphen reads as a typo on a phone
const nw = (t) => t.replace(/(\d+-(?:gauge|month)|\d+″ × \d+″)/g, '<span class="sv-nw">$1</span>');
const text = (it) => `<div class="sv-tx"><b>${nw(it.h)}</b><p>${nw(it.d)}</p></div>`;

const step = (it) => `<li><span class="sv-g__n n">${+it.n}</span>${text(it)}</li>`;
const path = () => `<div class="sv-g"><p class="sv-g__lb">Before you order</p><ol>${ITEMS.slice(0, 2).map(step).join('')}</ol><p class="sv-g__lb">The build</p><ol start="3">${ITEMS.slice(2).map(step).join('')}</ol></div>`;
const OPTIONS = [
  ['Same layout, better icons', 'The layout you have now, with drawn-to-a-grid icons on a soft orange tile in place of the black ones.',
    () => `<div class="sv-split">${copy()}<ol class="sv-a">${ITEMS.map((it) => `<li><span class="sv-a__ic">${DUO[it.k]}</span>${text(it)}<span class="sv-a__n n">${it.n}</span></li>`).join('')}</ol></div>`],
  ['The invoice', 'The promise drawn as the thing itself: one invoice, six lines, every line marked included.',
    () => `<div class="sv-split">${copy()}<div class="sv-c"><div class="sv-c__pp"><div class="sv-c__hd"><span>Invoice</span><span>Southern Garage Co.</span></div>
<ol class="sv-c__ls">${ITEMS.map((it) => `<li><span class="sv-c__n n">${it.n}</span>${text(it)}<span class="sv-c__ok">${CHECK}Included</span></li>`).join('')}</ol>
<div class="sv-c__tot"><span>Line items <b class="n">6</b></span><span>Invoices <b class="n">1</b></span></div></div></div></div>`],
  ['Picture and checklist', 'A building picture beside a tight checklist, so the eye lands on the product first.',
    () => `${copy('sv-copy--top')}<div class="sv-e"><div class="sv-e__ph">${photo('s30x40', { sizes: '(max-width:900px) 100vw, 600px' })}</div><ul class="sv-e__ls">${ITEMS.map((it) => `<li><span class="sv-e__ok">${CHECK}</span>${text(it)}</li>`).join('')}</ul></div>
<p class="note sv-e__note">The picture is an illustration made from our 3D drawings, not a photo of a customer’s job.</p>`],
  ['Tiles', 'Six light tiles, two across on a phone, with a two-tone orange icon on each.',
    () => `${copy('sv-copy--top')}<ul class="sv-b">${ITEMS.map((it) => `<li><span class="sv-b__ic">${DUO[it.k]}</span>${text(it)}</li>`).join('')}</ul>`],
  ['Big numbers', 'No icons at all: large orange numerals, heavy titles and thin rules.',
    () => `${copy('sv-copy--top')}<ol class="sv-d">${ITEMS.map((it) => `<li><span class="sv-d__n n" aria-hidden="true">${it.n}</span>${text(it)}</li>`).join('')}</ol>`],
  ['One clean card', 'One white card, six quiet rows with line icons, and the invoice line at the bottom.',
    () => `<div class="sv-split">${copy()}<div class="sv-f"><ul>${ITEMS.map((it) => `<li><span class="sv-f__ic">${LINE[it.k]}</span>${text(it)}<span class="sv-f__ok">${CHECK}</span></li>`).join('')}</ul><p class="sv-f__ft">${RECEIPT}<span>All six on <b>one invoice</b>.</span></p></div></div>`],
  ['The order it happens', 'A numbered path in two parts, with no icons, and no picture.',
    () => `<div class="sv-split">${copy()}${path()}</div>`],
  ['The order it happens, with the picture', 'Your winner: the numbered path beside the building picture, now with a concrete driveway leading up to the doors. This is the one on home page Draft 3.',
    () => `${copy('sv-copy--top')}<div class="sv-e">` + `<div class="sv-e__ph sv-e__ph--win">${photo('s30x40drive', { sizes: '(max-width:900px) 100vw, 600px' })}</div>${path()}</div>
<p class="note sv-e__note">The picture is an illustration made from our 3D drawings, not a photo of a customer’s job.</p>`],
];

export const stackVariations = () => {
  const nav = `<nav class="sv-nav" aria-label="Options"><ol>${OPTIONS.map(([name], i) => `<li><a href="#option-${i + 1}"><b class="n">${i + 1}</b>${name}</a></li>`).join('')}</ol></nav>`;
  const body = `${style}<section class="sv-top"><div class="wrap"><div class="eyebrow">Draft for the owner</div><h1>Eight ways to show what you get.</h1><p class="lead">The same six items and the same words in every option, now in the order they happen: design, price, slab, building, doors, crew. Only the design changes. Nothing on the live site has been changed.</p>${nav}</div></section>
${OPTIONS.map(([name, why, html], i) => `<section class="sv-sec${i % 2 ? ' sv-sec--alt' : ''}" id="option-${i + 1}" aria-label="Option ${i + 1}: ${name}"><div class="wrap"><p class="sv-tag"><b class="n">${i + 1}</b><span>Option ${i + 1}: ${name}</span></p><p class="sv-why">${why}</p>${html()}</div></section>`).join('\n')}`;
  return [{ path: '/preview/what-you-get/', quiz: false, noindex: true, ld: [], title: 'What you get: eight section drafts (preview) | Southern Garage Co.', desc: 'Preview of eight designs for one section of the Southern Garage Co. home page. Not linked from the site.', body }];
};
