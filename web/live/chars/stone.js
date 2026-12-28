LIVE.stone = { bg: '#e0672c', name: 'Stone', soft: 0, hop: .13, tilt: .42, glsl: `
/* one hewn stone, lit from above left, with a warm light from the ground */
vec4 stone(vec4 c, vec2 p, vec2 at, vec2 r, float an, float id, float glow, float bright){ float fl=r.x>.5?.62:.86; vec2 q=p-at; if(length(q/r)>1.35) return c; q=q*rot(an); vec4 g=rock(q,r,id,fl); float sl=length(g.xy)/max(g.z,.05); float d=-g.w/max(sl,.001)*min(r.x,r.y); if(g.w>.5) d=-1.; vec3 n=g.xyz; n.xy=n.xy*rot(-an);
  float gr=fb(q*5.+id*9.)-.5, sp=S(.80,.86,ns(q*13.+id)); float L=dot(n,normalize(vec3(-.50,.72,.52))); L+=gr*.10; L=mix(L,floor(L*5.+.5)/5.,.35); vec3 k=mix(vec3(.115,.10,.19),vec3(.36,.34,.47),S(-.25,.62,L)); k=mix(k,vec3(.68,.66,.78),S(.62,1.0,L)); k*=bright; k-=sp*.05; k+=vec3(1.,.45,.12)*S(.25,1.,-n.y)*(.20+.55*glow); 
  /* worn edges: where two planes meet */ float e=.03; vec4 g2=rock(q+vec2(e,-e)*.7,r,id,fl); float ed=S(.10,.55,length(g2.xyz-g.xyz)); k+=vec3(.55,.54,.62)*ed*.26*S(-.1,.7,L+.25); 
  return over(c,ink(k,cov(d))); }
vec4 being(vec2 p){ float M=S(2.2,3.,form), A=S(1.3,2.,form), G=S(0.,1.,form); vec4 c=vec4(0.); c=pool(c,p,vec3(1.,.72,.30),vec3(.75,.30,.08),.18+.50*A+.35*act);
  float lift=act*.16+.05*A, by=sq.w*(.35+.65*A)+lift; float tilt=lean.x*1.05+.012*sin(t*1.1);
  c=lit(c,vec3(1.,.55,.15)*exp(-length((p-vec2(0.,-.4))/vec2(1.1,.95))*2.4)*(.06+.30*A+.3*act));
  /* what floats behind. each piece answers late, the small ones later */
  if(M>0.){ for(int i=0;i<3;i++){ float g=float(i); float a=g*2.1+.6; vec2 o=vec2((g-1.)*.86,.62+.24*sin(g*2.6+1.))+vec2(wind.x*(.14+.10*g),.055*sin(t*(1.1+.23*g)+g*2.)+act*.16); c=stone(c,p,o,vec2(.17-.03*g,.15-.02*g)*M,.35*sin(t*.5+g)+g-wind.x*.6,11.+g,.25,.9); } }
  vec2 b=vec2(0.,-.26+by); vec2 q=p-b; q.y=q.y/(1.+(sq.y-1.)*.35);
  vec2 R=vec2(.80,.76+.03*G); c=stone(c,q,vec2(0.),R,tilt,7.,.35*A+.4*act,1.); vec2 fq=q*rot(tilt);
  /* moss, soft on hard, on the left shoulder */ if(G>0.){ float ms=.46-fq.y-fq.x*.22-.10*fb(vec2(fq.x*5.+2.,1.))-.12*pow(abs(sin(fq.x*6.5+1.)),3.); ms=max(ms,abs(fq.x+.12)-.62); float al=cov(ms)*G*c.a*S(1.12,1.08,length(fq/R)); float mt=fb(fq*vec2(16.,20.)+wind*.3); vec3 mk=mix(vec3(.08,.30,.13),vec3(.30,.60,.16),S(-.02,-.10,ms+.05*(mt-.5))); mk=mix(mk,vec3(.58,.82,.25),S(-.10,-.19,ms+.22*(fb(fq*8.)-.5))); c.rgb=mix(c.rgb,mk*c.a,al); }
  /* awake: a dark hollow under a heavy brow, light in the cracks */
  if(A>0.){ float h=ell(fq-vec2(0.,-.03),vec2(.55,.21)); h=smax(h,fq.y-.075+abs(fq.x)*.16-.05*mou.z-.12*(eye.x-1.),.04); c.rgb=mix(c.rgb,vec3(.055,.03,.075)*c.a,cov(h)*A*.96); c.rgb+=vec3(1.,.50,.12)*c.a*exp(-abs(h)*42.)*.20*A;
    float cr=9.; vec2 a0=vec2(.30,.62), a1=vec2(.17,.40), a2=vec2(.30,.27), a3=vec2(.24,.13); cr=min(seg(fq,a0,a1),min(seg(fq,a1,a2),seg(fq,a2,a3))); fq+=.0; cr+=.012*(ns(fq*26.)-.5); cr=min(cr,min(seg(fq,vec2(-.62,-.22),vec2(-.44,-.30)),seg(fq,vec2(-.44,-.30),vec2(-.40,-.50)))); cr=min(cr,min(seg(fq,vec2(.60,-.18),vec2(.45,-.33)),seg(fq,vec2(.45,-.33),vec2(.22,-.45)))); float th=.010*M+.004+.004*sin(fq.y*9.), pu=.75+.25*sin(t*2.2)+.6*act; c.rgb=mix(c.rgb,vec3(.10,.03,.05)*c.a,S(th*1.9,th*1.1,cr)*A); c.rgb+=c.a*A*(vec3(1.,.56,.14)*S(th*1.3,.0,cr)*pu+vec3(1.,.45,.10)*exp(-cr*24.)*.30*pu); }
  c=face(c,fq,vec2(0.,-.12+.07*A),1.02,A,vec3(.09,.06,.16),vec3(1.,.83,.35),vec3(1.,.48,.10));
  /* two great stones for fists, held by nothing, heavy: they swing after it */
  if(M>0.){ for(int i=0;i<2;i++){ float s=i==0?-1.:1.; vec2 o=vec2(s*(1.02+.06*act),-.52+.05*sin(t*1.25+s)+act*.22)+vec2(wind.x*.22,wind.y*.12); c=stone(c,p,o,vec2(.29,.26)*M,s*.2+.10*sin(t*.9+s*2.)-wind.x*.45,20.+s*3.,.45,1.06); }
    for(int i=0;i<3;i++){ float g=float(i); vec2 o=vec2((g-1.)*.52+.1,-.93+.03*sin(t*1.7+g*2.)+act*.1)+vec2(wind.x*(.10+.05*g),0.); c=stone(c,p,o,vec2(.105-.02*abs(g-1.),.075)*M,g-wind.x,31.+g,.8,.95); } }
  /* grit falls off */ for(int i=0;i<5;i++){ float g=float(i), u=fract(t*(.4+.2*h1(g))+h1(g+3.)); vec2 o=vec2((h1(g+8.)-.5)*1.2,-.72-.33*u*u+by); float d=length(p-o)-(.012+.01*h1(g))*(1.-u*.6); c=over(c,ink(vec3(.32,.28,.38),cov(d)*S(1.,.7,u)*G)); }
  return c; }` };
