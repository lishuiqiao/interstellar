float n(vec2 p){
#if __VERSION__ >= 300
 return textureLod(randTex,p*.00390625,0.).r;
#else
 return texture2D(randTex,p*.00390625).r;
#endif
}
// Smooth three-dimensional value noise. Interpolate adjacent Z slices of a
// wrapped noise atlas. The argument is a spatial position, never a longitude.
float field(vec3 p){
 vec3 cell=floor(p),q=fract(p);q=q*q*(3.-2.*q);
 vec2 st=cell.xy+q.xy+.5+cell.z*vec2(37.,113.);
 return mix(n(st),n(st+vec2(37.,113.)),q.z);
}
float nebula(vec3 p){
 const mat3 m=mat3(.0,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
 float v=0.,s=.503;
 for(int j=0;j<6;j++){v+=s*field(p);p=m*p*2.053+vec3(.8,3.6,2.7);s*=.51;}
 return v;
}
