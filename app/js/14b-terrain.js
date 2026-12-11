/* ================= TERRAIN: real elevation, in tiles =================
   The Moon's measured heights (LRO laser altimeter, from NASA's CGI Moon Kit) are cut into tiles in six levels of detail, from 2 to 64
   samples per degree (474 m per sample); Mars's (MOLA, Mars Global Surveyor; USGS 463 m mosaic) in seven, down to 128 per degree; Earth's relief (NOAA ETOPO 2022) in
   seven and its colour (NASA Blue Marble, 500 m) in eight; Mars's colour (Viking MDIM 2.1 colorized, 232 m) in eight; the Moon's colour (LRO Wide Angle Camera mosaic, NASA SVS CGI Moon Kit, about 400 m) in five. Near the Moon, the nine tiles around the point under the camera are joined into one height
   map, at the level that matches what a pixel on screen covers, and the surface shader shades the ground from it (uElv). Farther out,
   and outside that map, the small built-in height map is used as before. Tiles: tools/tiles/moon_elev.py and mars_elev.py. The Moon's levels 0 to 2
   are files in public/tiles/; Mars's levels and the Moon's deeper ones are served by the Worker from the R2 bucket, and if they are not there the map simply stops at the
   deepest level found. */
LOADER.stage('Raising the terrain');
// per world and layer: the deepest level there is; for heights, how a tile's 16 bits turn into km (km = (v - 20000) / div + off,
// off making the tiles agree with the small built-in map: Mars's is stored from -8.5 km up); colour tiles are JPEG photographs
const TERR={T:360,min:1,cache:new Map(),next:0,
  layers:[{w:'moon',kind:'elev',max:5,div:2000,off:0},{w:'moon',kind:'col',max:5},{w:'mars',kind:'elev',max:6,div:2000,off:8.5},{w:'mars',kind:'col',max:7},
    {w:'earth',kind:'elev',max:6,div:1000,off:0},{w:'earth',kind:'col',max:7}],
  url:(L,k,r,c)=>`tiles/${L.w}/${L.kind}/${k}/${r}/${c}.${L.kind==='col'?'jpg':'png'}`};
for(const L of TERR.layers)Object.assign(L,{want:null,have:null,busy:false,tex:null,data:null,cv:null,half:false,dead:{},
  uTex:L.kind==='col'?'uCol':'uElv',uRect:L.kind==='col'?'uColRect':'uElvRect'});
TERR.worlds=Object.fromEntries(TERR.layers.filter(L=>L.kind==='elev').map(L=>[L.w,L])); // older name, used by the debug hooks
// one tile: heights in km (Float32Array) or a decoded picture (ImageBitmap)
function terrTile(L,k,r,c){const key=L.w+'/'+L.kind+'/'+k+'/'+r+'/'+c;let e=TERR.cache.get(key);if(e){e.t=performance.now();return e.p;}
  const p=fetch(TERR.url(L,k,r,c)).then(x=>{if(!x.ok)throw new Error(x.status);return x.blob();})
    .then(b=>createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'})).then(bm=>{if(L.kind==='col')return bm;
      const cv=document.createElement('canvas');cv.width=cv.height=TERR.T;const g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(bm,0,0);if(bm.close)bm.close();
      const px=g.getImageData(0,0,TERR.T,TERR.T).data,h=new Float32Array(TERR.T*TERR.T);for(let i=0;i<h.length;i++)h[i]=((px[i*4]<<8|px[i*4+1])-20000)/L.div+L.off;return h;});
  TERR.cache.set(key,{p,t:performance.now()});
  if(TERR.cache.size>90){let old=null,ot=Infinity;TERR.cache.forEach((v,kk)=>{if(v.t<ot){ot=v.t;old=kk;}});const o=TERR.cache.get(old);TERR.cache.delete(old);
    o.p.then(v=>{if(v&&v.close&&![...TERR.cache.values()].some(x=>x.p===o.p))v.close();}).catch(()=>{});} // keep the 90 most recent
  return p;}
function terrTick(now){if(now<TERR.next)return;TERR.next=now+300;if(!solar.visible)return;for(const L of TERR.layers)terrLayer(L);}
function terrLayer(L){const m=bodies[L.w];if(!m||!m.mesh)return;const u=m.mesh.material.uniforms;if(!u[L.uRect])return;
  const cam=m.mesh.worldToLocal(_v.copy(camera.position)),d=cam.length(),altKm=(d-1)*m.Rkm;
  const foot=altKm*2*Math.tan(camera.fov*DEG/2)/(innerHeight*renderer.getPixelRatio()); // km of ground under one pixel, straight down
  // a sample at level k is 2*pi*R / (720 * 2^k) km; ask for the level whose samples are about one pixel wide
  let k=Math.ceil(Math.log2(2*Math.PI*m.Rkm/720/Math.max(foot,1e-3)));if(k<TERR.min||d>40){if(L.have){u[L.uRect].value.w=0;L.have=null;}L.want=null;return;}
  k=Math.min(k,L.max);while(L.dead[k]&&k>TERR.min)k--;if(L.dead[k])return;
  const lat=Math.asin(clamp(cam.y/d,-1,1)),lon=Math.atan2(-cam.z,cam.x),rows=1<<k,cols=2<<k,span=Math.PI/rows;
  const r=clamp(Math.floor((Math.PI/2-lat)/span),0,rows-1),c=((Math.floor((lon+Math.PI)/span)%cols)+cols)%cols,key=k+':'+r+':'+c;
  if(key===L.have||key===L.want||L.busy)return;L.want=key;L.busy=true;
  const jobs=[];for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)jobs.push(terrTile(L,k,clamp(r+j,0,rows-1),((c+i)%cols+cols)%cols));
  Promise.all(jobs).then(ts=>{L.busy=false;if(L.want!==key)return;const T=TERR.T,S=3*T;
    if(L.kind==='col'){ // nine photographs into one canvas; row 0 at the top, as the shader reads it (no flip)
      if(!L.cv){L.cv=document.createElement('canvas');L.cv.width=L.cv.height=S;L.tex=new THREE.CanvasTexture(L.cv);L.tex.flipY=false;
        L.tex.minFilter=THREE.LinearMipmapLinearFilter;L.tex.magFilter=THREE.LinearFilter;L.tex.wrapS=L.tex.wrapT=THREE.ClampToEdgeWrapping;L.tex.anisotropy=renderer.capabilities.getMaxAnisotropy();}
      const g=L.cv.getContext('2d');for(let j=0;j<3;j++)for(let i=0;i<3;i++)g.drawImage(ts[j*3+i],i*T,j*T);
    }else{if(!L.data)L.data=new Float32Array(S*S);const D=L.data;
      for(let j=0;j<3;j++)for(let i=0;i<3;i++){const t=ts[j*3+i];for(let y=0;y<T;y++)D.set(t.subarray(y*T,y*T+T),(j*T+y)*S+i*T);}
      if(!L.tex){const lin=!!renderer.extensions.get('OES_texture_float_linear');
        // smooth lookups need a texture the GPU can blend: 32-bit floats where it can, 16-bit floats (always blendable) otherwise
        L.half=!lin;L.tex=new THREE.DataTexture(lin?D:new Uint16Array(S*S),S,S,THREE.RedFormat,lin?THREE.FloatType:THREE.HalfFloatType);
        L.tex.minFilter=L.tex.magFilter=THREE.LinearFilter;L.tex.wrapS=L.tex.wrapT=THREE.ClampToEdgeWrapping;}
      if(L.half){const H=L.tex.image.data;for(let i=0;i<D.length;i++)H[i]=THREE.DataUtils.toHalfFloat(D[i]);}}
    L.tex.needsUpdate=true;u[L.uTex].value=L.tex;
    // west edge and top of the nine-tile map, the angle it spans, on
    u[L.uRect].value.set(-Math.PI+(c-1)*span,Math.PI/2-(r-1)*span,3*span,1);L.have=key;L.level=k;
  }).catch(()=>{L.busy=false;L.want=null;L.dead[k]=true;}); // this level is not there (not uploaded yet, or offline): stay at the level above
}
