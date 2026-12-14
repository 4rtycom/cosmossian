// ---- sky deep zoom: real photographs of the night sky under the telescope zoom
// Below about 20 degrees of field, the sky of our Solar System fades over to the photographs of two whole-sky surveys, fetched tile by
// tile in the HEALPix layout (HiPS) from CDS Strasbourg through our own /hips/ route, which keeps a copy of every tile in R2:
// Pan-STARRS1 DR1 colour (g, r, i filters; the sky north of declination -30 degrees, down to 0.25 arcsecond per pixel) and, for the
// southern sky that Pan-STARRS never saw, 2MASS colour (near-infrared J, H, Ks; 1 arcsecond per pixel). Both under ODbL 1.0.
// HEALPix nested scheme, the parts HiPS needs (after Gorski et al. 2005; HEALPix C++ xyf2loc / loc2pix)
const HPX=(()=>{
  const JRLL=[2,2,2,2,3,3,3,3,4,4,4,4],JPLL=[1,3,5,7,0,2,4,6,1,3,5,7];
  const comp=v=>{v&=0x55555555;v=(v|(v>>>1))&0x33333333;v=(v|(v>>>2))&0x0f0f0f0f;v=(v|(v>>>4))&0x00ff00ff;v=(v|(v>>>8))&0x0000ffff;return v;};
  const spread=v=>{v&=0xffff;v=(v|(v<<8))&0x00ff00ff;v=(v|(v<<4))&0x0f0f0f0f;v=(v|(v<<2))&0x33333333;v=(v|(v<<1))&0x55555555;return v>>>0;};
  // nested index at an order up to 13 -> face and integer x, y inside it (index fits a double)
  function nest2xyf(order,ip){const n2=Math.pow(4,order),f=Math.floor(ip/n2),r=ip-f*n2;
    const lo=r%0x40000000,hi=Math.floor(r/0x40000000); // split so the bit tricks stay in 32 bits
    const x=comp(lo)|(comp(hi)<<15),y=comp(lo>>>1)|(comp(hi>>>1)<<15);return [x,y,f];}
  function xyf2nest(order,x,y,f){const n2=Math.pow(4,order);
    const lo=(spread(x&0x7fff)|(spread(y&0x7fff)<<1))>>>0,hi=(spread(x>>>15)|(spread(y>>>15)<<1))>>>0;return f*n2+hi*0x40000000+lo;}
  // continuous face coordinates (x, y from 0 to 1) -> z = sin(dec), phi = right ascension in radians
  function xyf2loc(x,y,f){const jr=JRLL[f]-x-y;let nr,z;
    if(jr<1){nr=jr;z=1-nr*nr/3;}else if(jr>3){nr=4-jr;z=nr*nr/3-1;}else{nr=1;z=(2-jr)*2/3;}
    let t=JPLL[f]*nr+x-y;if(t<0)t+=8;if(t>=8)t-=8;const phi=nr<1e-15?0:(Math.PI/4*t)/nr;return [z,phi];}
  // direction -> nested index at an order
  function ang2nest(order,z,phi){const ns=Math.pow(2,order),za=Math.abs(z);let tt=((phi%(2*Math.PI))+2*Math.PI)%(2*Math.PI)/(Math.PI/2);let ix,iy,f;
    if(za<=2/3){const temp1=ns*(0.5+tt),temp2=ns*z*0.75,jp=Math.floor(temp1-temp2),jm=Math.floor(temp1+temp2),ifp=Math.floor(jp/ns),ifm=Math.floor(jm/ns);
      f=(ifp===ifm)?(ifp|4):((ifp<ifm)?ifp:(ifm+8));ix=jm&(ns-1);iy=ns-(jp&(ns-1))-1;}
    else{const ntt=Math.min(3,Math.floor(tt)),tp=tt-ntt,tmp=ns*Math.sqrt(3*(1-za));let jp=Math.floor(tp*tmp),jm=Math.floor((1-tp)*tmp);jp=Math.min(ns-1,jp);jm=Math.min(ns-1,jm);
      if(z>=0){f=ntt;ix=ns-jm-1;iy=ns-jp-1;}else{f=ntt+8;ix=jp;iy=jm;}}
    return xyf2nest(order,ix,iy,f);}
  return {nest2xyf,xyf2nest,xyf2loc,ang2nest};})();
// Pan-STARRS saturates in the brightest nebula cores (the Trapezium in Orion comes out as red and black blocks): there the 2MASS photo
// is laid over it, fully inside 0.28 degrees and fading out by 0.42, so no tile edges show
const SKZ_BRIGHT=[[83.82,-5.39,0.42]].map(([ra,de,r])=>[Math.sin(de*DEG),ra*DEG,de*DEG,Math.cos(r*DEG)]);
const SKZ_MASK={c:new V3().copy(catDir(83.82,-5.39)).normalize(),cin:Math.cos(0.28*DEG),cout:Math.cos(0.42*DEG)};
function skzBright(z,phi){const de=Math.asin(z);return SKZ_BRIGHT.some(([,ra,d0,c])=>Math.sin(d0)*z+Math.cos(d0)*Math.cos(de)*Math.cos(phi-ra)>c);}
const SKZ={masked:new Set(),south:Math.sin(-30.5*DEG),lastFov:0,op:0,cov:0,tiles:new Map(),q:[],busy:0,dead:new Set(),said:false,R:0,group:null,tick:0};
function skzMesh(k,ix,iy,f,tex,mask){const G=Math.max(2,Math.min(12,1<<Math.max(1,5-k))),ns=Math.pow(2,k),R=SKY.R*0.996;
  const pos=new Float32Array((G+1)*(G+1)*3),uv=new Float32Array((G+1)*(G+1)*2),idx=[];
  for(let a=0;a<=G;a++)for(let b=0;b<=G;b++){const[z,phi]=HPX.xyf2loc((ix+a/G)/ns,(iy+b/G)/ns,f),r=Math.sqrt(Math.max(0,1-z*z)),i=a*(G+1)+b;
    pos[i*3]=r*Math.cos(phi)*R;pos[i*3+1]=z*R;pos[i*3+2]=-r*Math.sin(phi)*R;uv[i*2]=b/G;uv[i*2+1]=a/G;}
  for(let a=0;a<G;a++)for(let b=0;b<G;b++){const i=a*(G+1)+b;idx.push(i,i+1,i+G+1,i+1,i+G+2,i+G+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(idx);
  const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,uniforms:{tM:{value:tex},uOp:{value:0},uMask:{value:mask?1:0},uC:{value:SKZ_MASK.c},uIn:{value:SKZ_MASK.cin},uOut:{value:SKZ_MASK.cout}},
    vertexShader:`varying vec2 vUv;varying vec3 vD;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){vUv=uv;vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
#include <logdepthbuf_vertex>
}`,
    fragmentShader:`uniform sampler2D tM;uniform float uOp,uMask,uIn,uOut;uniform vec3 uC;varying vec2 vUv;varying vec3 vD;
#include <logdepthbuf_pars_fragment>
void main(){
#include <logdepthbuf_fragment>
vec3 c=texture2D(tM,vUv).rgb;c=max(c-0.02,0.)*1.06;float a=uMask>.5?smoothstep(uOut,uIn,dot(normalize(vD),uC)):1.;gl_FragColor=vec4(c,uOp*a);}`});
  m.extensions={fragDepth:true};const me=new THREE.Mesh(g,m);me.frustumCulled=false;me.layers.set(1);me.renderOrder=-4+k*0.02;return me;}
function skzLoad(s,k,n){const key=s+'/'+k+'/'+n;if(SKZ.tiles.has(key)||SKZ.dead.has(key))return;
  const t={key,s,k,n,state:1,mesh:null,used:performance.now()};SKZ.tiles.set(key,t);SKZ.q.push(t);skzPump();}
function skzPump(){while(SKZ.busy<6&&SKZ.q.length){const t=SKZ.q.shift();if(!SKZ.tiles.has(t.key))continue;SKZ.busy++;
  new THREE.TextureLoader().load('/hips/'+t.s+'/Norder'+t.k+'/Dir'+Math.floor(t.n/10000)*10000+'/Npix'+t.n+'.jpg?v=2',tex=>{SKZ.busy--;
      tex.flipY=false;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
      if(SKZ.tiles.get(t.key)!==t){tex.dispose();skzPump();return;}
      const[x,y,f]=HPX.nest2xyf(t.k,t.n);t.mesh=skzMesh(t.k,x,y,f,tex,SKZ.masked.has(t.key));if(t.s==='2mass')t.mesh.renderOrder+=1;t.mesh.visible=false;SKZ.group.add(t.mesh);t.state=2;skzPump();},undefined,
    ()=>{SKZ.busy--;SKZ.tiles.delete(t.key);SKZ.dead.add(t.key);
      // outside Pan-STARRS's sky (south of declination -30): the same patch from 2MASS, which goes to order 9
      if(t.s==='ps1'){const[x,y,f]=HPX.nest2xyf(t.k,t.n),[z,phi]=HPX.xyf2loc((x+.5)/Math.pow(2,t.k),(y+.5)/Math.pow(2,t.k),f),k2=Math.min(t.k,9);skzLoad('2mass',k2,HPX.ang2nest(k2,z,phi));}
      skzPump();});}}
function skzFree(t){SKZ.tiles.delete(t.key);if(t.mesh){SKZ.group.remove(t.mesh);t.mesh.geometry.dispose();t.mesh.material.uniforms.tM.value.dispose();t.mesh.material.dispose();}}
const _skzV=new V3(),_skzQ=new THREE.Quaternion();
// every frame while the real sky is on: which tiles the view needs, at the order whose pixels match the screen's, and how far the
// photographs have faded in. Returns the opacity (0 to 1) so the drawn stars and glows can step back under the photographs.
function skyZoomTick(day){
  const want=active==='sol'&&!CK.on&&camera.fov<20&&day<0.6;let tgt=want?Math.min(1,(20-camera.fov)/12)*(1-day/0.6):0;
  if(!SKZ.group){if(!want)return 0;SKZ.group=new THREE.Group();realSky.add(SKZ.group);}
  if(!want&&SKZ.op<0.002){SKZ.op=0;SKZ.group.visible=false;return 0;}SKZ.group.visible=true;
  const H=(renderer.domElement.height||innerHeight),K=clamp(Math.ceil(Math.log2(58.63*H/(512*camera.fov))),3,11),now=performance.now();
  // tiles are only asked for once the zoom has settled, not for every step the view passes through on its way in
  const steady=Math.abs(camera.fov/(SKZ.lastFov||camera.fov)-1)<0.004;SKZ.lastFov=camera.fov;
  const show=new Set();let got=0,tot=0;_skzQ.copy(realSky.quaternion).invert();
  if(want)for(let i=0;i<=6;i++)for(let j=0;j<=6;j++){
    _skzV.set(i/3-1,j/3-1,0.5).unproject(camera).sub(camera.position).normalize().applyQuaternion(_skzQ);
    const z=clamp(_skzV.y,-1,1),phi=Math.atan2(-_skzV.z,_skzV.x);let hit=false;
    for(let k=K;k>=3;k--){const n=HPX.ang2nest(k,z,phi);
      for(const s of['ps1','2mass']){if(s==='2mass'&&k>9)continue;const t=SKZ.tiles.get(s+'/'+k+'/'+n);if(t){t.used=now;show.add(t);if(t.state===2)hit=true;}}
      if(steady&&(k===K||k===Math.max(3,K-2))){const two=z<SKZ.south||SKZ.dead.has('ps1/'+k+'/'+n);skzLoad(two?'2mass':'ps1',two?Math.min(k,9):k,two?HPX.ang2nest(Math.min(k,9),z,phi):n);
        if(!two&&skzBright(z,phi)){const k2=Math.min(k,9),n2=HPX.ang2nest(k2,z,phi);if(!SKZ.tiles.has('2mass/'+k2+'/'+n2))SKZ.masked.add('2mass/'+k2+'/'+n2);skzLoad('2mass',k2,n2);}}}
    tot++;if(hit)got++;}
  SKZ.cov+=((tot?got/tot:SKZ.cov)-SKZ.cov)*0.1;tgt*=SKZ.cov;SKZ.op+=(tgt-SKZ.op)*0.08;
  if(want&&SKZ.op>0.3&&!SKZ.said){SKZ.said=true;toast('Real sky photographs: Pan-STARRS1 (north of declination -30°) and 2MASS (CDS Strasbourg)',3600);}
  SKZ.tiles.forEach(t=>{if(!t.mesh)return;const v=show.has(t);t.mesh.visible=v;if(v)t.mesh.material.uniforms.uOp.value=SKZ.op;});
  // keep at most 100 tiles (about 1.4 MB of graphics memory each): the ones longest out of view go first
  if(SKZ.tiles.size>100&&++SKZ.tick%30===0){const a=[...SKZ.tiles.values()].filter(t=>t.state===2&&!show.has(t)).sort((p,q)=>p.used-q.used);a.slice(0,SKZ.tiles.size-80).forEach(skzFree);}
  return SKZ.op;}
