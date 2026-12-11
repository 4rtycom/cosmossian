/* ================= CAMERA CONTROLLER ================= */
const C={focus:null,ground:false,fixed:new V3(),gFixed:new V3(),alt:600,gAlt:120,th:0.6,gTh:0.6,ph:1.05,gPh:1.05,minAlt:3,maxAlt:300,flight:null};
const _c=new V3(),_fq=new THREE.Quaternion(),_qs=new THREE.Quaternion(),_rad=new V3(),_nor=new V3(),_look=new V3(),_up=new V3(),_x=new V3(),_z=new V3(),_m4=new THREE.Matrix4(),Y=new V3(0,1,0);
function centerOf(out){return C.focus?C.focus.pivot.getWorldPosition(out):out.copy(C.fixed);}
function frameQ(out){out.identity();if(C.focus&&C.focus.kind!=='star'){C.focus.tilt.getWorldQuaternion(out);if(C.ground){_qs.setFromAxisAngle(Y,C.focus.spin);out.multiply(_qs);}}return out;}
function poseFor(alt,th,ph,outPos,outQ){
  const R=C.focus?C.focus.R:0;centerOf(_c);frameQ(_fq);
  const sp=Math.sin(ph),cp=Math.cos(ph),st=Math.sin(th),ct=Math.cos(th);
  _rad.set(sp*st,cp,sp*ct).applyQuaternion(_fq);_nor.set(-cp*st,sp,-cp*ct).applyQuaternion(_fq);
  outPos.copy(_c).addScaledVector(_rad,R+alt);
  const t=R>0&&C.ground?sstep(0.7,0.015,alt/R):0,pitch=t*1.32;
  _look.copy(_rad).multiplyScalar(-Math.cos(pitch)).addScaledVector(_nor,Math.sin(pitch));
  _up.copy(_nor).multiplyScalar(Math.cos(pitch)).addScaledVector(_rad,Math.sin(pitch));
  _z.copy(_look).negate();_x.crossVectors(_up,_z).normalize();_up.crossVectors(_z,_x);
  _m4.makeBasis(_x,_up,_z);outQ.setFromRotationMatrix(_m4);
}
const _p=new V3(),_q=new THREE.Quaternion(),_d0=new V3(),_d1=new V3();
// the flight from a star system's sky to a galaxy (21b-sky-flight.js); rollNow is a camera roll that eases away after the hand-over
const SKYF={on:false,stage:0,rollNow:0,capture:false};
function updateCamera(dt){
  freeKeys(dt);
  const k=1-Math.exp(-dt*4.5);
  C.alt=Math.exp(lerp(Math.log(C.alt),Math.log(C.gAlt),k));
  C.th+=(C.gTh-C.th)*k;C.ph+=(C.gPh-C.ph)*k;C.fixed.lerp(C.gFixed,k);
  poseFor(C.alt,C.th,C.ph,_p,_q);
  if(C.flight){
    // timed by the wall clock, so a flight lands on time even when frames are slow (just after loading, on a busy phone);
    // counting frame steps instead (each capped at 0.1 s) could stretch a 2.6 s flight to half a minute
    const f=C.flight;f.t=Math.min(1,f.s?(performance.now()-f.s)/1000/f.dur:f.t+dt/f.dur);const e=ease(f.t);
    centerOf(_c);_d0.copy(f.p0).sub(_c);_d1.copy(_p).sub(_c);
    const r0=_d0.length(),r1=_d1.length();_d0.normalize();_d1.normalize();
    const r=Math.exp(lerp(Math.log(r0),Math.log(r1),e));
    camera.position.copy(_c).addScaledVector(_d0.lerp(_d1,e).normalize(),r);
    camera.quaternion.copy(f.q0).slerp(_q,ease(Math.min(1,f.t*1.25)));
    if(f.t>=1)C.flight=null;
  }else{camera.position.copy(_p);camera.quaternion.copy(_q);}
  if(SKYF.rollNow)camera.rotateZ(SKYF.rollNow);
}
function startFlight(dur){C.flight={p0:camera.position.clone(),q0:camera.quaternion.clone(),t:0,dur,s:performance.now()};}
// Free view: the camera circles a point in space instead of a body (used in star systems until something is selected)
function freeAt(p,alt,dur){startFlight(dur||2.4);C.focus=null;C.ground=false;C.fixed.copy(p);C.gFixed.copy(p);
  const rel=camera.position.clone().sub(p),r=rel.length()||1;C.th=C.gTh=Math.atan2(rel.x,rel.z);C.ph=C.gPh=clamp(Math.acos(clamp(rel.y/r,-1,1)),.12,Math.PI-.12);C.alt=C.gAlt=alt;}
const freeTier=()=>!CK.on&&!fading&&(tier==='solar'||tier==='exo'||tier==='surface'||tier==='neighborhood');
// stop following a body, keeping the camera exactly where it is
function releaseFocus(){if(!C.focus)return;scene.updateMatrixWorld();centerOf(_c);C.fixed.copy(_c);C.gFixed.copy(_c);
  const rel=camera.position.clone().sub(_c),r=rel.length()||1;C.th=C.gTh=Math.atan2(rel.x,rel.z);C.ph=C.gPh=clamp(Math.acos(clamp(rel.y/r,-1,1)),.03,Math.PI-.03);C.alt=C.gAlt=r;
  C.focus=null;C.ground=false;C.flight=null;
  if(tier==='surface'){tier=active==='sol'?'solar':'exo';applyTierUI();}
  freeLimits();}
function freeLimits(){if(tier==='neighborhood')return;C.minAlt=0.25;C.maxAlt=active==='sol'?300:Math.max(exoAlt*2.5,80);}
// how far the free point may wander: within the star system, or within the mapped neighbourhood
function freeClamp(){if(C.focus)return;const lim=tier==='neighborhood'?380:C.maxAlt*1.2;if(C.gFixed.length()>lim)C.gFixed.setLength(lim);}
// slide the point the camera circles, in screen directions (dx, dy in pixels)
const _pr=new V3(),_pu=new V3(),_pf=new V3();
function panBy(dx,dy){if(!freeTier())return;releaseFocus();const sc=C.alt*2*Math.tan(camera.fov*DEG/2)/innerHeight;
  _pr.set(1,0,0).applyQuaternion(camera.quaternion);_pu.set(0,1,0).applyQuaternion(camera.quaternion);
  C.gFixed.addScaledVector(_pr,-dx*sc).addScaledVector(_pu,dy*sc);freeClamp();C.fixed.copy(C.gFixed);}
// W S forward and back, A D sideways, R F up and down (the cockpit's keys); Shift moves faster
const FREEK={};
addEventListener('keydown',e=>{if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;if(['KeyW','KeyA','KeyS','KeyD','KeyR','KeyF','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){FREEK[e.code]=true;FREEK.shift=e.shiftKey;}});
addEventListener('keyup',e=>{delete FREEK[e.code];FREEK.shift=e.shiftKey;});addEventListener('blur',()=>{for(const k in FREEK)delete FREEK[k];});
function freeKeys(dt){if(!freeTier())return;const k=FREEK;
  const f=(k.KeyW||k.ArrowUp?1:0)-(k.KeyS||k.ArrowDown?1:0),x=(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0),y=(k.KeyR?1:0)-(k.KeyF?1:0);if(!f&&!x&&!y)return;
  releaseFocus();const sp=C.alt*(k.shift?2.4:0.8)*dt;
  _pf.set(0,0,-1).applyQuaternion(camera.quaternion);_pr.set(1,0,0).applyQuaternion(camera.quaternion);_pu.set(0,1,0).applyQuaternion(camera.quaternion);
  C.gFixed.addScaledVector(_pf,f*sp).addScaledVector(_pr,x*sp).addScaledVector(_pu,y*sp);freeClamp();}
function focusBody(body,{ground,alt,dur=2.4}){
  startFlight(dur);C.focus=body;C.ground=ground;
  scene.updateMatrixWorld(true);centerOf(_c);frameQ(_fq);
  const rel=camera.position.clone().sub(_c).applyQuaternion(_fq.clone().invert());
  const r=rel.length()||1;C.th=C.gTh=Math.atan2(rel.x,rel.z);C.ph=C.gPh=clamp(Math.acos(clamp(rel.y/r,-1,1)),.12,Math.PI-.12);
  if(body.kind!=='star'){const s=_c.clone().negate().normalize().applyQuaternion(_fq.clone().invert());C.th=C.gTh=Math.atan2(s.x,s.z)+0.9;C.ph=C.gPh=clamp(Math.acos(clamp(s.y,-1,1))-0.25,.35,Math.PI-.35);}
  C.alt=C.gAlt=alt;
  if(body.kind==='star'){C.minAlt=body.R*0.3;C.maxAlt=body===SUN?300:Math.max(exoAlt*2.5,80);}else{C.minAlt=body.R*0.0006;C.maxAlt=body.R*16;}
}

await yieldUI();
