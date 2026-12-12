/* ================= TIER 1 + 0: SOLAR SYSTEM ================= */
LOADER.stage('Building the Solar System');
const solar=new THREE.Group();scene.add(solar);
const SPHERE_HI=new THREE.SphereGeometry(1,320,160),SPHERE_MD=new THREE.SphereGeometry(1,160,80),SPHERE_LO=new THREE.SphereGeometry(1,24,12);
const HIT_MAT=new THREE.MeshBasicMaterial({visible:false});
const sunLight=new THREE.PointLight(0xfff4e0,1.6,0,0);solar.add(sunLight);
solar.add(new THREE.AmbientLight(0x223044,.25));
const distMap=(x,y,z,out)=>{const r=Math.hypot(x,y,z)||1e-9,s=9*Math.pow(r,0.6)/r;return out.set(x*s,z*s,-y*s);};
const dispR=Rkm=>0.35*Math.pow(Rkm/6371,0.45);

const PLANETS=[
 {key:'mercury',pole:[281.0103,61.4155],name:'Mercury',cls:'Terrestrial planet',Rkm:2439.7,P:87.969,tilt:0.03,rotH:1407.6,color:'#b8b0a8',
  el:[0.38709927,0.20563593,7.00497902,252.25032350,77.45779628,48.33076593],rt:[0.00000037,0.00001906,-0.00594749,149472.67411175,0.16047689,-0.12534081],
  sh:{type:1,A:[.46,.44,.42],B:[.30,.29,.28],C:[.64,.62,.59],P1:[1,.35,0,0],P2:[0,.8,.5,0],bump:.022,seed:1.3},
  desc:'Smallest planet and closest to the Sun. Almost no atmosphere, so its surface swings from −180 °C to 430 °C.'},
 {key:'venus',pole:[272.76,67.16],name:'Venus',cls:'Terrestrial planet',Rkm:6051.8,P:224.701,tilt:177.4,rotH:-5832.5,color:'#e8c98a',
  el:[0.72333566,0.00677672,3.39467605,181.97909950,131.60246718,76.67984255],rt:[0.00000390,-0.00004107,-0.00078890,58517.81538729,0.00268329,-0.27769418],
  sh:{type:2,A:[.88,.76,.54],B:[.78,.62,.40],C:[.96,.89,.72],D:[.70,.55,.36],P1:[6,1.6,.004,.6],rim:[.9,.7,.4],seed:2.1},atmo:[[1,.82,.5],.03,1.1],
  desc:'A thick CO₂ atmosphere traps heat at 465 °C on the surface. It rotates backwards, more slowly than it orbits.'},
 {key:'earth',name:'Earth',cls:'Terrestrial planet',Rkm:6371.0,P:365.256,tilt:23.44,rotH:23.934,color:'#4f9dff',
  el:[1.00000261,0.01671123,-0.00001531,100.46457166,102.93768193,0],rt:[0.00000562,-0.00004392,-0.01294668,35999.37244981,0.32327364,0],
  sh:{type:0,rim:[.35,.6,1],bump:.03,seed:4.7,atm:.2,csh:1,cc:.6},atmo:[[.32,.58,1],.012,1.5],clouds:[[.6,.8],[.68,.45]],
  desc:'The only known world with liquid surface oceans and life. City lights glow on the night side.'},
 {key:'mars',pole:[317.681,52.887],name:'Mars',cls:'Terrestrial planet',Rkm:3389.5,P:686.980,tilt:25.19,rotH:24.623,color:'#d0623b',
  el:[1.52371034,0.09339410,1.84969142,-4.55343205,-23.94362959,49.55953891],rt:[0.00001847,0.00007882,-0.00813131,19140.30268499,0.44441088,-0.29257343],
  sh:{type:1,A:[.70,.37,.21],B:[.38,.19,.12],C:[.84,.54,.33],D:[.3,.15,.1],P1:[.6,.7,0,1],P2:[1,0,.9,0],rim:[.45,.28,.2],bump:.03,seed:3.3,atm:.04},atmo:[[.95,.6,.45],.008,.55],
  desc:'Cold desert world with polar ice caps, the volcano Olympus Mons and the canyon Valles Marineris.'},
 {key:'jupiter',pole:[268.057,64.495],name:'Jupiter',cls:'Gas giant',Rkm:69911,P:4332.59,tilt:3.13,rotH:9.925,color:'#d9b48a',
  el:[5.20288700,0.04838624,1.30439695,34.39644051,14.72847983,100.47390909],rt:[-0.00011607,-0.00013253,-0.00183714,3034.74612775,0.21252668,0.20469106],
  sh:{type:2,A:[.86,.79,.67],B:[.64,.45,.31],C:[.96,.93,.87],D:[.52,.33,.23],P1:[26,1,.01,1],storm:[0,-.38,.22,.09],stormCol:[.80,.36,.22],seed:5.9},atmo:[[.95,.82,.65],.01,.45],
  desc:'Largest planet, 318 times Earth\'s mass. The Great Red Spot is a storm wider than Earth.'},
 {key:'saturn',pole:[40.589,83.537],name:'Saturn',cls:'Gas giant',Rkm:58232,P:10759.22,tilt:26.73,rotH:10.656,color:'#e8d29a',
  el:[9.53667594,0.05386179,2.48599187,49.95424423,92.59887831,113.66242448],rt:[-0.00125060,-0.00050991,0.00193609,1222.49362201,-0.41897216,-0.28867794],
  sh:{type:2,A:[.89,.81,.63],B:[.76,.64,.44],C:[.95,.91,.79],D:[.7,.6,.45],P1:[22,.6,.008,.6],seed:6.6},atmo:[[.95,.88,.65],.01,.4],rings:true,
  desc:'Its rings span about 280,000 km yet are mostly only tens of metres thick.'},
 {key:'uranus',pole:[257.311,-15.175],name:'Uranus',cls:'Ice giant',Rkm:25362,P:30688.5,tilt:97.77,rotH:-17.24,color:'#9fe3ea',
  el:[19.18916464,0.04725744,0.77263783,313.23810451,170.95427630,74.01692503],rt:[-0.00196176,-0.00004397,-0.00242939,428.48202785,0.40805281,0.04240589],
  sh:{type:2,A:[.62,.86,.89],B:[.55,.79,.84],C:[.76,.93,.95],D:[.5,.75,.8],P1:[10,.3,.003,.25],seed:7.2},atmo:[[.6,.9,1],.01,.6],
  desc:'An ice giant tipped 98° on its side, so each pole gets 42 years of continuous daylight.'},
 {key:'neptune',pole:[299.36,43.46],name:'Neptune',cls:'Ice giant',Rkm:24622,P:60182,tilt:28.32,rotH:16.11,color:'#4a6ee0',
  el:[30.06992276,0.00859048,1.77004347,-55.12002969,44.96476227,131.78422574],rt:[0.00026291,0.00005105,0.00035372,218.45945325,-0.32241464,-0.01262724],
  sh:{type:2,A:[.24,.40,.82],B:[.17,.29,.66],C:[.55,.70,.95],D:[.9,.95,1],P1:[12,.6,.012,.6],storm:[1.2,-.35,.18,.08],stormCol:[.10,.16,.42],seed:8.1},atmo:[[.35,.55,1],.01,.7],
  desc:'Home to the strongest winds measured in the Solar System, above 2,000 km/h.'}
];
// name, parent, radius km, semi-major axis km, period d (negative = retrograde), display distance (× planet radius), shader, note
const MOONS=[
 ['Moon','earth',1737.4,384400,27.322,4.5,{type:1,A:[.56,.55,.53],B:[.24,.24,.25],C:[.74,.73,.71],P1:[1,.8,0,0],P2:[0,1,.45,0],bump:.03,seed:11.1},'Tidally locked; the dark plains are ancient lava seas called maria.',true],
 ['Phobos','mars',11.27,9376,0.319,1.8,{type:1,A:[.38,.33,.30],B:[.25,.22,.2],C:[.48,.43,.39],P1:[1,0,0,0],bump:.05,seed:12.4},'Spirals inward about 2 m per century and will break up in ~50 million years.'],
 ['Deimos','mars',6.2,23463,1.263,2.6,{type:1,A:[.40,.35,.31],B:[.27,.24,.21],C:[.5,.45,.4],P1:[.8,0,0,0],bump:.05,seed:13.2},'Smaller and smoother than Phobos, covered in fine regolith.'],
 ['Io','jupiter',1821.6,421700,1.769,2.2,{type:1,A:[.88,.80,.38],B:[.55,.30,.12],C:[.96,.92,.64],D:[.3,.15,.05],P1:[0,.9,0,0],bump:.02,seed:14.5},'The most volcanically active body known, with over 400 active volcanoes.'],
 ['Europa','jupiter',1560.8,671034,3.551,2.8,{type:1,A:[.82,.78,.70],B:[.70,.62,.52],C:[.93,.91,.87],D:[.52,.32,.20],P1:[.15,.3,1,0],bump:.015,seed:15.8},'An ice shell over a global salt-water ocean, a prime target in the search for life.'],
 ['Ganymede','jupiter',2634.1,1070412,7.155,3.6,{type:1,A:[.50,.46,.42],B:[.33,.30,.28],C:[.68,.64,.60],D:[.42,.38,.34],P1:[.7,.6,.5,.4],bump:.02,seed:16.3},'Largest moon in the Solar System and the only one with its own magnetic field.'],
 ['Callisto','jupiter',2410.3,1882709,16.689,4.8,{type:1,A:[.36,.32,.28],B:[.24,.21,.19],C:[.56,.53,.49],P1:[1,.2,0,0],bump:.03,seed:17.9},'The most heavily cratered surface in the Solar System.'],
 ['Enceladus','saturn',252.1,237948,1.370,2.6,{type:1,A:[.92,.94,.96],B:[.80,.84,.88],C:[.98,.98,1],D:[.55,.65,.75],P1:[.4,.1,.7,0],bump:.02,seed:18.2},'Geysers at its south pole vent an ocean into space.'],
 ['Titan','saturn',2574.7,1221870,15.945,4.2,{type:2,A:[.80,.55,.25],B:[.72,.48,.20],C:[.86,.63,.33],D:[.7,.5,.2],P1:[4,.4,.002,.2],seed:19.6},'Thick nitrogen atmosphere with methane lakes and rain.',false,[[1,.62,.3],.05,1]],
 ['Titania','uranus',788.4,435910,8.706,2.6,{type:1,A:[.55,.52,.50],B:[.40,.38,.37],C:[.68,.66,.63],P1:[1,.3,.3,0],bump:.025,seed:20.1},'Largest moon of Uranus, cut by huge fault canyons.'],
 ['Oberon','uranus',761.4,583520,13.463,3.3,{type:1,A:[.48,.44,.42],B:[.33,.31,.30],C:[.62,.58,.55],P1:[1,.4,0,0],bump:.025,seed:21.4},'Old, heavily cratered surface with dark crater floors.'],
 ['Triton','neptune',1353.4,354759,-5.877,2.8,{type:1,A:[.78,.70,.66],B:[.62,.50,.48],C:[.90,.86,.82],D:[.4,.35,.3],P1:[.3,.5,.4,.8],bump:.02,seed:22.7},'Orbits backwards, likely a captured Kuiper Belt object; nitrogen geysers erupt from its surface.']
];

const bodies={};const planetList=[];const moonList=[];const shaderMeshes=[];
const _np=new V3(),_ns=new V3();const nearParent=(par,k)=>camera.position.distanceTo(par.pivot.getWorldPosition(_np))<par.mesh.getWorldScale(_ns).x*k;
function makeBody(o){
  o.sys=o.sys||'sol';o.tiltDeg=o.tilt||0;
  const pivot=new THREE.Group();(o.parentObj||solar).add(pivot);
  // Earth's axis leans away from the ecliptic x axis (the March equinox direction), so its seasons fall on the right dates and
  // its equatorial frame matches the one satellite orbits are given in. The Sun and the other planets point their north pole where the
  // IAU gives it (o.pole: right ascension and declination, J2000), so Saturn's rings open to Earth as they really do. Others keep a generic lean.
  const tilt=new THREE.Group();if(o.key==='earth')tilt.rotation.x=-(o.tilt||0)*DEG;else if(o.pole)tilt.quaternion.setFromUnitVectors(new V3(0,1,0),catDir(o.pole[0],o.pole[1]).applyQuaternion(SKYQ));else tilt.rotation.z=(o.tilt||0)*DEG;pivot.add(tilt);
  const sky=o.sys==='sol'?SKY_AIR[o.key]:null;o.air=sky||null;
  const mesh=new THREE.Mesh(o.geo||SPHERE_HI,planetMaterial(o.sh,sky,o.Rkm));mesh.scale.setScalar(o.R);tilt.add(mesh);
  const body=Object.assign(o,{pivot,tilt,mesh,spin:Math.random()*TAU,extras:[]});
  shaderMeshes.push({mesh,body});
  const hit=new THREE.Mesh(SPHERE_LO,HIT_MAT);hit.scale.setScalar(Math.max(o.R*1.6,o.kind==='moon'?o.R*2.4:0.5));hit.userData.pick={type:'body',key:o.key};pivot.add(hit);body.hit=hit;
  if(o.atmo){const [m,shell]=atmoMaterial(o.atmo[0],o.atmo[1],o.atmo[2],sky,o.Rkm);const a=new THREE.Mesh(SPHERE_MD,m);a.scale.setScalar(o.R*shell);tilt.add(a);shaderMeshes.push({mesh:a,body,atmo:true});}
  if(o.sh&&o.sh.type===3){const fm=extOpts(new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:FLARE_FRAG,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
      uniforms:{uCamObj:{value:new V3()},uTint:{value:C3(o.sh.A||[1,1,1])},uTime:{value:0}}}));const f=new THREE.Mesh(SPHERE_MD,fm);f.scale.setScalar(o.R*1.14);tilt.add(f);shaderMeshes.push({mesh:f,body,flare:true});}
  if(o.key==='earth'){const am=extOpts(new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:AURORA_FRAG,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
      uniforms:{uSunObj:{value:new V3(1,0,0)},uCamObj:{value:new V3()},uTime:{value:0},uOvOn:{value:0},uSpin:{value:0},uOv:{value:null}}}));const au=new THREE.Mesh(SPHERE_MD,am);au.scale.setScalar(o.R*1.016);tilt.add(au);shaderMeshes.push({mesh:au,body,aurora:true});}
  if(o.clouds){o.clouds.forEach((c,i)=>{const cm=new THREE.Mesh(SPHERE_HI,cloudMaterial(o.sh.seed+i*7.3,c[0],c[1],sky,o.Rkm));cm.scale.setScalar(o.R*(1.0013+i*0.0006));cm.renderOrder=2+i;tilt.add(cm);shaderMeshes.push({mesh:cm,body,cloud:true,drift:i?0.6:1.0});body.extras.push(cm);});}
  {const bc=new THREE.Sprite(new THREE.SpriteMaterial({map:o.kind==='star'?TEX_STAR:TEX_GLOW,color:o.kind==='star'?new THREE.Color(o.key==='sun'?'#fff6ec':(o.color||'#ffffff')).lerp(new THREE.Color(0xffffff),o.key==='sun'?0:0.5):new THREE.Color(o.color||'#ffffff'),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,sizeAttenuation:false}));bc.visible=false;bc.renderOrder=6;bc.layers.set(1);pivot.add(bc);body.beacon=bc;}
  bodies[o.key]=body;return body;
}
// Sun
const SUN=makeBody({key:'sun',pole:[286.13,63.87],name:'Sun',kind:'star',cls:'G2V main-sequence star',Rkm:695700,R:2.2,tilt:7.25,rotH:609.1,color:'#fff1d8',sh:{type:3,A:[1,1,1]},
  desc:'Holds 99.86% of the Solar System\'s mass. Surface granules are convection cells about 1,000 km across.'});
const corona1=new THREE.Sprite(spriteMat(TEX_CORONA,'#ffffff',1));corona1.scale.set(2.2*6,2.2*6,1);solar.add(corona1);
const corona2=new THREE.Sprite(spriteMat(TEX_CORONA,'#fff0dc',.2));corona2.scale.set(2.2*11,2.2*11,1);solar.add(corona2);
addLabel('Sun',SUN.pivot,'body',()=>tier==='solar'&&C.alt>12,'','stars').pick={type:'body',key:'sun'};

PLANETS.forEach(p=>{
  p.kind='planet';p.R=dispR(p.Rkm);const b=makeBody(p);planetList.push(b);
  // orbit line from current elements
  const pts=[];const el=elements(b,jdNow());
  for(let k=0;k<=360;k++){const E=k/360*TAU;const h=keplerXYZ(el,E);pts.push(distMap(h.x,h.y,h.z,new V3()));}
  b.orbit=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x00d2ff,transparent:true,opacity:.32}));solar.add(b.orbit);
  b.label=addLabel(p.name,b.pivot,'body',()=>(tier==='solar')||(tier==='surface'&&active==='sol'&&(C.focus!==b||C.alt>b.R*1.2)&&!(C.focus&&C.focus.parent===b&&C.alt<C.focus.R*2)));
  if(p.rings){
    const rg=new THREE.RingGeometry(1.2,2.36,512,1);
    const rm=extOpts(new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:RING_FRAG,transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uSunObj:{value:new V3()},uCamObj:{value:new V3()},uOct:{value:6}}}));
    const ring=new THREE.Mesh(rg,rm);ring.rotation.x=-Math.PI/2;ring.scale.setScalar(b.R);ring.renderOrder=3;b.tilt.add(ring);shaderMeshes.push({mesh:ring,body:b,ring:true});
  }
});
MOONS.forEach(m=>{
  const par=bodies[m[1]];
  const R=par.R*Math.max(m[2]/par.Rkm,0.06);
  const b=makeBody({key:m[0].toLowerCase(),name:m[0],kind:'moon',cls:'Moon of '+par.name,Rkm:m[2],aKm:m[3],P:m[4],R,dist:par.R*m[5],geo:SPHERE_MD,sh:m[6],desc:m[7],parent:par,
    parentObj:m[8]?par.pivot:par.tilt,atmo:m[9],color:'#c9d4e6',angle:Math.random()*TAU,lat:0,dirSign:!m[8]&&par.rotH<0?-1:1});
  par.moons=par.moons||[];par.moons.push(b);moonList.push(b);
  // moon labels appear once you are near their planet, so they never bury the planet's own label from afar
  b.label=addLabel(m[0],b.pivot,'moon',()=>(tier==='solar'||(tier==='surface'&&active==='sol'&&C.focus!==b))&&nearParent(par,TS?900:40));
});
/* ---------- real imagery (Phase 2): NASA Blue Marble, night lights, elevation and clouds for Earth; LRO colour + LOLA elevation
   for the Moon; Viking mosaic for Mars. Files sit next to the page; if any fails to load the generated surface stays. ---------- */
const REAL={loaded:{},want:{earth:{f:['earth_day.jpg','earth_night.jpg','earth_aux.jpg'],m:1},moon:{f:['moon_color.jpg','moon_elev.jpg'],m:2},mars:{f:['mars_color.jpg'],m:3,tint:[1.05,0.98,0.92],elev:{f:'mars_elev.png',min:-8.5,max:21.5}},
  mercury:{f:['mercury.jpg'],m:3},io:{f:['io.jpg'],m:3},europa:{f:['europa.jpg'],m:3,tint:[1.02,0.97,0.88]},ganymede:{f:['ganymede.jpg'],m:3,tint:[0.98,0.93,0.86]},
  callisto:{f:['callisto.jpg'],m:3,tint:[0.80,0.74,0.67],gap:[0,0.90]},enceladus:{f:['enceladus.jpg'],m:3},titania:{f:['titania.jpg'],m:3,tint:[1.0,0.96,0.92],gap:[0.03,0]},
  oberon:{f:['oberon.jpg'],m:3,tint:[1.0,0.95,0.9],gap:[0.03,0]},triton:{f:['triton.jpg'],m:3},phobos:{f:['phobos.jpg'],m:3,tint:[0.62,0.56,0.52]},deimos:{f:['deimos.jpg'],m:3,tint:[0.66,0.60,0.55]},
  jupiter:{f:['jupiter.jpg'],m:4},saturn:{f:['saturn.jpg'],m:4},uranus:{f:['uranus.jpg'],m:4},neptune:{f:['neptune.jpg'],m:4,tint:[0.85,0.95,1.0]},venus:{f:['venus_clouds.jpg','venus_radar.jpg'],m:5}}};
/* Textures load on demand, not at startup: a body's photo is fetched once it is a few pixels across on screen or is the focus.
   Files listed in HI exist as 2048 px copies in tex/2k/; the 4096 px originals are used only up close, on desktops whose GPU takes them.
   Until a photo arrives the generated surface is shown, so nothing waits on these files. */
/* Today's clouds. The Worker keeps yesterday's NASA GIBS view of the whole Earth (VIIRS true colour, one day composite).
   Here its clouds (bright, colourless pixels) replace the clouds of the static map in the blue channel of Earth's aux map,
   which drives both the cloud layer and its shadows. Where the satellite saw nothing (polar night) the static clouds stay. */
const TODAY={img:null,date:'',state:0,
  clouds(b,aux){const go=()=>{try{const W=aux.image.width,H=aux.image.height,c=document.createElement('canvas');c.width=W;c.height=H;
      const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(TODAY.img,0,0,W,H);const T=g.getImageData(0,0,W,H).data;g.drawImage(aux.image,0,0);const A=g.getImageData(0,0,W,H),a=A.data;
      // the satellite passes leave diamond-shaped gaps near the equator; filling them hard with the static map gave clouds with
      // straight, blocky edges. So today's clouds are measured, spread softly into the gaps, and only blended into the static map where
      // nothing was seen for a long way round
      const N=W*H,TV=new Float32Array(N),V=new Float32Array(N),Y=new Float32Array(N);
      const blur=(F,R)=>{const tmp=new Float32Array(N);for(let y=0;y<H;y++){const o=y*W;let acc=0;for(let k=-R;k<=R;k++)acc+=F[o+((k+W)%W)];
          for(let x=0;x<W;x++){tmp[o+x]=acc/(2*R+1);acc+=F[o+(x+R+1)%W]-F[o+(x-R+W)%W];}}
        for(let x=0;x<W;x++){let acc=0;for(let k=-R;k<=R;k++)acc+=tmp[Math.min(H-1,Math.max(0,k))*W+x];
          for(let y=0;y<H;y++){F[y*W+x]=acc/(2*R+1);acc+=tmp[Math.min(H-1,y+R+1)*W+x]-tmp[Math.max(0,y-R)*W+x];}}};
      for(let j=0,i=0;j<N;j++,i+=4){const mx=Math.max(T[i],T[i+1],T[i+2]);if(mx>=10){V[j]=1;Y[j]=mx/255;}}
      // sunglint: where a satellite looks at the Sun's reflection the sea turns a smooth, pale grey, in broad strips with straight
      // edges along each pass. Clouds are bright or full of texture, glint is neither, so dim smooth grey is not taken as cloud
      // texture is measured only over pixels the satellite saw (so the edges of its gaps do not count), and a thin line of it,
      // like the straight edge of a glint strip, is dropped: real cloud texture covers a patch, not a line
      const r3=Math.max(1,Math.round(W/700)),M=Y.slice(),Q=new Float32Array(N),VB0=V.slice();for(let j=0;j<N;j++)Q[j]=Y[j]*Y[j];blur(M,r3);blur(Q,r3);blur(VB0,r3);
      const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
      const TX=new Float32Array(N);for(let j=0;j<N;j++){const v=VB0[j];if(!V[j]||v<0.05)continue;const m=M[j]/v;TX[j]=ss(0.025,0.07,Math.sqrt(Math.max(0,Q[j]/v-m*m)));}
      blur(TX,r3*2);
      for(let j=0,i=0;j<N;j++,i+=4){if(!V[j])continue;const r=T[i],gg=T[i+1],bb=T[i+2],mx=Math.max(r,gg,bb);
        const sat=(mx-Math.min(r,gg,bb))/mx,y=Y[j];
        const cl=Math.min(1,Math.max(0,(y-0.30)/0.42))*Math.min(1,Math.max(0,1-(sat-0.10)/0.22));
        TV[j]=cl*Math.max(ss(0.55,0.75,y),ss(0.35,0.65,TX[j]));}
      const R=Math.max(2,Math.round(W/120)),TB=TV.slice(),VB=V.slice();for(let k=0;k<3;k++){blur(TB,R);blur(VB,R);}
      for(let y=0;y<H;y++){const lat=Math.abs(90-180*(y+0.5)/H),ice=Math.min(1,Math.max(0,(lat-58)/12))*0.65; // snow and ice look like cloud: trust the static map more toward the poles
        for(let x=0,j=y*W,i=j*4;x<W;x++,j++,i+=4){const vb=VB[j];if(vb<0.01)continue;
          const today=V[j]?TV[j]:TB[j]/vb,w=Math.min(1,vb*3);
          a[i+2]=Math.round(255*(today*w*(1-ice))+a[i+2]*(1-w*(1-ice)));}}
      g.putImageData(A,0,0);const t=new THREE.CanvasTexture(c);['wrapS','wrapT','anisotropy','minFilter','magFilter','encoding'].forEach(p=>t[p]=aux[p]);t.__real=true;
      b.mesh.material.uniforms.uMapC.value=t;if(b.extras[0])b.extras[0].material.uniforms.uMapC.value=t;aux.dispose();}catch(e){console.warn('today\u2019s clouds not applied',e);}};
    // first choice: the live, seamless cloud map (geostationary satellites, every 3 hours): its grey value is the cloud itself
    const live=()=>{try{const W=Math.min(TODAY.live.width,renderer.capabilities.maxTextureSize,innerWidth*devicePixelRatio>1600?4096:2048),H=W/2,c=document.createElement('canvas');c.width=W;c.height=H;
      const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(TODAY.live,0,0,W,H);const T=g.getImageData(0,0,W,H).data;g.drawImage(aux.image,0,0,W,H);const A=g.getImageData(0,0,W,H),a=A.data; // sharper than the static map where the screen can show it
      for(let i=0;i<a.length;i+=4)a[i+2]=Math.round(255*Math.min(1,Math.max(0,(T[i]/255-0.08)/0.8)));
      g.putImageData(A,0,0);const t=new THREE.CanvasTexture(c);['wrapS','wrapT','anisotropy','minFilter','magFilter','encoding'].forEach(p=>t[p]=aux[p]);t.__real=true;
      b.mesh.material.uniforms.uMapC.value=t;if(b.extras[0])b.extras[0].material.uniforms.uMapC.value=t;aux.dispose();}catch(e){console.warn('live clouds not applied',e);}};
    if(TODAY.live){live();return;}if(TODAY.img){go();return;}if(TODAY.state)return;TODAY.state=1;
    fetch('api/earth-clouds.jpg').then(r=>{if(!r.ok)throw new Error(r.status);return r.blob();})
      .then(bl=>{const im=new Image();im.onload=()=>{TODAY.live=im;TODAY.date='live';live();if(selected&&selected.type==='body'&&selected.key==='earth')teleMore(selected);};im.onerror=()=>nasa();im.src=URL.createObjectURL(bl);}).catch(()=>nasa());
    const nasa=()=>fetch('api/earth-today.jpg').then(r=>{if(!r.ok)throw new Error(r.status);TODAY.date=r.headers.get('X-Earth-Date')||'';return r.blob();})
      .then(bl=>{const im=new Image();im.onload=()=>{TODAY.img=im;go();if(selected&&selected.type==='body'&&selected.key==='earth')teleMore(selected);};im.src=URL.createObjectURL(bl);}).catch(()=>{TODAY.state=0;});}};
/* Tropical cyclones blowing right now (GDACS, through /api/storms.json): their positions and strength go to Earth's cloud layer, which
   draws each one in full (eye, eyewall, rain bands, cirrus) where it really is, and each gets a label. Size: the gale-force winds of a
   tropical cyclone reach out roughly 300 km in a weak one to 600 km in the strongest. Refreshed every 30 minutes. */
const STORMS={list:[],labels:[],t:0};
function stormsLoad(){fetch('api/storms.json').then(r=>r.ok?r.json():null).then(j=>{const b=bodies.earth;if(!j||!b||!b.extras||!b.extras[0])return;
  const u=b.extras[0].material.uniforms,L=(j.storms||[]).slice(0,6);STORMS.list=L;
  L.forEach((s,i)=>{const I=clamp(((s.kmh||120)-60)/200,0,1);u.uStorm.value[i].set(s.lat*DEG,s.lon*DEG,(300+300*I)/6371,I);});u.uStormN.value=L.length;
  STORMS.labels.forEach(o=>{o.parent&&o.parent.remove(o);if(o.__lbl){o.__lbl.el.remove();const k=labels.indexOf(o.__lbl);if(k>=0)labels.splice(k,1);}});STORMS.labels=[];
  L.forEach(s=>{const la=s.lat*DEG,lo=s.lon*DEG,o=new THREE.Object3D();o.position.set(Math.cos(la)*Math.cos(lo),Math.sin(la),-Math.cos(la)*Math.sin(lo)).multiplyScalar(1.03);
    b.extras[0].add(o);const nm=s.n.replace(/-\d+$/,'');o.__lbl=addLabel('Tropical cyclone '+nm.charAt(0)+nm.slice(1).toLowerCase()+(s.kmh?'<span class="mult">'+s.kmh+' km/h</span>':''),o,'storm',()=>active==='sol'&&(tier==='surface'||tier==='solar')&&selected&&selected.type==='body'&&selected.key==='earth','','planets');STORMS.labels.push(o);});
  }).catch(()=>{});}
setTimeout(stormsLoad,9000);setInterval(stormsLoad,30*60e3);
REAL.state={};REAL.HI=new Set(['earth_day.jpg','earth_night.jpg','earth_aux.jpg','moon_color.jpg','jupiter.jpg','saturn.jpg','neptune.jpg']);
REAL.big=matchMedia('(pointer:fine)').matches&&!matchMedia('(pointer:coarse)').matches&&renderer.capabilities.maxTextureSize>=8192;
(()=>{const loader=new THREE.TextureLoader(),maxA=renderer.capabilities.getMaxAnisotropy();
  const get=f=>new Promise((res,rej)=>loader.load('tex/'+f,t=>{t.wrapS=THREE.RepeatWrapping;t.wrapT=THREE.ClampToEdgeWrapping;t.anisotropy=maxA;t.minFilter=THREE.LinearMipmapLinearFilter;t.needsUpdate=true;res(t);},undefined,()=>rej(new Error(f))));
  // a measured height map for a rocky world shown from a photo (Mars: MOLA, tools/data/mars_elev.py): 16-bit heights in red and green,
  // turned into one half-float texture the GPU can blend, so slopes shade smoothly. The value fed to the shader is 0..1 over [min,max] km.
  const elevMap=(k,E)=>{E.state=1;fetch('tex/'+E.f).then(x=>{if(!x.ok)throw new Error(x.status);return x.blob();})
    .then(bl=>createImageBitmap(bl,{colorSpaceConversion:'none',premultiplyAlpha:'none'})).then(bm=>{const b=bodies[k];if(!b)return;
      const W=bm.width,H=bm.height,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(bm,0,0);if(bm.close)bm.close();
      const px=g.getImageData(0,0,W,H).data,D=new Uint16Array(W*H);
      for(let y=0;y<H;y++){const o=(H-1-y)*W;for(let x=0;x<W;x++){const i=(y*W+x)*4;D[o+x]=THREE.DataUtils.toHalfFloat((px[i]<<8|px[i+1])/65535);}}
      const t=new THREE.DataTexture(D,W,H,THREE.RedFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=THREE.RepeatWrapping;t.wrapT=THREE.ClampToEdgeWrapping;t.needsUpdate=true;
      const u=b.mesh.material.uniforms;u.uMapB.value=t;u.uElvB.value=(E.max-E.min)/b.Rkm/(0.75*u.uBump.value);E.state=2;
    }).catch(()=>{E.state=3;});}; // without it the photo is shown flat-lit, as before
  const apply=(k,W,tx)=>{const b=bodies[k];if(!b)return;const u=b.mesh.material.uniforms;if(W.tint)u.uTint.value.set(...W.tint);if(W.gap)u.uGap.value.set(...W.gap);
      const old=[u.uMapA.value,u.uMapB.value,u.uMapC.value];
      u.uMapA.value=tx[0];{const im=tx[0].image;if(im&&im.width&&u.uTexA)u.uTexA.value.set(1/im.width,1/im.height);}if(tx[1])u.uMapB.value=tx[1];if(tx[2])u.uMapC.value=tx[2];u.uReal.value=W.m;
      if(k==='earth'){b.extras.forEach((cm,i)=>{if(i===0){cm.material.uniforms.uMapC.value=tx[2];cm.material.uniforms.uReal.value=1;}else cm.visible=false;});}
      // a sharper set replaces a softer one: free the old photos (generated surfaces are not THREE.Texture photos from this loader)
      if(REAL.state[k]===4||REAL.state[k]===6)old.forEach(t=>{if(t&&t.isTexture&&!tx.includes(t)&&t.__real)t.dispose();});
      tx.forEach(t=>t.__real=true);REAL.loaded[k]=true;if(W.elev&&!W.elev.state)elevMap(k,W.elev);if(k==='earth'&&tx[2])TODAY.clouds(b,tx[2]);};
  // 1: load the 2048 set (or the only size there is); 3: load the 4096 set. state 2 = soft set in place, 4 = sharp set in place
  REAL.load=(k,sharp)=>{const W=REAL.want[k],st=REAL.state[k]||0;if(!W)return;
    if(!sharp&&st)return;if(sharp&&(st!==2||!W.f.some(f=>REAL.HI.has(f))))return;
    REAL.state[k]=sharp?3:1;
    Promise.all(W.f.map(f=>get(!sharp&&REAL.HI.has(f)?'2k/'+f:f))).then(tx=>{REAL.state[k]=sharp?4:2;apply(k,W,tx);}).catch(()=>{REAL.state[k]=sharp?2:0;});};
  // 8K maps (Solar System Scope, CC BY 4.0, from NASA data), used only for 4K stream recordings: 5 = loading, 6 = in place
  REAL.X8=new Set(['earth_day.jpg','moon_color.jpg','mars_color.jpg','mercury.jpg']);
  REAL.load8=k=>{const W=REAL.want[k],b=bodies[k],prev=REAL.state[k];if(!W||!b||!W.f.some(f=>REAL.X8.has(f)))return;REAL.state[k]=5;
    const u=b.mesh.material.uniforms,cur=[u.uMapA.value,u.uMapB.value,u.uMapC.value];
    Promise.all(W.f.map((f,i)=>REAL.X8.has(f)?get('8k/'+f):Promise.resolve(cur[i]))).then(tx=>{REAL.state[k]=6;apply(k,W,tx);}).catch(()=>{REAL.state[k]=prev;REAL.no8=REAL.no8||{};REAL.no8[k]=1;});};
  // how many pixels the body's radius covers on screen
  const _bp=new V3(),_bs=new V3();
  const pxRadius=b=>{b.mesh.getWorldPosition(_bp);const d=camera.position.distanceTo(_bp);if(!(d>0))return 1e9;
    const r=b.mesh.getWorldScale(_bs).x;return r/d/Math.tan(camera.fov*Math.PI/360)*(renderer.domElement.clientHeight||innerHeight)/2;};
  let next=0;
  REAL.tick=now=>{if(now<next)return;next=now+250;
    for(const k in REAL.want){const b=bodies[k];if(!b||!b.mesh)continue;const st=REAL.state[k]||0;if(st===1||st===3||st===5||st===6)continue;const want8=window.__uhdW&&renderer.capabilities.maxTextureSize>=8192&&!(REAL.no8&&REAL.no8[k])&&REAL.want[k].f.some(f=>REAL.X8.has(f));if(st===4&&!want8)continue;
      const focus=C.focus===b;if(!focus&&!b.mesh.visible)continue;const px=pxRadius(b);
      if(!st&&(focus||px>6))REAL.load(k,false);
      else if(st===2&&REAL.big&&px>(window.__uhdW?150:450)&&REAL.want[k].f.some(f=>REAL.HI.has(f)))REAL.load(k,true);
      else if(want8&&(st===4||st===2)&&px>150)REAL.load8(k);}};
})();
await yieldUI();
