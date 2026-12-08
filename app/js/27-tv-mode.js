/* ================= TV MODE =================
   A hands-free tour for a television: no interface, the camera slowly circling each stop, a small caption. Started from the title
   screen ("Watch on TV", or ?tv=1). Remote: right/left skip, OK or Space pauses, Back or Esc leaves. */
LOADER.stage('Finishing up');
const TV={on:false,i:-1,t:0,paused:false,cap:null,f:0,fT:0,saved:null};
// each stop: a name and a few facts, shown one after another while the camera circles
const TV_STOPS=[
 {name:'The Solar System',go:()=>{if((tier==='solar'||tier==='surface')&&active==='sol')solarOverview();else fadeTo(()=>enterSolar());},facts:[
  'Eight planets circle the Sun, each shown where it really is today.',
  'Sunlight takes about 8 minutes to reach Earth, and more than 4 hours to reach Neptune.',
  'The Sun holds 99.86% of all the mass in the Solar System.',
  'Distances are compressed here, so the outer planets fit on the screen.']},
 {name:'Earth',go:()=>goFocus('body:earth'),facts:[
  'The only world known to have life, and liquid water on its surface.',
  'These are real clouds: the last full day of them, as NASA’s satellites photographed them.',
  'Earth turns once every 23 hours 56 minutes and circles the Sun at about 30 km per second.',
  'On the night side, city lights trace where people live.']},
 {name:'The Moon',go:()=>goFocus('body:moon'),facts:[
  'Earth’s only natural satellite, 384,400 km away on average.',
  'It always shows us the same face: it turns exactly once for every orbit.',
  'Twelve astronauts walked on its surface between 1969 and 1972.',
  'It drifts about 3.8 cm farther from Earth every year.']},
 {name:'Jupiter',go:()=>goFocus('body:jupiter'),facts:[
  'The largest planet: more than twice the mass of all the other planets put together.',
  'Its Great Red Spot is a storm wider than Earth, watched for more than 150 years.',
  'A day on Jupiter lasts less than 10 hours.',
  'Its moon Ganymede is the largest moon in the Solar System, bigger than the planet Mercury.']},
 {name:'Saturn',go:()=>goFocus('body:saturn'),facts:[
  'Its rings are mostly water ice, in pieces from dust grains to chunks the size of a house.',
  'The main rings are about 280,000 km across, yet mostly only about ten metres thick.',
  'Saturn is so light for its size that it is less dense than water.',
  'Its largest moon, Titan, has a thick atmosphere and lakes of liquid methane.']},
 {name:'The Sun',go:()=>goFocus('body:sun'),facts:[
  'An ordinary yellow star, about 4.6 billion years old: halfway through its life.',
  'In its core, at about 15 million °C, it fuses some 600 million tonnes of hydrogen every second.',
  'The grains on its surface are rising columns of hot gas, each about 1,000 km across.',
  'In about 5 billion years it will swell into a red giant.']},
 {name:'The Orion Nebula',go:()=>{const i=SKY.ready?SKY.dso.findIndex(o=>o[5]==='M 42'):-1;if(i>=0)goFocus('neb:dso:'+i);else tvNext(1);},facts:[
  'A stellar nursery about 1,344 light-years away, where new stars are being born.',
  'The nearest large star-forming region to Earth.',
  'Its glow is hydrogen gas lit up by the hot young stars of the Trapezium cluster inside it.',
  'You can see it with the naked eye, as a fuzzy patch in Orion’s sword.']},
 {name:'M87*',go:()=>{if(!fading)fadeTo(()=>enterBH('m87'));},facts:[
  'A black hole 6.5 billion times the mass of the Sun, at the heart of the galaxy M87, 55 million light-years away.',
  'In 2019 it became the first black hole ever photographed, by the Event Horizon Telescope.',
  'Its gravity bends light: the glowing disk behind it appears lifted above and below the black shadow.',
  'It fires a jet of particles about 5,000 light-years long, at nearly the speed of light.']},
 {name:'The Milky Way',go:()=>goFocus('gal:milkyway'),facts:[
  'Our galaxy: a barred spiral of 100 to 400 billion stars.',
  'It is about 100,000 light-years across; the Sun sits some 26,000 light-years from its centre.',
  'The Sun takes about 230 million years to travel once around it.',
  'At its heart lies Sagittarius A*, a black hole of 4.3 million Suns.']}];
const TV_FACT=7.5; // seconds per fact
/* After the curated stops the tour never ends: it draws, in shuffled order, from everything the site can show (every planet and
   moon, the black holes, the nebulae you can fly into, the galaxies, nearby star systems with planets), with facts taken from the
   site's own descriptions and numbers. A stop is never repeated until the whole pool has been seen. */
const sents=t=>String(t||'').replace(/ Click[^.]*\.|Drag[^.]*\.|scroll[^.]*\./gi,'').split(/\.\s+/).map(x=>x.trim().replace(/\.?$/,'.')).filter(x=>x.length>12);
const big=n=>n>=1e9?fmt(n/1e9,n>=1e10?0:1)+' billion':n>=1e6?fmt(n/1e6,n>=1e7?0:1)+' million':fmt(n);
function tvPool(){const P=[],seen=new Set(TV_STOPS.map(x=>x.name));const add=(name,facts,go)=>{facts=facts.filter(Boolean).slice(0,4);if(facts.length>=2&&!seen.has(name)){seen.add(name);P.push({name,facts,go});}};
  try{planetList.concat(moonList).forEach(b=>{if(b.sys!=='sol')return;const f=sents(b.desc).slice(0,2);
    f.push('Its radius is '+fmt(b.Rkm)+' km'+(b.Rkm>7000||b.Rkm<4000?', '+fmt(b.Rkm/6371,2)+' times Earth\u2019s':'')+'.');
    if(b.kind==='planet'){f.push('A year here lasts '+(b.P<700?fmt(b.P)+' Earth days':fmt(b.P/365.25,1)+' Earth years')+'.');if(b.rotH)f.push('One turn on its axis takes '+(Math.abs(b.rotH)<48?fmt(Math.abs(b.rotH),1)+' hours':fmt(Math.abs(b.rotH)/24,0)+' Earth days')+(b.rotH<0?', spinning backwards':'')+'.');}
    else if(b.parent&&b.P)f.push('It circles '+b.parent.name+' every '+fmt(Math.abs(b.P),1)+' days'+(b.P<0?', backwards':'')+'.');
    add(b.name,f,()=>goFocus('body:'+b.key));});}catch(e){}
  try{Object.keys(BHS).forEach(k=>{const B=BHS[k],z=bhSize(B.M);add(B.name,[...sents(B.note).slice(0,2),'It has '+big(B.M)+' times the mass of the Sun.','Its event horizon is '+sizeText(2*z.rs)+' across: anything that falls inside can never come back out.'],()=>{if(!fading)fadeTo(()=>enterBH(k));});});}catch(e){}
  try{if(SKY.ready)SKY.dso.forEach((o,i)=>{if(!isNebType(o[2])||o[2]==='DN'||o[5]==='M 42')return;const nm=MESSIER[o[5]]||o[4]||(o[5]&&o[5].replace(/^M /,'Messier '));if(!nm||!(o[5]&&o[5][0]==='M'||MESSIER[o[5]]))return;
    const what={Neb:'A glowing cloud of gas and dust, the kind of place where new stars are born.',PN:'A dying star has puffed off its outer layers, and its hot core makes them glow. The Sun will do this one day.',SNR:'The expanding wreck of a star that exploded as a supernova.','OC+Neb':'A young star cluster still wrapped in the gas it formed from.'}[o[2]];
    add(nm,[what,(DSO_T[o[2]]||'Nebula')+(o[8]&&SKY.conName[o[8]]?' in the constellation '+SKY.conName[o[8]]:'')+'.','In catalogues it is '+o[5].replace(' ','\u00a0')+(o[6]&&o[6]!==o[5]?' (also '+o[6]+')':'')+'.','What you see is a model built from its type and size, not a photograph.'],()=>goFocus('neb:dso:'+i));});}catch(e){}
  try{GALAXIES.forEach(G=>{if(G[0]==='mw')return;add(G[1],[...sents(G[9]).slice(0,2),G[2].split(' · ').pop().replace(/^./,c=>c.toUpperCase())+' galaxy, '+(G[6]<1?fmt(G[6]*1000)+' thousand':fmt(G[6],G[6]<10?1:0)+' million')+' light-years away.','About '+fmt(G[7])+' thousand light-years across, with '+G[8]+' stars.'],()=>goFocus('ugal:'+G[0]));});}catch(e){}
  try{STARS.forEach(S=>{if(S[0]==='Sun'||!/confirmed/.test(S[6]))return;add(S[0]+' system',[...sents(S[8]).slice(0,2),'A '+S[4]+' star, '+fmt(S[3],1)+' light-years away: its light set out '+fmt(S[3],0)+' years ago.','Planets: '+S[6]+'.'],()=>{if(!fading)fadeTo(()=>enterSystemOf(S[0]));});});}catch(e){}
  for(let i=P.length-1;i>0;i--){const j=(Math.random()*(i+1))|0;[P[i],P[j]]=[P[j],P[i]];}return P;}
function tvShow(){const st=tvStop_();if(!TV.cap){TV.cap=document.createElement('div');TV.cap.id='tvCap';TV.cap.innerHTML='<b></b><span></span>';document.body.appendChild(TV.cap);}
  const b=TV.cap.firstChild,sp=TV.cap.lastChild;b.textContent=st.name;sp.classList.add('out');
  setTimeout(()=>{sp.textContent=st.facts[TV.f%st.facts.length];sp.classList.remove('out');},TV.f?450:0);TV.cap.classList.add('on');}
function tvStop_(){return TV.list[TV.i];}
function tvNext(d){if(!TV.on)return;
  if(d<0){if(TV.i>0)TV.i--;}else{TV.i++;while(TV.i>=TV.list.length){let p=tvPool();if(!p.length)p=TV_STOPS.slice();if(p[0]&&TV.list.length&&p[0].name===TV.list[TV.list.length-1].name)p.push(p.shift());TV.list.push(...p);}}
  TV.t=0;TV.f=0;TV.fT=0;const st=tvStop_();if(CK.on)$('#bCockpit').click();try{st.go();}catch(e){console.warn('TV stop failed',st.name,e);}tvShow();}
// the tour shows the sky clean: every layer and the orbit lines off, without touching the visitor's saved choices
function tvStart(){if(TV.on)return;TV.on=true;TV.paused=false;TV.saved={lf:Object.assign({},LF),orbits:orbitsOn};
  Object.keys(LF).forEach(k=>LF[k]=false);orbitsOn=false;document.body.classList.add('nohud','tv');TV.list=TV_STOPS.slice();TV.i=-1;tvNext(1);}
function tvStop(){if(!TV.on)return;TV.on=false;if(TV.saved){Object.assign(LF,TV.saved.lf);orbitsOn=TV.saved.orbits;TV.saved=null;}
  document.body.classList.remove('nohud','tv','hudpeek');if(TV.cap)TV.cap.classList.remove('on');
  if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});toast('TV mode ended',2000);}
function tvTick(dt){const now=performance.now()/1000,rdt=Math.min(1,now-(TV.last||now));TV.last=now; // facts run on real time, even on a slow TV
  if(!TV.on||TV.paused||fading)return;if(!C.flight)C.gTh+=dt*0.05; // a slow circle around each stop
  const st=tvStop_();TV.t+=rdt;TV.fT+=rdt;
  if(TV.fT>TV_FACT){TV.fT=0;TV.f++;if(TV.f>=st.facts.length){tvNext(1);return;}tvShow();}}
addEventListener('cosmossian:entered',()=>{if(window.__tv)setTimeout(tvStart,600);if(window.__stream==='tv')strmUHD(new URLSearchParams(location.search).get('uhd')==='1'?3840:0);});
if(window.__tv&&!window.__intro)setTimeout(tvStart,600); // the title screen may have finished before this script ran
addEventListener('keydown',e=>{if(!TV.on)return;const k=e.key;let used=true;
  if(k==='ArrowRight'||k==='MediaTrackNext'||k==='ChannelUp')tvNext(1);
  else if(k==='ArrowLeft'||k==='MediaTrackPrevious'||k==='ChannelDown')tvNext(-1);
  else if(k==='Enter'||k===' '||k==='MediaPlayPause'||k==='MediaPlay'||k==='MediaPause'){TV.paused=!TV.paused;toast(TV.paused?'Paused':'Playing',1400);}
  else if(k==='Escape'||k==='Backspace'||k==='BrowserBack'||k==='GoBack')tvStop();
  else used=false;
  if(used){e.preventDefault();e.stopImmediatePropagation();}},true);

/* ---------- start-up: compile the shaders in the background while the title screen shows ---------- */
// renderer.compile only hands the shaders to the GPU; with Chrome's parallel compiling (KHR_parallel_shader_compile) we can then ask,
// without waiting, whether each one is finished. The explorer draws its first frames behind the title only after that, so the page never freezes.
const WARM={state:0};
// Every program is linked first and none is queried until all are done, so Chrome compiles them side by side on its worker threads
// (three.js r128 would otherwise wait for each one in turn, freezing the title screen). While they compile, three.js is told the programs
// have no uniforms; once all are finished those placeholder programs are dropped, and the real ones come straight from Chrome's program cache.
function warmShaders(done){if(WARM.state)return;WARM.state=1;
  const gl=renderer.getContext(),ext=gl.getExtension('KHR_parallel_shader_compile'),t0=performance.now(),mats=new Set();
  const fin=()=>{if(WARM.state===2)return;mats.forEach(m=>{try{m.dispose();}catch(e){}});WARM.state=2;done();};
  if(ext){scene.traverse(o=>{const m=o.material;if(m)(Array.isArray(m)?m:[m]).forEach(x=>mats.add(x));});
    const gpp=gl.getProgramParameter;gl.getProgramParameter=function(p,n){return n===gl.ACTIVE_UNIFORMS||n===gl.ACTIVE_ATTRIBUTES?0:gpp.call(this,p,n);};
    try{scene.updateMatrixWorld();renderer.compile(scene,camera);}catch(e){}
    try{renderer.compile(nebScene,bhCam);renderer.compile(bhScene,bhCam);}catch(e){} // the nebula and black-hole renderers: their first use no longer stalls
    delete gl.getProgramParameter;}
  else{try{scene.updateMatrixWorld();renderer.compile(scene,camera);}catch(e){}fin();return;}
  const poll=()=>{let ok=true;try{for(const p of renderer.info.programs||[])if(!gl.getProgramParameter(p.program,ext.COMPLETION_STATUS_KHR)){ok=false;break;}}catch(e){}
    if(ok||performance.now()-t0>24000)fin();else setTimeout(poll,100);};
  setTimeout(poll,100);}

// satellites, debris and meteorites are not needed on the title screen: fetch them once the visitor is in
afterEntry(()=>{const get=(u,f)=>fetch(u).then(r=>r.ok?r.json():null).then(j=>{if(j)f(j);}).catch(()=>{});
  get('/api/debris.json',initDebris);get('/data/meteorites.json',initMeteorites);});

/* ---------- installable app (PWA) ---------- */
if('serviceWorker' in navigator&&location.protocol==='https:')addEventListener('load',()=>setTimeout(()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}),4000));

