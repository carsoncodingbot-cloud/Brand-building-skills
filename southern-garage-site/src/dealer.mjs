// The dealer program page. Its styles and script travel inside the page itself (not in site.css / site.js),
// so every other page's code stays byte-for-byte what it was.
//
// What is on this page and where it came from:
//   - What the software does (answers every lead, answers questions, works the lead, sends the order when the customer
//     moves forward, ties into any major CRM and the 3D Builder): the owner's own description of his system.
//   - Slab-and-building bundles in 10 states, run by our own crews: the owner's statement.
//   - Buy-in from $15,000 and $65,000 one time for the technology: the owner's numbers. Never reworded as a deal.
//   - "Costs about what one employee does, does the work of 25", "not a chatbot", "hands off, with a text to the dealer when a
//     customer needs a call or something changed before the final purchase order": the owner's statements about his system.
//   - Price-checks every order, emails the manufacturer the moment the purchase order is signed, site photos onto the
//     order's thread with one tap: the owner's statements about his system.
//   - No income figures anywhere. None were given, and none may be invented.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE, STATES, PHOTOS } from './data.mjs';
import { ARROW, breadcrumbs, crumbLD, faqLD, faqBlock, ctaBand } from './lib.mjs';
import { RATING } from './proof.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const CSS = readFileSync(join(here, 'dealer.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n+/g, '\n').trim();
const JS_SRC = readFileSync(join(here, 'dealer.js'), 'utf8');

export const DEALER = { buyIn: 15000, tech: 65000, workOf: 25, bundleStates: 10 };
const usd = (n) => `$${n.toLocaleString('en-US')}`;
const TRAIL = [['Home', '/'], ['Dealer program', '/dealer-program/']];
const S = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

// The six jobs the owner described, laid out as six agents. `log` is the line in the walk-through.
const AGENTS = [
  ['Speed to lead', 'Replies the moment a lead comes in.', 'First reply sent', `<svg ${S}><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/></svg>`],
  ['Answers', 'Answers the buyer’s questions, so nobody waits on a callback.', 'Questions answered', `<svg ${S}><path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12z"/><path d="M9 11h6M9 14h4"/></svg>`],
  ['Follow-up', 'Stays on the lead until it is a yes or a no.', 'Follow-up running', `<svg ${S}><path d="M4 12a8 8 0 0113.7-5.7L20 8"/><path d="M20 4v4h-4"/><path d="M20 12a8 8 0 01-13.7 5.7L4 16"/><path d="M4 20v-4h4"/></svg>`],
  ['3D Builder', 'Tied straight into the 3D Builder your buyers design in.', '3D Builder connected', `<svg ${S}><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/></svg>`],
  ['Heads-up', 'Texts you when a customer needs a call, or when something changed before the final purchase order.', 'Customer needs a call: you get a text', `<svg ${S}><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10 18h4"/><path d="M9.5 8h5M9.5 11h3"/></svg>`],
  ['Price check', 'Checks the price on every order before it goes out.', 'Order price checked', `<svg ${S}><path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z"/><path d="M9 12l2.2 2.2L15 10"/></svg>`],
  ['Purchase order', 'Sends the final purchase order when the customer moves forward.', 'Final purchase order sent', `<svg ${S}><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="M8.5 13l2.5 2.5 4.5-5"/></svg>`],
  ['Manufacturer', 'Emails the manufacturer the moment the purchase order is signed, so no order is missed.', 'Signed: manufacturer emailed', `<svg ${S}><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 7l8.5 6.5L20.5 7"/></svg>`],
];
const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const NAG = NUM[AGENTS.length], NAGC = NAG[0].toUpperCase() + NAG.slice(1);

// After the signature: the three things the owner described.
const GLOVE = [
  ['Every order price-checked', 'The system checks the price on every order before it goes out, so the manufacturer gets a clean one from you.', `<svg ${S}><path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z"/><path d="M9 12l2.2 2.2L15 10"/></svg>`],
  ['Manufacturer emailed at signing', 'The moment the purchase order is signed, the manufacturer gets the email. No order is missed.', `<svg ${S}><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 7l8.5 6.5L20.5 7"/></svg>`],
  ['Site photos in one tap', 'Upload site photos to the order’s thread with one tap.', `<svg ${S}><path d="M4 8h3l1.5-2h7L17 8h3v11H4V8z"/><circle cx="12" cy="13" r="3.5"/></svg>`],
];

const VS = [
  ['A new lead', 'Waits for whoever is free', 'Answered the moment it comes in'],
  ['Questions', 'Answered on a callback', 'Answered right then'],
  ['Follow-up', 'Happens if someone remembers', 'Every lead worked to a yes or a no'],
  ['The purchase order', 'Typed up by hand', 'Sent when the customer moves forward'],
  ['Order prices', 'Checked when someone has time', 'Checked on every order'],
  ['After the signature', 'Someone has to remember the manufacturer', 'Manufacturer emailed the moment it is signed'],
  ['Your part', 'Every call, every text, every order', 'A text when a customer needs a call'],
  ['The cost', 'A payroll of closers', 'About what one employee costs'],
];

// A chatbot against this system, in three lines.
const BOT = [
  ['Waits for a question', 'Goes first, the moment the lead comes in'],
  ['Answers, then stops', 'Works the customer to the final purchase order'],
  ['Forgets when the chat closes', 'Follows up until it is a yes or a no'],
];

const GET = [
  ['The whole speed-to-lead system', `Our own software, ${NAG} agents deep. It closes the customer from the moment they come in. It is not a chatbot.`],
  ['Hands off', 'You get a text when a customer needs a call, or when something changed before the final purchase order. The rest runs without you.'],
  ['Your CRM and the 3D Builder, connected', 'The system ties straight into any major CRM and into the 3D Builder. Tell us which CRM you run when you apply.'],
  [`Bundles in ${DEALER.bundleStates} states`, `Slab-and-building bundles in ${DEALER.bundleStates} states, all scheduled by our team. One company plans the concrete and the steel.`],
  ['White glove on every order', 'Every order is price-checked, the manufacturer is emailed the moment the purchase order is signed, and site photos go onto the thread with one tap.'],
  ['The whole product line', `Steel garages, workshops, barns and carports, made to order. We engineer, deliver and install, in ${STATES.length} states. Typical prices are public on our <a href="/sizes-and-prices/">sizes and prices</a> page.`],
];

const STEPS = [
  ['Apply', 'Six questions, about two minutes. No documents.'],
  ['Fit call', 'We look at your market and your leads with you.'],
  ['Terms in writing', 'The buy-in, the technology and what you get, on paper before you pay.'],
  ['Setup', 'The system is connected to your CRM and the 3D Builder.'],
  ['Go live', 'New leads get answered. You get a text when one needs you.'],
];

export const DEALER_FAQ = [
  ['What does the dealer program cost?', `The buy-in starts at ${usd(DEALER.buyIn)}. The technology is ${usd(DEALER.tech)}, one time. Both are written into the dealer agreement before you pay anything.`],
  ['Is this a chatbot?', 'No. A chatbot waits for a question and answers it. This is our own speed-to-lead system: it replies the moment a lead comes in, answers the buyer’s questions, follows up until it is a yes or a no, price-checks the order, sends the final purchase order and emails the manufacturer the moment it is signed.'],
  ['What happens after the customer signs?', 'The system emails the manufacturer the moment the purchase order is signed, so no order is missed. Every order is price-checked before it goes out, and site photos go onto the order’s thread with one tap.'],
  ['What do I have to do on a deal?', 'It is hands off. You get a text message when a customer needs a call, or when something changed before the final purchase order goes out.'],
  ['Does it really replace a sales team?', `It costs about what one employee does, and it does the work of ${DEALER.workOf}: the first reply, the answers, the follow-up, the price check, the purchase order and the email to the manufacturer. How you staff around it is your call.`],
  ['Does it work with my CRM?', 'It ties straight into any major CRM, and into the 3D Builder. Tell us which CRM you run on the application.'],
  ['Where do you offer bundles?', `Slab-and-building bundles run in ${DEALER.bundleStates} states, all scheduled by our team. Buildings are delivered and installed in ${STATES.length} states. On the fit call we tell you what applies to your market.`],
  ['Do I have to stock buildings?', 'No. Every building is made to order, so nothing sits on your lot.'],
  ['Do you promise income?', 'No. Nobody honest can. What you make depends on your market and your work. You get the terms in writing before you pay.'],
];

const shot = (k, size) => { const p = PHOTOS[k];
  return `<figure><img src="${p.small}" srcset="${p.small} 640w, ${p.src} 1280w" sizes="(max-width:700px) 92vw, (max-width:1060px) 46vw, 380px" width="640" height="425" alt="${p.alt.replace(/"/g, '&quot;')}" loading="lazy" decoding="async"><figcaption><b>${size}</b><span>Made to order</span></figcaption></figure>`; };

// GLOGO is the Google "G" mark the rest of the site uses; pages.mjs owns it and passes it in.
export const dealerBody = ({ GLOGO }) => `<style>${CSS}</style>
<section class="dlr-dark dlr-hero"><div class="wrap"><div class="dlr-hero__grid">
<div>${breadcrumbs(TRAIL)}<span class="dlr-tag">Dealer program · By application</span>
<h1>It closes the customer. <span class="o">You get a text.</span></h1>
<p class="dlr-lead">This is not a chatbot. It is our own speed-to-lead system, and it works every customer <b>from the moment they come in to the final purchase order</b>. Hands off. It costs about what one employee does, and it does the work of ${DEALER.workOf}.</p>
<ul class="dlr-pts"><li>You get a text when a customer needs a call, or when something changed</li><li>Every order price-checked. The manufacturer emailed the moment it is signed.</li><li>Slab and building in ${DEALER.bundleStates} states, all scheduled by our team</li><li>Buy-in from ${usd(DEALER.buyIn)}. Technology ${usd(DEALER.tech)}.</li></ul>
<div class="dlr-hero__cta"><a class="btn btn--lg" href="#dlr-apply">Apply now ${ARROW}</a><a class="dlr-link" href="#dlr-team">See it work a lead</a></div></div>
<div class="sgq dlr-card" id="dlr-apply"><div class="qcard">
<div class="qhead"><div><h2>Apply for the dealer program</h2><p class="qsub">Six questions · about two minutes · we call you to talk fit and terms</p></div><span class="qmeter" id="dlr-meter" aria-hidden="true"></span></div>
<div class="qprog" hidden><i id="dlr-bar"></i></div><ol class="qtrack" id="dlr-track" aria-hidden="true"></ol>
<div class="qbody" id="dlr-body"><noscript><div class="qq">Call or text us to apply.</div><p><a href="${SITE.phoneHref}">${SITE.phone}</a></p></noscript></div>
<div class="qwin"><b>What you are applying for</b><ol class="qstamps" id="dlr-stamps" aria-label="What the dealer program includes"></ol></div>
<div class="qfoot"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>Your info is secure &amp; never shared.</div></div></div>
</div>
<div class="dlr-stats"><div><b class="n">${AGENTS.length}<small>AI agents</small></b><span>On every lead, start to finish</span></div><div><b class="n">${DEALER.workOf}<small>employees</small></b><span>The work it does, for the cost of one</span></div><div><b class="n">${DEALER.bundleStates}<small>states</small></b><span>Slab and building, scheduled for you</span></div><a class="dlr-stats__g" href="${SITE.mapUrl}" rel="noopener" target="_blank" aria-label="Rated ${RATING.value} on Google from ${RATING.count} reviews"><b class="n">${RATING.value}${GLOGO}</b><span>Google rating, ${RATING.count} reviews</span></a></div>
</div></section>

<section class="dlr-dark dlr-film"><div class="wrap">
<p class="dlr-film__k rv">This is not a chatbot</p>
<h2 class="dlr-film__h"><span class="rv">A lead does not wait for Monday.</span><span class="rv">It does not wait for lunch.</span><span class="rv o">Ours never waits at all.</span></h2>
<div class="dlr-film__row"><p class="dlr-film__p rv">Nights. Weekends. The follow-up nobody got to. The order somebody had to type. <b>That is where your hours go.</b> This system takes every one of them, and texts you when a customer needs a call.</p>
<p class="dlr-film__c rv" data-dlr-clock><span>You have been on this page</span><b class="n" id="dlr-clock">0:00</b><span>A lead that came in when you got here already has its first reply.</span></p></div>
<ol class="dlr-bot rv"><li class="dlr-bot__h"><span>A chatbot</span><span>This system</span></li>${BOT.map(([a, b]) => `<li><span>${a}</span><span>${b}</span></li>`).join('')}</ol>
</div></section>

<section class="sec"><div class="wrap"><div class="sh rv"><div><div class="eyebrow">The difference</div><h2>A sales floor, or a system that closes.</h2></div><p class="lead">If you sell buildings against this, read the right-hand column twice.</p></div>
<div class="dlr-vs__t rv"><div class="dlr-vs__r dlr-vs__r--h"><span class="dlr-vs__k"></span><span class="dlr-vs__a">The sales floor</span><span class="dlr-vs__b">Our system</span></div>${VS.map(([k, a, b]) => `<div class="dlr-vs__r"><span class="dlr-vs__k">${k}</span><span class="dlr-vs__a">${a}</span><span class="dlr-vs__b">${b}</span></div>`).join('')}</div></div></section>

<section class="dlr-dark dlr-team" id="dlr-team" data-dlr-team><div class="wrap"><div class="sh rv"><div><div class="eyebrow">The speed-to-lead train</div><h2>${NAGC} agents, coupled together.</h2></div><p class="lead">Our own software. It closes the customer from the moment they come in. Tap an agent, or run one lead down the line.</p></div>
<div class="dlr-team__grid"><ol class="dlr-ags">${AGENTS.map(([h, p, , ic], i) => `<li><button type="button" class="dlr-ag" aria-pressed="false"><span class="dlr-ag__ic">${ic}</span><span class="dlr-ag__n">Agent 0${i + 1}</span><span class="dlr-ag__h">${h}</span><span class="dlr-ag__p">${p}</span><span class="dlr-ag__st" aria-hidden="true">Done</span></button></li>`).join('')}</ol>
<div class="dlr-run"><div class="dlr-run__hd"><b>One lead, start to finish</b><span class="dlr-run__tag">Example</span></div><div class="dlr-run__bar" aria-hidden="true"><i></i></div>
<ol class="dlr-run__log"><li><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></i>A new lead lands</li>${AGENTS.map(([, , log]) => `<li><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></i>${log}</li>`).join('')}</ol>
<p class="dlr-run__end">The manufacturer has the order. Hands off.</p>
<button type="button" class="dlr-run__btn">Run a lead <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div></div>
<ul class="dlr-plug rv"><li>Runs inside any major CRM</li><li>Tied into the 3D Builder</li><li>Texts you when it needs you</li></ul>
<p class="dlr-team__foot rv"><b>It costs about what one employee does. It does the work of ${DEALER.workOf}.</b> The first reply, the answers, the follow-up, the price check, the purchase order and the email to the manufacturer.</p></div></section>

<section class="sec dlr-glove-sec"><div class="wrap"><div class="sh rv"><div><div class="eyebrow">White glove</div><h2>After the signature, it keeps working.</h2></div><p class="lead">On every order, the manufacturer sees a dealer who is on point.</p></div>
<ol class="dlr-glove">${GLOVE.map(([h, p, ic]) => `<li class="rv"><span class="dlr-glove__ic">${ic}</span><h3>${h}</h3><p>${p}</p></li>`).join('')}</ol></div></section>

<section class="sec dlr-leak" data-dlr-leak><div class="wrap"><div class="sh rv"><div><div class="eyebrow">Your hours</div><h2>How much of your month goes to working leads by hand?</h2></div><p class="lead">Move the sliders. These are your numbers, not ours.</p></div>
<div class="dlr-leak__card rv"><div class="dlr-leak__in"><div class="dlr-leak__f"><label for="dlr-leads">Leads you get a month <output id="dlr-leads-o" for="dlr-leads">120</output></label><input class="dlr-rg" id="dlr-leads" type="range" min="10" max="500" step="10" value="120"></div>
<div class="dlr-leak__f"><label for="dlr-mins">Minutes of calls, texts, follow-up and paperwork on each one <output id="dlr-mins-o" for="dlr-mins">45</output></label><input class="dlr-rg" id="dlr-mins" type="range" min="5" max="180" step="5" value="45"></div>
<div class="dlr-leak__f"><label for="dlr-fast">Answered in the first hour <output id="dlr-fast-o" for="dlr-fast">30%</output></label><input class="dlr-rg" id="dlr-fast" type="range" min="0" max="100" step="5" value="30"></div></div>
<div class="dlr-leak__out" aria-live="polite"><div class="dlr-leak__two"><p><span class="dlr-leak__big n" id="dlr-hours">90</span><span>hours a month working leads by hand. That is <b class="n" id="dlr-days">135</b> working days a year.</span></p>
<p><span class="dlr-leak__big n" id="dlr-wait">84</span><span>leads a month wait more than an hour for a person. That is <b class="n" id="dlr-wait-yr">1,008</b> a year.</span></p></div>
<small>Your numbers, plain arithmetic. A working day is counted as eight hours. Nothing here is an estimate from us.</small><a class="btn" href="#dlr-apply" data-dlr-go>Get those hours back ${ARROW}</a></div></div></div></section>

<section class="sec"><div class="wrap"><div class="sh rv"><div><div class="eyebrow">What you get</div><h2>The whole machine, not a login.</h2></div><p class="lead">The system, the product line and the crews behind it.</p></div>
<ol class="dlr-get">${GET.map(([h, p], i) => `<li class="rv"><i>0${i + 1}</i><h3>${h}</h3><p>${p}</p></li>`).join('')}</ol>
<div class="dlr-shots rv">${shot('s30x40', '30×40×12')}${shot('s40x60', '40×60×14')}${shot('s24x30', '24×30×10')}</div></div></section>

<section class="dlr-dark dlr-cost" id="dlr-cost"><div class="wrap"><div class="sh rv"><div><div class="eyebrow">The investment</div><h2>Two numbers. Said out loud.</h2></div><p class="lead">No “call for pricing”. You know where it starts before you apply.</p></div>
<div class="dlr-cost__row rv"><div class="dlr-cost__t"><span class="dlr-cost__k">Dealer buy-in</span><span class="dlr-cost__n n">${usd(DEALER.buyIn)}<small>To start</small></span><p>Your place in the program: the product line and our team behind you.</p></div>
<span class="dlr-cost__plus" aria-hidden="true"><b><i>+</i></b></span>
<div class="dlr-cost__t"><span class="dlr-cost__k">Technology</span><span class="dlr-cost__n n">${usd(DEALER.tech)}<small>One time</small></span><p>The whole speed-to-lead system, tied into your CRM and the 3D Builder.</p></div></div>
<p class="dlr-cost__big rv">The cost of one employee. <span class="o">The work of ${DEALER.workOf}.</span></p>
<ul class="dlr-cost__fine rv"><li><b>In writing first</b>Both numbers and what they cover are in the dealer agreement before you pay anything.</li><li><b>No income promised</b>What you make depends on your market and your work.</li><li><b>By application</b>We talk through your market with you before anyone signs.</li></ul>
<div class="dlr-cost__cta"><a class="btn btn--lg" href="#dlr-apply">Apply now ${ARROW}</a><a class="dlr-link" href="${SITE.phoneHref}">Or call ${SITE.phone}</a></div></div></section>

<section class="sec"><div class="wrap"><div class="sh rv"><div><div class="eyebrow">Who it fits</div><h2>This is not for everybody.</h2></div></div>
<div class="dlr-fit"><div class="rv"><h3>It fits if</h3><ul><li>You already get leads, or you know how to get them.</li><li>You want your nights and weekends back.</li><li>You want a system working them instead of a payroll.</li><li>You want one company behind the building: steel, slab, delivery and install.</li></ul></div>
<div class="dlr-fit--no rv"><h3>It is not for you if</h3><ul><li>You want to try it for a month and see.</li><li>You want income promised up front.</li><li>You would rather keep working every lead by hand.</li></ul></div></div></div></section>

<section class="sec sec--dark2"><div class="wrap"><div class="sh rv"><div><div class="eyebrow">How it goes</div><h2>From application to live.</h2></div></div>
<ol class="np np--5 rv">${STEPS.map(([h, p], i) => `<li><span class="np__n n">${i + 1}</span><div><h3>${h}</h3><p>${p}</p></div></li>`).join('')}</ol><div class="np__cta rv"><a class="btn btn--lg" href="#dlr-apply">Apply now ${ARROW}</a></div></div></section>

<section class="sec sec--paper" id="faq"><div class="wrap split"><div class="rv"><div class="eyebrow">Before you ask</div><h2>Straight answers.</h2><p class="lead" style="margin-top:18px">Rather talk? Call <a href="${SITE.phoneHref}" class="o" style="font-weight:800">${SITE.phone}</a>.</p></div><div class="rv">${faqBlock(DEALER_FAQ)}</div></div></section>
${ctaBand('Put the whole system on your leads.', 'Six questions, about two minutes. We call you to talk fit and terms.', ['#dlr-apply', 'Apply Now'])}
<script>${JS_SRC.replaceAll('__BUYIN__', usd(DEALER.buyIn)).replaceAll('__TECH__', usd(DEALER.tech)).replace(/<\/script/gi, '<\\/script')}</script>`;

export const dealerPage = (parts) => ({
  path: '/dealer-program/', quiz: false, popup: false,
  bar: { href: '#dlr-apply', label: 'Apply Now', items: [`${AGENTS.length} AI agents on every lead`, `Slab + building in ${DEALER.bundleStates} states, scheduled by our team`, 'Not a chatbot', `The cost of one employee, the work of ${DEALER.workOf}`, 'Every order price-checked', 'Manufacturer emailed the moment it is signed', 'You get a text when a customer needs a call', 'Ties into your CRM and the 3D Builder', `Buy-in from ${usd(DEALER.buyIn)}`] },
  ld: [crumbLD(TRAIL), faqLD(DEALER_FAQ)],
  title: 'Dealer Program With an AI Sales Team | Southern Garage Co.',
  desc: `Not a chatbot. Our own speed-to-lead system works steel building customers from first reply to purchase order. Buy-in from ${usd(DEALER.buyIn)}, technology ${usd(DEALER.tech)}.`,
  body: dealerBody(parts),
});
