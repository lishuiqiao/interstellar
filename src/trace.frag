precision highp float;
varying vec2 vUv;
uniform float spin,offsetX;
uniform sampler2D crit;
/*rays*/
// Relative impact radius is cubically concentrated around the critical curve.
// Three times as many angular samples near the projected disc as a uniform atlas.
vec2 encodeHit(float u){
 float v=floor(65535.*clamp(2.*u,0.,1.)+.5);
 return vec2(floor(v/256.),mod(v,256.))/255.;
}
void main(){
 float v=2.*vUv.x-1.;
 float b=1.+v*v*v*(v<0.?1.:9.);
 float a=(vUv.y-.5)*6.28318530718;
 vec2 e=normalize(vec2(3.*cos(a),sin(a)));
 vec2 enc=texture2D(crit,vec2((.5+.5*e.x)*.9990234375+.00048828125,.5)).rg;
 float shape=1.25*dot(enc,vec2(65280.,255.))/65535.;
 vec2 screen=e*(b*shape*2.59807621)+vec2(offsetX,0.);
 vec2 hit=rayCrossings(screen);
 gl_FragColor=vec4(encodeHit(hit.x),encodeHit(hit.y));
}
