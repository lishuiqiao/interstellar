precision highp float;
varying vec2 vUv;
uniform sampler2D randTex,angles,echoes,crit,discHits;
uniform float capture,plunge,dark,crest,guard;
uniform sampler2D medium;
uniform int planes;
uniform sampler2D starlight;
uniform float starGuard;
uniform float spin,t,aspect,fov,radius,rot,phase,orbitAngle,warp,whiteOut,dest,flare,deflect,shine,clouds,flow,turn;
uniform mat3 basis;
uniform vec2 target;
#define PI 3.14159265359
#define TAU 6.28318530718
float sat(float a){return clamp(a,0.,1.);}
mat2 rotate(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float hash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
/*noise*/
vec3 stars(vec2 p,float scale,float density){
  p*=scale;
  vec2 id=floor(p),v=fract(p)-.5;
  float h=hash(id);if(h>density)return vec3(0.);
  vec2 off=vec2(hash(id+19.7),hash(id-82.1))-.5;
  v-=off*.85;
  float s=hash(id-1.23);
  float r=length(v)*880./scale;
  float a=exp(-r*r/(.13+s*s*.42))*.94+.13*exp(-r*1.18);
  vec3 col=mix(vec3(.38,.6,1.),vec3(1.,.81,.62),hash(id+572.));
  return (col+vec3(.2))*a*(.18+s*s*s*s*1.68);
}
// Three tangent-plane projections. A layer's contribution vanishes at grazing angles.
vec3 pinLights(vec2 p,float den,float layer){
 p+=vec2(2.14,4.79)*layer;
 vec3 c=stars(p,55.,.216)+stars(p,134.,den)*.89;
 return c+stars(p,318.,den)*.55+stars(p,581.,.122)*.24;
}
vec3 space(vec3 d,float bend,float farSide){
 vec3 p=normalize(d);
 p.xz=rotate(.12+orbitAngle*.21+1.56*farSide)*p.xz;
 p.yz=rotate(.04+orbitAngle*.035)*p.yz;
 p.xy=rotate(-.42)*p.xy;
 vec3 oct=p/(abs(p.x)+abs(p.y)+abs(p.z));
 vec2 folds=(1.-abs(oct.yx))*(2.*step(vec2(0.),oct.xy)-1.);
 vec2 st=oct.z>=0.?oct.xy:folds;
 vec3 sample3=texture2D(medium,.5+.5*guard*st).rgb;
 float w=sample3.r,cloudsA=sample3.g,dust=sample3.b;
 float band=exp(-abs(p.y+.28-.58*w)*4.9);
 float veil=band*(.087+2.49*pow(sat(cloudsA*.89+.74*w-.45),2.))*(.3+dust);
 vec3 starTint=mix(vec3(.075,.177,.31),vec3(.345,.195,.147),smoothstep(.47,.75,w));
 starTint=mix(starTint,mix(vec3(.058,.46,.82),vec3(.64,.147,.55),smoothstep(.34,.67,w)),farSide);
 vec3 base=vec3(.007,.012,.026)+vec3(.018,.034,.066)*w;
 base+=clouds*(starTint*veil*(.82+farSide*2.1)+vec3(.035,.075,.18)*veil*dust);
 base*=.45+.73*smoothstep(.24,.64,dust);
 vec3 lights=vec3(0.);
 if(starGuard>0.){
   vec2 rb=texture2D(starlight,.5+.5*starGuard*st).rg*1.25;
   lights=vec3(rb.x,dot(rb,vec2(.5765243,.3880133)),rb.y);
 }else{
 vec3 weight=p*p;weight=weight*weight*weight;weight/=max(.001,length(weight));

 float density=.116+.203*band;
#if __VERSION__ >= 300
 for(int j=0;j<planes;j++){
#else
 for(int j=0;j<3;j++){
#endif
    float k=j==0?weight.z:(j==1?weight.x:weight.y);
    vec2 tangent=j==0?p.xy:(j==1?p.zy:p.xz);
    if(k>.001)lights+=pinLights(tangent,density,float(j+1))*k;
 }
 }
 return base+lights*(.79+veil*1.12+farSide*.34)*mix(1.,.09,sat(bend*1.75));
}
// Anisotropic, differentially rotating filaments sampled on the equatorial plane.
vec3 plasma(float u,float phi,vec2 e,float order,float wt){
  if(u<.043||u>.45)return vec3(0.);
  float r=1./u;
  float near=smoothstep(2.27,2.87,r),far=1.-smoothstep(5.1,15.5,r);
  vec2 xz=vec2(e.x*sin(phi),cos(phi));
  float speed=1.0/pow(r,1.5);
  float a=atan(xz.y,xz.x)-phase*speed*(3.2+spin);
  vec2 st=vec2(cos(a),sin(a));
  float spiral=n(st*2.1+r*.73);
  float k=r+.088*spiral;
  float tex=.34*n(st*4.8+k*4.)+.26*n(st*8.2+k*12.)+.22*n(st*10.+k*38.)+.18*n(st*19.+k*99.);
  float streams=n(st*2.7+1.16*k);
  float clump=n(st*5.2+k*1.92+spiral);
  float nu=1./(1.+.31*e.x*sin(phi)*sqrt(3./r));
  float boost=pow(nu,2.25);
  float heat=near*far*pow(3.07/r,2.09)*boost;
  heat*=(.47+1.0*streams)*(.49+1.*clump)*(.08+3.66*tex*tex);
  heat*=mix(1.,.43,order);
  vec3 cold=vec3(.99,.31,.082),hot=vec3(1.,.78,.46);
  vec3 color=mix(cold,hot,sat(sqrt(heat)*1.33));
  color=mix(color,vec3(1.,.95,.77),sat((heat-.42)*1.25));
  color=mix(color,mix(vec3(.14,.43,1.),vec3(.80,1.,1.),sat(heat)),wt);
  return color*(1.-exp(-heat*1.95))*.96*shine;
}
float read16(vec2 s){return dot(s,vec2(65280.,255.))/65535.;}
float echoPath(float k,float phi){
 // A sheared 64-column strip encloses all emitting third-order intersections.
 // Filter each row in its own coordinates, then interpolate the two rows.
 float y=511.*phi/(3.*PI)-340.;
 float row=floor(y),x=k*2047.-1112.5;
 vec2 lower=vec2(x+floor(row*.5),row+.5)/vec2(64.,172.);
 vec2 upper=vec2(x+floor((row+1.)*.5),row+1.5)/vec2(64.,172.);
 return read16(mix(texture2D(echoes,lower).rg,texture2D(echoes,upper).rg,fract(y)));
}
// Inverse of the screen map in trace.frag. The periodic axis has no longitude seam.
vec2 crossings(float k,vec2 e){
 float a=atan(e.y*3.,e.x)/TAU+.5;
 vec4 s=texture2D(discHits,vec2(k,a));
 return vec2(read16(s.rg),read16(s.ba))*.5;
}
void lens(vec3 ray,vec3 center,float wt,out vec3 color,out vec3 skyRay,out vec3 coefficient,out float bending){
 vec3 right=normalize(cross(center,vec3(0.,1.,0.))),up=cross(right,center);
 vec2 pos=vec2(dot(ray,right),dot(ray,up)); float depth=dot(ray,center);
 skyRay=ray;coefficient=vec3(1.);color=vec3(0.);bending=0.;
 if(depth>.08){
 float d=length(pos),rad=radius;float b=d/rad;
 vec2 e=pos/max(d,.00001);
 float lateral=smoothstep(.08,.53,depth);
 float wind=capture*(1.46+.93*spin)*exp(-abs(b-.86)*2.55)*lateral;
 vec2 disk=rotate(-rot-wind)*e;

 float shape=1.25*dot(texture2D(crit,vec2((.5+.5*disk.x)*.9990234375+.00048828125,.5)).rg,vec2(65280.,255.))/65535.;
 b/=shape;
 float b1=b-1.;
 float k=.5+.5*sign(b1)*pow(abs(b1)/(b1<0.?1.:9.),.3333333);
 // Far side of the disc coils around the silhouette as the foreground falls away.
 float alt=.0904;
 float phi=atan(alt,-disk.y);
 float phiEnd=read16(texture2D(angles,vec2((k*2047.+.5)/2048.,.5)).rg)*3.*PI;
 float bend=mix(0.,max(0.,phiEnd-PI),deflect)*smoothstep(.08,.42,depth);
 
 float angle=atan(d,depth)-bend;
 vec2 curl=rotate(wind*.59)*e;
 if(b>1.){
   skyRay=center*cos(angle)+(right*curl.x+up*curl.y)*sin(angle);
   bending=bend;
 }else{color=vec3(.001,.001,.003);coefficient=vec3(0.);}
 vec3 veilTint=mix(vec3(1.,.45,.15),vec3(.23,.55,1.),wt);
 float delta=abs(b1);
 float upper=.52+.48*disk.y;
 float beam=1.-.38*disk.x;
 if(b<8.){
  vec2 intersections=crossings(k,disk);
  vec3 accretion=plasma(intersections.x,phi,disk,0.,wt);
  if(b<2.15){
   float p2=phi+PI;
   vec3 second=plasma(intersections.y,p2,disk,1.,wt);
   accretion+=second*deflect;
   if(delta<.12)accretion+=.76*plasma(echoPath(k,p2+PI),p2+PI,disk,1.,wt)*deflect;
  }
  float swallow=mix(-.1,.97,smoothstep(.0,.97,capture));
  float opacity=smoothstep(swallow-.14,swallow+.14,b);
  if(capture>0.)accretion*=mix(1.,opacity,smoothstep(.0,.29,capture));
  color+=accretion*(1.-.52*plunge);
 }
 float ring=.66*exp(-delta*160.)+.27*exp(-delta*38.)+.07*exp(-delta*9.);
 ring+=.71*exp(-abs(b-1.018)*350.);
 float edge=exp(-abs(disk.y*b)*3.9)*exp(-b*.305);
 float halo=(.065+.073*upper)*exp(-max(0.,b1)*1.92)*smoothstep(.77,1.12,b);
 color+=(ring*mix(veilTint,vec3(1.,.95,.86),.48)*beam+veilTint*(halo+edge*.37*smoothstep(.5,1.4,b))*beam)*shine;
 if(wt>.0){
  float jet=exp(-abs(disk.x*b)*27./(1.+b))*(.47+.31*sin(9.*b-phase));
  color+=wt*(vec3(.60,.86,1.)*(1.85*exp(-b*b*12.)+.39*exp(-b*2.42)+jet*.47)+vec3(.068,.084,.185)*exp(-delta*2.));
 }
 if(capture>0.){
   
   vec2 w=rotate(-phase*1.61+b*31.)*disk;
   float gas=n(5.*w+vec2(b*15.,phase*.15));
   float fine=n(w*27.+b*81.);
   float lines=pow(.5+.5*sin(63.*log(max(.001,b))+.61*gas+phase*3.),12.);
   float wave=exp(-abs(b-.974)*6.5)*(.38+gas*.78+.92*fine*lines);
   vec3 light=mix(vec3(1.,.50,.131),vec3(1.,.128,.024),plunge);
   color+=light*capture*wave*(.17+.21*gas)*shine;
   vec3 atten=mix(vec3(1.),vec3(.90,.47,.22),plunge*.78)*(1.-.50*dark);
   color*=atten;coefficient*=atten;
  }
  if(wt>.0)color+=crest*vec3(.14,.35,.54)*exp(-b*b*1.35);
  color*=lateral;
  coefficient=mix(vec3(1.),coefficient,lateral);
 }

}
// A speculative throat. Rays intersect coaxial shearing layers in 3D.
 // The two poles share one continuous azimuthal field, including the side view.
vec3 throat(vec3 ray) {
 vec3 dir=normalize(ray-vec3(target*(abs(ray.z)*.86),0.));
 float r=max(.0001,length(dir.xy));
 vec2 e=dir.xy/r;
 float axis=dir.z;
 float travel=t-78.;
 float nearIn=smoothstep(77.,84.,t);
 float nearOut=smoothstep(88.,97.,t);
 float blue=smoothstep(78.5,88.,t);
 vec3 amber=vec3(1.,.37,.09);
 vec3 cyan=vec3(.105,.51,1.);
 vec3 violet=vec3(.51,.124,.75);
 float aperture=mix(.58,.089,smoothstep(77.,85.8,t))+.225*nearOut;
 float d=r-aperture;
 float z=axis/(r+.09);
 float pull=.4+spin*.72;
 float swirl=pull*(.61*z+.14*travel+.235*sin(travel*.6+axis));
 float rho=log(max(.01,r/aperture));
 vec3 col=vec3(.003,.004,.012);
 vec3 haze=mix(amber,cyan,blue);
 float veil=smoothstep(-.1,.25,d);
 // Each sheet is advected at a distinct rate and twists in the local tangent plane.
 for(int i=0;i<3;i++){
    float j=float(i);
    float v=z*(1.1+.3*j)-travel*(.79+.12*j);
    vec2 radial=rotate(swirl+.043*j*v+2.19*j)*e;
    float knot=field(vec3(radial*(2.7+j),.56*v+3.*j));
    float fine=field(vec3(radial*(18.+j*4.),1.56*v)+knot*1.26);
    float fog=field(vec3(radial*(6.+3.*j),v)+2.26*knot);
    float flank=radial.y+.31*cos(v*1.57+j)+.49*(knot-.5);
    float th=abs(flank);
    float rail=.46*exp(-th*36.)+.36*exp(-th*6.);
    float dust=exp(-th*2.7)*pow(sat(knot*.86+fog*.73+fine*.55-.51),3.);
    float streaks=pow(sat(n(rotate(.029*v)*radial*144.)+.16*fine),12.);
    vec3 tint=mix(amber,mix(cyan,violet,smoothstep(.36,.71,knot)*.87),blue);
    tint=mix(tint,vec3(.35,.75,1.),nearOut*.68);
    tint=mix(tint,vec3(1.,.74,.41),blue*(1.-nearOut)*smoothstep(.62,.91,fog)*.82);
    col+=tint*(dust*(.58+fine)+rail*(.065+.54*fog*fine)+streaks*.12)*(.39+.69*nearIn);
 }
 col*=veil*(.29+.71*nearIn);
 // Stretched background stars, photon echoes and an occluding inner shadow.
 vec2 w=rotate(swirl*.49)*e;
 float st=n(w*516.+1.);
 float depthPhase=3.*z-5.*travel;
 float star=pow(st,36.)*pow(.5+.5*sin(depthPhase+31.*n(w*180.)),6.);
 col+=vec3(.66,.83,1.)*star*veil*(.62+nearOut*.44);
 float gas=n(e*9.6+1.4*travel);
 float echoes=pow(.5+.5*cos(46.*rho+gas*.8),7.)*exp(-abs(d)*12.);
 vec3 fringe=mix(vec3(1.,.43,.1),vec3(.3,.65,1.),blue);
 float rim=exp(-abs(d)*420.)+.47*exp(-abs(d)*105.)+.29*exp(-abs(d)*19.);
 float caustic=exp(-abs(d-.015-.018*gas)*86.);
 float glint=(.23+.77*gas)*(.8+.2*cos(1.3*travel+3.*e.y));
 vec3 core=mix(fringe,vec3(.78,.95,1.),nearOut);
 col+=(core*rim+fringe*(caustic*.65+.48*echoes))*glint;
 col+=haze*exp(-abs(d)*5.)*veil*.14;
 col*=1.-.47*dark;
 float outLight=smoothstep(89.,97.6,t);
 float point=.008+.084*outLight*outLight;
 col+=vec3(.58,.84,1.)*outLight*(exp(-r/point)*2.3+.32*exp(-r*4.6));
 col+=vec3(.25,.7,.96)*outLight*exp(-abs(dir.y+.124*dir.x)*198.)*exp(-r*5.);
 return col;
}
vec3 planet(vec3 ray,vec3 dir,float r,vec3 s, float moon){
 vec3 light=normalize(vec3(-.83,.34,-.39));
 vec3 q=ray-dir*dot(dir,ray);
 float d=length(q)/r;
 if(dot(ray,dir)<0.||d>2.28)return s;
 float rim=exp(-abs(d-1.)*14.);
 vec3 air=mix(vec3(.081,.53,.92),vec3(.39,.35,.48),moon);
 vec3 col=s+air*rim*.49*max(0.,.76+dot(q,light)/r);
 if(d<1.){
  vec3 N=q/r-dir*sqrt(1.-d*d);
  vec3 tex=N;tex.xz=rotate(t*.012)*tex.xz;
  float bands=nebula(tex*vec3(3.,14.,3.)+2.*nebula(tex*4.));
  float terrain=nebula(tex*16.+3.*bands);
  vec3 base=mix(vec3(.035,.16,.22),vec3(.15,.46,.52),smoothstep(.35,.54,bands));
  base=mix(base,vec3(.79,.89,.95),smoothstep(.51,.69,terrain*.44+bands*.56));
  base=mix(base,vec3(.35,.32,.31)*(.31+terrain),moon);
  float f=dot(N,light);col=vec3(.012,.023,.053)+base*max(0.,f)*1.3+air*(.75*pow(d,8.)+rim*1.48)*sat(f+.34);
 }
 vec2 pl=rotate(-.31)*vec2(dot(q,normalize(cross(dir,vec3(0.,1.,0.)))),dot(q,vec3(0.,1.,0.)))/r;
 float belt=length(pl*vec2(1.,5.8));
 if(moon<.5&&belt>1.18&&belt<2.12&&(pl.y<0.||d>1.)){
  float glint=n(vec2(belt*196.,4.))*.65+n(vec2(belt*45.,9.))*.5;
  col=mix(col,vec3(.94,.83,.69),glint*.58*(1.-smoothstep(1.68,2.12,belt))*smoothstep(1.18,1.31,belt));
 }
 return col;
}
void main(){
 vec2 uv=(vUv-.5)*vec2(aspect,1.);
 vec3 ray=normalize(basis*vec3(uv*fov,-1.));
 vec3 center=normalize(vec3(target,-1.+2.*turn));
 // Skip the hidden side of the transition in each pixel. At both plateaus the
 // mask is constant even on cameras looking away from the optical axis.
 float passFront=warp;
 if(warp>0.&&warp<1.){
   float centerDist=length(ray.xy-target*abs(ray.z));
   passFront=t<=88.?smoothstep(-.12,.12,1.25*warp-.12-centerDist):
      1.-smoothstep(-.14,.14,1.31*(1.-warp)-.145-centerDist);
 }
 vec3 col=vec3(0.);
 if(passFront<1.){
   vec3 dir=ray,weight=vec3(0.),bg=vec3(0.);float angle=0.;
   if(dest<1.)lens(ray,center,whiteOut,col,dir,weight,angle);
   // Keep the star and dust evaluation in a single shader loop. A second
   // direction is needed only as the new planetary system becomes visible.
#if __VERSION__ >= 300
   int fields=(dest>0.&&dest<1.)?2:1;
   for(int i=0;i<fields;i++){
#else
   for(int i=0;i<2;i++){
    if(i==1&&(dest==0.||dest==1.))break;
#endif
     bool farField=dest==1.||i==1;
     if(!farField&&weight.r<=0.)continue;
     vec3 sky=space(farField?ray:dir,farField?0.:angle,farField?1.:whiteOut);
     if(farField)bg=sky;else col+=sky*weight;
   }
   if(dest>0.){
     vec3 sun=normalize(vec3(-.30,.10,-1.));
     float l=distance(sun,ray);
     bg+=vec3(1.,.84,.59)*(.018/(l+.001)+1.4*exp(-l*73.));
     for(int j=0;j<2;j++){
       bool moon=j==0;
       vec3 r=normalize(moon?vec3(-.18,.034,-1.):vec3(.27,.0,-1.));
       bg=planet(ray,r,moon?.044:.218+.028*sin(t*.1),bg,moon?1.:0.);
     }
     col=mix(col,bg,dest);
   }
 }
 if(passFront>0.)col=mix(col,throat(ray),passFront);
 gl_FragColor=vec4(col,1.);
}
