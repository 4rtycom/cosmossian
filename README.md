# Cosmossian

Static 3D atlas in `public/`, plus a Cloudflare Worker in `src/worker.js` that refreshes live catalogues into Workers KV and writes them into the page. If a feed fails, the page keeps the snapshot already embedded in the page. The page, `public/index.html`, is built from the parts in `app/`.

## Project structure

```
cosmossian/
  package.json          # npm scripts: dev, deploy
  wrangler.toml         # Worker, assets, routes, cron, KV binding
  src/worker.js         # request handler and scheduled refresh
  app/index.html        # the page: head, markup, and {{include ...}} lines for the parts below
  app/css/              # styles, in page order
  app/js/               # scripts: intro.js (title screen) and 00-core.js to 28-frame-loop.js (the explorer)
  app/data/             # built-in data snapshots written into the page
  tools/build.mjs       # builds public/index.html from app/, then runs build-pages.mjs
  tools/build-pages.mjs # guide pages (/explore/, /faq/, /about/, Roman images), sitemap.xml, llms.txt
  tools/indexnow.mjs    # tells Bing and others that pages changed; run after a deploy
  tools/shots.mjs       # saves a fixed set of pictures, to compare two versions
  tools/check-sky.mjs   # measures the drawn sky against real values
  tools/tiles/          # cuts elevation maps into tiles
  public/tiles/         # the shallow tile levels; deeper ones are in R2
  public/index.html     # built file, not in git
  public/logo.png
  public/data/          # stars, constellations, deep-sky objects
  public/tex/           # planet and moon textures
  public/tex/sky/       # Milky Way map
  public/tex/roman/     # Roman Space Telescope first images (tools/data/roman_photos.py, workflow "Roman photos")
  public/deck/          # cockpit photos
  .env.example          # variable names only
```

## Source layout and build

`public/index.html` is the site, and it is a built file: do not edit it, edit the parts in `app/`. `node tools/build.mjs` (or `npm run build`) puts every `{{include path}}` in `app/index.html` in place and writes the result. Nothing is minified or rewritten. `wrangler dev` and `wrangler deploy` run the build first (`[build]` in `wrangler.toml`), and `wrangler dev` builds again whenever a file in `app/` changes.

The files in `app/js/` numbered `00` to `28` are consecutive pieces of one script, in that order, inside one function that starts in `00-core.js` and ends in `28-frame-loop.js`. They share its variables, so a piece is not a module and cannot be loaded alone. Each piece starts at one of the `/* ===== NAME ===== */` headings.

### Comparing two versions by eye

`node tools/shots.mjs <name>` builds the page, opens it in a headless browser and saves the same 18 views every time (the sky, planets, the Sun, a nebula, a black hole, the galaxy and universe views, the space station, the cockpit, Earth from low orbit and from 10 km) in `shots/<name>/`. Run it before and after a change and compare the folders. It also reports script and shader errors. It needs Playwright, which is not a project dependency; the first lines of the script say how to install it. The tool reaches the explorer through `window.__dbg`, which exists only when the address contains `?debug`.

### three.js

The page loads three.js r187 from `public/lib/three/three.bundle.js`: three.js with its GLTF and Draco loaders as one classic script that defines `window.THREE`. The file is built by `tools/build-three.mjs` from `tools/three/entry.js` and kept in git; the first lines of the script say how to rebuild it for another version. The Draco decoder that matches it is in `public/lib/draco2/`.

The explorer was tuned on r128, and `tools/three/entry.js` keeps what it relied on: no colour management, light strength in the old units, the old distance fall-off for point lights, and the removed names `sRGBEncoding`, `WebGLMultisampleRenderTarget` and `LuminanceFormat`. The glow pass in `public/lib/three/post/` is still the r128 one, because the newer pass glows differently. Remove one of these only together with a retune of the scenes it touches. three.js r187 needs WebGL 2; a browser without it gets the "WebGL is not available" message.

The service worker's cache name went from `cosmossian-v1` to `cosmossian-v2` with this change, so devices drop the old engine files.

The page also loads Google fonts. Local catalogues are `data/stars.json`, `data/constellations.json`, and `data/dso.json`. Planet textures load from `tex/`. Cockpit photos load from `deck/`.

Embedded `<script>` snapshots in the page (the larger ones are kept in `app/data/`):

| id | Role |
| --- | --- |
| `debris` | satellite and debris orbits; replaced from KV key `block:debris` |
| `exocat` | confirmed exoplanets; replaced from KV key `block:exocat` |
| `smallbodies` | asteroids and comets; replaced from KV key `block:smallbodies` |
| `livemeta` | refresh metadata; replaced from KV key `meta` |
| `meteorites` | static snapshot; the Worker does not refresh this |
| `showers` | static snapshot; the Worker does not refresh this |

## Search engines and AI assistants

The explorer is one page drawn on a canvas, so search engines and AI assistants read the guide pages instead. `tools/build-pages.mjs` builds them at every build from the explorer's own tables in `app/js/` (planets, moons, the Milky Way objects, galaxies, cosmic structure, black holes): one page per place under `/explore/<name>/`, plus `/explore/`, `/faq/`, `/about/` and `/roman-space-telescope-first-images/`. Each page has the facts, structured data (schema.org JSON-LD) and a button into the explorer: `/?go=<place>` opens a place once you are in (`app/js/26c-links.js`), and `/?roman=<key>` opens a Roman image. The build also writes `sitemap.xml`, `llms.txt` and `llms-full.txt`. These files are not in git. `public/robots.txt` lets every crawler in, apart from `/api/`.

After a deploy that changes pages, run `node tools/indexnow.mjs` to tell Bing (which also feeds ChatGPT search and Copilot), Yandex, Seznam and Naver.

## Requirements

- Node.js LTS
- A Cloudflare account that can run this Worker
- The domain names in `wrangler.toml` on that same Cloudflare account, when you choose to attach them
- The build is one Node script without dependencies, run by wrangler. The only dependency is the `wrangler` devDependency.

## Local setup

```bash
npm install
copy .env.example .dev.vars
```

Edit `.dev.vars` and replace `REFRESH_KEY` with a long random string. That file stays on this machine.

```bash
npx wrangler login
npx wrangler kv namespace create LIVE
```

The `LIVE` namespace already exists (`cosmossian-LIVE`) and its id is in `wrangler.toml`; only create a new one for a different account. Leave `REFRESH_KEY` out of `wrangler.toml`.

```bash
npm run dev
```

`npm run dev` runs `wrangler dev`.

## Scheduled refresh

`wrangler.toml` cron: `7 */3 * * *` (minute 7 of every third hour, UTC).

Each run in `src/worker.js`:

- Always refreshes satellites and debris from CelesTrak (`sats`).
- Refreshes confirmed exoplanets from the NASA Exoplanet Archive when the UTC hour is less than 3 (`exo`), which is the 00:07 UTC run.
- Refreshes brighter numbered asteroids and nearer comets from the JPL Small-Body Database when that same run falls on Monday UTC (`sb`).

Feeds used by the Worker:

- `https://celestrak.org/NORAD/elements/gp.php`
- `https://exoplanetarchive.ipac.caltech.edu/TAP/sync`
- `https://ssd-api.jpl.nasa.gov/sbdb_query.api`

Results are stored in the `LIVE` KV namespace. The homepage reads those keys and injects them into the matching script tags. A failed fetch leaves the previous KV value, or the HTML snapshot when KV is empty.

Manual refresh (after deploy, with the secret you set). Sending the key in a header keeps it out of logs:

```bash
curl -H "Authorization: Bearer <REFRESH_KEY>" https://cosmossian.com/api/refresh
curl -H "Authorization: Bearer <REFRESH_KEY>" "https://cosmossian.com/api/refresh?only=sats"
curl https://cosmossian.com/api/health
```

`?key=<REFRESH_KEY>` still works. The key must be at least 24 characters.

`only` accepts `sats`, `exo`, and `sb`. `/api/health` reports whether `LIVE` is bound and the last refresh metadata.

## Textures

Planet photos load on demand: a body's textures are fetched once it is a few pixels across on screen or is the focus, so the first visit only downloads the page and the sky catalogues. The 4096 px files (Earth, Moon, Jupiter, Saturn, Neptune) have 2048 px copies in `public/tex/2k/`, which are used by default; the 4096 px originals are loaded only up close on desktops whose GPU supports 8192 px textures. Cockpit photos (`public/deck/`) load after the visitor has entered. If you replace a 4096 px texture, regenerate its copy in `tex/2k/`.

## ISS model

Selecting the ISS (its label, or "ISS" in search) flies the camera to the station and loads NASA's 3D model on demand: `public/models/iss-hd/` (NASA 3D Resources "ISS (D) (IGOAL)", ~2.7 million triangles, ~33 MB, Draco-compressed geometry and WebP textures, split into files under Cloudflare's 25 MB asset limit) on desktops, `public/models/iss-lite.glb` (~175,000 triangles, 0.5 MB) on phones and tablets. The loaders and Draco decoder are self-hosted in `public/lib/`. The model replaces the simple stand-in only when it is large on screen. Credits and licences: `public/lib/README.txt`.

## Live ISS position

A separate `iss` job on the 3-hourly run stores the ISS's own orbital elements in KV (`block:iss`): CelesTrak (NORAD 25544) first, then the TLE republished by wheretheiss.at, because CelesTrak currently answers the Worker with 403, written into `<script id="iss">` on the page; the page ships with a snapshot as a fallback. The page propagates them with SGP4's secular J2 terms (checked against wheretheiss.at: within ~2–11 km over 24 h of the element epoch). Earth's rotation follows Greenwich sidereal time whenever the clock runs slowly enough to follow it, and Earth's axis now leans the right way, so with the clock on today at normal speed the station is over the right spot, day and night fall where they do now, and the seasons are right. The ISS card shows where it is right now.

## Today's clouds

Every scheduled run checks for a new day of NASA GIBS imagery (VIIRS NOAA-20 true colour, global day composite; NOAA-21 or MODIS Terra if that day is missing) and stores yesterday's image in KV (`img:earth`, ~0.5 MB, fetched once per day). `GET /api/earth-today.jpg` serves it. When Earth's textures load, the page reads the clouds from it (bright, colourless pixels) and uses them for the cloud layer and cloud shadows instead of the static cloud map; polar night and other gaps keep the static clouds, and toward the poles the static map is trusted more because snow and ice also look white. The Earth card names the date.

## Space weather

A second cron trigger (`*/30 * * * *`) runs only the `space` job: NOAA SWPC's OVATION aurora forecast (packed to a 2° grid, `block:space`, written into `<script id="space">`), the latest planetary Kp index and the past week's GOES X-ray flares. Earth's aurora is drawn from the OVATION grid at its real geographic position (it turns with Earth); without data it falls back to the old fixed oval. The Earth card shows the forecast time and Kp, the Sun card the strongest and latest flares.

## Spacecraft

A daily `craft` job asks JPL Horizons for the heliocentric ecliptic position of 13 missions (Voyager 1 and 2, New Horizons, Parker Solar Probe, JWST, Juno, Europa Clipper, Psyche, Lucy, JUICE, BepiColombo, Solar Orbiter, Hera), one point per day from 10 days back to 60 days ahead (`block:craft`, ~30 KB, written into `<script id="craft">`). The page interpolates them to the simulation date, labels them, and gives each a card (distance from the Sun and Earth, light-time, speed, launch). Craft within 0.05 AU of a planet are drawn just outside that planet's globe in their true direction, because planets are drawn much larger than true scale. Mission texts are in `CRAFT_INFO` in `app/js/13-real-data-layers.js`.

## Gaia stars

A one-time `gaia` job (on the 3-hourly run; it skips once the file exists) queries the ESA Gaia archive for every Gaia DR3 star from G = 7.0 to 9.0, fainter than the HYG stars the sky already has, in 0.1-mag slices. It packs them brightest first at 8 bytes a star (position, G, BP−RP colour, parallax) into KV (`bin:gaia`, ~1.2 MB), and `GET /api/gaia.bin` serves the file. A few seconds after the sky is first shown, the page loads it when idle, converts G and BP−RP to the V magnitude and B−V colour the sky shader uses, and places the stars at their parallax distances, so the sky shifts correctly when you visit another star system. Phones load only the stars to G = 8.3. To rebuild, delete `bin:gaia` in KV. Data: ESA/Gaia/DPAC (CC BY-SA 3.0 IGO).

## Positions, axes and eclipses

Planet positions, the Moon and Jupiter's four large moons come from the Astronomy Engine library (`public/lib/astronomy/astronomy.browser.min.js`, MIT). `helio()` in `app/js/14-ephemeris.js` asks it for the planets and falls back to the Keplerian elements if the library did not load. `moonTrue()` gives the Moon and Jupiter's moons; they follow the truth while the clock runs slowly enough (as Earth's rotation does) and run free at their periods when time is sped up. Positions are geometric: light's travel time is left out, except for the Sun as seen from Earth.

The scene's ground plane is the ecliptic. Catalogue directions are equatorial, and `SKYQ` (`app/js/11-neighborhood.js`) tilts them by 23.44° into the scene; the star sphere (`realSky`) and the nearby-star sprites carry that rotation. The Sun and the planets take their poles from the IAU values in `PLANETS` (`pole`), and `earthFrame()` turns Earth's own frame to the equator of the date.

Eclipses (`updateEclipses()`, and `cl_sunC` in `app/js/03-glsl.js`): each body that can be eclipsed is told where the Sun and the bodies in front of it are, at true distances with its own radius as 1, and the surface, cloud and atmosphere shaders work out how much of the Sun's disc is covered at each point. This covers the Moon's shadow on Earth, Earth's shadow on the Moon, and Jupiter with its four large moons.

`node tools/check-sky.mjs` measures the drawn scene against the library and published values: Polaris, planet directions, the Moon, Saturn's rings, Jupiter's moons, the track of the 2 August 2027 solar eclipse and a total lunar eclipse.

## Surveyed galaxies

The Cosmic view draws the 2MASS Redshift Survey: 43,507 galaxies with measured redshifts (`public/data/galaxies-2mrs.bin`, 348 KB, loaded when the view is first opened; phones take the brightest 20,000). File layout: `2MRS`, count (uint32), distance step in Mpc (float32), magnitude offset and span (2 x float32), then 8 bytes per galaxy, brightest first: right ascension and declination (uint16 each, full circle and -90 to +90), distance (uint16 x step), Ks magnitude (uint8 over the span), one spare byte. It was packed from the galactic-coordinate table in github.com/caleb-andersen/zone-of-avoidance (MIT), which was built from VizieR J/ApJS/199/26 table 3 with H0 = 70; positions were checked against NGC 253, M87, the Perseus cluster and the Coma cluster. The illustrative cosmic web now starts where the survey thins out (a billion light-years).

Mars is shaded from measured heights: `public/tex/mars_elev.png` (2048 x 1024, 16-bit heights in red and green, 1.8 MB) is packed by `tools/data/mars_elev.py` from the MOLA gridded record at 4 samples per degree (`megt90n000cb.img`, NASA PDS, public domain; copy taken from github.com/jaanga/mars). `REAL.want.mars.elev` in `app/js/12-solar-system.js` loads it after the colour photo into a half-float texture (`uMapB`), and `uElvB` scales it so the slope the shader sees is the true one. A body in photo mode 3 with `uElvB` > 0 uses this instead of the generated base relief. The source grid is 15 km per sample; the enlargement to 2048 px adds no detail. Earth already takes its relief from the red channel of `earth_aux.jpg`.

In the Galactic view the arms within 6 kpc of the Sun come from data: `public/data/mw-gaia-ums.bin` (29 KB) is the Gaia EDR3 overdensity map of upper-main-sequence stars from Poggio et al. 2021 (A&A 651, A104), packed by `tools/data/mw_gaia.py` from github.com/epoggio/Spiral_arms_EDR3 (GPL-3.0; the packed file is a derived work of that data and carries the same licence). Layout: `MWG1`, cell count per side (uint16), spare (uint16), half-width in kpc (float32), value range (float32), then one byte per cell of overdensity and one of coverage; X points to the Galactic centre, Y to longitude 90. `app/js/07-galaxy.js` (`MWMAP`) loads it before building the galaxy: inside the covered area arm stars, glow and star-forming knots are drawn from the map, the generated dust lanes are left out, and the diffuse-light shader uses the map (`uGaia`) instead of the drawn spirals. Outside it the four-arm model is unchanged, and the join is a fade, not a fit. `?mwmap=0` turns the map off. If the file fails to load the generated arms are used everywhere.

Picking a galaxy while inside a star system starts a flight instead of a fade (`app/js/21b-sky-flight.js`, `skyFlyTo`). Stage 0: the pivot moves to empty space toward the galaxy, the view zooms to about twice its catalogue size under the long exposure. Then one frame is copied to the `#xfade` canvas, the Cosmic view is set up underneath with the camera on the Milky Way-to-galaxy line at the distance where the model covers the same part of the screen, rolled so sky north matches, and the copy dissolves. Stage 1: the camera flies in over 7 s while the roll eases out. Modelled galaxies are turned at start-up so their disks match the axis ratio and position angle in `DSO_SHAPE`; the sign of the inclination is arbitrary. Cockpit mode and reduced-motion keep the old fade. It is a matched cut between two scenes at different scales, not one continuous space.

The Interstellar view shows the real Milky Way map behind the nearby stars instead of random background stars. The black holes among our own galaxy's stars (Cygnus X-1, Gaia BH1, Gaia BH3, V404 Cygni, A0620-00) bend that same map (`uSkyTex` in `app/js/09-black-hole.js`); Sagittarius A* and the black holes in other galaxies keep a generated background, because their surroundings are not our sky.

## Terrain tiles

Near the Moon the ground is shaded from measured heights (LRO laser altimeter, NASA SVS "CGI Moon Kit"), including the shadows the terrain casts. `tools/tiles/moon_elev.py` cuts the 23040 x 11520 source map into 360 x 360 tiles in six levels, 2 to 64 samples per degree; each PNG keeps the full 16 bits (red = high byte, green = low byte). `app/js/14b-terrain.js` joins the nine tiles around the point under the camera into one height map at the level that fits the screen, and the surface shader reads it (`uElv` in `app/js/03-glsl.js`). The Moon's outline is still a smooth sphere: heights change the shading, not the shape.

Where tiles live:

- Levels 0 to 2 (42 tiles, 9 MB) are files in `public/tiles/moon/elev/`.
- Levels 3 to 5 (2,688 tiles, 446 MB) are objects in the R2 bucket `cosmossian-tiles` (binding `TILES`), served by the Worker at the same address, `/tiles/moon/elev/<level>/<row>/<col>.png`. Until they are uploaded, the page stops at level 2.

Filling the bucket: the GitHub workflow "Terrain tiles" (`.github/workflows/terrain-tiles.yml`, run by hand) downloads the source map, cuts the tiles and uploads them. It needs the repository secrets `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY` from an R2 API token with Object Read & Write on the bucket.

Mars works the same way: `tools/tiles/mars_elev.py` cuts the USGS Astrogeology MOLA 463 m mosaic (46080 x 23040, 2 GB) into seven levels, 2 to 128 samples per degree, with the same encoding. All Mars levels (about 10,900 tiles) are objects in the R2 bucket under `mars/elev/`, and its colour (USGS Viking MDIM 2.1 colorized mosaic, 232 m, `tools/tiles/mars_color.py`, levels 1 to 7, about 43,700 JPEG tiles read straight from the USGS server in bands) under `mars/col/`; until they are uploaded Mars keeps its small built-in height map (`public/tex/mars_elev.png`). The workflow asks which world to build: mars, moon or both.

Earth has two layers: relief from NOAA's ETOPO 2022 (30 arc-second ice-surface model, land and sea floor; `tools/tiles/earth_elev.py`, levels 0 to 6, metres + 20000 in 16 bits) and colour from NASA's Blue Marble Next Generation, July, 500 m (`tools/tiles/earth_color.py`, JPEG, levels 1 to 7). Both live in the R2 bucket under `earth/elev/` and `earth/col/`. Near the ground the colour tiles replace the built-in day map, the relief shades the land at true scale and sharpens the coastline.

## Atmospheres

Earth, Mars, Venus and Titan use single-scattering air (`cl_sky` in `app/js/03-glsl.js`, parameters in `SKY_AIR`): Rayleigh and Mie scattering summed along the line of sight, with the sunlight at each step reduced by the air it crossed and cut off in the planet's shadow. The same function is used three times, so they agree: the surface shader (air between eye and ground, and the colour of the sunlight that reaches the ground), the cloud shader, and the shell beyond the planet's edge. Earth's coefficients are measured values; the others are tuned by eye. Density between two steps is averaged exactly for an exponential fall-off, so 8 steps (5 on phones) are enough. Bodies without an entry in `SKY_AIR` keep the older rim glow. Not included: light scattered more than once, ozone, and terrain height.

## Sky exposure, Milky Way and deep-sky light

The sky in a star system is drawn in real brightness ratios under one exposure value (`U_SKYE` in `app/js/20-real-sky.js`). The **Sky** button cycles three modes, remembered on the device (`cl-skyx`): Naked eye (stars to about magnitude 6.5, faint light without colour), Camera (5 times more light) and Long exposure (20 times). The **Zoom** button narrows the field of view from 50° to 16° and 5° and turns the view to the selected star, constellation or deep-sky object.

- Stars (`SKY.pts`, shared with the Gaia stars): light follows magnitude exactly; bright stars spread into a wider image instead of clipping.
- Milky Way (`MWSKY`): `public/tex/sky/milkyway_4k.webp`, and `milkyway_8k.webp` on desktops in Ultra quality whose GPU supports 8192 px textures. Both are made from NASA's Deep Star Maps 2020 `milkyway_2020_8k.exr` (celestial coordinates, bright stars omitted): linear values raised to the power 1/2.4, then WebP. To rebuild from another size, keep that encoding; the shader undoes it.
- Deep-sky light (`buildDeepSkyLight`): one quad per galaxy, globular cluster and nebula in `data/dso.json`, lying on the sky at its true angular size, with brightness from its catalogue magnitude. Shapes are profiles (disk and bulge, cluster, cloud, shell). Axis ratio, position angle and bulge strength for the larger galaxies are in `DSO_SHAPE`. The Magellanic Clouds are left to the Milky Way map, which contains them.

Not done yet: galaxies have no photographic detail.

## High dynamic range

In Ultra quality on desktops (WebGL 2 with `EXT_color_buffer_float`), the scene is drawn into a 16-bit floating-point target (`rtMain`, `HDR.on`), so light brighter than white is kept until the final step instead of being cut off as it is drawn. The final shader (`POST`) rolls highlights off smoothly toward white. The glow pass also works in floating point and counts light above white up to a limit (`uCap`): 3 inside a star system, so bright stars and the Sun glare more than faint ones, and 1 in the nebula, black hole, galaxy and universe views, which keeps the look they were tuned for. Stars write their real light, up to 24 times white. Phones, Smooth quality and browsers without floating-point targets keep the 8-bit picture. `?hdr=0` and `?hdr=1` in the address force either.

Not done yet: one exposure for the whole picture. The Milky Way and deep-sky layers still apply their own roll-off, and planets and the Sun are not yet in physical units.

## TV mode

"Watch on TV" on the title screen opens a small panel. **Cast to TV** appears where the browser can present to a Chromecast or Google TV (Presentation API: Chrome renders `/?tv=1` itself and streams it to the TV). **Start TV mode on this screen** goes full screen here, for screen mirroring or AirPlay. A smart-TV browser can open `cosmossian.com/?tv=1` directly. TV mode passes the human check, then runs a hands-free tour with no interface, labels, layers or orbit lines (the visitor's own settings come back afterwards): Solar System, Earth, Moon, Jupiter, Saturn, Sun, Orion Nebula, M87*, Milky Way. It plays the curated stops, then never ends: a shuffled stream of every planet and moon, the black holes, the nebulae, the galaxies and nearby star systems with planets, with facts from the site's own descriptions and numbers, nothing repeated until all have been seen. Each stop shows up to four facts, one every 7.5 s of real time, while the camera slowly circles. Remote: right/left skip, OK or Space pauses, Back or Esc leaves. Stops are in `TV_STOPS` in `public/index.html`.

## Routes

| Path | Behavior |
| --- | --- |
| `/`, `/index.html` | HTML with live KV blocks written in |
| `/api/health` | JSON status |
| `/api/refresh` | refresh; requires `REFRESH_KEY` |
| `/api/verify` | POST a Turnstile token; sets the human-check cookie |
| `/api/human` | JSON `{ "human": true/false }` for the current visitor |
| `/api/earth-today.jpg` | yesterday's NASA GIBS image of the whole Earth (for today's clouds) |
| `/api/gaia.bin` | packed Gaia DR3 stars, G 7–9 |
| everything else | static file from `public/` |

`wrangler.toml` lists custom domains `cosmossian.com` and `www.cosmossian.com`. Publishing with those routes attaches the Worker to those hostnames. This repository does not change DNS by itself.

## Security

- Every response carries a Content-Security-Policy, HSTS, `X-Frame-Options: DENY`, `nosniff`, a Referrer-Policy and a Permissions-Policy. The Worker sets them on its own responses; `public/_headers` sets the same on files served straight from `public/`.
- `www.cosmossian.com` redirects to `cosmossian.com`.
- `/api/*` is rate limited per visitor (`API_LIMIT`, 30 per minute; `REFRESH_LIMIT`, 3 per minute) and only accepts the methods it uses.
- The refresh key is compared in constant time.
- Human check: the title screen runs Cloudflare Turnstile (widget "Cosmossian title screen", managed mode, invisible unless Cloudflare is unsure). "Explore the Galaxy" stays locked until the Worker has verified the token with Siteverify (checking action `intro` and hostname `cosmossian.com`). The Worker then sets `__Host-cs_human`, an HMAC-signed HttpOnly cookie, valid 30 days, so returning visitors are not checked again. `#explore` links also wait for the check. This gates the interface; the static files under `public/` stay publicly fetchable.
- Live data written into the page is escaped so a feed can never break out of its `<script>` tag.
- Zone-level protection (SSL mode, WAF, bots, DDoS) is set in the Cloudflare dashboard, not in this repository.

## Deploy

Do this only when you intend to publish.

```bash
npx wrangler secret put REFRESH_KEY
npm run deploy
```

`npm run deploy` runs `wrangler deploy`.

Workers Paid is what the original handoff specified for the scheduled jobs, because those runs download multi-megabyte catalogues. The static site can still be served if a scheduled run fails; the page keeps its built-in snapshots.

GitHub integration, if you connect this repository in the Cloudflare dashboard: build command empty, deploy command `npx wrangler deploy` (it runs the page build itself).

## Cloudflare resources to configure separately

Create or confirm these in the Cloudflare account. This repo does not contain their real ids or secret values.

| Name | Kind |
| --- | --- |
| `LIVE` | Workers KV namespace `cosmossian-LIVE` (created; id in `wrangler.toml`) |
| `TILES` | R2 bucket `cosmossian-tiles` (created; terrain tiles) |
| `API_LIMIT`, `REFRESH_LIMIT` | rate limiting bindings (declared in `wrangler.toml`) |
| `REFRESH_KEY` | Worker secret (`wrangler secret put`) |
| `TURNSTILE_SECRET` | Worker secret: secret key of the Turnstile widget "Cosmossian title screen" (site key is in `app/index.html`) |
| `ASSETS` | assets binding for `./public` (declared in `wrangler.toml`) |
| Worker name `cosmossian` | Workers script |
| Cron triggers `7 */3 * * *`, `*/30 * * * *` | scheduled triggers declared in `wrangler.toml` |
| `cosmossian.com` | custom domain route |
| `www.cosmossian.com` | custom domain route |

## Secrets

The Worker reads two secrets: `REFRESH_KEY` and `TURNSTILE_SECRET`. Keep it in `.dev.vars` locally and in the Cloudflare secret store for the deployed Worker. Do not commit `.env`, `.dev.vars`, or a filled-in key.

## Credits

- CelesTrak (Dr. T.S. Kelso): orbital elements.
- NASA Exoplanet Archive (Caltech/IPAC).
- ESA Gaia DR3: This work has made use of data from the European Space Agency (ESA) mission Gaia, processed by the Gaia Data Processing and Analysis Consortium (DPAC).
- JPL Horizons (spacecraft), NOAA SWPC (aurora, Kp, flares), NASA GIBS (daily Earth imagery), NASA 3D Resources (ISS model).
- JPL Small-Body Database (NASA/JPL-Caltech).
- Moon elevation: NASA's Scientific Visualization Studio, CGI Moon Kit (LRO LOLA).
- Galaxies: the 2MASS Redshift Survey (Huchra et al. 2012, ApJS 199, 26), from CDS VizieR; packed table from Caleb Andersen's zone-of-avoidance (MIT).
- Astronomy Engine by Don Cross (MIT): planet, Moon and Jupiter-moon positions. https://github.com/cosinekitty/astronomy
- Milky Way map: NASA/Goddard Space Flight Center Scientific Visualization Studio, Deep Star Maps 2020. Gaia DR2: ESA/Gaia/DPAC.
