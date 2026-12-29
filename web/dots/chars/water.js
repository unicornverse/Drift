LIVE.water = { glow: [0, 1, 0], bg: '#f2608c', name: 'Water', soft: 1, hop: .34, glsl: `
float net(vec2 p){ float r=0.; vec2 q=p; for(int i=0;i<3;i++){ q+=vec2(sin(q.y*1.7+t*.9+float(i)),cos(q.x*1.6-t*.75+float(i)*2.))*.42; r+=1./(1.+30.*abs(sin(q.x*1.35)+cos(q.y*1.45))); } return r/1.5; }
/* skin 0: the clear drop he loves. Keep it exactly as it is. */
vec4 clear(vec2 p){ vec4 c=vec4(0.); p.y-=sq.w; vec2 q=p; q.y=(q.y+.75)/sq.y-.75; q.x/=sq.x; q.x-=lean.x*(q.y+.75)*.7; float R=.62; vec2 o=vec2(0.,-.12);
  vec2 r=q-o; float a=atan(r.y,r.x); /* the skin trembles; when it moves, waves run round it */ float wob=.014*sin(a*3.+t*2.4)+.03*sq.z*sin(a*2.+t*6.)+.012*sin(a*5.-t*3.1); r.x+=wind.x*.10*S(-.6,.6,r.y);
  float d=length(r)-R-wob*R; vec2 n2=r/R; float z=sqrt(max(0.,1.-dot(n2,n2))); vec3 n=vec3(n2,z);
  /* a lens: dark at the top edge, the light gathers bright at the bottom */ vec3 k=mix(vec3(.02,.20,.62),vec3(.08,.46,.95),S(-.2,.9,z)); k=mix(k,vec3(.40,.85,1.),S(-.1,-.95,n.y)*pow(1.-z*.6,2.)*.9);
  vec2 rf=q+n2*.35*z; k+=vec3(.45,.85,1.)*S(.30,.75,net(rf*3.2))*.38*z; k=mix(k,vec3(.02,.12,.45),pow(1.-z,2.5)*S(-.2,.9,n.y)*.8); k+=vec3(.6,.95,1.)*pow(1.-z,4.)*S(-.1,-.9,n.y)*.6;
  float hl=S(.03,-.01,ell(rot(.6)*(r-vec2(-.25,.27)),vec2(.14,.07))); k=mix(k,vec3(1.),hl*.95); float h2_=S(.02,-.01,length(r-vec2(-.38,.06))-.035); k=mix(k,vec3(1.),h2_*.85);
  /* small bubbles rise inside and shine */ for(int i=0;i<4;i++){ float g=float(i), u=fract(t*(.12+.05*g)+g*.31); vec2 e=o+vec2(.30*sin(g*2.4+t*.7),-.45+.9*u); float s=(.025+.02*h1(g))*S(0.,.1,u)*S(1.,.85,u); float l=length(r-e+o); k+=vec3(.6,.95,1.)*S(.012,0.,abs(l-s))*.6; k+=vec3(1.)*S(.01,0.,length(r-e+o+vec2(s*.4,-s*.4)))*.7; }
  c=over(c,ink(vec3(.02,.10,.36),cov(d-.022))); c=over(c,ink(k,cov(d)));
  c=face(c,q,o+vec2(0.,-.04),.74,0.,vec3(.02,.07,.30),vec3(1.),vec3(.1,.5,1.));
  /* when it is shaken, drops fly off */ for(int i=0;i<4;i++){ float g=float(i), u=fract(t*.5+g*.25); float s=h1(floor(t*.5+g*.25)*3.+g)>.5?1.:-1.; float on=S(.15,.6,abs(wind.x)+abs(sq.z)*.6); vec2 e=o+vec2(s*(.55+.6*u),.25+.7*u-1.6*u*u); float dd=length(q-e)-.04*(1.-u*.5); c=over(c,ink(mix(vec3(.1,.45,.95),vec3(.8,.97,1.),.4),cov(dd)*on*S(1.,.8,u))); }
  return c; }
/* skin 1: deep sea. skin 2: frozen over */
vec4 other(vec2 p){ vec4 c=vec4(0.); p.y-=sq.w; vec2 q=p; q.y=(q.y+.75)/sq.y-.75; q.x/=sq.x; q.x-=lean.x*(q.y+.75)*.7; float R=.62; vec2 o=vec2(0.,-.12);
  if(skin>1.5){ q=p; q.y=(q.y+.75)/(1.+(sq.y-1.)*.2)-.75; q.x/=1.+(sq.x-1.)*.2; q=rot(lean.x*.8)*(q-vec2(0.,-.74))+vec2(0.,-.74); } /* ice is hard: it barely squashes, it tips over its foot */
  float L1=step(.5,skin)*step(skin,1.5), L2=step(1.5,skin); float hard=1.-L2*.8; /* ice barely trembles */
  vec2 r=q-o; float a=atan(r.y,r.x); /* the skin trembles; when it moves, waves run round it */ float wob=.014*sin(a*3.+t*2.4)+.03*sq.z*sin(a*2.+t*6.)+.012*sin(a*5.-t*3.1); if(skin>1.5) wob*=.2; else r.x+=wind.x*.10*S(-.6,.6,r.y);
  float d=length(r)-R-wob*R; vec2 n2=r/R; float z=sqrt(max(0.,1.-dot(n2,n2))); vec3 n=vec3(n2,z); vec2 rf=q+n2*.35*z;
  vec3 k, rim, deep, glow, drop;
  if(skin<1.5){
  /* deep sea: ink-blue water, a slow lantern of light drifts inside, plankton circles round and blinks */
  float T=t*(1.+act*.8); float mur=fb(rf*2.3+vec2(t*.07,-t*.11));
  k=mix(vec3(.015,.035,.14),vec3(.05,.13,.36),S(-.2,.9,z)); k*=.70+.6*mur;
  k=mix(k,vec3(.02,.36,.46),S(-.1,-.95,n.y)*pow(1.-z*.6,2.)*.8); /* teal bounce from below */
  vec2 lp=vec2(.26*sin(t*.31)+.08*sin(t*.17+2.),-.10+.20*sin(t*.23+1.)); float br=(.65+.35*sin(t*.8)*sin(t*.53+.7))*(1.+act); vec2 dl=r-lp-n2*.12*z; float lg=exp(-dot(dl,dl)*9.);
  k+=vec3(.04,.45,.60)*lg*br*.9+vec3(.3,.95,.85)*exp(-dot(dl,dl)*40.)*br*.85+vec3(.85,1.,.95)*exp(-dot(dl,dl)*260.)*br*.6; /* the slow light, refracted by the lens */
  k+=vec3(.10,.55,.75)*S(.45,.80,net(rf*2.6+lp))*.16*z*(.4+lg*1.4); /* faint light threads near the lantern */
  k+=vec3(.30,.85,1.)*pow(1.-z,4.)*S(-.1,-.9,n.y)*.5; k=mix(k,vec3(.0,.01,.05),pow(1.-z,2.5)*S(-.2,.9,n.y)*.7);
  for(int i=0;i<2;i++){ float g=float(i); vec2 pg=rot(T*(.07+.05*g)*(g<.5?1.:-1.))*(r-n2*.15*z)*(9.+5.*g)+g*7.; vec2 id=floor(pg); float hh=h2(id+g*13.); vec2 pp=fract(pg)-.5-(vec2(h2(id+3.),h2(id+5.))-.5)*.5; float tw=pow(.5+.5*sin(T*(1.+2.*hh)+hh*40.),4.); k+=mix(vec3(.3,1.,.8),vec3(.5,.7,1.),hh)*S(.16,.03,length(pp))*step(.55,hh)*tw*(.9-.3*g)*(.4+lg); } /* specks drift round, two layers, two speeds */
  for(int i=0;i<6;i++){ float g=float(i), sp=(.10+.07*h1(g))*(g<3.5?1.:-1.); float an=g*.898+T*sp; float rr=.16+.36*h1(g+4.); vec2 e=vec2(cos(an)*rr,sin(an)*rr*.55+.18*sin(T*.21+g*1.7)); float dz=sin(an); /* goes round: brighter in front */
    float bl=(.25+.75*pow(.5+.5*sin(T*(1.1+.9*h1(g+7.))+g*2.3),2.))*(.6+.4*dz); float l=length(r-e); vec3 pc=mix(vec3(.35,1.,.75),vec3(.55,.75,1.),h1(g+11.));
    k+=pc*(S(.034,.010,l)*1.4+exp(-l*l*420.)*1.+exp(-l*l*50.)*.35)*bl; }
  float hl=S(.03,-.01,ell(rot(.6)*(r-vec2(-.25,.27)),vec2(.13,.06))); k=mix(k,vec3(.80,.92,1.),hl*.80); float h2_=S(.02,-.01,length(r-vec2(-.38,.06))-.03); k=mix(k,vec3(.8,.95,1.),h2_*.6);
  rim=vec3(.01,.05,.20); deep=vec3(.0,.02,.07); glow=vec3(.2,.95,.85); drop=vec3(.35,1.,.8);
  } else {
  /* frozen over: a shell of white frost, clear blue ice inside with a trapped bubble, fine cracks, glints run round */
  float fr=fb(r*7.+3.); float ck=fb(rf*2.6+9.);
  k=mix(vec3(.36,.64,.92),vec3(.76,.92,1.),S(-.2,.9,z)); vec2 cr=r-vec2(.03-wind.x*.09,-.05-abs(wind.x)*.03); /* the water inside sloshes behind the move */ float ca=atan(cr.y,cr.x); float cl_=length(cr)+.025*fr+.018*sin(ca*3.+t*1.3)+.012*sin(ca*2.-t*.9+wind.x*3.); float core=S(.48,.44,cl_); /* the water inside still moves */
  k=mix(k,mix(vec3(.04,.30,.78),vec3(.22,.66,1.),S(.25,-.40,cr.y)),core*.85); k+=vec3(.55,.9,1.)*S(.10,.0,abs(cl_-.40))*S(.0,-.3,cr.y)*core*.6; k=mix(k,vec3(.9,.97,1.),S(.012,.0,abs(cl_-.45))*.7); /* still water inside: a clear core, light gathers at its bottom, a bright rim where ice starts */
  k=mix(k,vec3(.70,.66,1.),S(-.1,-.95,n.y)*pow(1.-z*.6,2.)*.55); /* lilac bounce from below */
  float fz=pow(1.-z,1.4)*S(.30,.62,fr); k=mix(k,vec3(.96,.99,1.),fz*.9); vec2 gc=r*34.; k+=vec3(.6)*step(.82,h2(floor(gc)))*S(.22,.10,length(fract(gc)-.5))*fz; /* crunchy frost grains */ /* frost crust at the edge */
  float cl=S(.010,.0,abs(ck-.5))*S(.15,.6,z)*S(.3,.6,fr); k=mix(k,vec3(1.),cl*.7); k-=vec3(.10,.06,.0)*S(.03,.010,abs(ck-.5))*(1.-cl)*z*.4*S(.3,.6,fr); /* cracks: bright line, soft shade beside */
  for(int i=0;i<3;i++){ float g=float(i), u=fract(t*.06+g*.33); vec2 e=vec2(.05+.06*sin(g*2.+u*6.),-.32+.55*u); float s=.035-.008*g; float l=length(r-e); float on=S(0.,.15,u)*S(1.,.8,u); k=mix(k,vec3(.95,1.,1.),S(.012,.0,abs(l-s))*.7*on); k=mix(k,vec3(1.),S(.012,0.,length(r-e+vec2(s*.4,-s*.4)))*on); }
  float hl=S(.006,-.006,ell(rot(.6)*(r-vec2(-.25,.27)),vec2(.16,.075))); k=mix(k,vec3(1.),hl); float h2_=S(.02,-.01,length(r-vec2(-.38,.06))-.035); k=mix(k,vec3(1.),h2_*.9);
  k=mix(k,vec3(.12,.36,.66),pow(1.-z,3.)*S(-.2,.9,n.y)*.5);
  rim=vec3(.10,.28,.56); deep=vec3(.04,.15,.36); glow=vec3(.35,.75,1.); drop=vec3(.88,.97,1.);
  }
  if(L2>.5){ /* two icicles grow from the bottom; a drop is born at the long tip and falls */ float ice=1e3; for(int i=0;i<3;i++){ float g=float(i); float ix=.26+.11*g, ih=.20-.06*g; vec2 ip=q-vec2(ix,o.y-sqrt(R*R-ix*ix)+.04); float iu=clamp(-ip.y/ih,0.,1.); float iw=(.050-.008*g)*pow(1.-iu,1.2)+.003; ice=min(ice,max(abs(ip.x)-iw,max(ip.y-.05,-ip.y-ih))); }
    vec2 tp=vec2(.26,o.y-sqrt(R*R-.0676)+.04-.20); float u=fract(t*.32); float fall=max(0.,u-.72)/.28; vec2 dp=q-tp-vec2(0.,-.03*S(0.,.7,u)-1.1*fall*fall); float dd=length(dp/vec2(1.,1.2))-.030*S(.05,.7,u); c=over(c,ink(vec3(.62,.86,1.),cov(dd)*S(1.,.85,u))); c=over(c,ink(vec3(1.),cov(length(dp-vec2(-.009,.01))-.009)*S(.3,.7,u)*S(1.,.85,u)));
    float ii=S(.006,-.006,ice)*step(.0,d); k=mix(mix(vec3(.50,.80,1.),vec3(.95,1.,1.),S(.012,-.012,abs(q.x-.255-.11*floor((q.x-.205)/.11+.0))-.012)*.0+S(-.2,.0,-q.y+o.y-R*.55)*.6),vec3(1.),.0)*ii+k*(1.-ii); d=min(d,ice); }
  c=over(c,ink(rim,cov(d-.022))); c=over(c,ink(k,cov(d)));
  if(L2>.5){ /* glints travel round the frost */ for(int i=0;i<4;i++){ float g=float(i); float an=g*1.57+t*(.22+.08*g)*(1.+act); vec2 e=vec2(cos(an),sin(an))*R*(.82+.06*h1(g)); float f=pow(max(0.,sin(t*(1.7+.6*h1(g+2.))+g*2.)),6.)*(1.+act); vec2 dv=abs(r-e); float st=S(.10,0.,dv.x+dv.y*9.)+S(.10,0.,dv.y+dv.x*9.); c=lit(c,vec3(1.)*(st*.8+S(.025,0.,length(dv))*.6)*f*c.a); } }
  if(L1>.5){ /* the light shows through the edge; two plankton drift up outside */ for(int i=0;i<2;i++){ float g=float(i), u=fract(t*(.09+.04*g)+g*.5); vec2 e=o+vec2((g<.5?-1.:1.)*(.72+.12*sin(u*6.+g)),-.35+1.3*u); float l=length(q-e); float bl=(.6+.4*sin(t*2.3+g*3.))*S(0.,.15,u)*S(1.,.75,u); c=lit(c,vec3(.35,1.,.8)*(S(.02,.005,l)*.9+exp(-l*l*400.)*.25)*bl); } }
  c=face(c,q,o+vec2(0.,-.04),.74,0.,deep,vec3(1.),glow);
  /* when it is shaken, drops fly off */ for(int i=0;i<4;i++){ float g=float(i), u=fract(t*.5+g*.25); float s=h1(floor(t*.5+g*.25)*3.+g)>.5?1.:-1.; float on=S(.15,.6,abs(wind.x)+abs(sq.z)*.6); if(skin>1.5) on=0.; vec2 e=o+vec2(s*(.55+.6*u),.25+.7*u-1.6*u*u); float dd=length(q-e)-.04*(1.-u*.5); c=over(c,ink(drop,cov(dd)*on*S(1.,.8,u))); }
  return c; }
vec4 being(vec2 p){ if(skin<.5) return clear(p); return other(p); }` };
