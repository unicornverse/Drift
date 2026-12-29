LIVE.sad = { glow: [0, 1, 0], bg: '#ff9468', name: 'Sad', soft: .85, hop: .16, tilt: .1, glsl: `
/* one drip: born on the side, runs down the skin, hangs, lets go and falls. gives distance, the bead in b */
float drip(vec2 q, vec2 o, float R, float g, float spd, out vec3 b){ float u=fract(t*spd*(1.+act*.7)+g*.35+.06*h1(g*7.3)); float s=mod(g,2.)<.5?-1.:1.;
  float a0=-.02-.3*h1(g+1.), a1=-.78-.4*h1(g+2.); float e=S(0.,.64,u); float an=mix(a0,a1,e*e*(3.-2.*e));
  vec2 base=o+R*.96*vec2(s*cos(a1),sin(a1)); vec2 c=o+R*1.025*vec2(s*cos(an),sin(an)); float br=mix(.026,.062,e)*S(0.,.08,u);
  float hang=S(.64,.86,u), fall=S(.86,1.,u); float on=step(.64,u); c=mix(c,base+vec2(s*.01,-.05-.20*hang*hang),on); br+=.014*hang;
  c.y-=1.3*fall*fall; c.x+=wind.x*.25*(hang*.4+fall); br*=1.-.5*fall; br*=S(1.,.92,u);
  float nk=.030*(1.-fall)*(1.-fall)*(1.-.35*hang); vec2 ne=base+vec2(s*.01,-(.05+.20*hang*hang)*(1.-fall*1.2));
  float tr=on>.5?seg(q,base,ne)-nk:1e3; vec2 ce=(q-c)*vec2(1.,.85); float bd=length(ce)-br; if(on<.5) bd=smin(bd,length(q-o-R*1.0*vec2(s*cos(an+.12),sin(an+.12)))-br*.55,.05);
  b=vec3(c,br*on); return smin(bd,tr,.03); }
vec4 being(vec2 p){ vec4 c=vec4(0.); p.y-=sq.w; vec2 q=p; q.y=(q.y+.75)/sq.y-.75; q.x/=sq.x; q.x-=lean.x*(q.y+.75)*.6; float R=.60; vec2 o=vec2(0.,-.14);
  float sk1=step(.5,skin)*step(skin,1.5), sk2=step(1.5,skin), sk0=1.-sk1-sk2;
  /* it sags: heavy at the bottom, a little wider there, the top drawn down */
  vec2 r=q-o; float lo=S(.25,-.65,r.y); r.x/=1.+.075*lo+.02*sq.z*sin(t*3.); r.y+=.035*lo; float a=atan(r.y,r.x);
  float wob=.010*sin(a*3.-t*1.3)+.008*sin(a*5.+t*.9)+.03*sq.z*sin(a*2.+t*5.); r.x+=wind.x*.08*S(-.6,.6,r.y);
  float d=length(r)-R-wob*R;
  /* the drips: four of them, each on its own slow time (rain runs faster) */
  float dd=1e3; vec3 B[3]; float sp=mix(.085,.16,sk2);
  for(int i=0;i<3;i++){ float g=float(i); vec3 bb; float k=drip(q,o,R,g,sp*(1.+.12*h1(g+5.)),bb); B[i]=bb; dd=min(dd,k); }
  float body=smin(d,dd,.09);
  vec2 n2=r/R; float z=sqrt(max(0.,1.-dot(n2,n2))); vec3 n=vec3(n2,z);
  /* colours of the three inks */
  vec3 deep=mix(mix(vec3(.13,.05,.36),vec3(.04,.05,.20),sk1),vec3(.20,.27,.40),sk2);
  vec3 mid=mix(mix(vec3(.30,.16,.66),vec3(.10,.13,.42),sk1),vec3(.44,.50,.70),sk2);
  vec3 hi=mix(mix(vec3(.62,.44,.98),vec3(.30,.36,.80),sk1),vec3(.70,.80,.92),sk2);
  vec3 rim=mix(mix(vec3(.17,.05,.36),vec3(.06,.07,.27),sk1),vec3(.17,.23,.37),sk2);
  vec3 bounce=mix(mix(vec3(1.,.50,.78),vec3(.55,.45,1.),sk1),vec3(.85,.80,.95),sk2);
  /* key light from above left */ float L=clamp(dot(n,normalize(vec3(-.5,.65,.6))),0.,1.);
  vec3 k=mix(deep,mid,S(.05,.85,L)); k=mix(k,hi,S(.75,1.,L)*.6);
  /* thick ink that turns slowly and sinks */ vec2 w=q*2.3+n2*.6*z; w+=vec2(fb(w*.8+vec2(0.,t*.12)),fb(w*.8+vec2(4.,t*.10)))*1.6; float ink_=fb(w+vec2(0.,t*.28));
  float vein=S(.10,0.,abs(ink_-.56))*S(.2,.75,length(r-vec2(0.,-.06))); k=mix(k,hi,(S(.58,.85,ink_)*.35+vein*.16)*z*sk0); k=mix(k,deep,S(.45,.15,ink_)*.5*z*(1.-sk2*.5));
  /* midnight: stars drift slowly round inside */
  float mw=S(.5,0.,abs(dot(r,normalize(vec2(.8,.55)))+.06*sin(r.x*5.+t*.2)))*fb(r*4.+vec2(t*.05,0.)); k=mix(k,vec3(.30,.32,.75),mw*.45*sk1*z);
  for(int i=0;i<7;i++){ float g=float(i); float an2=g*.898+t*(.05+.03*h1(g))*(mod(g,2.)<.5?1.:-1.); float rr=.12+.40*h1(g+3.); vec2 sp2=vec2(cos(an2),sin(an2)*.85)*rr; vec2 e=r-sp2; float tw2=.55+.45*sin(t*(1.3+h1(g)*1.7)+g*3.); float big=step(.62,h1(g+11.)); float sz=(.008+.008*h1(g+8.)+.008*big)*tw2;
    float st=sz/(length(e)+.002); float cr=max(0.,1.-abs(e.x)*abs(e.y)*(3000.-1800.*big))*S(.05+.06*big,0.,length(e)); k+=vec3(.88,.90,1.)*(S(.6,1.6,st)+cr*.6*tw2)*sk1*S(.1,.4,z); }
  /* rain: rings spread on the skin where drops hit, and streaks run down */
  for(int i=0;i<3;i++){ float g=float(i); float u=fract(t*.55+g*.37); float id=floor(t*.55+g*.37)*3.+g; vec2 hp=vec2(h1(id)*.8-.4,h1(id+.5)*.55-.05); vec2 e=(r-hp)*vec2(1.,1.25); float rg=abs(length(e)-.03-.20*u); k+=vec3(.85,.92,1.)*S(.016,0.,rg)*(1.-u)*.55*sk2*z; }
  for(int i=0;i<4;i++){ float g=float(i); float u=fract(t*(.35+.12*h1(g))+g*.29); float id=floor(t*(.35+.12*h1(g))+g*.29)*5.+g; float x0=h1(id+2.)*.9-.45; vec2 dp=vec2(x0+.03*sin(u*9.+g),.40-.75*u); vec2 e=r-dp; float tr=S(.018,0.,abs(e.x))*S(-.0,.04,e.y)*S(.30,.0,e.y)*.35; float dr=S(.0,-.012,ell(e,vec2(.026,.036))); float on2=S(0.,.1,u)*S(1.,.8,u)*S(R*.95,R*.7,length(dp)); k=mix(k,vec3(.88,.94,1.),(tr+dr*.7)*on2*sk2*z); k=mix(k,deep,S(.0,-.012,ell(e-vec2(.004,-.012),vec2(.024,.022)))*on2*sk2*.25); k+=vec3(1.)*S(.010,0.,length(e-vec2(-.008,.012)))*on2*sk2*.8; }
  /* light thrown back from below, and a dark edge on top */
  k=mix(k,bounce,S(-.15,-.95,n.y)*pow(1.-z,1.4)*.85); k+=bounce*S(.10,0.,abs(length(r-vec2(.03,.05))-R*.84))*S(-.2,-.7,n.y)*S(.5,-.3,n.x)*.22; k=mix(k,rim,pow(1.-z,3.)*S(-.4,.9,n.y)*.7);
  /* the drips are the same ink, glossy */
  float inD=step(0.,d)*S(.0,-.02,dd); vec3 dk=mix(mid,deep,.35); k=mix(k,dk,inD*.9);
  c=over(c,ink(rim,cov(body-.024))); c=over(c,ink(k,cov(body)));
  for(int i=0;i<3;i++){ vec3 bb=B[i]; vec2 e=q-bb.xy; float bt=cov(length(e)-bb.z); c.rgb+=bounce*S(.0,-.9,e.y/bb.z)*.35*bt*c.a; c=lit(c,vec3(.75,.8,1.)*exp(-length(e)*28.)*.35*sk1*step(.001,bb.z)); c=over(c,ink(vec3(1.),cov(length(e-bb.z*vec2(-.38,.35))-bb.z*.22)*.75*S(.02,.035,bb.z))); }
  /* the window of light */ float hl=S(.03,-.01,ell(rot(.55)*(r-vec2(-.24,.30)),vec2(.15,.065))); float hb=S(.02,-.01,ell(rot(.55)*(r-vec2(-.33,.17)),vec2(.035,.025)));
  c=over(c,ink(vec3(1.),(hl*.92+hb*.7)*cov(d))); float edge=S(.035,.0,abs(length(r)-R*.93))*S(.0,.5,-n.x*.7+n.y*.7)*S(.95,.6,n.y); c=over(c,ink(mix(hi,vec3(1.),.5),edge*.45*cov(d)));
  c.rgb+=vec3(1.)*pow(max(0.,dot(n,normalize(vec3(.55,-.4,.7)))),40.)*.25*cov(d);
  vec2 fa=o+vec2(0.,-.05); c=face(c,q,fa,.75,0.,mix(rim,deep*.5,.4),vec3(1.),mix(hi,bounce,.4));
  /* now and then a tear of light runs down the cheek */
  float tu=fract(t/6.1+.2); float ts=mod(floor(t/6.1+.2),2.)<.5?1.:-1.; float tv=S(0.,.6,tu); vec2 tp=fa+vec2(ts*(.205+.03*tv),-.065-.33*tv*tv); float tz=(.030+.008*tv)*S(0.,.05,tu)*S(.62,.45,tu);
  vec2 te=(q-tp)*vec2(1.,.8); float tdd=length(te)-tz; float tail=seg(q,tp,tp+vec2(-ts*.01,.06*tv))-tz*.45*S(0.,.2,tu); float tdist=smin(tdd,tail,.02);
  float ton=S(.004,.014,tz); c=over(c,ink(mix(hi,vec3(1.),.65),cov(tdist)*.95*ton)); c=over(c,ink(vec3(1.),cov(length(q-tp-vec2(-.008,.008))-tz*.35)*ton));
  c=lit(c,mix(hi,vec3(1.),.3)*exp(-max(tdist,0.)*45.)*.18*step(.001,tz));
  /* power: the ink shines up from inside */ c.rgb+=hi*act*.25*z*cov(d);
  return c; }` };
