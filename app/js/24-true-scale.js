/* ================= TRUE SCALE (cockpit inside a system) =================
   Real radii and real distances relative to the ship. 1 scene unit = 1,000 km; the ship sits at the origin
   (floating origin) and every body is placed at (its true position − ship position), so precision never degrades. */
const KMU=1000;let TS=false,wasTS=false;const _tq=new V3();
function exoTrueA(b){return (b.aAU||0)*AU_KM;}
function bodyKm(b){ // true position (km) in the system frame (Sun / host star at the origin)
  if(b===SUN||b===exoStar)return new V3();
  if(b.kind==='planet'&&!b.exo){const h=b.h||helio(b,simJD);return new V3(h.x*AU_KM,h.z*AU_KM,-h.y*AU_KM);}
  if(b.exo){const a=exoTrueA(b);return new V3(Math.cos(b.angle)*a,0,-Math.sin(b.angle)*a);}
  if(b.kind==='moon'){const par=bodyKm(b.parent);b.pivot.getWorldPosition(_w);b.parent.pivot.getWorldPosition(_tq);return par.add(_w.sub(_tq).normalize().multiplyScalar(b.aKm));}
  if(b.comp){const aAU=Math.pow(Math.abs(b.P)/365.25,2/3);b.pivot.getWorldPosition(_w);const base=b.parentStar&&b.parentStar.comp?bodyKm(b.parentStar):new V3();return base.add(_w.clone().sub(b.parentStar&&b.parentStar.comp?b.parentStar.pivot.getWorldPosition(new V3()):new V3()).normalize().multiplyScalar(aAU*AU_KM));}
  return new V3();}
const kTrue=b=>(b.Rkm/KMU)/b.R;
function setK(b,k){b.tilt.scale.setScalar(k);if(b.hitBase==null)b.hitBase=b.hit.scale.x;b.hit.scale.setScalar(b.hitBase*k);}
function applyTrueScale(){
  const ship=CK.posKm;const rel=v=>v.sub(ship).divideScalar(KMU);
  if(active==='sol'){
    SUN.pivot.position.copy(rel(new V3()));setK(SUN,kTrue(SUN));
    [corona1,corona2].forEach((c,i)=>{c.position.copy(SUN.pivot.position);const r=SUN.Rkm/KMU*(i?4.5:2.6);c.scale.set(r,r,1);});
    planetList.forEach(b=>{b.pivot.position.copy(rel(bodyKm(b)));setK(b,kTrue(b));});
    moonList.forEach(m=>{const par=m.parent,kp=kTrue(par),inTilt=m.pivot.parent===par.tilt,sc=inTilt?kp:1;
      const a=m.aKm/KMU/sc;m.pivot.position.set(Math.cos(m.angle)*a,0,-Math.sin(m.angle)*a);m.tilt.scale.setScalar(kTrue(m)/sc);if(m.hitBase==null)m.hitBase=m.hit.scale.x;m.hit.scale.setScalar(m.hitBase*kTrue(m)/sc);});
    ISS.s.scale.setScalar(0.109/KMU/kTrue(bodies.earth));
    if(astPts)astPts.visible=false;sunLight.position.copy(SUN.pivot.position);
  }else if(exoStar){
    exoStar.pivot.position.copy(rel(new V3()));setK(exoStar,kTrue(exoStar));
    exoCor.forEach((c,i)=>{c.position.copy(exoStar.pivot.position);const r=exoStar.Rkm/KMU*(i?4.5:2.6);c.scale.set(r,r,1);});
    exoBodies.forEach(b=>{b.pivot.position.copy(rel(bodyKm(b)));setK(b,kTrue(b));});
    exoComps.forEach(c=>{setK(c,kTrue(c));const aAU=Math.pow(Math.abs(c.P)/365.25,2/3),a=aAU*AU_KM/KMU;const d=c.pivot.position.length()||1;c.pivot.position.multiplyScalar(a/d);
      if(c.pivot.parent===exo)c.pivot.position.add(exoStar.pivot.position);});
  }
}
function restoreDisplayScale(){
  [SUN,...planetList,...moonList,...(exoStar?[exoStar,...exoBodies,...exoComps]:[])].forEach(b=>{b.tilt.scale.setScalar(1);if(b.hitBase!=null)b.hit.scale.setScalar(b.hitBase);});
  SUN.pivot.position.set(0,0,0);if(exoStar)exoStar.pivot.position.set(0,0,0);
  corona1.position.set(0,0,0);corona1.scale.set(2.2*6,2.2*6,1);corona2.position.set(0,0,0);corona2.scale.set(2.2*11,2.2*11,1);
  if(exoStar)exoCor.forEach((c,i)=>{c.position.set(0,0,0);const r=exoStar.R*(i?11:6);c.scale.set(r,r,1);});
  ISS.s.scale.setScalar(bodies.earth.R*0.012);if(astPts)astPts.visible=true;sunLight.position.set(0,0,0);
}
// display camera position -> true ship position (km), and back.
// Close to a planet or moon the mapping is local to that body; elsewhere it follows the system's distance scale,
// easing into the star's own scale near its surface so the two never disagree about where the ship is.
function nearLocal(){let best=null;sysBodies().forEach(b=>{if(b===SUN||b===exoStar)return;b.pivot.getWorldPosition(_w);const R=bR(b),alt=camera.position.distanceTo(_w)-R;
  if(alt<R*30&&(!best||alt/R<best.alt/best.R))best={b,alt,c:_w.clone(),R};});return best;}
function starKm(r){const st=body0(),near=r/st.R*st.Rkm;let far;
  if(active==='sol')far=Math.pow(Math.max(r,1e-6)/9,5/3)*AU_KM;
  else{if(!exoBodies.length)return near;const outer=exoBodies.reduce((m,b)=>Math.max(m,b.dist),1),outerKm=exoBodies.reduce((m,b)=>Math.max(m,exoTrueA(b)),1);far=r*outerKm/outer;}
  return Math.exp(lerp(Math.log(near),Math.log(Math.max(far,near)),sstep(st.R*1.5,st.R*6,r)));}
function displayToKm(){
  const nl=nearLocal();if(nl)return bodyKm(nl.b).add(camera.position.clone().sub(nl.c).multiplyScalar(nl.b.Rkm/nl.R));
  const r=camera.position.length(),dir=r>0?camera.position.clone().divideScalar(r):new V3(0,0,1);return dir.multiplyScalar(starKm(r));}
function kmToDisplay(){ // called after restoring display scale
  let best=null;sysBodies().forEach(b=>{if(b===SUN||b===exoStar)return;const d=(CK.posKm.distanceTo(bodyKm(b))-b.Rkm)/b.Rkm;if(d<30&&(!best||d<best.d))best={b,d};});
  if(best){const b=best.b;b.pivot.getWorldPosition(_w);camera.position.copy(_w).add(CK.posKm.clone().sub(bodyKm(b)).multiplyScalar(b.R/b.Rkm));return;}
  const km=CK.posKm.length(),dir=km>0?CK.posKm.clone().divideScalar(km):new V3(0,0,1);
  let lo=0,hi=active==='sol'?270:Math.max(exoAlt*2.6,90);
  if(starKm(hi)>km){for(let i=0;i<60;i++){const mid=(lo+hi)/2;if(starKm(mid)<km)lo=mid;else hi=mid;}}
  camera.position.copy(dir).multiplyScalar(Math.max(hi,body0().R*1.02));}
const ALBEDO={mercury:.14,venus:.69,earth:.43,mars:.17,jupiter:.54,saturn:.5,uranus:.49,neptune:.44,moon:.12,io:.63,europa:.67,ganymede:.43,callisto:.17,titan:.22,enceladus:.99,triton:.76,phobos:.07,deimos:.07,titania:.27,oberon:.23};
function updateBeacons(){
  sysBodies().forEach(b=>{const bc=b.beacon;if(!bc)return;if(!TS){bc.visible=false;return;}
    b.pivot.getWorldPosition(_w);const ang=bR(b)/Math.max(camera.position.distanceTo(_w),1e-9);const isStar=b.kind==='star',k=isStar?1:1-sstep(0.002,0.012,ang);
    if(k<0.01||(b.kind==='moon'&&bR(b.parent)/Math.max(camera.position.distanceTo(b.parent.pivot.getWorldPosition(_tq)),1e-9)<0.0003)){bc.visible=false;return;}
    // below one pixel a body is a point of light: its glow follows its real apparent brightness (magnitude) from where the ship is
    const star=b.kind==='star',dAU=Math.max(camera.position.distanceTo(_w)*KMU/AU_KM,1e-9);let mag;
    if(star){const L=b===SUN?1:b.starData?Math.max(+b.starData[5]||1e-4,1e-6):Math.pow(Math.max(b.Rsun||1,0.01),3.5);mag=-26.74-2.5*Math.log10(L)+5*Math.log10(dAU);}
    else{const host=b.kind==='moon'?b.parent:b,rAU=Math.max(bodyKm(host).length()/AU_KM,1e-6),p=ALBEDO[b.key]||0.3,Ls=active==='sol'?1:(exoStar&&exoStar.starData?Math.max(+exoStar.starData[5]||1e-4,1e-6):1);
      mag=5*Math.log10(1329/(2*b.Rkm*Math.sqrt(p)))+5*Math.log10(rAU*dAU)-2.5*Math.log10(Ls);}
    // a star's glare never switches off: it keeps growing with the light you receive (inverse square) until it fills the window
    const sz=isStar?clamp(Math.max(0.36*Math.pow(10,-0.1*(mag+26.74)),ang*24),0.02,6):clamp(Math.max(0.006*Math.pow(10,-0.08*mag),ang*3.4),0.0035,0.3);
    const ps=bc.parent.getWorldScale(_tq).x||1,sw=sz/ps; // undo any scale on the body's own frame so the glow keeps its true apparent size
    bc.visible=true;bc.scale.set(sw,sw,1);bc.material.opacity=isStar?1:k*clamp(1-(mag-2)/9,0.05,1);});
}
// cockpit shortcuts: jump the ship next to a body, or out to a view of the whole system (true scale)
function ckPlaceAt(b){
  const star=b.kind==='star',c=bodyKm(b),toSun=c.lengthSq()>0?c.clone().negate().normalize():new V3(0,0,1);
  const side=new V3().crossVectors(toSun,new V3(0,1,0));if(side.lengthSq()<1e-6)side.set(1,0,0);side.normalize();
  const cur=CK.posKm.clone().sub(c);
  const dir=star?(cur.lengthSq()>0?cur.normalize():new V3(0,0.3,1).normalize()):toSun.clone().multiplyScalar(0.8).addScaledVector(side,0.55).add(new V3(0,0.22,0)).normalize();
  CK.posKm.copy(c).addScaledVector(dir,b.Rkm*(star?7:4.2));
  _m.lookAt(new V3(),dir.clone().negate(),new V3(0,1,0));CK.ship.quaternion.setFromRotationMatrix(_m);
  CK.vel.set(0,0,0);CK.pvInit=true;PH.p0.clear();CK.auto=false;$('#ckAuto').classList.remove('on');warpFX();ckJumpCD=1.2;
}
function ckPlaceOverview(){
  const outer=active==='sol'?4*AU_KM:Math.max(exoBodies.reduce((m,b)=>Math.max(m,exoTrueA(b)),0)*2.2,0.2*AU_KM);
  const dir=new V3(0.45,0.5,0.75).normalize();CK.posKm.copy(dir).multiplyScalar(outer);
  _m.lookAt(new V3(),dir.clone().negate(),new V3(0,1,0));CK.ship.quaternion.setFromRotationMatrix(_m);
  CK.vel.set(0,0,0);CK.pvInit=true;PH.p0.clear();CK.auto=false;$('#ckAuto').classList.remove('on');warpFX();ckJumpCD=1.2;
}
function updateTrueScale(){
  TS=CK.on&&inSystem()&&CK.handoff<=0&&!fading;
  if(TS&&!wasTS){scene.updateMatrixWorld(true);if(CK.arriveDir){const outerKm=active==='sol'?60*AU_KM:Math.max(exoBodies.reduce((m,b)=>Math.max(m,exoTrueA(b)),0)*8,10*AU_KM);CK.posKm.copy(CK.arriveDir).multiplyScalar(outerKm);CK.arriveDir=null;}else{if(!C.flight)updateCamera(0);CK.posKm.copy(displayToKm());}CK.vel.set(0,0,0);camera.far=5e8;camera.updateProjectionMatrix();}
  if(!TS&&wasTS){restoreDisplayScale();if(inSystem()){updateBodies(0);scene.updateMatrixWorld(true);kmToDisplay();}camera.far=2e5;camera.updateProjectionMatrix();}
  if(TS&&CK.goto){const k=CK.goto;CK.goto=null;if(k==='*'){ckPlaceOverview();NAV.h=0;}else if(bodies[k]&&bodies[k].sys===active)ckPlaceAt(bodies[k]);}
  if(TS){applyTrueScale();camera.position.set(0,0,0);}
  wasTS=TS;updateBeacons();}

/* ---------- endless flight: cross from system to stars to galaxy to universe and back, keeping heading and speed ---------- */
let ckJumpCD=0,ckNearT=0;
function ckJump(setup,place){
  const q=CK.ship.quaternion.clone(),thr=CK.throttle;
  CK.goto=null;setup();applyTierUI();CK.handoff=0;C.flight=null;place();
  CK.ship.quaternion.copy(q);camera.quaternion.copy(q);CK.vel.set(0,0,0);CK.throttle=thr;
  warpFX();ckJumpCD=1.2;labels.forEach(L=>{if(L.on){L.el.style.opacity=0;L.el.style.visibility='hidden';L.on=false;}});
}
function ckBoundaries(dt){
  if(!CK.on||fading||CK.handoff>0)return;ckJumpCD-=dt;if(ckJumpCD>0)return;
  const p=camera.position,r=p.length(),dir=r>0?p.clone().divideScalar(r):new V3(0,0,1);
  if(inSystem()){const lim=active==='sol'?280:Math.max(exoAlt*2.8,90);const rT=TS?CK.posKm.length():0,limT=active==='sol'?150*AU_KM:Math.max(exoBodies.reduce((m,b)=>Math.max(m,exoTrueA(b)),0)*30,50*AU_KM);
    if(TS?rT>limT:r>lim){ // the cockpit stays inside the planetary system
      if(TS){CK.posKm.setLength(limT*0.998);if(CK.pv)CK.pvInit=true;}else camera.position.setLength(lim*0.998);
      CK.vel.set(0,0,0);CK.throttle=0;$('#ckThrottle').value=0;$('#ckThrTxt').textContent='0%';CK.auto=false;$('#ckAuto').classList.remove('on');ckJumpCD=2;
      toast('Edge of the '+(active==='sol'?'Solar System':active+' system')+'. Exit the cockpit to travel to other stars.',3600);}return;}
  if(tier==='neighborhood'){
    if(r>96){toast('Leaving the nearby stars');ckJump(()=>enterGalaxy(false),()=>{camera.position.copy(GAL.sunMarker.position).addScaledVector(dir,22);});return;}
    ckNearT+=dt;if(ckNearT<0.15)return;ckNearT=0;
    let best=null,bd=1e9;Object.keys(STAR_OBJ).forEach(n=>{const d=STAR_OBJ[n].position.distanceTo(p);if(d<bd){bd=d;best=n;}});
    catList.forEach(c=>{if(!c.pos)return;const d=c.pos.distanceTo(p);if(d<bd){bd=d;best=c.name;}});
    if(best&&bd<0.9){const from=p.clone().sub(starPos(best)).normalize();toast('Entering the '+(best==='Sun'?'Solar System':best+' system'));
      ckJump(()=>enterSystemOf(best),()=>{const R=active==='sol'?210:exoAlt*2;camera.position.copy(from).multiplyScalar(R);CK.arriveDir=from.clone();});}
    return;}
  if(tier==='galaxy'){
    if(galFocus==='mw'){
      if(r>1500){toast('Leaving the Milky Way');const mw=UGAL.mw;ckJump(()=>enterUniverse(false),()=>{camera.position.copy(mw.grp.position).addScaledVector(dir,mw.S*1.7);});return;}
      if(GAL.sunMarker.position.distanceTo(p)<12){const from=p.clone().sub(GAL.sunMarker.position).normalize();toast('Arriving at the Sun\'s neighborhood');ckJump(()=>enterHood('galaxy'),()=>{camera.position.copy(from).multiplyScalar(70);});}
    }else if(r>gxS*4.6){const u=UGAL[galFocus];toast('Leaving '+u.G[1]);ckJump(()=>enterUniverse(false),()=>{camera.position.copy(u.grp.position).addScaledVector(dir,u.S*1.7);});}
    return;}
  if(tier==='universe'){
    let best=null,bd=1e9;Object.keys(UGAL).forEach(k=>{const u=UGAL[k],d=u.grp.position.distanceTo(p)/u.S;if(d<bd){bd=d;best=k;}});
    if(best&&bd<1.3){const u=UGAL[best],from=p.clone().sub(u.grp.position).normalize();toast('Entering '+u.G[1]);
      ckJump(()=>enterGalaxyX(best),()=>{camera.position.copy(from).multiplyScalar(best==='mw'?1150:gxS*3);});return;}
    const edge=ugalScale(46500)*0.97;if(r>edge){camera.position.setLength(edge);CK.vel.set(0,0,0);toast('The edge of the observable universe: light from beyond has not reached us yet');}
    return;}
  if(tier==='bh'&&r>320){exitBH();}
  if(tier==='neb'&&r>9){camera.position.setLength(9);CK.vel.set(0,0,0);}
}
/* ---------- Space Shuttle cabin ambience: 400 Hz avionics hum, cabin fans, quindar tones and radio static ---------- */
let cabin=null;
function startCabin(){if(!audioCtx())return;const ctx=audio.ctx;
  if(window.__stream==='ambient'){const out=ctx.createGain();out.gain.value=0;out.connect(ctx.destination);
    const buf=ctx.createBuffer(2,ctx.sampleRate*8,ctx.sampleRate);for(let ch=0;ch<2;ch++){const d=buf.getChannelData(ch);let b0=0,b1=0,b2=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b0=0.99765*b0+w*0.0990460;b1=0.96300*b1+w*0.2965164;b2=0.57000*b2+w*1.0526913;d[i]=(b0+b1+b2+w*0.1848)*0.22;}
      for(let i=0;i<4000;i++){const k=i/4000;d[i]=d[i]*k+d[d.length-4000+i]*(1-k);}} // pink noise, cross-faded so its own loop cannot be heard
    const mk=(type,f,q,g)=>{const n=ctx.createBufferSource();n.buffer=buf;n.loop=true;n.loopEnd=buf.duration-4000/ctx.sampleRate;const fl=ctx.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const gg=ctx.createGain();gg.gain.value=g;n.connect(fl);fl.connect(gg);gg.connect(out);n.start(0,Math.random()*4);return gg;};
    mk('lowpass',1400,0.3,0.42);mk('lowpass',110,0.7,0.9);mk('bandpass',320,0.6,0.12);
    const eg=ctx.createGain();eg.gain.value=0;const ef=ctx.createBiquadFilter();
    cabin={out,eng:eg,engF:ef,timer:0};out.gain.linearRampToValueAtTime(0.9,ctx.currentTime+4);if(ctx.state==='suspended')ctx.resume();return;}
  const out=ctx.createGain();out.gain.value=0;out.connect(ctx.destination);
  const hum=ctx.createOscillator();hum.frequency.value=400;const hg=ctx.createGain();hg.gain.value=0.012;hum.connect(hg);hg.connect(out);hum.start();
  const hum2=ctx.createOscillator();hum2.frequency.value=800;const hg2=ctx.createGain();hg2.gain.value=0.004;hum2.connect(hg2);hg2.connect(out);hum2.start();
  const buf=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const fan=ctx.createBufferSource();fan.buffer=buf;fan.loop=true;const bp=ctx.createBiquadFilter();bp.type='lowpass';bp.frequency.value=520;const fg=ctx.createGain();fg.gain.value=0.11;fan.connect(bp);bp.connect(fg);fg.connect(out);fan.start();
  const tone=(f,t0,len)=>{const o=ctx.createOscillator();o.frequency.value=f;const g=ctx.createGain();g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(0.05,t0+0.01);g.gain.setValueAtTime(0.05,t0+len-0.02);g.gain.linearRampToValueAtTime(0,t0+len);o.connect(g);g.connect(out);o.start(t0);o.stop(t0+len+0.02);};
  const radio=()=>{if(!cabin)return;const t=ctx.currentTime+0.05;tone(2525,t,0.25);
    const st=ctx.createBufferSource();st.buffer=buf;const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=1700;f.Q.value=0.8;const g=ctx.createGain();const L=1.2+Math.random()*1.8;
    g.gain.setValueAtTime(0,t+0.3);g.gain.linearRampToValueAtTime(0.035,t+0.36);for(let k=0;k<L*6;k++)g.gain.setValueAtTime(0.015+Math.random()*0.03,t+0.4+k/6);g.gain.linearRampToValueAtTime(0,t+0.4+L);
    st.connect(f);f.connect(g);g.connect(out);st.start(t+0.3);st.stop(t+0.5+L);tone(2475,t+0.5+L,0.25);
    cabin.timer=setTimeout(radio,9000+Math.random()*16000);};
  const en=ctx.createBufferSource();en.buffer=buf;en.loop=true;const ef=ctx.createBiquadFilter();ef.type='lowpass';ef.frequency.value=150;const eg=ctx.createGain();eg.gain.value=0;en.connect(ef);ef.connect(eg);eg.connect(out);en.start();
  cabin={out,eng:eg,engF:ef,timer:setTimeout(radio,3000)};out.gain.linearRampToValueAtTime(1,ctx.currentTime+1.5);if(ctx.state==='suspended')ctx.resume();}
function stopCabin(){if(!cabin)return;clearTimeout(cabin.timer);const o=cabin.out,ctx=audio.ctx;o.gain.cancelScheduledValues(ctx.currentTime);o.gain.setValueAtTime(o.gain.value,ctx.currentTime);o.gain.linearRampToValueAtTime(0,ctx.currentTime+0.6);setTimeout(()=>o.disconnect(),800);cabin=null;$('#ckAudio').classList.remove('on');}

function warpFX(){warpT=1.4;}
function drawWarp(dt){const W=innerWidth,H=innerHeight;wctx.clearRect(0,0,W,H);if(warpT<=0)return;warpT-=dt;const k=clamp(warpT/1.4,0,1),e=Math.sin(k*Math.PI);
  wctx.strokeStyle=`rgba(190,225,255,${0.55*e})`;wctx.lineWidth=1.4;const cx=W/2,cy=H*0.44;
  for(let i=0;i<160;i++){const a=(i*137.5)%360*DEG,r0=40+((i*53)%300),len=e*(80+((i*97)%260));wctx.beginPath();wctx.moveTo(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0);wctx.lineTo(cx+Math.cos(a)*(r0+len*2.2),cy+Math.sin(a)*(r0+len*2.2));wctx.stroke();}
  wctx.fillStyle=`rgba(160,210,255,${0.12*e})`;wctx.fillRect(0,0,W,H);}
function syncCFromCamera(){
  const fwd=new V3(0,0,-1).applyQuaternion(camera.quaternion);
  if(inSystem()){const star=active==='sol'?SUN:exoStar;let nb=nearLocal();
    if(!nb||nb.alt>nb.R*16){star.pivot.getWorldPosition(_w);nb={b:star,c:_w.clone(),R:star.R,alt:camera.position.distanceTo(_w)-star.R};}
    C.focus=nb.b;C.ground=false;tier=nb.b.kind==='star'?(active==='sol'?'solar':'exo'):'surface';frameQ(_fq);
    const rel=camera.position.clone().sub(nb.c).applyQuaternion(_fq.invert());const r=rel.length()||1;
    C.th=C.gTh=Math.atan2(rel.x,rel.z);C.ph=C.gPh=clamp(Math.acos(clamp(rel.y/r,-1,1)),.05,Math.PI-.05);
    if(nb.b.kind==='star'){C.minAlt=nb.b.R*0.3;C.maxAlt=nb.b===SUN?300:Math.max(exoAlt*2.5,80);}else{C.minAlt=nb.b.R*0.0006;C.maxAlt=nb.b.R*16;}
    C.alt=C.gAlt=Math.max(r-nb.b.R,C.minAlt);
    if(C.alt>C.maxAlt){C.maxAlt=C.alt*1.2;}
  }else{const d={neighborhood:30,galaxy:300,universe:220,bh:8,neb:1.2}[tier]||30;C.focus=null;C.ground=false;C.fixed.copy(camera.position).addScaledVector(fwd,d);C.gFixed.copy(C.fixed);
    C.alt=C.gAlt=clamp(d,C.minAlt,C.maxAlt);const rel=fwd.clone().negate();C.th=C.gTh=Math.atan2(rel.x,rel.z);C.ph=C.gPh=clamp(Math.acos(clamp(rel.y,-1,1)),.05,Math.PI-.05);}
  C.flight=null;startFlight(0.8);applyTierUI();}
function ckClip(){const el=$('#labels');if(!CK.on){el.style.clipPath='';return;}
  const W=innerWidth,H=innerHeight,hx=Math.min(0.5,1.1/(Math.tan(camera.fov*DEG/2)*camera.aspect)/2)*W;
  el.style.clipPath=`inset(${(H*0.145).toFixed(0)}px ${(W/2-hx).toFixed(0)}px ${(H*0.432).toFixed(0)}px ${(W/2-hx).toFixed(0)}px round ${(H*0.04).toFixed(0)}px)`;}
function ckFov(){const a=innerWidth/Math.max(innerHeight,1);camera.fov=a>=1.25?74:clamp(2*Math.atan(0.94/a)/DEG,74,104);camera.updateProjectionMatrix();}
addEventListener('resize',()=>setTimeout(()=>{if(CK.on)ckFov();ckClip();},0));
let ckIdleT=0;function ckIdle(){const b=$('#ckBar');if(!b)return;b.classList.remove('idle');clearTimeout(ckIdleT);ckIdleT=setTimeout(()=>{if(CK.on)b.classList.add('idle');},4500);}
['pointermove','pointerdown','keydown','wheel'].forEach(ev=>addEventListener(ev,()=>{if(CK.on)ckIdle();},{passive:true}));
function setCockpit(on){
  if(on===CK.on)return;
  // the cockpit flies only inside a planetary system, at true scale: from anywhere else, go to the selected star's system (or home) first
  if(on&&!inSystem()&&tier!=='neb'){if(fading)return;const st=tier==='neighborhood'&&selected&&(selected.type==='star'||selected.type==='cat')?selected.key:'Sun';
    toast('Flying to the '+(st==='Sun'?'Solar System':st+' system')+' for the cockpit');fadeTo(()=>{enterSystemOf(st);setCockpit(true);});return;}CK.on=on;document.body.classList.toggle('cockpit',on);$('#cockpit').hidden=!on;$('#bCockpit').classList.toggle('on',on);
  if(on){ckFov();hudSize();ckClip();C.flight=null;CK.ship.quaternion.copy(camera.quaternion);CK.hy=CK.hp=CK.hyS=CK.hpS=0;CK.vel.set(0,0,0);CK.throttle=0;$('#ckThrottle').value=0;$('#ckThrTxt').textContent='0%';CK.handoff=0;$('#lblPanel').hidden=true;
    CK.boot=0;ckIdle();if(!cabin){try{startCabin();if(cabin)$('#ckAudio').classList.add('on');}catch(e){}}
    if(!CK.shown){CK.shown=true;toast('Cockpit powering up. Press W to fly, drag to steer.',3600);}}
  else{navBig(false);PH.active=false;CK.twEff=1;if(TS||wasTS){updateTrueScale();}stopCabin();camera.fov=50;camera.updateProjectionMatrix();ckClip();CK.auto=false;$('#ckAuto').classList.remove('on');syncCFromCamera();}
}
$('#bCockpit').addEventListener('click',()=>setCockpit(true));
/* Stream mode (?stream=cockpit): the autopilot flies on forever. It visits a few worlds in the system it is in, one after another,
   then jumps to another star system with known planets and does the same there. */
const STRM={on:false,q:[],n:0,t:0,hold:0,wait:0,last:''};
function strmMark(sub){let m=document.getElementById('strmMark');if(!m){m=document.createElement('div');m.id='strmMark';document.body.appendChild(m);}m.innerHTML='COSMOSSIAN.COM'+(sub?'<small>'+sub+'</small>':'');}
function strmNext(){if(fading)return;if(!CK.on){setCockpit(true);STRM.wait=4;return;}
  if(!inSystem()){STRM.wait=3;return;}
  if(!STRM.q.length){
    if(STRM.n>=4){STRM.n=0;const here=active==='sol'?'Sun':active,pool=['Sun',...STARS.filter(S=>/confirmed/.test(S[6])).map(S=>S[0])].filter(n=>n!==here&&n!==STRM.last);
      const to=pool[(Math.random()*pool.length)|0];STRM.last=here;strmMark('Jumping to the '+(to==='Sun'?'Solar System':to+' system'));ckJumpTo(to);STRM.wait=7;return;}
    const all=sysBodies().filter(b=>b&&b.key);const pl=all.filter(b=>b.kind!=='star');for(let i=pl.length-1;i>0;i--){const j=(Math.random()*(i+1))|0;[pl[i],pl[j]]=[pl[j],pl[i]];}
    STRM.q=pl.slice(0,3);const st=all.find(b=>b.kind==='star');if(st)STRM.q.push(st);if(!STRM.q.length){STRM.n=4;return;}}
  const b=STRM.q.shift();STRM.n++;select({type:'body',key:b.key});CK.auto=true;$('#ckAuto').classList.add('on');STRM.t=0;STRM.hold=0;
  strmMark('Autopilot → '+b.name+(active!=='sol'?' · '+active+' system':''));}
function strmTick(dt){ambTick();if(!STRM.on||fading)return;if(STRM.wait>0){STRM.wait-=dt;if(STRM.wait<=0)strmNext();return;}
  STRM.t+=dt;if(CK.auto){if(STRM.t>110){CK.auto=false;$('#ckAuto').classList.remove('on');}return;}
  STRM.hold+=dt;if(STRM.hold>8)strmNext();}
/* Ambient flight (?stream=ambient&at=saturn&loop=10): you sit in the cockpit while the ship circles a world once every `loop` minutes.
   Sunlight comes through the windows and the frames throw real shadows that creep across the panels; on the night side the cabin falls dark.
   The clock is stopped and every motion is a whole number of cycles per lap, so a recording of one lap repeats without a seam. */
const AMB={on:false,t0:0,T:600,b:null,k:3,inc:0.42,_e1:new V3(),_e2:new V3(),_n:new V3(),_u:new V3(),_f:new V3(),_l:new V3(),_c:new V3(),_m:new THREE.Matrix4(),_q:new THREE.Quaternion()};
// distance from the centre (in radii), tilt of the lap away from the Sun line, and how far below the horizon the windows aim (0 limb .. 1 centre)
const AMB_AT={stars:[1,0,0],saturn:[3.4,0.9,0.15],earth:[1.3,0.95,0.5],jupiter:[1.7,0.95,0.4],mars:[1.3,0.95,0.5],moon:[1.3,0.95,0.5],neptune:[1.7,0.95,0.4],venus:[1.3,0.95,0.5]};
// lock the best quality for recordings: no automatic drop to Smooth, and a fixed render width
function strmUHD(w){autoDropped=true;window.__uhdW=w?Math.min(w,renderer.capabilities.maxTextureSize):0;setQuality('ultra');}
function ambStart(){if(AMB.on)return;const q=new URLSearchParams(location.search),at=AMB_AT[q.get('at')]?q.get('at'):'saturn';
  AMB.stars=at==='stars';AMB.b=AMB.stars?null:bodies[at];[AMB.k,AMB.inc,AMB.pitch]=AMB_AT[at];AMB.T=clamp(+q.get('loop')||10,1,120)*60;AMB.on=true;document.documentElement.classList.add('amb');
  rate=0;strmMark('');strmUHD(q.get('hd')==='1'?0:(+q.get('width')||3840));setCockpit(true);AMB.t0=performance.now();
  // real shadows in the cabin
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;ckSun.castShadow=true;const sh=ckSun.shadow;sh.mapSize.set(4096,4096);sh.bias=-0.0006;sh.normalBias=0.004;sh.radius=3;
  const oc=sh.camera;oc.left=-2.2;oc.right=2.2;oc.top=2.2;oc.bottom=-2.2;oc.near=1;oc.far=10;oc.updateProjectionMatrix();
  ckScene.traverse(o=>{if(!o.isMesh)return;const m=o.material;if(!m||m.isShaderMaterial||m.isMeshBasicMaterial)return;o.receiveShadow=true;o.castShadow=!m.transparent;m.needsUpdate=true;});
  const wake=()=>{try{if(!cabin)startCabin();if(audio.ctx&&audio.ctx.state==='suspended')audio.ctx.resume();}catch(e){}};['pointerdown','keydown'].forEach(e=>addEventListener(e,wake));wake();}
/* The deep field for the stars-only flight: a painted Milky Way with glowing gas and dust lanes far away (fixed on the sky), and a
   volume of stars the ship flies through. The star volume repeats, and the ship covers a whole number of volumes per lap: no seam. */
function deepField(){
  const rq=new THREE.Quaternion();realSky.getWorldQuaternion(rq);
  const gc=catDir(266.4,-29.0).applyQuaternion(rq).normalize(),gn=catDir(192.86,27.13).applyQuaternion(rq).normalize();
  // fly a little off the galactic centre, so the bright band runs diagonally across the windows
  const aim=gc.clone().applyAxisAngle(gn,0.25).normalize(),up=gn.clone().applyAxisAngle(aim,0.6);
  const q0=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new V3(),aim,up));
  const sky=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthTest:false,depthWrite:false,transparent:true,blending:THREE.AdditiveBlending,
    uniforms:{uN:{value:gn},uC:{value:gc}},vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:NOISE+`varying vec3 vD;uniform vec3 uN,uC;
void main(){vec3 d=normalize(vD);float lat=dot(d,uN);float toC=dot(d,uC)*0.5+0.5;
 vec3 q=d*2.6;float w=cl_fbm(q*1.3+3.,4.);
 float band=exp(-pow(lat/(0.16+0.12*toC),2.))*(0.35+0.9*toC*toC);
 float bulge=exp(-pow(acos(clamp(dot(d,uC),-1.,1.))/0.42,2.));
 float cl=cl_fbm(q*2.2+w*1.6,5.);float fine=cl_fbm(q*7.+w*2.,4.);
 // dust lanes: dark rifts along the middle of the band
 float dust=smoothstep(0.42,0.7,cl_fbm(q*3.1+vec3(7.,1.,4.)+w,5.))*exp(-pow(lat/0.1,2.));
 vec3 star=mix(vec3(.62,.72,1.),vec3(1.,.86,.66),toC)*(band*(0.15+1.5*cl*cl)+bulge*0.7)*(0.6+0.8*fine*fine);
 // glowing gas: hydrogen pink and oxygen teal in patches near the band
 float g1=smoothstep(0.56,0.82,cl_fbm(q*1.9+vec3(11.,5.,2.),5.))*exp(-pow(lat/0.3,2.));
 float g2=smoothstep(0.58,0.85,cl_fbm(q*1.6+vec3(2.,13.,8.),5.))*exp(-pow(lat/0.42,2.));
 float g3=smoothstep(0.6,0.9,cl_fbm(q*1.2+vec3(21.,3.,17.),4.));
 vec3 gas=vec3(1.,.28,.5)*g1*0.55+vec3(.2,.75,.85)*g2*0.38+vec3(.32,.3,.9)*g3*0.12;
 vec3 col=(star*0.34+gas*1.35*(0.3+0.7*fine))*(1.-0.9*dust);
 gl_FragColor=vec4(col*0.55,1.);}`}));
  sky.frustumCulled=false;sky.renderOrder=-20;sky.scale.setScalar(5e4);scene.add(sky);
  const N=70000,L=700,P=new Float32Array(N*3),Cc=new Float32Array(N*3),Sz=new Float32Array(N),R=rng(777);
  for(let i=0;i<N;i++){P[i*3]=(R()-0.5)*L;P[i*3+1]=(R()-0.5)*L;P[i*3+2]=(R()-0.5)*L;const t=R(),b=0.35+0.65*Math.pow(R(),3);
    const c=t<0.5?[.78,.86,1]:t<0.78?[1,.96,.88]:t<0.93?[1,.82,.58]:[1,.6,.45];Cc[i*3]=c[0]*b;Cc[i*3+1]=c[1]*b;Cc[i*3+2]=c[2]*b;Sz[i]=0.5+2.6*Math.pow(R(),5);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('aCol',new THREE.BufferAttribute(Cc,3));g.setAttribute('aSize',new THREE.BufferAttribute(Sz,1));
  const m=new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uT:{value:0},uL:{value:L},uPR:{value:1}},
    vertexShader:`attribute vec3 aCol;attribute float aSize;uniform float uT,uL,uPR;varying vec3 vC;varying float vS;
void main(){vec3 p=position;p.z=mod(p.z+uT*uL+uL*0.5,uL)-uL*0.5;vec4 mv=modelViewMatrix*vec4(p,1.);float d=length(mv.xyz);gl_Position=projectionMatrix*mv;
 float s=aSize*uPR*150./max(d,1.);gl_PointSize=clamp(s,1.2*uPR,30.*uPR);
 vC=aCol*smoothstep(uL*0.5,uL*0.34,d)*smoothstep(3.,20.,d)*min(1.,s/(1.2*uPR)+0.25);vS=gl_PointSize/uPR;}`,
    fragmentShader:`varying vec3 vC;varying float vS;
void main(){vec2 c=gl_PointCoord-0.5;float r=length(c)*2.;if(r>1.)discard;float a=exp(-r*r*7.)+0.5*exp(-r*r*60.);
 // the nearest stars get four fine rays
 float ray=smoothstep(8.,22.,vS)*(exp(-abs(c.x)*90.)+exp(-abs(c.y)*90.))*(1.-r)*0.6;gl_FragColor=vec4(vC*(a+ray),1.);}`});
  const pts=new THREE.Points(g,m);pts.frustumCulled=false;pts.renderOrder=-5;scene.add(pts);
  const laps=clamp(Math.round(AMB.T/600*(+new URLSearchParams(location.search).get('speed')||1)),1,24); // about one volume every 10 minutes: a slow glide (&speed=2 doubles it)
  return{q0,tick(f){sky.position.copy(camera.position);pts.position.copy(camera.position);pts.quaternion.copy(CK.ship.quaternion);m.uniforms.uT.value=f*laps;m.uniforms.uPR.value=renderer.getPixelRatio()*(innerHeight/900);}};}
function ambTick(){if(!AMB.on||!CK.on)return;const A=AMB,b=A.b,ph=((performance.now()-A.t0)/1000%A.T)/A.T*TAU;
  if(A.stars){ // deep space: the ship flies straight ahead towards the heart of the Milky Way; stars stream past, nothing turns
    if(TS)CK.posKm.set(0,60*AU_KM,0);CK.vel.set(0,0,0);if(!A.deep)A.deep=deepField();
    CK.ship.quaternion.copy(A.deep.q0).multiply(A._q.setFromAxisAngle(A._c.set(1,0,0),0.03*Math.sin(ph*2+0.6))).multiply(A._q.setFromAxisAngle(A._c.set(0,1,0),0.035*Math.sin(ph*3))).multiply(A._q.setFromAxisAngle(A._c.set(0,0,1),0.02*Math.sin(ph*2)));
    A.deep.tick(ph/TAU);CK.hy=0.05*Math.sin(ph*4+0.5);CK.hp=0.02*Math.sin(ph*6);return;}
  if(!b)return;
  b.pivot.getWorldPosition(A._c);const R=bR(b),r=R*A.k;b.tilt.getWorldQuaternion(A._q);
  // the lap leans towards the Sun line, so most of it is in daylight, with a short pass through the world's shadow
  const S=A._f.copy(SUN.pivot.getWorldPosition(A._l)).sub(A._c).normalize(),P=A._e2.set(0,1,0).applyQuaternion(A._q);
  P.addScaledVector(S,-P.dot(S)).normalize();A._n.copy(S).multiplyScalar(Math.cos(A.inc)).addScaledVector(P,Math.sin(A.inc));
  A._e1.copy(A._n).cross(S).normalize();A._e2.copy(A._n).cross(A._e1);
  A._u.copy(A._e1).multiplyScalar(Math.cos(ph)).addScaledVector(A._e2,Math.sin(ph));A._f.copy(A._e1).multiplyScalar(-Math.sin(ph)).addScaledVector(A._e2,Math.cos(ph));
  if(TS)CK.posKm.copy(bodyKm(b)).addScaledVector(A._u,b.Rkm*A.k);else camera.position.copy(A._c).addScaledVector(A._u,r);CK.vel.set(0,0,0);
  // nose ahead and down towards the world, a little to one side; slow breathing motions, each a whole number of cycles per lap
  const limb=Math.acos(1/A.k),disc=Math.asin(1/A.k),pit=limb+0.12+A.pitch*disc*0.6+0.04*Math.sin(ph*3+1),yaw=0.22+0.06*Math.sin(ph*2),roll=0.05*Math.sin(ph*4+2);
  A._l.copy(A._f).multiplyScalar(Math.cos(pit)).addScaledVector(A._u,-Math.sin(pit)).applyAxisAngle(A._u,yaw);
  A._m.lookAt(A._c.set(0,0,0),A._l,A._u);CK.ship.quaternion.setFromRotationMatrix(A._m);
  CK.ship.quaternion.multiply(A._q.setFromAxisAngle(A._c.set(0,0,1),roll));
  CK.hy=0.10*Math.sin(ph*5+0.5);CK.hp=0.03*Math.sin(ph*7);}
function strmStart(){if(window.__stream!=='cockpit'||STRM.on)return;STRM.on=true;strmUHD(new URLSearchParams(location.search).get('uhd')==='1'?3840:0);strmMark('');setCockpit(true);STRM.wait=5;}
addEventListener('cosmossian:entered',()=>{if(window.__stream==='ambient')setTimeout(ambStart,800);if(window.__stream==='cockpit')setTimeout(strmStart,800);if(window.__stream==='tv')strmMark('');});
if(window.__stream&&!window.__intro)setTimeout(()=>{if(window.__stream==='ambient')ambStart();else if(window.__stream==='cockpit')strmStart();else strmMark('');},800);
$('#ckExit').addEventListener('click',()=>setCockpit(false));
$('#ckStop').addEventListener('click',()=>{CK.auto=false;$('#ckAuto').classList.remove('on');CK.throttle=0;$('#ckThrottle').value=0;$('#ckThrTxt').textContent='0%';CK.vel.set(0,0,0);
  if(CK.phys&&CK.pv&&PH.active){CK.pv.copy(PH.vD);toast('Engines off and speed matched to '+(CK.orb?CK.orb.name:'the nearest body')+': gravity now pulls you straight in',3600);}});
$('#ckPhys').addEventListener('click',()=>setPhysics(!CK.phys));
$('#ckCtl').addEventListener('click',()=>{const h=$('#ckHelp');h.hidden=!h.hidden;$('#ckCtl').classList.toggle('on',!h.hidden);});
$('#ckOrbit').addEventListener('click',()=>{CK.pvInit=true;toast('Circular orbit set');});
$('#ckTw').addEventListener('click',()=>{CK.twi=((CK.twi||0)+1)%TW.length;twLabel();});
$('#ckAuto').addEventListener('click',()=>{const T0=targetOf();if(!T0){toast('Select a target first: tap a name on the navigation screen');return;}
  if(T0.dly&&selected&&(selected.type==='star'||selected.type==='cat')){ckJumpTo(selected.key);return;}CK.auto=!CK.auto;$('#ckAuto').classList.toggle('on',CK.auto);});
const warpTxt=v=>v<0?'×'+Math.pow(10,v):'×'+fmt(Math.pow(10,v));
function setWarp(v){CK.warp=clamp(v,-3,4);$('#ckWarp').value=CK.warp;$('#ckWarpTxt').textContent=warpTxt(CK.warp);}
$('#ckWarp').addEventListener('input',e=>setWarp(+e.target.value));
$('#ckThrottle').addEventListener('input',e=>{CK.throttle=e.target.value/100;$('#ckThrTxt').textContent=e.target.value+'%';});
$('#ckHelpX').addEventListener('click',()=>{$('#ckHelp').hidden=true;$('#ckCtl').classList.remove('on');});
$('#ckAudio').addEventListener('click',e=>{if(cabin){stopCabin();e.currentTarget.classList.remove('on');}else{startCabin();e.currentTarget.classList.add('on');}});
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'&&e.target.type!=='range'||e.target.tagName==='SELECT')return;
  if(e.code==='KeyC'&&!e.metaKey&&!e.ctrlKey){setCockpit(!CK.on);return;}
  if(!CK.on)return;CK.keys[e.code]=true;
  if(e.code==='KeyV'){CK.hy=0;CK.hp=0;}
  if(e.code==='BracketRight')setWarp(CK.warp+1);if(e.code==='BracketLeft')setWarp(CK.warp-1);
  if(e.code==='KeyT')$('#ckAuto').click();if(e.code==='KeyX')$('#ckStop').click();
  if(e.code==='KeyG')$('#ckPhys').click();if(CK.phys){if(e.code==='KeyO')$('#ckOrbit').click();if(e.code==='Period'){CK.twi=Math.min((CK.twi||0)+1,TW.length-1);twLabel();}if(e.code==='Comma'){CK.twi=Math.max((CK.twi||0)-1,0);twLabel();}}
  if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();});
addEventListener('keyup',e=>{CK.keys[e.code]=false;});
addEventListener('blur',()=>{CK.keys={};});
await yieldUI();
