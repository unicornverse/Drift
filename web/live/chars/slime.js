LIVE.slime = { bg: '#6a35c4', name: 'Slime', soft: 1, hop: .46, tilt: .04, glsl: `
float air;
float body(vec2 p){ float M=S(2.2,3.,form), G=S(0.,1.,form); float y=p.y+.98; 
  float top=1.36+.20*G; float d=ell(vec2(p.x,p.y+.98-.56*top),vec2(.72+.02*G,.56*top)); /* a dome */
  d=smin(d,ell(p-vec2(0.,-.86+.10*air),vec2((.84+.08*M+.08*sq.z)*(1.-.45*air),.17+.10*air)),.38); /* it sits in its own puddle */
  float a=atan(p.x,p.y+.35); d+=(.012+.030*abs(sq.z))*sin(a*5.+t*3.3+sq.z*3.)+.010*sin(a*9.-t*4.1);
  if(form>1.2){ float A=S(1.2,2.,form); for(int i=0;i<3;i++){ float g=float(i); float u=fract(t*(.17+.035*g)+g*.37), out_=sin(u*3.1416); float sd=i==1?1.:-1.; if(i==2) sd=.15; vec2 o=vec2(sd*(.52+.62*out_*(i==2?.3:1.))-wind.x*-.35*out_,(i==2?.45:-.35)+ (i==2?.62:.75)*out_*(.6+.4*M)+.05*sin(t*2.+g*2.)); float r=(.15-.02*g)*A*(.7+.3*M); d=smin(d,length((p-o)*vec2(1.,1.-.12*sin(t*5.+g)))-r,.20); } } /* drops leave on a thread, hang, come home */
  return d; }
vec4 being(vec2 p){ float M=S(2.2,3.,form), A=S(1.3,2.,form); vec4 c=vec4(0.); c=pool(c,p,vec3(.30,.95,.25),vec3(.10,.55,.15),.16+.42*A+.3*act);
  air=S(.05,.30,sq.w); p.y-=max(sq.w-.03,0.); float y0=p.y+1.; p.y=y0/sq.y-1.; p.x/=sq.x*(1.-.10*sq.z*S(.2,1.4,y0)+.10*sq.z*S(.7,.0,y0)); float up=max(p.y+1.,0.); p.x-=lean.x*up*.95-.0; p.x-=wind.x*.20*up*up*.6; p.x-=.035*sin(t*1.7)*up*up; 
  float d=body(p); vec2 e=vec2(.012,0.); vec2 gr=vec2(body(p+e.xy)-d,body(p+e.yx)-d)/.012; float in_=clamp(-d/.46,0.,1.); float hh=sqrt(1.-(1.-in_)*(1.-in_)); vec3 n=normalize(vec3(gr*(1.-hh*.93),hh+.05));
  c=lit(c,vec3(.25,.9,.25)*exp(-max(d,0.)*5.)*(.10+.16*A+.2*act));
  vec3 dk=mix(vec3(.03,.42,.16),vec3(.02,.24,.12),A), md=mix(vec3(.20,.78,.22),vec3(.08,.52,.17),A), li=mix(vec3(.72,1.,.36),vec3(.62,.98,.28),A);
  float thick=hh; vec3 k=mix(dk,md,S(.05,.75,thick)); /* light goes in above left, comes out below right */ float gather=S(-.5,1.,dot(normalize(vec3(.45,-.75,.35)),n))*S(.0,.55,thick); k=mix(k,li,gather*(.72-.25*A)); k+=vec3(.55,1.,.35)*pow(1.-hh,3.)*.38*S(-.2,.8,dot(gr,vec2(.5,-.85)));
  /* the light inside: slow currents */
  if(A>0.){ vec2 q=(p-vec2(.02,-.72)); float r=length(q*vec2(1.,1.15)); float an=atan(q.y,q.x); float cu=fb(vec2(an*1.2+r*5.-t*.9,r*4.-t*.5))*S(3.14,2.4,abs(an))+ .5*S(2.4,3.14,abs(an)); float gw=exp(-r*r*6.5)*(.62+.5*cu)*(1.+.12*sin(t*2.7)+act*.5); k=mix(k,vec3(.80,1.,.30),clamp(gw*A*.95,0.,1.)); k+=vec3(.9,1.,.6)*exp(-r*r*26.)*.25*A; }
  /* bubbles wander up, wobbling, and burst at the skin */
  for(int i=0;i<6;i++){ float g=float(i), sp=.13+.09*h1(g+2.), u=fract(t*sp+h1(g+5.)); vec2 o=vec2((h1(g)-.5)*.95+.05*sin(t*2.2+g*2.),-.88+1.45*u); float r=(.035+.035*h1(g+7.))*S(0.,.12,u)*(1.+.12*sin(t*6.+g)); float D=body(o); r*=S(-.03,-.14,D); vec2 q=p-o; float l=length(q); float rg=S(.018,.0,abs(l-r)); k=mix(k,k*.72+vec3(.10,.25,.08),S(r,r*.4,l)*.35*step(.004,r)); k+=vec3(.75,1.,.65)*rg*.55*step(.004,r)*(.35+.65*S(-.5,1.,dot(normalize(q+1e-4),vec2(-.6,.8)))); k+=vec3(1.)*S(.012,.0,length(q-vec2(-.35,.4)*r))*step(.02,r)*.8; }
  c=over(c,ink(k,cov(d)));
  /* wet: one window of light, one small, a thin line along the edge */
  float w1=S(.018,-.012,ell(rot(.62)*(p-vec2(-.34,.12+.10*S(0.,1.,form))),vec2(.075,.22))+.02*sin(p.y*9.+t*2.)), w2=S(.012,-.01,length(p-vec2(-.47,-.24))-.036); c=over(c,ink(vec3(1.),(w1*.82+w2*.8)*cov(d+.04)));
  c.rgb+=vec3(.85,1.,.7)*c.a*S(.028,.0,abs(d+.045))*.55*S(.1,.9,dot(gr,normalize(vec2(-.6,.8))));
  c=face(c,p,vec2(.0,-.15+.07*S(0.,1.,form)),1.04,A,vec3(.02,.17,.10),vec3(.93,1.,.45),vec3(.35,.95,.15)); return c; }` };
