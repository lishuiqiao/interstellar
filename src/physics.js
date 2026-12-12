'use strict';
const TAU=2*Math.PI, PI=Math.PI, clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), mix=(a,b,t)=>a+(b-a)*t;
function ramp(a,b,x){let f=clamp((x-a)/(b-a));return f*f*(3-2*f)}
const C=299792458, MU_SUN=1.3271244e20, X0=12, T=150, IN=78, OUT=98, ARR=128;
const cfg={m:1e8,spin:.6,h:1.45,step:1/32,span:1200};
const rs=()=>2*MU_SUN*cfg.m/(C*C);
// x = r/Rs, s = c tau/Rs, u = dx/ds, h = L/(c Rs). Equatorial Kerr geodesic, E=1.
const horizon=()=>.5*(1+Math.sqrt(1-cfg.spin**2));
const capture=()=>1+Math.sqrt(1-cfg.spin);
// Ingoing Kerr azimuth avoids the Boyer-Lindquist coordinate singularity.
function az(x,v,h){
 const a=cfg.spin*.5,j=h-a;
 return (j+a*(x*x+j*j)/(x*x-a*j-x*x*v))/(x*x)
}
function acc(x,h){const k=1/x;return k*k*(-.5+h*h*k-1.5*(h-cfg.spin*.5)**2*k*k)}
function potential(x,h){return 1-1/x+(h*h-(h-.5*cfg.spin)**2/x)/(x*x)}
function advance(a,d,h){
 const {x,u,p}=a, f=d/2;
 const k1=acc(x,h), x2=x+u*f,u2=u+k1*f,k2=acc(x2,h),
 x3=x+u2*f,u3=u+k2*f,k3=acc(x3,h),x4=x+u3*d,u4=u+k3*d,k4=acc(x4,h);
 return {x:x+d*(u+2*u2+2*u3+u4)/6,u:u+d*(k1+2*k2+2*k3+k4)/6,p:p+d*(az(x,u,h)+2*az(x2,u2,h)+2*az(x3,u3,h)+az(x4,u4,h))/6};
}
function integrate(h=cfg.h,d=cfg.step,retain=true){
 const rp=horizon();let count=0;
 let a={x:X0,u:-Math.sqrt(1-potential(X0,h)),p:0}, b={...a}, path=[],s=0,err=0,maxE=0;
 const store=()=>{
   const e=Math.abs(b.u*b.u+potential(b.x,h)-1);
   err=Math.abs(a.x-b.x)/15;maxE=Math.max(maxE,e);
   count++;if(retain)path.push({x:b.x,u:b.u,p:b.p,s,err,e,maxE});
 };
 store();
 while(b.x>rp&&count<100000){
   const twice=dt=>advance(advance(b,dt/2,h),dt/2,h);
   let dt=d, next=twice(d);
   if(next.x<=rp){
     let low=0,high=d;
     for(let q=0;q<43;q++){let mid=(low+high)/2;if(twice(mid).x>rp) low=mid;else high=mid}
     dt=high;next=twice(dt);next.x=rp;
   }
   a=advance(a,dt,h);b=next;s+=dt;store();
 }
 return {path,d,h,s,phi:b.p,err,maxE}
}
let orbit=integrate();
// Synchronized step pair is integrated up to each display instant. Avoid linearly interpolating a geodesic.
function atS(s,o=orbit) {
 s=clamp(s,0,o.s);
 const a=o.path[Math.min(o.path.length-1,Math.floor(s/o.d))];
 if(s>=o.s) return o.path[o.path.length-1];
 const dt=(s-a.s)/2;
 const b=advance(advance(a,dt,o.h),dt,o.h);
 return {...b,s,err:a.err,e:Math.abs(b.u*b.u+potential(b.x,o.h)-1),maxE:a.maxE};
}
function state(t){
 const incoming=t<=IN, tunnel=t>IN&&t<OUT, white=t>=OUT&&t<ARR, end=t>=ARR;
 const frac=incoming?t/IN:white?1-(t-OUT)/(ARR-OUT):tunnel?1:0;
 const a=atS(orbit.s*(1-Math.pow(1-frac,1.30)));
 const x=Math.max(horizon(),a.x),R=rs(),r=R*x,mu=MU_SUN*cfg.m;
 const aa=cfg.spin/2, delta=x*x-x+aa*aa, A=(x*x+aa*aa)**2-aa*aa*delta;
 const lapse=x*Math.sqrt(Math.max(delta,0))/Math.sqrt(A), omega=aa*x/A;
 const gamma=lapse/(1-omega*cfg.h);
 const beta=Math.sqrt(Math.max(0,1-gamma**2)), g=mu/(r*r), tide=(2+3*((cfg.h-aa)/x)**2)*g*cfg.span/r;
 const s=white?orbit.s-a.s:a.s, tau=s*R/C;
 return {...a,x,R,r,g,beta,tide,gamma,tau,frac,incoming,tunnel,white,end,valid:incoming||white,
   // A light front moves from the optical axis to the edge and back.
   // Presentation intervals are in seconds on the film timeline.
   bridge:ramp(IN-1,IN+5.5,t)*(1-ramp(OUT-4,OUT+3,t)),
   capture:ramp(58,77,t),
   plunge:ramp(68,79,t),
   dark:ramp(70,78.6,t)*(1-ramp(79,85,t)),
   crest:ramp(91,98,t)*(1-ramp(98,104,t)),
   flash:.062*Math.exp(-((t-98.35)**2)/1.55),
   destination:ramp(ARR-8,ARR+2,t),stage:t<40?0:t<IN?1:t<OUT?2:t<ARR?3:4};
}

// Project the Kerr critical curve for a distant observer, cos(i)=0.09.
// u=r/(GM/c²)−1, A=a sin(i), D=1−a², X=−xi/sin(i).
// After shifting the screen origin to the horizontal midpoint Xc, set
// rho²=X²+Y²−2XXc+Xc², q=(X−Xc)/rho.  The ratio of derivatives reduces to
// (d rho² / du)/(2 dX / du) = B = A(1+2/u)−Xc.  Hence d rho/dq=B/(1−q B/rho).
// This avoids a separate nonlinear solve for each of the 1024 texture samples.
function shadowProfile(spin,values=new Uint8Array(4096)){
 const a=spin,n=1024,dx=2/(n-1),c2=.0081;
 if(a<=1e-5){values.fill(204);return {values,offset:0}}
 const a2=a*a,D=1-a2,A=a*Math.sqrt(1-c2);
 const X=u=>(u*u-(3-a2)-2*D/u)/A;
 const S=u=>2*u*u+8*u+6+a2*(1+c2)-4*D*(1+1/u)/u;
 function end(lo,hi,enters){
   for(let j=0;j<47;j++){
     const u=(lo+hi)*.5,x=X(u);
     if((x*x>S(u))===enters)lo=u;else hi=u
   }
   return (lo+hi)*.5
 }
 const left=end(Math.sqrt(D),2,true),right=end(2,3.1,false);
 const xc=(X(left)+X(right))*.5;
 const scale=65535/(1.25*Math.sqrt(27));
 let q0=-1,r0=0,m0=0,k=0;
 const segments=a>.99?160:a>.9?96:64;
 let prev=left;
 function refine(u,q){
   for(let j=0;j<3;j++){
     const x=X(u)-xc,r=Math.sqrt(S(u)-xc*(2*x+xc));
     const B=A*(1+2/u)-xc;
     u-=A*(x-q*r)/((2*u+2*D/(u*u))*(1-q*B/r))
   }
   return Math.sqrt(S(u)-xc*(2*X(u)-xc))
 }
 for(let j=0;j<=segments;j++){
   const t=j/segments, u=left+(right-left)*t*(.245+.755*t);
   const x=X(u)-xc,r=Math.sqrt(S(u)-xc*(2*x+xc));
   const q=j===0?-1:j===segments?1:x/r,B=A*(1+2/u)-xc;
   const m=B/(1-q*B/r);
   if(j){
     const h=q-q0,d=r-r0;
     const L=m0*h,C=3*d-L*2-m*h,H=L+m*h-2*d;
     const limit=j===segments?n:Math.floor((q+1)/dx)+1;
     for(;k<limit;k++){
       const f=(k*dx-1-q0)/h;
       const h16=.5+scale*(r0+f*(L+f*(C+f*H)));
       // Refine only the samples close to a UNORM16 rounding boundary.
       const v=((h16+.0012)|0)!==((h16-.0012)|0)?
         (.5+scale*refine(prev+(u-prev)*f,k*dx-1))|0:h16|0;
       values[4*k]=v>>8;values[4*k+1]=v&255
     }
   }
   prev=u;q0=q;r0=r;m0=m
 }
 return {values,offset:xc*.5}
}
