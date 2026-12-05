/* ================= INTERFACE ON/OFF =================
   Hides every panel and bar so only the view is left. H toggles it; while hidden, a small button in the corner (brighter when the
   pointer moves) brings it back. Labels in the scene, messages, dialogs and the cockpit's own instruments stay. */
(function(){const b=$('#bHud');if(!b)return;
  const show=document.createElement('button');show.type='button';show.id='hudShow';show.title='Show the interface (H)';show.setAttribute('aria-label','Show the interface');
  show.innerHTML='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.500 2v3.500H2M14 5.500h-3.500V2M10.500 14v-3.500H14M2 10.500h3.500V14"/></svg>';
  document.body.appendChild(show);
  let peekT=0,told=false;const off=()=>document.body.classList.contains('nohud');
  const set=h=>{document.body.classList.toggle('nohud',h);b.setAttribute('aria-pressed',String(h));
    if(h){if(!told){told=true;toast('Interface hidden. Press H, or the button in the corner, to bring it back.',3600);}show.focus({preventScroll:true});}
    else b.focus({preventScroll:true});};
  b.addEventListener('click',()=>set(true));show.addEventListener('click',()=>set(false));
  addEventListener('keydown',e=>{if((e.key==='h'||e.key==='H')&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!CK.on&&!window.__intro&&!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)){e.preventDefault();set(!off());}});
  addEventListener('pointermove',()=>{if(!off())return;document.body.classList.add('hudpeek');clearTimeout(peekT);peekT=setTimeout(()=>document.body.classList.remove('hudpeek'),2200);},{passive:true});
})();

await yieldUI();
