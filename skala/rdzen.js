/* Skala Wszechświata: rdzeń. Matematyka, WebGL2, kamera w drzewie świata, HDR i kompozycja. */
'use strict';
const SW = {};
const TAU = Math.PI * 2, RAD = Math.PI / 180, LY = 9.4607e15, AU = 1.495978707e11, PC = 3.0856776e16, C0 = 299792458;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) };
const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
const gauss = R => Math.sqrt(-2 * Math.log(R() || 1e-9)) * Math.cos(TAU * R());
const lin = c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
const hex = h => [1, 3, 5].map(i => lin(parseInt(h.slice(i, i + 2), 16) / 255));

const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]), norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l] },
  mix: (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)],
  sph: (lon, lat, r = 1) => [r * Math.cos(lat) * Math.cos(lon), r * Math.cos(lat) * Math.sin(lon), r * Math.sin(lat)]
};
/* mat3 kolumnami */
const M3 = {
  I: [1, 0, 0, 0, 1, 0, 0, 0, 1],
  mv: (m, v) => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]],
  mm: (a, b) => [...M3.mv(a, [b[0], b[1], b[2]]), ...M3.mv(a, [b[3], b[4], b[5]]), ...M3.mv(a, [b[6], b[7], b[8]])],
  T: m => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]],
  rx: a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, s, 0, -s, c] },
  ry: a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 1, 0, s, 0, c] },
  rz: a => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, -s, c, 0, 0, 0, 1] },
  /* obrót, który kładzie oś z na wektorze d */
  toZ: d => { d = V.norm(d); const x = V.norm(V.cross(Math.abs(d[2]) < .9 ? [0, 0, 1] : [1, 0, 0], d)), y = V.cross(d, x); return [...x, ...y, ...d] },
  q: m => {
    const t = m[0] + m[4] + m[8]; let s, q;
    if (t > 0) { s = Math.sqrt(t + 1) * 2; q = [(m[5] - m[7]) / s, (m[6] - m[2]) / s, (m[1] - m[3]) / s, s / 4] }
    else if (m[0] > m[4] && m[0] > m[8]) { s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2; q = [s / 4, (m[3] + m[1]) / s, (m[6] + m[2]) / s, (m[5] - m[7]) / s] }
    else if (m[4] > m[8]) { s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2; q = [(m[3] + m[1]) / s, s / 4, (m[7] + m[5]) / s, (m[6] - m[2]) / s] }
    else { s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2; q = [(m[6] + m[2]) / s, (m[7] + m[5]) / s, s / 4, (m[1] - m[3]) / s] }
    return q
  },
  fromQ: ([x, y, z, w]) => [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]
};
const slerp = (a, b, t) => {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; if (d < 0) { b = b.map(v => -v); d = -d }
  let k0 = 1 - t, k1 = t; if (d < .9995) { const h = Math.acos(d), s = Math.sin(h); k0 = Math.sin(k0 * h) / s; k1 = Math.sin(k1 * h) / s }
  const q = a.map((v, i) => v * k0 + b[i] * k1), l = Math.hypot(...q); return q.map(v => v / l)
};
/* macierz modelu: obrót R (mat3), skala s, przesunięcie t */
const M4 = (R, s, t) => [R[0] * s, R[1] * s, R[2] * s, 0, R[3] * s, R[4] * s, R[5] * s, 0, R[6] * s, R[7] * s, R[8] * s, 0, t[0], t[1], t[2], 1];

/* ---------- układy odniesienia: wszystko w ekliptycznym J2000 ---------- */
const EPS = 23.4392911 * RAD;
const EQ2EC = M3.rx(-EPS);
const GAL2EC = (() => { const x = V.sph(266.8395 * RAD, -5.5363 * RAD), z = V.sph(180.0232 * RAD, 29.8115 * RAD), y = V.norm(V.cross(z, x)); return [...x, ...y, ...V.cross(x, y)] })();
const eqDir = (raH, dec) => M3.mv(EQ2EC, V.sph(raH * 15 * RAD, dec * RAD));
const galDir = (l, b) => M3.mv(GAL2EC, V.sph(l * RAD, b * RAD));

/* ---------- WebGL ---------- */
const cv = document.getElementById('cv');
const gl = cv.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
SW.ok = !!gl;
const EXT = gl ? { cbf: gl.getExtension('EXT_color_buffer_float'), hf: gl.getExtension('EXT_color_buffer_half_float'), par: gl.getExtension('KHR_parallel_shader_compile'), an: gl.getExtension('EXT_texture_filter_anisotropic'), lf: gl.getExtension('OES_texture_float_linear') } : {};
const HDR = !!(EXT.cbf || EXT.hf);
const TOUCH = matchMedia('(pointer: coarse)').matches, REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LOW = TOUCH && Math.min(screen.width, screen.height) < 700;

const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler3D;
layout(std140) uniform Cam{mat4 uVP;vec4 uR;vec4 uU;vec4 uF;vec4 uV;vec4 uK;vec4 uL;vec4 uE;};
#define TIME uK.z
#define PX uK.w
#define DD uK.y
#define PI 3.14159265
float sat(float x){return clamp(x,0.,1.);}
float ss(float a,float b,float x){x=sat((x-a)/(b-a));return x*x*(3.-2.*x);}
float sq(float x){return x*x;}
float pw(float a,float b){return pow(max(a,0.),b);}
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 h13(float p){vec3 q=fract(vec3(p)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
mat2 r2(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
`;
const FSH = HEAD + `uniform sampler3D sN;
float n3(vec3 p){return texture(sN,p*.125).r;}
float fbm(vec3 p){vec4 a=texture(sN,p*.125),b=texture(sN,p*.4137+.31);return a.r*.62+b.r*.26+b.g*.12;}
vec3 ray(){return normalize(uF.xyz*uK.x+uR.xyz*(gl_FragCoord.x-uV.z)+uU.xyz*(gl_FragCoord.y-uV.w));}
float dep(float d){return .5+.5*(uE.x+uE.y/d);}
out vec4 o;
`;
const QUADV = HEAD + `out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,1.,1.);}`;

const progs = {}, waiting = [];
function prog(name, vs, fs) {
  if (progs[name]) return progs[name]; if (!gl) return progs[name] = { name, ready: false, loc: {} };
  const p = { name, ready: false, loc: {}, h: gl.createProgram() };
  const mk = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); gl.attachShader(p.h, q); return q };
  p.vs = mk(gl.VERTEX_SHADER, vs); p.fs = mk(gl.FRAGMENT_SHADER, fs); gl.linkProgram(p.h); progs[name] = p; waiting.push(p); return p
}
function finish(p) {
  if (!gl.getProgramParameter(p.h, gl.LINK_STATUS)) {
    p.bad = true; console.error('shader ' + p.name, gl.getShaderInfoLog(p.vs) || '', gl.getShaderInfoLog(p.fs) || '', gl.getProgramInfoLog(p.h) || ''); return
  }
  const n = gl.getProgramParameter(p.h, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p.h, i), nm = a.name.replace('[0]', ''); p.loc[nm] = [gl.getUniformLocation(p.h, a.name), a.type, a.size] }
  const b = gl.getUniformBlockIndex(p.h, 'Cam'); if (b !== gl.INVALID_INDEX) gl.uniformBlockBinding(p.h, b, 0);
  p.ready = true; gl.useProgram(p.h); if (p.loc.sN) gl.uniform1i(p.loc.sN[0], 7); cur = p
}
function pump(block) {
  for (let i = waiting.length - 1; i >= 0; i--) {
    const p = waiting[i];
    if (block || !EXT.par || gl.getProgramParameter(p.h, EXT.par.COMPLETION_STATUS_KHR)) { finish(p); waiting.splice(i, 1); if (!block && !EXT.par) break }
  }
}
let cur = null;
/* ustaw program i uniformy; zwraca false, dopóki program się kompiluje */
function use(p, u) {
  if (!p.ready) return false;
  if (cur !== p) { gl.useProgram(p.h); cur = p }
  if (u) set(p, u); return true
}
function set(p, u) {
  for (const k in u) {
    const l = p.loc[k]; if (!l) continue; const v = u[k], h = l[0];
    switch (l[1]) {
      case gl.FLOAT: l[2] > 1 ? gl.uniform1fv(h, v) : gl.uniform1f(h, v); break;
      case gl.FLOAT_VEC2: gl.uniform2fv(h, v); break; case gl.FLOAT_VEC3: gl.uniform3fv(h, v); break; case gl.FLOAT_VEC4: gl.uniform4fv(h, v); break;
      case gl.FLOAT_MAT3: gl.uniformMatrix3fv(h, false, v); break; case gl.FLOAT_MAT4: gl.uniformMatrix4fv(h, false, v); break;
      case gl.INT: gl.uniform1i(h, v); break;
      default: { /* sampler: v = [tekstura, jednostka] */ gl.activeTexture(gl.TEXTURE0 + v[1]); gl.bindTexture(l[1] === gl.SAMPLER_3D ? gl.TEXTURE_3D : gl.TEXTURE_2D, v[0]); gl.uniform1i(h, v[1]) }
    }
  }
}
/* bufory: attrs = [[lokacja, dane, rozmiar, typ, norm, dzielnik], …] */
function vao(attrs, index) {
  const a = gl.createVertexArray(); gl.bindVertexArray(a); const T = { f: gl.FLOAT, s: gl.SHORT, S: gl.UNSIGNED_SHORT, b: gl.BYTE, B: gl.UNSIGNED_BYTE }, bufs = [];
  for (const [loc, data, size, type = 'f', norm = false, div = 0] of attrs) {
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, T[type], norm, 0, 0); if (div) gl.vertexAttribDivisor(loc, div); bufs.push(b)
  }
  const r = { a, bufs, n: 0 };
  if (index) { const b = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); r.n = index.length; r.it = index instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT }
  gl.bindVertexArray(null); return r
}
const emptyVao = gl && gl.createVertexArray();
const full = () => { gl.bindVertexArray(emptyVao); gl.drawArrays(gl.TRIANGLES, 0, 3) };
const blend = m => {
  if (!m) { gl.disable(gl.BLEND); return } gl.enable(gl.BLEND);
  if (m === 'add') gl.blendFunc(gl.ONE, gl.ONE); else if (m === 'over') gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); else if (m === 'mul') gl.blendFunc(gl.ZERO, gl.SRC_COLOR)
};
const depth = (test, write) => { test ? gl.enable(gl.DEPTH_TEST) : gl.disable(gl.DEPTH_TEST); gl.depthMask(!!write) };
/* tekstury */
function tex2(w, h, ifmt, fmt, type, data, o = {}) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, data || null);
  const mip = o.mip; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.near ? gl.NEAREST : mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, o.near ? gl.NEAREST : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, o.rep ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (mip && data) gl.generateMipmap(gl.TEXTURE_2D); return t
}
const BASE = 'dane/', got = {};
const asJson = n => got[n] || (got[n] = fetch(BASE + n).then(r => { if (!r.ok) throw Error(n); return r.json() }));
const b64 = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return T ? new T(u.buffer) : u };
const image = async n => createImageBitmap(await (await fetch(BASE + n)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', imageOrientation: 'none' }).catch(async () => createImageBitmap(await (await fetch(BASE + n)).blob()));
function texImg(n, o = {}) {
  if (got[n]) return got[n]; const h = got[n] = { t: tex2(1, 1, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(o.px || [40, 40, 50, 255])), ok: false };
  h.p = image(n).then(b => {
    gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, h.t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    const sr = o.srgb; gl.texImage2D(gl.TEXTURE_2D, 0, sr ? gl.SRGB8_ALPHA8 : gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, b); h.w = b.width; h.h = b.height;
    if (o.near) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST) }
    else { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (EXT.an) gl.texParameterf(gl.TEXTURE_2D, EXT.an.TEXTURE_MAX_ANISOTROPY_EXT, 4) }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, o.rep ? gl.REPEAT : gl.CLAMP_TO_EDGE); h.ok = true; b.close && b.close(); return h
  }).catch(e => { h.err = 1; console.warn('tekstura', n, e.message) }); return h
}

/* ---------- wspólna tekstura szumu 3D, liczona raz na GPU ---------- */
let NOISE = null;
function makeNoise() {
  const N = 64; NOISE = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_3D, NOISE); gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA8, N, N, N);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT], [gl.TEXTURE_WRAP_R, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_3D, k, v);
  const p = prog('noise', QUADV, `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform float uZ;
vec3 hh(ivec3 q,int n){q=((q%n)+n)%n;uvec3 u=uvec3(q)*uvec3(1597334673u,3812015801u,2798796415u);u=(u.x^u.y^u.z)*uvec3(1597334673u,3812015801u,2798796415u);return vec3(u)/4294967295.;}
float pn(vec3 p,int n){vec3 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);float r=0.;for(int k=0;k<8;k++){ivec3 c=ivec3(k&1,(k>>1)&1,k>>2);vec3 g=normalize(hh(ivec3(i)+c,n)*2.-1.+1e-4),d=f-vec3(c);vec3 w=mix(1.-u,u,vec3(c));r+=w.x*w.y*w.z*dot(g,d);}return r;}
float wo(vec3 p,int n){vec3 i=floor(p),f=p-i;float m=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 c=vec3(x,y,z);vec3 q=c+hh(ivec3(i+c),n)-f;m=min(m,dot(q,q));}return sqrt(m);}
void main(){vec3 p=vec3(v,uZ);float a=pn(p*8.,8)*.62+pn(p*16.+3.1,16)*.26+pn(p*32.+7.7,32)*.12;float b=pn(p*16.+11.,16)*.7+pn(p*32.,32)*.3;
o=vec4(.5+a*.95,.5+b*.95,1.-wo(p*8.,8),1.-wo(p*16.,16));}`);
  pump(true); const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, N, N); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
  gl.useProgram(p.h); cur = p;
  for (let z = 0; z < N; z++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, NOISE, 0, z); gl.uniform1f(p.loc.uZ[0], (z + .5) / N); full() }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb)
}
/* jednorazowy przebieg na GPU do tekstury 2D */
function bake2(p, w, h, u, o = {}) {
  const f = HDR && o.hdr ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE], t = tex2(w, h, ...f, null, { mip: true, rep: o.rep });
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, w, h); blend(0); depth(0, 0); use(p, u); full();
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); return t
}

/* ---------- cele renderowania ---------- */
const RT = { w: 0, h: 0, scale: 1 };
const fboTex = (w, h, f) => { const t = tex2(w, h, ...f, null), b = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, b, w, h } };
function targets(w, h) {
  if (RT.w === w && RT.h === h) return; const D = RT; for (const k of ['ms', 'rs', 'gr', 'la', 'lb', 'lc', 'ln', 'ry']) if (D[k]) { gl.deleteFramebuffer(D[k].b); D[k].t && gl.deleteTexture(D[k].t); D[k].c && gl.deleteRenderbuffer(D[k].c); D[k].d && gl.deleteRenderbuffer(D[k].d) }
  for (const l of D.dn || []) { gl.deleteFramebuffer(l.b); gl.deleteTexture(l.t) } for (const l of D.up || []) { gl.deleteFramebuffer(l.b); gl.deleteTexture(l.t) }
  D.w = w; D.h = h; const col = HDR ? gl.RGBA16F : gl.RGBA8, tf = HDR ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE];
  const S = gl.getInternalformatParameter(gl.RENDERBUFFER, col, gl.SAMPLES), want = SW.msaa ?? (LOW || w * h > 2.6e6 ? 2 : 4), ns = S && S.length ? [...S].filter(x => x <= want)[0] || 0 : 0;
  const b = gl.createFramebuffer(), c = gl.createRenderbuffer(), d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ns, col, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ns, gl.DEPTH_COMPONENT24, w, h);
  gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
  D.ms = { b, c, d }; D.rs = fboTex(w, h, tf); D.gr = fboTex(w >> 1, h >> 1, tf); D.dn = []; D.up = []; for (const k of ['la', 'lb', 'lc', 'ln']) D[k] = fboTex(Math.max(8, w >> 3), Math.max(8, h >> 3), tf); D.ry = fboTex(Math.max(8, w >> 2), Math.max(8, h >> 2), tf); let x = w, y = h;
  for (let i = 0; i < 6; i++) { x = Math.max(2, x >> 1); y = Math.max(2, y >> 1); D.dn.push(fboTex(x, y, tf)); if (i < 5) D.up.push(fboTex(x, y, tf)) }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
}
const resolve = to => { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, RT.ms.b); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to.b); gl.blitFramebuffer(0, 0, RT.w, RT.h, 0, 0, to.w, to.h, gl.COLOR_BUFFER_BIT, to.w === RT.w ? gl.NEAREST : gl.LINEAR) };
/* migawka tła dla szkła: przepisuje bieżący obraz do tekstury */
function grab() {
  resolve(RT.rs); blend(0); depth(0, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, RT.gr.b); gl.viewport(0, 0, RT.gr.w, RT.gr.h); use(P_dn, { sA: [RT.rs.t, 0], uT: [1 / RT.w, 1 / RT.h] }); full();
  gl.bindFramebuffer(gl.FRAMEBUFFER, RT.ms.b); gl.viewport(0, 0, RT.w, RT.h); return RT.gr.t
}
let P_dn, P_up, P_fin, P_lb, P_ls, P_lc, P_ry, camUBO; const camData = new Float32Array(16 + 28);

/* ---------- drzewo świata ---------- */
const FR = .76, EMIN = -34.1, EMAX = 27.2, NODES = {}, ROOT = [];
function node(o) { o.rot = o.rot || null; o.kids = []; NODES[o.id] = o; if (o.in) { o.parent = NODES[o.in]; o.parent.kids.push(o) } else ROOT.push(o); o.depth = o.parent ? o.parent.depth + 1 : 0; return o }
const chain = n => { const c = []; for (; n; n = n.parent) c.unshift(n); return c };
const eOf = n => clamp(n.ez ?? Math.log10(n.z / (n.fr || FR)), EMIN, EMAX);
const val = (x, a) => typeof x === 'function' ? x(a) : x;
let FRAME = 0;
/* orientacja ramki węzła w układzie globalnym i położenie środka względem środka rodzica (globalne osie, metry) */
function gOf(n) { if (n.gf === FRAME) return n.G; n.gf = FRAME; const p = n.parent ? gOf(n.parent) : M3.I, r = val(n.rot); return n.G = n.abs ? val(n.abs) : r ? M3.mm(p, r) : p }
const gp = n => { if (n.pf === FRAME) return n.gpv; n.pf = FRAME; const q = val(n.pos) || [0, 0, 0]; return n.gpv = n.ax ? q : M3.mv(n.parent ? gOf(n.parent) : M3.I, q) };

const cam = SW.cam = { A: null, B: null, m: 0, e: 27.05, yaw: 0, pit: 0, sy: 0, sp: 0, roll: 0, D0: 1.6, wide: 1, dolly: 0, D: 1.6, X0: 0, Y0: 0, W: 800, w: 1, h: 1, vu: 1, r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, 1], rel: new Map() };
const uw = (vu, z, x0 = .55) => 1 / (1 + (vu / z / x0) ** 3);
function solveFocus() {
  const { A, B, m } = cam, vu = cam.vu, rel = cam.rel; rel.clear(); let c = 0; if (B) while (c < A.length && c < B.length && A[c] === B[c]) c++; else c = A.length;
  const down = (ch, to) => { let p = [0, 0, 0]; const P = { [ch.length - 1]: p }; for (let k = ch.length - 2; k >= to; k--) { const a = gp(ch[k + 1]), u = uw(vu, ch[k].z, ch[k + 1].px ?? ch[k].x0); p = [u * (a[0] + p[0]), u * (a[1] + p[1]), u * (a[2] + p[2])]; P[k] = p } return P };
  if (!B || m <= 0 || c === A.length && c === B.length) { /* położenie głębszych węzłów liczone od góry, ale bez odejmowania wielkich liczb: d to poprawka (1 − waga)·przesunięcie */
    const P = down(A, 0); let d = [0, 0, 0]; A.forEach((n, k) => { if (k) { const x = (vu / A[k - 1].z / (n.px ?? A[k - 1].x0 ?? .55)) ** 3, w = x > 1e12 ? 1 : x / (1 + x), a = gp(n); d = V.sub(d, V.mul(V.add(a, P[k]), w)) } rel.set(n, V.mul(V.add(P[k], d), -1 / vu)) }); return }
  /* wspólny przodek: ognisko przechodzi płynnie z jednej gałęzi na drugą */
  const PA = down(A, c - 1), PB = down(B, c - 1); let p = V.mix(PA[c - 1], PB[c - 1], m); rel.set(A[c - 1], V.mul(p, -1 / vu));
  for (let k = c - 2; k >= 0; k--) { const a = gp(A[k + 1]), u = uw(vu, A[k].z, A[k + 1].px ?? A[k].x0); p = [u * (a[0] + p[0]), u * (a[1] + p[1]), u * (a[2] + p[2])]; rel.set(A[k], V.mul(p, -1 / vu)) }
}
/* środek węzła względem ogniska, w jednostkach widoku */
function relOf(n) { let r = cam.rel.get(n); if (r) return r; const a = gp(n), p = n.parent ? relOf(n.parent) : [0, 0, 0], k = 1 / cam.vu; r = [p[0] + a[0] * k, p[1] + a[1] * k, p[2] + a[2] * k]; cam.rel.set(n, r); return r }
function basis(n, yaw, pit) {
  const c = val(n.cam) || {}, sway = REDUCE ? 0 : Math.sin(SW.t * .11 + (n.depth || 0)) * (c.sway ?? 7), az = ((c.az || 0) + sway + yaw) * RAD, el = clamp((c.el ?? 24) + pit, c.lo ?? -88, c.hi ?? 88) * RAD;
  const d = [Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el)], f = V.mul(d, -1), r = [-Math.sin(az), Math.cos(az), 0], u = V.cross(d, r);
  return M3.q(M3.mm(gOf(n), [...r, ...u, ...f].map((v, i) => i < 6 ? v : -v)))   /* kolumny: prawo, góra, do kamery */
}
function qChain(ch, e, yaw, pit) {
  let k = 0; while (k < ch.length - 1 && e < eOf(ch[k + 1])) k++; const n = ch[k], q = basis(n, yaw, pit); if (k === ch.length - 1 || e >= eOf(n)) return q;
  const a = eOf(n), b = eOf(ch[k + 1]), [s0, s1] = ch[k + 1].turn || [.12, .9]; return slerp(q, basis(ch[k + 1], yaw, pit), sm(s0, s1, (a - e) / (a - b)))
}
function solveCam() {
  cam.vu = 10 ** cam.e; solveFocus(); const Y = cam.yaw + cam.sy, P = cam.pit + cam.sp; let q = qChain(cam.A, cam.e, Y, P); if (cam.B && cam.m > 0) q = slerp(q, qChain(cam.B, cam.e, Y, P), cam.m);
  let b = M3.fromQ(q); if (cam.roll) { const c = Math.cos(cam.roll * RAD), s = Math.sin(cam.roll * RAD); b = [0, 1, 2].map(i => b[i] * c + b[i + 3] * s).concat([0, 1, 2].map(i => b[i + 3] * c - b[i] * s), b.slice(6)) } cam.r = [b[0], b[1], b[2]]; cam.u = [b[3], b[4], b[5]]; cam.f = [-b[6], -b[7], -b[8]]; cam.pos = V.mul(cam.f, -cam.D)
}
/* rzut punktu (jednostki widoku, względem ogniska) na ekran w pikselach CSS */
function project(p) { const x = V.dot(p, cam.r), y = V.dot(p, cam.u), d = cam.D + V.dot(p, cam.f); return { x: cam.X0 + cam.F * x / d, y: cam.Y0 - cam.F * y / d, d, k: cam.F / d } }
function uploadCam(near = .012, far = 600) {
  const w = RT.w, h = RT.h, s = w / cam.w, F = cam.F * s, X0 = cam.X0 * s, Y0 = h - cam.Y0 * s, { r, u, f, D } = cam, a = camData; const zA = (far + near) / (far - near), zB = -2 * far * near / (far - near);
  const rows = [[0, 1, 2].map(i => r[i] * 2 * F / w + f[i] * (2 * X0 / w - 1)).concat(D * (2 * X0 / w - 1)), [0, 1, 2].map(i => u[i] * 2 * F / h + f[i] * (2 * Y0 / h - 1)).concat(D * (2 * Y0 / h - 1)), [0, 1, 2].map(i => f[i] * zA).concat(D * zA + zB), [...f, D]];
  for (let c = 0; c < 4; c++) for (let q = 0; q < 4; q++) a[c * 4 + q] = rows[q][c];
  a.set([...r, near], 16); a.set([...u, far], 20); a.set([...f, SW.boost || 0], 24); a.set([w, h, X0, Y0], 28); a.set([F, D, SW.t, s], 32); a.set([...(SW.sun || [0, 0, 1]), 0], 36); a.set([zA, zB, cam.e, 0], 40);
  gl.bindBuffer(gl.UNIFORM_BUFFER, camUBO); gl.bufferData(gl.UNIFORM_BUFFER, a, gl.DYNAMIC_DRAW); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, camUBO)
}

/* ---------- postprodukcja ---------- */
const GLASS = SW.glass = [];   /* {x,y,w,h,r,a,l} w pikselach CSS */
function initPost() {
  camUBO = gl.createBuffer(); gl.bindBuffer(gl.UNIFORM_BUFFER, camUBO); gl.bufferData(gl.UNIFORM_BUFFER, camData, gl.DYNAMIC_DRAW); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, camUBO); makeNoise();
  P_dn = prog('dn', QUADV, FSH + `in vec2 v;uniform sampler2D sA;uniform vec2 uT;vec3 t(float x,float y){return min(texture(sA,v+uT*vec2(x,y)).rgb,vec3(60.));}
void main(){vec3 c=t(-1.,1.)+t(1.,1.)+t(-1.,-1.)+t(1.,-1.);vec3 a=t(-2.,2.)+t(2.,2.)+t(-2.,-2.)+t(2.,-2.),b=t(0.,2.)+t(-2.,0.)+t(2.,0.)+t(0.,-2.);o=vec4(c*.125+a*.03125+b*.0625+t(0.,0.)*.125,1.);}`);
  P_up = prog('up', QUADV, FSH + `in vec2 v;uniform sampler2D sA,sB;uniform vec2 uT;uniform float uW;void main(){vec3 s=vec3(0.);for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)s+=texture(sA,v+uT*vec2(i,j)).rgb*float((2-abs(i))*(2-abs(j)));o=vec4(mix(texture(sB,v).rgb,s/16.,uW),1.);}`);
  /* obiektyw: próg jasności, poziome smugi anamorficzne, odbicia w soczewkach, snopy światła */
  P_lb = prog('lb', QUADV, FSH + `in vec2 v;uniform sampler2D sA,sB;uniform float uT;void main(){/* tylko małe, jasne punkty: od obrazu odejmujemy jego szerokie rozmycie */vec3 c=min(texture(sA,v).rgb,vec3(9.)),b=min(texture(sB,v).rgb,vec3(9.));c=max(c-b*1.25,0.);float l=max(c.r,max(c.g,c.b));o=vec4(c*ss(uT*.35,uT*1.4,l),1.);}`);
  P_ls = prog('ls', QUADV, FSH + `in vec2 v;uniform sampler2D sA;uniform vec2 uT;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-5;i<6;i++){float k=exp(-abs(float(i))*.42);s+=texture(sA,v+uT*float(i)).rgb*k;w+=k;}o=vec4(s/w,1.);}`);
  P_lc = prog('lc', QUADV, FSH + `in vec2 v;uniform sampler2D sA,sB;uniform vec3 uT;vec3 g(vec2 u){vec2 e=min(u,1.-u);return texture(sA,u).rgb*ss(0.,.18,min(e.x,e.y));}
void main(){vec2 c=uV.zw/uV.xy,d=v-c;vec3 s=texture(sB,v).rgb;float l=dot(s,vec3(.33));vec3 k=mix(s,uT*l,.72)*1.9;vec2 a=vec2(uV.x/uV.y,1.);
k+=g(c-d*1.55)*vec3(.20,.55,.75)*.16+g(c-d*2.6)*vec3(.65,.35,.80)*.12+g(c-d*.62)*vec3(.85,.55,.25)*.10+g(c+d*1.9)*vec3(.25,.65,.55)*.05;o=vec4(k,1.);}`);
  P_ry = prog('ry', QUADV, FSH + `in vec2 v;uniform sampler2D sA;uniform vec4 uC;void main(){vec2 d=(uC.xy-v);float j=h21(gl_FragCoord.xy+fract(TIME)*37.);vec3 s=vec3(0.);float w=1.,t=0.;for(int i=0;i<22;i++){vec2 u=v+d*((float(i)+j)/22.)*uC.z;vec3 c=min(texture(sA,u).rgb,vec3(2.6));float l=max(c.r,max(c.g,c.b));s+=c*ss(uC.w,uC.w*3.,l)*w;t+=w;w*=.955;}vec2 q=d*vec2(uV.x/uV.y,1.);o=vec4(s/t*exp(-dot(q,q)*2.6),1.);}`);
  P_fin = prog('fin', QUADV, FSH + `in vec2 v;uniform sampler2D sA,sB,sF,sL,sY;uniform vec4 uP,uQ,uS,uJ,uW;uniform vec3 uSh,uHi;uniform vec3 uTint;uniform float uN;uniform vec4 uG[8],uH[8];uniform int uGn;uniform vec3 uFlash;
vec3 neu(vec3 c){float x=min(c.r,min(c.g,c.b));float f=x<.08?x-6.25*x*x:.04;c-=f*.6;float p=max(c.r,max(c.g,c.b));if(p<.78)return c;float d=.22,q=1.-d*d/(p+d-.78);c*=q/p;float g=1.-1./(.15*(p-q)+1.);return mix(c,vec3(q),g);}
vec3 enc(vec3 c){c=clamp(c,0.,1.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
vec3 scene(vec2 u,float bl){vec2 d=(u-.5);float r=dot(d,d);vec2 ab=d*r*uP.w;vec3 a=vec3(texture(sA,u+ab).r,texture(sA,u).g,texture(sA,u-ab).b);vec3 b=texture(sB,u).rgb,f=texture(sF,u).rgb;a=mix(a,b,uP.x);return mix(a,f,bl);}
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return min(max(q.x,q.y),0.)+length(max(q,0.))-r;}
void main(){vec2 u=v,res=uV.xy;vec2 c=(gl_FragCoord.xy-uV.zw)/min(res.x,res.y);float R=length(c);float eb=uQ.x*ss(.34,.86,R);eb=sat(eb+uJ.w);vec3 k;
/* smuga ruchu: próbki wzdłuż promienia od środka lotu, na brzegach kadru dłuższa */
if(uQ.y>.001){k=vec3(0.);vec2 ce=uV.zw/res;float j=h21(gl_FragCoord.xy+fract(TIME)*61.),q=uQ.y*(.35+1.1*R);for(int i=0;i<10;i++){float t=(float(i)+j)/10.;vec2 uu=ce+(u-ce)*(1.-q*t);k+=vec3(texture(sA,uu+(uu-ce)*uP.w*.12).r,texture(sA,uu).g,texture(sA,uu-(uu-ce)*uP.w*.12).b);}k/=10.;k=mix(mix(k,texture(sB,u).rgb,uP.x),texture(sF,u).rgb,eb);}else k=scene(u,eb);
vec3 bl=texture(sB,u).rgb;k+=vec3(1.,.26,.09)*max(dot(bl,vec3(.4,.4,.2))-.55,0.)*uW.w;k+=texture(sL,u).rgb*uJ.x;if(uJ.y>0.){vec2 e=vec2(5.5)/res*PX,g=vec2(e.x,-e.y);k+=(texture(sY,u+e).rgb+texture(sY,u-e).rgb+texture(sY,u+g).rgb+texture(sY,u-g).rgb+texture(sY,u+vec2(e.x*2.,0.)).rgb+texture(sY,u-vec2(e.x*2.,0.)).rgb+texture(sY,u+vec2(0.,e.y*2.)).rgb+texture(sY,u-vec2(0.,e.y*2.)).rgb)*.125*uJ.y;}
/* czytelność tekstu: delikatny cień lub światło w rogu z tytułem */
vec2 q=vec2(gl_FragCoord.x/res.x,gl_FragCoord.y/res.y);float sc=exp(-sq(q.x/uS.x)-sq(q.y/uS.y))*uS.z;k=mix(k,uTint,sc);
k*=1.-uP.y*ss(.35,1.15,R);
for(int i=0;i<uGn;i++){vec4 g=uG[i],h=uH[i];if(h.y<.01)continue;vec2 p=gl_FragCoord.xy-g.xy;float d=box(p,g.zw,h.x);if(d>60.*PX)continue;
if(d>0.){k*=1.-.16*h.y*exp(-d/(15.*PX));continue;}
vec2 e=vec2(1.,0.);vec2 n=vec2(box(p+e.xy,g.zw,h.x)-box(p-e.xy,g.zw,h.x),box(p+e.yx,g.zw,h.x)-box(p-e.yx,g.zw,h.x));n/=max(length(n),1e-3);
float ed=ss(-20.*PX,0.,d);vec2 of=-n*ed*ed*34.*PX/res;vec3 s=mix(scene(u+of,0.),texture(sF,u+of).rgb,.92);float L=dot(s,vec3(.2,.7,.1));s=mix(vec3(L),s,1.25);
s=h.w>.5?mix(s,vec3(1.),h.z):mix(s,s*.35+vec3(.012,.014,.02),h.z);
float rim=ss(1.6*PX,.0,abs(d+1.*PX))*(.18+.6*sq(sat(dot(n,normalize(vec2(-.5,.86)))))+.25*pw(sat(dot(n,normalize(vec2(.5,-.86)))),3.));s+=rim*(h.w>.5?.55:.42);k=mix(k,s,h.y*ss(.7*PX,-.7*PX,d));}
k=max(k*uQ.z,0.);
/* gradacja: kontrast wokół szarości, nasycenie, osobny ton cieni i świateł */
{float l=dot(k,vec3(.2126,.7152,.0722));vec3 c=pow(k/.18+1e-5,vec3(uW.x))*.18;float l2=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l2),c,uW.y);float m=l2/(l2+.18);c*=mix(uSh,uHi,ss(.12,.80,m));k=c+uSh*uW.z*(1.-m)*(1.-m);}
k=neu(k);if(uJ.z>0.){float y=abs(v.y-.5)*2.;k*=1.-ss(1.-uJ.z-1.5/res.y,1.-uJ.z+1.5/res.y,y);}k=mix(k,uFlash,uQ.w);vec3 e=enc(k);float g=h21(gl_FragCoord.xy+fract(TIME*7.)*vec2(113.,71.))-.5;e+=g*(uP.z+.004);o=vec4(e,1.);}`);
  pump(true)
}
function post(E) {
  resolve(RT.rs); blend(0); depth(0, 0); let src = RT.rs.t, w = RT.w, h = RT.h;
  for (const l of RT.dn) { gl.bindFramebuffer(gl.FRAMEBUFFER, l.b); gl.viewport(0, 0, l.w, l.h); use(P_dn, { sA: [src, 0], uT: [1 / w, 1 / h] }); full(); src = l.t; w = l.w; h = l.h }
  for (let i = 4; i >= 0; i--) { const l = RT.up[i], q = i === 4 ? RT.dn[5] : RT.up[i + 1]; gl.bindFramebuffer(gl.FRAMEBUFFER, l.b); gl.viewport(0, 0, l.w, l.h); use(P_up, { sA: [q.t, 0], sB: [RT.dn[i].t, 1], uT: [1 / q.w, 1 / q.h], uW: i > 2 ? .72 : .6 }); full() }
  const to = (d, p, u) => { gl.bindFramebuffer(gl.FRAMEBUFFER, d.b); gl.viewport(0, 0, d.w, d.h); use(p, u); full() }, q8 = 1 / RT.la.w;
  if (E.lens > .004) { to(RT.la, P_lb, { sA: [RT.dn[1].t, 0], sB: [RT.dn[4].t, 1], uT: E.thr }); to(RT.lb, P_ls, { sA: [RT.la.t, 0], uT: [q8, 0] }); to(RT.lc, P_ls, { sA: [RT.lb.t, 0], uT: [q8 * 3.3, 0] }); to(RT.lb, P_ls, { sA: [RT.lc.t, 0], uT: [q8 * 10, 0] }); to(RT.ln, P_lc, { sA: [RT.la.t, 0], sB: [RT.lb.t, 1], uT: E.streak }) }
  if (E.ray > .004) to(RT.ry, P_ry, { sA: [RT.dn[0].t, 0], uC: [E.lx, E.ly, .92, E.thr] });
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height);
  const s = cv.width / cam.w, g = new Float32Array(32), q = new Float32Array(32); let n = 0;
  /* kompozycja liczy w pikselach ekranu, nie bufora sceny */
  const keep = [RT.w, RT.h]; for (const r of GLASS) { if (n > 7 || r.a < .01) continue; g.set([(r.x + r.w / 2) * s, cv.height - (r.y + r.h / 2) * s, r.w / 2 * s, r.h / 2 * s], n * 4); q.set([Math.min(r.r, r.w / 2, r.h / 2) * s, r.a, r.t ?? .5, r.l ?? 0], n * 4); n++ }
  RT.w = cv.width; RT.h = cv.height; uploadCam(); [RT.w, RT.h] = keep;
  use(P_fin, { sA: [RT.rs.t, 0], sB: [RT.up[0].t, 1], sF: [RT.up[2].t, 2], sL: [RT.ln.t, 3], sY: [RT.ry.t, 4], uJ: [E.lens > .004 ? E.lens : 0, E.ray > .004 ? E.ray : 0, E.bars || 0, E.rack || 0], uW: [E.con, E.sat, E.lift, E.hal], uSh: E.sh, uHi: E.hi, uP: [E.bloom, E.vign, E.grain, E.ab], uQ: [E.blur, E.speed, E.expo, E.flash], uS: E.scrim, uTint: E.tint, uFlash: E.fcol || [1, 1, 1], uG: g, uH: q, uGn: n }); full()
}
