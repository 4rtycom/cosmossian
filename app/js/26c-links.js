/* ================= LINKS FROM OUTSIDE =================
   ?go=<place> opens a place once you are in (the same values as the Focus list: body:mars, mwo:orion, ugal:m31, ucl:fornax,
   gal:sgra, neb:mwo:orion), and ?roman=<key> opens one of Roman's first images. The guide pages under /explore/ link here. */
{const q=new URLSearchParams(location.search),go=q.get('go'),ro=q.get('roman');
  const okGo=go&&/^(body|mwo|ugal|ucl|gal|neb|star):[\w:+.' -]{1,60}$/.test(go),okRo=ro&&romanList().some(p=>p.k===ro);
  if(okGo||okRo){const run=()=>setTimeout(()=>{if(okGo)try{goFocus(go);}catch(e){}if(okRo)setTimeout(()=>romanOpen(ro),okGo?2600:0);},700);
    if(!window.__intro)run();else addEventListener('cosmossian:entered',run,{once:true});}}

await yieldUI();
