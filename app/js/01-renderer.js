/* ================= RENDERER ================= */
const canvas=$('#scene');
let renderer;
try{
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,logarithmicDepthBuffer:true,powerPreference:'high-performance'});
}catch(e){document.body.insertAdjacentHTML('beforeend','<div id="err">WebGL is not available in this browser, so the 3D view cannot start.</div>');window.__explorerReady=true;return;}
renderer.setClearColor(0x020308,1);
// Do not ask the GPU whether each shader compiled right after linking it: that question makes the browser wait for every compile in turn
// (very slow in Chrome on Windows, which translates each shader for Direct3D). Add ?glcheck to the address to get the error reports back.
renderer.debug.checkShaderErrors=/[?&]glcheck/.test(location.search);
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(50,1,1e-5,2e5);camera.layers.enable(1); // layer 1: fixed-screen-size sprites (not drawn in the cockpit camera feed)
let quality='ultra';
const maxOct=()=>quality==='ultra'?14:11;
function pixelRatio(){if(window.__uhdW)return Math.min(4,Math.max(1,window.__uhdW/innerWidth)); // stream recordings: the picture is rendered at a fixed width (3840 = 4K), whatever the window size
  const d=window.devicePixelRatio||1;return quality==='ultra'?Math.min(2,Math.max(1.5,d)):Math.min(d,1);}
function resize(){renderer.setPixelRatio(pixelRatio());renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
addEventListener('resize',resize);resize();
// build the icon rail from the existing buttons (same elements, so every action keeps working)
(function(){const q=x=>document.querySelector(x);const svg=p=>'url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="none" stroke="black" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>')+'")';
  const IC={bCockpit:['Fly in cockpit','<path d="M8 1.500l4.500 12.500-4.500-2.600-4.500 2.600z"/>'],
    bReset:['Reset view','<path d="M13 8a5 5 0 1 1-1.600-3.700"/><path d="M13.200 2.300v2.900h-2.900"/>'],
    bLabels:['Layers','<path d="M8 2l6 3-6 3-6-3z"/><path d="M2 8l6 3 6-3"/><path d="M2 11l6 3 6-3"/>'],
    bOrbits:['Orbits','<circle cx="8" cy="8" r="1.700"/><ellipse cx="8" cy="8" rx="6.600" ry="3" transform="rotate(-25 8 8)"/>'],
    bToday:['Jump to today','<circle cx="8" cy="8" r="6.300"/><path d="M8 4.500v3.700l2.400 1.400"/>'],
    bQuality:['Quality','<path d="M8 1.500l1.700 4.800 4.800 1.700-4.800 1.700-1.700 4.800-1.700-4.800-4.800-1.700 4.800-1.700z"/>'],
    bZoom:['Telescope zoom','<circle cx="7" cy="7" r="4.300"/><path d="M10.200 10.200L14 14M5.200 7h3.600M7 5.200v3.600"/>'],
    bExposure:['Sky exposure','<circle cx="8" cy="8" r="6.300"/><circle cx="8" cy="8" r="2.400"/><path d="M8 1.700v3.900M13.500 5l-3.400 1.900M13.500 11l-3.400-1.900M8 14.300v-3.900M2.500 11l3.400-1.900M2.500 5l3.400 1.900"/>'],
    bHud:['Hide interface (H)','<path d="M2 5.500V2h3.500M10.500 2H14v3.500M14 10.500V14h-3.500M5.500 14H2v-3.500"/>'],
    bHelp:['Help','<circle cx="8" cy="8" r="6.500"/><path d="M6.300 6.300a1.800 1.800 0 1 1 2.600 1.600c-.6.300-.9.700-.9 1.400"/><path d="M8 11.700v.1"/>']};
  const rail=document.createElement('nav');rail.className='rail';rail.setAttribute('aria-label','Actions');
  const add=(el,tip,ic,sec)=>{if(!el)return;el.classList.remove('pill','infobtn');el.classList.add('ric');if(sec)el.classList.add('sec');el.dataset.tip=tip;if(!el.getAttribute('aria-label'))el.setAttribute('aria-label',tip);if(ic)el.style.setProperty('--ic',svg(ic));rail.appendChild(el);};
  const div=sec=>{const g=document.createElement('span');g.className='raildiv'+(sec?' sec':'');g.setAttribute('aria-hidden','true');rail.appendChild(g);};
  // top to bottom: fly, zoom, view tools, help and support, then the fold key
  add(q('#bCockpit'),...IC.bCockpit);div();
  [['#zIn','Zoom in','<path d="M8 3v10M3 8h10"/>'],['#zOut','Zoom out','<path d="M3 8h10"/>']].forEach(([s,t,ic])=>{const e=q(s);if(e){add(e,t,ic);}});div(true);
  ['bReset','bLabels','bOrbits','bToday','bQuality','bExposure','bZoom','bHud'].forEach(id=>add(q('#'+id),IC[id][0],IC[id][1],true));div(true);
  {const hb=document.createElement('button');hb.type='button';hb.id='bHome';hb.addEventListener('click',()=>{try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}location.reload();});
    add(hb,'Back to the title screen','<path d="M2.500 7.500L8 3l5.500 4.500"/><path d="M4 6.500V13h3V9.500h2V13h3V6.500"/>',true);}
  add(q('#bRoman'),'Roman\'s first images','<circle cx="8" cy="8" r="2.200"/><path d="M8 1.500v3M8 11.500v3M1.500 8h3M11.500 8h3M3.400 3.400l2 2M10.600 10.600l2 2M12.600 3.400l-2 2M5.400 10.600l-2 2"/>',true);  add(q('#bHelp'),IC.bHelp[0],IC.bHelp[1],true);add(q('#bCoffee'),'Buy me a coffee',null,true);add(q('#bAbout'),'About the data',null,true);div();
  const fold=document.createElement('button');fold.type='button';fold.id='railFold';fold.className='ric railfold';fold.dataset.tip='Show fewer buttons';fold.setAttribute('aria-label','Show more or fewer buttons');
  fold.innerHTML='<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7.500l3-3 3 3"/></svg>';rail.appendChild(fold);
  document.body.appendChild(rail);const z=q('.zoom');if(z)z.remove();
  // the quality button's name changes with its state: keep the hover name in step
  const bq=q('#bQuality');if(bq&&window.MutationObserver)new MutationObserver(()=>{bq.dataset.tip=bq.textContent.trim()||'Quality';}).observe(bq,{childList:true,characterData:true,subtree:true});if(bq)bq.dataset.tip=bq.textContent.trim()||'Quality';
})();
// panels fold away and open again; the choice is remembered on this device
(function(){const q=x=>document.querySelector(x);let st={};try{st=JSON.parse(localStorage.getItem('cl-fold')||'{}')||{};}catch(e){}
  const save=()=>{try{localStorage.setItem('cl-fold',JSON.stringify(st));}catch(e){}};
  const wire=(btn,box,key,def)=>{if(!btn||!box)return;const set=f=>{box.classList.toggle('folded',f);btn.setAttribute('aria-expanded',String(!f));};set(key in st?!!st[key]:def);
    btn.addEventListener('click',e=>{e.stopPropagation();const f=!box.classList.contains('folded');st[key]=f;set(f);save();});};
  const small=innerWidth<=860;wire(q('#teleFold'),q('#tele'),'tele',small);wire(q('#railFold'),q('.rail'),'rail',small);
  {const rf=q('#railFold'),rl=q('.rail');if(rf&&rl){const t=()=>{rf.dataset.tip=rl.classList.contains('folded')?'Show all buttons':'Show fewer buttons';};t();rf.addEventListener('click',()=>setTimeout(t,0));}}
  wire(q('#ladFold'),q('.ladder'),'ladder',innerWidth<=860);wire(q('#bMore'),q('.pills'),'pills',true);})();
(function(){const R=document.documentElement,q=x=>document.querySelector(x),dock=q('.dock'),lad=q('.ladder'),tele=q('#tele');
  const upd=()=>{R.style.setProperty('--dock-h',(dock?dock.offsetHeight:0)+'px');R.style.setProperty('--lad-h',(lad?lad.offsetHeight:0)+'px');{const tc=q('.titlecard');R.style.setProperty('--title-h',(tc?tc.offsetHeight:0)+'px');R.style.setProperty('--lad-w',(lad?lad.offsetWidth:0)+'px');const rl=q('.rail');R.style.setProperty('--rail-w',(rl?rl.offsetWidth:0)+'px');}
    const tv=tele&&tele.offsetHeight>0&&getComputedStyle(tele).visibility!=='hidden'&&+getComputedStyle(tele).opacity>0.05;R.style.setProperty('--tele-h',(tv?tele.offsetHeight:0)+'px');};
  if(window.ResizeObserver){const ro=new ResizeObserver(upd);[dock,lad,tele,q('.rail')].forEach(e=>e&&ro.observe(e));}addEventListener('resize',upd);setInterval(upd,700);upd();})();

