/* Entrance screen. It sits on top of the explorer, which starts up underneath and is held still until you enter.
   Entering needs the human check (Cloudflare Turnstile) to pass first; after that the Worker's cookie skips it for 30 days.
   Open the page with #explore in the address to go straight to the explorer once the check has passed. */
(function(){
  const el=document.getElementById('intro');if(!el)return;
  const qs=new URLSearchParams(location.search),strm=qs.get('stream');if(strm==='tv'||strm==='cockpit'||strm==='ambient'){window.__stream=strm;document.documentElement.classList.add('stream');}
  const tvParam=qs.get('tv')==='1'||strm==='tv';if(tvParam)window.__tv=true;
  const skip=location.hash==='#explore'||tvParam||!!window.__stream;
  el.hidden=false;window.__intro=true;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv=document.getElementById('introSky'),box=el.querySelector('.intro-c'),go=document.getElementById('introGo');
  const logo=document.getElementById('introLogo'),name=document.getElementById('introName');
  // use the real logo file when it is present next to the page
  logo.addEventListener('load',()=>{logo.hidden=false;name.style.position='absolute';name.style.clip='rect(0 0 0 0)';name.style.width='1px';name.style.height='1px';name.style.overflow='hidden';logo.classList.toggle('in',name.classList.contains('in'));});
  logo.addEventListener('error',()=>{logo.remove();});logo.src='logo.png';
  // PLAIN: the same deep, still star field as the loading screen, without the painted haze
  const PLAIN=true;let bg=null,field=null;const T0=performance.now();let raf=0,done=false,warp=0,warpT=0,W=0,H=0,dpr=1,stars=[],neb=null,mx=0,my=0,px=0,py=0,meteor=null,nextMeteor=3500+Math.random()*7000,g=null;const meteors=[];
  const timers=[];const later=(f,ms)=>timers.push(setTimeout(f,ms));
  const show=(n,ms)=>later(()=>{n.classList.add('in');if(n===name)logo.classList.add('in');},reduce?150:ms);
  // ---- install as an app: Chrome and Edge offer this once the site qualifies; Safari uses Share › Add to Home Screen ----
  {const ib=document.getElementById('introInstall');let ask=null;
    addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;if(ib)ib.hidden=false;});
    addEventListener('appinstalled',()=>{ask=null;if(ib)ib.hidden=true;});
    if(ib)ib.addEventListener('click',e=>{e.preventDefault();if(!ask)return;ask.prompt();ask.userChoice.finally(()=>{ask=null;ib.hidden=true;});});}
  // ---- human check ----
  const hm=document.getElementById('introHumanMsg');let human=false,wantEnter=false,wid=null,fails=0,needVisitor=false;
  const say=t=>{hm.textContent=t||'';};
  // Explore can be pressed at once: the entry animation plays while the check finishes, and the explorer opens only after it has passed.
  function hold(){if(!el.classList.contains('go'))return;warp=0;el.classList.remove('go','wait');go.disabled=false;} // back to the title screen (the widget needs the visitor)
  function pass(){if(human)return;human=true;say('');if(skip||warp){finish();return;}if(wantEnter)enter();}
  function sendToken(t){
    fetch('/api/verify',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({token:t})})
      .then(r=>{if(!r.ok)throw new Error(String(r.status));pass();})
      .catch(()=>{fails++;if(fails>=3){hold();say('We could not confirm you are human. Please reload the page to try again.');return;}
        hold();say('Verification failed, trying again\u2026');setTimeout(()=>{try{turnstile.reset(wid);}catch(e){}},1500);});
  }
  function renderTs(){
    if(wid!==null||human)return;
    try{wid=turnstile.render('#introTs',{sitekey:el.dataset.sitekey,action:'intro',theme:'dark',appearance:'interaction-only',
      callback:sendToken,
      'before-interactive-callback':()=>{needVisitor=true;hold();say('Please confirm you are human to enter.');},
      'after-interactive-callback':()=>{needVisitor=false;say('');},
      'expired-callback':()=>{try{turnstile.reset(wid);}catch(e){}},
      'error-callback':()=>{say('The human check hit a problem, retrying\u2026');},
      'unsupported-callback':()=>{hold();say('Your browser is not supported by the human check. Please try another browser.');}});}
    catch(e){say('The human check could not start. Please reload the page.');}
  }
  function loadTs(){
    if(human)return;if(window.turnstile){renderTs();return;}
    window.__csTurnstile=renderTs;const sc=document.createElement('script');
    sc.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=__csTurnstile';sc.async=true;
    sc.onerror=()=>{hold();say('The human check could not load. Check your connection or content blocker, then reload.');};
    document.head.appendChild(sc);
  }
  // ---- Watch on TV ----
  {const tb=document.getElementById('introTv'),tp=document.getElementById('tvPanel'),tc=document.getElementById('tvCast'),th=document.getElementById('tvHere');let req=null;
    const open=o=>{tp.hidden=!o;tb.setAttribute('aria-expanded',String(o));if(o)(tc.hidden?th:tc).focus();};
    tb.addEventListener('click',e=>{e.preventDefault();open(tp.hidden);});
    // Chrome can send the tour to a Chromecast or Google TV: it renders the page itself and streams it to the TV
    try{if('PresentationRequest' in window){req=new PresentationRequest([location.origin+'/?tv=1']);navigator.presentation.defaultRequest=req;
      req.getAvailability().then(a=>{const upd=()=>{tc.hidden=!a.value;};upd();a.onchange=upd;}).catch(()=>{tc.hidden=false;});}}catch(e){req=null;}
    tc.addEventListener('click',()=>{if(!req)return;req.start().then(()=>{say('');tp.querySelector('.tvt').textContent='Casting: the tour is starting on your TV. You can close this tab\u2019s title screen or keep exploring here.';}).catch(()=>{});});
    th.addEventListener('click',()=>{window.__tv=true;open(false);try{const d=document.documentElement;(d.requestFullscreen||d.webkitRequestFullscreen||function(){}).call(d);}catch(e){}enter();});}
  fetch('/api/human',{credentials:'same-origin',cache:'no-store'}).then(r=>r.ok?r.json():{}).then(j=>{if(j&&j.human)pass();else loadTs();}).catch(loadTs);
  function build(){
    const small=Math.min(innerWidth,innerHeight)<700;dpr=Math.min(devicePixelRatio||1,small?1.5:2);W=innerWidth;H=innerHeight;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
    g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
    // the dense, still field of faint stars of the loading screen, painted once
    {field=document.createElement('canvas');field.width=cv.width;field.height=cv.height;const f=field.getContext('2d');f.scale(dpr,dpr);let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;const n=Math.round(Math.min(1400,W*H/900));
      for(let i=0;i<n;i++){const m=Math.pow(r(),6),a=0.15+0.55*Math.pow(r(),1.6)+m*0.6;f.fillStyle='rgba('+(r()<.2?'255,232,206':r()<.3?'206,220,255':'255,255,255')+','+Math.min(1,a)+')';
        const x=r()*W,y=r()*H,z=0.6+m*1.6;if(z<1)f.fillRect(x,y,1,1);else{f.beginPath();f.arc(x,y,z*0.8,0,6.283);f.fill();}}}
    {const r=g.createRadialGradient(W/2,H*0.45,0,W/2,H*0.45,Math.max(W,H)*0.7);r.addColorStop(0,'#0a0d14');r.addColorStop(0.55,'#04060a');r.addColorStop(1,'#000');bg=r;}
    const n=Math.round(Math.max(900,Math.min(3200,W*H/420))*(small?0.6:1));let seed=20261111;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
    const tints=['255,255,255','255,255,255','255,255,255','226,234,255','255,244,228','255,226,196','202,216,255'];
    stars=[];for(let i=0;i<n;i++){const m=Math.pow(rnd(),5.5); // a few bright stars, very many faint ones
      stars.push({x:(rnd()*2-1)*1.25,y:(rnd()*2-1)*1.25,z:0.15+rnd()*0.85,r:0.5+m*1.7,a:Math.min(1,0.22+0.6*Math.pow(rnd(),1.7)+m*0.9),c:tints[(rnd()*tints.length)|0],tw:0.25+rnd()*0.9,ph:rnd()*6.283});}
    // faint dust and nebula, painted once
    neb=document.createElement('canvas');neb.width=neb.height=640;const q=neb.getContext('2d');
    const cloud=(x,y,r,c,a)=>{const gr=q.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba('+c+','+a+')');gr.addColorStop(1,'rgba('+c+',0)');q.fillStyle=gr;q.fillRect(0,0,640,640);};
    for(let i=0;i<26;i++){const t=rnd(),x=60+t*520+(rnd()-0.5)*150,y=520-t*400+(rnd()-0.5)*150;cloud(x,y,70+rnd()*150,i%4===0?'150,118,96':i%4===1?'78,92,124':'112,116,128',0.022+rnd()*0.03);}
    for(let i=0;i<9;i++){const t=rnd();cloud(80+t*480+(rnd()-0.5)*70,500-t*370+(rnd()-0.5)*70,26+rnd()*56,'0,0,0',0.26);} // dark lanes
  }
  function draw(now){
    const t=(now-T0)/1000,cx=W/2,cy=H/2,S=Math.max(W,H)*0.62;
    px+=(mx-px)*0.035;py+=(my-py)*0.035;
    const wk=warp?Math.min(1,(now-warpT)/1700):0,we=wk*wk*wk; // entering: stars rush past
    g.globalCompositeOperation='source-over';g.fillStyle=bg||'#000';g.fillRect(0,0,W,H);if(field){g.globalAlpha=Math.min(1,(now-T0)/1500)*(1-wk);g.drawImage(field,0,0,W,H);g.globalAlpha=1;}
    const rise=reduce?1:Math.min(1,t/3.2),glow=reduce?1:Math.max(0,Math.min(1,(t-1.4)/3));
    if(neb&&!PLAIN){g.globalAlpha=0.9*Math.min(1,Math.max(0,(t-0.8)/3.5)||(reduce?1:0))*(1-we);const ns=Math.max(W,H)*1.5*(1+we*0.6);g.save();g.translate(cx-px*10,cy-py*10);g.rotate(-0.12+t*0.0016);g.drawImage(neb,-ns/2,-ns/2,ns,ns);g.restore();}
    if(!PLAIN){g.globalAlpha=glow*0.5*(1-wk);const gr=g.createRadialGradient(cx,cy*0.96,0,cx,cy*0.96,Math.min(W,H)*0.6);gr.addColorStop(0,'rgba(120,132,160,.20)');gr.addColorStop(0.5,'rgba(70,80,104,.07)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,W,H);}
    g.globalCompositeOperation='lighter';const rot=t*0.0022,cs=Math.cos(rot),sn=Math.sin(rot);g.lineCap='round';
    for(let i=0;i<stars.length;i++){const s=stars[i],k=1+we*s.z*9,x0=s.x*cs-s.y*sn,y0=s.x*sn+s.y*cs;
      const x=cx+x0*S*k-px*s.z*26,y=cy+y0*S*k-py*s.z*26;if(x<-40||x>W+40||y<-40||y>H+40)continue;
      const tw=reduce?1:0.78+0.22*Math.sin(t*s.tw+s.ph),a=Math.min(1,s.a*tw*Math.min(1,rise*(0.5+s.z)));
      if(we>0.002){const k0=1+Math.pow(Math.max(0,wk-0.07),3)*s.z*9;g.strokeStyle='rgba('+s.c+','+Math.min(1,a*1.4)+')';g.lineWidth=s.r*1.3;g.beginPath();g.moveTo(cx+x0*S*k0-px*s.z*26,cy+y0*S*k0-py*s.z*26);g.lineTo(x,y);g.stroke();}
      else{g.fillStyle='rgba('+s.c+','+a+')';if(s.r<0.8)g.fillRect(x,y,Math.max(1,s.r*1.6),Math.max(1,s.r*1.6));else{g.beginPath();g.arc(x,y,s.r,0,6.283);g.fill();if(s.r>1.45){g.fillStyle='rgba('+s.c+','+(a*0.10)+')';g.beginPath();g.arc(x,y,s.r*3.2,0,6.283);g.fill();}}}}
    // now and then, one quiet meteor well away from the centre
    if(!reduce&&!warp){
      if(now-T0>nextMeteor){const spawn=()=>{let x,y,k=0;do{x=Math.random()*W;y=Math.random()*H*0.85;k++;}while(k<20&&Math.abs(x-W/2)<W*0.24&&Math.abs(y-H*0.47)<H*0.24); // keep clear of the logo
          const ang=(Math.random()<0.75?0.25+Math.random()*1.0:Math.random()*Math.PI*2)*(Math.random()<0.5?1:-1)+(Math.random()<0.5?0:Math.PI),sp=140+Math.random()*420,dur=350+Math.random()*1100;
          meteors.push({x,y,vx:Math.cos(ang)*sp,vy:Math.abs(Math.sin(ang))*sp*(Math.random()<0.85?1:-1),t:now+Math.random()*120,dur,len:0.06+Math.random()*0.22,b:0.25+Math.random()*0.6,w:0.6+Math.random()*1.0});};
        spawn();if(Math.random()<0.18)spawn();nextMeteor=now-T0-Math.log(1-Math.random())*9000+1500;} // irregular gaps: often a few seconds, sometimes much longer
      for(let i=meteors.length-1;i>=0;i--){const m=meteors[i],a=(now-m.t)/m.dur;if(a<0)continue;if(a>=1){meteors.splice(i,1);continue;}
        const dt=a*m.dur/1000,x=m.x+m.vx*dt,y=m.y+m.vy*dt,f=Math.sin(a*Math.PI)*m.b,tx=x-m.vx*m.len,ty=y-m.vy*m.len;
        const gr=g.createLinearGradient(x,y,tx,ty);gr.addColorStop(0,'rgba(255,255,255,'+f+')');gr.addColorStop(1,'rgba(255,255,255,0)');g.strokeStyle=gr;g.lineWidth=m.w;g.beginPath();g.moveTo(x,y);g.lineTo(tx,ty);g.stroke();}}
    g.globalAlpha=1;
    if(warp&&wk>=1&&!done)finish();
  }
  function loop(now){if(done)return;raf=requestAnimationFrame(loop);if(document.hidden)return;try{draw(now);}catch(e){cancelAnimationFrame(raf);cv.style.display='none';}}
  function finish(){if(done)return;if(!human){if(el.classList.contains('go'))el.classList.add('wait');return;} // still checking: hold at full warp
    // the loading screen (boot.js) takes over from the warp: it covers the title screen, runs to 100% and fades out onto the map
    const B=window.__boot;
    if(B&&B.show){if(finish.h)return;finish.h=1;B.show();later(()=>{el.style.transition='none';el.classList.remove('wait');el.classList.add('out');},reduce?0:650);
      B.then(()=>{done=true;window.__intro=false;dispatchEvent(new Event('cosmossian:entered'));later(cleanup,300);});return;}
    if(!window.__explorerReady&&performance.now()-T0<25000){if(!finish.w){finish.w=1;addEventListener('cosmossian:ready',finish,{once:true});}return;} // the universe is still being built underneath: keep warping
    done=true;window.__intro=false;el.classList.remove('wait');el.classList.add('out');dispatchEvent(new Event('cosmossian:entered'));later(cleanup,1200);}
  function cleanup(){cancelAnimationFrame(raf);timers.forEach(clearTimeout);removeEventListener('resize',onResize);removeEventListener('pointermove',onMove);removeEventListener('keydown',onKey,true);el.remove();stars=[];neb=null;}
  function enter(){if(warp||done)return;wantEnter=true;if(needVisitor&&!human){say('Please confirm you are human to enter.');return;}go.disabled=true;el.classList.add('go');if(reduce||cv.style.display==='none'){finish();return;}warp=1;warpT=performance.now();later(finish,2400);}
  const onResize=()=>{try{build();if(reduce)draw(performance.now());}catch(e){}};
  const onMove=e=>{mx=(e.clientX/innerWidth-0.5)*2;my=(e.clientY/innerHeight-0.5)*2;};
  const onKey=e=>{if(done)return;if(e.key==='Tab'){const f=[go,...el.querySelectorAll('#introTs iframe, .intro-links a, .tvpanel:not([hidden]) button:not([hidden])')],i=f.indexOf(document.activeElement);e.preventDefault();f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus();}else if(e.key!=='Enter'&&e.key!==' ')e.stopPropagation();else if(document.activeElement&&document.activeElement.closest&&document.activeElement.closest('.intro-links')){e.stopPropagation();}else if(document.activeElement!==go){e.preventDefault();e.stopPropagation();enter();}};
  go.addEventListener('click',enter);addEventListener('resize',onResize);addEventListener('pointermove',onMove,{passive:true});addEventListener('keydown',onKey,true);
  if(!skip){show(name,2300);show(document.getElementById('introTag'),3500);show(go,4500);show(document.getElementById('introHuman'),4500);show(el.querySelector('.intro-links'),5300);}
  try{build();if(reduce)draw(performance.now()+4000);else raf=requestAnimationFrame(loop);}catch(e){cv.style.display='none';}
})();
