// Reference optical routines from the previous Horizon version, for offline tests only.
// Null-geodesic transfer table. Start at infinity: u=Rs/r, u'(0)=1/b, u'' = -u + 3u^2/2.
// Encode u(phi) and exit angle using two UNORM8 pairs. Extra sampling near b_crit.
function transfer(){
 const w=2048,H=512,bcrit=Math.sqrt(27)/2, d=PI*3/(H-1),buf=new Uint8Array(w*H*4);
 for(let i=0;i<w;i++){
   const k=i/(w-1),b=bcrit*(1+Math.pow(2*k-1,3)*(k<.5?1:9));
   let y=0,v=1/Math.max(.003,b),exit=0,hit=false;
   for(let j=0;j<H;j++){
     let a=Math.round(65535*clamp(y)),pos=(j*w+i)*4;
     buf[pos]=a>>8;buf[pos+1]=a&255;
     if(hit||exit)continue;
     let f1=y*(1.5*y-1),y2=y+v*d*.5,v2=v+f1*d*.5,f2=y2*(1.5*y2-1),
     y3=y+v2*d*.5,v3=v+f2*d*.5,f3=y3*(1.5*y3-1),y4=y+v3*d,v4=v+f3*d,f4=y4*(1.5*y4-1);
     const y0=y;y+=d*(v+2*v2+2*v3+v4)/6;v+=d*(f1+2*f2+2*f3+f4)/6;
     if(y>1){hit=true;y=1}
     if(y<0){exit=(j+y0/(y0-y))*d;y=0}
   }
   const c=Math.round(65535*clamp(exit/(3*PI)));
   for(let j=0;j<H;j++){const p=(j*w+i)*4;buf[p+2]=c>>8;buf[p+3]=c&255}
 }
 return {buf,w,H}
}
// Project the critical curve of unstable spherical Kerr photon orbits.
// r, xi, eta in this function use GM/c², not Rs. Observer cos(i) = 0.09.
function shadowProfile(spin){
 const n=1024,values=new Uint8Array(n*4),c=.09,s=Math.sqrt(1-c*c),a=spin;
 function edge(r){
   const xi=(r*r*(r-3)+a*a*(r+1))/(a*(1-r)),eta=r**3*(4*a*a-r*(r-3)**2)/(a*a*(1-r)**2);
   return [-xi/s,eta+c*c*(a*a-xi*xi/(s*s))]
 }
 function root(l,h,condition){
   for(let i=0;i<47;i++){let m=(l+h)*.5;if(condition(m))l=m;else h=m}
   return (l+h)*.5;
 }
 let offset=0;
 if(a>1e-5){
   const l=root(1+Math.sqrt(1-a*a),3,r=>edge(r)[1]<0);
   const h=root(3,4.1,r=>edge(r)[1]>0);
   const mid=(edge(l)[0]+edge(h)[0])*.5;
   offset=mid*.5;
   const hit=r=>{let [x,b]=edge(r);x-=mid;const d=Math.sqrt(x*x+Math.max(b,0));return [x/d,d]};
   for(let k=0;k<n;k++){
     let q=k*2/(n-1)-1;
     let r=root(l,h,r=>hit(r)[0]<q);
     let d=hit(r)[1]/Math.sqrt(27);
     let v=Math.round(clamp(d/1.25)*65535);
     values[k*4]=v>>8;values[k*4+1]=v&255;
   }
 }else for(let i=0;i<values.length;i++)values[i]=204;
 return {values,offset}
}
