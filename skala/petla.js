/* Skala Wszechświata: klimat skal, efekty wyróżnień i pętla renderowania. */
'use strict';
/* klimat: e, góra, dół, bloom, winieta, ziarno, aberracja, rozmycie brzegów, ekspozycja, ciemny tekst (0–1), bokeh tła, gwiazdy */
const KL = [
  [27.2, '#070a1c', '#04050c', .15, .42, .018, .012, 0, 1, 0, 0, 0], [24.8, '#080a20', '#05060f', .15, .42, .018, .012, 0, 1, 0, 0, 0], [21.1, '#070918', '#05060d', .15, .40, .018, .010, 0, 1, 0, 0, 0], [19.2, '#05070f', '#04050a', .14, .40, .018, .010, 0, 1, 0, 0, .5], [17.4, '#04050b', '#030409', .14, .40, .018, .008, 0, 1, 0, 0, 1],
  [9, '#030409', '#020306', .13, .36, .016, .006, 0, 1, 0, 0, 1], [7.4, '#030509', '#020307', .12, .34, .014, .004, 0, 1, 0, 0, .9], [6.3, '#0a2036', '#06121f', .10, .30, .012, .004, 0, 1, 0, 0, .15], [5.2, '#5f93b8', '#2c5a7c', .08, .24, .010, .003, 0, 1, 0, 0, 0], [3.2, '#a9cfe0', '#7fb0c8', .07, .20, .010, .003, 0, 1, .15, 0, 0],
  [.36, '#9fcbe3', '#e6d8bc', .09, .30, .010, .003, .2, .93, 1, 0, 0], [-1.55, '#1d3a46', '#3a2a20', .10, .26, .012, .006, .55, 1, 0, .25, 0], [-2.5, '#14303c', '#2c1a12', .13, .32, .012, .008, .85, 1, 0, .4, 0], [-3.2, '#4a0c0a', '#160203', .14, .32, .014, .010, .8, 1, 0, .5, 0], [-4.2, '#5e120e', '#1a0304', .13, .32, .012, .010, .75, 1, 0, .5, 0], [-4.95, '#5a1412', '#180406', .13, .32, .012, .008, .6, 1, 0, .45, 0],
  [-5.3, '#3a1a66', '#100624', .13, .32, .012, .008, .7, 1, 0, .5, 0], [-6.2, '#2f1a66', '#0a0520', .13, .32, .012, .008, .7, 1, 0, .5, 0], [-7.1, '#143a68', '#050c1e', .12, .32, .012, .006, .6, 1, 0, .4, 0], [-8.1, '#12405e', '#040c1a', .12, .32, .012, .005, .45, 1, 0, .3, 0], [-8.75, '#0e4250', '#03141c', .13, .32, .014, .006, .4, 1, 0, .3, 0],
  [-9.3, '#0b4450', '#041d27', .13, .34, .014, .008, .2, 1, 0, .5, 0], [-10.6, '#03141a', '#020a0e', .15, .40, .016, .008, 0, 1, 0, .2, 0], [-13.2, '#070303', '#040202', .15, .40, .016, .008, 0, 1, 0, 0, 0], [-14.1, '#3a1008', '#120403', .15, .38, .016, .010, .2, 1, 0, .5, 0], [-14.7, '#170b2e', '#08040f', .16, .38, .016, .012, .15, 1, 0, .3, 0],
  [-16.4, '#040308', '#020203', .16, .42, .018, .010, 0, 1, 0, 0, 0], [-31.9, '#020203', '#010102', .16, .42, .018, .010, 0, 1, 0, 0, 0], [-32.9, '#6d6d70', '#39393d', .10, .26, .012, .008, 0, 1, .4, 0, 0], [-33.6, '#f1f0ec', '#dcdbd8', .05, .12, .008, .006, 0, 1, 1, .1, 0], [-34.1, '#fbfaf7', '#eceae6', .04, .10, .006, .006, 0, 1, 1, .1, 0]
].map(k => ({ e: k[0], top: hex(k[1]), bot: hex(k[2]), v: k.slice(3) }));
function env(e) { let i = 0; while (i < KL.length - 2 && e < KL[i + 1].e) i++; const a = KL[i], b = KL[i + 1], t = sm(0, 1, (a.e - e) / (a.e - b.e)); return { top: V.mix(a.top, b.top, t), bot: V.mix(a.bot, b.bot, t), v: a.v.map((x, k) => lerp(x, b.v[k], t)) } }
const mixEnv = (a, b, t) => ({ top: V.mix(a.top, b.top, t), bot: V.mix(a.bot, b.bot, t), v: a.v.map((x, i) => lerp(x, b.v[i], t)) });
/* odnogi trzymają klimat swojego miejsca: sonda zostaje w próżni, wirus w osoczu */
const klE = ch => { let m = -99; for (const n of ch) if (n.kl !== undefined) m = n.kl; return Math.max(cam.e, m) };
/* wyróżnienia pojęć: wartości dochodzą płynnie do celu */
const FX = {}; SW.fx = k => FX[k]?.v || 0; SW.light = (k, on = 1) => { if (k) (FX[k] = FX[k] || { v: 0 }).to = on };
SW.t = 0; SW.birth = 1; SW.boost = 0; SW.solo = 0; SW.flash = 0; SW.voice = 0;
const hooks = SW.hooks = [];     /* interfejs dopisuje tu swoje funkcje na klatkę */

const P_blk = [];
/* na wyspie z ciemnym piaskiem podkład pod tekstem jest mocniejszy */
const DARKSAND = ISL.id === 'gomera' ? .9 : 0, scrimNow = () => { const s = SW.scrim || [.62, .5, .3, 0]; return DARKSAND ? [s[0], s[1], Math.min(.94, s[2] * (1 + DARKSAND * beachA())), s[3]] : s };
let QS = 1, ema = 14, still = 0, lastT = 0, lost = false, frameNo = 0;
const insets = SW.insets = { l: 0, r: 0, t: 0, b: 0 };      /* obszar zajęty przez panele: środek obrazu się odsuwa */
const view = { l: 0, r: 0, t: 0, b: 0 };
function size() {
  const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, LOW ? 2 : 2); cam.w = w; cam.h = h; SW.dpr = dpr;
  const W = Math.round(w * dpr), H = Math.round(h * dpr); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H }
  const cap = LOW ? 1.5e6 : 3.4e6, s = Math.min(1, Math.sqrt(cap / (W * H))) * QS; const q = 8; targets(Math.max(64, Math.round(W * s / q) * q), Math.max(64, Math.round(H * s / q) * q))
}
function layoutView(dt) {
  const k = dt > 0 ? 1 - Math.exp(-dt * 6) : 1; for (const i in view) view[i] = lerp(view[i], insets[i], k); const bar = KINO.bars * cam.h / 2;
  /* w bardzo małym oknie marginesy kurczą się razem, żeby obraz zawsze miał miejsce */
  const fit = (n, a, b) => { const m = Math.min(n * .8, Math.max(110, n * .22)), q = Math.min(1, (n - m) / Math.max(1, a + b)); return [a * q, n - (a + b) * q] };
  const [l, aw] = fit(cam.w, view.l, view.r), [t, ah] = fit(cam.h, Math.max(view.t, bar), Math.max(view.b, bar)); cam.X0 = l + aw / 2; cam.Y0 = t + ah / 2; cam.W = SW.phone && cam.h > cam.w ? Math.min(aw * 1.2, ah * .98) : Math.min(aw, ah) * .94; cam.F = cam.W * cam.D0 * cam.wide; cam.D = cam.D0 * cam.wide * (1 - cam.dolly)
}
function render(E) {
  FRAME++; solveCam(); uploadCam(); gl.bindFramebuffer(gl.FRAMEBUFFER, RT.ms.b); gl.viewport(0, 0, RT.w, RT.h); gl.depthMask(true); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const eA = klE(cam.A), eB = cam.B ? klE(cam.B) : eA, k = !cam.B || eA === eB ? env(eA) : mixEnv(env(eA), env(eB), cam.m); SW.env = k; blend(0); depth(0, 0); if (use(P_bg, { uA: k.top, uB: k.bot, uS: [k.v[7], 0] })) full(); drawSky(k.v[8]); KINO.sky();
  for (const s of SC) {
    const n = s.node || (s.node = NODES[s.n]), S = n.z / cam.vu; let near = S > s.lo * .02 && S < s.hi * 40; if (near && !s.on) { s.on = 1; s.need && s.need() } if (S < s.lo || S > s.hi) continue; const r = relOf(n); if (!s.any && V.len(r) - S * 2 > 5e5) continue;
    const a = sm(s.lo, s.lo * s.f0, S) * (1 - sm(s.hi / s.f1, s.hi, S)); if (a < .003) continue; if (s.clr) { gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT) } s.draw({ a, s: S, r, node: n, k })
  }
  KINO.draw(k);
  const v = k.v; post({ ...KINO.lens(k), bloom: v[0] * (1 + .35 * SW.voice), vign: v[1], grain: v[2], ab: v[3] + SW.boost * .10, blur: v[4], speed: REDUCE ? 0 : SW.boost, expo: v[5] * (1 + KINO.swell), flash: SW.flash, fcol: SW.fcol, scrim: scrimNow(), tint: V.mix(V.mul(k.bot, .55), V.mix(k.bot, [1, 1, 1], .55), v[6]) })
}
SW.ink = () => SW.env ? SW.env.v[6] : 0;
function frame(ts) {
  requestAnimationFrame(frame); if (lost || document.hidden || SW.pauza) return; const dt = Math.min(.1, (ts - lastT) / 1000 || .016);
  /* bez ruchu wystarczy 30 klatek na sekundę */
  if (still > 90 && ts - lastT < 30) return; lastT = ts; SW.tick(dt, ts);
}
SW.tick = (dt, ts) => {
  if (!REDUCE) SW.t += dt; pump(); frameNo++;
  for (const k in FX) { const f = FX[k]; f.v += ((f.to || 0) - f.v) * (1 - Math.exp(-dt * 3)) }
  const e0 = cam.e, y0 = cam.yaw; for (const h of hooks) h(dt, ts); KINO.step(dt); layoutView(dt); size(); still = Math.abs(cam.e - e0) > 1e-5 || Math.abs(cam.yaw - y0) > 1e-3 || SW.busy ? 0 : still + 1;
  render(); if (SW.after) SW.after(dt);
  /* jakość dopasowuje się do urządzenia */
  if (!SW.q && still < 60 && frameNo > 30) { ema = lerp(ema, dt * 1000, .06); if (ema > 27 && QS > .5) { QS = Math.max(.5, QS * .88); ema = 17 } else if (ema < 14 && QS < 1) { QS = Math.min(1, QS * 1.04); ema = 16 } }
}
SW.start = () => { if (!SW.ok) return false; initPost(); size(); layoutView(0); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; SW.onlost && SW.onlost() }); requestAnimationFrame(frame); return true };
/* do testów: jedna klatka w wybranym miejscu */
SW.shot = async (id, e, o = {}) => { const n = NODES[id]; cam.A = chain(n); cam.B = null; cam.m = 0; cam.e = e ?? eOf(n); cam.yaw = o.yaw || 0; cam.pit = o.pit || 0; cam.sy = o.sy || 0; cam.sp = o.sp || 0; cam.roll = o.roll || 0; cam.wide = o.wide || 1; cam.dolly = o.dolly || 0; SW.t = o.t ?? 12; for (let i = 0; i < 60; i++) { pump(); layoutView(0); size(); render(); await new Promise(r => setTimeout(r, 60)); if (!waiting.length && i > (o.w ?? 6)) break } return cam.e };
