all('[data-cam]').forEach(b=>b.onclick=()=>view(+b.dataset.cam));
for(let [i,id] of ['terminal','lab','settings','help'].entries())$(id).onclick=()=>openPanel(i);
$('full').onclick=fullscreen;
document.onfullscreenchange=()=>{$('full').innerHTML=icon(document.fullscreenElement?'shrink':'expand')};
$('hide').onclick=()=>showHud(false);$('show').onclick=()=>showHud(true);
$('audio').onclick=toggleAudio;$('pilot').onclick=()=>pilot(!ui.manual);
$('form').onclick=()=>popup('form',forms,ui.form,formation);$('rate').onclick=()=>popup('rate',rates.map(v=>v+'×'),rates.indexOf(ui.rate),i=>speed(rates[i]));
$('pause').onclick=togglePlay;$('reset').onclick=()=>{home();seek(0,true)};
$('choose').onclick=()=>popup('choose',labels.map(x=>x+'号'),ui.id,i=>view(ui.cam,i));
$('prev').onclick=()=>view(ui.cam,ui.id-1);$('next').onclick=()=>view(ui.cam,ui.id+1);
let scrubbing=false;
$('seek').onpointerdown=()=>{scrubbing=true;audioLevel()};
$('seek').oninput=e=>seek(+e.target.value);
window.addEventListener('pointerup',()=>{if(scrubbing){scrubbing=false;resetClock();invalidate();audioLevel()}});
window.addEventListener('pointercancel',()=>{if(scrubbing){scrubbing=false;resetClock();invalidate();audioLevel()}stick.x=stick.y=0;keys.delete('boost')});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#pop,#form,#rate,#choose'))closePop()});
const pick=new THREE.Raycaster(),fingers=new Map();
let dragX=0,dragY=0,touchLen=0,moved=false;
const len=()=>{const [p,q]=[...fingers.values()];return Math.hypot(p.x-q.x,p.y-q.y)};
const zoom=z=>{ui.zoom=clamp(z,.66,ui.cam===1?1.95:2.65);invalidate()};
$('space').onpointerdown=e=>{
 e.currentTarget.setPointerCapture(e.pointerId);
 dragX=e.clientX;dragY=e.clientY;fingers.set(e.pointerId,{x:dragX,y:dragY});
 moved=fingers.size>1;if(moved)touchLen=len()
};
$('space').onpointermove=e=>{
 if(!fingers.has(e.pointerId))return;
 const p=fingers.get(e.pointerId),dx=e.clientX-p.x,dy=e.clientY-p.y;
 p.x=e.clientX;p.y=e.clientY;
 if(fingers.size>1){const l=len();zoom(ui.zoom*l/Math.max(touchLen,1));touchLen=l;return}
 if(!moved&&Math.hypot(p.x-dragX,p.y-dragY)<4)return;
 moved=true;
 if(ui.cam===2)ui.orbitHeld=true;
 ui.yaw-=dx*.0045;
 ui.pitch=clamp(ui.pitch+(ui.cam===1?-1:1)*dy*.0037,-1.32,1);
 if(ui.cam===0){ui.yaw=clamp(ui.yaw,-1.6,1.6)}
 invalidate()
};
$('space').onpointerup=e=>{
 fingers.delete(e.pointerId);
 if(!moved&&ui.hud){pick.setFromCamera(new THREE.Vector2(2*e.clientX/W-1,1-2*e.clientY/H),cam);let hit=pick.intersectObjects(bodies.filter(b=>b.parent.visible),false)[0];if(hit)view(1,hit.object.userData.i)}
};
$('space').onpointercancel=e=>fingers.delete(e.pointerId);
$('space').ondblclick=()=>home();
$('space').addEventListener('wheel',e=>{e.preventDefault();zoom(ui.zoom*Math.exp(-e.deltaY*.0009))},{passive:false});
$('stick').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);moveStick(e)};
function moveStick(e){
 let r=$('stick').getBoundingClientRect(),x=(e.clientX-r.x-r.width/2)/31,y=(e.clientY-r.y-r.height/2)/31,d=Math.max(1,Math.hypot(x,y));
 stick.x=x/d;stick.y=-y/d;$('stick').firstElementChild.style.transform='translate('+stick.x*29+'px,'+(-stick.y*29)+'px)'
}
$('stick').onpointermove=e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))moveStick(e)};
$('stick').onlostpointercapture=()=>{stick.x=stick.y=0;$('stick').firstElementChild.style.transform='none'};
$('burn').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);keys.add('boost')};$('burn').onlostpointercapture=()=>keys.delete('boost');
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 const k=e.code;
 if(k==='Escape'){if(tab!==-1)closePanel();else if(!ui.hud)showHud(true);else{home();closePop()}return}
 if(k==='Tab'&&!e.repeat&&ui.hud){e.preventDefault();tab<0?openPanel(0):closePanel();return}
 if(tab===4&&['KeyG','ArrowLeft','ArrowRight','KeyE','KeyQ'].includes(k)){
   e.preventDefault();if(k==='KeyG')closePanel();else chooseHull(bay.id+(['KeyE','ArrowRight'].includes(k)?1:-1));return
 }
 if(tab!==-1){if(k==='KeyP'&&!e.repeat)closePanel();return}
 if(k==='Space')e.preventDefault();
 if(e.repeat)return;
 keys.add(k);
 const action={Space:togglePlay,KeyF:fullscreen,KeyR:()=>{home();seek(0,true)},KeyH:()=>showHud(!ui.hud),KeyM:()=>pilot(!ui.manual),
 KeyP:()=>openPanel(1),KeyB:()=>{showHud(true);perf.toggled()},KeyK:saveShot,KeyG:()=>{showHud(true);openPanel(4)},KeyJ:()=>{home();speed(1);seek(65,true)},KeyC:()=>formation((ui.form+1)%forms.length),KeyQ:()=>view(ui.cam||1,ui.id-1),KeyE:()=>view(ui.cam||1,ui.id+1),
 Digit1:()=>view(0),Digit2:()=>view(1),Digit3:()=>view(2),Slash:()=>openPanel(3),
 ArrowLeft:()=>seek(ui.time-5),ArrowRight:()=>seek(ui.time+5)}[k];
 if(action){e.preventDefault();action()}
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.onblur=()=>{keys.clear();stick.x=stick.y=0;fingers.clear();if(scrubbing){scrubbing=false;resetClock();invalidate();audioLevel()}};
window.onresize=()=>{viewportId++;if(softDevice&&!ui.quality)ui.auto=defaultScale();resizeScene();closePop();initFormation=true;invalidate()};
let last=0,fps=60,telemetryAt=0,drawnAt=0,sum=0,frames=0,cooldown=0;
let pending=0,contextLost=false,goodIntervals=0;
function scheduleFrame(){
 if(!pending&&!document.hidden&&!contextLost)pending=requestAnimationFrame(loop);
}
function invalidate(){dirty=true;scheduleFrame()}
function resetClock(){
 last=0;sum=0;frames=0;goodIntervals=0;drawnAt=0;
 perf.startWindow()
}
document.addEventListener('visibilitychange',()=>{
 if(pending){cancelAnimationFrame(pending);pending=0}
 resetClock();audioLevel();if(!document.hidden)invalidate()
});
$('space').addEventListener('webglcontextlost',e=>{
 e.preventDefault();contextLost=true;resetClock();audioLevel();
 $('boot').hidden=false;$('boot').querySelector('span').textContent='图形设备暂时中断，正在恢复画面…'
});
$('space').addEventListener('webglcontextrestored',()=>{
 contextLost=false;starRT=null;needWeather=true;lastSpin=-1;perf.resetQueries();viewportId++;
 resizeScene();resetClock();invalidate();$('boot').hidden=true;audioLevel()
});
function adapt(now,dt){
 if(!ui.play||scrubbing||dt<=0||frame<16)return;
 sum+=Math.min(dt,.16);frames++;
 const overrun=frames>=3&&sum/frames>.08;
 if(sum<1.03&&!overrun)return;
 fps=frames/sum;frames=0;sum=0;
 if(ui.quality||now<cooldown)return;
 const base=Math.min(3150000,W*H*Math.min(2,devicePixelRatio)**2);
 const minDensity=Math.min(1,Math.max(softDevice?.17:.34,Math.sqrt(96000/base)));
 const goal=softDevice?30:60;
 let d=ui.auto;
 if(fps<goal*.78){
   const ratio=clamp(Math.sqrt(fps/goal),.58,.9);
   d=Math.max(minDensity,d*ratio);goodIntervals=0
 }else if(fps>goal*.964){
   if(fps>goal*1.6){d=Math.min(1,d*1.3);goodIntervals=0}else if(++goodIntervals>=3){d=Math.min(1,d+.045);goodIntervals=0}
 }else goodIntervals=0;
 if(Math.abs(d-ui.auto)>.015){ui.auto=d;resizeScene();cooldown=now+(overrun?450:1300)}
}
function loop(now){
 pending=0;
 if(document.hidden||contextLost)return;
 const elapsed=last?(now-last)*.001:0;last=now;
 if(tab===4)drawHangar(now);
 if(tab===4||ui.play&&!scrubbing)scheduleFrame();
 if(!dirty&&(!ui.play||scrubbing))return;
 const cpuStart=performance.now();
 let dt=ui.play&&!scrubbing?Math.min(.35,elapsed)*ui.rate:0;
 if(ui.time+dt>=T){
   if(ui.loop){ui.time=(ui.time+dt)%T;initFormation=true}
   else{ui.time=T;playback(false);toast('航程完成 · 按空格重新启航')}
 }else ui.time+=dt;
 if(ui.cam===2&&!ui.orbitHeld&&fingers.size===0)ui.roam+=dt*.033;
 const a=state(ui.time),timed=perf.begin(now);
 draw(ui.time,a,dt,initFormation);initFormation=false;
 if(timed)perf.end();
 if(ui.hud){
   if(dirty||now-drawnAt>=1000/(softDevice?25:121)){drawHUD(a);drawnAt=now}
   timeline();
 }
 if(now-telemetryAt>75||dirty||!ui.play){
   if(ui.hud)updateUI(a);
   if(sound)audioLevel(a);
   telemetryAt=now
 }
 perf.record(now,elapsed,performance.now()-cpuStart);
 perf.update(now,dirty);
 dirty=false;
 adapt(now,elapsed)
}
window.sim={seek,view,open:openPanel,stats:perf.report,state:()=>({...state(ui.time),cam:ui.cam,id:ui.id,time:ui.time,clearance:safeGap,sweptGap,minPair,ships:ships.map(s=>s.o.position.toArray()),manual:ui.manual,form:ui.form,rate:ui.rate,play:ui.play,zoom:ui.zoom,tab,frame,fps,quality:ui.quality||ui.auto}),config:()=>({...cfg}),home};
document.body.classList.toggle('software',softDevice);
draw(0,state(0),0,true);drawHUD(state(0));updateUI(state(0));timeline();$('boot').hidden=true;
requestAnimationFrame(loop);
