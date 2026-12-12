const assert=require('node:assert/strict');
const tests=[];
for(let spin of [0,.6,.9,.998]){
 cfg.spin=spin;
 for(let h of [.05,1,Math.min(1.45,capture()-.02),capture()-.013]){
   const results=[];
   for(let n of [8,16,32,64,128,256]){
   cfg.h=h;cfg.step=1/n;
   orbit=integrate();let p=orbit.path;
   assert(Math.abs(p[p.length-1].x-horizon())<1e-10);
   assert(p.every((a,i)=>Number.isFinite(a.p)&&Number.isFinite(a.x)&&a.u<0&&(!i||a.x<p[i-1].x)));
   for(let i=0;i<=150;i+=.5){
     let a=state(i);assert([a.g,a.tide,a.tau,a.beta].every(Number.isFinite)&&a.beta<=1&&a.tide>0)
   }
   results.push({n,s:orbit.s,p:orbit.phi,err:orbit.err,res:orbit.maxE})
   }
   if(spin===.6&&h===1.45)console.table(results);
   tests.push({spin,h,ratio:Math.abs((results[1].s-results[2].s)/(results[2].s-results[3].s)),diff:Math.abs(results[2].s-results[5].s),raderr:results[2].err,res:results[2].res})
 }
}
console.table(tests);
cfg.spin=0;cfg.h=0;cfg.step=1/128;
orbit=integrate();
const exact=2/3*(X0**1.5-1);console.log('Radial analytic check',exact,orbit.s,Math.abs(orbit.s-exact));
assert(Math.abs(orbit.s-exact)<1e-9);
console.log('All trajectories and stages finite');
