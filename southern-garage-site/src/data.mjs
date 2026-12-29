// Single source of truth for the whole site. Edit facts HERE; every page, schema block and sitemap reads from this file.
// `vf: true` / `vf(...)` marks anything NOT yet verified in writing — it renders with a yellow dashed outline in preview builds.

export const SITE = {
  name: 'Southern Garage Co.',
  legal: 'Southern Garage Co.',            // vf: live footer says "Southern Garage LLC" — confirm legal entity
  tagline: 'American Steel Builders',
  domain: 'https://southerngarage.com',
  phone: '(205) 941-6115',
  phoneHref: 'tel:+12059416115',
  installCount: '2,600+',   // owner's Claims Ledger (Dec 28 2026). Shown as "2,600+ Installs"; never a different number.
  smsHref: 'sms:+12059416115',
  street: '707 Newport Avenue',
  city: 'Clanton',
  region: 'AL',
  zip: '35045',
  mapUrl: 'https://maps.app.goo.gl/v5Nz87bbi7nioU128',
  hours: 'Mon–Fri, 8am–6pm',                // from live contact page — vf
  priceLockMonths: 6,
  deliveryWeeks: '6 to 10',   // owner, Dec 12 2026: "Typical delivery is 6-10 weeks"
  // Paste the GoHighLevel inbound webhook at deploy time (never commit it). Blank = nothing is sent.
  ghlWebhook: '',
  // Meta pixel (dataset "Southern Garage"). Loaded by src/track.js on every page and nowhere else.
  metaPixel: '1318345919555776',
  gtm: 'GTM-TJQC9GQJ', // owner confirmed Dec 12 2026 that this Tag Manager container is his; it carries the Google Analytics tag
  preview: false,                          // true outlines every unverified item for an internal fact-check pass; never ship or share with it on
  designToolUrl: 'https://southerngarageco.sensei3d.com',
  facebook: 'https://www.facebook.com/profile.php?id=61576593310422',
  // The business's other official profiles, for the structured data's "sameAs" list (src/lib.mjs). Paste each address here
  // ONLY once the profile is claimed and shows the right name, address and phone. Blank = left out of the site.
  profiles: { googleBusiness: '', yelp: '', bingPlaces: '', appleMaps: '', youtube: '', bbb: '', instagram: '', linkedin: '' },
  // Your Hearth contractor link: the "Get monthly payments" buttons go here.
  hearthUrl: 'https://app.gethearth.com/financing/66973/117920/prequalify?utm_campaign=66973&utm_content=general&utm_medium=custom-lp&utm_source=contractor&utm_term=117920',
  // Payment estimate rules, kept in step with the customer quote page. apr = APR per credit band. The estimate runs
  // `short` months under `longAt` dollars and `long` months from there up. `example` is the amount the calculator opens on.
  fin: { apr: { excellent: 9.9, good: 14.99, fair: 19.99, building: 24.99 }, min: 1000, max: 100000, longAt: 20100, short: 60, long: 84, example: 25000 },
  // Popup extras render ONLY when real: set rating/ratingCount from your Google profile, and installs to real job-photo URLs.
  popup: { rating: null, ratingCount: null, installs: [], autoOpenMs: 7000 },
  // SALE CAMPAIGN for the popup and the bottom banner. Leave `on: false` until every field is real.
  //   name  'Black Friday Sale'          line  the exact offer, e.g. 'Up to 25% off'
  //   sub   one sentence under it         ends  last day, 'YYYY-MM-DD' (counts down to midnight Central, then switches itself off)
  //   terms the fine print shown under the form
  offer: { on: false, name: '', line: '', sub: '', ends: '', terms: '' },
  // CHRISTMAS LAYER on the bottom banner (lights, snow, Santa's sleigh, a days-to-Christmas line).
  // It shows itself from the first date to the second (month-day, every year) and is gone the next morning. Set to null to switch it off.
  xmas: ['12-01', '12-25'],
};

export const LOGO = '/brand/logo.png';       // dark-background lockup, transparent (no white plate). Swap in the sealed master file when you have it.
export const LOGO_LIGHT = '/brand/logo-light.png';   // same lockup for white backgrounds
export const LOGO_LIGHT_ASPECT = 791 / 286;
export const LOGO_ASPECT = 1269 / 480;
const CDN = 'https://assets.cdn.filesafe.space/u7qOZfVZ1CzSkoPHQviC/media/';
// PHOTO MANIFEST. Two kinds, never mixed up on the page:
//  P() — photos from the company's own media library (the live site). Swap in verified job photos as they come.
//  C() — size covers in public/covers/: photoreal images built from our own quote renders and job photos (Pewter Gray walls, black roof and trim,
//        white doors, no wainscot). Siding and roof direction follow the picture guide: level siding at 30 ft wide and under,
//        vertical siding wider than that; roll-up doors closed in every picture. They illustrate a size; they are
//        not photos of a customer's job and no page says they are. Real jobs live in src/proof.mjs.
// `fp` is the focal point so crops never cut the building.
// `set` is the srcset (file, pixel width) and `wh` the picture's own size; photo() in lib.mjs writes both onto the <img>.
//  P() photos are served from public/covers/p-<key>-<width>.webp: the library file converted to WebP by tools/img-variants.py at
//  640 / 960 / 1280 px and its own full width (never enlarged). Same picture, same crop. `og` keeps the library original for share cards.
const P = (id, key, [w, h], fp, alt, extra = {}) => { const ws = [...[640, 960, 1280].filter((x) => x < w), w], f = (x) => `/covers/p-${key}-${x}.webp`;
  return { src: f(ws.find((x) => x >= 1200) || w), set: ws.map((x) => [f(x), x]), wh: [w, h], og: CDN + id, fp, alt, ...extra }; };
const C = (key, fp, alt, big = 1280) => ({ src: `/covers/${key}-${big}.webp`, small: `/covers/${key}-${big / 2}.webp`, mid: `/covers/${key}-960.webp`, xl: `/covers/${key}-1920.webp`, big, fp, alt, ar: '1280/850',
  set: [[`/covers/${key}-${big / 2}.webp`, big / 2], [`/covers/${key}-960.webp`, 960], [`/covers/${key}-${big}.webp`, big]], wh: [1280, 850] });
//  B() — article covers in public/blog/, 16:9. Subject photos for the topic (tools, steel, a pad); none stands in for a customer job.
const B = (slug, alt) => ({ src: `/blog/${slug}-1280.webp`, small: `/blog/${slug}-640.webp`, mid: `/blog/${slug}-960.webp`, big: 1280, fp: '50% 50%', alt, ar: '16/9',
  set: [[`/blog/${slug}-640.webp`, 640], [`/blog/${slug}-960.webp`, 960], [`/blog/${slug}-1280.webp`, 1280]], wh: [1280, 720] });
export const PHOTOS = {
  hero:        { src: '/covers/hero-sq-1400.webp', small: '/covers/hero-sq-700.webp', wide: '/covers/hero-800.webp', fp: '50% 66%', alt: 'Pewter gray steel garage with a black roof and two white roll-up doors on a concrete slab, in a green pasture with a wooded ridge behind' },
  garage:      P('6a2a2477d119f1993ac2e0a7.png', 'garage', [1200, 628], '50% 58%', 'Steel garage with two black carriage-style doors', { ar: '1200/628' }),
  workshop:    P('68c762f213643f23b5a6a458.jpeg', 'workshop', [1360, 1020], '50% 38%', 'Large clear-span steel workshop with a roll-up door', { ar: '1360/1020' }),
  barn:        P('6a2a23f961b1ee5d8875bb05.png', 'barn', [1200, 628], '50% 55%', 'Red steel barn with two roll-up doors', { ar: '1200/628' }),
  carport:     P('6a2b36489bdda92b22da3e1f.webp', 'carport', [400, 209], '50% 55%', 'Steel carport covering two vehicles', { lowres: true, ar: '400/209' }),
  // Commercial layouts: four pictures of one 40 by 60 footprint, each drawn to exact scale first (40 ft gable, real door sizes and positions).
  commercial:  C('c40x60x16-stone', '50% 50%', 'Light Stone 40 by 60 commercial steel building with 16-foot walls, a black roof and trim, one 14-foot white roll-up door and a walk-in door, on a country property in late-afternoon sun, with a concrete apron in front of its doors, a gravel drive, a mown yard, a lone oak and the owner’s house in the distance'),
  comPewter:   C('c40x60-pewter', '50% 50%', 'Pewter Gray 40 by 60 commercial steel building with 14-foot walls, a black roof, a walk-in door, a window and one 12-foot white roll-up door, on a crushed-stone lot in a small industrial park, with utility poles and a water tower in the distance'),
  comLeanto:   C('c40x60-leanto', '50% 50%', 'White 40 by 60 commercial steel building with a black roof, two 12-foot white roll-up doors, a walk-in door and an open lean-to on bright galvanized steel legs down the full left side, on a gravel yard at a plant nursery with pines behind'),
  comRed:      C('c40x60-red', '50% 50%', 'Barn Red 40 by 60 commercial steel building with a black roof, one 12-foot roll-up door on the front and two more on the long side wall, on a dark gravel lot at a catfish farm in winter, with a feed bin to one side and a pond behind'),
  rv:          null,   // no real RV-cover photo yet. Nothing is shown in its place: no drawing, no stand-in image.
  s24x30:      C('s24x30', '50% 58%', '24 by 30 steel garage in Pewter Gray with a black roof, two white roll-up doors and a walk-in door, in a back yard beside a brick ranch house, with a board fence and big oaks behind'),
  s30x30:      C('s30x30', '50% 58%', '30 by 30 steel garage in Pewter Gray with a black roof, two white roll-up doors and a walk-in door, in a clearing in pine timber in late winter, at the end of a sandy two-track drive'),
  s30x35:      C('s30x35', '50% 58%', '30 by 35 steel garage in Pewter Gray with a black roof, two white roll-up doors on the front and a walk-in door, on a farm with a brown gravel drive, a hay field with round bales to one side and poultry houses in the distance'),
  s30x40:      C('s30x40', '50% 58%', '30 by 40 steel garage in Pewter Gray with a black roof, two white roll-up doors and a walk-in door, on an old home place in fall, with a dark millings drive, an oak and a tin-roofed shed to one side and the farmhouse behind'),
  s30x40drive: C('s30x40-drive', '50% 58%', '30 by 40 steel garage in Pewter Gray with a black roof, seen from out front: two white roll-up doors, a walk-in door on the right side, and a level concrete driveway the full width of the building, on a mown green lot in front of hardwoods'),
  s30x50:      C('s30x50', '50% 58%', '30 by 50 steel garage in Pewter Gray with a black roof, seen from out front: two white roll-up doors, a walk-in door on the right side, and a level concrete driveway the full width of the building, on a home lot beside a brick ranch house, with a pasture fence and spring trees behind'),
  s30x60:      C('s30x60', '50% 60%', '30 by 60 steel workshop in Pewter Gray with 14-foot walls and two white roll-up doors, on a hilltop above blue foothills'),
  s30x60x14:   C('s30x60x14', '50% 58%', '30 by 60 steel workshop in Pewter Gray with 14-foot walls, two white roll-up doors and a walk-in door, in a farm work yard of gray crushed stone, with wheat stubble and a grain bin behind'),
  s30x70x14:   C('s30x70x14', '50% 58%', '30 by 70 steel building in Pewter Gray with 14-foot walls, a black roof and two white roll-up doors on the front, on open prairie pasture with a red gravel drive, a cattle pen to one side and tall clouds behind'),
  s30x100x14:  C('s30x100x14', '50% 60%', '30 by 100 steel building in Pewter Gray with 14-foot walls, running deep behind two white roll-up doors, on a farm in early spring, with a white limestone drive, a green ryegrass field and a red tin barn in the distance'),
  s40x60:      C('s40x60', '50% 58%', '40 by 60 steel workshop in Pewter Gray with vertical siding, two tall white roll-up doors and a walk-in door between them, on a grassy ridge with a red gravel drive and power-line towers on the hills behind'),
  barn30x20:   P('69646cfa98efbd0448039ee4.png', 'barn30x20', [1200, 800], '50% 55%', 'Raised-center steel barn', { ar: '1200/800' }),
  'post-questions-to-ask-before-buying-a-steel-building': B('questions-to-ask-before-buying-a-steel-building', 'Pewter gray steel garage with two white roll-up doors at the end of a gravel drive in pine woods'),
  'post-how-much-does-a-steel-garage-cost': B('how-much-does-a-steel-garage-cost', 'Pewter gray steel garage with two white roll-up doors in pine woods on a misty morning'),
  'post-steel-gauge-explained': B('steel-gauge-explained', 'Stacked galvanized square steel tubing seen end-on'),
  'post-slab-footing-or-gravel': B('slab-footing-or-gravel', 'Fresh concrete slab with a thickened edge on a red-clay pad'),
  'post-clear-span-vs-post-frame': B('clear-span-vs-post-frame', 'Inside an empty clear-span steel building: no posts anywhere on the concrete floor, a galvanized tube frame standing on a base rail, and bare metal walls and roof'),
  'post-how-big-a-steel-garage-do-you-need': B('how-big-a-steel-garage-do-you-need', 'Wooden stake, string line and tape measure laid out on a graded building pad'),
  'post-steel-building-permits': B('steel-building-permits', 'Rolled building plans, a pencil and a level on a truck tailgate'),
  'post-metal-building-wind-and-snow-loads': B('metal-building-wind-and-snow-loads', 'Orange windsock standing straight out on a steel pole beside a mown hay field under storm clouds'),
  'post-metal-building-insulation': B('metal-building-insulation', 'Inside an empty steel garage: white vinyl-faced insulation on the walls and roof behind a galvanized tube frame, a base rail along the foot of every wall, and two open roll-up doors'),
  'post-metal-building-with-lean-to': B('metal-building-with-lean-to', 'Gray steel garage with a black roof, two white roll-up doors and an open lean-to on galvanized steel posts along one side'),
  'post-metal-building-colors': B('metal-building-colors', 'Barn red steel garage with white trim, a silver Galvalume roof, two white roll-up doors and a white walk-in door'),
  'post-vertical-roof-vs-a-frame-roof': B('vertical-roof-vs-a-frame-roof', 'Gray steel garage seen from above, with a black vertical roof whose ribs run from the ridge down to the eave'),
  'post-how-tall-should-a-metal-garage-be': B('how-tall-should-a-metal-garage-be', 'Tall gray steel workshop with vertical siding and two 12-foot roll-up doors, one open to show the steel frame inside'),
  'post-garage-setback-rules-by-town': B('garage-setback-rules-by-town', 'Wooden survey stake with pink flagging tape at the corner of a wire fence line'),
};

// ---------- Building types ----------
export const TYPES = [
  { slug: 'steel-garages', name: 'Steel garages', short: 'Garages', blurb: 'Single, double and triple-bay garages', photo: 'garage', quiz: 'Garage',
    h1: 'Custom Steel Garages', title: 'Metal Garages & Steel Garage Buildings', hero: 'Metal garages &amp; steel garage buildings, built on your land.', open: '30x35', lead: 'Metal garages with your choice of doors, windows, roof style and colors. We come to your property. Delivered and installed in the price by our own crew, with the slab and building on one quote.',
    why: ['Roll-up or carriage-style garage doors, walk-in doors and windows placed where you want them.', 'Regular, A-frame or vertical roof styles in your choice of colors.', 'Delivered and installed by our crew.'],
    sizes: ['30x35', '30x40', '30x50'],
    faq: [['How wide is a two-car steel garage?', 'Most two-car garages are 20–24 feet wide; a triple-bay is typically 26–30 feet wide. Length depends on whether you want workshop or storage space behind the vehicles.'], ['Can I add a workshop area to a garage?', 'Yes. Many owners choose a longer building, for example 30 by 50, so the vehicles park in front and the back third works as a shop.'], ['Is this a metal garage kit?', 'No. A kit is the steel shipped to you to put up yourself. We deliver the building and our own crew installs it, and the concrete slab can go on the same quote. See how <a href="/steel-garage-kits/">steel garage kits</a> compare with an installed building.'], ['What does prefab mean for a metal garage?', 'Prefab means the frame and panels are made at the manufacturer to your order, then delivered and put up on your land. With us, delivery and install are part of the price.']] },
  { slug: 'steel-workshops', name: 'Steel workshops', short: 'Workshops', blurb: 'Clear-span, work-ready shops', photo: 'workshop', quiz: 'Workshop / Shop',
    h1: 'Custom Steel Workshops & Shops', title: 'Metal Shop Buildings & Workshops', hero: 'Metal shop buildings &amp; steel workshops, built on your land.', open: '30x50', lead: 'Clear-span metal shop buildings with no posts in your way, and room for lifts, benches, welders and equipment. We come to you. Delivered and installed on your property by our own crew.',
    why: ['Clear-span framing means the whole floor is usable.', 'Taller walls and larger doors for lifts, equipment and trucks.', 'Insulation-ready, and quoted with the slab so it is one number.'],
    sizes: ['30x50', '30x60', '40x60'],
    faq: [['How tall should a workshop be?', 'Check the clearance your lift or equipment needs, then add room above it. Many two-post lifts need 12 feet or more, so a 14-foot wall is common for shops.'], ['What door size do I need?', 'A 10 by 10 door fits most cars and pickups. Taller trucks, equipment and RVs often need 12 by 12 or larger.']] },
  { slug: 'steel-barns', name: 'Steel barns', short: 'Barns', blurb: 'Raised-center & ag buildings', photo: 'barn', quiz: 'Barn',
    h1: 'Custom Steel Barns', lead: 'Raised-center and vertical-roof steel barns for hay, livestock, tractors and storage. Built to your site, delivered and installed.',
    why: ['Raised-center aisle barns with room for tractors and hay.', 'Vertical roofs that shed water and debris quickly.', 'Metal that does not rot or feed termites.'],
    sizes: ['30x20', '30x60', '40x60'],
    faq: [['What is a raised-center barn?', 'A raised-center barn has a taller center aisle with lower side sections, so equipment and hay can move through the middle while stalls or storage sit to the sides.']] },
  { slug: 'steel-carports', name: 'Steel carports', short: 'Carports', blurb: 'Open-air steel cover', photo: 'carport', quiz: 'Carport',
    h1: 'Steel Carports', title: 'Metal Carports Delivered & Installed', hero: 'Metal carports, delivered &amp; installed on your property.', openCarport: 'carport-24x40', lead: 'Metal carports for trucks, cars, boats and equipment. We come to you. Delivered and installed in the price by our own crew.',
    why: ['Open sides for easy access and airflow.', 'Sized for one vehicle up to a full row of equipment.', 'Can be enclosed later as a garage.'],
    sizes: [],
    faq: [['How much does a 24x40 metal carport cost?', 'A 24×40 carport on 12-foot legs is typically $7,399 plus tax, delivered and installed. These are typical prices, not a quote. Your exact price depends on where the building goes. Price effective December 13, 2026.'], ['Do your carports have posts in the middle?', 'No. Our standard carports are a clear span: one row of legs down each side and nothing in the middle, so you can park anywhere under the roof.'], ['How tall can a carport be?', 'The carports on this page stand on 12-foot legs or 16-foot legs. The 16-foot ones come with double legs or double ladder legs.'], ['Do I need a concrete slab for a carport?', 'Not always. Many carports are anchored to a prepared gravel or concrete pad. We tell you which one fits your site when we quote it.']] },
  { slug: 'rv-covers', name: 'RV & boat covers', short: 'RV & boat covers', blurb: 'Tall, wide, covered', photo: null, quiz: 'Garage',
    h1: 'Steel RV & Boat Covers', title: 'Metal RV Carports & Steel RV Covers', hero: 'Metal RV carports &amp; covers, built on your property.', openCarport: 'carport-30x50x16-double-legs', lead: 'Metal RV carports and camper carports sized for motorhomes, trailers and boats, open or enclosed. We come to your property. Installed by our own crew.',
    why: ['Clearance sized to your rig, not a generic default.', 'Open-front or fully enclosed.', 'Steel construction that stands up to sun, rain and hail.'],
    sizes: [],
    faq: [['How tall does an RV cover need to be?', 'Measure the highest point of your RV including roof units, then add at least a foot of clearance. Class A motorhomes often need 14 feet or more of door height.']] },
  { slug: 'commercial-steel-buildings', name: 'Commercial steel buildings', short: 'Commercial', blurb: '32′-and-wider steel buildings', photo: 'commercial', quiz: 'Commercial Garage',
    h1: 'Commercial Steel Buildings', lead: 'Steel buildings 32 feet wide and up for shops, warehouses, equipment storage and light industrial use.',
    why: ['Wider clear spans and taller walls.', 'Heavier-gauge framing options for commercial loads.', 'Engineer-stamped drawings available, with site-specific drawings quoted per job.'],
    sizes: ['40x60'], og: '/covers/og-commercial.jpg',
    shown: ['40×60×16', 'Light Stone, black roof and trim', '14′×14′ roll-up door and a walk-in door'],
    faq: [['Do commercial buildings need heavier steel?', 'Often, yes. 12-gauge framing and 26-gauge panels are the heavier options, and the engineered drawings state what the building is designed for.']] },
];

// ---------- Sizes ----------
// doors: what's in the package. gd = garage door size. Wall heights and door sizes are the ones on the owner's price list (Dec 10 2026).
export const SIZES = [
  { slug: '24x30', label: 'Compact garage', w: 24, l: 30, h: 10, gd: '8′ × 8′', doors: '(2) 8′×8′ + walk-in', photo: 's24x30', use: 'Our smallest standard garage: two roll-up doors, a walk-in door and 720 square feet of clear floor.', okDoors: true },
  { slug: '30x30', label: 'Front-entry garage', w: 30, l: 30, h: 12, gd: '10′ × 10′', doors: '(2) 10′×10′ + walk-in', photo: 's30x30', use: 'A square front-entry garage with two roll-up doors and a walk-in door.', okDoors: true },
  { slug: '30x35', label: 'Front-entry garage', w: 30, l: 35, h: 12, gd: '10′ × 10′', doors: '(2) 10′×10′ + walk-in', photo: 's30x35', use: 'A front-entry garage with two roll-up doors and a walk-in door. Room for vehicles, a workbench and storage.', okDoors: true },
  { slug: '30x40', label: 'Front-entry garage', w: 30, l: 40, h: 12, gd: '10′ × 10′', doors: '(2) 10′×10′ + walk-in', photo: 's30x40', use: 'A front-entry garage with two roll-up doors. Parking up front and space behind it for tools and storage.', okDoors: true },
  { slug: '30x50', label: 'Garage plus shop', w: 30, l: 50, h: 12, gd: '10′ × 10′', doors: '(2) 10′×10′ + walk-in', photo: 's30x50', use: 'A front-entry garage with room behind the doors for a shop area, equipment or a trailer.', okDoors: true },
  { slug: '30x60', label: 'Steel workshop', w: 30, l: 60, h: 14, gd: '10′ × 10′', doors: '(2) 10′×10′ + walk-in', photo: 's30x60x14', use: 'A 60-foot workshop with 14-foot walls, so there is headroom inside for a lift, behind two 10-foot roll-up doors.', okDoors: true },
  { slug: '30x70', label: 'Long garage and shop', w: 30, l: 70, h: 14, gd: '10′ × 10′', doors: '(2) 10′×10′ + walk-in', photo: 's30x70x14', use: 'A long building with 14-foot walls, two roll-up doors on the front and 70 feet of floor behind them for vehicles, equipment and storage.', okDoors: true },
  { slug: '30x100', label: 'Vertical-roof steel building', w: 30, l: 100, h: 14, gd: '10′ × 10′', doors: '(2) 10′×10′ + walk-in', photo: 's30x100x14', use: 'A long vertical-roof building with 14-foot walls for equipment, storage rows and light commercial use.', okDoors: true },
  // Every 40-wide building is built with vertical siding (owner, Dec 2026).
  { slug: '40x60', label: 'Steel workshop garage', w: 40, l: 60, h: 14, gd: '12′ × 12′', doors: '(2) 12′×12′ + walk-in', photo: 's40x60', siding: 'Vertical', use: 'A 40-foot-wide workshop with 14-foot walls and vertical siding. Room for lifts, equipment and taller doors.', okDoors: true },
];

// ---------- Bundle packages: one size, everything in it, one number ----------
// Doors per the owner's Dec 10 2026 price list: two 10x10 garage doors and one walk-in on each of these.
// 30x60: 14 ft walls with two 10x10 doors and one walk-in (owner, Dec 2026), the same building its picture shows.
export const BUNDLES = [
  { slug: '30x30', w: 30, l: 30, h: 12, kicker: 'The square one', photo: 's30x30', pitch: 'Two doors up front and a deep, square bay behind them.', doors: ['Two 10′ × 10′ roll-up doors', 'One walk-in door'] },
  { slug: '30x35', w: 30, l: 35, h: 12, kicker: 'The front-entry', photo: 's30x35', pitch: 'Our front-entry garage, with five more feet for a workbench.', doors: ['Two 10′ × 10′ roll-up doors', 'One walk-in door'] },
  { slug: '30x50', w: 30, l: 50, h: 12, kicker: 'Garage plus shop', photo: 's30x50', pitch: 'Garage up front, shop in the back, on one slab.', doors: ['Two 10′ × 10′ roll-up doors', 'One walk-in door'] },
  { slug: '30x60', w: 30, l: 60, h: 14, kicker: 'The tall one', photo: 's30x60x14', pitch: 'Fourteen-foot walls, so there is headroom for a lift.', doors: ['Two 10′ × 10′ roll-up doors', 'One walk-in door'] },
];
// What every bundle carries. [icon key, name, one plain line]
export const BUNDLE_STACK = [
  ['slab', 'Concrete slab', '4″ slab with an 8″ × 8″ turn-down footing, poured by our crew.'],
  ['steel', 'Steel building', '14-gauge American steel frame and 29-gauge panels, made to order.'],
  // Accuracy (Dec 20 2026): the typical prices cover two garage doors and one walk-in door. Windows are added to the quote, so they are not named here.
  ['doors', 'Garage and walk-in doors', 'Two garage doors and one walk-in door, placed where you want them.'],
  ['truck', 'Delivery and install', 'Brought to your property and put up by our own crew.'],
  ['cube', 'Free 3D design', 'Move the doors, pick the colors and see it before you order.'],
  ['lock', '6-month price lock', 'Your number in writing, good for 6 months.'],
];
// REAL PRICES ONLY, exactly as the owner confirmed them on Dec 10 2026. Never round, recompute or derive a number from them.
// only = the building as listed (size, two garage doors, one walk-in door). slab = the same building with the concrete slab. Both plus tax, all states.
// These are his middle-ground typical prices on purpose: never present one as a sale, a lowest price or a limited-time offer.
export const PRICES = {
  '24x30': { only: 7995, slab: 14795 },
  '30x30': { only: 10595, slab: 17899 },
  '30x35': { only: 10999, slab: 18999 },
  '30x40': { only: 12299, slab: 22999 },
  '30x50': { only: 13699, slab: 24499 },
  '30x60': { only: 16599, slab: 27949 },
  '30x70': { only: 17899, slab: 32899 },
  '30x100': { only: 24699, slab: 45599 },
  '40x60': { only: 31499, slab: 49899 },
};
// effective: the date the prices took effect. line: the typical-price line, approved word for word by the owner (Dec 10 2026).
// Owner, Dec 10 2026: both prices include delivery and install. Permits and engineered plans are extra; stamped plans typically $300 to $500. Owner, Dec 12 2026: that stamped set is the generic engineered drawings; site-specific drawings are a further extra, per job.
export const PRICE_INFO = { effective: '2026-12-10', line: 'These are typical prices, not a quote. Your exact price depends on where the building goes.', extras: 'Permits and engineer-stamped drawings are extra. The standard engineer-stamped set is typically $300 to $500. Drawings made for your exact site are quoted per job.' };
// A standard size's own price as the site prints it, for a layout that is that same building (never a retyped number).
const STD_USD = (slug, k) => `$${PRICES[slug][k].toLocaleString('en-US')}`;
export const BARN = { slug: '30x20-raised-center-barn', name: '30×20 raised-center barn', photo: 'barn30x20' };

// Old live URLs -> new URLs (emit as _redirects for Cloudflare Pages / Netlify; keeps any existing ranking)
export const REDIRECTS = [
  ['/home-page', '/'], ['/30x35-steel-garages', '/steel-buildings/30x35/'], ['/30x40-steel-garage-overview', '/steel-buildings/30x40/'],
  ['/30x50-steel-garages', '/steel-buildings/30x50/'], ['/30x50-steel-building', '/steel-buildings/30x50/'], ['/30x50-steel-garages-overview-867577', '/steel-buildings/30x50/'],
  ['/30x60-steel-garage-overview', '/steel-buildings/30x60/'], ['/30x60-14-steel-garage-overview', '/steel-buildings/30x60/'],
  ['/30x100-steel-garage-overview-', '/steel-buildings/30x100/'], ['/40x60-steel-garages', '/steel-buildings/40x60/'],
  ['/30x30-steel-garages', '/bundles/30x30/'], ['/30x20-raised-center-barn', '/steel-barns/'],
  ['/alabama', '/steel-buildings/alabama/'], ['/alabama-803069', '/steel-buildings/alabama/'], ['/texas', '/steel-buildings/texas/'],
  ['/louisiana', '/steel-buildings/louisiana/'], ['/kansas', '/steel-buildings/kansas/'], ['/arkansas', '/steel-buildings/arkansas/'], ['/location1', '/service-areas/'],
  ['/dealerprogram', '/dealer-program/'], ['/about', '/about/'], ['/contact', '/contact/'],
  ['/25x40-steel-garage-overview', '/sizes-and-prices/'], ['/steel-buildings/25x40', '/sizes-and-prices/'],   // owner decision Dec 28 2026: no 25x40 page, so it goes to sizes and prices (see the note in src/redirects.json)
];

// ---------- States: the 17 states Southern Garage installs in (confirmed by the owner) ----------
export const STATES = [
  { slug: 'alabama', name: 'Alabama', ab: 'AL' }, { slug: 'georgia', name: 'Georgia', ab: 'GA' }, { slug: 'florida', name: 'Florida', ab: 'FL' }, { slug: 'louisiana', name: 'Louisiana', ab: 'LA' },
  { slug: 'north-carolina', name: 'North Carolina', ab: 'NC' }, { slug: 'south-carolina', name: 'South Carolina', ab: 'SC' }, { slug: 'virginia', name: 'Virginia', ab: 'VA' }, { slug: 'west-virginia', name: 'West Virginia', ab: 'WV' },
  { slug: 'tennessee', name: 'Tennessee', ab: 'TN' }, { slug: 'kentucky', name: 'Kentucky', ab: 'KY' }, { slug: 'ohio', name: 'Ohio', ab: 'OH' }, { slug: 'indiana', name: 'Indiana', ab: 'IN' },
  { slug: 'texas', name: 'Texas', ab: 'TX' }, { slug: 'oklahoma', name: 'Oklahoma', ab: 'OK' }, { slug: 'kansas', name: 'Kansas', ab: 'KS' }, { slug: 'missouri', name: 'Missouri', ab: 'MO' },
  { slug: 'arkansas', name: 'Arkansas', ab: 'AR' },
];
export const REGIONS = [
  ['Deep South & Gulf', ['alabama', 'georgia', 'florida', 'louisiana']],
  ['Carolinas & Mid-Atlantic', ['north-carolina', 'south-carolina', 'virginia', 'west-virginia']],
  ['Tennessee Valley & Midwest', ['tennessee', 'kentucky', 'ohio', 'indiana']],
  ['South Central & Plains', ['texas', 'oklahoma', 'arkansas', 'kansas', 'missouri']],
];
export const STATES_INDEXABLE = true;    // state pages carry real state-specific content (src/states.mjs), so they are indexable and in the sitemap

// ---------- Process (from the live site, tightened) ----------
export const STEPS = [
  ['Design it', 'Use the 3D design tool, or tell us the size and your ZIP. Either works.'],
  ['Get your quote', 'A detailed quote covering the full cost: slab, steel, doors, delivery and install. In writing, locked for 6 months.'],
  ['Lock it in', 'Confirm your order when you are ready.'],
  ['We fabricate', 'Your specs go to the manufacturer and your building is built to order.'],
  ['Delivered & installed', 'If the slab is on your invoice, our crew pours it first. Then we deliver and install your building.'],
  ['Walk-around', 'We walk it with you before we leave. You tell the truth about it in a review.'],
];

export const FAQ_CORE = [
  ['What does steel gauge mean?', 'Gauge is steel thickness, and a lower number is thicker steel. Our standard frame is 14-gauge (12-gauge is the upgrade) and standard panels are 29-gauge (26-gauge for commercial buildings).'],
  ['What is a clear-span building?', 'A clear-span building has no support posts inside. The roof trusses carry the load across the full width, so the whole floor is usable for parking, work and storage.'],
  ['What is a turn-down footing?', 'The slab is poured thicker along its edge (8″ × 8″) as one piece with the slab, so the walls sit on a solid, monolithic edge instead of a thin slab.'],
  ['Regular, A-frame or vertical roof — which is better?', 'Regular and A-frame are the standard styles. A vertical roof runs the panels from peak to eave so water, leaves and debris shed faster. It is the premium option.'],
  ['Do I have to be there for the install?', 'No. Most owners choose turnkey: we handle delivery and install, and you get a walk-around at the end.'],
  ['What if I am just looking?', 'Good. Ask for the number and keep it. No harm if it just sits in a drawer.'],
];

// ---------- Blog (real, defensible content only. No invented stats. The only prices are the owner's, read from PRICES by the cost guide builder) ----------
export const POSTS = [
  { slug: 'metal-building-insulation', data: 'insulation', photo: 's30x50', read: 6, date: '2026-12-12', seo: 'Metal Building Insulation: How to Insulate a Steel Building', title: 'Metal building insulation: what stops the sweat, and when to add it',
    short: 'A metal building sweats when warm, damp air touches steel that is cooler than the air. Insulation keeps that air off the cold steel, so the water does not form. The package we install is 2 inch fiberglass on the walls and roof, and it costs less to add during the build than after.',
    desc: 'Why metal buildings sweat, four ways to insulate one, and why it costs less during the build. With a real insulated 30x50 we built near Huntsville.', body: '' },
  { slug: 'metal-building-with-lean-to', data: 'leanto', photo: 's30x50', read: 6, date: '2026-12-12', seo: 'Metal Building With a Lean-To: Sizes, Open vs. Enclosed', title: 'Adding a lean-to to a metal building: sizes, open or enclosed, and when to do it',
    short: 'A lean-to is a lower roof with one slope along the side of a steel building. Leave it open for covered parking or close it in for more floor space. Two we have built: 15 feet wide down the full 50-foot side of a 30×50×12, and 12 feet wide on a 30×40×12. It costs less to add with the building than later.',
    desc: 'What a lean-to is, how wide and long they run, open or enclosed, what goes under it, and why adding it with the building costs less. With two real builds.', body: '' },
  { slug: 'metal-building-colors', data: 'colors', photo: 's30x40', read: 5, date: '2026-12-12', seo: 'Metal Building Colors: 18 Colors for Roof, Walls and Trim', title: 'Metal building colors: 18 to choose from, and how to pick roof, walls and trim',
    short: 'Our 3D designer has 18 colors, and you choose the roof, the walls, the trim and an optional wainscot band separately. Match one color to your house, use the trim to outline the building, and put a darker band at the bottom if your walls are light.',
    desc: 'The 18 colors in our 3D designer, the four parts of a steel building you pick a color for, real color combinations from our builds, and how to choose.', body: '' },
  { slug: 'vertical-roof-vs-a-frame-roof', data: 'roofs', photo: 's30x35', read: 5, date: '2026-12-12', seo: 'Vertical Roof vs. A-Frame Carport Roof: Which One to Pick', title: 'Vertical roof vs. A-frame: which roof goes on a metal garage or carport',
    short: 'On a vertical roof the steel sheets run from the ridge down to the eave, so water and leaves run straight off. On an A-frame (boxed eave) roof the sheets run the length of the building. We build A-frame roofs on buildings up to 30 feet wide and 35 feet long, and vertical roofs on anything longer or wider.',
    desc: 'Regular, A-frame (boxed eave) and vertical roofs on metal garages and carports: how each sheds water, and which roof each of our nine sizes gets.', body: '' },
  { slug: 'how-tall-should-a-metal-garage-be', data: 'height', photo: 's40x60', read: 5, date: '2026-12-12', seo: 'How Tall Should a Metal Garage Be? Wall and Door Heights', title: 'How tall should a metal garage be? Wall and door heights for trucks, lifts and RVs',
    short: 'Pick the door first, then the wall. A roll-up door needs 2 feet of wall above it, so on our buildings a 10-foot wall takes a door up to 8 feet tall, a 12-foot wall up to 10 feet and a 14-foot wall up to 12 feet. Height cannot be added later.',
    desc: 'How wall height and door height work on a steel garage, what fits under an 8, 10 and 12 foot door, and how to plan for a car lift, RV or camper.', body: '' },
  { slug: 'questions-to-ask-before-buying-a-steel-building', short: 'Ask whether the slab is in the number, whether delivery to your exact address is included, who installs it and what gauge the steel is, then work down the rest of the list. Get every answer in writing.', photo: 'garage', seo: '10 Questions to Ask Before You Buy a Steel Building', title: '10 questions to ask before you buy a steel building', date: '2026-11-16', read: 6,
    desc: 'A checklist for comparing steel building quotes: what is included, who installs, when you pay. And what a straight answer sounds like.',
    body: `<p>Steel building quotes look alike and are not. Use these ten questions to compare them, and write the answers down. A good builder will be glad you asked.</p>
<h2>1. Is the slab in the number?</h2><p>The concrete is a major cost and the line most quotes leave out. A straight answer names the thickness and footing (for us, a 4″ slab with an 8″ × 8″ turn-down footing) and says whether it is on the same invoice.</p>
<h2>2. Is delivery included?</h2><p>Ask for delivery to your exact address, not “delivery available.”</p>
<h2>3. Who installs it?</h2><p>The company that sold it, or a stranger they hand you to? The slab and the building on one quote means one company accountable.</p>
<h2>4. What gauge are the frame and panels?</h2><p>Lower numbers are thicker steel. Ask for the frame and the panel gauge separately. <a href="/blog/steel-gauge-explained/">Here is what the numbers mean.</a></p>
<h2>5. Are the drawings engineer-stamped, and for what loads?</h2><p>Wind and snow loads depend on where you build. Ask whether the stamped drawings are a standard set or made for your exact site, which loads they are rated for, and what each one costs. Your permit office says which one it needs.</p>
<h2>6. What roof load and wind rating are standard?</h2><p>You should get numbers, not adjectives.</p>
<h2>7. How long is the price good — in writing?</h2><p>A quote that expires tomorrow is a sales tactic. A price locked in writing for months is a commitment.</p>
<h2>8. When do I pay what?</h2><p>Ask for the deposit to order and when the balance is due. Paying the balance after install keeps the builder’s incentives where yours are.</p>
<h2>9. What is not included?</h2><p>Permits, site prep, electrical and gravel are common exclusions. Ask directly and get the answer in writing.</p>
<h2>10. What is the real lead time, and who do I call?</h2><p>Ask for a date range and a person’s name and number — not a ticket queue.</p>
<p>Want to see ours? <a href="/#sg-quote">Get your whole number in about 30 seconds</a>, or <a href="/sizes-and-prices/">browse sizes and prices</a>.</p>` },
  { slug: 'how-much-does-a-steel-garage-cost', data: 'cost', short: '', photo: 's30x50', seo: 'How Much Does a Steel Garage Cost? Prices for 9 Sizes', title: 'How much does a steel garage cost? Typical prices for 9 sizes', date: '2026-12-10', read: 7,
    desc: 'Typical steel garage prices for nine sizes, from 24x30 to 40x60, building only and with the concrete slab. Plus what moves a quote up or down.',
    body: `<h2>What moves your quote up or down</h2><p>The table shows the typical price of each building as listed. Your quote starts there and moves with these seven things.</p>
<h3 class="prose__h3">1. Where the building goes</h3><p>Wind and snow loads depend on where you build, so the building is quoted for your address. A building rated for a coastal wind zone is not the same building as one rated for an inland county. <a href="/blog/metal-building-wind-and-snow-loads/">See the wind speed and snow load town by town.</a></p>
<h3 class="prose__h3">2. Size and wall height</h3><p>Floor area is the biggest driver: more square feet means more steel, more panels and more concrete. Wall height matters too: a 14-foot wall costs more than a 12-foot wall, and it is worth it if you plan on a lift, a tall truck or an RV.</p>
<h3 class="prose__h3">3. Steel gauge</h3><p>Gauge is thickness, and a lower number is thicker. A 12-gauge frame costs more than a 14-gauge frame because there is more steel in it. Heavier gauge is worth considering for heavy snow, high wind and commercial use. <a href="/blog/steel-gauge-explained/">Here is how to decide.</a></p>
<h3 class="prose__h3">4. Roof style</h3><p>Regular and A-frame roofs are the standard styles. A vertical roof (panels running peak to eave) sheds water and debris faster and costs more.</p>
<h3 class="prose__h3">5. Doors, windows and options</h3><p>Each typical price covers two garage doors and one walk-in door. More doors, taller doors, windows, insulation and trim are added to the same quote, so ask for each one as its own line.</p>
<h3 class="prose__h3">6. The slab</h3><p>The second price in the table is the same building with its concrete slab. If you are comparing against another quote, check whether that quote has the concrete in it at all. It is the line most quotes leave out. <a href="/blog/slab-footing-or-gravel/">See what goes under a steel building.</a></p>
<h3 class="prose__h3">7. Site access</h3><p>Distance, terrain and how easily a truck can reach your site all affect cost. So does whether the install is done by the company that sold you the building or by someone you have to find.</p>
<h2>How to compare quotes honestly</h2><ul><li>Ask for one whole number that includes the slab, steel, doors, delivery, installation and sales tax.</li><li>Ask what is <em>not</em> included.</li><li>Ask how long the price is locked and whether that is in writing.</li><li>Ask when you pay: a small deposit to order and the balance after install is very different from paying most of it up front.</li></ul>
<p>Want the exact price for your address? <a href="/#sg-quote">Get your whole number in about 30 seconds</a>, or <a href="/sizes-and-prices/">see every size with its price</a>.</p>` },
  { slug: 'steel-gauge-explained', short: 'The lower the gauge number, the thicker the steel. Our standard frame is 14-gauge with 12-gauge as the upgrade. Standard panels are 29-gauge, with 26-gauge as the heavier option.', photo: 'workshop', seo: 'Steel Gauge Explained: 14 vs 12 Frames, 29 vs 26 Panels', title: 'Steel gauge explained: 14-gauge vs 12-gauge frames, 29-gauge vs 26-gauge panels', date: '2026-11-16', read: 4,
    desc: 'What steel gauge means, why a lower number is thicker, and when upgrading the frame or panels on a steel building is worth the money.',
    body: `<p>Steel gauge is one of the first specs on any steel building quote, and it is one of the least understood. The rule is simple and backwards: <strong>the lower the gauge number, the thicker the steel.</strong></p>
<h2>Frame: 14-gauge vs 12-gauge</h2><p>The frame is the skeleton: the tubing that carries the load. A 12-gauge frame is made from thicker tubing than a 14-gauge frame. Our standard frame is 14-gauge, with 12-gauge as the upgrade.</p>
<h2>Panels: 29-gauge vs 26-gauge</h2><p>Panels are the roof and wall skin. 26-gauge panels are thicker and stiffer than 29-gauge. Standard panels are 29-gauge; 26-gauge is the heavier option used on commercial buildings.</p>
<h2>When does upgrading make sense?</h2><ul><li><strong>Heavy snow or high wind areas</strong>: the building has to be engineered for the load your permit office sets.</li><li><strong>Commercial or shop use</strong>: hanging loads, cranes, frequent door use and bigger spans.</li><li><strong>Long-term ownership</strong>: thicker steel resists dents and flex.</li></ul>
<h2>When is the standard fine?</h2><p>For a typical residential garage or storage building in an ordinary load area, standard gauge built to engineered plans is a sound choice. The right answer comes from your site, not from a sales pitch.</p>
<p>Not sure which you need? <a href="/#sg-quote">Tell us your ZIP and we will tell you what your site calls for.</a></p>` },
  { slug: 'slab-footing-or-gravel', short: 'For a garage or shop: a concrete slab poured as one piece with its footing. Ours is 4 inches of 3,000 PSI concrete with an 8″ × 8″ turn-down edge, and wedge anchors tie the steel to it.', photo: 's40x60', seo: 'Concrete Slab for a Metal Building: Thickness and Footing', title: 'Slab, footing or gravel? What goes under a metal building', date: '2026-12-10', read: 5,
    desc: 'A steel building is only as good as what it sits on. Monolithic slabs, turn-down footings, gravel pads and anchoring explained in plain English.',
    body: `<p>A steel building is only as good as what it sits on. The foundation is also the part that most quotes leave out, so it is worth understanding before you compare prices.</p>
<h2>The monolithic slab</h2><p>For garages and shops, the standard answer is a concrete slab poured as one piece. Ours is 4 inches thick, 3,000 PSI concrete, poured monolithically with the footing.</p>
<h2>How thick should the slab be?</h2><p>For a garage or shop that holds cars, pickups and tools, we pour 4 inches with the thickened edge described below. A vehicle lift, heavy equipment or a commercial floor can call for a thicker slab, or thicker concrete just where the load sits. Lift makers publish the concrete their lift needs. Tell us what is going on the floor before the pour, because after is too late.</p>
<h2>The turn-down footing</h2><p>Along the edge of the slab, the concrete is poured thicker and deeper (an 8″ × 8″ turn-down) so the walls sit on a solid edge instead of a thin slab. Wedge anchors then tie the steel to the concrete at regular intervals.</p>
<h2>Gravel pads and earth anchors</h2><p>Lighter structures like carports can often be anchored to a compacted gravel pad with earth anchors driven into the ground. Whether that is allowed for your building depends on its size, your soil and local code.</p>
<h2>Site prep matters</h2><p>The ground has to be level, compacted and accessible. Slope, trees, soft soil and tight access all add work before a single anchor goes in.</p>
<h2>Cure time</h2><p>Concrete needs time to cure before heavy loads go on it. Your installer should schedule the building install after the slab has cured.</p>
<h2>Ask this</h2><p>When you compare quotes: is the slab in the number, who pours it, and who is responsible if it is not level? The slab and the building on one quote removes that gap. <a href="/how-its-built/">See how it all goes together.</a></p>` },
  { slug: 'clear-span-vs-post-frame', short: 'A clear-span steel building has no posts inside, so the whole floor is usable. A post-frame building stands on posts and often costs less up front, but the posts can limit how you use the floor.', photo: 's30x60', seo: 'Metal Building vs Pole Barn: Clear-Span Steel vs Post-Frame', title: 'Metal building vs. pole barn: clear-span steel and post-frame compared', date: '2026-12-10', read: 4,
    desc: 'A clear-span metal building has no posts inside. A pole barn stands on posts set in the ground. How the two compare for garages, shops and barns.',
    body: `<p>If you are shopping for a garage, shop or barn, you will see two common construction styles: a clear-span metal building and a post-frame building, which most people call a pole barn. They look similar from the road and behave very differently.</p>
<h2>Clear-span steel</h2><p>A clear-span steel building uses a steel frame with trusses that carry the roof across the full width, so there are no support posts inside. You can park, work and store across the whole floor, and place doors almost anywhere.</p>
<h2>Post-frame</h2><p>Post-frame buildings use large posts set into the ground or anchored at intervals, with framing between them. They are common and often cost less up front, but posts can limit how you use the floor and where doors can go.</p>
<h2>How they compare</h2><ul><li><strong>Floor space:</strong> clear-span has no interior posts.</li><li><strong>Materials:</strong> steel does not rot or feed termites the way untreated wood can.</li><li><strong>Foundation:</strong> steel buildings usually sit on a slab with a footing; post-frame can be set in the ground.</li><li><strong>Cost:</strong> comparable on a finished-building basis once the slab, doors and install are counted.</li></ul>
<h2>Comparing a metal building quote with a pole barn quote</h2><p>Line the two up item by item: the floor, the doors, delivery, the install and sales tax. A pole barn price often stops at the shell on a dirt or gravel floor, and the concrete comes later from someone else. A steel building quote should say whether the slab is in the number. <a href="/blog/questions-to-ask-before-buying-a-steel-building/">Use these ten questions on both.</a></p>
<h2>What the permit office sees</h2><p>Either style can need a permit, and either one has to meet the wind and snow numbers for your address. <a href="/blog/metal-building-wind-and-snow-loads/">Look up the wind and snow numbers for your town.</a></p>
<p>The honest answer depends on your site and your use. If you want a wide-open floor for a shop, lifts or equipment, clear-span steel is hard to beat. <a href="/steel-workshops/">See steel workshops.</a></p>` },
  { slug: 'how-big-a-steel-garage-do-you-need', short: 'Plan from what has to fit inside, not from a price. List every vehicle and tool, leave room to open doors and walk around them, add 10 to 20 feet of length for a bench or shop, and check the wall height if you want a lift.', photo: 's30x40', seo: 'How Big a Steel Garage Do You Need? A Sizing Guide', title: 'How big a steel garage do you need? Sizing by vehicles, tools and space', date: '2026-11-16', read: 5,
    desc: 'A practical way to size a steel garage or shop: parking bays, workbench room, lift clearance and door size. Plus common sizes and what fits in them.',
    body: `<p>Most people buy a building that is one size too small. The fix is to plan from what you need to put inside, not from a price.</p>
<h2>Start with what goes inside</h2><p>List what has to fit: each vehicle, the trailer, the mower, the workbench. Measure the big ones. Leave room to open doors and walk around them. A building that only just fits is one size too small.</p>
<h2>Add workspace</h2><p>If you want a bench, tool storage or a shop area, add 10 to 20 feet of length for it. Many owners choose 30′ × 40′ or 30′ × 50′ for exactly this reason.</p>
<h2>Check the height</h2><p>Standard wall height is 12 feet. If you plan on a vehicle lift, check the clearance it needs (many two-post lifts need 12 feet or more) and consider a 14-foot wall.</p>
<h2>Pick the doors</h2><p>A 10′ × 10′ door fits most cars and pickups. Taller trucks, equipment and RVs often need 12′ × 12′ or larger. Doors on the end wall let you drive straight through.</p>
<h2>Plan for growth</h2><p>Adding length later is possible but not free. It is usually cheaper to buy the extra 10 feet now.</p>
<p>Try it yourself: <a href="/sizes-and-prices/">our size picker draws each building to scale</a> on a 10-foot grid.</p>` },
  { slug: 'steel-building-permits', short: 'It depends on where you build. Your county or city sets the rules, so ask them about permits, setbacks, engineered plans and inspections before you order.', photo: 'barn', seo: 'Do You Need a Permit for a Metal Building or Carport?', title: 'Do you need a permit for a metal building or carport? The rules, state by state', date: '2026-12-10', read: 7, data: 'permits',
    desc: 'Permit rules for metal garages, shops and carports are set by your state, county and city. The questions to ask, and what each state’s official pages say.',
    body: `<p>The honest answer is: <strong>it depends on where you build.</strong> Permit rules for accessory buildings are set by your county or city, not by the building company. Here is what to ask before you order.</p>
<h2>Questions to ask your county or city</h2><ul><li>Do I need a permit for a building this size?</li><li>What are the setback rules from property lines, roads and septic?</li><li>Do you require engineered, stamped plans? Which wind and snow loads?</li><li>Is a foundation inspection required before the building goes up?</li><li>Are there size limits on accessory buildings on my lot?</li></ul>
<h2>Check the private rules too</h2><p>HOA covenants and deed restrictions can limit size, height, color and placement even when the county says yes.</p>
<h2>Call 811 before anyone digs</h2><p>Utility lines need to be marked before slab work or anchors go in. It is free, and it is the law in most places.</p>
<h2>What engineered drawings cover</h2><p>Engineered drawings state the wind and snow loads the building is designed for. Ask your building company whether drawings are included, and whether they are a standard stamped set or made for your exact site. Ours are an add-on: the standard engineer-stamped set is typically $300 to $500, and drawings made for your exact site are quoted per job.</p>
<p>We can tell you what to ask for your area. <a href="/contact/">Call or text us</a> with your ZIP.</p>` },
  { slug: 'metal-building-wind-and-snow-loads', photo: 's30x60', seo: 'Metal Building Wind and Snow Load Ratings, Town by Town', title: 'Metal building wind and snow loads, town by town', date: '2026-12-10', read: 8, data: 'loads',
    desc: 'The design wind speed and ground snow load that metal building plans have to meet in each town we cover, across 17 states, read from the ASCE 7-16 hazard maps.',
    body: `<p>A wind rating on a quote means nothing until you set it beside the number for your address. That number is not chosen by the building company. It comes from a national map that your state and county building codes point to, and it changes from town to town.</p>
<h2>What the wind number means</h2><p>The design wind speed is a three-second gust, in miles per hour, that the plans for a building have to be engineered to resist. The maps come from ASCE 7, the engineering standard that the International Building Code and International Residential Code refer to. The numbers on this page are from ASCE 7-16, the edition used by the 2018 and 2021 codes.</p>
<p>There are two columns of wind speed below because the standard sorts buildings by risk. Most garages, shops and carports are Risk Category II. A farm building or a storage-only building that people do not occupy can fall under Risk Category I, which carries a lower number. Your permit office decides which one applies to your building.</p>
<h2>What the snow number means</h2><p>Ground snow load is the weight of snow, in pounds per square foot, that the map gives for the ground at a location. The engineer works out the load on the roof from it. A few mountain and lake-effect areas are marked as case-study areas on the map: there the permit office sets the number, and those towns are marked “set locally” below.</p>
<h2>How to use these numbers</h2><ul><li>Ask every company quoting you which wind speed and snow load their price is engineered for. Compare it with your town’s row.</li><li>A building rated for less than your town’s number may not pass a plan review.</li><li>Cities and counties adopt their own code edition and can amend it, and a site on a ridge or on the coast can differ from the town center. Your permit office has the final word.</li></ul>` },
  { slug: 'garage-setback-rules-by-town', photo: 's30x40', seo: 'How Close to the Property Line Can You Build a Garage?', title: 'How close to the property line can you build a garage? Rules by town', date: '2026-12-10', read: 7, data: 'setbacks',
    desc: 'Setback, size and height rules for detached garages, shops and carports, town by town. Each rule links to the official page it was read on.',
    body: `<p>How close a garage, shop or carport can sit to your property line is set by your city or county zoning rules. The distance is called a setback. There is no national number, and two towns in the same county can differ.</p>
<h2>What to find out before you pick a spot</h2><ul><li><strong>Side and rear setbacks.</strong> The distance the building has to keep from the side and back lot lines.</li><li><strong>Front yard rules.</strong> Many towns do not allow a detached building in front of the house at all.</li><li><strong>Size and height limits.</strong> Some towns cap the floor area or the height of a building that is not the house.</li><li><strong>Easements, septic and wells.</strong> A utility easement or a drain field can rule out a spot the setback allows.</li><li><strong>HOA covenants.</strong> A deed restriction can be stricter than the town.</li></ul>
<p>Ask for the rules for your zoning district in writing, and mark the spot with stakes before the pad is graded.</p>` },
];

export const NAV_TYPES = TYPES;

// Colour chart for the phone designer on the home page. Generated from real captures of the owner's 3D designer
// (see README, "3D designer captures"). Do not hand-edit: the layer files in public/designer/c must match.
import { readFileSync, existsSync } from 'node:fs';
export const DESIGNER = JSON.parse(readFileSync(new URL('./designer.json', import.meta.url), 'utf8'));

// ---------- Layouts (pictures in public/layouts/) ----------
// Sizes, doors, windows and prices are the owner's own (his 3D designer drawings and price messages, Dec 13 2026).
// Each price is published exactly as he wrote it: building only, plus tax. Nothing here is derived, rounded or recomputed.
// The pictures are illustrations made from his 3D drawings, not photos of a customer's job.
const LV = (name, label, alt) => ({ src: `/layouts/${name}-1280.webp`, small: `/layouts/${name}-640.webp`, big: `/layouts/${name}-2560.webp`, label, alt: `Illustration: ${alt}` });
export const LAYOUT_PRICE = { effective: '2026-12-13', short: 'Typical price for the building, delivered and installed. Plus tax. The concrete slab is a separate line on your written quote.',
  // A layout the owner priced both ways (first on Dec 20 2026) carries `slab`: his price for the building with its concrete slab,
  // printed exactly as he wrote it, never derived from the building price. Such a layout also carries `eff`, the date he gave it.
  shortSlab: 'Typical prices, delivered and installed. Plus tax. The second price includes the concrete slab.',
  slabRule: 'Where a building shows a price with its slab, that price includes the concrete slab. On the others the slab is a separate line on your written quote.' };
export const layEff = (l) => (l && l.eff) || LAYOUT_PRICE.effective;
const longDate = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
export const layDate = (l) => longDate(layEff(l));
// A layout whose plain and with-slab prices are a standard size's own carries that table's date (baseEff) for those two numbers.
export const layBaseDate = (l) => (l.baseEff ? longDate(l.baseEff) : '');
// A layout priced plain AND insulated lists the plain price first ('Not insulated'); the rest are its insulated prices.
// Every card and page shows such a layout the regular way (building only, building + slab) with the insulated prices beside it.
export const layIns = (l) => (l.prices.length > 1 && l.prices[0][0] === 'Not insulated' ? l.prices.slice(1) : null);
// Owner, Dec 21 2026: the insulated 30x50 leads with its 2-inch fiberglass price (its plain price is the standard 30x50's, which
// has its own card right beside it), and "Price this building" asks for the insulated building by name.
export const layLead = (l) => (l.lead === 'ins' ? layIns(l) : null);
export const insQuote = (label) => { const [a, b] = label.split(/,\s+/); return `with ${a.charAt(0).toLowerCase()}${a.slice(1)} insulation${b ? ` (${b})` : ''}`; };
export const layQuoteSize = (l) => { const lead = layLead(l); return `${l.w}x${l.l}x${l.h}${lead ? ` ${insQuote(lead[0][0])}` : ''}`; };
export const LAYOUT_GROUPS = [
  { id: 'three-door', nav: 'Three doors', name: 'Three roll-up doors on the long wall', lead: 'Three vehicles, three doors. The doors go on the long side wall, with a walk-in door and a window on the same wall.' },
  { id: 'lean-to', nav: 'Lean-tos', name: 'Garages with a lean-to', lead: 'A lean-to down the long side, open on galvanized steel legs or closed in as a second room.' },
  { id: 'big-door', nav: 'RV & big doors', name: 'Camper bays and big-door shops', lead: '14-foot walls and 12-foot doors for campers, tall trailers and equipment.' },
  { id: 'one-door', nav: 'One door', name: 'One roll-up door', lead: 'A single roll-up door and a walk-in door on a smaller building.' },
  { id: 'two-door', nav: 'Two doors', name: 'Two roll-up doors on the front', lead: 'Two doors side by side on the front wall and a walk-in door on the side.' },
  { id: 'insulated', nav: 'Insulated', name: 'Two-door garages, insulated', lead: 'The two-door garage with insulation put on by our crew while the building goes up.',
    // The 60-foot version at 12-foot walls has insulated prices and no drawing yet: price lines only, never a made-up picture.
    also: [['30×60×12', 'two 10′ × 10′ doors and 2-inch fiberglass on the full building', '$21,299', '2-inch fiberglass, full building'], ['30×60×12', 'two 10′ × 10′ doors and double bubble in the roof only', '$17,299', 'Double bubble, roof only']] },
  { id: 'walk-in', nav: 'Walk-in doors', name: 'Walk-in doors and windows, no roll-up doors', lead: 'For a workshop, storage or a hobby room: walk-in doors and windows, priced plain or insulated.' },
];
const DG = 'dark gray walls with a black wainscot, black roof, trim and doors';
export const LAYOUTS = [
  { id: 'three-door-30x50', group: 'three-door', size: '30x50', w: 30, l: 50, h: 12, kicker: 'Three doors on the long wall', name: '30×50×12 with three 10×10 doors',
    pitch: 'Three 10-foot roll-up doors along the 50-foot side, so three vehicles each get their own door. A walk-in door and a window sit on the same wall.',
    spec: [['Building', '30′ × 50′ × 12′'], ['Floor area', '1,500 sq ft, no posts'], ['Roll-up doors', '(3) 10′ × 10′ on the 50′ side wall'], ['Also on that wall', 'Walk-in door + window']],
    prices: [['', '$14,499']], shown: DG,
    views: [LV('garage-30x50x12-three-10x10-doors-1', 'Front and right side', 'a 30 by 50 steel garage with 12-foot walls seen from its front right corner: the plain front gable wall, and the right side wall with a walk-in door, a window and three 10 by 10 roll-up doors'),
      LV('garage-30x50x12-three-10x10-doors-2', 'Back and right side', 'a 30 by 50 steel garage with 12-foot walls seen from its back right corner: the plain back gable wall, and the right side wall with a walk-in door, a window and three 10 by 10 roll-up doors'),
      LV('garage-30x50x12-three-10x10-doors-3', 'Back and left side', 'a 30 by 50 steel garage with 12-foot walls seen from its back left corner: the plain back gable wall, and the plain left side wall')] },
  { id: 'three-door-30x60', group: 'three-door', size: '30x60', w: 30, l: 60, h: 14, kicker: 'Three 12-foot doors', name: '30×60×14 with three 12×12 doors',
    pitch: 'Three 12-foot roll-up doors along the 60-foot side under 14-foot walls, for taller trucks, trailers and equipment. A walk-in door and a window sit on the same wall.',
    spec: [['Building', '30′ × 60′ × 14′'], ['Floor area', '1,800 sq ft, no posts'], ['Roll-up doors', '(3) 12′ × 12′ on the 60′ side wall'], ['Also on that wall', 'Walk-in door + window']],
    prices: [['', '$18,999']], shown: 'gray walls with a black wainscot, black roof and trim, white doors',
    views: [LV('garage-30x60x14-three-12x12-doors-1', 'Front and right side', 'a 30 by 60 steel garage with 14-foot walls seen from its front right corner: the plain front gable wall, and the right side wall with a walk-in door, a window and three 12 by 12 roll-up doors'),
      LV('garage-30x60x14-three-12x12-doors-2', 'Back and right side', 'a 30 by 60 steel garage with 14-foot walls seen from its back right corner: the plain back gable wall, and the right side wall with a walk-in door, a window and three 12 by 12 roll-up doors'),
      LV('garage-30x60x14-three-12x12-doors-3', 'Back and left side', 'a 30 by 60 steel garage with 14-foot walls seen from its back left corner: the plain back gable wall, and the plain left side wall')] },
  { id: 'three-door-30x70', group: 'three-door', size: '30x70', w: 30, l: 70, h: 14, kicker: 'Three 12-foot doors, 70 feet long', name: '30×70×14 with three 12×12 doors',
    pitch: 'The 70-foot version: three 12-foot roll-up doors on the long wall under 14-foot walls, then a window and a walk-in door, with shop space left over at the end.',
    spec: [['Building', '30′ × 70′ × 14′'], ['Floor area', '2,100 sq ft, no posts'], ['Roll-up doors', '(3) 12′ × 12′ on the 70′ side wall'], ['Also on that wall', 'Window + walk-in door']],
    prices: [['', '$22,299']], shown: DG,
    views: [LV('garage-30x70x14-three-12x12-doors-1', 'Back and right side', 'a 30 by 70 steel garage with 14-foot walls seen from its back right corner: the plain back gable wall, and the right side wall with three 12 by 12 roll-up doors, a window and a walk-in door'),
      LV('garage-30x70x14-three-12x12-doors-2', 'Front and right side', 'a 30 by 70 steel garage with 14-foot walls seen from its front right corner: the plain front gable wall, and the right side wall with three 12 by 12 roll-up doors, a window and a walk-in door'),
      LV('garage-30x70x14-three-12x12-doors-3', 'Back and left side', 'a 30 by 70 steel garage with 14-foot walls seen from its back left corner: the plain back gable wall, and the plain left side wall')] },
  { id: 'three-door-40x60', group: 'three-door', size: '40x60', w: 40, l: 60, h: 14, kicker: '40 feet wide, three 12-foot doors', name: '40×60×14 with three 12×12 doors',
    pitch: 'A 40-foot-wide shop with three 12-foot roll-up doors on the 60-foot side wall, a walk-in door and a window. 2,400 square feet with no posts.',
    spec: [['Building', '40′ × 60′ × 14′'], ['Floor area', '2,400 sq ft, no posts'], ['Roll-up doors', '(3) 12′ × 12′ on the 60′ side wall'], ['Also on that wall', 'Walk-in door + window']],
    prices: [['', '$33,479']], shown: 'light gray vertical panels, black roof, trim and doors',
    views: [LV('garage-40x60x14-three-12x12-doors-1', 'Front and right side', 'a 40 by 60 steel garage with 14-foot walls seen from its front right corner: the plain front gable wall, and the right side wall with a walk-in door, a window and three 12 by 12 roll-up doors'),
      LV('garage-40x60x14-three-12x12-doors-2', 'Back and right side', 'a 40 by 60 steel garage with 14-foot walls seen from its back right corner: the plain back gable wall, and the right side wall with a walk-in door, a window and three 12 by 12 roll-up doors'),
      LV('garage-40x60x14-three-12x12-doors-3', 'Back and left side', 'a 40 by 60 steel garage with 14-foot walls seen from its back left corner: the plain back gable wall, and the plain left side wall')] },
  // Owner, Dec 20 2026 (his six 3D renders + message): "40x80x14 (3) 12x12 Black Garage Doors, (1) Black 9 Lite Walk-In Door,
  // (4) Black 30x36 Windows. $43,899 + Tax with concrete bundle $63,999 + Tax". It replaces the picture-less 40x80x14 line of Dec 13.
  // Owner, Dec 21 2026: his renders show a second walk-in door on the other side wall; "Change it to two to match". Price confirmed by the owner with both doors, Dec 21 2026: "Price stands".
  { id: 'three-door-40x80', group: 'three-door', size: '', w: 40, l: 80, h: 14, kicker: '80 feet long, three 12-foot doors', name: '40×80×14 with three 12×12 doors',
    pitch: 'An 80-foot shop with three black 12-foot roll-up doors on the long side wall, two 9-lite walk-in doors and four windows. 3,200 square feet with no posts.',
    spec: [['Building', '40′ × 80′ × 14′'], ['Floor area', '3,200 sq ft, no posts'], ['Roll-up doors', '(3) black 12′ × 12′ on the 80′ side wall'], ['Walk-in doors', '(2) black 9-lite, one on each side wall'], ['Windows', '(4) black 30″ × 36″']],
    prices: [['', '$43,899']], slab: '$63,999', eff: '2026-12-20', shown: 'gray vertical panels, black roof, trim, doors and windows',
    views: [LV('shop-40x80x14-three-12x12-doors-1', 'Front and left side', 'a 40 by 80 steel shop with 14-foot walls seen from its front left corner: the plain front gable wall, and the left side wall with a 9-lite walk-in door, two windows and three 12 by 12 roll-up doors'),
      LV('shop-40x80x14-three-12x12-doors-2', 'Back and left side', 'a 40 by 80 steel shop with 14-foot walls seen from its back left corner: the back gable wall with two windows, and the left side wall with a 9-lite walk-in door, two windows and three 12 by 12 roll-up doors'),
      LV('shop-40x80x14-three-12x12-doors-3', 'Back and right side', 'a 40 by 80 steel shop with 14-foot walls seen from its back right corner: the back gable wall with two windows, and the right side wall with a 9-lite walk-in door in the middle')] },
  { id: 'lean-to-30x40', group: 'lean-to', size: '30x40', w: 30, l: 40, h: 12, kicker: 'Garage with an open lean-to', name: '30×40×12 with a 12×40 open lean-to',
    pitch: 'Two 10-foot roll-up doors on the front and a 12-foot-wide open lean-to down the full 40-foot side. The walk-in door opens under the lean-to roof.',
    spec: [['Building', '30′ × 40′ × 12′'], ['Lean-to', '12′ × 40′, open'], ['Covered by the lean-to', '480 sq ft'], ['Roll-up doors', '(2) 10′ × 10′ on the front'], ['Lean-to legs', 'Galvanized tubular steel']],
    prices: [['', '$14,699']], shown: DG,
    views: [LV('garage-30x40x12-lean-to-12x40-1', 'Front and left side', 'a 30 by 40 steel garage with 12-foot walls and a 12-foot open lean-to on galvanized steel legs seen from its front left corner: the front gable wall with two 10 by 10 roll-up doors, and the open lean-to along the left side, with a walk-in door on the wall behind it'),
      LV('garage-30x40x12-lean-to-12x40-2', 'Front and right side', 'a 30 by 40 steel garage with 12-foot walls and a 12-foot open lean-to on galvanized steel legs seen from its front right corner: the front gable wall with two 10 by 10 roll-up doors, and the plain right side wall, with the open lean-to on the far side'),
      LV('garage-30x40x12-lean-to-12x40-3', 'Back and left side', 'a 30 by 40 steel garage with 12-foot walls and a 12-foot open lean-to on galvanized steel legs seen from its back left corner: the plain back gable wall, and the open lean-to along the left side, with a walk-in door on the wall behind it')] },
  { id: 'lean-to-30x50', group: 'lean-to', size: '30x50', w: 30, l: 50, h: 12, kicker: 'Garage with an open lean-to', name: '30×50×12 with a 12×50 open lean-to',
    pitch: 'Two 10-foot roll-up doors on the front, and a 12-foot-wide open lean-to down the full 50-foot side for a tractor, a boat or a trailer. The walk-in door is on the other side wall.',
    spec: [['Building', '30′ × 50′ × 12′'], ['Lean-to', '12′ × 50′, open'], ['Covered by the lean-to', '600 sq ft'], ['Roll-up doors', '(2) 10′ × 10′ on the front'], ['Lean-to legs', 'Galvanized tubular steel']],
    prices: [['', '$16,899']], shown: DG,
    views: [LV('garage-30x50x12-lean-to-12x50-1', 'Front and left side', 'a 30 by 50 steel garage with 12-foot walls and a 12-foot open lean-to on galvanized steel legs seen from its front left corner: the front gable wall with two 10 by 10 roll-up doors, and the open lean-to along the left side'),
      LV('garage-30x50x12-lean-to-12x50-2', 'Front and right side', 'a 30 by 50 steel garage with 12-foot walls and a 12-foot open lean-to on galvanized steel legs seen from its front right corner: the front gable wall with two 10 by 10 roll-up doors, and the right side wall with a walk-in door, with the open lean-to on the far side'),
      LV('garage-30x50x12-lean-to-12x50-3', 'Back and left side', 'a 30 by 50 steel garage with 12-foot walls and a 12-foot open lean-to on galvanized steel legs seen from its back left corner: the plain back gable wall, and the open lean-to along the left side')] },
  { id: 'enclosed-lean-to-30x50', group: 'lean-to', size: '30x50', w: 30, l: 50, h: 12, kicker: 'Three doors plus an enclosed lean-to', name: '30×50×12 three-door with a 15×50 enclosed lean-to',
    pitch: 'The three-door 30×50 with a 15-foot-wide lean-to closed in down the other side, so the building is 45 feet across the front. The lean-to has its own walk-in door.',
    spec: [['Building', '30′ × 50′ × 12′'], ['Lean-to', '15′ × 50′, enclosed'], ['Roll-up doors', '(3) 10′ × 10′ on the 50′ side wall'], ['Also on that wall', 'Walk-in door + window'], ['Front wall', '45′ wide, walk-in door']],
    prices: [['Without insulation', '$20,899'], ['With 2-inch fiberglass insulation', '$27,499']], shown: DG,
    views: [LV('garage-30x50x12-enclosed-lean-to-15x50-1', 'Front and right side', 'a 30 by 50 steel garage with 12-foot walls and a 15-foot enclosed lean-to seen from its front right corner: the plain front gable wall, and the right side wall with a walk-in door, a window and three 10 by 10 roll-up doors, with a walk-in door on the lean-to’s front wall'),
      LV('garage-30x50x12-enclosed-lean-to-15x50-2', 'Back and right side', 'a 30 by 50 steel garage with 12-foot walls and a 15-foot enclosed lean-to seen from its back right corner: the plain back gable wall, and the right side wall with a walk-in door, a window and three 10 by 10 roll-up doors'),
      LV('garage-30x50x12-enclosed-lean-to-15x50-3', 'Front and left side', 'a 30 by 50 steel garage with 12-foot walls and a 15-foot enclosed lean-to seen from its front left corner: the plain front gable wall, and the plain outer wall of the enclosed lean-to, with a walk-in door on the lean-to’s front wall')] },
  { id: 'lean-to-40x60', group: 'lean-to', size: '40x60', w: 40, l: 60, h: 14, kicker: 'Big shop with an open lean-to', name: '40×60×14 with a 12×60 open lean-to',
    pitch: 'Two 12-foot roll-up doors on the front gable and a 12-foot-wide open lean-to down the full 60-foot side. The walk-in door and a window are on the lean-to side.',
    spec: [['Building', '40′ × 60′ × 14′'], ['Lean-to', '12′ × 60′, open'], ['Covered by the lean-to', '720 sq ft'], ['Roll-up doors', '(2) 12′ × 12′ on the front'], ['Under the lean-to', 'Walk-in door + window'], ['Lean-to legs', 'Galvanized tubular steel']],
    prices: [['', '$35,799']], shown: 'brown-gray vertical panels, black roof, trim and doors',
    views: [LV('shop-40x60x14-lean-to-12x60-1', 'Front, from the driveway', 'a 40 by 60 steel shop with 14-foot walls and a 12-foot open lean-to on galvanized steel legs seen straight on from its concrete driveway: the front gable wall with two 12 by 12 roll-up doors, and the open lean-to on the right'),
      LV('shop-40x60x14-lean-to-12x60-2', 'Lean-to side', 'a 40 by 60 steel shop with 14-foot walls seen from its lean-to side: the 12-foot open lean-to on galvanized steel legs running the full 60-foot wall, with a walk-in door and a window on the wall behind it'),
      LV('shop-40x60x14-lean-to-12x60-3', 'Back and right side', 'a 40 by 60 steel shop with 14-foot walls and a 12-foot open lean-to on galvanized steel legs seen from its back right corner: the plain back gable wall, and the open lean-to along the right side, with a walk-in door and a window on the wall behind it')] },
  { id: 'camper-bay-30x50', group: 'big-door', size: '30x50', w: 30, l: 50, h: 14, kicker: 'Camper bay', name: '30×50×14 camper bay',
    pitch: 'One 12-foot roll-up door on the end for the camper, a 10-foot door on the side for the truck, and a walk-in door and a window, all under 14-foot walls.',
    spec: [['Building', '30′ × 50′ × 14′'], ['Floor area', '1,500 sq ft, no posts'], ['End wall', '(1) 12′ × 12′ roll-up door'], ['Side wall', '(1) 10′ × 10′ roll-up door, walk-in door, window']],
    prices: [['', '$16,799']], shown: DG,
    views: [LV('garage-30x50x14-camper-bay-1', 'Front and left side', 'a 30 by 50 steel garage with 14-foot walls seen from its front left corner: the front gable wall with one 12 by 12 roll-up door, and the left side wall with a walk-in door, a window and one 10 by 10 roll-up door'),
      LV('garage-30x50x14-camper-bay-2', 'Front and right side', 'a 30 by 50 steel garage with 14-foot walls seen from its front right corner: the front gable wall with one 12 by 12 roll-up door, and the plain right side wall'),
      LV('garage-30x50x14-camper-bay-3', 'Back and left side', 'a 30 by 50 steel garage with 14-foot walls seen from its back left corner: the plain back gable wall, and the left side wall with a walk-in door, a window and one 10 by 10 roll-up door')] },
  { id: 'shop-40x60-end-side', group: 'big-door', size: '40x60', w: 40, l: 60, h: 14, kicker: 'Doors on the end and the side', name: '40×60×14 with three 12×12 doors, end and side',
    pitch: 'Two 12-foot roll-up doors on the end wall and a third on the side wall near the back, so a truck can pull in from either direction. A walk-in door and a window are on the side.',
    spec: [['Building', '40′ × 60′ × 14′'], ['Floor area', '2,400 sq ft, no posts'], ['End wall', '(2) 12′ × 12′ roll-up doors'], ['Side wall', '(1) 12′ × 12′ roll-up door, walk-in door, window']],
    prices: [['', '$33,699']], shown: 'brown-gray vertical panels, black roof, trim and doors',
    views: [LV('shop-40x60x14-end-and-side-doors-1', 'Front and right side', 'a 40 by 60 steel shop with 14-foot walls seen from its front right corner: the front gable wall with two 12 by 12 roll-up doors, and the right side wall with a walk-in door, a window and one 12 by 12 roll-up door'),
      LV('shop-40x60x14-end-and-side-doors-2', 'Front and left side', 'a 40 by 60 steel shop with 14-foot walls seen from its front left corner: the front gable wall with two 12 by 12 roll-up doors, and the plain left side wall'),
      LV('shop-40x60x14-end-and-side-doors-3', 'Back and right side', 'a 40 by 60 steel shop with 14-foot walls seen from its back right corner: the plain back gable wall, and the right side wall with a walk-in door, a window and one 12 by 12 roll-up door')] },
  { id: 'shop-40x40', group: 'big-door', size: '', w: 40, l: 40, h: 14, kicker: '40 feet wide, two 12-foot doors', name: '40×40×14 with two 12×12 doors',
    pitch: 'A 40-foot-square shop with two 12-foot roll-up doors, a walk-in door and a window, all on one side wall. 1,600 square feet with no posts.',
    spec: [['Building', '40′ × 40′ × 14′'], ['Floor area', '1,600 sq ft, no posts'], ['Roll-up doors', '(2) black 12′ × 12′ on the side wall'], ['Also on that wall', 'Black 9-lite walk-in door, black 24″ × 36″ window']],
    prices: [['', '$23,699']], shown: 'gray vertical panels, black roof, trim and doors',
    views: [LV('shop-40x40x14-two-12x12-doors-1', 'Front and right side', 'a 40 by 40 steel shop with 14-foot walls seen from its front right corner: the plain front gable wall, and the right side wall with a walk-in door, a window and two 12 by 12 roll-up doors'),
      LV('shop-40x40x14-two-12x12-doors-2', 'Back and right side', 'a 40 by 40 steel shop with 14-foot walls seen from its back right corner: the plain back gable wall, and the right side wall with a walk-in door, a window and two 12 by 12 roll-up doors'),
      LV('shop-40x40x14-two-12x12-doors-3', 'Back and left side', 'a 40 by 40 steel shop with 14-foot walls seen from its back left corner: the plain back gable wall, and the plain left side wall')] },
  { id: 'shop-40x50', group: 'big-door', size: '', w: 40, l: 50, h: 14, kicker: '40 feet wide, 50 feet long', name: '40×50×14 with two 12×12 doors',
    pitch: 'Ten feet longer than the 40×40, with the same two 12-foot roll-up doors, walk-in door and window on the side wall. 2,000 square feet with no posts.',
    spec: [['Building', '40′ × 50′ × 14′'], ['Floor area', '2,000 sq ft, no posts'], ['Roll-up doors', '(2) black 12′ × 12′ on the side wall'], ['Also on that wall', 'Black 9-lite walk-in door, black 24″ × 36″ window']],
    prices: [['', '$26,699']], shown: 'light gray vertical panels, black roof, trim and doors',
    views: [LV('shop-40x50x14-two-12x12-doors-1', 'Front and right side', 'a 40 by 50 steel shop with 14-foot walls seen from its front right corner: the plain front gable wall, and the right side wall with a walk-in door, a window and two 12 by 12 roll-up doors'),
      LV('shop-40x50x14-two-12x12-doors-2', 'Back and right side', 'a 40 by 50 steel shop with 14-foot walls seen from its back right corner: the plain back gable wall, and the right side wall with a walk-in door, a window and two 12 by 12 roll-up doors'),
      LV('shop-40x50x14-two-12x12-doors-3', 'Back and left side', 'a 40 by 50 steel shop with 14-foot walls seen from its back left corner: the plain back gable wall, and the plain left side wall')] },
  { id: 'one-door-26x30', group: 'one-door', size: '', w: 26, l: 30, h: 12, kicker: 'One door, everything on the front', name: '26×30×12 with one 10×10 door',
    pitch: 'A 26-foot-wide garage with the walk-in door, a window and one 10-foot roll-up door all on the front wall.',
    spec: [['Building', '26′ × 30′ × 12′'], ['Floor area', '780 sq ft, no posts'], ['Roll-up door', '(1) 10′ × 10′ on the front'], ['Also on the front', 'Black 9-lite walk-in door, black 24″ × 36″ window']],
    prices: [['', '$8,999']], shown: 'tan walls, black roof, trim and doors',
    views: [LV('garage-26x30x12-one-10x10-door-1', 'Front and left side', 'a 26 by 30 steel garage with 12-foot walls seen from its front left corner: the front gable wall with a walk-in door, a window and one 10 by 10 roll-up door, and the plain left side wall'),
      LV('garage-26x30x12-one-10x10-door-2', 'Front and right side', 'a 26 by 30 steel garage with 12-foot walls seen from its front right corner: the front gable wall with a walk-in door, a window and one 10 by 10 roll-up door, and the plain right side wall'),
      LV('garage-26x30x12-one-10x10-door-3', 'Back and right side', 'a 26 by 30 steel garage with 12-foot walls seen from its back right corner: the plain back gable wall, and the plain right side wall')] },
  { id: 'one-door-28x35', group: 'one-door', size: '', w: 28, l: 35, h: 12, kicker: 'One door on the front, walk-in on the side', name: '28×35×12 with one 10×10 door',
    pitch: 'One 10-foot roll-up door centered on the front and a walk-in door on the side wall, just around the corner.',
    spec: [['Building', '28′ × 35′ × 12′'], ['Floor area', '980 sq ft, no posts'], ['Roll-up door', '(1) black 10′ × 10′ on the front'], ['Side wall', 'Black 9-lite walk-in door']],
    prices: [['', '$10,199']], shown: 'white walls, black roof, trim and doors',
    views: [LV('garage-28x35x12-one-10x10-door-1', 'Front and right side', 'a 28 by 35 steel garage with 12-foot walls seen from its front right corner: the front gable wall with one 10 by 10 roll-up door, and the right side wall with a walk-in door'),
      LV('garage-28x35x12-one-10x10-door-2', 'Front and left side', 'a 28 by 35 steel garage with 12-foot walls seen from its front left corner: the front gable wall with one 10 by 10 roll-up door, and the plain left side wall'),
      LV('garage-28x35x12-one-10x10-door-3', 'Back and right side', 'a 28 by 35 steel garage with 12-foot walls seen from its back right corner: the plain back gable wall, and the right side wall with a walk-in door')] },
  { id: 'one-door-20x20', group: 'one-door', size: '', w: 20, l: 20, h: 9, kicker: 'One 8-foot door, 9-foot walls', name: '20×20×9 with one 8×8 door',
    pitch: 'A 20-foot-square garage with one 8-foot roll-up door on the front and a walk-in door on the side wall, just around the corner.',
    spec: [['Building', '20′ × 20′ × 9′'], ['Floor area', '400 sq ft, no posts'], ['Roll-up door', '(1) 8′ × 8′ on the front'], ['Side wall', 'Walk-in door']],
    prices: [['', '$6,799']], shown: 'gray walls, black roof and trim, white doors',
    views: [LV('garage-20x20x9-one-8x8-door-1', 'Front and right side', 'a 20 by 20 steel garage with 9-foot walls seen from its front right corner: the front gable wall with one 8 by 8 roll-up door, and the right side wall with a walk-in door'),
      LV('garage-20x20x9-one-8x8-door-2', 'Front and left side', 'a 20 by 20 steel garage with 9-foot walls seen from its front left corner: the front gable wall with one 8 by 8 roll-up door, and the plain left side wall'),
      LV('garage-20x20x9-one-8x8-door-3', 'Back and right side', 'a 20 by 20 steel garage with 9-foot walls seen from its back right corner: the plain back gable wall, and the right side wall with a walk-in door')] },
  { id: 'one-door-20x30', group: 'one-door', size: '', w: 20, l: 30, h: 9, kicker: 'One 8-foot door, 30 feet deep', name: '20×30×9 with one 8×8 door',
    pitch: 'The same one-door front on a building 30 feet deep: room to park and still have a bench or storage behind.',
    spec: [['Building', '20′ × 30′ × 9′'], ['Floor area', '600 sq ft, no posts'], ['Roll-up door', '(1) 8′ × 8′ on the front'], ['Side wall', 'Walk-in door']],
    prices: [['', '$7,999']], shown: 'light gray walls, black roof and trim, white doors',
    views: [LV('garage-20x30x9-one-8x8-door-1', 'Front and right side', 'a 20 by 30 steel garage with 9-foot walls seen from its front right corner: the front gable wall with one 8 by 8 roll-up door, and the right side wall with a walk-in door'),
      LV('garage-20x30x9-one-8x8-door-2', 'Front and left side', 'a 20 by 30 steel garage with 9-foot walls seen from its front left corner: the front gable wall with one 8 by 8 roll-up door, and the plain left side wall'),
      LV('garage-20x30x9-one-8x8-door-3', 'Back and right side', 'a 20 by 30 steel garage with 9-foot walls seen from its back right corner: the plain back gable wall, and the right side wall with a walk-in door')] },
  { id: 'two-door-24x40', group: 'two-door', size: '', w: 24, l: 40, h: 10, kicker: 'Two 8-foot doors on the front', name: '24×40×10 with two 8×8 doors',
    pitch: 'Two 8-foot roll-up doors side by side on the front and a walk-in door on the side wall. Forty feet deep, so two vehicles park with space left behind them.',
    spec: [['Building', '24′ × 40′ × 10′'], ['Floor area', '960 sq ft, no posts'], ['Roll-up doors', '(2) 8′ × 8′ on the front'], ['Side wall', 'Walk-in door']],
    prices: [['', '$9,299']], shown: 'red walls, black roof and trim, white doors',
    views: [LV('garage-24x40x10-two-8x8-doors-1', 'Front and right side', 'a 24 by 40 steel garage with 10-foot walls seen from its front right corner: the front gable wall with two 8 by 8 roll-up doors, and the right side wall with a walk-in door'),
      LV('garage-24x40x10-two-8x8-doors-2', 'Front and left side', 'a 24 by 40 steel garage with 10-foot walls seen from its front left corner: the front gable wall with two 8 by 8 roll-up doors, and the plain left side wall'),
      LV('garage-24x40x10-two-8x8-doors-3', 'Back and right side', 'a 24 by 40 steel garage with 10-foot walls seen from its back right corner: the plain back gable wall, and the right side wall with a walk-in door')] },
  { id: 'two-door-25x30', group: 'two-door', size: '', w: 25, l: 30, h: 12, kicker: 'Two 10-foot doors on the front', name: '25×30×12 with two 10×10 doors',
    pitch: 'Two 10-foot roll-up doors side by side on the front and a walk-in door on the side wall. Twelve-foot walls and 750 square feet with no posts.',
    spec: [['Building', '25′ × 30′ × 12′'], ['Floor area', '750 sq ft, no posts'], ['Roll-up doors', '(2) 10′ × 10′ on the front'], ['Side wall', 'Walk-in door']],
    prices: [['', '$9,399']], slab: '$16,599', eff: '2026-12-20', shown: 'beige walls, brown roof and trim, white doors',
    views: [LV('garage-25x30x12-two-10x10-doors-1', 'Front and left side', 'a 25 by 30 steel garage with 12-foot walls seen from its front left corner: the front gable wall with two 10 by 10 roll-up doors, and the plain left side wall'),
      LV('garage-25x30x12-two-10x10-doors-2', 'Front and right side', 'a 25 by 30 steel garage with 12-foot walls seen from its front right corner: the front gable wall with two 10 by 10 roll-up doors, and the right side wall with a walk-in door'),
      LV('garage-25x30x12-two-10x10-doors-3', 'Back and right side', 'a 25 by 30 steel garage with 12-foot walls seen from its back right corner: the plain back gable wall, and the right side wall with a walk-in door')] },
  { id: 'two-door-25x35', group: 'two-door', size: '', w: 25, l: 35, h: 12, kicker: 'Two 10-foot doors, 35 feet deep', name: '25×35×12 with two 10×10 doors',
    pitch: 'The two-door front on a building 35 feet deep: two 10-foot roll-up doors, a walk-in door on the side wall, and 875 square feet with no posts.',
    spec: [['Building', '25′ × 35′ × 12′'], ['Floor area', '875 sq ft, no posts'], ['Roll-up doors', '(2) 10′ × 10′ on the front'], ['Side wall', 'Walk-in door']],
    prices: [['', '$9,988']], slab: '$17,988', eff: '2026-12-20', shown: 'gallery blue walls, burnished slate roof and trim, white doors',
    views: [LV('garage-25x35x12-two-10x10-doors-1', 'Front and left side', 'a 25 by 35 steel garage with 12-foot walls seen from its front left corner: the front gable wall with two 10 by 10 roll-up doors, and the plain left side wall'),
      LV('garage-25x35x12-two-10x10-doors-2', 'Front and right side', 'a 25 by 35 steel garage with 12-foot walls seen from its front right corner: the front gable wall with two 10 by 10 roll-up doors, and the right side wall with a walk-in door'),
      LV('garage-25x35x12-two-10x10-doors-3', 'Back and right side', 'a 25 by 35 steel garage with 12-foot walls seen from its back right corner: the plain back gable wall, and the right side wall with a walk-in door')] },
  { id: 'two-door-26x30', group: 'two-door', size: '', w: 26, l: 30, h: 12, kicker: 'Two 10-foot doors, 26 feet wide', name: '26×30×12 with two 10×10 doors',
    pitch: 'Two 10-foot roll-up doors on a 26-foot-wide front, with a walk-in door on the side wall. Twelve-foot walls and 780 square feet with no posts.',
    spec: [['Building', '26′ × 30′ × 12′'], ['Floor area', '780 sq ft, no posts'], ['Roll-up doors', '(2) 10′ × 10′ on the front'], ['Side wall', 'Walk-in door']],
    prices: [['', '$9,599']], slab: '$16,899', eff: '2026-12-20', shown: 'crimson red walls, pewter gray roof and trim, white doors',
    views: [LV('garage-26x30x12-two-10x10-doors-1', 'Front and right side', 'a 26 by 30 steel garage with 12-foot walls seen from its front right corner: the front gable wall with two 10 by 10 roll-up doors, and the plain right side wall'),
      LV('garage-26x30x12-two-10x10-doors-2', 'Front and left side', 'a 26 by 30 steel garage with 12-foot walls seen from its front left corner: the front gable wall with two 10 by 10 roll-up doors, and the left side wall with a walk-in door'),
      LV('garage-26x30x12-two-10x10-doors-3', 'Back and left side', 'a 26 by 30 steel garage with 12-foot walls seen from its back left corner: the plain back gable wall, and the left side wall with a walk-in door')] },
  { id: 'insulated-30x50', group: 'insulated', size: '30x50', w: 30, l: 50, h: 12, kicker: 'Two doors, insulated', name: '30×50×12 with two 10×10 doors, insulated', lead: 'ins',
    pitch: 'Two 10-foot roll-up doors on the front gable and one walk-in door, priced with the insulation already in it. Pick 2-inch fiberglass on the whole building, or double bubble in the roof only.',
    spec: [['Building', '30′ × 50′ × 12′'], ['Roll-up doors', '(2) 10′ × 10′ on the front'], ['Walk-in door', 'One, on the side wall'], ['Insulation', '2-inch fiberglass, or double bubble in the roof']],
    // Owner, Dec 21 2026: this card shows the regular 30x50 price too and says nothing about the 30x60. The plain price and the
    // with-slab price are the standard 30x50's own (PRICES, same building: two 10x10 doors and a walk-in door), read from the table, never retyped.
    prices: [['Not insulated', STD_USD('30x50', 'only')], ['2-inch fiberglass, full building', '$19,299'], ['Double bubble, roof only', '$15,899']], slab: STD_USD('30x50', 'slab'), baseEff: PRICE_INFO.effective,
    shown: 'charcoal walls, black roof and trim, white doors',
    views: [LV('garage-30x50x12-two-10x10-doors-1', 'Front and right side', 'a 30 by 50 steel garage with 12-foot walls seen from its front right corner: the front gable wall with two 10 by 10 roll-up doors, and the right side wall with a walk-in door'),
      LV('garage-30x50x12-two-10x10-doors-2', 'Front and left side', 'a 30 by 50 steel garage with 12-foot walls seen from its front left corner: the front gable wall with two 10 by 10 roll-up doors, and the plain left side wall'),
      LV('garage-30x50x12-two-10x10-doors-3', 'Back and right side', 'a 30 by 50 steel garage with 12-foot walls seen from its back right corner: the plain back gable wall, and the right side wall with a walk-in door')] },
  { id: 'walk-in-30x30', group: 'walk-in', size: '30x30', w: 30, l: 30, h: 12, kicker: 'One walk-in door, two windows', name: '30×30×12 with a walk-in door and two windows',
    pitch: 'No roll-up doors: one 9-lite walk-in door and two windows on the side wall. 900 square feet for a workshop or storage.',
    spec: [['Building', '30′ × 30′ × 12′'], ['Floor area', '900 sq ft, no posts'], ['Walk-in door', '(1) 9-lite'], ['Windows', '(2) black 24″ × 36″'], ['Roll-up doors', 'None']],
    prices: [['Not insulated', '$9,499'], ['2-inch fiberglass, full building', '$13,499'], ['Double bubble, roof only', '$10,899']], shown: 'light gray walls, black roof, trim, door and windows',
    views: [LV('building-30x30x12-walk-in-door-1', 'Front and left side', 'a 30 by 30 steel building with 12-foot walls seen from its front left corner: the plain front gable wall, and the left side wall with a walk-in door and two windows'),
      LV('building-30x30x12-walk-in-door-2', 'Back and left side', 'a 30 by 30 steel building with 12-foot walls seen from its back left corner: the plain back gable wall, and the left side wall with a walk-in door and two windows'),
      LV('building-30x30x12-walk-in-door-3', 'Front and right side', 'a 30 by 30 steel building with 12-foot walls seen from its front right corner: the plain front gable wall, and the plain right side wall')] },
  { id: 'walk-in-30x40', group: 'walk-in', size: '30x40', w: 30, l: 40, h: 12, kicker: 'Two walk-in doors, two windows', name: '30×40×12 with two walk-in doors and two windows',
    pitch: 'No roll-up doors: a 9-lite walk-in door on the front, a second one on the side, and a window on each side wall.',
    spec: [['Building', '30′ × 40′ × 12′'], ['Floor area', '1,200 sq ft, no posts'], ['Walk-in doors', '(2) 9-lite'], ['Windows', '(2) black 24″ × 36″'], ['Roll-up doors', 'None']],
    prices: [['Not insulated', '$11,599'], ['2-inch fiberglass, full building', '$16,299'], ['Double bubble, roof only', '$13,299']], shown: DG,
    views: [LV('building-30x40x12-walk-in-doors-1', 'Front and left side', 'a 30 by 40 steel building with 12-foot walls seen from its front left corner: the front gable wall with a walk-in door, and the left side wall with a window and a walk-in door'),
      LV('building-30x40x12-walk-in-doors-2', 'Front and right side', 'a 30 by 40 steel building with 12-foot walls seen from its front right corner: the front gable wall with a walk-in door, and the right side wall with a window'),
      LV('building-30x40x12-walk-in-doors-3', 'Back and left side', 'a 30 by 40 steel building with 12-foot walls seen from its back left corner: the plain back gable wall, and the left side wall with a window and a walk-in door')] },
  { id: 'walk-in-30x50', group: 'walk-in', size: '30x50', w: 30, l: 50, h: 12, kicker: 'Two walk-in doors, two windows', name: '30×50×12 with two walk-in doors and two windows',
    pitch: 'The 50-foot version with no roll-up doors: a 9-lite walk-in door on the front, a second one on the side, and a window on each side wall.',
    spec: [['Building', '30′ × 50′ × 12′'], ['Floor area', '1,500 sq ft, no posts'], ['Walk-in doors', '(2) 9-lite'], ['Windows', '(2) black 24″ × 36″'], ['Roll-up doors', 'None']],
    prices: [['Not insulated', '$12,899'], ['2-inch fiberglass, full building', '$17,999'], ['Double bubble, roof only', '$14,399']], shown: 'light gray walls, black roof, trim, doors and windows',
    views: [LV('building-30x50x12-walk-in-doors-1', 'Front and right side', 'a 30 by 50 steel building with 12-foot walls seen from its front right corner: the front gable wall with a walk-in door, and the right side wall with a window'),
      LV('building-30x50x12-walk-in-doors-2', 'Front and left side', 'a 30 by 50 steel building with 12-foot walls seen from its front left corner: the front gable wall with a walk-in door, and the left side wall with a window and a walk-in door'),
      LV('building-30x50x12-walk-in-doors-3', 'Back and left side', 'a 30 by 50 steel building with 12-foot walls seen from its back left corner: the plain back gable wall, and the left side wall with a window and a walk-in door')] },
];
// Carports: sizes, leg heights and prices are the owner's (Dec 13 2026). Every one is a clear span: two rows of legs and nothing in the middle.
const CL = 'galvanized steel frame, black roof';
export const CARPORTS = [
  { id: 'carport-24x40', size: '', w: 24, l: 40, h: 12, kicker: '12-foot legs', name: '24×40×12 carport',
    pitch: '24 feet wide and 40 feet long on 12-foot legs. Two rows of legs and nothing in the middle, so you can park anywhere under it.',
    spec: [['Size', '24′ × 40′'], ['Leg height', '12′'], ['Covered area', '960 sq ft'], ['Legs', 'Galvanized tubular steel']],
    prices: [['', '$7,399']], shown: CL,
    views: [LV('carport-24x40x12-1', 'Front corner', 'a 24 by 40 open steel carport on 12-foot galvanized legs with a black roof, seen from one front corner: two rows of legs and nothing in the middle'),
      LV('carport-24x40x12-2', 'Back corner', 'a 24 by 40 open steel carport on 12-foot galvanized legs with a black roof, seen from one back corner: two rows of legs and nothing in the middle'),
      LV('carport-24x40x12-3', 'Front', 'a 24 by 40 open steel carport on 12-foot galvanized legs with a black roof, seen straight on from the front, looking down its length between the two rows of legs')] },
  { id: 'carport-30x40', size: '', w: 30, l: 40, h: 12, kicker: '12-foot legs', name: '30×40×12 carport',
    pitch: '30 feet wide and 40 feet long on 12-foot legs, with a clear span from one row of legs to the other.',
    spec: [['Size', '30′ × 40′'], ['Leg height', '12′'], ['Covered area', '1,200 sq ft'], ['Legs', 'Galvanized tubular steel']],
    prices: [['', '$8,899']], shown: CL,
    views: [LV('carport-30x40x12-1', 'Front corner', 'a 30 by 40 open steel carport on 12-foot galvanized legs with a black roof, seen from one front corner: two rows of legs and nothing in the middle'),
      LV('carport-30x40x12-2', 'Back corner', 'a 30 by 40 open steel carport on 12-foot galvanized legs with a black roof, seen from one back corner: two rows of legs and nothing in the middle'),
      LV('carport-30x40x12-3', 'Front', 'a 30 by 40 open steel carport on 12-foot galvanized legs with a black roof, seen straight on from the front, looking down its length between the two rows of legs')] },
  { id: 'carport-30x50', size: '', w: 30, l: 50, h: 12, kicker: '12-foot legs', name: '30×50×12 carport',
    pitch: '30 feet wide and 50 feet long on 12-foot legs: 1,500 square feet of cover with nothing in the middle.',
    spec: [['Size', '30′ × 50′'], ['Leg height', '12′'], ['Covered area', '1,500 sq ft'], ['Legs', 'Galvanized tubular steel']],
    prices: [['', '$8,299']], shown: CL,
    views: [LV('carport-30x50x12-1', 'Front corner', 'a 30 by 50 open steel carport on 12-foot galvanized legs with a black roof, seen from one front corner: two rows of legs and nothing in the middle'),
      LV('carport-30x50x12-2', 'Back corner', 'a 30 by 50 open steel carport on 12-foot galvanized legs with a black roof, seen from one back corner: two rows of legs and nothing in the middle'),
      LV('carport-30x50x12-3', 'Front', 'a 30 by 50 open steel carport on 12-foot galvanized legs with a black roof, seen straight on from the front, looking down its length between the two rows of legs')] },
  { id: 'carport-30x50x16-double-legs', size: '', w: 30, l: 50, h: 16, kicker: '16-foot double legs', name: '30×50×16 carport with double legs',
    pitch: 'The tall one: 16-foot legs for a motorhome, a camper or farm equipment, with the legs doubled.',
    spec: [['Size', '30′ × 50′'], ['Leg height', '16′'], ['Covered area', '1,500 sq ft'], ['Legs', 'Double legs, galvanized tubular steel']],
    prices: [['', '$10,499']], shown: CL,
    views: [LV('carport-30x50x16-double-legs-1', 'Front corner', 'a 30 by 50 open steel carport on 16-foot double galvanized legs with a black roof, seen from one front corner: two rows of legs and nothing in the middle'),
      LV('carport-30x50x16-double-legs-2', 'Back corner', 'a 30 by 50 open steel carport on 16-foot double galvanized legs with a black roof, seen from one back corner: two rows of legs and nothing in the middle'),
      LV('carport-30x50x16-double-legs-3', 'Front', 'a 30 by 50 open steel carport on 16-foot double galvanized legs with a black roof, seen straight on from the front, looking down its length between the two rows of legs')] },
  { id: 'carport-30x50x16-ladder-legs', size: '', w: 30, l: 50, h: 16, kicker: '16-foot double ladder legs', name: '30×50×16 carport with double ladder legs',
    pitch: '16-foot legs built as ladders: two tubes joined by rungs at every leg.',
    spec: [['Size', '30′ × 50′'], ['Leg height', '16′'], ['Covered area', '1,500 sq ft'], ['Legs', 'Double ladder legs, galvanized tubular steel']],
    prices: [['', '$11,299']], shown: CL,
    views: [LV('carport-30x50x16-ladder-legs-1', 'Front corner', 'a 30 by 50 open steel carport on 16-foot galvanized ladder legs with a black roof, seen from one front corner: two rows of legs and nothing in the middle'),
      LV('carport-30x50x16-ladder-legs-2', 'Back corner', 'a 30 by 50 open steel carport on 16-foot galvanized ladder legs with a black roof, seen from one back corner: two rows of legs and nothing in the middle'),
      LV('carport-30x50x16-ladder-legs-3', 'Front', 'a 30 by 50 open steel carport on 16-foot galvanized ladder legs with a black roof, seen straight on from the front, looking down its length between the two rows of legs')] },
];
// Raised-center barn drawn from one of the owner's own designs. No price is published for it until he gives one.
export const BARN_LAYOUT = { id: 'raised-center-barn-44x41', size: '', w: 44, l: 41, h: 12, kicker: 'Raised-center barn', name: 'Raised-center barn, 44 feet wide',
  pitch: 'A 20-foot-wide center section with 12-foot walls and an enclosed 12-foot lean-to on each side. One 10-foot roll-up door in the center, a smaller roll-up door on each side, and a walk-in door.',
  spec: [['Center', '20′ × 41′ × 12′'], ['Side lean-tos', '(2) 12′ × 41′, enclosed, 8′ walls'], ['Center door', '(1) 10′ × 10′ roll-up'], ['Side doors', '(2) 6′ × 7′ roll-up'], ['Walk-in door', '36″ × 80″, 9-lite'], ['Roof', 'Vertical']],
  prices: [], shown: 'Pewter Gray walls, Burnished Slate roof, trim and wainscot, white doors',
  views: [LV('raised-center-barn-1', 'Front and right side', 'a raised-center steel barn 44 feet wide seen from its front right corner: the front, with a walk-in door and a 10 by 10 roll-up door in the taller center section and a 6 by 7 roll-up door in each side lean-to, and the plain outer wall of the right lean-to'),
      LV('raised-center-barn-2', 'Front and left side', 'a raised-center steel barn 44 feet wide seen from its front left corner: the front, with a walk-in door and a 10 by 10 roll-up door in the taller center section and a 6 by 7 roll-up door in each side lean-to, and the plain outer wall of the left lean-to'),
      LV('raised-center-barn-3', 'Back and right side', 'a raised-center steel barn 44 feet wide seen from its back right corner: the plain back wall under the stepped roof line, and the plain outer wall of the right lean-to')] };

// ---------- Three views of every standard size (owner, Dec 18 2026: "three photos of different complete angles") ----------
// View 1 is the size's own cover picture. Views 2 and 3 are public/covers/<key>-v2|v3-640|1280|1920.webp: the same building
// on the same property and day, seen from two more corners. A size gets its views only when all six files are in place, so
// no page ever points at a missing picture. Like every cover, they are illustrations, not photos of a customer's job.
const SV_LABELS = { s40x60: ['Front and left side', 'Front and right side', 'Back and left side'],
  s30x50: ['Front and driveway', 'Front and left side', 'Back and right side'] };   // view 1 is taken from out front, beside the driveway
const svFile = (key, i, w) => `/covers/${key}${i ? `-v${i + 1}` : ''}-${w}.webp`;
export const stdViews = (s) => {
  const key = s.photo, ph = PHOTOS[key];
  if (!ph || ![1, 2].every((i) => [640, 1280, 1920].every((w) => existsSync(new URL(`../public${svFile(key, i, w)}`, import.meta.url))))) return null;
  const labels = SV_LABELS[key] || ['Front and right side', 'Front and left side', 'Back and right side'];
  const what = `${s.w} by ${s.l} steel building in Pewter Gray with a black roof, seen from its`;
  const mid = key === 's40x60';   // the 40x60's walk-in door is on the front, between the two roll-up doors; its side walls are plain
  const alts = [ph.alt,
    `${what} ${mid ? 'front right' : 'front left'} corner: the front wall with two white roll-up doors${mid ? ' and a walk-in door between them' : ''}, and the plain ${mid ? 'right' : 'left'} side wall`,
    `${what} ${mid ? 'back left' : 'back right'} corner: the plain back wall, and the ${mid ? 'plain left side wall' : 'right side wall with the walk-in door at its far end'}`];
  return labels.map((label, i) => ({ label, alt: alts[i], small: svFile(key, i, 640), src: svFile(key, i, 1280), big: svFile(key, i, 1920) }));
};
