// Rendered-layout audit: opens EVERY built page at a phone width and a laptop width and looks for broken layout.
// Why it exists: on Dec 12 2026 a second component reused the CSS block name "lay". The commercial page's layout cards
// collapsed into pill shapes with their text crushed to one word per line, and nothing caught it for nine days,
// because tools/verify.mjs reads the HTML and never renders a page. This audit renders them.
//
//   node tools/layout-audit.cjs            -> all pages in dist/, at 360, 390 and 1366 px wide (WIDTHS=... to change)
//   node tools/layout-audit.cjs /a/ /b/    -> only those paths
//   OUT=/some/dir node tools/...           -> where report.json goes (default: the system temp folder)
//
// Checks, each on what the browser actually painted:
//   squeezed  text crushed into a sliver: 4+ lines averaging under 7 characters a line
//   collapsed a picture that is in the layout but painted under 8 px wide or tall
//   overlap   two different pieces of text painted on top of each other
//   cutoff    text that runs past the edge of the screen with no way to scroll to it
//   spill     a button, tag or pill whose words run outside its own box
//   hscroll   the whole page scrolls sideways
// Exit code 1 when anything is found. It needs Playwright with Chromium (not a dependency of the site itself).
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const DIST = process.env.DIST || path.join(__dirname, '..', 'dist');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(DIST, p); if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
const walk = (d, acc = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f, acc); else if (e.name === 'index.html') acc.push('/' + path.relative(DIST, d).split(path.sep).join('/') + '/'); } return acc; };

// Runs inside the page, once per screenful.
const probe = () => {
  const vw = innerWidth, vh = innerHeight, out = [];
  const sig = (e) => { const one = (x) => x.tagName.toLowerCase() + (x.className && typeof x.className === 'string' ? '.' + x.className.trim().split(/\s+/).filter((c) => !/^(rv|is-in|in|is-visible|is-on)$/.test(c)).join('.') : ''); const a = []; for (let x = e, i = 0; x && x !== document.body && i < 3; x = x.parentElement, i++) a.unshift(one(x)); return a.join(' > '); };
  const shown = (e) => { for (let x = e; x && x !== document.documentElement; x = x.parentElement) { const s = getComputedStyle(x); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.05) return false; if ((s.clip && s.clip !== 'auto') || (s.clipPath && s.clipPath !== 'none' && s.position === 'absolute') || (s.position === 'absolute' && s.overflow === 'hidden' && x.offsetWidth <= 2)) return false; if (x.tagName === 'DETAILS' && !x.open && !(e.closest('summary') && e.closest('summary').parentElement === x)) return false; if (x.getAttribute('aria-hidden') === 'true' && x !== e) return false; } return true; };
  const scrollsX = (e) => { for (let x = e.parentElement; x && x !== document.documentElement; x = x.parentElement) { const s = getComputedStyle(x); if (/(auto|scroll)/.test(s.overflowX) && x.scrollWidth > x.clientWidth + 2) return true; if (s.position === 'fixed' || s.position === 'sticky') return true; if (/tick|marq|rail|scroller|carousel|track/i.test(typeof x.className === 'string' ? x.className : '')) return true; } return false; };
  const texts = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) { const t = n.nodeValue.replace(/\s+/g, ' ').trim(); if (t.length < 2) continue; const e = n.parentElement; if (!e || /^(SCRIPT|STYLE|NOSCRIPT|OPTION|TEMPLATE)$/.test(e.tagName)) continue;
    const rg = document.createRange(); rg.selectNodeContents(n); const rs = [...rg.getClientRects()].filter((r) => r.width > 1 && r.height > 1); if (!rs.length) continue;
    const b = rg.getBoundingClientRect(); if (b.bottom < 0 || b.top > vh) continue; if (!shown(e)) continue; texts.push({ e, t, rs, b }); }
  for (const x of texts) { const lines = new Set(x.rs.map((r) => Math.round(r.top))).size;
    if (x.t.length >= 14 && lines >= 4 && x.t.length / lines < 7) out.push(['squeezed', sig(x.e), x.t.slice(0, 60)]);
    if ((x.b.right > vw + 3 || x.b.left < -3) && x.b.top >= 0 && x.b.top < vh && !scrollsX(x.e)) out.push(['cutoff', sig(x.e), x.t.slice(0, 60)]); }
  const hit = (px, py, e) => { const h = document.elementFromPoint(px, py); return !!h && (h === e || e.contains(h) || h.contains(e)); };
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) { const A = texts[i], B = texts[j]; if (A.e === B.e || A.e.contains(B.e) || B.e.contains(A.e)) continue;
    if (A.b.right <= B.b.left || B.b.right <= A.b.left || A.b.bottom <= B.b.top || B.b.bottom <= A.b.top) continue;
    let found = false; for (const ra of A.rs) { for (const rb of B.rs) { const ix = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left), iy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top); if (ix < 4 || iy < 4) continue;
      const small = Math.min(ra.width * ra.height, rb.width * rb.height); if (ix * iy < 0.3 * small) continue;
      const cx = Math.max(ra.left, rb.left) + ix / 2, cy = Math.max(ra.top, rb.top) + iy / 2; if (cx < 0 || cx > vw || cy < 0 || cy > vh) continue;
      const pa = hit(ra.left + ra.width / 2, ra.top + ra.height / 2, A.e) || hit(cx, cy, A.e), pb = hit(rb.left + rb.width / 2, rb.top + rb.height / 2, B.e) || hit(cx, cy, B.e); if (pa && pb) { found = true; break; } } if (found) break; }
    if (found) out.push(['overlap', sig(A.e) + '  <->  ' + sig(B.e), A.t.slice(0, 30) + ' / ' + B.t.slice(0, 30)]); }
  for (const im of document.images) { const r = im.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh || !im.getClientRects().length || !shown(im) || im.naturalWidth < 50) continue; if (r.width < 8 || r.height < 8) out.push(['collapsed', sig(im), (im.currentSrc || im.src).split('/').pop()]); }
  // spill: only the words that belong to the box itself count: not screen-reader-only text, and not a tooltip or badge the box positions outside itself on purpose.
  const boxy = (e) => e.matches('a.btn,button') || (typeof e.className === 'string' && e.className.split(/\s+/).some((c) => /(^|[-_])(tag|pill|chip|badge)($|[-_])/.test(c)));
  for (const e of document.querySelectorAll('a.btn,button,[class*="tag"],[class*="pill"],[class*="chip"],[class*="badge"]')) { if (!boxy(e)) continue; const r = e.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh || r.width < 2 || !shown(e)) continue;
    const s = getComputedStyle(e); if (s.display === 'inline' || s.display === 'contents') continue; const tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let bad = null;
    for (let n = tw.nextNode(); n && !bad; n = tw.nextNode()) { if (!n.nodeValue.trim()) continue; let own = true; for (let x = n.parentElement; x && x !== e; x = x.parentElement) { const ps = getComputedStyle(x).position; if (ps === 'absolute' || ps === 'fixed') { own = false; break; } } if (!own || !shown(n.parentElement)) continue;
      const rg = document.createRange(); rg.selectNodeContents(n); for (const b of rg.getClientRects()) if (b.width > 1 && (b.left < r.left - 3 || b.right > r.right + 3 || b.top < r.top - 3 || b.bottom > r.bottom + 3)) { bad = n.nodeValue.trim(); break; } }
    if (bad) out.push(['spill', sig(e), bad.slice(0, 60)]); }
  return out;
};

(async () => {
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); const base = 'http://127.0.0.1:' + server.address().port;
  const only = process.argv.slice(2), pages = (only.length ? only : walk(DIST).sort()), widths = (process.env.WIDTHS || '360,390,1366').split(',').map(Number), found = [], errors = [];
  const browser = await chromium.launch(); let next = 0;
  const worker = async () => { for (;;) { const i = next++; if (i >= pages.length * widths.length) return; const pg = pages[Math.floor(i / widths.length)], vw = widths[i % widths.length];
    const ctx = await browser.newContext({ viewport: { width: vw, height: vw < 600 ? 844 : 800 } }); const p = await ctx.newPage();
    await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
    try { await p.goto(base + pg, { waitUntil: 'load', timeout: 45000 });
      await p.evaluate(() => { document.querySelectorAll('img[loading=lazy]').forEach((im) => { im.loading = 'eager'; }); document.querySelectorAll('.rv').forEach((e) => e.classList.add('is-in', 'in', 'is-visible')); });
      await p.evaluate(() => Promise.all([...document.images].map((im) => (im.complete ? 0 : new Promise((ok) => { im.onload = im.onerror = ok; setTimeout(ok, 8000); }))))); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(250);
      const hs = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (hs > 2) found.push([pg, vw, 'hscroll', 'page', hs + ' px wider than the screen']);
      await p.evaluate(() => { document.querySelectorAll('body *').forEach((e) => { const s = getComputedStyle(e); if (s.position === 'fixed' || s.position === 'sticky') e.style.setProperty('visibility', 'hidden', 'important'); }); });
      const H = await p.evaluate(() => document.documentElement.scrollHeight), vh = p.viewportSize().height, seen = new Set();
      for (let y = 0; y < H; y += vh - 60) { await p.evaluate((yy) => scrollTo(0, yy), y); await p.waitForTimeout(40);
        for (const [k, s, t] of await p.evaluate(probe)) { const key = k + '|' + s + '|' + t; if (!seen.has(key)) { seen.add(key); found.push([pg, vw, k, s, t]); } } }
    } catch (e) { errors.push([pg, vw, String(e.message).split('\n')[0]]); }
    await ctx.close(); } };
  await Promise.all(Array.from({ length: +process.env.JOBS || 6 }, worker)); await browser.close(); server.close();
  const groups = {}; for (const [pg, vw, k, s, t] of found) { const g = (groups[k + ' @' + vw + ' | ' + s] ||= { n: 0, pages: new Set(), ex: t }); g.n++; g.pages.add(pg); }
  const rows = Object.entries(groups).map(([k, g]) => ({ what: k, hits: g.n, pages: g.pages.size, first: [...g.pages].slice(0, 3), example: g.ex })).sort((a, b) => b.pages - a.pages);
  const outDir = process.env.OUT || os.tmpdir(); fs.mkdirSync(outDir, { recursive: true }); fs.writeFileSync(path.join(outDir, 'layout-audit.json'), JSON.stringify({ pages: pages.length, widths, errors, rows, found }, null, 1));
  for (const r of rows) console.log(`${r.what}\n    ${r.pages} page(s), e.g. ${r.first.join(' ')}\n    "${r.example}"`);
  for (const e of errors) console.log('ERROR', e.join(' '));
  console.log(`layout audit: ${pages.length} pages x ${widths.length} widths, ${rows.length} kind(s) of problem on ${new Set(found.map((f) => f[0])).size} page(s), ${errors.length} load error(s)`);
  process.exit(rows.length || errors.length ? 1 : 0);
})();
