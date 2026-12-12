'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf-8');
const THREE=require('./vendor/three/build/three.min.js');
const code=read('render.js');
const span=(a,b)=>code.slice(code.indexOf(a),code.indexOf(b,code.indexOf(a)));
const run=new Function('THREE','assert',[read('physics.js'),read('mesh.js'),span('const vec=', 'let W='),span('const keys=', 'function random()'),span('function decode(', 'const hullMat='),`
const ships=fleetModels.map((model,i)=>{
 const g=hull(model),pos=g.attributes.position;
 for(let j=0;j<pos.count;j++)assert(Math.hypot(pos.getX(j),pos.getY(j),pos.getZ(j))<model.radius);
 console.log(model.name,g.index.count/3,'triangles, spherical bound',model.radius);
 return {o:new THREE.Object3D(),model,bound:model.radius*model.scale,v:vec(),rest:vec(),target:vec(),goal:vec()}
});
let aspect=1.77;
`,read('spacing.js'),span('function arrange(', 'function resizeScene()'),`
let worst=1e6,at=[],checks=0;
function test(t,dt,init=false){
 const a=state(t);
 fly(t,a,dt,init);
 for(const {o} of ships)assert(o.position.toArray().every(Number.isFinite));
 checks+=36;
 if(Math.min(safeGap,sweptGap)<worst){worst=Math.min(safeGap,sweptGap);at=[t,ui.form,minPair,aspect,dt]}
 assert(safeGap>=clearance-1e-6&&sweptGap>=clearance-1e-6);
}
const initialConfig={...cfg};
for(aspect of [1.78,.463]){
 Object.assign(cfg,initialConfig);orbit=integrate();keys.clear();
 Object.assign(helm,{x:0,y:0,vx:0,vy:0,boost:0});stick.x=stick.y=0;
 for(const s of ships)s.bound=s.model.scale*s.model.radius*(1-(s===ships[0]?.09:.25)*ramp(.96,.47,aspect));
 for(let form=0;form<4;form++){
  ui.form=form;
  for(let t=0;t<150;t+=.1)test(t,0,true);
  for(let t=0;t<150;t+=1/60)test(t,1/60,t===0);
 }
 ui.manual=true;
 for(let j=0;j<4;j++){
   cfg.spin=[0,.6,.9,.998][j];cfg.h=capture()-.015;orbit=integrate();
   for(const dt of [1/30,4/21,.35,1.4]){
     for(let t=0;t<150;t+=dt){
       ui.form=Math.floor(t*1.2+j)%4;
       stick.x=Math.sign(Math.sin(t*1.05));stick.y=Math.sign(Math.cos(t*.843));
       if(Math.sin(t*2)>0)keys.add('boost');else keys.clear();
       test(t,dt,t===0);
     }
   }
 }
 ui.manual=false;
}
console.log({checks,worst,at});
`].join('\n'));
run(THREE,assert)
