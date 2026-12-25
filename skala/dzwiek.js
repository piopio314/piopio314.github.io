/* Skala Wszechświata: dźwięk. Powstaje na żywo w przeglądarce. Przy zanurzaniu ton rośnie bez końca (złudzenie Sheparda), a każda skala ma swoją fakturę: szum morza, bicie serca, dzwonki atomów. */
'use strict';
(() => {
  const UI = SW.ui, b = UI.$('#b-dzwiek'), st = UI.st, SCALE = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3]; let A = null, on = false, duck = 1; const lvl = () => duck < 1 ? .066 : .27;
  const bump = (e, a, b, c, d) => sm(a, b, e) * (1 - sm(c, d, e)), rnd = (a, b) => a + Math.random() * (b - a);

  function build() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; const c = new AC(), G = v => { const g = c.createGain(); g.gain.value = v; return g }, R = c.sampleRate;
    const out = G(0), fx = G(0), dip = c.createBiquadFilter(), lp = c.createBiquadFilter(), comp = c.createDynamicsCompressor(); comp.threshold.value = -9; comp.ratio.value = 8; comp.knee.value = 6; comp.attack.value = .004;
    /* podkład ma wycięte pasmo mowy, efekty lotu idą osobno */ dip.type = 'peaking'; dip.frequency.value = 1500; dip.Q.value = .6; dip.gain.value = -3; lp.type = 'lowpass'; lp.frequency.value = 9000; out.connect(dip); dip.connect(lp); lp.connect(comp); fx.connect(comp); comp.connect(c.destination);
    const L = Math.floor(R * 3.4), ir = c.createBuffer(2, L, R); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / L) ** 3.4 } const rv = c.createConvolver(), wet = G(.6); rv.buffer = ir; rv.connect(wet); wet.connect(out);
    const nb = c.createBuffer(1, R * 5, R), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; const noise = (type, f, Q, to) => { const s = c.createBufferSource(), q = c.createBiquadFilter(), g = G(0); s.buffer = nb; s.loop = true; q.type = type; q.frequency.value = f; q.Q.value = Q; s.connect(q); q.connect(g); g.connect(to); s.start(0, Math.random() * 4); return { q, g } };
    const dr = G(.13), N = 8, vo = []; dr.connect(out); dr.connect(rv); for (const [m, a] of [[1, 1], [1.4983, .42]]) for (let i = 0; i < N; i++) { const o = c.createOscillator(), g = G(0); o.connect(g); g.connect(dr); o.start(); vo.push({ o, g, m, a, i }) }
    const wn = noise('bandpass', 300, 1.1, fx); return { c, out, fx, dip, lp, wn, rv, vo, N, sea: noise('lowpass', 620, .3, out), hiss: noise('highpass', 2600, .3, out), wind: noise('bandpass', 210, .7, out), rush: noise('bandpass', 300, .9, out), t: 0, next: 0, hb: 0, id: st.id, root: 55 }
  }
  /* pojedynczy ton: a narastanie, d wybrzmiewanie, k barwa */
  function ping(f, v, a, d, k = 0, wet = 1) {
    const { c, out, rv } = A, t = c.currentTime + .01, g = c.createGain(), o = c.createOscillator(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0002, t + a + d); o.frequency.value = f; o.connect(g);
    if (k) { const m = c.createOscillator(), mg = c.createGain(); m.frequency.value = f * k; mg.gain.setValueAtTime(f * .9, t); mg.gain.exponentialRampToValueAtTime(1, t + d * .6); m.connect(mg); mg.connect(o.frequency); m.start(t); m.stop(t + a + d + .1) } g.connect(out); if (wet) g.connect(rv); o.start(t); o.stop(t + a + d + .1)
  }
  function thump(v, f) { const { c, out } = A, t = c.currentTime + .005, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .62, t + .12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0003, t + .24); o.connect(g); g.connect(out); o.start(t); o.stop(t + .3) }

  /* sygnały od reżysera kamery: narastający przelot i miękkie uderzenie przy lądowaniu */
  UI.cue = (k, T, a, down) => {
    if (!on || !A || A.c.state !== 'running') return; const { c, fx, rv, wn } = A, t = c.currentTime + .01, g = wn.g.gain, f = wn.q.frequency;
    if (k === 'lot') { g.cancelScheduledValues(t); f.cancelScheduledValues(t); g.setTargetAtTime(.0001, t, .05); g.setTargetAtTime(.30 * a, t + T * .12, T * .16); g.setTargetAtTime(.0001, t + T * .56, T * .13); f.setValueAtTime(down ? 900 : 180, t); f.exponentialRampToValueAtTime(down ? 260 : 1300, t + T * .55); f.exponentialRampToValueAtTime(160, t + T);
      const o = c.createOscillator(), q = c.createGain(); o.frequency.setValueAtTime(down ? 96 : 44, t); o.frequency.exponentialRampToValueAtTime(down ? 40 : 98, t + T * .9); q.gain.setValueAtTime(.0001, t); q.gain.linearRampToValueAtTime(.16 * a, t + T * .5); q.gain.linearRampToValueAtTime(.0001, t + T * .95); o.connect(q); q.connect(fx); o.start(t); o.stop(t + T) }
    else { const o = c.createOscillator(), q = c.createGain(); o.frequency.setValueAtTime(74, t); o.frequency.exponentialRampToValueAtTime(33, t + .5); q.gain.setValueAtTime(.0001, t); q.gain.linearRampToValueAtTime(.55 * a, t + .02); q.gain.exponentialRampToValueAtTime(.0003, t + 1.9); o.connect(q); q.connect(fx); o.start(t); o.stop(t + 2); for (const [i, n] of [1, 1.5, 2, 2.5].entries()) setTimeout(() => A && on && ping(A.root * 8 * n, .05 * a, .02, 2.6), i * 70) }
  };

  function frame(dt) {
    if (!on || !A || A.c.state !== 'running') return; const { c, vo, N } = A, t = c.currentTime, e = cam.e, x = -e * .5 + 40, mid = lerp(2.2, 4.3, clamp((27 - e) / 60, 0, 1)); A.t += dt; const set = (p, v, k = .08) => p.setTargetAtTime(v, t, k);
    for (const q of vo) { const p = (q.i + x) % N, w = Math.exp(-(((p - mid) / 1.25) ** 2)) * sm(0, .5, p) * (1 - sm(N - .5, N, p)); set(q.o.frequency, 27.5 * 2 ** p * q.m, .03); set(q.g.gain, q.a * w * (1 + .18 * Math.sin(A.t * (.21 + q.i * .037) + q.i))) } A.root = 27.5 * 2 ** (x % 1);
    const swell = (.5 + .5 * Math.sin(A.t * TAU / 8.6)) ** 2, sea = bump(e, -.9, .2, 3.3, 4.8); set(A.sea.g.gain, sea * (.035 + .13 * swell), .3); set(A.sea.q.frequency, 380 + 620 * swell, .3); set(A.hiss.g.gain, sea * .011 * swell, .3); set(A.wind.g.gain, .055 * bump(e, 5.4, 7, 12, 14) * (.6 + .4 * Math.sin(A.t * .31)), .4);
    const v = Math.min(st.v || 0, 30); set(A.rush.g.gain, Math.min(.12, v * .011), .1); set(A.rush.q.frequency, 170 + v * 60, .1);
    const h = bump(e, -5.4, -4.4, .1, .75), ph = (SW.t * 1.12) % 1; if (h > .05) { if (ph >= .05 && A.hb < .05) thump(.5 * h, 62); if (ph >= .27 && A.hb < .27) thump(.32 * h, 74) } A.hb = ph;
    A.next -= dt; if (A.next <= 0 && !(e < 4.8 && e > -.9)) { const n = SCALE[Math.floor(Math.random() * 5)]; if (e > 4.8) { ping(A.root * 8 * n * (Math.random() < .35 ? 2 : 1), .028, .9, rnd(3.5, 6)); A.next = rnd(2.4, 5.5) } else if (e > -8.2) { ping(A.root * 16 * n, .03, .006, rnd(.25, .5)); A.next = rnd(.3, 1.3) } else if (e > -19) { ping(A.root * 32 * n, .016, .004, rnd(1.2, 2.4), 3.01); A.next = rnd(.5, 1.7) } else if (e > -32) { ping(A.root * 4 * n, .03, 1.4, 6); A.next = rnd(4, 8) } else { ping(A.root * 32 * n * rnd(.96, 1.04), .012, .002, .07, 1.41, 1); A.next = rnd(.03, .13) } }
    A.id = st.id
  }
  UI.sound = v => { v = v ?? !on; if (v && !A) A = build(); if (!A) { UI.note(J('Ta przeglądarka nie potrafi tworzyć dźwięku.', 'This browser cannot create sound.', 'Aquest navegador no pot crear so.')); return } on = v; b.setAttribute('aria-pressed', String(on)); b.querySelector('use').setAttribute('href', on ? '#i-dzwiek' : '#i-cisza'); b.title = on ? J('Wyłącz dźwięk', 'Turn sound off', 'Apaga el so') : J('Włącz dźwięk', 'Turn sound on', 'Engega el so'); if (on) A.c.resume(); A.out.gain.cancelScheduledValues(0); A.out.gain.setTargetAtTime(on ? lvl() : 0, A.c.currentTime, on ? .7 : .12); A.fx.gain.setTargetAtTime(on ? 1 : 0, A.c.currentTime, .1); if (!on) setTimeout(() => { if (!on) A.c.suspend() }, 700) };
  /* lektor mówi: podkład schodzi pod głos i wraca */
  UI.duck = v => { duck = v; if (!A || !on) return; const t = A.c.currentTime, k = v < 1 ? .22 : 1.1; A.out.gain.cancelScheduledValues(t); A.out.gain.setTargetAtTime(lvl(), t, k); A.dip.gain.setTargetAtTime(v < 1 ? -9 : -3, t, k); A.lp.frequency.setTargetAtTime(v < 1 ? 1800 : 9000, t, k); A.fx.gain.setTargetAtTime(v < 1 ? .35 : 1, t, k) }; UI.soundOn = () => on;
  b.addEventListener('click', () => UI.sound()); document.addEventListener('visibilitychange', () => { if (!A || !on) return; document.hidden ? A.c.suspend() : A.c.resume() }); SW.hooks.push(frame)
})();
