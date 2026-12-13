// The people a customer talks to. REAL PEOPLE ONLY.
//
// This list stays empty until the owner sends a confirmed roster. Never fill it with a made-up name, a stock or
// AI-made face, an invented title, bio or quote. Each entry needs his written OK, and the photo must be of that person.
//
//   { name: 'First Last', role: 'What they do for a customer', photo: '/team/first-last.webp', bio: 'Two or three plain sentences.', phone: '(205) 555-0100' }
//
// `phone` is optional: without it the card's call button rings the main line (SITE.phone).
// Put photos in public/team/ as square .webp files, at least 640 px wide.
//
// While the list is empty, the "Who you'll talk to" band and the team page show the office, the phone line and what
// happens when you call. Nothing on either one looks like an empty slot.
import { SITE } from './data.mjs';
import { esc } from './lib.mjs';

export const TEAM = [];

const telHref = (p) => `tel:+1${String(p).replace(/\D/g, '').replace(/^1/, '')}`;

// One card per person. Returns '' for an empty list, so callers can test the string.
export const teamCards = (team = TEAM) => (team.length ? `<ul class="hv-ppl${team.length < 3 ? ' hv-ppl--few' : ''}">${team.map((m) => `<li class="hv-ppl__it rv"><img class="hv-ppl__ph" src="${esc(m.photo)}" alt="${esc(m.name)}, ${esc(m.role)}" width="640" height="640" loading="lazy" decoding="async"><div class="hv-ppl__bd"><b class="hv-ppl__nm">${esc(m.name)}</b><span class="hv-ppl__rl">${esc(m.role)}</span><p>${esc(m.bio)}</p><a class="btn btn--sm btn--ghost hv-ppl__call" href="${telHref(m.phone || SITE.phone)}">Call ${esc(m.name.split(' ')[0])}</a></div></li>`).join('')}</ul>` : '');
