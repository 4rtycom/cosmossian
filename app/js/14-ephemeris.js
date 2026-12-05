/* ================= EPHEMERIS ================= */
function jdNow(){return Date.now()/86400000+2440587.5;}
function elements(b,jd){const T=(jd-2451545)/36525;const e=b.el.map((v,i)=>v+b.rt[i]*T);return{a:e[0],e:e[1],I:e[2]*DEG,L:e[3]*DEG,w:e[4]*DEG,O:e[5]*DEG};}
function keplerXYZ(el,E){
  const xp=el.a*(Math.cos(E)-el.e),yp=el.a*Math.sqrt(1-el.e*el.e)*Math.sin(E);
  const om=el.w-el.O,cO=Math.cos(el.O),sO=Math.sin(el.O),co=Math.cos(om),so=Math.sin(om),cI=Math.cos(el.I),sI=Math.sin(el.I);
  return{x:(co*cO-so*sO*cI)*xp+(-so*cO-co*sO*cI)*yp,y:(co*sO+so*cO*cI)*xp+(-so*sO+co*cO*cI)*yp,z:(so*sI)*xp+(co*sI)*yp};
}
function helio(b,jd){
  const el=elements(b,jd);let M=(el.L-el.w)%TAU;if(M>Math.PI)M-=TAU;if(M<-Math.PI)M+=TAU;
  let E=M+el.e*Math.sin(M);for(let i=0;i<8;i++)E-=(E-el.e*Math.sin(E)-M)/(1-el.e*Math.cos(E));
  const h=keplerXYZ(el,E);h.r=Math.hypot(h.x,h.y,h.z);h.a=el.a;return h;
}

await yieldUI();
