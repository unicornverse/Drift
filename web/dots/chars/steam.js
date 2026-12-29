LIVE.steam = { glow: [0, 1, 0], bg: '#4e7cee', name: 'Steam', soft: .85, hop: .40, tilt: 0, glsl: `
/* round puffs on a grid that rolls: the top one wins, its dome gives the light, the creases between go dark */
vec4 puffs(vec2 u){ vec2 b=floor(u), f=fract(u); float W=0., H=0., best=0.; vec2 nn=vec2(0.); for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=vec2(float(i),float(j)), id=b+g; vec2 ce=g+.5+(vec2(h2(id),h2(id+17.3))-.5)*.45+.07*vec2(sin(t*.7+h2(id)*6.),cos(t*.6+h2(id+3.)*6.)); float rr=.55+.17*h2(id+5.1); vec2 dv=f-ce; float hh=rr*rr-dot(dv,dv);
    if(hh>0.){ float hr=sqrt(hh); hh=hr+.22*h2(id+9.7); float w=exp(hh*9.)*S(0.,.25,hr); W+=w; nn+=w*dv/rr; H+=w*hh; best=max(best,hh); } }
  return vec4(nn/max(W,1e-4),H/max(W,1e-4),best); }
vec4 being(vec2 p){ vec4 c=vec4(0.); p.y-=sq.w; vec2 q=p; q.y=(q.y+.75)/sq.y-.75; q.x/=sq.x; q.x-=lean.x*(q.y+.75)*.6; float R=.60; vec2 o=vec2(0.,-.14);
  float s1=step(.5,skin)*step(skin,1.5), s2=step(1.5,skin); float T=t*(1.+act*.9);
  /* palette: 0 cream steam, 1 storm, 2 sunset */
  vec3 C0=mix(mix(vec3(.43,.34,.74),vec3(.11,.10,.24),s1),vec3(.56,.24,.58),s2), C1=mix(mix(vec3(.72,.67,.94),vec3(.22,.22,.42),s1),vec3(.90,.40,.62),s2),
       C2=mix(mix(vec3(1.,.95,.86),vec3(.40,.43,.64),s1),vec3(1.,.60,.60),s2), C3=mix(mix(vec3(1.,.99,.95),vec3(.62,.67,.86),s1),vec3(1.,.86,.56),s2),
       DK=mix(mix(vec3(.25,.16,.50),vec3(.07,.06,.17),s1),vec3(.36,.09,.31),s2);
  /* ---- wisps: born behind the top, they rise, swell, curl and thin out; dragged, they stream behind */
  vec2 sp_=q-o; float hy=sp_.y-R*.45; float trail=wind.x*(.15+1.3*max(hy,0.)); float cx=trail+.10*sin(hy*2.6-t*1.3)*S(0.,.6,hy);
  vec2 sm=vec2(sp_.x-cx,hy); vec2 fl=vec2(sm.x*2.3,sm.y*1.9-t*(.9+.8*act)); fl.x+=.5*sin(fl.y*.8+t*.5);
  float n0=ns(fl), n1=ns(fl*2.1+vec2(5.2,-t*.6)); float tu=n0*.62+n1*.38; tu=S(.15,.85,tu);
  float env=S(.36+.40*max(hy,0.),.0,abs(sm.x))*S(-.15,.05,hy)*S(1.35,.2,hy);
  float wa=S(.56,.70,tu+env*.32-max(hy,0.)*.16)*S(0.,.3,env); vec3 wc=mix(mix(C1,C3,S(.5,.85,tu+.2*(1.-hy))),mix(C1,vec3(1.,.80,.84),S(.4,.9,tu+.3*(1.-hy))),s2);
  wa*=.92*(1.-.1*s1); c=over(c,ink(wc,wa));
  /* ---- the round body: a scalloped edge of billows that rolls round it */
  vec2 r=q-o; r.x-=wind.x*.10*S(-.3,.9,r.y/R); float a=atan(r.y,r.x), top=S(-.4,.9,sin(a));
  float lob=pow(abs(sin(a*3.5+T*.30)),.5)*.6+pow(abs(sin(a*5.-T*.21+1.3)),.5)*.4; float wob=.03*sq.z*sin(a*2.+t*6.)+.012*sin(a*3.-t*1.7);
  float d=length(r)-R*(1.+(lob-.62)*(.075+.045*top)+wob);
  vec2 n2=r/R; float z=sqrt(max(0.,1.-dot(n2,n2))); vec3 n=vec3(n2,z);
  /* puffs inside: a height field that churns and rolls; lit on the side that faces the light */
  vec2 uv=n2*(1.75/(.45+z)); uv=rot(.25*sin(t*.17))*uv+vec2(t*.07,-t*.09)*(1.+act);
  vec4 P=puffs(uv); float fine=ns(uv*5.+vec2(0.,t*.3)); vec3 N=normalize(n+vec3(P.xy*(1.1*z+.3),0.)); float ao=S(.05,.6,P.z);
  float Ls=dot(N,normalize(vec3(-.5,.72,.5))); float sh=Ls*.95-.35*(1.-ao)+(fine-.5)*.18; float p0=1.-ao*.5;
  vec3 k=mix(C0,C1,S(-.75,-.05,sh)); k=mix(k,C2,S(-.10,.42,sh)); k=mix(k,C3,S(.55,.95,sh));
  /* bounce from below, silver lining top left, a soft sunny window */
  k+=mix(mix(vec3(1.,.62,.78),vec3(.35,.45,.85),s1),vec3(1.,.55,.25),s2)*S(-.15,-1.,n.y)*pow(1.-z,1.2)*.42;
  k+=C3*pow(1.-z,3.)*S(-.1,.8,dot(n2,vec2(-.6,.8)))*.55;
  k+=vec3(1.,.62,.22)*pow(1.-z,2.)*S(.1,.9,dot(n2,vec2(.85,-.45)))*1.1*s2; /* the low sun, sunset only */
  k=mix(k,vec3(1.),S(.15,.0,length((r-vec2(-.21,.26))*vec2(1.,1.4)*rot(.5)))*.45*(1.-s1*.6));
  /* ---- storm: lightning walks inside, lights the puffs from within */
  if(s1>.5){ float ft=t*.9, cy=floor(ft), f=fract(ft); float fl=S(0.,.01,f)*S(.16,.05,f)*(.6+.4*sin(f*170.))+S(.21,.22,f)*S(.30,.23,f)*.8; fl=clamp(fl*(1.+act),0.,1.6)*mix(.35,1.,step(.3,h1(cy*1.7)));
    vec2 b=vec2((h1(cy)-.5)*.45,.40); float bd=9.; for(int i=0;i<4;i++){ float g=float(i); vec2 e=vec2(b.x*.4+(h1(cy*3.+g)-.5)*.42,.40-(g+1.)*.21); bd=min(bd,seg(r,b,e)); b=e; }
    float gl=exp(-length(r-vec2((h1(cy+.3)-.5)*.6,.05))*3.5); float flick=.25+.2*sin(t*23.)*sin(t*7.1);
    k+=vec3(.55,.65,1.)*(gl*fl*.9+gl*flick*.25*(.5+act)); k+=vec3(.65,.78,1.)*exp(-bd*11.)*fl*1.1; k=mix(k,vec3(1.,.97,.85),S(.02,.007,bd)*fl); }
  c=over(c,ink(DK,cov(d-.022))); c=over(c,ink(k,cov(d)));
  /* ---- face, then sleepy lids drawn in its own cloud (low outside) */
  float fs=.74; vec2 at=o+vec2(0.,-.03); c=face(c,q,at,fs,0.,DK,vec3(1.),mix(mix(vec3(.45,.35,.85),vec3(.55,.70,1.),s1),vec3(1.,.45,.4),s2));
  vec2 fq=(q-at)/fs-look*vec2(.075,.055); vec2 e=vec2(abs(fq.x)-.285,fq.y); float eh=max(.205*eye.z*mix(1.,.86,form/3.)*eye.x,.026);
  float sleep=.42*(1.-eye.w)*S(1.12,1.,eye.z)*(1.-act*.7); float ly=eh*(1.-2.*sleep)-e.x*.55*sleep;
  float ed=ell(e,vec2(.15*eye.z*1.25,eh*1.3)); float lid=cov(ed*fs)*cov((ly-fq.y)*fs)*S(0.,.05,sleep);
  c=over(c,ink(mix(k,C1,.25),lid)); c=over(c,ink(DK,cov(ed*fs)*cov((abs(fq.y-ly)-.016)*fs)*S(0.,.05,sleep)));
  /* ---- storm: a few drops fall from its belly */
  if(s1>.5){ for(int i=0;i<3;i++){ float g=float(i), u=fract(t*(.9+.2*g)+h1(g*5.)); vec2 e2=o+vec2((g-1.)*.26+.05*sin(g*3.),-R*.78-u*.75); vec2 w=q-e2; w.x-=wind.x*.3*u; float dd=length(w*vec2(1.,.45))-.028; c=over(c,ink(vec3(.72,.82,1.),cov(dd/.6)*S(0.,.15,u)*S(1.,.7,u)*.9)); } }
  return c; }` };
