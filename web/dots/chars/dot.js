LIVE.dot = { bg: '#f4452a', name: 'Dot', soft: .35, hop: .30, glsl: `
/* Dot: a white porcelain shell with a night sky inside. 0: cracked, light leaks out. 1: pieces lift off. 2: the sky itself, a few shards still round it */
void dEd(vec2 p, vec2 a, vec2 b, inout float d, inout float s){ vec2 e=b-a, w=p-a; vec2 q=w-e*clamp(dot(w,e)/dot(e,e),0.,1.); d=min(d,dot(q,q)); bvec3 k=bvec3(p.y>=a.y,p.y<b.y,e.x*w.y>e.y*w.x); if(all(k)||all(not(k))) s=-s; }
float dP6(vec2 p, vec2 a, vec2 b, vec2 c, vec2 e, vec2 f, vec2 g){ float d=1e5, s=1.; dEd(p,a,g,d,s); dEd(p,b,a,d,s); dEd(p,c,b,d,s); dEd(p,e,c,d,s); dEd(p,f,e,d,s); dEd(p,g,f,d,s); return s*sqrt(d); }
/* the shell pieces, in body space (round 0,0, radius .62): each is a jagged piece of the round shell */
float dShard(vec2 p, float id){ float R=.62;
  if(id<.5) return max(dP6(p,vec2(.64,.10),vec2(.41,.19),vec2(.31,.35),vec2(.15,.41),vec2(.05,.70),vec2(.95,.85)),length(p)-R);
  if(id<1.5) return max(dP6(p,vec2(-.80,.02),vec2(-.50,-.05),vec2(-.43,-.19),vec2(-.48,-.31),vec2(-.36,-.45),vec2(-.50,-.85)),length(p)-R);
  if(id<2.5) return max(dP6(p,vec2(-.80,-.20),vec2(-.47,-.27),vec2(-.42,-.40),vec2(-.29,-.46),vec2(-.27,-.80),vec2(-.85,-.80)),length(p)-R);
  if(id<3.5) return max(dP6(p,vec2(.14,.80),vec2(.18,.47),vec2(.32,.41),vec2(.37,.27),vec2(.70,.17),vec2(.85,.75)),length(p)-R);
  return dP6(p,vec2(-.075,-.035),vec2(-.005,-.075),vec2(.07,-.03),vec2(.055,.045),vec2(-.005,.025),vec2(-.05,.065)); }
/* a crack: keeps the nearest line, how far along it is, and how thick */
void dCk(vec2 p, vec2 a, vec2 b, float s0, float wk, inout vec4 r){ vec2 e=b-a, w=p-a; float h=clamp(dot(w,e)/dot(e,e),0.,1.); float l=length(w-e*h); r.w=min(r.w,l); float d=l/wk; if(d<r.x) r.xyz=vec3(d,s0+h*length(e),wk); }
float dSpk(vec2 p, float s){ p=abs(p)/s; return clamp(max(max(0.,1.-p.y-p.x*7.),max(0.,1.-p.x-p.y*7.))*1.6,0.,1.); } /* a four point star */
vec3 dPorc(vec3 n, float L, float T, float br){ vec3 k=mix(vec3(.79,.79,.91),vec3(.965,.965,.995),S(-.35,.75,L)); k=mix(k,vec3(.66,.66,.81),S(.1,-.9,n.y)*.55); k+=vec3(1.,.55,.4)*S(-.3,-1.,n.y)*pow(1.-n.z,1.5)*.32;
  float u=fract(T*.13); float band=dot(n,normalize(vec3(.8,-.45,.35))); float sw=exp(-pow((band-mix(-1.4,1.4,S(0.,.55,u)))*3.2,2.))*S(0.,.08,u)*S(.6,.45,u);
  k+=mix(vec3(1.,.86,.92),vec3(.80,.92,1.),S(-.5,.5,band))*sw*.18*(.4+.6*n.z); k+=vec3(.75,.72,1.)*pow(1.-n.z,2.)*S(.2,.9,n.y)*.10; return k; }
/* the night inside: two spiral arms, blue and magenta, a white heart, stars. spin turns it */
vec3 dSky(vec2 r, float z, float spin, float T){ vec2 g=rot(spin)*(r*(.72+.28*z)-vec2(.10,.20)); g.y*=1.15; float gr=length(g), ga=atan(g.y,g.x);
  float sw=ga-log(gr+.03)*2.5; float arm=.5+.5*cos(2.*sw); float which=.5+.5*cos(sw+.4); float dust=ns(rot(-spin*.5)*g*7.+3.);
  float band=S(.45,.8,arm)*.85+pow(arm,4.)*.4; band*=(.6+.6*dust)*exp(-gr*1.5)*S(.02,.16,gr);
  vec3 k=mix(vec3(.04,.03,.15),vec3(.15,.08,.36),exp(-gr*1.8));
  vec3 ac=mix(vec3(.25,.50,1.),vec3(.98,.32,.74),S(.3,.7,which)); ac=mix(ac,vec3(.62,.88,1.),S(.85,1.,arm)*(1.-which)*.7);
  k+=ac*band*1.6; k+=vec3(.55,.40,1.)*exp(-gr*4.)*.45; k+=vec3(1.,.96,.92)*exp(-gr*gr*70.)*.9;
  vec2 sg=rot(spin*.6)*r*9.; vec2 ci=floor(sg); float hs=h2(ci); vec2 sc=ci+.5+.28*(vec2(h2(ci+7.),h2(ci+3.))-.5); float tw=.55+.45*sin(T*(1.5+3.*hs)+hs*40.);
  k+=vec3(.85,.92,1.)*(S(.10,.0,length(sg-sc))*step(.72,hs)+dSpk(sg-sc,.42)*step(.95,hs))*tw;
  return k; }
/* a shard of shell: front in porcelain, its thickness below in lilac, a dark lilac edge */
vec4 dChip(vec4 c, vec2 p, float id, vec2 ctr, vec2 off, float ang, float sc, float T, float br){ if(length(p-ctr-off)>(id>3.5?.16*sc:.48)) return c; vec2 l=rot(-ang)*(p-ctr-off)/sc+ctr; float df=dShard(l,id); vec2 th=rot(ang)*vec2(-.006,.032)/sc; float dt=dShard(l+th,id); float du=min(df,dt)*sc;
  if(du>.06) return c;
  c.rgb*=1.-.28*S(.05,-.03,dShard(l+rot(ang)*vec2(-.05,.07)/sc,id)*sc)*c.a; /* its shadow on what is behind */
  vec2 m=id>3.5?(l-ctr)*5.5:l/.62; float z=sqrt(max(.05,1.-dot(m,m))); vec3 n=normalize(vec3(rot(ang*.7)*m,z)); float L=dot(n,normalize(vec3(-.45,.65,.6)));
  vec3 k=dPorc(n,L,T,br); k=mix(k,vec3(1.),S(.012,0.,abs(df+.012))*S(-.2,.6,n.y)*.6*sc/sc); /* bright cut edge on top */
  vec3 tk=mix(vec3(.55,.46,.82),vec3(.80,.74,.96),S(-.04,.02,dt-df));
  c=over(c,ink(vec3(.24,.12,.42),cov(du-.014)));
  c=over(c,ink(tk,cov(dt*sc)));
  c=over(c,ink(k,cov(df*sc)));
  return c; }
/* the thin ring of star dust (look 2): back half behind the body, front half before */
vec4 dRing(vec4 c, vec2 r, float front, float T, float a2){ vec2 rr=rot(-.20)*(r-vec2(0.,-.13)); if((rr.y<0.)!=(front>.5)) return c; float e=(length(rr*vec2(1.,3.4))-.90)/3.4*1.6; float an=atan(rr.y*3.4,rr.x);
  float ln=exp(-e*e*5200.)*.40+exp(-e*e*600.)*.12; vec2 gc=vec2(an*15.-T*.9,e*90.); vec2 ci=floor(gc); float hh=h2(ci+vec2(0.,floor(T*.25))); float sp=S(.32,.0,length(fract(gc)-.5))*step(.55,hh)*S(.06,.0,abs(e));
  float a=clamp(ln+sp*.9,0.,1.)*(1.+.6*a2); return over(c,ink(mix(vec3(.80,.74,1.),vec3(1.),sp),min(a,.9))); }

vec4 being(vec2 p){ vec4 c=vec4(0.); p.y-=sq.w; vec2 q=p; q.y=(q.y+.75)/sq.y-.75; q.x/=sq.x; q.x-=lean.x*(q.y+.75)*.6; float R=.62; vec2 o=vec2(0.,-.12);
  vec2 r=q-o; float a=atan(r.y,r.x); float wob=.003*sin(a*3.+t*2.1)+.002*sin(a*5.-t*2.9)+.012*sq.z*sin(a*2.+t*6.);
  float d=length(r)-R*(1.+wob); vec2 n2=r/R; float z=sqrt(max(0.,1.-dot(n2,n2))); vec3 n=vec3(n2,z);
  float L=dot(n,normalize(vec3(-.45,.65,.6))); float sp=pow(max(0.,dot(reflect(vec3(0,0,-1),n),normalize(vec3(-.4,.6,.7)))),30.);
  vec2 hp=r-vec2(-.24,.27)+wind*vec2(.04,.02); float hl=S(.03,-.01,ell(rot(.6)*hp,vec2(.13,.075)));
  float T=t*(1.+act*.7); float spin=T*.22-wind.x*.9; float br=.5+.5*sin(t*1.3)*sin(t*.71+1.); float A=act;
  vec3 deep=vec3(.13,.07,.24), glow=vec3(.40,.30,.72), rim=vec3(.22,.11,.36);
  vec3 k=vec3(0.); float crw=9.;
  if(skin<1.5){
    k=dPorc(n,L,T,br);
    /* the cracks: one clean branching net on the upper right; light from inside comes through */
    vec2 pw=r+.022*(abs(fract(r.yx*vec2(7.,6.)+vec2(.3,.1))-.5)-.25); vec4 cr=vec4(9.,0.,1.,9.);
    vec2 a0=vec2(.64,.10), a1=vec2(.41,.19), a2=vec2(.31,.35), a3=vec2(.15,.41), a4=vec2(.06,.66), b1=vec2(.45,.02), b2=vec2(.57,-.16), c1=vec2(.46,.46), d1=vec2(.22,.27);
    float s1=length(a1-a0), s2=s1+length(a2-a1), s3=s2+length(a3-a2);
    dCk(pw,a0,a1,0.,1.,cr); dCk(pw,a1,a2,s1,1.,cr); dCk(pw,a2,a3,s2,.9,cr); dCk(pw,a3,a4,s3,.75,cr);
    dCk(pw,a1,b1,s1,.8,cr); dCk(pw,b1,b2,s1+.19,.55,cr); dCk(pw,a2,c1,s2,.6,cr); dCk(pw,a3,d1,s3,.45,cr);
    float cd=cr.x*cr.z; float w=(.016+.012*A)*cr.z*(.85+.15*br);
    float gp=fract(t*.19)*1.5-.2; float gl=exp(-pow((cr.y-gp)*11.,2.)); /* a glint travels down the crack */
    float lite=.55+.30*br+.15*gl+.9*A;
    k=mix(k,vec3(.50,.56,1.),exp(-cr.w*10.)*(.55+.25*br+.3*A)*S(-.2,.2,z)); k=mix(k,vec3(.80,.84,1.),exp(-cr.w*40.)*(.5+.3*br)); k+=vec3(.25,.28,.6)*exp(-cr.w*45.)*(.20+.15*br+.7*A);
    k=mix(k,vec3(.27,.15,.55),cov(cd-w-.011));
    vec3 ck=mix(vec3(.42,.36,1.),vec3(.93,.97,1.),S(w*.9,w*.2,cd)*min(1.,lite+.3)); ck+=vec3(.3,.35,.6)*A; ck=mix(ck,vec3(1.),gl*S(w,0.,cd));
    k=mix(k,ck,cov(cd-w));
    rim=vec3(.20,.10,.28); crw=cr.w;
  }
  if(skin<.5){
    c=over(c,ink(rim,cov(d-.022))); c=over(c,ink(k,cov(d)));
  } else if(skin<1.5){
    /* two pieces have lifted off: the night shows through where they were */
    float h1_=dShard(r,0.), h2_=dShard(r,1.); float dh=min(h1_,h2_); float dh2=min(dShard(r+vec2(.004,.03),0.),dShard(r+vec2(.004,.03),1.)); float vis=max(dh,dh2);
    float ir=R*.975; float di=length(r)-ir; vec3 gk=dSky(r/.975,sqrt(max(0.,1.-dot(r/ir,r/ir))),spin,T); gk*=.75+.35*S(.0,-.12,dh)+.4*A; gk+=vec3(.5,.45,1.)*exp(-max(-dh,0.)*25.)*(.25+.2*br); gk+=vec3(.35,.25,.8)*pow(1.-z,2.)*.4;
    c=over(c,ink(vec3(.10,.05,.24),cov(di-.012))); c=over(c,ink(gk,cov(di)));
    float sm=1.-cov(vis); float band=cov(dh)*sm; vec3 tk=mix(vec3(.58,.50,.85),vec3(.82,.77,.97),S(-.03,.0,dh));
    vec3 kk=mix(k,tk,band); kk=mix(kk,vec3(.30,.18,.52),S(.008,.0,abs(vis))*.9);
    c=over(c,ink(rim,cov(d-.022)*sm)); c=over(c,ink(kk,cov(d)*sm));
    /* light spills from the open places */
    c=lit(c,vec3(.45,.40,1.)*exp(-max(dh,0.)*18.)*(.10+.08*br+.3*A)*S(-.4,.4,-dh+.1)*cov(d-.08));
    vec2 o1=normalize(vec2(.88,.48))*(.18+.035*sin(t*1.25))+vec2(wind.x*.07,wind.y*.05+.012*sq.z); float g1=-.12+.08*sin(t*.83+1.)-wind.x*.14;
    vec2 o2=normalize(vec2(-.9,-.25))*(.12+.03*sin(t*1.07+2.))+vec2(wind.x*.09,wind.y*.06); float g2=.20+.09*sin(t*.97+.4)-wind.x*.18;
    c=dChip(c,r,0.,vec2(.40,.44),o1,g1,1.,T,br); c=dChip(c,r,1.,vec2(-.56,-.24),o2,g2,1.,T,br);
  } else {
    /* the night itself */
    c=dRing(c,r,0.,T,A);
    float ph=T*.45; for(int i=0;i<2;i++){ float f=ph+float(i)*3.1416+.6; vec2 e=rot(.20)*vec2(.90*cos(f),.90/3.4*sin(f))+vec2(0.,-.13); if(sin(f)>0.) c=dChip(c,r,4.,vec2(0.),e+vec2(wind.x*.08,0.),T*(.9+float(i)*.4)+float(i)*2.,1.15+.3*float(i),T,br); }
    k=dSky(r,z,spin,T); k*=.55+.45*S(.0,.7,z)+.5*A; k+=vec3(1.,.42,.30)*S(-.2,-1.,n.y)*pow(1.-z,1.4)*.45; k+=vec3(.55,.65,1.)*pow(1.-z,2.)*S(-.1,.9,n.y)*.45;
    rim=vec3(.08,.04,.22);
    float lr=length(r)/R; hl=S(.035,.0,abs(lr-.80)-.045)*S(1.55,1.85,a)*S(2.95,2.55,a); hl*=S(-.1,.0,-d); k=mix(k,vec3(1.),hl*.9); hl=0.;
    c=over(c,ink(rim,cov(d-.022))); c=over(c,ink(k,cov(d)));
    vec2 w2=vec2(wind.x*.05,wind.y*.04);
    c=dChip(c,r,2.,vec2(-.50,-.42),normalize(vec2(-.7,-.6))*(.035+.012*sin(t*1.1))+w2,.05*sin(t*.9)-wind.x*.10,1.,T,br);
    c=dChip(c,r,3.,vec2(.45,.50),normalize(vec2(.6,.8))*(.045+.015*sin(t*1.3+1.))+w2*1.3,-.06+.07*sin(t*.77+2.)-wind.x*.14,1.,T,br);
    c=dRing(c,r,1.,T,A);
    for(int i=0;i<2;i++){ float f=ph+float(i)*3.1416+.6; vec2 e=rot(.20)*vec2(.90*cos(f),.90/3.4*sin(f))+vec2(0.,-.13); if(sin(f)<=0.) c=dChip(c,r,4.,vec2(0.),e+vec2(wind.x*.08,0.),T*(.9+float(i)*.4)+float(i)*2.,1.15+.3*float(i),T,br); }
    deep=vec3(.05,.03,.14); glow=vec3(.16,.12,.40);
  }
  if(skin<1.5){ c.rgb=mix(c.rgb,vec3(1.)*c.a,hl*.9*cov(d)*(skin<.5?1.:1.-cov(dShard(r,0.)+.0))); c.rgb+=vec3(1.)*sp*.35*c.a; }
  if(skin<1.5) c=lit(c,vec3(.45,.50,1.)*exp(-crw*14.)*(.05+.04*br+.45*A)*S(-.05,.1,-d));
  c=face(c,q,o+vec2(0.,-.02),.76,skin>1.5?1.:0.,deep,skin>1.5?vec3(.86,.84,1.):vec3(1.),glow);
  /* now and then a star flashes in a crack */
  if(skin<.5){ float u=fract(t*.31); float which=floor(t*.31); vec2 at=mod(which,3.)<.5?vec2(.31,.35):mod(which,3.)<1.5?vec2(.45,.02):vec2(.15,.41); float f=sin(3.1416*S(0.,.35,u))*(1.+A); c=lit(c,vec3(.85,.9,1.)*dSpk(rot(.3)*(r-at),.13*f+.001)*f+vec3(.5,.5,1.)*exp(-length(r-at)*30.)*.3*f); }
  return c; }` };
