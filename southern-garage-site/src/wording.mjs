// Lines that repeat across many pages, each written four or five ways.
// A page gets one of them, chosen from its own address, so the page always reads the same and no one wording sits on
// more than about a quarter of the site. Two ways to use it:
//   - `{{w:slot}}` in any shared section. build.mjs fills it per page (fillWording), in the visible text, the meta tags
//     and the structured data alike, so the three always agree on a page.
//   - pick(seed, slot, [...]) where the page is at hand and the sentence carries that page's own details.
// Slot text is plain: no tags, no double quotes, no ampersands, because one slot can land in HTML, an attribute and JSON.
// What these lines may say (owner, Dec 30 2026): we design, price in writing, order, and schedule the pour and the
// install. They never say that our own crew installs a building or pours concrete.
import { createHash } from 'node:crypto';
import { SITE } from './data.mjs';

const ix = (seed, slot, n) => parseInt(createHash('sha256').update(`${seed}|${slot}`).digest('hex').slice(0, 8), 16) % n;
export const pick = (seed, slot, list) => { if (!seed) throw new Error(`wording: no page for "${slot}"`); return list[ix(seed, slot, list.length)]; };
export const w = (slot) => { if (!W[slot]) throw new Error(`wording: no slot "${slot}"`); return `{{w:${slot}}}`; };

export const W = {
  // "Six things." + one of these
  'stack-h2': ['One call.', 'One quote.', 'One plan.', 'One number.'],
  'stack-lead': [
    'Most quotes stop at the steel and leave you to find a concrete crew. Every quote we write covers all six.',
    'Most companies price the steel and stop. We price all six in writing and schedule them in order.',
    'You should not have to chase a concrete crew, a delivery date and an install date. One call to us covers all six.',
    'A steel price on its own leaves the slab and the scheduling to you. Ours covers all six, in writing.',
  ],
  'stack-slab-tail': [
    ', poured before your building arrives.',
    '. We schedule the pour ahead of the steel.',
    ', formed to your building’s plans.',
    '. We line up the concrete contractor for you.',
  ],
  'stack-truck': [
    'Brought to your property and installed by a professional crew.',
    'Delivered to your land and put up on your slab. The install is in the price.',
    'Delivered and installed on your property, with the install in the price.',
    'Brought to your site and put up by an experienced install crew.',
  ],
  'stack-foot': ['one call', 'one quote', 'one plan', 'one number'],
  // What a quote covers, as one full sentence
  covers: [
    'Slab, steel, delivery and install in one written quote.',
    'One written quote covers the slab, the steel, delivery and install.',
    'The slab, the steel, delivery and install are planned through one company.',
    'Slab, steel, delivery and install, priced in writing before you order.',
    'Your quote covers the slab, the steel, delivery and install, all in writing.',
  ],
  // The same idea as the tail of a sentence, after a comma or a colon
  'covers-tail': [
    'slab, steel, delivery and install in one written quote',
    'with the slab, the steel, delivery and install in one written quote',
    'with the slab, the delivery and the install planned through one company',
    'slab, steel, delivery and install priced in writing before you order',
  ],
  'step-install': [
    'If you add the slab, it is poured first. Then your building is delivered and installed on it.',
    'The slab goes in first when you add one. Your building is delivered and installed once it has cured.',
    'We schedule the pour first if you want the slab, then the delivery and the install.',
    'Slab first, if it is on your quote. Then the building arrives and the install crew puts it up.',
  ],
  // Bottom banner
  'obar-a': ['Slab, steel, delivery and install in one quote', 'One quote for slab, steel and install', 'Slab and steel scheduled for you', 'One company to call, start to finish', 'Slab, steel and install priced in writing'],
  'obar-b': ['One point of contact, start to finish', 'One number to call, start to finish', 'We schedule the pour and the install', 'Your job planned from slab to steel', 'Pour date and install date set for you'],
  // Location bar under the header
  'lbar-say': [
    'Slab, steel, delivery and install, planned through one company.',
    'Slab, steel, delivery and install in one written quote.',
    'We schedule the slab, the delivery and the install.',
    'One call for the slab, the steel and the install.',
  ],
  // Concrete section shown on most pages
  'slab-h': ['Need the slab, too?', 'The slab, handled.', 'Concrete, lined up for you.', 'Slab first. Steel second.'],
  'slab-lead': [
    'Formed, poured, troweled and cut before the steel arrives, to the same plans the building is made from.',
    'We line up the concrete contractor and schedule the pour, so the slab is cured and ready when your building arrives.',
    'The slab is formed to your building’s plans and poured ahead of the steel. We set the dates.',
    'You do not have to find a concrete crew. We arrange the pour and time it ahead of your building.',
  ],
  'slab-cap-b': ['Poured first.', 'Slab first.', 'Ready for steel.', 'Before the steel.'],
  'slab-cap': [
    'A slab going in on one of our jobs, before the steel arrives.',
    'Concrete work on one of our jobs, ahead of the building.',
    'One of our customers’ slabs, poured before the steel arrives.',
    'A fresh pour on one of our jobs, before the building goes up.',
  ],
  'slab-check': [
    'Nobody to chase, nothing to line up.',
    'We set the pour date and the install date.',
    'The pour and the install are timed for you.',
    'You are not left lining up two schedules.',
  ],
  'spot-slab': ['Lined up and scheduled by us.', 'Poured before the steel arrives.', 'We set up the pour for you.', 'Add it to your written quote.'],
  // Short answers used in several question lists
  'who-installs': [
    'A professional install crew puts it up. Delivery and install are in the price.',
    'An experienced install crew. Delivery and install are part of your price.',
    'The install crew that comes with your building. Install is in the price.',
    'It is delivered and installed for you, and the install is in the price.',
  ],
  'who-pours': [
    'We line up a concrete contractor and schedule the pour before your building arrives.',
    'A concrete contractor we line up for you. We schedule the pour ahead of the building.',
    'You do not have to find anyone. We arrange the concrete contractor and set the pour date.',
    'We arrange it. A concrete contractor pours the slab on a date we schedule ahead of your building.',
  ],
  'with-slab': [
    'with the pour scheduled ahead of your building',
    'with the concrete lined up and scheduled for you',
    'with the slab arranged through us',
    'with the slab poured before the steel arrives',
  ],
  'lock': [
    `Price locked in writing for ${SITE.priceLockMonths} months.`,
    `Your price in writing, locked for ${SITE.priceLockMonths} months.`,
    `Your number is written down and held for ${SITE.priceLockMonths} months.`,
    `A written price, good for ${SITE.priceLockMonths} months.`,
  ],
};

const TOKEN = /\{\{w:([a-z0-9-]+)\}\}/g;
export const fillWording = (html, path) => html.replace(TOKEN, (_, slot) => { const list = W[slot]; if (!list) throw new Error(`wording: no slot "${slot}" (page ${path})`); return list[ix(path, slot, list.length)]; });
for (const [slot, list] of Object.entries(W)) for (const t of list) if (/["<>&\\]/.test(t)) throw new Error(`wording: slot "${slot}" must be plain text: ${t}`);
