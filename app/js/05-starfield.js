/* ================= STARFIELD (all tiers) ================= */
LOADER.stage('Placing the stars');
const starfield=(()=>{
  const N=9000,pos=new Float32Array(N*3),col=new Float32Array(N*3);
  const band=new V3(0.2,0.95,0.24).normalize();
  for(let i=0;i<N;i++){
    let v=new V3(Math.random()*2-1,Math.random()*2-1,Math.random()*2-1).normalize();
    if(i<3500){const d=v.dot(band);v.addScaledVector(band,-d*0.85).normalize();}
    pos.set([v.x*9000,v.y*9000,v.z*9000],i*3);
    const t=Math.random(),b=0.35+Math.pow(Math.random(),3)*0.65;
    const c=t<.15?[1,.82,.65]:t<.3?[.7,.8,1]:[1,1,1];
    col.set([c[0]*b,c[1]*b,c[2]*b],i*3);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));
  const p=new THREE.Points(g,new THREE.PointsMaterial({size:1.6,sizeAttenuation:false,vertexColors:true,depthWrite:false,transparent:true,opacity:.9}));
  p.frustumCulled=false;p.renderOrder=-10;scene.add(p);return p;
})();

await yieldUI();
