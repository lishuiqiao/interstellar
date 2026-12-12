precision highp float;
varying vec2 vUv;
uniform sampler2D medium;
uniform int planes,tiers;
uniform float guard,starGuard;
float hash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}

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
 vec3 light=vec3(0.);
#if __VERSION__ >= 300
 for(int i=0;i<tiers;i++){
    float freq=vec4(55.,134.,318.,581.)[i];
    float density=i==0?.216:i==3?.122:den;
    float level=vec4(1.,.89,.55,.24)[i];
    light+=stars(p,freq,density)*level;
 }
#else
 light=stars(p,55.,.216)+stars(p,134.,den)*.89+stars(p,318.,den)*.55+stars(p,581.,.122)*.24;
#endif
 return light;
}

void main(){
 vec2 uv=(vUv*2.-1.)/starGuard;
 vec3 p=vec3(uv,1.-abs(uv.x)-abs(uv.y));
 if(p.z<0.)p.xy=(1.-abs(p.yx))*sign(p.xy);
 p=normalize(p);
 float w=texture2D(medium,.5+.5*guard*uv).r;
 float band=exp(-abs(p.y+.28-.58*w)*4.9);
 vec3 weight=p*p;weight=weight*weight*weight;weight/=max(.001,length(weight));
 vec3 lights=vec3(0.);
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

 // The star palette spans a two-dimensional subspace. Store just red and blue.
 gl_FragColor=vec4(lights.rb*.8,0.,1.);
}
