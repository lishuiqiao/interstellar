
// Instrumentation is only in the temporary test file.
const firstSubmit=performance.now();
window.bench=async({what,batch,runs,slow})=>{
 const gl=renderer.getContext(),pix=new Uint8Array(4);
 const raf=()=>new Promise(r=>requestAnimationFrame(r));
 const sync=()=>{gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pix)};
 const ext=gl.getExtension('WEBGL_debug_renderer_info');
 const fixed=(v,n=4)=>+v.toFixed(n);
 const sort=a=>a.slice().sort((x,y)=>x-y);
 const median=a=>sort(a)[Math.floor(a.length/2)];
 const p95=a=>sort(a)[Math.floor(.95*a.length)];
 const records=[],info={size:[targetRT.width,targetRT.height],webgl:gl.getParameter(gl.VERSION),gpu:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),timer:!!gl.getExtension('EXT_disjoint_timer_query_webgl2'),firstSubmit:fixed(firstSubmit),batch,runs,records};
 ui.play=false;if(what!=='auto'){ui.quality=1;ui.auto=1}resizeScene();dirty=false;
 info.size=[targetRT.width,targetRT.height];console.log(JSON.stringify(info));
 const stats=(name,arr,extra={})=>{const rec={name,med:fixed(median(arr)),p95:fixed(p95(arr)),min:fixed(Math.min(...arr)),raw:arr.map(x=>fixed(x)),...extra};records.push(rec);console.log(JSON.stringify(rec))};
 const timed=(op,count)=>{sync();let a=performance.now();for(let j=0;j<count;j++)op(j);sync();return (performance.now()-a)/count};
 const timer=gl.getExtension('EXT_disjoint_timer_query_webgl2');
 const gpuTime=async(op,count)=>{
   const q=gl.createQuery();gl.beginQuery(timer.TIME_ELAPSED_EXT,q);
   for(let j=0;j<count;j++)op(j);
   gl.endQuery(timer.TIME_ELAPSED_EXT);gl.flush();
   let wait=0;
   while(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)&&wait++<60)await raf();
   const ns=gl.getQueryParameter(q,gl.QUERY_RESULT),disjoint=gl.getParameter(timer.GPU_DISJOINT_EXT);
   gl.deleteQuery(q);
   if(disjoint||!ns)throw Error('Timer '+ns+', disjoint '+disjoint);
   return ns/1e6/count
 };
 const samples=async(name,op,count=batch)=>{
  timed(op,Math.min(count,8));await raf();let avg=[];
  for(let i=0;i<runs;i++){avg.push(['time','stages'].includes(what)&&timer?await gpuTime(op,count):timed(op,count));await raf()}
  stats(name,avg);
 };
 await raf();await raf();sync();
 if(what==='start'){info.start={...window.TM,submit:firstSubmit,ready:performance.now()};console.log(JSON.stringify(info.start));return info}
 if(['gpu','time','sky','full'].includes(what)){
  if(!slow)for(let i=0;i<7;i++) {timed(j=>draw(16+j*.02,state(16+j*.02),.02),45);await raf()}
  const cases=slow?[[8,0],[81,0],[88,1],[107,0]]:[[8,0],[54,0],[72,0],[80,0],[88,1],[97,0],[105,0],[120,0],[143,0],[24,2],[60,1]];
  const single=new THREE.WebGLRenderTarget(targetRT.width,targetRT.height,{depthBuffer:false,stencilBuffer:false});
  for(const [t,viewId] of cases){
    ui.cam=viewId; ui.id=0; ui.roam=viewId===2?2.06:0;
    ui.time=t;draw(t,state(t),0,true);
    const trial=i=>{
       const u=t+i/120;
       if(what==='sky'){
         skyU.t.value=u;skyU.phase.value+=.0033;
         renderer.setRenderTarget(single);renderer.render(sky,ortho)
       }else{
         ui.time=u;let a=state(u);
         draw(u,a,1/120,i===0);
         if(what==='full'){drawHUD(a);if(i%9===0)updateUI(a)}
       }
    };
    await samples(t+'s/c'+viewId,trial);
    renderer.setRenderTarget(null)
  }
  info.mean=records.reduce((s,r)=>s+r.med,0)/records.length;console.log('Average ms/frame',info.mean);
  single.dispose()
 }else if(what==='stages'){
  for(let k=0;k<8;k++)timed(j=>draw(51+j*.01,state(51+j*.01),.01),40);
  const flat=new THREE.WebGLRenderTarget(targetRT.width,targetRT.height,{depthBuffer:false,minFilter:THREE.LinearFilter});
  for(const [name,scene,eye,rt] of [['sky',sky,ortho,flat],['fleet',world,cam,targetRT],['bright',bright,ortho,lightRT],['final',finalScene,ortho,null]]){
    const fig=(j)=>{renderer.setRenderTarget(rt);if(name==='fleet')renderer.clear();renderer.render(scene,eye)};
    await samples(name,fig)
  }
  renderer.setRenderTarget(null);
  if(typeof traceScene!=='undefined'){
    await samples('traceOnce',j=>traceDisc(),10);
    await samples('cloudOnce',j=>{renderer.setRenderTarget(gasRT);renderer.render(weatherScene,ortho)},10)
  }
  renderer.setRenderTarget(null);
 }else if(what==='play'||what==='auto'){
  const cases=what==='auto'?[[5,0],[71,1],[86,1],[106,0]]:[[5,0],[51,0],[71,1],[86,1],[104,0],[136,0]];
  for(const [t,viewId] of cases){
    sim.view(viewId,0);sim.seek(t,true);
    for(let i=0;i<22;i++)await raf();
    let prev=await raf(),start=prev,arr=[],lastFrame=frame;
    while(prev-start<batch*100){
      let now=await raf();
      if(frame>lastFrame){arr.push(now-prev);lastFrame=frame}
      prev=now
    }
    const fps=arr.length*1000/(prev-start);
    const summary=sort(arr);stats(t+'s/c'+viewId,summary.filter((v,i)=>i%Math.max(1,Math.floor(summary.length/10))===0),{med:fixed(median(arr)),p95:fixed(p95(arr)),frames:arr.length,fps:fixed(fps),quality:ui.auto,size:[targetRT.width,targetRT.height]});
    sim.seek(t,false)
  }
 }else if(what==='camera'){
  const originalRender=renderer.render,originalClear=renderer.clear,originalTarget=renderer.setRenderTarget;
  renderer.render=renderer.clear=renderer.setRenderTarget=()=>{};
  for(const m of [0,2])for(const form of [0,1,2,3]){
   ui.form=form;ui.cam=m;let min=Infinity,n=0,danger=0,at=null,corrected=0,deep=1;
   const rate=m===2?.03:.05,N=Math.ceil(150/rate);
   for(let i=0;i<N;i++){
    const t=i*rate;ui.id=m===2?(Math.floor(i/300)%9):0;
    if(m===2){ui.yaw=i*.034;ui.pitch=.79*Math.cos(i*.005)}
    draw(t,state(t),rate,i===0);
    if(typeof eyeDeflection!=='undefined'&&eyeDeflection>.00001){corrected++;deep=Math.min(deep,1-eyeDeflection)}
    for(let k=0;k<9;k++){
      const {o,bound}=ships[k];const d=o.position.distanceTo(cam.position);
      if(d-bound<min){min=d-bound;at=[+t.toFixed(2),ui.id,k,+d.toFixed(2),+bound.toFixed(2)]}
      if(d<bound)n++;if(d<bound*.45)danger++
    }
   }
   const rec={mode:m,form,N,min,n,danger,at,corrected,deep};records.push(rec);console.log(JSON.stringify(rec))
  }
  renderer.render=originalRender;renderer.clear=originalClear;renderer.setRenderTarget=originalTarget;
 }else if(what==='cpu'){
  function run(name,op,count){
    let result=0;
    const series=[];
    for(let j=0;j<8;j++){
      const start=performance.now();for(let i=0;i<count;i++)result+=op(i)||0;
      if(j)series.push((performance.now()-start)/count)
    }
    stats(name,series,{result})
  }
  const a=state(19);
  run('state',i=>state(17+i%64).g,4000);
  run('fleet step',i=>{fly(19+i*.001,a,1/120,false);return sweptGap},1600);
  run('HUD',i=>drawHUD(a),360);
  await raf();
  run('telemetry',i=>{ui.time=19+i/60;updateUI(state(ui.time))},110);
  sim.view(1,0);draw(19,a,0,true);
  await raf();run('cockpit',i=>{ui.time=19+i/120;drawHUD(state(ui.time))},80);
  sim.open(1);await raf();run('lab',i=>{ui.time=19+i/60;updateUI(state(ui.time))},50);
  sim.open(0);await raf();run('fleet map',i=>{ui.time=19+i/60;updateUI(state(ui.time))},50);
 }else if(what==='reinit'){
   for(const [s,name] of [[.6,'default'],[.998,'extreme'],[0,'static']]){
    await samples(name,()=>{cfg.spin=s;cfg.h=Math.min(cfg.h,capture()-.02);orbit=integrate();draw(72,state(72),0,true)},5);
   }
 }
 return info;
};

