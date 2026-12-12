// Bodies are enclosed by spheres about their local origins. The radius is the
// farthest Blender vertex rounded up, with a small reserve for quantization.
// A rotating convex polygon cannot leave that sphere. Exhaust has no solid geometry.
const clearance=.64, motionReserve=.015;
const pairList=[];
for(let i=0;i<8;i++)for(let j=i+1;j<9;j++)pairList.push({i,j,n:new THREE.Vector3()});
const rel=new THREE.Vector3();
const margin=(i,j)=>ships[i].bound+ships[j].bound+clearance;
let safeGap=Infinity,sweptGap=Infinity,minPair=[0,1];
function distanceReport(initial){
 safeGap=sweptGap=Infinity;
 for(const pair of pairList){
   const {i,j}=pair,a=ships[i],b=ships[j];
   const bound=a.bound+b.bound;
   const gap=a.rest.distanceTo(b.rest)-bound;
   if(gap<safeGap){safeGap=gap;minPair=[i,j]}
   if(!initial){
     const r=rel.subVectors(b.o.position,a.o.position);
     const v=pair.n.subVectors(b.rest,a.rest).sub(r);
     const t=clamp(-r.dot(v)/Math.max(1e-16,v.lengthSq()));
     sweptGap=Math.min(sweptGap,r.addScaledVector(v,t).length()-bound)
   }
 }
 if(initial)sweptGap=safeGap;
}
// A seek has no intermediate frames. Directly project the new formation into a
// feasible configuration, then certify it by a common dilation if necessary.
function placeStatic(){
 for(const ship of ships){ship.rest.copy(ship.goal);ship.v.setScalar(0)}
 for(let k=0;k<48;k++){
  let settled=true;
  for(const {i,j,n} of pairList){
   const p=ships[i].rest,q=ships[j].rest;
   n.subVectors(q,p);const d=n.length(),m=margin(i,j)+.065;
   if(d>=m-1e-7)continue;
   if(d<1e-8)n.set(.41,1.,-.39).normalize();else n.multiplyScalar(1/d);
   const h=i?.5:0;
   p.addScaledVector(n,-h*(m-d));q.addScaledVector(n,(1-h)*(m-d));settled=false
  }
  if(settled)break
 }
 let scale=1;
 for(const {i,j} of pairList)scale=Math.max(scale,(margin(i,j)+.02)/ships[i].rest.distanceTo(ships[j].rest));
 const pivot=ships[0].rest;
 if(scale>1)for(let i=1;i<9;i++){
  if(!isFinite(scale))ships[i].rest.copy(pivot).addScaledVector(rel.set(i,0,0),20);
  else ships[i].rest.sub(pivot).multiplyScalar(scale).add(pivot)
 }
 distanceReport(true)
}
function coordinateMotion(dt,init){
 if(init){placeStatic();return}
 if(dt<=0){distanceReport(false);return}
 // Build one separating plane per pair at the previous accepted frame.
 for(const pair of pairList){
   const {i,j,n}=pair;
   pair.d=n.subVectors(ships[j].o.position,ships[i].o.position).length();
   n.multiplyScalar(1/pair.d);pair.m=margin(i,j);
 }
 const count=Math.ceil(dt/.02),h=dt/count;
 for(let step=0;step<count;step++){
   for(let i=0;i<9;i++){
     let {goal,rest,v,target}=ships[i];
     if(!i){v.subVectors(goal,rest).multiplyScalar(1/((count-step)*h));continue}
     target.subVectors(goal,rest).multiplyScalar(7.15).addScaledVector(v,-4.53);
     v.addScaledVector(target,h).clampLength(0,28)
   }
   // Anticipate converging courses and ease off before a hard constraint activates.
   for(const {i,j,n,m} of pairList){
     const a=ships[i],b=ships[j],gap=rel.subVectors(b.rest,a.rest).dot(n)-m;
     if(gap>7)continue;
     const closing=rel.subVectors(a.v,b.v).dot(n);
     const k=clamp(1-gap/5),f=h*k*k*Math.max(0,3.3*(1.75-gap)+4*closing);
     if(i)a.v.addScaledVector(n,-.5*f);b.v.addScaledVector(n,i?.5*f:f)
   }
   for(const ship of ships)ship.rest.addScaledVector(ship.v,h)
 }
 // Project both endpoints to the safe side of the planes. By linearity every
 // point between displayed frames has a separating axis, even with a long frame.
 for(let k=0;k<32;k++){
   let fixed=true;
   for(const {i,j,n,m} of pairList){
     const a=ships[i],b=ships[j];
     const deficit=m+motionReserve-rel.subVectors(b.rest,a.rest).dot(n);
     if(deficit<1e-7)continue;
     const w=i?.5:0;
     a.rest.addScaledVector(n,-w*deficit);b.rest.addScaledVector(n,(1-w)*deficit);
     const c=Math.max(0,rel.subVectors(a.v,b.v).dot(n));
     a.v.addScaledVector(n,-w*c);b.v.addScaledVector(n,(1-w)*c);
     fixed=false;
   }
   if(fixed)break
 }
 // If constraints compete, shorten this frame's displacement rather than
 // accepting an unresolved pair. This fallback also covers extreme manual input.
 let fraction=1;
 for(const {i,j,n,d,m} of pairList){
   const d1=rel.subVectors(ships[j].rest,ships[i].rest).dot(n);
   if(d1<m)fraction=Math.min(fraction,clamp((d-m)/(d-d1))*.999);
 }
 if(fraction<1)for(const s of ships){s.rest.lerp(s.o.position,1-fraction);s.v.multiplyScalar(fraction)}
 distanceReport(false)
}
