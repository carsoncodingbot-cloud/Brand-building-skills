// Build-time trimming for the shipped CSS and JS. No dependencies, and deliberately cautious: it only removes what cannot
// change meaning. The CSS guard (tools/css-guard.mjs) always runs on the untouched source before this.

// CSS: drop comments, collapse whitespace, and drop the spaces around { } ; , and the last ; in a block.
// Quoted strings and url(...) are copied exactly as written.
export function minifyCSS(css) {
  let out = '', i = 0;
  const n = css.length;
  while (i < n) {
    const c = css[i];
    if (c === '/' && css[i + 1] === '*') { const z = css.indexOf('*/', i + 2); if (z < 0) throw new Error('minifyCSS: unclosed comment'); i = z + 2; out += ' '; continue; }
    if (c === '"' || c === "'") { let j = i + 1; while (j < n && css[j] !== c) { if (css[j] === '\\') j++; j++; } out += css.slice(i, j + 1); i = j + 1; continue; }
    if ((c === 'u' || c === 'U') && /^url\(/i.test(css.slice(i, i + 4))) { const z = css.indexOf(')', i); out += css.slice(i, z + 1); i = z + 1; continue; }
    if (/\s/.test(c)) { while (i < n && /\s/.test(css[i])) i++; out += ' '; continue; }
    out += c; i++;
  }
  // second pass outside strings: tidy spaces next to punctuation that never needs them
  let res = '', q = '';
  for (let k = 0; k < out.length; k++) {
    const c = out[k];
    if (q) { res += c; if (c === '\\') { res += out[++k]; } else if (c === q) q = ''; continue; }
    if (c === '"' || c === "'") { q = c; res += c; continue; }
    if (c === ' ') { const prev = res[res.length - 1], next = out[k + 1]; if (prev === undefined || '{};,'.includes(prev) || '{};,'.includes(next) || next === undefined) continue; }
    if (c === '}' && res[res.length - 1] === ';') res = res.slice(0, -1);
    res += c;
  }
  return res;
}

// JS: works line by line, so it only runs on a file with no template literals and no line continuations (no string can span
// lines there). It drops whole-line // comments, /* */ comments that start a line, blank lines and leading indentation.
// Comments after code on the same line stay. Line breaks stay, so automatic semicolons fall exactly where they did.
export function minifyJS(js) {
  if (js.includes('`') || /\\\r?\n/.test(js)) return js;
  const out = [];
  let inBlock = false;
  for (const raw of js.split('\n')) {
    let line = raw.trim();
    if (inBlock) { const z = line.indexOf('*/'); if (z < 0) continue; inBlock = false; line = line.slice(z + 2).trim(); }
    while (line.startsWith('/*')) { const z = line.indexOf('*/', 2); if (z < 0) { inBlock = true; line = ''; break; } line = line.slice(z + 2).trim(); }
    if (!line || line.startsWith('//')) continue;
    out.push(line);
  }
  return out.join('\n') + '\n';
}
