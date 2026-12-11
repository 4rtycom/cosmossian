/* ================= NEBULAE: fly around and through a glowing cloud =================
   A volume model built from each nebula's type: hydrogen glows red, doubly ionised oxygen teal, dust blocks light,
   and the stars inside light the gas. Shapes follow the class (star-forming cloud, planetary shell, supernova
   remnant, reflection nebula). It is a physical model, not a photograph. One unit = the nebula's radius. */
LOADER.stage('Shaping the nebulae');
const NEB_FRAG=NOISE+`
float nsq(float x){return x*x;}
// a NaN anywhere would spread through the frame history and the blur into grey blotches: replace it with black
vec3 nfin(vec3 c){bvec3 b=isnan(c);bvec3 i=isinf(c);return (b.x||b.y||b.z||i.x||i.y||i.z)?vec3(0.):max(c,vec3(0.));}

uniform vec2 uRes;uniform vec3 uCamPos;uniform mat3 uCamRot;uniform float uTanHalf,uTime,uType,uSeed,uCav,uBip,uDust,uFil,uSteps,uPil,uShape;
uniform vec3 uColA,uColB,uColC,uAx;uniform vec4 uS0,uS1,uS2,uS3;uniform sampler2D uPrev;uniform float uBlend,uFrame;uniform sampler2D uImg,uDep;uniform float uUseImg,uHmax,uShell;uniform vec2 uHalf;uniform vec4 uL0,uL1,uL2,uL3;
vec3 nstars(vec3 d){vec3 c=vec3(0.);
 for(int k=0;k<3;k++){float sc=k==0?70.:k==1?170.:380.;vec3 q=d*sc;vec3 i=floor(q);vec3 f=fract(q)-0.5;float h=cl_h(i+float(k)*17.);
  if(h>0.975-float(k)*0.01){vec3 o=(cl_h3(i)-0.5)*0.6;float b=smoothstep(0.2,0.,length(f-o));vec3 t=mix(vec3(1.,.84,.66),vec3(.74,.84,1.),cl_h(i+3.));c+=t*b*(0.35+2.4*(h-0.96))*(k==2?0.5:1.);}}
 return c;}
float ridge(float n){return clamp(1.-abs(n*2.-1.),0.,1.);}
float rayd(vec2 v,float a){vec2 d=vec2(cos(a),sin(a));float t=dot(v,d);return t>0.?length(v-d*t):length(v);}
// Every nebula class has several real shapes. em: glowing gas (coloured from uColA to uColB by ion), syn: a third light (uColC), dust: what blocks light.
void samp(vec3 p,out float em,out float dust,out float ion,out float syn){
 float r=length(p);vec3 q=p+uSeed;vec3 u=p/max(r,1e-5);em=0.;dust=0.;ion=0.;syn=0.;
 if(uType<0.5){
  // the gas billows: the warp field drifts slowly, so clouds roll and fold over tens of seconds
  float w1=cl_fbm(q*1.25+vec3(0.,uTime*0.028,0.),2.),w2=cl_fbm(q*1.25+7.3+vec3(uTime*0.021,0.,-uTime*0.017),2.);vec3 w=vec3(w1,w2,w1*w2*2.)-0.5;
  float n=cl_fbm(q*2.1+w*2.6+vec3(uTime*0.009,0.,0.),4.);
  vec3 pe=p*uAx+w*0.5;float re=length(pe);
  float fall=smoothstep(1.18,0.22,re+(n-0.5)*0.55);
  float d2=cl_fbm(q*3.3+w*3.1+17.+vec3(0.,0.,uTime*0.012),3.5);
  float shim=0.88+0.12*sin(uTime*0.45+n*18.);
  if(uShape<0.5||uShape>5.5){
   // a blister on a dark cloud (Orion, Lagoon): a hot hollow round the young stars, bright walls, wings of gas, dark bays
   float cav=smoothstep(uCav*0.45,uCav*1.35,length(p-vec3(0.04,0.02,0.))+(n-0.5)*0.3);
   em=max(n-0.41,0.)*2.4*fall*mix(1.,cav,0.92);
   em+=smoothstep(0.03,0.,abs(n-0.455))*fall*cav*1.5*exp(-re*1.3);
   em*=shim*(0.55+0.9*smoothstep(-0.7,0.6,p.x*0.55+p.y*0.45));
   dust=smoothstep(0.53,0.74,d2)*uDust*smoothstep(1.35,0.45,re);
   dust+=smoothstep(0.24,0.06,length(p-vec3(0.2,0.14,0.22))+(n-0.5)*0.22)*5.;
   if(uShape>5.5){em*=1.9;em+=exp(-dot(p-vec3(-0.18,0.06,0.),p-vec3(-0.18,0.06,0.))/0.012)*2.2*(0.6+0.8*n);float lane=abs(p.y-0.18*sin(p.x*2.3+uSeed)-(d2-0.5)*0.3);dust+=smoothstep(0.09,0.02,lane)*7.*smoothstep(1.,0.3,re);}
   ion=clamp(exp(-re*re*5.)*1.1,0.,0.85);
  }else if(uShape<1.5){
   // pillars (Eagle): cold columns of dust standing in a glowing teal haze, their heads boiled bright by the stars above
   float hazeN=pow(max(n-0.22,0.),1.6)*3.2;em=0.2*smoothstep(1.7,0.35,re)*hazeN*(0.6+0.8*cl_fbm(q*2.3+7.,3.));ion=0.92;
   float cols=0.;
   for(int k=0;k<3;k++){float fk=float(k);vec2 c=vec2(-0.26+0.25*fk,0.08-0.1*fk);float top=0.42-0.24*fk+0.1*step(1.5,fk);
    float hgt=top-p.y;vec2 wob=vec2(cl_n(vec3(p.y*2.2+fk*3.,uSeed,0.))-0.5,cl_n(vec3(p.y*2.2+fk*5.,uSeed,3.))-0.5)*0.16;
    float rad=(0.055+0.075*clamp(hgt,0.,1.2))*(0.8+0.5*cl_n(q*5.+fk));
    float d=length((p.xz-c-wob)*vec2(1.,1.25));
    cols=max(cols,smoothstep(rad,rad*0.45,d+(cl_n(q*11.)-0.5)*0.03)*smoothstep(-0.03,0.05,hgt)*smoothstep(-1.25,-0.8,p.y));}
   float skin=smoothstep(0.02,0.25,cols)*smoothstep(0.75,0.3,cols);
   dust=cols*cols*26.*uDust;em+=skin*1.5*(0.6+0.8*cl_n(q*14.));ion=mix(ion,0.,clamp(skin*1.6+cols,0.,1.));
   syn=cols*0.05*(0.5+cl_n(q*8.));
   dust+=smoothstep(-0.75,-1.05,p.y+(n-0.5)*0.3)*9.;
  }else if(uShape<2.5){
   // Horsehead: a curtain of glowing hydrogen, striped by magnetic fields, behind a dark wall of dust with one famous knot rising from it
   float st=cl_fbm(vec3(p.x*7.,p.y*0.9,p.z*2.)+uSeed,4.);
   em=exp(-nsq((p.z+0.22)/0.2))*(0.35+1.1*st)*smoothstep(1.15,0.5,length(p.xy*vec2(0.8,1.)))*shim;ion=0.12*st;
   float top=-0.16+0.3*(cl_fbm(vec3(p.x*2.2,0.,p.z*2.2)+uSeed,3.)-0.5);
   float wall=smoothstep(0.05,-0.1,p.y-top)*smoothstep(-0.3,-0.05,p.z);
   vec3 hp=p-vec3(0.02,0.,0.12);
   float neck=length(vec3(hp.x-0.05*hp.y,max(abs(hp.y-0.02)-0.16,0.),hp.z))-0.085;
   float head=length((hp-vec3(-0.01,0.22,0.))/vec3(0.115,0.1,0.1))-1.;float snout=length((hp-vec3(-0.11,0.2,0.))/vec3(0.085,0.055,0.07))-1.;
   float hs=min(min(neck,head*0.1),snout*0.06)+(cl_n(q*13.)-0.5)*0.035;
   float knot=smoothstep(0.025,-0.02,hs);
   dust=(wall*11.+knot*18.)*uDust*0.4;
   em+=(exp(-nsq((p.y-top)/0.03))*smoothstep(-0.3,0.,p.z)+smoothstep(0.05,0.,abs(hs))*0.7)*0.8*smoothstep(1.1,0.5,r);
   syn=smoothstep(0.5,0.1,length(p-vec3(-0.55,-0.42,0.2)))*0.35*(0.4+n);
  }else if(uShape<3.5){
   // Rosette: a thick ring of gas round a hole blown clear by the cluster inside, with dark fingers pointing inward
   float g=exp(-nsq((re-0.64)/0.24));
   em=max(n-0.34,0.)*3.*g*shim;ion=smoothstep(0.78,0.3,re)*0.8;
   float trunk=smoothstep(0.56,0.76,cl_fbm(u*4.5+p*2.6+uSeed,3.));
   dust=(trunk*2.4*g+smoothstep(0.55,0.75,d2)*0.6*smoothstep(1.3,0.6,re))*uDust;
  }else if(uShape<4.5){
   // cliffs (Carina): a mountain range of cold dusty gas, its ridge blazing, mist boiling off into a blue sky of hot gas
   float hgt=-0.12+0.5*(cl_fbm(vec3(p.x*1.5,0.,p.z*1.5)+uSeed,4.)-0.5)+0.13*(cl_fbm(vec3(p.x*6.,p.y*1.5,p.z*6.)+uSeed,3.)-0.5);
   float dz=p.y-hgt;float fr=smoothstep(1.25,0.6,length(p.xz));
   dust=smoothstep(0.04,-0.1,dz)*smoothstep(-0.75,-0.3,dz)*10.*uDust*fr*smoothstep(1.2,0.7,r);
   em=exp(-nsq(dz/0.04))*1.9*fr*(0.6+0.8*n);ion=0.;
   float mist=exp(-max(dz,0.)*5.5)*0.5*max(n-0.35,0.)*fr;em+=mist;ion+=0.35*mist/max(em,1e-4);
   float skyg=0.16*smoothstep(0.02,0.5,dz)*fall*(0.5+n);em+=skyg;ion=mix(ion,1.,skyg/max(em,1e-4));
   syn=smoothstep(0.,-0.35,dz)*0.07*n*fr;
  }else{
   // Trifid: a red globe of hydrogen split by three dust lanes that meet at its heart, with a blue cloud of reflected starlight alongside
   vec3 pc=p-vec3(-0.14,-0.05,0.);float g=smoothstep(0.62,0.28,length(pc)+(n-0.5)*0.32);
   em=g*(0.45+1.4*n)*shim;ion=0.08;
   float l=min(min(rayd(pc.xy,0.6),rayd(pc.xy,2.7)),rayd(pc.xy,4.6))+(cl_n(q*9.)-0.5)*0.05;
   dust=smoothstep(0.06,0.015,l)*g*14.*smoothstep(-0.35,0.1,pc.z)+smoothstep(0.55,0.75,d2)*0.5*uDust*smoothstep(1.3,0.5,r);
   float gb=smoothstep(0.6,0.15,length(p-vec3(0.48,0.3,0.))+(n-0.5)*0.4);syn=gb*(0.25+0.9*n)*0.7;
  }
 }else if(uType<1.5){
  float n=cl_fbm(q*5.2,4.);float ay=abs(u.y);float hy=abs(p.y);float rc=length(p.xz);
  // a planetary nebula is the cast-off skin of a dying star: it breathes slowly and its spokes stream outward
  float rad=cl_fbm(u*9.+uSeed+vec3(0.,0.,uTime*0.05),4.);float br=0.014*sin(uTime*0.33);
  if(uShape<0.5){
   // Ring: an open-ended barrel seen nearly end-on; hot blue gas inside, green then red towards the rim, faint outer petals
   float rr=length(p*vec3(1.,0.7,1.));float rs=0.5+(rad-0.5)*0.08+br;
   float sh=exp(-nsq((rr-rs)/0.07))*(0.4+1.1*n)*(0.3+1.2*(1.-ay*ay));
   float halo=exp(-nsq((rr-0.9)/0.17))*0.13*(0.3+n)*(0.5+rad);
   em=sh*0.85+smoothstep(rs,0.,rr)*0.14;ion=smoothstep(rs+0.05,rs-0.14,rr);syn=halo;
  }else if(uShape<1.5){
   // Helix: a fat ring; thousands of comet-shaped knots point back at the star; soft blue-green glow inside
   float tor=length(vec2(rc-0.6,p.y*1.5));
   float sh=exp(-nsq(tor/0.17))*(0.45+1.0*n)*(0.6+0.8*rad);
   float kn=smoothstep(0.6,0.85,cl_n(u*30.+uSeed))*smoothstep(0.34,0.46,rc)*smoothstep(0.66,0.5,rc)*exp(-nsq(p.y/0.13))*(0.5+uFil*0.5);
   float fill=smoothstep(0.52,0.1,rc)*exp(-nsq(p.y/0.28))*0.2;
   float outer=exp(-nsq((rc-0.97)/0.14))*exp(-nsq(p.y/0.2))*0.12*(0.3+n);
   em=sh+kn+fill;ion=smoothstep(0.62,0.36,rc);syn=outer;
  }else if(uShape<2.5){
   // Dumbbell: two bright lobes inside a dimmer football of gas
   vec3 pp=p;pp.y*=0.6;float rr=length(pp);float rs=0.5+(rad-0.5)*0.08+br;
   float sh=exp(-nsq((rr-rs)/0.06))*(0.35+1.1*n)*(0.6+0.8*rad)*(0.3+1.35*ay);
   float lobes=smoothstep(rs,0.1,rr)*pow(ay,1.5)*0.5*(0.5+n);
   em=sh*0.75+lobes+smoothstep(0.48,0.,rr)*0.05;ion=smoothstep(0.62,0.28,rr);syn=exp(-nsq((rr-0.9)/0.16))*0.08*(0.4+n);
  }else if(uShape<3.5){
   // Butterfly / Hourglass: two flaring wings of gas squeezed out through a dark belt of dust round the star's waist
   float wall=0.05+0.6*pow(hy,1.25);
   float cone=exp(-nsq((rc-wall)/(0.03+0.08*hy)))*smoothstep(1.2,0.7,hy);
   float streak=0.35+1.4*ridge(cl_fbm(vec3(u.xz*5.,hy*2.2)+uSeed,4.));
   em=cone*streak*(1.3-0.6*hy)+smoothstep(wall,0.,rc)*0.12*smoothstep(1.1,0.25,hy)*(0.5+n);
   dust=exp(-nsq(p.y/0.045))*smoothstep(0.5,0.12,rc)*smoothstep(0.03,0.1,rc)*9.;
   ion=smoothstep(0.65,0.08,hy);syn=cone*smoothstep(0.45,1.,hy)*0.5*streak;
  }else{
   // Cat's Eye: shell inside shell, each tipped a little differently, two thin jets, and faint ripples from earlier puffs
   float sacc=0.;for(int k=0;k<4;k++){float fk=float(k);vec3 pp=p*vec3(1.,mod(fk,2.)<0.5?0.78:1.25,1.+0.15*fk);
    sacc+=exp(-nsq((length(pp)-0.2-0.12*fk)/0.024))*(0.5+0.9*n)/(1.+0.45*fk);}
   float jets=exp(-nsq(rc/(0.02+0.03*hy)))*smoothstep(0.3,0.5,hy)*smoothstep(1.05,0.7,hy);
   float rip=0.045*(0.5+0.5*sin(r*70.))*smoothstep(1.15,0.7,r)*smoothstep(0.6,0.72,r);
   em=sacc+jets*0.7+smoothstep(0.3,0.,r)*0.1;ion=smoothstep(0.58,0.12,r);syn=rip+jets*0.3;
  }
 }else if(uType<2.5){
  // supernova remnant: the shock filaments writhe as the blast wave runs into the surrounding gas
  float n=cl_fbm(q*3.6+cl_fbm(q*1.8+vec3(uTime*0.03,0.,uTime*0.02),2.)*2.2,4.);float fil=pow(ridge(n),uFil);
  if(uShape<0.5){
   // Crab: a ragged egg; a cage of tangled filaments wrapped round the blue glow of electrons whirled by the pulsar
   float re=length(p*vec3(1.,1.3,1.15))+(cl_fbm(u*3.+uSeed,3.)-0.5)*0.32;
   float n2=cl_fbm(q*7.5+n*1.5,4.);float fil2=pow(ridge(n2),uFil*1.3);
   float body=smoothstep(0.84,0.6,re);
   em=(fil*0.7+fil2)*body*(0.45+1.4*smoothstep(0.15,0.75,re));ion=cl_fbm(q*1.6+3.,3.);
   syn=smoothstep(0.72,0.,re)*0.16*(0.55+0.9*cl_n(q*3.+vec3(uTime*0.05)));
  }else if(uShape<1.5){
   // Veil: all that is left of a huge thin bubble, a few torn arcs of gossamer threads
   float torn=smoothstep(0.5,0.68,cl_fbm(u*2.2+uSeed,3.))*max(smoothstep(0.25,0.7,u.x+0.25*u.y),smoothstep(-0.35,-0.8,u.x-0.2*u.y))*(0.5+0.8*smoothstep(0.2,-0.6,u.z));
   float n2=cl_fbm(u*15.+q*0.9,4.);float fine=pow(ridge(n2),uFil);
   float shell=exp(-nsq((r-0.8-(cl_fbm(u*5.+uSeed,3.)-0.5)*0.16)/0.04));
   em=fine*shell*torn*3.2;ion=smoothstep(0.42,0.6,cl_fbm(q*2.6+5.,3.));
  }else if(uShape<2.5){
   // Cassiopeia A: a bright broken ring of hot knots, the star's own insides, inside the thin skin of the blast wave
   float shell=exp(-nsq((r-0.58-(cl_fbm(u*4.+uSeed,3.)-0.5)*0.12)/0.11));float knots=smoothstep(0.52,0.8,cl_fbm(q*9.,4.));
   float skin=exp(-nsq((r-0.88)/0.022))*(0.4+0.8*cl_fbm(u*7.+uSeed,3.));
   em=shell*(knots*2.6+fil*0.5)+uCav*smoothstep(0.86,0.1,r)*fil*0.5;ion=cl_fbm(q*2.+3.,3.);syn=skin*0.5+smoothstep(0.6,0.,r)*0.03;
  }else{
   // SN 1006: a clean thin bubble, brightest on two opposite sides
   float limb=pow(abs(u.x*0.8+u.y*0.6),2.5);float shell=exp(-nsq((r-0.8)/0.022));
   em=shell*(0.18+0.5*fil)*(1.-limb);ion=0.2+0.6*cl_fbm(q*2.+3.,3.);syn=shell*limb*(0.6+0.9*cl_fbm(u*9.+uSeed,3.));
  }
 }else{
  // reflection nebula (Pleiades): no glow of its own, only starlight caught on thin, combed streaks of dust
  float w1=cl_fbm(q*1.1+vec3(uTime*0.024,0.,0.),3.)-0.5;
  float n=cl_fbm(vec3(q.x*1.3+q.y*0.9,(q.y-q.x*0.55)*7.5,q.z*1.5)+w1*2.2+vec3(0.,uTime*0.01,0.),5.);
  em=pow(max(n-0.3,0.),1.4)*3.4*smoothstep(1.15,0.2,r);dust=smoothstep(0.6,0.8,cl_fbm(q*3.+9.,4.))*uDust*0.6;ion=0.;
 }}
void main(){vec2 uv=(gl_FragCoord.xy*2.-uRes)/uRes.y;vec3 rd=normalize(uCamRot*vec3(uv.x*uTanHalf,uv.y*uTanHalf,-1.));vec3 ro=uCamPos;
 vec3 bg=nstars(rd);
 if(uUseImg>0.5){
  // a real Hubble / Webb / ESO photograph, turned into a cloud: the picture's light is spread through a layer whose depth and thickness
  // follow its brightness, so face-on it is the photograph and from any other angle a cloud you can fly round and into
  // Two layers make one cloud. A thin sheet carries the full-resolution photograph: face-on it is exactly the picture, and it fades
  // out as you turn away from it so it never smears. Around it, a thick envelope of turbulent 3D gas takes its colours from the
  // photograph but its shape from 3D noise, drifting slowly: the cloud you see from the side and when you fly into it.
  vec3 acc=vec3(0.);float T=1.;float zr=uHmax+0.3;
  // inside the cloud the flat photograph would show: there it fades away and only the 3D gas and the stars embedded in it remain
  float face=smoothstep(0.35,0.9,abs(rd.z))*smoothstep(uHmax*0.8,uHmax*2.2,abs(ro.z)+0.35*length(ro.xy));vec3 lastC=vec3(-999.);
  float a0=rd.z!=0.?(-zr-ro.z)/rd.z:-1e9,a1=rd.z!=0.?(zr-ro.z)/rd.z:1e9;float t0=max(min(a0,a1),0.),t1=max(a0,a1);
  if(abs(rd.z)<1e-5){t0=abs(ro.z)<zr?0.:1.;t1=abs(ro.z)<zr?6.:0.;}
  t1=min(t1,t0+5.);float tm=uTime*0.018;vec4 tL=vec4(dot(uL0.xyz-ro,rd),dot(uL1.xyz-ro,rd),dot(uL2.xyz-ro,rd),dot(uL3.xyz-ro,rd)),TL=vec4(1.);
  if(t1>t0){float N=uSteps*1.7,dt=(t1-t0)/N;float t=t0+dt*fract(cl_h(vec3(gl_FragCoord.xy,7.))+uFrame*0.618034);
   for(int i=0;i<240;i++){if(float(i)>=N||T<0.02)break;vec3 p=ro+rd*t;
    vec2 pj=p.xy*3.1/max(3.1-p.z,0.4);vec2 uvi=pj/(2.*uHalf)+0.5;
    if(uvi.x>-0.45&&uvi.x<1.45&&uvi.y>-0.45&&uvi.y<1.45){
     // the photograph is only a window on a bigger cloud: past its frame the gas runs on, fainter and blurrier, in the colours of
     // the picture's edge, and frays out into the dark, so the nebula sits inside its surroundings instead of floating as a blob
     vec2 ec=(uvi-0.5)*2.;float er=max(length(ec*0.9),max(abs(ec.x),abs(ec.y))*0.86)+0.45*(cl_fbm(vec3(pj*1.4,uSeed+5.),4.)-0.5);
     float outside=smoothstep(0.85,1.25,er);float edge=smoothstep(1.85,0.7,er)*(1.-0.55*outside);
     if(edge>0.002){
     vec3 dp=texture2D(uDep,clamp(uvi,0.,1.)).rgb;
     float th=0.04+uHmax*dp.r;float z0=0.1*(cl_fbm(vec3(pj*1.2,uSeed),3.)-0.5)*(0.3+dp.r);float dz=p.z-z0;
     // gas: domain-warped turbulence that slowly churns
     vec3 q=p*2.2+vec3(uSeed);vec3 w=vec3(cl_fbm(q+vec3(tm,0.,0.),3.),cl_fbm(q+vec3(5.2,tm,1.3),3.),cl_fbm(q+vec3(1.7,9.2,tm),3.))-0.5;
     float g=cl_fbm(q*1.9+w*2.2+vec3(0.,0.,tm*1.5),5.);float fil=pow(clamp(1.-abs(g*2.-1.),0.,1.),5.);
     float dens=0.025+3.4*pow(smoothstep(0.46,0.8,g),1.5)+1.8*fil;
     // fine wisps that only show up close: the nearer the gas, the more detail it has
     // (kept gentle: cut too deep, the gas near the camera fell apart into smooth-edged holes)
     float near=smoothstep(0.8,0.15,t);if(near>0.01){float g2=cl_fbm(q*8.5+w*3.+vec3(tm*2.),4.);float r2=pow(clamp(1.-abs(g2*2.-1.),0.,1.),2.2);dens=mix(dens,dens*(0.45+1.5*r2)*(0.55+0.45*smoothstep(0.3,0.62,g)),near);}
     float prof;if(uShell>0.5){float sw=0.06+0.2*th;prof=exp(-nsq((abs(dz)-th*0.85)/sw))/(2.*1.7725*sw);}
     else{prof=exp(-nsq(dz/(th*0.75)))/(1.33*th);}
     vec2 zw=vec2(cl_fbm(vec3(p.z*3.1,pj*2.)+uSeed+vec3(tm),3.),cl_fbm(vec3(p.z*3.1+7.,pj*2.+3.)+uSeed,3.))-0.5;
     vec2 wuv=clamp(uvi+w.xy*0.03+zw*vec2(0.12,0.2)*clamp(abs(dz)/(th*0.6+0.03),0.,1.5),0.,1.);
     vec3 cE=texture2D(uImg,wuv,2.5+3.5*outside).rgb;cE=cE*cE*(0.35+0.65*cE);cE=max(mix(vec3(dot(cE,vec3(.3,.5,.2))),cE,1.3),0.); // blurred colour greys out: give it back its saturation
     vec3 col=cE*prof*dens*(1.-face*0.55)*(0.32+0.68*abs(rd.z))*(1.-0.45*near);
     // the sheet
     float sw2=0.012+0.01*dp.r;float sh=exp(-nsq(dz/sw2))/(1.7725*sw2);
     vec3 cS=texture2D(uImg,clamp(uvi+w.xy*0.0015,0.,1.)).rgb;cS=cS*cS*(0.35+0.65*cS);col+=cS*sh*face*0.55*(1.-outside)*smoothstep(0.6,0.97,abs(rd.z)); // seen at a slant the thin sheet piles up into white blotches: it only shows face-on
     float du=dp.g*2.4*prof*th*(0.6+0.8*g);
     // stars embedded in the cloud, at real 3D positions: each one exactly where the ray passes nearest it
     {vec3 cp=p*7.;vec3 ci=floor(cp);if(ci!=lastC){lastC=ci;float hs=cl_h(ci+uSeed*1.7);float rich=prof*th*2.2+dp.b*0.6;
      if(hs>(uShell>0.5?0.988:0.93-0.1*clamp(rich,0.,1.))){vec3 sp=(ci+0.15+0.7*cl_h3(ci+3.1))/7.;float ts=dot(sp-ro,rd);
       if(ts>0.){float dd=length(ro+rd*ts-sp);float ang=dd/ts;float sz=0.0011+0.0007*cl_h(ci+9.);
        float b=(0.35+3.5*pow(cl_h(ci+5.3),6.))*smoothstep(0.,0.02,ts);vec3 sc=mix(vec3(1.,.78,.55),vec3(.68,.82,1.),cl_h(ci+7.7));
        acc+=T*sc*b*exp(-nsq(ang/sz))*1.6*edge*(1.-0.75*face);}}}}
     // the young stars light the gas round them; cold clumps of dust drift in front, their edges lit where starlight boils them
     float ls=uL0.w/(0.004+dot(p-uL0.xyz,p-uL0.xyz))+uL1.w/(0.004+dot(p-uL1.xyz,p-uL1.xyz))+uL2.w/(0.004+dot(p-uL2.xyz,p-uL2.xyz))+uL3.w/(0.004+dot(p-uL3.xyz,p-uL3.xyz));
     float inner=1.-face;col*=1.+0.022*min(ls,18.)*inner;
     // ragged and only half opaque: hard, solid clumps looked like smooth grey holes cut into the cloud
     float cf=cl_fbm(p*3.3+vec3(uSeed+31.,tm*0.6,0.),4.)+0.16*(cl_fbm(p*13.+vec3(uSeed),3.)-0.5);float clump=smoothstep(0.6,0.8,cf)*inner*clamp(prof*th*3.,0.,1.)*0.7;
     float rim=(smoothstep(0.55,0.6,cf)-smoothstep(0.6,0.66,cf))*inner*clamp(prof*th*3.,0.,1.)*(0.2+0.02*min(ls,20.));
     col=col*(1.-0.75*clump)+cE*rim*1.2;du+=clump*5.;
     acc+=T*col*edge*dt*1.3;T*=exp(-(du*1.6+max(max(cE.r,cE.g),cE.b)*prof*dens*0.5)*edge*dt);}}
    TL=mix(TL,vec4(T),step(tL,vec4(t))*step(vec4(0.999),TL));
    t+=dt;}}
  TL=mix(TL,vec4(T),step(vec4(t1),tL)*step(vec4(0.999),TL));
  {vec4 L[4];L[0]=uL0;L[1]=uL1;L[2]=uL2;L[3]=uL3;for(int k=0;k<4;k++){float ts=k==0?tL.x:k==1?tL.y:k==2?tL.z:tL.w;float tr=k==0?TL.x:k==1?TL.y:k==2?TL.z:TL.w;
   if(ts>0.&&L[k].w>0.){vec3 dv=L[k].xyz-ro;float ap=(dot(dv,dv)-ts*ts)/(ts*ts);acc+=vec3(.88,.93,1.)*L[k].w*tr*(1.-face*0.7)*(0.000012/(ap+0.0000025)+0.00018/(ap+0.0005));}}} // narrower glow: a wide one showed through gaps in the gas as grey holes
  vec3 colr=bg*T+acc;float Lm=max(max(colr.r,colr.g),colr.b);colr*=(1.-exp(-Lm*1.25))/max(Lm*0.82,1e-5);colr=min(colr,vec3(1.));
  colr=pow(colr,vec3(1./1.9));
  vec3 pv=nfin(texture2D(uPrev,gl_FragCoord.xy/uRes).rgb);gl_FragColor=vec4(mix(pv,nfin(colr),uBlend),1.);return;}
 float R=1.5;float b=dot(ro,rd),c=dot(ro,ro)-R*R,h=b*b-c;vec3 acc=vec3(0.);float T=1.;vec4 tS=vec4(1e9),TS=vec4(1.);
 vec3 sp0=uS0.xyz,sp1=uS1.xyz,sp2=uS2.xyz,sp3=uS3.xyz;
 tS=vec4(dot(sp0-ro,rd),dot(sp1-ro,rd),dot(sp2-ro,rd),dot(sp3-ro,rd));
 if(h>0.){h=sqrt(h);float t0=max(-b-h,0.),t1=-b+h;if(t1>t0){float N=uSteps,dt=(t1-t0)/N;float t=t0+dt*fract(cl_h(vec3(gl_FragCoord.xy,7.))+uFrame*0.618034);
  for(int i=0;i<160;i++){if(float(i)>=N||T<0.015)break;vec3 p=ro+rd*t;float em,du,io,sy;samp(p,em,du,io,sy);
   float ls=uS0.w/(0.03+dot(p-sp0,p-sp0))+uS1.w/(0.03+dot(p-sp1,p-sp1))+uS2.w/(0.03+dot(p-sp2,p-sp2))+uS3.w/(0.03+dot(p-sp3,p-sp3));
   vec3 col;
   if(uType<0.5)col=mix(uColA,uColB,clamp(io,0.,1.))*em*(0.42+0.05*min(ls,30.))+uColC*sy*(0.5+0.05*min(ls,30.));
   else if(uType<1.5)col=mix(uColA,uColB,io)*em+uColC*sy;
   else if(uType<2.5)col=mix(uColA,uColB,smoothstep(0.35,0.65,io))*em+uColC*sy;
   else col=uColB*em*(0.05+0.12*ls);
   acc+=T*col*dt*2.6;T*=exp(-du*dt*11.);
   TS=mix(TS,vec4(T),step(tS,vec4(t))*step(vec4(0.999),TS));t+=dt;}
  TS=mix(TS,vec4(T),step(vec4(t),tS)*step(vec4(0.999),TS));}}
 vec3 colr=bg*T+acc;
 // the stars inside, dimmed by whatever gas and dust lies in front of them
 vec4 w=vec4(uS0.w,uS1.w,uS2.w,uS3.w);vec3 sp[4];sp[0]=sp0;sp[1]=sp1;sp[2]=sp2;sp[3]=sp3;
 for(int k=0;k<4;k++){float ts=k==0?tS.x:k==1?tS.y:k==2?tS.z:tS.w;float tr=k==0?TS.x:k==1?TS.y:k==2?TS.z:TS.w;float ww=k==0?w.x:k==1?w.y:k==2?w.z:w.w;
  if(ts>0.&&ww>0.){vec3 dv=sp[k]-ro;float d2=dot(dv,dv)-ts*ts;float ap=d2/(ts*ts);colr+=vec3(.86,.92,1.)*ww*tr*(0.000012/(ap+0.0000025)+0.0009/(ap+0.0012));}}
 float Lm=max(max(colr.r,colr.g),colr.b);colr*= (1.-exp(-Lm*1.5))/max(Lm,1e-5);colr=mix(colr,vec3(Lm>0.?(1.-exp(-Lm*1.5)):0.),smoothstep(1.4,4.,Lm)*0.35);colr=pow(colr,vec3(0.95));
 vec3 pv=nfin(texture2D(uPrev,gl_FragCoord.xy/uRes).rgb);gl_FragColor=vec4(mix(pv,nfin(colr),uBlend),1.);}`;
const nebMat=new THREE.ShaderMaterial({vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:NEB_FRAG,depthTest:false,depthWrite:false,
  uniforms:{uRes:{value:new THREE.Vector2(1,1)},uCamPos:{value:new V3()},uCamRot:{value:new THREE.Matrix3()},uTanHalf:{value:Math.tan(25*DEG)},uTime:{value:0},uType:{value:0},uSeed:{value:1},uCav:{value:.2},uBip:{value:0},uDust:{value:1},uFil:{value:4},uSteps:{value:72},uPil:{value:0},uShape:{value:0},uAx:{value:new V3(1,1,1)},
    uPrev:{value:null},uBlend:{value:1},uFrame:{value:0},uImg:{value:null},uDep:{value:null},uL0:{value:new THREE.Vector4()},uL1:{value:new THREE.Vector4()},uL2:{value:new THREE.Vector4()},uL3:{value:new THREE.Vector4()},uHmax:{value:0.5},uShell:{value:0},uUseImg:{value:0},uHalf:{value:new THREE.Vector2(1.15,1.15)},uColA:{value:new V3(1,.3,.4)},uColB:{value:new V3(.35,.85,.8)},uColC:{value:new V3(1,1,1)},uS0:{value:new THREE.Vector4(0,0,0,1)},uS1:{value:new THREE.Vector4(.1,.05,0,.6)},uS2:{value:new THREE.Vector4(-.08,.02,.06,.5)},uS3:{value:new THREE.Vector4(0,-.07,-.06,.4)}}});
const nebScene=new THREE.Scene();nebScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),nebMat));
/* Performance: the cloud is ray-marched at a fraction of the screen resolution and scaled up smoothly. While the view is
   still, each new frame is blended with the previous ones, so the image keeps sharpening for free; as soon as you move,
   it restarts. The resolution adapts to the frame rate. */
const NEBR={rt:[null,null],i:0,scale:0.5,n:0,last:new THREE.Matrix4(),fAcc:0,fN:0,lastChange:0};
const nebBlitMat=new THREE.ShaderMaterial({vertexShader:'varying vec2 vUv;void main(){vUv=position.xy*0.5+0.5;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'uniform sampler2D uTex;uniform vec2 uTx;varying vec2 vUv;void main(){vec3 c=texture2D(uTex,vUv).rgb*4.;c+=(texture2D(uTex,vUv+vec2(uTx.x,0.)).rgb+texture2D(uTex,vUv-vec2(uTx.x,0.)).rgb+texture2D(uTex,vUv+vec2(0.,uTx.y)).rgb+texture2D(uTex,vUv-vec2(0.,uTx.y)).rgb)*2.;c+=texture2D(uTex,vUv+uTx).rgb+texture2D(uTex,vUv-uTx).rgb+texture2D(uTex,vUv+vec2(uTx.x,-uTx.y)).rgb+texture2D(uTex,vUv+vec2(-uTx.x,uTx.y)).rgb;gl_FragColor=vec4(c/16.,1.);}',uniforms:{uTex:{value:null},uTx:{value:new THREE.Vector2(0.001,0.001)}},depthTest:false,depthWrite:false});
const nebBlit=new THREE.Scene();nebBlit.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),nebBlitMat));
function nebTargets(){const v=new THREE.Vector2();renderer.getDrawingBufferSize(v);const w=Math.max(160,Math.round(v.x*NEBR.scale)),h=Math.max(100,Math.round(v.y*NEBR.scale));
  if(NEBR.rt[0]&&NEBR.rt[0].width===w&&NEBR.rt[0].height===h)return;
  NEBR.rt.forEach(r=>r&&r.dispose());const o={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,type:renderer.capabilities.isWebGL2?THREE.HalfFloatType:THREE.UnsignedByteType};
  NEBR.rt=[new THREE.WebGLRenderTarget(w,h,o),new THREE.WebGLRenderTarget(w,h,o)];NEBR.n=0;NEBR.started=false;}
function renderNeb(dt,out){const u=nebMat.uniforms,maxS=quality==='ultra'?1.0:0.7,minS=CK.on?0.42:0.3;if(NEBR.scale<minS)NEBR.scale=minS;
  // adapt resolution to keep the frame rate up (checked about once a second)
  NEBR.fAcc+=dt;NEBR.fN++;const now=performance.now();
  if(NEBR.fN>=20&&now-NEBR.lastChange>900){const avg=NEBR.fAcc/NEBR.fN;NEBR.fAcc=0;NEBR.fN=0;let s2=NEBR.scale;
    if(avg>1/42)s2=Math.max(minS,s2*0.85);else if(avg<1/57)s2=Math.min(maxS,s2*1.08);if(Math.abs(s2-NEBR.scale)>0.02){NEBR.scale=s2;NEBR.lastChange=now;}}
  nebTargets();const e1=camera.matrixWorld.elements,e0=NEBR.last.elements;let dm=0;for(let i=0;i<16;i++)dm=Math.max(dm,Math.abs(e1[i]-e0[i]));
  const moved=dm>1e-6;NEBR.last.copy(camera.matrixWorld);if(dm>0.004)NEBR.n=0;else if(moved)NEBR.n=Math.min(NEBR.n,1); // no ghosting: history is only blended while the view holds still
  const src=NEBR.rt[NEBR.i],dst=NEBR.rt[1-NEBR.i];NEBR.i=1-NEBR.i;
  u.uRes.value.set(dst.width,dst.height);u.uCamPos.value.copy(camera.position);u.uCamRot.value.setFromMatrix4(camera.matrixWorld);u.uTanHalf.value=Math.tan(camera.fov*DEG/2);
  nebClock+=dt*3.5;u.uTime.value=nebClock; // about 3.5x faster than before, so the gas visibly rolls and the filaments writhe
u.uFrame.value=(u.uFrame.value+1)%997;u.uSteps.value=moved?(quality==='ultra'?56:40):(quality==='ultra'?72:52);
  u.uPrev.value=src.texture;u.uBlend.value=NEBR.n===0?1:Math.max(1/(NEBR.n+1),0.2);NEBR.n=Math.min(NEBR.n+1,60);if(!src.texture||!NEBR.started){u.uBlend.value=1;NEBR.started=true;}
  renderer.setRenderTarget(dst);renderer.render(nebScene,bhCam);renderer.setRenderTarget(out);nebBlitMat.uniforms.uTex.value=dst.texture;nebBlitMat.uniforms.uTx.value.set(0.75/dst.width,0.75/dst.height);renderer.render(nebBlit,bhCam);}
const HA=[1,.30,.38],O3=[.32,.86,.80],S2=[1,.42,.22];
// look of each well-known nebula (colours: hydrogen red, oxygen teal); the rest take their look from their class
const NEB_PRE={orion:{t:0,sh:0,a:[1,.32,.44],b:[.6,.95,.72],cav:.22,dust:1,ax:[1,.85,1],st:[1,.7,.6,.5]},eagle:{t:0,sh:1,a:[1,.74,.4],b:[.28,.72,.9],c:[.62,.36,.18],dust:1.2,st:[.35,.25,.2,.15]},
  carina:{t:0,sh:4,a:[1,.62,.3],b:[.3,.55,1],c:[.7,.38,.18],dust:1.4,st:[1.2,.7,.6,.5]},lagoon:{t:0,sh:6,a:[1,.34,.5],b:[.7,.8,.9],cav:.16,dust:1.3,ax:[.7,1.15,1],st:[.9,.5,.4,.3]},
  trifid:{t:0,sh:5,a:[1,.3,.42],b:[1,.6,.6],c:[.38,.58,1],dust:1.2,st:[1,.4,.3,.2]},omega:{t:0,sh:6,a:[1,.4,.42],b:[1,.82,.7],cav:.1,dust:1.6,ax:[.75,1.3,1.1],st:[.8,.6,.5,.4]},
  rosette:{t:0,sh:3,a:[1,.26,.32],b:[.45,.85,.85],dust:.9,st:[.9,.7,.6,.5]},horsehead:{t:0,sh:2,a:[1,.2,.26],b:[1,.45,.5],c:[.5,.65,1],dust:3.2,st:[.5,.3,.2,.2]},
  northam:{t:0,sh:4,a:[1,.34,.3],b:[.45,.7,.85],c:[.5,.25,.15],dust:1.8,st:[.5,.4,.3,.2]},
  ring:{t:1,sh:0,ph:.3,a:[1,.42,.16],b:[.25,.7,1],c:[.9,.14,.12],st:[.7,0,0,0]},helix:{t:1,sh:1,ph:.4,a:[1,.4,.16],b:[.22,.8,.92],c:[.8,.12,.1],fil:2,st:[.6,0,0,0]},
  dumbbell:{t:1,sh:2,a:[1,.3,.3],b:[.35,.95,.8],c:[.85,.2,.2],st:[.7,0,0,0]},butterfly:{t:1,sh:3,a:[1,.5,.2],b:[.75,.9,1],c:[.95,.2,.3],st:[.3,0,0,0]},
  hourglass:{t:1,sh:3,a:[1,.45,.12],b:[.3,.9,.75],c:[1,.3,.1],st:[.6,0,0,0]},catseye:{t:1,sh:4,ph:1.,a:[.95,.45,.3],b:[.3,.85,.95],c:[.5,.9,.6],st:[.8,0,0,0]},
  crab:{t:2,sh:0,a:[1,.4,.16],b:[.6,.92,.4],c:[.45,.68,1],fil:6,st:[.35,0,0,0]},casa:{t:2,sh:2,a:[1,.5,.22],b:[.4,.92,.85],c:[.62,.5,1],cav:.25,fil:2.2,st:[0,0,0,0]},
  veil:{t:2,sh:1,a:[1,.25,.25],b:[.3,.8,1],fil:8,st:[0,0,0,0]},sn1006:{t:2,sh:3,a:[1,.35,.3],b:[.9,.5,.4],c:[.6,.82,1],fil:6,st:[0,0,0,0]},g19:{t:2,sh:2,a:[1,.6,.4],b:[.5,.8,1],c:[.5,.6,1],cav:.1,fil:5,st:[0,0,0,0]},
  pleiades:{t:3,a:[.6,.75,1],b:[.55,.72,1],dust:.6,st:[1.3,1,.9,.8]}};
const DSO_NEB={'M 42':'orion','M 16':'eagle','M 8':'lagoon','M 20':'trifid','M 17':'omega','M 57':'ring','M 27':'dumbbell','M 1':'crab','M 45':'pleiades','NGC 6302':'butterfly','NGC 6543':'catseye','NGC 7293':'helix','NGC 2237':'rosette','NGC 7000':'northam','NGC 3372':'carina',
  'NGC 7635':'bubble','NGC 2070':'tarantula','NGC 3132':'southring','NGC 2264':'cone','M 78':'m78','NGC 346':'ngc346','NGC 2014':'reef','NGC 3324':'cliffs','M 43':'orion','IC 434':'horsehead','NGC 6960':'veil','NGC 6992':'veil','NGC 6995':'veil'};
const isNebType=t=>t==='Neb'||t==='PN'||t==='SNR'||t==='OC+Neb'||t==='DN';
const mwoIsNeb=o=>/nebula|remnant/i.test(o[2]);
let NEB=null,nebFrom=null,nebClock=0;
// what to show for a nebula picked from the galaxy map ('mwo') or from the sky catalogue ('dso')
function nebSpec(src,key){let pk=null,name='',cls='',seed=1,t=0;
  if(src==='mwo'){const o=GAL.objs[key].o;pk=key;name=o[1].split(' · ')[0];cls=o[2];t=/planetary/i.test(cls)?1:/remnant/i.test(cls)?2:/reflection/i.test(cls)?3:0;seed=seedOf(key)*40;}
  else{const o=SKY.dso[key];pk=DSO_NEB[o[5]]||null;name=dsoName(o);cls=DSO_T[o[2]]||'Nebula';t=o[2]==='PN'?1:o[2]==='SNR'?2:0;seed=(key*0.618)%40;}
  const P=Object.assign({t,a:t===1?[1,.34,.28]:HA,b:O3,cav:t===2?0.1:0.2,bip:t===1?((seed*7)%1>0.5?1:0):0,dust:1.2,fil:t===2?5:1,pil:0,st:t===0?[.9,.6,.5,.4]:t===1?[.7,0,0,0]:[0,0,0,0]},NEB_PRE[pk]||{});
  const m=src==='dso'&&pk&&GAL.objs[pk]?GAL.objs[pk].o:src==='mwo'?GAL.objs[key].o:null;return{src,key,name,cls,P,seed,mwo:m,pk};}
function nebApply(P,seed){const u=nebMat.uniforms,S={seed};
  u.uType.value=P.t;u.uSeed.value=S.seed;u.uCav.value=P.cav||0;u.uBip.value=P.bip||0;u.uDust.value=P.dust==null?1:P.dust;u.uFil.value=P.fil||1;u.uPil.value=P.pil||0;u.uColA.value.set(...P.a);u.uColB.value.set(...P.b);u.uColC.value.set(...(P.c||(P.t===2?[.55,.72,1]:P.t===1?[.85,.18,.15]:[.45,.6,1])));
  // nebulae without a portrait of their own still differ: the shape within their class, their proportions and their tints follow from their catalogue entry
  {const f=k=>((Math.sin(seed*91.7+k*37.1)*43758.5453)%1+1)%1;u.uShape.value=P.sh!=null?P.sh:P.t===0?[0,6,3,4,0,6][Math.floor(f(1)*6)]:P.t===1?Math.floor(f(1)*5):P.t===2?[1,2,0,3,1][Math.floor(f(1)*5)]:0;
   if(P.ax)u.uAx.value.set(...P.ax);else u.uAx.value.set(0.75+0.5*f(2),0.75+0.5*f(3),0.75+0.5*f(4));
   if(P.sh==null&&P.t<3){const A=u.uColA.value,B=u.uColB.value;A.y+=0.14*(f(5)-0.4);A.z+=0.2*(f(6)-0.4);B.x+=0.25*(f(7)-0.3);B.z+=0.15*(f(8)-0.5);}}
  const h=k=>((Math.sin(S.seed*12.9898+k*78.233)*43758.5453)%1+1)%1-0.5,sp=P.t===3?0.5:P.t===0?0.16:0.02;
  [u.uS0,u.uS1,u.uS2,u.uS3].forEach((v,i)=>v.value.set(i?h(i)*sp*2:0.03,i?h(i+4)*sp*2:0.01,i?h(i+8)*sp*2:0,P.st[i]||0));
}
// real photographs (ESA/Hubble, ESA/Webb and ESO, CC BY 4.0), with the foreground stars taken out; the app draws its own stars
// h: how deep the cloud runs (scene units; the picture is 2.5 across); s: a hollow shell (planetary nebulae, bubbles, blast waves)
const NEB_HD=matchMedia('(pointer:fine)').matches&&!matchMedia('(pointer:coarse)').matches&&renderer.capabilities.maxTextureSize>=8192;
// the brightest young stars in each photograph (or the dying star at a planetary nebula's heart): x, y in the picture, brightness
const NEB_STARS={"bubble":[[0.438,0.516,0.9],[0.311,0.521,0.81],[0.301,0.292,0.54],[0.215,0.755,0.41]],"butterfly":[[0.683,0.582,0.86],[0.679,0.693,0.81],[0.367,0.393,0.81],[0.303,0.287,0.78]],"carina":[[0.338,0.468,0.9],[0.346,0.302,0.87],[0.273,0.476,0.87],[0.305,0.694,0.86]],"casa":[],"catseye":[[0.5,0.5,1.0]],"cliffs":[[0.604,0.545,0.82],[0.76,0.684,0.8],[0.447,0.636,0.78],[0.617,0.407,0.77]],"cone":[[0.465,0.729,0.98],[0.613,0.805,0.95],[0.65,0.211,0.82],[0.656,0.438,0.69]],"crab":[[0.5,0.5,1.0]],"dumbbell":[[0.5,0.5,1.0]],"eagle":[[0.411,0.631,0.76],[0.613,0.584,0.71],[0.564,0.184,0.71],[0.45,0.838,0.7]],"helix":[[0.5,0.5,1.0]],"horsehead":[[0.316,0.75,0.97],[0.575,0.818,0.92],[0.35,0.494,0.92],[0.181,0.562,0.91]],"lagoon":[[0.521,0.277,0.99],[0.498,0.472,0.85],[0.238,0.522,0.69]],"m78":[[0.49,0.468,0.96],[0.672,0.345,0.7],[0.318,0.833,0.58],[0.703,0.165,0.32]],"ngc346":[[0.69,0.549,0.68],[0.466,0.48,0.66],[0.449,0.402,0.65],[0.287,0.41,0.59]],"omega":[[0.24,0.369,0.98],[0.416,0.475,0.97],[0.732,0.584,0.84],[0.717,0.258,0.37]],"orion":[[0.455,0.551,0.91],[0.33,0.785,0.83],[0.818,0.564,0.67],[0.686,0.188,0.46]],"reef":[[0.525,0.548,0.83],[0.363,0.565,0.62],[0.23,0.253,0.62],[0.252,0.645,0.6]],"ring":[[0.5,0.5,1.0]],"southring":[[0.5,0.5,1.0]],"tarantula":[[0.5,0.659,0.84],[0.398,0.642,0.79],[0.67,0.466,0.78],[0.711,0.291,0.74]],"trifid":[[0.527,0.178,0.95],[0.408,0.266,0.94],[0.447,0.393,0.91],[0.621,0.344,0.85]],"veil":[],"orion_r":[[0.353,0.26,1.0],[0.634,0.793,0.71],[0.375,0.187,0.66],[0.674,0.782,0.59]],"carina_r":[[0.774,0.196,1.0],[0.063,0.452,0.95],[0.48,0.896,0.92],[0.317,0.564,0.82]]};
const NEB_IMG={orion:{h:.55},eagle:{h:.4},carina:{h:.5},cliffs:{h:.45},horsehead:{h:.45},ring:{h:.6,s:1},helix:{h:.75,s:1},catseye:{h:.6,s:1},crab:{h:.6},veil:{h:.5,s:1},dumbbell:{h:.7,s:1},lagoon:{h:.5},trifid:{h:.5},butterfly:{h:.5},casa:{h:.7,s:1},omega:{h:.5},
  bubble:{h:.75,s:1},tarantula:{h:.55},southring:{h:.65,s:1},cone:{h:.45},m78:{h:.45},ngc346:{h:.5},reef:{h:.5},
  // infrared photographs from the Roman Space Telescope (December 2026), swapped in from the nebula's info panel
  orion_r:{h:.55,dir:'tex/roman/',f:'orion'},carina_r:{h:.45,dir:'tex/roman/',f:'carina'}},NEB_TEX={},NEB_DEP={};
// Photographs are decoded off the main thread (createImageBitmap), the 2K version shows first and the 4K one swaps in when it arrives,
// and both start downloading as soon as a nebula is selected, before you fly in.
const NEB_LD={};
function nebLoad(pk){if(NEB_LD[pk])return NEB_LD[pk];const L=NEB_LD[pk]={};
  const ib='createImageBitmap' in window;
  const get=(src,mip)=>new Promise((res,rej)=>{const fin=t=>{t.minFilter=mip?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=!!mip;if(mip)t.anisotropy=renderer.capabilities.getMaxAnisotropy();t.needsUpdate=true;res(t);};
    if(ib)fetch(src).then(r=>{if(!r.ok)throw 0;return r.blob();}).then(b=>createImageBitmap(b,{imageOrientation:'flipY'})).then(img=>{const t=new THREE.Texture(img);t.flipY=false;fin(t);})
      .catch(()=>new THREE.TextureLoader().load(src,fin,undefined,rej));
    else new THREE.TextureLoader().load(src,fin,undefined,rej);});
  const I=NEB_IMG[pk]||{},base=(I.dir||'tex/neb/')+(I.f||pk);
  L.d=get(base+'_d.png',false).then(t=>NEB_DEP[pk]=t);
  L.lo=get(base+'_2k.jpg',true).then(t=>{if(!NEB_TEX[pk])NEB_TEX[pk]=t;return t;});
  if(NEB_HD)L.hi=L.lo.then(()=>get(base+'.jpg',true)).then(t=>{const old=NEB_TEX[pk];NEB_TEX[pk]=t;if(old&&old!==t)setTimeout(()=>old.dispose(),2000);return t;});
  return L;}
function nebPhoto(pk){const u=nebMat.uniforms;u.uUseImg.value=0;if(!pk||!NEB_IMG[pk])return false;
  const use=()=>{if(NEB&&NEB.pk!==pk)return;const t=NEB_TEX[pk];if(!t||!NEB_DEP[pk])return;const im=t.image,w=im.width,h=im.height,k=1.25;u.uHalf.value.set(w>=h?k:k*w/h,h>w?k:k*h/w);u.uImg.value=t;u.uDep.value=NEB_DEP[pk];u.uHmax.value=NEB_IMG[pk].h*(NEB_IMG[pk].s?1.25:1.9);u.uShell.value=NEB_IMG[pk].s||0;u.uUseImg.value=1;
    {const S=NEB_STARS[pk]||[],L=[u.uL0,u.uL1,u.uL2,u.uL3],H=u.uHalf.value;L.forEach((l,i)=>{const q=S[i];if(!q){l.value.set(0,0,0,0);return;}l.value.set((q[0]-0.5)*2*H.x,(q[1]-0.5)*2*H.y,((i*0.37+seedOf(pk))%1-0.5)*0.3*u.uHmax.value,(i?0.45:0.9)*q[2]);});}if(typeof NEBR!=='undefined')NEBR.n=0;};
  const L=nebLoad(pk),ready=NEB_TEX[pk]&&NEB_DEP[pk];if(ready)use();else toast('Loading the real photograph…',6000);
  Promise.all([L.d,L.lo]).then(()=>{if(!ready)toast('Real photograph: '+NEB_CREDIT[pk],3200);use();}).catch(()=>{});
  if(L.hi)L.hi.then(use).catch(()=>{});return true;}
const NEB_CREDIT={orion:'NASA, ESA, M. Robberto (STScI/ESA) et al.',eagle:'NASA, ESA/Webb, CSA, STScI; J. DePasquale, A. Koekemoer, A. Pagan',carina:'NASA, ESA, N. Smith (U. California, Berkeley) and the Hubble Heritage Team',horsehead:'ESO',ring:'NASA, ESA and the Hubble Heritage Team',helix:'ESO/VISTA/J. Emerson',catseye:'NASA, ESA, HEIC and the Hubble Heritage Team',crab:'NASA, ESA, J. Hester and A. Loll',veil:'NASA/ESA Hubble, Z. Levay',dumbbell:'ESO',lagoon:'ESO/VPHAS+ team',bubble:'NASA, ESA, Hubble Heritage Team',tarantula:'NASA, ESA, CSA, STScI, Webb ERO Production Team',southring:'NASA, ESA, CSA, STScI, Webb ERO Production Team',cone:'NASA, H. Ford (JHU), G. Illingworth (UCSC/LO), M. Clampin (STScI), G. Hartig (STScI), ACS Science Team, ESA',m78:'ESO/Igor Chekalin',ngc346:'NASA, ESA, CSA, O. Jones (UK ATC), G. De Marchi (ESTEC), M. Meixner (USRA)',reef:'NASA, ESA, STScI',cliffs:'NASA, ESA, CSA, STScI',orion_r:'NASA, STScI, Caltech/IPAC (Roman Space Telescope, infrared)',carina_r:'NASA, STScI, Caltech/IPAC (Roman Space Telescope, infrared)',trifid:'ESO',butterfly:'NASA, ESA and the Hubble SM4 ERO Team',casa:'NASA, ESA and the Hubble Heritage Team',omega:'ESO'};
function enterNeb(src,key){const S=nebSpec(src,key);NEB=S;nebFrom={tier,galFocus,active,sel:selected};const u=nebMat.uniforms,P=S.P;
  nebApply(P,S.seed);const photo=nebPhoto(S.pk);
  if(CK.on)setCockpit(false);
  tier='neb';C.focus=null;C.ground=false;C.flight=null;C.fixed.set(0,0,0);C.gFixed.set(0,0,0);C.minAlt=0.06;C.maxAlt=12;C.alt=8.5;C.gAlt=photo?1.9:2.3;C.th=C.gTh=photo?0.:0.5;C.ph=C.gPh=photo?Math.PI/2:(P.ph||1.3);
  if(selected&&!(selected.type===src&&String(selected.key)===String(key)))select({type:src,key});else if(!selected)select({type:src,key});applyTierUI();}
function exitNeb(){const f=nebFrom||{tier:'galaxy',galFocus:'mw'};if(fading)return;setTimeout(()=>{if(tier!=='neb'){NEBR.rt.forEach(r=>r&&r.dispose());NEBR.rt=[null,null];NEBR.started=false;}},1500);
  fadeTo(()=>{if(f.tier==='solar'||f.tier==='exo'||f.tier==='surface'){enterSystemOf(f.active==='sol'?'Sun':f.active);}else if(f.tier==='neighborhood')enterHood('galaxy');else enterGalaxy(false);if(f.sel)try{select(f.sel);}catch(e){}});}
const bhLbl=new THREE.Group();scene.add(bhLbl);const bhLabels=[];
for(let i=0;i<4;i++){const o=new THREE.Object3D();bhLbl.add(o);bhLabels.push({o,L:addLabel('',o,'ring',()=>tier==='bh'&&!!o.userData.on)});}
let bhKey=null,bhFrom=null,bhClock=0,bhRings=[];
function bhSize(M){const rs=2.953*M;return{rs,au:rs/AU_KM};}
function sizeText(km){return km<1e5?fmt(km,km<100?1:0)+' km':km<0.1*AU_KM?fmt(km/1e6,2)+' million km':fmt(km/AU_KM,km<10*AU_KM?2:0)+' AU';}
function bhApply(key){const B=BHS[key],u=bhMat.uniforms;u.uDisk.value=B.disk;u.uDiskOut.value=B.out||(B.disk>0?14+12*B.disk:17);u.uEnv.value=B.env||0;u.uJet.value=B.jet||0;
  u.uHot.value=B.hot==null?0.5:B.hot;u.uPuff.value=B.puff||0;u.uFlare.value=B.flare||0;const c=B.comp;if(c)u.uComp.value.set(c[0],c[1],c[2],c[3]);else u.uComp.value.set(0,0,0,0);
  u.uSeed.value=[...key].reduce((a,ch)=>a+ch.charCodeAt(0),0)%97;}
function enterBH(key){
  const B=BHS[key],rs=bhSize(B.M).rs;bhKey=key;bhFrom={tier,galFocus,sel:selected};
  tier='bh';C.focus=null;C.ground=false;C.flight=null;C.fixed.set(0,0,0);C.gFixed.set(0,0,0);C.minAlt=2.3;C.maxAlt=320;C.alt=320;C.gAlt=30;C.th=C.gTh=0.35;C.ph=C.gPh=B.view||1.525;
  const inside=SCALE_REFS.filter(r=>r[1]/rs<1.4).slice(-1),outside=SCALE_REFS.filter(r=>r[1]/rs>=1.6&&r[1]/rs<=70).slice(0,3);
  const rings=[...inside.map(r=>[r,1]),...outside.map(r=>[r,0])].slice(0,4);
  const R=[0,0,0,0],I=[0,0,0,0];rings.forEach((x,i)=>{R[i]=x[0][1]/rs;I[i]=x[1];});
  bhApply(key);
  bhLabels.forEach(b=>{b.o.userData.on=false;});bhRings=rings;
  select({type:'bh',key});
}
function exitBH(){const f=bhFrom||{tier:'galaxy',galFocus:'mw'};
  fadeTo(()=>{if(f.tier==='universe'){enterUniverse(false);}else if(f.galFocus&&f.galFocus!=='mw'){enterGalaxyX(f.galFocus);}else enterGalaxy(false);
    const s=f.sel;if(s){if(s.type==='mwo')pickMwo(s.key);else if(s.type==='ucl')pickCl(s.key);else if(s.type==='ugal'&&tier==='universe')pickGal(s.key);else if(s.type==='gal'&&s.key==='sgra'){select(s);C.gFixed.set(0,0,0);C.gAlt=420;}}});}

await yieldUI();
