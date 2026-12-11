/* ================= TIER 4: LOCAL UNIVERSE ================= */
LOADER.stage('Placing the galaxies');
const universe=new THREE.Group();scene.add(universe);universe.visible=false;
// key, name, Hubble class, generator, RA h, Dec deg, distance Mly, diameter kly, stars, note
const GALAXIES=[
 ['mw','Milky Way','SBbc · barred spiral','barred',0,0,0,100,'100–400 billion','Our home galaxy. Click again or keep scrolling in to enter it.'],
 ['lmc','Large Magellanic Cloud','SB(s)m · irregular','irregular',5.392,-69.756,0.163,32,'~30 billion','Satellite of the Milky Way with an off-centre bar; home of the Tarantula Nebula.'],
 ['smc','Small Magellanic Cloud','SB(s)m pec · irregular','irregular',0.877,-72.83,0.20,19,'~3 billion','Dwarf irregular satellite, linked to the LMC by a bridge of gas.'],
 ['m31','Andromeda (M31)','SA(s)b · spiral','spiral',0.712,41.269,2.5,152,'~1 trillion','Nearest major galaxy and the largest in the Local Group. It will merge with the Milky Way in about 4.5 billion years.'],
 ['m33','Triangulum (M33)','SA(s)cd · spiral','spiral',1.564,30.66,2.73,61,'~40 billion','Third-largest Local Group member: a smaller, unbarred spiral full of star-forming regions.'],
 ['cena','Centaurus A','S0 pec · peculiar elliptical','elliptical',13.425,-43.019,12,60,'~100 billion','Active galaxy whose 55-million-solar-mass black hole drives radio jets.'],
 ['m51','Whirlpool (M51)','SA(s)bc pec · grand-design spiral','spiral',13.498,47.195,23,76,'~100 billion','Classic two-armed spiral, tidally stirred by its companion NGC 5195.'],
 ['m104','Sombrero (M104)','SA(s)a · spiral / lenticular','lenticular',12.666,-11.623,31.1,49,'~100 billion','Huge bright bulge and a thin disk seen almost edge-on.'],
 ['ngc5866','Spindle (NGC 5866)','S0₃ · lenticular','lenticular',15.108,55.763,50,60,'~100 billion','Lens-shaped: a bulge and disk but no spiral arms, with little new star formation.'],
 ['m87','Messier 87','E0 · giant elliptical','elliptical',12.514,12.391,53.5,132,'~1 trillion','Smooth, round elliptical of old stars. Its central black hole was the first ever imaged (2019).'],
 ['ngc1300','NGC 1300','SB(rs)bc · barred spiral','barred',3.328,-19.411,61,110,'~100 billion','Textbook barred spiral with a long central bar and two sweeping arms.'],
 ['ugc12158','UGC 12158','SB(r)c · barred spiral','barred',22.672,26.04,384,140,'unknown','Often called a Milky Way look-alike.'],
 ['m81','Bode’s Galaxy (M81)','SA(s)ab · spiral','spiral',9.926,69.065,11.8,90,'hundreds of billions','Bright grand-design spiral and the largest member of its group. Gravity links it to its neighbour, the Cigar Galaxy.'],
 ['m82','Cigar Galaxy (M82)','I0 · starburst, seen edge-on','irregular',9.931,69.680,11.5,37,'tens of billions','A close pass by Bode’s Galaxy set off a burst of star formation; gas streams out above and below its disk.'],
 ['m101','Pinwheel Galaxy (M101)','SAB(rs)cd · spiral','spiral',14.054,54.349,21,170,'hundreds of billions','A very large face-on spiral, nearly twice as wide as the Milky Way, with lopsided arms.'],
 ['m63','Sunflower Galaxy (M63)','SA(rs)bc · spiral','spiral',13.264,42.029,27,98,'hundreds of billions','Many short, patchy arm segments instead of two long arms give it a sunflower look.'],
 ['m64','Black Eye Galaxy (M64)','(R)SA(rs)ab · spiral','spiral',12.945,21.683,17,54,'about 100 billion','A dark band of dust in front of its bright core; its outer gas turns the opposite way to its inner gas.'],
 ['m83','Southern Pinwheel (M83)','SAB(s)c · barred spiral','barred',13.617,-29.866,15,55,'tens of billions','A nearby face-on barred spiral with very active star formation and many recorded supernovae.']
];
const UGAL={};const ugalPick=[];const UHIT_G=new THREE.SphereGeometry(1,16,8),UHIT_M=new THREE.MeshBasicMaterial({visible:false});
function rng(seed){let a=(seed*2654435761)>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function genGalaxy(type,S,seed,opt){opt=opt||{};
  const R=rng(seed),gs=()=>{let u=0,v=0;while(!u)u=R();while(!v)v=R();return Math.sqrt(-2*Math.log(u))*Math.cos(TAU*v);};
  const N=Math.round((type==='elliptical'?26000:type==='irregular'?14000:30000)*(opt.n||1)),HN=Math.round(N/(opt.n>1?9:4));
  const ROT=type==='elliptical'?null:{spin:-TAU/(type==='irregular'?600:250),rref:S*0.5,rcore:S*0.08};
  const pos=new Float32Array(N*3),col=new Float32Array(N*3),siz=new Float32Array(N);
  const hp=new Float32Array(HN*3),hc=new Float32Array(HN*3),hs=new Float32Array(HN);
  const b=Math.tan((type==='barred'?16:13+R()*6)*DEG),bar=type==='barred'?S*0.24:S*0.08,nA=2;
  const q=0.6+R()*0.4,q2=0.55+R()*0.4;
  const clumps=[];for(let k=0;k<7;k++)clumps.push([gs()*S*0.35,gs()*S*0.08,gs()*S*0.35,S*(0.08+R()*0.18)]);
  const sample=()=>{let x,y,z,c;const u=R();
    if(type==='elliptical'){const r=S*0.32*Math.pow(-Math.log(1-R()*0.999),1.4);const ct=R()*2-1,ph=R()*TAU,st=Math.sqrt(1-ct*ct);
      x=r*st*Math.cos(ph);y=r*ct*q;z=r*st*Math.sin(ph)*q2;const w=R()*0.12;c=[1,.76+w,.52+w];}
    else if(type==='lenticular'){if(u<0.42){x=gs()*S*0.16;y=gs()*S*0.11;z=gs()*S*0.16;c=[1,.78,.55];}
      else{const r=Math.min(-Math.log(R())*S*0.24,S*1.1),a=R()*TAU;x=r*Math.cos(a);z=r*Math.sin(a);y=gs()*S*0.012;c=[.98,.88,.74];}}
    else if(type==='irregular'){if(u<0.3){const al=gs()*S*0.3;x=al;z=gs()*S*0.07;y=gs()*S*0.05;c=[1,.86,.7];}
      else{const k=clumps[(R()*clumps.length)|0];x=k[0]+gs()*k[3];y=k[1]+gs()*k[3]*0.35;z=k[2]+gs()*k[3];c=R()<0.08?[1,.45,.62]:[.68,.8,1];}}
    else{
      if(u<(type==='barred'?0.2:0.16)){if(type==='barred'){const al=gs()*bar*0.55,ac=gs()*S*0.05;x=al;z=ac;}else{x=gs()*S*0.09;z=gs()*S*0.09;}y=gs()*S*0.045;c=[1,.76,.48];}
      else if(u<0.84){const k=(R()*nA)|0,r=bar+(S-bar)*Math.pow(R(),0.85),th=Math.log(r/bar)/b+k*Math.PI,rr=r+gs()*(S*0.02+r*0.055),j=gs()*0.04;
        x=rr*Math.cos(th+j);z=rr*Math.sin(th+j);y=gs()*S*0.012;const t=sstep(0,1,r/(S*0.7));c=[lerp(1,.56,t),lerp(.84,.72,t),lerp(.6,1,t)];if(R()<0.025)c=[1,.48,.64];}
      else{const r=Math.min(-Math.log(R())*S*0.3,S*1.1),a=R()*TAU;x=r*Math.cos(a);z=r*Math.sin(a);y=gs()*S*0.02;c=[.6,.62,.76];}}
    return[x,y,z,c];};
  for(let i=0;i<N;i++){const [x,y,z,c]=sample();pos.set([x,y,z],i*3);col.set([c[0]*.8,c[1]*.8,c[2]*.8],i*3);siz[i]=S*(opt.sz||0.011)*(1+R()*1.2);}
  for(let i=0;i<HN;i++){const [x,y,z,c]=sample();hp.set([x,y,z],i*3);hc.set(c,i*3);hs[i]=S*(opt.n>1?0.05+R()*0.07:0.07+R()*0.13);}
  const grp=new THREE.Group();
  const mk=(P,Cc,Sz,m)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('aColor',new THREE.BufferAttribute(Cc,3));g.setAttribute('aSize',new THREE.BufferAttribute(Sz,1));
    const pts=new THREE.Points(g,m);pts.frustumCulled=false;GAL.mats.push(m);grp.add(pts);};
  const nk=Math.pow(opt.n||1,0.75);
  const small=!(opt.n>1);
  mk(pos,col,siz,galMat(small?2.2:3.2,false,small?0.42:1.0/nk,ROT));mk(hp,hc,hs,galMat(260,true,(type==='elliptical'?0.07:0.05)*(small?1.15:1)*(opt.gain||1)/Math.sqrt(opt.n||1),ROT));
  if(small){const glow=new THREE.Sprite(spriteMat(TEX_GLOW,type==='irregular'?'#a9c6ff':'#ffd29a',type==='elliptical'?.55:.32));const k=type==='elliptical'?1.1:type==='irregular'?0.7:0.55;glow.scale.set(S*k,S*k,1);grp.add(glow);}
  // stellar halo
  {const n=Math.round(N/10),P=new Float32Array(n*3),Cc=new Float32Array(n*3),Sz=new Float32Array(n);
   for(let i=0;i<n;i++){const r=Math.min(S*0.12*Math.pow(-Math.log(1-R()*0.995),1.6),S*1.8),ct=R()*2-1,ph=R()*TAU,st=Math.sqrt(1-ct*ct);P.set([r*st*Math.cos(ph),r*ct*0.8,r*st*Math.sin(ph)],i*3);const k=.35+R()*.2;Cc.set([k,k*.85,k*.65],i*3);Sz[i]=S*(opt.sz||0.011)*0.9;}
   mk(P,Cc,Sz,galMat(2.4,false,0.9));}
  // dust lanes for disk galaxies (spirals along the arms, lenticulars as a ring, e.g. the Sombrero). They lie inside the arms' light:
  // dust beside an arm would darken the empty sky behind the galaxy into a black line
  if(type!=='elliptical'&&type!=='irregular'){const n=Math.round(N/(opt.n>1?4:6)),P=new Float32Array(n*3),Cc=new Float32Array(n*3),Sz=new Float32Array(n);
   for(let i=0;i<n;i++){let x,z;
     if(type==='lenticular'){const a=R()*TAU,r=S*(0.5+R()*0.45);x=r*Math.cos(a);z=r*Math.sin(a);}
     else{const k=(R()*nA)|0,r=bar+(S-bar)*Math.pow(R(),0.8),th=Math.log(r/bar)/b+k*Math.PI,rr=r-r*0.012+gs()*(S*0.004+r*0.01);x=rr*Math.cos(th);z=rr*Math.sin(th);}
     if(type!=='lenticular'&&R()<0.3){const ang=Math.atan2(z,x)+0.6+R()*0.5,t=R()*S*0.018;x+=Math.cos(ang)*t;z+=Math.sin(ang)*t;Sz[i]=S*(0.006+R()*0.008);P.set([x,gs()*S*0.0025,z],i*3);Cc.set([.15+R()*.25,0,0],i*3);continue;}
     P.set([x,gs()*S*0.0025,z],i*3);Cc.set([.5+R()*.5,0,0],i*3);Sz[i]=S*(0.012+R()*0.018);}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('aColor',new THREE.BufferAttribute(Cc,3));g.setAttribute('aSize',new THREE.BufferAttribute(Sz,1));
   const dm=dustMat(80,type==='lenticular'?0.7:0.22,ROT);GAL.mats.push(dm);const dp=new THREE.Points(g,dm);dp.frustumCulled=false;dp.renderOrder=5;grp.add(dp);}
  if(opt.jet){const JN=4000,jp=new Float32Array(JN*3),jc=new Float32Array(JN*3),js=new Float32Array(JN);
    for(let i=0;i<JN;i++){const t=Math.pow(R(),1.3),sd=(opt.twin&&R()<0.5)?-1:1,w=S*0.006*(1+t*3);jp.set([gs()*w,sd*t*S*opt.jet,gs()*w],i*3);const k=1-t*0.5;jc.set([.55*k,.75*k,1*k],i*3);js[i]=S*0.004*(1+R());}
    mk(jp,jc,js,galMat(4,false,1.4));}
  grp.userData.rot=ROT;
  return grp;
}
const ugalScale=d=>150*Math.log10(1+d/0.02);
GALAXIES.forEach((G,i)=>{
  const dM=Math.max(G[6],0.2),S=G[0]==='mw'?24:Math.max(G[7]/1000*150/(Math.LN10*(dM+0.02)),0.02),ra=G[4]*15*DEG,dec=G[5]*DEG,r=ugalScale(G[6]);
  const grp=genGalaxy(G[3],S,i*7+3);
  grp.position.set(r*Math.cos(dec)*Math.cos(ra),r*Math.sin(dec),-r*Math.cos(dec)*Math.sin(ra));
  const rr=rng(i*13+5);grp.rotation.set((rr()-.5)*2.4,rr()*TAU,(rr()-.5)*1.2);if(G[0]==='mw')grp.rotation.set(0.35,0,0.1);if(G[0]==='m104'||G[0]==='ngc5866')grp.rotation.set(1.45,rr()*TAU,0);
  universe.add(grp);
  const hit=new THREE.Mesh(UHIT_G,UHIT_M);hit.scale.setScalar(Math.max(S*1.1,5));hit.position.copy(grp.position);hit.userData.pick={type:'ugal',key:G[0]};{const g=new THREE.BufferGeometry(),w=G[3]==='elliptical'?[1,.86,.7]:G[3]==='irregular'?[.8,.9,1]:[.85,.92,1],kk=Math.min(1,.35+G[7]/200);g.setAttribute('position',new THREE.Float32BufferAttribute([grp.position.x,grp.position.y,grp.position.z],3));g.setAttribute('aColor',new THREE.Float32BufferAttribute(w.map(v=>v*kk),3));g.setAttribute('aSize',new THREE.Float32BufferAttribute([.9+G[7]/60],1));const m=galMat(7,true,1.6);GAL.mats.push(m);const pt=new THREE.Points(g,m);pt.frustumCulled=false;universe.add(pt);}universe.add(hit);ugalPick.push(hit);
  UGAL[G[0]]={G,S,grp,seed:i*7+3};
  UGAL[G[0]].label=addLabel(G[1]+`<span class="mult">${G[2].split(' · ')[1]||''}</span>`,grp,'gal',()=>tier==='universe','','galaxies');UGAL[G[0]].label.pick={type:'ugal',key:G[0]};
});

// large-scale structure: key, name, kind, RA h, Dec, light-travel distance Mly, comoving Mly (position), redshift, size, members, note, display size
const CLUSTERS=[
 ['virgo','Virgo Cluster','Galaxy cluster',12.45,12.72,54,54,0.0036,'~15 Mly across','1,300–2,000 galaxies','Nearest large cluster, with Messier 87 at its core. The Local Group is falling toward it.',24],
 ['fornax','Fornax Cluster','Galaxy cluster',3.63,-35.45,62,62,0.0046,'~6 Mly across','~60 large galaxies','Compact cluster, the second richest within 100 million light-years.',13],
 ['centaurus','Centaurus Cluster','Galaxy cluster',12.81,-41.31,170,170,0.0114,'—','hundreds of galaxies','Rich cluster in the Hydra–Centaurus Supercluster.',18],
 ['norma','Norma Cluster','Galaxy cluster',16.25,-60.9,220,220,0.0157,'—','~600 galaxies','Sits near the Great Attractor, the gravitational focus of our Laniakea Supercluster, hidden behind the Milky Way\'s disk.',22],
 ['laniakea','Laniakea Supercluster','Supercluster (home)',16.0,-55.0,250,250,0.017,'~520 Mly across','~100,000 galaxies','The supercluster we live in, defined in 2014 by how galaxies flow toward the Great Attractor.',0],
 ['perseus','Perseus Cluster','Galaxy cluster',3.33,41.51,240,240,0.0179,'~15 Mly across','~1,000 galaxies','Brightest X-ray cluster in the sky. Its hot gas carries sound waves 57 octaves below middle C.',22],
 ['coma','Coma Cluster','Galaxy cluster',12.99,27.98,321,321,0.0231,'~20 Mly across','>1,000 galaxies','Where Fritz Zwicky first inferred dark matter, in 1933.',26],
 ['hercules','Hercules Cluster','Galaxy cluster',16.09,17.75,500,500,0.037,'~6 Mly across','~200 galaxies','Spiral-rich cluster full of interacting galaxies.',15],
 ['shapley','Shapley Supercluster','Supercluster',13.42,-31.5,650,650,0.048,'~400 Mly across','>8,000 galaxies','The most massive structure in the nearby universe.',40],
 ['sgw','Sloan Great Wall','Galaxy filament',13.0,4.0,1000,1050,0.073,'~1.4 billion ly long','thousands of galaxies','One of the largest known structures, found in the Sloan Digital Sky Survey (2003).',0],
 ['3c273','3C 273','Quasar',12.485,2.05,2400,2600,0.158,'—','—','The first quasar identified (1963): a black hole feeding at the heart of a giant elliptical.',0],
 ['bullet','Bullet Cluster','Colliding clusters',6.97,-55.95,3700,4100,0.296,'—','two clusters','A collision that pulled hot gas away from dark matter, strong evidence that dark matter is real.',18],
 ['elgordo','El Gordo','Colliding clusters',1.04,-49.25,7000,10000,0.87,'—','—','The most massive known distant cluster, about 3 million billion Suns.',20],
 ['jades','JADES-GS-z14-0','Most distant galaxies (JWST)',3.55,-27.8,13500,33800,14.32,'~1,600 ly across','—','Seen as it was about 290 million years after the Big Bang. JWST keeps pushing this frontier.',0],
 ['sn1987a','SN 1987A','Supernova',5.59,-69.27,168,168,0.0009,'nearest SN since 1604','25 neutrinos detected','Exploded in the Large Magellanic Cloud; the first supernova whose neutrinos were caught on Earth.',0],
 ['gw170817','GW170817 · NGC 4993','Neutron-star merger · kilonova',13.16,-23.38,140,140,0.0098,'17 Aug 2017','gravitational waves + light','First event seen in both gravitational waves and light. It forged gold, platinum and other heavy elements.',0],
 ['gw150914','GW150914','Black-hole merger · gravitational waves',8.0,-70.0,1300,1340,0.09,'36 + 29 M☉ → 62 M☉','14 Sep 2015','The first gravitational waves ever detected, by LIGO. Sky position is approximate.',0],
 ['grb221009a','GRB 221009A · the BOAT','Gamma-ray burst',19.22,19.77,1900,2000,0.151,'9 Oct 2022','brightest burst ever recorded','"Brightest Of All Time": a collapsing massive star whose gamma rays disturbed Earth\'s ionosphere.',0],
 ['ton618','TON 618','Ultramassive black hole · quasar',12.473,31.48,10800,18200,2.219,'~40 billion M☉','—','One of the most massive black holes known, powering a hyper-luminous quasar.',0],
 ['cmb','Cosmic Microwave Background','Our horizon · edge of the observable Universe',6.0,30.0,13800,46500,1100,'46.5 billion ly radius','—','The oldest light we can see, released 380,000 years after the Big Bang. This sphere is centred on us only because it marks how far light has travelled: an observer in another galaxy would see their own sphere. It is not the edge or the shape of the Universe. Measurements by the WMAP and Planck spacecraft show space is flat to within about 0.2%, and how far it extends beyond the horizon, or whether it wraps around on itself, is unknown. The pattern drawn here is illustrative, not the Planck map.',0]
];
const UCL={};const uclPick=[];
const posFor=(raH,dec,d)=>{const ra=raH*15*DEG,de=dec*DEG,r=ugalScale(d);return new V3(r*Math.cos(de)*Math.cos(ra),r*Math.sin(de),-r*Math.cos(de)*Math.sin(ra));};
function genCluster(S,seed,n){
  const R=rng(seed),gs=()=>{let u=0,v=0;while(!u)u=R();while(!v)v=R();return Math.sqrt(-2*Math.log(u))*Math.cos(TAU*v);};
  const N=n||2600,pos=new Float32Array(N*3),col=new Float32Array(N*3),siz=new Float32Array(N);
  for(let i=0;i<N;i++){const r=S*0.35*Math.pow(-Math.log(1-R()*0.995),1.3),ct=R()*2-1,ph=R()*TAU,st=Math.sqrt(1-ct*ct);
    pos.set([r*st*Math.cos(ph),r*ct*0.8,r*st*Math.sin(ph)],i*3);const w=R();col.set(w<0.75?[1,.82,.6]:[.7,.8,1],i*3);siz[i]=0.35+R()*0.5;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('aColor',new THREE.BufferAttribute(col,3));g.setAttribute('aSize',new THREE.BufferAttribute(siz,1));
  const m=galMat(2.6,false,0.9);GAL.mats.push(m);const pts=new THREE.Points(g,m);pts.frustumCulled=false;
  const grp=new THREE.Group();grp.add(pts);const glow=new THREE.Sprite(spriteMat(TEX_GLOW,'#ffcf9a',.14));glow.scale.set(S*1.3,S*1.3,1);grp.add(glow);return grp;
}
// a bright object with no resolved shape (quasar, black hole, burst) is drawn as the light it really is: a blazing point in a soft halo.
// TON 618, whose quasar outshines whole galaxies, is by far the brightest thing in the sky, with a pair of faint jets.
const BH_LIVE=[];BH_LIVE.px=640;const _bhP=new THREE.Vector3(),_bhO=new THREE.Vector3(),_bhU=new THREE.Vector3(0,1,0),_bhM=new THREE.Matrix4();
const BH_MASS={ton618:4.07e10,'3c273':8.9e8,gw150914:62};
function lightSource(c){const grp=new THREE.Group(),big=c[0]==='ton618',tm=BH_MASS[c[0]]?Math.min(1,Math.max(0,(Math.log10(BH_MASS[c[0]])-1)/9.6)):0.3,q=/quasar/i.test(c[2]),bh=/black hole/i.test(c[2]);
  const col=q||bh?[.74,.86,1]:/supernova|remnant/i.test(c[2])?[1,.5,.8]:/burst|merger|wave/i.test(c[2])?[.78,.62,1]:[.9,.95,1];
  const add=(sz,gain,max,k)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0],3));g.setAttribute('aColor',new THREE.Float32BufferAttribute(col.map(v=>v*(k||1)),3));g.setAttribute('aSize',new THREE.Float32BufferAttribute([sz],1));
    const m=galMat(max,true,gain);GAL.mats.push(m);const p=new THREE.Points(g,m);p.frustumCulled=false;grp.add(p);};
  if(false){}
  else if(BH_MASS[c[0]]){}
  else{add(q?70:34,q?.9:.5,q?90:50,1);add(8,2,16,1);}
  // the black hole itself, as a physical object that grows as you approach: shadow, photon ring, tilted disk with relativistic
  // beaming and the lensed far side (far away it is a speck, so it never reads as a star)
  if(BH_MASS[c[0]]){let sz=2.2+36*Math.pow(tm,3);const liveBH=c[0]==='ton618'||c[0]==='3c273';if(liveBH)sz*=2.3; // the live view frames the whole disk and the base of the jets
    if(liveBH){ // the real event-horizon renderer, drawn into a texture and shown as a billboard: lensed starfield, disk, jet, all of it
      const rt=new THREE.WebGLRenderTarget(320,320,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false});
      const mt=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uMap:{value:rt.texture},uScale:{value:sz}},
        vertexShader:`varying vec2 vUv;uniform float uScale;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);mv.xy+=position.xy*uScale;gl_Position=projectionMatrix*mv;
#include <logdepthbuf_vertex>
}`,
        fragmentShader:`varying vec2 vUv;uniform sampler2D uMap;
#include <logdepthbuf_pars_fragment>
void main(){
#include <logdepthbuf_fragment>
vec3 c=texture2D(uMap,vUv).rgb;c=max(c-.02,0.)/.98;vec2 q=(vUv-.5)*2.;float d=length(q);float m=smoothstep(1.,.62,d);gl_FragColor=vec4(c*m,1.);}`});
      const bs=new THREE.Mesh(new THREE.PlaneGeometry(1,1),mt);bs.frustumCulled=false;bs.renderOrder=6;bs.visible=false;grp.add(bs);BH_LIVE.push({mesh:bs,key:c[0],size:sz,n:0,rt,px:320});
    }else{const bm=new THREE.SpriteMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,color:0xffffff});new THREE.TextureLoader().load('tex/bh_horizon.jpg',t=>{t.encoding=THREE.sRGBEncoding;bm.map=t;bm.needsUpdate=true;});const bs=new THREE.Sprite(bm);bs.scale.setScalar(sz);bs.renderOrder=6;grp.add(bs);}}
  return grp;}
await yieldUI();
CLUSTERS.forEach((c,i)=>{
  const P=posFor(c[3],c[4],c[6]);const o=new THREE.Group();o.position.copy(P);universe.add(o);
  if(c[11])o.add(genCluster(c[11],i*31+7));
  if(!c[11]&&!['cmb','laniakea','sgw'].includes(c[0]))o.add(lightSource(c));
  if(c[0]!=='cmb'&&c[0]!=='laniakea'){const hit=new THREE.Mesh(UHIT_G,UHIT_M);hit.scale.setScalar(Math.max(c[11]||0,8)*1.1);hit.position.copy(P);hit.userData.pick={type:'ucl',key:c[0]};universe.add(hit);uclPick.push(hit);}
  UCL[c[0]]={c,o,S:c[11]||10};
  UCL[c[0]].label=addLabel(c[1]+`<span class="mult">${c[2]}</span>`,o,'gal',()=>tier==='universe','',catOf(c[2]));if(c[0]!=='laniakea')UCL[c[0]].label.pick={type:'ucl',key:c[0]};
});
await yieldUI();
// Real galaxies: the 2MASS Redshift Survey (Huchra et al. 2012), 43,507 galaxies with measured redshifts over 91% of the sky, out to
// about a billion light-years. data/galaxies-2mrs.bin holds them brightest first, 8 bytes each: right ascension, declination, distance
// (from the redshift, H0 = 70), brightness in the near-infrared. They are placed like everything else in this view (direction, then the
// logarithmic distance scale), so the Virgo, Perseus and Coma clusters fall on their labels. The empty band is real: the Milky Way hides it.
const SURVEY={state:0,n:0,R:ugalScale(1000)}; // the survey thins out beyond a billion light-years; the illustrative web starts there
function loadSurvey(){if(SURVEY.state)return;SURVEY.state=1;
  fetch('data/galaxies-2mrs.bin').then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer();}).then(buf=>{
    const dv=new DataView(buf);if(String.fromCharCode(dv.getUint8(0),dv.getUint8(1),dv.getUint8(2),dv.getUint8(3))!=='2MRS')throw new Error('format');
    const N=dv.getUint32(4,true),step=dv.getFloat32(8,true),m0=dv.getFloat32(12,true),ms=dv.getFloat32(16,true),n=Math.min(N,matchMedia('(pointer:coarse)').matches?20000:N);
    const pos=new Float32Array(n*3),col=new Float32Array(n*3),siz=new Float32Array(n);
    for(let i=0;i<n;i++){const o=20+i*8,ra=dv.getUint16(o,true)/65535*TAU,de=(dv.getUint16(o+2,true)/65535*180-90)*DEG,dMpc=dv.getUint16(o+4,true)*step,K=m0+dv.getUint8(o+6)/255*ms;
      const dMly=dMpc*3.2616,r=ugalScale(dMly),cd=Math.cos(de);pos[i*3]=r*cd*Math.cos(ra);pos[i*3+1]=r*Math.sin(de);pos[i*3+2]=-r*cd*Math.sin(ra);
      // how luminous it really is, from how bright it looks and how far it is (the Milky Way would be about 1 here)
      const L=Math.pow(10,-0.4*(K-5*Math.log10(Math.max(dMpc,0.05)*1e5)+24.2)),lum=clamp(Math.pow(L,0.35),0.25,2.2);
      // a galaxy at its real size would be far below a pixel here, so each is a small mark, larger and brighter for the more luminous
      siz[i]=0.9+1.0*lum;
      const warm=clamp(0.5+0.25*Math.log10(Math.max(L,0.05)),0.2,0.9),k=0.55+0.35*lum; // the brightest are mostly old, yellow giant ellipticals
      col[i*3]=k;col[i*3+1]=k*(0.92-0.14*warm);col[i*3+2]=k*(0.98-0.42*warm);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('aColor',new THREE.BufferAttribute(col,3));g.setAttribute('aSize',new THREE.BufferAttribute(siz,1));
    const m=galMat(3.4,false,4.2);GAL.mats.push(m);const pts=new THREE.Points(g,m);pts.frustumCulled=false;universe.add(pts);SURVEY.pts=pts;SURVEY.n=n;SURVEY.state=2;
    const lo=new THREE.Object3D();lo.position.copy(posFor(13.0,29.0,330)).multiplyScalar(1.04);universe.add(lo);addLabel(fmt(n)+' measured galaxies · 2MASS Redshift Survey',lo,'ring',()=>tier==='universe','','structures');
  }).catch(e=>{SURVEY.state=3;console.warn('Galaxy survey not loaded:',e&&e.message||e);});}
// illustrative cosmic web: filaments between random nodes, beyond the surveyed volume
(()=>{const DU=matchMedia('(pointer:fine)').matches&&!matchMedia('(pointer:coarse)').matches,R=rng(99),gs=()=>{let u=0,v=0;while(!u)u=R();while(!v)v=R();return Math.sqrt(-2*Math.log(u))*Math.cos(TAU*v);};
  const nodes=[];while(nodes.length<190){const v=new V3(R()*2-1,R()*2-1,R()*2-1);if(v.lengthSq()>1)continue;v.multiplyScalar(940);if(v.length()<SURVEY.R)continue;nodes.push(v);}
  const edges=[];nodes.forEach((a,i)=>{const best=[[1/0,-1],[1/0,-1],[1/0,-1]]; // the 3 nearest other nodes, found in one pass
    nodes.forEach((b,j)=>{if(j===i)return;const d=a.distanceToSquared(b);if(d<best[2][0]){best[2]=[d,j];best.sort((x,y)=>x[0]-y[0]);}});
    for(let k=0;k<3;k++){const j=best[k][1];if(j>i)edges.push([i,j]);}});
  const P=[],Cc=[],Sz=[],HP=[],HC=[],HS=[];
  edges.forEach(([i,j])=>{const a=nodes[i],b=nodes[j],L=a.distanceTo(b),n=Math.round(L*(DU?6:1.6));
    for(let k=0;k<n;k++){const t=R(),w=4+L*0.035;P.push(lerp(a.x,b.x,t)+gs()*w,lerp(a.y,b.y,t)+gs()*w,lerp(a.z,b.z,t)+gs()*w);{const q=R(),k=0.12+0.9*q*q*q;if(R()<0.3)Cc.push(.665*k,.546*k,.42*k);else Cc.push(.385*k,.434*k,.7*k);Sz.push(0.45+R()*0.6);}}
    for(let k=0;k<Math.round(L/9);k++){const t=R();HP.push(lerp(a.x,b.x,t)+gs()*8,lerp(a.y,b.y,t)+gs()*8,lerp(a.z,b.z,t)+gs()*8);HC.push(.45,.5,1);HS.push(28+R()*30);}});
  nodes.forEach(a=>{for(let k=0;k<(DU?260:70);k++){const rr=Math.pow(R(),1.6)*16;P.push(a.x+gs()*rr*.5,a.y+gs()*rr*.5,a.z+gs()*rr*.5);const q=R(),kk=0.2+0.8*q*q;Cc.push(1*kk,.82*kk,.62*kk);Sz.push(0.5+R()*0.7);}HP.push(a.x,a.y,a.z);HC.push(1,.75,.5);HS.push(40);});
  for(let k=0;k<(DU?220000:40000);k++){const v=new V3(gs(),gs(),gs()).normalize().multiplyScalar(940*Math.pow(R(),0.4));if(v.length()<SURVEY.R)continue;P.push(v.x,v.y,v.z);const q=R(),kk=0.08+0.6*q*q*q,w=R();Cc.push((w<.2?.7:1)*kk,(w<.2?.8:.88)*kk,(w<.2?1:.72)*kk);Sz.push(0.4+R()*0.5);}
  const mk=(p,c,z,m)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('aColor',new THREE.Float32BufferAttribute(c,3));g.setAttribute('aSize',new THREE.Float32BufferAttribute(z,1));
    GAL.mats.push(m);const pts=new THREE.Points(g,m);pts.frustumCulled=false;universe.add(pts);};
  mk(P,Cc,Sz,galMat(2.4,false,2.2));mk(HP,HC,HS,galMat(200,true,0.007));
  const lo=new THREE.Object3D();lo.position.copy(nodes[5]);universe.add(lo);addLabel('Beyond the surveyed galaxies · illustrative',lo,'ring',()=>tier==='universe','','structures');
})();
// CMB shell
const CMB_FRAG=FRAG_HEAD+`uniform vec3 uCamObj;uniform float uOut;
void main(){
 #include <logdepthbuf_fragment>
 vec3 p=normalize(vObj);vec3 V=normalize(uCamObj-vObj);
 float n=cl_fbm(p*4.0+2.3,6.)*0.75+cl_fbm(p*18.0,4.)*0.25;
 vec3 c=n<0.45?mix(vec3(.05,.12,.55),vec3(.15,.55,.95),smoothstep(.3,.45,n)):mix(vec3(.95,.8,.3),vec3(.9,.2,.15),smoothstep(.5,.65,n));
 c=mix(c,vec3(.85,.85,.6),smoothstep(.44,.47,n)*(1.-smoothstep(.49,.53,n)));
 float out_=step(1.0,length(uCamObj));
 float f=mix(0.006,(0.01+0.16*pow(1.-abs(dot(p,V)),2.5))*uOut,out_);
 gl_FragColor=vec4(c*f,1.);
}`;
const cmb=new THREE.Mesh(new THREE.SphereGeometry(1,128,64),extOpts(new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:CMB_FRAG,side:THREE.DoubleSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uCamObj:{value:new V3()},uOut:{value:1}}})));
cmb.scale.setScalar(ugalScale(46500));universe.add(cmb);

/* ---------- T3 for galaxies other than the Milky Way ---------- */
const galaxyX=new THREE.Group();scene.add(galaxyX);galaxyX.visible=false;let gxBuilt=null,gxLabels=[],gxS=500,gxRot=null,gxItems=[];
const GAL_FEATS={lmc:[['Tarantula Nebula (30 Doradus)',.35,0,.25,'nebula'],['SN 1987A',.42,0,.32,'supernova'],['Central bar',0,0,0,'']],
 smc:[['NGC 346 · star-forming region',.25,0,.1,'nebula'],['Wing toward the LMC',.6,0,-.3,'']],
 m31:[['M32 · satellite galaxy',.22,.08,.12,'cluster'],['M110 · satellite galaxy',-.55,.18,-.35,'cluster'],['Double nucleus · ~140 million M☉ black hole',0,0,0,'black hole']],
 m33:[['NGC 604 · giant star-forming region',.45,0,.28,'nebula'],['Nucleus · no supermassive black hole found',0,0,0,'']],
 cena:[['Central black hole · 55 million M☉',0,0,0,'black hole'],['Radio jet',0,.42,0,''],['Dust lane',.5,0,0,'']],
 m51:[['NGC 5195 · companion galaxy',0,.05,1.15,'cluster'],['Nucleus',0,0,0,'black hole']],
 m104:[['Dust lane',.85,0,0,''],['Central black hole · ~1 billion M☉',0,0,0,'black hole']],
 ngc5866:[['Dust lane (edge-on)',.6,0,0,''],['Bulge',0,0,0,'']],
 m87:[['M87* · first black hole image (2019) · 6.5 billion M☉',0,0,0,'black hole'],['Relativistic jet · ~5,000 ly',0,.35,0,'']],
 ngc1300:[['Central bar',.3,0,0,''],['Nuclear mini-spiral',0,0,0,'black hole']],
 ugc12158:[['SN 2004ef (2004)',.5,0,.3,'supernova'],['Bar',0,0,0,'']]};
function buildGalaxyX(key){
  if(gxBuilt===key)return;
  galaxyX.traverse(o=>{if(o.geometry&&o.geometry.dispose)o.geometry.dispose();if(o.material&&o.material.dispose)o.material.dispose();});
  while(galaxyX.children.length)galaxyX.remove(galaxyX.children[0]);
  GAL.mats=GAL.mats.filter(m=>!m.userData.gx);
  gxLabels.forEach(L=>{L.el.remove();const i=labels.indexOf(L);if(i>=0)labels.splice(i,1);});gxLabels=[];
  const U=UGAL[key],G=U.G,S=G[7]*5;gxS=S;
  const b0=GAL.mats.length;
  const grp=genGalaxy(G[3],S,U.seed,{n:5,sz:0.0035,gain:0.8,jet:key==='m87'?0.6:key==='cena'?0.5:0,twin:key==='cena'});
  grp.rotation.set(0.45,0,0.12);if(key==='m104'||key==='ngc5866')grp.rotation.set(0,0,0.06);
  if(key==='m51'){const c=genGalaxy('lenticular',S*0.28,77,{n:2,sz:0.0035});c.position.set(0,S*0.05,S*1.15);grp.add(c);}
  GAL.mats.slice(b0).forEach(m=>m.userData.gx=1);
  const core=new THREE.Sprite(spriteMat(TEX_GLOW,G[3]==='irregular'?'#cfe0ff':'#ffcf8a',.4));core.scale.set(S*0.45,S*0.45,1);grp.add(core);
  galaxyX.add(grp);
  gxRot=grp.userData.rot;gxItems=[];
  (GAL_FEATS[key]||[]).forEach(f=>{const o=new THREE.Object3D();o.position.set(f[1]*S,f[2]*S,f[3]*S);grp.add(o);if(f[2]===0&&key!=='m51')gxItems.push({o,b:o.position.clone()});
    if(f[4])o.add(iconSprite(f[4],f[4]==='black hole'?0.05:0.03));
    {const L=addLabel(f[0],o,'gal',()=>tier==='galaxy'&&galFocus===key,'',f[4]==='black hole'?'bh':f[4]==='nebula'?'nebulae':f[4]==='supernova'?'events':f[4]==='cluster'?'galaxies':'regions');if(f[4]==='black hole'&&BHS[key])L.pick={type:'bh',key};gxLabels.push(L);}});
  gxBuilt=key;
}

await yieldUI();
