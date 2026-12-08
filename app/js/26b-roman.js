/* ================= ROMAN'S FIRST IMAGES: a photo viewer for NASA's newest telescope =================
   The Nancy Grace Roman Space Telescope's first seven images came out on 7 December 2026; six are wide views of the sky,
   shown here at up to 4096 pixels (tools/data/roman_photos.py makes the copies in tex/roman/). Two of them, Orion and the
   Carina Nebula Complex, can also replace the visible-light photograph when you fly through those nebulae. */
function romanList(){return[
  {k:'carina',name:'Carina Nebula Complex',sub:'Gum 31 and NGC 3324 · 7,600 light-years',neb:'carina',
   cap:'A billion-pixel mosaic that Roman built in nine hours. In the middle, the light of massive young stars has hollowed out a bubble of gas called Gum 31. Infrared light gets through dust that hides this region from ordinary telescopes, so millions of stars show, each with the twelve-pointed spikes that mark a Roman picture.'},
  {k:'orion',name:'Orion Nebula',sub:'M42 · 1,400 light-years',neb:'orion',
   cap:'Eight Roman fields stitched into one view of the whole Orion Nebula, the closest large star nursery to Earth. At full size the original shows disks of gas and dust around newborn stars, where planets may be forming.'},
  {k:'lmc',name:'Large Magellanic Cloud',sub:'its central bar · 163,000 light-years',
   cap:'The dense bar across the middle of the Milky Way\'s largest satellite galaxy. Roman measured 10 to 15 million separate stars in this one view, including variable stars that brighten and fade on a steady rhythm, the kind used to measure cosmic distances.'},
  {k:'mwcore',name:'Core of the Milky Way',sub:'towards Sagittarius · 26,000 light-years',
   cap:'Twenty-eight fields of view joined into one look at the centre of our own galaxy: about 300 million stars, with planetary nebulae and clouds of gas lit up by stars being born. The black hole Sagittarius A* lies in this region.'},
  {k:'fornaxa',name:'Fornax A',sub:'NGC 1316 with NGC 1317 · 60 million light-years',
   cap:'A galaxy that has swallowed smaller ones: the faint shells and haze around it are the scattered stars of those mergers, and Roman resolves the haze into single stars. The tidy spiral NGC 1317 sits at its upper left.'},
  {k:'abell3128',name:'Abell 3128',sub:'galaxy cluster · 800 million light-years',cred:'NASA, Caltech/IPAC, STScI',
   cap:'A cluster of a few hundred galaxies, some of them colliding, with thousands of more distant galaxies behind it. This is the kind of census Roman will take of billions of galaxies to map dark matter and dark energy.'}];}
// which Roman picture belongs to a selected object, if any
function romanKey(s){if(!s)return null;try{
  if(s.type==='mwo')return{orion:'orion',carina:'carina',lmcmw:'lmc'}[s.key]||null;
  if(s.type==='dso'&&SKY.ready){const n=SKY.dso[s.key][5];return{'M 42':'orion','M 43':'orion','NGC 3372':'carina','NGC 3324':'carina','NGC 1316':'fornaxa','NGC 1317':'fornaxa'}[n]||null;}
  if(s.type==='ugal')return s.key==='lmc'?'lmc':null;
  if(s.type==='ucl')return s.key==='fornax'?'fornaxa':null;
  if(s.type==='gal')return'mwcore';}catch(e){}return null;}
// the nebula flights: a nebula's own photograph and its Roman infrared one
function romanNebAlt(pk){return{orion:'orion_r',carina:'carina_r',cliffs:'carina_r'}[pk]||null;}
function nebRomanSwap(){if(!NEB)return;const base=NEB.base||NEB.pk,alt=romanNebAlt(base);if(!alt)return;NEB.base=base;NEB.pk=NEB.pk===alt?base:alt;
  if(!nebPhoto(NEB.pk))return;if(NEB.pk===alt)toast('Infrared photograph from NASA\'s Roman Space Telescope, December 2026',3600);if(selected)select(selected);}

const RV={i:0,s:1,x:0,y:0,w:0,h:0,pts:new Map(),pinch:0,open:false};
{const el=$('#roman'),stage=$('#rvStage'),img=$('#rvImg'),HD=matchMedia('(pointer:fine)').matches&&Math.max(screen.width,screen.height)*(devicePixelRatio||1)>1800;
  const L=romanList();
  const apply=()=>{img.style.transform=`translate(${RV.x}px,${RV.y}px) scale(${RV.s})`;};
  const clampV=()=>{const r=stage.getBoundingClientRect(),W=RV.w*RV.s,H=RV.h*RV.s;
    RV.x=W<=r.width?(r.width-W)/2:Math.min(0,Math.max(r.width-W,RV.x));RV.y=H<=r.height?(r.height-H)/2:Math.min(0,Math.max(r.height-H,RV.y));};
  const fit=()=>{const r=stage.getBoundingClientRect(),a=img.naturalWidth/img.naturalHeight||1.5;
    RV.w=Math.min(r.width,r.height*a);RV.h=RV.w/a;img.style.width=RV.w+'px';img.style.height=RV.h+'px';RV.s=1;RV.x=(r.width-RV.w)/2;RV.y=(r.height-RV.h)/2;apply();};
  const zoomAt=(f,cx,cy)=>{const r=stage.getBoundingClientRect(),s=Math.min(Math.max(RV.s*f,1),HD?14:8),k=s/RV.s;
    const px=cx-r.left,py=cy-r.top;RV.x=px-(px-RV.x)*k;RV.y=py-(py-RV.y)*k;RV.s=s;clampV();apply();};
  const show=i=>{RV.i=(i+L.length)%L.length;const P=L[RV.i],src='tex/roman/'+P.k;
    $('#romanTitle').textContent=P.name;$('#rvSub').textContent=P.sub;$('#rvCap').textContent=P.cap;
    $('#rvCred').textContent='Image: '+(P.cred||'NASA, STScI, Caltech/IPAC')+' · Nancy Grace Roman Space Telescope, Wide Field Instrument. Colours stand for infrared filters, blue the shortest wavelengths and red the longest.';
    $('#rvN').textContent=(RV.i+1)+' / '+L.length;$('#rvFly').hidden=!P.neb;
    stage.classList.add('loading');img.onload=()=>{stage.classList.remove('loading');fit();
      if(HD){const hi=new Image();hi.decoding='async';hi.onload=()=>{if(L[RV.i]===P)img.src=hi.src;};hi.src=src+'.jpg';}img.onload=null;};
    img.alt='Roman Space Telescope image: '+P.name;img.src=src+'_2k.jpg';};
  window.romanOpen=k=>{const i=Math.max(0,L.findIndex(p=>p.k===k));el.hidden=false;RV.open=true;show(i);$('#romanClose').focus();};
  const close=()=>{el.hidden=true;RV.open=false;img.removeAttribute('src');};
  $('#bRoman').addEventListener('click',()=>romanOpen(romanKey(selected)||'carina'));
  $('#romanClose').addEventListener('click',close);$('#rvPrev').addEventListener('click',()=>show(RV.i-1));$('#rvNext').addEventListener('click',()=>show(RV.i+1));
  $('#rvFly').addEventListener('click',()=>{const P=L[RV.i];if(!P.neb||fading)return;close();
    fadeTo(()=>{enterNeb('mwo',P.neb);if(romanNebAlt(NEB.pk))nebRomanSwap();});});
  stage.addEventListener('wheel',e=>{e.preventDefault();zoomAt(Math.exp(-e.deltaY*(e.deltaMode===1?0.05:0.0016)),e.clientX,e.clientY);},{passive:false});
  stage.addEventListener('dblclick',e=>zoomAt(RV.s>=4?1/RV.s:2.5,e.clientX,e.clientY));
  stage.addEventListener('pointerdown',e=>{stage.setPointerCapture(e.pointerId);RV.pts.set(e.pointerId,{x:e.clientX,y:e.clientY});RV.pinch=0;});
  stage.addEventListener('pointermove',e=>{const p=RV.pts.get(e.pointerId);if(!p)return;
    if(RV.pts.size===1){RV.x+=e.clientX-p.x;RV.y+=e.clientY-p.y;clampV();apply();}
    else{const o=[...RV.pts.entries()].find(([id])=>id!==e.pointerId)[1],d=Math.hypot(e.clientX-o.x,e.clientY-o.y);if(RV.pinch)zoomAt(d/RV.pinch,(e.clientX+o.x)/2,(e.clientY+o.y)/2);RV.pinch=d;}
    p.x=e.clientX;p.y=e.clientY;});
  const up=e=>{RV.pts.delete(e.pointerId);RV.pinch=0;};stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);
  addEventListener('resize',()=>{if(RV.open&&img.naturalWidth)fit();});
  // while the viewer is open it has the keyboard to itself: the explorer's keys would fly the camera behind it
  addEventListener('keydown',e=>{if(!RV.open)return;const k=e.key;
    if(k==='Escape')close();else if(k==='ArrowLeft')show(RV.i-1);else if(k==='ArrowRight')show(RV.i+1);
    else if(k==='+'||k==='=')zoomAt(1.5,innerWidth/2,innerHeight/2);else if(k==='-')zoomAt(1/1.5,innerWidth/2,innerHeight/2);
    e.stopImmediatePropagation();if(k!=='Tab'&&k!=='Enter'&&k!==' ')e.preventDefault();},true);
}

await yieldUI();
