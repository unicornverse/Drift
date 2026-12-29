LIVE.dot = { glow: [0, 0, 1], bg: '#f4452a', name: 'Dot', soft: .55, hop: .30, glsl: `
vec3 rbow(float h){ return .5+.5*cos(6.2832*(h+vec3(0.,.33,.67))); }
vec4 moon(vec4 c, vec2 q, vec2 e, float s){ /* the night dot's tiny moon: cream, lit from the left */ float d=length(q-e)-s; vec2 m=(q-e)/s; float l=S(.9,-.5,m.x*.8-m.y*.6); vec3 k=mix(vec3(.42,.40,.62),vec3(1.,.95,.82),l); k=mix(k,vec3(1.),S(.35,.05,length(m-vec2(-.35,.35)))*.6); c=over(c,ink(vec3(.12,.08,.30),cov(d-.012))); return over(c,ink(k,cov(d))); }
vec4 being(vec2 p){ vec4 c=vec4(0.); p.y-=sq.w; vec2 q=p; q.y=(q.y+.75)/sq.y-.75; q.x/=sq.x; q.x-=lean.x*(q.y+.75)*.6; float R=.62; vec2 o=vec2(0.,-.12);
  vec2 r=q-o; float a=atan(r.y,r.x); float wob=.006*sin(a*3.+t*2.1)+.004*sin(a*5.-t*2.9)+.022*sq.z*sin(a*2.+t*6.); r.x+=wind.x*.05*S(-.6,.6,r.y);
  float d=length(r)-R*(1.+wob); vec2 n2=r/R; float z=sqrt(max(0.,1.-dot(n2,n2))); vec3 n=vec3(n2,z);
  float L=dot(n,normalize(vec3(-.45,.65,.6))); float sp=pow(max(0.,dot(reflect(vec3(0,0,-1),n),normalize(vec3(-.4,.6,.7)))),30.);
  vec2 hp=r-vec2(-.24,.27)+wind*vec2(.05,.03); float hl=S(.03,-.01,ell(rot(.6)*hp,vec2(.13,.075))); float fr=pow(1.-z,2.);
  vec3 k; vec3 rim; vec3 deep; vec3 glow; float T=t*(1.+act*.8);
  /* the moon orbits the night dot; behind it first */ float mw=t*.55; vec2 me=o+vec2(.86*cos(mw),.42*sin(mw)+.12*cos(mw)+.02); float mback=step(0.,sin(mw));
  if(skin<.5){
    /* white glaze: key light, cool shade, warm ground light, and a pearl sheen that slides slowly over it */
    k=mix(vec3(.80,.80,.91),vec3(.985,.985,1.),S(-.35,.75,L)); k=mix(k,vec3(.66,.66,.81),S(.1,-.9,n.y)*.55); k+=vec3(1.,.55,.4)*S(-.3,-1.,n.y)*pow(1.-z,1.5)*.32;
    float u=fract(T*.13); float band=dot(n,normalize(vec3(.8,-.45,.35))); float sw=exp(-pow((band-mix(-1.4,1.4,S(0.,.55,u)))*3.2,2.))*S(0.,.08,u)*S(.6,.45,u);
    k+=mix(vec3(1.,.86,.92),vec3(.80,.92,1.),S(-.5,.5,band))*sw*.20*(.4+.6*z); k=mix(k,k*vec3(.97,.95,1.02),sw*.4);
    /* soft inner light: it glows a little from the middle, breathing */ float br=.5+.5*sin(t*1.3)*sin(t*.71+1.);
    k+=vec3(1.,.95,.88)*pow(z,3.)*(.05+.05*br+.12*act)*S(.6,-.4,n.y-.1);
    rim=vec3(.20,.10,.25); deep=vec3(.12,.08,.20); glow=vec3(.35,.25,.6);
    k+=vec3(.75,.72,1.)*fr*S(.2,.9,n.y)*.10;
  } else if(skin<1.5){
    /* opal: milky pearl, the play of colour turns round with it */
    float ry=T*.22; vec3 m=vec3(n.x*cos(ry)+n.z*sin(ry),n.y,-n.x*sin(ry)+n.z*cos(ry)); vec2 uv=vec2(atan(m.x,m.z)*1.1,m.y*1.7)+wind*vec2(-.25,0.);
    float f=fb(uv*1.15+vec2(0.,t*.05));
    vec3 milk=mix(vec3(.85,.83,.95),vec3(1.,.99,.98),S(-.35,.8,L)); milk=mix(milk,vec3(.76,.74,.90),S(.1,-.9,n.y)*.45);
    /* nacre: soft rainbow flushes that flow round it as it turns, strongest toward the edge */ vec3 film=rbow(1.1*f+1.3*(1.-z)+n.y*.2+t*.05); float w=clamp(S(.38,.75,f)*.55+fr*.65,0.,.85)*(1.+.3*act);
    k=mix(milk,film*.68+.36,w*.70); k+=vec3(1.,.55,.4)*S(-.3,-1.,n.y)*pow(1.-z,1.5)*.22; k+=vec3(1.)*pow(z,4.)*.05;
    /* glints of fire ride on it, each born and gone */ vec2 gu=uv*vec2(5.,6.); vec2 gi=floor(gu); float gh=h2(gi+11.); vec2 gc=gi+.5+.35*(vec2(h2(gi+5.),h2(gi+9.))-.5); float gl=pow(max(0.,sin(t*(1.1+gh)+gh*30.)),4.)*step(.70,gh)*z;
    k=mix(k,rbow(gh*3.+t*.1)*.4+.62,S(.16,.0,length((gu-gc)*vec2(1.,.8)))*gl);
    rim=vec3(.22,.12,.36); deep=vec3(.14,.07,.24); glow=vec3(.45,.3,.75);
  } else {
    /* night glass: deep and clear, a small galaxy turns slowly inside */
    vec2 g=r*(.70+.30*z)-vec2(.15,.22)+wind*vec2(.09,.04); g=rot(.45)*g; g.y*=1.7; g*=1.5; float gr=length(g), ga=atan(g.y,g.x);
    float arm=.5+.5*cos(2.*ga-log(gr+.02)*3.2-T*.6); float dust=ns(rot(T*.3)*g*6.);
    float den=pow(max(arm,0.),3.)*exp(-gr*2.6)*(.45+.9*dust)*S(.02,.12,gr)+exp(-gr*gr*22.)*.8;
    k=mix(vec3(.03,.03,.13),vec3(.10,.08,.30),S(.0,1.,z)); k=mix(k,vec3(.02,.03,.09),S(.2,-.9,n.y)*.5);
    k+=mix(vec3(.55,.35,1.),vec3(1.,.45,.70),S(.15,.7,gr))*den*.95*(1.+.4*act); k+=vec3(1.,.93,.80)*exp(-gr*gr*90.)*.75; k+=vec3(.20,.12,.45)*exp(-gr*1.6)*.35;
    /* stars, each its own twinkle, drifting with the turn */ vec2 sg=rot(T*.08)*r*(.7+.3*z)*9.; vec2 ci=floor(sg); float hs=h2(ci); vec2 sc=ci+.5+.3*(vec2(h2(ci+7.),h2(ci+3.))-.5);
    float tw=.55+.45*sin(t*(2.+3.*hs)+hs*40.); k+=vec3(.85,.9,1.)*S(.11,.0,length(sg-sc))*step(.80,hs)*tw*.95;
    /* now and then a shooting star crosses inside */ float su=fract(t*.16); vec2 sa=vec2(-.5,.35)+vec2(1.,-.45)*su; float ss=seg(r,sa,sa-vec2(.22,-.10)); float sf=S(0.,.05,su)*S(.45,.3,su); k+=vec3(1.,.95,.9)*S(.012,0.,ss)*S(.35,0.,length(r-sa-vec2(-.11,.05))*1.4)*sf*.8*S(-.6,.2,z);
    k+=vec3(1.,.42,.30)*S(-.2,-1.,n.y)*pow(1.-z,1.4)*.50; k+=vec3(.55,.65,1.)*fr*S(-.1,.9,n.y)*.40;
    rim=vec3(.06,.03,.20); deep=vec3(.03,.02,.10); glow=vec3(.55,.45,1.);
    if(mback>.5) c=moon(c,q,me,.065*(1.-.12*sin(mw)));
  }
  if(skin>1.5){ float lr=length(r)/R; float an=atan(r.y,r.x); hl=S(.035,.0,abs(lr-.80)-.045)*S(1.55,1.85,an)*S(2.95,2.55,an); hl=max(hl,S(.012,0.,length(r-vec2(-.18,.40))-.04)); hl*=S(-.1,.0,-d); } k=mix(k,vec3(1.),hl*.95); k+=vec3(1.)*sp*.4;
  c=over(c,ink(rim,cov(d-.022))); c=over(c,ink(k,cov(d)));
  c=face(c,q,o+vec2(0.,-.02),.78,0.,deep,vec3(1.),glow);
  if(skin>1.5&&mback<.5) c=moon(c,q,me,.065*(1.-.12*sin(mw)));
  return c; }` };
