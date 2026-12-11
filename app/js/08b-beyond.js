/* ---------- Beyond our horizon: zooming out past the observable Universe, without end ----------
   The round edge of the Cosmic view is our horizon: light from farther away has not had time to reach us. It is not the edge of
   space. Space is flat as far as we can measure (Planck), and the Universe looks the same in every direction and, as far as we can
   tell, everywhere (the cosmological principle). So beyond our horizon there should be more of the same: galaxies in every direction,
   which nobody here will ever see. Keep zooming out past the edge and this view shows that, as a model and never as an observation.
   If space does close on itself, it must be very large: its radius of curvature is above 42 Gpc (99%), so it holds at least 251
   Hubble spheres (Vardanyan, Trotta & Silk 2011). It may well be infinite.
   How it is drawn: BEY.k counts powers of ten past the normal view (k = 2: the view is 100 times wider). The space beyond is one
   cloud of galaxy groups drawn at sizes ten times apart. As you zoom out, a copy fades before it shrinks to a crowded ball in
   the middle, the next larger one fades in around you, and each copy leaves a hole where the smaller one sits: a zoom that can
   go on forever. At these sizes single galaxies are far below a pixel; each dot stands for a whole region of them. */
const smoothstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const BEY={UF:{value:1},faded:false,k:0,gk:0,on:false,layers:[],R0:0,hudK:-1,glow:null,lbl:null};
(()=>{const DU=matchMedia('(pointer:fine)').matches&&!matchMedia('(pointer:coarse)').matches,N=DU?70000:22000,R=rng(4242);
  const gs=()=>{let u=0,v=0;while(!u)u=R();while(!v)v=R();return Math.sqrt(-2*Math.log(u))*Math.cos(TAU*v);};
  const pos=new Float32Array(N*3),col=new Float32Array(N*3),siz=new Float32Array(N);
  // half of them evenly spread, half in loose clumps: the Universe is smooth on these scales, with a faint grain
  const cl=[];for(let i=0;i<900;i++)cl.push([R()*2-1,R()*2-1,R()*2-1,0.01+0.04*R()]);
  for(let i=0;i<N;i++){let x,y,z;if(R()<0.5){x=R()*2-1;y=R()*2-1;z=R()*2-1;}else{const c=cl[(R()*cl.length)|0];x=clamp(c[0]+gs()*c[3],-1,1);y=clamp(c[1]+gs()*c[3],-1,1);z=clamp(c[2]+gs()*c[3],-1,1);}
    pos.set([x,y,z],i*3);const q=R(),k=0.25+0.75*q*q*q,w=R();col.set(w<0.25?[0.62*k,0.72*k,1.0*k]:[1.0*k,0.86*k,0.68*k],i*3);siz[i]=0.8+R()*1.2;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('aColor',new THREE.BufferAttribute(col,3));g.setAttribute('aSize',new THREE.BufferAttribute(siz,1));
  for(let i=0;i<4;i++){
    const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
      uniforms:{uA:{value:0},uHole:{value:0},uSphere:{value:0},uPR:{value:1}},
      vertexShader:`attribute vec3 aColor;attribute float aSize;uniform float uA,uHole,uSphere,uPR;varying vec3 vC;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){vec3 p=position;float a=uA;
 float c=max(abs(p.x),max(abs(p.y),abs(p.z)));a*=mix(1.,smoothstep(0.085,0.11,c),uHole);  // where the next smaller copy is drawn
 a*=mix(1.,smoothstep(0.31,0.345,length(p))*(1.+2.2*smoothstep(0.75,0.34,length(p))),uSphere); // our observable Universe, and denser right round it                                     // our own observable Universe
 vC=aColor*a;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=a>0.002?aSize*uPR*1.6:0.;
#include <logdepthbuf_vertex>
}`,
      fragmentShader:`varying vec3 vC;
#include <logdepthbuf_pars_fragment>
void main(){
#include <logdepthbuf_fragment>
vec2 d=gl_PointCoord-.5;float r=dot(d,d)*4.;if(r>1.)discard;gl_FragColor=vec4(vC*(1.-r)*(1.-r),1.);}`});
    m.extensions={fragDepth:true};const p=new THREE.Points(g,m);p.frustumCulled=false;p.visible=false;p.renderOrder=-2;scene.add(p);BEY.layers.push(p);}
  // our horizon seen from far away: a small glow where the observable Universe sits
  const gm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uA:{value:0},uPR:{value:1},uSz:{value:26}},
    vertexShader:`uniform float uA,uPR,uSz;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=uA>0.002?uSz*uPR:0.;
#include <logdepthbuf_vertex>
}`,
    fragmentShader:`uniform float uA;
#include <logdepthbuf_pars_fragment>
void main(){
#include <logdepthbuf_fragment>
float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float c=exp(-r*r*5.);gl_FragColor=vec4(vec3(1.,.88,.74)*c*uA,1.);}`});
  gm.extensions={fragDepth:true};const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0],3));
  BEY.glow=new THREE.Points(gg,gm);BEY.glow.frustumCulled=false;BEY.glow.visible=false;scene.add(BEY.glow);
  BEY.R0=ugalScale(46500);
  const lo=new THREE.Object3D();scene.add(lo);BEY.lbl=addLabel('Our observable Universe · you are here',lo,'ring',()=>tier==='universe'&&BEY.k>0.8,'','structures');BEY.lbl.bey=true;
})();
// the mouse wheel, pinch and zoom buttons: past the widest normal view, zooming out goes on beyond the horizon
function beyondZoom(f){if(tier!=='universe')return false;
  if(f>1&&C.gAlt>=C.maxAlt*0.999){BEY.gk+=Math.log10(f)*1.6;return true;}
  if(f<1&&BEY.gk>0){BEY.gk=Math.max(0,BEY.gk+Math.log10(f)*1.6);return true;}
  return false;}
function beyondWords(ly){const u=[[1e33,'decillion'],[1e30,'nonillion'],[1e27,'octillion'],[1e24,'septillion'],[1e21,'sextillion'],[1e18,'quintillion'],[1e15,'quadrillion'],[1e12,'trillion'],[1e9,'billion']];
  if(ly>=1e36){const e=Math.floor(Math.log10(ly));return (ly/Math.pow(10,e)).toFixed(1)+' × 10'+String(e).replace(/./g,c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[c])+' light-years';}
  for(const[v,w]of u)if(ly>=v){const x=ly/v;return (x<10?x.toFixed(1):Math.round(x))+' '+w+' light-years';}return Math.round(ly)+' light-years';}
function beyondTick(dt){
  if(tier!=='universe'){if(BEY.k||BEY.gk||BEY.on){BEY.k=BEY.gk=0;BEY.on=false;universe.scale.setScalar(1);BEY.layers.forEach(l=>l.visible=false);BEY.glow.visible=false;}return;}
  BEY.k+=(BEY.gk-BEY.k)*Math.min(1,dt*6);if(Math.abs(BEY.k-BEY.gk)<1e-4)BEY.k=BEY.gk;const k=BEY.k;
  if(k>0.02){C.gFixed.multiplyScalar(Math.max(0,1-dt*3));} // past the edge the view turns about us
  universe.scale.setScalar(Math.pow(10,-Math.min(k,8)));
  // the unseen Universe is only drawn from outside our horizon: from inside, the first light (the CMB) hides everything farther
  const out=smoothstep(BEY.R0*1.02,BEY.R0*1.3,camera.position.length()*Math.pow(10,Math.min(k,8))),pr=renderer.getPixelRatio();
  const j0=Math.floor(k)-1;
  BEY.layers.forEach((L,i)=>{const j=j0+i,x=j-k,u=L.material.uniforms;
    const a=j<0?0:smoothstep(-0.7,0.15,x)*smoothstep(1.7,0.9,x)*out;L.visible=a>0.003;if(!L.visible)return;
    // copy j is a cube 6 x 10^j horizon radii across, centred on us
    L.scale.setScalar(3*BEY.R0*Math.pow(10,x));u.uA.value=a*0.8;u.uPR.value=pr;
    u.uSphere.value=j===0?1-smoothstep(0.3,1.2,k):0;u.uHole.value=j>0?smoothstep(-0.7,0.15,x-1):0;});
  // the glow first marks where our Universe went, then shrinks with it until it is one dot among all the others
  // our Universe itself shrinks; once it is only a few pixels wide it hands over to one dot of the same size and colour as the rest
  // fade the whole map of our Universe (every material in it gets one shared brightness factor, added once) so it melts into
  // the field round it instead of shrinking into a glaring ball; the field then fills the place where it was
  if(k>0.02&&!BEY.faded){BEY.faded=true;universe.traverse(o=>{const ms=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];ms.forEach(m=>{if(m.userData.bf)return;m.userData.bf=1;const prev=m.onBeforeCompile;
    m.onBeforeCompile=(sh,r)=>{if(prev)prev.call(m,sh,r);sh.uniforms.uBeyF=BEY.UF;const f=sh.fragmentShader,i=f.lastIndexOf('}');sh.fragmentShader='uniform float uBeyF;\n'+f.slice(0,i)+'gl_FragColor*=uBeyF;\n}';};
    m.customProgramCacheKey=()=>'beyf'+(prev?String(prev).length:0)+m.uuid;m.needsUpdate=true;});});}
  BEY.UF.value=1-smoothstep(0.2,1.2,k);universe.visible=k<1.25;
  const ga=smoothstep(0.8,1.3,k);BEY.glow.visible=ga>0.003;const gu=BEY.glow.material.uniforms;
  gu.uA.value=ga*0.9;gu.uPR.value=pr;gu.uSz.value=3.2;
  // seen from outside, the coloured skin of the first light fades: our horizon is not a wall, so it should not look like one
  {const d=camera.position.length()*Math.pow(10,Math.min(k,8))/BEY.R0;cmb.material.uniforms.uOut.value=1-0.92*smoothstep(1.0,1.25,d);}
  BEY.on=k>0.15;
  // the header says where you are
  const hk=Math.round(k*20)/20;if(hk!==BEY.hudK){BEY.hudK=hk;
    if(k<=0.05)applyTierUI();
    else{const across=2*C.alt*Math.tan(camera.fov*DEG/2)/BEY.R0*46.5e9*Math.pow(10,k),n=across/93e9;
      $('#tierBadge').textContent='Beyond the horizon · model';$('#title').textContent='Beyond our horizon';
      $('#subtitle').textContent='This view is '+beyondWords(across)+' across, '+(n<1.5?'about as wide as':(n<1e6?fmt(Math.round(n)):'10'+String(Math.round(Math.log10(n))).replace(/./g,c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[c]))+' times')+' our observable Universe. Nobody can see this far: light from here has not reached us. Space is flat as far as we can measure and looks the same everywhere, so it should go on like this, galaxies in every direction. If it ever closes on itself it holds at least 251 Hubble spheres; it may be infinite. Each dot is a region full of galaxies, not one galaxy.';}}}
