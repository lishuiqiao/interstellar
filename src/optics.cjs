// Build invariant parts of the optical transfer function once. No bitmaps or scene frames.
const fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'reference.js'),'utf8');
const {buf,w,H}=new Function('const PI=Math.PI,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));'+src+';return transfer()')();
const angle=Buffer.alloc(2*w), echo=Buffer.alloc(64*172*2);
for(let i=0;i<w;i++){
 angle[2*i]=buf[4*i+2];angle[2*i+1]=buf[4*i+3]
}
// Third image uses only [2 pi, 3 pi]. Keep guard texels around all emissive samples.
for(let y=340;y<H;y++)for(let i=0;i<w;i++){
 const k=4*(y*w+i),u=(buf[k]*256+buf[k+1])/65535;
 const start=1113-Math.floor((y-340)/2);
 if(i<start||i>=start+64){
   if((i<start&&u<=.45)||(i>=start+64&&u>=.043))throw Error('echo outside optical domain '+i+' '+y+' '+u);
   continue
 }
 const off=2*((y-340)*64+i-start);
 echo[off]=buf[k];echo[off+1]=buf[k+1]
}
// For each bilinear cell that can contribute to a visible sample, require
// that all four taps survived the skewed strip. Nonluminous exterior cells
// must remain entirely on the same side of the emitting interval.
const kept=(i,y)=>echo.readUInt16BE(2*((y-340)*64+Math.max(0,Math.min(63,i-1113+Math.floor((y-340)/2)))));
let checked=0,active=0;
for(let y=340;y<H-1;y++)for(let i=0;i<w-1;i++){
 let lo=65535,hi=0,dlo=65535,dhi=0,diff=0;
 for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){
  const k=4*((y+dy)*w+i+dx),a=buf[k]*256+buf[k+1],b=kept(i+dx,y+dy);
  lo=Math.min(lo,a);hi=Math.max(hi,a);dlo=Math.min(dlo,b);dhi=Math.max(dhi,b);diff|=a^b
 }
 if((lo<=.45*65535&&hi>=.043*65535)||(dlo<=.45*65535&&dhi>=.043*65535)){
  if(diff)throw Error('Non-identical interpolation at '+i+','+y);
  active++
 }
 checked++
}
console.log('Third-image cells',checked,'potentially luminous',active);
fs.writeFileSync(path.join(__dirname,'optics.js'),'// Offline constants from optics.cjs. Unsigned big-endian normalized pairs.\nconst escape16="'+angle.toString('base64')+'", echo16="'+echo.toString('base64')+'";\n');
console.log('Optical constants',angle.length+echo.length,'bytes (original',buf.length,')');
