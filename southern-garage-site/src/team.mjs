// The people a customer talks to. REAL PEOPLE ONLY.
//
// This list stays empty until the owner sends a confirmed roster. Never fill it with a made-up name, a stock or
// AI-made face, an invented title, bio or quote. Each entry needs his written OK, and the photo must be of that person.
// While it is empty the team page (/preview/meet-the-team/) is not built at all, and nothing links to it. The
// "Who you'll talk to" band on the home drafts shows the office, the phone line and what happens when you call.
//
// One entry per person, exactly this shape:
//
//   {
//     name:  'First Last',                      // as they want it shown
//     role:  'Building Expert',                 // their job title, in their words
//     group: 'experts',                         // 'lead' (the owner or family lead, shown large, one entry)
//                                               // 'experts' (Building Experts) · 'crew' (Crew Leads) · 'office' (Office)
//     photo: '/team/first-last.webp',           // REQUIRED. Portrait, 4:5 (for example 800 × 1000), in public/team/.
//                                               // A person without a photo is left out: no initials, no silhouette.
//     bio:   'One or two plain sentences.',     // at most 140 characters (the build stops if longer)
//     note:  'First-person note, 2 or 3 sentences.',  // the 'lead' entry only
//     phone: '(205) 555-0100',                  // optional; without it the call button rings the main line
//   }
//
// TEAM_YARD (optional): one wide photo of the yard or a crew at work, { src: '/team/yard.webp', alt: '...', w: 1600, h: 700 }.
import { SITE } from './data.mjs';
import { esc } from './lib.mjs';

export const TEAM = [];
export const TEAM_YARD = null;

const GROUPS = [['experts', 'Building Experts'], ['crew', 'Crew Leads'], ['office', 'Office']];
const telHref = (p) => `tel:+1${String(p).replace(/\D/g, '').replace(/^1/, '')}`;
const real = (team) => team.filter((m) => {
  if (!m.photo) return false;
  if (m.bio && m.bio.length > 140) throw new Error(`team.mjs: bio for ${m.name} is over 140 characters`);
  return true;
});
const card = (m, demo) => `<li class="hv-ppl__it rv">${demo ? '<span class="hv-demo" aria-hidden="true">LAYOUT SAMPLE, NOT REAL PEOPLE</span>' : ''}<img class="hv-ppl__ph" src="${esc(m.photo)}" alt="${esc(m.name)}, ${esc(m.role)}" width="800" height="1000" loading="lazy" decoding="async"><div class="hv-ppl__bd"><span class="hv-ppl__rl">${esc(m.role)}</span><b class="hv-ppl__nm">${esc(m.name)}</b>${m.bio ? `<p>${esc(m.bio)}</p>` : ''}<a class="btn btn--sm btn--ghost hv-ppl__call" href="${telHref(m.phone || SITE.phone)}">Call ${esc(m.name.split(' ')[0])}</a></div></li>`;

// For the home drafts' band: everyone but the lead, in one row. '' for an empty list, so callers can test the string.
export const teamCards = (team = TEAM) => { const ppl = real(team).filter((m) => m.group !== 'lead'), demo = !!team.demo;
  return ppl.length ? `<ul class="hv-ppl${ppl.length < 3 ? ' hv-ppl--few' : ''}">${ppl.slice(0, 3).map((m) => card(m, demo)).join('')}</ul>` : ''; };

// The team page: the lead block, then everyone grouped by job, then the yard photo.
export const teamPageBody = (team = TEAM, yard = team.yard || TEAM_YARD) => {
  const ppl = real(team), demo = !!team.demo, lead = ppl.find((m) => m.group === 'lead');
  const leadBlock = lead ? `<section class="sec hv-lead"><div class="wrap hv-lead__grid"><figure class="hv-lead__ph">${demo ? '<span class="hv-demo" aria-hidden="true">LAYOUT SAMPLE, NOT REAL PEOPLE</span>' : ''}<img src="${esc(lead.photo)}" alt="${esc(lead.name)}, ${esc(lead.role)}" width="800" height="1000" decoding="async"></figure>
<div class="hv-lead__bd"><div class="eyebrow">${esc(lead.role)}</div><h2>${esc(lead.name)}</h2>${lead.note ? `<blockquote class="hv-lead__note"><p>${esc(lead.note)}</p></blockquote>` : ''}<a class="btn" href="${telHref(lead.phone || SITE.phone)}">Call ${esc(lead.name.split(' ')[0])}</a></div></div></section>` : '';
  const groups = GROUPS.map(([g, label]) => { const list = ppl.filter((m) => m.group === g);
    return list.length ? `<div class="hv-grp"><h2 class="hv-grp__h">${label}</h2><ul class="hv-ppl">${list.map((m) => card(m, demo)).join('')}</ul></div>` : ''; }).join('');
  const yardBand = yard ? `<figure class="hv-yard">${demo ? '<span class="hv-demo" aria-hidden="true">LAYOUT SAMPLE, NOT REAL PEOPLE</span>' : ''}<img src="${esc(yard.src)}" alt="${esc(yard.alt)}" width="${yard.w}" height="${yard.h}" loading="lazy" decoding="async"></figure>` : '';
  return `${leadBlock}${groups ? `<section class="sec sec--paper hv-crewlist"><div class="wrap">${groups}</div></section>` : ''}${yardBand}`;
};

// Layout sample for review only (HV_TEAM_DEMO=1, see homevar.mjs). Obviously fake: grey boxes, placeholder names.
// It is rendered to a folder outside the repository and never reaches dist.
const BOX = (t) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000"><rect width="800" height="1000" fill="#d9d4ce"/><text x="400" y="520" font-family="Montserrat,sans-serif" font-size="56" font-weight="800" fill="#8a8178" text-anchor="middle">${t}</text></svg>`)}`;
const fake = (i, group, role) => ({ name: `Sample Person ${i}`, role, group, photo: BOX('PHOTO'), bio: 'Placeholder bio, up to 140 characters, so the card shows how a real one will wrap.' });
export const DEMO_TEAM = Object.assign([
  { ...fake(1, 'lead', 'Owner'), note: 'Placeholder note in the first person, two or three sentences, so the lead block shows how the owner’s own words will sit next to the portrait.' },
  fake(2, 'experts', 'Building Expert'), fake(3, 'experts', 'Building Expert'), fake(4, 'experts', 'Building Expert'),
  fake(5, 'crew', 'Crew Lead'), fake(6, 'crew', 'Crew Lead'),
  fake(7, 'office', 'Office'),
], { demo: true, yard: { src: `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 600"><rect width="1600" height="600" fill="#d9d4ce"/><text x="800" y="320" font-family="Montserrat,sans-serif" font-size="56" font-weight="800" fill="#8a8178" text-anchor="middle">YARD OR CREW PHOTO</text></svg>')}`, alt: 'Layout sample', w: 1600, h: 600 } });
