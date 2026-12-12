// Playwright harness. Run from the project directory, e.g.
// node bench/bench.cjs base,new,new,base time retest
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {createHash,randomUUID}=require('node:crypto');
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');
const [modes='base,new',what='time',label='retest']=process.argv.slice(2);
const w=+(process.env.W||1920),h=+(process.env.H||1080),runs=+(process.env.N||5),batch=+(process.env.BATCH||24);
const slow=process.env.CPU==='1';
if(!['time','play','gpu','sky','full','camera','auto','cpu','reinit'].includes(what)||
   modes.split(',').some(x=>x!=='new'&&x!=='base')||!/^[a-zA-Z0-9_-]+$/.test(label))throw Error('Expected base,new / test name / label');
if([w,h,runs,batch].some(x=>!Number.isInteger(x)||x<1))throw Error('Use positive integers for W, H, N and BATCH');
const working=path.resolve('work');
fs.mkdirSync(working,{recursive:true});
const temp=path.join(working,'bench-'+randomUUID()+'.html');
const injection=fs.readFileSync(path.join(__dirname,'benchhook.js'),'utf8');
const sha=s=>createHash('sha256').update(s).digest('hex');
const app=async (browser,v)=>{
 const source=fs.readFileSync(v==='base'?path.join(__dirname,'baseline.html'):'outputs/Horizon.html','utf8');
 const anchor='requestAnimationFrame(loop);',index=source.lastIndexOf(anchor);
 if(index<0)throw new Error('Application initialization not found');
 const pageText=source.slice(0,index)+injection+'\n'+source.slice(index);
 fs.writeFileSync(temp,pageText);
 const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,reducedMotion:'reduce'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(m.type()==='log')console.log(m.text())});
 await page.goto(pathToFileURL(temp).href);
 if(!await page.evaluate(()=>!!window.bench))throw new Error('WebGL test unavailable');
 if(what==='time'&&!await page.evaluate(()=>!!document.querySelector('#space').getContext('webgl2')?.getExtension('EXT_disjoint_timer_query_webgl2')))
  throw new Error('GPU timer unavailable. Run gpu for synchronized wall times.');
 const data=await page.evaluate(async options=>bench(options),{w,h,what,batch,runs,slow});
 data.version=v;data.sourceHash=sha(source);data.browser=browser.version();data.errors=errors;
 await page.close();
 return data
};
(async()=>{
 const executablePath=process.env.EDGE;
 const browser=await chromium.launch({...(executablePath?{executablePath}:{channel:'msedge'}),headless:true,args:[...(slow?['--enable-unsafe-swiftshader','--use-angle=swiftshader']:[]),'--disable-background-timer-throttling','--no-first-run','--disable-features=msEdgeFirstRunExperience']});
 let results=[];
 try{
   for(const v of modes.split(',')){
     console.log('RUN',v,what,label,w,h);let result=await app(browser,v);results.push(result);
     fs.writeFileSync(path.join(working,'results-'+label+'-'+what+'.json'),JSON.stringify(results,null,2));
     if(result.errors.length){console.error(result.errors);process.exitCode=1}
   }
 }finally{await browser.close();if(fs.existsSync(temp))fs.unlinkSync(temp)}
})().catch(e=>{console.error(e);process.exitCode=1})
