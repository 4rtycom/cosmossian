// Checks the sky's geometry with numbers instead of by eye. Opens the built page in a headless browser and measures, in the scene as drawn:
//   Polaris against Earth's north pole, the planets' directions from Earth, the Moon's angle from the Sun, the tilt of Saturn's rings,
//   Jupiter's four large moons, where the Moon's shadow falls in the total solar eclipse of 2 August 2027, and a total lunar eclipse.
// Each is compared with the Astronomy Engine library's own answer or a published value.
//   node tools/check-sky.mjs          (needs Playwright, like tools/shots.mjs; add SOFTWARE=1 without a graphics card)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), pub = join(root, 'public'), soft = !!process.env.SOFTWARE;
let chromium;
try { ({ chromium } = await import('playwright')); } catch { console.error('Playwright is not installed. Run:  npm i --no-save playwright && npx playwright install chromium'); process.exit(1); }
execFileSync(process.execPath, [join(root, 'tools', 'build.mjs')], { stdio: 'inherit' });
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png' };
const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path === '/api/human') { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end('{"human":true}'); return; }
  if (path.startsWith('/api/')) { res.writeHead(404); res.end(); return; }
  const file = normalize(join(pub, path === '/' ? 'index.html' : path));
  if (!file.startsWith(pub + sep)) { res.writeHead(403); res.end(); return; }
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' }); res.end(await readFile(file)); } catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ args: soft ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 800, height: 500 } });
const problems = []; page.on('pageerror', e => problems.push(String(e).slice(0, 300)));
await page.goto(`http://127.0.0.1:${server.address().port}/?debug#explore`);
await page.waitForFunction(() => window.__dbg && window.__intro === false && window.__dbg.SKY.ready, null, { timeout: 300000 });

// everything below runs in the page; settle = seconds to let the Moon, the moons and Earth's turning reach their true places with the clock stopped
const r = await page.evaluate(async settle => {
  const D = window.__dbg, A = Astronomy, B = D.bodies, V3 = THREE.Vector3, Q = THREE.Quaternion, DEG = Math.PI / 180, r = {};
  const wait = s => new Promise(r => setTimeout(r, s * 1000)), wp = o => o.getWorldPosition(new V3());
  const ang = (a, b) => { const x = a.clone().normalize(), y = b.clone().normalize(); return Math.atan2(x.clone().cross(y).length(), x.dot(y)) / DEG; };
  const scene = v => new V3(v.x, v.z, -v.y).applyQuaternion(D.realSky.quaternion); // a J2000 equatorial vector as a scene vector
  const jd = d => d.getTime() / 86400000 + 2440587.5;
  const ts = document.querySelector('#time'); ts.value = 0; ts.dispatchEvent(new Event('input')); // stop the clock
  D.simJD = jd(new Date('2026-12-05T12:00:00Z')); await wait(settle);
  let t = A.MakeTime(D.simJD - 2451545);
  r.polaris = ang(new V3(0, 1, 0).applyQuaternion(B.earth.tilt.getWorldQuaternion(new Q())), D.catDir(37.95, 89.264).applyQuaternion(D.realSky.quaternion));
  r.planets = 0; for (const k of ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune']) {
    const h = B[k].h, e = B.earth.h, g = A.GeoVector(k[0].toUpperCase() + k.slice(1), t, false);
    r.planets = Math.max(r.planets, ang(new V3(h.x - e.x, h.z - e.z, -(h.y - e.y)), scene(g)) * 60); }
  const e = wp(B.earth.pivot), ev = A.HelioVector('Earth', t);
  r.moon = Math.abs(ang(wp(B.moon.pivot).sub(e), wp(B.sun.pivot).sub(e)) - A.AngleBetween(A.GeoMoon(t), new A.Vector(-ev.x, -ev.y, -ev.z, t)));
  const hS = B.saturn.h, hE = B.earth.h;
  r.rings = Math.abs(Math.abs(Math.asin(new V3(0, 1, 0).applyQuaternion(B.saturn.tilt.getWorldQuaternion(new Q())).dot(new V3(hE.x - hS.x, hE.z - hS.z, -(hE.y - hS.y)).normalize())) / DEG) - Math.abs(A.Illumination('Saturn', t).ring_tilt));
  const jm = A.JupiterMoons(t), j = wp(B.jupiter.pivot);
  r.jmoons = Math.max(...['io', 'europa', 'ganymede', 'callisto'].map(k => ang(wp(B[k].pivot).sub(j), scene(jm[k]))));
  // total solar eclipse of 2 August 2027: greatest eclipse near Luxor, 25.5 N 33.2 E (NASA)
  const se = A.SearchGlobalSolarEclipse(A.MakeTime(new Date('2027-07-01T00:00:00Z')));
  D.simJD = jd(se.peak.date); await wait(settle);
  { const q = B.earth.mesh.getWorldQuaternion(new Q()).invert(), c = B.earth.ecl, S = new V3(c.sun.x, c.sun.y, c.sun.z).applyQuaternion(q), M = new V3(c.occ[0].x, c.occ[0].y, c.occ[0].z).applyQuaternion(q);
    const u = M.clone().sub(S).normalize(), b = M.dot(u), disc = b * b - (M.lengthSq() - 1);
    if (disc >= 0) { const P = M.clone().addScaledVector(u, -b - Math.sqrt(disc)); r.eclipse = { lat: Math.asin(P.y) / DEG, lon: Math.atan2(-P.z, P.x) / DEG }; } else r.eclipse = null; }
  // a total lunar eclipse: at its peak the Sun must be fully behind Earth as seen from the Moon
  let le = A.SearchLunarEclipse(A.MakeTime(new Date('2026-12-05T00:00:00Z'))); while (le.kind !== 'total') le = A.NextLunarEclipse(le.peak);
  D.simJD = jd(le.peak.date); await wait(2);
  { const c = B.moon.ecl, S = new V3(c.sun.x, c.sun.y, c.sun.z), M = new V3(c.occ[0].x, c.occ[0].y, c.occ[0].z);
    r.lunar = ang(S, M) * DEG <= Math.asin(c.occ[0].w / M.length()) - Math.asin(c.sun.w / S.length()); r.lunarDate = le.peak.date.toISOString().slice(0, 10); }
  return r;
}, soft ? 30 : 8);
await browser.close(); server.close();

let bad = 0;
const check = (name, ok, got) => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}: ${got}`); };
// 0.74 degrees in the year 2000; Earth's slowly circling axis has brought the pole closer since
check('Polaris from Earth\'s north pole in December 2026 (real: 0.62 to 0.63 degrees)', Math.abs(r.polaris - 0.625) < 0.03, r.polaris.toFixed(3) + ' degrees');
check('planets seen from Earth, worst against the library (limit 1 arcminute)', r.planets < 1, r.planets.toFixed(2) + ' arcminutes');
check('Moon\'s angle from the Sun against the library (limit 0.1 degree)', r.moon < 0.1, r.moon.toFixed(3) + ' degrees off');
check('tilt of Saturn\'s rings toward Earth against the library (limit 0.2 degree)', r.rings < 0.2, r.rings.toFixed(3) + ' degrees off');
check('Jupiter\'s four large moons against the library (limit 0.1 degree)', r.jmoons < 0.1, r.jmoons.toFixed(3) + ' degrees off');
// the scene treats Earth as a sphere, which reads latitude 0.15 degrees lower than a map does at this latitude
check('Moon\'s shadow on 2 August 2027 (published: 25.5 N, 33.2 E)', !!r.eclipse && Math.abs(r.eclipse.lat - 25.5) < 0.3 && Math.abs(r.eclipse.lon - 33.2) < 0.2, r.eclipse ? `${r.eclipse.lat.toFixed(2)} N, ${r.eclipse.lon.toFixed(2)} E` : 'the shadow misses Earth');
check(`total lunar eclipse of ${r.lunarDate}: Sun fully hidden from the Moon at its peak`, r.lunar === true, String(r.lunar));
if (problems.length) { bad++; console.log('page errors:', problems); }
console.log(bad ? `\n${bad} check(s) failed` : '\nall checks passed');
process.exitCode = bad ? 1 : 0;
