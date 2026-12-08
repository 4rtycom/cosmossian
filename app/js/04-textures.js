/* ================= TEXTURES (sprites) ================= */
LOADER.stage('Preparing textures');
function glowTex(stops){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');const gr=g.createRadialGradient(128,128,0,128,128,128);stops.forEach(s=>gr.addColorStop(s[0],s[1]));g.fillStyle=gr;g.fillRect(0,0,256,256);const t=new THREE.CanvasTexture(c);return t;}
// a star seen with the naked eye: a white-hot point with a tight, quickly fading glare (no colour of its own; tinted by temperature)
const TEX_STAR=glowTex([[0,'rgba(255,255,255,1)'],[0.045,'rgba(255,255,255,1)'],[0.10,'rgba(255,255,255,.62)'],[0.22,'rgba(255,255,255,.17)'],[0.45,'rgba(255,255,255,.045)'],[0.75,'rgba(255,255,255,.012)'],[1,'rgba(255,255,255,0)']]);
const TEX_GLOW=glowTex([[0,'rgba(255,255,255,1)'],[0.12,'rgba(255,255,255,.85)'],[0.3,'rgba(255,255,255,.25)'],[0.6,'rgba(255,255,255,.06)'],[1,'rgba(255,255,255,0)']]);
const TEX_CORONA=glowTex([[0,'rgba(255,253,248,1)'],[0.25,'rgba(255,246,232,.5)'],[0.5,'rgba(255,238,218,.13)'],[0.75,'rgba(255,232,208,.04)'],[1,'rgba(255,230,205,0)']]);
const TEX_BH=(()=>{const W=256,c=document.createElement('canvas');c.width=c.height=W;const g=c.getContext('2d');const m=W/2;
  const halo=g.createRadialGradient(m,m,W*0.12,m,m,W*0.5);halo.addColorStop(0,'rgba(255,214,160,.35)');halo.addColorStop(0.35,'rgba(255,170,90,.10)');halo.addColorStop(1,'rgba(255,140,60,0)');
  g.fillStyle=halo;g.fillRect(0,0,W,W);
  g.beginPath();g.arc(m,m,W*0.15,0,TAU);g.fillStyle='rgba(0,0,0,.92)';g.fill();
  for(let i=0;i<48;i++){const a0=i/48*TAU,a1=(i+1)/48*TAU+0.01;const k=0.35+0.65*Math.pow(0.5+0.5*Math.cos(a0-Math.PI),2);
    g.beginPath();g.arc(m,m,W*0.165,a0,a1);g.strokeStyle=`rgba(255,${200+40*k|0},${150+70*k|0},${0.25+0.75*k})`;g.lineWidth=W*0.022;g.stroke();}
  return new THREE.CanvasTexture(c);})();
// Marker pictures, painted once per kind: a black hole with a tilted, Doppler-brightened accretion disk and the lensed arc of its far side,
// stars with diffraction spikes, supernova shells, nebula clouds, clusters and pulsar beams.
const MARK_TEX={};
function markTex(type){if(MARK_TEX[type])return MARK_TEX[type];
  const W=256,c=document.createElement('canvas');c.width=c.height=W;const g=c.getContext('2d'),m=W/2;let sd=type.length*7919;const R=()=>(sd=(sd*9301+49297)%233280)/233280;
  const glow=(x,y,r,col,a)=>{const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(${col},${a})`);gr.addColorStop(.35,`rgba(${col},${a*.28})`);gr.addColorStop(1,`rgba(${col},0)`);g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r);};
  const spike=(ang,len,wd,col,a)=>{g.save();g.translate(m,m);g.rotate(ang);const gr=g.createLinearGradient(-len,0,len,0);gr.addColorStop(0,`rgba(${col},0)`);gr.addColorStop(.5,`rgba(${col},${a})`);gr.addColorStop(1,`rgba(${col},0)`);g.fillStyle=gr;g.fillRect(-len,-wd/2,2*len,wd);g.restore();};
  g.globalCompositeOperation='lighter';
  if(type==='bh'){
    g.globalCompositeOperation='source-over';
    glow(m,m,118,'255,150,60',.22);
    // disk: bright inner edge to dim outer edge, flattened, with the approaching side (left) far brighter
    const disk=document.createElement('canvas');disk.width=disk.height=W;const d=disk.getContext('2d');
    d.translate(m,m);d.scale(1,.2);const gr=d.createRadialGradient(0,0,36,0,0,112);gr.addColorStop(0,'rgba(255,248,225,1)');gr.addColorStop(.18,'rgba(255,196,110,.95)');gr.addColorStop(.55,'rgba(230,110,40,.55)');gr.addColorStop(1,'rgba(150,50,20,0)');
    d.fillStyle=gr;d.beginPath();d.arc(0,0,112,0,TAU);d.arc(0,0,36,0,TAU,true);d.fill();
    d.setTransform(1,0,0,1,0,0);d.globalCompositeOperation='destination-in';const bm=d.createLinearGradient(0,0,W,0);bm.addColorStop(0,'rgba(0,0,0,1)');bm.addColorStop(.5,'rgba(0,0,0,.8)');bm.addColorStop(1,'rgba(0,0,0,.2)');d.fillStyle=bm;d.fillRect(0,0,W,W);
    // far half of the disk (behind the hole)
    g.save();g.beginPath();g.rect(0,0,W,m);g.clip();g.drawImage(disk,0,0);g.restore();
    // the hole's shadow
    g.fillStyle='#000';g.beginPath();g.arc(m,m,37,0,TAU);g.fill();
    // gravitational lensing bends the far side of the disk over the top (and a faint copy under the bottom)
    g.globalCompositeOperation='lighter';
    const lens=(r,wd,a,sy)=>{const lg=g.createRadialGradient(m,m,r-wd,m,m,r+wd);lg.addColorStop(0,'rgba(255,230,170,0)');lg.addColorStop(.5,`rgba(255,215,150,${a})`);lg.addColorStop(1,'rgba(230,120,50,0)');g.save();g.beginPath();g.rect(0,sy?m:0,W,m);g.clip();g.fillStyle=lg;g.beginPath();g.arc(m,m,r+wd,0,TAU);g.fill();g.restore();};
    lens(46,14,.85,0);lens(42,8,.35,1);
    // near half of the disk crosses in front of the shadow
    g.save();g.beginPath();g.rect(0,m,W,m);g.clip();g.drawImage(disk,0,0);g.restore();
    g.strokeStyle='rgba(255,246,220,.55)';g.lineWidth=1.4;g.beginPath();g.arc(m,m,39,0,TAU);g.stroke();
  }else if(type==='snr'){
    glow(m,m,120,'255,90,170',.18);
    for(let k=0;k<70;k++){const a=R()*TAU,r=62+R()*28,l=.25+R()*.6;g.strokeStyle=`rgba(${R()<.5?'255,110,200':'110,200,255'},${.08+R()*.22})`;g.lineWidth=1+R()*2.4;g.beginPath();g.arc(m,m,r,a,a+l);g.stroke();}
    for(let k=0;k<26;k++){const a=R()*TAU,r=40+R()*52;glow(m+Math.cos(a)*r,m+Math.sin(a)*r,16+R()*16,R()<.5?'255,120,190':'130,200,255',.16);}
    glow(m,m,12,'200,230,255',.9);
  }else if(type==='neb'){
    for(let k=0;k<26;k++){const a=R()*TAU,r=R()*58;const cr=R();glow(m+Math.cos(a)*r,m+Math.sin(a)*r,34+R()*44,cr<.55?'255,90,130':cr<.8?'255,150,120':'110,170,255',.1+R()*.14);}
    for(let k=0;k<7;k++){const a=R()*TAU,r=R()*40;glow(m+Math.cos(a)*r,m+Math.sin(a)*r,9,'255,255,255',.9);}
  }else if(type==='gc'){
    glow(m,m,70,'255,215,140',.35);for(let k=0;k<260;k++){const a=R()*TAU,r=62*Math.pow(R(),1.8);glow(m+Math.cos(a)*r,m+Math.sin(a)*r,3+R()*3,R()<.7?'255,225,170':'255,255,255',.55);}
    glow(m,m,18,'255,240,200',.7);
  }else if(type==='pulsar'){
    glow(m,m,70,'120,220,255',.3);spike(-.9,126,3,'150,230,255',.75);spike(-.9,126,12,'120,210,255',.18);glow(m,m,22,'220,245,255',.95);spike(0,60,2,'230,248,255',.5);spike(Math.PI/2,60,2,'230,248,255',.5);
  }else if(type==='burst'){
    for(let k=1;k<=4;k++){g.strokeStyle=`rgba(190,150,255,${.55/k})`;g.lineWidth=3.5-k*.5;g.beginPath();g.arc(m,m,k*24,0,TAU);g.stroke();}glow(m,m,50,'200,170,255',.5);glow(m,m,12,'255,255,255',.95);
  }else if(type==='quasar'){
    glow(m,m,96,'180,215,255',.3);spike(Math.PI/2,124,5,'190,225,255',.7);spike(Math.PI/2,124,16,'150,200,255',.14);glow(m,m,24,'255,255,255',.95);
  }else{ // plain star
    glow(m,m,110,'170,200,255',.2);glow(m,m,40,'235,243,255',.55);spike(0,126,3.2,'255,255,255',.8);spike(Math.PI/2,126,3.2,'255,255,255',.8);spike(Math.PI/4,60,1.6,'255,255,255',.28);spike(-Math.PI/4,60,1.6,'255,255,255',.28);glow(m,m,15,'255,255,255',1);
  }
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return MARK_TEX[type]=t;}
function markerSprite(kind,scale){
  const bh=/black hole/i.test(kind);
  const type=bh?'bh':/supernova|remnant/i.test(kind)?'snr':/nebula/i.test(kind)?'neb':/cluster/i.test(kind)?'gc':/pulsar|magnetar/i.test(kind)?'pulsar':/merger|burst|wave|kilonova/i.test(kind)?'burst':/quasar/i.test(kind)?'quasar':'star';
  const sp=new THREE.Sprite(bh?new THREE.SpriteMaterial({map:markTex('bh'),transparent:true,depthWrite:false}):new THREE.SpriteMaterial({map:markTex(type),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));sp.scale.set(scale,scale,1);return sp;}
// fixed on-screen size icon (does not balloon when you fly close)
function iconSprite(kind,px){const sp=markerSprite(kind,1);sp.material.sizeAttenuation=false;sp.scale.set(px,px,1);sp.layers.set(1);sp.material.opacity=0;return sp;}
function spriteMat(tex,color,opacity=1){return new THREE.SpriteMaterial({map:tex,color:new THREE.Color(color),transparent:true,opacity,blending:THREE.AdditiveBlending,depthWrite:false});}

await yieldUI();
