LIVE.fire = { bg: '#3a1f85', name: 'Fire', soft: .75, hop: .22, glsl: `
/* one flame: its foot at b, width w, height H. >0 inside. Its bends travel upward and grow on the way: C becomes S; near the tip the noise bites it off */
float flame(vec2 p, vec2 b, float w, float H, float ph, float sway){ vec2 q=p-b; float u=q.y/H, up=clamp(u,0.,1.2); if(u<=-.39) return -.2; float T=t*(1.+act*.5);
  q.x-=wind.x*.62*H*pow(up,1.5)+sway*up*up; float am=.34*w*S(0.,.55,up)*(1.+.7*up)+.07*up; q.x-=am*(.75*sin(up*5.2-T*4.6+ph)+.34*sin(up*9.4-T*7.3+ph*2.3));
  float pr=u<0.?sqrt(max(0.,1.-u*u*6.4)):pow(max(0.,1.-u),1.28)*(1.+1.05*u); /* full below, a long thin tip above */
  float bite=(fb(vec2(q.x*1.5/w*.5+ph,p.y*1.7-T*2.5))-.5)*(.10+1.5*up)*(pr*.75+.10)*w;
  return w*pr-abs(q.x)+bite-S(.93,1.1,u)*.3; }
float lick(vec2 p, vec2 b, float w, float H, float sp, float ph, float side){ /* a piece that tore off: born wide, rises, shrinks, gone */ float u=fract(t*sp*(1.+act*.4)+ph); vec2 c=b+vec2(side*(.10+.34*u)+.10*sin(u*8.+ph*9.)-wind.x*.0+wind.x*.55*u,u*H); vec2 q=(p-c)*rot(side*.5*sin(u*5.+ph*4.)-.25*wind.x); float s=w*S(0.,.16,u)*pow(1.-u,.8); float k=clamp(q.y/(s*2.6+.001),-1.,1.); q.x+=.35*s*sin(k*2.6+u*9.); return s*(k<0.?sqrt(max(0.,1.-k*k*2.2)):pow(1.-k,1.25))*.72-abs(q.x)-step(1.,abs(k))*.2; }
vec4 being(vec2 p){ vec2 p0=p; float f=form, M=S(2.2,3.,f), A=S(1.3,2.,f), G=S(0.,1.,f); vec4 c=vec4(0.);
  c=pool(c,p,vec3(1.,.42,.12),vec3(.75,.13,.10),.25+.75*A+act*.4);
  p.y-=sq.w+.04; p.y=(p.y+.85)/sq.y-.85; p.x/=sq.x; p.x-=lean.x*(p.y+.85)*.75; 
  float gl=length((p-vec2(0.,.15))/vec2(1.05,1.35)); c=lit(c,vec3(1.,.30,.07)*exp(-gl*gl*2.6)*(.34+.16*M+.25*act)*(.92+.08*sin(t*9.)*sin(t*5.7)));
  /* the great fire. every tongue has its own time */
  float H=1.55+.45*G+.18*act, w=.70; vec2 b=vec2(0.,-.25);
  float a=flame(p,b,w,H*1.08,0.,.10); float l=flame(p,b+vec2(-.36,.0),.40,1.02+.38*G,2.1,-.16-.12*A), r=flame(p,b+vec2(.36,-.02),.40,1.22+.30*G,4.4,.16+.10*A);
  float v0=smax(a,smax(l,r,.07),.10); float bk=-1.; if(A>0.){ bk=max(flame(p,b+vec2(-.20,.0),.70,1.75,5.3,-.26),flame(p,b+vec2(.20,.0),.70,2.05,1.2,.24)); }
  float L=max(lick(p,vec2(-.18,1.0),.15,.95,.62,.0,-1.),max(lick(p,vec2(.22,.9),.17,1.05,.53,.45,1.),lick(p,vec2(.02,1.2),.12,.8,.71,.72,1.)));
  /* behind: dark red fire of the grown one */
  if(A>0.){ float e=cov(-bk)*A; vec3 k=mix(vec3(.62,.05,.17),vec3(.93,.18,.10),S(.0,.3,bk)); k=mix(k,vec3(.52,.04,.26),S(.9,1.9,p.y)); c=over(c,ink(k,e)); }
  float hgt=S(-.6,1.6,p.y); float e=cov(-max(v0,L)); float v1=max(v0,L*1.3);
  /* heat: how deep inside, how low. three clear tones that melt a little into each other, all from the same fire, so they always move together */
  float heat=v1*1.55+(.42-hgt*.62)+.10*(fb(vec2(p.x*2.4,p.y*1.5-t*2.4))-.5); vec3 k=mix(vec3(.80,.09,.15),vec3(.97,.26,.09),S(-.10,.12,heat)); k=mix(k,vec3(1.,.52,.10),S(.22,.34,heat)); k=mix(k,vec3(1.,.79,.24),S(.50,.62,heat)); k=mix(k,vec3(1.,.95,.70),S(.78,1.02,heat)); 
  k=mix(k,k*vec3(.86,.38,.62),S(.8,1.9,p.y)*.75); k+=vec3(1.,.55,.18)*S(.055,.0,v1)*.30; c=over(c,ink(k,e));
  /* young: a calm bright belly so the face can be read */
  vec2 fp=vec2(0.,-.22); float bel=ell(p-vec2(0.,-.30),vec2(.52,.50)); c.rgb=mix(c.rgb,vec3(1.,.90,.55)*c.a,S(.10,-.22,bel)*(1.-A)*.9);
  /* awake: the fire has burnt a dark heart into itself */
  if(A>0.){ float wob=.018*sin(atan(p.y+.27,p.x)*5.+t*2.2); float d=ell(p-vec2(0.,-.27),vec2(.60,.555))+wob+.05*(1.-A)+S(-.12,.42,p.y+.27)*(.05+.42*max(0.,fb(vec2(p.x*4.6+3.,p.y*1.6-t*1.9))-.36)); vec2 q=(p-vec2(0.,-.27))/.6; float z=sqrt(max(0.,1.-dot(q,q))); vec3 n=vec3(q,z); vec3 co=mix(vec3(.17,.025,.075),vec3(.36,.06,.09),S(.2,-.9,q.y)); co+=vec3(1.,.36,.07)*pow(1.-z,2.6)*.95*(.85+.15*sin(t*3.)); co+=vec3(1.,.28,.05)*S(.1,1.05,-q.y)*.34; co+=vec3(1.,.62,.25)*pow(max(0.,dot(n,normalize(vec3(-.55,.75,.35)))),9.)*.32;
    /* veins of fire, few, breathing */ vec2 cr=q*2.0+3.7; float ed=1.; { vec2 i=floor(cr); float d1=9.,d2=9.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(float(x),float(y)); vec2 o=g+vec2(h2(i+g),h2(i+g+17.))*.8-fract(cr); float D=dot(o,o); if(D<d1){d2=d1;d1=D;}else if(D<d2)d2=D; } ed=sqrt(d2)-sqrt(d1); } float ve=S(.085,.0,ed)*S(.55,.95,length(q))*M; co+=vec3(1.,.46,.10)*ve*(.8+.35*sin(t*3.1+q.x*3.)+act*.6); co+=vec3(1.,.8,.4)*S(.03,0.,ed)*ve;
    c=over(c,ink(co,cov(d)*A)); c=lit(c,vec3(1.,.45,.1)*exp(-abs(d)*26.)*.45*A);
  }
  c=face(c,p,fp+vec2(0.,-.02+.0*A),mix(.98,1.02,M),A,vec3(.26,.03,.07),vec3(1.,.80,.30),vec3(1.,.36,.08));
  /* sparks: born at the edge, swirl up, die */
  for(int i=0;i<7;i++){ float g=float(i), sp=.34+.3*h1(g+3.), u=fract(t*sp+h1(g)); if(g>2.5+4.*A) continue; vec2 o=vec2((h1(g+floor(t*sp+h1(g))*7.)-.5)*1.5,-.35)+vec2(.16*sin(u*6.+g*2.)+wind.x*.5*u,u*2.2); vec2 q=(p-o)*rot(.6*sin(u*7.+g)); float s=(.022+.026*h1(g+9.))*S(0.,.1,u)*(1.-u); float d=length(q*vec2(1.5,.8))-s; c=lit(c,vec3(1.,.62,.2)*cov(d)+vec3(1.,.34,.06)*exp(-max(d,0.)*30.)*.45*S(0.,.1,u)*(1.-u)); }
  return c; }` };
