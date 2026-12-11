/* ================= FRAME LOOP ================= */
let catLblT=1,simJD=jdNow(),issJD=simJD,weather=0,last=performance.now(),teleT=0,fpsAcc=0,fpsN=0,fpsT=0;
const epochEl=$('#epoch'),altEl=$('#tAlt'),altV=$('#tAltV');
const _w=new V3(),_wq=new THREE.Quaternion(),_v=new V3();
function updateBodies(dt){
  U_COSMIC.value+=rate*dt;
  const dDays=TS?dt*ckTw(dt)/86400:rate*dt;simJD+=dDays;weather+=TS?Math.max(clamp(dDays,-3*dt,3*dt),0.35*dt):clamp(dDays,-3*dt,3*dt);
  planetList.forEach(b=>{b.h=helio(b,simJD);distMap(b.h.x,b.h.y,b.h.z,b.pivot.position);});earthFrame(simJD,bodies.earth.tilt.quaternion);
  const spinCap=TAU*0.18*dt;
  // ground lock: below 0.75 R the camera rides the surface; spin is slowed so a local day lasts at least ~90 s
  if(C.focus&&C.focus.kind!=='star'&&tier==='surface'){const want=C.alt<C.focus.R*0.75;if(want!==C.ground){scene.updateMatrixWorld();centerOf(_c);C.ground=want;frameQ(_fq);
    const rel=camera.position.clone().sub(_c).applyQuaternion(_fq.invert());const r=rel.length()||1;const th=Math.atan2(rel.x,rel.z);const dTh=th-C.th;C.th=th;C.gTh+=dTh;}}
  exoComps.forEach(c=>{c.M+=clamp(TAU*dDays/c.P,-dt,dt);let E=c.M;for(let k=0;k<6;k++)E-=(E-c.e*Math.sin(E)-c.M)/(1-c.e*Math.cos(E));
    c.pivot.position.set(c.dist*(Math.cos(E)-c.e),0,-c.dist*Math.sqrt(1-c.e*c.e)*Math.sin(E));});
  exoBodies.forEach(m=>{const oc=tier==='surface'&&C.focus===m?(C.ground?0.02:0.08):1.0;m.angle+=clamp(TAU*dDays/m.P,-oc*dt,oc*dt);m.pivot.position.set(Math.cos(m.angle)*m.dist,0,-Math.sin(m.angle)*m.dist);});
  const fb=tier==='surface'&&C.focus?C.focus:null;
  [SUN,...planetList,...(exoStar?[exoStar,...exoBodies,...exoComps]:[])].forEach(b=>{const mine=fb&&(fb===b||fb.parent===b);const cap=mine?(C.ground?TAU*0.004*dt:TAU*0.03*dt):spinCap;const step=TAU*dDays*24/b.rotH;if(b.key==='earth'&&Math.abs(step)<=cap){const d=((ISSORB.gmst(simJD)-b.spin+Math.PI)%TAU+TAU)%TAU-Math.PI;b.spin+=clamp(d,-cap,cap);}else b.spin+=clamp(step,-cap,cap);b.mesh.rotation.y=b.spin;b.extras.forEach(x=>x.rotation.y=b.spin);});
  moonList.forEach(m=>{const mc=fb===m?(C.ground?0.025:0.19):1.2,step=TAU*dDays/m.P*m.dirSign,tr=Math.abs(step)<=mc*dt?moonTrue(m,simJD):null;
    if(tr){const d=((tr.a-m.angle+Math.PI)%TAU+TAU)%TAU-Math.PI;m.angle+=clamp(d,-mc*dt,mc*dt);m.lat+=clamp(tr.lat-m.lat,-0.2*dt,0.2*dt);m.trueAU=tr.au;}else m.angle+=clamp(step,-mc*dt,mc*dt);
    const cl=Math.cos(m.lat);m.pivot.position.set(Math.cos(m.angle)*cl*m.dist,Math.sin(m.lat)*m.dist,-Math.sin(m.angle)*cl*m.dist);m.spin=m.angle+Math.PI/2;m.mesh.rotation.y=m.spin;});
  if(TS||Math.abs(dDays)<=60*dt/86400)issJD=simJD;else issJD+=Math.sign(dDays)*60*dt/86400; // at most 60x real time, so the station stays readable
  ISS.update(issJD,dDays,dt);CRAFT.update(simJD);updateEclipses(simJD);
}
const _sunW=new V3();const body0=()=>active==='sol'?SUN:exoStar;
function updateUniforms(){
  const H=innerHeight*renderer.getPixelRatio();const mo=maxOct();
  const st=body0();if(st)st.pivot.getWorldPosition(_sunW);else _sunW.set(0,0,0);
  shaderMeshes.forEach(({mesh,body,cloud,ring,atmo,drift})=>{
    if(body.sys==='sol'?!solar.visible:!exo.visible)return;
    const u=mesh.material.uniforms;
    mesh.getWorldPosition(_w);mesh.getWorldQuaternion(_wq);_wq.invert();
    if(u.uSunObj)u.uSunObj.value.copy(_sunW).sub(_w).applyQuaternion(_wq);
    if(u.uOccN){const e=body.ecl;if(e&&e.n){u.uOccN.value=e.n;u.uOccTint.value.copy(e.tint);_v.set(e.sun.x,e.sun.y,e.sun.z).applyQuaternion(_wq);u.uSunT.value.set(_v.x,_v.y,_v.z,e.sun.w);
      for(let i=0;i<e.n;i++){const o=e.occ[i];_v.set(o.x,o.y,o.z).applyQuaternion(_wq);u.uOcc.value[i].set(_v.x,_v.y,_v.z,o.w);}}else u.uOccN.value=0;}
    u.uCamObj.value.copy(camera.position);mesh.worldToLocal(u.uCamObj.value);
    if(u.uOct){body.pivot.getWorldPosition(_v);const Rw=bR(body);const altR=Math.max((camera.position.distanceTo(_v)-Rw)/Rw,1e-7);
      const foot=altR*0.93/H;u.uOct.value=clamp(Math.log2(1/(foot*2.5)),3,mo);}
    if(u.uSpin)u.uSpin.value=body.spin;
    if(u.uTime)u.uTime.value=(body.kind==='star'||u.uTint||mesh.material.fragmentShader===AURORA_FRAG)?performance.now()/1000:weather*(drift||1);
  });
}
function updateLabels(){
  const W=innerWidth,H=innerHeight;const placed=[];
  labels.forEach(L=>{
    const vis=labelsOn&&LF[L.cat]!==false&&(!BEY.on||L.bey)&&L.show();const dashY=CK.on?H*0.565:1e9;const topY=CK.on?H*0.15:-1;const xLim=CK.on?Math.min(1.1,1.1/(Math.tan(camera.fov*DEG/2)*camera.aspect)):1.1;
    if(vis){if(!!L.pick!==L.clk){L.clk=!!L.pick;L.el.classList.toggle('clk',L.clk);}L.obj.getWorldPosition(_v);_v.project(camera);
      if(_v.z<1&&_v.z>-1&&Math.abs(_v.x)<xLim&&Math.abs(_v.y)<1.1&&(1-_v.y)/2*H<dashY&&(1-_v.y)/2*H>topY&&!(declutter&&!L.el.classList.contains('sel')&&(()=>{const x=(_v.x+1)/2*W+10,y=(1-_v.y)/2*H-9;if(!L.w||L.t!==L.el.innerHTML){L.t=L.el.innerHTML;L.w=L.el.offsetWidth||80;L.h=L.el.offsetHeight||20;}for(const r of placed)if(x<r[0]+r[2]+4&&x+L.w+4>r[0]&&Math.abs(y-r[1])<Math.max(L.h,r[3])+2)return true;placed.push([x,y,L.w,L.h]);return false;})())){L.x=(_v.x+1)/2*W+10;L.y=(1-_v.y)/2*H-9;L.el.style.transform=`translate3d(${L.x.toFixed(1)}px,${L.y.toFixed(1)}px,0)`;if(!L.on){L.el.style.opacity=1;L.el.style.visibility='visible';L.on=true;}return;}}
    if(L.on){L.el.style.opacity=0;L.el.style.visibility='hidden';L.on=false;}
  });
}
labels.forEach(L=>{L.el.style.opacity=0;L.el.style.visibility='hidden';});
function labelAt(x,y){
  if(CK.on)return null;
  if(CK.on){const W=innerWidth,H=innerHeight,hx=Math.min(0.5,1.1/(Math.tan(camera.fov*DEG/2)*camera.aspect)/2)*W;if(y<H*0.145||y>H*0.57||Math.abs(x-W/2)>hx)return null;}
  for(let i=labels.length-1;i>=0;i--){const L=labels[i];if(!L.on||!L.pick)continue;if(x<L.x-2||y<L.y-2||y>L.y+22)continue;if(!L.w)L.w=L.el.offsetWidth||80;if(x<=L.x+L.w+2)return L;}return null;}
let hovL=null;
canvas.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||ptrs.size)return;const L=labelAt(e.clientX,e.clientY);if(L!==hovL){if(hovL)hovL.el.classList.remove('hov');hovL=L;if(L)L.el.classList.add('hov');canvas.style.cursor=L?'pointer':'';}});
canvas.addEventListener('pointerleave',()=>{if(hovL){hovL.el.classList.remove('hov');hovL=null;canvas.style.cursor='';}});
function frame(now){
  requestAnimationFrame(frame);
  const dt=Math.min(0.1,(now-last)/1000);last=now;
  if(WARM.state===1||(window.__intro&&(WARM.state<2||(frame.held=(frame.held||0)+1)>12)))return; // explorer waits behind the entrance screen, and draws its first frames only once the shaders are ready
  REAL.tick(now);ISS.tick();CRAFT.tick();SBM.tick(now);terrTick(now);
  updateBodies(dt);
  updateTrueScale();
  updateLayers(dt);
  scene.updateMatrixWorld();
  tvTick(dt);strmTick(dt);
  if(CK.on&&CK.handoff<=0&&!fading)cockpitUpdate(dt);else{updateCamera(dt);if(CK.on){CK.handoff-=dt;if(CK.handoff<=0){C.flight=null;CK.ship.quaternion.copy(camera.quaternion);CK.hy=CK.hp=CK.hyS=CK.hpS=0;}}}
  camera.updateMatrixWorld();
  starfield.position.copy(camera.position);skyStars.visible=tier==='solar'||tier==='exo'||tier==='surface';skyStars.position.copy(camera.position);{const f=TS?1e5:1;if(skyStars.userData.f!==f){skyStars.userData.f=f;skyStars.children.forEach(sp=>{if(!sp.userData.base)sp.userData.base=sp.position.clone();sp.position.copy(sp.userData.base).multiplyScalar(f);});}}starfield.scale.setScalar(TS?3e4:1);
  // daylight sky hides the stars when you are down inside an atmosphere
  {let day=0;const fb=!CK.on&&tier==='surface'&&C.focus&&C.focus.atmo&&C.focus.sh.type!==2?C.focus:null;
   if(fb){fb.pivot.getWorldPosition(_w);const up=_v.copy(camera.position).sub(_w);const h=(up.length()-fb.R)/fb.R;up.normalize();const sunD=_sunW.clone().sub(_w).normalize();
     day=sstep(0.05,0.004,h)*sstep(-0.12,0.12,up.dot(sunD));}
   // the eye adapts to the brightest thing in view: with the star or a sunlit world in the window, faint stars fade out
   let adapt=0;if(CK.on&&TS){const a=(CK.sunIn||0)*clamp(0.95+0.35*Math.log10(Math.max(CK.sunI||0.01,0.01)),0,0.96),b=clamp((CK.shine||0)*0.9,0,0.9);adapt=1-(1-a)*(1-b);}
   CK.adapt=(CK.adapt||0)+(adapt-(CK.adapt||0))*0.06;const ad=CK.on&&TS?CK.adapt:0;
   updateRealSky(ad,day);
   starfield.material.opacity=SKY.on?0:(tier==='universe'?0:tier==='galaxy'?.35:(tier==='neighborhood'&&MWSKY.hood&&MWSKY.hood.visible)?0:.9)*(1-day)*(1-ad);skyStars.visible=skyStars.visible&&day<0.5;
   if(skyStars.visible&&skyStars.userData.ad!==ad){skyStars.userData.ad=ad;skyStars.children.forEach(o=>{if(o.material)o.material.opacity=1-ad;});}}
  // visibility tweaks
  planetList.forEach(p=>{p.orbit.visible=orbitsOn&&!CK.on&&!(tier==='surface'&&(C.focus===p||C.focus.parent===p)&&C.alt<(C.focus.R*8));});
  exoComps.forEach(c=>{c.orbit.visible=orbitsOn&&!CK.on;});
  exoBodies.forEach(p=>{p.orbit.visible=orbitsOn&&!CK.on&&!(tier==='surface'&&C.focus===p&&C.alt<p.R*8);});
  hood.children.forEach(c=>{if(c.userData.ring)c.visible=orbitsOn&&!CK.on;});
  if(GAL.sunRing){const s=1+0.25*Math.sin(now/400);GAL.sunRing.scale.setScalar(s);GAL.sunRing.material.opacity=0.9-0.5*(s-0.75);}
  GAL.mats.forEach(m=>m.uniforms.uPR.value=renderer.getPixelRatio()*(innerHeight/900));
  // fly close enough to a black hole and the picture becomes the true-scale event horizon
  {const A=window.__bhAuto||(window.__bhAuto={busy:false,until:0}),tn=performance.now();
   if(tier==='bh')A.until=tn+10000;
   else if(!A.busy&&tn>A.until&&!CK.on&&!window.__intro){let hit=null;
    if(tier==='universe'){if(BH_LIVE.near){hit=BH_LIVE.near;}else for(const k in UCL){if(BHS[k]&&UCL[k].o.position.distanceTo(camera.position)<9){hit=k;break;}}BH_LIVE.near=null;}
    else if(inMW()){const q=new V3();GAL.sgr.getWorldPosition(q);if(q.distanceTo(camera.position)<5)hit='sgra';
      else for(const o of MWOBJ){const ob=GAL.objs[o[0]];if(BHS[o[0]]&&ob){ob.sp.getWorldPosition(q);if(q.distanceTo(camera.position)<1.2){hit=o[0];break;}}}}
    if(hit){const ap=tier==='universe'?camera.position.clone().sub(UCL[hit].o.position).normalize():null;A.busy=true;toast('Falling toward the event horizon \u2013 true scale',3200);fadeTo(()=>{enterBH(hit);if(ap){C.th=C.gTh=Math.atan2(ap.x,ap.z);C.ph=C.gPh=clamp(Math.acos(clamp(ap.y,-1,1)),.2,Math.PI-.2);}A.busy=false;A.until=performance.now()+10000;});}}}
  beyondTick(dt);galaxySkyTick();
  if(universe.visible){cmb.material.uniforms.uCamObj.value.copy(camera.position);cmb.worldToLocal(cmb.material.uniforms.uCamObj.value);}
  if(galaxy.visible||galaxyX.visible){
    const upd=(items,R)=>{if(!R)return;items.forEach(it=>{const r=Math.hypot(it.b.x,it.b.z),a=rotAngle(r,R),c=Math.cos(a),s=Math.sin(a);it.o.position.set(c*it.b.x-s*it.b.z,it.b.y,s*it.b.x+c*it.b.z);});};
    if(galaxy.visible){upd(GAL.rotItems,GAL.rot);
      const tgt=selected&&(selected.type==='mwo'?GAL.objs[selected.key].sp:(selected.type==='gal'&&selected.key==='sun')?GAL.sunMarker:null);
      if(tgt&&C.gFixed.distanceTo(tgt.position)<12){C.fixed.add(_v.copy(tgt.position).sub(C.gFixed));C.gFixed.copy(tgt.position);}}
    if(galaxyX.visible)upd(gxItems,gxRot);
  }
  if(tier==='neighborhood'){catLblT+=dt;if(catLblT>0.3){catLblT=0;refreshCatLabels();}}
  updateUniforms();
  renderFeed();
  if(tier==='universe'&&BH_LIVE.length){const u=bhMat.uniforms,tn=Math.tan(camera.fov*DEG/2),H=renderer.domElement.clientHeight||innerHeight;
    for(const L of BH_LIVE){const B=BHS[L.key];L.mesh.getWorldPosition(_bhP);const dd=camera.position.distanceTo(_bhP),px=dd>0?L.size/dd/(2*tn)*H:1e9;
      const on=!!B&&px>6&&_bhO.copy(_bhP).sub(camera.position).dot(camera.getWorldDirection(_bhU))>-L.size;_bhO.set(0,0,0);L.mesh.visible=on;if(on&&px>H*1.5)BH_LIVE.near=L.key;if(!on||(px<120&&(L.n++%2)))continue;
      // draw it at the sharpness it is shown at (in a few fixed steps, so the texture is not rebuilt every frame)
      {const want=px*renderer.getPixelRatio()*1.15,cap=Math.min(2048,renderer.capabilities.maxTextureSize),sz=Math.min(cap,want<300?320:want<560?640:want<900?1024:want<1400?1536:2048);if(sz!==L.px){L.px=sz;L.rt.setSize(sz,sz);}}
      const sv={d:u.uDisk.value,o:u.uDiskOut.value,e:u.uEnv.value,j:u.uJet.value,s:u.uSeed.value,st:u.uSteps.value,tw:u.uTanHalf.value};
      bhApply(L.key);u.uEnv.value=0;u.uSkyOn.value=0;
      // seen from wherever the camera really is: orbit it and the disk, the lensed far side and the jets turn with you
      u.uRes.value.set(L.px,L.px);const R=60;u.uCamPos.value.copy(camera.position).sub(_bhP);if(Math.abs(u.uCamPos.value.y)<dd*0.035)u.uCamPos.value.y=dd*0.035;u.uCamPos.value.normalize().multiplyScalar(R);
      _bhU.set(0,1,0).applyQuaternion(camera.quaternion);_bhM.lookAt(u.uCamPos.value,_bhO,_bhU);u.uCamRot.value.setFromMatrix4(_bhM);u.uTanHalf.value=Math.tan(25*DEG);u.uTime.value=bhClock+=dt*0.9;u.uSteps.value=px>500?(quality==='ultra'?400:300):px>200?240:170;
      const pr=renderer.getRenderTarget();renderer.setRenderTarget(L.rt);renderer.render(bhScene,bhCam);renderer.setRenderTarget(pr);
      u.uDisk.value=sv.d;u.uDiskOut.value=sv.o;u.uEnv.value=sv.e;u.uJet.value=sv.j;u.uSeed.value=sv.s;u.uSteps.value=sv.st;u.uTanHalf.value=sv.tw;}}
  const useBloom=ensureBloom();if(useBloom)renderer.setRenderTarget(rtMain);
  if(tier==='neb'){scene.updateMatrixWorld();renderNeb(dt,useBloom?rtMain:null);}
  else if(tier==='bh'){const u=bhMat.uniforms;{const mw=BHS[bhKey]&&BHS[bhKey].from.type==='mwo';if(mw&&!MWSKY.state)loadMilkyWay();const on=mw&&MWSKY.state===2;u.uSkyOn.value=on?1:0;if(on)u.uSkyTex.value=MWSKY.mesh.material.uniforms.tM.value;}renderer.getDrawingBufferSize(u.uRes.value);u.uCamPos.value.copy(camera.position);u.uCamRot.value.setFromMatrix4(camera.matrixWorld);
    u.uTanHalf.value=Math.tan(camera.fov*DEG/2);bhClock+=dt*(0.6+Math.min(rate,50)*0.05);u.uTime.value=bhClock;u.uSteps.value=quality==='ultra'?400:300;scene.updateMatrixWorld();renderer.render(bhScene,bhCam);}
  else renderer.render(scene,camera);
  if(CK.on)cockpitRender(dt);
  G_EXP.value+=((tier==='universe'?0.62:1)-G_EXP.value)*Math.min(1,dt*3);
  if(useBloom){if(HDR.on)bloom.highPassUniforms.uCap.value=(tier==='solar'||tier==='exo'||tier==='surface')?3:1;bloom.threshold=CK.on?0.93:tier==='surface'?0.86:0.72;bloom.strength=CK.on?0.32:tier==='neb'?0.5:tier==='bh'?0.8:tier==='universe'?0.38:tier==='surface'?0.4:0.55;bloom.render(renderer,null,rtMain,dt,false);postRender(performance.now()/1000);}
  updateLabels();skyfAfterFrame();
  if(CK.on){drawHUD();drawWarp(dt);ckBoundaries(dt);}
  teleT+=dt;if(teleT>0.25){teleT=0;telemetry();
    epochEl.textContent=cosmicTier()?'+'+fmt(U_COSMIC.value,1)+' million years':new Date((simJD-2440587.5)*86400000).toISOString().replace('T',' ').slice(0,16);
    if(tier==='neb'){altEl.hidden=false;altV.textContent=C.alt<1?'inside the cloud':fmt(C.alt,1)+' × its radius away';}
    else if(tier==='bh'&&BHS[bhKey]){altEl.hidden=false;const km=C.alt*bhSize(BHS[bhKey].M).rs;altV.textContent=fmt(C.alt,1)+' Rs · '+sizeText(km);}
    else if(tier==='surface'&&C.focus){altEl.hidden=false;const km=C.alt/C.focus.R*C.focus.Rkm;altV.textContent=km<1000?fmt(km,km<10?2:1)+' km':fmt(km)+' km';}else altEl.hidden=true;}
  // adaptive quality (once)
  fpsAcc+=dt;fpsN++;fpsT+=dt;
  if(fpsT>4){const fps=fpsN/fpsAcc;fpsAcc=0;fpsN=0;fpsT=0;if(!autoDropped&&quality==='ultra'&&fps<24){autoDropped=true;setQuality('hd');toast('Switched to Smooth quality for faster frames. Tap Quality to switch back.',4000);}}
}
await yieldUI();
// for the screenshot tool (tools/shots.mjs): with ?debug in the address, the explorer's controls can be reached from outside
if(/[?&]debug(&|=|$)/.test(location.search))window.__dbg={enterNeb,GSKY,BEY,C,camera,scene,renderer,SKY,SKYX,MWSKY,DSL,SKZ,HDR,realSky,catDir,SKYF,UGAL,SURVEY,TERR,ECL,bodies,get simJD(){return simJD;},set simJD(v){simJD=v;},select,goTier,goFocus,enterBH,flyToISS,setSkyMode,setSkyZoom,get tier(){return tier}};
// boot
buildSky('Sun');
// start free in the Solar System: the camera circles a point at the Sun, not the Sun itself, so you can roam from the first moment
C.focus=null;scene.updateMatrixWorld();SUN.pivot.getWorldPosition(C.fixed);C.gFixed.copy(C.fixed);freeLimits();applyTierUI();select({type:'body',key:'sun'});
camera.position.set(0,400,700);camera.lookAt(0,0,0);
requestAnimationFrame(t=>{last=t;frame(t);});
{const ready=()=>{window.__explorerReady=true;dispatchEvent(new Event('cosmossian:ready'));};
 // on the title screen, the shaders compile first; the entrance waits for them (up to 25 s) so the explorer opens without a freeze
 if(window.__intro){LOADER.mark(0.9,'Compiling shaders');setTimeout(()=>warmShaders(ready),60);}else{WARM.state=2;ready();}}

})();
