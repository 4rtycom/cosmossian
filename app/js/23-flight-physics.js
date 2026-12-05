/* ================= REAL FLIGHT PHYSICS (cockpit, inside a planetary system) =================
   Newtonian gravity from the star and every planet and moon, at true masses, sizes and distances. The ship is integrated
   with a leapfrog scheme in kilometres and seconds; the bodies keep moving on their own orbits while it flies. */
const GMS={sun:1.32712440018e11,mercury:22032,venus:324859,earth:398600.44,mars:42828.4,jupiter:1.26686534e8,saturn:3.7931187e7,uranus:5.793939e6,neptune:6.836529e6,
  moon:4902.8,io:5959.9,europa:3202.7,ganymede:9887.8,callisto:7179.3,titan:8978.1,enceladus:7.21,titania:228.2,oberon:192.4,triton:1427.6,phobos:7.09e-4,deimos:9.8e-5};
function gmOf(b){if(b.gm)return b.gm;let g;
  if(b.sys==='sol')g=GMS[b.key]||1e-6;
  else if(b.kind==='star')g=1.32712440018e11*Math.pow(Math.max(b.Rsun||1,0.08),1.25);                        // mass estimated from radius (main sequence)
  else{const Re=b.Re||1,Me=Re<1.23?Math.pow(Re,3.58):Re<11?2.04*Math.pow(Re/1.23,1.7):318;g=398600.44*Me;}    // mass estimated from radius
  b.gm=g;return g;}
const TW=[1,10,100,1000,1e4,1e5];
const PH={p0:new Map(),hmax:1e9,active:false,vD:new V3(),landedOn:null,heat:0,rho:0,dragA:0,gload:0,impact:0,fl:new V3(0,0,-1)};
/* Atmospheres: density at the surface (kg/m³; for gas giants at the 1-bar level), scale height (km), and where it fades to nothing (km).
   The ship has a ballistic coefficient of 400 kg/m² (a large capsule): drag = ρv²/2β. Heating at the nose follows Sutton–Graves. */
const ATM={earth:[1.225,8.5,140],mars:[0.020,11.1,120],venus:[65,15.9,250],titan:[5.3,40,600],jupiter:[0.16,27,1000],saturn:[0.19,59.5,1500],uranus:[0.42,27.7,800],neptune:[0.45,19.7,700]};
const GAS={jupiter:1,saturn:1,uranus:1,neptune:1},SHIP_BETA=400,_ps=new V3(),_pw=new V3(),_pq=new THREE.Quaternion();
// a body's spin (rad/s) about its true axis, in the system frame
function spinOf(b,out){const h=b.rotH;if(!h||!b.tilt)return out.set(0,0,0);b.tilt.getWorldQuaternion(_pq);return out.set(0,1,0).applyQuaternion(_pq).multiplyScalar(TAU/(h*3600));}
const _pa=new V3(),_pd=new V3(),_pb=new V3();
function ckTw(dt){if(!(CK.phys&&TS&&!CK.auto))return CK.twEff=1;return CK.twEff=Math.max(1,Math.min(TW[CK.twi||0],PH.hmax*100/Math.max(dt,1e-3)));}
function twLabel(){const b=$('#ckTw');if(b){b.querySelector('b').textContent='Time ×'+fmt(TW[CK.twi||0]);b.classList.toggle('on',(CK.twi||0)>0);}}
function physicsStep(dt,thr){
  const B=sysBodies(),n=B.length,dtS=dt*(CK.twEff||1),P1=B.map(b=>bodyKm(b));
  if(PH.p0.size!==n||!B.every(b=>PH.p0.has(b))){PH.p0.clear();B.forEach((b,i)=>PH.p0.set(b,P1[i].clone()));CK.pvInit=true;return false;}
  const P0=B.map(b=>PH.p0.get(b)),GM=B.map(gmOf),pos=CK.posKm,v=CK.pv||(CK.pv=new V3());
  const domOf=()=>{let d=0,best=Infinity;for(let i=1;i<n;i++){const b=B[i];if(b.comp)continue;const par=b.kind==='moon'?b.parent:B[0];
    const soi=(b.kind==='moon'?b.aKm:P1[i].distanceTo(P1[0]))*Math.pow(GM[i]/gmOf(par),0.4),dist=pos.distanceTo(P1[i]);if(dist<Math.max(soi,b.Rkm*1.5)&&soi<best){best=soi;d=i;}}return d;};
  let D=domOf();const vD=PH.vD.copy(P1[D]).sub(P0[D]).divideScalar(Math.max(dtS,1e-6));
  if(CK.pvInit){ // start in a circular, prograde orbit around whatever dominates gravity here
    const rel=pos.clone().sub(P1[D]),r=Math.max(rel.length(),B[D].Rkm*1.001);let t=new V3(0,1,0).cross(rel);if(t.lengthSq()<1e-9)t.set(1,0,0);t.normalize();
    v.copy(vD).addScaledVector(t,Math.sqrt(GM[D]/r));CK.pvInit=false;PH.landedOn=null;}
  // engine: 3 g at power ×1
  const aT=_pb.copy(thr).multiplyScalar(0.0294*Math.pow(10,CK.warp||0)*((CK.keys.ShiftLeft||CK.keys.ShiftRight)?4:1));
  const W=B.map(b=>ATM[b.key]?spinOf(b,new V3()):null),VB=B.map((b,i)=>P1[i].clone().sub(P0[i]).divideScalar(Math.max(dtS,1e-6)));
  let dragNow=0,rhoNow=0,heatNow=0;
  const acc=(sf,out,vel,h)=>{out.copy(aT);for(let i=0;i<n;i++){_pd.copy(P0[i]).lerp(P1[i],sf).sub(pos);const r2=Math.max(_pd.lengthSq(),B[i].Rkm*B[i].Rkm*0.25);out.addScaledVector(_pd,GM[i]/(r2*Math.sqrt(r2)));
      // drag from the air, which turns with its planet
      const A=ATM[B[i].key];if(A&&vel){const r=Math.sqrt(_pd.lengthSq()),alt=r-B[i].Rkm;if(alt<A[2]){const rho=A[0]*Math.exp(-Math.max(alt,0)/A[1])*sstep(A[2],A[2]*0.7,alt);
        _ps.copy(_pd).negate();_pw.copy(W[i]).cross(_ps).add(VB[i]);_pw.subVectors(vel,_pw);const sp=_pw.length();if(sp>1e-9){
        let ad=rho*sp*sp*1000/(2*SHIP_BETA);if(h)ad=Math.min(ad,sp*0.8/h);out.addScaledVector(_pw,-ad/sp);
        if(rho>rhoNow){rhoNow=rho;dragNow=ad*1000;PH.fl.copy(_pw).divideScalar(sp);heatNow=1.7415e-4*Math.sqrt(rho)*Math.pow(sp*1000,3);}}}}}return out;};
  // standing on a world: it turns, and carries you with it
  if(PH.landedOn){const i=B.indexOf(PH.landedOn);if(i>=0){spinOf(B[i],_ps);const w=_ps.length();if(w>0){_pq.setFromAxisAngle(_ps.normalize(),w*dtS);pos.sub(P0[i]).applyQuaternion(_pq).add(P1[i]);}}}
  const steps=clamp(Math.ceil(dtS/PH.hmax),1,100),h=dtS/steps;
  for(let k=0;k<steps;k++){acc(k/steps,_pa,v,h);v.addScaledVector(_pa,h/2);pos.addScaledVector(v,h);acc((k+1)/steps,_pa,v,h);v.addScaledVector(_pa,h/2);}
  PH.rho=rhoNow;PH.dragA=dragNow;PH.heat=heatNow;
  // ground contact: the ship comes to rest on the surface instead of passing through
  for(let i=0;i<n;i++){const d=pos.distanceTo(P1[i]),R=B[i].Rkm+0.03;if(d<R){const nrm=pos.clone().sub(P1[i]).normalize();
    // how hard you hit: speed relative to the turning ground. Above 12 m/s (or into a star or a gas giant's depths) the ship is lost
    spinOf(B[i],_ps);_pw.copy(_ps).cross(_pd.copy(nrm).multiplyScalar(B[i].Rkm)).add(VB[i]);const hit=v.clone().sub(_pw).length()*1000;
    if(PH.landedOn!==B[i]&&(hit>12||B[i].kind==='star'||GAS[B[i].key])){PH.impact=1;
      toast(B[i].kind==='star'?'Burned up in '+B[i].name+'. Ship restored to a safe orbit.':GAS[B[i].key]?'Crushed in the depths of '+B[i].name+'. Ship restored to a safe orbit.':'Crashed into '+B[i].name+' at '+fmt(hit,0)+' m/s. Ship restored to a safe orbit.',4200);
      pos.copy(P1[i]).addScaledVector(nrm,B[i].Rkm*1.5+(ATM[B[i].key]?ATM[B[i].key][2]:0));CK.pvInit=true;PH.landedOn=null;break;}
    pos.copy(P1[i]).addScaledVector(nrm,R);
    v.copy(_pw);if(PH.landedOn!==B[i]){PH.landedOn=B[i];toast(B[i].kind==='star'?'Contact with '+B[i].name:'Touchdown on '+B[i].name+': thrust up to lift off',3200);}D=i;}}
  if(PH.landedOn&&pos.distanceTo(P1[B.indexOf(PH.landedOn)])>PH.landedOn.Rkm+1)PH.landedOn=null;
  // orbit relative to the dominant body
  D=PH.landedOn?B.indexOf(PH.landedOn):domOf();const mu=GM[D],rel=pos.clone().sub(P1[D]),rv=v.clone().sub(_pd.copy(P1[D]).sub(P0[D]).divideScalar(Math.max(dtS,1e-6))),r=rel.length(),v2=rv.lengthSq();
  const en=v2/2-mu/r,hv=rel.clone().cross(rv),ev=rv.clone().cross(hv).divideScalar(mu).sub(rel.clone().divideScalar(r)),e=ev.length(),a=Math.abs(en)>1e-12?-mu/(2*en):Infinity;
  CK.orb={name:B[D].name,v:Math.sqrt(v2),alt:r-B[D].Rkm,e,pe:a*(1-e)-B[D].Rkm,ap:e<1?a*(1+e)-B[D].Rkm:Infinity,T:e<1&&a>0?TAU*Math.sqrt(a*a*a/mu):Infinity,g:mu/(r*r),landed:!!PH.landedOn};
  PH.hmax=0.02*Math.sqrt(r*r*r/mu);
  // what you feel: thrust and air drag push you; in free fall you float (0 g); standing on a world you feel its gravity
  PH.gload=(PH.landedOn?mu/(r*r)*1000:aT.length()*1000+PH.dragA)/9.80665;CK.orb.heat=PH.heat;CK.orb.rho=PH.rho;CK.orb.gl=PH.gload;
  PH.D=D;PH.mu=mu;PH.rel=rel;PH.rv=rv;PH.Dpos=P1[D];PH.DR=B[D].Rkm;
  CK.vel.copy(rv);B.forEach((b,i)=>PH.p0.get(b).copy(P1[i]));return true;}
/* Re-entry plasma: the air ahead of the ship is squeezed into a shock layer and glows. It is drawn in 3D round the ship, so you see it
   only through the windows: a blazing bow straight ahead along your path through the air, and glowing streamers that flow back past
   the sides. Its strength follows the real heating rate (from a faint glow at ~0.1 MW/m² to a white-orange fireball beyond ~5 MW/m²). */
const PLASMA=(()=>{const mat=extOpts(new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.BackSide,
    uniforms:{uFlow:{value:new V3(0,0,-1)},uHeat:{value:0},uTime:{value:0}},
    vertexShader:`varying vec3 vD;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
#include <logdepthbuf_vertex>
}`,
    fragmentShader:`varying vec3 vD;uniform vec3 uFlow;uniform float uHeat,uTime;
#include <logdepthbuf_pars_fragment>
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){
#include <logdepthbuf_fragment>
 vec3 d=normalize(vD),F=normalize(uFlow);float c=dot(d,F);
 vec3 a=normalize(cross(F,abs(F.y)<0.9?vec3(0,1,0):vec3(1,0,0))),b=cross(F,a);float ph=atan(dot(d,b),dot(d,a));float th=acos(clamp(c,-1.,1.));
 float t=uTime;
 // streamers: torn ribbons of glowing gas flowing from the bow back along the hull
 float s1=n2(vec2(ph*9.,th*2.2-t*5.5)),s2=n2(vec2(ph*23.+3.,th*5.-t*9.));float st=pow(clamp(s1*0.65+s2*0.45,0.,1.),4.2)*smoothstep(2.1,0.25,th)*smoothstep(0.,0.35,th);
 float bow=pow(max(c,0.),8.)*(0.8+0.4*n2(vec2(ph*5.,t*7.)));float core=pow(max(c,0.),60.);
 float I=uHeat;
 vec3 col=mix(vec3(.9,.25,.75),vec3(1.,.48,.16),smoothstep(0.1,0.85,c));col=mix(col,vec3(1.,.9,.7),core);col=mix(col,vec3(.75,.85,1.),smoothstep(0.75,1.,I)*core*0.6);
 float A=I*(bow*0.75+core*1.3*I)+st*I*(0.22+0.55*I)*(0.25+bow);
 A*=0.86+0.14*sin(t*47.+ph*3.);
 gl_FragColor=vec4(col*A,1.);}`}));
  const m=new THREE.Mesh(new THREE.SphereGeometry(1,64,32),mat);m.frustumCulled=false;m.renderOrder=999;m.visible=false;scene.add(m);let lvl=0;
  function update(dt){const target=clamp(Math.log10(Math.max(PH.heat,1)/8e4)/1.8,0,1);lvl+=(target-lvl)*Math.min(1,dt*4);
    m.visible=lvl>0.01;if(!m.visible)return;m.position.copy(camera.position);m.scale.setScalar(Math.max(camera.near*40,1e-4));
    mat.uniforms.uFlow.value.copy(PH.fl);mat.uniforms.uHeat.value=lvl;mat.uniforms.uTime.value+=dt;}
  return{update,off(){lvl=0;m.visible=false;}};})();
const PATH=(()=>{const N=360,g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*3),3));g.setDrawRange(0,0);
  const m=new THREE.LineBasicMaterial({color:0x7fe3ff,transparent:true,opacity:.55,depthWrite:false});const L=new THREE.Line(g,m);L.frustumCulled=false;L.visible=false;scene.add(L);
  const _e=new V3(),_hq=new V3(),_P=new V3(),_Q=new V3(),_x=new V3();
  function update(){const on=CK.on&&PH.active&&PH.rel&&!PH.landedOn;L.visible=!!on;if(!on)return;
    const mu=PH.mu,r=PH.rel,v=PH.rv,rl=r.length();_hq.copy(r).cross(v);const hh=_hq.length();if(hh<1e-9){L.visible=false;return;}
    _e.copy(v).cross(_hq).divideScalar(mu).sub(_x.copy(r).divideScalar(rl));const e=_e.length(),p=hh*hh/mu;
    if(e>1e-6)_P.copy(_e).normalize();else _P.copy(r).normalize();_Q.copy(_hq).normalize().cross(_P);
    const nu0=Math.atan2(r.dot(_Q),r.dot(_P));const lim=e<1?Math.PI*2:Math.acos(-1/e)*0.985;
    const a=g.attributes.position.array;let k=0;const R=PH.DR,ship=CK.posKm,O=PH.Dpos;
    for(let j=0;j<N;j++){const nu=nu0+(e<1?TAU:(lim-Math.abs(nu0)))*j/(N-1);if(e>=1&&Math.abs(nu)>=lim)break;const rr=p/(1+e*Math.cos(nu));if(rr<R||rr>rl*60+R*20)break;
      _x.copy(_P).multiplyScalar(Math.cos(nu)*rr).addScaledVector(_Q,Math.sin(nu)*rr).add(O).sub(ship).divideScalar(KMU);a[k++]=_x.x;a[k++]=_x.y;a[k++]=_x.z;}
    g.setDrawRange(0,k/3);g.attributes.position.needsUpdate=true;m.color.set(PH.heat>2e5?0xffa060:CK.orb&&CK.orb.pe<0?0xff7a7a:0x7fe3ff);}
  return{update,L};})();
function setPhysics(on){CK.phys=on;$('#ckPhys').classList.toggle('on',on);$('#ckOrbit').hidden=!on;$('#ckTw').hidden=!on;CK.twi=0;twLabel();CK.vel.set(0,0,0);CK.pvInit=true;PH.p0.clear();PH.hmax=1e9;CK.orb=null;
  if(on)toast(inSystem()?'Real physics on: gravity moves the ship. You start in a circular orbit; W and S fire the engine.':'Real physics works inside a planetary system. Fly into one and it takes over.',4200);}
const _qT=new THREE.Quaternion(),_m=new THREE.Matrix4();
function cockpitUpdate(dt){
  const k=CK.keys;
  const f=(k.KeyW?1:0)-(k.KeyS?1:0)+CK.throttle,st=(k.KeyD?1:0)-(k.KeyA?1:0),vt=(k.KeyR?1:0)-(k.KeyF?1:0),roll=(k.KeyQ?1:0)-(k.KeyE?1:0);
  const yaw=(k.ArrowLeft?1:0)-(k.ArrowRight?1:0),pitch=(k.ArrowUp?1:0)-(k.ArrowDown?1:0);
  CK.ship.rotateZ(roll*dt*1.1);CK.ship.rotateY(yaw*dt*0.9);CK.ship.rotateX(pitch*dt*0.9);CK.stick.set(lerp(CK.stick.x,-yaw+roll*0.0,0.2),lerp(CK.stick.y,pitch,0.2));
  const sc=speedScale()*((k.ShiftLeft||k.ShiftRight)?6:1);
  const want=new V3(st,vt,-clamp(f,-1,1)).applyQuaternion(CK.ship.quaternion).multiplyScalar(sc);
  if(CK.auto){const T=targetOf();
    if(!T){CK.auto=false;$('#ckAuto').classList.remove('on');}
    else{const to=T.pos.clone().sub(camera.position),d=to.length(),stopD=Math.max(T.R*3,0.02);
      _m.lookAt(camera.position,T.pos,new V3(0,1,0).applyQuaternion(CK.ship.quaternion));_qT.setFromRotationMatrix(_m);CK.ship.quaternion.slerp(_qT,1-Math.exp(-dt*2.2));
      const sp=Math.max(0,Math.min(Math.max(speedScale(),d*0.05)*3,(d-stopD)*1.3,(d-stopD)*0.5/Math.max(dt,1e-3)));want.copy(to.normalize()).multiplyScalar(sp);
      if(d<stopD*1.06){CK.auto=false;$('#ckAuto').classList.remove('on');CK.vel.set(0,0,0);toast('Arrived at '+T.name);}}}
  const phys=CK.phys&&TS&&!CK.auto;if(phys!==PH.active){PH.active=phys;PH.p0.clear();CK.pvInit=true;PH.hmax=1e9;if(!phys){CK.vel.set(0,0,0);CK.orb=null;}}
  if(phys){physicsStep(dt,new V3(st,vt,-clamp(f,-1,1)).applyQuaternion(CK.ship.quaternion));applyTrueScale();camera.position.set(0,0,0);scene.updateMatrixWorld();}
  else{
  if(CK.auto)CK.vel.copy(want);else CK.vel.lerp(want,1-Math.exp(-dt*3));
  if(TS){CK.posKm.addScaledVector(CK.vel,dt*KMU);applyTrueScale();camera.position.set(0,0,0);scene.updateMatrixWorld();}else camera.position.addScaledVector(CK.vel,dt);
  }
  if(!phys&&inSystem()){const nb=nearestBody();if(nb.alt<nb.R*0.0003){const n=camera.position.clone().sub(nb.c).normalize();camera.position.copy(nb.c).addScaledVector(n,nb.R*1.0003);const vn=CK.vel.dot(n);if(vn<0)CK.vel.addScaledVector(n,-vn);}}
  if(TS&&camera.position.lengthSq()>0){CK.posKm.addScaledVector(camera.position,KMU);camera.position.set(0,0,0);applyTrueScale();}
  if(tier==='bh'&&camera.position.length()<1.08){camera.position.setLength(1.08);CK.vel.set(0,0,0);toast('Event horizon ahead: nothing returns from inside');}
  const kh=1-Math.exp(-dt*9);CK.hyS+=(CK.hy-CK.hyS)*kh;CK.hpS+=(CK.hp-CK.hpS)*kh;
  camera.quaternion.copy(CK.ship.quaternion).multiply(headQ());
  // buffeting: the ship shakes with g-load and air drag, hardest in a fiery entry
  if(phys){const sh=Math.min(1,(PH.dragA/9.8)*0.05+Math.max(0,PH.gload-1.2)*0.02+(PH.impact||0)*0.6);PH.impact=Math.max(0,(PH.impact||0)-dt*1.5);
    if(sh>0.002){const t=performance.now()/1000,j=sh*0.012;camera.quaternion.multiply(_pq.setFromEuler(new THREE.Euler(Math.sin(t*37.)*j,Math.sin(t*29.+1.)*j,Math.sin(t*41.+2.)*j*0.6)));}
    PLASMA.update(dt);}
  else PLASMA.off();
  PATH.update();
  camera.updateMatrixWorld();
  CK.vkm=phys&&CK.orb?CK.orb.v:CK.vel.length()*kmPerUnit();
  if(cabin&&cabin.eng){const th=Math.min(1,Math.abs(f)+((k.ShiftLeft||k.ShiftRight)?0.4:0));cabin.eng.gain.setTargetAtTime(th*0.9,audio.ctx.currentTime,0.12);cabin.engF.frequency.setTargetAtTime(110+160*th,audio.ctx.currentTime,0.2);}
}
function drawHUD(){
  const W=innerWidth,H=innerHeight,cx=W/2,cy=H*0.42;hctx.clearRect(0,0,W,H);hctx.shadowColor='rgba(80,255,150,.6)';hctx.shadowBlur=3;
  hctx.strokeStyle='rgba(120,255,170,.55)';hctx.fillStyle='rgba(120,255,170,.6)';hctx.lineWidth=1;hctx.font='600 11px "JetBrains Mono",monospace';
  // reticle at the ship's nose (moves when you look around)
  {_v.copy(camera.position).addScaledVector(shipFwd(),1e3).project(camera);}
  const bx=_v.z<1?(_v.x+1)/2*W:-999,by=(1-_v.y)/2*H;
  hctx.save();hctx.translate(bx-cx,by-cy);
  [[-1,0],[1,0]].forEach(([x])=>{hctx.beginPath();hctx.moveTo(cx+x*10,cy);hctx.lineTo(cx+x*26,cy);hctx.stroke();});hctx.beginPath();hctx.moveTo(cx,cy+6);hctx.lineTo(cx,cy+14);hctx.stroke();
  hctx.beginPath();hctx.arc(cx,cy,1.8,0,TAU);hctx.fill();
  hctx.restore();
  drawFlare(W,H);
  // artificial horizon near a surface
  const nb=CK.near;if(false){const up=camera.position.clone().sub(nb.c).normalize();const fw=new V3(0,0,-1).applyQuaternion(camera.quaternion),rt=new V3(1,0,0).applyQuaternion(camera.quaternion),cu=new V3(0,1,0).applyQuaternion(camera.quaternion);
    const rollA=Math.atan2(rt.dot(up),cu.dot(up)),pitchA=Math.asin(clamp(fw.dot(up),-1,1));const off=pitchA/(camera.fov*DEG)*H;
    hctx.save();hctx.translate(cx,cy+off);hctx.rotate(-rollA);hctx.strokeStyle='rgba(0,210,255,.45)';
    hctx.beginPath();hctx.moveTo(-W*0.32,0);hctx.lineTo(-60,0);hctx.moveTo(60,0);hctx.lineTo(W*0.32,0);hctx.stroke();
    for(let i=-3;i<=3;i++){if(!i)continue;const y=-i*H*0.08;hctx.beginPath();hctx.moveTo(-50,y);hctx.lineTo(50,y);hctx.globalAlpha=.35;hctx.stroke();hctx.globalAlpha=1;hctx.fillText((i*10)+'°',58,y+4);}
    hctx.restore();}
  // velocity vector
  if(CK.vel.lengthSq()>1e-12){_v.copy(camera.position).addScaledVector(CK.vel.clone().normalize(),1e3).project(camera);if(_v.z<1){const x=(_v.x+1)/2*W,y=(1-_v.y)/2*H;hctx.strokeStyle='rgba(255,170,0,.85)';hctx.beginPath();hctx.arc(x,y,6,0,TAU);hctx.moveTo(x-14,y);hctx.lineTo(x-6,y);hctx.moveTo(x+6,y);hctx.lineTo(x+14,y);hctx.moveTo(x,y-6);hctx.lineTo(x,y-12);hctx.stroke();}}
  // target bracket
  const T=targetOf();
  if(T){const dkm=targetDistKm(T);$('#ckTarget').textContent=T.name;$('#ckDist').textContent=fmtDist(dkm);$('#ckEta').textContent=CK.vkm>1e-6?fmtTime(dkm/CK.vkm):'—';
    _v.copy(T.pos).project(camera);const behind=_v.z>1;let x=(_v.x+1)/2*W,y=(1-_v.y)/2*H;
    const onScreen=!behind&&x>W*0.04&&x<W*0.96&&y>H*0.155&&y<H*0.56;
    hctx.strokeStyle='rgba(255,170,0,.95)';hctx.fillStyle='rgba(255,170,0,.95)';
    if(onScreen){const s=14;[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>{hctx.beginPath();hctx.moveTo(x+a*s,y+b*(s-6));hctx.lineTo(x+a*s,y+b*s);hctx.lineTo(x+a*(s-6),y+b*s);hctx.stroke();});hctx.fillText(T.name.toUpperCase()+'  '+fmtDist(dkm),x+20,y-14);}
    else{let dx=x-cx,dy=y-cy;if(behind){dx=-dx;dy=-dy;}const a=Math.atan2(dy,dx),r=Math.min(W,H)*0.3;const ax=clamp(cx+Math.cos(a)*r,W*0.18,W*0.82),ay=clamp(cy+Math.sin(a)*r,H*0.2,H*0.52);
      hctx.save();hctx.translate(ax,ay);hctx.rotate(a);hctx.beginPath();hctx.moveTo(12,0);hctx.lineTo(-6,-8);hctx.lineTo(-6,8);hctx.closePath();hctx.fill();hctx.restore();hctx.fillText(T.name.toUpperCase(),ax+14,ay+4);}}
  else{$('#ckTarget').textContent='No target. Click any object or label.';$('#ckDist').textContent='—';$('#ckEta').textContent='—';}
  $('#ckSpeed').textContent=fmtSpeed(CK.vkm);
  $('#ckSpeedSub').textContent=CK.vkm>=C_KMS?'faster than light (simulation)':CK.vkm>1e-3?fmt(CK.vkm/C_KMS*100,CK.vkm/C_KMS<0.01?4:1)+'% of light speed':' ';
  $('#ckRegion').textContent=tier==='neb'&&NEB?NEB.name:tier==='bh'?BHS[bhKey].name:tier==='universe'?'The Universe':tier==='galaxy'?(galFocus==='mw'?'Milky Way':UGAL[galFocus].G[1]):tier==='neighborhood'?'Nearby Stars':active==='sol'?'Solar System':active+' System';
  if(inSystem()&&nb){$('#ckNear').textContent=nb.b.name;$('#ckAlt').textContent=fmtDist(altKm(nb));}
  else if(tier==='bh'){$('#ckNear').textContent='Event horizon';$('#ckAlt').textContent=fmtDist((camera.position.length()-1)*bhSize(BHS[bhKey].M).rs);}
  else{$('#ckNear').textContent='—';$('#ckAlt').textContent='—';}
}

/* ---------- 3D cockpit interior: its own scene and camera (metres, eye at origin), drawn after the universe ---------- */
const ckScene=new THREE.Scene(),ckCam=new THREE.PerspectiveCamera(50,1,0.02,20);
const ckRig=new THREE.Group();ckScene.add(ckRig);
const ckSun=new THREE.DirectionalLight(0xfff1dc,0.5);ckScene.add(ckSun);ckScene.add(ckSun.target);
const ckShine=new THREE.DirectionalLight(0xffffff,0);ckScene.add(ckShine);ckScene.add(ckShine.target);
const ckOut=new THREE.PointLight(0xffffff,0,3.2,1.4);ckOut.position.set(0,0.24,-1.62);ckScene.add(ckOut); // just outside the panes: lights the window reveals
const ckBounce=new THREE.PointLight(0xffe6c4,0,3,1.5);ckBounce.position.set(0,0.1,-0.75);ckScene.add(ckBounce);
const ckSpill=new THREE.PointLight(0xffffff,0,2.4,1.6);ckSpill.position.set(0,0.22,-0.98);ckScene.add(ckSpill);
const DECKM=[];
const ckFill=new THREE.HemisphereLight(0xcfd9f0,0x30343c,0.10);ckScene.add(ckFill);
const ckCabin=new THREE.PointLight(0xffd9a8,0.07,3,1.6);ckCabin.position.set(0,0.35,-0.25);ckScene.add(ckCabin);
const ckGlow=new THREE.PointLight(0x8fc8ff,0.22,1.3,2);ckGlow.position.set(0,-0.28,-0.72);ckRig.add(ckGlow);
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new THREE.CanvasTexture(c);t.anisotropy=8;return t;}
const R01=rng(4242);
// soft white studio environment for the glossy surfaces
const ckEnv=(()=>{const faces=[];for(let f=0;f<6;f++){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');const gr=g.createLinearGradient(0,0,0,128);
  gr.addColorStop(0,f===2?'#ffffff':'#f4f7fa');gr.addColorStop(1,f===3?'#8f98a6':'#c9d1dc');g.fillStyle=gr;g.fillRect(0,0,128,128);if(f===2){g.fillStyle='#ffffff';g.fillRect(20,50,88,10);}faces.push(c);}
  const t=new THREE.CubeTexture(faces);t.needsUpdate=true;return t;})();
/* ---------- flight deck built from real photographs: the panels of Space Shuttle Columbia (OV-102), photographed by NASA JSC in 2001.
   Every switch panel and the CRT monitor frames are those photographs; only the window frames and glareshield are modelled.
   Metres, eye at the origin looking down -z. If a photograph cannot load, a plain grey panel stands in. ---------- */
function lofted(rows,cols,fn,flip){const pos=[],uv=[],idx=[];for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){const u=i/cols,v=j/rows;const p=fn(u*2-1,v);pos.push(p.x,p.y,p.z);uv.push(u,v);}
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=j*(cols+1)+i,b2=a+1,c=a+cols+1,d=c+1;if(flip)idx.push(a,b2,c,b2,d,c);else idx.push(a,c,b2,b2,c,d);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;}
const rr=(path,x,y,w,h,r)=>{path.moveTo(x+r,y);path.lineTo(x+w-r,y);path.quadraticCurveTo(x+w,y,x+w,y+r);path.lineTo(x+w,y+h-r);path.quadraticCurveTo(x+w,y+h,x+w-r,y+h);path.lineTo(x+r,y+h);path.quadraticCurveTo(x,y+h,x,y+h-r);path.lineTo(x,y+r);path.quadraticCurveTo(x,y,x+r,y);};
const deckLoader=new THREE.TextureLoader();
// the cockpit photos are not needed on the title screen: fetch them once the visitor is in, when the browser is idle
const afterEntry=f=>{const go=()=>(window.requestIdleCallback||setTimeout)(f,{timeout:4000});if(!window.__intro)go();else addEventListener('cosmossian:entered',go,{once:true});};
function photoMat(file,opts){const m=new THREE.MeshStandardMaterial(Object.assign({color:0x5f646c,roughness:0.62,metalness:0.12},opts||{}));DECKM.push(m);
  afterEntry(()=>deckLoader.load('deck/'+file,t=>{t.anisotropy=renderer.capabilities.getMaxAnisotropy();m.map=t;m.color.set(0xffffff);m.emissiveMap=t;m.emissive.set(0x2a3038);m.needsUpdate=true;},undefined,()=>{}));return m;}
const paintGrey=new THREE.MeshStandardMaterial({color:0x3a3f47,roughness:0.75,metalness:0.15,emissive:0x1b1e23,emissiveIntensity:1});
const paintDark=new THREE.MeshStandardMaterial({color:0x24272d,roughness:0.9,metalness:0.05,emissive:0x101216,emissiveIntensity:1});
const hullGrey=new THREE.MeshStandardMaterial({color:0x363b43,roughness:0.82,metalness:0.1,emissive:0x1a1d22,emissiveIntensity:1}); // lit to the same level as the photographed panels
const FRAMEM=[paintGrey,paintDark,hullGrey];
const sealBlack=new THREE.MeshStandardMaterial({color:0x08090b,roughness:0.5,metalness:0.2});
// a photographed panel on a thin metal tray
function photoPanel(parent,file,w,h,x,y,z,rx,ry){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.set(rx||0,ry||0,0,'YXZ');
  const tray=new THREE.Mesh(new THREE.BoxGeometry(w+0.012,h+0.012,0.02),paintGrey);tray.position.z=-0.011;g.add(tray);
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(w,h),photoMat(file)));parent.add(g);return g;}
// window wall: thick frame with black seals around each pane
const WIN_Y0=-0.12,WIN_Y1=0.60;
function windowWall(outer,holes,pos,ry){const sh=new THREE.Shape();rr(sh,outer[0],outer[1],outer[2],outer[3],0.001);
  holes.forEach(([x,y,w,h,r])=>{const p=new THREE.Path();rr(p,x,y,w,h,r);sh.holes.push(p);});
  const D=0.09,m=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:D,bevelEnabled:true,bevelSize:0.014,bevelThickness:0.014,bevelSegments:4,curveSegments:18}),hullGrey);
  holes.forEach(([x,y,w,h,r])=>{[[0.004,D+0.012,0.011]].forEach(([grow,z,rad])=>{const p=new THREE.Path();rr(p,x-grow,y-grow,w+2*grow,h+2*grow,r+grow);
    const pts=p.getSpacedPoints(140).slice(0,-1).map(q=>new V3(q.x,q.y,z));m.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,true),280,rad,10,true),sealBlack));});});
  m.position.copy(pos);m.rotation.y=ry||0;ckRig.add(m);return m;}
const WH=WIN_Y1-WIN_Y0;
windowWall([-1.9,-0.7,3.8,2.2],[[-0.41,WIN_Y0,0.82,WH,0.06],[-1.27,WIN_Y0,0.80,WH,0.06],[0.47,WIN_Y0,0.80,WH,0.06]],new V3(0,0,-1.25),0);
windowWall([-0.75,-0.7,1.5,2.2],[[-0.42,WIN_Y0,0.84,WH,0.07]],new V3(-1.62,0,-0.62),1.02);
windowWall([-0.75,-0.7,1.5,2.2],[[-0.42,WIN_Y0,0.84,WH,0.07]],new V3(1.62,0,-0.62),-1.02);
{const roof=new THREE.Mesh(new THREE.BoxGeometry(4.2,0.06,2.2),paintDark);roof.position.set(0,1.12,-0.4);ckRig.add(roof);}
// window glass: faint dust and glare toward the star
const scratchTex=canvasTex(2048,1024,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);
  for(let i=0;i<900;i++){const x=R01()*w,y=R01()*h,l=10+R01()*90,a=R01()*TAU;g.strokeStyle=`rgba(255,255,255,${0.04+R01()*0.22})`;g.lineWidth=0.6+R01()*0.8;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke();}
  for(let i=0;i<6000;i++){g.fillStyle=`rgba(255,255,255,${0.1+R01()*0.4})`;g.fillRect(R01()*w,R01()*h,R01()*2,R01()*2);}});
const glassMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{uTex:{value:scratchTex},uSun:{value:new V3(0,0,-1)},uSunI:{value:1},uShineC:{value:new THREE.Color(1,1,1)},uShineI:{value:0}},
  vertexShader:`varying vec2 vUv;varying vec3 vDir;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.);vDir=normalize(mv.xyz);gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`uniform sampler2D uTex;uniform vec3 uSun;uniform float uSunI;uniform vec3 uShineC;uniform float uShineI;varying vec2 vUv;varying vec3 vDir;
  void main(){float d=texture2D(uTex,vUv).r;float c=max(dot(normalize(vDir),normalize(uSun)),0.);
   float glare=pow(c,14.)*0.32+pow(c,220.)*1.5;
   float mon=smoothstep(0.42,0.0,vUv.y)*(0.55+0.45*cos((vUv.x-0.5)*18.85));
   vec3 col=vec3(1.,.95,.88)*d*(0.006+glare)*uSunI+vec3(.45,.65,1.)*0.007*mon+uShineC*uShineI*(d*0.035+0.006);
   gl_FragColor=vec4(col,1.);}`});
{const gl=new THREE.Mesh(new THREE.PlaneGeometry(2.5,WH+0.1),glassMat);gl.position.set(0,(WIN_Y0+WIN_Y1)/2,-1.27);ckRig.add(gl);}
// glareshield: dark, slightly arched lip between the windows and the instrument panel
ckRig.add(new THREE.Mesh(lofted(6,40,(x,v)=>new V3(x*1.6,lerp(-0.132,-0.116,v)-0.02*x*x+0.008*Math.sin(v*Math.PI),lerp(-1.17,-0.82,v)+0.10*x*x)),paintDark));
ckRig.add(new THREE.Mesh(lofted(2,40,(x,v)=>new V3(x*1.6,-0.116-0.02*x*x-0.03*v,-0.82+0.10*x*x-0.01*v)),paintDark));
// forward instrument panel
const scrG=new THREE.Group();scrG.position.set(0,-0.335,-0.86);scrG.rotation.x=-0.13;ckRig.add(scrG);
{const base=new THREE.Mesh(new THREE.PlaneGeometry(3.2,0.5),paintGrey);base.position.set(0,-0.045,-0.012);scrG.add(base);}
// centre console keypads (real panel C2), sloping toward the seats under the monitors
{const c2=photoPanel(scrG,'c2.jpg',0.80,0.357,0,-0.118,0.008,0,0);c2.rotation.x=-1.0;c2.children.forEach(ch=>{ch.position.y-=0.1785;});}
// three real CRT monitor frames; the glass of each one shows a live display
const TAB={};const BW=0.391,BH=0.2698,SW=BW*614/852,SH=BH*439/588,GX=BW*(385-426)/852,GY=BH*(294-298.5)/588;
const bezelMat=photoMat('crt_bezel.jpg',{roughness:0.55});
const crtMask=canvasTex(512,366,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.beginPath();rr(g,3,3,w-6,h-6,26);g.closePath();g.fill();});
const crtGlare=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false});
afterEntry(()=>deckLoader.load('deck/crt_glass.jpg',t=>{crtGlare.map=t;crtGlare.opacity=0.2;crtGlare.needsUpdate=true;},undefined,()=>{}));
function tablet(key,x,z,ry){const c=document.createElement('canvas');c.width=1600;c.height=Math.round(1600*SH/SW);const t=new THREE.CanvasTexture(c);t.anisotropy=8;
  const unit=new THREE.Group();unit.position.set(x,0.035,z);unit.rotation.y=ry;
  const box=new THREE.Mesh(new THREE.BoxGeometry(BW,BH,0.03),paintGrey);box.position.z=-0.0152;unit.add(box);
  unit.add(new THREE.Mesh(new THREE.PlaneGeometry(BW,BH),bezelMat));
  const grp=new THREE.Group();grp.position.set(GX,GY,0.0015);unit.add(grp);
  grp.add(new THREE.Mesh(new THREE.PlaneGeometry(SW,SH),new THREE.MeshBasicMaterial({map:t,alphaMap:crtMask,transparent:true,toneMapped:false})));
  const gl=new THREE.Mesh(new THREE.PlaneGeometry(SW,SH),crtGlare);gl.position.z=0.0024;gl.renderOrder=3;grp.add(gl);
  scrG.add(unit);TAB[key]={c,g:c.getContext('2d'),t,grp};}
tablet('L',-(BW+0.014),0.012,0.06);tablet('C',0,0,0);tablet('R',BW+0.014,0.012,-0.06);
// real switch panels either side of the monitors and overhead
photoPanel(scrG,'o1.jpg',0.50,0.257,-0.878,0.03,0.07,0,0.34);
photoPanel(scrG,'o6.jpg',0.355,0.27,0.80,0.035,0.055,0,-0.34);
photoPanel(scrG,'a6.jpg',0.262,0.268,1.115,0.035,0.19,0,-0.62);
photoPanel(scrG,'p57.jpg',0.41,0.27,-1.34,0.03,0.25,0,0.62);
{const oh=new THREE.Group();oh.position.set(0,0.745,-0.975);oh.rotation.x=0.74;ckRig.add(oh);const H=0.33;
 [['cb26.jpg',1024/1292],['o16.jpg',1010/1080],['o8.jpg',1024/836],['p57.jpg',1024/674],['a6.jpg',930/950]].reduce((x,[f,a])=>{const w=H*a;photoPanel(oh,f,w,H,x+w/2,0,0,0,0);return x+w+0.016;},-1.02);
 const back=new THREE.Mesh(new THREE.PlaneGeometry(3.4,0.5),paintGrey);back.position.set(0,0.06,-0.014);oh.add(back);}
// live camera feed (drawn on the right-hand monitor)
const feedRT=new THREE.WebGLRenderTarget(640,360,{format:THREE.RGBAFormat});const feedCam=new THREE.PerspectiveCamera(20,640/360,1e-5,2e5);
const FEED={x:60,y:140,w:900,h:506};
const feedMesh=(()=>{const k=SW/1600,H=TAB.R.c.height;const m=new THREE.Mesh(new THREE.PlaneGeometry(FEED.w*k,FEED.h*k),new THREE.MeshBasicMaterial({map:feedRT.texture,toneMapped:false}));
  m.position.set((FEED.x+FEED.w/2-800)*k,(H/2-(FEED.y+FEED.h/2))*k,0.0012);m.visible=false;TAB.R.grp.add(m);return m;})();
let feedN=0,feedZoom=1;
function renderFeed(){
  const T=CK.on&&tier!=='bh'?targetOf():null;if(!T||T.dly){feedMesh.visible=false;return;}
  feedMesh.visible=true;if((feedN++)%2)return;
  const to=_v.copy(camera.position).sub(T.pos),d=to.length();if(!(d>0))return;to.divideScalar(d);
  // a long lens: the feed camera sits on the line of sight, close enough to the target to resolve it sharply at any range
  const R=Math.max(T.R,1e-9),dv=Math.min(d,R*4.6);
  feedCam.position.copy(T.pos).addScaledVector(to,dv);feedCam.up.set(0,1,0).applyQuaternion(CK.ship.quaternion);feedCam.lookAt(T.pos);
  feedCam.fov=clamp(2*Math.atan(R*1.75/dv)/DEG,2,60);feedCam.near=Math.max(camera.near,dv*1e-4);feedCam.far=camera.far;feedCam.updateProjectionMatrix();feedCam.updateMatrixWorld();
  feedZoom=Math.max(1,(d/dv)*Math.tan(camera.fov*DEG/2)/Math.tan(feedCam.fov*DEG/2));
  const saved=[];if(T.body)shaderMeshes.forEach(m=>{const u=m.mesh.material.uniforms;if(m.body===T.body&&u.uOct&&u.uOct.value<maxOct()){saved.push([u.uOct,u.uOct.value]);u.uOct.value=maxOct();}});
  const rt=renderer.getRenderTarget();renderer.setRenderTarget(feedRT);renderer.render(scene,feedCam);renderer.setRenderTarget(rt);
  saved.forEach(x=>{x[0].value=x[1];});
}
// ---------- tablet interface ----------
const UI={bg0:'#08101e',bg1:'#000000',line:'rgba(111,211,255,.28)',cyan:'#6fd3ff',gold:'#ffb347',white:'#eef4fb',grey:'#8494a8',green:'#5fe0a0'};
function uiBase(g,W,H,title){title=title||'';const gr=g.createRadialGradient(W*0.5,H*0.1,0,W*0.5,H*0.4,W*0.8);gr.addColorStop(0,UI.bg0);gr.addColorStop(1,UI.bg1);g.fillStyle=gr;g.fillRect(0,0,W,H);
  g.font='700 44px Inter,system-ui';g.fillStyle=UI.cyan;g.textAlign='left';g.fillText(title.toUpperCase(),60,82);g.fillStyle=UI.line;g.fillRect(60,108,W-120,3);}
function txt(g,t,x,y,size,col,weight,align,font){g.font=`${weight||500} ${size}px ${font||'Inter,system-ui'}`;g.fillStyle=col;g.textAlign=align||'left';g.fillText(t,x,y);g.textAlign='left';}
function attitude(){const fw=shipFwd(),cu=new V3(0,1,0).applyQuaternion(CK.ship.quaternion),rt=new V3(1,0,0).applyQuaternion(CK.ship.quaternion);
  let up=new V3(0,1,0);if(inSystem()&&CK.near&&CK.near.alt<CK.near.R*20)up=camera.position.clone().sub(CK.near.c).normalize();
  let north=new V3(0,1,0).sub(up.clone().multiplyScalar(up.y));if(north.lengthSq()<1e-6)north.set(0,0,-1);north.normalize();const east=new V3().crossVectors(north,up);
  const pitch=Math.asin(clamp(fw.dot(up),-1,1)),roll=Math.atan2(rt.dot(up),cu.dot(up));let hdg=Math.atan2(fw.dot(east),fw.dot(north))/DEG;if(hdg<0)hdg+=360;return{pitch,roll,hdg};}
const BOOT=[['Flight','MAIN BUS A ........ ON','GUIDANCE ........... ALIGN','ENGINES ............ READY','FLIGHT CONTROL ..... GO'],['Navigation','STAR TRACKER ....... LOCK','EPHEMERIS .......... LOADED','TARGETING .......... READY','NAV ................ GO'],['Camera','OPTICS ............. COOL','GIMBAL ............. FREE','VIDEO LINK ......... UP','CAMERA ............. GO']];
function drawBoot(){const p=clamp(CK.boot/0.6,0,1);['L','C','R'].forEach((k,j)=>{const {g,c,t}=TAB[k],W=c.width,H=c.height;g.fillStyle='#000';g.fillRect(0,0,W,H);
  txt(g,'COSMOSSIAN · '+BOOT[j][0].toUpperCase(),70,130,54,UI.cyan,700,'left','"JetBrains Mono",monospace');
  const n=Math.floor(p*5);for(let i=1;i<=Math.min(n,4);i++)txt(g,BOOT[j][i],70,250+i*110,56,i===4?UI.green:UI.white,500,'left','"JetBrains Mono",monospace');
  if(n<4&&Math.floor(performance.now()/180)%2)g.fillRect(70,250+(n+1)*110-44,34,52);t.needsUpdate=true;});}
function drawPanel(T,dkm){if(CK.boot<0.6){drawBoot();return;}const att=attitude(),nb=CK.near;
  // left: flight — one big number, one bar, attitude ring
  {const {g,c,t}=TAB.L,W=c.width,H=c.height;uiBase(g,W,H,'Flight');
   const sp=fmtSpeed(CK.vkm).split(' ');g.shadowColor='rgba(111,211,255,.7)';g.shadowBlur=24;txt(g,sp[0],60,300,190,UI.white,300);const sw=g.measureText(sp[0]).width;g.shadowBlur=0;txt(g,sp.slice(1).join(' '),80+sw,300,70,UI.cyan,500);
   txt(g,CK.phys&&CK.orb&&PH.active?'relative to '+CK.orb.name:CK.vkm>=C_KMS?'faster than light':fmt(CK.vkm/C_KMS*100,CK.vkm/C_KMS<0.01?3:1)+'% of c',64,390,54,UI.grey);
   const th=clamp(CK.throttle,-1,1),bw=W*0.5,x0=64+bw/2;g.fillStyle='rgba(255,255,255,.1)';g.fillRect(64,470,bw,18);g.fillStyle=th<0?'#ff7a7a':UI.gold;g.fillRect(th<0?x0+th*bw/2:x0,470,Math.abs(th)*bw/2,18);g.fillStyle=UI.white;g.fillRect(x0-2,456,4,46);
   txt(g,'THR '+Math.round(th*100)+'%   '+warpTxt(CK.warp),64,560,50,UI.white,500);
   const O=CK.phys&&CK.orb&&PH.active?CK.orb:null;
   if(O){const km=x=>isFinite(x)?fmtDist(Math.max(x,0)):'escape';
     txt(g,(O.landed?'on the surface of ':'orbiting ')+O.name,64,650,50,UI.white,500);
     if(O.landed){txt(g,'at rest · fire the engine upward to lift off',64,722,44,UI.cyan,500);txt(g,'GRAVITY '+fmt(O.g*1000,O.g*1000<1?3:2)+' m/s²',64,790,42,UI.grey,400);}
     else{txt(g,'LOW '+(O.pe<0?'impact':km(O.pe))+'   HIGH '+km(O.ap),64,722,48,O.pe<0?'#ff7a7a':UI.cyan,500);
     txt(g,'PERIOD '+(isFinite(O.T)?fmtTime(O.T):'none')+'   GRAVITY '+fmt(O.g*1000,O.g*1000<1?3:2)+' m/s²',64,790,42,UI.grey,400);}
     txt(g,'G-LOAD '+fmt(O.gl||0,O.gl<10?2:0)+' g'+(O.rho>0?'   AIR '+(O.rho<0.001?O.rho.toExponential(1):fmt(O.rho,3))+' kg/m³':''),64,858,42,(O.gl||0)>6?'#ff7a7a':UI.grey,400);
     if(O.heat>2e4)txt(g,'HEATING '+(O.heat>=1e6?fmt(O.heat/1e6,1)+' MW/m²':fmt(O.heat/1e3,0)+' kW/m²')+(O.heat>2e6?'  ·  DANGER':''),64,920,44,O.heat>2e6?'#ff7a7a':UI.gold,600);
     txt(g,'REAL PHYSICS · TIME ×'+fmt(Math.round(CK.twEff||1)),64,H-60,54,UI.green,700);}
   else txt(g,CK.auto?'AUTOPILOT':CK.phys?'REAL PHYSICS (in a system)':'MANUAL',64,H-60,58,CK.auto?UI.gold:UI.grey,700);
   const cx=W-290,cy=H/2+60,r=230;g.save();g.beginPath();g.arc(cx,cy,r,0,TAU);g.clip();g.translate(cx,cy);g.rotate(-att.roll);const off=att.pitch/DEG*4;
   const sk=g.createLinearGradient(0,-r+off,0,off);sk.addColorStop(0,'rgba(30,80,170,.6)');sk.addColorStop(1,'rgba(90,160,240,.4)');g.fillStyle=sk;g.fillRect(-r*2,-r*2+off,r*4,r*2);
   g.fillStyle='rgba(90,55,30,.5)';g.fillRect(-r*2,off,r*4,r*2);g.strokeStyle=UI.white;g.lineWidth=5;g.beginPath();g.moveTo(-r*2,off);g.lineTo(r*2,off);g.stroke();g.restore();
   g.strokeStyle=UI.cyan;g.lineWidth=5;g.beginPath();g.arc(cx,cy,r,0,TAU);g.stroke();g.strokeStyle=UI.gold;g.lineWidth=10;g.beginPath();g.moveTo(cx-120,cy);g.lineTo(cx-36,cy);g.moveTo(cx+36,cy);g.lineTo(cx+120,cy);g.stroke();
   txt(g,String(Math.round(att.hdg)).padStart(3,'0')+'°',cx,cy-r-30,56,UI.white,500,'center','"JetBrains Mono",monospace');t.needsUpdate=true;}
  drawNav(T,dkm);
  // right: live target camera when something is selected, otherwise where you are in big type
  {const {g,c,t}=TAB.R,W=c.width,H=c.height;const feed=feedMesh.visible&&T;uiBase(g,W,H,feed?'Target camera':'Position');
   const region=$('#ckRegion').textContent||'—',near=inSystem()&&nb?nb.b.name:tier==='bh'?'Event horizon':'',altT=inSystem()&&nb?fmtDist(altKm(nb)):tier==='bh'?$('#ckAlt').textContent:'';
   if(feed){g.fillStyle='#000';g.fillRect(FEED.x,FEED.y,FEED.w,FEED.h);g.strokeStyle=UI.line;g.lineWidth=4;g.strokeRect(FEED.x-3,FEED.y-3,FEED.w+6,FEED.h+6);
     const x=FEED.x+FEED.w+44,mw=W-x-50;let fs=64;g.font=`600 ${fs}px Inter,system-ui`;while(fs>30&&g.measureText(T.name).width>mw){fs-=4;g.font=`600 ${fs}px Inter,system-ui`;}
     txt(g,T.name,x,FEED.y+60,fs,UI.gold,600);txt(g,fmtDist(dkm),x,FEED.y+150,58,UI.white,300);txt(g,'distance',x,FEED.y+200,36,UI.grey);
     txt(g,'×'+fmt(feedZoom,feedZoom<10?1:0),x,FEED.y+320,58,UI.cyan,300);txt(g,'zoom',x,FEED.y+370,36,UI.grey);
     txt(g,'LIVE',x,FEED.y+FEED.h-8,40,UI.green,700);
     txt(g,region,60,H-190,64,UI.white,500);
     txt(g,near?'near '+near+'  ·  '+altT:'',60,H-116,46,UI.grey,400);
     txt(g,TS?'TRUE SCALE':'ATLAS SCALE',60,H-44,44,TS?UI.green:UI.grey,700);txt(g,$('#epoch').textContent,W-60,H-44,44,UI.white,400,'right','"JetBrains Mono",monospace');
   }else{
     txt(g,region,60,200,82,UI.white,500);
     if(near){txt(g,'near '+near,60,290,58,UI.grey,400);txt(g,altT,60,400,110,UI.cyan,300);txt(g,'altitude',60,460,44,UI.grey);}
     txt(g,'Select a target to open the camera',60,H-240,44,UI.grey,400);
     txt(g,TS?'TRUE SCALE':'ATLAS SCALE',60,H-150,52,TS?UI.green:UI.grey,700);
     txt(g,$('#epoch').textContent,60,H-70,50,UI.white,400,'left','"JetBrains Mono",monospace');}
   t.needsUpdate=true;}
}

/* ---------- interactive navigation map (centre screen) ----------
   A top-down chart centred on the ship. Scroll over the screen (or tap + / −) to zoom from a moon's neighbourhood out to
   every catalogued star system; tap a name tag to select it, then Autopilot flies or jumps there. */
const NAV={h:0,hs:0,tags:[],btn:[],stars:null,MINH:2e4,MAXH:3.2e4*LY_KM};
function navStars(){if(NAV.stars)return NAV.stars;const o=[{n:'Sun',x:0,y:0,ly:0,L:1,c:'#ffe9a8'}];
  STARS.forEach(q=>{const d=catDir(q[1]*15,q[2]);o.push({n:q[0],x:d.x*q[3],y:d.z*q[3],ly:q[3],L:+q[5]||0.01,c:SPEC_COL[q[4][0]]||'#fff',cur:1});});
  catList.forEach(c=>{if(c.ly)o.push({n:c.name,x:c.dir.x*c.ly,y:c.dir.z*c.ly,ly:c.ly,L:c.L||1,c:SPEC_COL[c.letter]||'#fff',pl:c.pl.length});});
  return NAV.stars=o;}
function navHome(){const me=active==='sol'?'Sun':active;return navStars().find(q=>q.n===me)||navStars()[0];}
function navFit(){let m=0;sysBodies().forEach(b=>{if(b.kind!=='moon')m=Math.max(m,bodyKm(b).length());});return clamp(Math.max(m*1.25,CK.posKm.length()*1.2),1e6,0.02*LY_KM);}
function navZoom(f){if(!NAV.h)NAV.h=navFit();NAV.h=clamp(NAV.h*f,NAV.MINH,NAV.MAXH);}
function drawNav(T,dkm){const {g,c,t}=TAB.C,W=c.width,H=c.height;uiBase(g,W,H,'Navigation');
  if(tier==='neb'&&NEB){NAV.tags=[];NAV.btn=[];txt(g,NEB.name,60,210,84,UI.gold,500);txt(g,NEB.cls,60,290,50,UI.grey,400);const r=camera.position.length();txt(g,r<1?'INSIDE THE CLOUD':fmt(r,1)+' × its radius from the centre',60,430,64,UI.white,300);
    txt(g,'Fly freely: W forward, drag to steer.',60,H-170,46,UI.cyan,500);txt(g,'Exit the cockpit, then Esc, to leave the nebula.',60,H-100,42,UI.grey,400);if(NAV.big){const nb=$('#nbCanvas');if(nb.width!==W){nb.width=W;nb.height=H;}nb.getContext('2d').drawImage(c,0,0);}t.needsUpdate=true;return;}
  if(!NAV.h){NAV.h=NAV.hs=navFit();}NAV.hs=Math.exp(lerp(Math.log(NAV.hs||NAV.h),Math.log(NAV.h),0.55));const h=NAV.hs;
  g.shadowColor='rgba(255,179,71,.5)';g.shadowBlur=T?14:0;let fs=T?76:60;const nm=T?T.name:'Tap a name to select';g.font=`500 ${fs}px Inter,system-ui`;while(fs>40&&g.measureText(nm).width>W*0.52){fs-=4;g.font=`500 ${fs}px Inter,system-ui`;}
  txt(g,nm,60,196,fs,T?UI.gold:UI.grey,500);g.shadowBlur=0;
  if(T){txt(g,fmtDist(dkm),W-60,150,58,UI.white,300,'right');txt(g,T.dly?'AUTOPILOT = JUMP':CK.vkm>1e-6?'ETA '+fmtTime(dkm/CK.vkm):'AUTOPILOT READY',W-60,206,40,UI.cyan,600,'right');}
  const X0=40,Y0=240,X1=W-40,Y1=H-40,cx=(X0+X1)/2,cy=(Y0+Y1)/2,R=(Y1-Y0)/2,k=R/h;
  g.save();g.beginPath();g.rect(X0,Y0,X1-X0,Y1-Y0);g.clip();g.fillStyle='rgba(2,6,14,.75)';g.fillRect(X0,Y0,X1-X0,Y1-Y0);
  // range rings with a readable scale
  const dec=Math.pow(10,Math.floor(Math.log10(h))),step=h/dec>=5?dec*2:h/dec>=2?dec:dec/2;
  for(let r=step,i=0;r<h*2.2&&i<8;r+=step,i++){g.strokeStyle='rgba(111,211,255,.16)';g.lineWidth=2;g.beginPath();g.arc(cx,cy,r*k,0,TAU);g.stroke();
    if(r*k<R*1.02)txt(g,fmtDist(r),cx+6,cy-r*k-8,30,'rgba(111,211,255,.6)',500,'left','"JetBrains Mono",monospace');}
  const items=[];const selKey=selected?selected.key:null;
  const sysOn=h<0.2*LY_KM;
  if(sysOn){const star=sysBodies()[0];
    sysBodies().forEach(b=>{const p=bodyKm(b),x=cx+(p.x-CK.posKm.x)*k,y=cy+(p.z-CK.posKm.z)*k;
      if(b.kind==='moon'){const pp=bodyKm(b.parent),rr=Math.hypot(p.x-pp.x,p.z-pp.z)*k;if(rr<26)return;
        g.strokeStyle='rgba(255,255,255,.10)';g.lineWidth=2;g.beginPath();g.arc(cx+(pp.x-CK.posKm.x)*k,cy+(pp.z-CK.posKm.z)*k,rr,0,TAU);g.stroke();}
      else if(b!==star){const rr=Math.hypot(p.x,p.z)*k;if(rr>30&&rr<2e5){g.strokeStyle='rgba(255,255,255,.13)';g.lineWidth=2;g.beginPath();g.arc(cx-CK.posKm.x*k,cy-CK.posKm.z*k,rr,0,TAU);g.stroke();}}
      const disc=clamp(b.Rkm*k,b.kind==='star'?13:b.kind==='moon'?6:9,R*3);
      items.push({x,y,r:disc,n:b.name,c:b.kind==='star'?'#ffe9a8':(b.color||'#9fd8ff'),pr:b.kind==='star'?3:b.kind==='moon'?1:2,pick:{type:'body',key:b.key},sel:selected&&selected.type==='body'&&selKey===b.key});});}
  if(h>0.02*LY_KM){const home=navHome(),kl=k*LY_KM,a=clamp((h/LY_KM-0.02)/0.1,0,1);g.globalAlpha=a;
    if(!sysOn)items.push({x:cx,y:cy,r:10,n:home.n,c:home.c,pr:5,pick:{type:'body',key:sysBodies()[0].key},sel:false});
    navStars().forEach(q=>{if(q===home)return;const x=cx+(q.x-home.x)*kl,y=cy+(q.y-home.y)*kl;if(x<X0-20||x>X1+20||y<Y0-20||y>Y1+20)return;
      const d=Math.hypot(q.x-home.x,q.y-home.y);
      items.push({x,y,r:q.cur?9:6,n:q.n,c:q.c,pr:(q.cur?1.2:0.6)-d/(h/LY_KM)*0.8+(q.n==='Sun'?2:0),pick:{type:STAR_OBJ[q.n]?'star':'cat',key:q.n},sel:selected&&(selected.type==='star'||selected.type==='cat')&&selKey===q.n,star:1});});}
  // dots first, then name tags for as many as fit without overlapping (selected and biggest first)
  items.forEach(q=>{if(q.x<X0-q.r||q.x>X1+q.r||q.y<Y0-q.r||q.y>Y1+q.r){q.off=1;return;}g.shadowColor=q.c;g.shadowBlur=q.sel?26:12;g.fillStyle=q.c;g.beginPath();g.arc(q.x,q.y,Math.min(q.r,R*3),0,TAU);g.fill();g.shadowBlur=0;});
  g.globalAlpha=1;NAV.tags=[];const placed=[];
  // every world of the system gets its name: where names would collide they fan out around the dot on a thin leader line
  const DIRS=[[1,0],[-1,0],[0,-1],[0,1],[.71,-.71],[.71,.71],[-.71,-.71],[-.71,.71],[.92,-.38],[.92,.38],[-.92,-.38],[-.92,.38],[.38,-.92],[.38,.92],[-.38,-.92],[-.38,.92]];
  const hit=b=>placed.some(p=>b.x0<p.x1+5&&b.x1>p.x0-5&&b.y0<p.y1+3&&b.y1>p.y0-3);
  let nStar=0;items.filter(q=>!q.off).sort((a,b)=>(b.sel?99:b.pr)-(a.sel?99:a.pr)).forEach(q=>{if(q.star&&nStar>=46)return;
    g.font='600 34px Inter,system-ui';const w=g.measureText(q.n).width+44,hh=48,rr=Math.min(q.r,60);let box=null,lead=false;
    const radii=q.star?[0]:[0,46,92,140,190,245,305,370,440];
    for(let ri=0;ri<radii.length&&!box;ri++){const R2=radii[ri];for(let di=0;di<(ri===0?2:DIRS.length)&&!box;di++){const d=DIRS[di],off=rr+10+R2;
        const ccx=q.x+d[0]*(off+w/2),ccy=q.y+d[1]*(off+hh/2),b={x0:ccx-w/2,y0:ccy-hh/2,x1:ccx+w/2,y1:ccy+hh/2};
        if(b.x0<X0+6||b.x1>X1-112||b.y0<Y0+6||b.y1>Y1-62)continue;if(hit(b))continue;box=b;lead=R2>0;}}
    if(!box){if(!q.sel)return;box={x0:q.x+rr+10,y0:q.y-hh/2,x1:q.x+rr+10+w,y1:q.y+hh/2};}
    placed.push(box);if(q.star)nStar++;const bx=box.x0,by=box.y0;
    if(lead){const ex=clamp(q.x,box.x0,box.x1),ey=clamp(q.y,box.y0,box.y1);g.strokeStyle=q.sel?'rgba(255,179,71,.8)':'rgba(111,211,255,.5)';g.lineWidth=2;g.beginPath();g.moveTo(q.x,q.y);g.lineTo(ex,ey);g.stroke();}
    g.fillStyle=q.sel?'rgba(60,40,10,.92)':'rgba(10,22,40,.9)';g.strokeStyle=q.sel?UI.gold:'rgba(111,211,255,.45)';g.lineWidth=q.sel?4:2;g.beginPath();g.rect(bx,by,w,hh);g.fill();g.stroke();
    g.fillStyle=q.c;g.beginPath();g.arc(bx+16,by+hh/2,6,0,TAU);g.fill();txt(g,q.n,bx+30,by+35,34,q.sel?UI.gold:UI.white,600);
    NAV.tags.push(lead?{x0:bx-8,y0:by-8,x1:box.x1+8,y1:box.y1+8,pick:q.pick}:{x0:Math.min(bx,q.x-rr)-8,y0:by-10,x1:Math.max(box.x1,q.x+rr)+8,y1:by+hh+10,pick:q.pick});
    if(q.sel){g.strokeStyle='rgba(255,179,71,.75)';g.lineWidth=4;g.setLineDash([14,12]);g.beginPath();g.moveTo(cx,cy);g.lineTo(q.x,q.y);g.stroke();g.setLineDash([]);g.beginPath();g.arc(q.x,q.y,rr+12,0,TAU);g.stroke();}});
  // the ship: always at the centre, arrow shows where the nose points
  {const f=new V3(0,0,-1).applyQuaternion(CK.ship.quaternion),a=Math.atan2(f.x,-f.z);g.save();g.translate(cx,cy);g.rotate(a);g.fillStyle=UI.white;g.shadowColor='#fff';g.shadowBlur=14;g.beginPath();g.moveTo(0,-30);g.lineTo(-20,22);g.lineTo(0,10);g.lineTo(20,22);g.closePath();g.fill();g.restore();}
  g.restore();g.strokeStyle=UI.line;g.lineWidth=3;g.strokeRect(X0,Y0,X1-X0,Y1-Y0);
  // zoom keys and the current scale
  NAV.btn=[{x0:X1-104,y0:Y0+16,x1:X1-16,y1:Y0+104,f:0.5,l:'+'},{x0:X1-104,y0:Y0+116,x1:X1-16,y1:Y0+204,f:2,l:'−'},{x0:X1-104,y0:Y0+216,x1:X1-16,y1:Y0+304,f:0,l:'◎'},{x0:X1-104,y0:Y0+316,x1:X1-16,y1:Y0+404,f:-1,l:NAV.big?'×':'⤢'}];
  NAV.btn.forEach(b=>{g.fillStyle='rgba(10,22,40,.9)';g.strokeStyle='rgba(111,211,255,.55)';g.lineWidth=3;g.beginPath();g.rect(b.x0,b.y0,88,88);g.fill();g.stroke();txt(g,b.l,b.x0+44,b.y0+64,b.l==='◎'?52:64,UI.cyan,500,'center');});
  txt(g,(h<0.2*LY_KM?(active==='sol'?'SOLAR SYSTEM':active.toUpperCase()+' SYSTEM'):h<300*LY_KM?'NEARBY STARS':'STAR SYSTEMS OF THE MILKY WAY')+'  ·  '+fmtDist(h*2)+' across',X0+18,Y1-18,32,UI.grey,600,'left','"JetBrains Mono",monospace');
  t.needsUpdate=true;
  if(NAV.big){const nb=$('#nbCanvas');if(nb.width!==W){nb.width=W;nb.height=H;}nb.getContext('2d').drawImage(c,0,0);}}
// pointer on the centre screen: where on its glass (canvas pixels) is the cursor, if anywhere
const _navRay=new THREE.Raycaster(),_navV=new THREE.Vector2();
function navHit(e){if(!CK.on||!TAB.C||CK.boot<0.6)return null;_navV.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);_navRay.setFromCamera(_navV,ckCam);
  const hit=_navRay.intersectObject(TAB.C.grp.children[0],false)[0];if(!hit||!hit.uv)return null;return{x:hit.uv.x*TAB.C.c.width,y:(1-hit.uv.y)*TAB.C.c.height};}
function navBig(on){NAV.big=on;$('#navBig').hidden=!on;mfdT=1;}
function navClick(p,big){const b=NAV.btn.find(b=>p.x>=b.x0&&p.x<=b.x1&&p.y>=b.y0&&p.y<=b.y1);if(b){if(b.f<0)navBig(!NAV.big);else if(b.f)navZoom(b.f);else NAV.h=navFit();mfdT=1;return;}
  const tg=NAV.tags.find(q=>p.x>=q.x0&&p.x<=q.x1&&p.y>=q.y0&&p.y<=q.y1);if(tg){select(tg.pick);CK.auto=false;$('#ckAuto').classList.remove('on');mfdT=1;return;}
  if(!big)navBig(true);} // a tap on the small screen that misses a name opens the map full size
(function(){const nb=$('#nbCanvas');if(!nb)return;const at=e=>{const r=nb.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*nb.width,y:(e.clientY-r.top)/r.height*nb.height};};
  nb.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();navClick(at(e),true);});
  nb.addEventListener('wheel',e=>{e.preventDefault();e.stopPropagation();navZoom(Math.exp(clamp(e.deltaY,-300,300)*0.0022));mfdT=1;},{passive:false});
  $('#nbClose').addEventListener('click',()=>navBig(false));
  $('#nbAuto').addEventListener('click',()=>{$('#ckAuto').click();navBig(false);});
  $('#navBig').addEventListener('pointerdown',e=>{if(e.target.id==='navBig')navBig(false);});
  addEventListener('keydown',e=>{if(NAV.big&&e.key==='Escape'){e.stopPropagation();e.preventDefault();navBig(false);}},true);})();
function ckJumpTo(name){if(fading)return;toast('Jumping to the '+(name==='Sun'?'Solar System':name+' system'));fadeTo(()=>{enterSystemOf(name);CK.goto='*';NAV.h=0;});}
function radarPoints(){const T=targetOf();const out=[];
  if(inSystem())sysBodies().forEach(b=>out.push({p:b.pivot.getWorldPosition(new V3()),t:T&&T.body===b}));
  else if(tier==='neighborhood'){Object.values(STAR_OBJ).forEach(o=>out.push({p:o.position,t:false}));}
  else if(tier==='galaxy'&&inMW()){Object.values(GAL.objs).forEach(o=>out.push({p:o.sp.position,t:false}));out.push({p:new V3(),t:false});}
  else if(tier==='universe'){Object.values(UGAL).forEach(u=>out.push({p:u.grp.position,t:false}));}
  if(T)out.push({p:T.pos,t:true});return out.slice(0,120);}
// real shadows in the cabin: starlight and world-shine enter only through the panes, so the window posts and the
// glareshield throw shadows across the instrument panel and console that move as the ship turns
let ckShadowOK=false;
function ckShadowInit(){if(ckShadowOK)return;ckShadowOK=true;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  [[ckSun,quality==='ultra'?4096:2048,1.6],[ckShine,1024,5]].forEach(([L,sz,rad])=>{L.castShadow=true;L.shadow.mapSize.set(sz,sz);const c=L.shadow.camera;c.left=-2.6;c.right=2.6;c.top=2.2;c.bottom=-2.2;c.near=0.5;c.far=11;c.updateProjectionMatrix();L.shadow.bias=-0.0012;L.shadow.normalBias=0.012;L.shadow.radius=rad;});
  ckRig.traverse(o=>{if(!o.isMesh||!o.material||!o.material.isMeshStandardMaterial||o.material.transparent)return;o.castShadow=true;o.receiveShadow=true;o.material.needsUpdate=true;});}
let mfdT=0;
const _accPrev=new V3(),_sway=new V3();
function cockpitRender(dt){
  ckCam.aspect=camera.aspect;ckCam.fov=camera.fov;ckCam.updateProjectionMatrix();ckCam.quaternion.identity();
  let sun=null,I=0.55;const inv=CK.ship.quaternion.clone().invert();
  if(inSystem()){const st=active==='sol'?SUN:exoStar;sun=st.pivot.getWorldPosition(new V3()).sub(camera.position);const dist=sun.length();
    if(TS){const dAU=Math.max(dist*KMU/AU_KM,1e-6),L=st===SUN?1:st.starData?Math.max(+st.starData[5]||1e-4,1e-6):Math.pow(Math.max(st.Rsun||1,0.01),3.5);I=clamp(1.1*Math.pow(L/(dAU*dAU),0.35),0.06,3);}
    else I=clamp(2.2*Math.pow(9/Math.max(dist,0.5),0.7),0.25,3);}
  else if(tier==='neighborhood'){sun=new V3().sub(camera.position);I=0.5;}
  else if(tier==='galaxy'||tier==='universe'){sun=new V3().sub(camera.position);I=0.35;}
  else if(tier==='neb'){sun=new V3().sub(camera.position);I=0.5;}
  else if(tier==='bh'){sun=new V3(0,-0.3,0).sub(camera.position);I=1.2*(BHS[bhKey]?Math.max(BHS[bhKey].disk,0.15):0.3);}
  const sd=(sun&&sun.lengthSq()>0?sun:new V3(0,0,-1)).normalize().applyQuaternion(inv);
  let sunIn=sstep(-0.15,0.45,-sd.z);{const nb=inSystem()?CK.near:null; // a world between you and the star puts the cabin in its shadow
    if(nb&&nb.b.kind!=='star'&&sun){const bd=nb.c.clone().sub(camera.position),bl=bd.length(),sl=sun.length();if(bl<sl){const sep=bd.normalize().angleTo(sun.clone().normalize()),ar=Math.asin(Math.min(1,nb.R/Math.max(bl,1e-9)));sunIn*=sstep(ar*0.92,ar*1.05,sep);}}}
  CK.sunIn=sunIn;CK.sunI=I;ckSun.position.copy(sd).multiplyScalar(5);ckSun.target.position.set(0,0,0);ckSun.intensity=Math.min(I,2.4)*1.25*sunIn;ckBounce.intensity=Math.min(I,2)*0.16*sunIn*sstep(0.05,0.6,sd.y+0.25); // sunlight that got in bounces around the cabin
  glassMat.uniforms.uSun.value.copy(sd);glassMat.uniforms.uSunI.value=I*sunIn;
  const acc=CK.vel.clone().applyQuaternion(inv);const da=acc.clone().sub(_accPrev).divideScalar(Math.max(dt,1e-3));_accPrev.copy(acc);
  const sc=Math.max(speedScale(),1e-6);_sway.lerp(da.divideScalar(sc).multiplyScalar(-0.004).clampLength(0,0.02),1-Math.exp(-dt*4));
  ckRig.position.copy(_sway);{const k=clamp(Math.abs(CK.throttle)*0.5+((CK.keys.ShiftLeft||CK.keys.ShiftRight)?0.6:0)+(CK.auto?0.25:0),0,1)*0.0016;if(k>0)ckRig.position.add(new V3((Math.random()-0.5)*k,(Math.random()-0.5)*k,(Math.random()-0.5)*k*0.5));}
  // power-up: panels and screens come alive over the first seconds
  CK.boot=Math.min(1,(CK.boot||0)+dt/3.2);{const b=sstep(0.05,1,CK.boot),fl=CK.boot<0.5?0.75+0.25*Math.sin(performance.now()/40):1;
    DECKM.forEach(m=>{m.emissiveIntensity=0.8*b;});FRAMEM.forEach(m=>{m.emissiveIntensity=0.8*b;});ckGlow.intensity=0.17*b*fl;ckFill.intensity=0.02+0.06*b;ckCabin.intensity=0.035*b;
    Object.values(TAB).forEach(o=>o.grp.children[0].material.color.setScalar(clamp(CK.boot*4,0,1)*fl));feedMesh.material.color.setScalar(CK.boot<0.6?0:1);}
  // light from the nearest world: only its sunlit face shines, scaled by how much sky it fills, how reflective it is and how much sunlight reaches it
  {let I2=0;const nb=inSystem()?CK.near:null;if(nb&&nb.b.kind!=='star'&&sun){const bd=nb.c.clone().sub(camera.position),d=bd.length(),ang=Math.asin(Math.min(1,nb.R/Math.max(d,1e-9)));
      const st=active==='sol'?SUN:exoStar,sp=st.pivot.getWorldPosition(new V3());const toSun=sp.sub(nb.c).normalize(),toShip=bd.clone().negate().normalize(),lit=(1+toSun.dot(toShip))/2;
      const alb=ALBEDO[nb.b.key]||0.3,ds=bd.clone().normalize().applyQuaternion(inv),front=sstep(-0.2,0.5,-ds.z);
      I2=clamp(ang*1.7,0,1.5)*lit*lit*(0.3+alb)*clamp(I,0.1,2)*front;
      const col=new THREE.Color(nb.b.color||'#ffffff').lerp(new THREE.Color(0xffffff),0.35);ckShine.color.copy(col);ckOut.color.copy(col);ckSpill.color.copy(col);glassMat.uniforms.uShineC.value.copy(col);
      ckShine.position.copy(ds).multiplyScalar(5);ckOut.position.set(ds.x*0.9,0.24+ds.y*0.5,-1.62);}
    const e=Math.min(1,dt*3);CK.shine=(CK.shine||0)+(I2-(CK.shine||0))*e;const b=sstep(0.05,1,CK.boot)*0+1;
    ckShine.intensity=CK.shine*1.1;ckOut.intensity=CK.shine*6;ckSpill.intensity=CK.shine*1.0;glassMat.uniforms.uShineI.value=CK.shine;}
  if(tier==='neb'&&NEB){const k=clamp(1.3-camera.position.length()*0.45,0.08,1),e=Math.min(1,dt*3);CK.shine=(CK.shine||0)+(k*0.55-(CK.shine||0))*e;const cc=new THREE.Color(NEB.P.a[0],NEB.P.a[1],NEB.P.a[2]).lerp(new THREE.Color(NEB.P.b[0],NEB.P.b[1],NEB.P.b[2]),clamp(1-camera.position.length(),0,0.7));
    ckShine.color.copy(cc);ckOut.color.copy(cc);ckSpill.color.copy(cc);ckShine.position.copy(camera.position).negate().normalize().applyQuaternion(inv).multiplyScalar(5);ckOut.position.set(0,0.24,-1.62);ckShine.intensity=CK.shine*0.6;ckOut.intensity=CK.shine*3;ckSpill.intensity=CK.shine*0.7;glassMat.uniforms.uShineC.value.copy(cc);glassMat.uniforms.uShineI.value=CK.shine;}
  mfdT+=dt;if(mfdT>(NAV.big?0.04:0.1)){mfdT=0;const T=targetOf();drawPanel(T,T?targetDistKm(T):0);}
  ckShadowInit();
  renderer.autoClear=false;renderer.clearDepth();renderer.render(ckScene,ckCam);renderer.autoClear=true;
}

function drawFlare(W,H){
  if(!inSystem()||!TS)return;const st=active==='sol'?SUN:exoStar;if(!st)return;
  st.pivot.getWorldPosition(_w);_v.copy(_w).project(camera);if(_v.z>1)return;
  const sx=(_v.x+1)/2*W,sy=(1-_v.y)/2*H;if(sx<-W*0.3||sx>W*1.3||sy<-H*0.3||sy>H*1.3)return;
  const k=clamp((CK.sunI||0)*(CK.sunIn||0)*0.5,0,1.2);if(k<0.02)return;
  hctx.save();hctx.globalCompositeOperation='lighter';hctx.shadowBlur=0;const r=Math.min(W,H)*(0.25+0.3*k);
  const g=hctx.createRadialGradient(sx,sy,0,sx,sy,r);g.addColorStop(0,`rgba(255,250,244,${0.22*k})`);g.addColorStop(0.35,`rgba(255,250,244,${0.06*k})`);g.addColorStop(1,'rgba(255,250,244,0)');hctx.fillStyle=g;hctx.fillRect(sx-r,sy-r,r*2,r*2);
  hctx.restore();}


await yieldUI();
