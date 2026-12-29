LIVE.wood = { bg: '#f2ae30', name: 'Wood', soft: .12, hop: .2, tilt: .36, glsl: `
/* a leaf from b, pointing ang (0 up, + to the right): gives distance, how far along, how far across */
vec3 leaf(vec2 p, vec2 b, float ang, float Lh, float W){ vec2 dr=vec2(sin(ang),cos(ang)); vec2 l=vec2(dot(p-b,dr),dot(p-b,vec2(dr.y,-dr.x))); float x=clamp(l.x/Lh,0.,1.), s=sin(3.1416*pow(x,.8)); l.y+=W*.35*s*sign(ang); float w=W*pow(s,.9)*(1.-.2*x); return vec3(max(abs(l.y)-w,max(-l.x,l.x-Lh)),x,l.y/max(w,1e-3)); }
vec4 being(vec2 p){ vec4 c=vec4(0.); p.y-=sq.w; float R=.62; vec2 o=vec2(0.,-.14), pv=vec2(0.,o.y-R*.85);
  float sk=skin; float k1=step(.5,sk)*step(sk,1.5), k2=step(1.5,sk), k0=1.-k1-k2; float T=t*(1.+act*.8);
  /* wood does not squash: it rocks on its round bottom, like a toy that always stands up again */
  float A=lean.x*.85+sq.z*.13+(sq.y-1.)*-.4*sign(lean.x+1e-4)+.035*sin(t*1.25)+.018*sin(t*2.3+1.);
  vec2 q=rot(-A)*(p-pv)+pv; q.y=(q.y-pv.y)/(1.+(sq.y-1.)*.22)+pv.y;
  vec2 r=q-o; vec2 n2=r/R; float z=sqrt(max(0.,1.-dot(n2,n2))); vec3 n=vec3(n2,z); float L=dot(n,normalize(vec3(-.45,.7,.55)));
  /* the grain: rings of the tree it was turned from. the pith runs through it on a slant, so the end grain shows as a target on one side */
  vec3 ax=normalize(mix(mix(vec3(.62,.34,.70),vec3(-.62,-.40,.68),k1),vec3(.92,-.20,.34),k2)); vec3 P=n-vec3(0.,.05,-.35)*(1.-k2*.5); float al=dot(P,ax); float rad=length(P-al*ax);
  float wn=fb(vec2(al*2.4+3.,rad*3.2)); float fr=mix(mix(8.,6.,k1),10.,k2); float rg=rad*fr+(wn-.5)*mix(1.7,2.6,k1); float f=fract(rg);
  float fib=ns(vec2(al*4.,rad*70.+wn*3.));
  vec3 lw=mix(mix(vec3(.93,.62,.32),vec3(.66,.58,.46),k1),vec3(.72,.33,.20),k2), mw=mix(mix(vec3(.74,.40,.17),vec3(.47,.38,.29),k1),vec3(.48,.17,.11),k2), dw=mix(mix(vec3(.45,.20,.08),vec3(.28,.20,.15),k1),vec3(.30,.05,.06),k2), deep=mix(mix(vec3(.24,.08,.03),vec3(.14,.10,.06),k1),vec3(.20,.03,.05),k2);
  vec3 k=mix(lw,mw,S(.1,.85,f)); float late=S(.62,.97,f)*S(1.,.97,f); late*=S(.0,.45,z); k=mix(k,dw,late*mix(.85,.6,k2)); k*=.86+.26*mix(.5,fib,S(.0,.4,z));
  /* old wood: deep cracks run out from the heart */ float crack=S(.028,.0,abs(wn-.5))*S(.15,.5,rad)*k1; k=mix(k,deep*.7,crack*.9);
  /* light: key from above left, the shade goes warm and deep, the orange ground glows back from below */
  k*=mix(.42,1.12,S(-.55,.95,L)); k=mix(k,deep,pow(1.-z,3.)*.55); k+=vec3(1.,.62,.18)*S(-.2,-1.,n.y)*pow(1.-z*.5,2.)*mix(.30,.18,k1);
  /* sap: the power lights up the rings */ k+=vec3(1.,.75,.3)*late*act*(.55+.45*sin(rg*1.3-T*3.));
  /* moss sits on top of the old one and creeps down */ float mo=0.;
  /* moss: soft round cushions sit on top of the old one, drawn after the wood */
  /* polish: a soft sheen, one bright window, and now and then a gleam runs across */
  float pol=1.-k1*.85; k+=vec3(1.,.88,.7)*pow(max(L,0.),6.)*.22*pol;
  vec2 hq=rot(.62)*(r-vec2(-.25,.29)); float hl=S(.012,-.004,ell(hq,vec2(.135,.05))); float hs=S(.06,-.03,ell(hq,vec2(.2,.10))); k+=vec3(1.,.85,.6)*hs*.15*pol; k=mix(k,vec3(1.,.97,.9),hl*.95*pol*(1.-mo)); k=mix(k,vec3(1.,.97,.9),S(.012,-.004,length(r-vec2(-.42,.06))-.026)*.8*pol*(1.-mo));
  float g=fract(t*.16+.3); k+=vec3(1.,.9,.7)*S(.10,.0,abs(dot(n2,vec2(.75,.66))-mix(-1.5,1.5,g)))*z*.20*pol;
  float bd=length(q-o)-R; float md=1.; vec3 mc=vec3(0.);
  if(k1>.5){ float mw=fb(q*4.2+1.7); float m=n.y*1.1+.85*(mw-.5)-.16; mo=S(.30,.34,m);
    vec2 mq=rot(.5)*q*30.+vec2(mw*7.,-mw*6.); vec2 m2=rot(-.9)*q*47.+vec2(-mw*5.,mw*8.); float b1=sin(mq.x)*sin(mq.y), b2=sin(m2.x)*sin(m2.y);
    vec2 ld=rot(.5)*vec2(-.6,.8), l2=rot(-.9)*vec2(-.6,.8); float sh=dot(vec2(cos(mq.x)*sin(mq.y),sin(mq.x)*cos(mq.y)),ld)*.6+dot(vec2(cos(m2.x)*sin(m2.y),sin(m2.x)*cos(m2.y)),l2)*.4;
    float tuft=max(b1,b2*.9); mc=mix(vec3(.12,.24,.06),vec3(.42,.62,.17),S(-.3,.9,tuft)); mc+=vec3(.30,.32,.10)*S(.1,.9,sh)*S(0.,.6,tuft); mc*=mix(.55,1.12,S(-.5,.9,L)); mc=mix(mc,mc*.6,S(.34,.30,m)*0.);
    /* dew in the moss blinks on and off */ vec2 cl=floor(q*20.); float hh=h2(cl), tw=S(.8,1.,sin(t*(1.+hh*2.)+hh*40.)); mc+=vec3(1.,1.,.85)*step(.8,hh)*tw*S(.12,.0,length(fract(q*20.)-.5))*.9;
    k=mix(k,deep*.75,S(.34,.30,m)*S(.24,.30,m)*.6); md=bd-mo*.022*S(-.2,.8,tuft)*S(.0,.3,n.y); }
  c=over(c,ink(deep,cov(min(bd,md)-.026))); c=over(c,ink(k,cov(bd))); c=over(c,ink(mc,mo*cov(md)));
  c=face(c,q,o+vec2(0.,-.05),.76,0.,deep*.9,vec3(1.),mix(vec3(.9,.5,.15),vec3(.5,.7,.2),k1));
  /* ---- the sprout: two leaves on a thin stem, it lags behind the body and trails */
  float fl=1.+act*1.5;
  if(k1<.5){ vec2 b=o+vec2(.02,R-.03); float sw=.035*sin(t*1.7)+.02*sin(t*2.9+2.)+wind.x*.2; float h=.27;
    float u=clamp((q.y-b.y)/h,0.,1.); float cx=b.x+sw*u*u+.05*u*u; float sd=max(abs(q.x-cx)-mix(.03,.017,u),max(b.y-.05-q.y,q.y-b.y-h));
    vec2 tp=b+vec2(sw+.05,h); vec3 sc=mix(vec3(.30,.55,.15),vec3(.48,.72,.22),S(-.02,.02,q.x-cx));
    c=over(c,ink(deep,cov(sd-.02))); c=over(c,ink(sc,cov(sd)));
    float aL=-1.05+wind.x*.32+.13*sin(T*2.1*fl)+.06*sin(T*3.7), aR=.95+wind.x*.32+.11*sin(T*1.6*fl+1.3)+.06*sin(T*4.3+2.);
    for(int i=0;i<2;i++){ float side=i==0?-1.:1.; vec3 lf=leaf(q,tp,i==0?aL:aR,i==0?.30:.34,.105);
      vec3 lc=mix(vec3(.24,.52,.12),vec3(.55,.82,.28),S(-.9,.6,lf.z*side*-1.)); lc=mix(lc,vec3(.70,.90,.40),S(.05,0.,abs(lf.z))*S(.95,.6,lf.y)*.6); lc=mix(lc,lc*.75,S(.3,1.,lf.y)*.3);
      lc=mix(lc,vec3(.78,.40,.40)*1.1,k2*.0); c=over(c,ink(deep*.9+vec3(.0,.05,.0),cov(lf.x-.02))); c=over(c,ink(lc,cov(lf.x)));
      c=over(c,ink(vec3(1.,1.,.9),S(.02,0.,abs(lf.z+.45*side))*S(.25,.45,lf.y)*S(.7,.5,lf.y)*cov(lf.x)*.5)); }
    if(k0>.5){ /* a drop of dew gathers at the tip of the right leaf, swells, lets go */ vec2 dr=vec2(sin(aR),cos(aR)); vec2 e=tp+dr*.31; float u2=fract(t*.14); float gr=S(0.,.6,u2); float fu=max(0.,u2-.62)/.38; e.y-=fu*fu*2.6; e.x+=fu*.15; e.y-=.02*gr;
      float dd=length((q-e)*vec2(1.,mix(1.,.8,fu)))-.034*gr*(1.-fu*.3); float da=cov(dd)*S(1.,.85,u2); vec3 dc=mix(vec3(.55,.80,.85),vec3(1.),S(.02,-.02,length(q-e-vec2(-.012,.012))-.008));
      c=over(c,ink(vec3(.25,.35,.30),cov(dd-.012)*da*.6)); c=over(c,ink(dc,da*.9)); }
    if(k2>.5){ /* a cherry blossom sits between the leaves and sheds its petals */ vec2 fc=tp+vec2(.0,.04); vec2 fq=fc-q; float fa=atan(fq.y,fq.x)+T*.15; float fr_=length(fq); float pet=.115*(.58+.42*abs(cos(fa*2.5)))-.012*S(.92,1.,abs(cos(fa*2.5)));
      float fd=fr_-pet; vec3 pc=mix(vec3(1.,.66,.76),vec3(1.,.90,.93),S(.03,.11,fr_)); pc=mix(vec3(.90,.30,.48),pc,S(.015,.045,fr_)); c=over(c,ink(vec3(.55,.12,.25),cov(fd-.016))); c=over(c,ink(pc,cov(fd))); c=over(c,ink(vec3(1.,.85,.3),cov(fr_-.02)));
      for(int i=0;i<5;i++){ float gi=float(i), sp=.20+.07*h1(gi+1.), u3=fract(t*sp+h1(gi*3.)); float cyc=floor(t*sp+h1(gi*3.)); float sd2=h1(cyc*7.+gi)>.5?1.:-1.;
        vec2 e=fc+vec2(sd2*(.10+.75*S(0.,.5,u3))+.12*sin(u3*9.+gi*2.)+wind.x*.8*u3,.02-u3*1.95); vec2 pq=rot(u3*7.*sd2+gi)*(q-e); pq.y*=1.+.6*sin(u3*14.+gi); float ps=.055*S(0.,.08,u3)*S(1.,.8,u3);
        float pd=ell(pq,vec2(ps,ps*.62)); c=over(c,ink(mix(vec3(1.,.62,.74),vec3(1.,.88,.92),S(0.,ps,pq.x)),cov(pd))); } } }
  else { /* the old one grew a tiny mushroom: it nods slowly and breathes out spores */ float ma=.62; vec2 b=o+R*vec2(sin(ma),cos(ma))*.90; float sw=.03*sin(t*1.3)+wind.x*.12; vec2 up=normalize(vec2(sin(ma*.55)+sw,1.)); float h=.21;
    vec2 m=q-b; float sa=dot(m,up), sx=dot(m,vec2(up.y,-up.x)); float bend=.025*sa/h*sa/h; float sd=max(abs(sx-bend)-mix(.034,.024,sa/h),max(-sa-.04,sa-h));
    c=over(c,ink(deep,cov(sd-.02))); c=over(c,ink(mix(vec3(.80,.74,.60),vec3(1.,.96,.85),S(-.02,.02,sx-bend)),cov(sd)));
    vec2 cm=vec2(sx-bend-.0,sa-h); float cd=max(ell(cm,vec2(.16,.115)),-cm.y-.005); vec2 cn=cm/vec2(.16,.115); float cl=dot(vec2(cn.x,cn.y),vec2(-.5,.8));
    vec3 cc=mix(vec3(.62,.10,.08),vec3(.95,.28,.18),S(-.3,.8,cl)); float spot=S(.20,.14,length(fract(cm*vec2(14.,16.)+vec2(.3,.1))-.5)); cc=mix(cc,vec3(1.,.93,.80),spot*S(.0,.02,cm.y)*.9); cc=mix(cc,vec3(1.,.9,.85),S(.03,-.01,ell(cm-vec2(-.05,.07),vec2(.045,.02)))*.8);
    float gl=max(ell(cm,vec2(.15,.035)),cm.y); c=over(c,ink(deep,cov(cd-.02))); c=over(c,ink(cc,cov(cd))); c=over(c,ink(vec3(.85,.72,.58),cov(gl)*.9));
    for(int i=0;i<4;i++){ float gi=float(i), u3=fract(t*(.22+.06*gi)+gi*.27); vec2 e=b+up*(h-.01)+vec2(sx*0.+(.20*h1(gi+floor(t*(.22+.06*gi)+gi*.27))-.1)+.10*sin(u3*6.+gi)+wind.x*.5*u3,u3*.8); float ss=.016*S(0.,.15,u3)*(1.-u3);
      float dd=length(q-e)-ss; c=lit(c,vec3(1.,.95,.75)*(cov(dd)*.9+exp(-max(dd,0.)*40.)*.25)*S(1.,.7,u3)); } }
  return c; }` };
