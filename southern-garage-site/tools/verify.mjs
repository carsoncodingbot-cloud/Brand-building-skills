// Build check: reads every built page in dist/ and stops (exit code 1) if something that must never ship is there.
//
//   node build.mjs && node tools/verify.mjs
//
// What it checks, on every page:
//   - the Google review count is the one in the site data, everywhere (owner, Dec 19 2026: "345+ ... very very consistent")
//   - wording that is not allowed on the site, and anything that looks like a lead webhook address
//   - the site's own phone number is on the page
//   - structured data parses; every picture has a description; every internal link goes to a page or file that exists
// and on every page Google may index:
//   - exactly one title, one description, one main heading and one canonical address, and the canonical is the page's address
//   - no two pages share a title or a description
//   - the sitemap lists exactly those pages
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RATING } from '../src/proof.mjs';
import { SITE } from '../src/data.mjs';

const DIST = process.env.VERIFY_DIR || join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const pathOf = (f) => { const r = relative(DIST, f).split(sep).join('/'); return r === 'index.html' ? '/' : '/' + r.replace(/\/index\.html$/, '').replace(/\.html$/, ''); };
const files = walk(DIST).filter((f) => f.endsWith('.html'));
const BANNED = [[/\b20[- ]year\b/i, '20-year (the warranty is 15-year)'], [/gadsden\s+hwy/i, 'the old Birmingham address'], [/barndominium/i, 'barndominium'], [/NEEDS PRICE|\bTBD\b|\bTODO\b/, 'a placeholder'],
  [/guaranteed best price/i, 'a best-price guarantee'], [new RegExp(['lead' + 'connectorhq\\.com', 'hooks\\.zap' + 'ier\\.com', 'msgsndr\\.com/hooks'].join('|'), 'i'), 'a webhook address'], [/lorem ipsum/i, 'filler text']];
const count = String(RATING.count), tel = SITE.phoneHref;
const errs = [], add = (p, m) => errs.push(`${p}  ${m}`);
const titles = new Map(), descs = new Map(), indexable = new Set();
const exists = (p) => { const c = p.replace(/[?#].*$/, ''); if (c === '/' || c === '') return true; const t = join(DIST, c); return (existsSync(t) && (statSync(t).isFile() || existsSync(join(t, 'index.html')))) || existsSync(t.replace(/\/$/, '') + '.html'); };

for (const f of files) { const h = readFileSync(f, 'utf8'), p = pathOf(f), text = h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ');
  for (const m of h.matchAll(/(\d{3,4}\+?)\s+(?:Google\s+)?reviews\b/gi)) if (m[1] !== count) add(p, `review count "${m[0]}" is not ${count}`);
  for (const m of h.matchAll(/"reviewCount":\s*"?(\d+)/g)) add(p, `structured data carries a review count (${m[1]}); the site does not mark up its own rating`);
  for (const [re, what] of BANNED) if (re.test(text) || (what === 'a webhook address' && re.test(h))) add(p, `contains ${what}`);
  if (p !== '/404' && !h.includes(`href="${tel}"`)) add(p, 'the phone number link is missing');
  for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { try { JSON.parse(m[1]); } catch (e) { add(p, 'structured data does not parse'); } }
  for (const m of h.matchAll(/<img\b[^>]*>/g)) if (!/\salt="/.test(m[0])) add(p, `picture with no description: ${m[0].slice(0, 80)}`);
  for (const m of h.matchAll(/\s(?:href|src)="(\/[^"]*)"/g)) if (!exists(m[1])) add(p, `link to nothing: ${m[1]}`);
  const noindex = /<meta name="robots" content="[^"]*noindex/.test(h);
  if (noindex || p === '/404') continue;
  indexable.add(p);
  const head = h.slice(0, h.indexOf('</head>')), n = (re, where = h) => (where.match(re) || []).length;
  const title = (head.match(/<title>([^<]*)<\/title>/) || [])[1] || '', desc = (h.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
  if (n(/<title>/g, head) !== 1 || !title) add(p, 'needs exactly one title');
  if (n(/<meta name="description"/g) !== 1 || !desc) add(p, 'needs exactly one description');
  if (n(/<h1[\s>]/g) !== 1) add(p, `has ${n(/<h1[\s>]/g)} main headings, needs one`);
  const canon = [...h.matchAll(/<link rel="canonical" href="([^"]*)"/g)].map((m) => m[1]);
  if (canon.length !== 1 || canon[0] !== `${SITE.domain}${p === '/' ? '/' : p}`) add(p, `canonical is ${JSON.stringify(canon)}`);
  titles.set(title, [...(titles.get(title) || []), p]); descs.set(desc, [...(descs.get(desc) || []), p]); }
for (const [t, ps] of titles) if (ps.length > 1) add(ps.join(' , '), `share the title "${t}"`);
for (const [d, ps] of descs) if (ps.length > 1) add(ps.join(' , '), `share the description "${d.slice(0, 60)}…"`);
const sm = existsSync(join(DIST, 'sitemap.xml')) ? [...readFileSync(join(DIST, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1].replace(SITE.domain, '') || '/') : [];
for (const p of sm) if (!indexable.has(p)) add(p, 'is in the sitemap but is hidden from Google or missing');
for (const p of indexable) if (!sm.includes(p)) add(p, 'can be indexed but is not in the sitemap');
for (const need of ['robots.txt', 'sitemap.xml']) if (!existsSync(join(DIST, need))) add('/' + need, 'is missing');

if (errs.length) { console.error(`verify: ${errs.length} problem(s)\n` + errs.slice(0, 60).join('\n') + (errs.length > 60 ? `\n… and ${errs.length - 60} more` : '')); process.exit(1); }
console.log(`verify: ${files.length} pages checked, ${indexable.size} indexable, review count ${count} everywhere, 0 problems`);
