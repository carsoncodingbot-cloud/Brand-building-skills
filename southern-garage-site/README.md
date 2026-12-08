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
| `src/designer.json` + `public/designer/` | 3D designer captures (see below) |

## 3D designer captures
Every building render on the site is a screenshot of your own Sensei designer (`southerngarageco.sensei3d.com`) in **Studio** mode: a 30′ × 40′ × 12′ Triple Wide Garage, Alabama, default camera.
- `public/designer/c/<part>-<color>.webp` — one transparent layer per part (roof, wall, trim, wainscot) per color, 72 in all. The phone on the home page stacks them, so any combination of the 18 colors is a real capture, not a tint.
- `public/designer/c/start.webp` — the building cut out of the studio backdrop in the starting colors.
- `public/designer/{slab,frame,finished}.webp` — the same building at three build stages, same camera.
- `public/designer/size-<size>.webp` — exact-size renders for the size pages. Only 30×40 and 30×100 exist so far; the other size pages show no render rather than a wrong one.
- `src/designer.json` — color names, swatch values (sampled from the rendered wall) and the starting colors. Generated; do not hand-edit.

## Covers (`public/covers/`)
- `s<size>-1280.webp` / `-640.webp` — one cover per size. These are **illustrations**: your Studio render of the 30′ × 40′ turned into an outdoor photo and re-proportioned per size, all to one spec (Charcoal horizontal siding, one 3 ft black wainscot, black trim, Galvalume roof, white roll-up doors). The size pages and the footer say so. Replace with real job photos when you have them.
- `hero-sq-1400.webp` / `-700.webp` (desktop), `hero-1600.webp` / `-800.webp` (phones), `hero-sq.mp4` (a silent 6 s loop of the desktop hero: clouds and trees move, building does not; skipped on phones, slow connections and reduced-motion).
- Building types use your own photos. A type with no photo (RV cover) shows text only. Nothing on the site is a drawing of a building.

## Bottom bar
`offerBar()` in `lib.mjs` renders the black bar pinned to the bottom of every page (button, moving line, phone). Edit the `OBAR` list to change the line; every item must be a fact you can back up. On pages with the quiz it carries the ids the funnel script expects.

If Sensei changes your color list, the captures have to be redone. Colony Green and Copper are marked premium because the designer marks them with a `$`.

## Before launch (nothing here ships by accident)
1. **Webhook** — paste your GoHighLevel inbound webhook into `SITE.ghlWebhook` in `data.mjs` **at deploy time only**. Never commit it: this repo is public. Blank = nothing is sent.
2. **Photos** — `PHOTOS` in `data.mjs` has two kinds. `P(...)` entries are your own photos from the old site (building types). `C(...)` entries are files in `public/covers/` (hero and one cover per size). Swap in real job photos (size, city, date) as you get them.
3. **Unverified items** — prices, hours, lead time, deposit terms and the like are wrapped in `vf()`. Set `SITE.preview = true` to outline every one of them for an internal fact-check; it must be `false` on anything a customer sees.
4. **Reviews / popup rating** — wire real Google reviews. Set `SITE.popup.rating` and `ratingCount` only from your real Business Profile.
5. **State pages** ship `noindex` until each has real local content. Flip `STATES_INDEXABLE` when ready.
6. **Redirects** — `dist/_redirects` maps every old URL to its new one (Cloudflare Pages / Netlify format).
7. **Legal** — `/privacy/` and `/terms/` are drafts and need legal review.

## Hosting
Any static host works (Cloudflare Pages, Netlify, Vercel, GitHub Pages). Keep GoHighLevel for CRM, texts and automations; the site posts leads to its webhook.
