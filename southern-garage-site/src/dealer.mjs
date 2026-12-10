// The dealer program page. Its styles and script travel inside the page itself (not in site.css / site.js),
// so every other page's code stays byte-for-byte what it was.
//
// What is on this page and where it came from:
//   - What the software does (answers every lead, answers questions, works the lead, sends the order when the customer
//     moves forward, ties into any major CRM and the 3D Builder): the owner's own description of his system.
//   - Slab-and-building bundles in 10 states, run by our own crews: the owner's statement.
//   - Buy-in from $15,000 and $35,000 for the technology up front: the owner's numbers. Never reworded as a deal.
//   - No income figures anywhere. None were given, and none may be invented.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE, STATES, PHOTOS } from './data.mjs';
import { ARROW, breadcrumbs, crumbLD, faqLD, faqBlock, ctaBand } from './lib.mjs';
import { RATING } from './proof.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const CSS = readFileSync(join(here, 'dealer.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n+/g, '\n').trim();
const JS = readFileSync(join(here, 'dealer.js'), 'utf8');

export const DEALER = { buyIn: 15000, tech: 35000, bundleStates: 10 };
const usd = (n) => `$${n.toLocaleString('en-US')}`;
const TRAIL = [['Home', '/'], ['Dealer program', '/dealer-program/']];
const S = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

// The six jobs the owner described, laid out as six agents. `log` is the line in the walk-through.
const AGENTS = [
  ['Speed to lead', 'Replies to every new lead the moment it lands.', 'First reply sent', `<svg ${S}><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/></svg>`],
  ['Answers', 'Answers the buyer’s questions, so nobody waits on a callback.', 'Questions answered', `<svg ${S}><path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12z"/><path d="M9 11h6M9 14h4"/></svg>`],
  ['Follow-up', 'Works the lead until it is a yes or a no.', 'Follow-up running', `<svg ${S}><path d="M4 12a8 8 0 0113.7-5.7L20 8"/><path d="M20 4v4h-4"/><path d="M20 12a8 8 0 01-13.7 5.7L4 16"/><path d="M4 20v-4h4"/></svg>`],
  ['3D Builder', 'Tied straight into the 3D Builder your buyers design in.', '3D Builder connected', `<svg ${S}><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/></svg>`],
  ['Orders', 'Sends the order automatically when the customer moves forward.', 'Customer moves forward: order sent', `<svg ${S}><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="M8.5 13l2.5 2.5 4.5-5"/></svg>`],
  ['CRM', 'Ties straight into any major CRM.', 'CRM updated', `<svg ${S}><path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/></svg>`],
];

const VS = [
  ['A new lead', 'Waits for whoever is free', 'Answered the moment it lands'],
  ['Questions', 'Answered on a callback', 'Answered by the AI team'],
  ['Follow-up', 'Happens if someone remembers', 'Every lead worked to a yes or a no'],
  ['The order', 'Typed up by hand', 'Sent when the customer moves forward'],
  ['Your records', 'Phones, inboxes and notebooks', 'In your CRM'],
  ['Who does it', 'A team of closers', 'Software'],
];

const GET = [
  ['The AI team', 'Our own software. Six agents on every lead: first reply, answers, follow-up, the 3D Builder, the order and your CRM.'],
  ['Your CRM and the 3D Builder, connected', 'The AI team ties straight into any major CRM and into the 3D Builder. Tell us which CRM you run when you apply.'],
  ['Orders that send themselves', 'When a customer moves forward, the order goes in automatically. Nobody retypes it.'],
  [`Our crews in ${DEALER.bundleStates} states`, `Slab-and-building bundles in ${DEALER.bundleStates} states, all run by our own crews. One company pours the concrete and puts up the steel.`],
  ['The whole product line', `Steel garages, workshops, barns and carports, made to order. Nothing sits on your lot or your books. Typical prices are public on our <a href="/sizes-and-prices/">sizes and prices</a> page.`],
  ['Engineering, delivery and install', `We engineer, deliver and install. Buildings go up in ${STATES.length} states.`],
];

const STEPS = [
  ['Apply', 'Six questions, about two minutes. No documents.'],
  ['Fit call', 'We look at your market and your leads with you.'],
  ['Terms in writing', 'The buy-in, the technology and what you get, on paper before you pay.'],
  ['Setup', 'The AI team is connected to your CRM and the 3D Builder.'],
  ['Go live', 'New leads get answered. Orders send themselves.'],
];

export const DEALER_FAQ = [
  ['What does the dealer program cost?', `The buy-in starts at ${usd(DEALER.buyIn)}. The technology is ${usd(DEALER.tech)} up front. Both are written into the dealer agreement before you pay anything.`],
  ['What does the AI team do?', 'It replies to every new lead, answers the buyer’s questions, follows up until the lead is a yes or a no, and sends the order automatically when the customer moves forward. It is our own software.'],
  ['Does it work with my CRM?', 'It ties straight into any major CRM, and into the 3D Builder. Tell us which CRM you run on the application.'],
  ['Do I still need a sales team?', 'The AI team does the work a team of closers does: the first reply, the answers, the follow-up and the order. How you staff around it is your call.'],
  ['Where do your crews build?', `Slab-and-building bundles run in ${DEALER.bundleStates} states, all with our own crews. We deliver and install buildings in ${STATES.length} states. On the fit call we tell you what applies to your market.`],
  ['Do I have to stock buildings?', 'No. Every building is made to order, so nothing sits on your lot.'],
  ['Do you promise income?', 'No. Nobody honest can. What you make depends on your market and your work. You get the terms in writing before you pay.'],
];

const shot = (k, size) => { const p = PHOTOS[k];
  return `<figure><img src="${p.small}" srcset="${p.small} 640w, ${p.src} 1280w" sizes="(max-width:700px) 92vw, (max-width:1060px) 46vw, 380px" width="640" height="425" alt="${p.alt.replace(/"/g, '&quot;')}" loading="lazy" decoding="async"><figcaption><b>${size}</b><span>Made to order</span></figcaption></figure>`; };

// GLOGO is the Google "G" mark the rest of the site uses; pages.mjs owns it and passes it in.
export const dealerBody = ({ GLOGO }) => `<style>${CSS}</style>
<section class="dlr-dark dlr-hero"><div class="wrap"><div class="dlr-hero__grid">
<div>${breadcrumbs(TRAIL)}<span class="dlr-tag">Dealer program · By application</span>
<h1>Sell steel buildings <span class="o">without a sales floor.</span></h1>
<p class="dlr-lead">Our own AI team <b>answers every lead, works it, and sends the order</b> when the customer moves forward. It does the work a team of closers does. You bring the market.</p>
<ul class="dlr-pts"><li>Ties straight into any major CRM and the 3D Builder</li><li>Slab and building in ${DEALER.bundleStates} states, all run by our own crews</li><li>Buy-in from ${usd(DEALER.buyIn)}. Technology ${usd(DEALER.tech)} up front.</li></ul>
<div class="dlr-hero__cta"><a class="btn btn--lg" href="#dlr-apply">Apply now ${ARROW}</a><a class="dlr-link" href="#dlr-team">Meet the AI team</a></div></div>
<div class="sgq dlr-card" id="dlr-apply"><div class="qcard">
<div class="qhead"><div><h2>Apply for the dealer program</h2><p class="qsub">Six questions · about two minutes · we call you to talk fit and terms</p></div><span class="qmeter" id="dlr-meter" aria-hidden="true"></span></div>
<div class="qprog" hidden><i id="dlr-bar"></i></div><ol class="qtrack" id="dlr-track" aria-hidden="true"></ol>
<div class="qbody" id="dlr-body"><noscript><div class="qq">Call or text us to apply.</div><p><a href="${SITE.phoneHref}">${SITE.phone}</a></p></noscript></div>
<div class="qwin"><b>What you are applying for</b><ol class="qstamps" id="dlr-stamps" aria-label="What the dealer program includes"></ol></div>
<div class="qfoot"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>Your info is secure &amp; never shared.</div></div></div>
</div>
<div class="dlr-stats"><div><b class="n">${AGENTS.length}<small>AI agents</small></b><span>On every lead, start to finish</span></div><div><b class="n">${DEALER.bundleStates}<small>states</small></b><span>Slab and building, our own crews</span></div><div><b class="n">${STATES.length}<small>states</small></b><span>Delivered and installed</span></div><a class="dlr-stats__g" href="${SITE.mapUrl}" rel="noopener" target="_blank" aria-label="Rated ${RATING.value} on Google from ${RATING.count} reviews"><b class="n">${RATING.value}${GLOGO}</b><span>Google rating, ${RATING.count} reviews</span></a></div>
</div></section>

<section class="sec"><div class="wrap"><div class="sh rv"><div><div class="eyebrow">The difference</div><h2>A sales floor, or software that does its job.</h2></div><p class="lead">If you sell buildings against this, read the right-hand column twice.</p></div>
<div class="dlr-vs__t rv"><div class="dlr-vs__r dlr-vs__r--h"><span class="dlr-vs__k"></span><span class="dlr-vs__a">The sales floor</span><span class="dlr-vs__b">The AI team</span></div>${VS.map(([k, a, b]) => `<div class="dlr-vs__r"><span class="dlr-vs__k">${k}</span><span class="dlr-vs__a">${a}</span><span class="dlr-vs__b">${b}</span></div>`).join('')}</div></div></section>

<section class="dlr-dark dlr-team" id="dlr-team" data-dlr-team><div class="wrap"><div class="sh rv"><div><div class="eyebrow">The AI team</div><h2>Six agents on every lead.</h2></div><p class="lead">Our own software. Tap an agent, or run one lead through all six.</p></div>
<div class="dlr-team__grid"><ol class="dlr-ags">${AGENTS.map(([h, p, , ic], i) => `<li><button type="button" class="dlr-ag" aria-pressed="false"><span class="dlr-ag__ic">${ic}</span><span class="dlr-ag__n">Agent 0${i + 1}</span><span class="dlr-ag__h">${h}</span><span class="dlr-ag__p">${p}</span><span class="dlr-ag__st" aria-hidden="true">Done</span></button></li>`).join('')}</ol>
<div class="dlr-run"><div class="dlr-run__hd"><b>One lead, start to finish</b><span class="dlr-run__tag">Example</span></div><div class="dlr-run__bar" aria-hidden="true"><i></i></div>
<ol class="dlr-run__log"><li><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></i>A new lead lands</li>${AGENTS.map(([, , log]) => `<li><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></i>${log}</li>`).join('')}</ol>
<p class="dlr-run__end">Order sent. Automatically.</p>
<button type="button" class="dlr-run__btn">Run a lead <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div></div>
<p class="dlr-team__foot rv"><b>It does the work a team of closers does.</b> The first reply, the answers, the follow-up and the order.</p></div></section>

<section class="sec dlr-leak" data-dlr-leak><div class="wrap"><div class="sh rv"><div><div class="eyebrow">Lead check</div><h2>How many of your leads are waiting on a person?</h2></div><p class="lead">Move the two sliders. A lead that waits keeps shopping.</p></div>
<div class="dlr-leak__card rv"><div class="dlr-leak__in"><div class="dlr-leak__f"><label for="dlr-leads">Leads you get a month <output id="dlr-leads-o" for="dlr-leads">120</output></label><input class="dlr-rg" id="dlr-leads" type="range" min="10" max="500" step="10" value="120"></div>
<div class="dlr-leak__f"><label for="dlr-fast">Answered in the first five minutes <output id="dlr-fast-o" for="dlr-fast">30%</output></label><input class="dlr-rg" id="dlr-fast" type="range" min="0" max="100" step="5" value="30"></div></div>
<div class="dlr-leak__out" aria-live="polite"><span class="dlr-leak__big n" id="dlr-wait">84</span><p>leads a month wait more than five minutes for a person. That is <b class="n" id="dlr-wait-yr">1,008</b> a year.</p><small>Your two numbers, plain arithmetic. Nothing here is an estimate from us.</small><a class="btn" href="#dlr-apply" data-dlr-go>Put the AI team on them ${ARROW}</a></div></div></div></section>

<section class="sec"><div class="wrap"><div class="sh rv"><div><div class="eyebrow">What you get</div><h2>The whole machine, not a login.</h2></div><p class="lead">The software, the product line and the crews behind it.</p></div>
<ol class="dlr-get">${GET.map(([h, p], i) => `<li class="rv"><i>0${i + 1}</i><h3>${h}</h3><p>${p}</p></li>`).join('')}</ol>
<div class="dlr-shots rv">${shot('s30x40', '30×40×12')}${shot('s40x60', '40×60×14')}${shot('s24x30', '24×30×10')}</div></div></section>

<section class="dlr-dark dlr-cost" id="dlr-cost"><div class="wrap"><div class="sh rv"><div><div class="eyebrow">The investment</div><h2>Two numbers. Said out loud.</h2></div><p class="lead">No “call for pricing”. You know where it starts before you apply.</p></div>
<div class="dlr-cost__row rv"><div class="dlr-cost__t"><span class="dlr-cost__k">Dealer buy-in</span><span class="dlr-cost__n n">${usd(DEALER.buyIn)}<small>To start</small></span><p>Your place in the program: the product line and our crews behind you.</p></div>
<span class="dlr-cost__plus" aria-hidden="true">+</span>
<div class="dlr-cost__t"><span class="dlr-cost__k">Technology</span><span class="dlr-cost__n n">${usd(DEALER.tech)}<small>Up front</small></span><p>The AI team, connected to your CRM and the 3D Builder.</p></div></div>
<ul class="dlr-cost__fine rv"><li><b>In writing first</b>Both numbers and what they cover are in the dealer agreement before you pay anything.</li><li><b>No income promised</b>What you make depends on your market and your work.</li><li><b>By application</b>We talk through your market with you before anyone signs.</li></ul>
<div class="dlr-cost__cta"><a class="btn btn--lg" href="#dlr-apply">Apply now ${ARROW}</a><a class="dlr-link" href="${SITE.phoneHref}">Or call ${SITE.phone}</a></div></div></section>

<section class="sec"><div class="wrap"><div class="sh rv"><div><div class="eyebrow">Who it fits</div><h2>This is not for everybody.</h2></div></div>
<div class="dlr-fit"><div class="rv"><h3>It fits if</h3><ul><li>You already get leads, or you know how to get them.</li><li>You want software working them instead of a payroll.</li><li>You want one company behind the building: steel, slab, delivery and install.</li></ul></div>
<div class="dlr-fit--no rv"><h3>It is not for you if</h3><ul><li>You want to try it for a month and see.</li><li>You want income promised up front.</li><li>You would rather keep working every lead by hand.</li></ul></div></div></div></section>

<section class="sec sec--dark2"><div class="wrap"><div class="sh rv"><div><div class="eyebrow">How it goes</div><h2>From application to live.</h2></div></div>
<ol class="dlr-steps">${STEPS.map(([h, p]) => `<li class="rv"><h3>${h}</h3><p>${p}</p></li>`).join('')}</ol></div></section>

<section class="sec sec--paper" id="faq"><div class="wrap split"><div class="rv"><div class="eyebrow">Before you ask</div><h2>Straight answers.</h2><p class="lead" style="margin-top:18px">Rather talk? Call <a href="${SITE.phoneHref}" class="o" style="font-weight:800">${SITE.phone}</a>.</p></div><div class="rv">${faqBlock(DEALER_FAQ)}</div></div></section>
${ctaBand('Put the AI team on your leads.', 'Six questions, about two minutes. We call you to talk fit and terms.', ['#dlr-apply', 'Apply Now'])}
<script>${JS.replace(/<\/script/gi, '<\\/script')}</script>`;

export const dealerPage = (parts) => ({
  path: '/dealer-program/', quiz: false, popup: false,
  bar: { href: '#dlr-apply', label: 'Apply Now', items: [`${AGENTS.length} AI agents on every lead`, `Slab + building in ${DEALER.bundleStates} states, our own crews`, 'Ties into your CRM and the 3D Builder', 'Orders sent when the customer moves forward', `Buy-in from ${usd(DEALER.buyIn)}`] },
  ld: [crumbLD(TRAIL), faqLD(DEALER_FAQ)],
  title: 'Dealer Program With an AI Sales Team | Southern Garage Co.',
  desc: `Sell steel buildings with our own AI team working every lead, tied into your CRM and the 3D Builder. Buy-in from ${usd(DEALER.buyIn)}, technology ${usd(DEALER.tech)}.`,
  body: dealerBody(parts),
});
