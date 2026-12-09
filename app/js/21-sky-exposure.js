/* ================= SKY EXPOSURE, THE REAL MILKY WAY AND DEEP-SKY LIGHT AT TRUE SIZE =================
   One exposure value drives everything on the sky, so stars, the Milky Way and the galaxies keep their real brightness ratios:
   · Naked eye: stars to about magnitude 6.5, the Milky Way a pale band, Andromeda a small faint smudge. Faint light has no colour, as for the eye.
   · Camera and Long exposure: 5 and 20 times more light, in colour. Fainter stars appear and Andromeda grows to its full 3 degrees.
   The Milky Way is NASA's Deep Star Map 2020 (NASA/Goddard Space Flight Center Scientific Visualization Studio; Gaia DR2: ESA/Gaia/DPAC):
   the summed light of 1.7 billion measured stars, without the bright ones, which are drawn one by one above it.
   Deep-sky objects are drawn where they are, as large as they are and as bright as their catalogue magnitude says. Their shape is a
   model (bulge and disk, cluster, cloud or shell), not a photograph; axis ratio and position angle are real for the galaxies in DSO_SHAPE. */
const SKYX={mode:'eye',modes:{eye:{E:1,sat:0.3,name:'Naked eye',tip:'Naked eye: the sky as dark-adapted eyes see it from space'},camera:{E:5,sat:1,name:'Camera',tip:'Camera: 5 times more light, in colour'},long:{E:20,sat:1,name:'Long exposure',tip:'Long exposure: 20 times more light. Faint galaxies show their full size'}},order:['eye','camera','long']};
try{const m=localStorage.getItem('cl-skyx');if(SKYX.modes[m])SKYX.mode=m;}catch(e){}
function setSkyMode(m,quiet){if(!SKYX.modes[m])return;SKYX.mode=m;try{localStorage.setItem('cl-skyx',m);}catch(e){}
  const b=$('#bExposure');if(b){b.textContent='Sky: '+SKYX.modes[m].name;b.dataset.tip=b.textContent;b.classList.toggle('on',m!=='eye');}
  if(!quiet)toast(SKYX.modes[m].tip,2600);}
{const b=$('#bExposure');if(b)b.addEventListener('click',()=>setSkyMode(SKYX.order[(SKYX.order.indexOf(SKYX.mode)+1)%SKYX.order.length]));}
setSkyMode(SKYX.mode,true);U_SKYE.value=SKYX.modes[SKYX.mode].E;U_SKYSAT.value=SKYX.modes[SKYX.mode].sat;
// ---- the Milky Way: an inside-out sphere just behind the stars
const MWSKY={state:0,mesh:null,fade:{value:1},bias:{value:0},w:4096};
// ---- the dust within 1.25 kpc in 3D (Edenhofer et al. 2024, sampled by tools/data/dust3d.py), for the Interstellar view
// Galactic frame from this view's frame (the equatorial J2000 axes with y to the north celestial pole and z to RA 270 deg): the IAU rotation
const DUST3D={state:0,tex:{value:null},on:{value:0},cam:{value:new V3()},lo:{value:new V3(-1250,-1250,-400)},hi:{value:new V3(1250,1250,400)},dmax:{value:0},steps:{value:40},
  gal:{value:new THREE.Matrix3().set(-0.0548755604,-0.4838350155,0.8734370902, 0.4941094279,0.7469822445,0.4448296300, -0.8676661490,0.4559837762,0.1980763734)},_v:new V3()};
function loadDust3D(){if(DUST3D.state)return;DUST3D.state=1;
  Promise.all([fetch('data/dust3d.json').then(r=>{if(!r.ok)throw 0;return r.json();}),fetch('data/dust3d.bin').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer();})]).then(([m,b])=>{
    const t=new THREE.Data3DTexture(new Uint8Array(b),m.nx,m.ny,m.nz);t.format=THREE.RedFormat;t.type=THREE.UnsignedByteType;t.minFilter=t.magFilter=THREE.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;
    DUST3D.tex.value=t;DUST3D.lo.value.set(m.x[0],m.y[0],m.z[0]);DUST3D.hi.value.set(m.x[1],m.y[1],m.z[1]);DUST3D.dmax.value=m.dmax;DUST3D.state=2;}).catch(()=>{DUST3D.state=3;});}
// where the camera really is, in parsecs from the Sun in the Galactic frame (the view compresses distance: r = 20 log10(1 + ly))
function dustCam(){const p=camera.position,r=p.length();if(DUST3D.state!==2||r<1e-6){DUST3D.on.value=0;return;}
  const pc=(Math.pow(10,r/20)-1)/3.26156;DUST3D.on.value=pc>15?1:0;DUST3D.steps.value=quality==='ultra'?44:24;
  DUST3D.cam.value.copy(DUST3D._v.copy(p).multiplyScalar(pc/r).applyMatrix3(DUST3D.gal.value));}
function loadMilkyWay(){if(MWSKY.state)return;MWSKY.state=1;
  const big=(window.__uhdW||(quality==='ultra'&&matchMedia('(pointer:fine)').matches&&!matchMedia('(pointer:coarse)').matches))&&renderer.capabilities.maxTextureSize>=8192;
  new THREE.TextureLoader().load('tex/sky/milkyway_'+(big?'8k':'4k')+'.webp',t=>{
    t.wrapS=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
    // the file stores brightness to the power 1/2.4 so the faint parts keep their steps in 8 bits; 2.0 sets the bright star clouds of
    // Scutum and Sagittarius (about 21 magnitudes per square arcsecond) to a pale, clearly visible grey at the eye's exposure
    const m=new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{tM:{value:t},uExp:U_SKYE,uSat:U_SKYSAT,uFade:MWSKY.fade,uBias:MWSKY.bias},
      vertexShader:`varying vec2 vUv;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){vUv=vec2(1.-uv.x,uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
#include <logdepthbuf_vertex>
}`,
      fragmentShader:`uniform sampler2D tM;uniform float uExp,uSat,uFade,uBias;varying vec2 vUv;
#include <logdepthbuf_pars_fragment>
void main(){
#include <logdepthbuf_fragment>
vec3 c=pow(texture2D(tM,vUv,uBias).rgb,vec3(2.4))*2.0*uExp;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uSat)/(1.+l);
float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;
gl_FragColor=vec4(max(c*uFade+g*0.004,0.),1.);}`});
    m.extensions={fragDepth:true};
    // texture centre is right ascension 0 h, right ascension grows to the left: the sphere's own texture coordinates, mirrored
    MWSKY.mesh=new THREE.Mesh(new THREE.SphereGeometry(SKY.R*1.004,64,32),m);MWSKY.mesh.frustumCulled=false;MWSKY.mesh.layers.set(1);MWSKY.mesh.renderOrder=-6;realSky.add(MWSKY.mesh);MWSKY.w=t.image.width||4096;MWSKY.state=2;
    // the same map behind the nearby stars (the Interstellar view), in that view's own frame; its own stars are drawn in front
    // In that view you can fly hundreds of light-years from the Sun, so the nearby dust clouds that cut the band (the Great Rift,
    // Ophiuchus, Taurus, Orion...) must move: the band is dimmed by the dust between you and the sky that the Sun does not have in front
    // of it, and brightened where you have left the Sun's foreground dust behind (DUST3D, the Edenhofer et al. 2024 map).
    {const m2=new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
      uniforms:{tM:{value:t},uExp:U_SKYE,uSat:U_SKYSAT,uFade:{value:1},uBias:{value:0},uDust:DUST3D.tex,uDOn:DUST3D.on,uCam:DUST3D.cam,uGal:DUST3D.gal,uLo:DUST3D.lo,uHi:DUST3D.hi,uDmax:DUST3D.dmax,uSteps:DUST3D.steps},
      vertexShader:`varying vec2 vUv;varying vec3 vDir;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){vUv=vec2(1.-uv.x,uv.y);vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
#include <logdepthbuf_vertex>
}`,
      fragmentShader:`precision highp sampler3D;uniform sampler2D tM;uniform sampler3D uDust;uniform float uExp,uSat,uFade,uBias,uDOn,uDmax,uSteps;uniform vec3 uCam,uLo,uHi;uniform mat3 uGal;varying vec2 vUv;varying vec3 vDir;
#include <logdepthbuf_pars_fragment>
// optical depth in V (about 2.6 x the map's E per parsec) from o along d to the edge of the map, in parsecs
float tauV(vec3 o,vec3 d){vec3 inv=1./d,t0=(uLo-o)*inv,t1=(uHi-o)*inv,tn=min(t0,t1),tf=max(t0,t1);float a=max(max(max(tn.x,tn.y),tn.z),0.),b=min(min(tf.x,tf.y),tf.z);
 if(b<=a)return 0.;float ds=(b-a)/uSteps,s=0.,t=a+ds*0.5;for(int i=0;i<64;i++){if(float(i)>=uSteps)break;vec3 q=(o+d*t-uLo)/(uHi-uLo);float v=texture(uDust,q).r;s+=v*v;t+=ds;}
 return s*ds*uDmax*2.58;}
void main(){
#include <logdepthbuf_fragment>
vec3 c=pow(texture2D(tM,vUv,uBias).rgb,vec3(2.4))*2.0*uExp;
if(uDOn>0.5){vec3 d=normalize(uGal*normalize(vDir));float dt=tauV(uCam,d)-tauV(vec3(0.),d);c*=clamp(exp(-dt),0.06,2.6);}
float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uSat)/(1.+l);
float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;
gl_FragColor=vec4(max(c*uFade+g*0.004,0.),1.);}`});m2.extensions=m.extensions;
      MWSKY.hood=new THREE.Mesh(MWSKY.mesh.geometry,m2);MWSKY.hood.frustumCulled=false;MWSKY.hood.renderOrder=-6;MWSKY.hood.visible=false;scene.add(MWSKY.hood);}
  },undefined,()=>{MWSKY.state=3;console.warn('Milky Way map not loaded');});}
// ---- deep-sky light at true size
// galaxy: [minor/major axis ratio, position angle of the major axis in degrees from north through east, bulge strength]
const DSO_SHAPE={'M 31':[0.32,35,2.5],'M 33':[0.59,23,0.3],'M 110':[0.5,170,1],'M 32':[0.75,170,3],'M 81':[0.52,157,2.5],'M 82':[0.38,65,0.8],'M 101':[0.93,0,0.6],'M 51':[0.62,163,1.5],
  'M 104':[0.45,90,4],'M 83':[0.9,0,1.2],'M 106':[0.39,150,1.5],'M 63':[0.56,105,1.5],'M 64':[0.54,115,2],'M 65':[0.3,174,1.5],'M 66':[0.45,173,1.5],'M 74':[0.9,0,0.8],'M 77':[0.85,70,3],
  'M 87':[0.8,155,3],'M 94':[0.85,105,3],'NGC 253':[0.25,52,1],'NGC 55':[0.18,108,0.3],'NGC 300':[0.7,111,0.3],'NGC 4565':[0.13,136,1.5],'NGC 891':[0.19,22,1],'NGC 2403':[0.56,127,0.4],
  'NGC 5128':[0.78,35,3],'NGC 4631':[0.18,86,0.5],'NGC 7331':[0.36,171,2],'NGC 4945':[0.19,43,0.6],'NGC 6822':[0.87,5,0.2],'NGC 247':[0.32,174,0.3],'NGC 7793':[0.68,98,0.5],'NGC 2903':[0.48,17,1.5]};
const DSL={mesh:null,fade:{value:1},sol:{value:1}};
function buildDeepSkyLight(list){
  const TY={Gxy:0,GC:1,Neb:2,'OC+Neb':2,'':2,SNR:3,PN:3},COL={0:[1,.9,.76],1:[1,.92,.74],2:[1,.5,.6],3:[.5,1,.86]};
  const items=[];list.forEach(o=>{const ty=TY[o[2]];if(ty==null||!o[7]||o[3]==null)return;
    if(/Magellanic/.test(o[4]||''))return; // the Clouds are already in the Milky Way map, star by star
    const sh=ty===0?(DSO_SHAPE[o[5]]||DSO_SHAPE[o[6]]||[1,0,1.5]):[1,0,ty===2?3:1];
    const a0=o[7]/2,a=Math.max(a0,4),q=Math.max(sh[0],Math.min(1,4/a)),b=a*q; // semi-axes in arcminutes; nothing is drawn smaller than a few pixels
    // light under each profile for unit semi-axes (see the fragment shader), so the total matches the catalogue magnitude
    const integ=ty===0?TAU*(1/(3.2*3.2)+sh[2]/(18*18)):ty===1?0.183:ty===2?Math.PI/2.2+sh[2]*Math.PI/40:1.84;
    // 10800: an extended glow of 21 mag per square arcsecond shows as the same pale grey as the Milky Way. 250 square arcminutes is about the
    // patch of sky over which the dark-adapted eye adds light up, so that a compact object is no brighter than a star of its magnitude.
    const I=10800*Math.pow(10,-0.4*o[3])/(a*b*integ+250);
    items.push({o,ty,a,b,pa:sh[1]*DEG,k:sh[2],I});});
  const n=items.length,pos=new Float32Array(n*12),uv=new Float32Array(n*8),col=new Float32Array(n*12),par=new Float32Array(n*16),idx=new Uint16Array(n*6),R=SKY.R*0.9985,X=1.6,AM=Math.PI/10800;
  const N=new V3(),E=new V3(),A=new V3(),B=new V3(),P=new V3(),Y=new V3(0,1,0);
  items.forEach((it,i)=>{const o=it.o,d=catDir(o[0],o[1]),ra=o[0]*DEG;
    N.copy(Y).addScaledVector(d,-d.y).normalize();E.set(-Math.sin(ra),0,-Math.cos(ra));
    A.copy(N).multiplyScalar(Math.cos(it.pa)).addScaledVector(E,Math.sin(it.pa));B.copy(E).multiplyScalar(Math.cos(it.pa)).addScaledVector(N,-Math.sin(it.pa));
    const c=COL[it.ty];[[-1,-1],[1,-1],[1,1],[-1,1]].forEach((cn,j)=>{const v=i*4+j;
      P.copy(d).addScaledVector(A,cn[0]*X*it.a*AM).addScaledVector(B,cn[1]*X*it.b*AM).multiplyScalar(R);pos.set([P.x,P.y,P.z],v*3);
      uv.set([cn[0]*X,cn[1]*X],v*2);col.set(c,v*3);par.set([it.I,it.ty,it.k,it.ty===0?1:0],v*4);});
    idx.set([i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3],i*6);});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setAttribute('aCol',new THREE.BufferAttribute(col,3));g.setAttribute('aPar',new THREE.BufferAttribute(par,4));g.setIndex(new THREE.BufferAttribute(idx,1));
  const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uExp:U_SKYE,uSat:U_SKYSAT,uFade:DSL.fade,uSol:DSL.sol},
    vertexShader:`attribute vec3 aCol;attribute vec4 aPar;uniform float uSol;varying vec2 vP;varying vec3 vC;varying vec3 vPar;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){vP=uv;vC=aCol;vPar=aPar.xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
#include <logdepthbuf_vertex>
 if(aPar.w<0.5&&uSol<0.5)gl_Position=vec4(2.,2.,2.,1.); // clusters and nebulae lie inside the Milky Way: from another star they are elsewhere on the sky
}`,
    fragmentShader:`uniform float uExp,uSat,uFade;varying vec2 vP;varying vec3 vC;varying vec3 vPar;
#include <logdepthbuf_pars_fragment>
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
void main(){
#include <logdepthbuf_fragment>
float r=length(vP),t=vPar.y,p;
if(t<0.5)p=exp(-3.2*r)+vPar.z*exp(-18.*r);                       // galaxy: disk and bulge
else if(t<1.5)p=pow(1.+r*r/0.0324,-1.5);                          // globular cluster
else if(t<2.5)p=exp(-2.2*r*r)*(0.55+0.9*n2(vP*3.+vPar.x*91.))+vPar.z*exp(-40.*r*r); // gas cloud with a bright heart
else p=exp(-pow((r-0.55)/0.25,2.))+0.4*exp(-4.*r*r);              // shell: planetary nebula or supernova remnant
float I=vPar.x*p*uExp*smoothstep(1.6,1.15,r)*uFade;
vec3 c=mix(vec3(1.),vC,uSat)*I;gl_FragColor=vec4(c/(1.+I),1.);}`});
  m.extensions={fragDepth:true};DSL.mesh=new THREE.Mesh(g,m);DSL.mesh.frustumCulled=false;DSL.mesh.layers.set(1);DSL.mesh.renderOrder=-5;realSky.add(DSL.mesh);DSL.n=n;}
// ---- telescope zoom: narrows the field of view (50 degrees down to 0.15; from 5 degrees on, real sky photographs fill the view: 21c) and turns to the selected sky object
const SKYZ={i:0,fov:[50,16,5,1.5,0.5,0.15],name:['1\u00d7','3\u00d7','10\u00d7','33\u00d7','100\u00d7','333\u00d7']};
function skyLookAt(s){if(!s||!SKY.ready||!(s.type==='hyg'||s.type==='dso'||s.type==='con'))return false;
  const d=new V3();if(s.type==='con')d.copy(SKY.cons[s.key].o.position);else{const p=skyPt(s);d.set(p[0],p[1],p[2]);}
  d.normalize().applyQuaternion(realSky.quaternion);const th=Math.atan2(-d.x,-d.z);
  C.gTh=C.th+Math.atan2(Math.sin(th-C.th),Math.cos(th-C.th));C.gPh=clamp(Math.acos(clamp(-d.y,-1,1)),0.03,Math.PI-0.03);return true;}
function setSkyZoom(i,quiet){SKYZ.i=i;const b=$('#bZoom');if(b){b.textContent='Zoom: '+SKYZ.name[i];b.dataset.tip=b.textContent;b.classList.toggle('on',i>0);}
  const aimed=i>0&&skyLookAt(selected);if(!quiet)toast(i===0?'Normal view':'Magnified '+SKYZ.name[i]+(aimed?', turned to your selection':'. Select a star or deep-sky object and the view turns to it'),2600);}
{const b=$('#bZoom');if(b)b.addEventListener('click',()=>{if(CK.on||!SKY.on){toast('Zoom works in the free view inside a star system');return;}setSkyZoom((SKYZ.i+1)%SKYZ.fov.length);});}
// every frame: ease the exposure to the chosen mode and fade the faint light in daylight or when the eye is dazzled
function skyxTick(on,ad,day){
  skyfTick(performance.now());
  if(!CK.on){if(!on&&SKYZ.i)setSkyZoom(0,true);const zf=SKYF.on&&SKYF.stage===0?SKYF.fov:SKYZ.fov[SKYZ.i];if(camera.fov!==zf){camera.fov*=Math.pow(zf/camera.fov,0.1);if(Math.abs(camera.fov-zf)<0.02)camera.fov=zf;camera.updateProjectionMatrix();}}const M=SKYF.on&&SKYF.stage===0?SKYX.modes.long:SKYX.modes[SKYX.mode];U_SKYE.value*=Math.pow(M.E/U_SKYE.value,0.07);if(Math.abs(U_SKYE.value-M.E)<M.E*0.002)U_SKYE.value=M.E;U_SKYSAT.value+=(M.sat-U_SKYSAT.value)*0.07;
  {const hd=tier==='neighborhood'&&!CK.on;if(hd&&!MWSKY.state&&!window.__intro)loadMilkyWay();if(hd&&!DUST3D.state&&!window.__intro)loadDust3D();if(hd)dustCam();if(MWSKY.hood){MWSKY.hood.visible=hd;if(hd)MWSKY.hood.position.copy(camera.position);}}
  if(tier==='universe'&&!SURVEY.state&&!window.__intro)loadSurvey();
  if(!on)return;if(!MWSKY.state&&!window.__intro)loadMilkyWay();
  // magnified beyond the map's own sharpness, the map is shown smoothed: a soft glow instead of enlarged pixels
  {const mag=((renderer.domElement.height||innerHeight)/camera.fov)/(MWSKY.w/360);const l=Math.log2(Math.max(mag,1));MWSKY.bias.value=l+Math.min(4.5,l*1.15);}
  const f=(1-day)*(1-0.97*ad);MWSKY.fade.value=f;DSL.fade.value=f;DSL.sol.value=active==='sol'?1:0;}
function updateRealSky(ad,day){if(!SKY.ready)return;const on=tier==='solar'||tier==='exo'||tier==='surface';SKY.on=on;realSky.visible=on;skyxTick(on,ad,day);if(!on)return;
  if(!GAIA.state)loadGaia();
  if(SKY.host!==active)buildRealSky();realSky.position.copy(camera.position);realSky.scale.setScalar(TS?1e5:1);
  const zo=skyZoomTick(day),pr=renderer.getPixelRatio(),u=SKY.pts.material.uniforms;u.uPR.value=pr;u.uFade.value=(1-day)*(1-0.92*zo);MWSKY.fade.value*=1-zo;DSL.fade.value*=1-zo;u.uAd.value=ad;
  const map=!CK.on;SKY.lines.visible=map&&LF.constellations!==false&&day<0.5&&active==='sol';SKY.dpts.visible=map&&LF.deepsky!==false&&active==='sol'&&day<0.5;SKY.dpts.material.uniforms.uPR.value=pr;
  const okv=map&&day<0.5,ci=okv?conOf(selected):-1,one=okv&&selected&&(selected.type==='hyg'||selected.type==='dso')&&(selected.type!=='dso'||active==='sol');
  const key=ci>=0?ci+'@'+SKY.host:one?selected.type+selected.key+'@'+SKY.host:null;
  if(key!==SKY.hiKey){SKY.hiKey=key;SKY.hi.material.opacity=0;SKY.hin.material.opacity=0;if(ci>=0){drawConHi(ci);SKY.hin.material.size=15;}
    else if(one){const p=skyPt(selected),N=SKY.hin.geometry.attributes.position.array;N[0]=p[0]*0.999;N[1]=p[1]*0.999;N[2]=p[2]*0.999;SKY.hin.geometry.setDrawRange(0,1);SKY.hin.geometry.attributes.position.needsUpdate=true;SKY.hi.geometry.setDrawRange(0,0);SKY.hin.material.size=34;}}
  const tgt=(ci>=0||one)?1:0,e=0.08;SKY.hi.material.opacity+=(tgt*0.95-SKY.hi.material.opacity)*e;SKY.hin.material.opacity+=(tgt*0.9-SKY.hin.material.opacity)*e;SKY.hi.visible=SKY.hi.material.opacity>0.01;SKY.hin.visible=SKY.hin.material.opacity>0.01;if(one)SKY.hin.material.opacity*=0.75+0.25*Math.sin(performance.now()/420);
  SKY.cons.forEach((c,i)=>{if(c.L&&c.L.el)c.L.el.classList.toggle('sel',i===ci);});}
// a click on empty sky picks the nearest catalogued star or deep-sky object
function skyPickAt(x,y){if(!SKY.on||CK.on)return false;const sc=realSky.scale.x,v=new V3();let best=null,bd=14;
  const test=(px,py,pz,pk,w)=>{v.set(px*sc,py*sc,pz*sc).applyQuaternion(realSky.quaternion).add(realSky.position).project(camera);if(v.z>1)return;const d=Math.hypot((v.x+1)/2*innerWidth-x,(1-v.y)/2*innerHeight-y)+w;if(d<bd){bd=d;best=pk;}};
  const P=SKY.pts.geometry.attributes.position.array;Object.keys(SKY.st.info).forEach(k=>{const i=+k;test(P[i*3],P[i*3+1],P[i*3+2],{type:'hyg',key:i},SKY.st.mag[i]/100*0.6);});
  if(SKY.dpts.visible)SKY.dso.forEach((o,i)=>test(o.d.x,o.d.y,o.d.z,{type:'dso',key:i},2));
  if(best){select(best);return true;}return false;}
function conStats(ci){const c=SKY.cons[ci],st=SKY.st;let best=-1,nNamed=0;Object.keys(st.info).forEach(k=>{const i=+k,f=st.info[i];if(f[4]!==c.a)return;if(f[0])nNamed++;if(best<0||st.mag[i]<st.mag[best])best=i;});
  const ds=SKY.dso.filter(o=>o[8]===c.a),ms=ds.filter(o=>o[5]&&o[5][0]==='M').map(o=>o[5].replace(' ',''));const hs={};c.l.forEach(l=>l.forEach(h=>hs[h]=1));return{c,best,nNamed,ds,ms,fig:Object.keys(hs).length};}
function skyCard(s){if(s.type==='con'){const S=conStats(s.key),c=S.c;return{name:c.n,cls:'Constellation'+(c.e&&c.e!==c.n?' · the '+c.e:''),color:'#ffffff',
    desc:'One of the 88 official constellations. Its figure is drawn in white. The stars only line up from near the Sun: they lie at very different distances.'};}
  if(s.type==='hyg'){const st=SKY.st,i=s.key,f=st.info[i]||['','','',0,''],c=bvRGB(st.ci[i]/100);
    return{name:skyName(i),cls:'Star'+(f[2]?' · '+f[2]:'')+(f[4]?' · in '+(SKY.conName[f[4]]||f[4]):''),color:'rgb('+c.slice(0,3).map(x=>Math.round(x*255)).join(',')+')',
      desc:(f[0]&&f[1]?'Also catalogued as '+f[1]+'. ':'')+'A real star from the HYG catalogue, shown where it lies in the sky of this system. It glows white in the sky.'};}
  const o=SKY.dso[s.key],c=DSO_C[o[2]]||[.85,.85,.9];return{name:dsoName(o),cls:(DSO_T[o[2]]||'Deep-sky object')+(o[5]?' · '+o[5]:''),color:'rgb('+c.map(x=>Math.round(x*255)).join(',')+')',
    desc:'A deep-sky object from the Messier and NGC/IC catalogues, marked where it lies in Earth’s sky. It glows white in the sky.'};}
function skyTele(s){if(s.type==='con'){const S=conStats(s.key);setMetrics([['ABBREVIATION',S.c.a,'official'],['BRIGHTEST STAR',S.best>=0?skyName(S.best):'—',S.best>=0?'magnitude '+(SKY.st.mag[S.best]/100).toFixed(2):''],['STARS IN THE FIGURE',String(S.fig),S.nNamed+' with proper names'],['DEEP-SKY OBJECTS',String(S.ds.length),S.ms.length?S.ms.length+' Messier':'']]);return;}
  if(s.type==='hyg'){const st=SKY.st,i=s.key,f=st.info[i]||['','','',0,''],d=st.dist[i]/10,m=st.mag[i]/100;
    setMetrics([['APPARENT MAGNITUDE',m.toFixed(2),m<=6.5?'visible to the naked eye':'needs binoculars'],['DISTANCE',d?fmt(d*3.26156,d*3.26156<100?1:0)+' ly':'unknown',d?fmt(d,1)+' pc':''],['SPECTRAL TYPE',f[2]||'—',''],['CONSTELLATION',f[4]?(SKY.conName[f[4]]||f[4]):'—',f[4]||'']]);}
  else{const o=SKY.dso[s.key];setMetrics([['TYPE',DSO_T[o[2]]||o[2]||'—',''],['MAGNITUDE',o[3]!=null?o[3].toFixed(1):'—',o[3]!=null&&o[3]<=6?'naked eye in a dark sky':o[3]!=null&&o[3]<=9?'binoculars':'telescope'],['APPARENT SIZE',o[7]?fmt(o[7],o[7]<10?1:0)+' arcmin':'—',o[7]?fmt(o[7]/30,1)+' × the full Moon':''],['CONSTELLATION',o[8]?(SKY.conName[o[8]]||o[8]):'—',o[8]||'']]);}}
function skyRows(s){const r=[];if(s.type==='con'){const S=conStats(s.key),c=S.c;if(c.e)r.push(['Meaning',c.e]);if(S.ms.length)r.push(['Messier objects',S.ms.join(', ')]);
    const st=SKY.st,bs=Object.keys(st.info).map(Number).filter(i=>st.info[i][4]===c.a&&st.info[i][0]).sort((a,b)=>st.mag[a]-st.mag[b]).slice(0,8);if(bs.length)r.push(['Named stars',bs.map(skyName).join(', ')]);r.push(['Source','Stellarium modern sky culture · HYG v4.1']);return r;}
  if(s.type==='hyg'){const st=SKY.st,i=s.key,f=st.info[i]||['','','',0,''],d=st.dist[i]/10,m=st.mag[i]/100,bv=st.ci[i]/100;
    r.push(['Right ascension',raStr(st.ra[i]/1000/15)+' (J2000)'],['Declination',decStr(st.dec[i]/1000)]);
    if(d){const M=m-5*Math.log10(d/10),L=Math.pow(10,(4.83-M)/2.5);r.push(['Absolute magnitude',M.toFixed(2)+' (visual)'],['Luminosity',(L<0.01?L.toExponential(1):fmt(L,L<10?2:0))+' × Sun (visible light)'],['Light left it',fmt(d*3.26156,d*3.26156<100?1:0)+' years ago']);}
    r.push(['Colour index (B−V)',bv.toFixed(2)],['Surface temperature','≈ '+fmt(Math.round(bvRGB(bv)[3]/50)*50)+' K (from its colour)']);
    if(f[1])r.push(['Designation',f[1]]);if(st.hip[i])r.push(['Hipparcos',''+'HIP '+st.hip[i]]);if(f[3])r.push(['Henry Draper','HD '+f[3]]);r.push(['Source','HYG v4.1']);}
  else{const o=SKY.dso[s.key];r.push(['Right ascension',raStr(o[0]/15)+' (J2000)'],['Declination',decStr(o[1])]);if(o[5])r.push(['Catalogue',o[5]]);if(o[6])r.push(['Also known as',o[6]]);if(o[4])r.push(['Name',o[4]]);r.push(['Source','NGC/IC project, Messier list']);}
  return r;}
loadRealSky();
(()=>{const inp=$('#search'),res=$('#results');let hits=[],hi=0;
  const draw=()=>{if(!inp.value.trim()){res.hidden=true;return;}res.hidden=false;
    res.innerHTML=hits.length?hits.map((h,i)=>`<button type="button" role="option" data-i="${i}" class="${i===hi?'hi':''}"><span>${h.n}</span><span class="rs">${h.sub}</span></button>`).join(''):'<div class="none">No match. Try a star name like “Kepler-452” or “51 Peg”.</div>';};
  const go=h=>{inp.value='';res.hidden=true;inp.blur();goFocus(h.v);};
  inp.addEventListener('input',()=>{const q=inp.value.toLowerCase().replace(/[^a-z0-9]/g,'');if(!q){hits=[];draw();return;}
    const sc=[];for(const e of SEARCH){const i=e.k.indexOf(q);if(i<0)continue;sc.push([(i===0?0:1)*1000+e.k.length,e]);}
    sc.sort((a,b)=>a[0]-b[0]);hits=sc.slice(0,9).map(x=>x[1]);hi=0;draw();});
  inp.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){hi=Math.min(hi+1,hits.length-1);draw();e.preventDefault();}else if(e.key==='ArrowUp'){hi=Math.max(hi-1,0);draw();e.preventDefault();}
    else if(e.key==='Enter'&&hits[hi])go(hits[hi]);else if(e.key==='Escape'){inp.value='';res.hidden=true;}});
  res.addEventListener('mousedown',e=>{const b=e.target.closest('[data-i]');if(b){e.preventDefault();go(hits[+b.dataset.i]);}});
  inp.addEventListener('blur',()=>setTimeout(()=>res.hidden=true,150));
})();
(()=>{const hold=(el,f)=>{let t=0;const step=()=>{if(!fading)zoomBy(f,140);};
    el.addEventListener('pointerdown',e=>{e.preventDefault();step();clearInterval(t);t=setInterval(step,90);});
    ['pointerup','pointerleave','pointercancel'].forEach(ev=>el.addEventListener(ev,()=>clearInterval(t)));
    el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();step();}});};
  hold($('#zIn'),0.8);hold($('#zOut'),1.25);
  addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT')return;if(e.key==='+'||e.key==='=')zoomBy(0.8,140);if(e.key==='-'||e.key==='_')zoomBy(1.25,140);});})();

await yieldUI();
