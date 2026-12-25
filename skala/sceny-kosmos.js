/* Skala Wszechświata: sceny kosmiczne, od sieci galaktyk do Układu Słonecznego. */
'use strict';
const SC = [];
/* scena: n = węzeł, lo/hi = zakres rozmiaru węzła w jednostkach widoku, need() = zasoby, draw(ctx) */
const scene = o => { o.f0 = o.f0 ?? 3; o.f1 = o.f1 ?? 3; SC.push(o); return o };

/* ---------- wspólne programy ---------- */
/* kula z promienia: billboard obejmujący kulę */
const BALLV = HEAD + `uniform vec4 uC;uniform float uMg;void main(){vec3 cp=-uF.xyz*uK.y,w=uC.xyz-cp;float d=length(w),R=uC.w*uMg;vec2 c=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)*2-1);
if(d<R*1.06){gl_Position=vec4(c,0.,1.);return;}vec3 z=w/d,x=normalize(cross(abs(z.z)<.9?vec3(0.,0.,1.):vec3(1.,0.,0.),z)),y=cross(z,x);float h=R*d/sqrt(d*d-R*R)*1.01;gl_Position=uVP*vec4(uC.xyz+(x*c.x+y*c.y)*h,1.);}`;
const quad4 = () => { gl.bindVertexArray(emptyVao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) };
const PTF = FSH + `in vec4 vC;in float vS;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float a=vS>3.?exp(-r*3.4)*(1.-r):1.-r*.75;o=vec4(vC.rgb*vC.a*a,0.);}`;
const PSZ = `void pt(vec3 w,float sz,vec3 col,float al,float mx){gl_Position=uVP*vec4(w,1.);float d=max(gl_Position.w,1e-4);float s=sz*uK.x/d,m=${LOW ? '1.75' : '1.35'}*PX;float k=min(1.,s/m);vS=clamp(s,m,mx*PX);gl_PointSize=vS;float nr=ss(uR.w*2.,.25,d);vC=vec4(col,al*k*k*nr);if(d<uR.w)gl_Position=vec4(3.,3.,3.,1.);}`;

const P_bg = prog('bg', QUADV, FSH + `in vec2 v;uniform vec3 uA,uB;uniform vec2 uS;void main(){vec3 d=ray();float y=v.y+(v.x-.5)*.18;vec3 c=mix(uB,uA,ss(-.1,1.1,y));if(uS.x>.001){float n=fbm(vec3(v*vec2(uV.x/uV.y,1.)*2.2,TIME*.02))-.5;float l=exp(-3.5*dot(v-vec2(.28,.86),v-vec2(.28,.86)));c*=1.+uS.x*(n*.55+l*.34-.1);}o=vec4(c,1.);}`);
/* linie: odcinki instancjonowane, grubość w pikselach albo w świecie */
const P_ln = prog('ln', HEAD + `layout(location=0) in vec3 a0;layout(location=1) in vec3 a1;layout(location=2) in vec4 aC;layout(location=3) in vec4 aT;uniform mat4 uM;uniform vec4 uW;centroid out vec4 vC;centroid out vec4 vT;
void main(){vec4 p=uVP*(uM*vec4(a0,1.)),q=uVP*(uM*vec4(a1,1.));float n=uR.w*1.5;if(p.w<n&&q.w<n){gl_Position=vec4(3.,3.,3.,1.);return;}if(p.w<n)p=mix(p,q,(n-p.w)/(q.w-p.w));if(q.w<n)q=mix(q,p,(n-q.w)/(p.w-q.w));
vec2 h=uV.xy*.5,s0=p.xy/p.w*h,s1=q.xy/q.w*h,d=s1-s0;float L=length(d);d=L>1e-3?d/L:vec2(1.,0.);vec2 nn=vec2(-d.y,d.x);float e=float(gl_VertexID>>1),sd=float((gl_VertexID&1)*2-1);vec4 c=e<.5?p:q;
float w=uW.x*aT.z*PX+uW.y*aT.z*uK.x/c.w;float th=1.1*PX,f=min(1.,w/th);w=max(w,th);float ex=w*.5+PX;vec2 o2=nn*sd*ex+d*(e*2.-1.)*min(ex,1.5*PX);gl_Position=vec4(c.xy+o2/h*c.w,c.z,c.w);vC=vec4(aC.rgb,aC.a*f*ss(n,n*8.,c.w));vT=vec4(mix(aT.x,aT.y,e),sd*ex,w*.5,aT.w);}`,
  FSH + `centroid in vec4 vC,vT;uniform vec4 uA;uniform vec4 uX;uniform vec4 uW;void main(){float a=ss(vT.z+PX*.6,vT.z-PX*.6,abs(vT.y));vec3 c=vC.rgb;float k=1.;if(uX.x>0.){float f=fract(vT.x*uX.x-TIME*uX.y+vT.w);k=uX.z+uX.w*pw(f,7.);}c*=k*uA.rgb;a*=vC.a*uA.a;o=vec4(c*a,a*uW.z);}`);
/* buduje bufor linii z łamanych: [{p:[[x,y,z]…], c:[r,g,b], a, w, s}] */
function lineBuf(L) {
  let n = 0; for (const l of L) n += l.p.length - 1; const A = new Float32Array(n * 3), B = new Float32Array(n * 3), C = new Float32Array(n * 4), T = new Float32Array(n * 4); let i = 0;
  for (const l of L) { const m = l.p.length - 1; for (let k = 0; k < m; k++, i++) { A.set(l.p[k], i * 3); B.set(l.p[k + 1], i * 3); const al = typeof l.a === 'function' ? l.a(k / m) : l.a ?? 1, co = typeof l.c === 'function' ? l.c(k / m) : l.c; C.set([...co, al], i * 4); T.set([k / m, (k + 1) / m, l.w ?? 1, l.s ?? 0], i * 4) } }
  const v = vao([[0, A, 3, 'f', false, 1], [1, B, 3, 'f', false, 1], [2, C, 4, 'f', false, 1], [3, T, 4, 'f', false, 1]]); v.n = n; return v
}
function lines(b, M, o = {}) { if (!use(P_ln, { uM: M, uW: [o.w ?? 1, o.ww ?? 0, o.over ? 1 : 0, 0], uA: [...(o.c || [1, 1, 1]), o.a ?? 1], uX: o.x || [0, 0, 0, 0] })) return; blend(o.over ? 'over' : 'add'); depth(o.dt ?? false, false); gl.bindVertexArray(b.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.floor(b.n * (o.part ?? 1))) }
/* punkty z atrybutami: pozycja, kolor rgba8, rozmiar */
const P_pt = prog('pt', HEAD + PSZ.replace('void pt', 'out vec4 vC;out float vS;void pt') + `layout(location=0) in vec3 aP;layout(location=1) in vec4 aC;layout(location=2) in float aS;uniform mat4 uM;uniform vec4 uA;uniform vec4 uS;
void main(){vec3 p=aP;float tw=1.;if(uS.z>0.)tw=1.+uS.z*sin(TIME*(1.+3.*aC.a)+float(gl_VertexID)*1.7);pt((uM*vec4(p,1.)).xyz,aS*uS.x,aC.rgb*aC.rgb*uA.rgb,uA.a*aC.a*tw,uS.y);}`, PTF);
function points(b, M, o = {}) { if (!use(P_pt, { uM: M, uA: [...(o.c || [1, 1, 1]), o.a ?? 1], uS: [o.s ?? .004, o.mx ?? 40, o.tw ?? 0, 0] })) return; blend('add'); depth(o.dt ?? false, false); gl.bindVertexArray(b.a); gl.drawArrays(gl.POINTS, 0, Math.floor(b.n * (o.part ?? 1))) }
function pointBuf(P, C, S) { const v = vao([[0, P, 3], [1, C, 4, 'B', true], [2, S, 1]]); v.n = S.length; return v }

/* ---------- niebo: katalog Yale BSC i pas Drogi Mlecznej ---------- */
const P_sky = prog('sky', HEAD + `layout(location=0) in vec3 aP;layout(location=1) in float aM;layout(location=2) in float aK;out vec4 vC;out float vS;uniform float uA;
vec3 bb(float t){t=clamp(t,2400.,30000.)/100.;vec3 c;c.r=t<66.?1.:sat(1.2929*pw(t-60.,-.1332));c.g=t<66.?sat(.39*log(t)-.6318):sat(1.1299*pw(t-60.,-.0755));c.b=t>=66.?1.:t<19.?0.:sat(.5432*log(t-10.)-1.1963);return c*c;}
void main(){vec4 q=uVP*vec4(aP,0.);gl_Position=vec4(q.xy,0.,q.w);float m=aM*255./25.-2.,f=pw(10.,-.4*(m-2.2));float s=PX*clamp(1.15+1.5*pw(f,.38),1.2,9.);vS=s*1.8;gl_PointSize=vS;float tw=1.+.18*sin(TIME*(2.+h11(float(gl_VertexID))*4.)+float(gl_VertexID));vC=vec4(mix(vec3(1.),bb(aK*255.*120.),.75),uA*tw*min(5.,.32+f*1.15));if(q.w<1e-3)gl_Position=vec4(3.,3.,3.,1.);}`, PTF);
const P_mw = prog('mwsky', QUADV, FSH + `uniform mat3 uG;uniform float uA;void main(){vec3 g=uG*ray();float l=atan(g.y,g.x),b=asin(clamp(g.z,-1.,1.));float c=.5+.5*cos(l);float w=.075+.13*pw(c,5.);vec3 q=g*9.;float n=fbm(q),n2=fbm(q*3.1+4.);
float d=exp(-pw(abs(b+.012)/w,1.25))*(.30+.95*pw(c,2.6));float dust=ss(.42,.66,n*.75+n2*.35)*exp(-sq(b/.075))*(.35+.65*c);float k=d*(1.-.82*dust)*(.62+.8*(n2-.2));vec3 col=mix(vec3(.50,.62,.95),vec3(1.,.80,.56),pw(c,3.)*.85);float s=pw(h21(floor(gl_FragCoord.xy/PX*.5)),90.)*d*1.6;o=vec4((col*max(k,0.)*.115+s*.35)*uA,0.);}`);
let SKY = null;
const loadSky = () => SKY || (SKY = { ok: 0 }, asJson('gwiazdy.json').then(d => { SKY.b = vao([[0, b64(d.p, Int16Array), 3, 's', true], [1, b64(d.m), 1, 'B', true], [2, b64(d.k), 1, 'B', true]]); SKY.b.n = d.n; SKY.ok = 1 }), SKY);
function drawSky(a) {
  if (a < .004) return; blend('add'); depth(0, 0); if (use(P_mw, { uG: M3.T(GAL2EC), uA: a })) full();
  loadSky(); if (SKY.ok && use(P_sky, { uA: a })) { gl.bindVertexArray(SKY.b.a); gl.drawArrays(gl.POINTS, 0, SKY.b.n) }
}

/* ---------- 1. sieć kosmiczna ---------- */
const P_web = prog('web', HEAD + PSZ.replace('void pt', 'out vec4 vC;out float vS;void pt') + `layout(location=0) in vec3 aP;layout(location=1) in vec3 aD;layout(location=2) in float aR;uniform mat4 uM;uniform vec4 uB;uniform vec4 uA;uniform vec3 uO;
void main(){vec3 q=aP-.5,ds=aD*uB.w,q0=q-ds;float rr=length(q+uO)*2.;float gr=uB.x*mix(1.,mix(1.,.06,ss(.42,1.,rr)),uB.y);vec3 j=(h13(float(gl_VertexID)*.731)-.5)*(2.2/153.);vec3 p=q0+ds*gr+j*(1.-gr)+uO;
float d=mix(.36,aR,gr);float al=.05+1.25*pw(d,3.2);vec3 c;if(uB.y>.5){float k=ss(.0,1.,rr);c=mix(mix(vec3(.55,.72,1.),vec3(.95,.86,.80),ss(.15,.55,k)),vec3(1.,.42,.17),ss(.5,.98,k));c=mix(c,vec3(1.,.93,.82),ss(.55,.95,aR)*(1.-k)*.7);al*=mix(1.,.8,k);if(rr>1.)al=0.;}
else{c=mix(vec3(.33,.45,.95),vec3(1.,.80,.55),ss(.42,.86,aR));al*=1.-ss(uB.z*.62,uB.z,rr*.5);}
float hot=1.-uB.x;c=mix(c,vec3(1.,.48,.20),hot*.85);al=mix(al,.42,hot);if(uB.y>.5&&rr>1.)al=0.;pt((uM*vec4(p,1.)).xyz,uA.x*(.55+1.3*aR),c,al*uA.a,uA.y);}`, PTF);
const WEB = { b: [], n: 0, need() { if (this.go) return; this.go = 1; const add = d => { this.L = d.L; this.ds = d.ds; const v = vao([[0, b64(d.p, Uint16Array), 3, 'S', true], [1, b64(d.d, Int8Array), 3, 'b', true], [2, b64(d.r), 1, 'B', true]]); v.n = d.n; this.b.push(v); this.ok = 1 }; asJson('kosmos-1.json').then(d => { add(d); if (!LOW) asJson('kosmos-2.json').then(add) }) } };
function web(M, u, part, off = [0, 0, 0], one) { if (!WEB.ok || !use(P_web, { uM: M, uO: off, uB: [u.g, u.lc, u.rad ?? 1, WEB.ds / WEB.L], uA: [u.s, u.mx ?? 22, 0, u.a] })) return; blend('add'); depth(0, 0); for (const b of one ? WEB.b.slice(0, 1) : WEB.b) { gl.bindVertexArray(b.a); gl.drawArrays(gl.POINTS, 0, Math.floor(b.n * part)) } }
/* powłoka mikrofalowego tła: najstarsze światło na brzegu */
const P_cmb = prog('cmb', BALLV, FSH + `uniform vec4 uC;uniform vec2 uA;vec3 pal(float t){vec3 a=vec3(.05,.13,.42),b=vec3(.30,.50,.80),c=vec3(.95,.86,.70),d=vec3(.98,.52,.16),e=vec3(.62,.12,.03);return t<.35?mix(a,b,t/.35):t<.5?mix(b,c,(t-.35)/.15):t<.68?mix(c,d,(t-.5)/.18):mix(d,e,sat((t-.68)/.32));}
vec3 sf(vec3 n){float t=fbm(n*4.6+3.)*.5+fbm(n*11.+9.)*.42+fbm(n*27.)*.22-.07;return pal(ss(.24,.78,t));}
void main(){vec3 ro=-uF.xyz*DD-uC.xyz,rd=ray();float b=dot(ro,rd),c=dot(ro,ro)-uC.w*uC.w,h=b*b-c;if(h<0.){float q=sqrt(dot(ro,ro)-b*b)/uC.w-1.;o=vec4(vec3(1.,.50,.22)*exp(-q*26.)*.20*uA.x,0.);return;}h=sqrt(h);vec3 n0=(ro+rd*(-b-h))/uC.w,n1=(ro+rd*(-b+h))/uC.w;float f=1.-abs(dot(n0,rd));
vec3 k=sf(n1)*(.045+.32*pw(f,3.));float fr=step(0.,-b-h);k+=fr*sf(n0)*(.012+.95*pw(f,3.4));k+=vec3(1.,.55,.26)*pw(f,9.)*.8;o=vec4(k*uA.x+vec3(1.,.52,.22)*uA.y*(.35+.5*sf(n1)),0.);}`);

/* ---------- 2. Laniakea: przepływy galaktyk ---------- */
/* gromady: długość i szerokość galaktyczna, odległość w Mpc, waga */
const CLUST = [['wielki-atraktor', 'Wielki Atraktor', 325.3, -7.3, 67.8, 5.2], ['', 'Gromada Centaura', 302.4, 21.6, 52, 2.2], ['', 'Gromada Hydry', 269.6, 26.5, 54, 1.8], ['gromada-panny', 'Gromada w Pannie', 283.8, 74.5, 16.5, 1.7], ['', 'Pawo-Indus', 332, -24, 62, 1.6], ['', 'Gromada w Piecu', 236.7, -53.6, 19, .8]];
const LANI = (() => { const c = CLUST.map(q => ({ id: q[0], n: q[1], p: V.mul(galDir(q[2], q[3]), q[4]), m: q[5] })); const ctr = V.mul(galDir(308, 8), 55); return { c, ctr } })();
const FLOW = { need() {
  if (this.ok) return; const R = rng(41), G = [], P = [], C = [], S = [], at = LANI.c.map(q => ({ p: V.sub(q.p, LANI.ctr), m: q.m }));
  const vel = p => { let v = [0, 0, 0]; for (const a of at) { const d = V.sub(a.p, p), r2 = V.dot(d, d) + 26; v = V.add(v, V.mul(d, a.m / Math.pow(r2, 1.28))) } return v };
  for (let i = 0; i < 620; i++) {
    let p = V.mul(V.norm([gauss(R), gauss(R), gauss(R) * .8]), 76 * (.35 + .65 * R() ** .5)); const seed = R(), L = []; const far = V.len(p) / 80;
    for (let k = 0; k < 64; k++) { L.push(V.mul(p, 1 / 160)); const v = vel(p), l = V.len(v); let near = 1e9; for (const a of at) near = Math.min(near, V.len(V.sub(a.p, p))); if (near < 1.6) break; const w = [Math.sin(p[1] * .16 + seed * 9), Math.sin(p[2] * .15 + seed * 5), Math.sin(p[0] * .14 + seed * 7)]; const st = clamp(near * .09, .5, 2.4); p = V.add(p, V.mul(V.add(V.mul(v, 1 / l), V.mul(w, .28)), st)); if (R() < .5) { P.push(...V.mul(V.add(p, [gauss(R) * 1.1, gauss(R) * 1.1, gauss(R) * 1.1]), 1 / 160)); const q = R(); C.push(190 + 65 * q, 190 + 40 * q, 235 - 60 * q, 70 + 185 * R() ** 3); S.push(.6 + R() ** 6 * 3) } }
    if (L.length > 6) G.push({ p: L, c: t => V.mix([.10, .20, .85], [1, .58, .26], t ** 1.7), a: t => (.16 + .84 * t * t) * (1 - .35 * far), w: 1 + .8 * R(), s: seed })
  }
  for (const a of at) for (let i = 0; i < 90 * a.m; i++) { const r = 5.5 * R() ** 2; P.push(...V.mul(V.add(a.p, V.mul(V.norm([gauss(R), gauss(R), gauss(R)]), r)), 1 / 160)); C.push(255, 225, 190, 90 + 165 * R()); S.push(.7 + 2.4 * R() ** 4) }
  this.l = lineBuf(G); this.p = pointBuf(new Float32Array(P), new Uint8Array(C), new Float32Array(S)); this.ok = 1
} };

/* ---------- 3–4. galaktyki ---------- */
/* mapa dysku liczona raz: r = stare gwiazdy, g = młode ramiona, b = pył, a = obszary HII */
const GALMAP = `float arm(float r,float th,float w,float p0,float tg){float a=th-log(max(r,.02)/.25)/tg-p0;return exp(-sq(sin(a*.5)*2.)/(w*w));}`;
const P_gm = prog('galmap', QUADV, FSH + GALMAP + `in vec2 v;uniform vec2 uZ;void main(){vec2 p=(v*2.-1.);float r=length(p),th=atan(p.y,p.x);vec3 q=vec3(p*7.,uZ.x);float n=fbm(q),n2=fbm(q*2.7+7.),n3=fbm(q*7.1+3.);float w=(n-.5)*1.5+(n2-.5)*.7;float tg=uZ.y;
float bA=PI-27.*PI/180.;float A=0.,D=0.;for(int i=0;i<4;i++){float ph=bA+float(i)*PI*.5,k=(i&1)==0?1.:.62;A+=k*arm(r,th+w*.34,.30+.22*r,ph,tg);D+=k*arm(r,th+.20+w*.30,.17,ph,tg);}
float sp=arm(r,th+w*.3,.16,bA+PI*1.02+.95,tg)*ss(.36,.46,r)*ss(.66,.55,r);A+=sp*.55;float rm=ss(.18,.30,r)*ss(1.02,.62,r);
float old=exp(-r*4.3)*1.45*(.7+.6*n)*(.72+.55*A);float yo=pw(A,1.25)*rm*exp(-r*1.25)*(.22+1.8*ss(.40,.72,n2))*1.5;float du=(D*rm*1.15+.32*ss(.5,.7,n)*ss(1.,.2,r))*ss(.36,.66,n2*.65+n3*.45)*ss(.98,.6,r);
float h2=A*rm*sq(ss(.60,.80,n3*.6+n2*.42))*2.6*ss(1.,.6,r);o=vec4(old,yo,du,h2)*.8*ss(1.,.93,r);}`);
const P_gal = prog('gal', BALLV, FSH + `uniform vec4 uC;uniform mat3 uG;uniform vec4 uA;uniform vec4 uI;uniform sampler2D sM;
void main(){vec3 ro=uG*(-uF.xyz*DD-uC.xyz)/uC.w,rd=uG*ray();float H=.085;float t0=0.,t1=1e9;vec2 z=(vec2(-H,H)-ro.z)/(abs(rd.z)<1e-4?1e-4:rd.z);t0=max(t0,min(z.x,z.y));t1=min(t1,max(z.x,z.y));float b=dot(ro.xy,rd.xy),a=dot(rd.xy,rd.xy),c=dot(ro.xy,ro.xy)-1.;float h=b*b-a*c;vec3 L=vec3(0.);float T=1.;
/* zgrubienie z poprzeczką, całka analityczna po promieniu */
float tc=-dot(ro,rd),dm=length(ro+rd*max(tc,0.));vec3 pc=ro+rd*max(tc,0.);float ba=PI-27.*PI/180.;vec2 bx=r2(ba)*pc.xy;vec3 bq=vec3(bx.x/2.3,bx.y,pc.z*1.7)*uI.y;float bu=exp(-length(bq)*15.)*1.5+exp(-length(bq)*42.)*3.;
if(h>0.&&t1>t0){h=sqrt(h);t0=max(t0,(-b-h)/a);t1=min(t1,(-b+h)/a);if(t1>t0){const int N=20;float ds=(t1-t0)/float(N),j=h21(gl_FragCoord.xy+fract(TIME*3.)*19.);float lod=clamp(log2(1024./(uC.w*uK.x/DD)*1.2)-.3,0.,5.);
for(int i=0;i<N;i++){vec3 p=ro+rd*(t0+(float(i)+j)*ds);vec4 m=textureLod(sM,p.xy*.5+.5,lod);float r=length(p.xy);float zs=abs(p.z);float st=exp(-zs/(.016+.02*r)),yg=exp(-zs/.010),dz=exp(-zs/.008);
if(uI.x>.5){float n=fbm(p*vec3(3.,3.,3.)+uI.z*7.);float rr=max(0.,r*1.2+(fbm(p*1.6+uI.z*3.)-.5)*1.3),e=exp(-rr*4.6)*ss(.32,.74,n)*2.6*ss(.98,.42,r);m=vec4(e*.6,e*1.1,ss(.5,.75,fbm(p*5.+uI.z))*e*.35,sq(ss(.62,.8,n))*exp(-r*2.)*1.6);}
vec3 e=vec3(1.,.76,.50)*m.r*st*1.15+vec3(.50,.68,1.)*m.g*yg*3.1+vec3(1.,.30,.42)*m.a*yg*1.7;float k=exp(-m.b*dz*ds*110.*uI.w);T*=k;L+=e*T*ds*13.;}}}
vec3 bc=mix(vec3(1.,.68,.38),vec3(1.,.90,.76),sat(bu*.32));L+=bc*bu*uA.y*mix(T,1.,.35);o=vec4(L*uA.x,(1.-T)*uA.x*.6);}`);
let GAL = null; const galMap = () => GAL || (P_gm.ready ? GAL = bake2(P_gm, LOW ? 768 : 1024, LOW ? 768 : 1024, { uZ: [1.3, Math.tan(12.5 * RAD)] }, { hdr: 1 }) : null);
function galaxy(r, R, G, a, o = {}) { const m = galMap(); if (!m || !use(P_gal, { uC: [...r, R], uMg: 1.02, uG: M3.T(G), uA: [a, o.b ?? 1, 0, 0], uI: [o.irr ? 1 : 0, o.bs ?? 1, o.seed ?? 0, o.dust ?? 1], sM: [m, 0] })) return; blend('over'); depth(0, 0); quad4() }
const MWSTARS = { need() {
  if (this.ok) return; const R = rng(77), N = LOW ? 42000 : 105000, P = new Float32Array(N * 3), C = new Uint8Array(N * 4), S = new Float32Array(N), tg = Math.tan(12.5 * RAD), bA = Math.PI - 27 * RAD; let i = 0;
  while (i < N) {
    const u = R(); let x, y, z, c, s = .5 + R() ** 7 * 2.6, al = .18 + .82 * R() ** 3;
    if (u < .20) { const r = .30 * R() ** .9, t = R() * TAU, k = R() * 2 - 1, q = Math.sqrt(1 - k * k), a = [r * q * Math.cos(t), r * q * Math.sin(t) * .42, r * k * .38]; x = a[0] * Math.cos(bA) - a[1] * Math.sin(bA); y = a[0] * Math.sin(bA) + a[1] * Math.cos(bA); z = a[2]; c = [255, 205, 160] }
    else if (u < .235) { const r = .15 + .95 * R() ** 1.6, t = R() * TAU, k = R() * 2 - 1, q = Math.sqrt(1 - k * k); x = r * q * Math.cos(t); y = r * q * Math.sin(t); z = r * k; c = [255, 215, 180]; s *= .8; al *= .5 }
    else { const r = clamp(-Math.log(1 - R() * .96) * .30, .1, 1.05), a = (R() * 4) | 0, t0 = bA + a * Math.PI / 2 + Math.log(r / .25) / tg, inArm = R() < .74, t = inArm ? t0 + gauss(R) * (.20 + .10 * r) : R() * TAU; x = r * Math.cos(t); y = r * Math.sin(t); z = gauss(R) * (.007 + .012 * r); const q = R(); c = inArm ? (q < .72 ? [170, 200, 255] : q < .80 ? [255, 130, 165] : [255, 240, 225]) : [255, 220, 185]; if (q > .72 && q < .80 && inArm) s *= 1.7 }
    P.set([x, y, z], i * 3); C.set([...c, al * 255], i * 4); S[i] = s; i++
  } this.b = pointBuf(P, C, S); this.ok = 1
} };
const HALO = P_ln && prog('halo', BALLV, FSH + `uniform vec4 uC;uniform vec2 uA;void main(){vec3 ro=-uF.xyz*DD-uC.xyz,rd=ray();float b=dot(ro,rd),d=sqrt(max(dot(ro,ro)-b*b,0.))/uC.w;float n=fbm((ro+rd*-b)/uC.w*3.+TIME*.01);o=vec4(vec3(.42,.50,1.)*uA.x*(exp(-d*3.2)*.5+.12*ss(1.,.3,d))*(.55+.9*n)*ss(1.,.82,d),0.);}`);
/* karłowate sąsiadki: l, b, odległość w kpc, rozmiar */
const DWARF = [[25.34, -18.4, 490, 2], [118.96, -3.33, 794, 1.6], [129.74, -60.58, 755, 1.8], [120.72, -21.14, 824, 2.2], [121.15, -21.98, 785, 2.4], [119.82, -14.25, 712, 1.4], [120.79, -14.48, 617, 1.5], [75.86, -73.62, 933, 1.4], [196.9, 52.42, 798, 1], [225.99, 49.11, 254, 1], [220.17, 67.23, 233, .9], [237.1, -65.65, 147, 1.1], [287.53, -83.16, 86, .9], [86.37, 34.72, 76, .7], [104.97, 44.8, 76, .7], [260.11, -22.22, 105, .7], [243.5, 42.27, 86, .7], [5.57, -14.17, 26, 1.2], [94.77, -43.55, 920, 1], [34.05, -31.34, 1072, .9], [322.91, -47.37, 887, .8], [101.5, -72.86, 755, .9], [272.16, -68.95, 415, .8], [74.31, 79.82, 218, .7], [121.68, -24.82, 745, .8], [128.87, -29.17, 652, .8], [119.37, -26.26, 748, .8], [109.47, -9.95, 762, .8], [21.06, -16.29, 1067, .9], [262.1, 23.07, 1300, 1.3], [246.15, 39.88, 1432, 1.2], [233.2, 43.78, 1426, 1.2]];
const LGB = { need() { if (this.ok) return; const P = [], C = [], S = [], R = rng(6); for (const [l, b, d, s] of DWARF) { const c = V.mul(galDir(l, b), d / 1000); for (let i = 0; i < 70; i++) { const q = V.mul([gauss(R), gauss(R), gauss(R)], .0042 * s); P.push(...V.add(c, q)); C.push(220, 220, 255, 40 + 150 * R()); S.push(.5 + R()) } P.push(...c); C.push(255, 236, 215, 110); S.push(2.6 * s ** .5) } this.b = pointBuf(new Float32Array(P), new Uint8Array(C), new Float32Array(S)); this.ok = 1 } };

/* ---------- czarna dziura: promienie światła liczone krok po kroku w metryce Schwarzschilda ---------- */
const P_bh = prog('bh', BALLV, FSH + `uniform vec4 uC;uniform float uA;uniform mat3 uG;vec3 sky(vec3 d){vec3 q=d*34.,i=floor(q),k=h13(dot(i,vec3(1.,57.,113.)));float s=step(.72,k.z)*ss(.085,.0,length(fract(q)-.5-(k-.5)*.7))*(.5+3.*k.x*k.x);float m=exp(-abs(d.z+.3*d.x)*5.);return vec3(.55,.66,1.)*s*1.4+vec3(.30,.24,.22)*m*fbm(d*6.)*.35;}
void main(){vec3 ro=uG*(-uF.xyz*DD-uC.xyz)/uC.w*13.,rd=uG*ray();float b=dot(ro,rd),R0=13.;float h=b*b-dot(ro,ro)+R0*R0;if(h<0.)discard;vec3 p=ro+rd*max(0.,-b-sqrt(h)),v=rd;vec3 L=vec3(0.);float T=1.;vec3 hv=cross(p,v);float h2=dot(hv,hv);bool cap=false;
for(int i=0;i<150;i++){float r2=dot(p,p),r=sqrt(r2);if(r<1.){cap=true;break;}if(r>13.6&&dot(p,v)>0.)break;float dt=clamp((r-.92)*.17,.028,.75);vec3 a=-1.5*h2*p/(r2*r2*r);vec3 np=p+v*dt;v=normalize(v+a*dt);
if(p.z*np.z<0.){float k=p.z/(p.z-np.z);vec3 q=mix(p,np,k);float rr=length(q.xy);if(rr>2.6&&rr<10.5){float om=1.7/pw(rr,1.5);float ang=atan(q.y,q.x)-TIME*om*1.6;float n=fbm(vec3(vec2(cos(ang),sin(ang))*rr*1.1,rr*2.6))*.7+fbm(vec3(rr*7.,vec2(cos(ang),sin(ang))*2.))*.5;float tp=pw(2.6/rr,.75);vec3 tn=normalize(vec3(-q.y,q.x,0.));float be=clamp(.72/sqrt(rr-.9),.0,.7);float dp=1./(1.+be*dot(tn,v));float br=pw(dp,3.2)*tp*ss(2.6,3.2,rr)*ss(10.5,6.,rr)*(.25+1.5*n*n);vec3 c=mix(vec3(1.,.32,.08),vec3(1.,.82,.62),sat(tp*dp-.15));c=mix(c,vec3(.80,.88,1.),sat(tp*dp-1.05));float al=sat(br*1.25);L+=T*c*br*3.4;T*=1.-al*.82;}}p=np;}
if(!cap)L+=T*sky(v);float ed=ss(0.,3.5,h);o=vec4(L*uA*ed,uA*ed);}`);

/* ---------- gwiazdy ---------- */
const P_sun = prog('sun', BALLV, FSH + `uniform vec4 uC;uniform vec4 uT;uniform vec2 uA;void main(){vec3 ro=-uF.xyz*DD-uC.xyz,rd=ray();float R=uC.w,b=dot(ro,rd),d2=dot(ro,ro)-b*b,h=R*R-d2;float px=R*uK.x/length(ro);
if(h>0.&&px>1.2){vec3 n=(ro+rd*(-b-sqrt(h)))/R;float mu=-dot(n,rd);float t=TIME*.03;float g=fbm(n*9.+t)*.55+fbm(n*26.-t*2.)*.45;float sp=ss(.33,.24,fbm(n*3.2+40.+t*.1));float lm=.35+.65*pw(mu,.55);vec3 c=uT.rgb*mix(vec3(1.,.62,.36),vec3(1.),lm)*(.62+.85*g)*lm*(1.-.65*sp);o=vec4(c*uT.a*2.7*uA.x,uA.x);return;}
float q=sqrt(d2)/R-1.;vec3 pr=(ro-rd*b)/R;float a=atan(dot(pr,uU.xyz),dot(pr,uR.xyz));float f=fbm(vec3(cos(a)*2.2,sin(a)*2.2,q*.5-TIME*.04));float co=exp(-q*2.3)*(.30+1.*f*f)+exp(-q*11.)*.8+.028/(1.+q*q*3.);co*=ss(uA.y-1.,uA.y*.25,q);o=vec4(uT.rgb*co*uT.a*uA.x*.9,0.);}`);
function star(r, R, col, a, o = {}) {
  const d = V.len(V.sub(r, cam.pos)), px = R * cam.F / d, sun = o.i ?? 1; if (px > .35) { if (!use(P_sun, { uC: [...r, R], uMg: o.mg ?? 5, uT: [...col, sun], uA: [a * sm(.35, 1.4, px), o.mg ?? 5] })) return; blend('over'); depth(o.dt ?? false, false); quad4() }
  /* z daleka: punkt o stałej wielkości */
  const f = 1 - sm(1, 7, px); if (f > 0) glow(r, col, a * f * (o.g ?? 1), o.px ?? 15)
}
const P_glow = prog('glow', HEAD + `uniform vec4 uC;void main(){gl_Position=uVP*vec4(uC.xyz,1.);gl_PointSize=uC.w*PX;if(gl_Position.w<uR.w)gl_Position=vec4(3.,3.,3.,1.);}`, FSH + `uniform vec4 uA;void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q);if(r>1.)discard;float c=exp(-r*r*90.)*7.+exp(-r*9.)*.9+.03/(r+.06)*ss(1.,.3,r);o=vec4(uA.rgb*c*uA.a,0.);}`);
function glow(r, col, a, px) { if (!use(P_glow, { uC: [...r, px * 2.4], uA: [...col, a] })) return; blend('add'); depth(0, 0); gl.bindVertexArray(emptyVao); gl.drawArrays(gl.POINTS, 0, 1) }

/* ---------- planety ---------- */
const P_pl = prog('pl', BALLV, FSH + `uniform vec4 uC;uniform mat3 uG;uniform vec4 uA;uniform vec4 uK2;uniform vec3 uAt,uSn;uniform sampler2D sT;uniform vec4 uRg;
vec4 eq(vec3 n){vec2 u=vec2(atan(n.y,n.x)/6.2831853+.5,.5-asin(clamp(n.z,-1.,1.))/PI);vec2 dx=dFdx(u),dy=dFdy(u);dx.x-=round(dx.x);dy.x-=round(dy.x);return textureGrad(sT,u,dx,dy);}
float cr(vec3 p){vec3 i=floor(p),f=fract(p);float m=0.;for(int x=0;x<2;x++)for(int y=0;y<2;y++)for(int z=0;z<2;z++){vec3 c=vec3(x,y,z),h=h13(dot(i+c,vec3(1.,57.,113.)));float d=length(c+h*.7-f),r=.18+.3*h.x*h.y;m+=ss(r,r*.75,d)*-.6+ss(r*1.25,r,d)*ss(r*.8,r,d)*.8;}return m;}
vec3 ring(float r,out float a){float x=(r-1.24)/(2.27-1.24);float n=textureLod(sN,vec3(r*3.1,.3,.7),0.).r*.6+textureLod(sN,vec3(r*11.,.1,.2),0.).r*.5;a=0.;if(x>0.&&x<1.){a=ss(0.,.22,x)*(.28+.9*ss(.28,.42,x))*(.55+.8*n);a*=1.-.93*ss(1.945,1.955,r)*ss(2.03,2.02,r);a*=ss(1.,.985,x);}return mix(vec3(.62,.54,.44),vec3(.93,.86,.74),n);}
void main(){vec3 ro=-uF.xyz*DD-uC.xyz,rd=ray();float R=uC.w,b=dot(ro,rd),h=b*b-dot(ro,ro)+R*R;vec3 col=vec3(0.);float al=0.,ts=1e9;vec3 sl=uG*uSn;
if(h>0.){ts=-b-sqrt(h);if(ts>0.){vec3 n=(ro+rd*ts)/R,q=uG*n;float mu=dot(n,uSn),vn=-dot(n,rd);vec3 c;if(uK2.x<.5)c=eq(q).rgb;else if(uK2.x<1.5){float f=fbm(q*4.)*.6+fbm(q*13.)*.4;float e=cr(q*5.)*.5+cr(q*13.)*.35+cr(q*31.)*.2;c=mix(vec3(.17,.15,.135),vec3(.52,.48,.44),f+.28*e);}else if(uK2.x<2.5){float f=fbm(vec3(q.xy*.6,q.z*5.));c=mix(vec3(.32,.66,.72),vec3(.62,.86,.88),.45+.5*f*ss(.0,1.,abs(q.z)));}else{vec3 w=vec3(q.xy*1.1,q.z*3.4+abs(q.x)*1.3);float f=fbm(w+fbm(w*1.7)*1.1),f2=fbm(vec3(q.xy*3.,q.z*9.+q.x*2.));c=mix(vec3(.74,.55,.30),vec3(.99,.90,.70),ss(.26,.74,f*.72+f2*.28));}
c*=uAt;float d=ss(-.02-uK2.z*.12,.6,mu)*(.25+.95*max(mu,0.));float sh=1.;if(uRg.x>.5){float t=-q.z/(abs(sl.z)<1e-3?1e-3:sl.z);if(t>0.){vec3 p=q+sl*t;float a;ring(length(p.xy),a);sh=1.-.75*a;}}
col=c*(d*1.32*sh+.006);col+=uK2.w*uAt*pw(1.-vn,3.)*d*vec3(.55,.75,1.)*.6;al=1.;float e=ss(0.,.012,sqrt(h)/R*vn+sqrt(h)/R*.02);al=1.;}else ts=1e9;}
if(uRg.x>.5){vec3 lo=uG*ro/R,ld=uG*rd;float t=-lo.z/(abs(ld.z)<1e-4?1e-4:ld.z);if(t>0.&&t*R<ts){vec3 p=lo+ld*t;float a;vec3 c=ring(length(p.xy),a);float bb=dot(p,sl),s2=dot(p,p)-bb*bb;float sh=bb<0.?ss(.97,1.03,sqrt(max(s2,0.))):1.;c*=(.30+.85*abs(sl.z)+.35*pw(sat(dot(ld,sl)),3.))*mix(.03,1.,sh)*1.25;col=mix(col,c,a);al=max(al,a);}}
if(al<.003)discard;o=vec4(col*uA.x,al*uA.x);}`);
/* p: {t:tekstura | m:1 Merkury | m:2 Uran, c:barwa, ob:nachylenie, rot:okres h, ring} */
function planet(r, R, G, sun, p, a) {
  const T = p.t ? texImg(p.t, { srgb: 1, rep: 1, px: p.px }) : null, d = V.len(V.sub(r, cam.pos)), px = R * cam.F / d;
  if (px > .5 && use(P_pl, { uC: [...r, R], uMg: p.ring ? 2.35 : 1.01, uG: M3.T(G), uA: [a * sm(.5, 1.6, px), 0, 0, 0], uK2: [p.m || 0, 0, p.at ? 1 : 0, p.at || 0], uAt: p.c || [1, 1, 1], uSn: sun, uRg: [p.ring ? 1 : 0, 0, 0, 0], sT: [T ? T.t : NULLT, 0] })) { blend('over'); depth(0, 0); quad4() }
  const f = 1 - sm(1.2, 6, px); if (f > 0) glow(r, p.g || [1, 1, 1], a * f * (p.gl ?? .34), p.px2 ?? 12)
}
const NULLT = gl && tex2(1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 128, 255]));

/* ---------- efemerydy: elementy JPL dla lat 1800–2050 ---------- */
const EL = {
  merkury: [.38709927, .20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593, 3.7e-7, 1.906e-5, -.00594749, 149472.67411175, .16047689, -.12534081], wenus: [.72333566, .00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, 3.9e-6, -4.107e-5, -.0007889, 58517.81538729, .00268329, -.27769418],
  ziemia: [1.00000261, .01671123, -1.531e-5, 100.46457166, 102.93768193, 0, 5.62e-6, -4.392e-5, -.01294668, 35999.37244981, .32327364, 0], mars: [1.52371034, .0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 1.847e-5, 7.882e-5, -.00813131, 19140.30268499, .44441088, -.29257343],
  jowisz: [5.202887, .04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -.00011607, -.00013253, -.00183714, 3034.74612775, .21252668, .20469106], saturn: [9.53667594, .05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -.0012506, -.00050991, .00193609, 1222.49362201, -.41897216, -.28867794],
  uran: [19.18916464, .04725744, .77263783, 313.23810451, 170.9542763, 74.01692503, -.00196176, -4.397e-5, -.00242939, 428.48202785, .40805281, .04240589], neptun: [30.06992276, .00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, .00026291, 5.105e-5, .00035372, 218.45945325, -.32241464, -.00508664],
  pluton: [39.48211675, .2488273, 17.14001206, 238.92903833, 224.06891629, 110.30393684, -.00031596, 5.17e-5, 4.818e-5, 145.20780515, -.04062942, -.01183482]
};
const jd = t => t / 86400000 + 2440587.5; SW.now = Date.now();
function elem(id, T) { const q = EL[id], g = i => q[i] + q[i + 6] * T, a = g(0), e = g(1), I = g(2) * RAD, L = g(3), w = g(4), O = g(5) * RAD; return { a, e, I, O, om: w * RAD - O, M: ((L - w) % 360) * RAD } }
const orbPt = (o, E) => { const x = o.a * (Math.cos(E) - o.e), y = o.a * Math.sqrt(1 - o.e * o.e) * Math.sin(E), c = Math.cos(o.om), s = Math.sin(o.om), X = c * x - s * y, Y = s * x + c * y, cO = Math.cos(o.O), sO = Math.sin(o.O), cI = Math.cos(o.I), sI = Math.sin(o.I); return [cO * X - sO * cI * Y, sO * X + cO * cI * Y, sI * Y] };
function kepE(o) { let E = o.M + o.e * Math.sin(o.M); for (let i = 0; i < 7; i++) E -= (E - o.e * Math.sin(E) - o.M) / (1 - o.e * Math.cos(E)); return E }
const helio = (id, t = SW.now) => { const o = elem(id, (jd(t) - 2451545) / 36525); return V.mul(orbPt(o, kepE(o)), AU) };
function moonPos(t = SW.now) { const d = jd(t) - 2451545, L = (218.316 + 13.176396 * d) * RAD, M = (134.963 + 13.064993 * d) * RAD, F = (93.272 + 13.22935 * d) * RAD; return V.sph(L + 6.289 * RAD * Math.sin(M), 5.128 * RAD * Math.sin(F), (385001 - 20905 * Math.cos(M)) * 1e3) }
const gmst = (t = SW.now) => (280.46061837 + 360.98564736629 * (jd(t) - 2451545)) % 360 * RAD;
/* Voyager 1 i 2: kierunek i odległość od Słońca; skalibrowane do 1 dnia świetlnego od Ziemi 18.11.2026, 10:16 UTC (NASA) */
const VOY = { 1: { d: V.sph(256.7 * RAD, 35.3 * RAD), r0: 172.385, v: 3.566 }, 2: { d: eqDir(20.09, -59.4), r0: 144.45, v: 3.18 } };
const voyR = (k, t = SW.now) => VOY[k].r0 + VOY[k].v * (t - Date.UTC(2026, 10, 18, 10, 16)) / 3.15576e10;
const voyPos = (k, t) => V.mul(VOY[k].d, voyR(k, t) * AU);
const ORB = { need() {
  if (this.ok) return; const T = (jd(SW.now) - 2451545) / 36525; this.l = {}; const sh = { merkury: [.75, .66, .58], wenus: [.95, .82, .58], ziemia: [.42, .68, 1], mars: [1, .48, .28], jowisz: [.95, .74, .52], saturn: [.95, .84, .58], uran: [.55, .90, .95], neptun: [.40, .55, 1], pluton: [.78, .66, .56] };
  for (const id in EL) { const o = elem(id, T), E0 = kepE(o), P = []; for (let i = 0; i <= 220; i++) P.push(orbPt(o, E0 - i / 220 * TAU)); this.l[id] = lineBuf([{ p: P, c: sh[id], a: t => .16 + .84 * (1 - t) ** 2.2, w: 1.25 }]) }
  const R = rng(17), belt = (n, f) => { const P = new Float32Array(n * 3), C = new Uint8Array(n * 4), S = new Float32Array(n); for (let i = 0; i < n; i++) { const [a, inc] = f(R), e = R() * .12, o = { a, e, I: inc, O: R() * TAU, om: R() * TAU }; P.set(orbPt(o, R() * TAU), i * 3); const g = 150 + R() * 90; C.set([g, g * .93, g * .85, 50 + 180 * R() ** 2], i * 4); S[i] = .5 + R() ** 5 * 1.6 } return pointBuf(P, C, S) };
  this.ab = belt(LOW ? 3500 : 7000, R => [2.1 + 1.25 * Math.sqrt(R()) - .04 * R(), Math.abs(gauss(R)) * .12]); this.kb = belt(LOW ? 4500 : 10000, R => [R() < .6 ? 42 + gauss(R) * 2.2 : 36 + R() * 16, Math.abs(gauss(R)) * (R() < .5 ? .05 : .22)]); this.ok = 1
} };
/* obłok Oorta */
const OORT = { need() { if (this.ok) return; const R = rng(3), N = LOW ? 9000 : 24000, P = new Float32Array(N * 3), C = new Uint8Array(N * 4), S = new Float32Array(N); for (let i = 0; i < N; i++) { const inner = R() < .42, r = inner ? .05 + .2 * R() ** 1.4 : .16 + .34 * R() ** .8, d = V.norm([gauss(R), gauss(R), gauss(R) * (inner ? .34 : 1)]); P.set(V.mul(d, r), i * 3); C.set([170 + 60 * R(), 200 + 40 * R(), 255, 40 + 190 * R() ** 2], i * 4); S[i] = .5 + R() ** 6 * 2.4 } this.b = pointBuf(P, C, S); this.ok = 1 } };
/* heliosfera: powłoka heliopauzy, szok końcowy i spiralny wiatr słoneczny */
const NOSE = V.sph(255.4 * RAD, 5.2 * RAD);
const P_hel = prog('hel', HEAD + `layout(location=0) in vec2 aU;uniform mat4 uM;uniform vec2 uH;centroid out vec3 vN,vP;centroid out float vX;vec3 sf(vec2 u){float th=u.x*PI,ph=u.y*PI*2.;float q=(1.-cos(th))*.5;float r=122.*(1.+.18*q+1.5*q*q*q*q);if(uH.x<.5)r=88.*(1.+.16*q);float w=sin(th);r*=1.+w*(.016*sin(ph*3.+th*3.)+.012*sin(ph*5.-th*4.+TIME*.15));return r*vec3(cos(th),sin(th)*cos(ph),sin(th)*sin(ph))/240.;}
void main(){vec3 p=sf(aU),a=sf(aU+vec2(.004,0.))-p,b=sf(aU+vec2(0.,.004))-p;vN=normalize(mat3(uM)*cross(a,b)+1e-6);vec4 w=uM*vec4(p,1.);vP=w.xyz;vX=p.x;gl_Position=uVP*w;}`, FSH + `centroid in vec3 vN,vP;centroid in float vX;uniform vec4 uA;void main(){vec3 v=normalize(vP+uF.xyz*DD);float f=1.-abs(dot(normalize(vN),v));float k=.03+pw(f,3.2)*.85;k*=ss(-1.12,-.35,vX)*(.75+.6*fbm(vP*5.+TIME*.05));o=vec4(uA.rgb*k*uA.a,0.);}`);
const HEL = { need() {
  if (this.ok) return; const n = 90, m = 96, A = new Float32Array((n + 1) * (m + 1) * 2), I = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { A.set([.002 + .996 * i / n, j / m], (i * (m + 1) + j) * 2); if (i < n && j < m) { const a = i * (m + 1) + j; I.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1) } }
  this.m = vao([[0, A, 2]], new Uint16Array(I)); const L = [], R = rng(8);
  for (let q = 0; q < 14; q++) for (const el of [-.5, -.2, .2, .5]) { const P = [], a0 = q / 14 * TAU + el * 2; for (let k = 0; k <= 44; k++) { const r = 2 + k * 2; const a = a0 - r / 13; P.push([r * Math.cos(el) * Math.cos(a) / 240, r * Math.cos(el) * Math.sin(a) / 240, r * Math.sin(el) / 240]) } L.push({ p: P, c: [1, .74, .42], a: t => .42 * (1 - t) ** .7 + .04, w: .8, s: R() }) }
  this.w = lineBuf(L); const J = []; for (let q = 0; q < 70; q++) { const b = R() * TAU, h = 40 + R() * 190, P = []; for (let k = 0; k <= 50; k++) { const x = 330 - k * 15, s = Math.max(h, x > 120 ? h : Math.sqrt(h * h * .5 + 122 * 122 * sm(150, -40, x) * (1 + .5 * sm(0, -300, x)))); P.push([x / 240, s * Math.cos(b) / 240, s * Math.sin(b) / 240]) } J.push({ p: P, c: [.42, .62, 1], a: t => .32 * Math.sin(Math.PI * t), w: .8, s: R() }) } this.i = lineBuf(J); this.ok = 1
} };
/* siatki ładowane z plików */
const MESH = {};
function mesh(name) {
  if (MESH[name]) return MESH[name]; const m = MESH[name] = { ok: 0 }; asJson(name + '.json').then(d => {
    const at = [[0, b64(d.p, Int16Array), 3, 's', true], [1, b64(d.nr, Int8Array), 3, 'b', true]]; if (d.col) at.push([2, b64(d.col), 4, 'B', true]); else if (d.a) { const a = b64(d.a), k = b64(d.m), q = new Uint8Array(d.n * 4); for (let i = 0; i < d.n; i++) { q[i * 4] = a[i]; q[i * 4 + 1] = k[i] } at.push([2, q, 4, 'B', true]) }
    m.v = vao(at, b64(d.f, Uint16Array)); m.c = d.c; m.ok = 1
  }).catch(e => console.warn('siatka', name, e.message)); return m
}
