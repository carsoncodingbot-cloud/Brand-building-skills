// A page's content fingerprint, for its "last changed" date in the sitemaps (src/lastmod.json).
// It covers what a visitor and a search engine read: the title, the description, and inside <main> the words, the picture
// addresses and alt text, and the link targets. It leaves out markup (class names, wrappers), inline scripts and styles, the
// shared header and footer, and the ?v= fingerprints of shared files, so a restyle or a script change does not mark every page
// as changed, while a new price, sentence, picture or link does.
import { createHash } from 'node:crypto';
export const contentPrint = (html) => {
  const title = (html.match(/<title>[\s\S]*?<\/title>/) || [''])[0], desc = (html.match(/<meta name="description" content="[^"]*"/) || [''])[0];
  const main = ((html.match(/<main[\s\S]*<\/main>/) || [''])[0]).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<[^>]*>/g, (t) => ' ' + (t.match(/\b(?:src|href|alt)="[^"]*"/g) || []).join(' ') + ' ').replace(/\?v=[0-9a-f]{10}/g, '').replace(/\s+/g, ' ').trim();
  return createHash('sha256').update([title, desc, main].join('\n')).digest('hex').slice(0, 16);
};
