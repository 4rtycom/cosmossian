/* ================= TIER MANAGEMENT ================= */
let tier='solar',orbitsOn=true,labelsOn=true,selected=null;
const TIERS={
  universe:{badge:'Tier 4 · Cosmic',title:'The Observable Universe',sub:'Everything whose light has had time to reach us. The round edge is our horizon, not the shape of space: the Universe itself is flat as far as we can measure and continues beyond it.'},
  galaxy:{badge:'Tier 3 · Galactic',title:'Milky Way Galaxy',sub:'Barred spiral of 100–400 billion stars. 1 grid unit = 100 light-years.'},
  neighborhood:{badge:'Tier 2 · Interstellar',title:'Nearby Stars',sub:`Real sky positions of ${fmt(catList.length+STARS.length)} stars, including every host of a catalogued exoplanet. Distances log-scaled. Click a star, then click again to fly into its system.`},
  solar:{badge:'Tier 1 · Orbital',title:'Solar System',sub:'Real-time planetary trajectory & orbital mechanics simulator'},
  surface:{badge:'Tier 0 · Surface',title:'Planetary Close-Up',sub:'Surface detail is generated per pixel and sharpens as you descend. Scroll to dive toward the ground.'}
};
function applyTierUI(){
  const gx=tier==='galaxy'&&galFocus!=='mw'?UGAL[galFocus].G:null;
  const bhT=tier==='bh'&&BHS[bhKey]?{badge:'True scale · Black hole',title:BHS[bhKey].name,sub:'Gravity bends the light of the disk: its far side appears lifted above and below the black shadow.'}:null;
  const nbT=tier==='neb'&&NEB?{badge:'Nebula',title:NEB.name,sub:NEB.cls+(NEB_IMG[NEB.pk]?'. A real photograph turned into a cloud you can fly round and into; past the picture\u2019s edge the gas runs on, fainter.':'. A model of its glowing gas, dust and stars, built from its class. Not a photograph.')}:null;
  const isT=tier==='surface'&&typeof ISS!=='undefined'&&C.focus===ISS.F?{badge:'Spacecraft · NASA 3D model',title:'International Space Station',sub:ISS.live?'NASA\u2019s 3D model, about 109 m across, placed on its real orbit from the latest tracking data. With the clock on today at normal speed it is where the station is right now.':'NASA\u2019s 3D model of the station, about 109 m across.'}:null;
  const t=isT?isT:nbT?nbT:bhT?bhT:gx?{badge:'Tier 3 · Galactic',title:gx[1],sub:gx[2]+'. Modelled from its type and size, with notable features labelled.'}:tier==='galaxy'?{badge:'Tier 3 · Galactic',title:'Milky Way Galaxy',sub:'Barred spiral of 100–400 billion stars, with black holes, supernova remnants and nebulae at their real positions. Zoom toward the Sun to see them.'}:tier==='exo'?{badge:'Tier 1 · Orbital',title:active+' System',sub:(COMP[active]?'Multiple-star system: companions on their real orbital periods, distances compressed.'+(EXO[active]?' Planets shown too.':''):(EXO[active]||(CAT[active]&&!STAR_OBJ[active]))?'Known planets on their real orbital periods. Distances are compressed; surfaces are artist\'s impressions.':'No confirmed planets. Zoom in to see the star\'s surface.')}:TIERS[tier];
  $('#tierBadge').textContent=t.badge;$('#title').textContent=t.title;$('#subtitle').textContent=t.sub;
  document.querySelectorAll('.ladder button').forEach(b=>b.classList.toggle('on',b.dataset.tier===(tier==='exo'?'solar':tier)));
  const sys=tier==='solar'||tier==='exo'||tier==='surface';
  universe.visible=tier==='universe';const wantPR=tier==='bh'?Math.min(pixelRatio(),1.25):pixelRatio();if(Math.abs(renderer.getPixelRatio()-wantPR)>0.01){renderer.setPixelRatio(wantPR);renderer.setSize(innerWidth,innerHeight,false);}galaxy.visible=inMW();galaxyX.visible=tier==='galaxy'&&galFocus!=='mw';hood.visible=tier==='neighborhood';solar.visible=sys&&active==='sol';exo.visible=sys&&active!=='sol';
  if(typeof timeLabel==='function')timeLabel();if(typeof updateHint==='function')updateHint();
  $('#epochK').textContent=(tier==='galaxy'||tier==='universe')?'COSMIC CLOCK':'EPOCH UTC';
  starfield.material.opacity=tier==='universe'?0:tier==='galaxy'?.35:.9;
}
/* ---------- exoplanet systems (built on demand) ---------- */
const exo=new THREE.Group();scene.add(exo);exo.visible=false;
let exoCor=[];let active='sol',built=null,exoStar=null,exoBodies=[],exoComps=[],exoLabels=[],exoAlt=40;
const sysOf=()=>active==='sol'?{star:SUN,planets:planetList}:{star:exoStar,planets:exoBodies.concat(exoComps)};
const seedOf=s=>{let h=7;for(const ch of s)h=(h*31+ch.charCodeAt(0))%9973;return h/97;};
function clearSystem(){
  exo.traverse(o=>{if(o.material&&o.material!==HIT_MAT&&o.material.dispose)o.material.dispose();});
  while(exo.children.length)exo.remove(exo.children[0]);
  for(let i=shaderMeshes.length-1;i>=0;i--)if(shaderMeshes[i].body.sys!=='sol')shaderMeshes.splice(i,1);
  exoLabels.forEach(L=>{L.el.remove();const i=labels.indexOf(L);if(i>=0)labels.splice(i,1);});exoLabels=[];
  [exoStar,...exoBodies,...exoComps].forEach(b=>{if(b)delete bodies[b.key];});exoStar=null;exoBodies=[];exoComps=[];built=null;
}
function exoShader(p,type,S,seed){
  if(type==='g')return S>40?{type:2,A:[.38,.26,.22],B:[.22,.14,.12],C:[.6,.38,.28],D:[.9,.5,.3],P1:[18,1.2,.01,.9],seed}:{type:2,A:[.86,.78,.64],B:[.66,.50,.36],C:[.95,.92,.85],D:[.55,.36,.26],P1:[22,1,.01,.9],seed};
  if(type==='n')return {type:2,A:[.45,.62,.85],B:[.33,.50,.78],C:[.72,.84,.96],D:[.86,.92,1],P1:[10,.5,.008,.5],seed};
  if(S>2.2)return {type:1,A:[.32,.22,.18],B:[.16,.10,.08],C:[.56,.36,.26],D:[.2,.1,.08],P1:[.6,.6,0,0],bump:.025,seed};
  if(S<0.2)return {type:1,A:[.80,.84,.88],B:[.62,.68,.75],C:[.95,.97,1],D:[.45,.55,.65],P1:[.5,.2,.6,1],bump:.02,seed};
  return {type:0,P1:[1,0,0,0],rim:[.35,.6,1],bump:.03,seed,atm:.2,csh:1,cc:.6};
}
function buildSystem(name){
  if(built===name)return;clearSystem();built=name;
  const cat=(CAT[name]&&!STARS.some(x=>x[0]===name))?CAT[name]:null;
  const s=cat?catRow(cat):STARS.find(x=>x[0]===name),Rsun=cat?cat.Rs:(STAR_R[name]||1),L=s[5],tint=SPEC_TINT[cat?cat.letter:s[4][0]]||[1,1,1];
  const R=clamp(2.2*Math.pow(Rsun,0.3),0.9,6.5);
  exoStar=makeBody({key:'x:'+name,name,kind:'star',sys:name,parentObj:exo,cls:'Star · '+s[4],Rkm:Rsun*695700,Rsun,R,tilt:0,rotH:600,color:SPEC_COL[s[4][0]],sh:{type:3,A:tint},desc:s[8],starData:s});
  const cc=SPEC_COL[s[4][0]]||'#fff';
  const c1=new THREE.Sprite(spriteMat(TEX_CORONA,cc,1));c1.scale.set(R*6,R*6,1);exo.add(c1);exoCor=[c1];
  const c2=new THREE.Sprite(spriteMat(TEX_CORONA,cc,.2));c2.scale.set(R*11,R*11,1);exo.add(c2);exoCor.push(c2);
  {const L=addLabel(name,exoStar.pivot,'body',()=>tier==='exo'&&C.alt>exoStar.R*3,'','stars');L.pick={type:'body',key:exoStar.key};exoLabels.push(L);}
  const list=cat?cat.pl:(plOf(name)||[]);
  const sq=list.map(p=>Math.sqrt(p[1])),mn=Math.min(...sq),mx=Math.max(...sq);
  list.forEach(p=>{
    const type=p[3]<1.8?'r':p[3]<6?'n':'g',S=L/(p[1]*p[1]),seed=seedOf(name+p[0]);
    const dist=R*2.6+(list.length>1?3+34*(Math.sqrt(p[1])-mn)/((mx-mn)||1):16);
    const sh=exoShader(p,type,S,seed);const temperate=sh.type===0;
    const kind=type==='g'?'Gas giant':type==='n'?'Neptune-like planet':S>2.2?'Hot rocky planet':S<0.2?'Icy rocky planet':'Temperate rocky planet';
    const hzTxt=p[5]===1?' It orbits in the habitable zone.':p[5]===2?' It may lie in the habitable zone (candidate).':'';
    const b=makeBody({key:'x:'+name+':'+p[0],name:name+' '+p[0],starName:name,letter:p[0],kind:'planet',exo:true,sys:name,parentObj:exo,cls:kind+(p[4]?' · candidate':''),
      Rkm:p[3]*6371,Re:p[3],est:p[8]!==0,R:dispR(p[3]*6371),aAU:p[1],P:p[2],hz:p[5],insol:S,disc:[p[6],p[7]],ecc:p[9],dist,angle:seed*3.7%TAU,tilt:(seed*13)%25,
      rotH:p[1]<0.1?p[2]*24:(type==='r'?24:10),color:temperate?'#6fb6ff':type==='g'?'#e0b98a':type==='n'?'#8fb8ff':'#c9a58a',sh,
      atmo:temperate?[[.35,.6,1],.012,1.3]:type!=='r'?[[.7,.8,1],.01,.5]:null,clouds:temperate?[[.6,.75]]:null,
      desc:`Orbits ${name} every ${periodStr(p[2])} at ${fmt(p[1],p[1]<0.1?4:2)} AU, receiving ${S<0.1?S.toFixed(3):fmt(S,2)}× the sunlight Earth gets.${hzTxt}${p[7]?' Discovered in '+p[7]+' by '+(METH[p[6]]||'other means')+'.':''} ${p[8]===0?'Radius is measured':'Radius is estimated'}; the surface is an artist's impression.`});
    const pts=[];for(let i=0;i<128;i++){const a=i/128*TAU;pts.push(new V3(Math.cos(a)*dist,0,Math.sin(a)*dist));}
    b.orbit=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x00d2ff,transparent:true,opacity:.32}));exo.add(b.orbit);
    const hz=p[5]===1?'<span class="hz">HZ</span>':p[5]===2?'<span class="hz">HZ?</span>':'';
    b.label=addLabel(p[0],b.pivot,'body',()=>tier==='exo'||(tier==='surface'&&active!=='sol'&&(C.focus!==b||C.alt>b.R*1.2)),hz);b.label.pick={type:'body',key:b.key};exoLabels.push(b.label);
    exoBodies.push(b);
  });
  const byName={};byName[name]=exoStar;
  (COMP[name]||[]).forEach(c=>{
    const par=c.parent?byName[c.parent]:exoStar,holder=par===exoStar?exo:par.pivot;
    const Rd=clamp(2.2*Math.pow(c.Rsun,0.3),0.4,6.5),L0=c.spec[0];
    const b=makeBody({key:'x:'+name+':*'+c.n,name:c.n,kind:'star',comp:true,sys:name,parentObj:holder,cls:'Companion star · '+c.spec,Rkm:c.Rsun*695700,Rsun:c.Rsun,R:Rd,tilt:0,rotH:300,
      color:SPEC_COL[L0]||'#dfe8ff',sh:{type:3,A:SPEC_TINT[L0]||[.85,.92,1.25]},desc:c.note,spec:c.spec,P:c.P,e:c.e,dist:c.dist,far:c.far,M:seedOf(c.n)%TAU,parentStar:par});
    const cs=new THREE.Sprite(spriteMat(TEX_CORONA,SPEC_COL[L0]||'#dfe8ff',.9));cs.scale.set(Rd*6,Rd*6,1);b.pivot.add(cs);
    const pts=[],bb=c.dist*Math.sqrt(1-c.e*c.e);for(let i=0;i<160;i++){const E=i/160*TAU;pts.push(new V3(c.dist*(Math.cos(E)-c.e),0,-bb*Math.sin(E)));}
    b.orbit=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0xffaa00,transparent:true,opacity:.28}));holder.add(b.orbit);
    {const L=addLabel(c.n,b.pivot,'star',()=>tier==='exo'||(tier==='surface'&&active!=='sol'&&C.focus!==b));L.pick={type:'body',key:b.key};exoLabels.push(L);}
    byName[c.n]=b;exoComps.push(b);
  });
  const ds=exoBodies.map(b=>b.dist).concat(exoComps.filter(c=>!c.far&&!c.parentStar.comp).map(c=>c.dist*(1+c.e)));
  const outer=ds.length?Math.max(...ds):R*3;
  exoAlt=Math.max(outer*2.3,R*5);
  refreshFocusList();
}
function enterExo(name){
  buildSystem(name);buildSky(name);active=name;tier='exo';C.flight=null;C.focus=null;C.ground=false;
  scene.updateMatrixWorld();exoStar.pivot.getWorldPosition(C.fixed);C.gFixed.copy(C.fixed);C.minAlt=0.25;C.maxAlt=Math.max(exoAlt*2.5,80);C.alt=exoAlt*6;C.gAlt=exoAlt;C.th=C.gTh=0.6;C.ph=C.gPh=1.1;
  select({type:'body',key:exoStar.key});
}
function enterSystemOf(name){if(name==='Sun')enterSolar();else enterExo(name);}
function systemOverview(){
  if(active==='sol'){solarOverview();return;}
  if(CK.on){tier='exo';CK.goto='*';applyTierUI();return;}
  tier='exo';scene.updateMatrixWorld();freeAt(exoStar.pivot.getWorldPosition(new V3()),exoAlt,2.4);C.gPh=1.1;freeLimits();applyTierUI();select({type:'body',key:exoStar.key});
}
let fading=false;
function fadeTo(fn){if(fading)return;fading=true;if(CK.on){warpFX();CK.vel.set(0,0,0);CK.auto=false;$('#ckAuto').classList.remove('on');CK.handoff=2.2;}$('#fade').classList.add('on');setTimeout(()=>{CK.goto=null;fn();applyTierUI();requestAnimationFrame(()=>{$('#fade').classList.remove('on');fading=false;});},430);}
function enterGalaxy(fromHood){
  galFocus='mw';tier='galaxy';C.focus=null;C.ground=false;C.flight=null;C.minAlt=25;C.maxAlt=2400;
  if(fromHood){C.fixed.copy(GAL.sunMarker.position);C.alt=50;}else{C.fixed.set(0,0,0);C.alt=1600;}
  C.gFixed.set(0,0,0);C.gAlt=1150;C.th=C.gTh=0.35+Math.PI*0.5;C.ph=1.2;C.gPh=0.95;
  select({type:'gal',key:'milkyway'});
}
function enterUniverse(fromGalaxy){
  tier='universe';C.focus=null;C.ground=false;C.flight=null;C.minAlt=6;C.maxAlt=2800;C.th=C.gTh=0.7;C.ph=C.gPh=1.15;
  if(fromGalaxy){const u=UGAL[galFocus];C.fixed.copy(u.grp.position);C.gFixed.copy(u.grp.position);C.alt=u.S*0.6;C.gAlt=u.S*3.5;select({type:'ugal',key:galFocus});}
  else{C.fixed.set(0,0,0);C.gFixed.set(0,0,0);C.alt=2600;C.gAlt=1300;select({type:'ucl',key:'cmb'});}
}
function enterGalaxyX(key){
  if(key==='mw'){enterGalaxy(false);return;}
  buildGalaxyX(key);galFocus=key;tier='galaxy';C.focus=null;C.ground=false;C.flight=null;C.minAlt=gxS*0.2;C.maxAlt=gxS*5;
  C.fixed.set(0,0,0);C.gFixed.set(0,0,0);C.alt=gxS*6;C.gAlt=gxS*2.3;C.th=C.gTh=0.6;C.ph=C.gPh=(key==='m104'||key==='ngc5866')?1.49:1.0;select({type:'ugal',key});
}
function pickCl(k){const u=UCL[k];select({type:'ucl',key:k});if(k==='cmb'){C.gFixed.set(0,0,0);C.gAlt=1300;return;}C.gFixed.copy(u.o.position);C.gAlt=Math.max(u.S*3.2,28);}
function pickMwo(k){const o=GAL.objs[k];select({type:'mwo',key:k});C.gFixed.copy(o.sp.position);C.gAlt=55;}
function pickGal(k){const u=UGAL[k];select({type:'ugal',key:k});C.gFixed.copy(u.grp.position);C.gAlt=u.S*2.8;}
function enterHood(from){
  const star=(from==='galaxy'||active==='sol')?'Sun':active;
  tier='neighborhood';C.focus=null;C.ground=false;C.flight=null;C.minAlt=3;C.maxAlt=320;
  const p=starPos(star);C.fixed.copy(p);C.gFixed.copy(p);
  if(from==='galaxy'){C.alt=420;C.gAlt=110;}else{C.alt=2.5;C.gAlt=star==='Sun'?70:22;}
  C.th=C.gTh=0.8;C.ph=C.gPh=1.15;
  select(CAT[star]&&!STAR_OBJ[star]?{type:'cat',key:star}:{type:'star',key:star});
}
function enterSolar(){
  buildSky('Sun');active='sol';tier='solar';C.flight=null;C.focus=null;C.ground=false;scene.updateMatrixWorld();SUN.pivot.getWorldPosition(C.fixed);C.gFixed.copy(C.fixed);C.minAlt=0.25;C.maxAlt=300;C.alt=900;C.gAlt=120;C.th=C.gTh=0.6;C.ph=C.gPh=1.05;
  select({type:'body',key:'sun'});
}
function goTier(t){
  if(t===tier&&t!=='surface'){resetView();return;}
  if(t==='universe')fadeTo(()=>enterUniverse(tier==='galaxy'));
  else if(t==='galaxy')fadeTo(()=>{if(tier==='universe'&&selected&&selected.type==='ugal')enterGalaxyX(selected.key);else enterGalaxy(tier==='neighborhood');});
  else if(t==='neighborhood')fadeTo(()=>enterHood(tier==='galaxy'?'galaxy':'system'));
  else if(t==='solar'){if(tier==='surface'||tier==='exo')systemOverview();else fadeTo(()=>{const s=selected&&selected.type==='star'&&selected.key;if(s&&s!=='Sun')enterExo(s);else enterSolar();});}
  else if(t==='surface'){
    const sb=selected&&selected.type==='body'&&bodies[selected.key];
    const inSys=tier==='solar'||tier==='exo'||tier==='surface';
    let b=sb&&sb.kind!=='star'?sb:null;if(!b&&C.focus&&C.focus.kind&&C.focus.kind!=='star')b=C.focus;
    if(!b&&inSys&&active!=='sol'&&!exoBodies.length){toast('No planets are known here: showing the star');flyToBody(exoStar);return;}
    if(!b)b=(inSys&&active!=='sol'&&exoBodies[0])||bodies.earth;
    if(inSys&&b.sys===active)flyToBody(b);
    else fadeTo(()=>{if(b.sys==='sol')enterSolar();else enterExo(b.sys);C.alt=C.gAlt;C.flight=null;scene.updateMatrixWorld(true);updateCamera(0.016);flyToBody(b);});
  }
}
function solarOverview(){if(CK.on&&active==='sol'){tier='solar';CK.goto='*';applyTierUI();return;}active='sol';tier='solar';scene.updateMatrixWorld();freeAt(SUN.pivot.getWorldPosition(new V3()),120,2.4);C.gPh=1.05;freeLimits();applyTierUI();
  if(!selected||selected.type==='body')select({type:'body',key:'sun'});}
function flyToBody(b){
  select({type:'body',key:b.key});
  if(CK.on){tier=active==='sol'?'solar':'exo';CK.goto=b.key;applyTierUI();return;}
  if(b.kind==='star'){tier=b===SUN?'solar':'exo';focusBody(b,{ground:false,alt:b.R*4.5,dur:2});applyTierUI();return;}
  tier='surface';focusBody(b,{ground:false,alt:b.R*2.6,dur:2.6});applyTierUI();
}
function resetView(){
  if(tier==='universe'){C.gFixed.set(0,0,0);C.gAlt=1300;C.gPh=1.15;select({type:'ucl',key:'cmb'});}
  else if(tier==='galaxy'){C.gFixed.set(0,0,0);C.gAlt=galFocus==='mw'?1150:gxS*2.3;C.gPh=0.95;}
  else if(tier==='neighborhood'){C.gFixed.set(0,0,0);C.gAlt=110;C.gPh=1.15;select({type:'star',key:'Sun'});}
  else if(tier==='solar'){if(C.focus!==SUN)solarOverview();else{C.gAlt=120;C.gPh=1.05;}}
  else if(tier==='exo'){if(C.focus!==exoStar)systemOverview();else{C.gAlt=exoAlt;C.gPh=1.1;}}
  else if(tier==='surface'){C.gAlt=C.focus.R*2.6;C.gPh=1.1;}
}

await yieldUI();
