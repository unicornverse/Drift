LIVE.ice = { glow: [0, 0, 1], bg: '#2456d8', name: 'Ice', soft: .08, hop: .2, tilt: .36, glsl: `
/* a four point glint */
float glint(vec2 p, float s){ p=abs(p); float a=S(s,0.,p.x)*S(s*.09,0.,p.y)+S(s,0.,p.y)*S(s*.09,0.,p.x); return a+S(s*.22,0.,length(p)); }
/* cold mist that sinks off the bottom and spreads; it trails behind the drag */
float mist(vec2 q, vec2 o, float T){ float m=0.; float n=fb(vec2(q.x*4.,q.y*3.5+T*.8)); for(int i=0;i<4;i++){ float g=float(i), u=fract(T*(.20+.04*g)+g*.25); vec2 e=o+vec2((h1(g+floor(T*(.20+.04*g)+g*.25)*2.)-.5)*.5+wind.x*(.1+.5*u*u),-.42-.66*u); float rr=.12+.24*u; float dd=length((q-e)*vec2(1.,1.25))/rr;
  m+=S(1.,.45,dd+(n-.5)*.8)*pow(1.-u,1.1)*S(0.,.12,u); } return min(m,1.); }
vec2 ck(int i){ if(i==0) return vec2(.10,.50); if(i==1) return vec2(.19,.40); if(i==2) return vec2(.26,.31); if(i==3) return vec2(.33,.27); if(i==4) return vec2(.40,.14); return vec2(.44,.05); }
vec4 being(vec2 p){ vec4 c=vec4(0.); p.y-=sq.w; vec2 o=vec2(0.,-.14); vec2 q=p-o; q*=rot(lean.x*.95); q.y=(q.y+.6)/(1.+(sq.y-1.)*.35)-.6; q.x/=1.+(sq.x-1.)*.35; q+=o; float R=.6;
  float T=t*(1.+act*.6); float sk1=step(.5,skin)*step(skin,1.5), sk2=step(1.5,skin);
  vec2 r=q-o; vec2 n2=r/R; float l2=dot(n2,n2); float z=sqrt(max(0.,1.-l2)); float a=atan(r.y,r.x);
  /* the snowball is lumpy, the ice is round */ float d=length(r)-R; d+=sk1*(.020*(ns(vec2(a*3.2,1.7))-.5)+.008*(h2(floor(vec2(a*40.,3.)))-.5));
  /* behind: the mist that falls off it */ float M=mist(q,o,T)*(1.-sk1*.5)*(.85+act*.4); vec3 mc=mix(vec3(.82,.94,1.),vec3(.62,1.,.86),sk2*.5); c=over(c,ink(mc,M*.68));
  /* coloured cold light round it */ c=lit(c,mix(vec3(.30,.70,1.),vec3(.25,.9,.6),sk2)*exp(-length(r)*2.6)*(.10+.12*act));
  vec3 k, deep;
  vec2 rf=r*(1.-.42*z); /* what you see through it: bent, upside down */
  if(skin<.5){
    /* clear ice: deep blue edge, bright cold heart, the bottom catches the light */
    k=mix(vec3(.04,.20,.64),vec3(.38,.68,.98),S(.0,.75,z)); k=mix(k,vec3(.80,.95,1.),S(.15,-.85,n2.y)*S(.15,.9,z)*.75); k=mix(k,vec3(.05,.20,.60),S(.0,.9,n2.y)*S(.2,.9,z)*.45);
    /* cut planes inside break the light into sharp pieces, like a real chunk of ice */ float fv=0.; for(int i=0;i<4;i++){ float g=float(i); float an=g*1.37+.6; fv+=step(0.,dot(rf,vec2(cos(an),sin(an)))-(h1(g+11.)-.5)*.5)*(.5+.5*h1(g+5.)); } float fs=fract(fv*.61);
    k*=.80+.34*fs*S(.1,.6,z); 
    /* light travels through it, bent by the round and broken by the planes */ float u=dot(rf,normalize(vec2(1.,.55)))/R+fs*.22; float P=-1.6+3.2*fract(T*.16); float band=exp(-pow((u-P)*5.,2.))+.6*exp(-pow((u-P+.34)*14.,2.)); k+=vec3(.75,.95,1.)*band*.50*S(0.,.6,z);
    float u2=dot(rf,normalize(vec2(-.4,1.)))/R; float P2=1.5-3.*fract(T*.11+.4); k+=vec3(.6,.9,1.)*exp(-pow((u2-P2)*7.,2.))*.22*z;
    /* a crack inside: a thin flaw with a glint running down it */ vec2 cq=r*(1.-.12*z); float cr=1e3, cu=0., acc=0.; for(int i=0;i<5;i++){ vec2 A=ck(i), B=ck(i+1); float sd=seg(cq,A,B); if(sd<cr){ cr=sd; vec2 dd=B-A; cu=acc+clamp(dot(cq-A,dd)/dot(dd,dd),0.,1.); } acc+=1.; }
    cr=min(cr,seg(cq,ck(2),ck(2)+vec2(.11,.07))*1.3); cr=min(cr,seg(cq,ck(4),ck(4)+vec2(-.09,-.04))*1.5); float cl=S(.016,.004,cr)*S(5.2,4.,cu); float cf=exp(-cr*20.)*.28*fb(cq*14.);
    k=mix(k,vec3(.03,.16,.52),S(.04,.008,cr)*.3); k=mix(k,vec3(.95,1.,1.),cl*.85+cf); k+=vec3(1.)*cl*exp(-pow((cu-fract(T*.22)*7.+1.)*1.6,2.))*.9;
    /* trapped bubbles drift up slowly, are born at the bottom and fade at the top */ for(int i=0;i<5;i++){ float g=float(i), u=fract(T*(.035+.02*h1(g+2.))+h1(g)); vec2 e=vec2((h1(g+7.)-.5)*.55-.10+.05*sin(u*6.+g),-.40+.72*u); float s=.012+.022*h1(g+4.); float on=S(0.,.15,u)*S(1.,.8,u); float bl=length(rf-e); k=mix(k,vec3(.35,.62,.95),S(s,s*.5,bl)*on*.35); k+=vec3(1.)*S(.008,0.,abs(bl-s))*on*.55; k+=vec3(1.)*S(s*.45,0.,length(rf-e+vec2(s*.35,-s*.35)))*on*.8; }
    k+=vec3(.75,.95,1.)*S(.20,.06,1.-length(n2))*S(.0,.08,1.-length(n2))*S(.0,-.6,n2.y-n2.x*.6)*.7; deep=vec3(.04,.14,.42);
  } else if(skin<1.5){
    /* packed snow: round lumps pressed together, a deep blue shadow, crumbs of light */ float b1=ns(r*6.+3.), b2=ns((r+vec2(.035,-.04))*6.+3.); float lump=(b1-b2)*3.2; float crease=S(.30,.12,b1);
    vec3 nn=normalize(vec3(n2,z*1.05)); float L=dot(nn,normalize(vec3(-.55,.72,.45))); float sh=L+lump*.45-crease*.25+(h2(floor(r*90.))-.5)*.10;
    k=mix(vec3(.32,.42,.84),vec3(.76,.85,1.),S(-.30,.35,sh)); k=mix(k,vec3(1.,1.,1.),S(.45,.90,sh)); k=mix(k,vec3(.62,.84,1.),S(.0,-.9,n2.y)*pow(1.-z,1.1)*.65);
    float gl=step(.982,h2(floor(r*75.)))*S(.2,.8,sh); float tw=.5+.5*sin(T*4.+h2(floor(r*75.)+3.)*40.); k+=vec3(.9,.97,1.)*gl*tw*.7; k=mix(k,vec3(.75,.82,1.),crease*S(.3,-.3,sh)*.0);
    deep=vec3(.12,.20,.52);
  } else {
    /* aurora ice: dark night-blue ice with curtains of green and violet light slowly moving inside */
    k=mix(vec3(.04,.05,.24),vec3(.10,.12,.40),S(.0,.9,z)); k+=vec3(.30,.10,.45)*S(.2,.9,n2.y)*.35; float x=rf.x/R, y=rf.y/R;
    float w1=y+.05-.13*sin(x*2.6+T*.45)-.06*sin(x*5.7-T*.8+1.); float rays=.55+.45*sin(x*17.+3.*sin(x*3.1-T*.6)+T*.3); float edge=exp(-pow(w1*9.,2.)); float cur=S(-.02,.05,w1)*exp(-w1*2.6)*rays;
    vec3 gcol=mix(vec3(.25,1.,.55),vec3(.78,.32,1.),S(.02,.45,w1)); k+=gcol*(cur*1.05+edge*.75)*S(0.,.35,z)*(1.+act*.6);
    float w2=y+.42-.08*sin(x*2.3-T*.4+2.); k+=vec3(.30,.85,.75)*exp(-pow(w2*7.,2.))*.25*z;
    float st=step(.993,h2(floor(rf*60.)))*(.5+.5*sin(T*3.+h2(floor(rf*60.))*30.)); k+=vec3(.8,.9,1.)*st*.8;
    k=mix(k,vec3(.30,.55,.95),pow(1.-z,3.)*.55);
    deep=vec3(.02,.05,.22);
  }
  /* a frosted rim: white crystals grow in from the edge, most on the cold bottom */ float fr=sk1>.5?.5:fb(vec2(a*4.,length(r)*7.)+vec2(0.,3.)); float fz=1.-z+(fr-.5)*.55+S(.2,-.9,n2.y)*.18; float rim=S(.50,.72,fz)*(1.-sk1*.8)*(1.-sk2*.3); float grain=h2(floor(r*120.)); 
  k=mix(k,mix(vec3(.88,.96,1.),vec3(.70,.88,1.),sk2),rim*(.62+.30*grain)); k+=vec3(.9,.97,1.)*S(.40,.50,fz)*S(.55,.50,fz)*.10*(1.-sk1);
  /* key light top left: a bright window; bounce from below */ float win=S(.02,-.01,ell(rot(.62)*(r-vec2(-.25,.27)),vec2(.15,.075))); float win2=S(.02,-.01,length(r-vec2(-.40,.07))-.032); float hard_=1.-sk1*.65;
  k+=mix(vec3(.30,.80,1.),vec3(.35,1.,.7),sk2)*pow(1.-z,2.)*S(-.1,-.9,n2.y)*.55;
  k=mix(k,vec3(1.),win*.95*hard_); k=mix(k,vec3(1.),win2*.85*hard_);
  /* the mist hugs its bottom */ float hug=S(.0,-.6,n2.y)*S(.4,1.,1.-z)*S(.3,.8,fb(vec2(a*5.,T*.5)))*(1.-sk1*.6); k=mix(k,vec3(.92,.98,1.),hug*.35);
  c=over(c,ink(deep,cov(d-.024))); c=over(c,ink(k,cov(d)));
  c=face(c,q,o+vec2(0.,-.05),.74,0.,deep*.85,vec3(1.),mix(vec3(.35,.7,1.),vec3(.3,1.,.6),sk2));
  /* frost sparkles flash on the skin and die */ for(int i=0;i<3;i++){ float g=float(i), sp=.45+.2*h1(g+1.), u=fract(T*sp+g*.37); float id=floor(T*sp+g*.37)*5.+g; float an=h1(id)*6.283; float rr=R*(.72+.22*h1(id+1.)); vec2 e=o+vec2(cos(an),sin(an)*.95)*rr; float on=pow(sin(3.1416*u),3.)*(.7+.3*act); c=lit(c,vec3(1.)*glint(q-e,.09*(.6+.4*on))*on*.9); }
  /* when it is flung, chips of frost break off behind it, glint and fall */ float fl=S(.15,.55,abs(wind.x)); if(fl>0.){ for(int i=0;i<3;i++){ float g=float(i), u=fract(t*.9+g*.33); float sd=sign(wind.x+1e-4); vec2 e=o+vec2(sd*(.50+.75*u)+.10*(h1(g+floor(t*.9+g*.33))-.5),.05+.25*h1(g+2.)+.4*u-1.3*u*u); vec2 w=(q-e)*rot(u*7.+g); float dd=max(abs(w.x),abs(w.y)*1.6)-.05*(1.-u*.5); float on=fl*S(0.,.08,u)*S(1.,.7,u); c=over(c,ink(deep*.9,cov(dd-.010)*on)); c=over(c,ink(mix(vec3(.80,.95,1.),vec3(1.),S(.0,-.02,w.y+w.x*.3)),cov(dd)*on)); } }
  /* snow flakes drift round the snowball */ if(sk1>.5){ for(int i=0;i<4;i++){ float g=float(i), u=fract(T*(.18+.06*h1(g))+h1(g+3.)); vec2 e=o+vec2((h1(g+floor(T*(.18+.06*h1(g))+h1(g+3.))*3.)-.5)*1.6+.08*sin(u*9.+g)+wind.x*.4*u,.75-1.9*u); float on=S(0.,.1,u)*S(1.,.8,u); float dd=length(q-e)-.028; float bh=S(R+.05,R+.02,length(e-o)); c=over(c,ink(vec3(1.),cov(dd)*on*(1.-bh))); } }
  return c; }` };
