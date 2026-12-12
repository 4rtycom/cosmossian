/* ================= SELECTION + TELEMETRY ================= */
const grid=$('#tGrid');
grid.innerHTML=[0,1,2,3].map(i=>`<div class="m"><div class="ml" id="ml${i}"></div><div class="mv mono" id="mv${i}"></div><div class="ms" id="ms${i}"></div></div>`).join('');
function setMetrics(rows){rows.forEach((r,i)=>{$('#ml'+i).textContent=r[0];$('#mv'+i).textContent=r[1];$('#ms'+i).textContent=r[2]||'';});}
function periodStr(P){P=Math.abs(P);return P<2?fmt(P*24,1)+' h':P<1000?fmt(P,P<30?2:1)+' days':fmt(P/365.25,2)+' yr';}
function telemetry(){
  if(!selected)return;const s=selected;
  if(s.type==='sb'){sbTele(s.key);return;}if(s.type==='shower'){showerTele(s.key);return;}if(s.type==='hyg'||s.type==='dso'||s.type==='con'){skyTele(s);return;}
  if(s.type==='bh'){const B=BHS[s.key],z=bhSize(B.M),dia=2*z.rs;
    const cmp=dia<1000?'about the size of a city':dia<2*6371?'smaller than Earth':dia<2*695700?'smaller than the Sun':z.au*2<0.774?'fits inside Mercury\'s orbit':z.au*2<2?'about the size of Earth\'s orbit':z.au*2<60.2?'fits inside Neptune\'s orbit':fmt(z.au*2/60.2,0)+'× wider than Neptune\'s orbit';
    setMetrics([['MASS',B.M<1e3?fmt(B.M,1)+' M☉':B.M<1e9?fmt(B.M/1e6,1)+' million M☉':fmt(B.M/1e9,1)+' billion M☉',''],['EVENT HORIZON',sizeText(dia),'diameter'],['SHADOW',sizeText(dia*2.6),'as seen from afar'],['SCALE',cmp,'']]);}
  else if(s.type==='ucl'){const c=UCL[s.key].c,D=d=>d<1000?fmt(d)+' Mly':fmt(d/1000,1)+' Gly';
    if(s.key==='cmb')setMetrics([['TYPE','Relic radiation','2.725 K today'],['LIGHT-TRAVEL','13.8 billion yr',''],['RADIUS','46.5 Gly','comoving, today'],['REDSHIFT','z ≈ 1,100','']]);
    else setMetrics([['TYPE',c[2],''],['DISTANCE',D(c[5]),'light-travel'+(c[6]!==c[5]?' · '+D(c[6])+' today':'')],['REDSHIFT','z = '+c[7],''],['SCALE',c[8],c[9]!=='—'?c[9]:'']]);}
  else if(s.type==='cat'){const c=CAT[s.key],hzN=c.pl.filter(q=>q[5]===1).length,yrs=c.pl.map(q=>q[7]).filter(Boolean);
    setMetrics([['DISTANCE',c.ly?fmt(c.ly,c.ly<100?1:0)+' ly':'unknown',c.ly?fmt(c.ly/3.26156,1)+' pc':''],['STAR',c.spec,c.Rs?fmt(c.Rs,2)+' × Sun radius':''],['PLANETS',String(c.pl.length),hzN?hzN+' in habitable zone':''],['DISCOVERED',yrs.length?String(Math.min(...yrs)):'—',METH[c.pl[0][6]]||'']]);}
  else if(s.type==='mwo'){const o=GAL.objs[s.key].o;setMetrics([['TYPE',o[2],''],['DISTANCE',fmt(o[5])+' ly','from the Sun'],o[6][0],o[6][1]]);}
  else if(s.type==='ugal'){const G=UGAL[s.key].G;setMetrics([['HUBBLE TYPE',G[2].split(' · ')[0],G[2].split(' · ')[1]||''],['DISTANCE',G[6]===0?'—':G[6]<1?fmt(G[6]*1000)+' kly':fmt(G[6],G[6]<10?2:1)+' Mly',G[6]===0?'you are here':'from the Milky Way'],['DIAMETER',fmt(G[7])+' kly',''],['STARS',G[8],'']]);}
  else if(s.type==='gal'){
    if(s.key==='sgra')setMetrics([['MASS','4.3 M M☉','supermassive black hole'],['DISTANCE','26,000 ly','from the Sun'],['HORIZON','~12.7 M km','Schwarzschild radius'],['IMAGED','2022','Event Horizon Telescope']]);
    else setMetrics([['DIAMETER','~100,000 ly','stellar disk'],['STARS','100–400 bn',''],['SUN DISTANCE','26,000 ly','from the core'],['ROTATION','~230 Myr','one solar orbit']]);
  }else if(s.type==='star'){
    if(s.key==='Sun')setMetrics([['DISTANCE','0 ly','origin of this map'],['SPECTRAL TYPE','G2V',''],['LUMINOSITY','1 L☉',''],['PLANETS','8','plus dwarf planets']]);
    else{const d=STARS.find(x=>x[0]===s.key);setMetrics([['DISTANCE',fmt(d[3],d[3]<100?2:0)+' ly',fmt(d[3]*0.3066,2)+' pc'],['SPECTRAL TYPE',d[4],''],['LUMINOSITY',(d[5]<0.01?d[5].toExponential(1):fmt(d[5],d[5]<10?2:0))+' L☉',''],['PLANETS',d[6],d[7]===1?'habitable-zone planet':d[7]===2?'possible HZ planet':'']]);}
  }else if(s.type==='craft'){const it=CRAFT.list.find(x=>x.key===s.key),a=it.au,E=bodies.earth.h,AUKM=149597870.7;
    const r=a.length(),dE=E?Math.hypot(a.x-E.x,a.y-E.y,a.z-E.z):0,b=new V3(),ok2=CRAFT.at(it,simJD+1/24,b),v=ok2?b.sub(a).length()*AUKM/3600:0;
    const lt=x=>{const s=x*499.005;return s<3600?fmt(s/60,1)+' light-min':fmt(s/3600,1)+' light-hours';};
    setMetrics([['FROM THE SUN',fmt(r,r<10?3:1)+' AU',lt(r)],['FROM EARTH',dE<0.1?fmt(dE*AUKM)+' km':fmt(dE,dE<10?3:1)+' AU',dE<0.1?'':lt(dE)],['SPEED',fmt(v,1)+' km/s','relative to the Sun'],['LAUNCHED',it.I[2].split(' ').pop(),it.I[2]]]);
  }else if(s.type==='iss'){const g=ISS.now(),ll=g?Math.abs(g.lat).toFixed(1)+'°'+(g.lat>=0?'N':'S')+' '+Math.abs(g.lon).toFixed(1)+'°'+(g.lon>=0?'E':'W'):'—';
    setMetrics([['RIGHT NOW OVER',ll,g?'live, from orbital elements':''],['ALTITUDE',g?fmt(g.h)+' km':'≈ 420 km','above sea level'],['SPEED','7.66 km/s','≈ 27,600 km/h'],['SIZE','109 × 73 m','≈ 450 t']]);
  }else{
    const b=bodies[s.key];
    if(b===SUN)setMetrics([['RADIUS','695,700 km','109 × Earth'],['GALACTIC ORBIT','26,000 ly','from Sgr A*'],['ORBIT PERIOD','~230 Myr','one galactic year'],['VELOCITY','~230 km/s','around the galaxy']]);
    else if(b.comp)setMetrics([['RADIUS',fmt(b.Rkm)+' km',(b.Rsun<0.05?b.Rsun.toFixed(4):fmt(b.Rsun,2))+' × Sun'],['SPECTRAL TYPE',b.spec,b.spec[0]==='D'?'white dwarf':''],['ORBIT PERIOD',b.P>1e7?'~'+fmt(b.P/365.25/1000)+' kyr':periodStr(b.P),b.e?'e = '+b.e:''],['ORBITS',b.parentStar.name,'']]);
    else if(b.kind==='star'){const d=b.starData;setMetrics([['RADIUS',fmt(b.Rkm)+' km',fmt(b.Rsun,b.Rsun<10?3:0)+' × Sun'],['DISTANCE',fmt(d[3],d[3]<100?2:0)+' ly','from the Sun'],['SPECTRAL TYPE',d[4],fmt(d[5],d[5]<0.01?5:d[5]<10?2:0)+' L☉'],['PLANETS',d[6],'']]);}
    else if(b.exo){const v=TAU*b.aAU*AU_KM/(b.P*86400);setMetrics([['RADIUS','~'+fmt(b.Rkm)+' km',fmt(b.Re,2)+' × Earth'+(b.est?' (est.)':'')],['ORBITAL RADIUS',fmt(b.aAU,b.aAU<0.1?4:3)+' AU',fmt(b.aAU*AU_KM/1e6,2)+' M km'],['ORBIT PERIOD',periodStr(b.P),b.hz===1?'habitable zone':b.hz===2?'possible HZ':''],['VELOCITY',fmt(v,2)+' km/s','mean orbital']]);}
    else if(b.kind==='planet'){const h=b.h||helio(b,simJD);const rKm=h.r*AU_KM,aKm=h.a*AU_KM;const v=Math.sqrt(GM_SUN*(2/rKm-1/aKm));
      setMetrics([['RADIUS',fmt(b.Rkm)+' km',fmt(b.Rkm/6371,2)+' × Earth'],['ORBITAL RADIUS',fmt(h.r,3)+' AU',fmt(rKm/1e6,1)+' M km now'],['ORBIT PERIOD',periodStr(b.P),'sidereal'],['VELOCITY',fmt(v,2)+' km/s','vis-viva, live']]);}
    else{const v=TAU*b.aKm/(Math.abs(b.P)*86400);setMetrics([['RADIUS',fmt(b.Rkm,b.Rkm<100?1:0)+' km',''],['ORBITAL RADIUS',fmt(b.aKm)+' km','from '+b.parent.name],['ORBIT PERIOD',periodStr(b.P),b.P<0?'retrograde':''],['VELOCITY',fmt(v,2)+' km/s','mean orbital']]);}
  }
}
/* ---------- full data sheet under the four headline figures ---------- */
const G_KM=6.6743e-20; // km^3 kg^-1 s^-2
const PFACT={mercury:[167,0],venus:[464,0],earth:[15,1],mars:[-65,2],jupiter:[-110,97],saturn:[-140,274],uranus:[-195,29],neptune:[-200,16]}; // mean temperature in C (NASA fact sheets); known moons (2025 counts)
const raStr=h=>{const H=Math.floor(h),m=(h-H)*60,M=Math.floor(m);return H+'h '+String(M).padStart(2,'0')+'m '+String(Math.round((m-M)*60)).padStart(2,'0')+'s';};
const decStr=d=>{const a=Math.abs(d),D=Math.floor(a),m=Math.round((a-D)*60);return (d<0?'−':'+')+D+'° '+String(m).padStart(2,'0')+'′';};
function starRows(o){const r=[];
  if(o.ra!=null)r.push(['Right ascension',raStr(o.ra)+' (J2000)'],['Declination',decStr(o.dec)]);
  if(o.teff)r.push(['Surface temperature',fmt(o.teff)+' K']);
  if(o.Rs)r.push(['Radius',fmt(o.Rs,o.Rs<10?2:0)+' × Sun · '+fmt(o.Rs*695700)+' km']);
  if(o.L){const M=4.74-2.5*Math.log10(o.L);r.push(['Luminosity',(o.L<0.01?o.L.toExponential(1):fmt(o.L,o.L<10?2:0))+' × Sun'],['Absolute magnitude',fmt(M,1)+' (all wavelengths)']);
    if(o.ly)r.push(['Apparent magnitude','≈ '+fmt(M+5*Math.log10(o.ly/3.26156/10),1)+' (from Earth, all wavelengths)']);
    r.push(['Habitable zone',fmt(0.95*Math.sqrt(o.L),2)+' – '+fmt(1.67*Math.sqrt(o.L),2)+' AU (conservative)']);}
  if(o.ly)r.push(['Distance',fmt(o.ly,o.ly<100?2:0)+' ly · '+fmt(o.ly/3.26156,2)+' pc'],['Light left it',fmt(o.ly,o.ly<100?1:0)+' years ago']);
  if(o.nst>1)r.push(['Stars in the system',String(o.nst)]);
  return r;}
function starInfo(name){if(name==='Sun')return{o:{teff:5772,Rs:1,L:1},pl:null};
  const d=STARS.find(x=>x[0]===name),c=CAT[name],x=CATX[name];
  if(d)return{o:{ra:d[1],dec:d[2],ly:d[3],L:d[5],Rs:STAR_R[name]||(x&&x.Rs),teff:x&&x.teff,nst:x&&x.nst},pl:plOf(name)||[]};
  if(c)return{o:{ra:c.ra/15,dec:c.dec,ly:c.ly,L:c.L,Rs:c.Rs,teff:c.teff,nst:c.nst},pl:c.pl};return null;}
function planetTable(name,pl){if(!pl||!pl.length)return '';
  const rows=pl.slice().sort((a,b)=>a[1]-b[1]).map(p=>`<tr class="go" tabindex="0" role="button" data-go="exo:${name.replace(/"/g,'')}|${p[0]}" title="Go to ${name.replace(/"/g,'')} ${p[0]}"><th scope="row">${name} ${p[0]}${p[5]===1?' <span class="hz">HZ</span>':p[5]===2?' <span class="hz">HZ?</span>':''}${p[4]?' <i>candidate</i>':''}</th><td>${periodStr(p[2])}</td><td>${fmt(p[1],p[1]<0.1?3:2)} AU</td><td>${p[3]?fmt(p[3],p[3]<10?2:1)+' R⊕'+(p[8]?' est.':''):'—'}</td><td>${p[7]||'—'}${p[6]&&METH[p[6]]?' · '+METH[p[6]]:''}</td></tr>`).join('');
  return `<table class="ptab"><caption>Known planets (${pl.length}) · tap one to go there</caption><thead><tr><th scope="col">Planet</th><th scope="col">Orbit</th><th scope="col">Distance</th><th scope="col">Size</th><th scope="col">Found</th></tr></thead><tbody>${rows}</tbody></table>`;}
// planets of a star: the hand-checked orbit and size, completed with discovery details from the catalogue
function plOf(name){const x=CATX[name],e=EXO[name];if(!e)return x?x.pl:null;
  return e.map(p=>{const m=x&&x.pl.find(q=>q[0]===p[0]);return m?[p[0],p[1],p[2],p[3],p[4],p[5],m[6],m[7],p[8]!=null?p[8]:m[8],m[9]]:p;});}
// who found it, and when (well-documented discoveries only; anything else is left out rather than guessed)
const ANTIQ='Known since antiquity · visible to the naked eye';
const DISC_BODY={mercury:ANTIQ,venus:ANTIQ,mars:ANTIQ,jupiter:ANTIQ,saturn:ANTIQ,moon:ANTIQ,uranus:'1781 · William Herschel',neptune:'1846 · Johann Galle, from predictions by Urbain Le Verrier and John Couch Adams',
  phobos:'1877 · Asaph Hall',deimos:'1877 · Asaph Hall',io:'1610 · Galileo Galilei',europa:'1610 · Galileo Galilei',ganymede:'1610 · Galileo Galilei',callisto:'1610 · Galileo Galilei',
  titan:'1655 · Christiaan Huygens',enceladus:'1789 · William Herschel',titania:'1787 · William Herschel',oberon:'1787 · William Herschel',triton:'1846 · William Lassell'};
const DISC_STAR={'Proxima Centauri':'1915 · Robert Innes','Barnard\'s Star':'1916 · E. E. Barnard, who measured its record motion across the sky','Ross 128':'1926 · Frank Elmore Ross','Teegarden\'s Star':'2003 · Bonnard Teegarden and team','TRAPPIST-1':'1999 · John Gizis and team, in the 2MASS infrared survey'};
const DISC_EXO={'Proxima Centauri':{b:'Guillem Anglada-Escudé and team (ESO)',d:'João Faria and team (ESO)'},'Epsilon Eridani':{'*':'Artie Hatzes and team'},'Ross 128':{'*':'Xavier Bonfils and team (HARPS)'},
  'Teegarden\'s Star':{'*':'Mathias Zechmeister and team (CARMENES)'},'Pollux':{'*':'Artie Hatzes and team'},'Aldebaran':{'*':'Artie Hatzes and team'},'TRAPPIST-1':{'*':'Michaël Gillon and team (TRAPPIST and Spitzer telescopes)'},
  'Kepler-186':{f:'Elisa Quintana and team (NASA Kepler)','*':'NASA Kepler mission'},'51 Peg':{'*':'Michel Mayor and Didier Queloz'}};
function teleMore(s){const el=$('#tMore');if(!el)return;let rows=[],extra='';
  const starDisc=(n,o)=>{if(DISC_STAR[n])return DISC_STAR[n];if(n==='Sun')return null;if(o&&o.L&&o.ly&&4.74-2.5*Math.log10(o.L)+5*Math.log10(o.ly/3.26156/10)<4.5)return ANTIQ;return null;};
  if(s.type==='star'||s.type==='cat'){const I=starInfo(s.key);if(I){rows=starRows(I.o);const sd=starDisc(s.key,I.o);if(sd)rows.push(['Discovered',sd]);extra=planetTable(s.key,I.pl);}}
  else if(s.type==='hyg'||s.type==='dso'||s.type==='con'){rows=skyRows(s);}
  else if(s.type==='sb'&&SB[s.key]){const o=SB[s.key];if(o[11])rows.push(['Discovered',o[11]+(o[10]?' · '+o[10]:'')]);if(SBM.map[s.key]){const it=SBM.map[s.key];rows.push(it.dw?(it.dw.tex?['Surface map','NASA New Horizons']:['Surface','Illustrative: never mapped']):['3D model','NASA 3D Resources']);}}
  else if(s.type==='craft'){const it=CRAFT.list.find(x=>x.key===s.key);rows=[['Agency',it.I[1]],['Launched',it.I[2]],['Position','JPL Horizons, updated daily'+(CRAFT.D&&CRAFT.D.date?' ('+CRAFT.D.date+')':'')]];if(it.M)rows.push(['3D model','NASA 3D Resources']);}
  else if(s.type==='iss'){rows=[['Orbit data',ISS.EL&&ISS.EL.EPOCH?'CelesTrak, epoch '+ISS.EL.EPOCH.slice(0,16).replace('T',' ')+' UTC':'not available'],['First module','Zarya, launched 20 November 1998'],['Crewed since','2 November 2000'],['Partners','NASA, Roscosmos, ESA, JAXA, CSA'],['Orbit inclination','51.6°'],['3D model','NASA 3D Resources (public domain)']];}
  else if(s.type==='body'&&bodies[s.key]){const b=bodies[s.key];
    if(b.kind==='star'&&!b.comp){const I=starInfo(b===SUN?'Sun':b.name);if(I){rows=starRows(I.o);const sd=starDisc(b.name,I.o);if(sd&&b!==SUN)rows.push(['Discovered',sd]);if(b!==SUN)extra=planetTable(b.name,I.pl);}
      if(b===SUN&&SPACE&&SPACE.flare)rows.push(['Strongest flare, 7 days',SPACE.flare.max.c+' · '+swDate(SPACE.flare.max.t)],['Latest flare',SPACE.flare.last.c+' · '+swDate(SPACE.flare.last.t)]);
      if(b===SUN)rows.push(['Mass','1.989 × 10³⁰ kg · 333,000 × Earth'],['Surface gravity','274 m/s² · 28 g'],['Rotation','25 days at the equator'],['Age','4.6 billion years'],['Composition','73% hydrogen, 25% helium (by mass)']);}
    else if(b.exo){const S=b.insol;if(S)rows.push(['Sunlight received',(S<0.1?S.toFixed(3):fmt(S,2))+' × Earth'],['Equilibrium temperature','≈ '+fmt(255*Math.pow(S,0.25))+' K (if it reflects light like Earth)']);
      if(b.ecc)rows.push(['Orbit eccentricity',fmt(b.ecc,3)]);rows.push(['Radius',fmt(b.Re,2)+' × Earth'+(b.est?' (estimated from mass)':' (measured)')]);
      if(b.disc&&b.disc[1])rows.push(['Discovered',b.disc[1]+(METH[b.disc[0]]?' · by '+METH[b.disc[0]]:'')]);{const de=DISC_EXO[b.starName],who=de&&(de[b.letter]||de['*']);rows.push(['Discovered by',who||'not recorded in the catalogue']);}rows.push(['Host star',b.starName]);}
    else if(b.sys==='sol'&&(b.kind==='planet'||b.kind==='moon')){const gm=GMS[b.key];if(b.key==='earth'&&TODAY.date)rows.push(['Clouds',TODAY.date==='live'?'live from weather satellites, every 3 hours (contains modified EUMETSAT data)':'as seen by NASA satellites on '+TODAY.date]);if(b.key==='earth'&&SPACE&&SPACE.b64)rows.push(['Aurora','NOAA forecast for '+swDate(SPACE.fc||SPACE.obs)+(SPACE.kp!=null?' · Kp '+SPACE.kp.toFixed(1)+', '+kpWord(SPACE.kp):'')]);
      if(gm){const m=gm/G_KM,g=gm/(b.Rkm*b.Rkm)*1000,ve=Math.sqrt(2*gm/b.Rkm),rho=m/(4/3*Math.PI*Math.pow(b.Rkm*1e5,3))*1000;
        const e=Math.floor(Math.log10(m));rows.push(['Mass',fmt(m/Math.pow(10,e),3)+' × 10^'+e+' kg · '+fmt(gm/398600.44,gm/398600.44<0.1?4:2)+' × Earth'],['Surface gravity',fmt(g,2)+' m/s² · '+fmt(g/9.80665,2)+' g'],['Escape velocity',fmt(ve,2)+' km/s'],['Mean density',fmt(rho,2)+' g/cm³']);}
      if(b.rotH)rows.push(['Day (one rotation)',Math.abs(b.rotH)<48?fmt(Math.abs(b.rotH),1)+' hours':fmt(Math.abs(b.rotH)/24,1)+' Earth days'+(b.rotH<0?' · backwards':'')]);
      if(b.kind==='planet')rows.push(['Axial tilt',fmt(b.tiltDeg,1)+'°']);
      if(b.el)rows.push(['Orbit eccentricity',fmt(b.el[1],4)],['Orbit tilt to Earth’s',fmt(Math.abs(b.el[2])<0.005?0:Math.abs(b.el[2]),2)+'°'],['Average distance from the Sun',fmt(b.el[0],3)+' AU · '+fmt(b.el[0]*AU_KM/1e6,1)+' million km'],['Sunlight received',fmt(1/(b.el[0]*b.el[0]),b.el[0]>3?4:2)+' × Earth']);
      const pf=PFACT[b.key];if(pf)rows.push(['Mean temperature',pf[0]+' °C'],['Known moons',pf[1]+' (2025)']);
      if(b.kind==='moon'&&b.aKm)rows.push(['Distance from '+b.parent.name,fmt(b.aKm)+' km']);
      if(DISC_BODY[b.key])rows.push(['Discovered',DISC_BODY[b.key]]);}}
  el.innerHTML=(rows.length?'<dl class="more">'+rows.map(r=>`<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join('')+'</dl>':'')+extra;el.hidden=!rows.length&&!extra;}
function select(s){
  selected=s;const tele=$('#tele');tele.classList.add('swap');
  let name,cls,color,desc,chips=[];
  if(s.type==='bh'){const B=BHS[s.key];name=B.name;cls='Black hole · true scale';color='#ffb36b';
    desc=B.note+(B.disk>0?' The bright arcs over and under the shadow are the far side of the same disk, bent toward you by gravity; the thin inner ring is light that circled the hole.':'')+' Drag to orbit; scroll out to return.';}
  else if(s.type==='hyg'||s.type==='dso'||s.type==='con'){const I=skyCard(s);name=I.name;cls=I.cls;color=I.color;desc=I.desc;}
  else if(s.type==='sb'){const I=sbInfo(s.key);name=I.name;cls=I.cls;color=I.color;desc=I.desc;}
  else if(s.type==='shower'){const I=showerInfo(s.key);name=I.name;cls=I.cls;color=I.color;desc=I.desc;}
  else if(s.type==='ucl'){const c=UCL[s.key].c;name=c[1];cls=c[2];desc=c[10];color=/black hole/i.test(c[2])?'#ff9a3c':/merger|burst|wave|kilonova/i.test(c[2])?'#b28cff':/supernova/i.test(c[2])?'#ff7ad9':'#ffcf9a';}
  else if(s.type==='cat'){const c=CAT[s.key];name=c.name;cls='Star · '+c.spec;color=SPEC_COL[c.letter];desc=catRow(c)[8];
    chips=[`<button class="chip enter" type="button" data-enter="${c.name.replace(/"/g,'')}">Enter the ${c.name} system (${c.pl.length} planet${c.pl.length>1?'s':''}) →</button>`];}
  else if(s.type==='mwo'){const o=GAL.objs[s.key].o;name=o[1];cls=o[2];desc=o[7];color=/black hole/i.test(o[2])?'#ff9a3c':/supernova|remnant/i.test(o[2])?'#ff7ad9':/nebula/i.test(o[2])?'#ff8fb0':/pulsar|magnetar/i.test(o[2])?'#7fe3ff':'#ffd27a';}
  else if(s.type==='ugal'){const G=UGAL[s.key].G;name=G[1];cls=G[2];color=G[3]==='elliptical'||G[3]==='lenticular'?'#ffcf8a':G[3]==='irregular'?'#9fc4ff':'#ffaa00';desc=G[9];
    if(tier==='universe')chips=[`<button class="chip enter" type="button" data-entergal="${s.key}">Enter ${G[1]} →</button>`];}
  else if(s.type==='gal'){if(s.key==='sgra'){name='Sagittarius A*';cls='Supermassive black hole';color='#fff2d6';desc='The black hole at the centre of the Milky Way, 4.3 million times the Sun\'s mass.';}
    else{name='Milky Way';cls='Barred spiral galaxy (SBbc)';color='#ffaa00';desc='Our home galaxy. Click the gold marker to zoom into the Sun\'s neighborhood, or scroll in.';}}
  else if(s.type==='star'){if(s.key==='Sun'){name='Sun';cls='Our star · G2V';color='#ffe9a8';desc='Click the Sun again or keep scrolling in to enter the Solar System.';}
    else{const d=STARS.find(x=>x[0]===s.key);name=d[0];cls='Star · '+d[4];color=SPEC_COL[d[4][0]];desc=d[8];}
    chips=[`<button class="chip enter" type="button" data-enter="${s.key.replace(/"/g,'')}">${s.key==='Sun'?'Enter the Solar System':(EXO[s.key]?'Enter the '+s.key+' system ('+EXO[s.key].length+' planets)':CATX[s.key]&&CATX[s.key].pl.length?'Enter the '+s.key+' system ('+CATX[s.key].pl.length+' planet'+(CATX[s.key].pl.length>1?'s':'')+')':COMP[s.key]?'Enter the '+s.key+' system ('+(COMP[s.key].length+1)+' stars)':'Fly to '+s.key)} →</button>`];}
  else if(s.type==='craft'){const it=CRAFT.list.find(x=>x.key===s.key);name=it.name;cls='Spacecraft · '+it.I[1];color=it.I[4];desc=it.I[3];chips=['<button class="chip" type="button" data-body="sun">↑ Sun</button>'];}
  else if(s.type==='iss'){name='International Space Station';cls='Space station · low Earth orbit';color='#d8dde6';
    desc='The largest structure people have built in space, crewed without a break since November 2000 and run by the space agencies of the USA, Russia, Europe, Japan and Canada. It circles Earth about every 92 minutes, so its crew sees around 16 sunrises a day. Drag to orbit it; scroll to come closer.';
    chips=['<button class="chip" type="button" data-body="earth">↑ Earth</button>'];}
  else{const b=bodies[s.key];name=b.name;cls=b.cls;color=b.color;desc=b.desc;
    const list=b.kind==='star'&&!b.comp?(b===SUN?planetList:exoBodies.concat(exoComps)):b.comp?[b.parentStar]:b.kind==='planet'?b.moons:b.kind==='moon'?[b.parent]:null;if(list)chips=list.map(m=>`<button class="chip" type="button" data-body="${m.key}">${b.kind==='moon'||b.comp?'↑ ':''}${m.exo?m.letter:m.name}${m.hz===1?' · HZ':''}</button>`);}
  $('#tName').textContent=name;$('#tClass').textContent=cls;$('#tDesc').textContent=desc;
  const dot=$('#tDot');dot.style.background=color;dot.style.boxShadow='0 0 14px '+color;
  const bk=bhKeyFor(s);if(bk&&tier!=='bh')chips.unshift(`<button class="chip enter" type="button" data-bh="${bk}">${s.type==='ugal'?'Visit '+BHS[bk].name:'Fly to the event horizon'} (true scale) →</button>`);
  {const rk=romanKey(s);if(rk)chips.push(`<button class="chip roman" type="button" data-roman="${rk}">Roman's first image (Dec 2026) →</button>`);
   if(tier==='neb'&&NEB){const base=NEB.base||NEB.pk;if(romanNebAlt(base))chips.unshift(`<button class="chip enter" type="button" data-nebalt="1">${NEB.pk===romanNebAlt(base)?'Show the visible-light photograph':'Show Roman\'s infrared photograph'} →</button>`);}}
  $('#tChips').innerHTML=chips.join('');telemetry();teleMore(s);
  {const g=$('#teleGo'),me=active==='sol'?'Sun':active,sys=(s.type==='star'||s.type==='cat')&&!(inSystem()&&s.key===me)?s.key:null;g.hidden=!sys;g.dataset.sys=sys||'';g.dataset.go='';{let nb=null,nm='';if(tier!=='neb'){if(s.type==='mwo'&&GAL.objs[s.key]&&mwoIsNeb(GAL.objs[s.key].o)){nb='neb:mwo:'+s.key;nm=GAL.objs[s.key].o[1].split(' · ')[0];}else if(s.type==='dso'&&SKY.ready&&isNebType(SKY.dso[s.key][2])){nb='neb:dso:'+s.key;nm=dsoName(SKY.dso[s.key]);}}
    if(nb){try{const pk=nb.startsWith('neb:mwo:')?nb.slice(8):DSO_NEB[SKY.dso[+nb.slice(8)][5]];if(pk&&NEB_IMG[pk])nebLoad(pk);}catch(e){}g.hidden=false;g.dataset.go=nb;const t='Fly into the '+nm;g.title=t;g.setAttribute('aria-label',t);}}
  if(s.type==='dso'&&SKY.ready&&!g.dataset.go){const gk=dsoGalaxy(SKY.dso[s.key]);if(gk){g.hidden=false;g.dataset.go='ugal:'+gk;const t='Fly to the '+dsoName(SKY.dso[s.key]);g.title=t;g.setAttribute('aria-label',t);}}{const bk=$('#teleBack'),bb=s.type==='body'&&bodies[s.key],show=!!bb&&!(bb.kind==='star'&&!bb.comp)||s.type==='sb';const inNeb=tier==='neb';bk.hidden=!(show||inNeb);if(inNeb){bk.title='Leave the nebula';bk.setAttribute('aria-label','Leave the nebula');}else if(show){const t='Back to the whole '+(active==='sol'?'Solar System':active+' system');bk.title=t;bk.setAttribute('aria-label',t);}}if(sys){const t='Go to the '+(sys==='Sun'?'Solar System':sys+' system');g.title=t;g.setAttribute('aria-label',t);}}
  planetList.concat(exoBodies).forEach(p=>{p.orbit.material.color.set(s.type==='body'&&(s.key===p.key||(bodies[s.key]&&bodies[s.key].parent===p))?0xffaa00:0x00d2ff);});
  labels.forEach(L=>L.el.classList.remove('sel'));
  const key=s.type==='body'?bodies[s.key]&&bodies[s.key].label:s.type==='star'?STAR_OBJ[s.key]&&STAR_OBJ[s.key].label:null;if(key)key.el.classList.add('sel');
  const bb=s.type==='body'&&bodies[s.key];const fv=s.type==='ucl'?'ucl:'+s.key:s.type==='mwo'?'mwo:'+s.key:s.type==='ugal'?'ugal:'+s.key:s.type==='gal'?'gal:'+s.key:s.type==='star'?'star:'+s.key:bb&&bb.exo?'exo:'+bb.starName+'|'+bb.letter:bb&&bb.sys!=='sol'?'star:'+bb.name:'body:'+s.key;if([...$('#focus').options].some(o=>o.value===fv))$('#focus').value=fv;
  setTimeout(()=>tele.classList.remove('swap'),180);if(typeof updateHint==='function')updateHint();
}
{const go=e=>{const r=e.target.closest('[data-go]');if(!r||(e.type==='keydown'&&e.key!=='Enter'&&e.key!==' '))return;e.preventDefault();goFocus(r.dataset.go);};$('#tMore').addEventListener('click',go);$('#tMore').addEventListener('keydown',go);}
$('#teleBack').addEventListener('click',e=>{e.stopPropagation();if(fading)return;if(tier==='neb'){if(CK.on)setCockpit(false);exitNeb();}else systemOverview();});
$('#teleGo').addEventListener('click',e=>{e.stopPropagation();const n=e.currentTarget.dataset.sys,gg=e.currentTarget.dataset.go;if(fading)return;if(gg)goFocus(gg);else if(n)fadeTo(()=>enterSystemOf(n));});
$('#tChips').addEventListener('click',e=>{const b=e.target.closest('[data-body]');if(b){flyToBody(bodies[b.dataset.body]);return;}
  const ro=e.target.closest('[data-roman]');if(ro){romanOpen(ro.dataset.roman);return;}
  if(e.target.closest('[data-nebalt]')){nebRomanSwap();return;}
  const bq=e.target.closest('[data-bh]');if(bq){const k=bq.dataset.bh;fadeTo(()=>enterBH(k));return;}
  const eg=e.target.closest('[data-entergal]');if(eg){const k=eg.dataset.entergal;fadeTo(()=>enterGalaxyX(k));return;}
  const en=e.target.closest('[data-enter]');if(en){const n=en.dataset.enter;const op=STAR_OBJ[n]?STAR_OBJ[n].position:(CAT[n]&&CAT[n].pos);if(tier==='neighborhood'&&op&&C.gFixed.distanceTo(op)>0.5){if(STAR_OBJ[n])pickStar(n);else pickCat(n);setTimeout(()=>{if(tier==='neighborhood')fadeTo(()=>enterSystemOf(n));},900);}else fadeTo(()=>enterSystemOf(n));}});

await yieldUI();
