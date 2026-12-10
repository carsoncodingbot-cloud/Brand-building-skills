// Stops one component's styles from landing on another.
//
// Why this exists: a new block once named its logo plaque `.lock`. The stylesheet already had a `.lock`
// (the phone lock-screen mock-up), so the plaque silently inherited a 640px height and a grey gradient.
// Nothing failed; it only showed up in a screenshot. This check makes that a build error instead.
//
// Each guarded block declares the class prefixes it owns and the shared classes it is allowed to touch.
//   1. Every class used inside the block must be one it owns or one on its shared list.
//   2. No class the block owns may be styled anywhere outside the block.
// To add a component: wrap its CSS in a start/end marker, add an entry below, and give its classes a prefix
// nothing else uses (search site.css for the name first).
const BLOCKS = [
  {
    name: 'Bundles landing hero',
    start: '/* ---------- Bundles landing hero: the invoice card ---------- */',
    end: '/* ---------- Financing with Hearth: lockup, estimate card, checklist ---------- */',
    own: [/^inv(__|--|$)/, /^bh__/, /^phero--bh$/],
    shared: ['burger', 'phero', 'phero__grid', 'phero__copy', 'phero__txt', 'phero__cta', 'phero__aside', 'lead', 'gchip', 'gchip--in', 'stars', 'g', 'btn', 'hdr__tel', 'hdr__cta', 'logo', 'ph', 'crumbs', 'n', 'o', 'x', 'xmas-on', 'xmas-sled', 'wrap'],
  },
  {
    name: 'Financing with Hearth',
    start: '/* ---------- Financing with Hearth: lockup, estimate card, checklist ---------- */',
    end: '/*END_FIN*/',
    own: [/^fin(__|$)/, /^hlock(__|$)/],
    shared: ['checks', 'btn', 'eyebrow', 'gchip', 'is-bad', 'is-set'],
  },
];

const selectorsOf = (css) => {
  const out = []; const clean = css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  const re = /([^{}]+)\{/g; let m;
  while ((m = re.exec(clean))) { const sel = m[1].trim(); if (sel && !sel.startsWith('@')) out.push({ sel, at: m.index }); }
  return out;
};
const classesOf = (sel) => [...sel.replace(/url\([^)]*\)|"[^"]*"|'[^']*'/g, '').matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map((m) => m[1]);
const lineOf = (css, i) => css.slice(0, i).split('\n').length;

export function cssGuard(css, file = 'src/site.css') {
  const errors = [];
  for (const b of BLOCKS) {
    const a = css.indexOf(b.start), z = css.indexOf(b.end, a + 1);
    if (a < 0 || z < 0) { errors.push(`${b.name}: block markers not found`); continue; }
    const owns = (c) => b.own.some((re) => re.test(c));
    for (const { sel, at } of selectorsOf(css.slice(a, z))) for (const c of classesOf(sel)) {
      if (!owns(c) && !b.shared.includes(c)) errors.push(`${file}:${lineOf(css, a + at)} ${b.name}: ".${c}" is not one of this block's own classes or on its shared list. Rename it with the block's prefix, or add it to "shared" in tools/css-guard.mjs if the reuse is meant.`);
    }
    for (const part of [{ text: css.slice(0, a), off: 0 }, { text: css.slice(z), off: z }]) for (const { sel, at } of selectorsOf(part.text)) for (const c of classesOf(sel)) {
      if (owns(c)) errors.push(`${file}:${lineOf(css, part.off + at)} ".${c}" belongs to the ${b.name} block but is styled outside it: two components are sharing one class name.`);
    }
  }
  if (errors.length) throw new Error('CSS class collision check failed:\n  ' + [...new Set(errors)].join('\n  '));
  return true;
}
