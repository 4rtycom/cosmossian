/* ================= REAL-DATA LAYERS =================
   Small bodies (asteroids, comets, dwarf planets, interstellar visitors), meteor showers along Earth's orbit,
   every tracked object in Earth orbit (satellites, rocket bodies, debris) and every catalogued meteorite landing. */
const jsonBlock=id=>{try{return JSON.parse(document.getElementById(id).textContent);}catch(e){return null;}};
const b64bytes=str=>{const b=atob(str),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;};
const KGAUSS=0.01720209895;
// heliocentric ecliptic position (AU) from perihelion distance, eccentricity and time of perihelion: ellipse, parabola or hyperbola
function sbPos(o,jd,out){const q=o[2],e=o[3],dt=jd-o[7];let r,nu;
  if(e<0.999){const a=q/(1-e),n=KGAUSS/Math.pow(a,1.5);let M=(n*dt)%TAU;if(M>Math.PI)M-=TAU;if(M<-Math.PI)M+=TAU;
    let E=e<0.8?M:(M<0?-Math.PI:Math.PI);for(let k=0;k<50;k++){const d=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));E-=d;if(Math.abs(d)<1e-11)break;}
    r=a*(1-e*Math.cos(E));nu=2*Math.atan2(Math.sqrt(1+e)*Math.sin(E/2),Math.sqrt(1-e)*Math.cos(E/2));}
  else if(e>1.001){const a=q/(e-1),n=KGAUSS/Math.pow(a,1.5),M=n*dt;let H=Math.asinh(M/e);for(let k=0;k<60;k++){const d=(e*Math.sinh(H)-H-M)/(e*Math.cosh(H)-1);H-=d;if(Math.abs(d)<1e-11)break;}
    r=a*(e*Math.cosh(H)-1);nu=2*Math.atan2(Math.sqrt(e+1)*Math.sinh(H/2),Math.sqrt(e-1)*Math.cosh(H/2));}
  else{const A=3*KGAUSS*dt/(2*Math.SQRT2*Math.pow(q,1.5)),Y=Math.cbrt(A+Math.sqrt(A*A+1)),t=Y-1/Y;nu=2*Math.atan(t);r=q*(1+t*t);}
  return sbXYZ(o,r,nu,out);}
function sbXYZ(o,r,nu,out){const i=o[4]*DEG,O=o[5]*DEG,u=o[6]*DEG+nu,cu=Math.cos(u),su=Math.sin(u),cO=Math.cos(O),sO=Math.sin(O),ci=Math.cos(i);
  return out.set(r*(cO*cu-sO*su*ci),r*(sO*cu+cO*su*ci),r*su*Math.sin(i));}
// Sun-grazing comet fragments (the SOHO/Kreutz family, perihelion inside 0.05 AU) burn up at the Sun: they are not drawn sailing on afterwards
const SB=(jsonBlock('smallbodies')||[]).filter(o=>!(o[12]==='live'&&o[1]==='comet'&&o[2]<0.05));
const SBT={asteroid:'Asteroid',comet:'Comet','dwarf planet':'Dwarf planet',cubewano:'Kuiper-belt object',plutino:'Kuiper-belt object (plutino)','scattered disc object':'Scattered-disc object',sednoid:'Sednoid · far beyond Neptune','interstellar object':'Interstellar visitor'};
const SBC={asteroid:[.80,.74,.62],comet:[.50,.90,1.0],'interstellar object':[1.0,.45,1.0]};
const sbName=o=>o[0].replace(/ \(\d{4}\)$/,'');
const sbGeo=new THREE.BufferGeometry();
{const n=SB.length,col=new Float32Array(n*3);SB.forEach((o,i)=>{const c=SBC[o[1]]||[1.0,.72,.82];col.set(c,i*3);});
 sbGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));sbGeo.setAttribute('color',new THREE.BufferAttribute(col,3));}
const sbPts=new THREE.Points(sbGeo,new THREE.PointsMaterial({size:7,sizeAttenuation:false,map:TEX_GLOW,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
sbPts.frustumCulled=false;sbPts.visible=false;sbGeo.boundingSphere=new THREE.Sphere(new V3(),1e12);solar.add(sbPts);
const sbOrbit=new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({length:361},()=>new V3())),new THREE.LineBasicMaterial({color:0xffaa00,transparent:true,opacity:.55}));sbOrbit.frustumCulled=false;sbOrbit.visible=false;solar.add(sbOrbit);
const SB_FAMOUS=/^(1|2|3|4|5|6|7|10|15|16|21|52|216|87|243|253|433|511|588|624|704|951|1036|1221|1862|2060|2062|2867|3200|4179|5535|9969|10199|25143|65803|99942|101955|162173) |^(1P|2P|9P|12P|13P|17P|19P|21P|46P|55P|67P|73P|81P|96P|103P|109P)\/|Hale-Bopp|NEOWISE|Hyakutake|Tsuchinshan|Borisov|Oumuamua|3I\//;
const sbAnchors=[];
SB.forEach((o,i)=>{if(o[1]==='asteroid'||o[1]==='comet'){if(!SB_FAMOUS.test(o[0]))return;}
  if(o[12]==='live'&&!(o[8]<6.5))return;const a=new THREE.Object3D();solar.add(a);const L=addLabel(sbName(o),a,o[1]==='comet'?'moon':'body',()=>sbPts.visible&&tier==='solar'&&(C.alt<200||o[1]!=='asteroid'),'','smallbodies');L.pick={type:'sb',key:i};sbAnchors.push([i,a]);});
const _sbv=new V3(),_sbd=new V3();
function updateSmallBodies(){
  const on=solar.visible&&(tier==='solar'||tier==='surface')&&LF.smallbodies!==false&&SB.length>0;sbPts.visible=on;
  sbOrbit.visible=on&&!TS&&orbitsOn&&!CK.on&&!!selected&&selected.type==='sb';if(!on)return;
  const P=sbGeo.attributes.position.array;
  for(let i=0;i<SB.length;i++){sbPos(SB[i],simJD,_sbv);
    if(TS){P[i*3]=(_sbv.x*AU_KM-CK.posKm.x)/KMU;P[i*3+1]=(_sbv.z*AU_KM-CK.posKm.y)/KMU;P[i*3+2]=(-_sbv.y*AU_KM-CK.posKm.z)/KMU;}
    else{distMap(_sbv.x,_sbv.y,_sbv.z,_sbd);P[i*3]=_sbd.x;P[i*3+1]=_sbd.y;P[i*3+2]=_sbd.z;}}
  sbGeo.attributes.position.needsUpdate=true;
  {const C=sbGeo.attributes.color.array;if(!sbGeo.userData.base)sbGeo.userData.base=C.slice();const B=sbGeo.userData.base;
    if(TS){sbPts.material.size=3;for(let i=0;i<SB.length;i++){sbPos(SB[i],simJD,_sbv);const r=Math.max(Math.hypot(_sbv.x,_sbv.y,_sbv.z),1e-3),d=Math.max(Math.hypot(P[i*3],P[i*3+1],P[i*3+2])*KMU/AU_KM,1e-7);
        const H=isFinite(+SB[i][8])?+SB[i][8]:12,mag=H+5*Math.log10(r*d),k=clamp((6.8-mag)/5,0,1); // fainter than the eye can see: not drawn
        C[i*3]=B[i*3]*k*0.6+0.4*k;C[i*3+1]=B[i*3+1]*k*0.6+0.4*k;C[i*3+2]=B[i*3+2]*k*0.6+0.4*k;}sbGeo.userData.dim=true;sbGeo.attributes.color.needsUpdate=true;}
    else if(sbGeo.userData.dim){C.set(B);sbPts.material.size=7;sbGeo.userData.dim=false;sbGeo.attributes.color.needsUpdate=true;}}
  sbAnchors.forEach(([i,a])=>a.position.set(P[i*3],P[i*3+1],P[i*3+2]));}
function sbOrbitLine(o){const q=o[2],e=o[3],p=q*(1+e),pos=sbOrbit.geometry.attributes.position;
  const lim=e<1?Math.PI:Math.acos(clamp((p/400-1)/e,-1,1))*0.999;
  for(let k=0;k<=360;k++){const nu=-lim+2*lim*k/360,r=p/(1+e*Math.cos(nu));sbXYZ(o,r,nu,_sbv);distMap(_sbv.x,_sbv.y,_sbv.z,_sbd);pos.setXYZ(k,_sbd.x,_sbd.y,_sbd.z);}
  pos.needsUpdate=true;}
const jdDate=jd=>new Date((jd-2440587.5)*86400000).toISOString().slice(0,10);
function sbInfo(i){const o=SB[i],q=o[2],e=o[3],a=e<1?q/(1-e):0,P=a?Math.pow(a,1.5):0,type=SBT[o[1]]||o[1];
  const disc=o[11]?('Discovered in '+o[11]+(o[10]?' by '+o[10]:'')+'. '):'';
  const orbit=e<0.999?`Orbits the Sun every ${P<2?fmt(P*365.25,0)+' days':fmt(P,P<100?1:0)+' years'}, between ${fmt(q,2)} and ${fmt(a*(1+e),a*(1+e)<100?2:0)} AU, tilted ${fmt(o[4],1)}° to the plane of the planets.`
    :`On an open path that never returns: closest to the Sun (${fmt(q,2)} AU) on ${jdDate(o[7])}.`;
  const peri=o[1]==='comet'&&e<0.999?` Perihelion: ${jdDate(o[7])}.`:'';
  return{name:sbName(o),cls:type,color:o[1]==='comet'?'#7fe3ff':o[1]==='asteroid'?'#d8c8a8':'#ffb8d0',desc:disc+orbit+peri+' Position computed from its published orbital elements.'};}
function sbTele(i){const o=SB[i],e=o[3],a=e<1?o[2]/(1-e):0,P=a?Math.pow(a,1.5):0;sbPos(o,simJD,_sbv);const r=_sbv.length();const eh=bodies.earth.h||helio(bodies.earth,simJD);const d=Math.hypot(_sbv.x-eh.x,_sbv.y-eh.y,_sbv.z-eh.z);
  setMetrics([['FROM THE SUN',fmt(r,r<10?3:1)+' AU','now'],['FROM EARTH',fmt(d,d<10?3:1)+' AU',fmt(d*AU_KM/1e6,d<1?2:0)+' M km now'],['ORBIT PERIOD',P?(P<2?fmt(P*365.25,0)+' days':fmt(P,P<100?2:0)+' yr'):'none','e = '+fmt(e,3)],
    [o[9]?'DIAMETER':'BRIGHTNESS',o[9]?fmt(o[9]*2,o[9]<5?1:0)+' km':'H = '+o[8],o[9]?'':'absolute magnitude']]);}
// NASA's own shape models (NASA 3D Resources, public domain) for the asteroids that spacecraft have mapped; they take over from the
// dot when the camera comes close. Everything else keeps its dot (nothing is known of its true shape).
const SB_DWARF=[[/ Pluto$/,{tex:'tex/pluto.jpg',moon:'tex/charon.jpg'}],[/ Ceres$/,{col:[.46,.43,.40],cr:1}],[/ Eris$/,{col:[.88,.88,.86]}],[/ Haumea$/,{col:[.92,.92,.95],sc:[1,.72,.5]}],[/ Makemake$/,{col:[.72,.45,.34]}],
  [/ Gonggong$/,{col:[.58,.28,.22]}],[/ Quaoar$/,{col:[.58,.34,.26]}],[/ Sedna$/,{col:[.62,.22,.15]}],[/ Orcus$/,{col:[.55,.55,.57],cr:1}],[/ (Salacia|Varda|Varuna|Huya|2002 MS4|2002 UX25|2003 AZ84|G!kun\|\|'homdima)$/,{col:[.48,.38,.34]}]];
const SB_MODEL=[[/^101955 /,'bennu'],[/^433 /,'eros'],[/^25143 /,'itokawa'],[/^4 /,'vesta'],[/^216 /,'kleopatra']],SB_MR=0.01;
const SBM=(()=>{const map={},list=[];
  sbAnchors.forEach(([i,a])=>{const f=(SB_MODEL.find(m=>m[0].test(SB[i][0]))||[])[1],dw=(SB_DWARF.find(m=>m[0].test(SB[i][0]))||[])[1];if(!f&&!dw)return;
    const it={i,f:f||'sph'+i,dw,a,m:null,ms:0,name:sbName(SB[i])};it.F={key:'sb:'+i,kind:'craft',name:it.name,pivot:a,tilt:a,spin:0,R:SB_MR,Rkm:1,parent:null,moons:[]};map[i]=it;list.push(it);});
  const script=src=>new Promise((res,rej)=>{if(document.querySelector('script[data-src="'+src+'"]'))return res();const e=document.createElement('script');e.dataset.src=src;e.src=src;e.onload=res;e.onerror=()=>rej(new Error(src));document.head.appendChild(e);});
  // dwarf planets: a globe. Pluto wears New Horizons' map; the others have never been mapped, so their globes only carry the
  // colour they are known to have (a generated surface, not a photograph).
  function paint(d,seed){const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');const col=d.col;
    g.fillStyle=`rgb(${col.map(v=>v*255|0)})`;g.fillRect(0,0,512,256);let r=seed*9301+49297;const R=()=>(r=(r*9301+49297)%233280)/233280;
    for(let n=0;n<700;n++){const x=R()*512,y=R()*256,rad=3+R()*28,l=R()<.5?255:0;g.fillStyle=`rgba(${l},${l},${l},${.02+R()*.045})`;g.beginPath();g.arc(x,y,rad,0,7);g.fill();}
    if(d.cr)for(let n=0;n<260;n++){const x=R()*512,y=R()*256,rad=2+R()*R()*14;g.strokeStyle=`rgba(255,255,255,${.06+R()*.1})`;g.lineWidth=1;g.beginPath();g.arc(x,y,rad,0,7);g.stroke();g.fillStyle='rgba(0,0,0,.07)';g.fill();}
    const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t;}
  function loadSphere(it){it.ms=1;const d=it.dw,sc=d.sc||[1,1,1];
    const mk=tex=>{const m=new THREE.Mesh(new THREE.SphereGeometry(SB_MR,96,48),new THREE.MeshStandardMaterial({map:tex,roughness:.95,metalness:0}));m.scale.set(...sc);
      const w=new THREE.Group();w.add(m);w.visible=false;it.a.add(w);it.m=w;it.spin=m;it.ms=2;
      // Pluto's companion Charon: true size ratio and period, drawn closer than its true distance (16.5 Pluto radii) so both fit in view
      if(d.moon)new THREE.TextureLoader().load(d.moon,t=>{t.encoding=THREE.sRGBEncoding;const ch=new THREE.Group(),c=new THREE.Mesh(new THREE.SphereGeometry(SB_MR*.51,64,32),new THREE.MeshStandardMaterial({map:t,roughness:.95,metalness:0}));c.position.x=SB_MR*5.2;ch.add(c);w.add(ch);it.ch=ch;});}
    if(d.tex){toast('Loading NASA\u2019s map of '+it.name+'\u2026',60000);new THREE.TextureLoader().load(d.tex,t=>{t.encoding=THREE.sRGBEncoding;t.anisotropy=renderer.capabilities.getMaxAnisotropy();mk(t);toast(it.name+': New Horizons map',2400);},undefined,()=>{mk(paint({col:[.75,.6,.5]},it.i));});}
    else mk(paint(d,it.i));}
  function load(it){if(it.ms)return;if(it.dw){loadSphere(it);return;}it.ms=1;toast('Loading NASA\u2019s shape model of '+it.name+'\u2026',60000);
    const fail=()=>{it.ms=0;toast('The shape model of '+it.name+' could not be loaded.',3200);};
    script('lib/three/GLTFLoader.js').then(()=>script('lib/three/DRACOLoader.js')).then(()=>{
      const dl=new THREE.DRACOLoader();dl.setDecoderPath('lib/draco/');const gl=new THREE.GLTFLoader();gl.setDRACOLoader(dl);
      gl.load('models/ast/'+it.f+'.glb',gltf=>{
        const root=gltf.scene;root.traverse(o=>{if(o.isMesh){if(!o.geometry.attributes.normal)o.geometry.computeVertexNormals();
          o.material=new THREE.MeshStandardMaterial({color:o.material.color.clone().multiplyScalar(it.f==='bennu'?1:.42),roughness:.97,metalness:0});}});
        const box=new THREE.Box3().setFromObject(root),size=box.getSize(new V3()),c=box.getCenter(new V3());
        root.position.sub(c);const k=new THREE.Group();k.add(root);k.scale.setScalar(2*SB_MR/Math.max(size.x,size.y,size.z));
        const w=new THREE.Group();w.add(k);w.visible=false;it.a.add(w);it.m=w;it.ms=2;dl.dispose();toast(it.name+': NASA shape model',2400);
      },undefined,fail);}).catch(fail);}
  const _q=new V3();
  function tick(now){for(const it of list){if(!it.m)continue;it.a.getWorldPosition(_q);const d=camera.position.distanceTo(_q);
    const px=d>0?SB_MR/d/Math.tan(camera.fov*Math.PI/360)*(renderer.domElement.clientHeight||innerHeight)/2:1e9;
    it.m.visible=px>6&&sbPts.visible;if(it.ch){it.ch.rotation.y=-simJD*TAU/6.3872;it.spin.rotation.y=it.ch.rotation.y;}else(it.spin||it.m).rotation.y=now*0.00006;}}
  return{map,list,load,tick};})();
function selectSB(i){select({type:'sb',key:i});sbOrbitLine(SB[i]);
  {const it=SBM.map[i];if(it&&!CK.on&&!TS&&sbPts.visible&&(tier==='solar')&&active==='sol'){SBM.load(it);focusBody(it.F,{ground:false,alt:SB_MR*(it.dw&&it.dw.moon?10:4.6),dur:2.6});C.minAlt=SB_MR*0.3;C.maxAlt=400;applyTierUI();return;}}
  if(!CK.on&&tier==='solar'&&(C.focus===SUN||!C.focus)){sbPos(SB[i],simJD,_sbv);const rd=9*Math.pow(Math.max(_sbv.length(),0.05),0.6);C.gAlt=clamp(rd*1.9,25,300);}}

/* ---------- meteor showers: where Earth crosses each dust stream ---------- */
const SHOWERS=jsonBlock('showers')||[];const SHW={};
// calendar date on which the Sun reaches a given ecliptic longitude (Earth's uneven orbital speed included)
const sunLonDate=l=>{const lam=d=>{const g=(357.528+0.9856003*d)*DEG;return 280.460+0.9856474*d+1.915*Math.sin(g)+0.020*Math.sin(2*g);};
  let d=9496.5;d+=(((l-lam(d))%360)+360)%360/0.9856474;for(let k=0;k<4;k++)d+=((((l-lam(d))%360)+540)%360-180)/0.9856474;
  return new Date(Date.UTC(2000,0,1,12)+d*86400000).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});};
const earthAt=(lon,out)=>{const L=(lon+180)*DEG,r=1.000001*(1-0.0167*0.0167)/(1+0.0167*Math.cos(L-102.94*DEG));return distMap(r*Math.cos(L),r*Math.sin(L),0,out);};
const showerG=new THREE.Group();showerG.visible=false;solar.add(showerG);
SHOWERS.forEach(w=>{const [k,name,zhr,st,fi,pk]=w;SHW[k]=w;const span=((fi-st)%360+360)%360||1,pts=[];for(let a=0;a<=span;a+=2)pts.push(earthAt(st+a,new V3()).multiplyScalar(1.012));
  const strong=clamp(zhr/80,0.12,1);
  showerG.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:zhr>=50?0xffd27a:0x9fd8ff,transparent:true,opacity:0.25+0.6*strong})));
  const m=new THREE.Sprite(spriteMat(TEX_GLOW,zhr>=50?'#ffd27a':'#9fd8ff',0.9));m.scale.setScalar(0.22+0.3*strong);earthAt(pk,m.position).multiplyScalar(1.012);showerG.add(m);
  const L=addLabel(name+`<span class="mult">${sunLonDate(pk)}</span>`,m,'ring',()=>showerG.visible&&(zhr>=50||C.alt<55),'','showers');L.pick={type:'shower',key:k};});
function showerInfo(k){const w=SHW[k];return{name:w[1],cls:'Meteor shower',color:'#ffd27a',desc:`Each year around ${sunLonDate(w[5])}, Earth crosses a trail of dust`+(w[9]?` left by ${w[9].replace(/^Comet |^Minor planet /,m=>m.toLowerCase())}`:'')+`. The grains hit the atmosphere at ${w[6]} km/s and burn up as meteors that seem to come from one point in the sky (RA ${w[7]}°, Dec ${w[8]>0?'+':''}${w[8]}°). The marked arc of Earth's orbit is where the shower is active.`};}
function showerTele(k){const w=SHW[k];const eh=bodies.earth.h||helio(bodies.earth,simJD);const sl=((Math.atan2(eh.y,eh.x)/DEG+180)%360+360)%360;const span=((w[4]-w[3])%360+360)%360,into=((sl-w[3])%360+360)%360;
  setMetrics([['PEAK',sunLonDate(w[5]),into<=span?'active on the simulated date':'active '+sunLonDate(w[3])+' – '+sunLonDate(w[4])],['RATE AT PEAK',w[2]?'up to '+w[2]+' / hour':'variable','under a dark sky'],['SPEED',w[6]+' km/s','entering the atmosphere'],['PARENT',w[9]?w[9].replace(/^Comet |^Minor planet /,''):'unknown','']]);}

/* ---------- everything tracked in Earth orbit: satellites, rocket bodies and debris, moved on the GPU from their orbital elements ---------- */
/* ---------- space weather (NOAA SWPC, refreshed every 30 minutes by the Worker): the live aurora oval, Kp and solar flares ---------- */
const SPACE=jsonBlock('space');
if(SPACE&&SPACE.b64){const tx=new THREE.DataTexture(b64bytes(SPACE.b64),SPACE.w,SPACE.h,THREE.LuminanceFormat);tx.magFilter=tx.minFilter=THREE.LinearFilter;tx.wrapS=THREE.RepeatWrapping;tx.needsUpdate=true;
  shaderMeshes.forEach(({mesh})=>{if(mesh.material.fragmentShader===AURORA_FRAG){mesh.material.uniforms.uOv.value=tx;mesh.material.uniforms.uOvOn.value=1;}});}
const kpWord=k=>k<3?'quiet':k<4?'unsettled':k<5?'active':k<6?'minor storm (G1)':k<7?'moderate storm (G2)':k<8?'strong storm (G3)':k<9?'severe storm (G4)':'extreme storm (G5)';
const swDate=t=>{const d=new Date(/Z$/.test(t)?t:t+'Z');return isNaN(d)?t:d.toUTCString().slice(5,22)+' UTC';};
let debPts=null,debClock=0;
function initDebris(DEB){if(DEB&&DEB.b64&&!debPts){const u=new Uint16Array(b64bytes(DEB.b64).buffer),n=Math.floor(u.length/7),A=new Float32Array(n*4),B=new Float32Array(n*4);
  for(let i=0;i<n;i++){const o=i*7;A.set([Math.pow(100,u[o]/65535),u[o+1]/65535,u[o+2]/65535*Math.PI,u[o+3]/65535*TAU],i*4);B.set([u[o+4]/65535*TAU,u[o+5]/65535*TAU,u[o+6],0],i*4);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('aA',new THREE.BufferAttribute(A,4));g.setAttribute('aB',new THREE.BufferAttribute(B,4));
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:{value:0},uPR:{value:1},uFade:{value:1},uReal:{value:0}},
    vertexShader:`attribute vec4 aA,aB;uniform float uT,uPR,uReal;varying vec3 vC;varying float vA;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){float a=aA.x,e=aA.y,inc=aA.z;float n=0.00123944*pow(a,-1.5);float k=1.5*1.08263e-3*n/(a*a*(1.-e*e)*(1.-e*e));
 float O=aA.w-k*cos(inc)*uT,w=aB.x+k*(2.-2.5*sin(inc)*sin(inc))*uT,M=mod(aB.y+n*uT,6.2831853);
 float E=M+e*sin(M);for(int j=0;j<6;j++){E-=(E-e*sin(E)-M)/(1.-e*cos(E));}
 vec2 pf=a*vec2(cos(E)-e,sqrt(1.-e*e)*sin(E));float cw=cos(w),sw=sin(w),cO=cos(O),sO=sin(O),ci=cos(inc),si=sin(inc);
 vec3 q=vec3((cO*cw-sO*sw*ci)*pf.x+(-cO*sw-sO*cw*ci)*pf.y,(sO*cw+cO*sw*ci)*pf.x+(-sO*sw+cO*cw*ci)*pf.y,sw*si*pf.x+cw*si*pf.y);
 vec4 mv=modelViewMatrix*vec4(q.x,q.z,-q.y,1.);gl_Position=projectionMatrix*mv;
 float t=aB.z;vC=t<0.5?vec3(.62,.64,.70):t<1.5?vec3(.45,.85,1.):t<2.5?vec3(1.,.74,.32):vec3(1.,.36,.30);
 gl_PointSize=(t>0.5&&t<1.5?1.9:1.5)*uPR;vA=1.;
 if(uReal>0.5){float dkm=max(length(mv.xyz)*1000.,30.);vA=clamp(1.-log(dkm/350.)/log(10.)/1.25,0.,1.)*(t>0.5&&t<1.5?1.:0.6);vC=mix(vC,vec3(1.,.97,.92),0.8);gl_PointSize=(1.1+1.2*vA)*uPR;}
#include <logdepthbuf_vertex>
}`,
    fragmentShader:`uniform float uFade;varying vec3 vC;varying float vA;
#include <logdepthbuf_pars_fragment>
void main(){
#include <logdepthbuf_fragment>
vec2 d=gl_PointCoord-0.5;float r=dot(d,d)*4.;if(r>1.)discard;gl_FragColor=vec4(vC,(1.-r*0.5)*0.8*uFade*vA);}`});
  m.extensions={fragDepth:true};
  debPts=new THREE.Points(g,m);debPts.frustumCulled=false;debPts.visible=false;debPts.scale.setScalar(bodies.earth.R);bodies.earth.tilt.add(debPts);
  const c=DEB.counts||{};bodies.earth.desc+=` In orbit right now: ${fmt(c['1']||0)} satellites (blue), ${fmt(c['2']||0)} spent rocket stages (amber) and ${fmt(c['3']||0)} catalogued pieces of debris (red).`;}}
function updateDebris(dt){if(!debPts)return;const e=bodies.earth;let fade=0;
  if(solar.visible&&LF.sats!==false){e.pivot.getWorldPosition(_w);const d=camera.position.distanceTo(_w)/bR(e);fade=1-sstep(40,120,d);}
  debPts.visible=fade>0.01;if(!debPts.visible)return;
  debClock+=TS?dt*(CK.twEff||1):dt*Math.min(rate*86400,60); // real time in the cockpit; elsewhere at most 60x so the orbits stay readable
  const u=debPts.material.uniforms;u.uT.value=debClock;u.uFade.value=fade;u.uReal.value=TS?1:0;u.uPR.value=renderer.getPixelRatio();}

/* ---------- every catalogued meteorite landing, plotted where it fell on Earth ---------- */
let metPts=null;
function initMeteorites(METS){if(METS&&METS.b64&&!metPts){const b=b64bytes(METS.b64),dv=new DataView(b.buffer),n=Math.floor(b.length/6),P=new Float32Array(n*3),Cc=new Float32Array(n*3),Sz=new Float32Array(n);
  const ll=(la,lo,r,out,i)=>{la*=DEG;lo*=DEG;const x=Math.cos(lo)*Math.cos(la)*r,y=Math.sin(la)*r,z=-Math.sin(lo)*Math.cos(la)*r;if(out){out[i*3]=x;out[i*3+1]=y;out[i*3+2]=z;}return new V3(x,y,z);};
  for(let i=0;i<n;i++){ll(dv.getInt16(i*6,true)/32767*90,dv.getInt16(i*6+2,true)/32767*180,1.0006,P,i);const fell=b[i*6+5],lm=b[i*6+4];Cc.set(fell?[1.0,.42,.16]:[1.0,.80,.42],i*3);Sz[i]=(fell?2.2:1.3)+lm/255*2.6;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('aColor',new THREE.BufferAttribute(Cc,3));g.setAttribute('aSize',new THREE.BufferAttribute(Sz,1));
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uPR:{value:1},uFade:{value:1}},
    vertexShader:`attribute vec3 aColor;attribute float aSize;uniform float uPR;varying vec3 vC;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){vC=aColor;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=aSize*uPR;
#include <logdepthbuf_vertex>
}`,
    fragmentShader:`uniform float uFade;varying vec3 vC;
#include <logdepthbuf_pars_fragment>
void main(){
#include <logdepthbuf_fragment>
vec2 d=gl_PointCoord-0.5;float r=dot(d,d)*4.;if(r>1.)discard;gl_FragColor=vec4(vC,(1.-r*0.6)*0.8*uFade);}`});
  m.extensions={fragDepth:true};
  metPts=new THREE.Points(g,m);metPts.frustumCulled=false;metPts.visible=false;metPts.renderOrder=4;bodies.earth.mesh.add(metPts);
  const massT=x=>x>=1e6?fmt(x/1e6,x<1e7?1:0)+' t':x>=1000?fmt(x/1000,0)+' kg':fmt(x,0)+' g';
  (METS.top||[]).forEach(t=>{const o=new THREE.Object3D();o.position.copy(ll(t[1],t[2],1.002));bodies.earth.mesh.add(o);
    addLabel(t[0]+` meteorite<span class="mult">${massT(t[3])} · ${t[5]==='Fell'?'fell':'found'} ${t[4]}</span>`,o,'ring',()=>{if(!metPts.visible||!(tier==='surface'&&C.focus===bodies.earth&&C.alt<bodies.earth.R*1.6))return false;
      o.getWorldPosition(_np);bodies.earth.pivot.getWorldPosition(_ns);return _np.clone().sub(_ns).dot(camera.position.clone().sub(_np))>0;},'','meteorites');});
  bodies.earth.desc+=` Dots on the surface mark ${fmt(METS.n)} catalogued meteorites; the ${fmt(METS.fell)} that were seen to fall are brighter.`;}}
function updateMeteorites(){if(!metPts)return;const e=bodies.earth;let fade=0;
  if(solar.visible&&LF.meteorites!==false&&!CK.on){ // a map overlay, not something you would see from a ship
  e.pivot.getWorldPosition(_w);const d=camera.position.distanceTo(_w)/bR(e);fade=1-sstep(6,14,d);}
  metPts.visible=fade>0.01;if(metPts.visible){metPts.material.uniforms.uFade.value=fade;metPts.material.uniforms.uPR.value=renderer.getPixelRatio();}}
function updateLayers(dt){updateSmallBodies();showerG.visible=solar.visible&&tier==='solar'&&!TS&&!CK.on&&LF.showers!==false;updateDebris(dt);updateMeteorites();}
// ISS position from CelesTrak mean elements: Kepler orbit with SGP4's secular J2 terms (no short-period terms, no drag beyond ndot).
const ISSORB=(()=>{const RE=6378.135,XKE=0.0743669161,J2=1.082616e-3,TAU=Math.PI*2,D=Math.PI/180;
  const gmst=jd=>{const d=jd-2451545,T=d/36525;let g=280.46061837+360.98564736629*d+0.000387933*T*T-T*T*T/38710000;return(((g%360)+360)%360)*D;};
  function make(el){const ep=Date.parse(el.EPOCH.endsWith('Z')?el.EPOCH:el.EPOCH+'Z')/86400000+2440587.5;
    const no=el.MEAN_MOTION*TAU/1440,e=el.ECCENTRICITY,i=el.INCLINATION*D,c=Math.cos(i),c2=c*c,omeosq=1-e*e,rteosq=Math.sqrt(omeosq);
    const ak=Math.pow(XKE/no,2/3),d1=0.75*J2*(3*c2-1)/(rteosq*omeosq);let del=d1/(ak*ak);const adel=ak*(1-del*del-del*(1/3+134*del*del/81));del=d1/(adel*adel);
    const n=no/(1+del),a=Math.pow(XKE/n,2/3),pinvsq=1/(a*a*omeosq*omeosq),t1=1.5*J2*pinvsq*n;
    const mdot=n+0.5*t1*rteosq*(3*c2-1),wdot=-0.5*t1*(1-5*c2),odot=-t1*c,ndot=(el.MEAN_MOTION_DOT||0)*TAU/(1440*1440);
    return {ep,a,e,i,n,mdot,wdot,odot,ndot,O0:el.RA_OF_ASC_NODE*D,w0:el.ARG_OF_PERICENTER*D,M0:el.MEAN_ANOMALY*D};}
  // equatorial inertial position in km (x toward the vernal equinox, z toward the north pole)
  function eci(o,jd,out){const t=(jd-o.ep)*1440;const O=o.O0+o.odot*t,w=o.w0+o.wdot*t,M=((o.M0+o.mdot*t+o.ndot*t*t)%TAU+TAU)%TAU,e=o.e;
    let E=M;for(let k=0;k<8;k++)E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));
    const r=o.a*RE,px=r*(Math.cos(E)-e),py=r*Math.sqrt(1-e*e)*Math.sin(E),cw=Math.cos(w),sw=Math.sin(w),cO=Math.cos(O),sO=Math.sin(O),ci=Math.cos(o.i),si=Math.sin(o.i);
    out.x=(cO*cw-sO*sw*ci)*px+(-cO*sw-sO*cw*ci)*py;out.y=(sO*cw+cO*sw*ci)*px+(-sO*sw+cO*cw*ci)*py;out.z=sw*si*px+cw*si*py;return out;}
  // latitude/longitude (degrees, geodetic on WGS-84) and height (km) under the station
  function geo(o,jd){const p=eci(o,jd,{}),g=gmst(jd),x=p.x*Math.cos(g)+p.y*Math.sin(g),y=-p.x*Math.sin(g)+p.y*Math.cos(g),z=p.z;
    const a=6378.137,f=1/298.257223563,e2=f*(2-f),rho=Math.hypot(x,y);let lat=Math.atan2(z,rho*(1-e2)),h=0;
    for(let k=0;k<5;k++){const s=Math.sin(lat),N=a/Math.sqrt(1-e2*s*s);h=rho/Math.cos(lat)-N;lat=Math.atan2(z,rho*(1-e2*N/(N+h)));}
    return {lat:lat/D,lon:((Math.atan2(y,x)/D+540)%360)-180,h};}
  return {make,eci,geo,gmst};})();

// ISS. A light stand-in is drawn until the station is selected; then NASA's 3D model is fetched (NASA 3D Resources, public domain):
// the full-detail model (~2.7 million triangles, ~33 MB) on desktops, a lighter one (~175,000 triangles, 0.5 MB) on phones and tablets.
// The model replaces the stand-in only when it is big enough on screen to matter, so it costs nothing when you are far away.
const ISS=(()=>{
  const earth=bodies.earth;const g=new THREE.Group();earth.tilt.add(g);
  // its place on the orbit comes from CelesTrak's latest elements for the ISS (refreshed by the Worker every 3 hours)
  const EL=jsonBlock('iss'),O=EL&&EL.MEAN_MOTION?ISSORB.make(EL):null;
  const mat=new THREE.MeshStandardMaterial({color:0xd8dde6,metalness:.6,roughness:.35});
  const pan=new THREE.MeshStandardMaterial({color:0x1f3a7a,metalness:.3,roughness:.4,emissive:0x07112a});
  const s=new THREE.Group(),ph=new THREE.Group();s.add(ph);
  ph.add(new THREE.Mesh(new THREE.BoxGeometry(1.0,.06,.06),mat));
  const mod=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,.5,16),mat);mod.rotation.x=Math.PI/2;ph.add(mod);
  [-.45,-.3,.3,.45].forEach(x=>{const p=new THREE.Mesh(new THREE.BoxGeometry(.12,.005,.55),pan);p.position.set(x,0,0);ph.add(p);});
  s.scale.setScalar(earth.R*0.012);g.add(s);g.userData={angle:0,r:earth.R*1.066};
  const _a={},_b={},_r=new V3(),_v=new V3(),_h=new V3(),_m=new THREE.Matrix4(),KM=earth.R/earth.Rkm;
  // equatorial km (x equinox, z north) -> Earth's tilted frame in the scene (x, z, -y)
  function update(jd,dDays,dt){if(!O){const ig=g.userData;ig.angle+=clamp(TAU*dDays/0.06440,-.8*dt,.8*dt);g.position.set(Math.cos(ig.angle)*ig.r,0,-Math.sin(ig.angle)*ig.r);g.rotation.y=ig.angle;return;}
    ISSORB.eci(O,jd,_a);ISSORB.eci(O,jd+1/86400,_b);g.position.set(_a.x*KM,_a.z*KM,-_a.y*KM);
    _r.set(_a.x,_a.z,-_a.y).normalize();_v.set(_b.x-_a.x,_b.z-_a.z,-(_b.y-_a.y)).normalize();_h.crossVectors(_r,_v).normalize();_v.crossVectors(_h,_r);
    // truss across the orbit (as the real station flies), modules along the direction of travel, one side always facing Earth
    _m.makeBasis(_h,_r,_v.negate());s.quaternion.setFromRotationMatrix(_m);}
  const now=()=>O?ISSORB.geo(O,jdNow()):null;
  const hit=new THREE.Mesh(SPHERE_LO,HIT_MAT);hit.scale.setScalar(0.6);hit.userData.pick={type:'iss',key:'iss'};s.add(hit);
  addLabel('ISS',s,'moon',()=>(tier==='solar'||(tier==='surface'&&active==='sol'))&&nearParent(earth,TS?80:14)&&!(C.focus===F&&C.alt<F.R*6),'','spacecraft').pick={type:'iss',key:'iss'};
  // what the camera needs to treat the station like a body it can orbit (R: half the station's length, in scene units)
  const _w=new V3();
  const F={key:'iss',kind:'craft',name:'International Space Station',pivot:s,tilt:s,spin:0,parent:earth,hit,moons:[],Rkm:0.0545,get R(){return s.getWorldScale(_w).x*0.5;}};
  const lite=!(matchMedia('(pointer:fine)').matches&&!matchMedia('(pointer:coarse)').matches&&renderer.capabilities.maxTextureSize>=8192);
  let model=null,state=0;
  const script=src=>new Promise((res,rej)=>{if(document.querySelector('script[data-src="'+src+'"]'))return res();const e=document.createElement('script');e.dataset.src=src;e.src=src;e.onload=res;e.onerror=()=>rej(new Error(src));document.head.appendChild(e);});
  function load(){if(state)return;state=1;const what=lite?'NASA\u2019s ISS model':'NASA\u2019s ultra-detailed ISS model';toast('Loading '+what+'\u2026',60000);
    script('lib/three/GLTFLoader.js').then(()=>script('lib/three/DRACOLoader.js')).then(()=>{
      const man=new THREE.LoadingManager();let pct=0;man.onProgress=(u,l,t)=>{const v=Math.round(l/t*100);if(t>2&&v>pct){pct=v;toast('Loading '+what+'\u2026 '+v+'%',60000);}};
      const dl=new THREE.DRACOLoader(man);dl.setDecoderPath('lib/draco/');const gl=new THREE.GLTFLoader(man);gl.setDRACOLoader(dl);
      gl.load(lite?'models/iss-lite.glb':'models/iss-hd/iss.gltf',gltf=>{
        const root=gltf.scene,box=new THREE.Box3().setFromObject(root),size=box.getSize(new V3()),c=box.getCenter(new V3());
        root.position.sub(c);const w=new THREE.Group();w.add(root);
        // the truss is the station's longest dimension: lay it along x, like the stand-in
        if(size.z>size.x&&size.z>=size.y)w.rotation.y=Math.PI/2;else if(size.y>size.x&&size.y>size.z)w.rotation.z=Math.PI/2;
        w.scale.setScalar(1/Math.max(size.x,size.y,size.z));
        root.traverse(o=>{if(o.isMesh&&o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{if(m.map)m.map.anisotropy=renderer.capabilities.getMaxAnisotropy();});}});
        w.visible=false;s.add(w);model=w;state=2;dl.dispose();toast('ISS: NASA 3D model'+(lite?'':' (full detail)'),2400);
      },undefined,()=>{state=0;toast('The ISS model could not be loaded. Showing the simple version.',3200);});
    }).catch(()=>{state=0;toast('The ISS model could not be loaded. Showing the simple version.',3200);});}
  // swap stand-in and model by on-screen size
  const _p=new V3();
  function tick(){if(!model)return;s.getWorldPosition(_p);const d=camera.position.distanceTo(_p);
    const px=d>0?F.R/d/Math.tan(camera.fov*Math.PI/360)*(renderer.domElement.clientHeight||innerHeight)/2:1e9;
    const show=px>20;if(model.visible!==show){model.visible=show;ph.visible=!show;}}
  return {g,s,F,load,tick,update,now,EL,live:!!O};
})();

/* ---------- spacecraft at their real positions (JPL Horizons, refreshed daily by the Worker) ---------- */
const CRAFT_INFO={
  voyager1:['Voyager 1','NASA','5 September 1977','The most distant human-made object. It crossed into interstellar space in 2012 and still sends data home.','#9fd3ff'],
  voyager2:['Voyager 2','NASA','20 August 1977','The only spacecraft to have visited Uranus and Neptune; in interstellar space since 2018.','#9fd3ff'],
  newhorizons:['New Horizons','NASA','19 January 2006','Flew past Pluto in 2015 and the Kuiper Belt object Arrokoth in 2019, and is heading out of the Solar System.','#b8f0c8'],
  parker:['Parker Solar Probe','NASA','12 August 2018','Dives through the Sun’s outer atmosphere; the fastest object people have built.','#ffcf7a'],
  jwst:['James Webb Space Telescope','NASA · ESA · CSA','25 December 2021','Infrared space telescope about 1.5 million km beyond Earth, at the Sun–Earth L2 point (drawn just outside Earth on its night side).','#ffd27a'],
  juno:['Juno','NASA','5 August 2011','Orbiter studying Jupiter’s interior, storms and magnetic field; at Jupiter since 2016.','#ffb37a'],
  europaclipper:['Europa Clipper','NASA','14 October 2024','On its way to Jupiter to study the ice-covered ocean moon Europa; arrival planned for 2030.','#a9e4ff'],
  psyche:['Psyche','NASA','13 October 2023','Travelling to the metal-rich asteroid (16) Psyche; arrival planned for 2029.','#d7c2ff'],
  lucy:['Lucy','NASA','16 October 2021','Touring the Trojan asteroids that share Jupiter’s orbit.','#ffd0f0'],
  juice:['JUICE','ESA','14 April 2023','Jupiter Icy Moons Explorer, headed for Ganymede, Callisto and Europa; arrival planned for 2031.','#a9e4ff'],
  bepicolombo:['BepiColombo','ESA · JAXA','20 October 2018','Two orbiters travelling together to Mercury.','#ffc0a0'],
  solarorbiter:['Solar Orbiter','ESA · NASA','10 February 2020','Studies the Sun from close by and is the first to image its poles.','#ffcf7a'],
  hera:['Hera','ESA','7 October 2024','Travelling to the asteroid pair Didymos and Dimorphos to study the crater left by NASA’s DART impact.','#d7c2ff']};
// NASA's own 3D models (NASA 3D Resources, public domain), fetched when a spacecraft is selected. aim: the model's axis that is kept
// turned to the Sun (dish towards home, heat shield and sunshield towards the Sun); MR: half the model's size in scene units.
const CRAFT_MODEL={voyager1:{f:'voyager',aim:[0,1,0]},voyager2:{f:'voyager',aim:[0,1,0]},jwst:{f:'jwst',aim:[0,-1,0]},juno:{f:'juno',aim:[0,1,0]},parker:{f:'parker',aim:[0,0,-1]}};
const CRAFT_MR=0.01;
const CRAFT=(()=>{const D=jsonBlock('craft');const list=[];if(!D||!D.craft)return {list,update(){},tick(){},loadModel(){},D:null};
  const _p=new V3(),_s=new V3();
  D.craft.forEach(c=>{const I=CRAFT_INFO[c.k];if(!I)return;const n=c.p.length/3;
    const o=new THREE.Object3D();solar.add(o);
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:TEX_GLOW,color:new THREE.Color(I[4]),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:false}));sp.scale.set(0.012,0.012,1);o.add(sp);
    const it={key:c.k,name:I[0],I,n,c,o,sp,au:new V3(),ok:false,M:CRAFT_MODEL[c.k]||null,m:null,ms:0};
    // what the camera needs to orbit it like a body
    it.F={key:'craft:'+c.k,kind:'craft',name:I[0],pivot:o,tilt:o,spin:0,R:it.M?CRAFT_MR:0.02,Rkm:1,parent:null,moons:[],hit:sp};
    it.L=addLabel(I[0],o,'moon',()=>tier==='solar'&&active==='sol'&&!CK.on&&it.ok,'','spacecraft');it.L.pick={type:'craft',key:c.k};
    list.push(it);});
  const P=(it,i)=>_s.set(it.c.p[i*3],it.c.p[i*3+1],it.c.p[i*3+2]);
  // heliocentric AU at a Julian date: Catmull-Rom through the daily points (Parker's fast perihelion passes stay smooth)
  function at(it,jd,out){const f=(jd-D.t0)/D.step;if(f<-3||f>it.n+2)return false;const i=Math.max(1,Math.min(it.n-3,Math.floor(f))),t=Math.max(-1,Math.min(2,f-i));
    const a=P(it,i-1).clone(),b=P(it,i).clone(),c2=P(it,i+1).clone(),d=P(it,i+2).clone(),t2=t*t,t3=t2*t;
    out.set(0,0,0).addScaledVector(a,-0.5*t3+t2-0.5*t).addScaledVector(b,1.5*t3-2.5*t2+1).addScaledVector(c2,-1.5*t3+2*t2+0.5*t).addScaledVector(d,0.5*t3-0.5*t2);return true;}
  // planets are drawn far larger than true scale, so a craft close to one (Juno at Jupiter, JWST beyond Earth) is drawn just outside
  // that planet's globe, in its true direction from the planet
  function update(jd){list.forEach(it=>{it.ok=at(it,jd,it.au);it.o.visible=it.ok&&solar.visible&&!TV.on&&LF.spacecraft!==false;if(!it.ok)return; // the glowing markers belong to the Spacecraft layer
    let near=null,best=0.05;planetList.forEach(pl=>{if(!pl.h)return;const d=Math.hypot(it.au.x-pl.h.x,it.au.y-pl.h.y,it.au.z-pl.h.z);if(d<best){best=d;near=pl;}});
    if(near){_p.set(it.au.x-near.h.x,it.au.z-near.h.z,-(it.au.y-near.h.y));if(_p.lengthSq()<1e-18)_p.copy(near.pivot.position);_p.normalize().multiplyScalar(near.R*(near.key==='earth'?5:2.4));it.o.position.copy(near.pivot.position).add(_p);}
    else distMap(it.au.x,it.au.y,it.au.z,it.o.position);
    if(it.m){_p.copy(it.o.position).negate();if(_p.lengthSq()>1e-12)it.m.quaternion.setFromUnitVectors(_s.fromArray(it.M.aim),_p.normalize());}});}
  const script=src=>new Promise((res,rej)=>{if(document.querySelector('script[data-src="'+src+'"]'))return res();const e=document.createElement('script');e.dataset.src=src;e.src=src;e.onload=res;e.onerror=()=>rej(new Error(src));document.head.appendChild(e);});
  function loadModel(it){if(!it.M||it.ms)return;it.ms=1;toast('Loading NASA\u2019s 3D model of '+it.name+'\u2026',60000);
    const fail=()=>{it.ms=0;toast('The 3D model of '+it.name+' could not be loaded.',3200);};
    script('lib/three/GLTFLoader.js').then(()=>script('lib/three/DRACOLoader.js')).then(()=>{
      const dl=new THREE.DRACOLoader();dl.setDecoderPath('lib/draco/');const gl=new THREE.GLTFLoader();gl.setDRACOLoader(dl);
      gl.load('models/craft/'+it.M.f+'.glb',gltf=>{
        const root=gltf.scene,box=new THREE.Box3().setFromObject(root),size=box.getSize(new V3()),c=box.getCenter(new V3());
        root.position.sub(c);const k=new THREE.Group();k.add(root);k.scale.setScalar(2*CRAFT_MR/Math.max(size.x,size.y,size.z));
        const w=new THREE.Group();w.add(k);
        root.traverse(o=>{if(o.isMesh&&o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{if(m.map)m.map.anisotropy=renderer.capabilities.getMaxAnisotropy();});}});
        w.visible=false;it.o.add(w);it.m=w;it.ms=2;dl.dispose();toast(it.name+': NASA 3D model',2400);
      },undefined,fail);}).catch(fail);}
  // the model takes over from the glowing marker once it is big enough on screen to see
  const _q=new V3();
  function tick(){for(const it of list){if(!it.m)continue;it.o.getWorldPosition(_q);const d=camera.position.distanceTo(_q);
    const px=d>0?CRAFT_MR/d/Math.tan(camera.fov*Math.PI/360)*(renderer.domElement.clientHeight||innerHeight)/2:1e9;
    const show=px>10&&it.o.visible;if(it.m.visible!==show){it.m.visible=show;it.sp.visible=!show;}}}
  return {list,update,at,tick,loadModel,D};})();
function flyToCraft(k){const it=CRAFT.list.find(x=>x.key===k);if(!it)return;if(CK.on){toast('Leave the cockpit to fly to '+it.name,3000);return;}
  select({type:'craft',key:k});if(!it.ok){toast('No position for '+it.name+' at this date',3000);return;}
  tier='solar';if(it.M){CRAFT.loadModel(it);focusBody(it.F,{ground:false,alt:CRAFT_MR*2.4,dur:2.6});C.minAlt=CRAFT_MR*0.3;}else{focusBody(it.F,{ground:false,alt:2.2,dur:2.4});C.minAlt=0.03;}C.maxAlt=400;applyTierUI();}
function flyToISS(){
  if(CK.on){toast('Leave the cockpit to visit the ISS',3000);return;}
  ISS.load();select({type:'iss',key:'iss'});tier='surface';
  const R=ISS.F.R;focusBody(ISS.F,{ground:false,alt:R*2.4,dur:2.6});C.minAlt=R*0.9;C.maxAlt=R*60;applyTierUI();
}
Object.values(bodies).forEach(b=>{if(b.label)b.label.pick={type:'body',key:b.key};});
let astPts=null;
// Asteroid belt
(()=>{const N=5000,pos=new Float32Array(N*3);const v=new V3();
  for(let i=0;i<N;i++){const a=2.1+Math.random()*1.2,an=Math.random()*TAU,inc=(Math.random()-.5)*0.15;distMap(a*Math.cos(an),a*Math.sin(an),a*inc,v);pos.set([v.x,v.y,v.z],i*3);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const cc=new Float32Array(N*3),zz=new Float32Array(N);for(let i=0;i<N;i++){const k=0.25+Math.random()*0.2;cc.set([k*1.05,k*.95,k*.85],i*3);zz[i]=0.012+Math.random()*0.012;}
  g.setAttribute('aColor',new THREE.BufferAttribute(cc,3));g.setAttribute('aSize',new THREE.BufferAttribute(zz,1));
  const m=galMat(1.6,false,1.0);GAL.mats.push(m);const pts=new THREE.Points(g,m);pts.frustumCulled=false;solar.add(pts);astPts=pts;})();

await yieldUI();
