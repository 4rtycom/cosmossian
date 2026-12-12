/* ================= GLSL ================= */
const NOISE=`
float cl_h(vec3 p3){p3=fract(p3*.1031);p3+=dot(p3,p3.zyx+31.32);return fract((p3.x+p3.y)*p3.z);}
vec3 cl_h3(vec3 p3){p3=fract(p3*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yxz+33.33);return fract((p3.xxy+p3.yxx)*p3.zyx);}
float cl_n(vec3 x){vec3 i=floor(x);vec3 f=fract(x);vec3 u=f*f*(3.-2.*f);
 return mix(mix(mix(cl_h(i),cl_h(i+vec3(1.,0.,0.)),u.x),mix(cl_h(i+vec3(0.,1.,0.)),cl_h(i+vec3(1.,1.,0.)),u.x),u.y),
            mix(mix(cl_h(i+vec3(0.,0.,1.)),cl_h(i+vec3(1.,0.,1.)),u.x),mix(cl_h(i+vec3(0.,1.,1.)),cl_h(i+vec3(1.,1.,1.)),u.x),u.y),u.z);}
float cl_fbm(vec3 p,float oct){float v=0.,a=.5,n=0.;for(int i=0;i<16;i++){float w=clamp(oct-float(i),0.,1.);if(w<=0.)break;v+=a*w*cl_n(p);n+=a*w;p=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64)*p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return n>0.?v/n:0.5;}
`;
const VERT=`
#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 vObj;
void main(){vObj=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
#include <logdepthbuf_vertex>
}`;
const FRAG_HEAD=`
varying vec3 vObj;
#include <logdepthbuf_pars_fragment>

// Eclipses. uSunT is the Sun (xyz: position, w: radius) and uOcc the bodies that can stand in front of it, all as seen from this body's
// centre, in this body's own frame, with this body's radius as 1. At a point p on the surface the Sun and each body are discs on the sky;
// the part of the Sun's disc that is covered is the light that is lost. This gives the dark core and the wide half-shadow of a real eclipse
// without any special cases. uOccTint is the dim red light Earth's air bends into its shadow (the Moon's copper colour in a lunar eclipse).
uniform vec4 uOcc[4];uniform vec4 uSunT;uniform float uOccN;uniform vec3 uOccTint;
// Air. Sunlight is scattered on its way through an atmosphere: by the gas itself, strongest for blue light (Rayleigh), and by haze and
// dust, mostly forwards (Mie). cl_sky adds up the light scattered toward the eye along a line of sight, from C + D*t0 to C + D*t1,
// with the planet's radius as 1 and its centre at the origin; each step asks how much sunlight reaches that spot (less when the Sun is
// low and its light has crossed more air, none in the planet's shadow) and how much of it then survives the way to the eye.
// This one sum gives the thin blue rim from space, haze over the day side, a blue sky from the ground and red sunsets.
//  uSkyR: Rayleigh scattering per planet radius at the ground (rgb) and its scale height (w, in radii)
//  uSkyM: the same for haze and dust;  uSkyA: light the haze absorbs (rgb, per radius)
//  uSkyP: top of the air (x, radii), forward-scattering strength g (y), sunlight strength (z), 1 when this body has such air (w)
uniform vec4 uSkyR,uSkyM,uSkyP;uniform vec3 uSkyA;
#ifndef SKY_NV
#define SKY_NV 8
#define SKY_NL 5
#endif
vec2 cl_rho(float h){return exp(-max(h,0.)/vec2(uSkyR.w,uSkyM.w));} // how dense the gas (x) and the haze (y) are at height h
// mean density along a stretch between two heights: exact when density falls off exponentially, so a few long steps are enough
vec2 cl_lm(vec2 a,vec2 b){vec2 d=log(max(a,vec2(1e-30))/max(b,vec2(1e-30)));return vec2(abs(d.x)<1e-3?a.x:(a.x-b.x)/d.x,abs(d.y)<1e-3?a.y:(a.y-b.y)/d.y);}
vec3 cl_skyDepth(vec3 X,vec3 L){ // optical depth from X toward the Sun (x: gas, y: haze), z: 0 in the planet's shadow
 float b=dot(X,L),c=dot(X,X);float sh=1.;
 if(b<0.){float imp=sqrt(max(c-b*b,0.));sh=smoothstep(0.999,1.004,imp);if(sh<=0.)return vec3(0.);}
 float tl=-b+sqrt(max(b*b-c+uSkyP.x*uSkyP.x,0.)),dl=tl/float(SKY_NL);vec2 o=vec2(0.),ra=cl_rho(length(X)-1.);
 for(int j=1;j<=SKY_NL;j++){vec2 rb=cl_rho(length(X+L*(float(j)*dl))-1.);o+=cl_lm(ra,rb)*dl;ra=rb;}
 return vec3(o,sh);}
vec3 cl_sunAtGround(vec3 p,vec3 L){vec3 d=cl_skyDepth(p*1.00002,L);return exp(-(uSkyR.rgb*d.x+(uSkyM.rgb*1.1+uSkyA)*d.y))*d.z;} // colour of the sunlight that reaches the ground at p
vec3 cl_sky(vec3 C,vec3 D,float t0,float t1,vec3 L,float jit,out vec3 trans){
 float ds=(t1-t0)/float(SKY_NV);vec2 o=vec2(0.),ra=cl_rho(length(C+D*t0)-1.);vec3 sR=vec3(0.),sM=vec3(0.);vec3 extM=uSkyM.rgb*1.1+uSkyA;
 float mu=dot(D,L),g=uSkyP.y;float pR=0.0596831*(1.+mu*mu),pM=0.1193662*(1.-g*g)*(1.+mu*mu)/((2.+g*g)*pow(max(1.+g*g-2.*g*mu,1e-4),1.5));
 for(int i=1;i<=SKY_NV;i++){float tb=t0+ds*float(i);vec2 rb=cl_rho(length(C+D*tb)-1.);vec2 d=cl_lm(ra,rb)*ds;ra=rb;o+=d*0.5;
  vec3 l=cl_skyDepth(C+D*(tb-(0.35+0.3*jit)*ds),L);if(l.z>0.){vec3 att=exp(-(uSkyR.rgb*(o.x+l.x)+extM*(o.y+l.y)))*l.z;sR+=att*d.x;sM+=att*d.y;}o+=d*0.5;}
 trans=exp(-(uSkyR.rgb*o.x+extM*o.y));
 return uSkyP.z*(sR*uSkyR.rgb*pR+sM*uSkyM.rgb*pM);}
float cl_h21(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}

vec3 cl_sunC(vec3 p){
 if(uOccN<0.5)return vec3(1.);
 float f=1.;vec3 vs=uSunT.xyz-p;float ds=length(vs);vec3 us=vs/ds;float as=asin(clamp(uSunT.w/ds,0.,1.));
 for(int i=0;i<4;i++){if(float(i)>=uOccN)break;
  vec3 vm=uOcc[i].xyz-p;float dm=length(vm);vec3 um=vm/dm;if(dot(um,us)<=0.)continue;
  float am=asin(clamp(uOcc[i].w/dm,0.,1.));float d=atan(length(cross(um,us)),dot(um,us));float cov;
  if(d>=as+am)cov=0.;else if(d<=abs(am-as))cov=am>=as?1.:(am*am)/(as*as);
  else{float a2=as*as,b2=am*am;float x=(d*d+a2-b2)/(2.*d*as),y=(d*d+b2-a2)/(2.*d*am);
   cov=(a2*acos(clamp(x,-1.,1.))+b2*acos(clamp(y,-1.,1.))-0.5*sqrt(max((-d+as+am)*(d+as-am)*(d-as+am)*(d+as+am),0.)))/(3.14159265*a2);}
  f*=1.-clamp(cov,0.,1.);}
 return vec3(f)+uOccTint*(1.-f);}
`+NOISE;

const EQUV=`
// longitude/latitude lookup into a world map; picks whichever longitude wrap is smooth at this pixel so the date line never shows
vec2 eqUV(vec3 p){float a=atan(p.z,-p.x)/6.2831853;float b=fract(a);float u=fwidth(a)<fwidth(b)?a:b;return vec2(u,asin(clamp(p.y,-1.,1.))/3.14159265+0.5);}
`;
const PLANET_FRAG=FRAG_HEAD+EQUV+`
uniform sampler2D uMapA,uMapB,uMapC;uniform float uReal,uElvB;uniform vec3 uTint;uniform vec2 uGap; // real imagery: 1 Earth (day, night, elevation/water/clouds), 2 Moon (colour, elevation), 3 rocky world (colour), 4 cloud tops, 5 cloud tops + radar surface below
// uGap: maps with unimaged regions. x>0: black means no data, y>0: white means no data; the generated surface shows through there
#ifndef PTYPE
#define PTYPE 0
#endif
uniform vec3 uSunObj,uCamObj,uColA,uColB,uColC,uColD,uRim,uStormCol;
uniform vec4 uP1,uStorm,uP2;
float gRay=0.,gYoung=0.;
uniform float uOct,uTime,uSeed,uBump,uAtm,uCC,uCSh;
#define OC(f) (po-log2(f)-0.6)
// real elevation near the camera: uElv holds heights in km for a patch of the globe; uElvRect is its west edge, its top, the angle it
// spans (radians) and whether it is there; uElvK is 1 / the body's radius in km, and the size of one sample in the patch
uniform sampler2D uElv;uniform vec4 uElvRect;uniform vec2 uElvK;
// colour photographs near the camera, the same way (Earth: NASA Blue Marble at 500 m); uColRect as uElvRect
uniform sampler2D uCol;uniform vec4 uColRect;uniform vec2 uTexA;
// a colour tile blended into the globe without a seam: its fine detail is kept, but its overall colour and brightness are taken from
// the globe's own map underneath (the two come from different missions and processing, so a tile laid on as it is shows as a patch).
// tile / (tile blurred over ~1/12 of the patch) is the detail; times the globe's colour there

// how much of a patch to use: full in the middle, fading out over the whole outer ring of tiles, so no edge shows
float patchW(vec2 q){vec2 e=min(q,1.-q);return smoothstep(0.02,0.3,min(e.x,e.y));}
vec4 cl_cub(float v){vec4 n=vec4(1.,2.,3.,4.)-v;vec4 s=n*n*n;float x=s.x,y=s.y-4.*s.x,z=s.z-4.*s.y+6.*s.x;return vec4(x,y,z,6.-x-y-z)/6.;}
float cl_elv(vec2 uv){float ts=uElvK.y;uv=uv/ts-0.5;vec2 f=fract(uv);uv-=f;vec4 xc=cl_cub(f.x),yc=cl_cub(f.y);vec4 c=uv.xxyy+vec2(-0.5,1.5).xyxy;
 vec4 s=vec4(xc.xz+xc.yw,yc.xz+yc.yw);vec4 o=(c+vec4(xc.yw,yc.yw)/s)*ts;float sx=s.x/(s.x+s.y),sy=s.z/(s.z+s.w); // a smooth curve through the samples, from four blended lookups
 return mix(mix(texture2D(uElv,o.yw).r,texture2D(uElv,o.xw).r,sx),mix(texture2D(uElv,o.yz).r,texture2D(uElv,o.xz).r,sx),sy);}
// a photograph seen closer than its own pixels: plain lookups blend linearly between pixels and show them as soft squares. Up close it
// is read through a smooth curve instead (B-spline, four blended lookups), and only there, as it costs four lookups instead of one
vec3 texSm(sampler2D s,vec2 uv,vec2 ts){vec3 lin=texture2D(s,uv).rgb;float tp=max(length(dFdx(uv)/ts),length(dFdy(uv)/ts));float w=smoothstep(1.2,0.6,tp);if(w<0.01)return lin;
 vec2 g=uv/ts-0.5;vec2 f=fract(g);g-=f;vec4 xc=cl_cub(f.x),yc=cl_cub(f.y);vec4 c=g.xxyy+vec2(-0.5,1.5).xyxy;
 vec4 sm=vec4(xc.xz+xc.yw,yc.xz+yc.yw);vec4 o=(c+vec4(xc.yw,yc.yw)/sm)*ts.xxyy;float sx=sm.x/(sm.x+sm.y),sy=sm.z/(sm.z+sm.w);
 vec3 cu=mix(mix(texture2D(s,o.yw,-8.).rgb,texture2D(s,o.xw,-8.).rgb,sx),mix(texture2D(s,o.yz,-8.).rgb,texture2D(s,o.xz,-8.).rgb,sx),sy);return mix(lin,cu,w);}
vec3 colTile(vec2 qc,vec3 base){vec3 t=texSm(uCol,qc,vec2(1./1080.));vec3 b=vec3(0.);
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)b+=texture2D(uCol,clamp(qc+vec2(float(i),float(j))*0.045,0.,1.)).rgb;b/=9.;
 return clamp(t*(base+0.015)/(b+0.015),0.,1.2);}
vec3 perturb(vec3 pos,vec3 n,float h){vec3 sx=dFdx(pos),sy=dFdy(pos);vec3 r1=cross(sy,n),r2=cross(n,sx);float det=dot(sx,r1);vec2 dh=vec2(dFdx(h),dFdy(h));vec3 g=sign(det)*(dh.x*r1+dh.y*r2);return normalize(abs(det)*n-g);}
float craterField(vec3 p,float levels,float start){
 float h=0.;float f=3.0;float amp=1.0;
 for(int k=0;k<7;k++){
  float lw=clamp(levels-float(k),0.,1.);if(lw<=0.)break;
  if(float(k)<start){f*=2.6;amp/=1.95;continue;}
  vec3 q=p*f;vec3 i=floor(q);vec3 fr=fract(q);float best=10.;
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){
   vec3 g=vec3(float(x),float(y),float(z));vec3 cid=i+g;
   if(cl_h(cid+11.7)<0.45)continue;
   vec3 o=cl_h3(cid);float rr=0.16+0.30*cl_h(cid+3.1);
   vec3 dv=g+o-fr;float dd=length(dv)/rr;
   if(dd<best){best=dd;}
   if(k==0&&cl_h(cid+5.3)>0.88&&dd<8.){float ang=cl_n(normalize(dv)*6.+cid*3.)*0.7+cl_n(normalize(dv)*15.+cid)*0.3;float st=smoothstep(0.5,0.8,ang)*(0.6+0.4*cl_n(dv*9.));gRay=max(gRay,st*exp(-max(dd-1.,0.)*0.4)*smoothstep(0.9,1.4,dd)*0.7);if(dd<1.2)gYoung=max(gYoung,1.-dd/1.2);}
  }
  float bowl=best<1.?(best*best-1.):0.;
  float peak=k<2?exp(-best*best*40.)*0.55:0.;
  float rim=exp(-pow((best-1.0)*3.5,2.0))*0.45;
  float ej=exp(-max(best-1.,0.)*2.5)*0.06;
  h+=(bowl*0.7+rim+ej+peak)*amp*lw;
  f*=2.6;amp/=1.95; // small craters are proportionally deeper than big basins
 }
 return h;
}
void main(){
 #include <logdepthbuf_fragment>
 vec3 p=normalize(vObj);
 float po=min(uOct,log2(1./(max(length(dFdx(p)),length(dFdy(p)))*2.5+1e-9)));
 vec3 V=normalize(uCamObj-vObj);
 vec3 L=normalize(uSunObj);
 vec3 col=vec3(0.);float hb=0.;float spec=0.;vec3 emit=vec3(0.);float cshadow=0.;
 #if PTYPE==3
 {
  float t=uTime*0.03;
  float g1=cl_fbm(p*5.+vec3(t,0.,-t),6.);
  float gran=cl_fbm(p*70.+g1*4.+vec3(0.,t*4.,0.),clamp(OC(70.),0.,8.));
  float fil=cl_fbm(p*400.+gran*3.,clamp(OC(400.),0.,5.));
  float sv=cl_fbm(p*3.+vec3(0.,t*.2,0.)+9.,5.);float sband=smoothstep(0.55,0.12,abs(p.y));
  float pen=smoothstep(0.70,0.722,sv)*sband;float umb=smoothstep(0.742,0.765,sv)*sband;
  float fac=smoothstep(0.58,0.69,sv)*sband*(1.-pen);
  float net=pow(1.-abs(cl_fbm(p*22.+vec3(t*.5,0.,0.),5.)*2.-1.),8.);
  float mu=max(dot(p,V),0.);
  float limb=0.46+0.54*pow(mu,0.55);
  // a star is white-hot: bright granules, slightly dimmer and warmer lanes between them (its real colour comes from the temperature tint)
  vec3 c=mix(vec3(0.80,0.70,0.56),vec3(1.0,0.975,0.93),gran*0.85+fil*0.15);
  c=mix(c,vec3(1.0,0.995,0.97),smoothstep(0.6,0.85,g1)*0.45);
  float pfil=cl_fbm(p*160.+vec3(sv*40.),clamp(OC(160.),0.,3.));
  c*=1.0-pen*(0.38+0.25*pfil);c*=1.0-umb*0.82;
  c+=vec3(1.0,0.97,0.9)*(fac*0.4+net*0.12)*(1.-mu*0.8);
  float flare=pow(cl_n(p*9.+vec3(0.,uTime*0.5,uTime*0.2)),9.)*fac*(0.5+0.5*sin(uTime*1.3+sv*40.));
  c+=vec3(1.0,0.95,0.85)*flare*6.;
  c*=uColA;c*=mix(vec3(1.0,0.90,0.76),vec3(1.0),pow(mu,0.45)); // the limb is dimmer and a little redder, as on the real Sun
  gl_FragColor=vec4(c*limb*1.16,1.0);
 }
 #else
 #if PTYPE==0
 {
  float hiE=smoothstep(7.,11.,po),hiE2=smoothstep(10.,14.,po);
  if(uReal>0.5){
   vec2 uv=eqUV(p);vec3 day=texSm(uMapA,uv,uTexA);vec3 aux=texture2D(uMapC,uv).rgb;
   // close up: NASA's Blue Marble at 500 m and NOAA's relief (ETOPO 2022), in tiles around the camera (14b-terrain.js)
   float eW=0.,eh=0.;
   if(uColRect.w>0.5){vec2 qc=vec2(mod(atan(-p.z,p.x)-uColRect.x,6.2831853),uColRect.y-asin(clamp(p.y,-1.,1.)))/uColRect.z;
    if(qc.x>0.&&qc.x<1.&&qc.y>0.&&qc.y<1.){day=mix(day,colTile(qc,day),patchW(qc));}}
   if(uElvRect.w>0.5){vec2 q=vec2(mod(atan(-p.z,p.x)-uElvRect.x,6.2831853),uElvRect.y-asin(clamp(p.y,-1.,1.)))/uElvRect.z;
    if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){eW=patchW(q);eh=cl_elv(q);}}
   float lat=abs(p.y);
   // coastline: the real water mask, sharpened with fine detail once the map itself runs out of resolution
   float cn=(cl_fbm(p*90.+uSeed,clamp(OC(90.),0.,7.))-0.5)+(cl_fbm(p*800.+uSeed*3.,clamp(OC(800.),0.,6.))-0.5)*0.5;
   float wat=aux.g+cn*0.35*smoothstep(8.,10.5,po);float ew=mix(0.3,0.03,smoothstep(7.5,10.5,po));
   float land=1.-smoothstep(0.5-ew,0.5+ew,wat);
   // the measured coastline where the relief tiles are: above sea level is land, unless the map says open water or a lake
   if(eW>0.)land=mix(land,smoothstep(-0.003,0.003,eh)*(1.-smoothstep(0.7,0.95,aux.g)),eW);
   float el=aux.r;
   float rg=1.0-abs(cl_fbm(p*40.0+uSeed*2.3,clamp(OC(40.),0.,9.))*2.0-1.0);
   float mtn=pow(rg,3.)*smoothstep(0.05,0.3,el);
   float tex=cl_fbm(p*160.+3.,clamp(OC(160.),0.,7.));
   float bright=dot(day,vec3(.3,.5,.2));float ice=smoothstep(0.62,0.85,bright)*smoothstep(0.55,0.75,lat);
   vec3 lc=day*1.06;lc*=mix(1.,0.80+0.4*tex,hiE);lc=mix(lc,lc*vec3(0.72,0.70,0.68),mtn*0.5*hiE);
   vec3 oc=mix(day,vec3(0.012,0.06,0.16),0.35);
   float beach=land*smoothstep(0.5-ew*3.,0.5-ew,wat)*hiE*(1.-ice);lc=mix(lc,vec3(0.78,0.72,0.56),beach*0.6);
   col=mix(oc,lc,land);
   float surf=(1.-land)*smoothstep(0.5+ew*2.5,0.5+ew,wat)*(0.55+0.45*sin(dot(p,vec3(4000.,900.,3000.))-uTime*2.))*hiE2;col=mix(col,vec3(0.9,0.95,0.97),surf*0.5*(1.-ice));
   float elW=1.-smoothstep(8.8,10.3,po);float hills=cl_fbm(p*300.+uSeed*2.,clamp(OC(300.),0.,7.))-0.5;
   hb=land*(el*0.45*elW+(mtn*0.12+hills*0.03)*(0.35+el*1.6)*hiE+(tex-0.5)*0.012*hiE)+ice*0.004;
   if(eW>0.)hb=mix(hb,land*(max(eh,0.)/6371./uBump+(mtn*0.12+hills*0.03)*0.2*hiE+(tex-0.5)*0.012*hiE)+ice*0.004,eW); // measured heights, true scale
   spec=(1.-land)*(1.-ice);
   hb+=spec*(cl_fbm(p*4000.+vec3(uTime*0.02,0.,0.),clamp(OC(4000.),0.,3.))-0.5)*0.0012;
   hb+=spec*(sin(dot(p,vec3(1800.,300.,900.))+uTime*0.6+cl_fbm(p*300.,3.)*6.)*0.0004+sin(dot(p,vec3(-700.,1500.,2600.))+uTime*0.9)*0.00025)*smoothstep(9.5,12.5,po);
   if(uCSh>0.){vec3 ps=normalize(p+L*0.012);cshadow=smoothstep(0.25,0.8,texture2D(uMapC,eqUV(ps)).b)*0.55*(1.-smoothstep(9.5,11.,po));}
   vec3 nt=texture2D(uMapB,uv).rgb;float lights=smoothstep(0.10,0.42,nt.r)*(0.75+0.5*cl_fbm(p*900.+uSeed,clamp(OC(900.),0.,4.)));
   float nightMask=smoothstep(0.08,-0.12,dot(p,L));
   emit=vec3(1.0,0.74,0.42)*lights*nightMask*1.5*land;
  } else {
  float c=cl_fbm(p*1.25+uSeed,7.);
  float d=cl_fbm(p*6.0+uSeed*1.7,clamp(OC(6.),2.,12.));
  float rg=1.0-abs(cl_fbm(p*10.0+uSeed*2.3,clamp(OC(10.),2.,11.))*2.0-1.0);
  float h=c+(d-0.5)*0.22;
  float sea=0.515;
  float nearC=smoothstep(0.06,0.0,abs(h-sea));
  h+=((cl_fbm(p*70.+d*5.+uSeed,clamp(OC(70.),0.,8.))-0.5)*0.03*hiE+(cl_fbm(p*700.+uSeed*3.,clamp(OC(700.),0.,6.))-0.5)*0.008*hiE2)*nearC;
  float land=smoothstep(sea-0.0012,sea+0.0012,h);
  float elev=max(h-sea,0.);
  float mtn=pow(rg,3.)*smoothstep(0.01,0.09,elev);
  float gul=pow(1.-abs(cl_fbm(p*90.+rg*2.5+uSeed,clamp(OC(90.),0.,7.))*2.-1.),6.);mtn+=gul*0.35*smoothstep(0.02,0.1,elev)*hiE;
  float lat=abs(p.y);
  float moist=cl_fbm(p*2.5+vec3(5.2,1.3,7.7),6.);
  vec3 forest=vec3(0.06,0.18,0.06),grass=vec3(0.28,0.38,0.15),desert=vec3(0.74,0.60,0.40),tundra=vec3(0.40,0.38,0.32),rock=vec3(0.34,0.31,0.28);
  float desertBand=smoothstep(0.12,0.28,lat)*smoothstep(0.55,0.38,lat)*smoothstep(0.56,0.42,moist);
  vec3 lc=mix(grass,forest,smoothstep(0.42,0.62,moist));
  lc=mix(lc,desert,desertBand);
  lc=mix(lc,tundra,smoothstep(0.6,0.75,lat));
  lc=mix(lc,rock,smoothstep(0.2,0.6,mtn));
  lc*=0.82+0.36*cl_fbm(p*40.+3.,clamp(OC(40.),0.,8.));
  float snow=smoothstep(0.72,0.92,mtn*0.7+lat*0.62);
  lc=mix(lc,vec3(0.92,0.94,0.97),snow);
  float beach=land*smoothstep(0.014,0.002,elev)*(1.-smoothstep(0.55,0.75,lat));lc=mix(lc,vec3(0.76,0.70,0.52),beach*0.85);
  lc*=0.9+0.2*cl_fbm(p*12.+7.,clamp(OC(12.),0.,5.));
  float depth=smoothstep(sea,sea-0.08,h);
  vec3 oc=mix(vec3(0.04,0.25,0.36),vec3(0.006,0.03,0.11),depth);
  float shelf=(1.-land)*smoothstep(sea-0.02,sea,h)*smoothstep(0.75,0.45,lat);oc=mix(oc,vec3(0.06,0.42,0.47),shelf*0.55);
  float rv=abs(cl_fbm(p*16.+uSeed*4.,clamp(OC(16.),1.,9.))*2.-1.);
  float river=land*smoothstep(0.010,0.0,rv)*smoothstep(0.09,0.004,elev)*(1.-desertBand*0.8)*(1.-smoothstep(0.7,0.8,lat))*hiE;
  lc=mix(lc,vec3(0.03,0.12,0.18),river*0.9);
  float surf=(1.-land)*smoothstep(0.003,0.0,sea-h)*(0.55+0.45*sin(dot(p,vec3(4000.,900.,3000.))-uTime*2.))*hiE2;
  col=mix(oc,lc,land);
  float ice=smoothstep(0.88,0.91,lat+(d-0.5)*0.25);
  col=mix(col,vec3(0.93,0.96,1.0),ice);
  hb=land*(elev*1.2+mtn*0.35)+ice*0.004;
  spec=(1.-land)*(1.-ice);spec=max(spec,river*0.7);col=mix(col,vec3(0.9,0.95,0.97),surf*0.6*(1.-ice));
  hb+=spec*(cl_fbm(p*4000.+vec3(uTime*0.02,0.,0.),clamp(OC(4000.),0.,3.))-0.5)*0.0012;
  hb+=spec*(sin(dot(p,vec3(1800.,300.,900.))+uTime*0.6+cl_fbm(p*300.,3.)*6.)*0.0004+sin(dot(p,vec3(-700.,1500.,2600.))+uTime*0.9)*0.00025)*smoothstep(9.5,12.5,po);
  if(uCSh>0.){vec3 qq=normalize(p+L*0.012)+vec3(uTime*0.004,0.,uTime*0.002);float w2=cl_fbm(qq*2.0+uSeed,5.);float n2=cl_fbm(qq*4.0+w2*1.6+uSeed,clamp(OC(4.),3.,7.));float cv=uCC+0.07*sin(lat*9.0);cshadow=smoothstep(cv,cv+0.12,n2)*0.6;}
  float city=cl_fbm(p*55.+uSeed,clamp(OC(55.),0.,9.));
  float clus=cl_fbm(p*9.+uSeed*.7,4.);
  float lights=land*(1.-ice)*smoothstep(0.5,0.8,city)*smoothstep(0.48,0.62,clus)*smoothstep(0.62,0.3,lat)*(1.-desertBand*0.7)*(1.-mtn);
  float nightMask=smoothstep(0.08,-0.12,dot(p,L));
  emit=vec3(1.0,0.70,0.38)*lights*nightMask*1.4*(1.-uP1.x);
  }
 }
 #elif PTYPE==1
 {
  float levels=clamp((po-3.6)/1.38,1.,7.);
  float base=cl_fbm(p*2.5+uSeed,clamp(OC(2.5),2.,12.));
  float maria=smoothstep(0.47,0.56,cl_fbm(p*1.3+uSeed*3.1,5.))*uP1.y;
  float cr=0.;
  if(uP1.x>0.){cr=craterField(p+uSeed,levels,uReal>2.5?2.:uReal>1.5?3.:0.);}
  float hiR=smoothstep(8.,12.,po),hiR2=smoothstep(11.5,13.5,po);
  float rm=1.-abs(cl_fbm(p*6.+uSeed*1.9,clamp(OC(6.),2.,10.))*2.-1.);rm=pow(rm,4.)*uP2.z*smoothstep(0.45,0.65,cl_fbm(p*1.7+uSeed*0.4,4.));
  if(uReal>1.5&&uReal<2.5)rm=0.;
  float micro=(cl_fbm(p*700.+uSeed,clamp(OC(700.),0.,5.))-0.5)+(cl_fbm(p*6000.+uSeed*2.,clamp(OC(6000.),0.,4.))-0.5)*0.5;
  float dun=0.;
  if(uP2.x>0.){float field=smoothstep(0.5,0.62,cl_fbm(p*3.5+uSeed+5.,4.))*(1.-smoothstep(0.75,0.9,abs(p.y)));
    float dw=cl_fbm(p*25.+uSeed,4.);float d1=pow(sin(dot(p,vec3(230.,40.,170.))+dw*12.)*0.5+0.5,3.);
    float d2=pow(sin(dot(p,vec3(1900.,500.,1300.))+dw*30.)*0.5+0.5,3.)*hiR2;
    dun=(d1*hiR+d2)*field;}
  float lin=0.;
  if(uP1.z>0.){float r1=abs(cl_fbm(p*5.+uSeed,clamp(OC(5.),2.,10.))*2.-1.);lin=smoothstep(0.035,0.0,r1);float r2=abs(cl_fbm(p*13.+uSeed*2.,clamp(OC(13.),1.,9.))*2.-1.);lin=max(lin,smoothstep(0.02,0.0,r2)*0.6);}
  float elv=0.;
  float valid=0.;
  col=mix(uColA,uColC,smoothstep(0.35,0.7,base));
  col=mix(col,uColB,maria);
  if(uReal>1.5){vec2 uv=eqUV(p);vec3 alb=texSm(uMapA,uv,uTexA);
    // close up: a sharper photograph in tiles around the camera (Mars: Viking colour mosaic, 232 m; 14b-terrain.js)
    if(uColRect.w>0.5){vec2 qc=vec2(mod(atan(-p.z,p.x)-uColRect.x,6.2831853),uColRect.y-asin(clamp(p.y,-1.,1.)))/uColRect.z;
     if(qc.x>0.&&qc.x<1.&&qc.y>0.&&qc.y<1.){alb=mix(alb,colTile(qc,alb),patchW(qc));}}
    float lum=dot(alb,vec3(.3,.5,.2));
    valid=1.;if(uGap.x>0.)valid*=smoothstep(uGap.x,uGap.x*3.,lum);if(uGap.y>0.)valid*=1.-smoothstep(uGap.y,min(uGap.y+0.06,1.),lum);
    if(uReal<2.5){elv=texture2D(uMapB,uv).r*(1.-smoothstep(7.5,9.,po));
      // the mosaics are flat and greyish (averaged over many orbits): a little more contrast and colour brings back how the ground looks to the eye
      {float l=dot(alb,vec3(.3,.5,.2));alb=mix(vec3(l),alb,1.22);alb=pow(max(alb,0.),vec3(1.12))*1.2;}col=alb*1.12;}else{col=mix(col,alb*uTint,valid);if(uElvB>0.)elv=texture2D(uMapB,uv).r*uElvB*(1.-smoothstep(7.5,9.,po));}
    maria*=1.-valid;
  }
  col=mix(col,uColD,lin*uP1.z*(1.-valid));
  col*=0.88+0.24*cl_fbm(p*30.,clamp(OC(30.),0.,8.));
  col*=1.+micro*0.3;
  if(valid<0.5){col=mix(col,uColC*1.12,gRay*uP2.y*0.55*(1.-maria*0.3));
  col=mix(col,uColC*1.2,gYoung*uP2.y*0.35);}
  col=mix(col,uColB*0.85,dun*0.35);
  col=mix(col,uColC*0.92,rm*0.3);
  if(uP1.z>0.){float frost=smoothstep(0.55,0.7,cl_fbm(p*40.+uSeed*5.,clamp(OC(40.),0.,7.)));col=mix(col,vec3(0.93,0.95,0.98),frost*0.25*(1.-valid));}
  float cap=smoothstep(0.95,0.975,abs(p.y)+(base-0.5)*0.06)*uP1.w*(uReal>1.5?0.:1.);
  col=mix(col,vec3(0.95,0.95,0.97),cap);
  float hreal=elv*0.75+(base-0.5)*0.04,ew=0.;
  if(uElvRect.w>0.5&&uReal>1.5&&(uReal<2.5||uElvB>0.)){vec2 q=vec2(mod(atan(-p.z,p.x)-uElvRect.x,6.2831853),uElvRect.y-asin(clamp(p.y,-1.,1.)))/uElvRect.z;
   if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){ew=patchW(q);
    ew*=smoothstep(2.6,1.3,max(length(dFdx(q)),length(dFdy(q)))/uElvK.y); // where a pixel covers several samples (toward the horizon) the coarse map takes over
    if(ew>0.){float h0=cl_elv(q)*uElvK.x;hreal=mix(hreal,h0/uBump,ew);
     // shadows the real ground casts: walk toward the Sun across the height map; if the ground ahead rises above the sunbeam, this spot is in shade
     float sl=dot(p,L);vec3 td=L-p*sl;float tl=length(td);
     if(sl>0.&&sl<0.6&&tl>1e-4){td/=tl;float tanE=sl/tl,smp=uElvRect.z*uElvK.y,s=smp*1.5,occ=0.;
      for(int i=0;i<10;i++){vec3 pk=normalize(p+td*s);vec2 qk=vec2(mod(atan(-pk.z,pk.x)-uElvRect.x,6.2831853),uElvRect.y-asin(clamp(pk.y,-1.,1.)))/uElvRect.z;
       if(qk.x<=0.||qk.x>=1.||qk.y<=0.||qk.y>=1.)break;
       occ=max(occ,(texture2D(uElv,qk).r*uElvK.x-(h0+s*tanE+0.5*s*s))/(s*0.02+smp*0.05));s*=1.6;}
      cshadow=max(cshadow,clamp(occ,0.,1.)*ew);}}}}
  // the invented craters would sit on top of the real ones: they return only for detail finer than the measurements (474 m)
  cr*=1.-ew*(1.-smoothstep(10.5,12.5,po));
  hb=((uReal>1.5&&uReal<2.5)||uElvB>0.?hreal:(base-0.5)*0.25)+cr*uP1.x*0.16*(1.-maria*0.6)+rm*0.08+micro*0.0028*smoothstep(0.,2.5,OC(700.))+dun*0.003;
  col*=(1.0+clamp(cr,0.,0.4)*0.4*uP1.x)*(1.0-clamp(-cr,0.,0.6)*0.3*uP1.x);
 }
 #else
 {
  float lat=p.y;
  float ang=uTime*uP1.z*(0.6+0.4*sin(lat*17.));
  float ca=cos(ang),sa=sin(ang);
  vec3 q=vec3(ca*p.x-sa*p.z,p.y,sa*p.x+ca*p.z);
  float warp=cl_fbm(vec3(q.x*2.0,q.y*11.0,q.z*2.0)+uSeed,6.);
  float fine=cl_fbm(q*vec3(7.,38.,7.)+warp*3.0,clamp(OC(38.),2.,10.));
  float swirl=cl_fbm(q*24.+fine*2.,clamp(OC(24.),1.,8.));
  float b=sin(lat*uP1.x+(warp-0.5)*uP1.y*7.0+(fine-0.5)*2.2*uP1.w);
  float t=b*0.5+0.5;
  col=mix(uColA,uColB,smoothstep(0.15,0.85,t));
  col=mix(col,uColC,smoothstep(0.55,0.9,fine)*0.45);
  col=mix(col,uColD,smoothstep(0.62,0.8,swirl)*0.3*uP1.w);
  if(uStorm.z>0.&&uReal<3.5){
   float lon=atan(q.z,q.x);
   vec2 dd=vec2((lon-uStorm.x)/uStorm.z,(lat-uStorm.y)/uStorm.w);
   float dl=length(dd);
   float sw=sin(atan(dd.y,dd.x)*2.+dl*12.-fine*6.)*0.5+0.5;
   col=mix(col,uStormCol*(0.8+0.3*sw),smoothstep(1.0,0.55,dl));
  }
  float ov=smoothstep(0.78,0.93,cl_fbm(q*vec3(14.,52.,14.)+11.,4.));col=mix(col,uColC*1.05,ov*0.45);
  if(uReal>3.5){vec2 uv=eqUV(p);float phj=asin(clamp(p.y,-1.,1.));
    float jet=uReal>4.5?-1.:(sin(phj*uP1.x*0.55)*0.65+0.35*sin(phj*9.+1.3)); // Venus: one fast retrograde flow; giants: alternating belts and zones
    vec2 flw=vec2(jet*0.022,(cl_fbm(p*5.+3.,3.)-0.5)*0.004);float Tg=uTime*0.04,g0=fract(Tg),g1=fract(Tg+0.5);
    vec3 tx=mix(texture2D(uMapA,uv-flw*(g0-0.5)).rgb,texture2D(uMapA,uv-flw*(g1-0.5)).rgb,abs(2.*g0-1.))*uTint;
    float eddy=cl_fbm(q*vec3(9.,34.,9.)+vec3(uTime*0.03,0.,uTime*0.011),4.)-0.5; // turbulence that keeps evolving between the bands
    col=tx*(0.90+0.10*eddy+0.22*(fine-0.5)*smoothstep(6.,9.,po)+0.10*(swirl-0.5)*smoothstep(8.,11.,po));
    if(uReal>4.5){float low=smoothstep(0.07,0.015,length(uCamObj)-1.);col=mix(col,texture2D(uMapB,uv).rgb*vec3(0.95,0.8,0.62),low);}}
  float mu=max(dot(p,V),0.);
  col*=0.6+0.4*pow(mu,0.35);
 }
 #endif
 vec3 N=p;
 #if PTYPE!=2
 N=perturb(vObj,p,hb*uBump);
 #endif
 float slope=1.-dot(N,p);
 #if PTYPE==0
 col=mix(col,vec3(0.33,0.30,0.27),smoothstep(0.04,0.16,slope)*(1.-spec)*0.8);
 #elif PTYPE==1
 col*=1.-smoothstep(0.05,0.2,slope)*0.25;
 #endif
 float gL=dot(p,L);
 float geo=smoothstep(-0.06,0.12,gL);
 float diff=max(dot(N,L),0.)*geo*(1.-cshadow);
 vec3 Hh=normalize(L+V);
 float fr=0.02+0.98*pow(1.-max(dot(N,V),0.),5.);
 float sp=(pow(max(dot(N,Hh),0.),260.)*1.15+pow(max(dot(N,Hh),0.),28.)*0.10)*spec*geo*(1.-cshadow);
 vec3 ec=cl_sunC(p);float ecl=(ec.r+ec.g+ec.b)/3.;
 vec3 sunG=uSkyP.w>0.5?cl_sunAtGround(p,L)*1.12:vec3(1.);
 vec3 lit=col*(diff*1.05*ec*sunG+0.012)+vec3(1.0,0.95,0.85)*sp*ecl*sunG+uRim*fr*spec*0.35*smoothstep(-0.2,0.4,gL)*ecl+emit;
 if(uSkyP.w>0.5){vec3 Dv=normalize(vObj-uCamObj);float bb=dot(uCamObj,Dv),cc=dot(uCamObj,uCamObj)-uSkyP.x*uSkyP.x;float t0=max(-bb-sqrt(max(bb*bb-cc,0.)),0.),t1=length(vObj-uCamObj);
  vec3 tr;vec3 ins=cl_sky(uCamObj,Dv,t0,max(t1,t0),L,cl_h21(gl_FragCoord.xy),tr)*ecl;lit=pow(pow(max(lit,0.),vec3(2.2))*tr+ins,vec3(0.4545));}
 else if(uAtm>0.){float mu2=max(dot(p,V),0.02);float tau=uAtm*min(length(uCamObj-vObj)/0.06,1./(mu2+0.1));vec3 ext=exp(-tau*vec3(0.5,0.75,1.1));lit=lit*ext+uRim*(1.-ext)*1.1*smoothstep(-0.25,0.35,gL)*ecl;}
 float fres=pow(1.0-max(dot(p,V),0.),4.);
 if(uSkyP.w<0.5)lit+=uRim*fres*smoothstep(-0.25,0.5,gL)*0.8*ecl;
 if(uSkyP.w<0.5)lit=mix(lit,lit*vec3(1.1,0.72,0.5),smoothstep(0.25,0.0,gL)*geo*step(0.01,length(uRim))*0.5);
 gl_FragColor=vec4(lit,1.0);
 #endif
}`;

const FLARE_FRAG=FRAG_HEAD+`
uniform vec3 uCamObj,uTint;uniform float uTime;
void main(){
 #include <logdepthbuf_fragment>
 vec3 p=normalize(vObj);vec3 V=normalize(uCamObj-vObj);
 float rim=pow(1.0-abs(dot(p,V)),2.2);
 float t=uTime*0.05;
 float n=cl_fbm(p*4.0+vec3(t,-t*0.6,t*0.3),5.);
 float fil=cl_fbm(p*18.0+n*3.0+vec3(0.,t*2.,0.),4.);
 float flame=smoothstep(0.5,0.78,n*0.7+fil*0.45)*rim;
 float prom=smoothstep(0.74,0.86,cl_fbm(p*2.2+vec3(9.1,t*0.4,3.3),4.))*rim*1.6;
 float loops=pow(1.-abs(cl_fbm(p*6.+vec3(t*.3,0.,0.),4.)*2.-1.),14.)*rim*smoothstep(0.55,0.72,cl_fbm(p*2.+3.,3.))*1.6;
 float erupt=smoothstep(0.8,0.9,cl_fbm(p*1.5+vec3(0.,uTime*0.02,0.),3.))*(0.5+0.5*sin(uTime*0.7))*rim*1.6;
 vec3 c=uTint*vec3(1.0,0.45,0.12)*flame*1.6+vec3(1.0,0.32,0.18)*prom*uTint+vec3(1.0,0.55,0.3)*loops*uTint+vec3(1.0,0.75,0.5)*erupt*uTint;
 gl_FragColor=vec4(c,1.0);
}`;
const AURORA_FRAG=FRAG_HEAD+`
uniform vec3 uSunObj,uCamObj;uniform float uTime,uOvOn,uSpin;uniform sampler2D uOv;
void main(){
 #include <logdepthbuf_fragment>
 vec3 p=normalize(vObj);vec3 L=normalize(uSunObj);vec3 V=normalize(uCamObj-vObj);
 float lat=abs(p.y);float lon=atan(p.z,p.x);
 float wav=cl_fbm(vec3(lon*3.0,uTime*0.08,p.y*4.0),4.)*0.05;
 float band=exp(-pow((lat-0.915-wav)/0.022,2.0));
 // live: NOAA's OVATION forecast, on the ground (east longitude = angle in this frame minus Earth's spin)
 if(uOvOn>0.5){float lonE=atan(-p.z,p.x)-uSpin;vec2 ov=vec2(fract(lonE/6.2831853+wav*0.15),asin(clamp(p.y,-1.,1.))/3.14159265+0.5);float pr=texture2D(uOv,ov).r;band=smoothstep(0.03,0.45,pr)*(0.55+0.9*pr);}
 float curtain=0.45+0.55*cl_fbm(vec3(lon*26.0,uTime*0.35,lat*9.0),4.);
 float night=smoothstep(0.15,-0.25,dot(p,L));
 float edge=0.35+0.65*pow(1.0-abs(dot(p,V)),1.5);
 vec3 c=mix(vec3(0.15,1.0,0.45),vec3(0.95,0.3,0.7),smoothstep(0.0,0.03,wav+0.02))*band*curtain*night*edge*1.4;
 gl_FragColor=vec4(c,1.0);
}`;
const CLOUD_FRAG=FRAG_HEAD+EQUV+`
uniform sampler2D uMapC;uniform float uReal;
// tropical cyclones blowing now (12-solar-system.js, from GDACS): latitude, longitude (radians), radius of the storm (radians of arc),
// strength 0..1. uStormN < 0: none listed, a few made-up storms wander instead (other worlds, or when the list cannot be had)
uniform vec4 uStorm[6];uniform float uStormN;
float nsqr(float x){return x*x;}
uniform vec3 uSunObj,uCamObj;uniform float uOct,uTime,uSeed,uCover,uOpacity;
#define OC(f) (po-log2(f)-0.6)
void main(){
 #include <logdepthbuf_fragment>
 vec3 p=normalize(vObj);vec3 L=normalize(uSunObj);
 float po=min(uOct,log2(1./(max(length(dFdx(p)),length(dFdy(p)))*2.5+1e-9)));
 float t=uTime*0.004;
 vec3 q=p+vec3(t,0.,t*0.5);
 float w=cl_fbm(q*2.0+uSeed,5.);
 float n=cl_fbm(q*4.0+w*1.6+uSeed,clamp(OC(4.),3.,11.));
 n-=(cl_fbm(q*38.+w*3.,clamp(OC(38.),0.,7.))-0.5)*0.18;
 float lat=abs(p.y);
 float cover=uCover+0.07*sin(lat*9.0);
 float a=smoothstep(cover,cover+0.12,n)*uOpacity;
 if(uReal>0.5){
   // winds: easterly trades near the equator, westerlies at mid-latitudes, plus slow eddies. Two offset copies are cross-faded so the
   // real cloud map keeps flowing forever without ever drifting away from the measured pattern
   vec2 uv0=eqUV(p);float phi=asin(clamp(p.y,-1.,1.));
   vec2 wind=vec2(-cos(3.*phi)*0.05+0.012,0.)+(vec2(cl_fbm(p*3.+7.,3.),cl_fbm(p*3.+19.,3.))-0.5)*vec2(0.035,0.022);
   float Tw=uTime*0.05,f0=fract(Tw),f1=fract(Tw+0.5);
   float cm=mix(texture2D(uMapC,uv0-wind*(f0-0.5)).b,texture2D(uMapC,uv0-wind*(f1-0.5)).b,abs(2.*f0-1.));
   // closer than the cloud map can resolve: smooth away its pixel blocks and rebuild the structure with generated cloud detail
   // today's satellite clouds come in at about 2,000 pixels round the world, coarser than the map, so the smoothing starts from a
   // few thousand km up (it began much closer, and the clouds showed as blocks)
   float magc=smoothstep(5.0,7.0,po);
   if(magc>0.001){vec2 tx=vec2(1./2048.,1./1024.);float sb=cm*2.;
     for(int k=0;k<8;k++){float an=float(k)*0.7854+0.39;vec2 dv=vec2(cos(an),sin(an));sb+=texture2D(uMapC,uv0+dv*tx*0.9).b*1.5+texture2D(uMapC,uv0+dv*tx*2.).b;}
     cm=mix(cm,sb/22.,magc);}
   float det=cl_fbm(q*60.+w*3.,clamp(OC(60.),0.,7.))-0.5;float det2=cl_fbm(q*16.+w*2.+3.,clamp(OC(16.),0.,6.))-0.5;
   float cr2=cm+(det*0.3*smoothstep(7.5,10.,po)+det2*0.34*magc)*smoothstep(0.03,0.4,cm);
   a=smoothstep(0.10,0.72,cr2)*min(uOpacity*1.25,1.);}
 // tropical cyclones: a handful of spiral storms that form, drift west, turn and fade; they spin the right way in each hemisphere
 float storm=0.;
 if(uOpacity>0.6&&uStormN<0.){for(int i=0;i<6;i++){float fi=float(i);
   float h1=fract(sin(fi*12.9898+uSeed*3.1)*43758.5453),h2=fract(sin(fi*78.233+uSeed*1.7)*24634.6345);
   float hem=h2<0.5?1.:-1.;float life=0.5+0.5*sin(uTime*0.011+fi*2.4+h1*6.);float pw=smoothstep(0.35,0.8,life);if(pw<0.01)continue;
   float la=hem*(0.20+0.26*h1+0.10*life)+0.03*sin(uTime*0.03+fi*2.);float lo=fi*1.047+h2*3.-uTime*0.007;
   vec3 sc=vec3(cos(la)*cos(lo),sin(la),cos(la)*sin(lo));float d=acos(clamp(dot(p,sc),-1.,1.));float sz=0.055+0.05*h1;float r=d/sz;
   if(r<1.7){vec3 e1=normalize(cross(vec3(0.,1.,0.),sc)),e2=cross(sc,e1);float th=atan(dot(p,e2),dot(p,e1));
     float arm=0.5+0.5*sin(th*2.+hem*(log(r+0.06)*6.0+uTime*0.5));
     float fr=cl_fbm(p*90.+fi,clamp(OC(90.),0.,5.));
     float dens=smoothstep(1.6,0.35,r)*(0.25+0.75*arm)*(0.75+0.5*fr)+smoothstep(0.55,0.16,r)*0.75;
     dens*=smoothstep(0.055,0.13,r); // the clear eye
     storm=max(storm,dens*pw);}}
   if(uStormN<0.)a=max(a,clamp(storm,0.,1.)*min(uOpacity*1.2,1.));}
 // real cyclones: drawn from what they look like from orbit. A ragged eye, a bright eyewall, the dense overcast round it with
 // overshooting tops, three to five spiral rain bands winding in (anticlockwise in the north, clockwise in the south) and a thin veil of
 // cirrus spreading out the other way at the top. Inside the storm this replaces the day-old satellite map, so it never shows twice.
 float stB=0.;
 for(int i=0;i<6;i++){if(float(i)>=uStormN)break;vec4 S=uStorm[i];
   vec3 sc=vec3(cos(S.x)*cos(S.y),sin(S.x),-cos(S.x)*sin(S.y));float d=acos(clamp(dot(p,sc),-1.,1.));float r=d/S.z;if(r>1.7)continue;
   float I=S.w,hem=S.x>0.?1.:-1.;vec3 e1=normalize(cross(vec3(0.,1.,0.),sc)),e2=cross(sc,e1);
   float th=atan(dot(p,e2),dot(p,e1))*hem+uTime*0.015;
   float n1=cl_fbm(p*220.+float(i)*7.,clamp(OC(220.),0.,6.)),n2=cl_fbm(p*60.+float(i)*3.,clamp(OC(60.),0.,5.));
   float re=mix(0.09,0.05,I)*(1.+0.3*(n1-0.5)),rc=mix(0.3,0.42,I);
   float eye=smoothstep(re*0.7,re*1.3,r);
   float wall=exp(-nsqr((r-re*1.5)/(re*0.6)));
   float cdo=smoothstep(rc*1.3,rc*0.5,r+0.18*(n2-0.5));
   float sp=th-log(max(r,0.02))*2.+(n2-0.5)*1.4;float bands=0.5+0.5*sin(sp*3.+(n1-0.5)*2.5);
   bands=smoothstep(0.38,0.8,bands*(0.75+0.5*smoothstep(rc*1.6,rc*0.8,r))+0.3*(n1-0.5))*smoothstep(1.5,0.5,r)*(0.6+0.4*I);
   float th2=atan(dot(p,e2),dot(p,e1))*hem;float ci=0.5+0.5*sin((-th2-log(max(r,0.05))*1.2)*11.+n2*4.);
   float cirrus=smoothstep(0.55,1.,ci)*smoothstep(1.7,1.0,r)*smoothstep(0.5,1.0,r)*0.3;
   float dens=max(max(cdo*(0.85+0.3*(n1-0.5)),bands),cirrus);dens=max(dens*eye,wall*eye);
   float wgt=smoothstep(1.6,1.05,r);a=mix(a,clamp(dens,0.,1.)*min(uOpacity*1.2,1.),wgt);
   stB=max(stB,(cdo*eye*(n1-0.5)*0.5+wall*eye*0.12-(1.-eye)*0.25)*wgt);}
 float ndl=dot(p,L);
 float lit=smoothstep(-0.15,0.35,ndl);
 vec3 c=vec3(0.9,0.91,0.93)*(0.05+0.95*lit);
 // lightning: brief flashes inside the thickest cloud, seen on the night side
 float bolt=0.;{float fz=floor(uTime*7.);vec3 cell=floor(p*110.);float hh=fract(sin(dot(cell,vec3(12.9898,78.233,37.719))+fz*1.618)*43758.5453);
   vec3 cf=fract(p*110.)-0.5;bolt=step(0.9975,hh)*smoothstep(0.5,0.9,max(a,storm))*(1.-lit)*smoothstep(0.75,0.1,length(cf));}
 float ns=cl_fbm((q+L*0.02)*4.0+w*1.6+uSeed,clamp(OC(4.),2.,6.));float sh=smoothstep(cover,cover+0.25,ns);
 if(uReal>0.5)sh=smoothstep(0.2,0.8,texture2D(uMapC,eqUV(normalize(p+L*0.02))).b)*0.8;
 c*=1.0-0.4*sh*lit;c*=1.+stB*lit; // storm tops catch the light, the eye is deep
 if(uSkyP.w<0.5)c=mix(c,c*vec3(1.0,0.68,0.48),smoothstep(0.3,0.0,ndl)*lit); // with the real atmosphere below, the sunlight through it already reddens the clouds: twice made them beige
 float cr=length(uCamObj);if(cr<1.0)c*=0.5+0.2*lit;
 a*=smoothstep(0.0002,0.0012,abs(cr-1.0));
 {vec3 ec=cl_sunC(p);float ecl=(ec.r+ec.g+ec.b)/3.;c*=ecl;
  if(uSkyP.w>0.5){vec3 sg=max(cl_sunAtGround(p,L),0.);sg=mix(vec3(dot(sg,vec3(0.333))),sg,smoothstep(0.35,0.,ndl)*0.8)*1.1;c*=mix(vec3(1.),sg,lit); /* white cloud tops by day: the light only turns warm toward sunset */vec3 Dv=normalize(vObj-uCamObj);float bb=dot(uCamObj,Dv),cc=dot(uCamObj,uCamObj)-uSkyP.x*uSkyP.x;float t0=max(-bb-sqrt(max(bb*bb-cc,0.)),0.),t1=length(vObj-uCamObj);
   vec3 tr;vec3 ins=cl_sky(uCamObj,Dv,t0,max(t1,t0),L,cl_h21(gl_FragCoord.xy),tr)*ecl;tr=mix(vec3(dot(tr,vec3(0.333))),tr,0.4);c=pow(pow(max(c,0.),vec3(2.2))*tr+ins,vec3(0.4545));}}
 c+=vec3(0.78,0.85,1.)*bolt*2.5;
 gl_FragColor=vec4(c,max(a*(0.2+0.8*lit),bolt*0.9));
}`;

const ATMO_FRAG=FRAG_HEAD+`
uniform vec3 uSunObj,uCamObj,uColor;uniform float uShell,uH,uStrength;
void main(){
 #include <logdepthbuf_fragment>
 vec3 P=vObj*uShell;vec3 C=uCamObj*uShell;vec3 D=normalize(P-C);
 if(uSkyP.w>0.5){vec3 L=normalize(uSunObj);float b=dot(C,D),top=uSkyP.x;float dt=b*b-dot(C,C)+top*top;if(dt<=0.)discard;
  float t0=max(-b-sqrt(dt),0.),t1=-b+sqrt(dt);float dp=b*b-dot(C,C)+1.;if(dp>0.&&-b-sqrt(dp)>0.)t1=-b-sqrt(dp);if(t1<=t0)discard;
  vec3 tr;vec3 ins=cl_sky(C,D,t0,t1,L,cl_h21(gl_FragCoord.xy),tr);vec3 ec=cl_sunC(normalize(C+D*(0.5*(t0+t1))));
  gl_FragColor=vec4(pow(ins*(ec.r+ec.g+ec.b)/3.,vec3(0.4545)),1.0);return;}
 float tc=max(-dot(C,D),0.);vec3 cl=C+D*tc;float dmin=length(cl);
 float g=exp(-max(dmin-1.0,0.)/uH);
 vec3 L=normalize(uSunObj);
 float s=dot(normalize(cl),L);
 float lit=smoothstep(-0.35,0.45,s);
 vec3 ec=cl_sunC(normalize(cl));vec3 col=uColor*g*lit*uStrength*(ec.r+ec.g+ec.b)/3.;
 col=mix(col,col*vec3(1.7,0.7,0.35),smoothstep(0.3,-0.1,s)*lit);
 gl_FragColor=vec4(col,1.0);
}`;

const RING_FRAG=FRAG_HEAD+`
uniform vec3 uSunObj,uCamObj;uniform float uOct;
float band(float r,float a,float b,float s){return smoothstep(a,a+s,r)*(1.-smoothstep(b-s,b,r));}
void main(){
 #include <logdepthbuf_fragment>
 vec3 P=vObj;float r=length(P.xy);
 float dens=band(r,1.24,1.525,.01)*0.2+band(r,1.525,1.95,.008)*0.92+band(r,1.95,2.03,.006)*0.05+band(r,2.025,2.27,.006)*0.62;
 dens*=1.-0.95*smoothstep(0.0045,0.0,abs(r-2.214));
 dens+=exp(-pow((r-2.326)/0.003,2.))*0.5;
 float hi=smoothstep(7.,10.,uOct),hi2=smoothstep(10.,13.,uOct);
 float f=0.55+0.25*cl_n(vec3(r*160.,0.,0.))+0.2*cl_n(vec3(r*900.,3.,0.))+0.18*hi*(cl_n(vec3(r*5200.,7.,0.))-0.5)+0.14*hi2*(cl_n(vec3(r*30000.,11.,0.))-0.5);
 dens*=clamp(f,0.,1.3);
 vec3 c=mix(vec3(0.62,0.55,0.45),vec3(0.93,0.86,0.72),smoothstep(1.5,2.0,r));
 c=mix(c,vec3(0.78,0.72,0.62),smoothstep(2.03,2.2,r));
 vec3 L=normalize(uSunObj);
 float b=dot(vec3(P.xy,0.),L);float cc=dot(P.xy,P.xy)-1.;float disc=b*b-cc;
 float shadow=(b<0.&&disc>0.)?0.08:1.0;
 float same=sign(uCamObj.z)*sign(L.z);
 float lit=same>0.?(0.35+0.65*abs(L.z)*2.):(0.25*(1.-dens));
 lit=clamp(lit,0.,1.2);
 gl_FragColor=vec4(c*lit*shadow*1.15,clamp(dens,0.,0.97));
}`;

function dustMat(maxPx,gain,rot){
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:Object.assign({uPR:{value:1},uMax:{value:maxPx},uGain:{value:gain}},rotU(rot)),
    vertexShader:`attribute vec3 aColor;attribute float aSize;uniform float uPR,uMax;varying float vA;
uniform float uTime,uSpin,uRref,uRcore;
vec3 rotP(vec3 p){if(uSpin==0.)return p;float r=length(p.xz);float a=uTime*uSpin*mix(1.0,uRref/max(r,uRcore),0.3);float c=cos(a),s=sin(a);return vec3(c*p.x-s*p.z,p.y,s*p.x+c*p.z);}
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){vec4 mv=modelViewMatrix*vec4(rotP(position),1.);gl_Position=projectionMatrix*mv;float s=aSize*uPR*900./max(-mv.z,1e-3);gl_PointSize=clamp(s,1.,uMax*uPR);vA=min(1.,s/(gl_PointSize))*aColor.r;
#include <logdepthbuf_vertex>
}`,
    fragmentShader:`uniform float uGain;varying float vA;
#include <logdepthbuf_pars_fragment>
void main(){
#include <logdepthbuf_fragment>
vec2 d=gl_PointCoord-0.5;float r2=dot(d,d)*4.;if(r2>1.)discard;gl_FragColor=vec4(0.,0.,0.,exp(-r2*2.5)*(1.-r2)*uGain*vA);}`});
  m.blending=THREE.CustomBlending;m.blendEquation=THREE.AddEquation;m.blendSrc=THREE.ZeroFactor;m.blendDst=THREE.OneMinusSrcAlphaFactor;
  return extOpts(m);
}
function extOpts(m){m.extensions={derivatives:true,fragDepth:true};return m;}
const C3=a=>new V3(a[0],a[1],a[2]);
// Air for the worlds where it is modelled physically. Scattering is given per metre at the ground, heights in kilometres.
// Earth's are measured values. Mars (dust), Venus (haze above the cloud tops) and Titan (deep orange haze under a blue outer layer) are
// set to match how those worlds look from space; they are not measurements.
const SKY_AIR={
 earth:{R:[5.8e-6,13.5e-6,33.1e-6],HR:8,M:[6e-6,6e-6,6e-6],HM:1.2,A:[0,0,0],g:0.76,top:80},
 mars:{R:[19.9e-6,13.6e-6,5.75e-6],HR:10.4,M:[4.6e-6,3.7e-6,2.6e-6],HM:11,A:[0,1.2e-6,3.5e-6],g:0.7,top:90},
 venus:{R:[1.5e-6,3.2e-6,6.5e-6],HR:5,M:[9e-6,8.5e-6,6.5e-6],HM:5,A:[0,0.3e-6,2e-6],g:0.75,top:45},
 titan:{R:[0.5e-6,1.2e-6,3.2e-6],HR:70,M:[3.2e-6,2.4e-6,1.2e-6],HM:60,A:[0.1e-6,1.2e-6,4.5e-6],g:0.6,top:520}};
// steps along the line of sight and toward the Sun: fewer on phones and tablets, where the picture is small and the GPU slower
const SKY_DEF=matchMedia('(pointer:coarse)').matches?{SKY_NV:5,SKY_NL:3}:{SKY_NV:8,SKY_NL:5};
const skyU=(sky,Rkm)=>{const m=Rkm*1000,v=a=>a.map(x=>x*m);return{uSkyR:{value:sky?new THREE.Vector4(...v(sky.R),sky.HR/Rkm):new THREE.Vector4(0,0,0,1)},uSkyM:{value:sky?new THREE.Vector4(...v(sky.M),sky.HM/Rkm):new THREE.Vector4(0,0,0,1)},
  uSkyA:{value:sky?new V3(...v(sky.A)):new V3()},uSkyP:{value:sky?new THREE.Vector4(1+sky.top/Rkm,sky.g,3.3,1):new THREE.Vector4(1.01,0.7,0,0)}};};
const eclU=()=>({uOcc:{value:[0,1,2,3].map(()=>new THREE.Vector4(0,0,0,0))},uSunT:{value:new THREE.Vector4(1,0,0,0)},uOccN:{value:0},uOccTint:{value:new V3()}});
function planetMaterial(s,sky,Rkm){
  return extOpts(new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:PLANET_FRAG,defines:{PTYPE:s.type|0,...SKY_DEF},uniforms:{
    uType:{value:s.type},uSunObj:{value:new V3(1,0,0)},uCamObj:{value:new V3(0,0,5)},...eclU(),...skyU(sky,Rkm),
    uColA:{value:C3(s.A||[.5,.5,.5])},uColB:{value:C3(s.B||[.3,.3,.3])},uColC:{value:C3(s.C||[.7,.7,.7])},uColD:{value:C3(s.D||[.2,.2,.2])},
    uRim:{value:C3(s.rim||[0,0,0])},uStormCol:{value:C3(s.stormCol||[0,0,0])},
    uP1:{value:new THREE.Vector4(...(s.P1||[0,0,0,0]))},uP2:{value:new THREE.Vector4(...(s.P2||[0,0,0,0]))},uStorm:{value:new THREE.Vector4(...(s.storm||[0,0,0,0]))},
    uMapA:{value:null},uTexA:{value:new THREE.Vector2(1/2048,1/1024)},uMapB:{value:null},uMapC:{value:null},uReal:{value:0},uTint:{value:new V3(1,1,1)},uGap:{value:new THREE.Vector2(0,0)},uElvB:{value:0},uElv:{value:null},uElvRect:{value:new THREE.Vector4(0,0,1,0)},uCol:{value:null},uColRect:{value:new THREE.Vector4(0,0,1,0)},uElvK:{value:new THREE.Vector2(1/Math.max(Rkm||1,1),1/1080)},uOct:{value:6},uTime:{value:0},uSeed:{value:s.seed||0},uBump:{value:s.bump||0.015},uAtm:{value:s.atm||0},uCC:{value:s.cc||0.6},uCSh:{value:s.csh||0}}}));
}
function cloudMaterial(seed,cover,op,sky,Rkm){
  return extOpts(new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:CLOUD_FRAG,defines:{...SKY_DEF},transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{
    ...eclU(),...skyU(sky,Rkm),uMapC:{value:null},uReal:{value:0},uSunObj:{value:new V3(1,0,0)},uCamObj:{value:new V3()},uOct:{value:6},uTime:{value:0},uSeed:{value:seed},uCover:{value:cover},uOpacity:{value:op},uStorm:{value:[0,1,2,3,4,5].map(()=>new THREE.Vector4())},uStormN:{value:-1}}}));
}
function atmoMaterial(color,H,strength,sky,Rkm){
  const shell=sky?(1+sky.top/Rkm)*1.002:1+H*4;
  return [extOpts(new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:ATMO_FRAG,defines:{...SKY_DEF},transparent:true,depthWrite:false,side:THREE.BackSide,blending:THREE.AdditiveBlending,uniforms:{
    ...eclU(),...skyU(sky,Rkm),uSunObj:{value:new V3(1,0,0)},uCamObj:{value:new V3()},uColor:{value:C3(color)},uShell:{value:shell},uH:{value:H},uStrength:{value:strength}}})),shell];
}

await yieldUI();
