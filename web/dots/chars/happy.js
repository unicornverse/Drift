LIVE.happy = { bg: '#1788cc', name: 'Happy', soft: .7, hop: .42, glsl: `
float hrt(vec2 p){ /* a small heart, about 1 tall, point at y 0 */ p.x=abs(p.x); vec2 a=p-vec2(.25,.75); if(p.y+p.x>1.) return length(a)-.3536; vec2 b=p-vec2(0.,1.), e=p-.5*max(p.x+p.y,0.); return sqrt(min(dot(b,b),dot(e,e)))*sign(p.x-p.y); }
float star(vec2 p, float s){ p=abs(p)+1e-4; float k=sqrt(p.x)+sqrt(p.y); return (k*k-s)*.5; }
float beat(float T){ float f=fract(T); return exp(-pow(f*13.,2.))+exp(-pow((f-1.)*13.,2.))+.65*exp(-pow((f-.2)*13.,2.)); } /* lub-dub */
vec4 being(vec2 p){ vec4 c=vec4(0.); p.y-=sq.w; vec2 q=p; q.y=(q.y+.75)/sq.y-.75; q.x/=sq.x; q.x-=lean.x*(q.y+.75)*.6; float R=.61; vec2 o=vec2(0.,-.14);
  float s1=step(.5,skin), s2=step(1.5,skin); float T=t*(1.05+act*.7), B=beat(T)*(1.+act*.5);
  vec2 r=q-o; r.x+=wind.x*.07*S(-.6,.7,r.y); float a=atan(r.y,r.x);
  /* the skin: swells on each beat, ripples when shaken, a soft dip on top so it is a little like a heart */
  float dip=.07*exp(-pow(r.x/.16,2.))*S(.2,.6,r.y)*(1.-s1*.5)-.012*exp(-pow((abs(r.x)-.3)/.16,2.))*S(.2,.6,r.y); float wob=.005*sin(a*3.+t*2.1)+.028*sq.z*sin(a*2.+t*6.3)+.004*sin(a*5.-t*3.3);
  float d=length(r)-R*(1.+.022*B)-wob*R+dip; vec2 n2=r/R; float z=sqrt(max(0.,1.-dot(n2,n2)));
  /* three candies: coral-peach, honey, pink-lilac sunset */
  vec3 deep=mix(mix(vec3(.62,.10,.16),vec3(.55,.22,.02),s1),vec3(.36,.08,.38),s2);
  vec3 rim =mix(mix(vec3(.93,.24,.26),vec3(.86,.45,.04),s1),vec3(.58,.30,.78),s2);
  vec3 mid =mix(mix(vec3(1.,.50,.40),vec3(1.,.70,.15),s1),vec3(.96,.45,.72),s2);
  vec3 core=mix(mix(vec3(1.,.86,.62),vec3(1.,.93,.55),s1),vec3(1.,.82,.58),s2);
  vec3 L=normalize(vec3(-.5,.65,.6)); float dif=dot(vec3(n2,z),L); vec3 k=mix(rim,mid,S(.0,.8,z)); k=mix(k,deep,S(.1,-.5,dif)*.35); k=mix(k,mix(mid,core,.4),S(.5,.95,dif)*.35);
  /* sunset glass: bands of colour that slide down slowly, a low sun sinks behind them */
  float hy=n2.y+.12*sin(n2.x*2.3+t*.4); k=mix(k,mix(vec3(.62,.38,.88),vec3(1.,.48,.55),S(.45,-.35,hy+.08*sin(t*.3))),s2*S(.0,.5,z)*.85);
  /* swirls of sugar travel round inside (candy pulled into a twist) */
  vec2 rf=r+n2*.25*z; float sw=fb(rf*2.2+vec2(t*.15,-t*.22)); float ang=a+length(rf)*4.2-t*.55+sw*1.6; float band=S(.55,.95,sin(ang*2.))*S(.15,.6,z);
  k=mix(k,mix(core,vec3(1.),.35),band*.30*(1.-s2*.4)); k=mix(k,deep,S(.55,.95,sin(ang*2.+1.7))*S(.15,.6,z)*.12);
  /* the warm light inside: lags behind the dot, beats like a heart */
  vec2 lc=r-vec2(.05,-.12)+vec2(wind.x*.16,-wind.y*.08); float lr=.30+.06*B; float gl=exp(-dot(lc,lc)/(lr*lr));
  k=mix(k,core,gl*(.50+.30*B)*(1.-s2*.5)); k+=core*gl*.30*B;
  vec2 sp_=r-vec2(-.24,-.40+.03*sin(t*.25)); float sun=length(sp_)-.15-.015*B; float hy2=r.y+.44+.02*sin(r.x*7.+t*.8); float hz=S(-.03,.03,hy2); k=mix(k,vec3(1.,.88,.66),s2*S(.05,-.09,sun)*mix(.2,.75,hz)); k+=vec3(1.,.55,.5)*exp(-max(sun,0.)*8.)*(.22+.25*B)*s2; k+=vec3(1.,.85,.7)*s2*S(.012,0.,abs(hy2))*S(.45,.0,abs(r.x+.15))*.3;
  /* honey: little air bells climb slowly through it */
  for(int i=0;i<3;i++){ float g=float(i), u=fract(t*(.07+.03*g)+g*.37); vec2 e=vec2(.32*sin(g*2.1+u*3.+t*.3),-.48+.95*u); float s=(.022+.016*h1(g+4.))*S(0.,.12,u)*S(1.,.8,u); float l=length(r-e); k+=vec3(1.,.95,.7)*(S(.012,0.,abs(l-s))*.55+S(.008,0.,length(r-e+vec2(s*.35,-s*.35)))*.7)*mix(.35,1.,s1); }
  /* glass: the light gathers at the bottom, dark and rich at the top edge */
  k=mix(k,deep,pow(1.-z,2.2)*S(-.3,.9,n2.y)*.75); k+=mix(core,vec3(1.,.7,.6),.3)*pow(1.-z,3.)*S(-.05,-.9,n2.y)*.75;
  /* a window of light: two panes, top left; a thin rim on the right */
  vec2 w=rot(.55)*(r-vec2(-.25,.26)); w.y+=.9*w.x*w.x; float win=max(ell(w,vec2(.17,.06)),.012-abs(w.x-.075)); k=mix(k,vec3(1.),S(.012,-.006,win)*.92);
  k=mix(k,vec3(1.),S(.012,-.006,length(r-vec2(-.42,.02))-.028)*.8);
  float rl=S(.05,0.,abs(length(r-vec2(-.04,.04))-R*.9))*S(.1,.5,-n2.y+n2.x*.6)*(1.-S(.0,-.6,n2.y))*.0; k+=vec3(1.,.9,.85)*S(.035,.0,abs(d+.035))*S(.0,.6,n2.x-n2.y*.4)*.45+rl;
  c=over(c,ink(deep*.85,cov(d-.024))); c=over(c,ink(k,cov(d)));
  /* honey only: one drop hangs from the bottom, grows, lets go */
  float hu=fract(t*.22), fall=step(.78,hu); float hl=mix(.04+.15*S(0.,.78,hu),.03,fall); vec2 hp=r-vec2(.20,-R*.93); hp.x+=wind.x*.06*clamp(-hp.y*4.,0.,1.);
  float dr=min(seg(hp,vec2(0.),vec2(0.,-hl))-.03,length(hp-vec2(0.,-hl))-mix(.045+.025*S(0.,.78,hu),.03,fall)); vec2 fp=hp-vec2(0.,-.24-(hu-.78)*(hu-.78)*30.); float dd=min(smin(dr,d,.07),fall>.5?length(fp)-.06*S(1.,.88,hu):9.);
  vec3 hk=mix(vec3(.95,.55,.06),vec3(1.,.86,.40),S(.03,-.03,abs(hp.x+.01)))+vec3(1.)*S(.012,0.,length(hp-vec2(-.014,-hl)))*.8;
  float hon=cov(dd)*(1.-cov(d))*s1*(1.-s2); c=over(c,ink(deep,cov(dd-.02)*s1*(1.-s2)*(1.-cov(d)))); c=over(c,ink(hk,hon));
  c=face(c,q,o+vec2(0.,-.05),.75,0.,deep*.8,vec3(1.),mix(vec3(1.,.4,.3),vec3(1.,.6,.1),s1));
  /* cheeks of warm light glow on the beat */
  vec2 ck=vec2(abs(r.x)-.30,r.y+.22); c.rgb+=vec3(1.,.45,.45)*exp(-dot(ck,ck)*90.)*(.18+.12*B)*c.a*(1.-s1*.4);
  /* little lights rise off it: hearts, honey sparks, evening stars */
  for(int i=0;i<4;i++){ float g=float(i), sp=.26+.05*g+.04*h1(g+2.), ph=fract(g*.29+.11*h1(g*3.+1.)), u=fract(t*sp*(1.+act*.8)+ph), n=floor(t*sp*(1.+act*.8)+ph);
    float on=step(.3-act*.3,h1(n*5.1+g)); vec2 e=o+vec2((g-1.5)*.32+(h1(n*2.3+g*7.)-.5)*.3+.08*sin(u*6.+g*2.)+wind.x*.5*u,.42+u*1.25); float s=(.10+.06*h1(n+g))*S(0.,.15,u)*pow(1.-u,.6);
    vec2 lq=(q-e)*rot(.35*sin(u*5.+g)); float dh=hrt(lq/s*vec2(1.,1.)+vec2(0.,.5))*s; float ds=star(lq,s*.55); float dl=mix(dh,ds,max(s1,s2)); float dg=mix(dh,length(lq)-s*.12,max(s1,s2)); float al=on*S(1.,.7,u);
    vec3 lcol=mix(mix(vec3(1.,.66,.62),vec3(1.,.85,.40),s1),vec3(1.,.80,.95),s2); c=over(c,ink(mix(lcol,vec3(1.),.15+.5*S(-.0,-s*.35,dl)),cov(dl)*al*.95)); c=lit(c,lcol*exp(-max(dg,0.)*22.)*.30*al); }
  return c; }` };
