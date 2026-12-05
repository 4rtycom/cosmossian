/* ================= TERRAIN: real elevation, in tiles =================
   The Moon's measured heights (LRO laser altimeter, from NASA's CGI Moon Kit) are cut into tiles in six levels of detail, from 2 to 64
   samples per degree (474 m per sample). Near the Moon, the nine tiles around the point under the camera are joined into one height
   map, at the level that matches what a pixel on screen covers, and the surface shader shades the ground from it (uElv). Farther out,
   and outside that map, the small built-in height map is used as before. Beside a pole those nine would repeat the pole row and cover
   only a sliver of longitude, so the cap is drawn as one disk of every longitude. Tiles: tools/tiles/moon_elev.py. Levels 0 to 2 are
   files in public/tiles/; deeper levels are served by the Worker from the R2 bucket, and if they are not there the map simply stops at
   the deepest level found. */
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
// one texel of the globe, wrapping in longitude and folding across either pole onto the opposite meridian
function terrTap(bag,rows,cols,T,x,y){const X=cols*T,Y=rows*T;let xx=x;if(xx>=X)xx-=X;else if(xx<0)xx+=X;let yy=y;
  if(yy<0){yy=-yy-1;xx+=X>>1;if(xx>=X)xx-=X;}else if(yy>=Y){yy=2*Y-1-yy;xx+=X>>1;if(xx>=X)xx-=X;}if(yy<0||yy>=Y)return 0;
  const c=(xx/T)|0,r=(yy/T)|0,t=bag[r*cols+c];return t?t[(yy-r*T)*T+(xx-c*T)]:0;}
function terrAt(bag,rows,cols,T,lat,lon){const span=Math.PI/rows,X=cols*T,inv=T/span;
  let fx=(lon+Math.PI)*inv-0.5;fx%=X;if(fx<0)fx+=X;const fy=(Math.PI/2-lat)*inv-0.5,x0=fx|0,y0=Math.floor(fy),tx=fx-x0,ty=fy-y0;
  return (terrTap(bag,rows,cols,T,x0,y0)*(1-tx)+terrTap(bag,rows,cols,T,x0+1,y0)*tx)*(1-ty)+(terrTap(bag,rows,cols,T,x0,y0+1)*(1-tx)+terrTap(bag,rows,cols,T,x0+1,y0+1)*tx)*ty;}
// the nine neighbours of a tile. Past either pole the row comes back on the opposite meridian, upside down
function terrCells(r,c,rows,cols){const cells=[];
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){let rr=r+j,cc=c+i,flip=false;
    if(rr<0){rr=-rr-1;cc+=cols>>1;flip=true;}else if(rr>=rows){rr=2*rows-1-rr;cc+=cols>>1;flip=true;}
    cells.push({rr,cc:((cc%cols)+cols)%cols,flip});}
  return cells;}
function terrPaste(D,tiles,cells){const W=Math.sqrt(D.length)|0,T=W/3;
  for(let j=0;j<3;j++)for(let i=0;i<3;i++){const t=tiles[j*3+i],flip=cells[j*3+i].flip;
    for(let y=0;y<T;y++)D.set(t.subarray((flip?T-1-y:y)*T,(flip?T-1-y:y)*T+T),(j*T+y)*W+i*T);}}
// every longitude meets at the pole, so the cap is a disk rather than three columns of a lat/lon block
function terrDisk(D,bag,rows,cols,T,north,rhoMax){const W=Math.sqrt(D.length)|0,lim=0.5+3/W,lim2=lim*lim,span=Math.PI/rows,inv=T/span,X=cols*T,two=2*rhoMax;
  for(let iy=0;iy<W;iy++){const dy=(iy+0.5)/W-0.5,dy2=dy*dy,row=iy*W;
    for(let ix=0;ix<W;ix++){const dx=(ix+0.5)/W-0.5,rad2=dx*dx+dy2;
      if(rad2>lim2){D[row+ix]=0;continue;}
      const rho=Math.sqrt(rad2)*two,lon=Math.atan2(-dy,dx),lat=north?Math.PI/2-rho:-Math.PI/2+rho;
      let fx=(lon+Math.PI)*inv-0.5;fx%=X;if(fx<0)fx+=X;const fy=(Math.PI/2-lat)*inv-0.5,x0=fx|0,y0=Math.floor(fy),tx=fx-x0,ty=fy-y0;
      D[row+ix]=(terrTap(bag,rows,cols,T,x0,y0)*(1-tx)+terrTap(bag,rows,cols,T,x0+1,y0)*tx)*(1-ty)+(terrTap(bag,rows,cols,T,x0,y0+1)*(1-tx)+terrTap(bag,rows,cols,T,x0+1,y0+1)*tx)*ty;}}}
function terrTick(now){if(now<TERR.next)return;TERR.next=now+300;const m=bodies.moon;if(!m||!solar.visible)return;const u=m.mesh.material.uniforms;
  const cam=m.mesh.worldToLocal(_v.copy(camera.position)),d=cam.length(),altKm=(d-1)*m.Rkm;
  const foot=altKm*2*Math.tan(camera.fov*DEG/2)/(innerHeight*renderer.getPixelRatio()); // km of ground under one pixel, straight down
  let k=Math.ceil(Math.log2(15.16/Math.max(foot,1e-3)));if(k<TERR.min||d>40){if(TERR.have){u.uElvRect.value.w=0;TERR.have=null;}TERR.want=null;return;}
  k=Math.min(k,TERR.max);while(TERR.dead[k]&&k>TERR.min)k--;if(TERR.dead[k])return;
  const lat=Math.asin(clamp(cam.y/d,-1,1)),lon=Math.atan2(-cam.z,cam.x),rows=1<<k,cols=2<<k,span=Math.PI/rows;
  const r=clamp(Math.floor((Math.PI/2-lat)/span),0,rows-1),c=((Math.floor((lon+Math.PI)/span)%cols)+cols)%cols;
  const polar=(r===0||r===rows-1)&&cols>=8,north=r===0,rhoMax=span*1.35,key=polar?k+(north?':N':':S'):k+':'+r+':'+c;
  if(key===TERR.have||key===TERR.want||TERR.busy)return;TERR.want=key;TERR.busy=true;
  const cells=polar?null:terrCells(r,c,rows,cols),jobs=[];
  if(polar){const nR=2,r0=north?0:rows-nR;for(let rr=0;rr<nR;rr++)for(let cc=0;cc<cols;cc++)jobs.push(terrTile(k,r0+rr,cc));}
  else for(const q of cells)jobs.push(terrTile(k,q.rr,q.cc));
  Promise.all(jobs).then(ts=>{TERR.busy=false;if(TERR.want!==key)return;const T=TERR.T,W=3*T;if(!TERR.data)TERR.data=new Float32Array(W*W);const D=TERR.data;
    if(polar){const bag=new Array(rows*cols),nR=2,r0=north?0:rows-nR;for(let i=0;i<ts.length;i++)bag[(r0+(i/cols|0))*cols+i%cols]=ts[i];terrDisk(D,bag,rows,cols,T,north,rhoMax);}
    else terrPaste(D,ts,cells);
    if(!TERR.tex){const lin=!!renderer.extensions.get('OES_texture_float_linear');
      // smooth lookups need a texture the GPU can blend: 32-bit floats where it can, 16-bit floats (always blendable) otherwise
      TERR.half=!lin;TERR.tex=new THREE.DataTexture(lin?D:new Uint16Array(W*W),W,W,THREE.RedFormat,lin?THREE.FloatType:THREE.HalfFloatType);
      TERR.tex.minFilter=TERR.tex.magFilter=THREE.LinearFilter;TERR.tex.wrapS=TERR.tex.wrapT=THREE.ClampToEdgeWrapping;}
    if(TERR.half){const H=TERR.tex.image.data;for(let i=0;i<D.length;i++)H[i]=THREE.DataUtils.toHalfFloat(D[i]);}
    TERR.tex.needsUpdate=true;u.uElv.value=TERR.tex;
    // lat/lon block: west edge, top, angle it spans, on. Polar cap: radius from the pole, 2 north / 3 south
    if(polar)u.uElvRect.value.set(0,0,rhoMax,north?2:3);
    else u.uElvRect.value.set(-Math.PI+(c-1)*span,Math.PI/2-(r-1)*span,3*span,1);
    TERR.have=key;TERR.level=k;
  }).catch(()=>{TERR.busy=false;TERR.want=null;TERR.dead[k]=true;}); // this level is not there (not uploaded yet, or offline): stay at the level above
}
