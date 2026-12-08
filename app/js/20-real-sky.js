/* ================= REAL SKY: measured stars, constellations and deep-sky objects =================
   Loaded from data files beside the page (so the page itself stays light):
   · 15,696 stars to magnitude 7 with distances, colours and catalogue numbers (HYG database v4.1, CC BY-SA 4.0)
   · the 88 constellations with their line figures (Stellarium "modern" sky culture, CC BY-SA 4.0)
   · 760 deep-sky objects: the Messier list and the brighter NGC/IC objects (astronexus collection, CC BY-SA 4.0)
   Stars are placed in 3D, so from another star's system the sky and the constellations really are distorted. */
LOADER.stage('Drawing the night sky');
const SKY={ready:false,on:false,R:4200,host:null,st:null,cons:null,dso:null,hipIx:{},conName:{}};
const U_SKYE={value:1},U_SKYSAT={value:0.3}; // sky exposure (1 = the dark-adapted eye) and colour saturation (the eye sees faint light without colour)
const realSky=new THREE.Group();realSky.quaternion.copy(SKYQ);realSky.visible=false;scene.add(realSky);
const MESSIER={'M 1':'Crab Nebula','M 8':'Lagoon Nebula','M 11':'Wild Duck Cluster','M 13':'Great Hercules Cluster','M 16':'Eagle Nebula','M 17':'Omega Nebula','M 20':'Trifid Nebula','M 27':'Dumbbell Nebula','M 31':'Andromeda Galaxy','M 33':'Triangulum Galaxy','M 42':'Orion Nebula','M 44':'Beehive Cluster','M 45':'Pleiades','M 51':'Whirlpool Galaxy','M 57':'Ring Nebula','M 63':'Sunflower Galaxy','M 64':'Black Eye Galaxy','M 81':'Bode’s Galaxy','M 82':'Cigar Galaxy','M 83':'Southern Pinwheel','M 87':'Virgo A','M 97':'Owl Nebula','M 101':'Pinwheel Galaxy','M 104':'Sombrero Galaxy'};
const DSO_T={OC:'Open star cluster',GC:'Globular star cluster',Gxy:'Galaxy',Neb:'Nebula',PN:'Planetary nebula','OC+Neb':'Star cluster with nebula',SNR:'Supernova remnant',GxyCld:'Star cloud in a galaxy',DN:'Dark nebula',Ast:'Star pattern','*':'Star','**':'Double star',NF:'Not found'};
const DSO_C={OC:[.75,.9,1],GC:[1,.9,.65],Gxy:[1,.78,.62],Neb:[1,.55,.7],PN:[.5,1,.85],'OC+Neb':[1,.6,.8],SNR:[1,.5,.9]};
function bvRGB(bv){const T=4600*(1/(0.92*bv+1.7)+1/(0.92*bv+0.62)),t=clamp(T,1900,30000)/100;let r,g,b;
  r=t<=66?255:329.698727446*Math.pow(t-60,-0.1332047592);g=t<=66?99.4708025861*Math.log(t)-161.1195681661:288.1221695283*Math.pow(t-60,-0.0755148492);b=t>=66?255:t<=19?0:138.5177312231*Math.log(t-10)-305.0447927307;
  const c=[clamp(r,0,255)/255,clamp(g,0,255)/255,clamp(b,0,255)/255];return[0.35+0.65*c[0],0.35+0.65*c[1],0.35+0.65*c[2],T];}
const skyName=i=>{const f=SKY.st.info[i];return f&&(f[0]||f[1])||('HIP '+SKY.st.hip[i]);};
const dsoName=o=>MESSIER[o[5]]||o[4]||o[5]||o[6];
function loadRealSky(){const get=u=>fetch(u).then(r=>{if(!r.ok)throw new Error(u);return r.json();});
  Promise.all([get('data/stars.json'),get('data/constellations.json'),get('data/dso.json')]).then(([st,cons,dso])=>{
    SKY.st=st;SKY.cons=cons.c;SKY.dso=dso.o;const n=st.ra.length;st.hip.forEach((h,i)=>{if(h)SKY.hipIx[h]=i;});cons.c.forEach(c=>SKY.conName[c.a]=c.n);
    // stars
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('aCol',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('aMag',new THREE.BufferAttribute(new Float32Array(n),1));
    for(let i=0;i<n;i++){const c=bvRGB(st.ci[i]/100);g.attributes.aCol.setXYZ(i,c[0],c[1],c[2]);}
    const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,uniforms:{uPR:{value:1},uFade:{value:1},uAd:{value:0},uExp:U_SKYE},
      // Real brightness: a star's light follows its magnitude exactly (a factor 2.512 per magnitude), times the sky exposure.
      // vF is that light in units where 1 fills the centre of the star's image; brighter stars overflow into a wider image, as in an eye or a camera.
      vertexShader:`attribute vec3 aCol;attribute float aMag;uniform float uPR,uFade,uAd,uExp;varying vec3 vC;varying float vF,vS;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;
 float f=0.12*uExp*pow(10.,-0.4*(aMag-6.5))*uFade*(1.-uAd*clamp(0.30+0.14*(aMag+1.5),0.,1.));
 float rad=clamp(sqrt(pow(1.2*f,0.6667)+1.5),1.,22.);vF=f;vS=2.*rad;gl_PointSize=vS*uPR;vC=aCol;
#include <logdepthbuf_vertex>
 if(f<0.015)gl_Position=vec4(2.,2.,2.,1.);
}`,
      fragmentShader:`varying vec3 vC;varying float vF,vS;
#include <logdepthbuf_pars_fragment>
void main(){
#include <logdepthbuf_fragment>
vec2 d=gl_PointCoord-0.5;float r=length(d)*2.;if(r>1.)discard;float rr=r*0.5*vS;
float I=vF*(exp(-rr*rr/1.2)+0.012/pow(1.+rr*rr,1.5))*(1.-r*r);
gl_FragColor=vec4(vC*min(I,24.),1.);}`});
    m.extensions={fragDepth:true};SKY.pts=new THREE.Points(g,m);SKY.pts.frustumCulled=false;SKY.pts.layers.set(1);realSky.add(SKY.pts);
    // constellation figures
    let segs=0;cons.c.forEach(c=>c.l.forEach(l=>segs+=Math.max(0,l.length-1)));
    const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(segs*6),3));
    SKY.lines=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0x5fb8e6,transparent:true,opacity:0.26,depthWrite:false}));SKY.lines.frustumCulled=false;realSky.add(SKY.lines);
    cons.c.forEach(c=>{c.o=new THREE.Object3D();realSky.add(c.o);c.L=addLabel(c.n,c.o,'con',()=>SKY.on&&!CK.on&&c.o.userData.ok&&(active==='sol'||conOf(selected)===SKY.cons.indexOf(c)),'','constellations');c.L.pick={type:'con',key:cons.c.indexOf(c)};});
    // deep-sky objects
    const dn=dso.o.length,dg=new THREE.BufferGeometry(),dp=new Float32Array(dn*3),dc=new Float32Array(dn*3),dm=new Float32Array(dn);
    dso.o.forEach((o,i)=>{const d=catDir(o[0],o[1]).multiplyScalar(SKY.R*0.998);dp.set([d.x,d.y,d.z],i*3);dc.set(DSO_C[o[2]]||[.85,.85,.9],i*3);dm[i]=o[3]==null?9:o[3];o.d=d;});
    dg.setAttribute('position',new THREE.BufferAttribute(dp,3));dg.setAttribute('aCol',new THREE.BufferAttribute(dc,3));dg.setAttribute('aMag',new THREE.BufferAttribute(dm,1));
    const m2=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uPR:{value:1},uFade:{value:1}},
      vertexShader:`attribute vec3 aCol;attribute float aMag;uniform float uPR,uFade;varying vec3 vC;varying float vA;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(11.-0.75*aMag,4.,9.)*uPR;vA=clamp(1.25-0.1*aMag,0.25,0.9)*uFade;vC=aCol;
#include <logdepthbuf_vertex>
}`,
      fragmentShader:`varying vec3 vC;varying float vA;
#include <logdepthbuf_pars_fragment>
void main(){
#include <logdepthbuf_fragment>
vec2 d=gl_PointCoord-0.5;float r=length(d)*2.;if(r>1.)discard;float ring=smoothstep(0.55,0.7,r)*smoothstep(1.,0.85,r);gl_FragColor=vec4(vC,vA*(ring+0.22*(1.-r)));}`});
    m2.extensions={fragDepth:true};SKY.dpts=new THREE.Points(dg,m2);SKY.dpts.frustumCulled=false;SKY.dpts.layers.set(1);realSky.add(SKY.dpts);
    buildDeepSkyLight(dso.o);
    dso.o.forEach((o,i)=>{if(o[5]&&o[5][0]==='M'&&(MESSIER[o[5]]||(o[3]!=null&&o[3]<=6.2))){o.a=new THREE.Object3D();o.a.position.copy(o.d);realSky.add(o.a);o.L=addLabel(MESSIER[o[5]]?MESSIER[o[5]]+' <i style="opacity:.6;font-style:normal">'+o[5].replace(' ','')+'</i>':o[5].replace(' ',''),o.a,'dso',()=>SKY.on&&!CK.on&&active==='sol','','deepsky');o.L.pick={type:'dso',key:i};}});
    // the selected constellation is redrawn in white, with its stars glowing at the joints
    {const hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(120*6),3));hg.setDrawRange(0,0);
      SKY.hi=new THREE.LineSegments(hg,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false}));SKY.hi.frustumCulled=false;SKY.hi.renderOrder=3;realSky.add(SKY.hi);
      const ng=new THREE.BufferGeometry();ng.setAttribute('position',new THREE.BufferAttribute(new Float32Array(240*3),3));ng.setDrawRange(0,0);
      SKY.hin=new THREE.Points(ng,new THREE.PointsMaterial({map:TEX_GLOW,color:0xffffff,size:15,sizeAttenuation:false,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));SKY.hin.frustumCulled=false;SKY.hin.layers.set(1);SKY.hin.renderOrder=4;realSky.add(SKY.hin);SKY.hiKey=null;}
    // searchable
    const nk=x=>x.toLowerCase().replace(/[^a-z0-9]/g,'');const add=(v,nm,sub)=>SEARCH.push({v,n:nm,sub,k:nk(nm)});
    Object.keys(st.info).forEach(k=>{const i=+k,f=st.info[i],sub='star · magnitude '+(st.mag[i]/100).toFixed(1)+(f[4]?' · '+(SKY.conName[f[4]]||f[4]):'');
      if(STARS.some(x=>x[0]===f[0]))return; // already a hand-curated star with its own system
      if(f[0])add('hyg:'+i,f[0],sub);if(f[1])add('hyg:'+i,f[1],sub);if(st.hip[i])add('hyg:'+i,'HIP '+st.hip[i],sub);if(f[3])add('hyg:'+i,'HD '+f[3],sub);});
    dso.o.forEach((o,i)=>{const sub=(DSO_T[o[2]]||'deep-sky object').toLowerCase()+(o[8]?' · '+(SKY.conName[o[8]]||o[8]):'');[MESSIER[o[5]],o[4],o[5],o[6]].filter(Boolean).forEach(nm=>add('dso:'+i,nm,sub));});
    cons.c.forEach((c,i)=>{add('con:'+i,c.n,'constellation'+(c.e&&c.e!==c.n?' · the '+c.e:''));if(c.e&&c.e!==c.n)add('con:'+i,c.e,'constellation · '+c.n);});
    SKY.ready=true;const sp=$('#search');if(sp)sp.placeholder='Search planets, stars, constellations, Messier objects, galaxies…';
  }).catch(e=>{console.warn('Real sky data not loaded; using the generated star field.',e&&e.message);});}
// place every star as seen from the current system's star (parallax and brightness change with where you are)
function buildRealSky(){const st=SKY.st,n=st.ra.length,P=SKY.pts.geometry.attributes.position.array,M=SKY.pts.geometry.attributes.aMag.array;
  const hostLy=active==='sol'?null:physLy(active),hx=hostLy?hostLy.x/3.26156:0,hy=hostLy?hostLy.y/3.26156:0,hz=hostLy?hostLy.z/3.26156:0;const R=SKY.R;
  for(let i=0;i<n;i++){const ra=st.ra[i]/1000*DEG,de=st.dec[i]/1000*DEG,cd=Math.cos(de);let x=cd*Math.cos(ra),y=Math.sin(de),z=-cd*Math.sin(ra),m=st.mag[i]/100;const d=st.dist[i]/10;
    if(hostLy&&d>0){x=x*d-hx;y=y*d-hy;z=z*d-hz;const d2=Math.max(Math.hypot(x,y,z),1e-4);x/=d2;y/=d2;z/=d2;m+=5*Math.log10(d2/d);}
    P[i*3]=x*R;P[i*3+1]=y*R;P[i*3+2]=z*R;M[i]=m;}
  SKY.pts.geometry.attributes.position.needsUpdate=true;SKY.pts.geometry.attributes.aMag.needsUpdate=true;
  const L=SKY.lines.geometry.attributes.position.array;let k=0;const V=i=>[P[i*3],P[i*3+1],P[i*3+2]];
  SKY.cons.forEach(c=>{let sx=0,sy=0,sz=0,cn=0;c.l.forEach(l=>{for(let j=0;j<l.length-1;j++){const a=SKY.hipIx[l[j]],b=SKY.hipIx[l[j+1]];if(a==null||b==null){k+=6;continue;}const pa=V(a),pb=V(b);L.set(pa,k);L.set(pb,k+3);k+=6;sx+=pa[0]+pb[0];sy+=pa[1]+pb[1];sz+=pa[2]+pb[2];cn+=2;}});
    if(cn){const len=Math.hypot(sx,sy,sz)||1;c.o.position.set(sx/len*R,sy/len*R,sz/len*R);c.o.userData.ok=true;}else c.o.userData.ok=false;});
  SKY.lines.geometry.attributes.position.needsUpdate=true;SKY.host=active;placeGaia();}
// deep-sky galaxies that also exist as places to visit in the Cosmic tier
function dsoGalaxy(o){if(!SKY.galMap){SKY.galMap={};GALAXIES.forEach(G=>{const m=/(?:Messier |\bM)\s?(\d+)/.exec(G[1]),n=/NGC (\d+)/.exec(G[1]);if(m)SKY.galMap['M '+m[1]]=G[0];if(n)SKY.galMap['NGC '+n[1]]=G[0];if(/Andromeda/.test(G[1]))SKY.galMap['M 31']=G[0];if(/Triangulum/.test(G[1]))SKY.galMap['M 33']=G[0];});}
  return SKY.galMap[o[5]]||SKY.galMap[o[6]]||null;}
// which constellation a selection belongs to
function conOf(s){if(!s||!SKY.ready)return -1;return s.type==='con'?s.key:-1;}
function skyPt(s){if(s.type==='hyg'){const P=SKY.pts.geometry.attributes.position.array,i=s.key;return[P[i*3],P[i*3+1],P[i*3+2]];}const d=SKY.dso[s.key].d;return[d.x,d.y,d.z];}
function drawConHi(ci){const c=SKY.cons[ci],P=SKY.pts.geometry.attributes.position.array,L=SKY.hi.geometry.attributes.position.array,N=SKY.hin.geometry.attributes.position.array;let k=0,nn=0;const seen={};
  c.l.forEach(l=>{for(let j=0;j<l.length-1&&k<120*6;j++){const a=SKY.hipIx[l[j]],b=SKY.hipIx[l[j+1]];if(a==null||b==null)continue;for(const q of [a,b]){L[k++]=P[q*3]*0.999;L[k++]=P[q*3+1]*0.999;L[k++]=P[q*3+2]*0.999;if(!seen[q]&&nn<240){seen[q]=1;N[nn*3]=P[q*3]*0.999;N[nn*3+1]=P[q*3+1]*0.999;N[nn*3+2]=P[q*3+2]*0.999;nn++;}}}});
  SKY.hi.geometry.setDrawRange(0,k/3);SKY.hi.geometry.attributes.position.needsUpdate=true;SKY.hin.geometry.setDrawRange(0,nn);SKY.hin.geometry.attributes.position.needsUpdate=true;}
/* ESA Gaia DR3: about 150,000 more stars (G 7 to 9, fainter than the HYG stars above), with Gaia's colours and parallax distances.
   Built once by the Worker and served from /api/gaia.bin; fetched a few seconds after the sky is first shown, when the browser is idle.
   Brightest first in the file, so phones take only the stars to G 8.3. */
const GAIA={state:0,pts:null};
function loadGaia(){if(GAIA.state||!SKY.ready||window.__intro)return;GAIA.state=1;
  setTimeout(()=>(window.requestIdleCallback||setTimeout)(()=>fetch('api/gaia.bin').then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer();}).then(buf=>{
    const dv=new DataView(buf);if(String.fromCharCode(dv.getUint8(0),dv.getUint8(1),dv.getUint8(2),dv.getUint8(3))!=='GDR3')throw new Error('format');
    const N=dv.getUint32(4,true),g0=dv.getFloat32(8,true),g1=dv.getFloat32(12,true),gmax=matchMedia('(pointer:coarse)').matches?8.3:99;
    let n=0;while(n<N&&g0+dv.getUint8(16+n*8+4)/255*(g1-g0)<=gmax)n++;
    const ra=new Float32Array(n),de=new Float32Array(n),V=new Float32Array(n),pc=new Float32Array(n),col=new Float32Array(n*3);
    for(let i=0;i<n;i++){const o=16+i*8,G=g0+dv.getUint8(o+4)/255*(g1-g0),ci=dv.getInt8(o+5),c=ci===-128?0.8:ci/40,p=dv.getUint16(o+6,true)/20;
      ra[i]=dv.getUint16(o,true)/65535*TAU;de[i]=(dv.getUint16(o+2,true)/65535*180-90)*DEG;
      V[i]=G-(-0.02704+0.01424*c-0.2156*c*c+0.01426*c*c*c); // Gaia G to Johnson V (Gaia EDR3 documentation)
      pc[i]=p>0?1000/p:0;const rgb=bvRGB(0.08+0.72*c);col[i*3]=rgb[0];col[i*3+1]=rgb[1];col[i*3+2]=rgb[2];}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('aCol',new THREE.BufferAttribute(col,3));g.setAttribute('aMag',new THREE.BufferAttribute(new Float32Array(n),1));
    Object.assign(GAIA,{ra,de,V,pc,n});GAIA.pts=new THREE.Points(g,SKY.pts.material);GAIA.pts.frustumCulled=false;GAIA.pts.layers.set(1);realSky.add(GAIA.pts);placeGaia();
  }).catch(e=>{GAIA.state=2;console.warn('Gaia stars not loaded:',e&&e.message||e);}),{timeout:6000}),3500);}
// same placement as the HYG stars: seen from the current system's star, with parallax and brightness changing
function placeGaia(){if(!GAIA.pts)return;const P=GAIA.pts.geometry.attributes.position.array,M=GAIA.pts.geometry.attributes.aMag.array,R=SKY.R;
  const hostLy=active==='sol'?null:physLy(active),hx=hostLy?hostLy.x/3.26156:0,hy=hostLy?hostLy.y/3.26156:0,hz=hostLy?hostLy.z/3.26156:0;
  for(let i=0;i<GAIA.n;i++){const cd=Math.cos(GAIA.de[i]);let x=cd*Math.cos(GAIA.ra[i]),y=Math.sin(GAIA.de[i]),z=-cd*Math.sin(GAIA.ra[i]),m=GAIA.V[i];const d=GAIA.pc[i];
    if(hostLy&&d>0){x=x*d-hx;y=y*d-hy;z=z*d-hz;const d2=Math.max(Math.hypot(x,y,z),1e-4);x/=d2;y/=d2;z/=d2;m+=5*Math.log10(d2/d);}
    P[i*3]=x*R;P[i*3+1]=y*R;P[i*3+2]=z*R;M[i]=m;}
  GAIA.pts.geometry.attributes.position.needsUpdate=true;GAIA.pts.geometry.attributes.aMag.needsUpdate=true;}
