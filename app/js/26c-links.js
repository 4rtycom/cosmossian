/* ================= LINKS FROM OUTSIDE =================
   ?go=<place> opens a place once you are in (the same values as the Focus list: body:mars, mwo:orion, ugal:m31, ucl:fornax,
   gal:sgra, neb:mwo:orion), and ?roman=<key> opens one of Roman's first images. The guide pages under /explore/ link here. */
{const q=new URLSearchParams(location.search),go=q.get('go'),ro=q.get('roman');
  const okGo=go&&/^(body|mwo|ugal|ucl|gal|neb|star):[\w:+.' -]{1,60}$/.test(go),okRo=ro&&romanList().some(p=>p.k===ro);
  if(okGo||okRo){// wait while a fade is still running (a new fade is refused then, and the link would be lost)
    const run=(n=0)=>setTimeout(()=>{if(fading&&n<20)return run(n+1);if(okGo)try{goFocus(go);}catch(e){}if(okRo)setTimeout(()=>romanOpen(ro),okGo?2600:0);},n?250:700);
    if(!window.__intro)run(0);else addEventListener('cosmossian:entered',()=>run(),{once:true});}}

await yieldUI();
