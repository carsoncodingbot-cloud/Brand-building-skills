// Line icons, second set. Same hand as the six bundle icons in pages.mjs (owner's pick "C, new line icons", Dec 19 2026):
// a 24 px grid, a 1.8 ink outline, and one orange part each (class "o"). Drawn for this site; nothing here is a stock set.
// They sit in the white tile `.ict` (site.css).
export const LI_S = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
const s = (inner) => `<svg ${LI_S}>${inner}</svg>`;
const CLOUD = 'M7.2 12.8h9.9a3.8 3.8 0 00.5-7.57 5.4 5.4 0 00-10.5 1.1A3.3 3.3 0 007.2 12.8z';
// One wave, and the closed water band between two of them (so the orange is ink-bounded on every side).
const WAVE = 'M2.6 14.4c1.57 0 1.57-1.4 3.13-1.4s1.57 1.4 3.14 1.4 1.56-1.4 3.13-1.4 1.57 1.4 3.13 1.4 1.57-1.4 3.14-1.4 1.56 1.4 3.13 1.4';
const BAND = WAVE + 'v4c-1.57 0-1.57-1.4-3.13-1.4s-1.57 1.4-3.14 1.4-1.56-1.4-3.13-1.4-1.57 1.4-3.13 1.4-1.57-1.4-3.14-1.4-1.56 1.4-3.13 1.4z';
// Rule for the set: every orange area has an ink outline, except small accents (the invoice total bar, the hailstones).
export const LI = {
  // Weather and ground (state and town pages)
  wind: s('<path class="o" d="M6.4 4.8l12.6 3.2v3L6.4 14.2z"/><path d="M6.4 4.8l12.6 3.2v3L6.4 14.2z"/><path d="M6.4 3v18M3.8 21h5.2M10.6 5.9v7.2M14.8 7v5.1"/>'),
  snow: s('<path d="M12 2.8v18.4M20 7.4L4 16.6M20 16.6L4 7.4M10.1 4.3L12 6.2l1.9-1.9M17.7 6.5L17 9.1l2.6.7M19.6 14.2l-2.6.7.7 2.6M13.9 19.7L12 17.8l-1.9 1.9M6.3 17.5l.7-2.6-2.6-.7M4.4 9.8L7 9.1l-.7-2.6"/><circle class="o" cx="12" cy="12" r="2.4"/><circle cx="12" cy="12" r="2.4"/>'),
  ice: s('<path class="o" d="M3.8 5.4l2.5 8.4 2.5-8.4zM9.1 5.4L12 19.2l2.9-13.8zM15.2 5.4l2.5 6.6 2.5-6.6z"/><path d="M3.8 5.4l2.5 8.4 2.5-8.4M9.1 5.4L12 19.2l2.9-13.8M15.2 5.4l2.5 6.6 2.5-6.6M2.4 5.4h19.2"/>'),
  ground: s('<path class="o" d="M2.6 12.2h18.8v4H2.6z"/><path d="M2.6 12.2h18.8v4H2.6zM2 8.4h20M6.6 8.4V6.2M8.8 8.4V5M11 8.4V6.6M6 19.6h4M13 19.6h1.6M17.4 19.6h1.2"/>'),
  moisture: s('<path class="o" d="M12 3.2c3.4 4.2 5.6 7 5.6 10.1a5.6 5.6 0 01-11.2 0c0-3.1 2.2-5.9 5.6-10.1z"/><path d="M12 3.2c3.4 4.2 5.6 7 5.6 10.1a5.6 5.6 0 01-11.2 0c0-3.1 2.2-5.9 5.6-10.1z"/><path d="M9.2 13.6a2.9 2.9 0 002.5 2.7"/>'),
  terrain: s('<path class="o" d="M10.4 17.8l5.2-7.6 5.9 7.6z"/><path d="M2.6 17.8L9 6.8l3.9 6.2M10.4 17.8l5.2-7.6 5.9 7.6M2 17.8h20"/>'),
  seismic: s('<path class="o" d="M7 13.8V9.2l5-3.8 5 3.8v4.6z"/><path d="M7 13.8V9.2l5-3.8 5 3.8v4.6M2.4 13.8h8.4l-1.3 2.6 2.5 1.8-1 2.6M13.8 13.8h7.8M3.2 8.2l1.2 1.6M20.8 8.2l-1.2 1.6"/>'),
  hail: s(`<path d="${CLOUD}"/><path d="M8.6 15.4l-.5 1.2M13.2 15.4l-.5 1.2M17.8 15.4l-.5 1.2"/><circle class="o" cx="7.2" cy="19.6" r="1.8"/><circle class="o" cx="11.8" cy="19.6" r="1.8"/><circle class="o" cx="16.4" cy="19.6" r="1.8"/>`),
  storms: s('<path d="M9.6 14.2H7.2a3.3 3.3 0 01-.1-6.47 5.4 5.4 0 0110.5-1.1 3.8 3.8 0 01-.5 7.57h-.9"/><path class="o" d="M13.8 10.4L9 16.8h3.6l-1.4 4.8 6-7.2h-3.6l1.8-4z"/><path d="M13.8 10.4L9 16.8h3.6l-1.4 4.8 6-7.2h-3.6l1.8-4z"/>'),
  heat: s('<circle class="o" cx="12" cy="12" r="4.3"/><circle cx="12" cy="12" r="4.3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>'),
  flood: s(`<path class="o" d="${BAND}"/><path d="M6.6 10.2L12 5.2l5.4 5M8.2 9v3.4M15.8 9v3.4"/><path d="${BAND}"/><path d="M5.8 21.2h3M12 21.2h6.2"/>`),
  // Slab and building on one quote (slab page, about, financing)
  invoice: s('<rect class="o" x="9" y="16" width="7" height="2.7" rx=".6"/><path d="M6 2.8h8.6L19 7.2v14H6z"/><path d="M14.6 2.8v4.4H19M9 10.4h7M9 13.2h7"/>'),
  layout: s('<path class="o" d="M3 4.6h8.6v8H3z"/><rect x="3" y="4.6" width="18" height="14.8" rx=".8"/><path d="M11.6 4.6v8H3M11.6 16.4v3M16.4 12.6H21"/>'),
  answer: s('<path class="o" d="M4 4.4h16V16h-8.6L7 19.8V16H4z"/><path d="M4 4.4h16V16h-8.6L7 19.8V16H4z"/><path d="M8.5 10.2l2.4 2.4 4.6-4.8"/>'),
  // A person in a hard hat: one of our crew, not the stock "user" glyph.
  person: s('<path class="o" d="M7.2 8.6a4.8 4.8 0 019.6 0z"/><path d="M7.2 8.6a4.8 4.8 0 019.6 0M5.6 8.6h12.8M8.4 8.6v1.2a3.6 3.6 0 007.2 0V8.6M4.4 20.8a7.6 7.6 0 0115.2 0"/>'),
  paid: s('<circle class="o" cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="8.2"/><path d="M8.3 12.3l2.6 2.6 4.9-5.3"/>'),
  stamp: s('<path d="M19.6 11.6V3H4.4v18h7.4"/><path d="M7.8 10.4L12 7.4l4.2 3M9 9.8v3.8h6V9.8M7.6 17.2h2.6"/><circle class="o" cx="17" cy="17.4" r="3.7"/><circle cx="17" cy="17.4" r="3.7"/><path d="M15.5 17.5l1.1 1.1 2-2.2" style="stroke-width:1.4"/>'),
};
// Optical centring (Dec 20): these glyphs sat 1 px or more off the middle of the tile. Measured with tools in the scratchpad; one vertical nudge each, nothing redrawn.
const NUDGE = { moisture: 0.95, seismic: -1.1, flood: -1.2 };
for (const [k, dy] of Object.entries(NUDGE)) LI[k] = LI[k].replace(/^(<svg [^>]*>)([\s\S]*)<\/svg>$/, `$1<g transform="translate(0 ${dy})">$2</g></svg>`);

