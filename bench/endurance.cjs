// One continuous pass in real time at a fixed viewport, traversing all vessels and formations.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');
const {pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
(async()=>{
 const executablePath=process.env.EDGE;
 const browser=await chromium.launch({...(executablePath?{executablePath}:{channel:'msedge'}),headless:true,args:['--disable-background-timer-throttling','--no-first-run','--disable-features=msEdgeFirstRunExperience']});
 try{
  const size=[+(process.env.W||3840),+(process.env.H||2160)];
  const page=await browser.newPage({viewport:{width:size[0],height:size[1]},deviceScaleFactor:1});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  const filename=path.resolve('outputs/Horizon.html'),sourceHash=createHash('sha256').update(fs.readFileSync(filename)).digest('hex');
  await page.goto(pathToFileURL(filename).href);
  await page.evaluate(()=>{sim.seek(0,false);sim.open(2);document.querySelector('#quality button:last-child').click();document.getElementById('close').click()});
  await page.waitForTimeout(700);
  await page.keyboard.press('b');
  const results=await page.evaluate(()=>new Promise((resolve,reject)=>{
   const streams=[[0,0,0],[10,1,0],[20,1,1],[30,2,2],[40,1,2],[50,1,3],[60,1,4],[70,0,0],[80,1,5],[90,1,6],[100,0,0],[110,1,7],[120,2,8],[130,1,8],[140,0,0]];
   const nextStep=()=>document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyC',bubbles:true}));
   let warm=sim.state(),first=performance.now(),last=first,lastFrame=warm.frame,minClearance=Infinity,frame0=warm.frame,slot=0,idx=0;
   const records=[];
   const stats=sim.stats();sim.seek(0,true);
   function sample(){
    const now=performance.now(),s=sim.state();
    if(!Number.isFinite(s.sweptGap)||s.sweptGap<.64-1e-6)return reject(Error('clearance '+s.sweptGap));
    minClearance=Math.min(minClearance,s.sweptGap);
    if(s.time>=(slot+1)*10||!s.play){
     const count=s.frame-lastFrame;
     records.push({t:s.time,cam:s.cam,id:s.id,form:s.form,fps:count*1000/(now-last),stats:sim.stats(),count});
     lastFrame=s.frame;last=now;slot++;
    }
    if(!s.play)return resolve({elapsed:(now-first)*.001,frames:s.frame-frame0,end:s.time,minClearance,stats,records});
    if(idx<streams.length&&s.time>=streams[idx][0]){
     const [t,cam,id]=streams[idx];if(idx&&idx%3===0)nextStep();sim.view(cam,id);idx++;
    }
    if(now-first>190000)return reject(Error('timeline stalled'));
    requestAnimationFrame(sample)
   }
   requestAnimationFrame(sample)
  }));
  results.sourceHash=sourceHash;results.browser=browser.version();
  results.gpu=await page.evaluate(()=>{let gl=document.querySelector('#space').getContext('webgl2');let ex=gl.getExtension('WEBGL_debug_renderer_info');return ex&&gl.getParameter(ex.UNMASKED_RENDERER_WEBGL)});
  results.errors=errors;
  const prefix=path.resolve('work');fs.mkdirSync(prefix,{recursive:true});
  fs.writeFileSync(path.join(prefix,'endurance.json'),JSON.stringify(results,null,2));
  console.table(results.records.map(r=>({time:r.t.toFixed(1),cam:r.cam,id:r.id,form:r.form,fps:r.fps.toFixed(1),P95:r.stats.p95Ms.toFixed(2)})));
  console.log('Duration',results.elapsed,'total frames',results.frames,'min gap',results.minClearance,'fps',results.frames/results.elapsed);
  assert.equal(results.end,150);assert.equal(results.records.length,15);assert.deepEqual(errors,[]);
  assert.equal(new Set(results.records.filter(s=>s.cam===1).map(s=>s.id)).size,9);
  assert.equal(new Set(results.records.map(s=>s.form)).size,4);
  for(const r of results.records){assert.deepEqual(r.stats.size,size);assert.equal(r.stats.traceBuilds,results.stats.traceBuilds);assert.equal(r.stats.atmosphereBuilds,results.stats.atmosphereBuilds)}
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
