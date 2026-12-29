LIVE.scared = { glow: [0, 0, 0], bg: '#b62a78', name: 'Ghost', soft: .95, hop: .40, tilt: .12, glsl: `
/* a tail of mist: hangs from the round body, tapers, curls, trails behind; mist runs down it */
float tail(vec2 q, float bx, float y0, float L, float w, float ph, float sp){ float u=clamp((y0-q.y)/L,0.,1.); float T=t*sp;
  float x=bx*(1.+.9*u)+wind.x*.6*u*u+(.04+.09*u)*u*sin(u*4.2-T*2.3+ph)+.025*u*sin(u*8.-T*3.7+ph*1.7);
  float wd=w*pow(1.-u,1.4)*(1.+.22*sin(u*7.-T*3.+ph)); return max(abs(q.x-x)-wd,max(q.y-y0-.15,y0-L-q.y)); }
vec4 being(vec2 p){ vec4 c=vec4(0.); float s1=step(.5,skin)*step(skin,1.5), s2=step(1.5,skin), s0=1.-s1-s2;
  /* it floats higher than the others and never sits still: a shiver, and now and then a real tremble */
  float fear=.006+.016*S(.55,1.,sin(t*.83)*sin(t*.31+1.)); p.y-=sq.w+.08+.03*sin(t*1.13); p.x+=fear*sin(t*47.)*(.7+.3*sin(t*13.));
  vec2 q=p; q.y=(q.y+.75)/sq.y-.75; q.x/=sq.x; q.x-=lean.x*(q.y+.75)*.6; float R=.58; vec2 o=vec2(0.,-.10); float T=t*(1.+act*.6);
  vec2 r=q-o; float a=atan(r.y,r.x); r.x-=wind.x*.12*S(.4,-.6,r.y);
  float edge=fb(vec2(a*1.6+T*.4,length(r)*3.-T*.9)); /* the rim smokes a little, it travels round */
  float head=ell(r,vec2(R*1.05,R*.97))-.011*(edge-.5)-.022*sq.z*sin(a*3.+t*7.)-.008*sin(a*5.-T*2.1);
  /* the bottom half thins into wisps */ float y0=o.y-.36, Lw=.74+.16*s2+.06*act;
  float t1=tail(q,-.25,y0+.03,Lw*(.80+.08*sin(t*1.3)),.15,0.,1.), t2=tail(q,.0,y0-.02,Lw*(1.02+.07*sin(t*1.7+2.)),.16,2.2,1.25), t3=tail(q,.25,y0+.03,Lw*(.74+.09*sin(t*1.1+4.)),.14,4.1,.85);
  float tails=min(t1,min(t2,t3)); float us=clamp((o.y-q.y)/(Lw+.30),0.,1.); float skirt=max(abs(q.x-wind.x*.5*us*us-.04*sin(us*5.-T*1.9))-R*.84*(1.-.55*us),(y0-Lw*.72)-q.y+.07*sin(q.x*8.-T*2.6)+.04*sin(q.x*13.+T*3.3)); skirt=max(skirt,q.y-o.y);
  float d=smin(head,min(tails,skirt),.13); float veil=mix(.42,1.,S(.05,-.05,tails))*mix(1.,1.,0.); float below=S(y0+.05,y0-Lw*1.05,q.y); /* 0 at the belly, 1 at the tips */
  vec2 n2=r/R; float z=sqrt(max(0.,1.-min(1.,dot(n2,n2))));
  /* the mist inside drifts round and down: two layers, two speeds */
  vec2 m=rot(.25*sin(T*.4))*(r*2.6)+vec2(0.,T*.55); float mist=fb(m+vec2(wind.x*.8,0.)); float mist2=ns(r*5.+vec2(T*.3,T*.9)+mist*1.5);
  float hole=S(.20+.45*below,.55+.3*below,mist*.6+mist2*.4+.4*(1.-below)); float A=(.66+.26*pow(1.-z,1.5)+.22*(mist-.5))*mix(1.,hole,S(.4,.9,below))*(1.-.75*S(.45,1.,below))*mix(1.,veil,S(.0,.25,below));
  /* light: a soft key from above left, cool shade, warm bounce from below, a window */
   vec3 n=normalize(vec3(n2,z+.25)); float Lk=dot(n,normalize(vec3(-.45,.65,.6)));
  vec3 base=mix(vec3(.62,.52,.92),vec3(.90,.86,1.),s1*0.), lo=vec3(.48,.36,.82), hi=vec3(.96,.93,1.), deep=vec3(.30,.13,.52), bounce=vec3(1.,.62,.82), glow=vec3(.70,.55,1.);
  if(s1>.5){ base=vec3(.30,.86,.98); lo=vec3(.06,.50,.78); hi=vec3(.86,1.,1.); deep=vec3(.02,.27,.48); bounce=vec3(.55,1.,.85); glow=vec3(.25,.85,1.); }
  if(s2>.5){ base=vec3(.30,.16,.52); lo=vec3(.16,.07,.32); hi=vec3(.62,.45,.92); deep=vec3(.13,.04,.24); bounce=vec3(.95,.35,.65); glow=vec3(1.,.62,.25); }
  vec3 k=mix(lo,base,S(-.5,.4,Lk)); k=mix(k,hi,S(.45,1.,Lk)*.85*(1.-below));
  k=mix(k,hi,S(.5,.85,mist2)*.45*(1.-below*.5)); k=mix(k,lo*.8,S(.55,.3,mist)*.25*z); k=mix(k,hi,pow(1.-z,3.)*S(-.2,.8,Lk)*.6*(1.-below)); /* brighter threads of mist travel through it */ k=mix(k,mix(lo,base,.5),below*.6); k+=bounce*S(-.1,-.9,n2.y)*pow(1.-z*.7,1.3)*.32*(1.-below);
  if(s1>.5){ float core=exp(-dot(r-vec2(0.,.02),r-vec2(0.,.02))*5.); k=mix(k,vec3(.92,1.,1.),core*.8*(.85+.15*sin(t*3.1)*sin(t*1.7))); A=max(A,core*.9*(1.-below)); }
  if(s2>.5){ float rim=pow(1.-z,2.)*S(.0,.7,Lk); k+=vec3(.55,.40,.95)*rim*.6*(1.-below); }
  float win=S(.025,-.015,ell(rot(.6)*(r-vec2(-.25,.28)),vec2(.14,.07))); k=mix(k,vec3(1.),win*.95*(1.-.35*s2)); A=max(A,win*.95); k=mix(k,vec3(1.),S(.025,-.01,length(r-vec2(-.40,.08))-.03)*.7);
  /* see-through: the ground shows; the rim is a deep tint of itself, thin and soft on the wisps */
  float in_=cov(d), band=clamp(cov(head-.026)-cov(head),0.,1.)*(1.-S(-.1,.5,below)*.85)+clamp(cov(d-.02)-in_,0.,1.)*.35*(1.-S(.2,.8,below)); band=min(band,1.);
  vec4 b=vec4(k*in_*A+deep*band*.9,in_*A+band*.9);
  c=lit(c,glow*exp(-max(d,0.)*(s1>.5?4.5:7.))*(.10+.18*s1+.1*act)*(1.-below*.6));
  c=over(c,b);
  /* bits of mist come loose at the tips, drift behind and fade */
  for(int i=0;i<5;i++){ float g=float(i), u=fract(t*(.35+.12*h1(g))+h1(g+4.)); float id=floor(t*(.35+.12*h1(g))+h1(g+4.)); float bx=(h1(id*3.+g)-.5)*.7;
    float sd=bx<0.?-1.:1.; vec2 e=vec2(sd*(.30+.25*u)+bx*.3+wind.x*(.4+.8*u)+.06*sin(u*6.+g),y0-Lw*.55+.55*u); float s=(.04+.03*h1(g+7.))*(.6+.8*u); float dd=ell(q-e,vec2(s*.8,s*1.5)); float al=(1.-u)*S(0.,.2,u)*.42*S(.05,-.06,dd);
    if(s1>.5){ e=vec2(bx*1.5+.15*sin(u*5.+g*2.)+wind.x*.4*u,o.y-.2+u*1.5); dd=length(q-e)-(.022+.012*h1(g))*(1.-u); c=lit(c,(hi*cov(dd)+glow*exp(-max(dd,0.)*22.)*.5)*(1.-u)*S(0.,.1,u)); }
    else if(s2>.5){ e=vec2(bx*.8+wind.x*.7*u+.1*sin(u*4.+g),o.y+.35+u*1.0); dd=length(q-e)-(.035+.05*u); c=over(c,ink(mix(base,hi,.15),(1.-u)*S(0.,.25,u)*.35*cov(dd*.25))); }
    else c=over(c,ink(mix(lo,base,.5),al)); }
  /* look 1 grows one curl of flame from the crown, look 0 and 2 none */
  if(s1>.5){ vec2 b0=o+vec2(-.05,R*.72); float H=.55+.08*sin(T*2.3)+.1*act; float u=(q.y-b0.y)/H, up=clamp(u,0.,1.); float x=b0.x+wind.x*.55*up*up-.17*up*up+.07*up*sin(up*5.-T*5.)+.03*sin(T*3.1)*up;
    float pr=u<0.?sqrt(max(0.,1.-u*u*8.)):pow(max(0.,1.-u),1.3)*(1.+.9*u); float fl=abs(q.x-x)-.17*pr+(1.-step(-.35,u))+step(1.,u);
    float hot=S(.02,-.08,fl)*S(1.,.3,u); c=lit(c,glow*exp(-max(fl,0.)*14.)*.22); c=over(c,ink(mix(base,hi,.35+.65*hot),cov(fl)*.92)); }
  float fs=.80; vec3 fd=deep*.75;
  if(s2>.5) c=face(c,q,o+vec2(0.,-.01),fs,1.,fd,vec3(1.,.82,.40),glow); else c=face(c,q,o+vec2(0.,-.01),fs,0.,fd,vec3(1.),glow);
  return c; }` };
