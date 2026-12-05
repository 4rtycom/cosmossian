/* ================= LABELS ================= */
const labelsEl=$('#labels');const labels=[];
const KIND_CAT={gal:'regions',star:'stars',body:'planets',moon:'moons',ring:'scale',con:'constellations',dso:'deepsky'};
function catOf(k){return /black hole|quasar/i.test(k)?'bh':/supernova|remnant|pulsar|magnetar|burst|merger|kilonova|wave/i.test(k)?'events':/nebula|molecular cloud/i.test(k)?'nebulae':/globular|open cluster|star cluster/i.test(k)?'clusters':/cluster|supercluster|filament|edge of|colliding/i.test(k)?'structures':/galax/i.test(k)?'galaxies':'regions';}
function addLabel(text,obj,kind,show,extra,cat){const el=document.createElement('div');el.className='lbl k-'+kind;el.innerHTML=text+(extra||'');el.style.opacity=0;el.style.visibility='hidden';labelsEl.appendChild(el);const L={el,obj,show,on:false,cat:cat||KIND_CAT[kind]||'regions'};el._L=L;labels.push(L);return L;}

await yieldUI();
