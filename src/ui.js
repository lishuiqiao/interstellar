const icons={
 follow:'M12 3 3 18l9-4 9 4L12 3ZM3 10 1.5 13M21 10l1.5 3M12 18v3',
 bridge:'M3 9V5a2 2 0 0 1 2-2h4M15 3h4a2 2 0 0 1 2 2v4M21 15v4a2 2 0 0 1-2 2h-4M9 21H5a2 2 0 0 1-2-2v-4M8 12h8M12 8v8',
 orbit:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM6 10C-4 21 6 21 15 15S26 0 15 6',
 sound:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 4q8 8 0 16',
 mute:'M3 9h4l5-4v14l-5-4H3zM16 10l5 5M21 10l-5 5',
 sliders:'M3 6h5M12 6h9M3 12h11M18 12h3M3 18h3M10 18h11M12 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M10 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 expand:'M8 3H3v5M16 3h5v5M21 16v5h-5M8 21H3v-5',shrink:'M3 8h5V3M16 3v5h5M21 16h-5v5M8 21v-5H3',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9.4 9a2.8 2.8 0 1 1 4.9 1.8Q12 12.4 12 13.9M12 17v.2',
 pilot:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 1v4M12 19v4M1 12h4M19 12h4M12 8l3 7-3-1-3 1Z',
 fleet:'M12 2 8 10l4-1.5 4 1.5ZM5.5 12 2 20l3.5-1.5L9 20Zm13 0L15 20l3.5-1.5L22 20Z',
 wave:'M2 12h4l3-8 5 16 3-8h5',panel:'M3 4h18v14H3zM7 21h10M7 9l3 2-3 2M13 13h4',
 pause:'M7 5h3v14H7zM14 5h3v14h-3z',play:'M7 4v16l13-8z',reset:'M3 4v6h6M3.5 10A9 9 0 1 1 5 18',
 eye:'M1 12Q12-4 23 12 12 28 1 12ZM15.3 12a3.3 3.3 0 1 1-6.6 0 3.3 3.3 0 1 1 6.6 0',
 prev:'M15 5 8 12l7 7',next:'M9 5l7 7-7 7',up:'M5 15l7-7 7 7',down:'M5 9l7 7 7-7',x:'M5 5l14 14M5 19 19 5'
};
function icon(k){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(['play','pause'].includes(k)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>'}
all('[data-i]').forEach(b=>{b.innerHTML=icon(b.dataset.i);if(b.title)b.setAttribute('aria-label',b.title)});
let noticeTO=0,tab=-1,dirty=true,initFormation=true;
const names=['接近黑洞','引力捕获','时空通道','白洞喷出','抵达星域'],cues=[0,40,IN,OUT,ARR],forms=['楔形编队','横列编队','梯状编队','菱形编队'],rates=[.25,.5,1,2,4];
const formats=Array.from({length:8},(_,n)=>new Intl.NumberFormat('en-US',{minimumFractionDigits:n,maximumFractionDigits:n}));
const pad=x=>String(Math.floor(x)).padStart(2,'0'),secs=t=>pad(t/60)+':'+pad(t%60),comma=(x,n=0)=>formats[n].format(x),expo=(x,k=2)=>x===0?'0':x.toExponential(k);
const mass=()=>cfg.m>=1e8?(cfg.m/1e8).toFixed(2)+' 亿 M☉':comma(cfg.m/1e4)+' 万 M☉';
function toast(s){$('notice').textContent=s;$('notice').classList.add('visible');clearTimeout(noticeTO);noticeTO=setTimeout(()=>$('notice').classList.remove('visible'),2150)}
function playback(b){
 if(ui.play!==b){resetClock();ui.play=b;$('pause').innerHTML=icon(b?'pause':'play')}
 invalidate();audioLevel()
}
function togglePlay(){if(ui.time>=T&&!ui.play)seek(0,false);playback(!ui.play)}
function seek(t,play=ui.play){stopScore();ui.time=clamp(t,0,T);if(ui.time===T)play=false;initFormation=true;invalidate();playback(play)}
function home(){Object.assign(ui,{yaw:0,pitch:0,zoom:1,orbitHeld:false,roam:ui.cam===2?.78:0});invalidate()}
function view(n,id=ui.id){
 viewportId++;ui.cam=n;ui.id=(id+9)%9;home();closePop();
 document.body.classList.toggle('bridge',n===1);
 document.body.classList.toggle('free',n===2);
 all('[data-cam]').forEach(b=>{let yes=+b.dataset.cam===n;b.classList.toggle('active',yes);b.setAttribute('aria-pressed',yes)});
 $('shipName').textContent=pad(ui.id+1)+'  /  '+labels[ui.id]+'号'+' · '+fleetModels[ui.id].role;
 transition();invalidate();
}
function transition(){
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 $('display').animate([{opacity:.46,transform:'scale(1.012)'},{opacity:1,transform:'none'}],{duration:360,easing:'ease-out'});
 $('space').animate([{filter:'blur(4px) brightness(1.42)',transform:'scale(1.032)'},{filter:'none',transform:'none'}],{duration:410,easing:'ease-out'})
}
function pilot(v){
 ui.manual=v;document.body.classList.toggle('manual',v);$('pilot').classList.toggle('active',v);
 $('pilot').lastElementChild.textContent=v?'手动驾驶':'自动领航';
 if(v&&ui.id!==0&&ui.cam)view(ui.cam,0);
 if(v&&!ui.play&&ui.time<T)playback(true);
 toast(v?(matchMedia('(pointer:coarse)').matches?'拖动摇杆控制旗舰':'已接管旗舰 · WASD 操舵  /  Shift 推进'):'已恢复自动领航');
 keys.clear();stick.x=stick.y=0;invalidate();
}
function formation(n){ui.form=n;$('form').querySelector('span').textContent=forms[n];if(!ui.play)initFormation=true;invalidate();toast(forms[n])}
function speed(n){ui.rate=n;audioLevel();$('rate').innerHTML=n+'× '+icon('up')}
function showHud(on){if(!on){closePanel();closePop()}ui.hud=on;document.body.classList.toggle('clean',!on);invalidate()}
function closePop(){$('pop').classList.remove('open')}
function popup(id,options,active,fn){
 const p=$('pop');
 if(p.classList.contains('open')&&p.dataset.source===id){closePop();return}
 p.dataset.source=id;p.innerHTML='';p.classList.add('open');
 options.forEach((s,i)=>{let b=document.createElement('button');b.innerHTML='<span>'+pad(i+1)+'</span>'+s;b.classList.toggle('active',active===i);b.onclick=()=>{closePop();fn(i)};p.append(b)});
 const r=$(id).getBoundingClientRect();
 p.style.left=clamp((r.left+r.right-p.offsetWidth)/2,10,W-10-p.offsetWidth)+'px';
 p.style.top=clamp(id==='choose'?r.bottom+7:r.top-p.offsetHeight-9,6,H-p.offsetHeight-6)+'px';
}
let currentCue=-1,lastAlternative='';
function writeText(id,v){const el=$(id);if(el.textContent!==v)el.textContent=v}
function timeline(){
 const pos='translateX('+(ui.time/T*100-100)+'%)';
 $('fill').style.transform=pos;$('locator').style.transform=pos
}
function updateUI(a){
 let t=ui.time;
 writeText('time',secs(t));if(!scrubbing)$('seek').value=t;
 if(currentCue!==a.stage){
 currentCue=a.stage;
 for(let i=0;i<cues.length;i++){$('phaseNames').children[i].classList.toggle('current',i===a.stage);$('nodes').children[i].classList.toggle('done',i<=a.stage)}
 $('data').hidden=!a.valid;
 $('alternative').hidden=a.valid;
 }
 writeText('live',a.tunnel?'通道模拟':a.end?'航程完成':a.white?'白洞模拟':ui.play?'实时遥测':'遥测暂停');
 if(a.valid){
  writeText('gravity',a.g>=1e6?expo(a.g):comma(a.g,a.g<1e4?1:0));
  writeText('speed',a.beta.toFixed(4));
  const factor=a.tide<.001?1e6:a.tide<1?1e3:1;
  writeText('tide',a.tide>1e5?expo(a.tide):comma(a.tide*factor,a.tide*factor>99?1:3));
  writeText('tidUnit',(factor===1?'':factor===1e3?'m':'μ')+'m/s²');
  if(ui.cam!==1)graph(a);
 }else {
  const content=a.tunnel?'<div class="metric">出口倒计时<div><strong>'+secs(Math.ceil(OUT-t))+'</strong></div></div>科幻模型 · 引力遥测离线':'<br>抵达远星系<br>9 / 9 艘舰船就位';
  if(lastAlternative!==content){$('alternative').innerHTML=content;lastAlternative=content}
 }
 if(tab>=0)updatePanel(a)
}
cues.forEach((t,i)=>{
 let b=document.createElement('button');b.innerHTML=names[i].slice(0,2)+'<span>'+names[i].slice(2)+'</span>';b.style.left=t/T*100+'%';
 b.onclick=()=>seek(t+(i===2?2:i===3?1:i===4?3:0));$('phaseNames').append(b);
 let d=document.createElement('span');d.style.left=t/T*100+'%';$('nodes').append(d)
});
const tabNames=['舰队','物理','影音','指南','舰库'];
const panelTitles=['舰载控制台','引力实验室','影音设置','操作指南','三维舰库'];
const panelCodes=['FLEET COMMAND','ORBITAL DYNAMICS','VISUAL SYSTEMS','FLIGHT MANUAL','FLEET HANGAR'];
function slider(id,label,min,max,step,val){
 return '<div class="row"><label><div class="wide">'+label+'<output id="'+id+'Val"></output></div><input id="'+id+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+val+'"></label></div>'
}
function readouts(items){
 return '<div class="readings">'+items.map(([k,v])=>'<span>'+k+'</span><strong id="p_'+v+'"></strong>').join('')+'</div>'
}
function addOptions(id,values,index,fn){
 const el=$(id);values.forEach((text,i)=>{
 let b=document.createElement('button');b.innerHTML=text;b.classList.toggle('active',i===index);
 b.onclick=()=>{[...el.children].forEach((u,j)=>u.classList.toggle('active',j===i));fn(i)};
 el.append(b)})
}
function linkSlider(id,fn){const input=$(id);input.oninput=()=>{ $(id+'Val').textContent=fn(+input.value,true);invalidate() };$(id+'Val').textContent=fn(+input.value,false)}
function recompute(){
 cfg.h=clamp(cfg.h,.05,Math.floor((capture()-.012)*100)/100);orbit=integrate();
 if($('ang')){$('ang').max=Math.floor((capture()-.012)*100)/100;$('ang').value=cfg.h;$('angVal').textContent=cfg.h.toFixed(2)}
 updateStudy();
 invalidate();
}
function fleetPanel(el){
 el.innerHTML='<div class="two"><div><div class="chartbox"><canvas id="map"></canvas></div><div id="gapLine"></div></div><div><div class="sub">NAV  /  09</div><h3>旗舰控制</h3><div class="list" id="drive"></div><h3>编队指令</h3><div class="list" id="formList"></div></div></div><div class="wide bayLink"><h3>进入舰桥 · 选择观察舰</h3><button id="gotoBay">三维舰库 <kbd>G</kbd></button></div><div class="grid" id="fleetList"></div><p>驾驶指令作用于旗舰。进入护航舰可观察旗舰与其他舰船的相对运动。</p><div class="wide"><span class="sub" id="navInfo"></span><button id="jump">预览穿越</button><button id="returnCam">返回舰队跟随</button></div>';
 addOptions('drive',['自动领航','手动接管'],+ui.manual,i=>{pilot(Boolean(i));if(i)closePanel()});
 const diagrams=[[[12,3],[7,8],[17,8],[2,13],[22,13]],[[2,8],[7,8],[12,8],[17,8],[22,8]],[[2,2],[7,5],[12,8],[17,11],[22,14]],[[12,2],[5,8],[12,8],[19,8],[12,14]]];
 addOptions('formList',forms.map((name,i)=>'<svg viewBox="0 0 24 17" fill="currentColor">'+diagrams[i].map(([x,y])=>'<path d="M'+x+' '+(y-2)+'l-2 4 2-.7 2 .7Z"/>').join('')+'</svg>'+name),ui.form,formation);
 addOptions('fleetList',labels.map((n,i)=>'<small>'+pad(i+1)+'</small>'+n+'号<small>'+fleetModels[i].role+'</small>'),ui.cam===1?ui.id:-1,i=>{view(1,i);closePanel()});
 $('jump').onclick=()=>{closePanel();view(0,0);speed(1);seek(65,true)};
 $('gotoBay').onclick=()=>openPanel(4);
 $('returnCam').onclick=()=>{view(0,0);closePanel()}
}
function labPanel(el){
 el.innerHTML=`<div class="two"><div class="chartbox"><canvas id="plot"></canvas></div><div>${readouts([['径向坐标 r','rad'],['外视界 r₊','hor'],['舰上固有时 τ','tau'],['局部速度 v / c','vel'],['场强 GM / r²','acc'],['潮汐差 Δa','tidal'],['径向方程残差','res'],['位置误差估计','err']])}</div></div>
 <p id="modelFlag"></p>
 <div class="wide"><h3>卡冈图雅 · Kerr 模型</h3><button id="defaults">恢复默认值</button></div>
 <div class="two"><div>${slider('mass','黑洞质量 M',5,9,.01,Math.log10(cfg.m))}${slider('ang','比角动量 h',.05,Math.floor((capture()-.012)*100)/100,.01,cfg.h)}</div>
 <div>${slider('spin','无量纲自旋 χ',0,.998,.001,cfg.spin)}${slider('span','潮汐基线 D',100,5000,50,cfg.span)}</div></div>
 <div class="row"><span>RK4 粗步长 Δs</span><select id="step" aria-label="积分步长">${[8,16,32,64,128,256].map(d=>'<option '+(cfg.step===1/d?'selected':'')+' value="'+d+'">1 / '+d+'</option>').join('')}</select><button id="csv">导出轨道 CSV</button></div>
 <details id="study"><summary>积分收敛检验　·　六档步长对照</summary><div id="studyResult"></div></details>
 <h3>轨道与误差</h3>
 <div class="formula">Rₛ = 2GM/c²　 x = r/Rₛ　 s = cτ/Rₛ<br>a = χ/2　h = Lᶻ/(cRₛ)　j = h − a<br>r₊ = Rₛ(1 + √(1 − χ²))/2<br>F(x) = 1/x − h²/x² + j²/x³<br>x′² = F(x)　 x″ = F′(x)/2<br>Δa = (GM D/r³) · (2 + 3j²/x²)</div>
 <p>赤道面顺行自由落体，E = 1，Q = 0。以入射 Kerr 方位角绘制轨迹。起点为 12 Rₛ，比角动量限制在俘获阈值内。调节质量会改变物理距离、固有时、场强和潮汐差，归一化轨道在相同自旋和 h 下不变。</p>
 <p>速度相对于当地零角动量观测者，视界处取外侧极限。GM/r² 仅作牛顿场强参照。自由落体的固有加速度为零。潮汐差取赤道潮汐张量最大拉伸本征值乘基线。操舵只改变局部编队位置。</p>
 <p>四阶 Runge–Kutta 同时以 Δs 和 Δs/2 计算。读数采用细步解。残差为 |x′² − F|，位置误差按最近同步点 |r细 − r粗| / 15 估算，接近机器精度时会受到舍入影响。播放时间经非线性压缩。</p>
 <p>每次改变自旋时，GPU 反向积分 Kerr 零测地线，缓存每条光线的前两次赤道交点。渲染时在光子环附近加密采样。节能模式使用更小的光路表。背景星光和更高阶光环采用近似偏折。亮度、盘纹方位和视场作电影化调节。通道为虚构场景，白洞外流使用反向采样的入射轨迹。抵达后停止轨道读数。</p>
 <p>参考资料　<a target="_blank" rel="noopener" href="https://arxiv.org/abs/1502.03808">卡冈图雅可视化</a>　<a target="_blank" rel="noopener" href="https://kerrgeopy.readthedocs.io/en/latest/notebooks/Trajectory.html">Kerr 测地线</a>　<a target="_blank" rel="noopener" href="https://academic.oup.com/mnras/article/527/3/6233/7453654">潮汐张量</a></p>`;
 $('study').ontoggle=()=>updateStudy(true);
 linkSlider('mass',(v,change)=>{if(change){cfg.m=10**v;updateStudy()}return mass()});
 linkSlider('spin',(v,change)=>{if(change){cfg.spin=v;recompute()}return v.toFixed(3)});
 linkSlider('ang',(v,change)=>{if(change){cfg.h=v;recompute()}return v.toFixed(2)});
 linkSlider('span',(v,change)=>{if(change)cfg.span=v;return comma(v)+' m'});
 $('step').onchange=()=>{cfg.step=1/(+$('step').value);recompute()};
 $('defaults').onclick=()=>{Object.assign(cfg,{m:1e8,spin:.6,h:1.45,span:1200,step:1/32});orbit=integrate();openPanel(1);invalidate()};
 $('csv').onclick=()=>{
 let d='mass_solar,spin,h,coarse_step,baseline_m,s,tau_s,x,r_m,dx_ds,psi_rad,GM_r2_m_s2,tide_m_s2,residual,err_est_m\r\n';
 const R=rs();for(let a of orbit.path){
 let r=a.x*R,g=MU_SUN*cfg.m/(r*r);
 d+=[cfg.m,cfg.spin,cfg.h,cfg.step,cfg.span,a.s,a.s*R/C,a.x,r,a.u,a.p,g,(2+3*((cfg.h-.5*cfg.spin)/a.x)**2)*g*cfg.span/r,a.e,a.err*R].join(',')+'\r\n'}
 downloadLocal(new Blob([d],{type:'text/csv'}),'Kerr-infall.csv')
 };
}
function downloadLocal(blob,name){
 const url=URL.createObjectURL(blob),link=document.createElement('a');
 link.download=name;link.href=url;link.click();setTimeout(()=>URL.revokeObjectURL(url),10000)
}
function saveShot(){
 if(contextLost)return;
 const canvas=renderer.domElement,q=ui.quality,stamp=secs(ui.time).replace(':','-');
 const file='Horizon-'+stamp+'-'+(ui.cam+1)+'-'+pad(ui.id+1)+'.png';
 // One fresh, HUD-free frame at the same aspect ratio. The encoder snapshots
 // the WebGL drawing buffer before restoring preview resolution and timing.
 const longSide=Math.min(maxTex,softDevice||compact?1920:3840);
 const ratio=Math.min(longSide/Math.max(W,H),Math.sqrt((softDevice||compact?2073600:8294400)/W/H));
 const width=Math.round(W*ratio),height=Math.round(H*ratio);
 const point=state(ui.time);
 try{
   ui.quality=softDevice?.55:1;
   setBufferSize(width,height,compact||softDevice?0:targetRT.samples);
   draw(ui.time,point,0,false);
   canvas.toBlob(blob=>{
     if(!blob){toast('保存失败，请重试');return}
     downloadLocal(blob,file);toast('已保存无界面画面　'+width+' × '+height)
   },'image/png')
 }catch(e){toast('显存不足，无法截取当前画面')}
 finally{
   ui.quality=q;resizeScene();draw(ui.time,point,0,false);
   resetClock();invalidate()
 }
}

function renderPanel(el){
 el.innerHTML=`<div><div class="wide"><span class="sub" id="fps"></span><span class="sub" id="profGrid"></span></div>
 <div class="wide perfLine"><span id="profTime"></span></div><h3>渲染精度</h3><div id="quality" class="list"></div><hr>
 <div class="lightGrid">${slider('ill','吸积盘发光强度',.25,1.6,.01,ui.light)}
 ${slider('neb','星云亮度',0,2,.01,ui.clouds)}
 ${slider('lens','背景光线偏折强度',0,1,.01,ui.lensing)}
 </div><div class="list" id="switches"></div><hr>
 <h3>声音 · 视界之后</h3><div class="two">${slider('musicMix','原创配乐',0,100,1,Math.round(mixer.music*100))}${slider('engineMix','引擎与气流',0,100,1,Math.round(mixer.engines*100))}</div>
 <div class="wide"><button id="screen">切换全屏</button><button id="silent">开启声音</button><button id="back">重置镜头</button></div><hr>

 <div class="list perfActions"><button id="watch">性能仪表 <kbd>B</kbd></button><button id="exportPerf">导出性能 CSV</button><button id="saveShot">无界面摄影 <kbd>K</kbd></button></div>
 <p>自动模式根据帧耗时调节分辨率。高精度允许原生 4K 输出。节能模式缓存星点并缩小光路表，飞行与避碰精度不变。P95 是最近一段时间内 95% 的帧间隔不超过的值。CPU 统计页面提交耗时，GPU 显示三维绘制抽样中位数，未采样时显示「—」。CSV 保留最近 720 帧。</p></div>`;
 $('watch').classList.toggle('active',!!ui.diagnostics);$('watch').setAttribute('aria-pressed',!!ui.diagnostics);
 $('watch').onclick=perf.toggled;$('exportPerf').onclick=perf.csv;$('saveShot').onclick=saveShot;
 addOptions('quality',['自动','节能','均衡','高精度'],[0,.55,.8,1].indexOf(ui.quality),i=>{ui.quality=[0,.55,.8,1][i];ui.auto=defaultScale();resetClock();resizeScene();invalidate()});
 for(let [id,key] of [['ill','light'],['neb','clouds'],['lens','lensing']])linkSlider(id,v=>{ui[key]=v;return Math.round(v*100)+'%'});
 for(let [key,v] of [['bloom','辉光'],['flow','飞尘'],['loop','循环航程']]){
 let b=document.createElement('button');const sync=()=>{b.textContent=v+' · '+(ui[key]?'开':'关');b.classList.toggle('active',ui[key])};
 b.onclick=()=>{ui[key]=!ui[key];invalidate();sync()};sync();$('switches').append(b)}
 mixerSettings();$('screen').onclick=fullscreen;$('silent').onclick=toggleAudio;syncAudio();$('back').onclick=()=>{home();closePanel()}
}
function helpPanel(el){
 el.innerHTML='<div class="readings helpList">'+[
 ['播放 / 暂停','Space'],['舰队跟随 / 舰桥 / 自由环绕','1 / 2 / 3'],['三维舰库 / 预览视界穿越','G / J'],['环视与缩放','拖动 / 滚轮或双指'],['进入指定舰桥','点击舰船'],['上一舰 / 下一舰','Q / E'],['接管旗舰 / 自动领航','M'],['左右与升降微调 / 推进','W A S D / Shift'],['切换编队','C'],['控制台 / 引力实验室','Tab / P'],['性能仪表 / 无界面摄影','B / K'],['隐藏界面 / 全屏','H / F'],['重置镜头 / 返回起点','双击 / R'],['关闭面板','Esc']].map(x=>'<span>'+x[0]+'</span><kbd>'+x[1]+'</kbd>').join('')+'</div><hr><p>拖动航程条回看任意时刻，点击阶段名称直接预览。自由视角下，拖动后会保持观察方向，双击空白处恢复自动环绕。接管后可在编队内操纵旗舰，护航舰自动跟随。触屏可用左侧摇杆及右侧推进按钮。</p><p>本航程采用卡冈图雅设定。入洞段计算自由落体参考轨迹，白洞连接与出射属于科幻假设。物理面板内可比较不同自旋、质量与积分步长，并导出入射轨迹。</p>';
}
function openPanel(i){
 tab=i;closePop();keys.clear();stick.x=stick.y=0;
 $('overlay').classList.add('open');$('panelCode').textContent='HE  /  '+pad(i+1)+'  ·  '+panelCodes[i];
 $('panelTitle').textContent=panelTitles[i];$('tabs').innerHTML='';addOptions('tabs',tabNames,i,openPanel);
 const el=$('body');el.innerHTML='';[fleetPanel,labPanel,renderPanel,helpPanel,hangarPanel][i](el);el.scrollTop=0;updatePanel(state(ui.time));if(tab===2)perf.update(performance.now(),true);invalidate();
}
function closePanel(){tab=-1;$('overlay').classList.remove('open');invalidate()}
function updatePanel(a){
 if(tab===0){fleetMap($('map'),false);writeText('navInfo','FLEET 09 / 09　'+names[a.stage]);
 writeText('gapLine',pad(minPair[0]+1)+' ↔ '+pad(minPair[1]+1)+'　最小净距 '+safeGap.toFixed(2)+' 场景单位')}
 if(tab===1){
  orbitMap(a);writeText('modelFlag',a.incoming?'入射测地线　·　双步长校验　·　固有时与播放时间分离':a.white?'科幻外流　·　表中数值为镜像轨道参考值':'当前阶段没有外部轨道解。图中保留入射轨迹供对照。');
  for(let [k,v] of Object.entries({rad:a.x.toFixed(5)+' Rₛ',hor:comma(horizon()*a.R/1000)+' km',tau:comma(a.tau,2)+' s',vel:a.beta.toFixed(7),acc:expo(a.g,3)+' m/s²',tidal:expo(a.tide,3)+' m/s²',res:expo(a.e),err:expo(a.err*a.R)+' m'})){
   writeText('p_'+k,a.valid||k==='hor'?v:'—')
  }
 }
 if(tab===2)perf.update(performance.now())
}
$('overlay').onpointermove=e=>{
 if(e.pointerType==='touch'||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 $('panel').style.setProperty('--tx',(0.5-e.clientY/H)*3.2+'deg');
 $('panel').style.setProperty('--ty',(e.clientX/W-.5)*4.2+'deg')
};
$('overlay').onclick=e=>{if(e.target===$('overlay'))closePanel()};
$('close').onclick=closePanel;

async function fullscreen(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{toast('当前浏览器不支持全屏')}
}
