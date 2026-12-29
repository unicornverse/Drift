LIVE.fire = { glow: [0, 0, 1], bg: '#3a1f85', name: 'Fire', soft: .9, hop: .26, glsl: `
float flame(vec2 p, vec2 b, float w, float H, float ph, float sway){ vec2 q=p-b; float u=q.y/H, up=clamp(u,0.,1.2); if(u<=-.39) return -.2; float T=t*(1.+act*.5);
  q.x-=wind.x*.62*H*pow(up,1.5)+sway*up*up; float am=.34*w*S(0.,.55,up)*(1.+.7*up)+.07*up; q.x-=am*(.75*sin(up*5.2-T*4.6+ph)+.34*sin(up*9.4-T*7.3+ph*2.3));
  float pr=u<0.?sqrt(max(0.,1.-u*u*6.4)):pow(max(0.,1.-u),1.28)*(1.+1.05*u); /* full below, a long thin tip above */
  float bite=(fb(vec2(q.x*1.5/w*.5+ph,p.y*1.7-T*2.5))-.5)*(.10+1.5*up)*(pr*.75+.10)*w;
  return w*pr-abs(q.x)+bite-S(.93,1.1,u)*.3; }
float lick(vec2 p, vec2 b, float w, float H, float sp, float ph, float side){ /* a piece that tore off: born wide, rises, shrinks, gone */ float u=fract(t*sp*(1.+act*.4)+ph); vec2 c=b+vec2(side*(.10+.34*u)+.10*sin(u*8.+ph*9.)-wind.x*.0+wind.x*.55*u,u*H); vec2 q=(p-c)*rot(side*.5*sin(u*5.+ph*4.)-.25*wind.x); float s=w*S(0.,.16,u)*pow(1.-u,.8); float k=clamp(q.y/(s*2.6+.001),-1.,1.); q.x+=.35*s*sin(k*2.6+u*9.); return s*(k<0.?sqrt(max(0.,1.-k*k*2.2)):pow(1.-k,1.25))*.72-abs(q.x)-step(1.,abs(k))*.2; }

vec4 fire0(vec2 p){ vec4 c=vec4(0.); p.y-=sq.w; vec2 q=p; q.y=(q.y+.75)/sq.y-.75; q.x/=sq.x; q.x-=lean.x*(q.y+.75)*.6; float R=.60; vec2 o=vec2(0.,-.14);
  c=lit(c,vec3(1.,.32,.08)*exp(-length(q-o)*2.2)*(.40+.2*act)*(.92+.08*sin(t*11.)*sin(t*7.3)));
  /* tongues rise off the top of the round heart; each has its own time, they bend after you */
  vec2 b=o+vec2(0.,.05); float f1=flame(q,b,.50,1.30+.2*act,0.,.06), f2=flame(q,b+vec2(-.32,-.10),.30,.92,2.1,-.14), f3=flame(q,b+vec2(.34,-.12),.28,1.0,4.4,.16);
  float ball=-(length(q-o)-R); float body=smax(ball,smax(f1,smax(f2,f3,.06),.06),.10);
  float L=max(lick(q,o+vec2(-.12,.95),.11,.85,.62,0.,-1.),lick(q,o+vec2(.16,.85),.12,.95,.53,.45,1.));
  float all_=max(body,L), hgt=S(-.75,1.4,q.y-o.y);
  float heat=all_*1.5+(.40-hgt*.80)+.12*(fb(vec2(q.x*2.4,q.y*1.5-t*2.4))-.5); vec3 k=mix(vec3(.80,.09,.15),vec3(.97,.26,.09),S(-.10,.10,heat)); k=mix(k,vec3(1.,.52,.10),S(.22,.32,heat)); k=mix(k,vec3(1.,.80,.26),S(.50,.60,heat)); k=mix(k,vec3(1.,.96,.76),S(.78,.95,heat));
  c=over(c,ink(vec3(.38,.03,.10),cov(-all_-.028))); c=over(c,ink(k,cov(-all_)));
  /* a soft round light in the middle, so it reads as a dot */ vec2 r=(q-o)/R; float z=sqrt(max(0.,1.-dot(r,r))); c.rgb+=vec3(1.,.85,.5)*z*z*.22*c.a; c=over(c,ink(vec3(1.),S(.03,-.01,ell(rot(.6)*(q-o-vec2(-.24,.24)),vec2(.10,.05)))*.55*cov(-ball)));
  c=face(c,q,o+vec2(0.,-.05),.76,0.,vec3(.32,.04,.07),vec3(1.),vec3(1.,.4,.1));
  for(int i=0;i<6;i++){ float g=float(i), sp=.42+.3*h1(g+3.), u=fract(t*sp+h1(g)); vec2 e=o+vec2((h1(g+floor(t*sp+h1(g))*7.)-.5)*1.1+wind.x*.6*u+.12*sin(u*7.+g),.3+u*1.7); float s=(.018+.02*h1(g+9.))*(1.-u)*S(0.,.1,u); float dd=length(q-e)-s; c=lit(c,vec3(1.,.7,.3)*cov(dd)+vec3(1.,.4,.1)*exp(-max(dd,0.)*30.)*.4*(1.-u)); }
  return c; }
/* ---- look 1: spirit flame. the same fire gone cold and ghostly: slower, taller, curling; a small wisp circles it */
float wflame(vec2 p, vec2 b, float w, float H, float ph, float sway, float sp){ vec2 q=p-b; float u=q.y/H, up=clamp(u,0.,1.2); if(u<=-.39) return -.2; float T=t*sp*(1.+act*.6);
  q.x-=wind.x*.75*H*pow(up,1.4)+sway*up*up; float am=.40*w*S(0.,.5,up)*(1.+.9*up)+.09*up; q.x-=am*(.8*sin(up*4.4-T*3.1+ph)+.30*sin(up*8.1-T*5.2+ph*1.7)+.18*sin(up*13.-T*7.9+ph*3.1));
  float pr=u<0.?sqrt(max(0.,1.-u*u*6.4)):pow(max(0.,1.-u),1.5)*(1.+1.2*u);
  float bite=(ns(vec2(q.x*2.2/w+ph*3.,p.y*2.1-T*1.9))-.5)*(.06+1.1*up)*(pr*.7+.1)*w;
  return w*pr-abs(q.x)+bite-S(.92,1.08,u)*.3; }
vec4 spirit(vec2 p){ vec4 c=vec4(0.); p.y-=sq.w; vec2 q=p; q.y=(q.y+.75)/sq.y-.75; q.x/=sq.x; q.x-=lean.x*(q.y+.75)*.6; float R=.60; vec2 o=vec2(0.,-.14);
  float br=.92+.08*sin(t*2.3)*sin(t*1.37);
  c=lit(c,vec3(.25,.45,1.)*exp(-length(q-o)*2.3)*(.36+.22*act)*br);
  /* the wisp: a little flame-light that travels round the dot, behind it when far */
  float wa=t*1.25, wz=sin(wa); vec2 wp=o+vec2(cos(wa)*.80,.06+.64*wz+.05*sin(wa*2.3))-vec2(wind.x*.35,0.); float wr=(.062+.012*sin(t*9.))*(1.-.2*wz);
  vec2 wq=q-wp; wq.x+=wind.x*.25*S(0.,.3,wq.y); float wd=length(wq*vec2(1.,.8+.25*S(0.,.2,wq.y)))-wr; vec4 W=lit(ink(mix(vec3(.55,.85,1.),vec3(.95,1.,1.),S(.0,-.04,wd)),cov(wd)),vec3(.35,.55,1.)*exp(-max(wd,0.)*14.)*.55);
  if(wz>0.) c=over(c,W*.55);
  vec2 b=o+vec2(0.,.05); float f1=wflame(q,b,.46,1.45+.25*act,1.3,.10,.72), f2=wflame(q,b+vec2(-.33,-.12),.28,1.05,3.4,-.18,.86), f3=wflame(q,b+vec2(.35,-.13),.26,1.12,5.2,.20,.64);
  float ball=-(length(q-o)-R); float body=smax(ball,smax(f1,smax(f2,f3,.07),.07),.12);
  float L=max(lick(q,o+vec2(.10,1.05),.10,.95,.38,.2,1.),lick(q,o+vec2(-.18,.90),.09,.90,.31,.7,-1.));
  float all_=max(body,L), hgt=S(-.75,1.5,q.y-o.y);
  float heat=all_*1.6+(.42-hgt*.85)+.22*step(body,L)+.10*(ns(vec2(q.x*2.6,q.y*1.4-t*1.6))-.5);
  vec3 k=mix(vec3(.52,.30,.96),vec3(.24,.30,.98),S(-.06,.12,heat)); k=mix(k,vec3(.20,.58,1.),S(.20,.34,heat)); k=mix(k,vec3(.45,.88,1.),S(.48,.60,heat)); k=mix(k,vec3(.90,.99,1.),S(.76,.95,heat));
  float ghost=mix(1.,.72,S(.15,1.1,q.y-o.y-.35)); /* the high tongues thin out like breath */
  c=over(c,ink(vec3(.12,.05,.38),cov(-all_-.028)*mix(1.,.85,1.-ghost))); c=over(c,ink(k,cov(-all_)*ghost));
  vec2 r=(q-o)/R; float z=sqrt(max(0.,1.-dot(r,r))); c.rgb+=vec3(.7,.9,1.)*z*z*.20*c.a; c.rgb+=vec3(.55,.25,.9)*S(.2,-.9,r.y)*S(.5,1.,length(r))*.18*cov(-ball);
  c=over(c,ink(vec3(1.),S(.03,-.01,ell(rot(.6)*(q-o-vec2(-.24,.24)),vec2(.10,.05)))*.6*cov(-ball)));
  c=face(c,q,o+vec2(0.,-.05),.76,0.,vec3(.10,.07,.36),vec3(1.),vec3(.35,.8,1.));
  for(int i=0;i<5;i++){ float g=float(i), sp=.28+.22*h1(g+5.), u=fract(t*sp+h1(g+2.)); vec2 e=o+vec2((h1(g+floor(t*sp+h1(g+2.))*5.)-.5)*1.2+wind.x*.6*u+.16*sin(u*5.+g*2.),.35+u*1.6); float s=(.016+.016*h1(g+11.))*(1.-u)*S(0.,.12,u); float dd=abs(length(q-e)-s*1.2)-s*.35; c=lit(c,vec3(.6,.85,1.)*cov(dd)*.9+vec3(.3,.5,1.)*exp(-max(dd,0.)*30.)*.35*(1.-u)); }
  if(wz<=0.) c=over(c,W);
  return c; }

/* ---- look 2: ember. a round coal, hard: it barely squashes, it tips. heat runs up through its cracks, small flames lick out of them */
float tuft(vec2 p, vec2 b, float w, float H, float ph){ float u0=fract(t*.23+ph), life=S(0.,.15,u0)*S(1.,.7,u0); H*=(.2+.8*life)*(1.+.35*act); vec2 q=p-b; float u=q.y/H, up=clamp(u,0.,1.2); if(u<-.5) return -.2;
  q.x-=wind.x*.7*H*up*up+.32*w*up*(sin(up*5.-t*6.3+ph*7.)+.4*sin(up*9.-t*9.1+ph*3.)); float pr=u<0.?sqrt(max(0.,1.-u*u*4.)):pow(max(0.,1.-u),1.4)*(1.+1.1*u); return w*(.45+.55*life)*pr-abs(q.x)-S(.92,1.05,u)*.2-(1.-life)*.05; }
vec4 ember(vec2 p){ vec4 c=vec4(0.); p.y-=sq.w; vec2 q=p; q.y=(q.y+.75)/mix(1.,sq.y,.3)-.75; q.x/=mix(1.,sq.x,.3); q.x-=lean.x*(q.y+.75)*.75; float R=.60; vec2 o=vec2(0.,-.14);
  vec2 r=(q-o)/R; float hb=.9+.1*sin(t*1.9)*sin(t*1.13)+.25*act;
  c=lit(c,vec3(1.,.30,.06)*exp(-length(q-o)*2.4)*.30*hb);
  /* the coal: a hard round, only a little lumpy */
  float a=atan(r.y,r.x); float lump=.010*sin(a*4.+1.3)+.007*sin(a*7.-.7);
  float ball=-(length(q-o)-R-lump); float z=sqrt(max(0.,1.-dot(r,r)));
  vec2 uv=r/(.5+z*.7); float w0=ns(uv*1.6+vec2(5.,2.)); float n1=ns(uv*2.3+vec2(3.1,7.7)+w0*1.4), n2=ns(rot(.8)*uv*4.6+vec2(9.,1.)+w0);
  float d1=abs(n1-.5)*2., d2=abs(n2-.5)*2.; float cr=min(d1,d2*1.5+.06*(1.+S(.2,.6,d1)*3.)); /* big cracks, and small ones that branch off */
  vec3 n=normalize(vec3(r,z+.15)); float key=max(0.,dot(n,normalize(vec3(-.55,.65,.55)))), bounce=S(.1,-1.,r.y);
  float plate=S(.04,.34,cr); /* each plate is a little cushion: dark at its edge, lit on top */
  vec3 coal=vec3(.10,.065,.08)+vec3(.34,.27,.28)*pow(key,2.)*(.35+.65*plate)+vec3(.75,.22,.07)*bounce*.75*hb; coal*=.55+.45*plate; coal+=vec3(.9,.25,.08)*pow(1.-z,3.)*.35*hb;
  coal+=vec3(.16,.12,.13)*pow(max(0.,dot(n,normalize(vec3(-.45,.55,.7)))),14.)*plate;
  /* heat travels upward through the cracks in slow pulses */
  float pulse=.5+.5*sin(t*(1.5+act*2.)-r.y*3.4+n1*4.); float W=.10*(.7+.3*pulse)*(1.+.4*act);
  float glow=S(W,W*.2,cr), bleed=exp(-cr*6.)*(.38+.5*pulse);
  vec3 hot=mix(vec3(.92,.20,.05),vec3(1.,.60,.14),S(.2,.9,glow*(.4+.6*pulse))); hot=mix(hot,vec3(1.,.93,.62),S(.7,1.,glow)*pulse);
  vec3 col=coal+vec3(.85,.22,.05)*bleed*(.5+.4*z); col=mix(col,hot,glow*S(.0,.3,z+.05));
  col+=vec3(1.,.45,.12)*exp(-length(q-o-vec2(.05,.55))*4.)*.14*hb; /* where the flames rise the coal glows */ vec2 fq=(q-o-vec2(0.,-.10))/vec2(.46,.28); col+=vec3(.95,.38,.10)*exp(-dot(fq,fq)*1.6)*.30*hb*(.75+.25*pulse); /* warm behind the face */
  c=over(c,ink(vec3(.30,.05,.05),cov(-ball-.026))); c=over(c,ink(col,cov(-ball)));
  c=over(c,ink(vec3(1.,.95,.9),S(.03,-.01,ell(rot(.6)*(q-o-vec2(-.25,.27)),vec2(.11,.045)))*.45*cov(-ball)));
  /* small flames lick out of the cracks on top, born and gone on their own times */
  float F=max(tuft(q,o+vec2(-.22,.50),.10,.46,.0),max(tuft(q,o+vec2(.10,.55),.13,.66,.37),tuft(q,o+vec2(.36,.42),.08,.38,.71)));
  float base=S(.12,-.01,ball); float hf=S(.5,1.2,q.y-o.y); vec3 fk=mix(vec3(1.,.93,.62),vec3(1.,.56,.12),S(.0,.3,hf+.08-F*1.6)); fk=mix(fk,vec3(.93,.22,.10),S(.35,.85,hf-F*.8));
  c=over(c,ink(vec3(.42,.06,.06),cov(-F-.022)*base)); c=over(c,ink(fk,cov(-F)*base)); c=lit(c,vec3(1.,.5,.12)*exp(-max(-F,0.)*18.)*.12*base);
  c=face(c,q,o+vec2(0.,-.06),.75,0.,vec3(.07,.03,.04),vec3(1.),vec3(1.,.45,.1));
  for(int i=0;i<5;i++){ float g=float(i), sp=.35+.3*h1(g+4.), u=fract(t*sp+h1(g+1.)); vec2 e=o+vec2((h1(g+floor(t*sp+h1(g+1.))*3.)-.5)*.9+wind.x*.6*u+.10*sin(u*8.+g),.5+u*1.4); float s=(.015+.016*h1(g+8.))*(1.-u)*S(0.,.1,u); float dd=length(q-e)-s; c=lit(c,vec3(1.,.65,.25)*cov(dd)+vec3(1.,.35,.08)*exp(-max(dd,0.)*30.)*.4*(1.-u)); }
  return c; }

vec4 being(vec2 p){ if(skin>1.5) return ember(p); if(skin>.5) return spirit(p); return fire0(p); }` };
