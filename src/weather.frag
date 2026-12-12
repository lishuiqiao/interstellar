precision highp float;
varying vec2 vUv;
uniform sampler2D randTex;
uniform float guard;
/*noise*/
// Encode direction-dependent gas, dust and scattering once in octahedral space.
// One extra texel on each edge is the opposite side of the corresponding fold.
void main(){
 vec2 uv=(2.*vUv-1.)/guard;
 vec3 p=vec3(uv,1.-abs(uv.x)-abs(uv.y));
 if(p.z<0.)p.xy=(1.-abs(p.yx))*sign(p.xy);
 p=normalize(p);
 vec3 seed=p+vec3(-.27,1.2,-2.71);
 float w=nebula(seed*3.52);
 float gas=nebula(seed*9.7+vec3(3.1,-2.2,.74)*w);
 float dust=nebula(seed*25.5+vec3(4.8,6.9,-2.4)*(w+gas));
 gl_FragColor=vec4(w,gas,dust,1.);
}
