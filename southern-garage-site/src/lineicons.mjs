// Line icons, second set. Same hand as the six bundle icons in pages.mjs (owner's pick "C, new line icons", Dec 19 2026):
// a 24 px grid, a 1.8 ink outline, and one orange part each (class "o"). Drawn for this site; nothing here is a stock set.
// They sit in the white tile `.ict` (site.css).
export const LI_S = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
const s = (inner) => `<svg ${LI_S}>${inner}</svg>`;
const CLOUD = 'M7.2 14.2h9.9a3.8 3.8 0 00.5-7.57 5.4 5.4 0 00-10.5 1.1A3.3 3.3 0 007.2 14.2z';
const WAVE = 'M2.5 14.6c1.6 0 1.6-1.4 3.17-1.4s1.6 1.4 3.17 1.4 1.6-1.4 3.16-1.4 1.6 1.4 3.17 1.4 1.6-1.4 3.17-1.4 1.6 1.4 3.16 1.4';
export const LI = {
  // Weather and ground (state and town pages)
  wind: s('<path class="o" d="M6.4 5.2l12.4 2.3v4.4L6.4 14.2z"/><path d="M6.4 5.2l12.4 2.3v4.4L6.4 14.2z"/><path d="M6.4 3v18M3.8 21h5.2M10.6 6v7.4M14.8 6.8v5.9"/>'),
  snow: s('<path d="M12 2.8v18.4M4 7.4l16 9.2M4 16.6l16-9.2M9.7 4.5L12 6.8l2.3-2.3M9.7 19.5l2.3-2.3 2.3 2.3"/><circle class="o" cx="12" cy="12" r="2.9"/><circle cx="12" cy="12" r="2.9"/>'),
  ice: s('<path class="o" d="M4.6 5.6l1.7 8.6L8 5.6zM10.1 5.6L12 18.8l1.9-13.2zM16 5.6l1.7 6.8 1.7-6.8z"/><path d="M4.6 5.6l1.7 8.6L8 5.6M10.1 5.6L12 18.8l1.9-13.2M16 5.6l1.7 6.8 1.7-6.8M2.8 5.6h18.4"/>'),
  ground: s('<path class="o" d="M2.8 12.6h18.4v4H2.8z"/><path d="M2.8 8.6v11.8h18.4V8.6M2.8 8.6h18.4M2.8 12.6h18.4M2.8 16.6h18.4M6.2 8.6V6.2M8.4 8.6V5.2M10.6 8.6V6.6M16.6 10.5v.1M7.4 18.6v.1M13.6 18.5v.1"/>'),
  moisture: s('<path class="o" d="M12 3.2c3.4 4.2 5.6 7 5.6 10.1a5.6 5.6 0 01-11.2 0c0-3.1 2.2-5.9 5.6-10.1z"/><path d="M12 3.2c3.4 4.2 5.6 7 5.6 10.1a5.6 5.6 0 01-11.2 0c0-3.1 2.2-5.9 5.6-10.1z"/><path d="M9.2 13.6a2.9 2.9 0 002.5 2.7"/>'),
  terrain: s('<path class="o" d="M10.4 19.4l5.2-7.6 5.9 7.6z"/><path d="M2.6 19.4L9 8.4l3.9 6.2M10.4 19.4l5.2-7.6 5.9 7.6M2 19.4h20"/>'),
  seismic: s('<rect x="2.8" y="5.4" width="18.4" height="13.2" rx="2"/><path d="M5.4 12.6h2.3l1.5-4.2 2.5 8 2.1-6.2 1.3 2.4h1.6"/><circle class="o" cx="18" cy="12.6" r="1.7"/>'),
  hail: s(`<path d="${CLOUD}"/><circle class="o" cx="8.4" cy="18.4" r="1.9"/><circle class="o" cx="12.4" cy="20.4" r="1.9"/><circle class="o" cx="16.2" cy="18.2" r="1.9"/>`),
  storms: s(`<path d="${CLOUD}"/><path class="o" d="M12.9 11.4l-3.6 5.4h3l-1.3 4.4 4.9-6.2h-3.1l1.5-3.6z"/><path d="M12.9 11.4l-3.6 5.4h3l-1.3 4.4 4.9-6.2h-3.1l1.5-3.6z" style="stroke-width:1.5"/>`),
  heat: s('<circle class="o" cx="12" cy="12" r="4.3"/><circle cx="12" cy="12" r="4.3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>'),
  flood: s(`<path class="o" d="${WAVE}v5.9h-19z"/><path d="M6.6 10.4L12 5.4l5.4 5M8.2 9.2v3.6M15.8 9.2v3.6"/><path d="${WAVE}"/><path d="M2.5 18.6c1.6 0 1.6-1.4 3.17-1.4s1.6 1.4 3.17 1.4 1.6-1.4 3.16-1.4 1.6 1.4 3.17 1.4 1.6-1.4 3.17-1.4 1.6 1.4 3.16 1.4"/>`),
  // One crew, one invoice (slab page, about, financing)
  invoice: s('<rect class="o" x="9" y="16" width="7" height="2.7" rx=".6"/><path d="M6 2.8h8.6L19 7.2v14H6z"/><path d="M14.6 2.8v4.4H19M9 10.4h7M9 13.2h7"/>'),
  layout: s('<path class="o" d="M3 4.6h8.6v8H3z"/><rect x="3" y="4.6" width="18" height="14.8" rx=".8"/><path d="M11.6 4.6v8H7.4M11.6 16.2v3.2M16.4 19.4v-4"/>'),
  answer: s('<path class="o" d="M4 4.4h16V16h-8.6L7 19.8V16H4z"/><path d="M4 4.4h16V16h-8.6L7 19.8V16H4z"/><path d="M8.5 10.2l2.4 2.4 4.6-4.8"/>'),
  person: s('<circle class="o" cx="12" cy="8" r="3.9"/><circle cx="12" cy="8" r="3.9"/><path d="M4.2 20.8a7.8 7.8 0 0115.6 0"/>'),
  stamp: s('<path d="M4.4 3h15.2v18H4.4z"/><path d="M7.4 10.6L12 7.6l4.6 3M8.6 10v4.4h6.8V10M7.4 17.8h3.2"/><circle cx="17" cy="17.8" r="3.2" style="fill:#fff;stroke:#fff;stroke-width:3"/><circle class="o" cx="17" cy="17.8" r="3.2"/><circle cx="17" cy="17.8" r="3.2"/>'),
};
