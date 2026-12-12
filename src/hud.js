// Canvas instruments use CSS pixels independent of the 3D resolution.
const ice='#84ebff',white='#f1fbff',blue='#579bb3',gold='#ffc377';
const surfaceSizes=new WeakMap();
let viewportId=0;
function surface(el){
 let box=surfaceSizes.get(el);
 if(!box||box.id!==viewportId||!box.w){
   const full=el.id==='hud'||el.id==='coaming';
   box={w:full?W:el.clientWidth,h:full?H:el.clientHeight,id:viewportId};
   surfaceSizes.set(el,box)
 }
 const {w,h}=box,d=Math.min(devicePixelRatio,2);
 if(el.width!==Math.round(w*d)||el.height!==Math.round(h*d)){el.width=Math.round(w*d);el.height=Math.round(h*d)}
 const g=el.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);
 g.lineWidth=1;g.shadowBlur=0;g.textAlign='left';g.globalAlpha=1;return [g,w,h];
}
function line(g,points,color,width=1,close=false){
 g.beginPath();g.moveTo(...points[0]);for(let i=1;i<points.length;i++)g.lineTo(...points[i]);if(close)g.closePath();
 g.lineWidth=width;g.strokeStyle=color;g.stroke()
}
function poly(g,p,c){line(g,p,c,1,true);g.fillStyle=c;g.fill()}
function textAt(g,s,x,y,c=ice,size=11,align='left',font='Consolas,monospace'){
 g.fillStyle=c;g.textAlign=align;g.font=size+'px '+font;g.fillText(s,x,y)
}
function arc(g,x,y,r,c,start=0,end=TAU,width=1){
 if(r<0)return;
 g.beginPath();g.arc(x,y,r,start,end);g.strokeStyle=c;g.lineWidth=width;g.stroke()
}
function dot(g,x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
function graph(a){
 let [g,w,h]=surface($('graph'));if(w===0)return;
 const curve=[],values=[];
 for(let i=0;i<=48;i++){
  const f=a.s/orbit.s;
  const low=a.white?f:Math.max(0,Math.min(f-.16,.84));
  const s=clamp(low+(a.white?1-i/48:i/48)*.16)*orbit.s;
  const x=atS(s).x;values.push(1/(x*x));
 }
 const lo=Math.min(...values),hi=Math.max(...values);
 for(let j=0;j<3;j++)line(g,[[0,3+j*(h-7)/2],[w,3+j*(h-7)/2]],'#7cbec12b');
 for(let i=0;i<=48;i++)curve.push([i*(w-4)/48+1,h-5-(h-10)*(values[i]-lo)/Math.max(1e-10,hi-lo)]);
 let grad=g.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#59e8fc52');grad.addColorStop(1,'#59e8fc00');
 line(g,curve,'#74deef',1.4);g.lineTo(w,h);g.lineTo(0,h);g.fillStyle=grad;g.fill();
 let idx=a.white?48:Math.floor(clamp(a.s/(orbit.s*.16))*48);
 g.shadowBlur=6;g.shadowColor=ice;dot(g,...curve[idx],2.4,ice)
}
function orbitMap(a){
 let [g,w,h]=surface($('plot')),x=w*.45,y=h*.5,k=Math.min(h*.73,w*.43)/X0;
 for(let j=0;j<13;j+=3)arc(g,x,y,j*k,'#5ae6ff29');
 line(g,[[0,y],[w,y]],'#67daf53d');line(g,[[x,0],[x,h]],'#67daf53d');
 const project=p=>[x+Math.cos(p.p-.46)*p.x*k,y+Math.sin(p.p-.46)*p.x*k];
 if(!orbit.plot||orbit.plot.width!==w||orbit.plot.height!==h){
   const step=Math.max(1,Math.ceil(orbit.path.length/480)),pts=[];
   for(let j=0;j<orbit.path.length-1;j+=step)pts.push(orbit.path[j]);
   pts.push(orbit.path[orbit.path.length-1]);
   const pixels=pts.map(project),path=new Path2D();
   pixels.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));
   orbit.plot={width:w,height:h,pts,pixels,path}
 }
 const {pts,pixels,path}=orbit.plot;g.strokeStyle='#598a99';g.lineWidth=1.25;g.stroke(path);
 if(a.valid){
   const here=project(a);g.beginPath();
   for(let j=0;j<pts.length&&pts[j].s<a.s;j++)g.lineTo(pixels[j][0],pixels[j][1]);
   g.lineTo(here[0],here[1]);g.lineWidth=1.75;g.strokeStyle=ice;g.stroke();dot(g,...here,3.2,white)
 }
 dot(g,x,y,horizon()*k,'black');arc(g,x,y,horizon()*k,gold,0,TAU,1.6);
 textAt(g,'KERR  /  r, ψ',9,14);textAt(g,'12 Rₛ',w-9,h-7,blue,11,'right')
}
function radar(g,x,y,r,local){
 g.save();g.translate(x,y);
 const a=ships[local?ui.id:0].o;
 const grad=g.createRadialGradient(0,0,0,0,0,r);
 grad.addColorStop(0,'#1f61777a');grad.addColorStop(1,'#071925aa');dot(g,0,0,r,grad);
 for(let i=1;i<=4;i++)arc(g,0,0,r*i/4,'#71defc51');
 arc(g,0,0,r+3,'#83eeffbd',3.82,5.59,2);arc(g,0,0,r+3,'#83eeffbd',.66,2.48,2);
 for(let j=0;j<36;j++){
  let q=j*PI/18;line(g,[[Math.cos(q)*r,Math.sin(q)*r],[Math.cos(q)*(j%9?r-3:4),Math.sin(q)*(j%9?r-3:4)]],'#78defb65')
 }
 const sweep=ui.time*.89;
 for(let j=0;j<24;j++){g.globalAlpha=.014+j*.005;const a=sweep+(j-24)*.041;poly(g,[[0,0],[Math.sin(a)*r,Math.cos(a)*r],[Math.sin(a+.042)*r,Math.cos(a+.042)*r]],ice)}
 g.globalAlpha=1;
 const q=vec(),rot=local?a.quaternion.clone().invert():null;
 for(let i=0;i<9;i++){
 q.subVectors(ships[i].o.position,a.position);if(local)q.applyQuaternion(rot);
 let k=r/Math.max(42,Math.hypot(q.x,q.z)+3),p=q.x*k,t=q.z*k;
 let c=!i?gold:local&&i===ui.id?white:ice;
 poly(g,[[p,t-3.8],[p-2.7,t+2.8],[p,t+1.3],[p+2.7,t+2.8]],c)
 }
 g.restore()
}
function fleetMap(el){
 const [g,w,h]=surface(el);
 const cx=w*.5,cy=h*.52;
 const k=Math.min((w-28)/52,(h-34)/33);
 const proj=(x,y,z)=>[cx+x*k,cy+(z+10)*k*.59-y*k*.95];
 for(let x=-25;x<=25;x+=5)line(g,[proj(x,0,-37),proj(x,0,15)],'#65d5f626');
 for(let z=-35;z<=15;z+=5)line(g,[proj(-25,0,z),proj(25,0,z)],'#65d5f621');
 for(let r=6;r<=24;r+=6){g.beginPath();g.ellipse(cx,cy,r*k,r*k*.59,0,0,TAU);g.strokeStyle='#75eaff53';g.stroke()}
 let scan=ui.time*.75;
 line(g,[[cx,cy],[cx+24*k*Math.cos(scan),cy+24*k*.59*Math.sin(scan)]],'#60edff8f');
 const coords=[];
 for(let i=8;i>=0;i--){
   const p=ships[i].o.position;
   const [x,y]=proj(p.x,p.y,p.z),base=proj(p.x,0,p.z);
   const c=(!i?gold:ui.id===i&&ui.cam>0?white:ice),q=i===0?1.16:.86;
   line(g,[base,[x,y]],'#b5edff80');dot(g,...base,1.5,'#bef8ff');
   g.save();g.translate(x,y);g.scale(q,q);g.rotate(-ships[i].o.rotation.y);
   g.shadowColor=c;g.shadowBlur=softDevice?0:8;
   g.drawImage(silhouette(i),-11,-11,22,22);
   g.shadowBlur=0;g.restore();
   textAt(g,pad(i+1),x+10,y-2,c,10);coords.push([x,y,i])
 }
 el.onclick=e=>{
   const r=el.getBoundingClientRect();
   let best=22,found=-1;
   for(const [x,y,i] of coords){
    let d=Math.hypot((e.clientX-r.left)/r.width*w-x,(e.clientY-r.top)/r.height*h-y);
    if(d<best){found=i;best=d}
   }
   if(found>=0){view(1,found);closePanel()}
 };
 textAt(g,'REL  /  XZ',8,14);textAt(g,'09',w-10,14,ice,13,'right');
 textAt(g,'点击舰影进入舰桥',9,h-6,'#9bc7d5',11)
}
function marker(g,a){
 if(ui.cam===1||a.tunnel||a.end||W<815||H<520||!a.valid)return;
 const center=vec(skyU.target.value.x,skyU.target.value.y,skyU.turn.value?1:-1).applyQuaternion(cam.quaternion.clone().invert());
 if(center.z>-.35)return;
 const f=H/skyU.fov.value;
 let x=W*.5-center.x/center.z*f,y=H*.5+center.y/center.z*f;
 let r=skyU.radius.value*f;
 x+=r*1.24;y-=r*.60;
 if(x>W-260||x<.35*W||y<H*.2||y>H*.56)return;
 g.save();g.shadowColor='#03101c';g.shadowBlur=softDevice?0:5;
 let c=white;
 arc(g,x,y,3,c);line(g,[[x+3,y-2],[x+32,y-31],[x+55,y-31]],'#d8eef99c');
 textAt(g,a.white?'白洞 · 模拟出口':'卡冈图雅',x+64,y-34,c,14,'left','"Microsoft YaHei",sans-serif');
 textAt(g,(a.white?'OUT   ':'KERR   ')+a.x.toFixed(2)+' Rₛ',x+64,y-14,'#c9d7e7',12);
 g.restore()
}
let deckId=-1;
function paintCoaming(g){
 // Cockpit coaming, laminated window ribs and glancing light on their inner edges
 for(let side of [1,-1]){
  g.save();if(side<0){g.translate(W,0);g.scale(-1,1)}
  let b=Math.min(W*.205,H*.40);
  let grad=g.createLinearGradient(0,H*.65,b,0);
  grad.addColorStop(0,'#0e1925');grad.addColorStop(.54,'#1f2b3c');grad.addColorStop(.94,'#040b13');grad.addColorStop(1,'#49596a');
  let rib=[[0,H*.78],[0,H*.44],[b*.89,-1],[b*1.26,-1],[b*.94,H*.103],[b*.68,H*.167],[b*.24,H*.52],[b*.23,H*.73]];
  poly(g,rib,grad);line(g,rib.slice(3),'#8aa4b064',4);line(g,rib.slice(4),'#101720',2);
  line(g,[[0,H*.57],[b*.55,H*.158],[b*.8,H*.092],[b*1.015,0]],'#03070c',b*.12);
  line(g,[[0,H*.57],[b*.55,H*.158],[b*.8,H*.092],[b*1.015,0]],'#334454',b*.029);
  for(let j=0;j<4;j++)line(g,[[b*(.635-j*.026),H*(.177+j*.021)],[b*(.63-j*.026),H*(.188+j*.021)]],ice,2);
  const base=[[0,H*.626],[b*.70,H*.683],[b*1.05,H*.74],[W*.435,H*.803],[W*.50,H*.796],[W*.502,H],[0,H]];
  let pad=g.createLinearGradient(0,H*.66,0,H);pad.addColorStop(0,'#323e4a');pad.addColorStop(.45,'#08121d');pad.addColorStop(1,'#02060c');
  poly(g,base,pad);line(g,base.slice(0,5),'#b9d6dd73',3);
  g.translate(0,11);line(g,base.slice(0,5),'#060d14',9);line(g,base.slice(0,4),'#68c0ce87',1.5);
  g.restore()
 }
}
function bridgeHUD(g,a){
 const narrow=W<650,unit=clamp(H/780,.63,1.38),cx=W/2,cy=H*.465;
 const hull=ships[ui.id].o;
 const ox=helm.vx*1.7,oy=helm.vy*1.7;
 const deck=H-Math.max(118,H*.164);
 if(deckId!==viewportId){
   paintCoaming(surface($('coaming'))[0]);deckId=viewportId
 }
 // Project real ship positions into the windscreen
 g.save();g.shadowColor='#031019';g.shadowBlur=softDevice?0:5;
 for(let i=0;i<9;i++){
  if(i===ui.id)continue;const p=ships[i].o.position.clone().project(cam);
  if(p.z<0||p.z>1||Math.abs(p.x)>.88||Math.abs(p.y)>.62)continue;
  let x=cx*(p.x+1),y=(1-p.y)*H*.5;
  let r=clamp(ships[i].o.scale.x*6.8*H/skyU.fov.value/hull.position.distanceTo(ships[i].o.position),7,64);
  const c=i?'#83efffee':gold;
  for(let s of [-1,1])line(g,[[x+s*(r-5),y-9],[x+s*r,y-9],[x+s*r,y+9],[x+s*(r-5),y+9]],c);
  textAt(g,labels[i]+' '+pad(i+1),x,y+25,c,10,'center')
 }
 // Perspective flight-path grid
 g.save();g.shadowBlur=0;g.beginPath();g.moveTo(W*.05,H*.4);g.lineTo(W*.95,H*.4);g.lineTo(W*.95,H*.64);g.lineTo(W*.72,H*.765);g.lineTo(W*.5,H*.79);g.lineTo(W*.28,H*.765);g.lineTo(W*.05,H*.64);g.closePath();g.clip();
 let vx=cx+ox*2,vy=cy+oy;
 g.lineWidth=1;g.strokeStyle='#69dff52b';g.beginPath();
 for(let i=-12;i<=12;i++){g.moveTo(vx+i*W*.011,vy+H*.052);g.lineTo(vx+i*W*.082,H*.795)}
 g.stroke();g.strokeStyle='#83d7f029';g.beginPath();
 for(let i=0;i<=9;i++){let y=vy+H*(.053+.28*(i/9)**2);g.moveTo(W*.17,y);g.lineTo(W*.83,y)}g.stroke()
 g.restore();g.translate(cx+ox,cy+oy);g.rotate(-cam.rotation.z*.53);
 const marks=narrow?0:3;
 for(let i=-marks;i<=marks;i++){
  const y=i*32*unit;
  for(let s of [-1,1]){
  const r=(i?59:31)*unit;
  line(g,[[s*r,y],[s*(r+28*unit),y],[s*(r+28*unit),y+(i<0?5:-5)]],i?'#7ed9ea9d':ice);
  if(i)textAt(g,String(Math.round(cam.rotation.x*57.3-i*5)),s*104*unit,y+3,'#c2f8ff',10,'center')
  }
 }
 arc(g,0,0,17*unit,ice,.18,2.96,1.5);arc(g,0,0,17*unit,ice,3.33,6.1,1.5);dot(g,0,0,2,white);
 line(g,[[-22,1],[-8,1],[0,6],[8,1],[22,1]],ice,1.5);
 g.restore();
 let y0=narrow?158:Math.max(152,H*.209);
 const heading=((360-cam.rotation.y/PI*180+a.p/PI*180)%360+360)%360;
 if(H>570){
 for(let i=-15;i<=15;i++){
  let x=cx+(i-heading%1)*Math.min(12,W*.022);
  const value=(Math.floor(heading)+i+360)%360;
  line(g,[[x,y0],[x,y0+(value%5?4:9)]],'#abf4ffc6');if(value%5===0)textAt(g,String(value).padStart(3,'0'),x,y0+23,'#c5eeff',10,'center')
 }
 poly(g,[[cx-4,y0-6],[cx+4,y0-6],[cx,y0-1]],ice)}
 if(H<300)return;
 // Paired holographic screens with slight independent parallax
 const y=H<440?H*.64:deck-H*.09+oy*.4;
 let width=Math.min(290*unit,W*.245),h=clamp(H*.16,90,177);if(narrow){width=W*.43;h=87}if(H<440){h=68;width=Math.min(W*.29,216)}
 for(let s of [-1,1]){
 g.save();g.translate(cx+s*W*(narrow?.245:.32)+ox*.43,y);
 g.transform(1,-s*.075,0,1,0,0);
 let x=width*.5,z=h*.5;
 const pts=[[-x,-z+10],[-x+10,-z],[x-16,-z],[x,-z+16],[x,z-7],[x-7,z],[-x,z]];
 let glow=g.createLinearGradient(-x,0,x,0);glow.addColorStop(0,'#0b3442d9');glow.addColorStop(1,'#041625f0');
 poly(g,pts,glow);line(g,pts,'#70dfff82',1,true);line(g,[[-x+10,-z],[-x+width*.27,-z]],ice,2);
 g.shadowColor='#55dcfa';g.shadowBlur=0;
 if(s<0){
   radar(g,-x+z+7,0,z*.79,true);
   g.shadowBlur=softDevice?0:4;
   textAt(g,'RADAR  /  09',-x+h+9,-z*.5,ice,narrow||H<440?9:11);
   textAt(g,forms[ui.form],-x+h+9,-1,white,narrow||H<440?11:14);
   textAt(g,labels[ui.id]+'号',-x+h+9,z*.44,ice,narrow||H<440?10:13)
 }else{
  const rows=[['GRAV',a.valid?expo(a.g,2)+' m/s²':'—'],['TIDE',a.valid?expo(a.tide)+' m/s²':'—'],['VEL',a.valid?a.beta.toFixed(5)+' c':'—'],['RAD',a.valid?a.x.toFixed(4)+' Rs':'—']];
  rows.forEach(([k,v],i)=>{
   let yy=(i-1.5)*h/5+4;textAt(g,k,-x+13,yy,ice,narrow||H<440?9:12);textAt(g,v,x-14,yy,white,narrow||H<440?10:13,'right');
   if(i<3)line(g,[[-x+12,yy+h*.062],[x-12,yy+h*.062]],'#7defff38')
  })
 }
 g.restore()
 }
 if(!narrow&&H>=440){
 g.save();g.shadowColor='#03151c';g.shadowBlur=softDevice?0:8;
 textAt(g,a.valid?names[a.stage]+'  /  '+a.x.toFixed(3)+' Rₛ':names[a.stage]+'  /  SIM',cx,y-26,ice,13,'center');
 const max=clamp(W*.14,120,260),n=38;
 for(let i=0;i<n;i++){const px=cx+(i/n-.5)*max;line(g,[[px,y-6],[px,y+(i%5?3:8)]],i/n<(a.valid?a.beta:a.bridge)?ice:'#43687e',max/n-2)}
 textAt(g,'HE–'+pad(ui.id+1)+'    '+(ui.manual?'MANUAL':'AUTO')+'    '+secs(ui.time),cx,y+29,'#98d9ed',11,'center');g.restore()
 }
}
let hasOverlay=true;
function drawHUD(a){
 if(!ui.hud)return;
 const visible=ui.cam===1||a.valid&&W>=815&&H>=520;
 if(!visible&&!hasOverlay)return;
 const [g]=surface($('hud'));
 hasOverlay=visible;
 if(ui.cam===1)bridgeHUD(g,a);else if(visible)marker(g,a)
}
