// Share-link build. `node tools/staging.mjs` (after `node build.mjs`) -> staging/
// Same pages as dist/, but every root path ("/assets/site.css") is rewritten relative to the page,
// so the folder works from any address, including a sub-folder on a preview host.
// Every page is marked noindex: this copy is for showing people, never for Google.
import { cpSync, rmSync, readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { dirname, join, posix, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist'), out = join(root, 'staging');
if (!existsSync(join(dist, 'index.html'))) throw new Error('run `node build.mjs` first');
rmSync(out, { recursive: true, force: true });
cpSync(dist, out, { recursive: true });
for (const f of ['_redirects', '_headers', 'robots.txt']) rmSync(join(out, f), { force: true });

const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const rel = (dir, target) => posix.relative(dir || '.', target) || '.';

// "/steel-garages/#sizes" from a page in "steel-buildings/alabama" -> "../../steel-garages/index.html#sizes"
const local = (dir, url) => {
  if (!url.startsWith('/') || url.startsWith('//')) return url;
  const [path, frag] = url.split('#');
  let t = path.replace(/^\/+/, '');
  if (t === '' || t.endsWith('/')) t += 'index.html';
  return rel(dir, t) + (frag !== undefined ? '#' + frag : '');
};

let pages = 0;
for (const file of walk(out)) {
  if (file.endsWith('.css')) {
    const dir = relative(out, dirname(file)).split(sep).join('/');
    writeFileSync(file, readFileSync(file, 'utf8').replace(/url\((\/[^)]+)\)/g, (_, u) => `url(${local(dir, u)})`));
    continue;
  }
  if (!file.endsWith('.html')) continue;
  const dir = relative(out, dirname(file)).split(sep).join('/');
  let html = readFileSync(file, 'utf8');
  html = html.replace(/\b(href|src|data-hero-video)="(\/[^"]*)"/g, (_, a, u) => `${a}="${local(dir, u)}"`);
  html = html.replace(/\bsrcset="([^"]*)"/g, (_, set) => 'srcset="' + set.split(/,\s+/).map((it) => {   // candidates are ", "-separated; a data: URI keeps its own comma
    const [u, ...d] = it.trim().split(/\s+/); return [local(dir, u), ...d].join(' ');
  }).join(', ') + '"');
  html = html.replace(/<meta name="robots"[^>]*>/g, '').replace(/<link rel="canonical"[^>]*>/g, '');
  html = html.replace('</title>', '</title><meta name="robots" content="noindex,nofollow">');
  writeFileSync(file, html); pages++;
}
console.log(`staging: ${pages} pages -> staging/ (open staging/index.html from any address)`);
