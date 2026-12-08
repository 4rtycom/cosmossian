// Builds the guide pages that search engines and AI assistants read: /explore/ and one page per place, /about/, /faq/,
// /roman-space-telescope-first-images/, plus sitemap.xml, llms.txt and llms-full.txt. Run by tools/build.mjs.
// The facts come from the explorer's own tables in app/js/, so a page never says something the explorer does not show.
// Every page links into the explorer with ?go=<place> (app/js/26c-links.js), so a reader lands on the thing itself.
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(root, 'public');
const SITE = 'https://cosmossian.com';
const TODAY = new Date().toISOString().slice(0, 10);

// ---------- read the explorer's tables ----------
const js = f => readFileSync(join(root, 'app', 'js', f), 'utf8');
// the literal after "const NAME=", found by matching brackets (quotes and escapes respected)
function literal(code, name) {
  const at = code.indexOf('const ' + name + '=');
  if (at < 0) throw new Error('not found: ' + name);
  let i = code.indexOf('=', at) + 1, depth = 0, q = null;
  const start = i;
  for (; i < code.length; i++) {
    const c = code[i];
    if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; }
    if (c === "'" || c === '"' || c === '`') q = c;
    else if (c === '[' || c === '{') depth++;
    else if (c === ']' || c === '}') { depth--; if (depth === 0) return vm.runInNewContext('(' + code.slice(start, i + 1) + ')', { AU_KM: 149597870.7 }); }
  }
  throw new Error('unclosed: ' + name);
}
const PLANETS = literal(js('12-solar-system.js'), 'PLANETS');
const MOONS = literal(js('12-solar-system.js'), 'MOONS');
const MWOBJ = literal(js('07-galaxy.js'), 'MWOBJ');
const GALAXIES = literal(js('08-universe.js'), 'GALAXIES');
const CLUSTERS = literal(js('08-universe.js'), 'CLUSTERS');
const BHS = literal(js('09-black-hole.js'), 'BHS');
const ROMAN = vm.runInNewContext('(' + js('26b-roman.js').match(/function romanList\(\)\{return(\[[\s\S]*?\]);\}/)[1] + ')');
const ROMAN_FOR = { orion: 'orion', carina: 'carina', lmcmw: 'lmc', lmc: 'lmc', sgra: 'mwcore', mw: 'mwcore', fornax: 'fornaxa' };
const NEB_PHOTO = new Set(['orion', 'eagle', 'carina', 'horsehead', 'ring', 'helix', 'catseye', 'crab', 'veil', 'dumbbell', 'lagoon', 'trifid', 'omega', 'casa']);

// ---------- helpers ----------
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const n0 = (x, d = 0) => Number(x).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const slug = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/\*/g, ' star').replace(/['’]/g, '').replace(/[·(),.]/g, ' ').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// "the Orion Nebula", "the Moon", but "Mars", "M87*", "Cygnus X-1"
const the = n => /^the /i.test(n) ? n : /\b(Nebula|Cluster|Galaxy|Cloud|Clouds|Supercluster|Wall|Way|Sun|Moon|Background|Pleiades|Hyades|pulsar|Pulsar|Loop|Boat)\b/.test(n) && !/^(M\d|NGC|SN |SGR|GW|GRB|UGC|JADES|Kepler|Tycho|Bode)/.test(n) ? 'the ' + n : n;
const The = n => { const t = the(n); return t[0].toUpperCase() + t.slice(1); };
const plain = s => s.replace(/\s*·.*$/, '').trim();
const ly = v => v < 1 ? n0(v * 1e3) + ' thousand light-years' : v < 1000 ? n0(v, v < 10 ? 2 : 1) + ' million light-years' : n0(v / 1000, 1) + ' billion light-years';
const SLUG_FIX = { m31: 'andromeda-galaxy', m33: 'triangulum-galaxy', m51: 'whirlpool-galaxy', m104: 'sombrero-galaxy', mw: 'milky-way', sgra: 'sagittarius-a-star', lmc: 'large-magellanic-cloud', smc: 'small-magellanic-cloud', lmcmw: null, smcmw: null };

// ---------- the places ----------
// kind: planet | moon | star | nebula | cluster | remnant | blackhole | galaxy | structure | other
const P = [];
const add = o => { if (!o.slug || P.some(p => p.slug === o.slug)) return; P.push(o); };
const RAD = 'Radius';
add({ slug: 'sun', name: 'Sun', kind: 'star', cls: 'Our star · G2V', go: 'body:sun', group: 'Solar System',
  desc: 'The star at the centre of the Solar System: a 4.6-billion-year-old ball of hydrogen and helium that holds 99.8% of the Solar System\'s mass.',
  facts: [[RAD, '695,700 km', '109 × Earth'], ['Spectral type', 'G2V', 'yellow dwarf'], ['Distance from the galactic centre', '~26,000 light-years', ''], ['Galactic orbit', '~230 million years', 'one galactic year']] });
for (const p of PLANETS) {
  const a = p.el[0], dayH = Math.abs(p.rotH);
  add({ slug: p.key, name: p.name, kind: 'planet', cls: p.cls, go: 'body:' + p.key, group: 'Solar System', desc: p.desc,
    facts: [[RAD, n0(p.Rkm, 1) + ' km', n0(p.Rkm / 6371, 2) + ' × Earth'], ['Distance from the Sun', n0(a, 2) + ' AU', n0(a * 149.5978707, 0) + ' million km on average'],
      ['Year', p.P < 1000 ? n0(p.P, 1) + ' Earth days' : n0(p.P / 365.25, 2) + ' Earth years', 'one orbit of the Sun'],
      ['Day', dayH > 48 ? n0(dayH / 24, 1) + ' Earth days' : n0(dayH, 2) + ' hours', p.rotH < 0 ? 'spins backwards (retrograde)' : 'one turn on its axis'],
      ['Axial tilt', n0(p.tilt, 2) + '°', '']] });
}
const PN = Object.fromEntries(PLANETS.map(p => [p.key, p.name]));
for (const m of MOONS) {
  add({ slug: m[0] === 'Moon' ? 'moon' : slug(m[0]) + '-moon', name: m[0], kind: 'moon', cls: 'Moon of ' + PN[m[1]], go: 'body:' + m[0].toLowerCase(), group: 'Solar System', desc: m[7],
    parent: m[1], facts: [[RAD, n0(m[2], 1) + ' km', ''], ['Distance from ' + PN[m[1]], n0(m[3]) + ' km', 'average'], ['Orbit', n0(Math.abs(m[4]), 2) + ' days', m[4] < 0 ? 'retrograde' : ''], ['Moon of', PN[m[1]], '']] });
}
const kindOf = c => /black hole/i.test(c) ? 'blackhole' : /remnant|pulsar|magnetar/i.test(c) ? 'remnant' : /nebula|cloud/i.test(c) && !/galaxy/i.test(c) ? 'nebula' : /cluster/i.test(c) ? 'cluster' : /galaxy/i.test(c) ? 'galaxy' : /star|binary|hypergiant/i.test(c) ? 'star' : 'other';
for (const o of MWOBJ) {
  const fix = SLUG_FIX[o[0]]; if (fix === null) continue;
  const name = plain(o[1]), k = kindOf(o[2]), neb = /nebula|remnant/i.test(o[2]);
  add({ slug: fix || slug(name), name, alt: o[1].includes('·') ? o[1].split('·')[1].trim() : '', kind: k, cls: o[2], go: neb ? 'neb:mwo:' + o[0] : 'mwo:' + o[0], see: neb ? 'mwo:' + o[0] : null,
    group: 'Milky Way', desc: o[7], key: o[0], photo: NEB_PHOTO.has(o[0]),
    facts: [['Type', o[2], ''], ['Distance', n0(o[5]) + ' light-years', 'from the Sun'], ...o[6].map(f => [f[0][0] + f[0].slice(1).toLowerCase(), f[1], f[2]]), ['Galactic coordinates', 'l ' + n0(o[3], 1) + '°, b ' + n0(o[4], 1) + '°', '']] });
}
for (const g of GALAXIES) {
  const name = g[0] === 'mw' ? 'Milky Way' : ({ m31: 'Andromeda Galaxy (M31)', m33: 'Triangulum Galaxy (M33)', m51: 'Whirlpool Galaxy (M51)', m104: 'Sombrero Galaxy (M104)' }[g[0]] || g[1]);
  add({ slug: SLUG_FIX[g[0]] || slug(name), name, kind: 'galaxy', cls: (g[2].split(' · ')[1] || 'galaxy').replace(/^./, c => c.toUpperCase()) + ' galaxy', go: g[0] === 'mw' ? 'gal:mw' : 'ugal:' + g[0], group: 'Galaxies',
    desc: g[0] === 'mw' ? 'Our home galaxy: a barred spiral about 100,000 light-years across, with the Sun about 26,000 light-years from its centre.' : g[9], key: g[0],
    facts: [['Hubble type', g[2].split(' · ')[0], ''], ['Distance', g[6] === 0 ? 'we live in it' : ly(g[6]), g[6] === 0 ? '' : 'from the Milky Way'], ['Diameter', n0(g[7] * 1000) + ' light-years', ''], ['Stars', g[8], ''], ...(g[0] === 'mw' ? [] : [['Position', 'RA ' + n0(g[4], 2) + ' h, Dec ' + n0(g[5], 1) + '°', '']])] });
}
for (const c of CLUSTERS) {
  add({ slug: slug(c[1]), name: c[1], kind: /black hole|quasar/i.test(c[2]) ? 'blackhole' : 'structure', cls: c[2], go: 'ucl:' + c[0], group: 'Cosmic structure', desc: c[10], key: c[0],
    facts: [['Type', c[2], ''], ['Distance', c[0] === 'cmb' ? '46.5 billion light-years' : ly(c[5]), c[0] === 'cmb' ? 'comoving radius today' : 'light-travel distance'], ['Redshift', c[0] === 'cmb' ? 'z ≈ 1,100' : 'z = ' + c[7], ''], ...(c[8] !== '—' ? [['Size', c[8], '']] : []), ...(c[9] !== '—' ? [['Members', c[9], '']] : [])] });
}
add({ slug: 'sagittarius-a-star', name: 'Sagittarius A*', kind: 'blackhole', cls: 'Supermassive black hole', go: 'gal:sgra', group: 'Milky Way', key: 'sgra',
  desc: 'The black hole at the centre of the Milky Way, 4.3 million times the Sun\'s mass. ' + BHS.sgra.note,
  facts: [['Mass', '4.3 million suns', ''], ['Distance', '26,000 light-years', 'from the Sun'], ['Event horizon', '~25 million km across', 'Schwarzschild diameter'], ['First image', '2022', 'Event Horizon Telescope']] });
// black-hole details on the pages of the places that have one
const BH_OF = {}; for (const [k, b] of Object.entries(BHS)) BH_OF[b.from.key] = { k, ...b };

// ---------- words per kind ----------
const SEE = {
  planet: n => `In Cosmossian, ${n} is where it really is today: positions come from the VSOP87 planetary theory, and the clock can run forwards or backwards. Fly down to the surface, see its moons in orbit, and watch day and night move across it.`,
  moon: n => `In Cosmossian you can fly to ${n} in its real orbit, circle it at true scale and compare it with its planet.`,
  star: n => `In Cosmossian, ${n} sits at its real place among the stars. Fly to it from the Sun's neighbourhood or find it in the night sky as seen from Earth.`,
  nebula: (n, o) => `In Cosmossian you can fly into the ${n} in 3D: its gas, dust and young stars are built as a glowing volume${o.photo ? ' on top of a real telescope photograph' : ' from the physics of its class'}, so you can circle it and pass through it.`,
  remnant: n => `In Cosmossian you can find ${n} on the map of the Milky Way and, where it is a cloud of gas, fly through it in 3D.`,
  cluster: n => `In Cosmossian, ${n} is placed at its real position in the Milky Way, so you can see where it lies relative to the Sun and the galactic centre.`,
  blackhole: n => `In Cosmossian you can fly to the event horizon of ${n} at true scale: the shadow, the bent light of the disk behind it and the ring of light that circled it are drawn from general relativity.`,
  galaxy: n => `In Cosmossian, ${n} is placed at its real position and distance in the local Universe. Fly to it, enter it, and compare its size with the Milky Way.`,
  structure: n => `In Cosmossian, ${n} is placed at its real distance on the map of the observable Universe, so you can see how it relates to the galaxies around us.`,
  other: n => `In Cosmossian you can find ${n} at its real position and fly to it.`
};
const LABEL = { planet: 'Planets', moon: 'Moons', star: 'Stars', nebula: 'Nebulae', remnant: 'Supernova remnants and neutron stars', cluster: 'Star clusters', blackhole: 'Black holes', galaxy: 'Galaxies', structure: 'Galaxy clusters and cosmic structure', other: 'More places' };
const IMG = { planet: '05-saturn', moon: '02-earth-orbit', star: '04-milky-way', nebula: '06-nebula', remnant: '06-nebula', cluster: '04-milky-way', blackhole: '01-black-hole', galaxy: '04-milky-way', structure: '04-milky-way', other: '04-milky-way' };
const app = go => SITE + '/?go=' + encodeURIComponent(go).replace(/%3A/g, ':');

// ---------- page frame ----------
const ORG = { '@type': 'Organization', '@id': SITE + '/#org', name: '4RTY', url: 'https://4rty.com', foundingDate: '2022', address: { '@type': 'PostalAddress', addressLocality: 'Amsterdam', addressCountry: 'NL' } };
function frame({ path, title, desc, h1, body, ld = [], img = 'og-image.png', crumbs = [] }) {
  const url = SITE + path, bc = [['Cosmossian', SITE + '/'], ...crumbs, [h1, url]];
  const graph = [{ '@type': 'WebPage', '@id': url, url, name: title, description: desc, inLanguage: 'en', isPartOf: { '@id': SITE + '/#site' }, dateModified: TODAY,
      primaryImageOfPage: { '@type': 'ImageObject', url: SITE + '/' + img }, breadcrumb: { '@id': url + '#bc' } },
    { '@type': 'BreadcrumbList', '@id': url + '#bc', itemListElement: bc.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: u })) },
    { '@type': 'WebSite', '@id': SITE + '/#site', url: SITE + '/', name: 'Cosmossian', publisher: { '@id': SITE + '/#org' } }, ORG, ...ld];
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Cosmossian">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/${img}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@cosmossiancom">
<meta name="theme-color" content="#000000">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="/site.css">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>
</head>
<body>
<header class="top"><a class="brand" href="/"><img src="/icon-192.png" alt="" width="28" height="28">Cosmossian</a>
<nav aria-label="Site"><a href="/explore/">Explore</a><a href="/roman-space-telescope-first-images/">Roman images</a><a href="/faq/">FAQ</a><a href="/about/">About</a><a class="go" href="/">Open the 3D map</a></nav></header>
<nav class="crumbs" aria-label="Breadcrumb">${bc.map(([n, u], i) => i < bc.length - 1 ? `<a href="${u.replace(SITE, '')}">${esc(n)}</a>` : `<span aria-current="page">${esc(n)}</span>`).join(' <span aria-hidden="true">›</span> ')}</nav>
<main>
<h1>${esc(h1)}</h1>
${body}
</main>
<footer><p>Cosmossian is a free 3D atlas of the Universe that runs in your browser, built on real astronomy data. Made by 4RTY in Amsterdam.</p>
<p><a href="/explore/">All places</a> · <a href="/faq/">FAQ</a> · <a href="/about/">About and sources</a> · <a href="https://x.com/cosmossiancom" rel="me">X</a> · <a href="https://www.youtube.com/@Cosmossian" rel="me">YouTube</a> · <a href="https://www.linkedin.com/company/146970369/" rel="me">LinkedIn</a></p></footer>
</body>
</html>
`;
}
const faqLd = qa => ({ '@type': 'FAQPage', mainEntity: qa.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
const faqHtml = qa => `<section class="faq"><h2>Questions</h2>${qa.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>`;
const factsHtml = f => `<dl class="facts">${f.map(([k, v, s]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}${s ? `<small>${esc(s)}</small>` : ''}</dd></div>`).join('')}</dl>`;

// ---------- write ----------
const out = [];
const write = (path, html, pri = '0.6') => { const dir = join(pub, path); mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, 'index.html'), html); out.push([path, pri]); };
for (const d of ['explore', 'about', 'faq', 'roman-space-telescope-first-images']) if (existsSync(join(pub, d))) rmSync(join(pub, d), { recursive: true });

// one page per place
for (const p of P) {
  const fact = (k) => (p.facts.find(f => f[0] === k) || [])[1];
  const dist = fact('Distance') || fact('Distance from the Sun') || (p.parent ? fact('Distance from ' + PN[p.parent]) : null);
  const bh = BH_OF[p.key];
  const rk = ROMAN_FOR[p.key];
  const qa = [[`What is ${the(p.name)}?`, p.desc]];
  if (dist && p.slug !== 'sun') qa.push([`How far away is ${the(p.name)}?`, `${The(p.name)} is ${dist}${p.kind === 'planet' ? ' from the Sun' : p.kind === 'moon' ? ' from ' + PN[p.parent] : ''}${/light-years$/.test(dist) && !/billion|million/.test(dist) ? ' from the Sun' : ''}.`]);
  if (bh && p.slug !== 'sagittarius-a-star') qa.push([`Does ${the(p.name)} have a black hole?`, `Yes. ${bh.name} has about ${bh.M >= 1e6 ? n0(bh.M / 1e6, 1) + ' million' : n0(bh.M, 1)} times the mass of the Sun. ${bh.note}`]);
  qa.push([`Can I see ${the(p.name)} in 3D?`, `Yes. Cosmossian shows ${the(p.name)} in 3D for free in any modern browser, on a computer, phone or TV, with no download or account. ${SEE[p.kind](the(p.name), p).split('. ')[0].replace(/\.$/, '')}.`]);
  const rel = P.filter(o => o !== p && o.kind === p.kind && (p.kind !== 'moon' || o.parent === p.parent || o.slug === 'moon')).slice(0, 10);
  const parentLink = p.parent ? `<p>It is a moon of <a href="/explore/${p.parent}/">${PN[p.parent]}</a>.</p>` : '';
  const romanP = rk ? ROMAN.find(r => r.k === rk) : null;
  const body = `<p class="lead">${esc(p.desc)}</p>
<p class="cta"><a class="btn" href="${app(p.go)}">${p.go.startsWith('neb:') ? 'Fly into' : 'Fly to'} ${esc(the(p.name))} in 3D →</a>${p.see ? ` <a class="btn alt" href="${app(p.see)}">See where it is in the Milky Way</a>` : ''}</p>
<h2>${esc(The(p.name))} at a glance</h2>
${factsHtml(p.facts)}
${parentLink}
<h2>Explore ${esc(the(p.name))} in Cosmossian</h2>
<p>${esc(SEE[p.kind](the(p.name), p))}</p>
${bh && p.slug !== 'sagittarius-a-star' ? `<p>${esc(The(p.name))} also holds a black hole, ${esc(bh.name)}, which you can visit at true scale. ${esc(bh.note)}</p>` : ''}
${romanP ? `<h2>${esc(p.name)} in Roman's first images</h2><figure><a href="${SITE}/?roman=${rk}"><img src="/tex/roman/${rk}_2k.jpg" alt="${esc(romanP.name)}, imaged by NASA's Nancy Grace Roman Space Telescope" loading="lazy" width="1000"></a><figcaption>${esc(romanP.cap)} Image: ${esc(romanP.cred || 'NASA, STScI, Caltech/IPAC')}.</figcaption></figure><p><a href="/roman-space-telescope-first-images/">All of Roman's first images →</a></p>` : ''}
${faqHtml(qa)}
${rel.length ? `<section><h2>More ${esc(LABEL[p.kind].toLowerCase())}</h2><ul class="links">${rel.map(o => `<li><a href="/explore/${o.slug}/">${esc(o.name)}</a></li>`).join('')}</ul></section>` : ''}`;
  const thing = { '@type': p.kind === 'planet' || p.kind === 'moon' || p.kind === 'star' ? 'Place' : 'Thing', name: p.name, description: p.desc, ...(p.alt ? { alternateName: p.alt } : {}) };
  let title = `${p.name} in 3D: ${p.kind === 'planet' || p.kind === 'moon' ? 'Interactive Map and Facts' : 'Facts, Distance and Map'} | Cosmossian`;
  if (title.length > 66) title = `${p.name} in 3D: Facts and Map | Cosmossian`;
  const where = p.kind === 'planet' ? ' from the Sun' : p.kind === 'moon' ? ' from ' + PN[p.parent] : ' away';
  const tail = (dist && p.slug !== 'sun' ? ` ${dist.replace(/^./, c => c.toUpperCase())}${where}.` : '') + ' Explore it in 3D, free.';
  let lead = `${The(p.name)}: ${p.desc.replace(/^(The |A |An )?./, m => /^(The|A|An) /.test(m) ? m.toLowerCase() : m === m.toUpperCase() && !/^[A-Z]{2}|^[A-Z][a-z]*[A-Z]|^[A-Z]\d/.test(p.desc) ? m.toLowerCase() : m)}`; if (lead.length + tail.length > 158) lead = lead.slice(0, 155 - tail.length).replace(/[\s,;:]+\S*$/, '') + '…';
  const desc = lead + tail;
  write('/explore/' + p.slug + '/', frame({ path: '/explore/' + p.slug + '/', title, desc, h1: The(p.name) + ' in 3D', body, img: romanP ? `tex/roman/${rk}_2k.jpg` : `press/${IMG[p.kind]}.jpg`,
    crumbs: [['Explore', SITE + '/explore/']], ld: [faqLd(qa), { '@type': 'WebPage', '@id': SITE + '/explore/' + p.slug + '/', about: thing, mainEntity: thing }] }), p.kind === 'planet' || p.slug === 'moon' || p.slug === 'sun' ? '0.8' : '0.6');
}

// the hub
{ const groups = Object.keys(LABEL).map(k => [k, P.filter(p => p.kind === k)]).filter(g => g[1].length);
  const body = `<p class="lead">Every place you can visit in Cosmossian, from the planets of the Solar System to black holes, nebulae, galaxies and the edge of the observable Universe. Each page has the key facts and a button that takes you straight there in 3D.</p>
<p class="cta"><a class="btn" href="/">Open the 3D map of the Universe →</a></p>
${groups.map(([k, l]) => `<section><h2>${LABEL[k]}</h2><ul class="links">${l.map(p => `<li><a href="/explore/${p.slug}/">${esc(p.name)}</a><span>${esc(p.cls)}</span></li>`).join('')}</ul></section>`).join('\n')}`;
  write('/explore/', frame({ path: '/explore/', title: 'Explore the Universe in 3D: Planets, Nebulae, Galaxies | Cosmossian', desc: `A guide to ${P.length} places you can fly to in Cosmossian's free 3D map of the Universe: planets, moons, nebulae, black holes, star clusters and galaxies.`, h1: 'Explore the Universe in 3D', body,
    ld: [{ '@type': 'ItemList', itemListElement: P.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + '/explore/' + p.slug + '/', name: p.name })) }] }), '0.9'); }

// Roman's first images
{ const body = `<p class="lead">On 7 December 2026, NASA released the first images from the Nancy Grace Roman Space Telescope, launched on 30 August 2026. Roman has the same 2.4-metre mirror size as Hubble, but its Wide Field Instrument sees an area about 100 times larger in one shot, in infrared light. Six of the first images are shown below; in Cosmossian you can zoom into each one, and fly through the Orion and Carina nebulae with Roman's infrared photograph.</p>
<p class="cta"><a class="btn" href="${SITE}/?roman=carina">Open the Roman viewer in Cosmossian →</a></p>
${ROMAN.map(r => `<section class="photo"><h2>${esc(r.name)}</h2><p class="sub">${esc(r.sub)}</p><figure><a href="${SITE}/?roman=${r.k}"><img src="/tex/roman/${r.k}_2k.jpg" alt="${esc(r.name)}, imaged by NASA's Nancy Grace Roman Space Telescope" loading="lazy" width="1000"></a><figcaption>${esc(r.cap)} Image: ${esc(r.cred || 'NASA, STScI, Caltech/IPAC')}.</figcaption></figure></section>`).join('\n')}
<p>The colours stand for infrared filters: blue for the shortest wavelengths, red for the longest. The originals are far larger (the Carina mosaic alone has more than a billion pixels) and are published by <a href="https://www.stsci.edu/roman/news-and-events/roman-first-images" rel="noopener">STScI</a> and <a href="https://science.nasa.gov/mission/roman-space-telescope/" rel="noopener">NASA</a>.</p>`;
  const qa = [['When were the Roman Space Telescope\'s first images released?', 'NASA released them on 7 December 2026, at the American Geophysical Union meeting in San Francisco.'],
    ['What do the first Roman images show?', 'The Carina Nebula Complex, the Orion Nebula, the core of the Large Magellanic Cloud, the core of the Milky Way, the galaxy Fornax A, the galaxy cluster Abell 3128, and a coronagraph test image of the star Beta Carinae.'],
    ['How is Roman different from Hubble and Webb?', 'Roman has a mirror the same size as Hubble\'s, but its camera covers about 100 times more sky per image, so it can survey huge areas quickly. Webb sees fainter and further in infrared, but over a much smaller field.']];
  write('/roman-space-telescope-first-images/', frame({ path: '/roman-space-telescope-first-images/', title: 'Roman Space Telescope First Images (December 2026) | Cosmossian', desc: 'NASA\'s Roman Space Telescope first images (Dec 2026): Carina, Orion, the LMC, the Milky Way core, Fornax A and Abell 3128. Zoom in and fly through them in 3D.',
    h1: 'Roman Space Telescope: the first images', body: body + faqHtml(qa), img: 'tex/roman/carina_2k.jpg',
    ld: [faqLd(qa), ...ROMAN.map(r => ({ '@type': 'ImageObject', contentUrl: SITE + '/tex/roman/' + r.k + '.jpg', name: r.name + ' (Roman Space Telescope)', caption: r.cap, creditText: r.cred || 'NASA, STScI, Caltech/IPAC', copyrightNotice: r.cred || 'NASA, STScI, Caltech/IPAC', acquireLicensePage: 'https://www.stsci.edu/copyright', creator: { '@type': 'Organization', name: 'NASA' } }))] }), '0.9'); }

// FAQ
const FAQ = [
  ['What is Cosmossian?', 'Cosmossian is a free interactive 3D map of the Universe that runs in a web browser. You can fly from the surface of Mars to the Solar System, the stars around the Sun, the Milky Way and distant galaxies, all built from real astronomy data.'],
  ['Is Cosmossian free?', 'Yes. Cosmossian is free to use, with no account and no download. It runs in any modern browser with WebGL 2 on a computer, phone, tablet or smart TV.'],
  ['Where do the positions of the planets come from?', 'Planet positions are computed live from the VSOP87 planetary theory through the Astronomy Engine library, accurate to about an arcminute, so the planets are where they really are today.'],
  ['Where does the star data come from?', 'The stars come from astronomical catalogues, with the brightest stars at their measured positions, colours and distances, and the Milky Way drawn from survey data including Gaia.'],
  ['Can I fly through a nebula?', 'Yes. Nebulae such as Orion, the Eagle Nebula with the Pillars of Creation, and the Carina Nebula are built as 3D volumes of gas and dust on top of real telescope photographs, so you can circle them and fly through them.'],
  ['Can I see a black hole at true scale?', 'Yes. You can fly to the event horizon of black holes such as Sagittarius A*, M87* and Cygnus X-1. Their shadow and the light bent around them are drawn from general relativity at their true size.'],
  ['Does Cosmossian show live data?', 'Yes. The site refreshes live catalogues on a schedule: satellites and space debris, the International Space Station, confirmed exoplanets, asteroids and comets, space weather, and NASA\'s daily image of Earth.'],
  ['Can I watch Cosmossian on a TV?', 'Yes. TV mode is an endless hands-free tour of planets, moons, nebulae, black holes and galaxies. Open cosmossian.com/?tv=1 in a smart TV\'s browser, or cast the screen from Chrome or with AirPlay.'],
  ['Can I install Cosmossian as an app?', 'Yes. Cosmossian is a progressive web app: use your browser\'s Install or Add to Home Screen option, and it then starts like an app and keeps its heavy files on the device.'],
  ['Who makes Cosmossian?', 'Cosmossian is made by 4RTY, a company in Amsterdam, the Netherlands, founded in 2022.']];
write('/faq/', frame({ path: '/faq/', title: 'Cosmossian FAQ: Free 3D Map of the Universe | Cosmossian', desc: 'Answers about Cosmossian, the free 3D map of the Universe: what it shows, where the data comes from, live data, TV mode, black holes and nebulae in 3D.', h1: 'Frequently asked questions',
  body: `<p class="lead">Short answers about what Cosmossian is, what it shows and where its data comes from.</p>${FAQ.map(([q, a]) => `<h2>${esc(q)}</h2><p>${esc(a)}</p>`).join('\n')}<p class="cta"><a class="btn" href="/">Open the 3D map →</a></p>`, ld: [faqLd(FAQ)] }), '0.8');

// About
write('/about/', frame({ path: '/about/', title: 'About Cosmossian: a Free 3D Atlas of the Universe | Cosmossian', desc: 'Cosmossian is a free 3D atlas of the Universe built on real astronomy data, from planet surfaces to distant galaxies. What it shows, how it works and who makes it.', h1: 'About Cosmossian',
  body: `<p class="lead">Cosmossian is a free 3D atlas of the Universe that runs in your browser. It takes you from the ground on Mars or the Moon, through the Solar System and the stars around the Sun, out across the Milky Way to other galaxies and the edge of the observable Universe, on one continuous scale.</p>
<h2>What you can do</h2><ul>
<li><b>Five scales</b>: planet surfaces, the Solar System, the stars within a few hundred light-years, the Milky Way, and the cosmic web of galaxies.</li>
<li><b>Real positions</b>: the planets and large moons are where they really are now; the clock runs forwards and backwards.</li>
<li><b>${P.length} places to visit</b>, including <a href="/explore/orion-nebula/">nebulae you can fly through</a>, <a href="/explore/sagittarius-a-star/">black holes at true scale</a> and <a href="/explore/andromeda-galaxy/">nearby galaxies</a>. See the <a href="/explore/">full guide</a>.</li>
<li><b>Cockpit</b>: fly a spacecraft with real orbital mechanics inside a planetary system.</li>
<li><b>Live data</b>: satellites, the International Space Station, exoplanets, asteroids, comets and space weather.</li>
<li><b>Roman's first images</b>: <a href="/roman-space-telescope-first-images/">NASA's newest telescope</a>, zoomable and in 3D.</li>
<li><b>TV mode</b>: a hands-free tour for the big screen.</li></ul>
<h2>Where the data comes from</h2>
<p>Planet positions come from the VSOP87 theory through the Astronomy Engine library. Planet and moon surfaces are spacecraft maps from NASA. Exoplanets come from the Open Exoplanet Catalogue, and satellites from orbital elements published by CelesTrak. Nebula photographs are from NASA, ESA, the Hubble and Webb teams and ESO, and the Roman images from NASA, STScI and Caltech/IPAC. The explorer's <i>Sources &amp; methods</i> panel lists every source and says what is measured, what is computed and what is illustrative.</p>
<h2>Who makes it</h2><p>Cosmossian is made by 4RTY, based in Amsterdam, the Netherlands, founded in 2022. Follow it on <a href="https://x.com/cosmossiancom" rel="me">X</a>, <a href="https://www.youtube.com/@Cosmossian" rel="me">YouTube</a>, <a href="https://www.linkedin.com/company/146970369/" rel="me">LinkedIn</a> and <a href="https://www.producthunt.com/products/cosmossian" rel="me">Product Hunt</a>.</p>
<p class="cta"><a class="btn" href="/">Open the 3D map →</a></p>`, img: 'press/04-milky-way.jpg',
  ld: [{ '@type': 'AboutPage', '@id': SITE + '/about/', about: { '@id': SITE + '/#app' } }] }), '0.7');

// sitemap: the explorer itself first
const urls = [['/', '1.0'], ...out];
writeFileSync(join(pub, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.map(([u, p]) => `<url><loc>${SITE}${u}</loc><lastmod>${TODAY}</lastmod><priority>${p}</priority>${u === '/roman-space-telescope-first-images/' ? ROMAN.map(r => `<image:image><image:loc>${SITE}/tex/roman/${r.k}.jpg</image:loc></image:image>`).join('') : ''}</url>`).join('\n')}
</urlset>
`);

// llms.txt (llmstxt.org): a short map of the site for AI assistants; llms-full.txt: every place with its facts
writeFileSync(join(pub, 'llms.txt'), `# Cosmossian

> Cosmossian (cosmossian.com) is a free interactive 3D map of the Universe that runs in a web browser, with no account or download. It goes from planet surfaces through the Solar System, nearby stars and the Milky Way to distant galaxies, built from real astronomy data, with live satellites, exoplanets, asteroids and space weather. Made by 4RTY, Amsterdam, the Netherlands (founded 2022).

Key facts:
- Price: free. Platforms: any modern browser with WebGL 2 (computer, phone, tablet, smart TV); installable as a web app.
- Planet positions: VSOP87 via Astronomy Engine, live. Nebulae: 3D volumes on real Hubble, Webb, ESO and Roman photographs. Black holes: true-scale event horizons drawn from general relativity.
- Includes NASA's Nancy Grace Roman Space Telescope first images (released 7 December 2026), zoomable and in 3D.
- Deep links: ${SITE}/?go=body:mars opens Mars; every guide page below has its own link.

## Main pages
- [Open the 3D map](${SITE}/): the explorer itself
- [Explore guide](${SITE}/explore/): all ${P.length} places with facts and links
- [Roman Space Telescope first images](${SITE}/roman-space-telescope-first-images/)
- [FAQ](${SITE}/faq/)
- [About and data sources](${SITE}/about/)

## Places
${P.map(p => `- [${p.name}](${SITE}/explore/${p.slug}/): ${p.cls}`).join('\n')}

## Optional
- [Full facts for every place](${SITE}/llms-full.txt)
`);
writeFileSync(join(pub, 'llms-full.txt'), `# Cosmossian: every place, with its facts

Source: the tables of the Cosmossian explorer (${SITE}). Free 3D map of the Universe by 4RTY, Amsterdam.

${P.map(p => `## ${p.name}
${p.cls}. ${p.desc}
${p.facts.map(([k, v, s]) => `- ${k}: ${v}${s ? ' (' + s + ')' : ''}`).join('\n')}
- Guide: ${SITE}/explore/${p.slug}/
- In 3D: ${app(p.go)}
`).join('\n')}
${FAQ.map(([q, a]) => `## ${q}\n${a}\n`).join('\n')}`);

console.log(`built ${out.length} guide pages, sitemap.xml (${urls.length} addresses), llms.txt, llms-full.txt`);
