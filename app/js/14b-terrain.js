/* ================= TERRAIN: real elevation, in tiles =================
   The Moon's measured heights (LRO laser altimeter, from NASA's CGI Moon Kit) are cut into tiles in six levels of detail, from 2 to 64
   samples per degree (474 m per sample); Mars's (MOLA, Mars Global Surveyor; USGS 463 m mosaic) in seven, down to 128 per degree. Near the Moon, the nine tiles around the point under the camera are joined into one height
   map, at the level that matches what a pixel on screen covers, and the surface shader shades the ground from it (uElv). Farther out,
   and outside that map, the small built-in height map is used as before. Tiles: tools/tiles/moon_elev.py and mars_elev.py. The Moon's levels 0 to 2
   are files in public/tiles/; Mars's levels and the Moon's deeper ones are served by the Worker from the R2 bucket, and if they are not there the map simply stops at the
   deepest level found. */
LOADER.stage('Raising the terrain');
// per world: the deepest level, and km to add so the tiles agree with the small built-in map (Mars's is stored from -8.5 km up)
const TERR={T:360,min:1,cache:new Map(),worlds:{moon:{max:5,off:0},mars:{max:6,off:8.5}},next:0,
  url:(w,k,r,c)=>`tiles/${w}/elev/${k}/${r}/${c}.png`};
for(const W of Object.values(TERR.worlds))Object.assign(W,{want:null,have:null,busy:false,tex:null,data:null,half:false,dead:{}});
// one tile: 360 x 360 heights in km above the world's mean sphere or areoid (red = high byte, green = low byte of half-metres + 20000)
function terrTile(w,k,r,c){const key=w+'/'+k+'/'+r+'/'+c;let e=TERR.cache.get(key);if(e){e.t=performance.now();return e.p;}
  const off=TERR.worlds[w].off;
  const p=fetch(TERR.url(w,k,r,c)).then(x=>{if(!x.ok)throw new Error(x.status);return x.blob();})
    .then(b=>createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'})).then(bm=>{
      const cv=document.createElement('canvas');cv.width=cv.height=TERR.T;const g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(bm,0,0);if(bm.close)bm.close();
      const px=g.getImageData(0,0,TERR.T,TERR.T).data,h=new Float32Array(TERR.T*TERR.T);for(let i=0;i<h.length;i++)h[i]=((px[i*4]<<8|px[i*4+1])-20000)/2000+off;return h;});
  TERR.cache.set(key,{p,t:performance.now()});
  if(TERR.cache.size>60){let old=null,ot=Infinity;TERR.cache.forEach((v,kk)=>{if(v.t<ot){ot=v.t;old=kk;}});TERR.cache.delete(old);} // keep the 60 most recent
  return p;}
function terrTick(now){if(now<TERR.next)return;TERR.next=now+300;if(!solar.visible)return;for(const w in TERR.worlds)terrWorld(w);}
function terrWorld(w){const m=bodies[w],W=TERR.worlds[w];if(!m||!m.mesh)return;const u=m.mesh.material.uniforms;
  const cam=m.mesh.worldToLocal(_v.copy(camera.position)),d=cam.length(),altKm=(d-1)*m.Rkm;
  const foot=altKm*2*Math.tan(camera.fov*DEG/2)/(innerHeight*renderer.getPixelRatio()); // km of ground under one pixel, straight down
  // a sample at level k is 2*pi*R / (720 * 2^k) km; ask for the level whose samples are about one pixel wide
  let k=Math.ceil(Math.log2(2*Math.PI*m.Rkm/720/Math.max(foot,1e-3)));if(k<TERR.min||d>40){if(W.have){u.uElvRect.value.w=0;W.have=null;}W.want=null;return;}
  k=Math.min(k,W.max);while(W.dead[k]&&k>TERR.min)k--;if(W.dead[k])return;
  const lat=Math.asin(clamp(cam.y/d,-1,1)),lon=Math.atan2(-cam.z,cam.x),rows=1<<k,cols=2<<k,span=Math.PI/rows;
  const r=clamp(Math.floor((Math.PI/2-lat)/span),0,rows-1),c=((Math.floor((lon+Math.PI)/span)%cols)+cols)%cols,key=k+':'+r+':'+c;
  if(key===W.have||key===W.want||W.busy)return;W.want=key;W.busy=true;
  const jobs=[];for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)jobs.push(terrTile(w,k,clamp(r+j,0,rows-1),((c+i)%cols+cols)%cols));
  Promise.all(jobs).then(ts=>{W.busy=false;if(W.want!==key)return;const T=TERR.T,S=3*T;if(!W.data)W.data=new Float32Array(S*S);const D=W.data;
    for(let j=0;j<3;j++)for(let i=0;i<3;i++){const t=ts[j*3+i];for(let y=0;y<T;y++)D.set(t.subarray(y*T,y*T+T),(j*T+y)*S+i*T);}
    if(!W.tex){const lin=!!renderer.extensions.get('OES_texture_float_linear');
      // smooth lookups need a texture the GPU can blend: 32-bit floats where it can, 16-bit floats (always blendable) otherwise
      W.half=!lin;W.tex=new THREE.DataTexture(lin?D:new Uint16Array(S*S),S,S,THREE.RedFormat,lin?THREE.FloatType:THREE.HalfFloatType);
      W.tex.minFilter=W.tex.magFilter=THREE.LinearFilter;W.tex.wrapS=W.tex.wrapT=THREE.ClampToEdgeWrapping;}
    if(W.half){const H=W.tex.image.data;for(let i=0;i<D.length;i++)H[i]=THREE.DataUtils.toHalfFloat(D[i]);}
    W.tex.needsUpdate=true;u.uElv.value=W.tex;
    // west edge and top of the nine-tile map, the angle it spans, on
    u.uElvRect.value.set(-Math.PI+(c-1)*span,Math.PI/2-(r-1)*span,3*span,1);W.have=key;W.level=k;
  }).catch(()=>{W.busy=false;W.want=null;W.dead[k]=true;}); // this level is not there (not uploaded yet, or offline): stay at the level above
}
