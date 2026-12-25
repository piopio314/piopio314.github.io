/* Skala Wszechświata: warsztat filmowy. Gradacja koloru i obiektyw dla każdej skali, przelot przez skale, reżyser kamery. */
'use strict';
const KINO = (() => {
  /* gradacja: e, kontrast, nasycenie, podniesienie czerni, halacja, flary, snopy, próg jasności, ton cieni, ton świateł, barwa smug */
  const G = [
    [27.2, 1.12, 1.18, .004, .10, .16, 0, 1.0, [.92, .97, 1.12], [1.06, 1, .94], [1, .62, .34]], [24.8, 1.14, 1.2, .004, .10, .22, 0, 1.0, [.9, .96, 1.14], [1.05, 1, .96], [.55, .62, 1]], [21.1, 1.14, 1.18, .004, .12, .20, .10, 1.1, [.92, .97, 1.12], [1.07, 1, .93], [1, .74, .5]], [17.4, 1.12, 1.16, .003, .12, .34, 0, .9, [.92, .97, 1.12], [1.04, 1, .97], [.5, .66, 1]],
    [13.3, 1.12, 1.16, .003, .14, .34, .35, 1.0, [.9, .97, 1.12], [1.07, 1, .92], [1, .72, .42]], [9, 1.12, 1.14, .003, .12, .30, .4, 1.0, [.92, .97, 1.1], [1.05, 1, .95], [.5, .68, 1]], [7.2, 1.13, 1.16, .003, .10, .20, .3, 1.2, [.9, .98, 1.1], [1.06, 1, .94], [.6, .76, 1]], [5.2, 1.10, 1.14, .002, .04, .03, 0, 1.6, [.93, .99, 1.07], [1.05, 1, .95], [.8, .9, 1]],
    [2, 1.20, 1.16, .002, .04, .05, 0, 1.6, [.93, .99, 1.07], [1.05, 1, .94], [1, .92, .8]], [.36, 1.24, 1.16, .002, .04, .06, 0, 1.6, [.93, 1, 1.07], [1.06, 1, .93], [1, .92, .8]], [-1.7, 1.10, 1.14, .004, .12, .12, 0, 1.2, [.88, .98, 1.12], [1.08, 1, .92], [1, .7, .5]], [-3.3, 1.10, 1.12, .004, .16, .10, .25, 1.0, [1.02, .95, 1.02], [1.07, 1, .92], [1, .5, .35]],
    [-4.95, 1.10, 1.12, .004, .14, .10, .3, 1.0, [1, .95, 1.06], [1.07, 1, .92], [1, .55, .4]], [-6.2, 1.10, 1.16, .004, .10, .12, 0, 1.0, [.95, .95, 1.14], [1.05, .99, 1], [.75, .55, 1]], [-8.1, 1.10, 1.16, .004, .08, .14, 0, 1.0, [.9, .99, 1.13], [1.05, 1, .95], [.5, .8, 1]], [-9.3, 1.12, 1.18, .004, .08, .30, .6, .8, [.9, 1, 1.08], [1.05, 1, .95], [.4, .95, 1]],
    [-14.1, 1.12, 1.16, .004, .16, .24, .4, 1.0, [1.02, .95, 1.02], [1.06, 1, .92], [1, .5, .28]], [-14.8, 1.12, 1.20, .004, .10, .22, .3, 1.1, [.95, .95, 1.14], [1.04, 1, 1], [.65, .5, 1]], [-18.6, 1.12, 1.16, .003, .10, .38, .5, .7, [.95, .95, 1.12], [1.04, 1, 1], [.7, .6, 1]], [-32, 1.12, 1.16, .003, .10, .34, .4, .7, [.95, .95, 1.12], [1.04, 1, 1], [.8, .6, 1]],
    [-33.4, 1.05, 1.2, 0, 0, 0, 0, 2, [.90, .97, 1.12], [1.02, 1, .97], [1, 1, 1]], [-34.2, 1.05, 1.25, 0, 0, 0, 0, 2, [.97, 1, 1.04], [1.02, 1, .98], [1, 1, 1]]
  ];
  const mix = (a, b, t) => a.map((v, i) => Array.isArray(v) ? V.mix(v, b[i], t) : lerp(v, b[i], t));
  function grade(e) { let i = 0; while (i < G.length - 2 && e < G[i + 1][0]) i++; const a = G[i], b = G[i + 1]; return mix(a, b, sm(0, 1, (a[0] - e) / (a[0] - b[0]))) }
  const K = { swell: 0, rack: 0, bars: 0, v: 0, flow: 0 };

  /* skąd pada światło w kadrze: Słońce w Układzie, dalej środek kadru */
  function light() { const e = cam.e, sun = NODES.slonce, s = relOf(sun); if (e > 6.4 && e < 16.5) { const p = project(s), big = RSUN / cam.vu; return p.d > .05 ? [p.x / cam.w, 1 - p.y / cam.h, (1 - sm(.6, 1.6, Math.abs(p.x / cam.w - .5) * 2)) * (1 - .9 * sm(.04, .25, big))] : [0, 0, 0] } return [cam.X0 / cam.w, 1 - cam.Y0 / cam.h, 1] }
  K.lens = () => { const g = grade(cam.B ? klE(cam.m > .5 ? cam.B : cam.A) : klE(cam.A)), l = light(), q = 1 + .5 * SW.voice + 1.1 * K.swell; return { con: g[1], sat: g[2], lift: g[3], hal: g[4], lens: g[5] * q, ray: g[6] * l[2] * (1 + .6 * SW.voice), thr: g[7], sh: g[8], hi: g[9], streak: g[10], lx: l[0], ly: l[1], bars: K.bars, rack: K.rack } };

  /* ---------- przelot: pył zaczepiony w skali, więc przy zanurzaniu mija kamerę ---------- */
  const P_wrp = prog('wrp', HEAD + `uniform vec4 uA,uB;uniform vec3 uC1,uC2;out vec4 vC;out vec2 vQ;void main(){float id=float(gl_InstanceID);vec3 h=h13(id*.317+3.),h2=h13(id*.731+9.);float sp=uB.z,f=fract(h.x-uB.x/sp+h2.x),lr=uB.y+f*sp;float ct=h.y*2.-1.,ph=h.z*6.2831853,st=sqrt(1.-ct*ct);vec3 d=uR.xyz*st*cos(ph)+uU.xyz*st*sin(ph)+uF.xyz*ct;
float dl=uB.w*(.6+.8*h2.y);vec3 a=d*pow(10.,lr-dl*.5),b=d*pow(10.,lr+dl*.5);vec4 p=uVP*vec4(a,1.),q=uVP*vec4(b,1.);float n=uR.w*2.;if(p.w<n||q.w<n){gl_Position=vec4(3.,3.,3.,1.);return;}vec2 H=uV.xy*.5,s0=p.xy/p.w*H,s1=q.xy/q.w*H,D=s1-s0;float L=length(D);D=L>.01?D/L:vec2(1.,0.);vec2 N=vec2(-D.y,D.x);float e=float(gl_VertexID>>1),sd=float((gl_VertexID&1)*2-1);
float dm=min(p.w,q.w),w=PX*clamp(uA.y*(.5+1.4*h2.z)/dm,.7*uA.z,3.4*uA.z);vec4 c=e<.5?p:q;vec2 of=N*sd*(w+PX)+D*(e*2.-1.)*(w+PX);gl_Position=vec4(c.xy+of/H*c.w,c.z,c.w);vQ=vec2(sd*(w+PX)/w,e*2.-1.);
float al=ss(0.,.18,f)*ss(1.,.75,f)*ss(n,n*6.,dm)*(.25+.75*h2.z);vC=vec4(mix(uC1,uC2,h2.y),al*uA.x/(1.+L*.0035/PX));}`,
    FSH + `in vec4 vC;in vec2 vQ;void main(){float a=exp(-vQ.x*vQ.x*2.2)*(1.-pw(abs(vQ.y),6.));o=vec4(vC.rgb*vC.a*a,0.);}`);
  const DUST = LOW ? 560 : 1100, FAT = LOW ? 1.6 : 1;

  /* ---------- lejek: powierzchnia bez końca tam, gdzie nie ma nic do pokazania ---------- */
  const FU = LOW ? 90 : 150, FV = LOW ? 40 : 64;
  const P_fun = prog('fun', HEAD + `uniform vec4 uA,uB;uniform vec3 uC1,uC2;out vec4 vC;void main(){int i=gl_VertexID%${FU},j=gl_VertexID/${FU};float sp=2.4,f=fract((float(j)+.5)/${FV}.-uB.x/sp),lr=-1.25+f*sp,r=pow(10.,lr);float k=log(r)*1.;float a=(float(i)+.5*float(j&1))/${FU}.*6.2831853+uB.y*(.6-.35*lr);
float wv=sin(a*3.+k*2.6-TIME*.55)*.5+sin(a*5.-k*3.8+TIME*.38)*.32+sin(a*2.+TIME*.21)*.3;vec3 p=vec3(cos(a)*r,sin(a)*r,r*(-.30+.105*wv)-.10);gl_Position=uVP*vec4(p.x*uR.xyz+p.y*normalize(uF.xyz-uU.xyz*dot(uF.xyz,uU.xyz))+p.z*uU.xyz,1.);float d=max(gl_Position.w,1e-3);gl_PointSize=PX*clamp(4.2*uA.y*pow(r,.35)/d,uA.y,7.*uA.y);float al=ss(0.,.22,f)*ss(1.,.62,f)*ss(.1,.6,d);vC=vec4(mix(uC1,uC2,sat(.5+.75*wv)),uA.x*al*(.20+1.1*sq(sat(.5+.6*wv))));if(d<uR.w*4.)gl_Position=vec4(3.,3.,3.,1.);}`,
    FSH + `in vec4 vC;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;o=vec4(vC.rgb*vC.a*(1.-r),0.);}`);

  /* ---------- głębokie pole: tysiąc odległych galaktyk zamiast pustej czerni ---------- */
  const P_dee = prog('dee', HEAD + `uniform vec4 uA;out vec4 vC;flat out vec4 vG;void main(){float id=float(gl_VertexID);vec3 h=h13(id*.531+1.),k=h13(id*.213+77.);float c=h.x*2.-1.,p=h.y*6.2831853,s=sqrt(1.-c*c);gl_Position=uVP*vec4(s*cos(p),s*sin(p),c,0.);float m=pow(h.z,9.);float z=PX*(2.+3.*k.x+uA.y*m);gl_PointSize=z;gl_Position.z=0.;if(gl_Position.w<1e-3)gl_Position=vec4(3.,3.,3.,1.);
vec3 col=k.y<.45?mix(vec3(1.,.55,.28),vec3(1.,.80,.58),k.z):k.y<.8?mix(vec3(.55,.70,1.),vec3(.85,.90,1.),k.z):vec3(1.,.42,.30);vC=vec4(col,uA.x*(.16+.5*k.x*k.x+1.1*m));float a=k.z*3.1416;vG=vec4(cos(a),sin(a),mix(.28,1.,fract(k.z*7.)),step(.45,k.y)*step(k.y,.8));}`,
    FSH + `in vec4 vC;flat in vec4 vG;void main(){vec2 q=gl_PointCoord*2.-1.;q=vec2(q.x*vG.x+q.y*vG.y,(-q.x*vG.y+q.y*vG.x)/vG.z);float r=length(q);if(r>1.)discard;float a=atan(q.y,q.x+1e-4),sp=mix(1.,.55+.75*sq(.5+.5*cos(2.*a-5.5*log(r+.06))),vG.w*ss(.12,.4,r));o=vec4(vC.rgb*vC.a*(exp(-r*r*5.)*sp*.9+exp(-r*r*60.)*1.6)*(1.-r),0.);}`);
  K.sky = () => { const a = Math.min(1, sm(19.6, 21.4, cam.e) * (1 - .75 * sm(24.6, 26.2, cam.e))) * (cam.A.some(n => n.kl === 16 || n.star) ? 0 : 1); if (a > .01 && use(P_dee, { uA: [a * (LOW ? 1.2 : 1), LOW ? 20 : 17, 0, 0] })) { blend('add'); depth(0, 0); gl.bindVertexArray(emptyVao); gl.drawArrays(gl.POINTS, 0, LOW ? 700 : 1900) } };

  const tune = c => { const m = Math.max(...c, 1e-4); return V.mul(c, 1 / m) };
  K.draw = k => {
    const e = cam.e, lite = k.v[6], g = grade(klE(cam.A)), c1 = V.mix(tune(k.top), [1, 1, 1], .25), c2 = g[10];
    /* pustka między atomem a jądrem i wielka pustynia */
    const fu = Math.max(.42 * sm(-10.2, -11.2, e) * (1 - sm(-12.9, -13.7, e)), sm(-16.2, -17.8, e) * (1 - sm(-32.2, -33, e))); if (fu > .01 && use(P_fun, { uA: [fu * .55, FAT, 0, 0], uB: [e, SW.t * .03, 0, 0], uC1: e > -14 ? [.05, .35, .42] : [.16, .10, .55], uC2: e > -14 ? [.35, 1, .95] : V.mix([.95, .40, .85], [.45, .55, 1], .5 + .5 * Math.sin(e * .8)) })) { blend('add'); depth(0, 0); gl.bindVertexArray(emptyVao); gl.drawArrays(gl.POINTS, 0, FU * FV) }
    const v = K.flow, rest = e < 6 ? 0 : 0, a = Math.max(rest, sm(.35, 3.5, v)) * (1 - .72 * lite) * (1 - .8 * sm(3.4, 1.6, e) * sm(-1.8, -.6, e)); if (a < .01) return;
    if (use(P_wrp, { uA: [a * (LOW ? 1 : .85), 1.5 * FAT, FAT, 0], uB: [e, -1.15, 2.3, clamp(v * .030 * (LOW ? 1.25 : 1), .002, .4)], uC1: c1, uC2: c2 })) { blend('add'); depth(0, 0); gl.bindVertexArray(emptyVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, DUST) }
    /* każda potęga dziesiątki mija kamerę jako pierścień światła */
    for (let n = Math.floor(e) - 1; n <= Math.ceil(e) + 1; n++) { const R = 10 ** (n - e) * .5; ring([0, 0, 0], R, V.mix(c2, [1, 1, 1], .2), a * .55 * sm(.02, .2, R) * (1 - sm(1.2, 4.5, R))) }
  };

  /* ---------- zejście przez chmury: warstwa nad wyspą, którą kamera naprawdę przebija ---------- */
  const P_clo = prog('clo', QUADV, FSH + `uniform vec3 uO,uS,uSc,uHz;uniform mat3 uB;uniform vec4 uA;float den(vec3 p){float h=sat((p.z-1500.)/1100.),n=fbm(vec3(p.xy*.00024+vec2(TIME*.004,0.),p.z*.0003)),m=texture(sN,vec3(p.xy*.00013,p.z*.0004+.3)).b;float k=n*.62+m*.34;if(k<.44)return 0.;k+=.10*(n3(p*.0031)-.5);return ss(.56,.72,k-.10*abs(h-.35)*2.)*ss(0.,.18,h)*ss(1.,.45,h);}
void main(){vec3 rd=uB*ray();float iz=1./(abs(rd.z)<1e-3?1e-3:rd.z),a=(1500.-uO.z)*iz,b=(2600.-uO.z)*iz,t0=max(min(a,b),0.),t1=min(max(a,b),60000.);if(t1<=t0)discard;const int N=${LOW ? 6 : 9};float dt=(t1-t0)/float(N),j=h21(gl_FragCoord.xy+fract(TIME)*41.),T=1.;vec3 L=vec3(0.);float st=min(dt,900.);
for(int i=0;i<N;i++){vec3 p=uO+rd*(t0+(float(i)+j)*dt);float d=den(p);if(d<.01)continue;float s=den(p+uS*420.),k=1.-exp(-d*st*.0042);vec3 c=mix(uHz*.80,uSc*1.35,exp(-s*1.3))*(.80+.40*sat((p.z-1500.)/1100.));L+=T*k*c;T*=1.-k;if(T<.03)break;}
float f=exp(-t0/42000.);o=vec4(L*uA.x*f,(1.-T)*uA.x*f);}`);
  const cl = scene({ n: 'wyspa', key: 'chmury', lo: .05, hi: 200, f0: 1.01, f1: 1.01, any: 1, pre: [P_clo], draw(c) {
    const e = cam.e, a = sm(2.86, 3.05, e) * (1 - sm(4.75, 5.35, e)); if (a < .01 || V.len(c.r) > 60) return; const G = M3.T(gOf(c.node)), s = V.norm(M3.mv(G, sunNow())), k = SKYC(); s[2] = Math.max(s[2], .15);
    if (use(P_clo, { uO: M3.mv(G, camOf(c.r, cam.vu)), uS: V.norm(s), uB: G, uSc: k.s, uHz: V.mix(k.h, k.z, .3), uA: [a, 0, 0, 0] })) { blend('over'); depth(0, 0); full() } } });
  SC.pop(); SC.splice(SC.findIndex(s => s.key === 'plaza'), 0, cl);

  /* ---------- reżyser: łuk i przechył w locie, przeostrzenie przy lądowaniu, najazd podczas opowieści ---------- */
  let quiet = 9, onT = 0, touched = -99; addEventListener('pointerdown', e => { if (e.target === cv && KINO.flow < 1) touched = performance.now() }, true);
  let F = null, dir = 1, amp = 0, rest = 9, tn = 0, shake = 0;
  const wob = (t, k) => Math.sin(t * 1.13 + k) * .6 + Math.sin(t * 2.37 + k * 2.1) * .3 + Math.sin(t * 4.9 + k * 3.7) * .1;
  K.step = dt => {
    const UI = SW.ui, st = UI && UI.st; if (!st) return; if (REDUCE) { K.flow = 0; return } const f = st.fly, t = SW.t, to = (k, v, r) => { cam[k] += (v - cam[k]) * (1 - Math.exp(-dt * r)) };
    K.flow = lerp(K.flow, Math.min(st.v || 0, 30), 1 - Math.exp(-dt * 7)); K.bars = lerp(K.bars, st.tour && cam.w > 900 && cam.w > cam.h * 1.4 && cam.h > 640 ? clamp(1 - cam.w / 2.39 / cam.h, 0, .26) : 0, 1 - Math.exp(-dt * 2.4));
    /* na telefonie w locie i podczas opowieści zostaje sam obraz; dotknięcie na 5 sekund przywraca przyciski */
    const ph = UI.phone && UI.phone(), G = ph ? 1.45 : 1, talk = st.tour || UI.lektor && UI.lektor.state().now; SW.phone = ph ? 1 : 0;
    if (ph) { if (UI.grip && !f && K.flow < .3 && !(st.v > .3)) UI.grip = 0; const move = f || K.flow > 1.4 && !UI.grip; quiet = move ? 0 : quiet + dt; onT = move || talk ? onT + dt : 0; const want = UI.filmOk() && (move ? onT > .12 : talk ? onT > 1.1 && performance.now() - touched > 5000 : quiet < .8 && document.body.classList.contains('film')); UI.film(want) } else if (UI.film) UI.film(false);
    if (f && f !== F) { F = f; dir = -dir; amp = clamp(Math.abs(f.e1 - f.e0) / 2.2 + (f.far ? .45 : 0), .12, 1); UI.cue && UI.cue('lot', f.T, amp, f.e1 < f.e0) }
    if (f) {
      const x = clamp(f.t / f.T, 0, 1), s = Math.sin(Math.PI * x) ** 2; rest = 0; tn = 0; to('sy', dir * 34 * amp * s * Math.min(G, 1.3), 7); to('sp', 8 * amp * s, 7); to('roll', -dir * 9 * amp * Math.sin(TAU * x) * Math.sin(Math.PI * x), 7); to('wide', 1 - .30 * amp * s, 7); to('dolly', 0, 3);
      K.rack = Math.max(K.rack * Math.exp(-dt * 3), .8 * (1 - .35 * SW.ink()) * amp * sm(.66, .93, x)); shake = lerp(shake, .10 * Math.min(1, K.flow / 9), 1 - Math.exp(-dt * 4)); K.swell *= Math.exp(-dt * 3)
    } else {
      if (F) { F = null; K.swell = .30 * amp * (1 - .9 * SW.ink()); shake = .30 * amp; UI.cue && UI.cue('cel', 0, amp) }
      rest += dt; const say = SW.voice > .04 || UI.lektor && UI.lektor.state().now; tn = say ? tn + dt : Math.max(0, tn - dt * 1.5); const v = Math.min(1, K.flow / 6), k = 1 - v;
      to('sy', dir * 11 * G * Math.sin(rest * (ph ? .12 : .085)) * sm(0, 7, rest) * k, 1.4); to('sp', 2.2 * Math.sin(rest * .061 + 1) * sm(0, 7, rest) * k, 1.4); to('roll', dir * .8 * Math.sin(rest * .05) * k + clamp((st.tgt ?? cam.e) - cam.e, -1, 1) * 3 * v, 2.4); to('wide', 1 - .16 * v, 3); to('dolly', (.15 * G * sm(0, 17, tn) + .035 * (1 - Math.cos(rest * .11)) * sm(0, 6, rest)) * k, 1.2);
      K.rack *= Math.exp(-dt * 2.5); K.swell *= Math.exp(-dt * 1.7); shake = Math.max(.035, shake * Math.exp(-dt * 2.2))
    }
    if (K.rack < .004) K.rack = 0; if (K.swell < .002) K.swell = 0; cam.yaw += 0; cam.sy += wob(t, 0) * shake * dt * 6; cam.sp += wob(t, 5) * shake * dt * 6
  };
  return K
})();
