// A small WebGL2 renderer: one vertex stream, batched sprites, a living-fire shader, a sky
// shader and a soft bloom. Colours are premultiplied, so glow (additive) and paint (normal)
// can share a batch: additive simply writes alpha 0.

const VS = `#version 300 es
layout(location=0) in vec2 aPos; layout(location=1) in vec2 aUv; layout(location=2) in vec4 aCol; layout(location=3) in vec4 aFx;
uniform vec4 uCam; // scale xy, offset xy
out vec2 vUv; out vec4 vCol; out vec4 vFx;
void main(){ vUv=aUv; vCol=aCol; vFx=aFx; gl_Position=vec4(aPos*uCam.xy+uCam.zw,0.,1.); }`;

const FS_SPRITE = `#version 300 es
precision mediump float; in vec2 vUv; in vec4 vCol; in vec4 vFx; uniform sampler2D uTex; out vec4 o;
void main(){ vec4 t=texture(uTex,vUv); float l=dot(t.rgb,vec3(.3,.59,.11));
t.rgb=mix(t.rgb,vec3(l),vFx.y); t.rgb=mix(t.rgb,vec3(t.a),vFx.x); o=t*vCol; }`;

// Fire. mode (vFx.z): 0 = standing flame, 1 = ribbon of flame, 2 = round fireball.
const FS_FIRE = `#version 300 es
precision highp float; in vec2 vUv; in vec4 vCol; in vec4 vFx; uniform sampler2D uTex; uniform float uTime; out vec4 o;
float n(vec2 p){ return texture(uTex,p).r; }
vec3 ramp(float i, float hot){
  vec3 c=mix(vec3(.35,.02,.03),vec3(.95,.20,.04),smoothstep(.0,.35,i));
  c=mix(c,vec3(1.,.55,.10),smoothstep(.25,.6,i)); c=mix(c,vec3(1.,.86,.42),smoothstep(.5,.85,i));
  return mix(c,vec3(1.,.97,.86),smoothstep(.75,1.05,i+hot*.35)); }
void main(){
  float seed=vFx.x*17., t=uTime, hot=vFx.y; float i=0.;
  if(vFx.z<.25){
    vec2 p=vec2(vUv.x*2.-1.,1.-vUv.y);
    float sway=(n(vec2(seed*.13,t*.22))-.5)*.9*p.y*p.y; p.x-=sway;
    float w1=n(vec2(p.x*.22+seed,p.y*.28-t*.55)), w2=n(vec2(p.x*.5-seed,p.y*.6-t*1.05));
    float w=w1*.65+w2*.35;
    float prof=pow(max(p.y+.02,0.),.36)*pow(max(1.-p.y,0.),.80)*1.42;
    float d=prof-abs(p.x)*(.92)+ (w-.5)*(.30+p.y*1.15);
    i=smoothstep(.0,1.02,d)*(1.10-p.y*.42); i*=smoothstep(0.,.08,p.y);
  } else if(vFx.z<.75){
    float u=vUv.x, v=vUv.y*2.-1.;
    float a=n(vec2(u*.55-t*.62+seed,v*.16+seed)), b=n(vec2(u*1.2-t*1.1-seed,v*.4));
    float w=a*.6+b*.4;
    float edge=1.-abs(v); float d=edge*(1.08-u*.62)+(w-.55)*(.30+u*1.35)-u*.12;
    i=smoothstep(.02,1.0,d)*(1.02-u*.52); i*=smoothstep(1.,.86,u)*smoothstep(0.,.04,u);
  } else {
    vec2 p=vUv*2.-1.; float r=length(p); float a=atan(p.y,p.x);
    float w=n(vec2(a*.318+seed,r*.5-t*.5))*.6+n(vec2(a*.637-seed,r*.9-t*.9))*.4;
    float d=1.-r+(w-.5)*.75; i=smoothstep(.12,.95,d)*1.1; i*=smoothstep(1.,.75,r);
  }
  vec3 c=ramp(i,hot)*mix(vec3(1.),vec3(1.05,1.02,1.),hot);
  float m=smoothstep(0.,.25,i);
  o=vec4(c*m*vCol.rgb,m*vCol.a*(vFx.z>.75?.8:.55)); o.rgb*=min(1.,i*1.6+.15);
}`;

const FS_SKY = `#version 300 es
precision highp float; in vec2 vUv; in vec4 vCol; in vec4 vFx; uniform sampler2D uTex; uniform float uTime;
uniform vec4 uSky; // warmth, aurora, star brightness, aspect
uniform vec4 uMoon; // x,y (uv), radius, glow
uniform vec2 uPan; out vec4 o;
float n(vec2 p){ return texture(uTex,p).r; }
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
void main(){
  vec2 uv=vUv; float y=uv.y; float warm=uSky.x;
  vec3 top=mix(vec3(.035,.055,.145),vec3(.050,.050,.170),warm);
  vec3 mid=mix(vec3(.085,.135,.285),vec3(.150,.125,.330),warm);
  vec3 low=mix(vec3(.205,.300,.470),vec3(.480,.285,.400),warm);
  vec3 c=mix(top,mid,smoothstep(0.,.55,y)); c=mix(c,low,smoothstep(.45,1.05,y));
  vec2 p=(uv+uPan)*vec2(uSky.w,1.);
  // stars, two sizes
  for(int k=0;k<2;k++){ float s=k==0?34.:17.; vec2 g=p*s+float(k)*7.3, id=floor(g), f=fract(g)-.5; float r=h(id+float(k)*31.);
    if(r>.80){ vec2 off=vec2(h(id+3.1),h(id+9.7))-.5; float d=length(f-off*.7); float tw=.62+.38*sin(uTime*(1.+r*3.)+r*80.);
      float st=smoothstep(k==0?.085:.075,0.,d)*tw*(k==0?.55:.95); c+=st*mix(vec3(.72,.84,1.),vec3(1.,.90,.72),h(id+5.))*uSky.z*smoothstep(1.,.35,y); } }
  // aurora
  if(uSky.y>.005){ float x=p.x*.55; float w=n(vec2(x*.35+uTime*.008,.2))*.5+n(vec2(x*.9-uTime*.012,.6))*.18;
    float yy=.60-w*.46-y; float curtain=smoothstep(0.,.05,yy)*exp(-yy*4.6);
    float rays=.45+.75*n(vec2(x*2.4+w*1.3,uTime*.012+.3)); float a=curtain*rays*uSky.y;
    vec3 ac=mix(vec3(.18,.85,.62),vec3(.55,.35,.95),smoothstep(0.,.32,yy)); ac=mix(ac,mix(vec3(1.,.46,.30),vec3(.62,.20,.92),smoothstep(0.,.26,yy)),warm*.72);
    c+=ac*a*.85; }
  // moon
  if(uMoon.z>0.){ vec2 m=(uv-uMoon.xy)*vec2(uSky.w,1.); float d=length(m)/uMoon.z; float disc=smoothstep(1.02,.97,d);
    float cr=n(m*.9/uMoon.z*.35+.37)*.6+n(m/uMoon.z*.9+.1)*.4; vec3 mc=mix(vec3(.80,.86,.98),vec3(1.,.955,.86),.55+.3*warm)*(1.02-.24*smoothstep(.45,.75,cr)); mc*=1.-.18*smoothstep(.2,1.,d);
    c=mix(c,mc,disc); c+=vec3(.55,.66,.95)*uMoon.w*(exp(-d*.95)*.38+exp(-d*.33)*.16)*(1.-disc); }
  c+=(h(uv*913.+uTime*.01)-.5)/160.; o=vec4(c,1.)*vCol.a; }`;

const FS_DOWN = `#version 300 es
precision mediump float; in vec2 vUv; uniform sampler2D uTex; uniform vec2 uPx; uniform float uCut; out vec4 o;
void main(){ vec3 c=texture(uTex,vUv).rgb*4.; c+=texture(uTex,vUv+uPx).rgb+texture(uTex,vUv-uPx).rgb+texture(uTex,vUv+vec2(uPx.x,-uPx.y)).rgb+texture(uTex,vUv+vec2(-uPx.x,uPx.y)).rgb; c/=8.;
 if(uCut>0.){ float m=max(c.r,max(c.g,c.b)); float warm=clamp((c.r-c.b)*1.4,0.,1.); float k=smoothstep(uCut-.10*warm,1.04,m); c*=k*(.10+.90*warm); } o=vec4(c,1.); }`;
const FS_UP = `#version 300 es
precision mediump float; in vec2 vUv; uniform sampler2D uTex; uniform vec2 uPx; out vec4 o;
void main(){ vec3 c=vec3(0.); c+=texture(uTex,vUv+vec2(-uPx.x*2.,0.)).rgb+texture(uTex,vUv+vec2(uPx.x*2.,0.)).rgb+texture(uTex,vUv+vec2(0.,uPx.y*2.)).rgb+texture(uTex,vUv+vec2(0.,-uPx.y*2.)).rgb;
 c+=(texture(uTex,vUv+uPx).rgb+texture(uTex,vUv-uPx).rgb+texture(uTex,vUv+vec2(uPx.x,-uPx.y)).rgb+texture(uTex,vUv+vec2(-uPx.x,uPx.y)).rgb)*2.; o=vec4(c/12.,1.); }`;
const FS_FINAL = `#version 300 es
precision highp float; in vec2 vUv; uniform sampler2D uTex; uniform sampler2D uBloom; uniform vec4 uPost; // bloom, vignette, frost, white
uniform float uTime; out vec4 o;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){ vec3 c=texture(uTex,vUv).rgb; vec3 b=texture(uBloom,vUv).rgb; c+=b*uPost.x;
 vec2 q=vUv-.5; float v=dot(q,q); c*=1.-v*uPost.y;
 c=mix(c,c*vec3(.86,.95,1.10)+vec3(.0,.012,.03),uPost.z);
 c+=vec3(1.,.62,.26)*uPost.w*.55*(1.-v*1.2); c=mix(c,vec3(1.,.93,.78),uPost.w*uPost.w*.8); c+=(h(vUv*vec2(1231.,977.)+fract(uTime))-.5)/200.; o=vec4(c,1.); }`;

const MAXV = 65532;

export class GL {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('no-webgl2');
    this.gl = gl;
    this.time = 0;
    this.buf = new ArrayBuffer(MAXV * 24);
    this.f = new Float32Array(this.buf);
    this.u = new Uint32Array(this.buf);
    this.nv = 0;
    this.cmds = [];
    this.cmd = null;
    this.cam = [1, 1, 0, 0];
    this.sky = { warmth: 0, aurora: 0, stars: 1, moon: [0.75, 0.2, 0.06, 1], pan: [0, 0] };
    this.post = { bloom: 0.9, vignette: 0.55, frost: 0, white: 0 };
    this.bloomOn = true;
    this.w = this.h = 1;
    this.init();
  }

  init() {
    const gl = this.gl;
    const sh = (type, src) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const prog = (fs) => {
      const p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
      const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
      for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
      return { p, u };
    };
    this.pSprite = prog(FS_SPRITE); this.pFire = prog(FS_FIRE); this.pSky = prog(FS_SKY);
    this.pDown = prog(FS_DOWN); this.pUp = prog(FS_UP); this.pFinal = prog(FS_FINAL);
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    this.vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, this.buf.byteLength, gl.DYNAMIC_DRAW);
    const idx = new Uint16Array((MAXV / 4) * 6);
    for (let i = 0, v = 0; i < idx.length; i += 6, v += 4) { idx[i] = v; idx[i + 1] = v + 1; idx[i + 2] = v + 2; idx[i + 3] = v + 2; idx[i + 4] = v + 1; idx[i + 5] = v + 3; }
    this.ibo = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 8);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 24, 16);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 24, 20);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    this.noise = this.makeNoise();
    this.fbos = [];
  }

  makeNoise() { // tileable value noise, four octaves
    const N = 256, a = new Float32Array(N * N);
    let s = 1234567;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let o = 0, cells = 8, amp = 1; o < 4; o++, cells *= 2, amp *= 0.5) {
      const g = Float32Array.from({ length: cells * cells }, r);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const fx = (x / N) * cells, fy = (y / N) * cells, x0 = fx | 0, y0 = fy | 0, x1 = (x0 + 1) % cells, y1 = (y0 + 1) % cells;
        let u = fx - x0, v = fy - y0; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
        const t = g[y0 * cells + x0] * (1 - u) + g[y0 * cells + x1] * u, b = g[y1 * cells + x0] * (1 - u) + g[y1 * cells + x1] * u;
        a[y * N + x] += (t * (1 - v) + b * v) * amp;
      }
    }
    let lo = 9, hi = -9; for (const v of a) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    const d = new Uint8Array(N * N * 4);
    for (let i = 0; i < N * N; i++) { const v = ((a[i] - lo) / (hi - lo)) * 255; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return t;
  }

  texture(source, mip = true) {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  freeTexture(t) { if (t) this.gl.deleteTexture(t); }

  resize(w, h) { // in device pixels
    w = Math.max(2, w | 0); h = Math.max(2, h | 0);
    if (w === this.w && h === this.h && this.fbos.length) return;
    this.w = w; this.h = h;
    this.canvas.width = w; this.canvas.height = h;
    const gl = this.gl;
    for (const f of this.fbos) { gl.deleteFramebuffer(f.fb); gl.deleteTexture(f.t); }
    this.fbos = [];
    let ww = w, hh = h;
    for (let i = 0; i < 6; i++) {
      const t = gl.createTexture(), fb = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, ww, hh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      this.fbos.push({ fb, t, w: ww, h: hh });
      ww = Math.max(2, ww >> 1); hh = Math.max(2, hh >> 1);
    }
  }

  // ── batching ──────────────────────────────────────────────────────────────
  // World units map to the screen as px = world * k + offset (device pixels, y down).
  camera(k, ox, oy) { this.cam = [(2 * k) / this.w, (-2 * k) / this.h, (2 * ox) / this.w - 1, 1 - (2 * oy) / this.h]; this.k = k; this.ox = ox; this.oy = oy; this.cmd = null; }
  begin() { this.nv = 0; this.cmds.length = 0; this.cmd = null; }
  use(prog, tex) {
    const c = this.cmd;
    if (c && c.prog === prog && c.tex === tex) return;
    this.cmds.push((this.cmd = { prog, tex, start: this.nv, count: 0, cam: this.cam }));
  }
  put(x, y, u, v, c, fx) { const i = this.nv * 6; this.f[i] = x; this.f[i + 1] = y; this.f[i + 2] = u; this.f[i + 3] = v; this.u[i + 4] = c; this.u[i + 5] = fx; this.nv++; }
  room(n) { return this.nv + n <= MAXV; }

  static col(r, g, b, a, add = 0) {
    const m = a > 1 ? 1 : a < 0 ? 0 : a, q = (v) => { v = v * m * 255; return v > 255 ? 255 : v < 0 ? 0 : v | 0; };
    return ((m * (1 - add) * 255) << 24 | q(b) << 16 | q(g) << 8 | q(r)) >>> 0;
  }
  static fx(a, b = 0, c = 0, d = 0) { const q = (v) => (v < 0 ? 0 : v > 1 ? 255 : (v * 255) | 0); return (q(d) << 24 | q(c) << 16 | q(b) << 8 | q(a)) >>> 0; }

  // Sprite drawn at x,y with its anchor there. w,h scale the sprite's natural size.
  spr(s, x, y, sx = 1, sy = sx, rot = 0, col = 0xffffffff, fx = 0) {
    if (!s || !this.room(4)) return;
    this.use(this.pSprite, s.tex);
    const x0 = -s.ax * s.w * sx, x1 = (1 - s.ax) * s.w * sx, y0 = -s.ay * s.h * sy, y1 = (1 - s.ay) * s.h * sy;
    if (rot) {
      const c = Math.cos(rot), n = Math.sin(rot);
      this.put(x + x0 * c - y0 * n, y + x0 * n + y0 * c, s.u0, s.v0, col, fx);
      this.put(x + x1 * c - y0 * n, y + x1 * n + y0 * c, s.u1, s.v0, col, fx);
      this.put(x + x0 * c - y1 * n, y + x0 * n + y1 * c, s.u0, s.v1, col, fx);
      this.put(x + x1 * c - y1 * n, y + x1 * n + y1 * c, s.u1, s.v1, col, fx);
    } else {
      this.put(x + x0, y + y0, s.u0, s.v0, col, fx); this.put(x + x1, y + y0, s.u1, s.v0, col, fx);
      this.put(x + x0, y + y1, s.u0, s.v1, col, fx); this.put(x + x1, y + y1, s.u1, s.v1, col, fx);
    }
    this.cmd.count += 6;
  }
  // Free quad: four corners in order TL, TR, BL, BR with colours.
  quad(s, p, c0, c1 = c0, c2 = c0, c3 = c1, fx = 0) {
    if (!this.room(4)) return;
    this.use(this.pSprite, s.tex);
    this.put(p[0], p[1], s.u0, s.v0, c0, fx); this.put(p[2], p[3], s.u1, s.v0, c1, fx);
    this.put(p[4], p[5], s.u0, s.v1, c2, fx); this.put(p[6], p[7], s.u1, s.v1, c3, fx);
    this.cmd.count += 6;
  }
  // Strip along a list of points {x,y,w}: used for feathers, ribbons and trails.
  strip(s, pts, colAt, fx = 0, fire = false) {
    const n = pts.length; if (n < 2 || !this.room((n - 1) * 4)) return;
    if (fire) this.use(this.pFire, this.noise); else this.use(this.pSprite, s.tex);
    const u0 = fire ? 0 : s.u0, u1 = fire ? 1 : s.u1, v0 = fire ? 0 : s.v0, v1 = fire ? 1 : s.v1;
    let px = 0, py = 0, qx = 0, qy = 0, pc = 0, pu = 0;
    for (let i = 0; i < n; i++) {
      const a = pts[i > 0 ? i - 1 : 0], b = pts[i < n - 1 ? i + 1 : n - 1];
      let dx = b.x - a.x, dy = b.y - a.y; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const w = pts[i].w, x1 = pts[i].x + dy * w, y1 = pts[i].y - dx * w, x2 = pts[i].x - dy * w, y2 = pts[i].y + dx * w;
      const t = i / (n - 1), c = typeof colAt === 'function' ? colAt(t) : colAt, u = u0 + (u1 - u0) * t;
      if (i) { this.put(px, py, pu, v0, pc, fx); this.put(x1, y1, u, v0, c, fx); this.put(qx, qy, pu, v1, pc, fx); this.put(x2, y2, u, v1, c, fx); this.cmd.count += 6; }
      px = x1; py = y1; qx = x2; qy = y2; pc = c; pu = u;
    }
  }
  // Living flame, base at x,y.
  flame(x, y, w, h, seed, alpha = 1, hot = 0.3, rot = 0, tint = null) {
    if (!this.room(4)) return;
    this.use(this.pFire, this.noise);
    const c = tint ? GL.col(tint[0], tint[1], tint[2], alpha, 0.6) : GL.col(1, 1, 1, alpha, 0.6), fx = GL.fx(seed % 1, hot, 0, 0), k = Math.cos(rot), n = Math.sin(rot), hw = w / 2;
    this.put(x - hw * k + h * n, y - hw * n - h * k, 0, 0, c, fx); this.put(x + hw * k + h * n, y + hw * n - h * k, 1, 0, c, fx);
    this.put(x - hw * k, y - hw * n, 0, 1, c, fx); this.put(x + hw * k, y + hw * n, 1, 1, c, fx);
    this.cmd.count += 6;
  }
  fireball(x, y, r, seed, alpha = 1, hot = 0.3, tint = null) {
    if (!this.room(4)) return;
    this.use(this.pFire, this.noise);
    const c = tint ? GL.col(tint[0], tint[1], tint[2], alpha, 0.35) : GL.col(1, 1, 1, alpha, 0.6), fx = GL.fx(seed % 1, hot, 1, 0);
    this.put(x - r, y - r, 0, 0, c, fx); this.put(x + r, y - r, 1, 0, c, fx); this.put(x - r, y + r, 0, 1, c, fx); this.put(x + r, y + r, 1, 1, c, fx);
    this.cmd.count += 6;
  }
  drawSky(alpha = 1) {
    this.use(this.pSky, this.noise); this.cmd = null;
    const cmd = this.cmds[this.cmds.length - 1], c = GL.col(1, 1, 1, alpha);
    cmd.cam = [1, 1, 0, 0];
    this.put(-1, 1, 0, 0, c, 0); this.put(1, 1, 1, 0, c, 0); this.put(-1, -1, 0, 1, c, 0); this.put(1, -1, 1, 1, c, 0);
    cmd.count = 6; cmd.sky = { ...this.sky, moon: [...this.sky.moon], pan: [...this.sky.pan] };
  }

  end() {
    const gl = this.gl;
    if (gl.isContextLost()) return;
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Uint8Array(this.buf, 0, this.nv * 24));
    const main = this.fbos[0];
    gl.bindFramebuffer(gl.FRAMEBUFFER, main.fb); gl.viewport(0, 0, main.w, main.h);
    gl.clearColor(0.05, 0.07, 0.16, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.activeTexture(gl.TEXTURE0);
    let prog = null;
    for (const c of this.cmds) {
      if (!c.count) continue;
      if (c.prog !== prog) { prog = c.prog; gl.useProgram(prog.p); if (prog.u.uTex) gl.uniform1i(prog.u.uTex, 0); if (prog.u.uTime) gl.uniform1f(prog.u.uTime, this.time % 1000); }
      gl.uniform4fv(prog.u.uCam, c.cam);
      if (c.sky) { const s = c.sky; gl.uniform4f(prog.u.uSky, s.warmth, s.aurora, s.stars, this.w / this.h); gl.uniform4fv(prog.u.uMoon, s.moon); gl.uniform2fv(prog.u.uPan, s.pan); }
      gl.bindTexture(gl.TEXTURE_2D, c.tex);
      gl.drawElements(gl.TRIANGLES, c.count, gl.UNSIGNED_SHORT, (c.start / 4) * 6 * 2);
    }
    gl.disable(gl.BLEND);
    // full-screen passes reuse four vertices at the front of the buffer
    this.nv = 0; const w = 0xffffffff;
    this.put(-1, 1, 0, 1, w, 0); this.put(1, 1, 1, 1, w, 0); this.put(-1, -1, 0, 0, w, 0); this.put(1, -1, 1, 0, w, 0);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Uint8Array(this.buf, 0, 96));
    const pass = (p, src, dst, px) => {
      gl.useProgram(p.p); gl.uniform4f(p.u.uCam, 1, 1, 0, 0); gl.uniform1i(p.u.uTex, 0); gl.uniform2f(p.u.uPx, px / src.w, px / src.h);
      gl.bindTexture(gl.TEXTURE_2D, src.t); gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb); gl.viewport(0, 0, dst.w, dst.h); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
    };
    const F = this.fbos;
    if (this.bloomOn) {
      for (let i = 0; i < 5; i++) { gl.useProgram(this.pDown.p); gl.uniform1f(this.pDown.u.uCut, i === 0 ? 0.86 : 0); pass(this.pDown, F[i], F[i + 1], 1); }
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      for (let i = 5; i > 1; i--) pass(this.pUp, F[i], F[i - 1], 0.75);
      gl.disable(gl.BLEND);
    }
    const p = this.pFinal; gl.useProgram(p.p); gl.uniform4f(p.u.uCam, 1, 1, 0, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, F[1].t); gl.uniform1i(p.u.uBloom, 1);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, F[0].t); gl.uniform1i(p.u.uTex, 0);
    gl.uniform4f(p.u.uPost, this.bloomOn ? this.post.bloom * 0.36 : 0, this.post.vignette, this.post.frost, this.post.white); gl.uniform1f(p.u.uTime, this.time % 100);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.w, this.h); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
  }
}

// Packs hand-painted sprites into one texture. Paint functions draw around 0,0 in sprite units.
export class Atlas {
  constructor(glx, size, res = 1) {
    this.glx = glx; this.size = size; this.res = res;
    this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = size;
    this.ctx = this.cv.getContext('2d'); this.x = 4; this.y = 4; this.row = 0; this.map = {}; this.tex = { t: null };
  }
  add(name, w, h, paint, o = {}) {
    const res = o.res || this.res, W = Math.ceil(w * res), H = Math.ceil(h * res), pad = 6;
    if (this.x + W + pad > this.size) { this.x = 4; this.y += this.row + pad; this.row = 0; }
    if (this.y + H > this.size) { console.warn('atlas full at', name); return null; }
    const ax = o.ax ?? 0.5, ay = o.ay ?? 0.5, c = this.ctx;
    c.save(); c.beginPath(); c.rect(this.x, this.y, W, H); c.clip();
    c.translate(this.x + ax * W, this.y + ay * H); c.scale(res, res); c.lineCap = c.lineJoin = 'round';
    paint(c); c.restore();
    const s = { name, w, h, ax, ay, tex: null, px: this.x, py: this.y, pw: W, ph: H, u0: this.x / this.size, v0: this.y / this.size, u1: (this.x + W) / this.size, v1: (this.y + H) / this.size };
    this.map[name] = s; this.x += W + pad; this.row = Math.max(this.row, H);
    return s;
  }
  upload() { const t = this.glx.texture(this.cv); for (const k in this.map) this.map[k].tex = t; return this.map; }
  icon(name, size = 96) {
    const s = this.map[name], c = document.createElement('canvas'); c.width = c.height = size;
    const k = Math.min(size / s.pw, size / s.ph), x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
    x.drawImage(this.cv, s.px, s.py, s.pw, s.ph, (size - s.pw * k) / 2, (size - s.ph * k) / 2, s.pw * k, s.ph * k);
    return c.toDataURL();
  }
  free() { this.cv.width = this.cv.height = 1; this.cv = this.ctx = null; }
}
