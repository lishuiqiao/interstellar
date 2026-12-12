'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const run=new Function('assert',read('physics.js')+'\n'+read('convergence.js')+`
const original={...cfg};
cfg.spin=0;cfg.h=0;
const radial=referenceTime();
const exact=2/3*(X0**1.5-1);
const analytic=Math.abs(radial.s-exact);
assert(analytic<1e-12);
const defaultTime=rs()/C;
let solved=0,maxDelta=0,maxDiff=0,slowest=0;
for(const chi of [0,.001,.01,.35,.6,.75,.9,.975,.993,.998]){
 cfg.spin=chi;
 for(const h of [.05,.32,.95,Math.min(1.45,capture()-.02),Math.floor((capture()-.012)*100)/100]){
   cfg.h=h;const cache=convergenceTest(),{ref,rows}=cache;
   assert.equal(cache,convergenceTest());
   assert(ref.s>0&&ref.delta<2e-11);
   maxDelta=Math.max(maxDelta,ref.delta);slowest=Math.max(slowest,ref.n);
   for(const r of rows){
     const check=integrate(h,1/r.n);
     assert.equal(r.s,check.s);assert.equal(r.residual,check.maxE);
     assert(Number.isFinite(r.diff)&&Number.isFinite(r.s));solved++
   }
   maxDiff=Math.max(maxDiff,rows[5].diff)
 }
}
assert(maxDiff<1e-8);
Object.assign(cfg,original);
const example=convergenceTest(),s=example.ref.s;
assert.equal(example.rows.length,6);
console.log({analytic,solved,maxDelta,maxDiff,slowest,seconds:s*defaultTime,defaultProperTimeErrorSeconds:example.rows[2].diff*defaultTime});
console.table(example.rows);
`);
run(assert)
