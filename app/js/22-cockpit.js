/* ================= COCKPIT MODE =================
   First-person flight at every scale. Speed adapts to the nearest object (fast in empty space, gentle near a surface);
   physical speed and distance are recovered by inverting each tier's display scale. */
LOADER.stage('Fitting the cockpit');
const CK={warp:0,posKm:new V3(),on:false,vel:new V3(),throttle:0,keys:{},auto:false,handoff:0,near:null,vkm:0,shown:false,ship:new THREE.Object3D(),hy:0,hp:0,hyS:0,hpS:0,stick:new THREE.Vector2()};
const headQ=()=>new THREE.Quaternion().setFromEuler(new THREE.Euler(CK.hpS,CK.hyS,0,'YXZ'));
const shipFwd=()=>new V3(0,0,-1).applyQuaternion(CK.ship.quaternion);
const hud=$('#hud'),hctx=hud.getContext('2d'),warpC=$('#warp'),wctx=warpC.getContext('2d');let warpT=0;
const LY_KM=9.4607e12,C_KMS=299792.458;
function hudSize(){const d=Math.min(devicePixelRatio||1,2);[hud,warpC].forEach(c=>{c.width=innerWidth*d;c.height=innerHeight*d;});hctx.setTransform(d,0,0,d,0,0);wctx.setTransform(d,0,0,d,0,0);}
addEventListener('resize',hudSize);
function sysBodies(){return active==='sol'?[SUN,...planetList,...moonList]:[exoStar,...exoBodies,...exoComps].filter(Boolean);}
const _ws=new V3();const bR=b=>b.mesh.getWorldScale(_ws).x;
function nearestBody(){let best=null;sysBodies().forEach(b=>{b.pivot.getWorldPosition(_w);const R=bR(b);const alt=camera.position.distanceTo(_w)-R;if(!best||alt/R<best.alt/best.R)best={b,alt,c:_w.clone(),R};});return best;}
const inSystem=()=>tier==='solar'||tier==='exo'||tier==='surface';
function speedScale(){
  const W=Math.pow(10,CK.warp||0);
  if(inSystem()){const nb=CK.near=nearestBody();return clamp(nb.alt*0.9,nb.R*0.0004,TS?1e7:60)*W;}
  if(tier==='bh')return clamp((camera.position.length()-1)*0.6,0.02,40)*W;
  if(tier==='neb')return clamp(camera.position.length()*0.35+0.05,0.05,1.5)*W;
  return ({neighborhood:18,galaxy:140,universe:160}[tier]||20)*W;}
// km per display unit at the camera (radial derivative of each tier's distance mapping)
function kmPerUnit(){
  const r=camera.position.length();
  if(TS)return KMU;
  if(inSystem()&&CK.near){const nb=CK.near,local=nb.b.Rkm/nb.R;
    if(active!=='sol')return local;
    const rd=Math.max(r,0.5),global=(5/3)/9*Math.pow(rd/9,2/3)*AU_KM;const w=clamp((nb.alt/nb.R-5)/25,0,1);return Math.exp(lerp(Math.log(local),Math.log(global),w));}
  if(tier==='neighborhood')return Math.LN10/20*Math.pow(10,r/20)*LY_KM;
  if(tier==='galaxy')return 100*LY_KM;
  if(tier==='universe')return 0.02*Math.LN10/150*Math.pow(10,r/150)*1e6*LY_KM;
  if(tier==='bh'&&BHS[bhKey])return bhSize(BHS[bhKey].M).rs;
  if(tier==='neb')return 5*LY_KM;
  return 1;}
function physOf(p){const r=p.length(),d=r?p.clone().divideScalar(r):p.clone();
  if(tier==='neighborhood')return d.multiplyScalar((Math.pow(10,r/20)-1)*LY_KM);
  if(tier==='universe')return d.multiplyScalar(0.02*(Math.pow(10,r/150)-1)*1e6*LY_KM);
  if(tier==='galaxy')return p.clone().multiplyScalar(100*LY_KM);
  if(tier==='bh'&&BHS[bhKey])return p.clone().multiplyScalar(bhSize(BHS[bhKey].M).rs);
  if(tier==='neb')return p.clone().multiplyScalar(5*LY_KM);
  return d.multiplyScalar(Math.pow(Math.max(r,1e-6)/9,5/3)*AU_KM);}
function altKm(nb){if(TS)return Math.max(nb.alt*KMU,0);if(active==='sol'&&nb.alt>nb.R*30)return Math.max(physOf(camera.position).distanceTo(physOf(nb.c))-nb.b.Rkm,0);return nb.alt/nb.R*nb.b.Rkm;}
function fmtDist(km){if(km<1e6)return fmt(km,km<10?2:0)+' km';if(km<0.05*LY_KM){const au=km/AU_KM;return au<0.1?fmt(km/1e6,1)+' M km':fmt(au,au<10?2:0)+' AU';}const ly=km/LY_KM;return ly<1e3?fmt(ly,ly<10?2:0)+' ly':ly<1e6?fmt(ly/1e3,1)+' kly':ly<1e9?fmt(ly/1e6,1)+' Mly':fmt(ly/1e9,2)+' Gly';}
function fmtSpeed(v){if(v<0.5)return fmt(v*1000,0)+' m/s';if(v<1e5)return fmt(v,v<10?2:0)+' km/s';const c=v/C_KMS;return c<1e6?fmt(c,c<10?2:0)+' × c':fmt(v/LY_KM,1)+' ly/s';}
function fmtTime(sec){if(!isFinite(sec))return '—';if(sec<90)return fmt(sec,0)+' s';if(sec<5400)return fmt(sec/60,0)+' min';if(sec<172800)return fmt(sec/3600,1)+' h';if(sec<3.15e8)return fmt(sec/86400,0)+' days';return fmt(sec/3.156e7,0)+' years';}
function targetOf(){const s=selected;if(!s)return null;
  if(s.type==='sb'){if(!(inSystem()&&active==='sol'&&sbPts.visible))return null;const P=sbGeo.attributes.position.array,i=s.key;return{pos:new V3(P[i*3],P[i*3+1],P[i*3+2]),R:TS?Math.max(SB[i][9],1)/KMU*3:0.05,name:sbName(SB[i])};}
  if(s.type==='shower')return null;
  if(s.type==='body'&&bodies[s.key]){const b=bodies[s.key];if(!(inSystem()&&b.sys===active))return null;return{pos:b.pivot.getWorldPosition(new V3()),R:bR(b),Rkm:b.Rkm,name:b.name,body:b};}
  if((s.type==='star'||s.type==='cat')&&inSystem()){const sp=skyPick.find(o=>o.userData.pick.key===s.key);if(sp)return{pos:sp.getWorldPosition(new V3()),R:0.001,name:s.key,dly:sp.userData.dly};}
  if((s.type==='star'||s.type==='cat')&&inSystem()){const q=navStars().find(o=>o.n===s.key),hm=navHome();if(q&&q!==hm){const d=new V3(q.x-hm.x,0,q.y-hm.y),ly=d.length();const c0=q.n==='Sun'?null:(STARS.find(z=>z[0]===q.n)?catDir(STARS.find(z=>z[0]===q.n)[1]*15,STARS.find(z=>z[0]===q.n)[2]):CAT[q.n]&&CAT[q.n].dir);
      const full=c0?c0.clone().multiplyScalar(q.ly):new V3();const hd=hm.n==='Sun'?new V3():(STARS.find(z=>z[0]===hm.n)?catDir(STARS.find(z=>z[0]===hm.n)[1]*15,STARS.find(z=>z[0]===hm.n)[2]).multiplyScalar(hm.ly):CAT[hm.n]?CAT[hm.n].dir.clone().multiplyScalar(hm.ly):new V3());
      const rel=full.sub(hd),dl=Math.max(rel.length(),1e-6);return{pos:camera.position.clone().addScaledVector(rel.normalize().applyQuaternion(SKYQ),5e6),R:0.001,name:s.key,dly:dl};}}
  if(s.type==='star'&&tier==='neighborhood')return{pos:STAR_OBJ[s.key].position.clone(),R:0.6,name:s.key};
  if(s.type==='cat'&&tier==='neighborhood'&&CAT[s.key].pos)return{pos:CAT[s.key].pos.clone(),R:0.5,name:s.key};
  if(s.type==='mwo'&&inMW())return{pos:GAL.objs[s.key].sp.position.clone(),R:2,name:GAL.objs[s.key].o[1]};
  if(s.type==='gal'&&inMW())return s.key==='sgra'?{pos:new V3(),R:6,name:'Sagittarius A*'}:{pos:GAL.sunMarker.position.clone(),R:4,name:'Sun'};
  if(s.type==='ugal'&&tier==='universe'){const u=UGAL[s.key];return{pos:u.grp.position.clone(),R:u.S,name:u.G[1]};}
  if(s.type==='ucl'&&tier==='universe'&&s.key!=='cmb'){const u=UCL[s.key];return{pos:u.o.position.clone(),R:Math.max(u.S,4),name:u.c[1]};}
  if(s.type==='bh'&&tier==='bh')return{pos:new V3(),R:2.6,name:BHS[s.key].name};
  return null;}
function targetDistKm(T){if(T.dly)return T.dly*LY_KM;if(TS)return Math.max(camera.position.distanceTo(T.pos)-T.R,0)*KMU;const d=camera.position.distanceTo(T.pos);
  if(inSystem()&&T.body&&(d<T.R*30||active!=='sol'))return Math.max(d-T.R,0)/T.R*T.Rkm;
  return Math.max(physOf(T.pos).distanceTo(physOf(camera.position))-(tier==='neighborhood'||tier==='universe'?0:0),0);}
await yieldUI();
