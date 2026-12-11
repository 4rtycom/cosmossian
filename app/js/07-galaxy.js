/* ================= TIER 3: GALAXY ================= */
LOADER.stage('Mapping the Milky Way');
const U_COSMIC={value:0};
// differential rotation: inner parts turn faster (flat rotation curve, softened so arms survive a session)
const rotU=r=>({uTime:U_COSMIC,uSpin:{value:r?r.spin:0},uRref:{value:r?r.rref:1},uRcore:{value:r?r.rcore:1}});
function rotAngle(r,R){return U_COSMIC.value*R.spin*lerp(1,R.rref/Math.max(r,R.rcore),0.3);}
let galMat;let galFocus='mw';const inMW=()=>tier==='galaxy'&&galFocus==='mw';
// Milky Way objects: key, name, kind, galactic longitude, latitude, distance (ly), two extra metrics, note
const MWOBJ=[
 ['cygx1','Cygnus X-1','Stellar black hole',71.33,3.07,7200,[['MASS','21 M☉',''],['COMPANION','blue supergiant','5.6-day orbit']],'The first object widely accepted as a black hole (1971–72), the subject of a famous Hawking–Thorne bet.'],
 ['gaiabh1','Gaia BH1','Stellar black hole',22.63,19.40,1560,[['MASS','9.6 M☉',''],['FOUND','2022','Gaia astrometry']],'The nearest known black hole: dormant, revealed only by the wobble of its Sun-like companion.'],
 ['gaiabh3','Gaia BH3','Stellar black hole',52.0,-4.5,1926,[['MASS','33 M☉','heaviest stellar BH in the Milky Way'],['FOUND','2024','Gaia astrometry']],'A dormant black hole of 33 solar masses orbiting an old, metal-poor star.'],
 ['v404','V404 Cygni','Stellar black hole',73.12,-2.09,7800,[['MASS','~9 M☉',''],['OUTBURST','2015','X-ray flaring']],'X-ray binary that woke up in 2015 after 26 quiet years.'],
 ['a0620','A0620-00','Stellar black hole',209.96,-6.54,3300,[['MASS','6.6 M☉',''],['OUTBURST','1975','X-ray nova']],'One of the closest known black holes, feeding on a K-type companion.'],
 ['sgr1806','SGR 1806-20','Magnetar',10.0,-0.24,42000,[['FIELD','~10¹¹ T','strongest known magnets'],['FLARE','27 Dec 2004','giant gamma-ray flare']],'Its 2004 giant flare was briefly brighter than the full Moon in gamma rays and disturbed Earth\'s ionosphere.'],
 ['vela','Vela Pulsar','Pulsar',263.55,-2.79,950,[['SPIN','11.2 / second',''],['AGE','~11,000 yr','supernova remnant']],'A spinning neutron star left by a supernova around 11,000 years ago.'],
 ['crab','Crab Nebula · SN 1054','Supernova remnant',184.56,-5.78,6500,[['SEEN','1054 CE','recorded by Chinese astronomers'],['PULSAR','30 / second','at its centre']],'Remnant of a supernova visible in daylight for 23 days in 1054.'],
 ['casa','Cassiopeia A','Supernova remnant',111.74,-2.13,11000,[['EXPLODED','~1680',''],['SIZE','~10 ly','expanding ~5,000 km/s']],'One of the youngest supernova remnants in the Milky Way and a bright radio source.'],
 ['tycho','Tycho\'s SN 1572','Supernova remnant',120.1,1.4,8000,[['SEEN','1572','by Tycho Brahe'],['TYPE','Ia','white-dwarf explosion']],'Tycho Brahe\'s new star, which showed the heavens could change.'],
 ['kepler','Kepler\'s SN 1604','Supernova remnant',4.5,6.8,20000,[['SEEN','1604','by Johannes Kepler'],['TYPE','Ia','white-dwarf explosion']],'The last supernova in our galaxy seen with the naked eye.'],
 ['etacar','Eta Carinae','Hypergiant binary',287.6,-0.63,7500,[['MASS','~100+ M☉','primary star'],['ERUPTION','1843','Great Eruption']],'A doomed giant that briefly became the second-brightest star in the sky in 1843; a likely future supernova.'],
 ['orion','Orion Nebula','Star-forming nebula',209.01,-19.38,1344,[['SIZE','~24 ly',''],['STARS','~2,000','young, forming now']],'The nearest large star-forming region, visible to the naked eye.'],
 ['eagle','Eagle Nebula · Pillars of Creation','Star-forming nebula',16.95,0.79,5700,[['PILLARS','~4–5 ly tall',''],['IMAGED','1995 / 2022','Hubble, JWST']],'Columns of gas and dust where new stars are being born.'],
 ['carina','Carina Nebula','Star-forming nebula',287.6,-0.9,8500,[['SIZE','~230 ly',''],['STARS','many O-type','among the most massive known']],'One of the largest, brightest nebulae in the sky; the Cosmic Cliffs were JWST\'s first-image showpiece.'],
 ['omegacen','Omega Centauri','Globular cluster',309.1,15.0,17000,[['STARS','~10 million',''],['BLACK HOLE','≥8,200 M☉','intermediate-mass, 2024']],'The Milky Way\'s largest globular cluster, probably the stripped core of a captured dwarf galaxy.'],
 ['47tuc','47 Tucanae','Globular cluster',305.9,-44.9,14700,[['STARS','~1 million',''],['AGE','~13 billion yr','']],'Dense, ancient cluster packed with millisecond pulsars.'],
 ['m13','Great Hercules Cluster (M13)','Globular cluster',59.0,40.9,22200,[['STARS','~300,000',''],['AGE','~11.7 billion yr','']],'The brightest globular in the northern sky; target of the 1974 Arecibo message.'],
 ['m4','M4','Globular cluster',350.97,15.97,7200,[['STARS','~100,000',''],['NOTE','one of the nearest','globulars']],'One of the closest globular clusters, rich in ancient white dwarfs.'],
 ['m22','M22','Globular cluster',9.89,-7.55,10600,[['STARS','~80,000',''],['NOTE','planetary nebula inside','']],'Bright globular near the galactic bulge; one of the few known to contain a planetary nebula.'],
 ['m15','M15','Globular cluster',65.0,-27.3,33600,[['STARS','>100,000',''],['CORE','core-collapsed','very dense']],'One of the densest globulars, with a collapsed core.'],
 ['m3','M3','Globular cluster',42.2,78.7,33900,[['STARS','~500,000',''],['NOTE','~270 variable stars','']],'Famous for its many RR Lyrae variable stars, high above the disk.'],
 ['m5','M5','Globular cluster',3.86,46.8,24500,[['STARS','>100,000',''],['AGE','~13 billion yr','']],'One of the oldest globular clusters in the Milky Way.'],
 ['ngc6397','NGC 6397','Globular cluster',338.17,-11.96,7800,[['STARS','~400,000',''],['AGE','~13.4 billion yr','']],'Among the closest and oldest globulars.'],
 ['pal5','Palomar 5','Globular cluster',0.85,45.86,76000,[['TIDAL TAILS','~30,000 ly',''],['STATE','being torn apart','']],'A loose cluster stretched into long tidal streams by the Milky Way\'s gravity.'],
 ['pleiades','Pleiades (M45)','Open cluster',166.57,-23.52,444,[['STARS','~1,000',''],['AGE','~100 million yr','']],'The Seven Sisters: a young, blue cluster visible to the naked eye.'],
 ['hyades','Hyades','Open cluster',180.06,-22.34,153,[['STARS','~700',''],['AGE','~625 million yr','']],'The nearest open cluster to the Sun, forming the face of Taurus.'],
 ['beehive','Beehive Cluster (M44)','Open cluster',205.9,32.5,577,[['STARS','~1,000',''],['AGE','~600 million yr','']],'A bright open cluster in Cancer with known exoplanets.'],
 ['doublecl','Double Cluster','Open cluster',134.6,-3.7,7500,[['CLUSTERS','h and χ Persei',''],['AGE','~14 million yr','']],'Two young clusters side by side in Perseus.'],
 ['wd1','Westerlund 1','Super star cluster',339.55,-0.40,12900,[['MASS','~50,000 M☉','most massive young cluster'],['AGE','~4 million yr','']],'The most massive young star cluster known in the Milky Way.'],
 ['arches','Arches Cluster','Super star cluster',0.12,0.02,25000,[['DENSITY','densest known','young cluster'],['DISTANCE TO CORE','~100 ly','']],'An extremely dense young cluster near the galactic centre.'],
 ['lagoon','Lagoon Nebula (M8)','Star-forming nebula',6.0,-1.2,4100,[['SIZE','~110 ly',''],['STARS','young cluster NGC 6530','']],'A giant cloud lit by hot young stars, visible to the naked eye.'],
 ['trifid','Trifid Nebula (M20)','Star-forming nebula',7.0,-0.2,5200,[['TYPE','emission + reflection',''],['AGE','~300,000 yr','']],'Split into three lobes by dark dust lanes.'],
 ['omega','Omega Nebula (M17)','Star-forming nebula',15.1,-0.7,5500,[['SIZE','~40 ly',''],['MASS','~800 M☉','gas']],'One of the brightest star-forming regions in the galaxy.'],
 ['rosette','Rosette Nebula','Star-forming nebula',206.3,-2.1,5200,[['SIZE','~130 ly',''],['CLUSTER','NGC 2244','']],'A rose-shaped cloud hollowed out by the winds of its central cluster.'],
 ['horsehead','Horsehead Nebula','Dark nebula',206.9,-16.6,1375,[['SIZE','~3.5 ly',''],['PART OF','Orion molecular cloud','']],'A dark dust cloud silhouetted against glowing hydrogen.'],
 ['northam','North America Nebula','Star-forming nebula',85.6,-0.7,2590,[['SIZE','~90 ly',''],['SHAPE','like the continent','']],'An emission nebula shaped like North America.'],
 ['sgrb2','Sagittarius B2','Molecular cloud',0.67,-0.04,26000,[['MASS','~3 million M☉',''],['NOTE','complex organic molecules','']],'One of the largest molecular clouds, near the galactic centre; it contains alcohols and amino-acid precursors.'],
 ['ring','Ring Nebula (M57)','Planetary nebula',63.2,13.97,2570,[['SIZE','~1.3 ly',''],['CENTRAL STAR','white dwarf','']],'Glowing shell thrown off by a dying Sun-like star.'],
 ['helix','Helix Nebula','Planetary nebula',36.16,-57.12,650,[['SIZE','~2.9 ly',''],['NOTE','one of the nearest','planetary nebulae']],'The "Eye of God": a nearby planetary nebula.'],
 ['catseye','Cat\'s Eye Nebula','Planetary nebula',96.47,29.95,3300,[['AGE','~1,000 yr','core'],['NOTE','very complex shells','']],'One of the most structurally complex nebulae known.'],
 ['dumbbell','Dumbbell Nebula (M27)','Planetary nebula',60.8,-3.7,1360,[['SIZE','~1.4 ly',''],['AGE','~10,000 yr','']],'The first planetary nebula ever discovered (1764).'],
 ['veil','Veil Nebula · Cygnus Loop','Supernova remnant',74.0,-8.5,2400,[['AGE','~10,000–20,000 yr',''],['SIZE','~110 ly','']],'Delicate filaments of a supernova that exploded thousands of years ago.'],
 ['sn1006','SN 1006','Supernova remnant',327.6,14.6,7200,[['SEEN','1006 CE','brightest supernova on record'],['TYPE','Ia','']],'Recorded worldwide; it was bright enough to read by at night.'],
 ['g19','G1.9+0.3','Supernova remnant',1.9,0.3,28000,[['AGE','~120 yr','youngest known in the galaxy'],['SEEN','hidden by dust','']],'The youngest known supernova remnant in the Milky Way; its light reached Earth around 1900, unseen behind dust.'],
 ['sgr1935','SGR 1935+2154','Magnetar',57.25,0.82,21000,[['EVENT','28 Apr 2020','fast radio burst'],['TYPE','magnetar','']],'The first fast radio burst traced to a source inside our own galaxy.'],
 ['hulse','Hulse–Taylor pulsar','Binary pulsar',49.97,2.12,21000,[['DISCOVERED','1974','Nobel Prize 1993'],['ORBIT','7.75 hours','shrinking']],'Its shrinking orbit gave the first evidence of gravitational waves.'],
 ['sgrdsph','Sagittarius Dwarf Galaxy','Satellite galaxy',5.6,-14.2,70000,[['STATE','being absorbed',''],['STREAM','wraps the Milky Way','']],'A dwarf galaxy being torn apart and absorbed by the Milky Way.'],
 ['lmcmw','Large Magellanic Cloud','Satellite galaxy',280.47,-32.89,163000,[['DIAMETER','~32,000 ly',''],['STARS','~30 billion','']],'The Milky Way\'s largest satellite galaxy.'],
 ['smcmw','Small Magellanic Cloud','Satellite galaxy',302.8,-44.3,200000,[['DIAMETER','~19,000 ly',''],['STARS','~3 billion','']],'A dwarf irregular companion of the Milky Way.']
];
const galaxy=new THREE.Group();scene.add(galaxy);
const GAL={};
// Gaia EDR3 map of young-star overdensity within 6 kpc of the Sun (Poggio et al. 2021); see tools/data/mw_gaia.py. Without it the generated arms are used everywhere.
let MWMAP=null;
if(!/[?&]mwmap=0/.test(location.search))try{const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),5000),rs=await fetch('data/mw-gaia-ums.bin',{signal:ac.signal});
  if(rs.ok){const buf=await rs.arrayBuffer(),dv=new DataView(buf);clearTimeout(tm);
    if(dv.getUint32(0,true)===0x3147574d){const n=dv.getUint16(4,true);if(buf.byteLength>=16+2*n*n)MWMAP={n,half:dv.getFloat32(8,true),range:dv.getFloat32(12,true),over:new Uint8Array(buf,16,n*n),cover:new Uint8Array(buf,16+n*n,n*n)};}}
}catch(e){MWMAP=null;}
(()=>{
  const DENSE=matchMedia('(pointer:fine)').matches&&!matchMedia('(pointer:coarse)').matches,N=DENSE?1200000:380000,pos=new Float32Array(N*3),col=new Float32Array(N*3),siz=new Float32Array(N);
  const b=Math.tan(13*DEG),a0=0.35,r0=38;
  const sagOff=a0-Math.log(200/r0)/b;
  const arms=[{n:'Perseus Arm',off:sagOff-Math.PI/2,w:.3},{n:'Scutum–Centaurus Arm',off:sagOff+Math.PI/2,w:.3},{n:'Sagittarius Arm',off:sagOff,w:.17},{n:'Norma Arm',off:sagOff+Math.PI,w:.17}];
  const spurOff=a0-Math.log(260/r0)/b, barAng=a0+0.47;
  const gauss=()=>{let u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(TAU*v);};
  // the measured region: X toward the Galactic centre, Y toward longitude 90, in kpc from the Sun; 1 kpc = 32.616 scene units (100 ly each)
  const KPC=32.616,sunX=260*Math.cos(a0),sunZ=260*Math.sin(a0),gcX=-Math.cos(a0),gcZ=-Math.sin(a0),tgX=Math.sin(a0),tgZ=-Math.cos(a0);
  const gaiaCover=(x,z)=>{if(!MWMAP)return 0;const dx=x-sunX,dz=z-sunZ,n=MWMAP.n,i=Math.round(((dx*gcX+dz*gcZ)/KPC/MWMAP.half*.5+.5)*(n-1)),j=Math.round(((dx*tgX+dz*tgZ)/KPC/MWMAP.half*.5+.5)*(n-1));
    return i<0||j<0||i>=n||j>=n?0:MWMAP.cover[i*n+j]/255;};
  // draw a place from the measured map; pw sharpens it toward the densest parts
  const gaiaCdf={};
  const gaiaDraw=pw=>{let C=gaiaCdf[pw];const n=MWMAP.n;
    if(!C){C=gaiaCdf[pw]=new Float32Array(n*n);let a=0;for(let k=0;k<n*n;k++){const ov=(MWMAP.over[k]/255*2-1)*MWMAP.range;a+=MWMAP.cover[k]/255*Math.pow(Math.max(0.04,1+ov),pw);C[k]=a;}}
    const t=Math.random()*C[n*n-1];let lo=0,hi=n*n-1;while(lo<hi){const m=(lo+hi)>>1;if(C[m]<t)lo=m+1;else hi=m;}
    const X=(((lo/n|0)+Math.random()-.5)/(n-1)*2-1)*MWMAP.half*KPC,Y=((lo%n+Math.random()-.5)/(n-1)*2-1)*MWMAP.half*KPC;
    return [sunX+X*gcX+Y*tgX,sunZ+X*gcZ+Y*tgZ];};
  const gaiaMove=(x,z,pw)=>MWMAP&&Math.random()<gaiaCover(x,z)?gaiaDraw(pw):null;
  // outer disk warp: rises on one side, dips on the other (real warp amplitude ~ few thousand ly at the edge)
  const warpY=(x,z)=>{const r=Math.hypot(x,z);if(r<300)return 0;return Math.sin(Math.atan2(z,x)-0.8)*Math.pow(r-300,1.5)*0.004;};
  for(let i=0;i<N;i++){
    const u=Math.random();let x,y,z,c,s;
    if(u<0.2){
      const along=gauss()*58,across=gauss()*22;
      x=Math.cos(barAng)*along-Math.sin(barAng)*across;z=Math.sin(barAng)*along+Math.cos(barAng)*across;
      const ex=Math.exp(-Math.abs(along)/80);
      y=Math.random()<0.5?(Math.random()<0.5?-1:1)*Math.abs(along)*(0.22+Math.random()*0.28)*ex+gauss()*4:gauss()*13*Math.exp(-Math.abs(along)/90);
      c=[1,.74+Math.random()*.12,.42+Math.random()*.14];s=1.3+Math.random()*1.2;
    }else if(u<0.84){
      let arm,k=Math.random()*0.94,acc=0;for(const A of arms){acc+=A.w;if(k<=acc){arm=A;break;}}arm=arm||arms[0];
      let r,off=arm.off,spread;
      if(u>0.832){r=225+Math.random()*80;off=spurOff;spread=19;}else{r=r0+480*Math.pow(Math.random(),0.85);spread=6+r*0.05;}
      const th=Math.log(r/r0)/b+off,rr=r+gauss()*spread,j=gauss()*0.03;
      x=rr*Math.cos(th+j);z=rr*Math.sin(th+j);const gm=gaiaMove(x,z,1.3);if(gm){x=gm[0];z=gm[1];}y=gauss()*(1.6+2.2*(1-r/520)+Math.max(0,r-320)*0.022)+warpY(x,z);
      const t=sstep(0,1,r/330);c=[lerp(1,.55,t),lerp(.84,.72,t),lerp(.58,1,t)];s=1+Math.random()*1.1;if(gm)c=[.6,.74,1];
      const q=Math.random();if(q<0.012){c=[1,.5,.66];s=1.8;}else if(q<0.04){c=[.8,.9,1];s=2.2;}
    }else{
      const r=Math.min(-Math.log(1-Math.random()*0.995)*150,560),a=Math.random()*TAU;
      x=r*Math.cos(a);z=r*Math.sin(a);y=gauss()*(Math.random()<0.4?9:3.5)+warpY(x,z);c=Math.random()<0.4?[.72,.62,.5]:[.55,.58,.72];s=0.9;
    }
    pos.set([x,y,z],i*3);const q=Math.random(),br=0.2+0.9*q*q*q*q; // many faint stars, a few bright ones: like a real star count
    col.set([c[0]*br,c[1]*br,c[2]*br],i*3);siz[i]=s*(0.55+0.7*q);
  }
  galMat=(maxPx,soft,gain,rot)=>extOpts(new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:Object.assign({uPR:{value:1},uMax:{value:maxPx},uGain:{value:gain},uExp:G_EXP},rotU(rot)),
    vertexShader:`attribute vec3 aColor;attribute float aSize;uniform float uPR,uMax,uGain,uExp;varying vec3 vC;
uniform float uTime,uSpin,uRref,uRcore;
vec3 rotP(vec3 p){if(uSpin==0.)return p;float r=length(p.xz);float a=uTime*uSpin*mix(1.0,uRref/max(r,uRcore),0.3);float c=cos(a),s=sin(a);return vec3(c*p.x-s*p.z,p.y,s*p.x+c*p.z);}
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){vec4 mv=modelViewMatrix*vec4(rotP(position),1.);gl_Position=projectionMatrix*mv;float s=aSize*uPR*900./max(-mv.z,1e-3);
float ps=clamp(s,1.0,uMax*uPR);gl_PointSize=ps;
// energy-conserving: brightness tracks true size, spread over the clamped sprite
vC=aColor*uGain*uExp*min(s,1.0)*min(1.0,(s*s)/(ps*ps)+0.35);
#include <logdepthbuf_vertex>
}`,
    fragmentShader:`varying vec3 vC;
#include <logdepthbuf_pars_fragment>
void main(){
#include <logdepthbuf_fragment>
vec2 d=gl_PointCoord-0.5;float r2=dot(d,d)*4.;float a=${soft?'exp(-r2*3.2)*(1.-r2)':'exp(-r2*9.)'};if(r2>1.)discard;gl_FragColor=vec4(vC*a,1.);}`}));
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('aColor',new THREE.BufferAttribute(col,3));g.setAttribute('aSize',new THREE.BufferAttribute(siz,1));
  const MWR={spin:-TAU/230,rref:260,rcore:40};GAL.rot=MWR;GAL.rotItems=[];
  const m=galMat(3.2,false,1.0,MWR);GAL.mats=[m];
  const pts=new THREE.Points(g,m);pts.frustumCulled=false;galaxy.add(pts);
  // soft glow: large faint particles tracing bulge and arms
  {const HN=7000,hp=new Float32Array(HN*3),hc=new Float32Array(HN*3),hs=new Float32Array(HN);
   for(let i=0;i<HN;i++){let x,y,z,c,sz;
     if(i<1800){const along=gauss()*52,across=gauss()*24;x=Math.cos(barAng)*along-Math.sin(barAng)*across;z=Math.sin(barAng)*along+Math.cos(barAng)*across;y=gauss()*7;c=[1,.68,.38];sz=34+Math.random()*40;}
     else{const A=arms[i%4];const r=r0+470*Math.pow(Math.random(),0.9),th=Math.log(r/r0)/b+A.off,rr=r+gauss()*(5+r*0.03);x=rr*Math.cos(th);z=rr*Math.sin(th);const gm=gaiaMove(x,z,2.);if(gm){x=gm[0];z=gm[1];}y=gauss()*2.5;
       const t=sstep(0,1,r/320);c=[lerp(1,.42,t),lerp(.74,.58,t),lerp(.48,1,t)];if(Math.random()<0.05)c=[.95,.38,.55];sz=20+Math.random()*30;}
     hp.set([x,y,z],i*3);hc.set(c,i*3);hs[i]=sz;}
   const hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.BufferAttribute(hp,3));hg.setAttribute('aColor',new THREE.BufferAttribute(hc,3));hg.setAttribute('aSize',new THREE.BufferAttribute(hs,1));
   const hm=galMat(220,true,0.028,MWR);GAL.mats.push(hm);const hpts=new THREE.Points(hg,hm);hpts.frustumCulled=false;galaxy.add(hpts);}
  {const P=[],Cc=[],Sz=[];
   for(let i=0;i<900;i++){const A=arms[i%4];const r=r0+60+420*Math.pow(Math.random(),0.9),th=Math.log(r/r0)/b+A.off,rr=r+gauss()*(3+r*0.02);
     let x=rr*Math.cos(th),z=rr*Math.sin(th);const gm=gaiaMove(x,z,3);if(gm){x=gm[0];z=gm[1];}P.push(x,gauss()*1.2+warpY(x,z),z);const blue=Math.random()<0.12;Cc.push(...(blue?[0.35,0.55,1.0]:[1.0,0.28+Math.random()*0.12,0.5]));Sz.push(blue?4+Math.random()*5:5+Math.random()*11);}
   const hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));hg.setAttribute('aColor',new THREE.Float32BufferAttribute(Cc,3));hg.setAttribute('aSize',new THREE.Float32BufferAttribute(Sz,1));
   const nm=galMat(120,true,0.09,MWR);GAL.mats.push(nm);const np=new THREE.Points(hg,nm);np.frustumCulled=false;galaxy.add(np);}
  const addPts=(P,Cc,Sz,m)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aColor',new THREE.Float32BufferAttribute(Cc,3));g.setAttribute('aSize',new THREE.Float32BufferAttribute(Sz,1));
    GAL.mats.push(m);const pts=new THREE.Points(g,m);pts.frustumCulled=false;galaxy.add(pts);return pts;};
  // stellar halo + ~150 globular clusters (spherical, extends far above and below the disk)
  {const P=[],Cc=[],Sz=[];
   for(let i=0;i<14000;i++){const r=Math.min(30+140*Math.pow(-Math.log(1-Math.random()*0.995),1.6),1300),ct=Math.random()*2-1,ph=Math.random()*TAU,st=Math.sqrt(1-ct*ct);
     P.push(r*st*Math.cos(ph),r*ct*0.8,r*st*Math.sin(ph));const k=0.35+Math.random()*0.25;Cc.push(k,k*.85,k*.65);Sz.push(0.9);}
   // globular clusters are drawn at their real catalogue positions below (one per named cluster)
   addPts(P,Cc,Sz,galMat(2.4,false,0.9));}
  // dust lanes: thin, dark, hugging the inner (concave) edge of each arm, plus a ring around the bar
  {const P=[],Cc=[],Sz=[];
   for(let i=0;i<5000;i++){const A=arms[i%4];const r=120+380*Math.pow(Math.random(),0.8),th=Math.log(r/r0)/b+A.off,rr=r-(4+r*0.035)+gauss()*(2+r*0.012);
     const x=rr*Math.cos(th),z=rr*Math.sin(th);if(Math.random()<gaiaCover(x,z))continue;P.push(x,gauss()*(0.9+Math.max(0,r-320)*0.01)+warpY(x,z),z);Cc.push(0.4+Math.random()*0.4,0,0);Sz.push(3+Math.random()*4);}
   // feathered spurs: thin dark filaments that branch off the lanes across the arms
   for(let sp=0;sp<260;sp++){const A=arms[sp%4];const r=r0+50+410*Math.pow(Math.random(),0.85),th=Math.log(r/r0)/b+A.off,rr=r-(4+r*0.035);
     let x=rr*Math.cos(th),z=rr*Math.sin(th),dir=th+0.55+Math.random()*0.5;const len=14+Math.random()*40,st=0.6+r*0.002;
     for(let j=0;j<len;j++){dir+=gauss()*0.08;x+=Math.cos(dir)*st;z+=Math.sin(dir)*st;if(Math.random()<gaiaCover(x,z))continue;const f=1-j/len;P.push(x+gauss()*0.3,gauss()*0.5+warpY(x,z),z+gauss()*0.3);Cc.push((0.35+Math.random()*0.4)*f+0.1,0,0);Sz.push(2+Math.random()*3);}}
   const dp=addPts(P,Cc,Sz,dustMat(90,0.26,MWR));dp.renderOrder=5;}
  // the diffuse light of the unresolved stars: one smooth sheet that carries the bulge, bar, arms, dust lanes and star-forming knots,
  // so the galaxy reads as a continuous glowing disk (as in a long exposure) and the particles above only add the sparkle
  {const offs=arms.map(A=>A.off),ws=arms.map(A=>A.w/0.3);
   let gaiaTex=null;if(MWMAP){const n=MWMAP.n,d=new Uint8Array(n*n*4);for(let i=0;i<n;i++)for(let j=0;j<n;j++){const k=(j*n+i)*4;d[k]=MWMAP.over[i*n+j];d[k+1]=MWMAP.cover[i*n+j];d[k+3]=255;}
     gaiaTex=new THREE.DataTexture(d,n,n,THREE.RGBAFormat);gaiaTex.magFilter=gaiaTex.minFilter=THREE.LinearFilter;gaiaTex.needsUpdate=true;}
   const dm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
    uniforms:Object.assign({uExp:G_EXP,uOff:{value:offs},uW:{value:ws},uBar:{value:barAng},uB:{value:b},uGain:{value:0.42},uGaia:{value:gaiaTex},uGaiaOn:{value:MWMAP?1:0},uSun:{value:new THREE.Vector2(sunX,sunZ)},uGc:{value:new THREE.Vector2(gcX,gcZ)},uTg:{value:new THREE.Vector2(tgX,tgZ)},uGk:{value:new THREE.Vector2(MWMAP?1/(2*MWMAP.half*KPC):0,MWMAP?MWMAP.range:1)}},rotU(MWR)),
    vertexShader:`varying vec2 vP;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
#include <logdepthbuf_vertex>
}`,
    fragmentShader:`varying vec2 vP;uniform float uTime,uSpin,uRref,uRcore,uExp,uBar,uB,uGain;uniform float uOff[4],uW[4];uniform sampler2D uGaia;uniform float uGaiaOn;uniform vec2 uSun,uGc,uTg,uGk;
#include <logdepthbuf_pars_fragment>
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(17.3,9.1);a*=.5;}return s;}
void main(){
#include <logdepthbuf_fragment>
float r=length(vP);if(r>560.)discard;
float ang=uTime*uSpin*mix(1.,uRref/max(r,uRcore),.3);float th=atan(vP.y,vP.x)-ang;
vec2 q=r*vec2(cos(th),sin(th));
float arm=0.,lane=0.,spine=0.;
for(int k=0;k<4;k++){float t=log(max(r,2.)/38.)/uB+uOff[k];float d=th-t;d-=6.2831853*floor((d+3.1415927)/6.2831853);
  float perp=d*r*0.222;float w=9.+r*.07;float wk=uW[k];
  arm+=wk*exp(-perp*perp/(w*w));spine+=wk*exp(-perp*perp/(w*w*.12));
  float pl=perp-(4.+r*.035);float wl=(2.2+r*.014);lane+=exp(-pl*pl/(wl*wl))*smoothstep(55.,110.,r);}
// near the Sun the arms are the measured ones: Gaia's map of young stars replaces the drawn spirals, fading out at its edge
if(uGaiaOn>.5){vec2 dp=q-uSun;vec2 guv=vec2(dot(dp,uGc),dot(dp,uTg))*uGk.x+.5;
  if(guv.x>0.&&guv.x<1.&&guv.y>0.&&guv.y<1.){vec4 gt=texture2D(uGaia,guv);float ov=(gt.r*2.-1.)*uGk.y,cv=gt.g;
    arm=mix(arm,smoothstep(-.55,.8,ov)*1.3,cv);spine=mix(spine,smoothstep(.4,1.05,ov)*.9,cv);lane*=1.-cv;}}
float n1=fbm(q*.035),n2=fbm(q*.12+3.),n3=fbm(q*.45+7.);
float mott=.75+.5*n2;
// bulge and bar
float bul=exp(-pow(r/30.,.8))*.85+exp(-r/80.)*.22;
vec2 bq=vec2(cos(uBar),sin(uBar));float al=dot(q,bq),ac=dot(q,vec2(-bq.y,bq.x));
float bar=exp(-(al*al)/(2.*62.*62.)-(ac*ac)/(2.*17.*17.))*.55;
float disk=exp(-r/150.);
float out_=smoothstep(40.,340.,r);
vec3 warm=vec3(1.,.74,.44),cool=vec3(.52,.66,1.);
vec3 diskC=mix(vec3(1.,.82,.58),vec3(.62,.72,1.),out_);
vec3 col=warm*(bul+bar*.9)+diskC*(disk*.42+arm*disk*1.25*mott*(.5+.5*smoothstep(25.,90.,r)));
// star-forming knots along the arms, and a bright thread on each arm's spine
float kn=smoothstep(.62,.9,n3)*spine*smoothstep(50.,140.,r);
col+=vec3(1.,.42,.62)*kn*.9*disk*2.4+cool*spine*disk*.55*n3;
// dust: lanes on the inner edge of each arm, a mottled veil over the inner disk and a dark ring round the bar
float dust=clamp(lane*(.55+.7*n2)+smoothstep(.55,.8,n1)*.35*smoothstep(0.,60.,r)*disk*2.2+exp(-pow((r-66.)/9.,2.))*.5*smoothstep(.3,.7,n3),0.,.92);
col*=1.-dust;
col*=smoothstep(560.,380.,r);
col*=uGain*uExp;
gl_FragColor=vec4(col,1.);}`});
   const dg=new THREE.PlaneGeometry(1120,1120);dg.rotateX(-Math.PI/2);const dsk=new THREE.Mesh(dg,dm);dsk.frustumCulled=false;dsk.renderOrder=-1;galaxy.add(dsk);GAL.disk=dsk;}
  const bulge=new THREE.Sprite(spriteMat(TEX_GLOW,'#ffb35c',.12));bulge.scale.set(160,160,1);galaxy.add(bulge);
  const sgr=iconSprite('black hole',0.08);sgr.material.opacity=0;sgr.userData.pick={type:'gal',key:'sgra'};galaxy.add(sgr);GAL.sgr=sgr;
  const sunPos=new V3(260*Math.cos(a0),0,260*Math.sin(a0));GAL.sunPos=sunPos;
  const sm=new THREE.Sprite(spriteMat(TEX_GLOW,'#ffaa00',1));sm.position.copy(sunPos);sm.scale.set(16,16,1);sm.material.opacity=0;sm.userData.pick={type:'gal',key:'sun'};galaxy.add(sm);GAL.sunMarker=sm;GAL.rotItems.push({o:sm,b:sm.position.clone()});
  const ringG=new THREE.RingGeometry(9,10,64);ringG.rotateX(-Math.PI/2);
  const ring=new THREE.Mesh(ringG,new THREE.MeshBasicMaterial({color:0xffaa00,transparent:true,opacity:.8,side:THREE.DoubleSide,depthWrite:false}));ring.position.copy(sunPos);ring.visible=false;galaxy.add(ring);GAL.sunRing=ring;GAL.rotItems.push({o:ring,b:ring.position.clone()});
  addLabel('Sagittarius A*',sgr,'gal',inMW,'','bh').pick={type:'gal',key:'sgra'};
  addLabel('You are here · Sun',sm,'gal',inMW,'','stars').pick={type:'gal',key:'sun'};
  arms.forEach(A=>{const r=400,th=Math.log(r/r0)/b+A.off;const o=new THREE.Object3D();o.position.set(r*Math.cos(th),0,r*Math.sin(th));galaxy.add(o);GAL.rotItems.push({o,b:o.position.clone()});addLabel(A.n,o,'gal',inMW);});
  {const r=262,th=Math.log(r/r0)/b+spurOff+0.12;const o=new THREE.Object3D();o.position.set(r*Math.cos(th),0,r*Math.sin(th));galaxy.add(o);GAL.rotItems.push({o,b:o.position.clone()});addLabel('Orion Spur',o,'gal',inMW);}
  const toGC=sunPos.clone().negate().normalize(),tg=new V3(Math.sin(a0),0,-Math.cos(a0));GAL.objPick=[];GAL.objs={};
  const galPos=(l,bb,ly)=>{l*=DEG;bb*=DEG;return toGC.clone().multiplyScalar(Math.cos(bb)*Math.cos(l)).addScaledVector(tg,Math.cos(bb)*Math.sin(l)).add(new V3(0,Math.sin(bb),0)).multiplyScalar(ly/100).add(sunPos);};GAL.galPos=galPos;GAL.gcDir=(l,bb)=>galPos(l,bb,100).sub(sunPos).normalize();
  const outerTh=Math.log(437/r0)/b+arms[3].off;
  [['Galactic bar · ~27,000 ly long',new V3(Math.cos(barAng)*125,0,Math.sin(barAng)*125),1],
   ['Boxy / peanut bulge',new V3(0,34,0),0],
   ['Central Molecular Zone',new V3(-14,0,8),1],
   ['3-kpc arm',new V3(Math.cos(barAng+1.7)*98,0,Math.sin(barAng+1.7)*98),1],
   ['Fermi bubble (north) · gamma rays',new V3(0,150,0),0],
   ['Fermi bubble (south)',new V3(0,-150,0),0],
   ['Thin disk · ~1,000 ly thick',new V3(Math.cos(a0+2.4)*330,0,Math.sin(a0+2.4)*330),1],
   ['Thick disk · older stars',new V3(Math.cos(a0+3.6)*200,14,Math.sin(a0+3.6)*200),1],
   ['Stellar halo · old stars & globular clusters',new V3(300,420,-200),0],
   ['Disk warp',new V3(Math.cos(0.8+Math.PI/2)*500,warpY(Math.cos(0.8+Math.PI/2)*500,Math.sin(0.8+Math.PI/2)*500),Math.sin(0.8+Math.PI/2)*500),1],
   ['Outer Arm',new V3(437*Math.cos(outerTh),0,437*Math.sin(outerTh)),1],
   ...(MWMAP?[['Arms measured by Gaia · within ~18,000 ly',galPos(125,0,15500),1]]:[]),
   ['Local Bubble',galPos(0,90,300),1],
   ['Radcliffe Wave',galPos(150,-8,1300),1],
   ['Gould Belt',galPos(200,-18,600),1]
  ].forEach(([t,pos,rot])=>{const o=new THREE.Object3D();o.position.copy(pos);galaxy.add(o);if(rot)GAL.rotItems.push({o,b:pos.clone()});addLabel(t,o,'gal',inMW,'','regions');});
  [150,-150].forEach(y=>{const f=new THREE.Sprite(spriteMat(TEX_GLOW,'#8fb8ff',.05));f.scale.set(230,300,1);f.position.set(0,y,0);galaxy.add(f);});
  MWOBJ.forEach(o=>{const l=o[3]*DEG,bb=o[4]*DEG,d=o[5]/100;
    const dir=toGC.clone().multiplyScalar(Math.cos(bb)*Math.cos(l)).addScaledVector(tg,Math.cos(bb)*Math.sin(l)).add(new V3(0,Math.sin(bb),0));
    const sp=iconSprite(o[2],/black hole/i.test(o[2])?0.062:0.045);sp.material.opacity=0;sp.position.copy(sunPos).addScaledVector(dir,d);sp.userData.pick={type:'mwo',key:o[0]};galaxy.add(sp);GAL.objPick.push(sp);GAL.rotItems.push({o:sp,b:sp.position.clone()});
    if(/cluster/i.test(o[2])){const P=[],Cc=[],Sz=[],n=/globular/i.test(o[2])?160:70,w=/globular/i.test(o[2])?1.1:0.6;
      for(let k=0;k<n;k++){const r=w*Math.pow(Math.random(),1.6)*2.2,ct=Math.random()*2-1,ph=Math.random()*TAU,st=Math.sqrt(1-ct*ct);P.push(r*st*Math.cos(ph),r*ct,r*st*Math.sin(ph));Cc.push(...(/globular/i.test(o[2])?[1,.84,.58]:[.75,.85,1]));Sz.push(1.0);}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aColor',new THREE.Float32BufferAttribute(Cc,3));g.setAttribute('aSize',new THREE.Float32BufferAttribute(Sz,1));
      const m=galMat(2.4,false,0.9);GAL.mats.push(m);const gp=new THREE.Points(g,m);gp.frustumCulled=false;gp.position.copy(sp.position);galaxy.add(gp);GAL.rotItems.push({o:gp,b:gp.position.clone()});}
    GAL.objs[o[0]]={o,sp,label:addLabel(o[1]+`<span class="mult">${o[2]}</span>`,sp,'gal',inMW,'',catOf(o[2]))};GAL.objs[o[0]].label.pick={type:'mwo',key:o[0]};});
  // ---- the halo: every known globular cluster (Harris 1996, 2010 edition: 157 clusters, with their measured direction and distance)
  // and the two Magellanic Clouds as star clouds at their real places, so the space round the disk is no longer empty
  {const GC=[["47 Tuc",305.89,-44.89,4.5],["NGC 288",152.3,-89.38,8.9],["NGC 362",301.53,-46.25,8.6],["Whiting 1",161.22,-60.76,30.1],["NGC 1261",270.54,-52.12,16.3],["Pal 1",130.06,19.03,11.1],["E 1",258.34,-48.47,123.3],["Eridanus",218.1,-41.33,90.1],["Pal 2",170.53,-9.07,27.2],["NGC 1851",244.51,-35.03,12.1],["M 79",227.23,-29.35,12.9],["NGC 2298",245.63,-16.0,10.8],["NGC 2419",180.37,25.24,82.6],["Ko 2",195.12,25.54,34.7],["Pyxis",261.32,7.0,39.4],["NGC 2808",282.19,-11.25,9.6],["E 3",292.27,-19.02,8.1],["Pal 3",240.15,41.86,92.5],["NGC 3201",277.23,8.64,4.9],["Pal 4",202.31,71.8,108.7],["Ko 1",260.99,70.75,48.3],["NGC 4147",252.85,77.19,19.3],["NGC 4372",300.99,-9.88,5.8],["Rup 106",300.88,11.67,21.2],["M 68",299.63,36.05,10.3],["NGC 4833",303.6,-8.02,6.6],["M 53",332.96,79.76,17.9],["NGC 5053",335.7,78.95,17.4],["omega Ce",309.1,14.97,5.2],["M 3",42.22,78.71,10.2],["NGC 5286",311.61,10.57,11.7],["AM 4",320.28,33.51,32.2],["NGC 5466",42.15,73.59,16.0],["NGC 5634",342.21,49.26,25.2],["NGC 5694",331.06,30.36,35.0],["IC 4499",307.35,-20.47,18.8],["NGC 5824",332.56,22.07,32.1],["Pal 5",0.85,45.86,23.2],["NGC 5897",342.95,30.29,12.5],["M 5",3.86,46.8,7.5],["NGC 5927",326.6,4.86,7.7],["NGC 5946",327.58,4.19,10.6],["BH 176",328.41,4.34,18.9],["NGC 5986",337.02,13.27,10.4],["BH184",328.77,-2.8,8.0],["AvdB",28.74,42.19,76.5],["M 80",352.67,19.46,10.0],["M 4",350.97,15.97,2.2],["NGC 6101",317.74,-15.82,15.4],["NGC 6144",351.93,15.7,8.9],["NGC 6139",342.37,6.94,10.1],["Terzan 3",345.08,9.19,8.2],["M 107",3.37,23.01,6.4],["ESO452-S",351.91,12.1,8.3],["M 13",59.01,40.91,7.1],["NGC 6229",73.64,40.31,30.5],["M 12",15.72,26.31,4.8],["FSR 1735",339.19,-1.85,9.8],["NGC 6235",358.92,13.52,11.5],["M 10",15.14,23.08,4.4],["NGC 6256",347.79,3.31,10.3],["Pal 15",18.88,24.3,45.1],["M 62",353.57,7.32,6.8],["M 19",356.87,9.38,8.8],["NGC 6284",358.35,9.94,15.3],["NGC 6287",0.13,11.02,9.4],["NGC 6293",357.62,7.83,9.5],["NGC 6304",355.83,5.38,5.9],["NGC 6316",357.18,5.76,10.4],["M 92",68.34,34.86,8.3],["NGC 6325",0.97,8.0,7.8],["M 9",5.54,10.71,7.9],["NGC 6342",4.9,9.72,8.5],["NGC 6356",6.72,10.22,15.1],["NGC 6355",359.59,5.43,9.2],["NGC 6352",341.42,-7.17,5.6],["IC 1257",16.54,15.15,25.0],["HP 3",356.32,2.3,7.5],["NGC 6366",18.41,16.04,3.5],["HP 4",356.02,1.31,7.2],["BH 229",357.44,2.12,8.2],["NGC 6362",325.55,-17.57,7.6],["Liller 1",354.84,-0.16,8.2],["Ton 1",350.18,-3.42,10.9],["HP 2",357.57,1.0,6.7],["Pismis 2",350.8,-3.42,8.2],["NGC 6388",345.56,-6.74,9.9],["M 14",21.32,14.81,9.3],["NGC 6401",3.45,3.98,10.6],["NGC 6397",338.17,-11.96,2.3],["Pal 6",2.1,1.78,5.8],["NGC 6426",28.09,16.23,20.6],["Djorg 1",356.69,-2.47,13.7],["Terzan 1",3.84,1.69,6.9],["NGC 6440",7.73,3.8,8.5],["NGC 6441",353.53,-5.01,11.6],["HP 5",358.57,-2.16,6.8],["NGC 6453",355.72,-3.87,11.6],["UKS 1",5.13,0.76,7.8],["NGC 6496",348.03,-10.01,11.3],["Terzan 9",3.61,-1.99,7.1],["ESO456-S",2.77,-2.5,6.3],["NGC 6517",19.23,6.76,10.6],["Terzan 10",4.49,-1.99,5.8],["NGC 6522",1.02,-3.93,7.7],["NGC 6535",27.18,10.44,6.8],["NGC 6528",1.14,-4.17,7.9],["NGC 6539",20.8,6.78,7.8],["Djorg 3",3.29,-3.31,5.3],["NGC 6544",5.84,-2.2,3.0],["NGC 6541",349.29,-11.19,7.5],["2MASS-GC",10.48,0.11,3.6],["ESO280-S",346.9,-12.57,21.4],["NGC 6553",5.26,-3.03,6.0],["2MASS-GC",9.79,-0.61,4.9],["NGC 6558",0.2,-6.02,7.4],["Pal 7",21.83,5.67,5.4],["Terzan 12",8.37,-2.1,4.8],["NGC 6569",0.48,-6.68,10.9],["AL 3",3.36,-5.27,6.5],["GLIMPSE02",14.14,-0.64,5.5],["NGC 6584",342.14,-16.41,13.5],["NGC 6624",2.79,-7.91,7.9],["M 28",7.8,-5.58,5.5],["NGC 6638",7.9,-7.15,9.4],["M 69",1.72,-10.27,8.8],["NGC 6642",9.81,-6.44,8.1],["NGC 6652",1.53,-11.38,10.0],["M 22",9.89,-7.55,3.2],["Pal 8",14.11,-6.79,12.8],["M 70",2.85,-12.51,9.0],["GLIMPSE01",31.31,-0.1,4.2],["NGC 6712",25.35,-4.32,6.9],["M 54",5.61,-14.09,26.5],["Pal 9",12.88,-10.9,7.1],["NGC 6723",0.07,-17.3,8.7],["NGC 6749",36.2,-2.21,7.9],["NGC 6752",336.49,-25.63,4.0],["NGC 6760",36.11,-3.92,7.4],["M 56",62.66,8.34,9.4],["Terzan 7",3.39,-20.07,22.8],["Pal 10",52.43,2.72,5.9],["Arp 2",8.55,-20.79,28.6],["M 55",8.79,-23.27,5.4],["Terzan 8",5.76,-24.56,26.3],["Pal 11",31.81,-15.57,13.4],["M 71",56.75,-4.56,4.0],["M 75",20.3,-25.75,20.9],["NGC 6934",52.1,-18.89,15.6],["M 72",35.16,-32.68,17.0],["NGC 7006",63.77,-19.41,41.2],["M 15",65.01,-27.31,10.4],["M 2",53.37,-35.77,11.5],["M 30",27.18,-46.84,8.1],["Pal 12",30.51,-47.68,19.0],["Pal 13",87.1,-42.7,26.0],["NGC 7492",53.39,-63.48,26.3]];const P=[],Cc=[],Sz=[];
   for(const [n,l,bb,dk] of GC){const c=galPos(l,bb,dk*3261.56);const k=16+Math.round(Math.random()*10);
     for(let i=0;i<k;i++){const r=0.55*Math.pow(Math.random(),1.8)*2,ct=Math.random()*2-1,ph=Math.random()*TAU,st=Math.sqrt(1-ct*ct);
       P.push(c.x+r*st*Math.cos(ph),c.y+r*ct,c.z+r*st*Math.sin(ph));Cc.push(1,.82+.08*Math.random(),.56);Sz.push(i===0?14:3.5+Math.random()*3);}}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aColor',new THREE.Float32BufferAttribute(Cc,3));g.setAttribute('aSize',new THREE.Float32BufferAttribute(Sz,1));
   const m=galMat(3.4,false,1.3);GAL.mats.push(m);const gp=new THREE.Points(g,m);gp.frustumCulled=false;galaxy.add(gp);GAL.halo=gp;
   const o=new THREE.Object3D();o.position.copy(galPos(10,62,52000));galaxy.add(o);addLabel(`Globular clusters<span class="mult">all ${GC.length} known</span>`,o,'gal',inMW,'','clusters');}
  // Magellanic Clouds: a barred disk of old yellow stars with blue star-forming knots (LMC), a smaller irregular cloud (SMC)
  [['lmcmw',280.47,-32.89,163000,70,9,1.0,7000],['smcmw',302.8,-44.3,200000,40,14,0.55,3500]].forEach(([k,l,bb,ly,R,th,bar,n])=>{
    const c=galPos(l,bb,ly),P=[],Cc=[],Sz=[];
    for(let i=0;i<n;i++){let x,y,z;const u=Math.random();
      if(u<bar*0.3){x=(Math.random()*2-1)*R*0.55;z=(Math.random()+Math.random()-1)*R*0.12;y=(Math.random()+Math.random()-1)*th*0.4;}            // the bar
      else{const r=R*Math.sqrt(-Math.log(1-Math.random()*0.98))*0.45,a=Math.random()*TAU;x=r*Math.cos(a);z=r*Math.sin(a)*(0.75+0.25*bar);y=(Math.random()+Math.random()-1)*th*0.5;}
      P.push(x,y,z);const blue=Math.random()<0.22;Cc.push(...(blue?[.62,.74,1]:[1,.86,.66]));Sz.push(blue?7+Math.random()*5:4+Math.random()*4);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aColor',new THREE.Float32BufferAttribute(Cc,3));g.setAttribute('aSize',new THREE.Float32BufferAttribute(Sz,1));
    const m=galMat(3.4,false,0.22);GAL.mats.push(m);const gp=new THREE.Points(g,m);gp.frustumCulled=false;gp.position.copy(c);
    // seen from the Sun the LMC's disk is tilted about 30 degrees from face-on, the SMC more
    gp.quaternion.setFromUnitVectors(new V3(0,1,0),sunPos.clone().sub(c).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(1,0,0),k==='lmcmw'?0.55:0.9));galaxy.add(gp);
    const glow=new THREE.Sprite(spriteMat(TEX_GLOW,'#cfd8ff',.05));glow.scale.set(R*2.6,R*2.2,1);glow.position.copy(c);galaxy.add(glow);});
})();


await yieldUI();
