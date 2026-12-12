'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const ref=new Function('const PI=Math.PI,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));'+read('reference.js')+';return {transfer,shadowProfile}')();
const sim=new Function(read('physics.js')+';return {shadowProfile}')();
const fast=sim.shadowProfile,original=ref.shadowProfile;
let worst=0,maxOffset=0,changed=0,at,hash=0;
for(let s=0;s<=998;s++){
 const a=original(s/1000),b=fast(s/1000);
 maxOffset=Math.max(maxOffset,Math.abs(a.offset-b.offset));
 for(let i=0;i<1024;i++){
   const v=a.values[4*i]*256+a.values[4*i+1],w=b.values[4*i]*256+b.values[4*i+1];
   const d=Math.abs(w-v);
   if(d>worst){worst=d;at=[s,i,v,w]}
   if(d)changed++;
   hash=(Math.imul(hash,31)+w)|0;
 }
}
console.log('Error vs bisection',{worst,maxOffset,changed,samples:999*1024,at,hash});
const order=Array.from({length:999},(_,i)=>((i*337+43)%999)/1000);
const median=a=>a.slice().sort((a,b)=>a-b)[a.length>>1];
let sum=0;
function time(fn,n){
 let begin=performance.now();
 for(let i=0;i<n;i++){
  let v=fn(order[i%999]);
  sum+=v.values[(i*47%1024)*4]+v.offset;
 }
 return 1000*(performance.now()-begin)/n
}
const slow=[],quick=[];
for(let i=0;i<5;i++){
 if(i%2){quick.push(time(fast,999));slow.push(time(original,999))}
 else{slow.push(time(original,999));quick.push(time(fast,999))}
}
console.log('Microseconds per new spin, 1024 directional samples');
console.log({original:median(slow),fast:median(quick),factor:median(slow)/median(quick),sum});
if(process.argv.includes('--json'))fs.writeFileSync(path.join(__dirname,'shadow-times.json'),JSON.stringify({slow,quick,factor:median(slow)/median(quick),worst,maxOffset,changed,hash,samples:999*1024},null,2));
assert(worst===0&&maxOffset<1e-8);
