LIVE.mercury = { glow: [0, 1, 0], bg: '#7c2350', name: 'Mercury', soft: .85, hop: .32, tilt: .06, glsl: `
vec3 B0, B1, B2, B3; float SK1, SK2;
float cir(vec2 p, vec3 b){ return length(p-b.xy)-b.z; }
/* the shape: a round body, beads that pinch off, and the one element of looks 1 and 2 */
float body(vec2 r){ float a=atan(r.y,r.x); float wob=.010*sin(a*3.+t*2.1)+.022*sq.z*sin(a*2.+t*6.)+.008*sin(a*5.-t*3.3); return length(r)-.60-wob*.6; }
float D(vec2 q){ vec2 o=vec2(0.,-.14); vec2 r=q-o; r.x+=wind.x*.05*S(-.6,.6,r.y); float d=body(r);
  d=smin(d,cir(q,B0),.13); d=smin(d,cir(q,B1),.15); d=smin(d,cir(q,B2),.09); d=smin(d,cir(q,B3),.10);
  return d; }
vec3 env(vec3 R, float sk){ vec3 n=R+vec3(0.,0.,1.); n/=max(length(n),.001); float e=(n.y+.64-.30*(1.-n.z))*.8*(1.+1.6*pow(1.-n.z,2.)); float az=atan(n.x,n.z+.2); float hl_=.035+.025*sin(az*4.+1.)+.015*sin(az*9.+2.); float hz=S(-.006,.006,e); float hill=S(hl_+.006,hl_-.006,e)*hz;
  vec3 sky=mix(vec3(.97,.99,1.),vec3(.66,.80,1.),S(.05,.30,e)); sky=mix(sky,vec3(.16,.26,.72),S(.35,1.0,e)); sky=mix(sky,vec3(.80,.86,1.),S(.95,1.3,e)*.7);
  vec3 gr=mix(vec3(.16,.03,.10),vec3(.86,.30,.50),S(-.02,-.35,e)); gr=mix(gr,vec3(.55,.12,.30),S(-.4,-.6,e)*.5);
  float ln_=S(.07,.03,abs(abs(az)-.55))*S(.0,-.05,e); float run=fract(log(max(-e,.001))*1.6+t*1.3); gr=mix(gr,vec3(1.,.62,.78),ln_*S(.0,.12,run)*S(.45,.3,run)*.55); /* the road's pale streaks slide past below */
  sky=mix(sky,sky*vec3(.86,.9,1.),S(.3,.9,sin(az*3.+t*.35+e*4.))*S(.15,.5,e)*.6);
  vec3 k=mix(gr,sky,hz); k=mix(k,vec3(.20,.16,.42),hill); k*=1.-.8*exp(-pow(e*45.,2.)); /* the sharp dark line where sky meets ground */
  /* a window up left: the key light, with one bar across */ vec3 L=normalize(vec3(-.5,.7,.5)); float w=dot(R,L); float win=S(.90,.93,w); vec3 pr=R-L*w; vec3 ax=normalize(cross(L,vec3(0.,1.,0.))), ay=cross(ax,L); win*=1.-S(.022,.016,min(abs(dot(pr,ax)),abs(dot(pr,ay))))*.9; k=mix(k,vec3(1.),win);
  if(sk>.5&&sk<1.5){ k=k*vec3(.22,.20,.30)+vec3(.02,.015,.04); k+=vec3(.55,.55,.62)*win; }
  if(sk>1.5){ float l=dot(k,vec3(.3,.5,.2)); k=mix(vec3(.30,.07,.05),vec3(1.,.72,.25),S(.05,.75,l)); k=mix(k,vec3(1.,.97,.82),S(.80,1.,l)); k=mix(k,k*vec3(1.1,.75,.6),(1.-hz)*.5); }
  return k; }
vec3 rimk(vec2 n2, float z){ return pow(1.-z,2.2)*(vec3(.62,.30,1.)*S(-.2,.8,dot(n2,normalize(vec2(-.7,.6))))+vec3(.15,.85,1.)*S(-.2,.8,dot(n2,normalize(vec2(.8,-.5)))))*1.3; }
vec4 moon(vec4 c, vec2 q, vec3 b){ vec2 n2=(q-b.xy)/b.z; float z=sqrt(max(0.,1.-dot(n2,n2))); vec3 k=env(reflect(vec3(0.,0.,-1.),vec3(n2,z)),skin)+rimk(n2,z); float d=length(q-b.xy)-b.z; c=over(c,ink(vec3(.16,.06,.24)*.85,cov(d-.018))); return over(c,ink(k,cov(d))); }
vec4 being(vec2 p){ vec4 c=vec4(0.); p.y-=sq.w; vec2 q=p; q.y=(q.y+.75)/sq.y-.75; q.x/=sq.x; q.x-=lean.x*(q.y+.75)*.6; vec2 o=vec2(0.,-.14);
  SK1=step(.5,skin)*step(skin,1.5); SK2=step(1.5,skin);
  /* drag: beads pinch off on the trailing side and roll back in when you let go */ float m=clamp(abs(wind.x)*1.6-.05,0.,1.), s=wind.x<0.?-1.:1.;
  B0=vec3(o+.60*(.45+m*.62)*normalize(vec2(s,-.30)),.13*(1.-.2*m)); B0.y+=.02*sin(t*5.); B1=vec3(o+.60*(.45+m*m*1.25)*normalize(vec2(s,-.50)),.08); B1.y+=.03*sin(t*4.1+1.);
  /* idle: one bead is born low right, rolls round under the dot and melts back in on the left */ float u=fract(t*.15+.3), out_=S(.0,.18,u)*S(.62,.45,u); float ang=-.45-u*3.4; B2=vec3(o+vec2(cos(ang),sin(ang))*(.42+.30*out_),.075*(.6+.4*out_));
  B3=vec3(o,.0); if(SK2>.5){ float v=fract(t*.17); float hang=S(.0,.6,v); float fall=max(0.,v-.62); B3=vec3(o+vec2(.05,-.52-.16*hang-fall*fall*3.5),.10*S(.0,.25,v)*(1.-S(.85,1.,v))); }
  float d=D(q); vec2 ex=vec2(.004,0.); vec2 g=vec2(D(q+ex)-D(q-ex),D(q+ex.yx)-D(q-ex.yx)); g/=max(length(g),1e-4);
  /* how deep we are inside, in the radius of the nearest round part */ float w0=1.,w1=exp(-30.*max(cir(q,B0),0.))*S(.6,.7,length(B0.xy-o)/.6),w2=exp(-30.*max(cir(q,B1),0.))*S(.6,.75,length(B1.xy-o)/.6),w3=exp(-30.*max(cir(q,B2),0.))*S(.85,.95,length(B2.xy-o)/.6);
  float body0=body(q-o); w0=exp(-30.*max(body0,0.)); float w4=exp(-30.*max(cir(q,B3),0.))*SK2; float Rl=(w0*.6+w1*B0.z+w2*B1.z+w3*B2.z+w4*max(B3.z,.06))/(w0+w1+w2+w3+w4+1e-3); Rl=clamp(Rl,.06,.6);
  float tt=clamp(1.+d/Rl,0.,1.); vec2 n2=g*tt;
  /* ripples run over the skin: two travelling sources and waves pushed by the drag */ float T=t*(1.+act*.8); vec2 c1=o+.38*vec2(cos(T*.47),sin(T*.61)), c2=o+.40*vec2(cos(T*.33+2.5),sin(T*.29+4.));
  vec2 a1=q-c1, a2=q-c2; float l1=length(a1)+1e-3, l2=length(a2)+1e-3; float A=.085+.06*act;
  vec2 rp=A*cos(l1*30.-T*6.)*a1/l1*exp(-l1*3.)+A*.8*cos(l2*24.-T*4.7)*a2/l2*exp(-l2*3.); float dr=clamp(abs(wind.x)*1.5+abs(sq.z),0.,1.); rp.x+=.11*dr*cos(q.x*14.-q.y*3.-T*9.*(s))*S(.0,.3,tt+.2);
  n2+=rp*(1.-tt*tt*.7); float ln=length(n2); if(ln>.995) n2*=.995/ln; float z=sqrt(max(0.,1.-dot(n2,n2))); vec3 n=vec3(n2,z);
  vec3 R=reflect(vec3(0.,0.,-1.),n); vec3 k=env(R,skin); k*=1.+.9*dot(rp,normalize(vec2(-.6,.8)));
  /* edges: black chrome gets violet and cyan light, all get a soft deep edge */ float rim=pow(1.-z,2.2);
  k+=SK1*rimk(n2,z);
  vec3 deep=mix(vec3(.30,.05,.17),vec3(.16,.06,.24),SK1); deep=mix(deep,vec3(.36,.12,.03),SK2);
  k=mix(k,deep,pow(1.-z,6.)*.55*(1.-SK1*.6));
  /* black chrome: one bead of itself circles round it, behind and in front */ float oa=t*(1.1+act)+wind.x*.6; vec3 mb=vec3(o+vec2(cos(oa)*.84-wind.x*.15,-.08-sin(oa)*.36),.075*(1.+.18*sin(oa))); bool fr=sin(oa)>0.;
  if(SK1>.5&&!fr) c=moon(c,q,mb);
  c=over(c,ink(deep*.85,cov(d-.022))); c=over(c,ink(k,cov(d)));
  vec3 fd=mix(vec3(.12,.04,.12),vec3(.03,.02,.06),SK1); fd=mix(fd,vec3(.25,.07,.02),SK2); vec3 fg=mix(vec3(.35,.55,1.),vec3(.55,.35,1.),SK1); fg=mix(fg,vec3(1.,.55,.15),SK2);
  vec2 fa=o+vec2(0.,-.04); c=face(c,q,fa,.74,0.,fd,vec3(1.),fg);
  /* sly: the top lids hang low and slant, made of the same mirror */ vec2 fq=(q-fa)/.74-look*vec2(.075,.055); float sd=fq.x<0.?-1.:1.; vec2 ee=vec2((abs(fq.x)-.285),fq.y); float inE=cov(ell(ee,vec2(.150*eye.z+.025,.205*eye.z+.025))*.74); float ly=.045*eye.x+.10*ee.x-.03*sq.z; float lid0=cov(ell(ee,vec2(.150*eye.z,.205*eye.z))*.74); float lid=cov((ly-ee.y)*.74)*inE*(1.-eye.w)*S(1.15,.95,eye.x)*S(.3,.6,eye.x)*0.;
  c=over(c,ink(k,lid)); c=over(c,ink(fd,cov((abs(ee.y-ly)-.016)*.74)*inE*(1.-eye.w)*S(1.15,.95,eye.x)*S(.3,.6,eye.x)*cov(ell(ee,vec2(.150*eye.z,.205*eye.z))*.74))); c=over(c,ink(vec3(1.),cov((length(ee-vec2(-.045,-.005+.02*eye.x-.02))-.042*eye.z)*.74)*lid0*S(.3,.6,eye.x)*(1.-eye.w)*.95));
  if(SK1>.5&&fr) c=moon(c,q,mb);
  return c; }` };
