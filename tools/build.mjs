// Builds public/index.html from the parts in app/.
// app/index.html is the page; every {{include path}} in it is replaced by that file (path relative to app/),
// without the file's final line break. Nothing else is changed, so what you write is what is served.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const app = join(root, 'app');
const read = rel => {
  const p = normalize(join(app, rel));
  if (!p.startsWith(app + sep)) throw new Error('include outside app/: ' + rel);
  return readFileSync(p, 'utf8').replace(/\n$/, '');
};
let n = 0;
const html = readFileSync(join(app, 'index.html'), 'utf8').replace(/\{\{include ([^}\s]+)\}\}/g, (_, rel) => { n++; return read(rel); });
writeFileSync(join(root, 'public', 'index.html'), html);
console.log(`built public/index.html from ${n} parts (${(html.length / 1024).toFixed(0)} KB)`);

// the guide pages, sitemap and llms.txt (tools/build-pages.mjs)
await import('./build-pages.mjs');
