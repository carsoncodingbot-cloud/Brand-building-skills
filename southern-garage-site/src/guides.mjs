// Buyer guides added Dec 2026. Every fact here comes from one of four places:
//  - the owner's own job posts and photos (BUILDS in proof.mjs, each linked to its public post),
//  - the owner's prices (PRICES, never rounded or recomputed),
//  - the owner's build rules (roof and siding direction by size, door height by wall height, roof pitch),
//  - the color list in the owner's 3D designer (designer.json).
// Nothing is quoted from a third party and there are no invented figures. Where we do not have a number, the text says to get it in writing.
export const guideData = ({ SITE, SIZES, PRICES, DESIGNER, BUILDS, priceOf, faqLD, esc, fmtDate }) => {
  // Note: on the owner's page the 30×40 lean-to picture is attached to the Aug 22 'slab first or steel first' post (builds/10), so that is the post it links to.
  const B = (n) => BUILDS.find((b) => b.img === `/builds/${n}.webp`);
  const fig = (n, alt, cap) => { const b = B(n); return `<figure class="pfig"><img src="${b.img}" alt="${esc(alt)}" loading="lazy" decoding="async" width="720" height="720"><figcaption>${cap} Posted ${fmtDate(b.date)}. <a href="${b.url}" rel="noopener" target="_blank">See the post</a></figcaption></figure>`; };
  const quote = (text, n) => { const b = B(n); return `<blockquote class="pq"><p>${text}</p><cite>Southern Garage Co., job post, ${fmtDate(b.date)}. <a href="${b.url}" rel="noopener" target="_blank">Read it</a></cite></blockquote>`; };
  // Pictures made for this site from our own reference photos. Always labelled, never shown as a customer's job.
  const ill = (name, alt, cap) => `<figure class="pfig"><img src="/blog/${name}-1280.webp" alt="${esc(alt)}" loading="lazy" decoding="async" width="1280" height="720"><figcaption>${cap} Illustration made for this guide, not a photo of a customer’s job.</figcaption></figure>`;
  const faq = (qa) => `<h2 id="questions">Common questions</h2>${qa.map(([q, a]) => `<h3 class="prose__h3">${q}</h3><p>${a}</p>`).join('')}`;
  const table = (head, rows) => `<div class="ptab__w"><table class="ptab"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
  const priced = SIZES.filter((s) => PRICES[s.slug]);
  const sz = (s) => `<a href="/steel-buildings/${s.slug}/">${s.w}×${s.l}×${s.h}</a>`;
  const quoteLink = `<a href="/#sg-quote">get your whole number in about 30 seconds</a>`;
  // Owner's build rule (picture guide, rules 1 and 2): 30 ft wide and under and 35 ft long and under = horizontal roof; anything longer or wider = vertical roof.
  const roofOf = (s) => (s.w <= 30 && s.l <= 35 ? 'A-frame, sheets run the length' : 'Vertical, sheets run ridge to eave');
  const sidingOf = (s) => (s.w <= 30 ? 'Horizontal' : 'Vertical');

  // ---------- 1. Insulation ----------
  const insulation = () => {
    const qa = [
      ['Does a metal building need insulation?', 'If it only keeps rain off a tractor, you can live without it. If you store tools, a vehicle, feed or anything that rusts or molds, or you plan to work inside, insulate it. Bare steel drips on humid mornings and the drips land on whatever is under the roof.'],
      ['What is the best insulation for a metal building?', 'For a new building, a faced fiberglass blanket put on during the build is the simple answer, because it covers the walls and the roof before the sheets go on. For a building that is already standing, spray foam or foam board from the inside are the usual routes.'],
      ['How much is a 30x50 metal garage with insulation?', 'A 30×50×12 with two 10′ × 10′ roll-up doors and a walk-in door is typically $19,299 plus tax with 2-inch fiberglass on the whole building, or $15,899 plus tax with double bubble insulation in the roof only. Both are for the building, delivered and installed. These are typical prices, not a quote. Your exact price depends on where the building goes. Prices effective December 13, 2026. See the <a href="/metal-garage-layouts/#insulated">insulated layouts</a>.'],
      ['Can I insulate a metal building after it is built?', 'Yes, but it is more work. The sheets are already screwed down, so everything has to be fitted from the inside, around the frame. That is why we tell people to decide before the build.'],
      ['Do you install the insulation?', 'Yes. Our package is 2 inch fiberglass on the walls and the roof, put on by our own crew while the building goes up. It is a line on your written quote.'],
      ['How much does it cost to insulate a metal building?', 'It depends on the size of the building, so we do not publish one number for it. Ask for the building with and without insulation and you will see both prices in writing.'],
    ];
    return {
      top: `<p>Stand inside a bare metal building on a humid Alabama morning and you will hear it before you see it. Water drips off the underside of the roof onto the truck, the tools and the floor. Nothing is leaking. The building is sweating. This guide explains why that happens, the four common ways to insulate a metal building, and why the cheapest time to do it is before the sheets go on.</p>
<h2 id="why">Why a metal building sweats</h2>
<p>Steel changes temperature fast. Overnight the roof and walls cool down. In the morning the air warms up and carries more moisture, and when that damp air touches steel that is still cool, the moisture turns to water on the metal. It is the same thing that happens on a cold glass of tea on the porch.</p>
<p>The roof is the worst spot, because the water has nowhere to go but down. In the South the air is damp most of the year, so a bare building can sweat in July and in January.</p>
<h2 id="real-job">What it looks like on a real job</h2>
${fig('06', 'Inside a steel building near Huntsville, Alabama: white insulation covers the walls and the roof behind the steel frame, with roll-up doors along one wall', 'Inside a 30×50×12 we built outside Huntsville, Alabama. The white on the walls and roof is the 2 inch fiberglass insulation.')}
${quote('“If you’ve ever stood in a metal building on a humid morning, you know why it’s there. They sweat. Ceiling drips on everything under it. The insulation keeps the condensation down and takes the edge off in July and January both. Cheap to add during the build. A pain to add after.”', '06')}
<p>Look at the photo again. The steel frame is in front of the white. The insulation sits between the frame and the outside sheets, so it covers the whole wall and the whole roof with no gaps at the framing. That only works while the building is going up.</p>
<h2 id="types">Four ways to insulate a metal building</h2>
<h3 class="prose__h3">1. Fiberglass blanket with a facing</h3>
<p>This is the roll insulation you see in most insulated metal buildings, and it is what we install: 2 inches of fiberglass with a white facing on the inside. It goes on with the sheets, covers walls and roof, and leaves a clean white interior.</p>
${ill('ill-insulated-interior', 'Inside an empty steel garage with white faced insulation covering the walls and the roof behind the steel frame, one roll-up door open and one closed', 'A faced fiberglass blanket covering the walls and the roof, seen from inside. The steel frame stands in front of it.')}
<h3 class="prose__h3">2. Spray foam</h3>
<p>Foam is sprayed onto the inside of the sheets after the building is standing. It sticks to the steel, so damp air cannot reach the metal. It is a separate trade with a separate bill, and it is the usual choice for a building that was put up bare.</p>
<h3 class="prose__h3">3. Foam board</h3>
<p>Rigid boards are cut and fitted between the frame members from the inside. It is slow work, and every gap you leave is a cold spot where water can still form, but an owner can do it without a crew.</p>
<h3 class="prose__h3">4. Reflective foil or bubble wrap</h3>
<p>These are thin rolls with a shiny face. They are easy to hang and sold mostly to cut drip under a roof. They are thin, so ask for the R-value in writing before you compare one with a fiberglass blanket.</p>
<h2 id="when">During the build, or after?</h2>
<p>During. With the blanket on as the building goes up, the crew is already there, the walls and roof are open, and the insulation covers everything. Afterwards the sheets are on, the building is full of your stuff, and someone has to work around every frame member from the inside.</p>
<p>The same Huntsville owner ordered the slab, the building, the lean-to and the insulation as one job. <a href="/blog/metal-building-with-lean-to/">Here is what that lean-to looked like.</a></p>
<h2 id="floor">The floor matters too</h2>
<p>Insulation deals with damp air touching cold steel. Moisture also rises from bare ground. A building on dirt or gravel has more of it in the air than the same building on concrete. If the building is for a shop or for storage you care about, <a href="/blog/slab-footing-or-gravel/">read how the floor choices compare</a>, or see <a href="/concrete-slabs/">how we pour the slab ourselves</a>.</p>
<h2 id="ask">What to ask on any quote</h2>
<ul><li>How thick is the insulation, and what is its R-value? Get both in writing.</li><li>Does it cover the walls and the roof, or only the roof?</li><li>Who puts it on: the crew that sets the building, or someone else later?</li><li>Is it in the price you were given, or is it an add-on?</li></ul>
<p>Our owner says to ask about it anywhere you get a quote, not only here. If you want ours with it figured in, ${quoteLink}. The price is locked in writing for ${SITE.priceLockMonths} months.</p>
${faq(qa)}`,
      ld: [faqLD(qa)],
    };
  };

  // ---------- 2. Lean-to ----------
  const leanto = () => {
    const qa = [
      ['What is a lean-to on a metal building?', 'It is a lower roof with one slope, attached along the side of the building and held up by its own row of legs on the outside edge. Leave it open and it is covered parking. Close it in and it is more floor space.'],
      ['How wide can a lean-to be?', 'Two we have built: 15 feet wide down the full 50-foot side of a 30×50×12, and 12 feet wide down the 40-foot side of a 30×40×12. Tell us what has to fit under it and we quote the width and height to suit.'],
      ['Is it cheaper to add a lean-to later?', 'No. A lean-to added later means a second delivery and a second trip for the crew, and usually more concrete poured against the old slab. In our owner’s words, it is always more money the second trip out.'],
      ['Does a lean-to need a concrete slab?', 'An enclosed lean-to should sit on the same slab as the building. An open lean-to used for parking can go on a slab or be anchored to the ground, depending on what you keep under it.'],
      ['Do I need a permit to add a lean-to?', 'A lean-to adds to the footprint of the building, so the permit and setback rules for your town apply to the whole thing. Each of our town pages names the permit office to call.'],
    ];
    return {
      top: `<p>A lean-to is the cheapest covered space you can add to a steel building, and the most common thing people wish they had ordered the first time. This guide covers what one is, the sizes we have built, when to leave it open and when to close it in, what goes under it, and why it costs less to do it with the building.</p>
<h2 id="what">What a lean-to is</h2>
<p>A lean-to is a second, lower roof along the side of the building. It has one slope, it starts below the eave of the main roof, and its outside edge stands on its own row of steel legs. On our buildings the main roof has a 3/12 pitch and the lean-to roof slopes at 2/12, which is 2 inches of fall for every foot of width.</p>
<p>That slope matters for height. A 12-foot-wide lean-to is 2 feet lower at its outside edge than where it meets the building. A 15-foot one is 2 feet 6 inches lower. Measure the tallest thing you plan to park under it before you pick a width.</p>
<h2 id="real-jobs">Two real ones</h2>
${fig('07', 'Dark gray steel building near Huntsville, Alabama with an enclosed lean-to along its full side and a roll-up door in the lean-to end', 'The enclosed lean-to on a 30×50×12 we built outside Huntsville, Alabama: 15 feet wide, the full 50-foot side, on the same slab as the main building.')}
${quote('“That lean-to is 15 wide and runs the full 50 foot side. Enclosed, same slab as the main building. One job, one invoice. Smart move honestly. We get calls all the time about adding onto buildings we set years back, and it’s always more money the second trip out. He skipped all that.”', '07')}
${fig('10', 'White steel building with black trim and an open lean-to on steel posts along one side, with a roll-up door, a window and a walk-in door', 'An open lean-to: a 30×40×12 with a 12×40 lean-to, two 10×10 roll-up doors, a walk-in door and a window.')}
<h2 id="open-enclosed">Open or enclosed?</h2>
<ul><li><strong>Open</strong> is covered parking. It suits a tractor, a mower, a boat, a trailer or firewood: things that need the rain and sun kept off and get moved often.</li><li><strong>Enclosed</strong> is more building. It has walls and its own door, so it suits storage you want out of the weather or a work area beside the main bay. The Huntsville lean-to has a roll-up door in its end wall.</li></ul>
<p>An open lean-to can be closed in later more easily than a missing lean-to can be added, so if you are unsure, order it open.</p>
<h2 id="size">How wide and how long</h2>
<p>Both of the lean-tos above run the full length of the side wall, 50 feet and 40 feet. Running it the full length keeps one clean roof line. Width is the choice that matters. Twelve feet covers one vehicle or a tractor with room to walk around it. Fifteen feet gives you room to work beside it.</p>
${ill('ill-open-lean-to-tan', 'Tan steel garage with a Burnished Slate roof and trim, two white roll-up doors on the front and an open lean-to on galvanized steel posts down the long side', 'A 12-foot open lean-to down the 50-foot side of a 30×50×12, in Tan with a Burnished Slate roof and trim. The lean-to roof starts below the eave of the main roof.')}
<p>We also draw a <a href="/commercial-steel-buildings/">40×60×14 commercial layout with a 12×60 lean-to</a>, if you need covered loading or equipment space on a bigger building.</p>
<p>The 30×50×12 with a 12×50 open lean-to is one of the <a href="/metal-garage-layouts/#lean-to-30x50">layouts we draw and price</a>: typically $16,899 plus tax for the building, delivered and installed. The <a href="/metal-garage-layouts/#lean-to-30x40">30×40×12 with a 12×40 open lean-to</a> is typically $14,699 plus tax. These are typical prices, not a quote. Your exact price depends on where the building goes. Prices effective December 13, 2026.</p>
<h2 id="slab">What goes under it</h2>
<p>If the lean-to is enclosed, pour it as one slab with the building, the way the Huntsville job was done. If it is open and only for parking, it can sit on a slab or on ground anchors. <a href="/blog/slab-footing-or-gravel/">Our floor guide compares the choices</a>, and <a href="/concrete-slabs/">our own crew pours the concrete</a> when you want one company to do both.</p>
<h2 id="when">With the building, or later?</h2>
<p>With the building. Done together it is one delivery, one crew visit and one pour. Done later it is a second delivery and a second trip, plus new concrete poured against a slab that has already cured. Nothing about the second trip is cheaper.</p>
<h2 id="carport">What people mean by a “lean-to carport”</h2>
<p>People use the phrase for two things: an open lean-to on the side of a garage or shop, like the one above, and a single-slope cover fixed to the side of a house. We build the first kind as part of a steel building we set. If you want a cover against an existing house or building, call us at <a href="${SITE.phoneHref}">${SITE.phone}</a> first, because how it attaches to the old structure has to be looked at.</p>
<h2 id="permit">Permits and property lines</h2>
<p>A lean-to makes the building wider, so it counts toward the footprint on your permit and it moves the wall closer to the property line. Check both before you settle the width: <a href="/blog/steel-building-permits/">permits by state</a> and <a href="/blog/garage-setback-rules-by-town/">setback rules by town</a>.</p>
<h2 id="list">What to put on your quote request</h2>
<ul><li>Building size and wall height</li><li>Lean-to width, and which side it goes on</li><li>Open or enclosed, and any door in it</li><li>The tallest thing that will go under it</li><li>Concrete under the building, the lean-to, both or neither</li></ul>
<p>Send the whole wish list and trim from there. To start, ${quoteLink}.</p>
${faq(qa)}`,
      ld: [faqLD(qa)],
    };
  };

  // ---------- 3. Colors ----------
  const colors = () => {
    const std = DESIGNER.colors.filter((c) => !c.premium), prem = DESIGNER.colors.filter((c) => c.premium);
    const names = (a) => a.map((c) => c.name).join(', ');
    const sw = (c) => `<li class="csw"><i style="background:${c.hex}"></i><span>${c.name}${c.premium ? ' <em>premium</em>' : ''}</span></li>`;
    const qa = [
      ['What colors do metal buildings come in?', `Our 3D designer has ${DESIGNER.colors.length} colors: ${names(std)}, plus two marked premium, ${names(prem)}. You pick the roof, the walls and the trim separately.`],
      ['Can the roof, walls and trim be different colors?', 'Yes. Roof, walls and trim are each chosen on their own, and you can add a wainscot, which is a band of a second color along the bottom of the walls.'],
      ['Does the color change the price?', `${std.length} of the colors are standard. ${names(prem)} are marked premium in the designer, so ask what they add and get it on the written quote.`],
      ['What color are the doors?', 'Roll-up doors and walk-in doors are white on our standard buildings. Another door color, like the dark doors on the Huntsville building in this guide, is something to ask for on the quote.'],
      ['Will the color on my screen match the steel?', 'Not exactly. Screens vary and painted steel looks different in sun and shade. Use the designer to choose the combination, then confirm the color names on your written quote.'],
    ];
    return {
      top: `<p>You pick the color of a steel building once and look at it for decades. This guide shows the ${DESIGNER.colors.length} colors in our 3D designer, the four parts of the building you choose a color for, combinations from our own builds, and the few practical things that should steer the choice.</p>
<h2 id="colors">The ${DESIGNER.colors.length} colors</h2>
<ul class="cswg">${DESIGNER.colors.map(sw).join('')}</ul>
<p class="twn__src">Colors as listed in our 3D building designer, ${fmtDate('2026-12-12')}. Screen colors vary from painted steel.</p>
<h2 id="parts">Four parts, four choices</h2>
<ul><li><strong>Roof.</strong> The largest single surface, and the one the sun hits hardest.</li><li><strong>Walls.</strong> The color you see from the road.</li><li><strong>Trim.</strong> The corners, the eave line and the frames around the doors. It outlines the building.</li><li><strong>Wainscot.</strong> An optional band of a second color along the bottom of the walls.</li></ul>
<h2 id="real">Combinations from our own builds</h2>
${fig('05', 'Dark gray steel building near Huntsville, Alabama with a black band along the bottom of the walls, black trim and three dark roll-up doors', 'Dark gray walls over a black wainscot, with black trim, on a 30×50×12 we built outside Huntsville, Alabama.')}
${fig('10', 'White steel building with a black band along the bottom of the walls, black trim, a white roll-up door and an open lean-to', 'White walls over a black wainscot with black trim, on a 30×40×12 with a lean-to.')}
${ill('ill-navy-galvalume', 'Navy blue steel garage with silver Galvalume trim and roof, two white roll-up doors and a white walk-in door', 'Navy walls with a silver Galvalume roof and trim.')}
<p>The two real builds use the same idea: one wall color, a darker band at the bottom and trim to match the band. Four more to try in the <a href="/#design-3d">color chart on our home page</a>: barn red walls with white trim, charcoal walls with black trim, black on black, and navy walls with a silver Galvalume roof and trim. The size pages on this site show Pewter Gray walls with a black roof and black trim.</p>
<h2 id="choose">How to choose</h2>
<h3 class="prose__h3">Start with the house</h3>
<p>A garage beside a house looks right when it shares one color with it, usually the roof. Match the roof, then pick walls a shade lighter or darker than the house siding.</p>
<h3 class="prose__h3">Let the trim do the outlining</h3>
<p>Trim the same color as the walls makes a building look like one block. Trim in a contrasting color, black on gray or white on red, draws the corners and the door frames and makes it look finished.</p>
<h3 class="prose__h3">Think about the bottom two feet</h3>
<p>Rain splashes dirt and red clay onto the bottom of the walls. On white or light stone it shows. A darker wainscot hides it, which is why you see it on so many light-colored buildings in the South.</p>
<h3 class="prose__h3">Dark roof or light roof</h3>
<p>A dark roof takes in more of the sun’s heat than a light one. If the building will not be insulated and you will work inside in summer, lean lighter on the roof, or <a href="/blog/metal-building-insulation/">add insulation</a>. Galvalume is the bare silver finish, not a paint color.</p>
<h3 class="prose__h3">Check the rules first</h3>
<p>Some subdivisions and a few towns limit the colors of outbuildings. Read your covenants before you order. Our <a href="/blog/steel-building-permits/">permit guide</a> lists the offices to call.</p>
<h2 id="try">Try it on a building</h2>
<p>The fastest way to decide is to see it. <a href="${SITE.designToolUrl}" rel="noopener" target="_blank">Open our 3D designer</a>, set the size, and change the roof, walls, trim and wainscot until it looks right. Then ${quoteLink} with the color names on it.</p>
${faq(qa)}`,
      ld: [faqLD(qa)],
    };
  };

  // ---------- 4. Roof styles ----------
  const roofs = () => {
    const qa = [
      ['What is the difference between a vertical roof and an A-frame roof?', 'Both have a peak. On an A-frame roof the sheets run the length of the building, so the ribs are level. On a vertical roof the sheets run from the ridge down to the eave, so the ribs point downhill and water runs straight off.'],
      ['Is a boxed-eave roof the same as an A-frame roof?', 'Yes. The makers use both names for the same thing: a peaked roof with the sheets running the length of the building.'],
      ['When does a building need a vertical roof?', 'On our buildings, any building longer than 35 feet or wider than 30 feet gets a vertical roof. Buildings 30 feet wide and under and 35 feet long and under get an A-frame roof.'],
      ['What roof pitch do your buildings have?', 'A 3/12 pitch: the roof rises 3 inches for every foot it runs toward the ridge.'],
      ['Is a vertical roof worth it?', 'On a long building it is not optional. On a short one, it is the better roof for shedding water, leaves and pine straw, and you can ask for it on the quote.'],
    ];
    return {
      top: `<p>Shop for a metal carport or garage and you will see three roof names: regular, A-frame (also called boxed eave) and vertical. The difference is the shape of the roof and which way the steel sheets run. That direction decides how water leaves the roof, and on our buildings the size of the building decides it for you.</p>
<h2 id="three">The three roof styles</h2>
<ul><li><strong>Regular.</strong> The roof curves down into the walls with rounded corners. The sheets run the length of the building. You see it mostly on small carports.</li><li><strong>A-frame, or boxed eave.</strong> A peaked roof with a true eave, like a house. The sheets still run the length of the building, so the ribs are level.</li><li><strong>Vertical.</strong> The same peaked shape, but the sheets run from the ridge down to the eave. The ribs point downhill.</li></ul>
<h2 id="why">Why the direction matters</h2>
<p>Water follows the ribs. On a vertical roof it runs straight down the channels and off the edge, and it takes leaves and pine straw with it. On a roof with level ribs, water has to cross every rib on its way down, and whatever lands on the roof tends to sit there.</p>
${ill('ill-vertical-roof-rain', 'Black vertical roof on a gray steel garage just after rain, with water running down the channels between the ribs and dripping off the eave', 'A vertical roof after rain. The water follows the ribs straight to the eave.')}
<p>Length matters as well. On a long building, sheets laid along the length have to be lapped end to end, and every lap is a seam. Sheets that run from ridge to eave have no end laps at all.</p>
<h2 id="rule">How we build them</h2>
<p>We do not leave this one to chance. The roof on our buildings follows the size:</p>
${table(['Building', 'Roof', 'Pitch'], [['30 ft wide and under, 35 ft long and under', 'A-frame (boxed eave), sheets run the length', '3/12'], ['30 ft wide and under, longer than 35 ft', 'Vertical, sheets run ridge to eave', '3/12'], ['Wider than 30 ft, any length', 'Vertical, sheets run ridge to eave', '3/12']])}
<p>Here is what that means for the ${priced.length} sizes on our price list:</p>
${table(['Size', 'Roof', 'Wall siding'], priced.map((s) => [sz(s), roofOf(s), sidingOf(s)]))}
<p class="twn__src">Our standard build for each size. Every roof is a 3/12 pitch. Your written quote states the roof style.</p>
<h2 id="siding">The walls follow a rule too</h2>
<p>On buildings 30 feet wide and under, the wall sheets run level, on all four walls. On buildings wider than 30 feet, like the <a href="/steel-buildings/40x60/">40×60</a>, the wall sheets run up and down. If a picture of a 30-foot garage shows up-and-down ribs on the walls, it is not one of our standard buildings.</p>
<h2 id="quote">How to read the roof on a quote</h2>
<ul><li>Look for the words: regular, A-frame, boxed eave or vertical roof.</li><li>Look for the pitch. Ours is 3/12.</li><li>If two quotes for the same size are far apart, check that both are for the same roof. A regular roof and a vertical roof are not the same building.</li></ul>
<p>Roof style is one part of how a building handles weather. For wind and snow ratings, read <a href="/blog/metal-building-wind-and-snow-loads/">wind and snow loads explained</a>. When you are ready, ${quoteLink}.</p>
${faq(qa)}`,
      ld: [faqLD(qa)],
    };
  };

  // ---------- 5. Wall and door height ----------
  const height = () => {
    const qa = [
      ['How tall should a metal garage be?', 'Tall enough that the door clears your tallest vehicle. On our buildings a 10-foot wall takes a door up to 8 feet tall, a 12-foot wall up to 10 feet and a 14-foot wall up to 12 feet.'],
      ['How tall a door fits on a 12-foot wall?', 'A 10×10 roll-up door. That leaves 2 feet of wall above the opening, which is where the door rolls up.'],
      ['How tall does a garage need to be for a car lift?', 'Look up the overall height of the lift in its manual, add the height of the tallest vehicle you will raise on it, and send us both numbers. Our 14-foot-wall sizes are the ones we point lift owners to first.'],
      ['How tall does a garage door need to be for an RV or camper?', 'Measure your own, including the air conditioner, vents and antenna on the roof, and add room to spare. The tallest door on our price list is 12 feet, on a 14-foot wall. Taller is a custom quote.'],
      ['Can I make a metal building taller later?', 'No. The wall height is the length of the steel legs. Changing it means taking the building apart, so settle the height before you order.'],
    ];
    return {
      top: `<p>Width and length get all the attention, but height is the one measurement you cannot fix later. Two numbers decide whether your truck, lift or camper fits: the wall height and the door height. On our buildings they are tied together.</p>
<h2 id="two-numbers">Wall height and door height</h2>
<p>Wall height, also called leg height, is the height of the side walls, measured to the eave. Door height is the opening you drive through. A roll-up door coils up above its opening, so it needs wall above it. On our buildings that is 2 feet:</p>
${table(['Wall height', 'Tallest roll-up door', 'Wall above the door'], [['10 ft', '8′ × 8′', '2 ft'], ['12 ft', '10′ × 10′', '2 ft'], ['14 ft', '12′ × 12′', '2 ft']])}
<p>So the door you need tells you the shortest wall you can order. Add 2 feet to the door height. A shorter door on a taller wall is fine: our 30×60×14 has 10-foot doors under a 14-foot wall.</p>
<h2 id="sizes">Heights on our price list</h2>
${table(['Size', 'Wall height', 'Two roll-up doors'], priced.map((s) => [sz(s), `${s.h} ft`, s.gd]))}
<p class="twn__src">Standard wall and door for each size on our price list. Other heights are quoted to order.</p>
<h2 id="fit">Will it fit?</h2>
<p>The door opening is the limit, not the wall. Measure the tallest thing you will ever drive in, at its highest point: the roof rack, the light bar, the air conditioner on a camper, the exhaust stack on a tractor. Then leave room to spare.</p>
<ul><li><strong>8-foot door, 10-foot wall.</strong> Cars, SUVs and most pickups as they come from the factory.</li><li><strong>10-foot door, 12-foot wall.</strong> Lifted trucks, trucks with racks, most vans and most tractors.</li><li><strong>12-foot door, 14-foot wall.</strong> Taller equipment, and some box trucks and campers. Measure before you count on it.</li></ul>
${ill('ill-12-foot-door-pickup', 'White full-size pickup truck parked in front of a 12-foot roll-up door on a gray steel workshop with 14-foot walls', 'A full-size pickup in front of a 12-foot door on a 14-foot wall.')}
<h2 id="lift">Planning for a car lift</h2>
<p>A lift needs clear height inside, not only a tall door. Do not count on the peak of the roof. The roof framing crosses the building near the top of the walls, so plan around the wall height. Take the overall height from your lift’s manual, add the tallest vehicle you will raise, and compare that with the wall. Our <a href="/steel-buildings/30x60/">30×60×14</a> and <a href="/steel-buildings/40x60/">40×60×14</a> have 14-foot walls, and they are the sizes we point lift owners to first. Ask us for the clear height under the framing before you buy the lift.</p>
<h2 id="rv">RVs and campers</h2>
<p>There is no standard RV height, and the number in the brochure often leaves out the air conditioner. Measure yours on level ground. If it clears a 12-foot door with room to spare, a 14-foot wall works. If it does not, tell us the height and we quote a taller wall and door.</p>
<h2 id="now">Decide the height before you order</h2>
<p>The wall height is the length of the steel legs. Once the building is up it cannot be raised without taking it apart. Extra height costs far less on the order than a building you outgrow, so if you are between two heights, price both.</p>
<p>Two more things to check: some towns cap the height of a garage or shop in a residential zone, so <a href="/blog/steel-building-permits/">ask the permit office</a>, and if you are still choosing the footprint, read <a href="/blog/how-big-a-steel-garage-do-you-need/">how big a steel garage you need</a>. Then ${quoteLink}.</p>
${faq(qa)}`,
      ld: [faqLD(qa)],
    };
  };

  return { insulation, leanto, colors, roofs, height };
};
