/* ================= ONE SHOT FROM THE SKY TO A GALAXY =================
   Choosing "fly there" on a galaxy in a star system's sky no longer cuts to another view. The view turns to the galaxy and magnifies it
   under a long exposure until its glow fills a good part of the screen. Then the Cosmic view takes over from exactly that picture: its
   camera stands on the line from the Milky Way to the galaxy, at the distance where the galaxy's model looks as large as the glow did,
   rolled so north points the same way, and the last frame of the sky dissolves into it. From there the camera flies in and the roll
   eases away. The galaxies with a known tilt and position angle (DSO_SHAPE) are turned to show the Milky Way the face they really show.
   The two views are still separate scenes with their own distance scales: this is a matched hand-over, not one continuous space. */
// turn each modelled galaxy to its real attitude as seen from here: disk tilted by its inclination, long axis at its position angle
(()=>{const idOf=G=>{const m=/(?:Messier |\bM)\s?(\d+)/.exec(G[1]),n=/NGC (\d+)/.exec(G[1]);return /Andromeda/.test(G[1])?'M 31':/Triangulum/.test(G[1])?'M 33':m?'M '+m[1]:n?'NGC '+n[1]:null;};
  const Y=new V3(0,1,0),l=new V3(),N=new V3(),E=new V3(),a=new V3(),b=new V3(),n=new V3(),z=new V3(),M=new THREE.Matrix4();
  Object.keys(UGAL).forEach(k=>{const u=UGAL[k],G=u.G,sh=DSO_SHAPE[idOf(G)];if(!sh||k==='mw'||k==='m104'||k==='ngc5866'||G[3]==='elliptical')return;
    l.copy(u.grp.position).normalize();N.copy(Y).addScaledVector(l,-l.y).normalize();const ra=Math.atan2(-l.z,l.x);E.set(-Math.sin(ra),0,-Math.cos(ra));
    const pa=sh[1]*DEG,q=clamp(sh[0],0.2,1),inc=Math.acos(Math.sqrt((q*q-0.04)/0.96)); // a disk one fifth as thick as wide, seen as an ellipse of axis ratio q
    a.copy(N).multiplyScalar(Math.cos(pa)).addScaledVector(E,Math.sin(pa));b.copy(E).multiplyScalar(Math.cos(pa)).addScaledVector(N,-Math.sin(pa));
    n.copy(l).multiplyScalar(-Math.cos(inc)).addScaledVector(b,Math.sin(inc));z.crossVectors(a,n);
    u.grp.quaternion.setFromRotationMatrix(M.makeBasis(a,n,z));u.real=true;});})();
{const cv=document.createElement('canvas');cv.id='xfade';cv.setAttribute('aria-hidden','true');cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;opacity:0;display:none';
  const fd=$('#fade');fd.parentNode.insertBefore(cv,fd);SKYF.cv=cv;}
// where "north" points on screen at a spot on the sky, as an angle: from the spot to a point half a degree north of it
const _sfA=new V3(),_sfB=new V3();
function skyfNorthAngle(pA,pB){_sfA.copy(pA).project(camera);_sfB.copy(pB).project(camera);return Math.atan2((_sfB.y-_sfA.y)*innerHeight,(_sfB.x-_sfA.x)*innerWidth);}
function skyFlyTo(key){if(SKYF.on||fading||CK.on||!SKY.ready||!SKY.on||(tier!=='solar'&&tier!=='exo')||!UGAL[key]||matchMedia('(prefers-reduced-motion:reduce)').matches)return false;
  const idx=SKY.dso.findIndex(o=>dsoGalaxy(o)===key);if(idx<0)return false;const o=SKY.dso[idx],sizeDeg=Math.max(o[7]||6,3)/60,dir=catDir(o[0],o[1]).applyQuaternion(SKYQ);
  // the camera always looks at the point it circles. Put that point in empty space ahead of the camera, toward the galaxy, so that the view
  // swings round to the galaxy from where the camera already is, with no planet or Sun in the middle of the picture
  C.focus=null;C.ground=false;C.flight=null;freeLimits();C.fixed.copy(camera.position).addScaledVector(camera.getWorldDirection(_sfA),C.alt);C.gFixed.copy(camera.position).addScaledVector(dir,C.alt);
  {const th=Math.atan2(-dir.x,-dir.z);C.gTh=C.th+Math.atan2(Math.sin(th-C.th),Math.cos(th-C.th));C.gPh=clamp(Math.acos(clamp(-dir.y,-1,1)),0.03,Math.PI-0.03);}
  select({type:'dso',key:idx});applyTierUI();
  Object.assign(SKYF,{on:true,stage:0,key,o,t0:performance.now(),size:sizeDeg*DEG,fov:clamp(sizeDeg*2.1,1.5,20),dir});
  toast('Flying to '+dsoName(o),2600);return true;}
function skyfEnd(){SKYF.on=false;SKYF.stage=0;SKYF.capture=false;}
// each frame, before drawing
function skyfTick(now,dt){if(!SKYF.on)return;
  if(SKYF.stage===0){if(!SKY.on||CK.on||fading){skyfEnd();return;}
    const el=(now-SKYF.t0)/1000,aim=camera.getWorldDirection(_sfA).angleTo(SKYF.dir)/DEG;
    // ready when the galaxy is centred and the magnification has arrived (or after 6 seconds, whatever the view shows)
    if((aim<camera.fov*0.04&&Math.abs(camera.fov-SKYF.fov)<SKYF.fov*0.04&&el>1.2)||el>6)SKYF.capture=true;return;}
  if(SKYF.stage===1){if(tier!=='universe'){skyfEnd();return;}const u=UGAL[SKYF.key],t=clamp((now-SKYF.t1)/7000,0,1),e=t*t*(3-2*t);
    C.gAlt=Math.exp(lerp(Math.log(SKYF.d0),Math.log(SKYF.d1),e));C.alt=C.gAlt;SKYF.rollNow=SKYF.roll*(1-clamp((now-SKYF.t1)/4000,0,1))**2;
    if(t>=1){SKYF.rollNow=0;skyfEnd();}}}
// each frame, after drawing: take the picture of the sky and hand over to the Cosmic view under it
function skyfAfterFrame(){if(!SKYF.capture)return;SKYF.capture=false;const cv=SKYF.cv,src=renderer.domElement,u=UGAL[SKYF.key],o=SKYF.o;
  try{cv.width=Math.max(2,src.width>>1);cv.height=Math.max(2,src.height>>1);cv.getContext('2d').drawImage(src,0,0,cv.width,cv.height);cv.style.transition='none';cv.style.display='block';cv.style.opacity='1';}catch(e){}
  // the picture to match: how much of the screen the galaxy fills, and where north points
  const frac=Math.tan(SKYF.size/2)/Math.tan(camera.fov*DEG/2),R=SKY.R*realSky.scale.x;
  const a1=skyfNorthAngle(_v.copy(SKYF.dir).multiplyScalar(R).add(camera.position),catDir(o[0],Math.min(o[1]+0.5,89.9)).applyQuaternion(SKYQ).multiplyScalar(R).add(camera.position));
  enterUniverse(false);setSkyZoom(0,true);camera.fov=50;camera.updateProjectionMatrix();
  const P=u.grp.position,rad=P.clone().normalize().negate(); // the camera stands between the Milky Way and the galaxy, looking outward at it
  // measured on screen: the model looks about 1.5 S wide, and the glow about 0.84 of the catalogue size
  SKYF.d0=clamp(0.9*u.S/(frac*Math.tan(25*DEG)),u.S*1.6,P.length()*0.98);SKYF.d1=Math.max(u.S*4.4,C.minAlt*1.2);if(SKYF.d1>SKYF.d0)SKYF.d1=SKYF.d0;
  C.fixed.copy(P);C.gFixed.copy(P);C.alt=C.gAlt=SKYF.d0;C.ph=C.gPh=clamp(Math.acos(clamp(rad.y,-1,1)),0.03,Math.PI-0.03);C.th=C.gTh=Math.atan2(rad.x,rad.z);
  select({type:'ugal',key:SKYF.key});applyTierUI();SKYF.rollNow=0;updateCamera(0);camera.updateMatrixWorld();
  // roll the new camera until north points where it did in the sky picture
  const north=catDir(o[0],Math.min(o[1]+0.5,89.9)).multiplyScalar(P.length()),a2=skyfNorthAngle(P,north);let d=a1-a2;d=Math.atan2(Math.sin(d),Math.cos(d));
  camera.rotateZ(d);camera.updateMatrixWorld();const a3=skyfNorthAngle(P,north);const off=Math.atan2(Math.sin(a1-a3),Math.cos(a1-a3));
  SKYF.roll=Math.abs(off)<Math.abs(d)*0.5+0.02?d:-d;SKYF.rollNow=SKYF.roll;SKYF.stage=1;SKYF.t1=performance.now();
  requestAnimationFrame(()=>requestAnimationFrame(()=>{cv.style.transition='opacity 1.3s ease';cv.style.opacity='0';setTimeout(()=>{cv.style.display='none';},1400);}));}
