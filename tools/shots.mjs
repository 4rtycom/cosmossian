// Takes the same set of pictures of the explorer every time, so two versions can be compared side by side.
//   node tools/shots.mjs after          -> shots/after/*.png     (builds the page first)
//   node tools/shots.mjs before "&hdr=0"   (second argument: extra address parameters)
// Needs Playwright, which is not a dependency of the project:  npm i --no-save playwright && npx playwright install chromium
// Without a graphics card (a server, a container) add SOFTWARE=1; pictures are then smaller and take several minutes.
// ONLY=07,09 takes just the pictures whose names start with those numbers.
// Planet positions follow today's date, so compare runs made on the same day.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(root, 'public');
const label = process.argv[2] || 'shots';
const extra = process.argv[3] || '';
const soft = !!process.env.SOFTWARE;
const W = soft ? 5 : 1; // waits are longer when frames are slow

let chromium;
try { ({ chromium } = await import('playwright')); }
catch { console.error('Playwright is not installed. Run:  npm i --no-save playwright && npx playwright install chromium'); process.exit(1); }

execFileSync(process.execPath, [join(root, 'tools', 'build.mjs')], { stdio: 'inherit' });

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
// the files in public/, plus the one answer of the Worker that the title screen waits for; the other /api/ routes answer 404 and the page uses its built-in data
const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path === '/api/human') { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end('{"human":true}'); return; }
  if (path.startsWith('/api/')) { res.writeHead(404); res.end(); return; } // deep terrain tiles (R2) are not here either: the page uses the levels in public/tiles/
  const file = normalize(join(pub, path === '/' ? 'index.html' : path));
  if (!file.startsWith(pub + sep)) { res.writeHead(403); res.end(); return; }
  try { const body = await readFile(file); res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const out = join(root, 'shots', label);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ args: soft ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: soft ? { width: 1000, height: 640 } : { width: 1280, height: 800 } });
const problems = new Set();
page.on('pageerror', e => problems.add('page error: ' + String(e).slice(0, 300)));
page.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) problems.add('console error: ' + m.text().slice(0, 300)); });

await page.goto(`http://127.0.0.1:${port}/?debug&glcheck${extra}#explore`);
await page.waitForFunction(() => window.__dbg && window.__intro === false && window.__dbg.SKY.ready, null, { timeout: 300000 });
await page.click('#bQuality'); await page.click('#bQuality'); // stay in Ultra: switches off the automatic drop to Smooth
await page.waitForFunction(() => window.__dbg.MWSKY.state >= 2, null, { timeout: 120000 });
await page.addStyleTag({ content: '#labels,.lbl,#toast{display:none!important}' });

const wait = s => new Promise(r => setTimeout(r, s * 1000 * W));
const only = (process.env.ONLY || '').split(',').filter(Boolean); // ONLY=07,09 takes just those pictures
const shot = async (name, seconds) => { if (only.length && !only.some(o => name.startsWith(o))) { await wait(seconds * 0.4); return; } // a skipped view still gets time to arrive
  await wait(seconds); await page.screenshot({ path: join(out, name + '.png'), timeout: 180000 }); console.log('  ' + name); };
const run = (fn, arg) => page.evaluate(fn, arg);
// turn the view to a place on the sky (right ascension and declination in degrees), with the Sun out of the way
const aim = (ra, dec) => run(([ra, dec]) => { const D = window.__dbg, d = D.catDir(ra, dec).applyQuaternion(D.realSky.quaternion), C = D.C, l = Math.hypot(d.z, d.x) || 1;
  C.focus = null; C.fixed.set(-d.z / l * 900, 400, d.x / l * 900); C.gFixed.copy(C.fixed); C.th = C.gTh = Math.atan2(-d.x, -d.z); C.ph = C.gPh = Math.acos(-d.y); }, [ra, dec]);
const sky = m => run(m => window.__dbg.setSkyMode(m, true), m);

console.log(`pictures in shots/${label}/ (HDR ${await run(() => window.__dbg.HDR.on) ? 'on' : 'off'})`);
await shot('01-solar-system', 2);
await sky('eye'); await aim(10.685, 41.268); await shot('02-andromeda-eye', 3);
await sky('long'); await shot('03-andromeda-long', 3);
await run(() => window.__dbg.select({ type: 'dso', key: window.__dbg.SKY.dso.findIndex(o => o[5] === 'M 31') }));
await run(() => window.__dbg.setSkyZoom(2, true)); await shot('04-andromeda-long-10x', 4);
await run(() => window.__dbg.setSkyZoom(0, true));
await sky('camera'); await aim(266.4, -29); await shot('05-galactic-centre-camera', 4);
await sky('eye'); await aim(101.3, -16.7); await shot('06-sirius-eye', 3);
await run(() => window.__dbg.goFocus('body:earth')); await shot('07-earth', 6);
await run(() => window.__dbg.goFocus('body:saturn')); await shot('08-saturn', 6);
await run(() => window.__dbg.goFocus('body:sun')); await shot('09-sun', 6);
await run(() => window.__dbg.goFocus('neb:mwo:orion')); await shot('10-orion-nebula', 8);
await run(() => window.__dbg.enterBH('sgra')); await shot('11-sagittarius-a', 8);
await run(() => window.__dbg.goTier('galaxy')); await shot('12-milky-way', 8);
await run(() => window.__dbg.goTier('universe')); await shot('13-universe', 10);
await run(() => window.__dbg.goTier('neighborhood')); await shot('14-nearby-stars', 8);
await run(() => window.__dbg.goTier('solar')); await wait(only.length ? 1 : 3);
await run(() => window.__dbg.flyToISS()); await shot('15-space-station', 14);
await run(() => window.__dbg.goFocus('body:earth')); await wait(only.length ? 3 : 6);
await run(() => { const D = window.__dbg; D.C.gTh -= 0.6; D.C.gAlt = D.bodies.earth.R * 0.06; }); await shot('17-earth-low-orbit', 6);
await run(() => { const D = window.__dbg; D.C.gAlt = D.bodies.earth.R * 0.0016; }); await shot('18-earth-sky-10km', 6);
await run(() => window.__dbg.goFocus('body:moon')); await wait(only.length ? 3 : 6);
await run(() => { const D = window.__dbg; D.C.gTh += 0.45; D.C.gAlt = D.bodies.moon.R * 0.6; }); await shot('19-moon-terrain', 8);
await run(() => window.__dbg.goTier('solar')); await wait(only.length ? 1 : 3);
await page.click('#bCockpit'); await shot('16-cockpit', 10);

await browser.close(); server.close();
if (problems.size) { console.log('\nProblems reported by the page:'); for (const p of problems) console.log('  ' + p); process.exitCode = 1; }
else console.log('\nNo errors reported by the page.');
