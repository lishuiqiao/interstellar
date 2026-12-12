'use strict';
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
/*OLD_ROUTINE*/
/*NEW_ROUTINE*/
const count=999,angles=1024;
const indices=Array.from({length:count},(_,i)=>((337*i+43)%count)/1000);
let changed=0,maxOffset=0,worst=0,hash=0,sum=0;
for(let s=0;s<count;s++){
 const a=before(s/1000),b=after(s/1000);
 maxOffset=Math.max(maxOffset,Math.abs(a.offset-b.offset));
 for(let k=0;k<angles;k++){
  const v=a.values[k*4]*256+a.values[k*4+1],w=b.values[k*4]*256+b.values[k*4+1];
  if(v!==w)changed++;
  hash=(Math.imul(hash,31)+w)|0;
  worst=Math.max(worst,Math.abs(v-w));
 }
 if(s%100===0)postMessage({progress:(s+1)/count/6,checking:s+1})
}
function measure(fn){
 const start=performance.now();
 for(let i=0;i<count;i++){
  const curve=fn(indices[i]);
  sum+=curve.values[(i*47%angles)*4]+curve.offset
 }
 return (performance.now()-start)*1000/count
}
const slow=[],quick=[];
for(let i=0;i<5;i++){
 postMessage({progress:(i+1)/6,pair:i+1});
 if(i%2){quick.push(measure(after));slow.push(measure(before))}
 else{slow.push(measure(before));quick.push(measure(after))}
}
const median=x=>x.slice().sort((a,b)=>a-b)[2];
postMessage({progress:1,done:true,result:{slow,quick,factor:median(slow)/median(quick),hash,changed,worst,maxOffset,sum,samples:count*angles}});
