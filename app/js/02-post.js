/* ================= BLOOM ================= */
let rtMain=null,bloom=null;
// High dynamic range: on desktops the picture is kept in 16-bit floating point until the last step, so light brighter than white is not
// cut off when it is drawn. Bright stars and the Sun then glare in proportion to their real brightness, and highlights roll off smoothly.
// Phones and browsers without floating-point targets keep the 8-bit picture. Add ?hdr=0 or ?hdr=1 to the address to force either.
const HDR={on:false};
function bloomOn(){return quality==='ultra'&&!!THREE.UnrealBloomPass;}
function ensureBloom(){if(!bloomOn())return false;const v=renderer.getDrawingBufferSize(new THREE.Vector2());
  if(!rtMain){const RT=renderer.capabilities.isWebGL2&&THREE.WebGLMultisampleRenderTarget?THREE.WebGLMultisampleRenderTarget:THREE.WebGLRenderTarget;HDR.on=!!(renderer.capabilities.isWebGL2&&renderer.extensions.get('EXT_color_buffer_float'))&&!/[?&]hdr=0/.test(location.search)&&(/[?&]hdr=1/.test(location.search)||!!window.__uhdW||(matchMedia('(pointer:fine)').matches&&!matchMedia('(pointer:coarse)').matches));
    rtMain=new RT(v.x,v.y,{format:THREE.RGBAFormat,type:HDR.on?THREE.HalfFloatType:THREE.UnsignedByteType});
    bloom=new THREE.UnrealBloomPass(new THREE.Vector2(v.x,v.y),0.55,0.42,0.72);bloom.renderToScreen=false;rtMain.userData={w:v.x,h:v.y};
    if(HDR.on){[bloom.renderTargetBright].concat(bloom.renderTargetsHorizontal,bloom.renderTargetsVertical).forEach(r=>{r.texture.type=THREE.HalfFloatType;});
      // the glow takes light above white into account, but gently: up to uCap times white. In a star system that is 3, so bright stars and the Sun
      // glare more than faint ones; the galaxy and universe views, tuned for the 8-bit picture, keep 1 and so their look
      bloom.highPassUniforms.uCap={value:3};
      bloom.materialHighPassFilter.fragmentShader=`uniform sampler2D tDiffuse;uniform vec3 defaultColor;uniform float defaultOpacity,luminosityThreshold,smoothWidth,uCap;varying vec2 vUv;
void main(){vec4 texel=texture2D(tDiffuse,vUv);texel.rgb=max(texel.rgb,0.);float v=dot(texel.rgb,vec3(0.299,0.587,0.114));
 if(v>1.)texel.rgb*=(1.+(uCap-1.)*(1.-exp(-(v-1.)/max(uCap-1.,0.001))))/v;
 float alpha=smoothstep(luminosityThreshold,luminosityThreshold+smoothWidth,v);gl_FragColor=mix(vec4(defaultColor,defaultOpacity),texel,alpha);}`;bloom.materialHighPassFilter.needsUpdate=true;}
    POST.uniforms.uHDR.value=HDR.on?1:0;}
  if(rtMain.userData.w!==v.x||rtMain.userData.h!==v.y){rtMain.setSize(v.x,v.y);bloom.setSize(v.x,v.y);rtMain.userData={w:v.x,h:v.y};}
  return true;}
const POST=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tD:{value:null},uRes:{value:new THREE.Vector2(1,1)},uT:{value:0},uVig:{value:1},uCA:{value:1},uHDR:{value:0}},
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`uniform sampler2D tD;uniform vec2 uRes;uniform float uT,uVig,uCA,uHDR;varying vec2 vUv;
vec3 aces(vec3 x){return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.,1.);}
void main(){vec2 c=vUv-0.5;float r2=dot(c,c);vec2 off=c*r2*0.010*uCA;
 vec3 col=max(vec3(texture2D(tD,vUv+off).r,texture2D(tD,vUv).g,texture2D(tD,vUv-off).b),0.);
 float l0=dot(col,vec3(.2126,.7152,.0722));float l1=mix(l0,aces(vec3(l0*1.3)).x,0.55);col*=l1/max(l0,1e-4);
 float l=dot(col,vec3(.2126,.7152,.0722));col=max(mix(vec3(l),col,1.08),0.);
 if(uHDR>0.5){ // light above white: the brightest channel rolls off toward 1 keeping the hue, and the very brightest turns white, as film and eyes do
  float m=max(col.r,max(col.g,col.b));if(m>0.82){float m2=0.82+0.18*(1.-exp(-(m-0.82)/0.18));vec3 pc=mix(col,0.82+0.18*(1.-exp(-(col-0.82)/0.18)),step(0.82,col));col=mix(pc,col*m2/m,0.3);}}
 col=min(col,1.);
 col*=mix(1.,smoothstep(1.0,0.2,r2*1.7),0.32*uVig);
 float g=fract(sin(dot(floor(vUv*uRes)+fract(uT*7.)*91.,vec2(12.9898,78.233)))*43758.5453)-.5;col+=g*0.011;
 gl_FragColor=vec4(col,1.);}`});
const G_EXP={value:1};
const postScene=new THREE.Scene(),postCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
{const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),POST);q.frustumCulled=false;postScene.add(q);}
function postRender(t){POST.uniforms.tD.value=rtMain.texture;POST.uniforms.uRes.value.set(rtMain.userData.w,rtMain.userData.h);POST.uniforms.uT.value=t;
  POST.uniforms.uCA.value=CK.on?0.35:1;renderer.setRenderTarget(null);const ac=renderer.autoClear;renderer.autoClear=true;renderer.render(postScene,postCam);renderer.autoClear=ac;}
