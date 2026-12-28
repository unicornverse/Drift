LIVE.water = { bg: '#f2608c', name: 'Water', soft: .9, hop: .36, tilt: .10, glsl: `
/* nets of light on the sea floor */
float net(vec2 p){ float r=0.; vec2 q=p; for(int i=0;i<3;i++){ q+=vec2(sin(q.y*1.7+t*.9+float(i)),cos(q.x*1.6-t*.75+float(i)*2.))*.42; r+=1./(1.+38.*abs(sin(q.x*1.35)+cos(q.y*1.45))); } return r/1.5; }
/* a drop: round below, drawn out above into a tip that curls and hangs behind; one line all the way, no seam */
float body(vec2 p){ float G=S(0.,1.,form); vec2 q=p-vec2(0.,-.28); float H=1.30+.42*G, u=clamp(q.y/H,0.,1.15), r=.68; q.x-=wind.x*.75*pow(u,1.7)+(.30+.12*G)*u*u*S(.1,1.,u)+(.05+.05*G)*sin(u*5.2-t*2.9)*u; float hk=G*S(.62,1.,u); q.x-=.34*hk; q.y+=.22*hk*hk; u=clamp(q.y/H,0.,1.15);
  float a=atan(q.x,q.y), rp=(.010*sin(a*4.+t*2.6)+.030*sq.z*sin(a*3.+t*5.)); float low=length(q)-r+rp, up=(abs(q.x)-r*pow(max(0.,1.-u),1.22)*(1.+1.22*u)+rp-.030*S(.7,.95,u)*S(1.06,1.,u))*mix(1.,.80,S(0.,.5,u))+S(1.,1.08,u)*.2; return q.y<0.?low:up; }
/* a stream round it: head, long tail. gives distance, place along it, across it */
vec3 stream(vec2 p, vec2 c0, vec2 r, float tilt, float an, float len, float w){ vec2 q=(p-c0)*rot(tilt); q/=r; float R=length(q), th=mod(an-atan(q.y,q.x),6.2832)/len; float wd=w*S(0.,.12,th)*pow(max(0.,1.-th),.6)*(1.+.22*sin(th*9.+t*3.)); float cr=R*(R-1.)/max(length(q/r),.001); return vec3(th<1.?abs(cr)-wd:.5,th,cr/max(wd,.001)); }
vec4 flow(vec4 c, vec3 s, float a){ float st=fb(vec2(s.y*9.+t*2.6,s.z*1.1+s.y*2.)); float h=s.z*.55+(st-.5)*1.5; vec3 k=mix(vec3(.03,.20,.66),vec3(.10,.48,.93),S(-.42,-.34,h)); k=mix(k,vec3(.36,.78,1.),S(.10,.18,h)); k=mix(k,vec3(.93,1.,1.),S(.52,.60,h)); return over(c,ink(k,cov(s.x)*a)); }
vec4 being(vec2 p){ float M=S(2.2,3.,form), A=S(1.3,2.,form), G=S(0.,1.,form); vec4 c=vec4(0.); c=pool(c,p,vec3(.55,.85,1.),vec3(.1,.35,.85),.22+.45*A+.3*act);
  p.y-=sq.w+.02; p.y=(p.y+.95)/sq.y-.95; p.x/=sq.x; p.x-=lean.x*(p.y+.95)*.85;
  float an=t*(1.15+act*1.3);
  /* streams of the grown one: behind */
  vec3 s1=stream(p,vec2(0.,-.66),vec2(1.17+.03*sin(t*1.3),.25),.10,an,5.0,.10); float f1=S(-.62,-.72,p.y-p.x*.10); if(M>0.) c=flow(c,s1,M*(1.-f1));
  float d=body(p); vec2 e=vec2(.012,0.); vec2 gr=vec2(body(p+e.xy)-d,body(p+e.yx)-d)/.012; float in_=clamp(-d/.55,0.,1.), hh=sqrt(1.-(1.-in_)*(1.-in_)); vec3 n=normalize(vec3(gr*(1.-hh*.95),hh+.05));
  /* clear tones that slide over each other, all from one current: deep outside, light gathers below like in a lens */
  float cur=fb(vec2(p.x*1.7+.3*sin(t*.8),p.y*1.25-t*.75))-.5; float hw=in_*.95+cur*.62-S(-.9,1.0,p.y)*.62-n.x*-.10; vec3 k=mix(vec3(.02,.20,.66),vec3(.05,.38,.90),S(-.02,.05,hw)); k=mix(k,vec3(.13,.58,.98),S(.26,.33,hw)); k=mix(k,vec3(.40,.83,1.),S(.56,.64,hw)); k=mix(k,k*vec3(.22,.38,.66),A*.78*S(-1.1,-.2,p.y)); k+=vec3(.12,.42,.55)*S(.6,-.9,p.y)*in_*.32;
  vec2 rf=p+n.xy*.28; float ca=net(rf*2.5); k+=vec3(.45,.85,1.)*S(.30,.75,ca)*.42*S(.1,.6,in_)*S(-.55,-.85,p.y); k=mix(k,vec3(.50,.93,1.),pow(1.-hh,2.5)*.85*S(.0,.95,dot(gr,vec2(.45,-.85)))); 
  /* light of the deep: small sparks that drift */
  if(A>0.) for(int i=0;i<6;i++){ float g=float(i); vec2 o=vec2(.46*sin(t*.31*(1.+.3*h1(g))+g*2.1),-.35+.34*sin(t*.27+g*1.7)); k+=vec3(.4,.95,1.)*exp(-length(p-o)*34.)*(.6+.6*sin(t*2.+g*3.))*A*1.2; }
  /* foam only at the curl of the tip */ float fo=(p.y-.80+.30*(fb(vec2(p.x*4.,p.y*4.-t*1.5))-.5))*G; k+=vec3(.10,.30,.40)*S(-.25,.15,fo)*G*.5*S(-.03,-.10,d);
  c=lit(c,vec3(.15,.5,1.)*exp(-max(d,0.)*6.)*(.05+.13*A+.15*act)); c=over(c,ink(k,cov(d)));
  float w1=S(.015,-.012,ell(rot(.55)*(p-vec2(-.37,.02)),vec2(.055,.19))+.012*sin(p.y*11.+t*2.6)), w2=S(.012,-.01,length(p-vec2(-.50,-.26))-.032); c=over(c,ink(vec3(1.),(w1+w2)*.88*cov(d+.03)));
  c=face(c,p,vec2(0.,-.30),1.,A,vec3(.02,.07,.32),vec3(.72,1.,1.),vec3(.12,.60,1.));
  if(M>0.){ c=flow(c,s1,M*f1); }
  /* drops: thrown off, they fall in an arc */
  for(int i=0;i<4;i++){ float g=float(i); if(g>.5+3.5*G) continue; float sp=.42+.13*h1(g+1.), q0=t*sp+h1(g+4.), u=fract(q0), s=h1(floor(q0)*3.7+g)>.5?1.:-1.; vec2 o=vec2(s*(.30+.75*u)+wind.x*.35*u,.55+.25*G+.85*u-2.0*u*u); float r=(.035+.022*h1(g+9.))*S(0.,.08,u)*S(1.,.86,u); vec2 vel=normalize(vec2(s*.75,.85-4.*u)); vec2 q=p-o; q=vec2(dot(q,vel),dot(q,vec2(-vel.y,vel.x))); float dd=length(q*vec2(.68,1.2))-r; c=over(c,ink(mix(vec3(.08,.42,.92),vec3(.75,.96,1.),S(-.6,.8,q.y/r)),cov(dd))); }
  return c; }` };
