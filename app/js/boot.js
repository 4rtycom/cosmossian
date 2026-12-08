/* Loading screen between the title screen and the map. Progress is followed from the moment the page opens: the engine files
   arriving, each part of the explorer being built (app/js/00-core.js counts them through yieldUI) and the shaders compiling.
   When you press Explore, intro.js calls __boot.show(); the screen fades in over the warp, runs to 100% and fades out onto the map.
   window.__boot (a promise, resolved when the screen has faded out): show(); mark(fraction, text) sets a floor and a label;
   stage(text) only a label; step() counts one built part. */
(function(){
  const el=document.getElementById('boot');if(!el)return;
  const $=id=>document.getElementById(id),bar=$('bootBar'),pct=$('bootPct'),stg=$('bootStage'),fact=$('bootFact');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches,T0=performance.now();
  // how many parts the explorer builds: learnt on the first full start, kept for the next one
  let N=34;try{N=+localStorage.getItem('cs-boot-n')||34;}catch(e){}
  let floor=0.04,label='Loading',steps=0,shown=0,target=0.04,finished=false,resolve;
  const B=window.__boot=new Promise(r=>resolve=r);
  B.finished=false;
  const setLabel=t=>{if(!t||t===label)return;label=t;stg.style.opacity=0;setTimeout(()=>{stg.textContent=t;stg.style.opacity=1;},reduce?0:180);};
  B.mark=(f,t)=>{floor=Math.max(floor,f);setLabel(t);};
  B.stage=t=>setLabel(t);
  // the explorer's build runs from 30% to 88%; the shaders take it to the end
  B.step=()=>{if(finished)return;steps++;floor=Math.max(floor,0.30+0.58*Math.min(1,steps/N));};
  // logo, or the name in type if the file is missing
  {const img=el.querySelector('img'),nm=el.querySelector('.b-name');img.onload=()=>img.classList.add('ok');img.onerror=()=>{img.remove();nm.classList.add('ok');};img.src='logo.png';}
  // a still, deep field of stars, drawn once
  {const cv=$('bootSky'),g=cv.getContext('2d'),d=Math.min(devicePixelRatio||1,2),W=innerWidth,H=innerHeight;cv.width=W*d;cv.height=H*d;g.scale(d,d);
    let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;const n=Math.round(Math.min(1400,W*H/900));
    for(let i=0;i<n;i++){const m=Math.pow(r(),6),a=0.15+0.55*Math.pow(r(),1.6)+m*0.6;g.fillStyle='rgba('+(r()<.2?'255,232,206':r()<.3?'206,220,255':'255,255,255')+','+Math.min(1,a)+')';
      const x=r()*W,y=r()*H,z=0.6+m*1.6;if(z<1)g.fillRect(x,y,1,1);else{g.beginPath();g.arc(x,y,z*0.8,0,6.283);g.fill();}}}
  let visible=false,shownAt=0;
  B.show=()=>{if(visible)return;visible=true;shownAt=performance.now();el.classList.remove('off');requestAnimationFrame(()=>el.classList.add('on'));};
  // one true thing at a time while you wait
  const F=['Light from the Sun takes about 8 minutes and 20 seconds to reach Earth.','The Andromeda Galaxy is 2.5 million light-years away: you see it as it was before modern humans existed.',
    'Every planet here is where it really is right now, computed from the VSOP87 planetary theory.','The Milky Way holds between 100 and 400 billion stars. The Sun is one of them, 26,000 light-years from the centre.',
    'Sagittarius A*, the black hole at the centre of our galaxy, has 4.3 million times the mass of the Sun.','Saturn\'s rings span about 280,000 km, yet most of them are only tens of metres thick.',
    'The Orion Nebula, 1,344 light-years away, is the nearest large nursery of new stars.','Olympus Mons on Mars rises about 22 km above its plains, more than twice the height of Everest above sea level.'];
  let fi=Math.floor(Math.random()*F.length);fact.textContent=F[fi];
  const ft=setInterval(()=>{if(!visible)return;if(reduce){fact.textContent=F[fi=(fi+1)%F.length];return;}fact.style.opacity=0;setTimeout(()=>{fact.textContent=F[fi=(fi+1)%F.length];fact.style.opacity=1;},600);},5200);
  // the bar: eases towards the real progress, and creeps a little inside a long step so it never looks stuck
  let last=T0,raf=0;
  const tick=now=>{const dt=Math.min(0.1,(now-last)/1000);last=now;
    const ceil=finished?1:Math.min(0.985,floor+0.08);target=Math.max(target,floor);if(!finished&&target<ceil)target+= (ceil-target)*dt*0.06;
    shown+=(target-shown)*Math.min(1,dt*(finished?7:3.2));if(finished&&target-shown<0.002)shown=1;
    bar.style.width=(shown*100).toFixed(2)+'%';pct.textContent=Math.floor(shown*100)+'%';el.setAttribute('aria-valuenow',String(Math.floor(shown*100)));
    if(visible&&!finished&&now-shownAt>12000)el.classList.add('slow');
    if(finished&&shown>=1&&visible){cancelAnimationFrame(raf);setTimeout(close,reduce?0:380);return;}
    raf=requestAnimationFrame(tick);};
  raf=requestAnimationFrame(tick);
  function done(){if(finished)return;finished=true;B.finished=true;setLabel('Ready');try{if(steps>8)localStorage.setItem('cs-boot-n',String(steps));}catch(e){}}
  function close(){clearInterval(ft);clearInterval(pl);const left=Math.max(0,(reduce?0:1400)-(performance.now()-shownAt)); // never just a flash
    setTimeout(()=>{el.classList.add('out');resolve();setTimeout(()=>el.remove(),1000);},left);}
  addEventListener('cosmossian:ready',done,{once:true});
  // errors (no WebGL, engine missing) set __explorerReady without the event; and never keep anyone waiting beyond 30 s
  const pl=setInterval(()=>{if(window.__explorerReady||performance.now()-T0>30000)done();},250);
})();
