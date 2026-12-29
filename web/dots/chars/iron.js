LIVE.iron = { glow: [0, 1, 0], bg: '#d6344e', name: 'Iron', soft: 0, hop: .12, tilt: .40, glsl: `
/* hammer dents: nearest of a few jittered cells. m: from here to the dent's middle, returns the gap to the next dent (small on the ridges) */
float dents(vec2 u, float Pd, out vec2 m, out float id){ vec2 i=floor(u), f=fract(u); float d1=9., d2=9.; m=vec2(0.); id=0.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(float(x),float(y)); vec2 c_=vec2(i.x+g.x,mod(i.y+g.y,Pd)); vec2 o=g+.5+.70*(vec2(h2(c_),h2(c_+17.3))-.5); vec2 r=o-f; float d=dot(r,r); if(d<d1){ d2=d1; d1=d; m=r; id=h2(c_+5.1); } else if(d<d2) d2=d; }
  return sqrt(d2)-sqrt(d1); }
/* what the metal mirrors: pale sky above, a dark horizon, the warm ground below; the road's streaks slide past */
vec3 env(vec3 R, float ts, vec3 sky, vec3 hor, vec3 gnd){ float y=R.y; vec3 e=mix(hor,sky,S(-.02,.75,y)); e=mix(e,gnd,S(.02,-.30,y));
  float lane=S(.55,.95,ns(vec2(R.x*2.2,y*3.4+ts)))*S(.05,.4,y); return e+sky*lane*.22; }
vec4 being(vec2 p){ vec4 c=vec4(0.); p.y-=sq.w; vec2 o=vec2(0.,-.14); float R=.62;
  /* very heavy: it tips over its foot and rocks back, it hardly squashes */ vec2 foot=vec2(0.,o.y-R); float tip=lean.x*1.25+sq.z*.10; vec2 q=(p-foot)*rot(tip)+foot; q.y=(q.y-foot.y)/(1.+(sq.y-1.)*.25)+foot.y; q.x/=1.+(sq.x-1.)*.25;
  float sk0=step(skin,.5), sk1=step(.5,skin)*step(skin,1.5), sk2=step(1.5,skin); float T=t*(1.+act*.8);
  vec2 r=q-o; float d=length(r)-R; d+=.006*(ns(vec2(atan(r.y,r.x)*5.,1.))-.5); /* a forged dot is never quite true */
  vec2 n2=r/R; float z=sqrt(max(0.,1.-min(dot(n2,n2),1.))); vec3 n=vec3(n2,z);
  /* it rolls: the iron turns under its face, dents and seam pass down and come round again */ float ra=t*(.45+.5*act)+.6, ang=atan(n.y,n.z)+ra, rho=length(n.yz); vec3 P=vec3(n.x,rho*sin(ang),rho*cos(ang));
  float Pd=mix(mix(14.,17.,sk2),14.,sk1); vec2 uv=vec2(asin(clamp(n.x,-1.,1.))*Pd/6.283*1.15,fract(ang/6.283)*Pd); vec2 w3=vec2(P.x*2.2+P.z*.7,P.y*2.2-P.z*1.1); uv+=sk1*(vec2(ns(w3*1.6+9.),ns(w3*1.6+2.))-.5)*1.5; vec2 m; float did; float gap=dents(uv,Pd,m,did);
  float det=S(.035,.014,px); float deep=det*mix(.30*.8,mix(.42,.12,sk2),sk0+sk2)*(.6+.6*did)*S(.98,.72,abs(n.x)); float rr=.40+.14*did, lm=length(m); vec2 tw=mix(m/rr*S(rr,rr*.72,lm)*.9,m,sk1); vec3 N=normalize(n+vec3(tw*deep*(.4+.6*z),0.));
  /* the weld seam: a raised rippled bead round the upper right */ vec3 sn=normalize(vec3(.70,.55,.45)); float sd=abs(dot(P,sn))-.62, sw=.045; float fz=S(.26,.46,length((r-vec2(0.,-.06))*vec2(1.,1.25))); float bead=S(sw,0.,abs(sd))*step(.05,z)*fz; float along=dot(P,normalize(cross(sn,vec3(0.,0.,1.))))+dot(P,normalize(cross(sn,vec3(1.,0.,0.))))*.7;
  float rip=sin(along*95.)*.5+.5; vec3 sP=normalize(sn-P*dot(sn,P))*sign(dot(P,sn)); vec3 st=vec3(sP.x,sP.y*cos(ra)-sP.z*sin(ra),sP.z*cos(ra)+sP.y*sin(ra)); N=normalize(N*(1.-bead*.8)+n*bead*.8+st*(sd/sw)*1.1*bead); N=normalize(N+vec3(n2*.25*rip*bead,0.));
  vec3 L=normalize(vec3(-.55,.70,.55)); vec3 Rf=reflect(vec3(0.,0.,-1.),N); float df=max(dot(N,L),0.), sp=pow(max(dot(Rf,L),0.),mix(18.,60.,sk2));
  float brush=det*ns(vec2(P.x*90.+P.y*6.,P.y*1.5+P.z*1.5))-.5*det; float wear=fb(vec2(P.x*3.5,P.y*3.5+P.z*2.)+3.);
  float rim=pow(1.-z,2.2); float ridge=mix(S(rr*.7,rr,lm),S(.14,.0,gap),sk1); vec3 k;
  /* ---- look 0: forged iron, cold blue grey, bright where it is worn */
  vec3 k0; { vec3 e=env(Rf,T*.9,vec3(.78,.82,.92),vec3(.10,.10,.17),vec3(.70,.22,.30)); float lam=S(-.40,1.,dot(N,L)); vec3 base=mix(vec3(.05,.055,.10),vec3(.44,.46,.56),lam); base=mix(base,vec3(.58,.60,.70),S(.75,1.,lam)*.5);
    k0=base*(1.+brush*.22)+e*(.10+.25*rim); k0+=vec3(1.,.97,.92)*sp*.75*(.7+.3*did);
    k0+=vec3(.70,.74,.86)*rim*S(.45,.8,wear)*.55*S(-.5,.6,n.y); k0+=vec3(.95,.38,.42)*pow(1.-z,1.6)*S(-.1,-.9,n.y)*.55; k0=mix(k0,vec3(.55,.58,.68),ridge*S(.55,.8,wear)*.18);
    float groove=S(sw*1.9,sw*1.05,abs(sd))*(1.-bead)*fz; k0*=1.-groove*.45*step(.05,z); k0=mix(k0,vec3(.50,.53,.64)*(.45+.8*df)+sp*.8,bead*(.55+.45*rip)); }
  /* ---- look 1: hot iron, a black crust that splits; the light inside runs up through the cracks and breathes */
  vec3 k1; { float pulse=.75+.25*sin(T*2.3+did*6.)*sin(T*1.3); float flow=ns(w3*1.4-vec2(0.,T*.7)); float heat=S(.10,.0,gap)*S(.25,.6,flow)*1.3*pulse+S(-.4,-1.,n.y)*.25+act*.35;
    vec3 e=env(Rf,T*.9,vec3(.42,.30,.30),vec3(.05,.03,.05),vec3(.55,.16,.12)); k1=vec3(.15,.09,.10)*(.35+.65*df)+e*.35; k1*=1.+brush*.25; k1+=vec3(1.,.8,.6)*sp*.35*S(.08,.2,gap);
    vec3 glow=mix(vec3(.75,.12,.05),vec3(1.,.48,.10),S(.2,.6,heat)); glow=mix(glow,vec3(1.,.88,.50),S(.65,1.,heat)); k1=mix(k1,glow,S(.08,.5,heat)); k1+=vec3(1.,.30,.06)*S(.0,.4,heat)*.25*(1.-ridge);
    k1+=vec3(1.,.45,.15)*rim*S(-.1,-.9,n.y)*.8; k1=mix(k1,mix(vec3(.9,.30,.06),vec3(1.,.85,.45),rip*pulse),bead*.9); }
  /* ---- look 2: blue tempered steel, polished; the rainbow of heat runs round it in bands */
  vec3 k2; { float b=n.y*.9+n.x*.35+.25*ns(w3*.8+T*.15)-T*.06; float h=fract(b); vec3 tint=mix(vec3(.90,.78,.40),vec3(.75,.42,.22),S(.0,.25,h)); tint=mix(tint,vec3(.50,.22,.55),S(.22,.45,h)); tint=mix(tint,vec3(.15,.28,.80),S(.42,.65,h)); tint=mix(tint,vec3(.35,.70,.92),S(.65,.85,h)); tint=mix(tint,vec3(.90,.78,.40),S(.85,1.,h));
    tint=mix(tint,vec3(dot(tint,vec3(.33))),.22); tint=mix(vec3(.14,.24,.62),tint,S(-.2,.6,n.y+.15*n.x)*.85+.15);
    vec3 e=env(Rf,T*1.1,vec3(.95,.97,1.),vec3(.06,.08,.22),vec3(.80,.30,.38)); k2=tint*(.25+.45*df)+tint*e*.95; k2*=1.+brush*.18; k2+=vec3(1.)*sp*1.3; k2+=vec3(.85,.92,1.)*rim*.35*S(-.5,.6,n.y); k2+=vec3(1.,.45,.5)*rim*S(-.1,-.9,n.y)*.45;
    k2=mix(k2,vec3(.75,.80,.95)*(.4+.7*df)+sp,bead*(.5+.5*rip)); }
  k=k0*sk0+k1*sk1+k2*sk2;
  /* the window: one soft bright pane up left */ float win=S(.03,-.01,ell(rot(.6)*(r-vec2(-.25,.27)),vec2(.13,.065))); k=mix(k,vec3(1.,.98,.95),win*mix(.85,.45,sk1)); k=mix(k,vec3(1.),S(.012,0.,length(r-vec2(-.40,.07))-.022)*.8);
  vec3 line=vec3(.10,.11,.20)*sk0+vec3(.20,.05,.04)*sk1+vec3(.06,.09,.28)*sk2;
  if(sk1>.5) c=lit(c,vec3(1.,.30,.06)*exp(-max(d,0.)*7.)*(.22+.18*act)*(.85+.15*sin(T*2.3))*S(-.6,.2,-n.y*0.)); /* hot iron warms the air */
  c=over(c,ink(line,cov(d-.024))); c=over(c,ink(k,cov(d)));
  vec3 fd=vec3(.025,.03,.08)*sk0+vec3(.13,.03,.02)*sk1+vec3(.02,.035,.13)*sk2; c=face(c,q,o+vec2(0.,-.05),.75,0.,fd,vec3(1.),sk1>.5?vec3(1.,.45,.1):vec3(.35,.5,.95));
  /* grinding sparks: when it is dragged or its power runs, the foot throws them away behind it */
  float on=S(.12,.55,abs(wind.x))+act*.8+sk1*.35; float side=wind.x>.02?1.:wind.x<-.02?-1.:sign(sin(t*.7)+.001);
  for(int i=0;i<6;i++){ float g=float(i), sp_=1.4+.7*h1(g), u=fract(t*sp_+h1(g*3.)); float k_=floor(t*sp_+h1(g*3.)); float vx=(.5+1.1*h1(k_+g*7.))*side, vy=.6+1.2*h1(k_*1.3+g);
    vec2 b0=vec2(foot.x*0.,foot.y+.04)+vec2(side*(.05+.1*h1(g)),0.); if(sk1>.5 && i>2){ b0=o+vec2((h1(k_+g)-.5)*.9,.25); vx=(h1(k_*2.+g)-.5)*.5+wind.x*.6; vy=1.1; }
    vec2 e=b0+vec2(vx*u,vy*u-1.6*u*u); vec2 dv=vec2(vx,vy-3.2*u); float tl=.07+.05*length(dv); vec2 dir=normalize(dv+1e-4); float dd=seg(q*1.,e,e-dir*tl)-.013*(1.-u*.6);
    float a=on*S(.0,.05,u)*(1.-u)*step(h1(k_+g*11.),.55+.45*on); c=lit(c,(vec3(1.,.92,.65)*cov(dd)*1.2+vec3(1.,.45,.1)*exp(-max(dd,0.)*28.)*.5)*a); }
  return c; }` };
