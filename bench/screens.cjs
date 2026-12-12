const {chromium}=require(process.env.PLAYWRIGHT||'playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const url=pathToFileURL(path.resolve('outputs/Horizon.html')).href;
(async()=>{
 const executablePath=process.env.EDGE;
 const browser=await chromium.launch({...(executablePath?{executablePath}:{channel:'msedge'}),headless:true});
 try{
 const page=await browser.newPage({deviceScaleFactor:1});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
for(const version of ['base','final']){
 const cases=['compare',version];
 const fs=require('node:fs'),folder='work/render-'+cases[1]+'/';
 fs.mkdirSync(folder,{recursive:true});
 const src=cases[1]==='base'?pathToFileURL(path.join(__dirname,'baseline.html')).href:url;
 const shots=cases.slice(2);
 await page.setViewportSize({width:+process.env.W||1600,height:+process.env.H||900});await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto(src);
 await page.evaluate(()=>{sim.seek(4,false);document.querySelector('#settings').click();document.querySelector('#quality button:last-child').click();document.querySelector('#close').click();document.querySelector('#hide').click()});
 await page.waitForTimeout(500);let current=0;
 for(const shot of shots.length?shots:['8','63','73','97','110','117','141','88','9:2','63:1','8:0:0','8:0:998','61:0:998']){
  let [t,cam,spin,id]=shot.split(':');
  await page.evaluate(async([t,c,s,id])=>{
   if(s!=null){sim.open(1);let p=document.querySelector('#spin');p.value=+s/1e3;p.dispatchEvent(new Event('input'));document.querySelector('#close').click()}
   sim.view(+c||0,+id||0);sim.seek(+t,false);
   for(let r=0;r<3;r++)await new Promise(requestAnimationFrame);
  },[t,cam,spin,id]);
  await page.screenshot({path:folder+shot.replaceAll(':','-')+'.png'});
 }
 console.log('completed',folder);
}
if(errors.length)throw Error(errors.join(' / '));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});