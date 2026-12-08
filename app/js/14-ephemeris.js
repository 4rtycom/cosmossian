/* ================= EPHEMERIS ================= */
LOADER.stage('Computing planet positions');
// Where a moon really is, as seen from its planet: the angle along its orbit (as the moon code counts it) and the height above the orbit plane.
// The Moon comes from the lunar theory, in the plane of Earth's orbit; Jupiter's four large moons from their own theory, in Jupiter's equator plane.
// the Moon and Jupiter's moons are asked for several times per frame (positions, then shadows): worked out once per moment
const AEF={jd:NaN,t:null,gm:null,jm:null};const aeFrame=jd=>{if(AEF.jd!==jd){AEF.t=aeTime(jd);AEF.gm=AE.GeoMoon(AEF.t);AEF.jm=AE.JupiterMoons(AEF.t);AEF.jd=jd;}return AEF;};
function moonTrue(m,jd){if(!AE)return null;try{const F=aeFrame(jd);let v;
    if(m.key==='moon')v=F.gm;else if(m.parent&&m.parent.key==='jupiter'&&/^(io|europa|ganymede|callisto)$/.test(m.key))v=F.jm[m.key];else return null;
    eqjToScene(v.x,v.y,v.z,_mv);if(m.parentObj===m.parent.tilt)_mv.applyQuaternion(_mq.copy(m.parent.tilt.quaternion).invert());
    const r=_mv.length()||1;return{a:Math.atan2(-_mv.z,_mv.x),lat:Math.asin(clamp(_mv.y/r,-1,1)),au:r};}catch(e){return null;}}
// Real eclipses, for the bodies whose true positions are known: the Moon's shadow on Earth, Earth's shadow on the Moon, the four large
// moons' shadows on Jupiter and Jupiter's shadow on them. Each body gets, in the scene's directions and with its own radius as 1,
// where the Sun is and which bodies can cover it; the shaders do the rest (cl_sunC). True distances are used, not the drawn ones.
const ECL={on:false,jd:0};const R_SUN_KM=695700;
function updateEclipses(jd){if(!AE||!solar.visible){if(ECL.on){ECL.on=false;for(const k in bodies)if(bodies[k].ecl)bodies[k].ecl.n=0;}return;}
  ECL.on=true;ECL.jd=jd;try{const t=aeTime(jd),K=AU_KM;
    const set=(b,sun,occ,tint)=>{const e=b.ecl||(b.ecl={sun:new THREE.Vector4(),occ:[0,1,2,3].map(()=>new THREE.Vector4()),n:0,tint:new V3()});const s=K/b.Rkm;
      eqjToScene(sun.x*s,sun.y*s,sun.z*s,_mv);e.sun.set(_mv.x,_mv.y,_mv.z,R_SUN_KM/b.Rkm);
      occ.forEach((o,i)=>{eqjToScene(o[0].x*s,o[0].y*s,o[0].z*s,_mv);e.occ[i].set(_mv.x,_mv.y,_mv.z,o[1]/b.Rkm);});e.n=occ.length;e.tint.set(tint[0],tint[1],tint[2]);};
    const neg=v=>({x:-v.x,y:-v.y,z:-v.z}),sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z});
    const F=aeFrame(jd),gs=AE.GeoVector('Sun',t,true),gm=F.gm,E=bodies.earth,M=bodies.moon; // the Sun where it is seen (its light takes 8 minutes)
    set(E,gs,[[gm,M.Rkm]],[0,0,0]);
    set(M,sub(gs,gm),[[neg(gm),E.Rkm*1.02]],[0.20,0.045,0.018]); // Earth's air makes its shadow about 2% wider, and lets a little red light through
    const hj=AE.HelioVector('Jupiter',t),jm=F.jm,J=bodies.jupiter,ks=['io','europa','ganymede','callisto'];
    set(J,neg(hj),ks.map(k=>[jm[k],bodies[k].Rkm]),[0,0,0]);
    ks.forEach(k=>set(bodies[k],sub(neg(hj),jm[k]),[[neg(jm[k]),J.Rkm]],[0,0,0]));
  }catch(e){}}
// Earth's axis slowly circles (once in 26,000 years) and nods. Star positions here are for the year 2000; this turns Earth's own frame
// (its pole, and the direction its rotation angle is counted from) to where it is on the given date, so places on the ground face the right stars.
const _ex=new V3(),_ey=new V3(),_ez=new V3(),_em=new THREE.Matrix4();
function earthFrame(jd,q){if(!AE)return false;try{const t=aeTime(jd),R=AE.Rotation_EQD_EQJ(t),a=AE.RotateVector(R,new AE.Vector(1,0,0,t)),b=AE.RotateVector(R,new AE.Vector(0,0,1,t)),c=AE.RotateVector(R,new AE.Vector(0,-1,0,t));
    eqjToScene(a.x,a.y,a.z,_ex);eqjToScene(b.x,b.y,b.z,_ey);eqjToScene(c.x,c.y,c.z,_ez);q.setFromRotationMatrix(_em.makeBasis(_ex,_ey,_ez));return true;}catch(e){return false;}}
function jdNow(){return Date.now()/86400000+2440587.5;}
function elements(b,jd){const T=(jd-2451545)/36525;const e=b.el.map((v,i)=>v+b.rt[i]*T);return{a:e[0],e:e[1],I:e[2]*DEG,L:e[3]*DEG,w:e[4]*DEG,O:e[5]*DEG};}
function keplerXYZ(el,E){
  const xp=el.a*(Math.cos(E)-el.e),yp=el.a*Math.sqrt(1-el.e*el.e)*Math.sin(E);
  const om=el.w-el.O,cO=Math.cos(el.O),sO=Math.sin(el.O),co=Math.cos(om),so=Math.sin(om),cI=Math.cos(el.I),sI=Math.sin(el.I);
  return{x:(co*cO-so*sO*cI)*xp+(-so*cO-co*sO*cI)*yp,y:(co*sO+so*cO*cI)*xp+(-so*sO+co*cO*cI)*yp,z:(so*sI)*xp+(co*sI)*yp};
}
function helio(b,jd){
  const el=elements(b,jd);
  if(AE&&AE_BODY[b.key]){try{const v=AE.HelioVector(AE_BODY[b.key],aeTime(jd)); // equatorial J2000, in AU; turned into the ecliptic frame the scene uses
    const h={x:v.x,y:v.y*COSE+v.z*SINE,z:-v.y*SINE+v.z*COSE};h.r=Math.hypot(h.x,h.y,h.z);h.a=el.a;return h;}catch(e){}}let M=(el.L-el.w)%TAU;if(M>Math.PI)M-=TAU;if(M<-Math.PI)M+=TAU;
  let E=M+el.e*Math.sin(M);for(let i=0;i<8;i++)E-=(E-el.e*Math.sin(E)-M)/(1-el.e*Math.cos(E));
  const h=keplerXYZ(el,E);h.r=Math.hypot(h.x,h.y,h.z);h.a=el.a;return h;
}

await yieldUI();
