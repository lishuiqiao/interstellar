// Independent reference for the proper time to the outer horizon.
// For a captured equatorial orbit x decreases monotonically. The first integral
// gives ds = -dx / sqrt(F). This path uses neither RK4 nor horizon event detection.
let gaussRule=null,latestStudy=null;
function gauss16(){
 if(gaussRule)return gaussRule;
 const rule=[];
 for(let i=1;i<=8;i++){
   let z=Math.cos(PI*(i-.25)/16.5),derivative;
   for(let pass=0;pass<16;pass++){
     let p=1,q=0;
     for(let k=1;k<=16;k++){
       const next=((2*k-1)*z*p-(k-1)*q)/k;q=p;p=next
     }
     derivative=16*(z*p-q)/(z*z-1);
     if(Math.abs(p/derivative)<1.2e-16)break;
     z-=p/derivative
   }
   const w=2/((1-z*z)*derivative*derivative);
   rule.push([z,w],[-z,w])
 }
 return gaussRule=rule
}
function referenceTime(h=cfg.h){
 const j=h-cfg.spin/2,rp=horizon(),nodes=gauss16();
 const integratePanels=n=>{
   const half=(X0-rp)/(2*n);
   let acc=0,carry=0;
   for(let i=0;i<n;i++){
     const center=rp+(2*i+1)*half;
     for(let k=0;k<nodes.length;k++){
       const x=center+half*nodes[k][0];
       const f=(x*(x-h*h)+j*j)/(x*x*x);
       const increment=nodes[k][1]/Math.sqrt(f)-carry;
       const next=acc+increment;carry=(next-acc)-increment;acc=next
     }
   }
   return acc*half
 };
 let n=2,s=integratePanels(n),delta=Infinity,clean=0;
 do{
   n*=2;const next=integratePanels(n);delta=Math.abs(s-next);s=next;
   clean=delta<64*Number.EPSILON*s?clean+1:0
 }while(n<256&&clean<2);
 return {s,delta,n,noise:Math.max(64*Number.EPSILON*s,4*delta)}
}
function convergenceTest(){
 const {spin,h}=cfg;
 if(latestStudy&&latestStudy.spin===spin&&latestStudy.h===h)return latestStudy;
 const ref=referenceTime(h);
 const rows=[];
 for(let n of [8,16,32,64,128,256]){
   const r=integrate(h,1/n,false),diff=Math.abs(r.s-ref.s),prev=rows[rows.length-1];
   const order=prev&&diff>ref.noise&&prev.diff>ref.noise?Math.log2(prev.diff/diff):null;
   rows.push({n,s:r.s,residual:r.maxE,diff,order,phi:r.phi})
 }
 return latestStudy={spin,h,ref,rows}
}
// The study is recalculated after input settles, and only in an expanded panel.
let studyTimer=0;
function updateStudy(immediate=false){
 clearTimeout(studyTimer);
 const panel=$('study');if(!panel||!panel.open||tab!==1)return;
 const el=$('studyResult');el.setAttribute('aria-busy','true');el.inert=true;
 function present(){
   if(panel!==$('study')||tab!==1||!panel.open)return;
   const {ref,rows}=convergenceTest(),scale=rs()/C;
   const value=v=>v===0?'0':v.toExponential(2);
   el.innerHTML='<div class="studyHead">固有时参考值　<strong>'+comma(ref.s*scale,6)+' s</strong></div>'+
    '<table><thead><tr><th>粗步长</th><th>到达误差 / s</th><th>最大残差</th><th>观测阶</th></tr></thead><tbody>'+
    rows.map(({n,diff,residual,order})=>'<tr'+(cfg.step===1/n?' class="chosen"':'')+'><td><button data-step="'+n+'" title="切换积分步长">1 / '+n+'</button></td><td>'+value(diff*scale)+'</td><td>'+value(residual)+'</td><td>'+(order==null?'—':order.toFixed(2))+'</td></tr>').join('')+'</tbody></table>'+
    '<p>以 16 点 Gauss–Legendre 求积独立计算从 12 Rₛ 到外视界的固有时。到达误差取细步解与参考值之差的绝对值，最大残差取整条入射轨迹的最大值。误差接近舍入噪声时不显示阶数。选取左列可切换步长。</p><div class="wide"><span class="sub">'+ref.n+' 段　·　数值对照</span><button id="studyCSV">导出对照 CSV</button></div>';
   el.removeAttribute('aria-busy');el.inert=false;
   el.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{
     $('step').value=b.dataset.step;$('step').dispatchEvent(new Event('change'))
   });
   $('studyCSV').onclick=()=>{
     const data=['mass_solar,spin,h,coarse_step,ref_proper_s,rk4_proper_s,abs_diff_s,max_residual,observed_order,azimuth_rad'];
     rows.forEach(r=>data.push([cfg.m,cfg.spin,cfg.h,1/r.n,ref.s*scale,r.s*scale,r.diff*scale,r.residual,r.order??'',r.phi].join(',')));
     downloadLocal(new Blob([data.join('\r\n')+'\r\n'],{type:'text/csv'}),'Horizon-convergence.csv')
   }
 }
 if(immediate)present();else studyTimer=setTimeout(present,130)
}
