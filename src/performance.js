// Frame pacing, optional non-blocking WebGL timers and a local ring buffer.
// A frame interval includes browser presentation and VSync. GPU is the 3D pass only.
const perf=(()=>{
 const capacity=720,cols=11,rows=new Float64Array(capacity*cols);
 let count=0,windowStart=0,measureAt=0,nextProbe=0,probe=null,timer=null,gpu=NaN;
 let currentFps=0,p95=0,cpu=0,avgGPU=NaN,statsAt=0;
 const g=renderer.getContext();
 const measuring=()=>ui.diagnostics||tab===2;
 let probeIndex=-1,issued=false;
 function resetQueries(){
   probe=null;probeIndex=-1;issued=false;gpu=avgGPU=NaN;
   timer=renderer.capabilities.isWebGL2?g.getExtension('EXT_disjoint_timer_query_webgl2'):null
 }
 resetQueries();
 function begin(now){
   issued=false;
   if(!timer||now<nextProbe||(!probe&&!measuring()))return false;
   if(probe){
     if(!g.getQueryParameter(probe,g.QUERY_RESULT_AVAILABLE))return false;
     const ns=g.getQueryParameter(probe,g.QUERY_RESULT);
     const disjoint=g.getParameter(timer.GPU_DISJOINT_EXT);
     gpu=disjoint||!ns?NaN:ns*1e-6;
     if(probeIndex>=Math.max(0,count-capacity)&&probeIndex<count)rows[probeIndex%capacity*cols+5]=gpu;
     g.deleteQuery(probe);probe=null
   }
   if(!measuring())return false;
   nextProbe=now+60;
   probe=g.createQuery();if(!probe)return false;
   g.beginQuery(timer.TIME_ELAPSED_EXT,probe);issued=true;probeIndex=-1;
   return true
 }
 function end(){g.endQuery(timer.TIME_ELAPSED_EXT)}
 function record(now,dt,submit){
   if(dt<=0||!ui.play||scrubbing)return;
   if(issued)probeIndex=count;
   const j=(count++%capacity)*cols;
   rows[j]=ui.time;rows[j+1]=aStage();rows[j+2]=ui.cam;rows[j+3]=dt*1000;rows[j+4]=submit;
   rows[j+5]=NaN;rows[j+6]=targetRT.width;rows[j+7]=targetRT.height;rows[j+8]=sweptGap;
   rows[j+9]=ui.form;rows[j+10]=ui.rate;
   if(now-statsAt<350)return;
   statsAt=now;
   const f=[],timings=[];let n=0,d=0,sumCPU=0;
   for(let i=count-1;i>=Math.max(windowStart,count-300,0)&&d<1400;i--){
     const k=i%capacity*cols;f.push(rows[k+3]);d+=rows[k+3];sumCPU+=rows[k+4];n++;
     if(Number.isFinite(rows[k+5]))timings.push(rows[k+5]);
   }
   if(!n)return;
   f.sort((a,b)=>a-b);p95=f[Math.ceil(.95*n)-1];currentFps=n*1000/d;
   cpu=sumCPU/n;timings.sort((a,b)=>a-b);avgGPU=timings.length?timings[timings.length>>1]:NaN
 }
 function aStage(){return ui.time<40?0:ui.time<IN?1:ui.time<OUT?2:ui.time<ARR?3:4}
 function startWindow(){windowStart=count;statsAt=0;measureAt=0;nextProbe=0;gpu=NaN}
 function report(){
   return {fps:currentFps,cpuMs:cpu,gpuMs:Number.isFinite(avgGPU)?avgGPU:null,p95Ms:p95,
    size:[targetRT.width,targetRT.height],samples:Math.min(capacity,count),traceBuilds,atmosphereBuilds:skyCache.gas,
    grid:[hitRT.width,hitRT.height],quickStars:skyU.starGuard.value>0,msaa:targetRT.samples,auto:!ui.quality}
 }
 const ms=x=>Number.isFinite(x)&&x>0?x.toFixed(2):'—';
 function update(now,force=false){
   if((!measuring()||!ui.hud)||(!force&&now-measureAt<300))return;
   measureAt=now;
   const hz=ui.play?(currentFps?Math.round(currentFps)+' FPS':'采样中'):'已暂停';
   const res=targetRT.width+' × '+targetRT.height;
   if(ui.diagnostics){
     writeText('diagHz',hz);writeText('diagRender',res);
     writeText('diagCpu',ms(cpu));writeText('diagGpu',ms(avgGPU));writeText('diagP',ms(p95));
     const c=$('diagGraph'),ctx=c.getContext('2d'),w=c.width,h=c.height;
     ctx.clearRect(0,0,w,h);
     ctx.fillStyle='#86d6f332';ctx.fillRect(0,h*.5,w,1);
     for(let i=0;i<Math.min(count,90);i++){
       const dt=rows[((count-1-i)%capacity)*cols+3];
       const top=h*(1-Math.min(1,dt/Math.max(33.33,1.2*p95)));
       ctx.fillStyle=dt>Math.max(19,p95*1.22)?'#ffc377':'#80e7fd';
       ctx.fillRect(w-4*i-3,top,3,h-top)
     }
   }
   if(tab===2&&$('fps')){
     writeText('fps',hz+'　·　'+res);
     writeText('profTime','CPU '+ms(cpu)+'　GPU '+ms(avgGPU)+'　P95 '+ms(p95)+' ms');
     writeText('profGrid','KERR '+hitRT.width+' × '+hitRT.height+(targetRT.samples?'　MSAA ×'+targetRT.samples:''))
   }
 }
 function toggled(){
   ui.diagnostics=!ui.diagnostics;$('diag').hidden=!ui.diagnostics;
   if(tab===2&&$('watch')){$('watch').classList.toggle('active',ui.diagnostics);$('watch').setAttribute('aria-pressed',ui.diagnostics)}
   update(performance.now(),true);invalidate()
 }
 function csv(){
   let out='simulation_s,stage,camera,frame_ms,cpu_submit_ms,gpu_sample_ms,width,height,swept_clearance_scene_units,formation,playback_speed\r\n';
   if(!count){toast('播放航程后即可导出');return}
   for(let i=Math.max(0,count-capacity);i<count;i++){
     const a=i%capacity*cols;
     out+=Array.from(rows.subarray(a,a+cols),k=>Number.isFinite(k)?(+k.toFixed(6)):'').join(',')+'\r\n'
   }
   downloadLocal(new Blob([out],{type:'text/csv'}),'Horizon-frames.csv')
 }
 return {begin,end,record,resetQueries,update,toggled,report,startWindow,csv}
})();
