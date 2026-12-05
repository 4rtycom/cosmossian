// three.js with the add-ons the explorer uses, as one classic script that defines window.THREE.
// Built by tools/build-three.mjs; see README "three.js".
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

// The explorer was tuned on three.js r128. These four settings keep its colours and lighting as they were.
// 1. No colour management: hex colours are used as written and the picture is not re-encoded.
T.ColorManagement.enabled = false;
// 2. Light strength in the old units. Since r155 a light of the same number is 3.14 times dimmer; the old behaviour multiplied by pi.
Object.defineProperty(T.Light.prototype, 'intensity', { get() { return this._legacyIntensity * Math.PI; }, set(v) { this._legacyIntensity = v; } });
// 3. Point lights fade with distance by the old rule (a smooth fall to zero at the light's range).
{
  const k = 'lights_pars_begin', re = /float getDistanceAttenuation\([^)]*\)\s*\{[\s\S]*?\n\}/;
  if (!re.test(T.ShaderChunk[k])) throw new Error('three.js: getDistanceAttenuation not found');
  T.ShaderChunk[k] = T.ShaderChunk[k].replace(re, `float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	if ( cutoffDistance > 0.0 && decayExponent > 0.0 ) return pow( saturate( - lightDistance / cutoffDistance + 1.0 ), decayExponent );
	return 1.0;
}`);
}
// 4. Names that were removed.
class WebGLMultisampleRenderTarget extends T.WebGLRenderTarget { constructor(w, h, o = {}) { super(w, h, Object.assign({ samples: 4 }, o)); } }
const sRGBEncoding = 3001, LinearEncoding = 3000;
Object.defineProperty(T.Texture.prototype, 'encoding', {
  get() { return this.colorSpace === T.SRGBColorSpace ? sRGBEncoding : LinearEncoding; },
  set(v) { this.colorSpace = v === sRGBEncoding ? T.SRGBColorSpace : T.NoColorSpace; } });

window.THREE = Object.assign({}, T, { GLTFLoader, DRACOLoader, WebGLMultisampleRenderTarget, sRGBEncoding, LinearEncoding, LuminanceFormat: T.RedFormat });
