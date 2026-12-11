/* ---------- The space round the Milky Way: the stellar halo and the sky of other galaxies ----------
   Seen from outside, our galaxy is not alone in the dark. Two things fill the view, both at their real scale:
   1. The stellar halo: about 1% of the Milky Way's stars, old and metal-poor, spread in a round cloud far above and below the disk.
      Their number falls off as distance^-3.5 (Deason et al. 2011; Bland-Hawthorn & Gerhard 2016) out to about 300,000 ly.
      Drawn here as faint dots, far fewer than the real billion, in the right shape.
   2. Other galaxies, in every direction: from anywhere in intergalactic space the sky is full of faint smudges, the deep fields of
      Hubble and Webb show thousands in a patch the size of a grain of sand held at arm's length. They are drawn on a far sphere
      as small spirals, ellipticals and edge-on disks, randomly placed (an illustration of how many there are, not a map). The two
      big neighbours are drawn where they really are: the Andromeda Galaxy (2.5 million ly) and the Triangulum Galaxy (2.7 million ly). */
const GSKY={grp:null,halo:null,sky:null,mats:[]};
(()=>{const DU=matchMedia('(pointer:fine)').matches&&!matchMedia('(pointer:coarse)').matches,R=rng(7071);
  const gs=()=>{let u=0,v=0;while(!u)u=R();while(!v)v=R();return Math.sqrt(-2*Math.log(u))*Math.cos(TAU*v);};
  const head=`#include <common>
#include <logdepthbuf_pars_vertex>
`,fhead=`#include <logdepthbuf_pars_fragment>
`;
  // 1. halo stars, centred on the galactic centre (the galaxy group's origin); 1 unit = 100 ly
  {const N=DU?26000:9000,pos=new Float32Array(N*3),col=new Float32Array(N*3);
    for(let i=0;i<N;i++){// density ~ r^-3.5 from 15,000 ly out to 300,000 ly, slightly flattened (q = 0.7)
      const u=R(),r0=150,r1=3000,r=r0*Math.pow(1-u*(1-Math.pow(r1/r0,-1.5)),-1/1.5);const ct=R()*2-1,ph=R()*TAU,st=Math.sqrt(1-ct*ct);
      pos.set([r*st*Math.cos(ph),r*ct*0.7,r*st*Math.sin(ph)],i*3);const w=0.35+0.65*Math.pow(R(),3);col.set([w,w*0.86,w*0.66],i*3);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('aColor',new THREE.BufferAttribute(col,3));
    const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uA:{value:0},uPR:{value:1}},
      vertexShader:`attribute vec3 aColor;uniform float uA,uPR;varying vec3 vC;${head}void main(){vC=aColor*uA;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=uPR*clamp(1400./-mv.z,1.6,3.5);
#include <logdepthbuf_vertex>
}`,fragmentShader:`varying vec3 vC;${fhead}void main(){
#include <logdepthbuf_fragment>
float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;gl_FragColor=vec4(vC*(1.-r*r),1.);}`});
    m.extensions={fragDepth:true};GSKY.halo=new THREE.Points(g,m);GSKY.halo.frustumCulled=false;galaxy.add(GSKY.halo);GSKY.mats.push(m);}
  // 2. the far sky of galaxies, a sphere that travels with the camera
  {const N=DU?5200:2200,SR=60000,pos=new Float32Array(N*3),col=new Float32Array(N*3),shp=new Float32Array(N*4);
    const put=(i,d,size,type,ang,q,c)=>{pos.set([d.x*SR,d.y*SR,d.z*SR],i*3);col.set(c,i*3);shp.set([size,type,ang,q],i*4);};
    for(let i=0;i<N-2;i++){const ct=R()*2-1,ph=R()*TAU,st=Math.sqrt(1-ct*ct),d=new V3(st*Math.cos(ph),ct,st*Math.sin(ph));
      // sizes: most are a few pixels, a handful large enough to show their shape
      const big=Math.pow(R(),6),size=4+big*36+R()*3,t=R(),type=t<0.55?1:t<0.85?0:2;
      const w=(0.45+1.4*Math.pow(R(),2.2))*(0.8+big),c=type===0?[1,0.82,0.62]:type===1?(R()<0.5?[0.75,0.82,1]:[0.95,0.88,0.8]):[0.9,0.84,0.76];
      put(i,d,size,type,R()*Math.PI,type===2?0.12+0.1*R():0.35+0.6*R(),c.map(v=>v*w));}
    // the two real neighbours, in their true directions (galactic longitude and latitude)
    const m31=GAL.gcDir(121.17,-21.57),m33=GAL.gcDir(133.61,-31.33);
    put(N-2,m31,58,1,0.6,0.32,[1.2,1.05,0.92]);put(N-1,m33,26,1,1.7,0.62,[0.85,0.92,1.1]);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('aColor',new THREE.BufferAttribute(col,3));g.setAttribute('aShape',new THREE.BufferAttribute(shp,4));
    const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uA:{value:0},uPR:{value:1}},
      vertexShader:`attribute vec3 aColor;attribute vec4 aShape;uniform float uA,uPR;varying vec3 vC;varying vec4 vS;${head}void main(){vC=aColor*uA;vS=aShape;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=uA>0.003?aShape.x*uPR:0.;
#include <logdepthbuf_vertex>
}`,
      fragmentShader:`varying vec3 vC;varying vec4 vS;${fhead}void main(){
#include <logdepthbuf_fragment>
vec2 p=(gl_PointCoord-.5)*2.;float c=cos(vS.z),s=sin(vS.z);p=vec2(c*p.x-s*p.y,s*p.x+c*p.y);p.y/=vS.w;float r=length(p);if(r>1.)discard;
float core=exp(-r*r*(vS.y>1.5?14.:22.)),disk=exp(-r*4.2);float b;
if(vS.y<0.5)b=exp(-r*r*7.);                                   // elliptical: smooth, round light
else if(vS.y<1.5){float th=atan(p.y,p.x);b=core*1.4+disk*(0.45+0.55*pow(0.5+0.5*cos(2.*th-6.*log(r+0.06)),2.));}  // spiral: two arms
else b=core*1.2+disk*0.8;                                       // seen edge-on
b*=smoothstep(1.,.55,r);gl_FragColor=vec4(vC*b,1.);}`});
    m.extensions={fragDepth:true};GSKY.sky=new THREE.Points(g,m);GSKY.sky.frustumCulled=false;GSKY.sky.visible=false;GSKY.sky.renderOrder=-8;scene.add(GSKY.sky);GSKY.mats.push(m);
    [[m31,'Andromeda Galaxy<span class="mult">2.5 million ly</span>'],[m33,'Triangulum Galaxy<span class="mult">2.7 million ly</span>']].forEach(([d,t])=>{
      const o=new THREE.Object3D();o.position.copy(d).multiplyScalar(SR);GSKY.sky.add(o);addLabel(t,o,'gal',()=>inMW()&&GSKY.sky.visible,'','galaxies');});}
})();
function galaxySkyTick(){const on=tier==='galaxy';GSKY.sky.visible=on;if(!on)return;
  GSKY.sky.position.copy(camera.position);const pr=renderer.getPixelRatio();
  GSKY.sky.material.uniforms.uA.value=1;GSKY.sky.material.uniforms.uPR.value=pr;
  GSKY.halo.material.uniforms.uA.value=galFocus==='mw'?1.0:0;GSKY.halo.material.uniforms.uPR.value=pr;}
