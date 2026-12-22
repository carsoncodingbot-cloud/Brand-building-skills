// IndexNow: tells Bing (and the other engines that take part) which pages changed, so they are fetched again soon.
//
//   node tools/indexnow.mjs                    a DRY RUN: prints the addresses it would send. Sends nothing.
//   node tools/indexnow.mjs --since <git ref>  compare against another commit (default: the commit before this one, HEAD~1)
//   node tools/indexnow.mjs --all              every indexable page (for the very first submission after the site moves)
//   node tools/indexnow.mjs --send             really send. Needs INDEXNOW_KEY, and the key file must already be live.
//
// What "changed" means: a page whose entry in src/lastmod.json (its content fingerprint) differs between the two commits,
// or that is new. Removed pages are sent too, so the engines drop them sooner. The list is the same ledger the sitemaps'
// <lastmod> dates come from, so the two always agree.
//
// The key: IndexNow asks for a key that is also served as https://southerngarage.com/<key>.txt. It is read from the
// INDEXNOW_KEY variable (tools/cf.mjs writes the key file into the output folder when the same variable is set at build).
// Run this only AFTER the deploy is live: the engines fetch the key file to check the request is really from this site.
// Nothing in the build runs this script. It is run by hand or by a deploy step, and only with --send does it post.
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), has = (f) => args.includes(f), val = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : null; };
const HOST = 'southerngarage.com', ORIGIN = `https://${HOST}`, ENDPOINT = 'https://api.indexnow.org/indexnow';
const addr = (p) => ORIGIN + (p.length > 1 && p.endsWith('/') ? p.slice(0, -1) : p);

const file = join(root, 'src/lastmod.json');
if (!existsSync(file)) { console.error('indexnow: src/lastmod.json is missing. Run node build.mjs first.'); process.exit(1); }
const now = JSON.parse(readFileSync(file, 'utf8'));
let before = {}, since = val('--since') || 'HEAD~1';
if (!has('--all')) {
  try { before = JSON.parse(execFileSync('git', ['show', `${since}:./src/lastmod.json`], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })); }
  catch (e) { console.error(`indexnow: could not read the page list at ${since} (no such commit, or the list did not exist yet). Use --all for a first submission, or --since <ref>.`); process.exit(1); }
}
const changed = Object.keys(now).filter((p) => has('--all') || !before[p] || before[p].hash !== now[p].hash);
const removed = has('--all') ? [] : Object.keys(before).filter((p) => !now[p]);
const urls = [...changed, ...removed].sort().map(addr);

console.log(`indexnow: ${changed.length} changed or new, ${removed.length} removed${has('--all') ? ' (all pages)' : ` since ${since}`}`);
for (const u of urls.slice(0, 40)) console.log('  ' + u);
if (urls.length > 40) console.log(`  … and ${urls.length - 40} more`);
if (!urls.length) { console.log('indexnow: nothing to send.'); process.exit(0); }
if (!has('--send')) { console.log('indexnow: dry run, nothing was sent. Add --send to send (after the deploy is live).'); process.exit(0); }

const key = process.env.INDEXNOW_KEY || '';
if (!/^[0-9A-Za-z-]{8,128}$/.test(key)) { console.error('indexnow: INDEXNOW_KEY is not set (8 to 128 letters, digits or dashes).'); process.exit(1); }
// the engines check the key file first; if it is not live yet, do not send
const kf = await fetch(`${ORIGIN}/${key}.txt`).then(async (r) => (r.ok ? (await r.text()).trim() : '')).catch(() => '');
if (kf !== key) { console.error(`indexnow: ${ORIGIN}/<key>.txt is not live with this key yet. Deploy first (with INDEXNOW_KEY set at build), then run this again.`); process.exit(1); }
for (let i = 0; i < urls.length; i += 10000) {   // the protocol takes up to 10,000 addresses a request
  const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host: HOST, key, keyLocation: `${ORIGIN}/${key}.txt`, urlList: urls.slice(i, i + 10000) }) });
  console.log(`indexnow: sent ${Math.min(10000, urls.length - i)} address(es), answer ${r.status}`);
  if (!(r.status === 200 || r.status === 202)) process.exit(1);
}
