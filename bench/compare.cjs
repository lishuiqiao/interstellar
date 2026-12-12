const sharp=require(process.env.SHARP||'sharp'),fs=require('node:fs');
const [b='final',a='base']=process.argv.slice(2);
const path=x=>'work/render-'+x+'/';
function metrics(d,e,w,h){
 const n=d.length;let m=0,r=0,f=0,s=0,p=0;
 for(let i=0;i<n;i++){const d0=Math.abs(d[i]-e[i]);m+=d0;r+=d0*d0;f+=d0>20;p=Math.max(p,d0)}
 let count=0;
 for(let y=0;y<=h-8;y+=8)for(let x=0;x<=w-8;x+=8){
  let a=0,b=0,a2=0,b2=0,ab=0;
  for(let j=y;j<y+8;j++)for(let i=x;i<x+8;i++){
   const t=(j*w+i)*3,u=d[t]*.2126+d[t+1]*.7152+d[t+2]*.0722,v=e[t]*.2126+e[t+1]*.7152+e[t+2]*.0722;
   a+=u;b+=v;a2+=u*u;b2+=v*v;ab+=u*v
  }
  a/=64;b/=64;a2=a2/64-a*a;b2=b2/64-b*b;ab=ab/64-a*b;
  s+=((2*a*b+6.5025)*(2*ab+58.5225))/((a*a+b*b+6.5025)*(a2+b2+58.5225));count++
 }
 const fmt=(x,k)=>+x.toFixed(k);
 return {mad:fmt(m/n,4),rms:fmt(Math.sqrt(r/n),3),max:p,over20pct:fmt(100*f/n,3),PSNR:fmt(10*Math.log10(255**2*n/(r||1)),2),SSIM:fmt(s/count,6)}
}
(async()=>{
 let report=[];
 for(const f of fs.readdirSync(path(b))){
  if(!fs.existsSync(path(a)+f))continue;
  let images=await Promise.all([a,b].map(k=>sharp(path(k)+f).removeAlpha().raw().toBuffer({resolveWithObject:true})));
  let {width:w,height:h}=images[0].info;
  if(w!==images[1].info.width||h!==images[1].info.height)throw Error('Resolution mismatch');
  let rec=metrics(images[0].data,images[1].data,w,h);
  report.push({frame:f,...rec})
 }
 console.table(report);
 const reference=JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'differences-base-final.json'),'utf8'));
 const pairs=reference.map(t=>[t,report.find(r=>r.frame===t.frame)]).filter(([a,b])=>b);
 if(pairs.length)console.log('Matched scenes',pairs.length,'minimum SSIM',Math.min(...pairs.map(p=>p[1].SSIM)),'largest difference vs report',Math.max(...pairs.map(([a,b])=>Math.abs(a.SSIM-b.SSIM))).toFixed(6));
 
 fs.writeFileSync('work/differences-'+a+'-'+b+'.json',JSON.stringify(report,null,2));
})();
