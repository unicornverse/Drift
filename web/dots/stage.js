/* Living characters. Every picture is worked out anew by the graphics chip, so nothing is bent, faded or stepped: it flows.
   GLSL units: x right, y UP, the body is a circle of about 0.8 round 0,0, it floats over y = -1. The square shown is x -1.9..1.9, y -1.3..2.5.
   A character is one function  vec4 being(vec2 p)  that gives premultiplied colour. */
const LIB = `precision highp float; varying vec2 v; uniform float t, form, act, px, dark; uniform vec2 lean, wind, look; uniform vec4 sq; uniform vec4 eye, mou; uniform float seed, tilt, skin, glowEye;
/* lean: how the body tips, wind: how the soft tips trail (slower), sq: x,y stretch, z wobble, w hover; eye: open, tilt, size, happy; mou: smile, open, wide, tremble */
#define S(a,b,x) smoothstep(a,b,x)
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return ns(p)*.62+ns(mat2(1.6,1.2,-1.2,1.6)*p+7.1)*.38; }
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float smax(float a,float b,float k){ return -smin(-a,-b,k); }
float ell(vec2 p, vec2 r){ float k0=length(p/r), k1=length(p/(r*r)); return k0*(k0-1.)/max(k1,1e-4); }
float seg(vec2 p, vec2 a, vec2 b){ vec2 q=p-a, d=b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.)); }
float cov(float d){ return clamp(.5-d/px,0.,1.); } /* inside of a distance, one pixel soft */
vec4 over(vec4 a, vec4 b){ return b+a*(1.-b.a); } /* b on top of a */
vec4 ink(vec3 c, float a){ return vec4(c*a,a); }
vec4 lit(vec4 c, vec3 l){ c.rgb+=l; c.a=clamp(max(c.a,max(l.r,max(l.g,l.b))*.85),0.,1.); return c; } /* light over everything */
/* ---- the face. at: middle, s: size. k 0: dark shiny eyes (young), 1: eyes of light (awake) */
float eyeD(vec2 q, float side){ float o=eye.x, w=.150*eye.z, h=.205*eye.z*mix(1.,.86,form/3.); q.x*=side; /* q.x grows to the outside */
  float aw=S(1.3,2.,form); float hard=min(1.,tilt*3.4); w*=1.+aw*.32*hard; h*=1.-aw*.22*hard; float d=ell(q,vec2(w,max(h*o,.026)));
  float lidT=q.y-(h*(1.-aw*min(.42,tilt*1.4))*o)-(q.x*(eye.y+aw*tilt)*.95)*min(1.,o*1.6); d=smax(d,lidT,.05); /* the lid cuts it: angry is low inside */
  float arc=abs(length(q-vec2(0.,-.055))-.125*eye.z)-.034; arc=smax(arc,-q.y-.035,.03); return mix(d,arc,eye.w); }
vec4 face(vec4 c, vec2 p, vec2 at, float s, float k, vec3 deep, vec3 hot, vec3 glow){ k=max(k,glowEye); if(glowEye>.5){ hot=mix(hot,vec3(1.),.55); } vec2 q=(p-at)/s-look*vec2(.075,.055); q.x+=mou.w*.012*sin(t*61.); float z=s; float sd=q.x<0.?-1.:1.; vec2 e=vec2(abs(q.x)-.285,q.y); float d=eyeD(vec2(e.x*sd,e.y),sd)*z;
  float sm=mou.x, wd=.10+.07*mou.z, my=-.285; vec2 m=vec2(q.x,q.y-my); float bow=sm*(1.-pow(min(abs(m.x)/wd,1.),2.))*-.06+sm*.03; float md=max(abs(m.y-bow)-.021,abs(m.x)-wd)*z; md=length(vec2(max(abs(m.x)-wd,0.),m.y-bow))*z-.021*z;
  float ov=ell(m-vec2(0.,-.03*step(0.,sm)),vec2(wd*.92,.02+.115*mou.y)); ov=smax(ov,(m.y-.035)*mix(0.,1.,S(0.,.4,sm))-.0,.02)*z; md=mix(md,ov,S(.05,.3,mou.y));
  if(k<.5){ float lu=dot(c.rgb/max(c.a,.001),vec3(.3,.55,.15)), need=S(.62,.30,lu)*c.a; vec3 pale=mix(vec3(1.),glow,.25); c=over(c,ink(pale,cov(d-.030*s)*need*.85)); c=over(c,ink(pale,cov(md-.022*s)*need*.6)); c=over(c,ink(deep,cov(d))); float in_=cov(d+.012*s)*(1.-eye.w)*S(.25,.7,eye.x); vec2 g=vec2(e.x*sd,e.y); vec3 iris=glow*S(.03,-.16,e.y)*.75; c.rgb+=iris*in_*c.a; vec2 hl=vec2(q.x-sd*.285+.052,q.y-.075*eye.x); c=over(c,ink(vec3(1.),cov((length(hl)-.052*eye.z)*s)*in_)); c=over(c,ink(vec3(1.),cov((length(hl-vec2(.10,-.14))-.022)*s)*in_*.8)); c=over(c,ink(deep,cov(md))); float ton=cov(ell(m-vec2(0.,-.085),vec2(.06,.035))*s)*S(.4,.8,mou.y); c=over(c,ink(vec3(1.,.42,.42),ton*cov(md))); }
  else { c.rgb+=glow*c.a*(exp(-max(d,0.)*13./s)*.6+exp(-max(md,0.)*20./s)*.25); vec3 w=mix(hot,vec3(1.),S(0.,-.07*s,d)); c=over(c,ink(w,cov(d))); c=over(c,ink(mix(hot,vec3(1.),.35),cov(md)*.95)); }
  return c; }
/* the pool of light it floats over: flat rings that run outwards */
vec4 pool(vec4 c, vec2 p, vec3 a, vec3 b, float k){ vec2 q=(p-vec2(0.,-1.05))/vec2(1.,.17); float r=length(q); float w=0.; for(int i=0;i<2;i++){ float u=fract(t*.32+float(i)*.5); w+=exp(-pow((r-.35-u*.95)*16.,2.))*(1.-u)*S(0.,.15,u); } float rim=exp(-pow((r-.86)*11.,2.))*.75; float fill=exp(-r*r*1.9); return lit(c,(a*(rim+w*.7)+b*fill*.55)*k); }
/* a cut stone, seen from the front: the lowest of many planes. gives height and normal */
vec4 rock(vec2 p, vec2 r, float id, float flatn){ float z=flatn; vec3 n=vec3(0.,0.,1.); p/=r; for(int i=0;i<15;i++){ float f=float(i), a, e, D; if(f<8.){ a=(f+.62*h1(id+f))*.7854; e=.10+.16*h1(id*3.1+f); D=.93+.08*h1(id+f*5.3); } else { a=(f+.7*h1(id+f))*.8976+.3; e=.75+.55*h1(id*3.1+f*1.7); D=.93+.07*h1(id+f*5.3); } vec3 m=normalize(vec3(cos(a),sin(a),e)); float zz=(D*(f<8.?length(m.xy):1.)-dot(m.xy,p))/m.z; if(zz<z){ z=zz; n=m; } } return vec4(n,z); }
`;
const VERT = 'attribute vec2 a; varying vec2 v; void main(){ v=a; gl_Position=vec4(a,0.,1.); }';
const LIVE = {}; /* key: { bg, name, glsl, soft } */
const MOODS = { calm: [1, 0, 1, 0, .55, 0, 0, 0], happy: [1, 0, 1, 1, 1, .75, .8, 0], fierce: [.82, .55, 1.04, 0, -.35, 0, .55, 0], wide: [1.2, -.05, 1.12, 0, 0, .55, -.45, 0], scared: [1.12, -.5, 1.08, 0, -.8, .16, .1, 1] };
/* a spring: x follows to; f swings a second, z how fast it calms down */
class Spring { constructor(x = 0, f = 3, z = .5) { this.x = x; this.v = 0; this.f = f; this.z = z; this.to = x; } step(dt) { const w = 6.283 * this.f; let n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; while (n--) { this.v += (w * w * (this.to - this.x) - 2 * this.z * w * this.v) * h; this.x += this.v * h; } return this.x; } }
/* one living body: feed it where it is, it gives back how it leans, trails, stretches, blinks, looks */
class Body {
  constructor(k, seed = 1) { this.k = k; this.seed = seed; this.t = seed * 7.3; const q = LIVE[k].soft; this.lx = new Spring(0, 2.6 - q * .7, .42); this.ly = new Spring(0, 2.6 - q * .7, .42); this.wx = new Spring(0, 1.7, .45); this.wy = new Spring(0, 1.4, .55); this.st = new Spring(0, 3.1 - q, .2 + (1 - q) * .3); this.wo = new Spring(0, 4.2 - q * 1.6, .1 + (1 - q) * .3); this.m = MOODS.calm.map((v, i) => new Spring(v, 5.5, .72)); this.ac = new Spring(0, 2.6, .75); this.gx = new Spring(0, 5, .8); this.gy = new Spring(0, 5, .8); this.fo = new Spring(3, 2.2, .7); this.blink = 0; this.next = 1.4; this.gaze = .8; this.vx = this.vy = 0; this.mood = 'calm'; this.power = 0; this.hop = 0; this.h = 0; this.hv = 0; this.rest = 2.2; this.idle = true; this.rnd = Math.sin(seed * 91.7) * .5 + .5; this.skin = 0; }
  r() { this.rnd = (this.rnd * 9301.13 + .4927) % 1; return this.rnd; }
  poke() { if (!this.hop) { this.hop = 1; this.ht = 0; } }
  /* a hop: gathers itself, leaps, hangs, lands with its weight, rings out */
  jump_(dt) { const q = LIVE[this.k].soft, P = LIVE[this.k].hop || .34; if (!this.hop) { if (this.idle && (this.rest -= dt) < 0) { this.rest = 3 + this.r() * 3.5; this.hop = 1; this.ht = 0; } return; } this.ht += dt; const g = 13;
    if (this.hop === 1) { this.st.to = -.13 - .15 * q; if (this.ht > .16 + .06 * q) { this.hop = 2; this.hv = Math.sqrt(2 * g * P); this.st.v += 1.5 + 2.6 * q; } } else { this.hv -= g * dt; this.h += this.hv * dt; this.st.to = Math.min(.16, Math.abs(this.hv) * .035) * (.3 + q * .7); if (this.h <= 0) { this.h = 0; this.hop = 0; this.st.v -= 1.6 + 3.4 * q; this.wo.v += 1 + 5 * q; this.land = 1; this.rest = 3 + this.r() * 3.5; } } }
  /* vx, vy: speed in bodies a second */
  step(dt, vx = 0, vy = 0) { this.t += dt; const ax = (vx - this.vx), ay = (vy - this.vy); this.vx = vx; this.vy = vy; const c = (v, m) => Math.max(-m, Math.min(m, v)), sp = Math.hypot(vx, vy);
    this.lx.to = c(vx * .055, .34); this.ly.to = c(vy * .04, .22); this.wx.to = c(-vx * .2, 1.15); this.wy.to = c(-vy * .13, .8); this.st.v += c(-ay * .35, 2.2); this.wo.v += c(Math.abs(ax) * .3, 1.4); this.st.to = c(sp * .012, .1); this.jump_(dt); if (this.power > 0) this.power -= dt; this.ac.to = this.power > 0 ? 1 : 0;
    for (const s of ['lx', 'ly', 'wx', 'wy', 'st', 'wo', 'ac', 'gx', 'gy', 'fo']) this[s].step(dt); const M = MOODS[this.power > 0 ? 'fierce' : this.mood]; this.m.forEach((s, i) => { s.to = M[i]; s.step(dt); });
    if ((this.next -= dt) < 0) { this.blink = 1e-4; this.next = this.r() < .2 ? .28 : 1.8 + this.r() * 3; } if (this.blink) { this.blink += dt / .24; if (this.blink >= 1) this.blink = 0; }
    if ((this.gaze -= dt) < 0) { this.gaze = .7 + this.r() * 2; const far = this.r() < .45 ? 0 : 1; this.gx.to = (this.r() * 2 - 1) * far; this.gy.to = (this.r() * 2 - 1) * .7 * far; } if (sp > .6) { this.gx.to = c(vx * .3, 1); this.gy.to = c(-vy * .3, 1); this.gaze = .3; } }
  uniforms() { const b = this.blink, u = b < .35 ? b / .35 : b < .5 ? 1 : (1 - b) / .5, shut = b ? 1 - Math.pow(Math.min(1, u), 1.4) : 1, m = this.m, c = v => Math.max(-.32, Math.min(.32, v)), s = c(this.st.x), br = Math.sin(this.t * 2.1) * .016;
    return { t: this.t, act: this.ac.x, form: this.fo.x, lean: [this.lx.x, this.ly.x], wind: [this.wx.x, this.wy.x], look: [this.gx.x, this.gy.x], sq: [1 - s * .6 - br, 1 + s + br, Math.max(-1, Math.min(1, this.wo.x)), Math.sin(this.t * 1.5) * .035 + this.h], eye: [m[0].x * Math.max(0, shut), m[1].x, m[2].x, Math.max(0, Math.min(1, m[3].x))], mou: [m[4].x, Math.max(0, m[5].x), m[6].x, m[7].x], seed: this.seed, skin: this.skin, glowEye: (LIVE[this.k].glow || [])[this.skin] || 0, tilt: LIVE[this.k].tilt === undefined ? .34 : LIVE[this.k].tilt }; }
}
/* the painter: one hidden canvas for all */
const Paint = { gl: null, P: {}, cap: 760, start() { if (this.gl) return true; const e = this.cv = document.createElement('canvas'); e.width = e.height = 512; const gl = this.gl = e.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: false }); if (!gl) return false; const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); return true; },
  prog(k) { if (this.P[k]) return this.P[k]; const gl = this.gl, p = gl.createProgram(), sh = (ty, s) => { const o = gl.createShader(ty); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(k + ': ' + gl.getShaderInfoLog(o)); gl.attachShader(p, o); };
    sh(gl.VERTEX_SHADER, VERT); sh(gl.FRAGMENT_SHADER, LIB + LIVE[k].glsl + `
void main(){ vec2 p=vec2(v.x*1.9,.6+v.y*1.9); vec4 c=being(p); vec2 e=S(vec2(1.),vec2(.86),abs(v)); c*=e.x*e.y; /* nothing is ever cut off hard */ c.rgb+=(h2(gl_FragCoord.xy)-.5)/255.*c.a; gl_FragColor=clamp(c,0.,1.); }`); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); } return this.P[k] = { p, u }; },
  /* draws body B on the 2D canvas c; x, y: middle of the body, r: points for one unit, dpr: pixels a point */
  /* a slow phone gets fewer pixels, never fewer frames */ pace(ms) { this.ms = (this.ms || 16) * .94 + Math.min(60, ms) * .06; this.n = (this.n || 0) + 1; if (this.n > 40 && this.ms > 20 && this.cap > 300) { this.cap = Math.round(this.cap * .82); this.n = 0; this.ms = 16; } },
  draw(c, B, x, y, r, dpr = 1) { if (!this.start()) return false; const gl = this.gl, n = Math.max(16, Math.min(this.cap, Math.round(r * 3.8 * dpr))); if (this.cv.width < n) this.cv.width = this.cv.height = n; const H = this.cv.height; gl.viewport(0, 0, n, n); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, n, n); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); const { p, u } = this.prog(B.k), q = B.uniforms(); gl.useProgram(p); q.px = 3.8 / n * 1.2; for (const a in q) if (u[a]) { const w = q[a]; if (w.length === 2) gl.uniform2fv(u[a], w); else if (w.length === 4) gl.uniform4fv(u[a], w); else gl.uniform1f(u[a], w); } gl.drawArrays(gl.TRIANGLES, 0, 3); const s = r * 3.8; c.drawImage(this.cv, 0, H - n, n, n, x - s / 2, y - .6 * r - s / 2, s, s); return true; } };
