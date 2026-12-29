LIVE.stone = { glow: [0, 0, 1], bg: '#e0672c', name: 'Stone', soft: 0, hop: .13, tilt: .42, glsl: `
vec2 vor(vec2 u){ vec2 i=floor(u), f=fract(u); float d1=8., d2=8.; for(int k=0;k<9;k++){ vec2 g=vec2(mod(float(k),3.)-1.,floor(float(k)/3.)-1.); vec2 o=g+.15+.7*vec2(h2(i+g+41.),h2(i+g+77.))-f; float dd=dot(o,o); if(dd<d1){ d2=d1; d1=dd; } else if(dd<d2) d2=dd; } return vec2(sqrt(d1),sqrt(d2)-sqrt(d1)); }
float tri(float x){ return abs(fract(x)-.5)*2.; }
/* one fleck in each cell of a grid, if the cell is lucky: gives 0..1, and the hash in h */
float fleck(vec2 u, float dens, float sz, float sd, out float h){ vec2 i=floor(u), f=fract(u)-.5; h=h2(i+sd); vec2 o=(vec2(h2(i+sd+3.1),h2(i+sd+7.7))-.5)*.45; return step(1.-dens,h)*S(sz,sz*.35,length(f-o)); }
/* a crystal point: b its foot, a its angle, w half width, l length. gives distance (<0 inside) and the side in s */
float shard(vec2 q, vec2 b, float a, float w, float l, out vec2 u){ u=rot(a)*(q-b); float x=abs(u.x), y=u.y; float tip=(l-y)*w/(w*1.9); return max(max(x-min(w,tip),-y-.25),0.)+min(0.,max(x-min(w,tip),-y-.25)); }

vec4 being(vec2 p){ vec4 c=vec4(0.); p.y-=sq.w; vec2 q=p; q.y=(q.y+.76)/(1.+(sq.y-1.)*.30)-.76; q.x/=1.+(sq.x-1.)*.30;
  /* heavy: it does not bend, it tips over its foot and rocks back */ vec2 pv=vec2(0.,-.76); q=pv+(q-pv)*rot(-lean.x*1.15);
  vec2 o=vec2(0.,-.14); float R=.62; vec2 r=(q-o)/R; float a=atan(r.y,r.x);
  vec2 rr=r/vec2(1.05,.96); float d=(length(rr)-1.+.008*sin(a*3.+1.3)+.005*sin(a*5.-.4))*R;
  float z=sqrt(max(0.,1.-min(1.,dot(rr,rr)))); vec3 n=normalize(vec3(rr*.96,z)); vec2 tc=rr*(1.+.45*dot(rr,rr));
  vec3 Ld=normalize(vec3(-.5,.72,.52)); float dif=dot(n,Ld); float bnc=S(-.15,-.95,n.y)*pow(1.-z,.7);
  vec3 col, deep, eyeD, eyeG, gritC; float ex=0.; vec4 top=vec4(0.); float fh;

  if(skin<.5){
  /* ---- river slate: cool, laminated grain, flecks, a worn bright band, a patch of moss ---- */
    float g1=fb(rot(.42)*tc*vec2(1.6,4.2)+3.), g2=ns(tc*9.+11.); float lam=.5+.5*sin((rot(.42)*tc).y*26.+g1*7.);
    vec3 b=mix(vec3(.35,.38,.45),vec3(.53,.56,.62),S(.2,.85,g1)); b*=.94+.08*lam; b=mix(b,b*vec3(.92,.95,1.05),S(.4,.8,g2)); b+=vec3(.04,.03,.01)*(g2-.5);
    float dk=fleck(tc*23.,.30,.15,1.,fh); b=mix(b,vec3(.20,.22,.30),dk*.65);
    float lt=fleck(tc*29.,.16,.14,5.,fh); b=mix(b,vec3(.88,.86,.82),lt*.7);
    float mi=fleck(tc*37.,.12,.12,9.,fh); float tw=pow(max(0.,sin(t*1.7+fh*60.+tc.x*2.)),16.)*S(.0,.6,dif);
    /* the band: a vein of quartz that runs round the stone, worn smooth and bright */
    float bp=dot(n,normalize(vec3(.45,1.,.30)))+.045*(g2-.5)+.02*sin(tc.x*6.+1.); float band=S(.085,.06,abs(bp-.06)), band2=S(.020,.009,abs(bp+.21))*.75;
    b=mix(b,mix(vec3(.82,.82,.82),vec3(.97,.95,.90),g1),max(band*(.8+.2*S(.3,.7,g1)),band2)); float lip=S(.02,0.,abs(bp-.06-.08))*.6;
    float sh=S(-.6,1.,dif); col=b*(.30+.95*sh); col=mix(col,vec3(.15,.15,.30),S(.25,-.6,dif)*.65);
    col*=mix(.78,1.12,S(-.9,.9,dot(rr,vec2(-.55,.75)))); col+=vec3(1.,.50,.24)*bnc*.40; col+=vec3(1.)*lip*.12*sh;
    col+=vec3(.95,.97,1.)*pow(max(0.,dot(reflect(-Ld,n),vec3(0.,0.,1.))),9.)*.18;
    col+=vec3(1.,.97,.9)*mi*tw;
    /* moss: a soft cushion on the right shoulder; its threads stir and lean after you */
    vec2 mc=vec2(.60,.60); float up=S(.35,1.05,length((rr-mc)*vec2(1.,1.2))+.55); vec2 sw=(vec2(.022*sin(t*1.3)+.014*sin(t*2.9+1.),.008*sin(t*1.7))-vec2(wind.x*.05,0.))*(.4+up);
    vec2 mr=rr-sw; float mn=fb(mr*vec2(8.,10.)+2.); float md=length((mr-mc)*vec2(1.,1.2)); float mm=S(.42,.08,md)+(mn-.5)*.75; float moss=S(.38,.48,mm);
    float mz=S(.38,.75,mm); /* a cushion: rounder in the middle */
    vec3 mg=mix(vec3(.17,.32,.12),vec3(.48,.66,.22),S(.25,.8,mn)*.45+mz*.25+S(-.3,.9,dif)*.4); mg=mix(mg,vec3(.70,.80,.30),fleck(mr*34.,.22,.13,13.,fh)*S(.0,.8,dif)*.7);
    mg*=.75+.35*S(-.2,.12,mr.y-mc.y+(mn-.5)*.1);
    col*=1.-.38*S(.30,.40,mm)*(1.-moss)*S(.0,-.15,rr.y-mc.y+.12); /* its shadow on the stone below it */
    col=mix(col,mg,moss);
    ex=S(.38,.50,mm)*.035*S(.80,1.02,length(rr)); d-=ex*R; float tuft=S(.38,.50,mm)*S(.97,1.01,length(rr)); col=mix(col,mg*.95,tuft);
    deep=vec3(.11,.12,.24); eyeD=vec3(.07,.07,.16); eyeG=vec3(.5,.6,.85); gritC=vec3(.44,.47,.55);
  } else if(skin<1.5){
  /* ---- geode: rough sand rind, cracked open on top; crystals glow inside and grow out ---- */
    float g1=fb(tc*5.5+7.), g2=ns(tc*15.+2.); float pit=fleck(tc*21.,.28,.17,21.,fh);
    vec3 b=mix(vec3(.70,.61,.53),vec3(.80,.72,.62),S(.3,.75,g1)); b=mix(b,vec3(.48,.39,.35),pit*.5); b+=(g2-.5)*.06;
    float sh=S(-.55,1.,dif+(g1-.5)*.35); col=b*(.45+.72*sh); col=mix(col,vec3(.24,.14,.20),S(.15,-.6,dif)*.5); col+=vec3(1.,.5,.25)*bnc*.38;
    /* the top is broken open: a hollow lined with agate, full of crystals that point in and glow */
    vec2 oc=vec2(-.10,.64), orad=vec2(.70,.31); vec2 ev=(rr-oc)/orad; float ang=atan(ev.y,ev.x); float rho=length(ev);
    float jag=.07*(tri(ang*2.2+.3)-.5)+.04*(tri(ang*5.1)-.5); float e=(rho-1.+jag)*orad.y; /* < 0 inside the hollow */
    float pul=.5+.5*sin(t*2.0-rho*5.+ang*1.5)*sin(t*1.25+ang); float hot=.75+.35*pul+.5*act;
    col+=vec3(.75,.35,1.)*exp(-max(e,0.)*24.)*.28*hot*S(.0,-.2,ev.y+.2);
    if(e<0.){ float dd=-e; float rh=rho-jag; 
      vec3 ag=mix(vec3(.88,.86,.94),vec3(.58,.56,.80),.5+.5*sin(dd*95.)); ag*=.7+.4*S(-.5,.5,-ev.y);
      float N=13., sa=ang*N/6.2832; float si=floor(sa), sf=fract(sa)-.5; float hh=h1(si+3.); float tipr=.20+.42*hh; /* each crystal: a wedge from the wall to its tip */
      float in1=S(tipr-.03,tipr+.03,rh-abs(sf)*(.9-.3*hh)); float sa2=sa+.5; float sj=floor(sa2), sg=fract(sa2)-.5; float h3=h1(sj+11.); float tip2=.05+.30*h3; float in2=S(tip2-.03,tip2+.03,rh-abs(sg)*.7)*(1.-in1);
      float fsd=in1>.5?sf:sg; float hc=in1>.5?hh:h3; float fac=fsd<0.?1.:.58; float ridge=S(.08,0.,abs(fsd));
      float gl=.5+.5*sin(t*2.6-rh*9.+hc*6.); vec3 cr=mix(vec3(.30,.09,.52),vec3(.80,.55,1.),fac*(.55+.45*hc)*S(.0,.8,rh)); cr+=vec3(1.,.86,1.)*ridge*.3*hot;
      vec3 core=mix(vec3(.55,.20,.85),vec3(1.,.88,1.),S(.35,.0,rh)*gl)*(.8+.4*hot); vec3 cav=mix(core,cr,max(in1,in2*.85)); cav+=vec3(1.,.8,1.)*S(.35,0.,rh)*.25*hot;
      cav*=.55+.45*S(0.,.10,dd*(ev.y<0.?1.:.5)+.03*step(0.,-ev.y)); /* the front lip shades the inside */
      col=mix(ag*(.55+.55*sh),cav,S(.045,.06,dd)); col=mix(col,vec3(.22,.08,.28),S(.014,0.,dd)*S(0.,.4,ev.y)); }
    else col+=vec3(1.)*S(.02,0.,e)*S(.0,-.3,ev.y)*.22; /* the lit lip in front */
    /* two points of crystal grow up out of the hollow, past the top of the outline */
    vec2 u1,u2,u3; float s1=shard(q,o+vec2(.24,.34),-.40,.058,.40,u1), s2=shard(q,o+vec2(.12,.37),-.08,.044,.27,u2), s3=shard(q,o+vec2(.36,.30),-.85,.034,.20,u3);
    float sd=min(s1,min(s2,s3)); vec2 u=s1<=min(s2,s3)?u1:(s2<s3?u2:u3); float ln=s1<=min(s2,s3)?.40:(s2<s3?.28:.22);
    float side=u.x<0.?1.:.6; float gs=S(.07,0.,abs(u.y/ln-fract(t*.33+ln*2.)))*.7; vec3 sc=mix(vec3(.40,.16,.68),vec3(.88,.68,1.),side*S(-.2,.7,u.y/ln)); sc+=vec3(1.,.9,1.)*(S(.012,0.,abs(u.x))*.4+gs)*hot*S(.0,.3,u.y/ln);
    float show=max(S(.01,-.01,e),S(-.01,.01,d))*S(-.10,.04,u.y); /* seen in the hollow, or above the stone */
    top=over(top,ink(vec3(.22,.06,.36),cov(sd-.022)*show)); top=over(top,ink(sc,cov(sd)*show));
    deep=vec3(.28,.14,.20); eyeD=vec3(.18,.08,.12); eyeG=vec3(.75,.4,1.); gritC=vec3(.62,.54,.48);
  } else {
  /* ---- lava rock: dark porous basalt, warm veins where the heat crawls, a hot drop that falls ---- */
    float g1=fb(tc*4.5+17.); float vs=fleck(tc*13.,.20,.17,31.,fh);
    vec2 vc=vor(tc*1.9+vec2(g1-.5,.3*(g1-.5))*.45+3.); float hf=ns(tc*2.6-vec2(t*.10,t*.28)); float low=S(.5,-.9,rr.y);
    float wide=.010+.045*S(.2,.9,hf*.7+low*.6); float vn=vc.y*.45; float v1=S(wide,wide*.35,vn); float halo=exp(-vn*(14.+20.*(1.-hf)));
    float br=(.82+.18*sin(t*1.7+tc.y*2.5-tc.x))*(.55+.75*hf+.25*low)*(1.+.6*act);
    vec3 b=mix(vec3(.17,.13,.15),vec3(.42,.36,.37),S(.25,.85,g1)); b=mix(b,vec3(.08,.05,.06),vs*.75);
    float dome=S(0.,.30,vc.y); float sh=S(-.55,1.,dif+(g1-.5)*.35+(dome-.6)*.25); col=b*(.40+.80*sh)*(.70+.30*dome); col=mix(col,vec3(.12,.04,.06),S(.15,-.6,dif)*.5); col+=vec3(1.,.42,.12)*bnc*.45;
    vec3 lv=mix(vec3(.80,.10,.04),vec3(1.,.48,.07),S(.35,.85,br)); lv=mix(lv,vec3(1.,.90,.58),S(.95,1.3,br)*S(.3,.0,vn/wide));
    col+=vec3(.95,.28,.05)*halo*(.35+.45*low)*br; col=mix(col,lv,v1*S(.25,.55,br));
    col+=vec3(.95,.95,1.)*pow(max(0.,dot(reflect(-Ld,n),vec3(0.,0.,1.))),12.)*.16*(1.-v1)*dome;
    /* the hot drop: swells under the stone, hangs, lets go and cools as it falls */
    float du=fract(t*.32+.2); vec2 dc=o+vec2(.16,-.58); float gr=S(0.,.62,du), fall=max(0.,du-.62)/.38; vec2 bc=dc+vec2(0.,-.06-.08*gr-1.4*fall*fall); float br_=.028+.026*gr-.012*fall;
    float dr=length(q-bc)-br_; float neck=seg(q,dc+vec2(0.,.02),bc)-.016*gr*(1.-S(.0,.05,fall)); float dd=fall>0.?dr:smin(dr,neck,.04);
    float cool=S(0.,.9,fall); vec3 dcol=mix(vec3(1.,.85,.45),vec3(.95,.30,.06),S(.0,1.,length(q-bc-vec2(-.01,.012))/br_))*mix(1.,.55,cool);
    top=lit(top,vec3(1.,.4,.08)*exp(-max(dr,0.)*22.)*.35*(1.-cool)*S(0.,.2,du)); top=over(top,ink(vec3(.45,.06,.04),cov(dd-.014)*S(0.,.15,du))); top=over(top,ink(dcol,cov(dd)*S(0.,.15,du)));
    deep=vec3(.20,.05,.06); eyeD=vec3(.05,.02,.03); eyeG=vec3(1.,.4,.1); gritC=vec3(.30,.24,.24);
  }
  /* round window light, top left, bent with the surface; a dark rim in its own deep colour */
  vec2 hv=rot(.62)*(n.xy-vec2(-.40,.50)); float win=S(.03,-.02,length(max(abs(hv)-vec2(.11,.035),0.))-.03); float wn2=S(.02,-.01,length(n.xy-vec2(-.60,.22))-.035);
  col=mix(col,vec3(1.),(win*.82+wn2*.6)*(skin>1.5?.45:1.)*(1.-ex*20.)); col=mix(col,deep,pow(1.-z,4.)*.55);
  c=over(c,ink(deep,cov(d-.026))); c=over(c,ink(col,cov(d)));
  c=over(c,top);
  c=face(c,q,o+vec2(0.,-.05),.75,0.,eyeD,vec3(1.),eyeG);
  /* grit: knocked loose when it lands or is jerked, a crumb now and then on its own */
  float jolt=clamp(abs(sq.z)*4.+max(0.,1.-sq.y)*12.,0.,1.);
  for(int i=0;i<5;i++){ float g=float(i), sp=1.3+.4*h1(g), u=fract(t*sp+g*.23), id=floor(t*sp+g*.23); float sd_=h1(id*7.+g)>.5?1.:-1.; float on=max(jolt,step(.86,h1(id*3.1+g*1.7)));
    vec2 e=vec2(sd_*(.22+.26*h1(id+g*5.)+.28*u),-.68+.16*u-.9*u*u); float s=(.024+.018*h1(g*2.+id))*(1.-u*.35); float dd=length(rot(g+u*4.)*(p-e)*vec2(1.,1.4))-s;
    c=over(c,ink(gritC*.45,cov(dd-.008)*on*S(1.,.7,u))); c=over(c,ink(mix(gritC,gritC*1.3,S(0.,.6,dot(normalize(p-e+1e-4),vec2(-.6,.8)))),cov(dd)*on*S(1.,.7,u))); }
  return c; }` };
