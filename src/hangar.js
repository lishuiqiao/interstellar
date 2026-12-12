// All outlines are orthographic top views of the corresponding flight mesh.
function paintOutline(model,geo){
 const canvas=document.createElement('canvas');
 canvas.width=224;canvas.height=224;
 const g=canvas.getContext('2d'),p=geo.getAttribute('position'),ix=geo.index.array;
 const m=geo.boundingBox.getCenter(vec()),size=geo.boundingBox.getSize(vec());
 const k=202/Math.max(size.x,size.z);
 g.translate(112,112);g.scale(k,k);g.translate(-m.x,-m.z);
 g.fillStyle='#bef5ff';
 for(let i=0;i<ix.length;i+=3){
  g.beginPath();g.moveTo(p.getX(ix[i]),p.getZ(ix[i]));
  for(let j=1;j<=2;j++)g.lineTo(p.getX(ix[i+j]),p.getZ(ix[i+j]));
  g.closePath();g.fill()
 }
 model.silhouette=canvas;
}
function silhouette(i){
 const m=fleetModels[i];if(!m.silhouette)paintOutline(m,bodies[i].geometry);
 return m.silhouette;
}
let bay=null;
function hangarPanel(el){
 el.innerHTML='<div id="bay"><div id="bayView"><div class="bayTitle"><small id="shipNo"></small><h2 id="vessel"></h2></div><div class="bayCaption" id="bayStats"></div><div class="bayActions"><button id="spinModel"></button><button id="bow">看舰首</button><button id="topView">俯视</button></div></div><div class="bayList"></div><div class="wide"><span class="note">拖动旋转 · 滚轮或双指缩放</span><div class="list"><button id="observe">自由跟拍</button><button id="board">进入舰桥</button></div></div></div>';
 if(!bay){
   const canvas=document.createElement('canvas'),rend=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
   const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(32,1,.1,150);
   const mat=hullMat.clone();
   mat.uniforms.ambient.value=1.34;mat.uniforms.cold.value=.31;mat.uniforms.power.value=0;
   mat.uniforms.flareRim.value=.16;mat.uniforms.shadowing.value=0;
   const model=new THREE.Mesh(bodies[0].geometry,mat);scene.add(model);
   const jets=new THREE.Mesh(ships[0].o.children[1].geometry,plumeMat.clone());scene.add(jets);
   jets.material.uniforms.power.value=-.54;
   // Preserve a premultiplied transparent background outside the engine light.
   jets.material.blending=THREE.CustomBlending;
   jets.material.blendSrc=THREE.OneFactor;jets.material.blendDst=THREE.OneFactor;
   jets.material.fragmentShader=jets.material.fragmentShader.replace('gl_FragColor=vec4(c*','vec3 glow=c*').replace('5.,x)),1.);','5.,x));gl_FragColor=vec4(glow,min(1.,max(glow.r,max(glow.g,glow.b))));');
   jets.frustumCulled=false;
   bay={canvas,rend,scene,camera,model,jets,id:0,mat,angle:0,pitch:0,zoom:1,spin:!matchMedia('(prefers-reduced-motion:reduce)').matches,stamp:0};
 }
 $('bayView').prepend(bay.canvas);
 fleetModels.forEach((v,i)=>{
   const b=document.createElement('button'),cv=document.createElement('canvas');
   cv.width=cv.height=108;cv.getContext('2d').drawImage(silhouette(i),0,0,108,108);
   b.append(cv,v.name);b.title=v.name+'号 · '+v.role;b.onclick=()=>chooseHull(i);
   el.querySelector('.bayList').append(b)
 });
 const touches=new Map(),cv=bay.canvas;
 const changeZoom=k=>{bay.zoom=clamp(k,.64,2.45);bay.stamp=0};
 const spread=()=>{const [a,b]=[...touches.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
 cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY});setSpin(false)};
 cv.onpointermove=e=>{
   const p=touches.get(e.pointerId);if(!p)return;
   const dx=e.clientX-p.x,dy=e.clientY-p.y,len=touches.size>1?spread():0;
   p.x=e.clientX;p.y=e.clientY;
   if(len>0){changeZoom(bay.zoom*spread()/len);return}
   bay.angle-=dx*.011;bay.pitch=clamp(bay.pitch+dy*.009,-1.566,1.566);bay.stamp=0
 };
 cv.onlostpointercapture=e=>touches.delete(e.pointerId);
 cv.onwheel=e=>{e.preventDefault();changeZoom(bay.zoom*Math.exp(-e.deltaY*.0013))};
 cv.ondblclick=()=>chooseHull(bay.id);
 $('spinModel').onclick=()=>setSpin(!bay.spin);
 $('bow').onclick=()=>{setSpin(false);bay.angle=2.92;bay.pitch=.32;bay.zoom=1};
 $('topView').onclick=()=>{setSpin(false);bay.angle=0;bay.pitch=1.568;bay.zoom=1};
 $('observe').onclick=()=>{closePanel();view(2,bay.id)};
 $('board').onclick=()=>{closePanel();view(1,bay.id)};
 chooseHull(ui.id);setSpin(bay.spin);drawHangar(performance.now())
}
function setSpin(on){bay.spin=on;$('spinModel').textContent=on?'停止旋转':'自动旋转';bay.stamp=0}
function chooseHull(i){
 i=(i+9)%9;
 const f=fleetModels[i],geo=bodies[i].geometry;
 bay.id=i;bay.angle=-.61;bay.pitch=.54;bay.zoom=1;bay.stamp=0;
 bay.model.geometry=geo;bay.jets.geometry=ships[i].o.children[1].geometry;
 bay.model.position.copy(geo.boundingSphere.center).negate();bay.jets.position.copy(bay.model.position);
 $('shipNo').textContent='HE–'+pad(i+1)+'  /  '+f.code.toUpperCase();
 $('vessel').textContent=f.name+'号 · '+f.role;
 $('bayStats').textContent=comma(f.triangles)+' 三角面　/　'+f.ports.length+' 组推进器';
 all('.bayList button').forEach((b,j)=>b.classList.toggle('selected',j===i))
}
function drawHangar(now){
 if(!bay||tab!==4)return;
 const b=bay,{canvas,model,camera,rend}=b;
 if(now-b.stamp<16)return;
 const dt=b.stamp?Math.min(.04,(now-b.stamp)/1000):0;
 b.stamp=now;
 let w=canvas.clientWidth,h=canvas.clientHeight;if(w*h===0)return;
 const d=Math.min(2,devicePixelRatio*1.22),nx=Math.floor(w*d),ny=Math.floor(h*d);
 if(canvas.width!==nx||canvas.height!==ny)rend.setSize(nx,ny,false);
 if(b.spin)b.angle+=.27*dt;
 const R=model.geometry.boundingSphere.radius;
 camera.aspect=w/h;
 const dist=R/(Math.sin(16*PI/180)*Math.min(1,camera.aspect)*.97*b.zoom);
 camera.position.set(Math.sin(b.angle)*Math.cos(b.pitch),Math.sin(b.pitch),Math.cos(b.angle)*Math.cos(b.pitch)).multiplyScalar(dist);
 camera.lookAt(0,0,0);camera.updateProjectionMatrix();
 b.mat.uniforms.clock.value=now/1000;b.jets.material.uniforms.t.value=now/1000;
 rend.render(b.scene,camera);
}
