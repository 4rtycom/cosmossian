/* ================= TIER 2: NEIGHBORHOOD ================= */
LOADER.stage('Charting nearby stars');
const hood=new THREE.Group();scene.add(hood);
// name, RA (h), Dec (deg), distance (ly), spectral, luminosity (L☉), planets, habitable-zone flag, note
const STARS=[
 ['Proxima Centauri',14.495,-62.679,4.24,'M5.5Ve',0.0017,'2 confirmed',1,'Closest star to the Sun. Proxima b orbits inside the habitable zone.'],
 ['Alpha Centauri A',14.660,-60.835,4.37,'G2V',1.52,'None confirmed',0,'A Sun-like star in a binary with Alpha Centauri B, 23 AU apart.'],
 ["Barnard's Star",17.963,4.693,5.96,'M4V',0.0035,'4 confirmed',0,'Fastest-moving star across our sky; four small rocky planets confirmed in 2024–25.'],
 ['Sirius',6.752,-16.716,8.6,'A1V',25.4,'None',0,'Brightest star in the night sky, orbited by the white dwarf Sirius B.'],
 ['Epsilon Eridani',3.549,-9.458,10.5,'K2V',0.34,'1 confirmed',0,'Young star with a debris disk and a Jupiter-mass planet.'],
 ['Ross 128',11.795,0.800,11.0,'M4V',0.0036,'1 confirmed',1,'Quiet red dwarf hosting the temperate planet Ross 128 b.'],
 ['Procyon',7.655,5.225,11.46,'F5IV–V',6.9,'None',0,'Binary system with a white dwarf companion, Procyon B.'],
 ['Tau Ceti',1.734,-15.937,11.9,'G8V',0.52,'4 candidates',2,'Nearby Sun-like star; candidate planets e and f lie near the habitable zone.'],
 ["Teegarden's Star",2.888,16.881,12.5,'M7V',0.00073,'3 confirmed',1,'Planets b and c are among the most Earth-like by size and irradiation.'],
 ['Altair',19.846,8.868,16.7,'A7V',10.6,'None',0,'Spins so fast it is flattened at the poles.'],
 ['Vega',18.616,38.784,25.0,'A0V',40.1,'None',0,'Former and future pole star; the zero point of the magnitude scale.'],
 ['Fomalhaut',22.961,-29.622,25.1,'A3V',16.6,'None',0,'Surrounded by a bright, eccentric dust ring.'],
 ['Pollux',7.755,28.026,33.8,'K0III',43,'1 confirmed',0,'Orange giant with a planet at least 2.3 Jupiter masses.'],
 ['Arcturus',14.261,19.182,36.7,'K1.5III',170,'None',0,'Brightest star in the northern celestial hemisphere.'],
 ['TRAPPIST-1',23.106,-5.041,40.7,'M8V',0.00055,'7 confirmed',1,'Seven Earth-sized planets; e, f and g orbit in the habitable zone.'],
 ['Capella',5.278,45.998,42.9,'G3III + G8III',78.7,'None',0,'Two yellow giants orbiting each other every 104 days.'],
 ['Aldebaran',4.599,16.509,65.3,'K5III',439,'Candidate',0,'The red eye of Taurus, 44 times the Sun\'s radius.'],
 ['Regulus',10.139,11.967,79.3,'B8IVn',316,'None',0,'Rotates in under 16 hours, close to breaking apart.'],
 ['Betelgeuse',5.919,7.407,548,'M1–2 Ia',100000,'None',0,'Red supergiant near the end of its life; expected to go supernova within ~100,000 years.'],
 ['Rigel',5.242,-8.202,860,'B8 Ia',120000,'None',0,'Blue supergiant marking Orion\'s foot.'],
 ['Castor',7.577,31.888,51,'A1V',30,'None',0,'Six stars in one system: three close binary pairs bound together.'],
 ['Kepler-186',19.906,43.954,579,'M1V',0.055,'5 confirmed',1,'Kepler-186 f was the first Earth-sized planet found in a star\'s habitable zone (2014).']
];
const STAR_R={'Proxima Centauri':0.154,'Alpha Centauri A':1.22,"Barnard's Star":0.187,'Sirius':1.71,'Epsilon Eridani':0.735,'Ross 128':0.197,'Procyon':2.05,'Tau Ceti':0.79,"Teegarden's Star":0.107,'Altair':1.63,'Vega':2.36,'Fomalhaut':1.84,'Pollux':9.06,'Arcturus':25.4,'TRAPPIST-1':0.119,'Capella':11.98,'Aldebaran':45.1,'Regulus':3.2,'Betelgeuse':760,'Rigel':78.9,'Castor':2.4,'Kepler-186':0.523};
// letter, semi-major axis AU, period days, radius (Earth = 1; estimated from mass where unmeasured), candidate?, habitable zone (1 yes, 2 possible)
const EXO={
 'Proxima Centauri':[['d',0.02885,5.122,0.81,0,0],['b',0.04857,11.186,1.03,0,1]],
 "Barnard's Star":[['d',0.0188,2.340,0.69,0,0],['b',0.0229,3.154,0.71,0,0],['c',0.0274,4.124,0.74,0,0],['e',0.0381,6.739,0.63,0,0]],
 'Epsilon Eridani':[['b',3.53,2688,11.2,0,0]],
 'Ross 128':[['b',0.0496,9.866,1.10,0,1]],
 'Tau Ceti':[['g',0.133,20.0,1.17,1,0],['h',0.243,49.41,1.18,1,0],['e',0.538,162.9,1.47,1,2],['f',1.334,636.1,1.47,1,2]],
 "Teegarden's Star":[['b',0.0259,4.910,1.02,0,1],['c',0.0455,11.41,1.03,0,1],['d',0.0791,26.13,0.95,0,0]],
 'Pollux':[['b',1.64,589.6,12.5,0,0]],
 'TRAPPIST-1':[['b',0.01154,1.511,1.116,0,0],['c',0.01580,2.422,1.097,0,0],['d',0.02227,4.050,0.788,0,0],['e',0.02925,6.100,0.920,0,1],['f',0.03849,9.207,1.045,0,1],['g',0.04683,12.353,1.129,0,1],['h',0.06189,18.767,0.755,0,0]],
 'Aldebaran':[['b',1.46,629,12,1,0]],
 'Kepler-186':[['b',0.0378,3.887,1.07,0,0],['c',0.0574,7.267,1.25,0,0],['d',0.0861,13.343,1.40,0,0],['e',0.1216,22.408,1.27,0,0],['f',0.432,129.94,1.17,0,1]]
};
// companion stars: display distance, period (days), eccentricity, optional parent companion
const COMP={
 'Alpha Centauri A':[{n:'Alpha Centauri B',spec:'K1V',Rsun:0.86,dist:24,P:29187,e:0.52,note:'Orbits A every 79.9 years, swinging between 11 and 35 AU.'},
   {n:'Proxima Centauri',spec:'M5.5Ve',Rsun:0.154,dist:140,P:2e8,e:0,far:1,note:'The third member, about 13,000 AU from A and B. One orbit takes roughly 550,000 years.'}],
 'Sirius':[{n:'Sirius B',spec:'DA2',Rsun:0.0084,dist:20,P:18301,e:0.59,note:'A white dwarf: about the Sun\'s mass packed into an Earth-sized sphere.'}],
 'Procyon':[{n:'Procyon B',spec:'DQZ',Rsun:0.012,dist:18,P:14900,e:0.41,note:'A faint white dwarf companion orbiting every 40.8 years.'}],
 'Capella':[{n:'Capella Ab',spec:'G1III',Rsun:8.83,dist:17,P:104.02,e:0,note:'The second yellow giant; the pair orbit each other every 104 days.'}],
 'Castor':[{n:'Castor Ab',spec:'M',Rsun:0.5,dist:7,P:9.21,e:0.5,note:'Red dwarf orbiting Castor Aa every 9.2 days.'},
   {n:'Castor Ba',spec:'A2Vm',Rsun:1.6,dist:32,P:162500,e:0.34,note:'Second bright component; Castor A and B orbit each other every ~445 years.'},
   {n:'Castor Bb',spec:'M',Rsun:0.5,dist:5.5,P:2.93,e:0,parent:'Castor Ba',note:'Red dwarf orbiting Castor Ba every 2.9 days.'},
   {n:'Castor Ca',spec:'M1Ve',Rsun:0.62,dist:70,P:5e7,e:0,far:1,note:'YY Geminorum: an eclipsing red-dwarf pair ~1,000 AU from Castor AB.'},
   {n:'Castor Cb',spec:'M1Ve',Rsun:0.62,dist:5,P:0.814,e:0,parent:'Castor Ca',note:'Orbits Castor Ca every 19.5 hours; the two eclipse each other.'}]
};
const SPEC_TINT={O:[.7,.82,1.3],B:[.72,.84,1.25],A:[.82,.9,1.15],F:[.95,.97,1.05],G:[1,1,1],K:[1.05,.84,.68],M:[1.12,.6,.4]};
const SPEC_COL={O:'#9bb0ff',B:'#aabfff',A:'#cad7ff',F:'#f8f7ff',G:'#fff4ea',K:'#ffd2a1',M:'#ffb07a'};
const hoodScale=d=>20*Math.log10(1+d);
const hoodPick=[];const STAR_OBJ={};
(()=>{
  const sun=new THREE.Sprite(spriteMat(TEX_GLOW,'#ffe9a8',1));sun.scale.set(3.2,3.2,1);sun.userData.pick={type:'star',key:'Sun'};hood.add(sun);hoodPick.push(sun);STAR_OBJ.Sun=sun;
  addLabel('Sun',sun,'star',()=>tier==='neighborhood').pick={type:'star',key:'Sun'};
  STARS.forEach(s=>{
    const ra=s[1]*15*DEG,dec=s[2]*DEG,r=hoodScale(s[3]);
    const sp=new THREE.Sprite(spriteMat(TEX_GLOW,SPEC_COL[s[4][0]]||'#fff',1));
    sp.position.set(r*Math.cos(dec)*Math.cos(ra),r*Math.sin(dec),-r*Math.cos(dec)*Math.sin(ra));
    const sz=clamp(1.6+0.7*Math.log10(s[5]*10+1),1.4,7);sp.scale.set(sz,sz,1);
    sp.userData.pick={type:'star',key:s[0]};hood.add(sp);hoodPick.push(sp);STAR_OBJ[s[0]]=sp;
    const hz=s[7]===1?'<span class="hz">HZ</span>':s[7]===2?'<span class="hz">HZ?</span>':'';
    const mult=COMP[s[0]]?`<span class="mult">×${COMP[s[0]].length+1}</span>`:'';
    const L=addLabel(s[0],sp,'star',()=>tier==='neighborhood',hz+mult);STAR_OBJ[s[0]].label=L;L.pick={type:'star',key:s[0]};
  });
  [5,10,25,50,100,500].forEach(d=>{const r=hoodScale(d),pts=[];for(let i=0;i<128;i++){const a=i/128*TAU;pts.push(new V3(Math.cos(a)*r,0,Math.sin(a)*r));}
    const l=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x00d2ff,transparent:true,opacity:.14}));l.userData.ring=true;hood.add(l);
    const o=new THREE.Object3D();o.position.set(r*0.7071,0,r*0.7071);hood.add(o);addLabel(d+' ly',o,'ring',()=>tier==='neighborhood'&&orbitsOn);});
})();


await yieldUI();
/* ---------- Exoplanet catalogue: Open Exoplanet Catalogue snapshot (confirmed planets through 2023) ---------- */
const EXOCAT=JSON.parse(document.getElementById('exocat').textContent);
const CAT={};const CATX={};const catList=[];const HZLIST=[];
const METH={T:'transit',R:'radial velocity',M:'microlensing',I:'direct imaging',P:'timing variations',A:'astrometry','':'other means'};
const teffLetter=t=>!t?'':t>30000?'O':t>10000?'B':t>7500?'A':t>6000?'F':t>5200?'G':t>3700?'K':'M';
const catDir=(raDeg,dec)=>{const ra=raDeg*DEG,de=dec*DEG;return new V3(Math.cos(de)*Math.cos(ra),Math.sin(de),-Math.cos(de)*Math.sin(ra));};
// The scene's ground plane is the ecliptic (the plane of Earth's orbit) and its x axis points to the March equinox. Star catalogues use
// the equator instead, which is tilted 23.44 degrees to it about that same x axis. SKYQ turns a catalogue direction (catDir) into the scene.
const OBLIQ=23.4392911*DEG,SKYQ=new THREE.Quaternion().setFromAxisAngle(new V3(1,0,0),-OBLIQ);
const eqjToScene=(x,y,z,out)=>out.set(x,z,-y).applyQuaternion(SKYQ); // a vector in the J2000 equatorial frame (x, y, z) as a scene vector
// Positions from the Astronomy Engine library (VSOP87 for the planets, a lunar theory for the Moon, a moon theory for Jupiter):
// good to about an arcminute, against several arcminutes for the simple orbital elements they replace. Without the library the elements are used.
const AE=window.Astronomy||null,aeTime=jd=>AE.MakeTime(jd-2451545);
const AE_BODY={mercury:'Mercury',venus:'Venus',earth:'Earth',mars:'Mars',jupiter:'Jupiter',saturn:'Saturn',uranus:'Uranus',neptune:'Neptune'};
const COSE=Math.cos(OBLIQ),SINE=Math.sin(OBLIQ);
const _mv=new V3(),_mq=new THREE.Quaternion();
(()=>{const cur=STARS.map(x=>({d:catDir(x[1]*15,x[2]),ly:x[3]}));
  EXOCAT.forEach(x=>{
    const dir=catDir(x[1],x[2]);
    {const ci=x[3]?cur.findIndex(c=>Math.abs(c.ly-x[3])/c.ly<0.3&&c.d.angleTo(dir)<0.005):-1;if(ci>=0){const st=STARS[ci],L0=st[5]||1;CATX[st[0]]={teff:x[5],Rs:x[6],nst:x[8],pl:x[9].map(q=>{const S=L0/(q[1]*q[1]);const hz=(S>=0.36&&S<=1.1&&q[3]<=2.5)?1:(S>=0.25&&S<=1.5&&q[3]<=4)?2:0;return[q[0],q[1],q[2],q[3],q[8].includes('c')?1:0,hz,q[6],q[7],q[8].includes('e')?1:0,q[5]];})};return;}} // a hand-curated star: keep its catalogued planets and star data
    const letter=(x[4]&&/^[OBAFGKM]/.test(x[4]))?x[4][0]:(teffLetter(x[5])||'G');
    const Rs=x[6]||({O:8,B:4,A:1.8,F:1.3,G:1,K:0.8,M:0.4}[letter]);
    const L=x[7]||(x[5]?Rs*Rs*Math.pow(x[5]/5772,4):1);
    const spec=(x[4]&&/^[OBAFGKM]/.test(x[4]))?x[4]:(x[5]?letter+'-type · '+fmt(x[5])+' K':letter+'-type (assumed)');
    // [letter, a AU, period d, radius R⊕, controversial, habitable-zone flag, method, year, radius estimated, eccentricity]
    const pl=x[9].map(q=>{const S=L/(q[1]*q[1]);const hz=(S>=0.36&&S<=1.1&&q[3]<=2.5)?1:(S>=0.25&&S<=1.5&&q[3]<=4)?2:0;
      if(hz===1)HZLIST.push([x[0],q[0],q[3],S]);return[q[0],q[1],q[2],q[3],q[8].includes('c')?1:0,hz,q[6],q[7],q[8].includes('e')?1:0,q[5]];});
    const c={name:x[0],ra:x[1],dec:x[2],ly:x[3],spec,letter,teff:x[5],Rs,L,nst:x[8],pl,dir,pos:null};CAT[x[0]]=c;catList.push(c);
  });
  HZLIST.sort((a,b)=>Math.abs(Math.log(a[3]))+Math.abs(Math.log(a[2]))-Math.abs(Math.log(b[3]))-Math.abs(Math.log(b[2])));
})();
const N_CAT_PL=catList.reduce((n,c)=>n+c.pl.length,0)+Object.values(EXO).reduce((n,a)=>n+a.length,0);
function catRow(c){const hzN=c.pl.filter(q=>q[5]===1).length,yrs=c.pl.map(q=>q[7]).filter(Boolean);
  return[c.name,c.ra/15,c.dec,c.ly,c.spec,c.L,c.pl.length+' known',hzN?1:0,
    `Host of ${c.pl.length} known planet${c.pl.length>1?'s':''}, first found${yrs.length?' in '+Math.min(...yrs):''} by ${METH[c.pl[0][6]]||'other means'}.${hzN?' '+hzN+' orbit'+(hzN>1?'':'s')+' in the habitable zone.':''}${c.nst>1?' Part of a '+c.nst+'-star system.':''}${c.ly?'':' Distance unknown, so it is not placed on the star map.'}`];}
const starPos=n=>(STAR_OBJ[n]&&STAR_OBJ[n].position)||(CAT[n]&&CAT[n].pos)||new V3();
const catPts=(()=>{const P=[],Cc=[],Sz=[],idx=[];
  catList.forEach(c=>{if(!c.ly)return;c.pos=c.dir.clone().multiplyScalar(hoodScale(c.ly));P.push(c.pos.x,c.pos.y,c.pos.z);
    const k=new THREE.Color(SPEC_COL[c.letter]||'#fff');Cc.push(k.r*.85,k.g*.85,k.b*.85);Sz.push(0.32+0.1*Math.sqrt(c.pl.length)+(c.pl.some(q=>q[5]===1)?0.12:0));idx.push(c);});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aColor',new THREE.Float32BufferAttribute(Cc,3));g.setAttribute('aSize',new THREE.Float32BufferAttribute(Sz,1));
  const m=galMat(4.5,false,1.2);GAL.mats.push(m);const pts=new THREE.Points(g,m);pts.frustumCulled=false;pts.userData.cat=idx;hood.add(pts);return pts;})();
// a small pool of labels for the catalogue stars nearest the centre of the view
const catPool=[];for(let i=0;i<60;i++){const o=new THREE.Object3D();hood.add(o);catPool.push({o,L:addLabel('',o,'star',()=>tier==='neighborhood'&&!!o.userData.c,'','hosts')});}
function refreshCatLabels(){
  const cand=[];const v=new V3();
  catPts.userData.cat.forEach(c=>{v.copy(c.pos).project(camera);if(v.z>1||Math.abs(v.x)>1||Math.abs(v.y)>1)return;cand.push([v.x*v.x+v.y*v.y,c]);});
  cand.sort((a,b)=>a[0]-b[0]);let list=cand.slice(0,59).map(x=>x[1]);
  const sc=selected&&selected.type==='cat'&&CAT[selected.key];if(sc&&sc.pos){list=[sc,...list.filter(c=>c!==sc)].slice(0,60);}
  catPool.forEach((p,i)=>{const c=list[i];if(p.o.userData.c===c)return;p.o.userData.c=c||null;if(!c)return;p.o.position.copy(c.pos);p.L.pick={type:'cat',key:c.name};
    const hz=c.pl.some(q=>q[5]===1);p.L.el.innerHTML=c.name+`<span class="mult">${c.pl.length}p</span>`+(hz?'<span class="hz">HZ</span>':'');p.L.el.classList.toggle('sel',c===sc);});
}
function pickCat(n){const c=CAT[n];select({type:'cat',key:n});if(c.pos){C.gFixed.copy(c.pos);C.gAlt=14;}else toast('Distance unknown: use “Enter system” to visit it');}

await yieldUI();
/* ---------- the night sky from inside a system: nearby star systems at their real directions ---------- */
const skyStars=new THREE.Group();skyStars.quaternion.copy(SKYQ);scene.add(skyStars);skyStars.visible=false;const skyPick=[],skyLabels=[];let skyFor=null;
function physLy(name){if(name==='Sun')return new V3();const st=STARS.find(x=>x[0]===name);if(st)return catDir(st[1]*15,st[2]).multiplyScalar(st[3]);const c=CAT[name];return c&&c.ly?c.dir.clone().multiplyScalar(c.ly):null;}
function buildSky(name){if(skyFor===name)return;skyFor=name;
  while(skyStars.children.length){const o=skyStars.children[0];if(o.material)o.material.dispose();skyStars.remove(o);}skyPick.length=0;
  skyLabels.forEach(L=>{L.el.remove();const i=labels.indexOf(L);if(i>=0)labels.splice(i,1);});skyLabels.length=0;
  const P0=physLy(name)||new V3();const cand=[];
  ['Sun',...STARS.map(x=>x[0])].forEach(n=>{if(n===name)return;const st=STARS.find(x=>x[0]===n);cand.push({n,p:physLy(n),L:st?st[5]:1,col:st?SPEC_COL[st[4][0]]:'#fff4ea',cat:false});});
  catList.forEach(c=>{if(!c.ly||c.name===name)return;cand.push({n:c.name,p:c.dir.clone().multiplyScalar(c.ly),L:c.L,col:SPEC_COL[c.letter],cat:true});});
  cand.forEach(c=>{c.rel=c.p.clone().sub(P0);c.d=c.rel.length();});cand.sort((a,b)=>a.d-b.d);
  const show=cand.slice(0,40);cand.forEach(c=>{if(!c.cat&&c.L>3000&&!show.includes(c))show.push(c);});
  show.forEach(c=>{const b=Math.log10(Math.max(c.L,1e-5))-2*Math.log10(Math.max(c.d,0.1));const sz=clamp(0.012+0.0035*(b+2),0.008,0.03);
    const sp=new THREE.Sprite(spriteMat(TEX_GLOW,c.col||'#fff',1));sp.material.sizeAttenuation=false;sp.scale.set(sz,sz,1);sp.layers.set(1);sp.position.copy(c.rel).normalize().multiplyScalar(4000);
    sp.userData.pick={type:'sky',key:c.n};sp.userData.dly=c.d;sp.userData.base=sp.position.clone();skyStars.userData.f=1;skyStars.add(sp);skyPick.push(sp);
    const L=addLabel(c.n+`<span class="mult">${fmt(c.d,c.d<100?1:0)} ly</span>`,sp,'star',()=>(tier==='solar'||tier==='exo'||tier==='surface')&&skyFor===(active==='sol'?'Sun':active),'','stars');L.pick={type:'sky',key:c.n};skyLabels.push(L);});}

await yieldUI();
