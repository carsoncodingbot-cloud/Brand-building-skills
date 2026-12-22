# southerngarage.com — static site

A zero-dependency static site generator. One header, footer and design system for every page, so pages cannot drift apart.

```bash
npm run build      # -> dist/  (52 pages, sitemap.xml, robots.txt, _redirects, _headers)
npm run preview    # build + serve dist/ at http://localhost:4173
```

## Where things live
| Edit this | To change |
|---|---|
| `src/data.mjs` | Every fact: phone, address, hours, sizes, building types, states, blog posts, FAQs, photo list, redirects |
| `src/pages.mjs` | Page content and section order |
| `src/lib.mjs` | Header, mega menus, footer, popup markup, schema helpers |
| `src/site.css` | The design system (tokens at the top of the file) |
| `src/quiz.js` / `src/quiz.css` | Your funnel, ported from the live site — behavior unchanged |
| `src/popup.js` | The "Building Experts" popup |
| `src/proof.mjs` | Google reviews, rating, Facebook job posts |
| `src/states.mjs` | State-by-state content (wind, snow, ground, permits, cities) and notes for city pages |
| `src/designer.json` + `public/designer/` | 3D designer captures (see below) |

## 3D designer captures
Every building render on the site is a screenshot of your own Sensei designer (`southerngarageco.sensei3d.com`) in **Studio** mode: a 30′ × 40′ × 12′ Triple Wide Garage, Alabama, default camera.
- `public/designer/c/<part>-<color>.webp` — one transparent layer per part (roof, wall, trim, wainscot) per color, 72 in all. The phone on the home page stacks them, so any combination of the 18 colors is a real capture, not a tint.
- `public/designer/c/start.webp` — the building cut out of the studio backdrop in the starting colors.
- `public/designer/{slab,frame,finished}.webp` — the same building at three build stages, same camera.
- `public/designer/size-<size>.webp` — exact-size renders for the size pages. Only 30×40 and 30×100 exist so far; the other size pages show no render rather than a wrong one.
- `src/designer.json` — color names, swatch values (sampled from the rendered wall) and the starting colors. Generated; do not hand-edit.

## Covers (`public/covers/`)
- `s<size>-1920.webp` / `-1280.webp` / `-640.webp` — one cover per size. These are **illustrations**, not job photos, and the size pages and footer say so. Each one follows the building picture guide: level siding at 30 ft wide and under, vertical siding wider than that; roof panels run the length up to 35 ft long and ridge-to-eave beyond that; a low 3/12 roof; two 10′ × 10′ roll-up doors on the gable end with a walk-in door on the right wall (two 8′ × 8′ on the 24×30, two 12′ × 12′ with the walk-in between them on the 40×60). All share one spec: Pewter Gray walls, black roof and trim, white doors, no wainscot, gutters or windows, and every roll-up door closed. The shapes come from the quote renders (the 30×60×14 from a measured scale drawing: 14 ft walls, 10 ft doors, 4 ft of wall above them) and the materials from our own job photos (six-panel walk-in door, raw slab edge, gravel). Four more rules keep them looking like our builds: no vehicles, people or props in the picture; the concrete slab is the building's footprint and never wider than the building, so gravel runs right up to the doors; the black trim is slim (about 3 in); and the roll-up doors are real steel curtains with wide slats and one side latch. `s30x60` and `s30x60x14` are the same 14 ft building in two settings. Each cover has its own setting so the pages do not repeat. Replace with real job photos when you have them.
- `hero-sq-1400.webp` / `-700.webp` (desktop), `hero-1600.webp` / `-800.webp` (phones), `hero-sq.mp4` (a silent 6 s loop of the desktop hero: clouds and trees move, building does not; skipped on phones, slow connections and reduced-motion).
- Building types use your own photos. A type with no photo (RV cover) shows text only. Nothing on the site is a drawing of a building.

## Buildings menu and inside-page hero
- The desktop **Buildings** menu (`header()` in `lib.mjs`) is two lists and a photo stage. Pointing at a type or a size swaps the photo and its caption (`showShot` in `site.js`). Types with no cover-style photo (barns, carports, RV covers) keep the default photo. The photos load only when the menu is first opened.
- Pages with the quiz in the hero show a building under the headline on wide screens (`heroShot()` and `interiorHero()` in `pages.mjs`). Two looks are built in: `SG_HERO=1 node build.mjs` (default; the scene runs off the left edge of the page) and `SG_HERO=2 node build.mjs` (a framed photo with a caption bar). On screens 1100px and under the photo is hidden so the quiz stays right under the headline; size pages show it in the spec section instead.
- City pages that describe a real job get no illustration in the hero, so a picture is never mistaken for that job.

## Local layer (map, home-page local line, city pages)
- `tools/localdata.py` → `src/localdata.json`. For each of the 88 cities it asks the National Weather Service (`api.weather.gov/points`) for the county. Add a city to `CITIES` in that file, rerun it, rebuild. (The file also still collects NOAA climate normals; the site no longer shows them.)
- `tools/usmap.mjs` → `src/usmap.mjs`. Map outlines and city dots (needs `us-atlas`, `d3-geo`, `topojson-client`; pass their folder as `MAPDEPS`).
- `src/local.mjs` builds the blocks from that data: coverage map, the home-page local line, the six steps on a phone, the slab photo figures. City pages and `/concrete-slabs/` are assembled in `src/pages.mjs`.
- `src/local.js` runs in the browser: finds the visitor's nearest city (`?near=alabama/birmingham` or `?st=GA` in the address overrides it; otherwise an approximate lookup through `get.geojs.io`) and fills in the one-line "We build near …" bar. If the lookup is down the bar stays on Clanton. There is no weather on the site any more: no forecast, no climate calendar.
- Slab photos: originals in `photos-src/pads/`, published versions in `public/pads/` (upscaled and colour-balanced only; nothing added or removed).

## Quiz and bundle funnel
- `src/quiz.js` + `src/quiz.css`. Five steps: building (two photo tiles: Residential Garage, Commercial Garage; the tiles live in a `<template id="sgq-types">` inside the quiz card so image paths stay in the HTML), size (Residential: 24x30x10, 30x35x12, 30x50x12, 30x60x14; Commercial: 30x60x14, 36x50x14, 40x50x14, 40x60x14; both end with Not sure yet), timing, ZIP, contact. Each finished step lights a stamp under the card.
- Bundles live in `BUNDLES` and `BUNDLE_STACK` in `data.mjs`. `/bundles/` lists them and each `/bundles/<size>/` page runs a three-step version of the quiz (timing, ZIP, contact) that posts `bundle` and `source: Southern Garage Bundle Funnel`.
- What a bundle includes is written in `BUNDLE_STACK`. Read it once: every line is a promise.
- The home page and every state and city page lead with the buildings, not the bundles: `buildingsSection()` in `pages.mjs` lists every size and each card opens its spec page. The bundle offer sits on the spec page (`bundleUpsell()`): sizes in `BUNDLES` link to their bundle, the rest to the concrete page.
- The Commercial tile in the quiz shows the 40×60×14 picture (`quizCard()` in `lib.mjs`).
- The `/bundles/` hero carries one invoice card (`bundleHeroAside()` in `pages.mjs`, `.inv` in `site.css`): the building photo whole and uncovered, the seven lines with ticks, a "7 in 1" total and a footer link to the bundle cards. Every label in it is `white-space:nowrap` and its type scales with the card (`cqw`), so nothing breaks onto a second line; the card narrows on short screens (`150vh` rule) so it stays above the pinned banner. Size links under the buttons come from `bundleHeroSizes()`.
- **Financing with Hearth** (`financeCalc()` in `pages.mjs`, the `fin__` and `hlock` classes in `site.css`, the `[data-fin]` block in `site.js`). It sits on the home page, `/bundles/` and at the top of `/financing/` (where it also shows the three steps). The `Southern Garage | Hearth` plaque is `hearthLock()`; the two logo files are `public/brand/logo-wide.webp` and `public/brand/hearth.webp` (Hearth's logo is used as supplied, never recoloured).
  - **The rules live in one place:** `SITE.fin` in `data.mjs` (APR per credit band, $1,000 to $100,000, 60 months under $20,100 and 84 months from there up, and the example amount the calculator opens on). They are printed into the page at build time and handed to the script on the card's `data-fin` attribute, so changing them there changes both. They match the customer quote page; if the quote page's rates change, change them here too.
  - `SITE.hearthUrl` is the contractor link behind every "Get monthly payments" button. Nothing typed into the calculator is sent anywhere.
  - The opening amount is labelled "Example amount" until the visitor changes it, because the site publishes no prices. The fourth credit band is labelled "Rebuilding" (the quote page calls it "Building") so it cannot be confused with the Building / Building + slab choice beside it.
  - The payment figure has one size per layout, so it holds still while the amount moves. On a wide panel the range sits on one line, sized to fit the widest range the rules can produce ($1,655 to $1,929 at $100,000); on a narrow panel (phones, and the card beside the copy on small laptops, under 420px of panel) it stacks as two flush-left figures. A single credit band shows one larger figure in the same room. If `SITE.fin`'s ceiling or rates change, or the font does, re-check the divisor in `.fin__num`.
  - Order inside the card: amount, the dark panel, credit tiles, then Building / Building + slab (it changes the caption and where "Get my price" goes, not the number, so it sits below). `financeCalc({ kind: 'bundle' })` opens it on Building + slab; the bundle pages use that.
  - Order inside the dark panel is fixed: figure, button, reassurance, then the small print. Each credit tile shows its own payment. The card keeps one height in every state (range, one band, out of range), so the button never moves under a thumb; the small print's reserved lines (`.fin__fine` min-heights) are what hold that, so re-check them if its wording changes.
  - Hard shadows in this section belong to the plaque, the card and the main button only. Controls inside the card are flat outlines.
  - Typing an amount moves the slider at once but the figures wait for a short pause, so a half-typed number is never shown as an estimate. Out of range, the tiles dim and the lines fall back to the plain rules.
- **Class names are guarded.** `tools/css-guard.mjs` runs on every build and fails it if a guarded component uses a class it does not own, or if one of its classes is styled anywhere else. It exists because a new plaque was once named `.lock`, which the phone mock-up already used, and it silently picked up that component's height and background. New components: give the classes a prefix nothing else uses, wrap the CSS in start and end markers, and add an entry to the list at the top of that file.

## Christmas layer
`xmas: ['12-01', '12-25']` in `SITE` (`src/data.mjs`) puts lights, snow, a Santa hat and a sleigh on the bottom banner, plus a "days until Christmas" line in the moving text. It turns itself on and off by the visitor's calendar, every year; set it to `null` to remove it. Add `?xmas=1` to any address to preview it out of season. The sleigh is `public/brand/xmas-sleigh.webp`. It is decoration only: it makes no offer and sets no deadline.

## Sale popup
`SITE.offer` in `data.mjs` switches the popup and the bottom bar into sale mode. It is **off** and empty. To run a sale set `on: true`, a `name`, the exact `line` (the offer in your own words), `ends` (`YYYY-MM-DD`, the real last day) and `terms`. The countdown runs to that date and the sale turns itself off when it passes. Do not run it with an offer you will not honor or an end date you will move.

## Photos never get cropped
`photo()` in `lib.mjs` gives each frame the photo's own shape (`ar` on the entry in `PHOTOS`). Covers are shot wide, with the whole building inside the middle of the frame. Keep both rules when you add photos.

## Bottom bar
`offerBar()` in `lib.mjs` renders the black bar pinned to the bottom of every page (button, moving line, phone). Edit the `OBAR` list to change the line; every item must be a fact you can back up. On pages with the quiz it carries the ids the funnel script expects.

If Sensei changes your color list, the captures have to be redone. Colony Green and Copper are marked premium because the designer marks them with a `$`.

## Before launch (nothing here ships by accident)
1. **Webhook** — paste your GoHighLevel inbound webhook into `SITE.ghlWebhook` in `data.mjs` **at deploy time only**. Never commit it: this repo is public. Blank = nothing is sent.
2. **Photos** — `PHOTOS` in `data.mjs` has two kinds. `P(...)` entries are your own photos from the old site (building types). `C(...)` entries are files in `public/covers/` (hero and one cover per size). Swap in real job photos (size, city, date) as you get them.
3. **Unverified items** — prices, hours, deposit terms and the like are wrapped in `vf()`, and notes to yourself are wrapped in `todo()`. Set `SITE.preview = true` to outline the first and show the second for an internal fact-check. With it `false` (the default) notes disappear completely and the team section on About stays hidden until real staff photos are added.
4. **Reviews / popup rating** — wire real Google reviews. Set `SITE.popup.rating` and `ratingCount` only from your real Business Profile.
5. **State and city pages** — every state page is written from `src/states.mjs`: public, checkable facts about that state's weather, ground and permit system. Read your own states once and correct anything that does not match how you build there. City pages exist only where a real job is on record (`CITIES` in `pages.mjs` + `JOBS` in `proof.mjs`); add a city by adding its job. Do not mass-produce city pages without a job behind them: Google treats those as doorway pages.
6. **Redirects** — `dist/_redirects` maps every old URL to its new one (Cloudflare Pages / Netlify format).
7. **Legal** — `/privacy/` and `/terms/` are drafts and need legal review.
8. **Concrete claims** — `/concrete-slabs/` and the home page say the same crew pours the slab and that we can often build on an existing slab. The FAQ answers there (`SLAB_FAQ` in `pages.mjs`) avoid any thickness, PSI or cure-time numbers on purpose. Add your real spec only if you want it in writing.
9. **Project updates** — the phone on the home page shows example messages for the six steps (`NOTES` in `local.mjs`). Keep it only if customers really do get updates by call or text at those points; otherwise edit the messages or remove `phoneSequence()` from the home page.
10. **City pages** — every number on them comes from `src/localdata.json`. The nearby-town lists (`near` in `tools/localdata.py`) were typed in; read the ones for cities you know.

## Hosting
Any static host works (Cloudflare Pages, Netlify, Vercel, GitHub Pages). Keep GoHighLevel for CRM, texts and automations; the site posts leads to its webhook.

## Cloudflare Pages build (`cf/`), lead relay, tracking, sitemaps
`npm run cf` (build, verify, pack) writes `cf/`, the folder Cloudflare Pages serves, with slash-less addresses. `functions/api/lead.js` is the lead relay: the three forms post to `/api/lead`, and it forwards to the CRM webhook. `npm run smoke` then runs the end-to-end test against `cf/` (a real headless browser plus the real relay; every outside service is replaced by a stand-in, so nothing leaves the machine).

**Variables** (Cloudflare dashboard > the Pages project > Settings > Variables and secrets). Nothing secret is ever written in this repository.

| Name | Kind | Where it is read | What it does |
|---|---|---|---|
| `GHL_LEAD_WEBHOOK_URL` (or `GHL_WEBHOOK_URL`) | secret | relay | The CRM webhook for the quote form. Required: without it the forms show "that didn't send, call us". |
| `GHL_POPUP_WEBHOOK_URL`, `GHL_DEALER_WEBHOOK_URL` | secret | relay | Optional separate webhooks for the popup and the dealer form. Fall back to the one above. |
| `TURNSTILE_SITE_KEY` | plain, **build** variable | `tools/cf.mjs` | Cloudflare Turnstile's public key. Switches the person check on in the forms. |
| `TURNSTILE_SECRET_KEY` | secret | relay | Turnstile's private key. Switches the check on at the relay. Set both keys or neither. |
| `TURNSTILE_MODE` | plain | relay | Default (unset): a post with no token or a bad one is still forwarded, marked `relay_turnstile=missing` or `fail`, so no real customer is turned away; filter on the mark in the CRM. `enforce` = such a post is refused. |
| `META_PIXEL_ID` + `META_CAPI_ACCESS_TOKEN` | plain + secret | relay | Switch on Meta's server-side reporting (same event id as the browser, hashed contact details). Leave unset until the privacy page says so. |
| `META_TEST_EVENT_CODE` | plain | relay | Sends server events to Events Manager > Test events. Preview deployments only. |
| `META_LEAD_VALUE` | plain | relay | One flat, profit-based number sent as the value of a buyer lead. Unset = no value. Never a building price. |
| `INDEXNOW_KEY` | plain, **build** variable | `tools/cf.mjs`, `tools/indexnow.mjs` | Writes `/<key>.txt`; `npm run indexnow -- --send` then tells Bing which pages changed. Dry run without `--send`. |
| `LEAD_ALLOWED_HOSTS` | plain | relay | Extra hosts allowed to post (only for a test on another address). |

**What a lead carries.** `src/track.js` keeps the first touch (`sg_ft`) and the last touch (`sg_lt`) for 90 days: every ad click id (`gclid`, `gbraid`, `wbraid`, `gad_source`, `gad_campaignid`, `gclsrc`, `fbclid`, `msclkid`, `cq_cmp`), the UTM tags, the landing page, the referrer and the time. The relay passes both on as objects and flat (`ft_gclid`, `lt_utm_campaign`, …), plus `event_id`, `fbp`, `fbc`, `relay_form`, `relay_turnstile`, `relay_client_ip`. Map the ones you want to CRM fields in the GoHighLevel workflow.

**One lead, one `event_id`.** A form keeps the same `event_id` however many times it is retried, and the relay's own second try to a slow CRM carries it too. Have the CRM workflow ignore a second post with an `event_id` it has already seen, so a customer never gets two automatic messages. If the visitor's browser blocks `track.js`, the form makes the id itself (and the relay makes one, `sg.srv.…`, if a post arrives with none).

**Safari and the 90 days.** Safari deletes a cookie written by a script after 7 days (24 hours when the visit came from an ad click). So on the Cloudflare build `src/track.js` posts a new touch once to `functions/api/touch.js`, which sets the same two cookies from the site's own server; Safari keeps those for the full 90 days. The script never rewrites a cookie that already holds the touch. It runs once per new touch, not per page view, and stores nothing.

**When the two outside scripts load.** Tag Manager and Meta's pixel script are fetched after the page has painted, never while it is drawing: at the visitor's first touch, scroll or key press, or when the page has finished loading and the browser is idle, or 2 seconds after the first frame, whichever comes first. PageView and every later event wait in a queue and are sent when the scripts arrive. The ad click (`sg_ft` / `sg_lt`) is saved at once by the site's own script and does not wait for them. A visitor who leaves before any of the three starts is not counted as a page view; a lead cannot be missed this way, because filling a form is an interaction. `verify.mjs` fails if either script is fetched anywhere else.

**Limits to know.** The hidden field `sg_leave_blank` must stay empty; a post that fills it is dropped without a word. A send is given 25 seconds in the browser; the relay gives the CRM two tries of 8 seconds (`CRM_TIMEOUT_MS`, most 9000).

**Money rule.** No browser or server event carries a building's price. Real profit per sale goes back to the ad platforms from the CRM (offline conversions), not from the website.

**Sitemaps.** `/sitemap-index.xml` (also served at `/sitemap.xml`) lists six files by kind of page. Each page's `<lastmod>` comes from `src/lastmod.json`: the build changes a page's date only when its title, description, or the words, pictures and links of its main content changed (`tools/contentprint.mjs`); a new stylesheet or script version does not move it. Commit `src/lastmod.json` with the change that caused it: `verify.mjs` fails on your machine if it is out of step. A build server never writes the file; a page whose line was not committed is dated there with the commit's date and a warning is printed.

**Crawlers.** `robots.txt` is one group for every crawler: `Allow: /`, and only the lead relay (`/api/`) is off limits. Addresses with ad tags (`?gclid=`, `?utm_…`) are crawlable on purpose, so the canonical link on them can be read. Pages that must stay out of search results carry a `noindex` tag instead. `verify.mjs` fails on any other `Disallow`.

**Caching (Cloudflare build).** Scripts, styles and fonts: one year, fingerprinted. Pictures and the hero video, in every folder: one day, then shown from the browser's copy while a fresh one is fetched in the background for a week more, so a remade picture reaches returning visitors within a day. Pages: always checked, so a new deploy shows at once.

**Redirects.** `src/redirects.json` (Cloudflare build) and `REDIRECTS` in `src/data.mjs` (trailing-slash build). The two lists must hold the same moves, one hop each; `verify.mjs` fails on a chain or a difference.

## Share link (`staging/`)
`node build.mjs && node tools/staging.mjs` writes `staging/`: the same 52 pages with every path made relative, so the folder opens from any address, and every page marked `noindex`. It is for showing people the site before launch. Do not deploy `staging/` to southerngarage.com; deploy `dist/`.

## GoHighLevel paste build

`node tools/ghl.mjs` turns every built page into one self-contained block for a
single GoHighLevel Custom Code element (stylesheet, markup and scripts inline,
image/font/video URLs made absolute, GHL's section padding cleared, page links
without trailing slashes). Output goes to `ghl-out/` (git-ignored) or `GHL_OUT`.

```
node build.mjs
GHL_WEBHOOK=… GHL_POPUP_WEBHOOK=… node tools/ghl.mjs
```

- `GHL_WEBHOOK` / `GHL_POPUP_WEBHOOK`: the inbound webhooks. Pass them on the
  command line only. Never commit them; this repository is public.
- `GHL_ASSETS`: base URL serving `dist/`. Defaults to this repository at the last
  commit that touched `dist/`, so push before generating. Point it at the real
  host once the files live somewhere permanent.
- The block was checked against the live GHL page shell: computed styles match
  the standalone build on desktop and phone. GHL's own `.drawer`, `p + p` and
  `body` rules are the three collisions the shim handles.

## Checks before every commit
1. `node build.mjs` then `node tools/verify.mjs`: reads every built page (links, titles, prices, review count, structured data). It does not draw the pages. It also fails on: a form that could count a lead the server did not confirm, a click id `track.js` no longer captures, the dealer form firing a buyer event, a broken or incomplete sitemap, a redirect chain, rating markup, a second phone number, or anything that looks like a webhook address, token or key in the code or the built site.
   - After a change to a form, `track.js`, `guard.js` or `functions/api/lead.js`: `npm run cf && npm run smoke`.
2. `node tools/layout-audit.cjs` (or `npm run audit:layout`): opens every built page in a real browser at phone and laptop widths and fails on squeezed text, text cut off at the screen edge, overlapping text, collapsed pictures, words spilling out of buttons and tags, and sideways scrolling. Pass page paths to check only those pages; `WIDTHS=320,390,1366` sets the widths.
   - Why it exists: from Dec 12 to Dec 21 2026 the commercial page's layout cards were crushed because two different components were both named `lay` in `site.css`. `verify.mjs` could not see it, because the HTML was correct. One block name per component, and this check on every build.
   - Limit: it checks pages as they load. Opened menus, popups and tapped states are not covered.
