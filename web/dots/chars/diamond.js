LIVE.diamond = { bg: '#2b2f6c', name: 'Diamond', soft: .05, hop: .2, tilt: .36, glsl: `
float tri(vec2 a, vec2 b, vec2 p){ return ((b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x))/length(b-a); }
/* a round brilliant seen from above, r in radii. x kind (0 table, 1 star, 2 kite, 3 upper girdle), y the way its face points, z id, w how near an edge */
vec4 cut(vec2 r, float spin){ float rr=length(r), a=atan(r.y,r.x)+spin, k=floor(a/.7854), f=a-k*.7854-.3927, sg=f<0.?-1.:1., m=abs(f); vec2 P=rr*vec2(cos(m),sin(m));
  vec2 T=vec2(.5081,.2105), A=vec2(.80,0.), G=vec2(.9239,.3827); float e1=P.x-.5081, e2=tri(T,A,P), e3=tri(A,G,P), c0=k*.7854+.3927-spin;
  if(e1<0.) return vec4(0.,0.,0.,-e1); if(e2<0.) return vec4(1.,c0,k+1.,min(e1,-e2));
  if(e3>0.) return vec4(2.,c0+sg*.3927,mod(k+step(0.,sg),8.)+20.,min(e2,e3)); return vec4(3.,c0+sg*.2,k*2.+step(0.,sg)+40.,min(-e3,P.y)); }
/* the pavilion below, seen through the top, turned the other way: 16 long mains and the short pieces round the rim */
vec3 pav(vec2 r, float spin){ float rr=length(r), a=atan(r.y,r.x)+spin, k=floor(a/.3927), f=a-k*.3927-.19635, m=abs(f)/.19635; float ring=step(.42+.38*m,rr); return vec3(k*.3927+.19635-spin+ring*sign(f)*.1, k+ring*31.+step(0.,f)*ring*7., abs(rr-.42-.38*m)); }
vec3 spec(float h){ return clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.); }
vec4 being(vec2 p){ vec4 c=vec4(0.); p.y-=sq.w; vec2 o=vec2(0.,-.14); vec2 q=p-o; q.y=(q.y+.61)/(1.+(sq.y-1.)*.22)-.61; q.x/=1.+(sq.x-1.)*.22; q*=rot(lean.x*.45); float R=.62;
  vec2 r=q/R; float rr=length(r), d=length(q)-R; float z=sqrt(max(0.,1.-rr*rr)); float T=t*(1.+act*.8);
  /* it turns a little when it moves and rocks back after; the light runs round it, the stone below turns the other way */
  float spin=T*.10+lean.x*1.7+wind.x*.22, L1=2.3+T*.62+lean.x*4.5+sin(T*.41)*.7, L2=-.6-T*.47-lean.x*3.2+wind.x*.6;
  vec2 kd=normalize(vec2(-.55,.8)); float key=dot(r,kd)*.5+.5; vec3 n=vec3(r,z); float Lt=dot(n,normalize(vec3(-.45,.65,.6)));
  vec3 k, deep, line, glow; vec2 sat=vec2(0.); /* sat: where the sparkle may pop */
  if(skin<.5){ deep=vec3(.04,.06,.30); line=vec3(.05,.05,.22); glow=vec3(.3,.5,1.);
  vec4 C=cut(r,spin); float tl=C.x<.5?0.:C.x<1.5?.32:C.x<2.5?.58:.74;
  vec2 pr=-r*1.12+vec2(lean.x*.5+wind.x*.08,lean.y*.4); vec3 Pv=pav(pr,-spin*1.6); /* the inside shifts against the top: depth */
  float hc=h1(C.z*3.7+1.), hp=h1(Pv.y*1.3+7.);
  float vc=.5+.5*cos(C.y*3.+tl*6.-L1)*(.75+.25*cos(C.y-L1*.5)), vp=.5+.5*cos(Pv.x*4.-L2);
  float top=step(.5,C.x); float v=mix(.45+vp*.12+hp*.07, vc*.62+hc*.26+(vp-.5)*.24, top);
  v+=top*S(.88,.99,vc)*.35; /* a facet that faces the light flashes white */
  v=v*(.8+.3*key);
  float tone=mix(pow(v,1.5),S(.38,.62,v),.75);
  k=mix(deep,vec3(.16,.27,.78),S(.0,.35,tone)); k=mix(k,vec3(.58,.76,1.),S(.35,.62,tone)); k=mix(k,vec3(1.),S(.70,.88,tone));
  /* fire: small spectral flashes where a top facet and a piece below meet the light, they travel as it turns */
  float fr=S(.90,.985,cos(C.y*3.+Pv.x*5.+hp*6.-T*1.3-lean.x*7.))*top*S(.0,.05,C.w)*(.55+.45*S(.16,.0,Pv.z))*S(.15,.45,tone)*(.8+act*.5); k=mix(k,mix(spec(fract(hp+C.y*.16+T*.05+r.x*1.3+r.y*.7)),vec3(1.),.3)*(.75+.35*tone),fr); /* thin slivers along the edges inside */
  /* facet edges catch a hair of light; the rim goes deep */
  float ed=min(C.w,Pv.z*.6); k+=vec3(.55,.7,1.)*S(.018,.0,C.w)*(.3+.3*step(C.x,.5)*0.)*(.4+key); k+=vec3(.7,.85,1.)*S(.014,.0,abs(C.w))*(1.-top)*.55; k=mix(k,deep*.7,S(.035,0.,Pv.z)*.25*(1.-tone));
  k=mix(k,deep*.8,S(.80,1.,rr)*.45); k+=vec3(.75,.45,1.)*S(-.2,-1.,r.y)*pow(1.-z,1.5)*.35; /* light from below, violet */
  float hl=S(.02,-.005,ell(rot(.62)*(r-vec2(-.40,.47)),vec2(.21,.075))); k=mix(k,vec3(1.),hl*.92); k+=vec3(.6,.75,1.)*pow(z,3.)*.10*key; /* the window, and a soft dome of light so it reads round */
  } else if(skin<1.5){ /* RUBY: a smooth star ruby: deep red dome, a six-rayed star of light glides over it as it moves */
    deep=vec3(.26,.0,.06); line=vec3(.20,.0,.06); glow=vec3(1.,.2,.3);
    k=mix(vec3(.30,.0,.07),vec3(.72,.02,.13),S(-.5,.85,Lt)); k=mix(k,vec3(.98,.30,.36),S(-.05,-.95,r.y)*pow(1.-z*.55,2.)*.85); k=mix(k,deep,pow(1.-z,3.)*S(-.3,.9,r.y)*.7);
    vec2 sc=vec2(-.06,.30)+vec2(-lean.x*.85-wind.x*.10,-lean.y*.5)+.07*vec2(sin(T*.53),cos(T*.37)); vec2 e=r-sc; float st=0.;
    for(int i=0;i<3;i++){ float an=float(i)*1.0472+.35+spin*.3; vec2 dd=vec2(cos(an),sin(an)); float al=dot(e,dd), pe=dot(e,vec2(-dd.y,dd.x)); st+=exp(-abs(pe)*(34.+abs(al)*22.))*exp(-abs(al)*1.5); }
    float silk=ns(vec2(dot(r,vec2(.87,.5))*38.,dot(r,vec2(-.5,.87))*3.)+T*.2)+ns(vec2(dot(r,vec2(-.87,.5))*38.,dot(r,vec2(.5,.87))*3.)-T*.15);
    k+=vec3(1.,.40,.45)*S(1.05,1.7,silk)*.10*z*(.4+st); st*=(.4+.6*z)*(.85+.15*sin(T*1.3))*(1.+act*.5); float core=exp(-length(e)*6.);
    k+=vec3(1.,.25,.35)*core*.30; k+=vec3(1.,.30,.25)*exp(-length((r-vec2(.18,-.48))*vec2(1.,1.8))*3.2)*.35; /* light gathered inside, low */ k=mix(k,vec3(1.,.86,.90),clamp(st*1.25+core*.25,0.,1.)); k+=vec3(.6,.75,1.)*pow(z,3.)*.0;
    float hl=S(.02,-.005,ell(rot(.62)*(r-vec2(-.42,.45)),vec2(.20,.075))); k=mix(k,vec3(1.),hl*.9); k+=vec3(1.,.55,.8)*S(-.2,-1.,r.y)*pow(1.-z,1.5)*.25;
    sat=R*sc;
  } else { /* EMERALD: a round step cut: rings of long steps that echo inward like a hall of mirrors, a green garden inside */
    deep=vec3(.0,.14,.10); line=vec3(.0,.13,.10); glow=vec3(.2,1.,.6);
    float a=atan(r.y,r.x)+spin, kk=floor(a/.7854), f=a-kk*.7854-.3927, ox=length(r)*cos(f); float rg=step(.46,ox)+step(.62,ox)+step(.76,ox)+step(.88,ox); float c0=kk*.7854+.3927-spin;
    vec2 pr2=r*1.25+vec2(lean.x*.6+wind.x*.1,lean.y*.4); float a2=atan(pr2.y,pr2.x)-spin*.7, k2=floor(a2/.7854), o2=length(pr2)*cos(a2-k2*.7854-.3927); float rin=max(1.,floor(o2*4.));
    float sw=fract(-T*.22+lean.x*.3); float tv=.32+.22*cos(rin*2.4+.8-L2*.7)+.25*exp(-pow((o2*.25-sw)*7.,2.)); /* the table: steps below seen through, a light runs inward */
    float sv=.5+.5*cos(c0+rg*1.4-L1*.8); sv=sv*.72+.18*h1(rg*8.+kk); sv+=.35*exp(-pow((ox-1.+sw)*9.,2.))*step(.5,rg);
    float v=mix(tv,sv*(.75+.25*z),step(.5,rg))*(.82+.28*key); float tone=mix(pow(v,1.4),S(.35,.65,v),.7);
    float gd=fb(r*2.6+vec2(3.1,1.7)+vec2(lean.x,lean.y)*.25); /* the garden: soft mossy veils deep inside */
    k=mix(deep,vec3(.0,.42,.26),S(.0,.36,tone)); k=mix(k,vec3(.12,.78,.46),S(.38,.64,tone)); k=mix(k,vec3(.85,1.,.90),S(.76,.92,tone)); k=mix(k,vec3(.05,.28,.16),S(.55,.75,gd)*.45*(1.-S(.7,.9,tone)));
    float ed=min(abs(ox-.46),min(abs(ox-.62),min(abs(ox-.76),abs(ox-.88)))); ed=min(ed,abs(length(r)*sin(f))*step(.46,ox)*1.+step(ox,.46)); k+=vec3(.6,1.,.8)*S(.014,0.,ed)*.28*(.4+key);
    k=mix(k,deep*.8,S(.82,1.,length(r))*.45); k+=vec3(.3,.9,.9)*S(-.2,-1.,r.y)*pow(1.-z,1.5)*.18;
    float hl=S(.02,-.005,ell(rot(.62)*(r-vec2(-.40,.47)),vec2(.21,.075))); k=mix(k,vec3(1.),hl*.9); k+=vec3(.6,1.,.8)*pow(z,3.)*.08*key;
    float ca=floor(h1(floor(T*.6))*8.)*.7854-spin; sat=R*.88/cos(.3927)*vec2(cos(ca),sin(ca))*.96;
  }
  c=over(c,ink(line,cov(d-.024))); c=over(c,ink(k,cov(d)));
  c=face(c,q,vec2(0.,-.05),.76,0.,deep*.8,vec3(1.),glow);
  /* a sparkle pops on a corner now and then */
  for(int i=0;i<2;i++){ float g=float(i), sp=.55+.35*g+act*.9, u=fract(T*sp+g*.43), id=floor(T*sp+g*.43)+g*17.; float ang=floor(h1(id)*8.)*.7854+.3927-spin, rad=h1(id+3.)>.5?.80:.55; vec2 at=R*rad*vec2(cos(ang),sin(ang)); if(skin>.5&&i==0) at=sat; vec2 e=(q-at)*rot(.3); float en=S(0.,.06,u)*S(.38,.08,u)*(g<.5?1.:act*.9+.25);
    float s=exp(-abs(e.x)*70.)*exp(-abs(e.y)*11.)+exp(-abs(e.y)*70.)*exp(-abs(e.x)*11.); e*=rot(.785); s+=(exp(-abs(e.x)*90.)*exp(-abs(e.y)*26.)+exp(-abs(e.y)*90.)*exp(-abs(e.x)*26.))*.5; s+=exp(-length(q-at)*30.)*.6; c=lit(c,vec3(.85,.92,1.)*s*en*1.1); }
  return c; }` };
