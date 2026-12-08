/* ================= TERRAIN: real elevation, in tiles =================
   The Moon's measured heights (LRO laser altimeter, from NASA's CGI Moon Kit) are cut into tiles in six levels of detail, from 2 to 64
   samples per degree (474 m per sample). Near the Moon, the nine tiles around the point under the camera are joined into one height
   map, at the level that matches what a pixel on screen covers, and the surface shader shades the ground from it (uElv). Farther out,
   and outside that map, the small built-in height map is used as before. Tiles: tools/tiles/moon_elev.py. Levels 0 to 2 are files in
   public/tiles/; deeper levels are served by the Worker from the R2 bucket, and if they are not there the map simply stops at the
   deepest level found. */
LOADER.stage('Raising the terrain');
const TERR={T:360,min:1,max:5,cache:new Map(),want:null,have:null,busy:false,tex:null,data:null,next:0,dead:{},
  url:(k,r,c)=>`tiles/moon/elev/${k}/${r}/${c}.png`};
// one tile: 360 x 360 heights in km above the Moon's mean sphere (red = high byte, green = low byte of half-metres + 20000)
function terrTile(k,r,c){const key=k+'/'+r+'/'+c;let e=TERR.cache.get(key);if(e)return e.p;
  const p=fetch(TERR.url(k,r,c)).then(x=>{if(!x.ok)throw new Error(x.status);return x.blob();})
    .then(b=>createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'})).then(bm=>{
      const cv=document.createElement('canvas');cv.width=cv.height=TERR.T;const g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(bm,0,0);if(bm.close)bm.close();
      const px=g.getImageData(0,0,TERR.T,TERR.T).data,h=new Float32Array(TERR.T*TERR.T);for(let i=0;i<h.length;i++)h[i]=((px[i*4]<<8|px[i*4+1])-20000)/2000;return h;});
  TERR.cache.set(key,{p,t:performance.now()});
  if(TERR.cache.size>60){let old=null,ot=Infinity;TERR.cache.forEach((v,kk)=>{if(v.t<ot){ot=v.t;old=kk;}});TERR.cache.delete(old);} // keep the 60 most recent
  return p;}
function terrTick(now){if(now<TERR.next)return;TERR.next=now+300;const m=bodies.moon;if(!m||!solar.visible)return;const u=m.mesh.material.uniforms;
  const cam=m.mesh.worldToLocal(_v.copy(camera.position)),d=cam.length(),altKm=(d-1)*m.Rkm;
  const foot=altKm*2*Math.tan(camera.fov*DEG/2)/(innerHeight*renderer.getPixelRatio()); // km of ground under one pixel, straight down
  let k=Math.ceil(Math.log2(15.16/Math.max(foot,1e-3)));if(k<TERR.min||d>40){if(TERR.have){u.uElvRect.value.w=0;TERR.have=null;}TERR.want=null;return;}
  k=Math.min(k,TERR.max);while(TERR.dead[k]&&k>TERR.min)k--;if(TERR.dead[k])return;
  const lat=Math.asin(clamp(cam.y/d,-1,1)),lon=Math.atan2(-cam.z,cam.x),rows=1<<k,cols=2<<k,span=Math.PI/rows;
  const r=clamp(Math.floor((Math.PI/2-lat)/span),0,rows-1),c=((Math.floor((lon+Math.PI)/span)%cols)+cols)%cols,key=k+':'+r+':'+c;
  if(key===TERR.have||key===TERR.want||TERR.busy)return;TERR.want=key;TERR.busy=true;
  const jobs=[];for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)jobs.push(terrTile(k,clamp(r+j,0,rows-1),((c+i)%cols+cols)%cols));
  Promise.all(jobs).then(ts=>{TERR.busy=false;if(TERR.want!==key)return;const T=TERR.T,W=3*T;if(!TERR.data)TERR.data=new Float32Array(W*W);const D=TERR.data;
    for(let j=0;j<3;j++)for(let i=0;i<3;i++){const t=ts[j*3+i];for(let y=0;y<T;y++)D.set(t.subarray(y*T,y*T+T),(j*T+y)*W+i*T);}
    if(!TERR.tex){const lin=!!renderer.extensions.get('OES_texture_float_linear');
      // smooth lookups need a texture the GPU can blend: 32-bit floats where it can, 16-bit floats (always blendable) otherwise
      TERR.half=!lin;TERR.tex=new THREE.DataTexture(lin?D:new Uint16Array(W*W),W,W,THREE.RedFormat,lin?THREE.FloatType:THREE.HalfFloatType);
      TERR.tex.minFilter=TERR.tex.magFilter=THREE.LinearFilter;TERR.tex.wrapS=TERR.tex.wrapT=THREE.ClampToEdgeWrapping;}
    if(TERR.half){const H=TERR.tex.image.data;for(let i=0;i<D.length;i++)H[i]=THREE.DataUtils.toHalfFloat(D[i]);}
    TERR.tex.needsUpdate=true;u.uElv.value=TERR.tex;
    // west edge and top of the nine-tile map, the angle it spans, on
    u.uElvRect.value.set(-Math.PI+(c-1)*span,Math.PI/2-(r-1)*span,3*span,1);TERR.have=key;TERR.level=k;
  }).catch(()=>{TERR.busy=false;TERR.want=null;TERR.dead[k]=true;}); // this level is not there (not uploaded yet, or offline): stay at the level above
}
