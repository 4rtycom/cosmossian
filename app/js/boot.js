/* Loading screen. It follows the real build of the explorer from the moment the page opens (engine files, each part of the
   explorer through yieldUI in app/js/00-core.js, shader compiling) and is shown when you press Explore on the title screen:
   it runs to 100% and fades into the map. If everything is ready by then it still plays briefly, so the step feels deliberate.
   window.__boot: mark(fraction, text) sets a floor and a label; stage(text) only a label; step() counts one built part;
   show() puts it on screen and returns a promise that resolves when it starts to fade into the map. */
(function(){
  const el=document.getElementById('boot');if(!el)return;
  const $=id=>document.getElementById(id),bar=$('bootBar'),pct=$('bootPct'),stg=$('bootStage'),fact=$('bootFact');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches,T0=performance.now();
  // how many parts the explorer builds: learnt on the first full start, kept for the next one
  let N=34;try{N=+localStorage.getItem('cs-boot-n')||34;}catch(e){}
  let floor=0.04,label='Loading',steps=0,shown=0,target=0.04,finished=false,visible=false,S0=0,resolve=null,ft=0,raf=0,last=0;
  const setLabel=t=>{if(!t||t===label)return;label=t;if(!visible){stg.textContent=t;return;}stg.style.opacity=0;setTimeout(()=>{stg.textContent=label;stg.style.opacity=1;},reduce?0:180);};
  const B=window.__boot={};
  B.mark=(f,t)=>{floor=Math.max(floor,f);setLabel(t);};
  B.stage=t=>setLabel(t);
  // the explorer's build runs from 30% to 88%; the shaders take it to the end
  B.step=()=>{if(finished)return;steps++;floor=Math.max(floor,0.30+0.58*Math.min(1,steps/N));};
  function done(){if(finished)return;finished=true;setLabel('Ready');clearInterval(pl);try{if(steps>8)localStorage.setItem('cs-boot-n',String(steps));}catch(e){}}
  addEventListener('cosmossian:ready',done,{once:true});
  // errors (no WebGL, engine missing) set __explorerReady without the event
  const pl=setInterval(()=>{if(window.__explorerReady)done();},250);
  B.show=()=>new Promise(r=>{if(visible){r();return;}visible=true;resolve=r;S0=performance.now();
    if(finished)label='Ready';stg.textContent=label;
    // a still, deep field of stars, drawn once
    {const cv=$('bootSky'),g=cv.getContext('2d'),d=Math.min(devicePixelRatio||1,2),W=innerWidth,H=innerHeight;cv.width=W*d;cv.height=H*d;g.scale(d,d);
      let s=7;const rr=()=>(s=(s*16807)%2147483647)/2147483647;const n=Math.round(Math.min(1400,W*H/900));
      for(let i=0;i<n;i++){const m=Math.pow(rr(),6),a=0.15+0.55*Math.pow(rr(),1.6)+m*0.6;g.fillStyle='rgba('+(rr()<.2?'255,232,206':rr()<.3?'206,220,255':'255,255,255')+','+Math.min(1,a)+')';
        const x=rr()*W,y=rr()*H,z=0.6+m*1.6;if(z<1)g.fillRect(x,y,1,1);else{g.beginPath();g.arc(x,y,z*0.8,0,6.283);g.fill();}}}
    {const img=el.querySelector('img'),nm=el.querySelector('.b-name');img.onload=()=>img.classList.add('ok');img.onerror=()=>{img.remove();nm.classList.add('ok');};img.src='logo.png';}
    // one true thing at a time while you wait
    const F=['Light from the Sun takes about 8 minutes and 20 seconds to reach Earth.','The Andromeda Galaxy is 2.5 million light-years away: you see it as it was before modern humans existed.',
      'Every planet here is where it really is right now, computed from the VSOP87 planetary theory.','The Milky Way holds between 100 and 400 billion stars. The Sun is one of them, 26,000 light-years from the centre.',
      'Sagittarius A*, the black hole at the centre of our galaxy, has 4.3 million times the mass of the Sun.','Saturn\'s rings span about 280,000 km, yet most of them are only tens of metres thick.',
      'The Orion Nebula, 1,344 light-years away, is the nearest large nursery of new stars.','Olympus Mons on Mars rises about 22 km above its plains, more than twice the height of Everest above sea level.'];
    let fi=Math.floor(Math.random()*F.length);fact.textContent=F[fi];
    ft=setInterval(()=>{if(reduce){fact.textContent=F[fi=(fi+1)%F.length];return;}fact.style.opacity=0;setTimeout(()=>{fact.textContent=F[fi=(fi+1)%F.length];fact.style.opacity=1;},600);},5200);
    el.classList.add('show');requestAnimationFrame(()=>el.classList.add('on'));last=performance.now();raf=requestAnimationFrame(tick);});
  // the bar: eases towards the real progress, and creeps a little inside a long step so it never looks stuck
  function tick(now){const dt=Math.min(0.1,(now-last)/1000);last=now;
    // already built: a short, even run to 100%
    const quick=finished&&steps>0&&shown<0.02;if(quick)target=0;
    const ceil=finished?1:Math.min(0.985,floor+0.08);target=Math.max(target,finished?Math.min(1,(now-S0)/1100):floor);if(!finished&&target<ceil)target+=(ceil-target)*dt*0.06;
    shown+=(target-shown)*Math.min(1,dt*(finished?8:3.2));if(finished&&target>=1&&1-shown<0.003)shown=1;
    bar.style.width=(shown*100).toFixed(2)+'%';pct.textContent=Math.floor(shown*100)+'%';el.setAttribute('aria-valuenow',String(Math.floor(shown*100)));
    if(!finished&&now-S0>12000)el.classList.add('slow');
    // never keep anyone waiting beyond 30 s after pressing Explore
    if(!finished&&now-S0>30000)done();
    if(finished&&shown>=1){cancelAnimationFrame(raf);setTimeout(close,reduce?0:420);return;}
    raf=requestAnimationFrame(tick);}
  function close(){clearInterval(ft);el.classList.add('out');const r=resolve;resolve=null;if(r)r();setTimeout(()=>el.remove(),1100);}
})();
