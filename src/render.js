const $=s=>document.getElementById(s), all=s=>[...document.querySelectorAll(s)];
const vec=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const ui={cam:0,id:0,time:0,play:true,rate:1,form:0,manual:false,zoom:1,yaw:0,pitch:0,quality:0,auto:1,light:1,lensing:1,clouds:1,flow:true,bloom:true,loop:false,hud:true,diagnostics:false,roam:0,orbitHeld:false};
let W=innerWidth,H=innerHeight,aspect=W/H,frame=0;
const keys=new Set(),stick={x:0,y:0}, helm={x:0,y:0,vx:0,vy:0,boost:0};
let seed=174417;
const reverseShot=t=>ramp(82.8,91.1,t)*(1-ramp(115,129,t));
const swing=t=>PI*ramp(87,96.4,t)*(1-ramp(112,130,t));
function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const renderer=new THREE.WebGLRenderer({canvas:$('space'),alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
renderer.autoClear=false;
const world=new THREE.Scene(),sky=new THREE.Scene(),finalScene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(54,aspect,.08,400),ortho=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
const screenV='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position,1.);}';
function shader(vs,fs,data,extras={}){
 const uniforms={};for(const [k,v] of Object.entries(data)) uniforms[k]={value:v};
 return new THREE.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms,...extras})
}
const screenGeo=new THREE.PlaneGeometry(2,2);
function pass(s,f,data){
 const m=shader(screenV,f,data,{depthTest:false,depthWrite:false});const obj=new THREE.Mesh(screenGeo,m);obj.frustumCulled=false;s.add(obj);return m.uniforms
}
// Packed scalar data. WebGL 2 stores 16-bit values as two filterable 8-bit channels.
function opticalTexture(encoded,w,h){
 let bytes=decode(encoded),type=THREE.RGFormat;
 if(!renderer.capabilities.isWebGL2){
   const expanded=new Uint8Array(w*h*4);
   for(let j=0;j<w*h;j++){expanded[j*4]=bytes[j*2];expanded[j*4+1]=bytes[j*2+1]}
   type=THREE.RGBAFormat;bytes=expanded
 }
 const tex=new THREE.DataTexture(bytes,w,h,type);
 tex.magFilter=tex.minFilter=THREE.LinearFilter;tex.needsUpdate=true;
 return tex
}
const angles=opticalTexture(escape16,2048,1),echoes=opticalTexture(echo16,64,172);
const randTex=new THREE.DataTexture(Uint8Array.from({length:256*256*4},()=>random()*255),256,256,THREE.RGBAFormat);
randTex.wrapS=randTex.wrapT=THREE.RepeatWrapping;randTex.magFilter=randTex.minFilter=THREE.LinearFilter;randTex.needsUpdate=true;
let lastSpin=-1;const crit=new THREE.DataTexture(new Uint8Array(4096),1024,1,THREE.RGBAFormat);
crit.magFilter=crit.minFilter=THREE.LinearFilter;
const weatherScene=new THREE.Scene();
// Local capabilities only, no telemetry leaves this document.
const softDevice=(()=>{
 const g=renderer.getContext(),ext=g.getExtension('WEBGL_debug_renderer_info');
 return !!(ext&&/swiftshader|llvmpipe|softpipe|basic render|software raster/i.test(g.getParameter(ext.UNMASKED_RENDERER_WEBGL)))
})();
const compact=matchMedia('(pointer:coarse)').matches;
const maxTex=renderer.capabilities.maxTextureSize;
let weatherSize=Math.min(maxTex,softDevice?1024:compact?1536:2560);
let starRT=null,starU=null;
const starScene=new THREE.Scene();
const skyCache={gas:0,stars:0};
const gasRT=new THREE.WebGLRenderTarget(weatherSize,weatherSize,{depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
let guard=1-2/weatherSize;
let needWeather=true;
const gasU=pass(weatherScene,weatherShader,{randTex,guard});
const traceScene=new THREE.Scene();
const traceUniforms=pass(traceScene,traceShader,{crit,offsetX:0,spin:.6});
const hitRT=new THREE.WebGLRenderTarget(2048,1024,{depthBuffer:false,wrapT:THREE.RepeatWrapping,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
let traceBuilds=0;
function traceDisc(){
 const {offset}=shadowProfile(cfg.spin,crit.image.data);
 crit.needsUpdate=true;traceUniforms.offsetX.value=offset;traceUniforms.spin.value=cfg.spin;
 renderer.setRenderTarget(hitRT);renderer.render(traceScene,ortho);
 lastSpin=cfg.spin;traceBuilds++;
}
const skyU=pass(sky,skyShader,{crit,medium:gasRT.texture,guard,starGuard:0,starlight:angles,planes:3,plunge:0,capture:0,dark:0,crest:0,spin:.6,t:0,aspect,fov:1,radius:.2,rot:0,phase:0,orbitAngle:0,warp:0,whiteOut:0,dest:0,flare:0,deflect:1,shine:1,clouds:1,flow:0,turn:0,basis:new THREE.Matrix3(),target:new THREE.Vector2(),randTex,angles,echoes,discHits:hitRT.texture});
function prepareOptics(density){
 const economy=ui.quality===.55||(!ui.quality&&(softDevice||density<.68));
 const edge=Math.min(maxTex,ui.quality===1?2560:softDevice?1024:compact?1536:2560);
 if(edge!==weatherSize){
   guard=1-2/edge;weatherSize=edge;gasU.guard.value=skyU.guard.value=guard;
   gasRT.setSize(edge,edge);needWeather=true
 }
 const traceW=Math.min(maxTex,economy?1024:2048);
 if(hitRT.width!==traceW){hitRT.setSize(traceW,traceW/2);lastSpin=-1}
 if(needWeather){
   renderer.setRenderTarget(gasRT);renderer.render(weatherScene,ortho);
   needWeather=false;skyCache.gas++;
   if(starRT){starRT.dispose();starRT=null}
 }
 if(economy&&!starRT){
   const size=Math.min(maxTex,softDevice?1344:2048),starGuard=1-2/size;
   starRT=new THREE.WebGLRenderTarget(size,size,{depthBuffer:false,format:renderer.capabilities.isWebGL2?THREE.RGFormat:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
   if(!starU)starU=pass(starScene,starsShader,{medium:gasRT.texture,guard,starGuard,planes:3,tiers:4});
   starU.guard.value=guard;starU.starGuard.value=starGuard;
   renderer.setRenderTarget(starRT);renderer.render(starScene,ortho);skyCache.stars++
 }
 skyU.starlight.value=economy?starRT.texture:angles;
 skyU.starGuard.value=economy?starU.starGuard.value:0;
 if(lastSpin!==cfg.spin)traceDisc()
}
const targetRT=new THREE.WebGLRenderTarget(4,4,{depthBuffer:true,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
const lightRT=new THREE.WebGLRenderTarget(4,4,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
const bright=new THREE.Scene();
pass(bright,`varying vec2 vUv;uniform sampler2D src;void main(){
 vec3 c=texture2D(src,vUv).rgb;float k=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.4,1.,k),1.);}`,{src:targetRT.texture});
// Submit the analytic sky and fleet in a single pass. Resolving the 4x
// multisample buffer between the two scenes needlessly copies the full screen.
const skyLayer=sky.children[0].clone();
skyLayer.renderOrder=-1000;skyLayer.frustumCulled=false;world.add(skyLayer);
const lights=new THREE.Scene();
const haloRT=new THREE.WebGLRenderTarget(4,4,{depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
pass(lights,`
 varying vec2 vUv;uniform sampler2D glow;
 vec3 blur(float level){
   vec3 c=vec3(0.);vec2 r=vec2(.00105,.0018)*exp2(level);
   // The working resolution is half-size, so keep the original sample footprint.
   for(int i=0;i<6;i++){
     float a=(float(i)+.25)*1.04719755;
     c+=texture2D(glow,vUv+r*vec2(sin(a),cos(a)),level-1.).rgb;
   }
   return c/6.;
 }
 void main(){
   vec3 h=blur(1.)*.23+blur(3.)*.27+blur(5.)*.32+blur(6.)*.25;
   gl_FragColor=vec4(h,1.);
 }`,{glow:lightRT.texture});
const post=pass(finalScene,`
 varying vec2 vUv;uniform sampler2D src,glow;uniform float amount,vig,flash;
 void main(){
 vec3 c=texture2D(src,vUv).rgb;
 if(amount>0.)c+=texture2D(glow,vUv).rgb*amount;
 float r=length(vUv-.5);c*=1.-vig*smoothstep(.25,.74,r);
 c+=flash*vec3(.64,.82,1.);
 float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
 gl_FragColor=vec4(c+noise*.013,1.);}`,{src:targetRT.texture,glow:haloRT.texture,amount:1,vig:.49,flash:0});
function decode(b64){
 let s=atob(b64),bytes=new Uint8Array(s.length);for(let i=0;i<s.length;i++)bytes[i]=s.charCodeAt(i);return bytes
}
function hull(model){
 const view=new DataView(decode(model.vertices).buffer),count=view.byteLength/10;
 const positions=new Float32Array(count*3),normals=new Float32Array(count*3),colors=new Uint8Array(count*3),ids=new Uint8Array(count);
 for(let i=0;i<count;i++){
  const id=ids[i]=view.getUint8(i*10+9);
  for(let j=0;j<3;j++){
   positions[i*3+j]=view.getInt16(i*10+j*2,true)/3000;
   normals[i*3+j]=view.getInt8(i*10+6+j)/126;
   colors[i*3+j]=parseInt(paints[id].slice(2*j,2*j+2),16)
  }
 }
 const g=new THREE.BufferGeometry();
 g.setIndex(new THREE.BufferAttribute(new Uint16Array(decode(model.indices).buffer),1));
 model.triangles=g.index.count/3;
 g.setAttribute('position',new THREE.BufferAttribute(positions,3));g.setAttribute('normal',new THREE.BufferAttribute(normals,3));
 g.setAttribute('tone',new THREE.BufferAttribute(colors,3,true));g.setAttribute('idx',new THREE.BufferAttribute(ids,1));
 g.computeBoundingBox();g.computeBoundingSphere();
 return g;
}
const hullMat=shader(`
 attribute vec3 tone;attribute float idx;varying vec3 rgb,N,local,wp;varying float id;
 void main(){local=position;rgb=tone;id=idx;vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;N=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}`,`
 uniform float clock,ambient,cold,power,shadowing,flareRim,incidence,arrive;varying vec3 rgb,N,local,wp;varying float id;
 void main(){
 vec3 v=normalize(cameraPosition-wp);vec3 sun=normalize(mix(vec3(-.53,.5,-.7),vec3(.9*sin(incidence),.55*cos(incidence),-.83+1.72*arrive),power));
 vec3 amber=mix(vec3(1.21,.77,.388),vec3(.45,.68,1.),cold);
 float diff=max(0.,dot(N,sun));float rim=pow(1.-max(0.,dot(v,N)),3.);
 vec3 panel=vec3(.118,.158,.225)+vec3(.166,.219,.302)*max(0.,N.y)+vec3(.036,.10,.21)*max(0.,N.z);
 float d=max(dot(N,normalize(vec3(1.,.27,-.03))),0.);
 vec3 col=rgb*(diff*amber*ambient*.84+panel*.79+d*vec3(.31,.32,.40));
 float spec=pow(max(dot(N,normalize(sun+v)),0.),30.);
 col+=amber*spec*.32+rim*(.068+diff*.34)*amber;
 float ao=1.-.38*smoothstep(0.,.6,1.-abs(local.y))*smoothstep(1.,3.,abs(local.x));
 col*=ao*.87;
 // Rim and grazing illumination move from bow to stern during the crossing.
 col*=1.-.78*shadowing;
 col+=amber*(.05+.27*rim)*diff*power;
 col+=flareRim*(vec3(.31,.63,1.)*(.1+.62*rim+.32*diff)+.3*rgb*spec);
 col+=power*vec3(.13,.23,.45)*max(0.,dot(-sun,N))*rim;
 if(id>5.5&&id<13.5&&abs(id-10.)>.1){
   col=rgb*(id>10.5?(.62+.78*pow(max(0.,cos(clock*3.7)),24.)):1.32);
 }
 gl_FragColor=vec4(col,1.);
 }`,{clock:0,ambient:1,cold:0,power:0,shadowing:0,flareRim:0,incidence:0,arrive:0});
const addBlend={blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,side:THREE.DoubleSide};
const plumeMat=shader(`
 attribute vec3 jet;attribute float scale;varying vec2 v;uniform float power;
 void main(){
 vec4 a=modelViewMatrix*vec4(jet,1.);
 vec4 tip=modelViewMatrix*vec4(jet+vec3(0.,0.,scale*12.),1.);
 vec2 along=normalize(tip.xy*abs(a.z)-a.xy*abs(tip.z)+vec2(.0001,-.0001));
 vec2 perp=vec2(-along.y,along.x);
 v=position.xy;
 float k=(1.+.85*power)*clamp(length(tip.xy-a.xy)/scale*.147,.58,1.8);
 a.xy+=scale*(v.x*perp+along*v.y*k);
 a.z+=scale*.18;gl_Position=projectionMatrix*a;
 }`,`
 varying vec2 v;uniform float t,power;
 void main(){
 float x=abs(v.x),y=v.y;float r=length(v);
 float hot=exp(-r*r*1.95);
 float jet=exp(-x*x*(1.38+y*.24)-max(0.,y)*.35)*smoothstep(-.3,.23,y);
 float thin=exp(-x*x*12.-max(0.,y)*.48)*smoothstep(-.1,.21,y);
 float light=exp(-r*.81)*.62+jet*(.76+.084*sin(y*6.-t*33.));
 float flare=exp(-x*.38-abs(y)*12.)*.67;
 vec3 c=vec3(.018,.19,.83)*light+vec3(.02,.46,1.)*(.41*jet+flare)+vec3(.28,.68,1.)*(hot+thin*.63);
 gl_FragColor=vec4(c*(1.-smoothstep(6.,12.,y))*(1.-smoothstep(3.6,5.,x)),1.);}`,{power:0,t:0},addBlend);
function exhaust(engines){
 let p=[],j=[],s=[];for(let [x,y,z,r] of engines)for(let [a,b] of [[-5,-4],[5,-4],[5,12],[-5,-4],[5,12],[-5,12]]){
   p.push(a,b,0);j.push(x,y,z+r*.11);s.push(r)
 }
 let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('jet',new THREE.Float32BufferAttribute(j,3));g.setAttribute('scale',new THREE.Float32BufferAttribute(s,1));return g;
}
const ships=[],bodies=[];
const labels=fleetModels.map(m=>m.name),scales=fleetModels.map(m=>m.scale);
for(const [i,model] of fleetModels.entries()){
 const o=new THREE.Group(),m=new THREE.Mesh(hull(model),hullMat),fl=new THREE.Mesh(exhaust(model.ports),plumeMat);
 fl.frustumCulled=false;
 o.add(m,fl);m.userData.i=i;o.scale.setScalar(model.scale);world.add(o);
 bodies.push(m);ships.push({o,model,bound:model.radius*model.scale,v:vec(),rest:vec(),target:vec(),goal:vec()});
}
/*spacing*/
const flecks=new THREE.BufferGeometry(),dustPts=[];
for(let i=0;i<1850;i++){
 let a=TAU*random(),rad=3+random()*70,x=Math.sin(a)*rad,y=Math.cos(a)*rad,z=random()*136;
 dustPts.push(x,y,z, x,y,z)
}
flecks.setAttribute('position',new THREE.Float32BufferAttribute(dustPts,3));
flecks.setAttribute('tip',new THREE.Float32BufferAttribute(dustPts.map((v,i)=>i%2).slice(0,dustPts.length/3),1));
const dust=new THREE.LineSegments(flecks,shader(`
 attribute float tip;uniform float motion,streak; varying float l;
 void main(){
 vec3 p=position; p.z=mod(p.z+motion,136.)-104.;
 l=(1.-tip)*(.3+.7*fract(position.y*20.))*smoothstep(-100.,-34.,p.z)*(1.-smoothstep(9.,31.,p.z));
 p.z+=tip*streak;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 `varying float l;uniform float intensity;void main(){gl_FragColor=vec4(.56,.79,1.,l*intensity);}`,
 {motion:0,streak:1,intensity:.4},addBlend));dust.frustumCulled=false;world.add(dust);
function arrange(i,t,a){
 const j=(i-1)>>1,side=i%2?-1:1;
 const sets=[
 [[10,-.78,-7.1],[21,-.8,-6],[15,.13,-19],[6.7,.14,-27]],
 [[9,.7,-1],[17,.2,-1],[10,5,-17],[3.8,5,-17]],
 [[6.7,-1,-10],[12.2,0,-21],[9,4,-33],[3.2,3,-44]],
 [[7,3,-5],[12,-2,-14],[7,-4,-26],[4,5,-32]]];
 if(i===0)return ships[0].goal.set(helm.x,helm.y,-helm.boost*3);
 let [x,y,z]=sets[ui.form][j];
 const tide=clamp(Math.log10(1+a.tide*7000)/3)*(a.end?0:1);
 // Leading ships descend first. Stagger depth without stretching the hull meshes.
 const dive=ramp(66-j*1.36,77.9-j*.76,t)*(1-ramp(79+j*.27,87,t));
 z-=dive*(5+j*3.8);
 y+=dive*(.68+.39*j);x*=1.-.21*dive;
 const reverse=reverseShot(t);
 z*=1-1.62*reverse;
 y+=reverse*(j>1?3.3:-.6)+Math.sin(reverse*PI)*[.86,-1.55,2.5,4.45][j];
 const portrait=ramp(.96,.47,aspect);
 let sc=Math.max(.56,Math.min(1,aspect*.84));
 if(j===1)sc*=1-.19*portrait;
 if(j===0){y+=1.94*portrait;z-=3*portrait}
 if(j===2)y+=2.82*portrait;
 if(j===3)y+=3.41*portrait;
 return ships[i].goal.set(side*(x*sc*(1-.094*tide)+.64*Math.sin(.34*t+i))+.43*helm.x,
 y+.40*Math.sin(.61*t+1.79*i)+helm.y*.44+(j%2?.62:-.34)*side,
 z*(1+.19*tide)+side*1.28+Math.sin(.36*t+i)*1.82);
}
function fly(t,a,dt,init){
 let steerX=ui.manual?clamp((+keys.has('KeyD'))-(+keys.has('KeyA'))+stick.x,-1,1):0;
 let steerY=ui.manual?clamp((+keys.has('KeyW'))-(+keys.has('KeyS'))+stick.y,-1,1):0;
 let boost=ui.manual&&(keys.has('ShiftLeft')||keys.has('ShiftRight')||keys.has('boost'));
 let step=Math.min(.12,dt);
 helm.boost=mix(helm.boost,+boost,1-Math.exp(-step*4));
 helm.vx+=(steerX*19-helm.vx*3-helm.x*(ui.manual?1.56:8))*step;
 helm.vy+=(steerY*13-helm.vy*3-helm.y*(ui.manual?1.7:8))*step;
 helm.x=clamp(helm.x+helm.vx*step,-6,6);helm.y=clamp(helm.y+helm.vy*step,-3.8,4);
 for(let i=0;i<9;i++)arrange(i,t,a);
 coordinateMotion(dt,init);
 for(let i=0;i<9;i++){
   const {o,v,rest}=ships[i];
   o.position.copy(rest);
   o.rotation.set((i?.04:.052)+.022*Math.sin(.55*t+i)+.019*helm.vy,
     (i?-.006*rest.x:0)+.024*Math.sin(t*.21+i)-.023*helm.vx,
     -.035+.054*Math.sin(.31*t+i*1.62)-.012*clamp(v.x,-8,8)-.039*helm.vx-.106*Math.sin(a.p*1.8)*a.frac+.15*Math.sin(.57*t+.6*i)*a.plunge*(1-ramp(96,104,t)),'YXZ');
   o.visible=!(ui.cam===1&&ui.id===i);
 }
}
function resizeScene(){
 W=innerWidth;H=innerHeight;aspect=W/H;
 const density=ui.quality||ui.auto;
 const budget=ui.quality===1?8294400:3150000;
 const ratio=Math.min(2,devicePixelRatio,Math.sqrt(budget/W/H),maxTex/Math.max(W,H))*density;
 const samples=renderer.capabilities.isWebGL2&&density>.9?4:0;
 setBufferSize(Math.max(1,Math.round(W*ratio)),Math.max(1,Math.round(H*ratio)),samples);
 cam.aspect=aspect;
 ships.forEach((s,i)=>{s.o.scale.setScalar(scales[i]*(1-(i?.25:.09)*ramp(.96,.47,aspect)));s.bound=s.o.scale.x*s.model.radius});
}
function defaultScale(){
 return softDevice?clamp(Math.sqrt(123000/Math.min(3150000,innerWidth*innerHeight*Math.min(2,devicePixelRatio)**2)),.175,.8):1
}
ui.auto=defaultScale();
resizeScene();
// The eye travels on a sphere about the tracked vessel. A neighbouring safety
// sphere cuts a circular cap out of it. Move the eye to the edge of that cap,
// preserving the requested zoom, then rotate the viewing frame with it.
// Hull gap >= .64, while 2 x .27 < .64, so the caps cannot overlap.
const sight=vec(),toBody=vec(),sidestep=vec(),oldSide=vec(),normal=vec(),safeEye=vec();
const eyeRotation=new THREE.Quaternion();
let blocker=-1,eyeDeflection=0;
function protectEye(index,init){
 const ref=ships[index],origin=ref.o.position;
 sight.subVectors(cam.position,origin);
 const length=sight.length(),D=Math.max(ref.bound+.27,length);
 if(length<1e-6)sight.set(0,0,1);else sight.multiplyScalar(1/length);
 if(D!==length)cam.position.copy(origin).addScaledVector(sight,D);
 let contact=-1;eyeDeflection=0;
 for(let i=0;i<ships.length;i++){
   if(index===i)continue;
   const s=ships[i],R=s.bound+.27;
   if(cam.position.distanceToSquared(s.o.position)>=R*R)continue;
   const L=toBody.subVectors(s.o.position,origin).length();
   normal.copy(toBody).multiplyScalar(1/L);
   const cosA=clamp((D*D+L*L-R*R)/(2*D*L),-1,1);
   const sinA=Math.sqrt(Math.max(0,1-cosA*cosA));
   sidestep.copy(sight).addScaledVector(normal,-normal.dot(sight));
   const sideLen=sidestep.length();
   // At exact alignment, continue around the last tangent instead of flipping.
   if(sideLen>1e-6)sidestep.multiplyScalar(1/sideLen);
   else sidestep.set(0,Math.abs(normal.y)>.9?0:1,Math.abs(normal.y)>.9?1:0).projectOnPlane(normal).normalize();
   if(!init&&blocker===i){
     oldSide.projectOnPlane(normal).normalize();
     const gap=Math.atan2(toBody.crossVectors(oldSide,sidestep).dot(normal),oldSide.dot(sidestep));
     const step=.18+PI*ramp(.22,.97,sideLen/Math.max(1e-5,sinA));
     if(Math.abs(gap)>step)sidestep.copy(oldSide).applyAxisAngle(normal,Math.sign(gap)*step)
   }
   contact=i;oldSide.copy(sidestep);
   safeEye.copy(normal).multiplyScalar(cosA).addScaledVector(sidestep,sinA);
   eyeDeflection=Math.acos(clamp(safeEye.dot(sight),-1,1));
   cam.position.copy(origin).addScaledVector(safeEye,D);
   cam.quaternion.premultiply(eyeRotation.setFromUnitVectors(sight,safeEye));
   break
 }
 blocker=contact;
}
function draw(t,a,dt,init=false){
 fly(t,a,dt,init);
 const bridge=ui.cam===1,free=ui.cam===2,warp=a.bridge,wt=ramp(83,92.5,t),pan=Math.sin(t*.161);
 const narrow=ramp(1.1,.45,aspect);
 let yaw=ui.yaw+(free?ui.roam:(bridge?0:swing(t))+.032*Math.sin(t*.116)),pitch=ui.pitch;
 let roll=.01*pan-.019*Math.sin(a.p*1.9)-.032*helm.vx;
 const inward=a.capture*(1-ramp(78,84,t)),down=ramp(59,77.8,t)*(1-ramp(81,88,t));
 const exitView=reverseShot(t), turn=ramp(87,96.4,t);
 if(!free)roll+=.092*Math.sin(PI*inward)+.133*Math.sin(turn*TAU)+.068*warp*Math.sin(t*.61);
 const zoom=ui.zoom,player=ships[0].o;
 if(bridge){
  let ship=ships[ui.id].o;
  cam.position.copy(ship.position).add(vec(...ships[ui.id].model.eye).multiplyScalar(ship.scale.x).applyQuaternion(ship.quaternion));
  cam.rotation.set(pitch+ship.rotation.x*.5-.036,yaw+ship.rotation.y,ship.rotation.z*.52+roll*.67,'YXZ');
  cam.fov=(63+9*down+7*warp+6*a.crest)/zoom;
 }else{
   let dist=(free?Math.max(9,ships[ui.id].bound*3.58):28.7+5*exitView+3.2*down+11*Math.sin(PI*turn)-3*warp)*(1+narrow*.44)/zoom;
   let elevation=clamp(.392+pitch+.022*Math.cos(.23*t)+(free?.091:-.19*down-.092*warp+.155*Math.sin(PI*turn)),-1.37,1.39);
   let focus=free?ships[ui.id].o:player;
   cam.position.set(Math.sin(yaw)*Math.cos(elevation),Math.sin(elevation),Math.cos(yaw)*Math.cos(elevation)).multiplyScalar(dist);
   cam.position.addScaledVector(focus.position,free?1:.58);
   cam.rotation.set(-elevation+(free?.05:.179+.018*narrow-.055*down-.05*warp)+.01*helm.vy,yaw-.015*helm.vx,roll,'YXZ');
   cam.fov=free?55:51.5+2*pan+13*warp+11*down+6*narrow+helm.boost*3+6*a.crest;
 }
 if(!bridge)protectEye(free?ui.id:0,init);else blocker=-1;
 cam.updateProjectionMatrix();cam.updateMatrixWorld();
 const u=skyU;
 u.basis.value.setFromMatrix4(cam.matrixWorld);
 prepareOptics(ui.quality||ui.auto);
 u.spin.value=cfg.spin;u.orbitAngle.value=a.p;u.warp.value=warp;u.t.value=t;u.aspect.value=aspect;u.fov.value=2*Math.tan(cam.fov*PI/360);
 u.rot.value=.119+.029*Math.sin(.09*t)+.19*Math.sin(a.p*1.52)+.072*a.p+.57*inward-.23*exitView;
 u.capture.value=inward;
 u.plunge.value=a.plunge*(1-ramp(79,83,t));
 u.dark.value=a.dark;u.crest.value=a.crest;
 u.phase.value=t*.65+a.p*2;u.whiteOut.value=wt;
 // The camera orbits during the fully enclosed interval. No camera cut at ejection.
 u.turn.value=!bridge&&t>86?1:0;
 u.dest.value=bridge?ramp(100,113,t):ramp(115,127,t);u.flare.value=0;
 const native=2.598/(a.x+3.65), lensSize=native/(1+.50*Math.max(0,native-.30));
 const incomingSize=lensSize-.069*ramp(5.8,1.25,a.x)+.39*ramp(72,82,t);
 const emergingSize= .79-.345*ramp(94,102,t)-.19*ramp(100,110,t)-.117*ramp(108,127,t);
 const size=mix(incomingSize,emergingSize,ramp(83,90,t));
 u.radius.value=Math.min(.954,size*(1-.28*narrow)*(bridge?1.16:1));
 u.target.value.set(.02+.019*Math.sin(.16*t)+.056*Math.sin(a.p*1.62),bridge?.028:(-.099+.017*Math.sin(.21*t)+.07*a.frac));
 u.deflect.value=ui.lensing;u.shine.value=ui.light;u.clouds.value=ui.clouds;
 const hc=hullMat.uniforms;
 hc.ambient.value=1+.44*a.frac;hc.clock.value=t;hc.cold.value=ramp(77.5,86.5,t);
 hc.power.value=ramp(56,77,t)*(1-ramp(112,132,t));hc.shadowing.value=a.dark;
 hc.flareRim.value=.62*a.crest;hc.incidence.value=t*.42+1.23*a.p;hc.arrive.value=wt;
 plumeMat.uniforms.t.value=t;plumeMat.uniforms.power.value=helm.boost+warp*.48+a.frac*.22;
 dust.visible=ui.flow;dust.material.uniforms.motion.value=4*t+18*a.p+clamp(t-74,0,26)*45;
 dust.material.uniforms.streak.value=.46+.84*a.frac+warp*11+helm.boost*3;
 dust.material.uniforms.intensity.value=(.44+warp*.27)*(1-.88*a.dark);
 post.amount.value=ui.bloom?.59:0;post.flash.value=a.flash;
 renderer.setRenderTarget(targetRT);renderer.clear();renderer.render(world,cam);
 if(ui.bloom){renderer.setRenderTarget(lightRT);renderer.render(bright,ortho);renderer.setRenderTarget(haloRT);renderer.render(lights,ortho)}
 renderer.setRenderTarget(null);renderer.render(finalScene,ortho);
 frame++;
}

function setBufferSize(w,h,samples){
 if(targetRT.samples!==samples){targetRT.samples=samples;targetRT.dispose()}
 if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false);
 targetRT.setSize(w,h);
 lightRT.setSize(Math.ceil(w*.5),Math.ceil(h*.5));
 haloRT.setSize(lightRT.width,lightRT.height)
}
