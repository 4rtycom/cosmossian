/* ================= FOCUS DROPDOWN ================= */
function refreshFocusList(){const f=$('#focus');const og=(l,items)=>`<optgroup label="${l}">${items.map(i=>`<option value="${i[0].replace(/"/g,'')}">${i[1]}</option>`).join('')}</optgroup>`;
  const ex=[];Object.keys(EXO).forEach(n=>EXO[n].forEach(p=>ex.push(['exo:'+n+'|'+p[0],n+' '+p[0]+(p[5]===1?' · HZ':'')])));
  const cur=f.value;f.innerHTML=og('Universe · structures, black holes & events',CLUSTERS.map(c=>['ucl:'+c[0],c[1]]))+og('Galaxies',GALAXIES.map(G=>['ugal:'+G[0],G[1]+' · '+(G[2].split(' · ')[1]||'')]))+og('Inside the Milky Way',[['gal:milkyway','Milky Way Galaxy'],['gal:sgra','Sagittarius A* · central black hole'],...MWOBJ.map(o=>['mwo:'+o[0],o[1]+' · '+o[2]])])+
    og('Stellar neighborhood',[['star:Sun','Sun (origin)'],...STARS.map(s=>['star:'+s[0],s[0]])])+
    og('Solar System',[['body:sun','Sun'],...planetList.map(p=>['body:'+p.key,p.name])])+
    og('Moons',moonList.map(m=>['body:'+m.key,m.name+' · '+m.parent.name]))+og('Exoplanets · hand-curated',ex)+og('Habitable-zone planets · catalogue',HZLIST.slice(0,80).map(h=>['exo:'+h[0]+'|'+h[1],h[0]+' '+h[1]+' · '+fmt(h[2],2)+' R⊕']));
  if(cur)f.value=cur;}
(()=>{const f=$('#focus');refreshFocusList();
  f.addEventListener('change',()=>goFocus(f.value));
})();
function goFocus(v){const f=$('#focus'),i=v.indexOf(':'),t=v.slice(0,i),k=v.slice(i+1);
    // in the cockpit you stay inside a star system: other stars are selected for an Autopilot jump, never opened as a map
    if(CK.on){
      if(t==='star'||t==='cat'){if((k==='Sun'&&active==='sol')||k===active)select({type:'body',key:sysBodies()[0].key});else{select({type:STAR_OBJ[k]?'star':'cat',key:k});toast(k+' selected. Autopilot jumps to its system.',3200);}f.blur();return;}
      if(t==='exo'){const [n,l]=k.split('|');if(active!==n){const key='x:'+n+':'+l;toast('Jumping to the '+n+' system');fadeTo(()=>{enterSystemOf(n);CK.goto='*';NAV.h=0;if(bodies[key])select({type:'body',key});});f.blur();return;}}
      if(t==='ugal'||t==='ucl'||t==='mwo'||t==='gal'){toast('That lies outside this star system. Leave the cockpit to go there.',3600);f.blur();return;}
    }
    if(t==='neb'){const j=k.indexOf(':'),src=k.slice(0,j),key=src==='dso'?+k.slice(j+1):k.slice(j+1);if(!fading)fadeTo(()=>enterNeb(src,key));f.blur();return;}
    if(t==='hyg'||t==='dso'||t==='con'){const pk={type:t,key:+k};if(!SKY.ready){f.blur();return;}const go=()=>{select(pk);const ci=conOf(pk);toast((t==='con'?SKY.cons[+k].n+' is drawn in white in the sky.':(t==='hyg'?skyName(+k):dsoName(SKY.dso[+k]))+' glows white in the sky.')+' Drag to look around.',4200);};
      if(t==='dso'&&active!=='sol')fadeTo(()=>{enterSolar();go();});else if(tier==='solar'||tier==='exo'||tier==='surface')go();else fadeTo(()=>{enterSolar();go();});f.blur();return;}
    if(t==='sb'||t==='shower'){const go=()=>{if(t==='sb')selectSB(+k);else{select({type:'shower',key:k});C.gAlt=Math.min(C.gAlt,45);}};
      if(active==='sol'&&(tier==='solar'||tier==='surface')){if(tier==='surface'&&!CK.on)solarOverview();go();}else fadeTo(()=>{enterSolar();go();});f.blur();return;}
    if(t==='cat'){if(tier!=='neighborhood')fadeTo(()=>{enterHood('galaxy');pickCat(k);});else pickCat(k);f.blur();return;}
    if(t==='ugal'&&skyFlyTo(k)){f.blur();return;} // from a star system's sky: one continuous shot instead of a cut
    if(t==='ugal'){if(tier!=='universe')fadeTo(()=>{enterUniverse(false);pickGal(k);});else pickGal(k);f.blur();return;}
    if(t==='ucl'){if(tier!=='universe')fadeTo(()=>{enterUniverse(false);pickCl(k);});else pickCl(k);f.blur();return;}
    if(t==='mwo'){if(!inMW())fadeTo(()=>{enterGalaxy(false);pickMwo(k);});else pickMwo(k);f.blur();return;}
    if(t==='exo'){const [n,l]=k.split('|');const key='x:'+n+':'+l;
      if(active===n&&(tier==='exo'||tier==='surface')&&bodies[key])flyToBody(bodies[key]);
      else fadeTo(()=>{enterExo(n);C.alt=C.gAlt;C.flight=null;scene.updateMatrixWorld(true);updateCamera(0.016);flyToBody(bodies[key]);});f.blur();return;}
    if(t==='gal'){const go=()=>{if(k==='sgra'){select({type:'gal',key:'sgra'});C.gFixed.set(0,0,0);C.gAlt=420;}};if(!inMW())fadeTo(()=>{enterGalaxy(false);go();});else{select({type:'gal',key:k});go();if(k==='milkyway')resetView();}}
    else if(t==='star'){const go=()=>pickStar(k);if(tier!=='neighborhood')fadeTo(()=>{enterHood('galaxy');go();});else go();}
    else if(t==='craft'){if((tier==='solar'||tier==='surface')&&active==='sol')flyToCraft(k);else fadeTo(()=>{enterSolar();C.alt=C.gAlt=120;C.flight=null;updateCamera(0.016);flyToCraft(k);});}
    else if(t==='iss'){if((tier==='solar'||tier==='surface')&&active==='sol')flyToISS();else fadeTo(()=>{enterSolar();C.alt=C.gAlt=120;C.flight=null;updateCamera(0.016);flyToISS();});}
    else{const b=bodies[k];if((tier==='solar'||tier==='surface')&&active==='sol')flyToBody(b);else fadeTo(()=>{enterSolar();C.alt=C.gAlt=120;C.flight=null;updateCamera(0.016);flyToBody(b);});}
    f.blur();}
function pickStar(k){select({type:'star',key:k});const o=STAR_OBJ[k];C.gFixed.copy(o.position);C.gAlt=k==='Sun'?60:22;}

await yieldUI();
