LIVE.angry = { glow: [0, 1, 0], bg: '#0e646e', name: 'Rage', soft: .35, hop: .3, tilt: .62, glsl: `
/* a puff of steam: born at the edge, swells, drifts, thins out and is gone */
vec4 puff(vec4 c, vec2 q, vec2 b, vec2 dir, float sp, float ph, float big, float on, vec3 col){ float u=fract(t*sp+ph); vec2 e=b+dir*u+vec2(wind.x*.5*u,0.)+vec2(.04*sin(u*9.+ph*7.),0.); float s=big*(.40+1.1*sqrt(u)); vec2 r=q-e; float a=atan(r.y,r.x);
  vec2 m=vec2(s*.55,0.)*rot(ph*6.+u*2.); float d=smin(length(r-m)-s*.72,smin(length(r+m)-s*.62,length(r-vec2(0.,s*.35))-s*.6,s*.5),s*.5); float al=S(s*.30,-s*.35,d)*pow(1.-u,1.4)*S(0.,.06,u)*on; vec3 k=mix(col*.78,col,S(-s,s,r.y-r.x*.4)); return over(c,ink(k,al)); }
vec4 being(vec2 p){ vec4 c=vec4(0.); p.y-=sq.w; vec2 q=p; q.y=(q.y+.75)/sq.y-.75; q.x/=sq.x; q.x-=lean.x*(q.y+.75)*.5; float R=.60; vec2 o=vec2(0.,-.14);
  float s1=step(.5,skin)*step(skin,1.5), s2=step(1.5,skin), s0=1.-s1-s2;
  /* how cross it is now: always a little, more when dragged, most in its power */ float ang=clamp(.28+act*.8+abs(wind.x)*.55+abs(sq.z)*.4,0.,1.);
  /* it trembles: quick, small, never in step */ q+=vec2(sin(t*53.)*sin(t*7.1),sin(t*47.+1.)*sin(t*5.3+2.))*(.004+.010*ang);
  vec3 stc=mix(mix(vec3(1.,.93,.92),vec3(.62,.56,.60),s1),vec3(1.,.90,.96),s2);
  /* steam: huffs from both sides (pink one: it boils over the top) */ float on=.55+.45*ang;
  for(int i=0;i<6;i++){ float g=float(i), sd=mod(g,2.)<.5?-1.:1.; float sp=.50+.10*h1(g+2.)+.45*ang; vec2 b=mix(o+vec2(sd*.55,.02+.06*h1(g)),o+vec2(sd*.10+.12*sin(g*2.),.55),s2); vec2 dir=mix(vec2(sd*.42,.62+.2*h1(g+5.)),vec2(sd*.18,1.0),s2); c=puff(c,q,b,dir,sp*.8,floor(g*.5)*.333+.1*h1(g+7.)+sd*.08,.12,on,stc); }
  /* the body: a round dot, short spikes all round that bristle out */
  vec2 r=q-o; r.x+=wind.x*.05*S(-.6,.6,r.y); float a=atan(r.y,r.x); float N=mix(11.,9.,s2), fa=a/6.2832*N+.25+wind.x*.06*sin(a); float id=floor(fa), f=fract(fa); float tri=1.-abs(f-.5)*2.;
  float jit=.75+.25*sin(t*(19.+7.*h1(id))+id*2.3)+.20*sin(t*3.1+id*1.7); float L=R*(.13+.20*ang)*jit*(.40+.60*S(-.95,-.1,r.y/R)); float wob=.010*sin(a*3.+t*2.2)+.02*sq.z*sin(a*2.+t*6.);
  float ac=(id+.5-.25)/N*6.2832-wind.x*.06*sin(a); vec2 dr=vec2(cos(ac),sin(ac)); float u_=dot(r,dr), w_=abs(dot(r,vec2(-dr.y,dr.x))); float b0=R*.86, Hs=R*1.0-b0+L, bw=mix(mix(.11,.09,s1),.15,s2); float tp=clamp((u_-b0)/Hs,0.,1.);
  float spk=max(w_-bw*(1.-tp)-.004,u_-b0-Hs); spk=mix(spk,ell(vec2(w_,u_-b0+.02),vec2(bw,Hs+.02)),s2); float pk=S(R*.98,R+L,length(r));
  float ball=length(r)-R*(1.+wob); float d=smin(ball,spk,.018); vec2 n2=r/R; float z=sqrt(max(0.,1.-dot(n2,n2))); vec3 n=normalize(vec3(n2,z*1.1)); float Ld=dot(n,normalize(vec3(-.5,.7,.55)));
  /* inside: molten glass that churns upward, a hot heart that beats like an angry pulse */ float beat=pow(max(0.,sin(t*(5.2+3.*ang))),6.)+.6*pow(max(0.,sin(t*(5.2+3.*ang)-.9)),8.); vec2 rf=r+n2*.30*z;
  float ch=fb(rf*2.4+vec2(.4*sin(t*.5),-t*(.45+.5*ang))); float core=exp(-length(r-vec2(0.,-.10))*2.6)*(.55+.45*beat)*(.8+.6*act);
  vec3 k0=mix(vec3(.22,.0,.05),vec3(.72,.02,.10),S(-.15,.9,z)); k0=mix(k0,vec3(.30,.0,.06),S(.0,.9,n.y)*(1.-z)*.6);
  float sw=S(.06,.0,abs(ch-.5)); k0=mix(k0,vec3(1.,.26,.22),sw*z*.45); k0=mix(k0,vec3(.20,.0,.05),S(.40,.20,ch)*z*.30); k0+=vec3(1.,.30,.10)*core*.60;
  k0+=vec3(1.,.48,.30)*S(-.05,-.95,n.y)*pow(1.-z*.5,2.2)*.70; k0+=vec3(1.,.75,.6)*pow(S(.75,.98,length(n2)),2.)*S(-.1,-.8,n.y)*.3; k0=mix(k0,vec3(.16,.0,.04),pow(1.-z,2.6)*S(-.2,.9,n.y)*.75);
  /* obsidian: near black glass, cracks of fire that glow and run */ float cr=fb(n2*2.1+vec2(3.1,1.7)+ch*.25*s1); float cl=abs(cr-.5); float run=.55+.45*sin(cr*40.-t*3.5+a*2.); float crack=S(.022,.004,cl)*S(.15,.6,z+.25), bloom=exp(-cl*28.)*.5;
  vec3 k1=mix(vec3(.09,.035,.07),vec3(.30,.13,.22),S(-.3,.9,Ld)); k1+=vec3(.55,.45,.6)*pow(max(0.,Ld),12.)*.6; k1+=vec3(.9,.15,.05)*bloom*(run*.7+.3)*(.6+.4*beat+.4*act); k1=mix(k1,mix(vec3(1.,.30,.06),vec3(1.,.85,.40),run*S(.010,.0,cl)),crack*(.75+.25*beat)); k1+=vec3(.8,.2,.1)*S(-.2,-.95,n.y)*pow(1.-z,2.)*.35;
  /* hot pink: candy gloss, it simmers, little bubbles of heat run up */ vec3 k2=mix(vec3(.62,.02,.32),vec3(1.,.22,.55),S(-.2,.9,z)); k2=mix(k2,vec3(1.,.55,.72),S(.2,.95,Ld)*.45); k2+=vec3(1.,.55,.3)*S(-.1,-.95,n.y)*pow(1.-z*.5,2.)*.55; k2=mix(k2,vec3(.42,.0,.22),pow(1.-z,2.4)*S(-.2,.9,n.y)*.65); k2+=vec3(1.,.4,.5)*core*.25;
  for(int i=0;i<4;i++){ float g=float(i), u=fract(t*(.35+.12*g+.4*ang)+g*.29); vec2 e=vec2(.32*sin(g*2.7+u*2.),-.5+1.0*u); float bs=(.03+.02*h1(g+1.))*S(0.,.12,u)*S(1.,.8,u); float bl=length(r-e); k2=mix(k2,vec3(1.,.75,.85),S(.012,0.,abs(bl-bs))*.7*s2); }
  vec3 k=k0*s0+k1*s1+k2*s2;
  /* the spikes: clearer glass at the tips */ float sk=S(-.01,.04,ball); k=mix(k,mix(mix(vec3(.62,.03,.10),vec3(.12,.05,.09),s1),vec3(.92,.20,.52),s2),sk*.85); k+=mix(mix(vec3(1.,.40,.30),vec3(1.,.35,.08),s1),vec3(1.,.6,.8),s2)*sk*pk*pk*(.55+.45*ang);
  /* window light on the glass, a small second spark, a warm rim below right */ vec2 hw=rot(.55)*(r-vec2(-.24,.26)); float win=S(.025,-.01,ell(hw,vec2(.15,.075))); win*=1.-S(.012,.004,abs(hw.x+.01))*.85; k=mix(k,vec3(1.,.97,.97),win*mix(.95,.9,s1)); k=mix(k,vec3(1.),S(.02,-.01,length(r-vec2(-.40,.03))-.032)*.85);
  float rim=S(.10,.02,abs(length(r-vec2(-.05,.06))-R*.9))*S(.0,.6,-r.y+r.x*.6)*S(-.02,-.10,ball); k+=mix(vec3(1.,.5,.35),vec3(1.,.35,.15),s1)*rim*.4;
  vec3 ln=mix(mix(vec3(.24,.0,.06),vec3(.02,.0,.03),s1),vec3(.40,.0,.20),s2);
  c=lit(c,mix(vec3(.6,.05,.05),vec3(.7,.12,.02),s1)*exp(-max(ball,0.)*7.)*(.10+.12*beat*ang+.15*act)*(1.-s2*.5)); c=over(c,ink(ln,cov(d-.026))); c=over(c,ink(k,cov(d)));
  /* the face, and lids that cut down at the inside: fierce */ vec2 at=o+vec2(0.,-.06); float fs=.75; vec3 dp=mix(mix(vec3(.18,.0,.04),vec3(.02,.0,.02),s1),vec3(.32,.0,.16),s2); c=face(c,q,at,fs,0.,dp,vec3(1.),mix(vec3(1.,.30,.15),vec3(1.,.45,.1),s1));
  vec2 fq=(q-at)/fs-look*vec2(.075,.055); vec2 e=vec2(abs(fq.x)-.285,fq.y); float ln_=e.y-(.035+.55*e.x)-.06*act; float lid=S(-.006,.006,ln_)*S(.02,0.,ell(e,vec2(.20,.27))); c=over(c,ink(k,lid*cov(d)));
  float brow=max(abs(ln_-.055)-.022,abs(e.x+.005)-.15); c=over(c,ink(dp,cov(brow*fs)*S(.2,.6,eye.x)));
  /* when calm it still sulks: a small frown in place of the smile */ float cm=S(.3,.45,mou.x)*S(.85,.7,mou.x)*(1.-S(.1,.3,mou.y)); vec2 m=vec2(fq.x,fq.y+.285); c=over(c,ink(k,cov(ell(m-vec2(0.,.005),vec2(.15,.065))*fs)*cm*cov(d)));
  float fw=.095, bw_=.040*(1.-pow(min(abs(m.x)/fw,1.),2.))-.012; float fd=length(vec2(max(abs(m.x)-fw,0.),m.y-bw_))-.021; c=over(c,ink(dp,cov(fd*fs)*cm));
  return c; }` };
