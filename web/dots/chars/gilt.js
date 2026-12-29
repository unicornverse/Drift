LIVE.gilt = { bg: '#0b7a62', name: 'Gold', soft: .08, hop: .17, tilt: .30, glsl: `
/* what the metal mirrors: a warm bright sky with a window, a sharp horizon, dark earth, green light from the ground below */
float gM; vec3 envG(vec3 r, vec3 n, float blur, float spin){ float e=n.y*(.75+.45*n.z)-.38*n.x*n.x, az=atan(n.x,n.z)*1.9+spin; float hz=-.66+.03*sin(az*2.+1.+t*.07);
  float b=.010+blur; vec3 sky=mix(vec3(2.2,2.1,1.9),vec3(1.0,.90,.70),S(.0,.07+blur,e-hz)); sky=mix(sky,vec3(1.0,.90,.70),S(.10,.9,e-hz)); 
  /* a dark roof line high up, and two dark posts on the right: the deep browns of real metal */
  float roof=S(.58-blur,.66+blur,e+.05*sin(az*1.3+.5)); sky=mix(sky,vec3(.30,.16,.06),roof*.0);
  float post=S(.05+blur,.0,abs(mod(az-1.15,6.2832)-3.1416+2.0)-.10)*S(-.3,.1,e); sky=mix(sky,vec3(.22,.11,.04),post*.75); sky*=1.+.10*sin(az*3.+e*4.);
  vec3 gnd=mix(vec3(.10,.045,.012),vec3(.45,.85,.55),S(hz-.02,hz-.24,e)); gnd+=vec3(.20,.70,.45)*S(hz-.2,-1.0,e)*.5;
  gM=S(hz+b,hz-b,e); vec3 col=mix(gnd,sky,1.-gM);
  /* the window: a tall bright pane above left, and a thin glint pane that slides round */
  float wa=mod(az+.75+3.1416,6.2832)-3.1416; float w=S(.06+blur,.0,abs(wa)-.27)*S(-.10,.0+blur,e)*S(.52,.45-blur,e); w*=S(.0,.025+blur,abs(wa)-.025)*S(.0,.025+blur,abs(e-.20)-.016); col+=vec3(1.9,1.8,1.6)*w;
  float g=fract(t*(.42+.3*act)+.1), gp=S(.0,.6,g); float ga=mix(-3.,3.,gp); float gw=mod(az-ga+3.1416,6.2832)-3.1416; float gl=S(.05+blur,0.,abs(gw)-.025)*S(hz,hz+.1,e)*S(.52,.40,e)*sin(gp*3.1416)*step(g,.6); col+=vec3(2.2,2.1,1.9)*gl;
  return col; }
/* the little crown, grown out of the top: a band, three points, a bead on each */
float crown(vec2 p){ p-=vec2(.13,.60); p*=rot(-.30); float w=.25, hb=.085, hs=.13; float u=p.x/w*1.25; float tri=1.-min(1.,abs(u-floor(u+.5))*2.); tri=tri*tri*(3.-2.*tri);
  float top=hb+hs*tri*step(abs(u),1.3); float d=max(max(abs(p.x)-w,-p.y),p.y-top)*.8;
  float bd=1e3; for(int i=0;i<3;i++){ float x=(float(i)-1.)*w/1.25; bd=min(bd,length(p-vec2(x,hb+hs+.022))-.036); } return min(d,bd); }
vec4 being(vec2 p){ vec4 c=vec4(0.); p.y-=sq.w; vec2 o=vec2(0.,-.14); vec2 q=p-o; q*=rot(lean.x*.9); q.y=(q.y+.62)/(1.+(sq.y-1.)*.35)-.62; q.x/=1.+(sq.x-1.)*.35; float R=.62;
  float sk0=step(skin,.5), sk1=step(.5,skin)*step(skin,1.5), sk2=step(1.5,skin);
  float d0=length(q)-R; float cr=crown(q); float d=mix(d0,smin(d0,cr,.03),sk2); vec2 n2=q/R; float z=sqrt(max(0.,1.-dot(n2,n2))); vec3 n=vec3(n2,z);
  float spin=-lean.x*2.2-wind.x*.5+.25*sin(t*.31)+sq.w*1.5;
  /* look 1: rose gold, satin: the mirror goes soft. look 2: deep royal gold with its crown */
  
  vec3 r=vec3(0.,0.,-1.)+2.*n.z*n; float blur=sk1*.24;
  vec3 env=envG(r,n,blur,spin)*(1.-sk2*.12-sk1*.08);
  vec3 F0=sk0*vec3(1.,.80,.34)+sk1*vec3(.95,.56,.50)+sk2*vec3(1.,.68,.24);
  float fr=pow(1.-z,4.); vec3 tint=mix(F0,vec3(1.),fr*.6);
  float key=dot(n,normalize(vec3(-.55,.6,.6))); float gm=gM; vec3 k=env*tint*mix(.50+.70*S(-.7,.9,key),1.,gm); k+=F0*vec3(1.,.9,.7)*pow(max(0.,dot(n,normalize(vec3(-.5,.6,.65)))),3.)*.35; 
  k+=F0*vec3(.25,.12,.03)*.0; k=k/(1.+max(0.,max(k.r,max(k.g,k.b))-1.)*.6); k=mix(k,vec3(1.,.98,.9),S(1.05,1.6,max(k.r,k.g))*.6);
  /* toward the edge the mirror shows what is behind: a deep amber ring, then a thin hot rim */
  float ringA=S(.70,.18,z)*S(-.9,-.3,n.y); k=mix(k,F0*vec3(.36,.19,.06),ringA*.78*(1.-blur*.6)*(1.-gm*.6));
  k+=mix(vec3(1.,.9,.7),vec3(.3,.9,.6),S(.0,-.7,n.y))*S(.16,.02,z)*(.35+.25*act);
  k=mix(k,F0*vec3(.30,.18,.06),pow(1.-z,8.)*.5);
  /* rose: a soft satin sheen band that drifts */ k+=sk1*vec3(1.,.75,.70)*.30*exp(-pow((q.y+.15*q.x*q.x-.22-.05*sin(t*.6))*5.,2.))*z;
  vec3 rim=sk0*vec3(.30,.15,.03)+sk1*vec3(.32,.12,.10)+sk2*vec3(.30,.10,.02);
  /* the crown: its own bright metal, a flat band and lit points */
  vec2 cp=(q-vec2(.13,.60))*rot(-.30); float cx=cp.x/.25; vec3 kc=F0*(.75+.85*S(.6,-.5,cx+.15*sin(t*.4)))+vec3(.35,.25,.1)*S(.0,.1,cp.y)*.0; kc=mix(kc,F0*vec3(.55,.36,.14),S(.6,1.,abs(cx))*.5); kc=mix(kc,F0*.6,S(.09,.2,cp.y)*S(.3,1.,cx)*.5);
  kc=mix(kc,vec3(1.,.97,.88),S(.014,.0,abs(cp.y-.05))*S(1.,.4,abs(cx+.25))); float bl=0.; for(int i=0;i<3;i++){ bl=max(bl,S(.022,.0,length(cp-vec2((float(i)-1.)*.2-.012,.085+.13+.035)))); } kc=mix(kc,vec3(1.,.97,.9),bl*.9);
  float inC=sk2*cov(cr)*step(d0,.02)*0.+sk2*cov(cr)*S(-.03,.0,d0+ .0)*1.; inC=sk2*cov(cr)*S(-.06,-.02,cp.y-.0)*1.; inC=sk2*cov(cr)*S(.0,.03,-d0*-1.+.0);
  k=mix(k,kc,inC);
  c=over(c,ink(rim,cov(d-.022))); c=over(c,ink(k,cov(d)));
  c=over(c,ink(rim,sk2*S(.010,.0,abs(d0))*S(.0,-.02,cr)*.8));
  /* face: half closed lids, very pleased with itself */
  vec2 fa=o+vec2(0.,-.04)-o; float fs=.76;
  c=face(c,q,fa,fs,0.,rim*.7,vec3(1.),F0*vec3(.45,.30,.12));
  vec2 fq=(q-fa)/fs-look*vec2(.075,.055); float sd=fq.x<0.?-1.:1.; vec2 e=vec2(abs(fq.x)-.285,fq.y); float ew=.15*eye.z, eh=.205*eye.z;
  float lidY=eh*(.18+.12*sd)-e.x*.04; float inE=cov(ell(e,vec2(ew*1.25,eh*1.25))*fs); float amt=(1.-eye.w)*S(1.1,1.01,eye.z)*S(.3,.8,eye.x)*(1.-.6*S(.5,2.5,form));
  float lid=inE*S(-.005,.005,e.y-lidY)*amt; c=mix(c,vec4(k,1.)*c.a,lid); c=over(c,ink(rim*.7,inE*amt*S(.014,.0,abs(e.y-lidY))*S(.01,-.01,ell(e,vec2(ew,eh)))));
  /* a crooked little smirk at one corner */ float mw=.10+.07*mou.z; vec2 m=fq-vec2(mw-.01,-.285+mou.x*.03-.005); float sm=seg(m,vec2(0.),vec2(.045,.04))-.019;
  c=over(c,ink(rim*.7,cov(sm*fs)*(1.-eye.w)*S(.2,.5,mou.x)));
  /* twinkles: born on the bright side, flash, gone; each its own time */
  for(int i=0;i<3;i++){ float g=float(i), sp=.55+.23*g, u=fract(t*sp*(1.+act)+g*.37), id=floor(t*sp*(1.+act)+g*.37); float a=2.0+1.3*h1(id*3.+g), rr=R*(.55+.38*h1(id+g*5.)); vec2 e2=vec2(cos(a),sin(a))*rr;
    vec2 w=q-e2; float f=sin(u*3.1416); f*=f; float s2=.17*f*(.6+.5*h1(id+9.)); float st=max(S(s2,0.,abs(w.x))*S(.014,0.,abs(w.y)),S(s2,0.,abs(w.y))*S(.014,0.,abs(w.x)))+S(.03,.0,length(w))*f;
    c=lit(c,vec3(1.,.96,.82)*st*f*(1.-sk1*.5)*cov(d0)); }
  return c; }` };
