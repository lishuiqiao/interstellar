// Kerr null geodesic with energy one, far observer. Screen in Rs.
// Integrate (u=1/x, mu=cos(theta)) in Mino time, tracking equatorial crossings.
vec2 rayCrossings(vec2 screen) {
 float ca=.09,sa=sqrt(1.-ca*ca),a=.5*spin;
 float l=-screen.x*sa, q=screen.y*screen.y+(screen.x*screen.x-a*a)*ca*ca;
 float z=(l-a)*(l-a)+q,h=2./(1.+sqrt(1.-spin*spin));
 float dt=.087/max(.92,length(screen));
 vec2 p=vec2(0.,ca),v=vec2(1.,screen.y*sa);
 vec2 b=vec2(1.5*z,0.),c=-2.*a*a*vec2(q,1.);
 float f=a*a-q-l*l;
 vec2 radii=vec2(0.);
 for(int i=0;i<112;i++){
   vec2 old=p;
   vec2 k1=p*(f+p*(b+c*p));
   vec2 p2=p+v*(.5*dt),v2=v+k1*(.5*dt);
   vec2 k2=p2*(f+p2*(b+c*p2));
   vec2 p3=p+v2*(.5*dt),v3=v+k2*(.5*dt);
   vec2 k3=p3*(f+p3*(b+c*p3));
   vec2 p4=p+v3*dt,v4=v+k3*dt;
   vec2 k4=p4*(f+p4*(b+c*p4));
   p+=dt/6.*(v+2.*v2+2.*v3+v4);
   v+=dt/6.*(k1+2.*k2+2.*k3+k4);
   if(p.y*old.y<=0.){
     float crossU=mix(old.x,p.x,old.y/(old.y-p.y));
     if(radii.x==0.)radii.x=crossU;
     else{radii.y=crossU;break;}
   }
   // Code a captured ray beyond the inner cut and an escaped ray at zero.
   // Filtering a visible value against a missing hit must not invent a bright ring.
   if(p.x>h){
      if(radii.x==0.)radii.x=1.;
      radii.y=1.;break;
   }
   if(p.x<0.)break;
 }
 return radii;
}
