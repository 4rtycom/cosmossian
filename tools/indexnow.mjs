// Tells Bing, Yandex, Seznam and Naver (IndexNow) that the pages changed, so they read them again soon. Bing also feeds
// ChatGPT search and Copilot. Run it after a deploy:  node tools/indexnow.mjs   (it reads the built public/sitemap.xml)
// The key is public by design: IndexNow checks that https://cosmossian.com/<key>.txt holds it.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const KEY = '00483b5e340b650581c70989efaf97ef';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const urlList = [...readFileSync(join(root, 'public', 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
const res = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: 'cosmossian.com', key: KEY, keyLocation: 'https://cosmossian.com/' + KEY + '.txt', urlList }) });
console.log('IndexNow:', res.status, res.statusText, '(' + urlList.length + ' addresses; 200 or 202 means accepted)');
