// Local data and the blocks built from it: city records, the coverage map, the live slab forecast, the climate calendar.
// City facts come from src/localdata.json (tools/localdata.py: National Weather Service + NOAA 1991-2020 normals).
// Map geometry comes from src/usmap.mjs (tools/usmap.mjs). Nothing in this file is typed-in weather or geography.
import { readFileSync } from 'node:fs';
import { SITE, STATES, STEPS, PHOTOS } from './data.mjs';
import { STATE_INFO } from './states.mjs';
import { MAP } from './usmap.mjs';
import { ARROW, esc } from './lib.mjs';

const RAW = JSON.parse(readFileSync(new URL('./localdata.json', import.meta.url), 'utf8'));
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const r0n = (n) => Math.round(n);
const sum = (a) => a.reduce((x, y) => x + (y || 0), 0);
const full = (a) => a.every((v) => v != null);
const r0 = (n) => Math.round(n), r1 = (n) => (Math.round(n * 10) / 10).toFixed(1);
export const list = (a) => (a.length < 2 ? a.join('') : a.length === 2 ? a.join(' and ') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);

// Month indexes -> "October through December", "April, May and October". Wraps the year so Dec-Feb reads as one run.
function monthRuns(idx) {
  if (!idx.length) return '';
  if (idx.length === 12) return 'every month';
  const on = Array.from({ length: 12 }, (_, i) => idx.includes(i)), runs = [];
  const start = on.findIndex((v, i) => v && !on[(i + 11) % 12]);
  for (let k = 0, i = start; k < 12; k++, i = (i + 1) % 12) { if (!on[i]) continue; const last = runs[runs.length - 1]; if (last && (last[1] + 1) % 12 === i) last[1] = i; else runs.push([i, i]); }
  return list(runs.map(([a, b]) => (a === b ? MONTH[a] : (b - a + 12) % 12 === 1 ? `${MONTH[a]} and ${MONTH[b]}` : `${MONTH[a]} through ${MONTH[b]}`)));
}

// What the 30-year normals say about pouring concrete here. Thresholds are the common field rules:
// protect a pour when nights freeze, start at dawn when highs pass 90, and plan around the wettest months.
function climate(n) {
  const grade = n.lo.map((_, i) => ((n.frzNights[i] || 0) >= 8 || n.hi[i] < 52 ? 'cold' : n.hi[i] >= 89.5 ? 'hot' : (n.rain[i] >= 5.4 || (n.wetDays[i] || 0) >= 10) ? 'wet' : 'prime'));
  const idx = (g) => grade.map((x, i) => (x === g ? i : -1)).filter((i) => i >= 0);
  const wettest = n.rain.indexOf(Math.max(...n.rain)), driest = n.rain.indexOf(Math.min(...n.rain));
  return { rain: sum(n.rain), wetDays: full(n.wetDays) ? sum(n.wetDays) : null, frz: sum(n.frzNights), hot: sum(n.hotDays), snow: full(n.snow) ? sum(n.snow) : null,
    wettest, driest, grade, prime: idx('prime'), cold: idx('cold'), hotM: idx('hot'), wet: idx('wet'), julHi: n.hi[6], janLo: n.lo[0] };
}

// NOAA station names come abbreviated ("Birmingham Ap", "Clanton 2 Ne"); spell them out.
const STN = [[/\bAp\b/g, 'Airport'], [/\bIntl\b/g, 'International'], [/\bRgnl\b/g, 'Regional'], [/\bDwtn\b/g, 'Downtown'], [/\bFld\b/g, 'Field'], [/\bCo\b/g, 'County'], [/\bMuni\b/g, 'Municipal'], [/\bNas\b/g, 'NAS'], [/\bWtp\b/g, 'Water Plant'], [/\bMcd\b/g, 'MCD'], [/\bU Of M\b/g, 'University of Missouri'], [/\bWbo\b/g, 'Weather Office'], [/\bFt\b/g, 'Fort'], [/\bExec\b/g, 'Executive'], [/\bUniv\b/g, 'University'], [/\bGa\b/g, 'Georgia'], [/\bSt\b(?!\.)/g, 'St.'], [/\bL&D\b/g, 'Lock and Dam'], [/\s+/g, ' '], [/(\d) ?([NSEW][nsew]{0,2})$/, (m, d, x) => `${d} ${x.toUpperCase()}`]];
const stationName = (n) => STN.reduce((x, [a, b]) => x.replace(a, b), n);
function countyLabel(c) {
  if (c.st === 'louisiana') return `${c.county} Parish`;
  if (c.county === 'St. Louis City') return 'the City of St. Louis';
  if (c.county.startsWith('City of ')) return `the ${c.county}`;
  return `${c.county} County`;
}

export const PLACES = Object.entries(RAW).map(([key, c]) => {
  const state = STATES.find((s) => s.slug === c.st);
  const normals = { ...c.normals, station: stationName(c.normals.station) };
  return { ...c, normals, key, state, ab: state.ab, path: `/steel-buildings/${c.st}/${c.slug}/`, countyFull: countyLabel(c), countyShort: countyLabel(c).replace(/^the /, ''), independent: c.county.includes('City'), inCounty: c.county.includes('City') ? `${c.name} is an independent city in ${state.name}` : `${c.name} is in ${countyLabel(c)}`, clim: climate(c.normals), gridId: `${c.grid[0]}/${c.grid[1]},${c.grid[2]}` };
});
export const placesIn = (stSlug) => PLACES.filter((p) => p.st === stSlug);
export const HQ = PLACES.find((p) => p.key === 'alabama/clanton');

// Data the browser needs: every city (for "nearest to you") and a line per state. Written into /assets/local.js by build.mjs.
export const clientData = () => `window.SG_PLACES=${JSON.stringify(PLACES.map((p) => [p.key, p.name, p.ab, p.lat, p.lon, p.gridId, p.countyShort, Math.round(p.clim.rain), Math.round(p.clim.frz), Math.round(p.clim.hot)]))};window.SG_STATES=${JSON.stringify(Object.fromEntries(STATES.map((s) => [s.ab, { n: s.name, s: s.slug, b: STATE_INFO[s.slug].blurb }])))};window.SG_HQ=${JSON.stringify(HQ.key)};`;

// ---------- Live slab forecast (markup; /assets/local.js fills it from api.weather.gov) ----------
// `geo` lets the widget follow the visitor: true = anywhere we have a city, or a state abbreviation = only inside that state.
export const slabForecast = ({ place = HQ, geo = false, cls = '' } = {}) => `<div class="wx ${cls}" data-wx data-grid="${place.gridId}" data-wx-label="${esc(`${place.name}, ${place.ab}`)}"${geo ? ` data-wx-geo="${geo === true ? '*' : geo}"` : ''}>
<div class="wx__top"><div class="wx__where"><small>Slab forecast</small><b data-wx-place>${place.name}, ${place.ab}</b></div><p class="wx__call" data-wx-call>Checking the National Weather Service forecast…</p></div>
<ol class="wx__days" data-wx-days aria-live="polite">${'<li class="wx__d is-wait"><b>&nbsp;</b><i></i><span>&nbsp;</span><em>&nbsp;</em></li>'.repeat(6)}</ol>
<p class="wx__src"><span data-wx-stamp>National Weather Service forecast.</span> A good pour day is dry, above 50°F, with no freeze that night. Our crew makes the final call on site.</p></div>`;

// ---------- Climate calendar: twelve months of NOAA normals, graded for concrete work ----------
const GRADE = { prime: 'Prime', wet: 'Wet', hot: 'Hot', cold: 'Cold' };
export function climateCalendar(p) {
  // Bars float from the average daily low to the average daily high on a fixed 10-100°F scale, so every city reads against the same 50°F and 32°F lines.
  const n = p.normals, c = p.clim, pct = (t) => Math.max(0, Math.min(100, ((t - 10) / 90) * 100)).toFixed(1);
  const cols = n.rain.map((r, i) => `<li class="cal__m is-${c.grade[i]}"><span class="cal__bar"><i style="--b:${pct(n.lo[i])}%;--h:${(pct(n.hi[i]) - pct(n.lo[i])).toFixed(1)}%"></i></span><b>${MON[i]}</b><span class="cal__t n">${r0(n.hi[i])}°<small>${r0(n.lo[i])}°</small></span><em class="n">${r1(r)}″ rain</em><u>${GRADE[c.grade[i]]}</u></li>`).join('');
  return `<figure class="cal" aria-label="Average monthly rainfall and temperatures in ${esc(p.name)}, graded for pouring concrete"><ol class="cal__grid">${cols}</ol>
<figcaption><span class="cal__key"><i></i>Easiest months to pour</span><small>Each bar runs from the average daily low to the average daily high. The upper line is 50°F, the mark we like for a pour. The lower line is freezing. Source: NOAA 1991–2020 climate normals, ${esc(p.normals.station)} station (${p.normals.stationId}).</small></figcaption></figure>`;
}

// Sentences built from the normals. Used for the page lead, the condition rows and the FAQ, so each city reads from its own numbers.
export function climateFacts(p) {
  const c = p.clim, n = p.normals, where = p.name;
  const rainLine = `${r0(c.rain)} inches of rain in an average year${c.wetDays ? `, spread over about ${r0(c.wetDays)} wet days` : ''}`;
  const frzLine = c.frz < 3 ? 'almost no freezing nights' : `about ${r0(c.frz)} nights at or below freezing`;
  const best = c.prime.length ? monthRuns(c.prime) : null;
  const conds = [];
  conds.push(['Rain', `${r0(c.rain)} inches a year`, `${where} gets about ${rainLine}. ${MONTH[c.wettest]} is the wettest month (${r1(n.rain[c.wettest])} in.) and ${MONTH[c.driest]} the driest (${r1(n.rain[c.driest])} in.). The pad is graded so water runs away from the slab, and a vertical roof sheds it straight off the eave.`]);
  if (c.snow != null && c.snow >= 8) conds.push(['Snow', `${r0(c.snow)} inches of snow a year`, `Snow sits on a roof as weight. In ${where} we quote a certified building with the snow load your permit office asks for, and a vertical roof so it slides off instead of packing in the ribs.`]);
  conds.push(c.frz >= 20
    ? ['Cold', `${r0(c.frz)} freezing nights a year`, `Nights drop to freezing about ${r0(c.frz)} times a year here, mostly ${monthRuns(c.cold) || 'in midwinter'}. Fresh concrete has to be kept from freezing while it cures, so winter pours are scheduled around the forecast and protected.`]
    : ['Cold', c.frz < 3 ? 'Frost is rare' : `Only ${r0(c.frz)} freezing nights a year`, `${where} sees ${frzLine} in an average year, so concrete can be poured in nearly any month. The forecast for the week matters more than the season.`]);
  if (c.hot >= 25) conds.push(['Heat', `${r0(c.hot)} days at 90°F or hotter`, `Average July highs reach ${r0(c.julHi)}°F. In that heat a slab is poured early in the day and kept damp so it does not dry too fast, and insulation makes the difference between a shop you can work in and one you cannot.`]);
  const faq = [
    [`When is the best time of year to pour a concrete slab in ${where}?`, `There is no closed season for concrete in ${where}; the forecast for the week decides the day. ${best ? `On the 30-year averages the easiest months are ${best}: mild highs, few freezing nights and less rain.` : 'On the 30-year averages no month is free of heat, rain or frost.'} ${MONTH[c.driest]} is the driest month (${r1(n.rain[c.driest])} in.) and ${MONTH[c.wettest]} the wettest (${r1(n.rain[c.wettest])} in.). Source: NOAA 1991–2020 normals, ${n.station} station.`],
    [`How much rain${c.snow != null && c.snow >= 3 ? ' and snow' : ''} does a steel building in ${where} have to handle?`, `About ${rainLine}${c.snow != null && c.snow >= 3 ? `, plus roughly ${r0(c.snow)} inches of snow` : ''}. There are ${frzLine} and about ${r0(c.hot)} days at 90°F or hotter. Those numbers are why we talk through roof style, insulation and drainage before you order.`],
  ];
  return { conds: conds.slice(0, 4), faq, best, rainLine, frzLine };
}

// ---------- Coverage map ----------
const stateOf = (ab) => STATES.find((s) => s.ab === ab);
export function coverageMap({ h = 'Where we build.', lead = `${STATES.length} states, one crew standard. Pick yours to see what the ground and the weather ask of a building there, and the cities we have local pages for.`, eyebrow = 'Coverage map', id = 'areas', tag = 'h2' } = {}) {
  const paths = Object.entries(MAP.states).map(([ab, s]) => (s.on
    ? `<path class="map__st on" data-ab="${ab}" d="${s.d}" tabindex="0" role="button" aria-label="${stateOf(ab).name}: show details"/>`
    : `<path class="map__st" d="${s.d}"/>`)).join('');
  const labels = Object.entries(MAP.states).filter(([, s]) => s.on).map(([ab, s]) => `<text class="map__lb" data-lb="${ab}" x="${s.c[0]}" y="${s.c[1]}">${ab}</text>`).join('');
  const dots = PLACES.filter((p) => p.key !== HQ.key).map((p) => { const [x, y] = MAP.pts[p.key]; return `<a href="${p.path}" class="map__city" data-in="${p.ab}" aria-label="${esc(p.name)}, ${p.ab}"><circle cx="${x}" cy="${y}" r="9" class="map__hit"/><circle cx="${x}" cy="${y}" r="3.4"/><title>${esc(p.name)}, ${p.ab}</title></a>`; }).join('');
  const [hx, hy] = MAP.hq;
  const hq = `<a href="${HQ.path}" class="map__hq" aria-label="${SITE.city}, Alabama: our home base"><circle class="map__pulse" cx="${hx}" cy="${hy}" r="7"/><circle cx="${hx}" cy="${hy}" r="6.5"/><text x="${hx + 13}" y="${hy + 4.5}">${SITE.city}</text></a>`;
  const panels = STATES.map((s) => { const info = STATE_INFO[s.slug], cities = placesIn(s.slug);
    return `<article class="map__panel${s.ab === 'AL' ? ' on' : ''}" data-panel="${s.ab}"><p class="map__kick"><span class="n">${s.ab}</span>We install here</p><h3>${s.name}</h3><p class="map__blurb">${info.blurb}</p>
<ul class="map__tags">${info.conds.slice(0, 3).map(([t, hh]) => `<li><b>${t}</b>${hh}</li>`).join('')}</ul>
<p class="map__sub">Local pages</p><div class="chips">${cities.map((c) => `<a class="chip chip--go" href="${c.path}">${c.name}</a>`).join('')}</div>
<a class="btn" href="/steel-buildings/${s.slug}/">Steel buildings in ${s.name} ${ARROW}</a></article>`; }).join('');
  return `<section class="sec sec--dark2 cov" id="${id}"><div class="wrap"><div class="sh sh--pair rv"><div><div class="eyebrow">${eyebrow}</div><${tag}>${h}</${tag}></div><p class="lead">${lead}</p></div>
<div class="cov__grid rv" data-map><div class="cov__map"><svg class="map" viewBox="0 0 ${MAP.w} ${MAP.h}" role="group" aria-label="Map of the ${STATES.length} states where Southern Garage delivers and installs">${paths}${labels}${dots}${hq}</svg>
<p class="cov__key"><span><i class="k-hq"></i>${SITE.city}, AL: home base</span><span><i class="k-city"></i>City with a local page</span><span><i class="k-on"></i>States we install in</span></p></div>
<div class="cov__side"><div class="zip zip--bar" data-zip-main><form class="zip__row" data-zip><label class="sr" for="zipin">Your ZIP code</label><input id="zipin" inputmode="numeric" maxlength="5" placeholder="Your ZIP code" autocomplete="postal-code"><button class="btn" type="submit">Check</button></form><div class="zip__res" aria-live="polite"></div></div>
<label class="cov__pick"><span class="sr">Choose a state</span><select data-map-pick>${STATES.map((s) => `<option value="${s.ab}"${s.ab === 'AL' ? ' selected' : ''}>${s.name}</option>`).join('')}</select></label>
<div class="map__panels">${panels}</div></div></div></div></section>`;
}

// ---------- Home: the pieces that follow the visitor ----------
// Callouts pinned to the hero photo. x / y are percentages of the square source photo (public/covers/hero-sq-1400.webp).
const SPOTS = [
  [70, 53, 'Galvalume roof', 'Or any roof color in the 3D designer.'],
  [37, 66, 'Roll-up doors', 'Sized to what you park. Add as many as you need.'],
  [80, 73, 'Two-tone wainscot', 'A second color along the bottom of the wall.'],
  [36, 77.5, 'Concrete, poured by us', 'Same crew, same invoice.'],
];
export const heroSpots = () => `<div class="spots" data-spots data-ox="0" data-oy="72">${SPOTS.map(([x, y, h, p]) => `<button type="button" class="spot" data-x="${x}" data-y="${y}"><i></i><span><b>${h}</b>${p}</span></button>`).join('')}</div>`;
export const heroForecast = () => `<a class="hero__wx" href="#concrete" data-wx data-wx-mini data-wx-geo="*" data-grid="${HQ.gridId}" data-wx-label="${HQ.name}, ${HQ.ab}"><small>Slab forecast<b data-wx-place>${HQ.name}, ${HQ.ab}</b></small><ol class="wx__days" data-wx-days>${'<li class="wx__d is-wait"><b>&nbsp;</b><i></i><span>&nbsp;</span><em>&nbsp;</em></li>'.repeat(3)}</ol></a>`;
export const localBar = () => `<div class="lbar" data-local><div class="wrap lbar__in"><p class="lbar__where"><i></i><small data-l="kick">Home base</small><b data-l="place">${HQ.name}, ${HQ.ab}</b></p>
<dl><div><dt>County</dt><dd data-l="county">${HQ.countyShort}</dd></div><div><dt>Rain a year</dt><dd class="n"><span data-l="rain">${r0(HQ.clim.rain)}</span> in.</dd></div><div><dt>Freezing nights</dt><dd class="n" data-l="frz">${r0(HQ.clim.frz)}</dd></div><div><dt>Days at 90°F+</dt><dd class="n" data-l="hot">${r0(HQ.clim.hot)}</dd></div></dl>
<a class="lbar__go" data-l="link" href="${HQ.path}"><span>${HQ.name} page</span> ${ARROW}</a></div></div>`;

// ---------- Real slab photos (public/pads; originals in photos-src/pads) ----------
const PADS = { trowel: [914, 'Power trowel on a freshly poured concrete slab with the crew in the background'], stubs: [936, 'Finished concrete slab with plumbing stub-ups and an entry apron on red clay'], crew: [1707, 'Southern Garage crew finishing a large concrete slab under a blue sky'], edge: [1963, 'Thickened, formed edge of a new concrete slab in front of pines'],
  rain: [1504, 'Wet concrete slab and apron after rain, with pines behind'], 'joints-field': [1152, 'New concrete slab with saw-cut control joints in an open field'], joints: [1200, 'Concrete slab with saw-cut control joints in evening light'], yard: [1104, 'New slab with stub-ups inside a fenced back yard'], apron: [1080, 'Slab and entry apron in a fenced yard at sunset'] };
export const padSrc = (k, w = 1600) => `/pads/${k}-${w}.webp`;
// A job photo with the brand tag and a word set over it.
export const shot = (k, word, line, { cls = '', eager = false, sizes = '(max-width:900px) 100vw, 50vw', tag = 'Job photo' } = {}) => `<figure class="shot ${cls}" style="--ar:1600/${PADS[k][0]}"><img src="${padSrc(k)}" srcset="${padSrc(k, 800)} 800w, ${padSrc(k)} 1600w" sizes="${sizes}" alt="${esc(PADS[k][1])}" width="1600" height="${PADS[k][0]}"${eager ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'}><figcaption><small>Southern Garage Co. · ${tag}</small>${word ? `<b>${word}</b>` : ''}${line ? `<span>${line}</span>` : ''}</figcaption></figure>`;

export const slabSection = () => `<section class="sec slab" id="concrete"><div class="wrap"><div class="sh sh--pair rv"><div><div class="eyebrow">Concrete</div><h2>We pour the slab, too.</h2></div><p class="lead">Most steel quotes stop at the steel and leave the concrete to you. Ours is the same crew, on the same invoice, pouring to the same plans the building is made from.</p></div>
<div class="slab__grid"><div class="slab__main rv">${shot('crew', 'Poured by us.', 'Our crew on a slab, before the steel arrives.', { sizes: '(max-width:900px) 100vw, 46vw' })}</div>
<div class="slab__side rv">${slabForecast({ geo: true })}<div class="slab__pair">${shot('trowel', '', 'Troweled smooth', { sizes: '(max-width:900px) 50vw, 24vw' })}${shot('joints', '', 'Joints cut', { sizes: '(max-width:900px) 50vw, 24vw' })}</div>
<div class="phero__cta"><a class="btn" href="/concrete-slabs/">How we pour a slab ${ARROW}</a><a class="btn btn--ghost" href="/#sg-quote">Price slab + building</a></div></div></div></div></section>`;

// ---------- The six steps, arriving on a phone ----------
const NOTES = ['Your 3D design is saved. Size, doors and colors are all on file.', 'Your quote is ready: slab, steel, doors, delivery and install on one page.', `Order confirmed. Your price is locked in writing for ${SITE.priceLockMonths} months.`, 'Your building is in fabrication, made to your order.', 'The crew is on site today. Steel is going up.', 'All done. Ready for your walk-around?'];
export const phoneSequence = () => `<section class="sec sec--dark2 seq" id="steps" data-seq><div class="wrap seq__grid"><div class="rv"><div class="eyebrow">How it goes</div><h2>Six steps. You can sit out most of them.</h2><p class="lead" style="margin-top:18px">From the first tap to the walk-around, you always know which step you are on.</p>
<ol class="seq__steps">${STEPS.map(([h, p], i) => `<li><button type="button" class="seq__step"><span class="n">${String(i + 1).padStart(2, '0')}</span><span><b>${h}</b><span>${p}</span></span></button></li>`).join('')}</ol></div>
<div class="seq__stage rv"><div class="lockp"><div class="lock"><img class="lock__bg" src="${PHOTOS.hero.small}" alt="" width="700" height="700" loading="lazy" decoding="async"><div class="lock__bar"><span data-seq-clock>9:41</span><i></i><span class="lock__sig"><i></i><i></i><i></i><i></i></span></div>
<div class="lock__time"><span data-seq-date>&nbsp;</span><b data-seq-clock>9:41</b></div>
<div class="lock__list" aria-label="Example project updates">${NOTES.map((t, i) => `<div class="nt"><img src="/icon-192.png" alt="" width="34" height="34" loading="lazy"><div><p><b>Southern Garage Co.</b><small>Step ${i + 1} of ${NOTES.length}</small></p><span>${t}</span></div></div>`).join('')}</div></div></div>
<div class="seq__ctl"><button type="button" data-seq-again>Replay</button><button type="button" data-seq-sound aria-pressed="false"><span>Sound off</span></button></div>
<p class="note">Example messages. Your updates come from your project contact, by call or text.</p></div></div></section>`;
