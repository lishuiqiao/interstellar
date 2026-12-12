// Original score "After the Umbra". Events use film seconds. No audio files.
const mixer={music:.68,engines:.42}, score=[];
let sound=false,audio=null,master=null,musicBus=null,engineBus=null,transport=null;
let drones=[],air=null,engineFilter=null,fadeTimer=0;
function compose(){
 const note=(at,d,n,level,part='pad',pan=0,skip=0)=>score.push({at,d,n,level,part,pan,skip});
 // From D Aeolian to a suspended A at the horizon. D major after ejection.
 const changes=[
 [38,45,53,57,64],[34,41,50,57,60],[29,41,48,57,64],[36,43,52,55,62],
 [31,43,50,57,58],[33,45,52,55,62],[38,45,52,57,65],[33,40,49,55,64],
 [38,45,54,57,64],[35,42,50,57,66],[31,43,50,59,62],[33,45,52,59,61],
 [30,42,49,57,64],[40,47,55,59,66],[26,45,52,57,62]];
 const chords=[0,0,1,1,2,3,0,0,1,4,2,3,5,6,1,4,5,0,3,1,4,1,0,5,7,5,14,14,14,6,1,5,5,8,9,10,11,8,12,10,11,9,10,8,13,11,10,10,8,8];
 const line=[
 [0,69,2.6],[2.5,64,1.9],[5,65,1.4],[6,62,3.8],[10,60,1.7],[12,57,2.7],[14.5,65,2],[16,67,2.8],[20,64,2.9],[22.5,62,3.6],[26,57,2.5],[29,60,1.5]
 ];
 const reprise=[[0,69,2.8],[3,73,1.55],[4.5,74,3.6],[8,69,2.2],[10.5,66,1.7],[12,67,3.3],[15.5,62,2.5],[18,64,2.75],[21,69,1.55],[23,71,2.6],[26.5,69,2.6]];
 for(let bar=0;bar<50;bar++){
  let t=bar*3,h=changes[chords[bar]],rise=ramp(24,73,t),out=t>=99;
  if(t===78||t===81)continue;
  const energy=out?1.06-.36*ramp(120,149,t):t<78?.57+.64*rise:.44+.61*ramp(83,98,t);
  let width=t===75?2.71:t===147?3:4.42;
  note(t,width,h[0],.143*energy,'bass');
  for(let k=1;k<=4;k++){
   note(t+.026*k,width-.055*k,h[k],(.065-.004*k)*energy,'pad',[-.48,.34,-.23,.5][k-1]);
  }
  if(t>=39&&t<76||t>=90&&t<127){
   let strength=t<78?.5+.7*rise:out?.89:.55;
   note(t,1.84,h[0],.065*strength,'thud');
   for(let b=0;b<8;b++){
    if(b%2===1&&t<54)continue;
    let n=h[[1,2,3,2,1,4,3,2][b]]+(b===5?12:0);
    note(t+b*.375,.72,n,.042*strength*(b%2?.58:1),'pulse',(b%3-1)*.39,b%2?1:b%4?2:0)
   }
   if(t>=54&&t<75)note(t+1.875,.85,h[0]+12,.075,'thud',.1,2)
  }
  if(t>=99&&t<133){
   note(t+.06,3.8,h[3]+12,.030,'halo',.49);
   note(t+.81,2.75,h[2]+12,.025,'halo',-.39)
  }
 }
 for(const start of [3,27,51]){
  for(const [beat,pitch,hold] of line){
    let t=start+beat*.75;if(t>74.45)continue;
    note(t,hold*.75+1.68,pitch,.071,'felt',.08);
    if(t>=27&&beat%2===0)note(t+.025,hold*.76+1.35,pitch-12,.044,'reed',-.21);
  }
 }
 for(const start of [99,123]){
  for(const [beat,pitch,hold] of reprise){
   let t=start+beat*.75;
   note(t,hold*.75+2.08,pitch,.079,'felt',-.16);
   note(t+.087,hold*.75+1.37,pitch-12,.057,'reed',.19);
  }
 }
 note(75.7,2.48,33,.165,'fall');
 note(78.14,3.8,26,.071,'bass');
 for(const [time,pitch] of [[80.87,81],[83.22,76],[85.19,74],[86.3,69],[88.6,77],[90,74],[91.5,69],[93,76],[94.5,81],[96,85],[97.5,86]]){
   note(time,2.92,pitch,.043,'halo',Math.sin(time)*.68)
 }
 note(94,5.34,45,.11,'rise');note(97.9,3.46,38,.21,'thud');
 note(98.05,4.1,74,.064,'felt',.23);note(98.06,4.48,62,.055,'halo',-.22);
 note(145.5,4.44,62,.085,'felt');note(146.3,3.39,69,.045,'halo');
 score.sort((a,b)=>a.at-b.at)
}
compose();
function ampNode(ctx,parent,gain){
 const node=ctx.createGain();node.gain.value=gain;node.connect(parent);return node
}
function makeVoices(ctx){
 const waves={};
 for(const [name,amps] of Object.entries({
   pad:[1,.34,.24,.15,.082,.056,.026,.014],bass:[1,.34,.13,.045,.022],
   pulse:[1,.44,.23,.18,.1,.07,.033,.018],reed:[1,.24,.33,.085,.097,.028],
   halo:[1,.17,.024,.058],felt:[1,.42,.23,.08,.05,.025]
 })){
  const coeff=new Float32Array([0,...amps]);
  waves[name]=ctx.createPeriodicWave(new Float32Array(coeff.length),coeff);
 }
 return waves
}
function scoreMix(ctx,output){
 const sink=ampNode(ctx,output,.0001);
 const input=ampNode(ctx,sink,.97);
 const ir=ctx.createBuffer(2,Math.floor(ctx.sampleRate*3.35),ctx.sampleRate);
 let seed=28421;
 for(let c=0;c<2;c++){
   let d=ir.getChannelData(c);let pink=0;
   for(let i=0;i<d.length;i++){
     seed=(1664525*seed+1013904223)>>>0;
     pink=.64*pink+.36*(seed/2147483648-1);
     const time=i/ctx.sampleRate;
     d[i]=pink*Math.min(1,time*28)*Math.exp(-time*2.42)
   }
 }
 const reverb=ctx.createConvolver(),wet=ampNode(ctx,sink,.51);
 reverb.buffer=ir;reverb.connect(wet);input.connect(reverb);
 const delay=ctx.createDelay(1);delay.delayTime.value=.5625;
 const echo=ampNode(ctx,wet,.29);input.connect(delay);delay.connect(echo);echo.connect(delay);
 return {input,sink,waves:makeVoices(ctx)}
}
function voice(ctx,rack,destination,event,time,rate=1,age=0){
 const {part,n,d,level,pan,skip}=event;
 if((rate>=2&&skip===1)||(rate>=4&&skip===2)||d-age<.026)return;
 const freq=440*2**((n-69)/12);
 const bed=part==='pad'||part==='bass'||part==='reed'||part==='rise';
 if(age>.4&&!bed&&part!=='halo')return;
 const duration=Math.min(17,(d-age)/rate);
 const attack=Math.min(duration*.46,(age>.01?.1:({pad:1.04,reed:.41,bass:.57,halo:.056,rise:3.92,thud:.015,fall:.17,pulse:.029,felt:.009}[part]||.04))/Math.max(.6,rate));
 const bus=ctx.createStereoPanner();bus.pan.value=pan;bus.connect(destination);
 const layers=part==='pad'||part==='reed'?[[.9966,.62],[1.0034,.62]]:part==='felt'?[[1,.92],[2.004,.17],[3.012,.063],[5.043,.022]]:part==='halo'?[[1,.82],[2.006,.18],[2.997,.08]]:[[1,1]];
 for(let i=0;i<layers.length;i++){
  const [mult,gain]=layers[i];
  const end=time+(i>0&&!bed?duration/(1+i*.46):duration);
  if(end-time<.008)continue;
  const peak=level*gain*(age>0?.83:1);
  const o=ctx.createOscillator(),a=ampNode(ctx,bus,0);
  if(rack.waves[part]&&(!i||bed))o.setPeriodicWave(rack.waves[part]);
  o.frequency.setValueAtTime(freq*mult*(part==='thud'?2.18:part==='rise'?.51:1),time);
  if(part==='thud')o.frequency.exponentialRampToValueAtTime(freq*.74,time+duration*.32);
  if(part==='fall')o.frequency.exponentialRampToValueAtTime(freq*.39,end);
  if(part==='rise')o.frequency.exponentialRampToValueAtTime(freq*1.996,end);
  a.gain.setValueAtTime(0,time);a.gain.linearRampToValueAtTime(peak,time+Math.min(attack,(end-time)*.5));
  if(bed)a.gain.linearRampToValueAtTime(peak*.75,time+duration*.68);
  a.gain.exponentialRampToValueAtTime(Math.max(.00001,peak*(bed?.018:.002)),end-.002);
  a.gain.linearRampToValueAtTime(0,end);
  o.connect(a);o.start(time);o.stop(end+.008)
 }
}
function setupSound(){
 audio=new AudioContext();
 const compressor=audio.createDynamicsCompressor();
 compressor.threshold.value=-14;compressor.knee.value=10;compressor.ratio.value=3.5;
 compressor.attack.value=.008;compressor.release.value=.32;compressor.connect(audio.destination);
 master=ampNode(audio,compressor,.0001);
 musicBus=scoreMix(audio,master);
 engineBus=ampNode(audio,master,.0001);
 for(const f of [41,41.52,61.5,122.98]){
   const o=audio.createOscillator(),g=ampNode(audio,engineBus,.0001);
   o.frequency.value=f;o.connect(g);o.start();drones.push({o,g,f})
 }
 const noise=audio.createBuffer(1,audio.sampleRate*5,audio.sampleRate),x=noise.getChannelData(0);
 let y=0;
 for(let i=0;i<x.length;i++){y=.895*y+.105*(Math.random()*2-1);x[i]=y}
 const src=audio.createBufferSource();src.buffer=noise;src.loop=true;
 engineFilter=audio.createBiquadFilter();engineFilter.type='lowpass';engineFilter.frequency.value=460;
 air=ampNode(audio,engineBus,.0001);src.connect(engineFilter);engineFilter.connect(air);src.start()
}
function syncAudio(){
 $('audio').innerHTML=icon(sound?'sound':'mute');$('audio').classList.toggle('on',sound);
 $('audio').title=sound?'静音 · 音乐与引擎':'播放配乐与引擎声';$('audio').setAttribute('aria-label',$('audio').title);
 if($('silent'))$('silent').textContent=sound?'静音':'开启声音'
}
function stopScore(){
 if(!transport)return;
 let old=transport.output;
 old.gain.setTargetAtTime(0,audio.currentTime,.023);
 setTimeout(()=>old.disconnect(),250);transport=null
}
function scoreLevel(t){
 return (1-.935*ramp(74.8,78.7,t)*(1-ramp(80.6,84.4,t)))*(1-.999*ramp(146.2,150,t))
}
function audioLevel(a=state(ui.time)){
 if(!audio)return;
 const s=ui.time,now=audio.currentTime,r=ui.rate;
 const on=sound&&ui.play&&!document.hidden&&!scrubbing&&!contextLost;
 master.gain.setTargetAtTime(on?.94:0,now,on?.087:.026);
 if(!on){
   stopScore();clearTimeout(fadeTimer);
   fadeTimer=setTimeout(()=>{if(audio.state==='running'&&(!sound||!ui.play||document.hidden||contextLost))audio.suspend()},260);return
 }
 clearTimeout(fadeTimer);
 if(audio.state==='suspended')audio.resume().catch(()=>{});
 if(transport&&(transport.rate!==r||Math.abs((s-transport.start)/r+transport.when-now)>.21))stopScore();
 if(!transport){
  transport={start:s,when:now+.035,rate:r,cursor:0,output:ampNode(audio,musicBus.input,.0001)};
  transport.output.gain.setTargetAtTime(1,now,.043)
 }
 while(transport.cursor<score.length){
  const event=score[transport.cursor];
  const time=transport.when+(event.at-transport.start)/r;
  if(time>now+.41)break;
  transport.cursor++;
  if(time+event.d/r>=now+.03)voice(audio,musicBus,transport.output,event,Math.max(time,now+.006),r,Math.max(0,(now-time)*r));
 }
 musicBus.sink.gain.setTargetAtTime(1.23*mixer.music*scoreLevel(s),now,.12);
 engineBus.gain.setTargetAtTime(mixer.engines*(1-.92*a.dark)*(ui.cam===1?.83:1)*(1-ramp(147,150,s)),now,.16);
 drones.forEach(({o,g,f},i)=>{
   o.frequency.setTargetAtTime(f*(1+.12*a.frac+.14*a.bridge+.34*helm.boost)+.17*Math.sin(.32*s+i),now,.27);
   g.gain.setTargetAtTime([.084,.061,.03,.011][i]*(.69+.32*a.frac+.66*helm.boost),now,.17)
 });
 engineFilter.frequency.setTargetAtTime(296+490*a.capture*(1-ramp(80,86,s))+704*a.bridge+1675*a.crest+386*helm.boost,now,.22);
 air.gain.setTargetAtTime(.051+.14*a.bridge+.37*a.crest+.086*a.frac+.18*helm.boost,now,.19)
}
function toggleAudio(){
 try{
  if(!audio)setupSound();
  if(!sound)audio.resume().catch(()=>toast('请点击声音图标启用播放'));
  sound=!sound;syncAudio();audioLevel();
  if(sound&&!ui.play)toast('声音已开启 · 继续航行后播放');
 }catch(e){toast('浏览器音频不可用')}
}
function mixerSettings(){
 for(let [id,k] of [['musicMix','music'],['engineMix','engines']]){
  linkSlider(id,(v,changed)=>{
    if(changed){
      mixer[k]=v/100;
      if(!sound&&v>0)toggleAudio();else audioLevel()
    }
    return Math.round(mixer[k]*100)+'%'
  })
 }
}
