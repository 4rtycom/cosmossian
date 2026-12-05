// Builds public/lib/three/three.bundle.js: three.js and the loaders the explorer uses, as one classic script that defines window.THREE.
// The built file is kept in git, so deploying does not need this script. Run it only to change the three.js version:
//   npm i --no-save three@0.187.0 esbuild     (put the version you want; keep it the same as VERSION below)
//   node tools/build-three.mjs
// then copy node_modules/three/examples/jsm/libs/draco/{draco_decoder.js,draco_decoder.wasm,draco_wasm_wrapper.js} to public/lib/draco2/
// and compare pictures before and after with tools/shots.mjs.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const VERSION = '0.187.0';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let esbuild, installed;
try { esbuild = await import('esbuild'); installed = JSON.parse(readFileSync(join(root, 'node_modules', 'three', 'package.json'), 'utf8')).version; }
catch { console.error(`Run first:  npm i --no-save three@${VERSION} esbuild`); process.exit(1); }
if (installed !== VERSION) { console.error(`three ${installed} is installed, this script expects ${VERSION}. Install that one, or change VERSION here on purpose.`); process.exit(1); }

await esbuild.build({
  entryPoints: [join(root, 'tools', 'three', 'entry.js')], outfile: join(root, 'public', 'lib', 'three', 'three.bundle.js'),
  bundle: true, minify: true, format: 'iife', target: 'es2020', legalComments: 'none',
  // the Draco loader looks for its files next to itself; as a classic script, "itself" is this file
  define: { 'import.meta.url': '__threeUrl' },
  banner: { js: `/* three.js r${VERSION.split('.')[1]} with GLTFLoader and DRACOLoader. MIT License, Copyright 2010-2026 three.js authors. https://github.com/mrdoob/three.js\n   Built by tools/build-three.mjs from tools/three/entry.js. */\nvar __threeUrl=(document.currentScript&&document.currentScript.src)||location.href;` },
});
console.log(`built public/lib/three/three.bundle.js from three ${VERSION}`);
