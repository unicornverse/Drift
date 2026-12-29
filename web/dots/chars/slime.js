LIVE.slime = { bg: '#6a35c4', name: 'Slime', soft: 1, hop: .44, tilt: .2, glsl: `
/* one drip: it hangs from the belly, grows long, lets go of its drop, the neck pulls back up */
float drip(vec2 q, float x0, float yb, float sp, float ph, float len){ float u=fract(t*sp+ph); float g=S(0.,.72,u), let_=S(.72,1.,u);
  vec2 top=vec2(x0,yb+.08), end=vec2(x0,yb-len*g*(1.-let_*.9)); float neck=seg(q,top,end)-mix(.07,.022,g);
  vec2 bc=vec2(x0,yb-len*g-1.6*let_*let_); float rb=(.035+.035*g)*(1.-.3*let_); float bulb=length((q-bc)*vec2(1.,.82+.3*let_))-rb;
  return u<.72 ? smin(neck,bulb,.06) : min(neck+.02*let_,bulb+.06*S(.85,1.,u)); }
vec4 being(vec2 p){ vec4 c=vec4(0.); p.y-=sq.w; vec2 q=p; q.y=(q.y+.75)/sq.y-.75; q.x/=sq.x; q.x-=lean.x*(q.y+.75)*.75; float R=.62; vec2 o=vec2(0.,-.13);
  float s1=step(.5,skin)*step(skin,1.5), s2=step(1.5,skin), s0=1.-s1-s2; float T=t*(1.+act*.6);
  vec2 r=q-o; float a=atan(r.y,r.x); float w=abs(wind.x);
  /* the jelly never stands still: slow big waves and small quick ones, running round in opposite ways; shaking makes it ring */
  float wob=.020*sin(a*3.+T*2.3)+.011*sin(a*5.-T*3.7+1.)+.005*sin(a*7.+T*5.1)+.075*sq.z*sin(a*2.+T*7.5)+act*.02*sin(a*6.-T*9.);
  r.y*=1.+.06*S(-.1,-.7,r.y/R); r.x*=1.-.05*S(-.1,-.7,r.y/R); /* it sags a little, heavy at the bottom */
  float body=length(r)-R*(1.+wob); float round_=body;
  /* dragged: a thick rope of goo is pulled out behind and hangs */
  vec2 tip=o+vec2(wind.x*.78,-.22*min(w,1.)-.08*w*w); float tail=length(q-tip)-(.26-.09*min(w,1.)); tail=smin(tail,seg(q,o+vec2(0.,-.1),tip)-.13,.12);
  body=smin(body,mix(9.,tail,S(.03,.25,w)),.32);
  /* gum blows one bubble out of its top-right; toxic jelly boils: one bubble swells on top and pops */
  float bu=fract(t*.21), bR=.04+.30*pow(S(0.,.9,bu),1.6); vec2 bc=o+vec2(.32,.40)+normalize(vec2(.62,.8))*bR*.9; float pop=S(.9,.93,bu);
  float tb=fract(t*.47+.3); vec2 tc=o+vec2(-.14+.06*sin(t),R*.94+.03); float tR=.09*S(0.,.8,tb)*(1.-S(.86,.9,tb));
  body=mix(body,smin(body,length(q-tc)-tR,.08),s2);
  /* drips hang from the belly; they trail behind when you drag */
  vec2 qd=q; qd.x-=wind.x*.35*S(-.6,-1.1,q.y);
  float dr=min(drip(qd,-.20,o.y-R*.93,.23,.0,.30),drip(qd,.27,o.y-R*.86,.17,.55,.24)); dr=min(dr,drip(qd,.03,o.y-R*1.,.13,.3,.36)+9.*s1);
  float d=smin(body,dr,.07);
  vec2 n2=r/R; n2/=1.+wob*.6; float z=sqrt(max(0.,1.-min(dot(n2,n2),1.))); vec3 n=normalize(vec3(n2,z+.05));
  float L=dot(n,normalize(vec3(-.5,.62,.6)));
  /* the colours of each look: deep edge, body, bright light, inside glow */
  vec3 de=mix(mix(vec3(.02,.22,.10),vec3(.45,.02,.25),s1),vec3(.04,.12,.06),s2);
  vec3 bo=mix(mix(vec3(.22,.74,.18),vec3(1.,.30,.60),s1),vec3(.12,.30,.10),s2);
  vec3 br=mix(mix(vec3(.78,1.,.30),vec3(1.,.72,.85),s1),vec3(.80,1.,.18),s2);
  /* thick in the middle, thin and deep at the edge; the light falls through and gathers bright at the far side, low right */
  vec3 k=mix(de,bo,S(.0,.6,z)); k*=.70+.45*S(-.6,.9,L); k=mix(k,de,pow(1.-z,1.6)*S(-.3,.9,n2.y)*.75); k=mix(k,bo*1.15,S(.2,-.9,n2.y)*z*.4);
  vec2 sw=q*1.6+vec2(sin(q.y*2.+T*.4),cos(q.x*2.3-T*.33))*.45; float cl=fb(sw*2.2+vec2(0.,-T*.12)); /* slow clouds swirl inside */
  k=mix(k,k*.72,S(.5,.25,cl)*z*.6*(1.-s1)); k=mix(k,mix(k,br,.45),S(.45,.8,cl)*z*s0);
  vec2 fs=n2-vec2(.30,-.42); float cau=exp(-dot(fs,fs)*4.)*(.5+.15*sin(T*1.7)); cau+=S(.6,.97,length(n2))*S(.1,-.8,n2.y)*S(-.7,.4,n2.x)*.8;
  k=mix(k,br,clamp(cau*(.85+.3*act),0.,1.)*(1.-s2*.5-s1*.6));
  /* gum: stretchy pink with pale streaks of the same gum */ float st=S(.02,0.,abs(sin(cl*9.+q.y*3.)))*z; k=mix(k,vec3(1.,.62,.80)*(.8+.3*L),st*.35*s1); k=mix(k,k*vec3(.9,.75,.85),s1*S(.2,-.6,L)*.5);
  /* toxic: dark skin, a living glow deep inside */ float core=exp(-dot(r-vec2(.05,-.05),r-vec2(.05,-.05))*3.2)*(.75+.25*sin(T*2.3)*sin(T*1.3+1.))*(1.+.5*act);
  k=mix(k,vec3(.55,.95,.12)*(.6+.6*cl),s2*core*.85*z); k+=vec3(.5,1.,.1)*s2*cau*.35;
  k+=mix(mix(vec3(.75,1.,.45),vec3(1.,.65,.45),s1),vec3(.4,.9,.1),s2)*S(-.3,-1.,n2.y)*pow(1.-z,1.5)*.45; /* bounce light from below */
  /* bubbles travel slowly round inside the jelly (toxic: they rise and glow) */
  for(int i=0;i<6;i++){ float g=float(i), sp=.06+.035*h1(g+2.), u=fract(T*sp+h1(g)); float an=u*6.283+g; float rr=.18+.24*h1(g+5.);
    vec2 e0=o+vec2(cos(an)*rr*1.1,sin(an)*rr*.85); vec2 e2=o+vec2((h1(g+floor(t*.3+h1(g))*3.)-.5)*.7+.05*sin(u*9.+g),-.5+1.05*fract(t*(.22+.08*h1(g))+h1(g+7.)));
    vec2 e=mix(e0,e2,s2); float bs=(.026+.055*h1(g+1.)*h1(g+1.)+.03*step(4.5,g))*(1.-s1); bs*=mix(1.,S(0.,.15,fract(t*(.22+.08*h1(g))+h1(g+7.))),s2); float l=length(q-e);
    bs=max(bs,.001); float vis=1.-s1; float ring=S(.012,0.,abs(l-bs))*vis, inn=S(bs,bs*.3,l)*vis; k=mix(k,mix(br,vec3(1.),.5),inn*.22+ring*.6*(1.-s2)); k=mix(k,de,S(.0,-bs*.5,l-bs)*S(-bs*.9,0.,l-bs)*.0); k+=vec3(.6,1.,.15)*s2*(inn*.9+ring*.3); k=mix(k,vec3(1.),S(.012,0.,length(q-e+vec2(bs*.38,-bs*.38))-bs*.22)*(1.-s2)*vis*.9); }
  /* the window: one big soft-edged highlight top left, a small one beside it, a wet line along the right */
  vec2 hp=rot(.55)*(r-vec2(-.24,.28)); float hl=S(.035,-.01,ell(hp,vec2(.17,.075))); hl*=.75+.25*S(-.08,.08,hp.y);
  float h2_=S(.02,-.01,length(r-vec2(-.42,.06))-.032); float wet=S(.025,0.,abs(length(n2)-.86))*S(.1,.7,n2.x)*S(-.4,.3,n2.y)*.45;
  float gl=mix(1.,.8,s2); k=mix(k,vec3(1.),(hl*.92+h2_*.85+wet)*gl);
  /* translucent: you see the world a little through the thin middle of green jelly */ float al=mix(1.,mix(.80,1.,pow(1.-z,1.5)),s0);
  vec3 ex=mix(de,mix(bo,br,.3+.2*s2),S(.0,.045,-d)); ex=mix(ex,vec3(1.),S(.05,.02,-d)*S(.0,.05,-d)*.25*(1.-s2)); ex=mix(ex,br*.85*(.7+.3*S(.0,.04,-d)),s2*.35); vec3 dk=mix(k,ex,S(-.03,.05,round_)); /* drips are thin: the body colour */
  c=over(c,ink(de*.8,cov(d-.024))); c=over(c,ink(dk,cov(d)*al));
  /* the gum bubble: thin, see-through pink, a ring of shine; it pops and starts again */
  float bd=length(q-bc)-bR; float bz=sqrt(max(0.,1.-min(dot((q-bc)/bR,(q-bc)/bR),1.)));
  vec4 bb=ink(vec3(1.,.55,.75)*(.9+.2*(1.-bz)),cov(bd)*(.38+.45*pow(1.-bz,2.))); bb=over(bb,ink(vec3(1.),S(.03,-.01,ell(rot(.6)*(q-bc-vec2(-.4,.45)*bR),vec2(.32,.13)*bR))*.85)); bb=over(bb,ink(vec3(.55,.08,.32),cov(abs(bd)-.008)*.8));
  c=over(c,bb*s1*(1.-pop)); for(int i=0;i<3;i++){ float g=float(i); vec2 f=bc+rot(g*2.1+.4)*vec2(bR*(1.+.8*(bu-.9)*10.),0.); c=over(c,ink(vec3(1.,.5,.72),cov(length(q-f)-.055*(1.-S(.92,.99,bu)))*s1*pop*S(1.,.96,bu))); }
  float sn=S(.9,.92,bu)*(1.-S(.93,1.,bu)); vec2 sc=o+vec2(.34,.43); float sd_=length((q-sc)*vec2(1.,1.4))-.14*sn; c=over(c,ink(vec3(1.,.45,.70)*(.9+.2*S(.0,.08,sc.y+.04-q.y)),cov(sd_)*s1)); c=over(c,ink(vec3(.55,.05,.3),cov(abs(sd_)-.006)*s1*sn));
  /* a soft round light in the middle so it reads as a dot */ c.rgb+=br*z*z*.08*c.a*s0;
  vec2 fo=o+vec2(.015*sin(T*2.3+.5),-.05+.018*sin(T*2.9)+.02*sq.z);
  c=face(c,q,fo,.76,0.,de*.75,vec3(1.),br);
  c=lit(c,vec3(.45,1.,.1)*s2*exp(-length(q-o)*4.5)*.10*(.8+.4*act)); /* toxic breathes a faint light round it */
  return c; }` };
