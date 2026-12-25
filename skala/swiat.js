/* Skala Wszechświata: drzewo świata. Każdy obiekt ma prawdziwe miejsce i rozmiar w metrach. */
'use strict';
const MPC = 1e6 * PC, KPC = 1e3 * PC;
const M31 = V.mul(galDir(121.17, -21.57), 778 * KPC), M33 = V.mul(galDir(133.61, -31.33), 860 * KPC), GC = V.mul(galDir(0, 0), 8.2 * KPC), LGC = V.mul(M31, .46);
const sunAz = p => { const d = V.mul(p, -1); return Math.atan2(d[1], d[0]) / RAD };
const REARTH = 6.371e6;
/* wyspy z satelity Sentinel-2 i modelu terenu Copernicus: [szer., dł., bok kadru w m, plaża u, v, kierunek morza (azymut), piasek, nazwa, kraj, szczyt m, opis] */
const ISLANDS = {
  moorea: { lat: -17.54, lon: -149.83, size: 21000, u: .8547, v: .2854, sea: 155, sand: '#ecd9b4', lag: 1, n: 'Moorea', kr: 'Polinezja Francuska', top: 1207, pk: [.578, .575] },
  gomera: { lat: 28.112, lon: -17.228, size: 28500, u: .112, v: .5764, sea: 262, sand: '#a8937c', n: 'La Gomera', kr: 'Wyspy Kanaryjskie', top: 1487, pk: [.5, .52] },
  rodrigues: { lat: -19.738, lon: 63.408, size: 31000, u: .805, v: .3392, sea: 95, sand: '#eedcb6', lag: 1, n: 'Rodrigues', kr: 'Mauritius', top: 398, pk: [.67, .34] },
  camiguin: { lat: 9.175, lon: 124.715, size: 24000, u: .227, v: .1215, sea: 325, sand: '#f3e6c8', lag: 1, n: 'Camiguin', kr: 'Filipiny', top: 1614, pk: [.455, .47] }
};
/* wybór wyspy: ta, nad którą Słońce stoi teraz najwyżej */
const sunEarth = () => V.norm(V.mul(helio('ziemia'), -1));
const earthG = () => M3.mm(EQ2EC, M3.rz(gmst()));
const ISL = (() => { const g = M3.T(earthG()), s = M3.mv(g, sunEarth()); let b = null; for (const k in ISLANDS) { const i = ISLANDS[k]; i.id = k; i.up = V.sph(i.lon * RAD, i.lat * RAD); i.alt = Math.asin(V.dot(i.up, s)) / RAD; if (!b || i.alt > b.alt) b = i } return b })();
const enu = (lat, lon) => { const a = lat * RAD, o = lon * RAD; return [-Math.sin(o), Math.cos(o), 0, -Math.sin(a) * Math.cos(o), -Math.sin(a) * Math.sin(o), Math.cos(a), Math.cos(a) * Math.cos(o), Math.cos(a) * Math.sin(o), Math.sin(a)] };
const SEAAZ = 90 - ISL.sea;                    /* kierunek morza jako kąt matematyczny w układzie wschód-północ */
const BEACH = [(ISL.u - .5) * ISL.size, (.5 - ISL.v) * ISL.size, 1.2];

node({ id: 'wszechswiat', z: 8.8e26, cam: { az: 20, el: 14, sway: 9 } });
node({ id: 'laniakea', in: 'wszechswiat', z: 4.9e24, pos: V.mul(LANI.ctr, MPC), cam: { az: -118, el: 20 } });
node({ id: 'grupa-lokalna', in: 'laniakea', z: 9.5e22, fr: 1.9, pos: V.add(V.mul(LANI.ctr, -MPC), LGC), cam: { az: 108, el: 30 } });
node({ id: 'droga-mleczna', in: 'grupa-lokalna', z: 9.5e20, pos: V.sub(GC, LGC), rot: GAL2EC, cam: { az: 152, el: 38, sway: 5 } });
node({ id: 'sasiedztwo', in: 'droga-mleczna', z: 1.89e17, pos: [-8.2 * KPC, 0, 20 * PC], abs: M3.I, cam: { az: 186, el: 20 }, turn: [.3, .95] });
node({ id: 'oort', in: 'sasiedztwo', z: 3e16, abs: M3.I, cam: { az: 176, el: 18 } });
node({ id: 'heliosfera', in: 'oort', z: 3.6e13, abs: M3.I, cam: { az: 166, el: 16, sway: 5 } });
node({ id: 'uklad-sloneczny', in: 'heliosfera', z: 1.5e13, abs: M3.I, cam: { az: 196, el: 33, sway: 4 } });
node({ id: 'planety-wewnetrzne', in: 'uklad-sloneczny', z: 4.56e11, abs: M3.I, cam: () => ({ az: sunAz(V.mul(helio('ziemia'), -1)) + 62, el: 40, sway: 4 }) });
node({ id: 'ziemia-ksiezyc', in: 'planety-wewnetrzne', z: 7.69e8, abs: M3.I, pos: () => helio('ziemia'), cam: () => ({ az: sunAz(helio('ziemia')) + 58, el: 20, sway: 3 }) });
node({ id: 'ziemia', in: 'ziemia-ksiezyc', z: 1.2742e7, abs: earthG, cam: { az: ISL.lon + 58, el: ISL.lat * .5 + 9, sway: 2.5 } });
const CHR = { mid: [0, 0, 0], rot: M3.I, c: [0, 0, 0] };
node({ id: 'wyspa', in: 'ziemia', z: ISL.size * 1.02, fr: 1.02, rot: enu(ISL.lat, ISL.lon), pos: V.mul(ISL.up, REARTH), cam: { az: SEAAZ + 180, el: 47, lo: 12, sway: 3 }, turn: [.35, .9] });
/* układ przy człowieku: x w prawo ekranu, y w głąb, z w górę */
const HAZ = (SEAAZ + 194) * RAD, RH = [-Math.sin(HAZ), Math.cos(HAZ), 0, -Math.cos(HAZ), -Math.sin(HAZ), 0, 0, 0, 1];
const SEAL = (() => { const d = [Math.cos(SEAAZ * RAD), Math.sin(SEAAZ * RAD), 0]; return M3.mv(M3.T(RH), d) })();   /* kierunek morza w tym układzie */
const HF = -12 * RAD, HR = (() => { const f = [Math.sin(HF), -Math.cos(HF), 0]; return [...V.cross([0, 0, 1], f), 0, 0, 1, ...f] })();   /* ustawienie szklanej postaci */
const TIP = V.sub(M3.mv(HR, [-.25914, 1.56168, .1377]), [0, 0, .875]);
node({ id: 'czlowiek', in: 'wyspa', z: 1.75, rot: RH, pos: [BEACH[0], BEACH[1], BEACH[2] + .875], cam: { az: -90, el: 5, lo: -3, hi: 60, sway: 2 }, turn: [.38, .86] });
const onSea = (s, l, z) => V.add(M3.mv(RH, [SEAL[0] * s - SEAL[1] * l, SEAL[1] * s + SEAL[0] * l, 0]), [BEACH[0], BEACH[1], BEACH[2] + z]);
node({ id: 'pletwal', in: 'wyspa', z: 28, fr: .8, pos: onSea(118, 44, 1), rot: M3.rz((SEAAZ + 98) * RAD), abs: null, cam: { az: 70, el: 9, lo: 3, sway: 3 } });
node({ id: 'palma', in: 'wyspa', z: 9.6, pos: onSea(9.5, 5.4, 4.6), rot: RH, cam: { az: -90, el: 6, lo: 1, sway: 3 } });
node({ id: 'wulkan', in: 'wyspa', z: 7e3, pos: [(ISL.pk[0] - .5) * ISL.size, (.5 - ISL.pk[1]) * ISL.size, ISL.top * .6], cam: { az: SEAAZ + 160, el: 26, lo: 10, sway: 3 } });
const HURD = (() => { const la = ISL.lat > 0 ? 17 : -17, lo = ISL.lon + (ISL.lon > 50 && ISL.lon < 80 ? 17 : ISL.lon < -100 ? 15 : ISL.lon < 0 ? -27 : 19); return { d: V.sph(lo * RAD, la * RAD), lat: la, lon: lo } })();
node({ id: 'huragan', in: 'ziemia', z: 7e5, pos: V.mul(HURD.d, REARTH), cam: { az: HURD.lon - 14, el: clamp(HURD.lat * 1.5, -40, 40), sway: 3 } });
/* kropla krwi na czubku palca i to, co przy niej stoi */
const skinZ = (x, y) => -9.9 + Math.sqrt(Math.max(1, 64 - x * x - (y / .86) ** 2));
const onSkin = (x, y, fx, fy, lift) => { const p = [x, y, skinZ(x, y)], n = V.norm([x, y / .74, p[2] + 9.9]), f0 = [fx - x, fy - y, 0], f = V.norm(V.sub(f0, V.mul(n, V.dot(f0, n)))); return { pos: V.mul(V.add(p, V.mul(n, lift)), 1e-3), rot: [...f, ...V.cross(n, f), ...n] } };
node({ id: 'serce', in: 'czlowiek', z: .12, fr: .34, pos: V.sub(M3.mv(HR, [.0189, 1.2688, .0577]), [0, 0, .875]), cam: { az: -90, el: 6, sway: 4 } });
node({ id: 'kropla-krwi', in: 'czlowiek', z: 4e-3, pos: TIP, cam: { az: -90, el: 14, lo: -6, sway: 3 }, turn: [.2, .8] });
node({ id: 'mrowka', kl: -2.35, in: 'kropla-krwi', z: 5e-3, px: 7, ...onSkin(-4.7, -2.5, -1.2, -1.5, .66), cam: { az: -104, el: 26, sway: 4 } });
node({ id: 'roztocze', kl: -2.35, in: 'kropla-krwi', z: 2.7e-4, ...onSkin(1.15, -3.0, .1, -1.2, .072), cam: { az: -124, el: 26, sway: 4 } });
node({ id: 'wlos', kl: -2.35, in: 'kropla-krwi', z: 7e-5, fr: .3, pos: [4.6e-3, -2.6e-3, (skinZ(4.6, -2.6) + .045) * 1e-3], cam: { az: -90, el: 28, sway: 3 } });

/* wnętrze kropli: ten sam układ (x w prawo, y w głąb, z w górę) aż do długości Plancka */
const MC = { az: -90, el: 12, sway: 5 };
node({ id: 'limfocyt', in: 'kropla-krwi', z: 1e-5, pos: [1e-4, -3e-4, 1e-4], cam: MC, turn: [0, .6] });
node({ id: 'erytrocyt', kl: -4.95, in: 'limfocyt', z: 7.5e-6, px: 5, pos: [-1.18e-5, 1.5e-6, 2.6e-6], cam: { az: -96, el: 26, sway: 5 } });
node({ id: 'plytka-krwi', kl: -4.95, in: 'limfocyt', z: 2.5e-6, pos: [-7.4e-6, -3.4e-6, -5.4e-6], cam: { az: -80, el: 30, sway: 6 } });
node({ id: 'e-coli', kl: -4.95, in: 'limfocyt', z: 2e-6, fr: .5, pos: [7.7e-6, -3.4e-6, 4.9e-6], cam: { az: -100, el: 22, sway: 6 } });
node({ id: 'wirus-grypy', kl: -4.95, in: 'limfocyt', z: 1.2e-7, fr: .62, pos: [6.3e-6, -3.6e-6, -2.9e-6], cam: { az: -96, el: 14, sway: 7 } });
node({ id: 'hemoglobina', kl: -3.55, in: 'erytrocyt', z: 6.4e-9, fr: .66, pos: [.6e-6, -2.4e-6, .55e-6], cam: { az: -100, el: 14, sway: 9 } });
node({ id: 'chromosom', in: 'limfocyt', z: 3e-6, pos: [.5e-6, -.5e-6, .3e-6], cam: { az: -84, el: 7, sway: 7 } });
node({ id: 'chromatyna', in: 'chromosom', z: 6e-8, fr: .95, pos: [.52e-6, -.30e-6, .82e-6], cam: { az: -90, el: 16, sway: 6 } });
node({ id: 'dna', in: 'chromatyna', z: 6.8e-9, fr: .92, pos: () => CHR.mid, rot: () => CHR.rot, cam: { az: -90, el: 4, sway: 9 } });
node({ id: 'woda', kl: -8.2, in: 'dna', z: 2.8e-10, fr: .3, pos: [2.35e-9, -1.25e-9, 1.1e-9], cam: { az: -84, el: 14, sway: 9 } });
node({ id: 'atom', in: 'dna', z: 3.4e-10, pos: () => CHR.c, cam: { az: -90, el: 16, sway: 8 } });
node({ id: 'jadro', in: 'atom', z: 5e-15, cam: { az: -90, el: 14, sway: 8 } });
node({ id: 'proton', in: 'jadro', z: 1.68e-15, pos: [.62e-15, -1.28e-15, .42e-15], cam: { az: -90, el: 10, sway: 6 } });
node({ id: 'neutron', in: 'jadro', z: 1.68e-15, pos: [-1.05e-15, -1.05e-15, -.30e-15], cam: { az: -100, el: 10, sway: 6 } });
node({ id: 'kwark', in: 'proton', z: 2e-19, pos: () => V.mul(QK(SW.t)[2], .84e-15), cam: { az: -90, el: 0, sway: 3 } });
node({ id: 'planck', in: 'kwark', z: 1.6e-35, fr: .42, cam: { az: -90, el: 10, sway: 8 } });

/* odnogi: galaktyki, gwiazdy, planety, sondy */
node({ id: 'gromada-panny', in: 'laniakea', z: 1.4e23, pos: V.mul(V.sub(LANI.c[3].p, LANI.ctr), MPC), cam: { az: -80, el: 20 } });
node({ id: 'wielki-atraktor', in: 'laniakea', z: 9e23, pos: V.mul(V.sub(LANI.c[0].p, LANI.ctr), MPC), cam: { az: -140, el: 14 } });
const discRot = (l, b, inc, pa) => { const los = galDir(l, b), n = V.norm(V.cross(los, [0, 0, 1])), up = V.cross(n, los), sky = V.add(V.mul(n, Math.cos(pa * RAD)), V.mul(up, Math.sin(pa * RAD))); return M3.toZ(V.add(V.mul(los, Math.cos(inc * RAD)), V.mul(sky, Math.sin(inc * RAD)))) };
node({ id: 'andromeda', in: 'grupa-lokalna', z: 2.1e21, pos: V.sub(M31, LGC), abs: discRot(121.17, -21.57, 77, 128), cam: { az: 40, el: 32, sway: 5 } });
node({ id: 'trojkat', in: 'grupa-lokalna', z: 5.7e20, pos: V.sub(M33, LGC), abs: discRot(133.61, -31.33, 54, 60), cam: { az: 10, el: 44, sway: 5 } });
node({ id: 'oblok-magellana', in: 'droga-mleczna', z: 3e20, pos: M3.mv(M3.T(GAL2EC), V.sub(V.mul(galDir(280.47, -32.89), 50 * KPC), GC)), abs: discRot(280.47, -32.89, 34, 40), cam: { az: 30, el: 48 } });
node({ id: 'maly-oblok', ent: 'oblok-magellana', in: 'droga-mleczna', z: 1.8e20, pos: M3.mv(M3.T(GAL2EC), V.sub(V.mul(galDir(302.8, -44.3), 62 * KPC), GC)), abs: discRot(302.8, -44.3, 60, 10), cam: { az: 30, el: 40 } });
node({ id: 'sagittarius-a', kl: 16, in: 'droga-mleczna', z: 2.45e10, fr: .19, pos: [0, 0, 0], cam: { az: 124, el: 9, sway: 4 }, dmin: -.55 });
/* gwiazdy: [id, nazwa, RA h, Dec °, odległość ly, temperatura, promień Słońca] */
const NEAR = [['alfa-centauri', 'Alfa Centauri', 14.6608, -60.834, 4.37, 5790, 1.22], ['proxima', 'Proxima Centauri', 14.496, -62.6795, 4.246, 3040, .154], ['gwiazda-barnarda', 'Gwiazda Barnarda', 17.9635, 4.6934, 5.96, 3130, .187], ['czerwone-karly', 'Wolf 359', 10.9415, 7.0153, 7.86, 2800, .144], ['czerwone-karly', 'Lalande 21185', 11.0556, 35.97, 8.31, 3550, .392], ['czerwone-karly', 'Luyten 726-8', 1.6502, -17.95, 8.7, 2700, .14], ['syriusz', 'Syriusz', 6.7525, -16.7161, 8.6, 9940, 1.71], ['czerwone-karly', 'Ross 154', 18.8304, -23.8362, 9.7, 3250, .2], ['', 'Ross 248', 23.6984, 44.175, 10.3, 2930, .27], ['epsilon-eridani', 'Epsilon Eridani', 3.5488, -9.4583, 10.5, 5080, .74], ['', 'Lacaille 9352', 23.0975, -35.853, 10.7, 3690, .47], ['', 'Ross 128', 11.7957, .8046, 11, 3190, .2], ['', '61 Cygni', 21.1148, 38.7494, 11.4, 4450, .67], ['', 'Procjon', 7.655, 5.225, 11.46, 6530, 2.05], ['', 'Tau Ceti', 1.7345, -15.9375, 11.9, 5340, .79], ['', 'Epsilon Indi', 22.0555, -56.786, 11.9, 4630, .71]];
const bb = t => { t /= 100; const f = x => clamp(x, 0, 1) ** 2; return [t < 66 ? 1 : f(1.2929 * (t - 60) ** -.1332), t < 66 ? f(.39 * Math.log(t) - .6318) : f(1.1299 * (t - 60) ** -.0755), t >= 66 ? 1 : f(.5432 * Math.log(t - 10) - 1.1963)] };
const RSUN = 6.957e8;
for (const [id, n, ra, de, d, T, R] of NEAR) node({ id: 'g-' + n, kl: 16, star: 1, ent: id, n, ly: d, T, R: R * RSUN, z: 2 * R * RSUN, fr: .5, in: 'sasiedztwo', pos: V.mul(eqDir(ra, de), d * LY), cam: { az: 186, el: 8 } });
node({ id: 'betelgeza', kl: 16, star: 2, ent: 'betelgeza', n: 'Betelgeza', T: 3600, R: 764 * RSUN, z: 2 * 764 * RSUN, fr: .56, in: 'droga-mleczna', pos: V.add([-8.2 * KPC, 0, 20 * PC], M3.mv(M3.T(GAL2EC), V.mul(eqDir(5.9195, 7.407), 550 * LY))), abs: M3.I, cam: { az: 186, el: 8 } });
node({ id: 'gwiazda-neutronowa', kl: 16, star: 2, n: 'Pulsar w Krabie', T: 3e4, R: 1.2e4, z: 2.4e4, fr: .5, in: 'droga-mleczna', pos: V.add([-8.2 * KPC, 0, 20 * PC], M3.mv(M3.T(GAL2EC), V.mul(galDir(184.56, -5.78), 2 * KPC))), abs: M3.I, cam: { az: 186, el: 8 } });
node({ id: 'slonce', kl: 16, in: 'planety-wewnetrzne', z: 2 * RSUN, fr: .56, cam: () => ({ az: sunAz(V.mul(helio('ziemia'), -1)) + 62, el: 12 }) });
const PLAN = {
  merkury: { R: 2.4397e6, m: 1, ob: 0, P: 1407.6, c: [1.15, 1.08, 1], g: [.95, .84, .72] }, wenus: { R: 6.0518e6, m: 3, ob: 177, P: 5832, c: [1.08, .98, .86], g: [1, .9, .66], at: .3 }, mars: { R: 3.3895e6, t: 'mars.webp', ob: 25, P: 24.62, c: [1.15, 1.02, .92], g: [1, .5, .28], at: .25 },
  jowisz: { R: 6.9911e7, t: 'jowisz.webp', ob: 3.1, P: 9.92, c: [1.2, 1.17, 1.15], g: [1, .82, .62], at: .3 }, saturn: { R: 5.8232e7, t: 'saturn.webp', ob: 26.7, P: 10.7, c: [1.1, 1.06, .96], g: [1, .88, .62], ring: 1, at: .25 }, uran: { R: 2.5362e7, m: 2, ob: 97.8, P: 17.2, g: [.58, .9, .95], at: .4 }, neptun: { R: 2.4622e7, t: 'neptun.webp', ob: 28.3, P: 16.1, c: [.95, 1.05, 1.1], g: [.4, .56, 1], at: .4 }, pluton: { R: 1.1883e6, t: 'pluton.webp', ob: 122, P: 153, c: [1, .96, .9], g: [.9, .76, .62] }
};
const spin = (p, o = 0) => M3.mm(M3.mm(M3.rz(o), M3.rx(-(p.ob || 0) * RAD)), M3.rz((jd(SW.now) * 24 / p.P % 1) * TAU));
for (const id in PLAN) { const p = PLAN[id]; node({ id, kl: 9, planet: p, z: 2 * p.R, fr: p.ring ? .40 : .62, in: ['merkury', 'wenus', 'mars'].includes(id) ? 'planety-wewnetrzne' : 'uklad-sloneczny', abs: M3.I, pos: () => helio(id), cam: () => ({ az: sunAz(helio(id)) + 46, el: p.ring ? 17 : 8, sway: 4 }) }) }
node({ id: 'ksiezyc', in: 'ziemia-ksiezyc', z: 3.4748e6, fr: .62, abs: M3.I, pos: () => moonPos(), cam: () => { const m = moonPos(), a = Math.atan2(-m[1], -m[0]) / RAD, s = sunAz(helio('ziemia')); let d = ((s - a + 540) % 360) - 180; return { az: a + clamp(d, -58, 58), el: 6, sway: 3 } } });
for (const k of [1, 2]) node({ id: k === 1 ? 'voyager' : 'voyager-2', kl: 13, ent: 'voyager', n: 'Voyager ' + k, voy: k, in: 'heliosfera', z: 13, fr: .8, pos: () => voyPos(k), abs: () => M3.toZ(V.mul(VOY[k].d, -1)), cam: { az: 40, el: 28, sway: 10 }, dmin: -.7 });

/* ---------- rysowanie scen kosmicznych ---------- */
const A1 = (s, a, b, c, d) => sm(a, b, s) * (1 - sm(c, d, s));
const sunOf = n => V.norm(V.sub(relOf(NODES.slonce), relOf(n)));
const bigA = b => b >= 1 ? 1 : .004 + .996 * (1 - (1 - b) ** 2.6);
scene({ n: 'wszechswiat', lo: .02, hi: 60, f1: 12, need: () => WEB.need(), draw(c) {
  /* narodziny: promień rośnie jak czynnik skali, a zagęszczenia razem z nim */
  const b = SW.birth, S = c.s * bigA(b), a = c.a * (b < 1 ? Math.min(1, .10 + .9 * bigA(b) ** 2) : 1), M = M4(M3.rz(.6 + .4 * Math.sin(SW.t * .016) * (1 - sm(.9, 3, c.s))), S, c.r); if (use(P_cmb, { uC: [...c.r, S * .5], uMg: 1.12, uA: [c.a * sm(.35, 1, b) * (1 - .9 * sm(1, 3.2, c.s)), c.a * (1 - sm(0, .62, b)) ** 2 * 1.5] })) { blend('add'); depth(0, 0); quad4() }
  web(M, { g: b >= 1 ? 1 : bigA(b) ** 1.6, lc: 1, a: a * (1.05 - .4 * sm(2, 14, c.s)), s: .0030 }, LOW ? 1 : .8) } });
scene({ n: 'wszechswiat', key: 'web2', lo: 3, hi: 9e4, need: () => WEB.need(), draw(c) {
  const vu = cam.vu, L = 1.497e25 / vu, a = (1 - sm(1.3e25, 3.4e25, vu)) * sm(1.2e23, 1.6e24, vu); if (a < .01) return; const M = M4(M3.I, L, relOf(NODES['grupa-lokalna'])), cr = sm(2.5e24, 6e24, vu);
  web(M, { g: 1, lc: 0, rad: .5, a: a * (.30 + .45 * cr), s: .0014 + .0008 * (1 - cr) }, 1);
  if (vu > 6e24 && !LOW) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) if (i || j || k) web(M, { g: 1, lc: 0, rad: 1.45, a: a * sm(6e24, 1.4e25, vu) * .6, s: .0026 }, .30, [i, j, k], 1) } });
scene({ n: 'laniakea', lo: .16, hi: 40, need: () => FLOW.need(), draw(c) { if (!FLOW.ok) return; const M = M4(M3.I, c.s, c.r); lines(FLOW.l, M, { a: c.a * .95, w: 1.2, x: [3, .11, .55, 1.5] }); points(FLOW.p, M, { a: c.a * .42, s: .0036, mx: 9, tw: .12 });
  for (const q of LANI.c) glow(V.add(c.r, V.mul(V.sub(q.p, LANI.ctr), c.s / 160)), [1, .72, .45], c.a * .045 * q.m ** .6, 26 + 9 * q.m) } });
scene({ n: 'grupa-lokalna', lo: .04, hi: 60, need: () => LGB.need(), draw(c) { if (LGB.ok) points(LGB.b, M4(M3.I, MPC / cam.vu, V.sub(c.r, V.mul(LGC, 1 / cam.vu))), { a: c.a * .34, s: .0052, mx: 8 }) } });
const GALS = [['andromeda', 1.05, .7, { seed: 0, b: 1.1 }], ['trojkat', 1.05, .8, { b: .35, bs: 1.6 }], ['oblok-magellana', 1.1, 1.1, { irr: 1, b: .22, bs: 1.4, seed: 1 }], ['maly-oblok', 1.1, .9, { irr: 1, b: .18, bs: 1.4, seed: 4 }]];
scene({ n: 'grupa-lokalna', key: 'galaktyki', lo: .02, hi: 1e5, f1: 10, pre: [P_gm, P_gal], draw(c) {
  for (const [id, k, b, o] of GALS) { const n = NODES[id], r = relOf(n), s = n.z / cam.vu, d = V.len(V.sub(r, cam.pos)); if (s / d < .0008 || s > 90) continue; const px = s * cam.F / d; const a = sm(1, 12, px) * (1 - sm(12, 40, s)) * (id.includes('oblok') ? sm(.004, .02, NODES['droga-mleczna'].z / cam.vu) : 1); if (px > 3) galaxy(r, s * .5 * k, M3.mm(gOf(n), M3.rz(-.5 * Math.sin(SW.t * .013))), a * b * 1.35, o); if (px < 24) glow(r, [.95, .88, .8], a * .5 + .25 * (1 - sm(1, 12, px)), 12) }
  const n = NODES['droga-mleczna'], s = n.z / cam.vu; if (s < .12) { const r = relOf(n), px = s * cam.F / V.len(V.sub(r, cam.pos)); if (px > 2) galaxy(r, s * .52, gOf(n), 1.35 * sm(1, 9, px) * (1 - sm(.03, .12, s)), {}); glow(r, [.98, .9, .8], .35 * (1 - sm(2, 30, px)), 13) } } });
scene({ n: 'droga-mleczna', lo: .008, hi: 2500, f1: 25, pre: [P_gm, P_gal], need: () => MWSTARS.need(), draw(c) {
  const R = c.s * .52, G = M3.mm(gOf(c.node), M3.rz(-.55 * Math.sin(SW.t * .014) * (1 - sm(1.3, 5, c.s)))), a = c.a * (1 - sm(9, 60, c.s)); if (a > .004) galaxy(c.r, R, G, a); if (MWSTARS.ok) points(MWSTARS.b, M4(G, R, c.r), { a: c.a * .60 * sm(.05, .5, c.s) * (1 - .6 * sm(30, 900, c.s)), s: .0036 * (1 - .8 * sm(3, 60, c.s)), mx: 9, part: c.s < .3 ? .3 : 1 });
  const h = SW.fx('ciemna-materia'); if (h > .01 && use(HALO, { uC: [...c.r, c.s * 1.7], uMg: 1, uA: [h * 1.5 * c.a, 0] })) { blend('add'); depth(0, 0); quad4() } } });
scene({ n: 'sagittarius-a', lo: .004, hi: 9, f0: 6, pre: [P_bh], draw(c) { if (use(P_bh, { uC: [...c.r, c.s * 6.5], uMg: 1, uA: c.a, uG: M3.T(M3.mm(gOf(c.node), M3.rx(.12))) })) { blend('over'); depth(0, 0); quad4() } } });
scene({ n: 'sasiedztwo', lo: .03, hi: 1e12, f1: 10, need() { if (this.b) return; const L = []; for (const q of NEAR) { const p = V.mul(eqDir(q[2], q[3]), q[4] / 20), P = [[p[0], p[1], 0], p]; L.push({ p: P, c: [.5, .62, 1], a: .30, w: .9 }) } for (const r of [5, 10]) { const P = []; for (let i = 0; i <= 120; i++) P.push([Math.cos(i / 120 * TAU) * r / 20, Math.sin(i / 120 * TAU) * r / 20, 0]); L.push({ p: P, c: [.45, .58, 1], a: .34, w: 1 }) } this.b = lineBuf(L) }, draw(c) {
  const a = sm(.03, .3, c.s) * (1 - sm(4, 26, c.s)); if (a > .01 && this.b) lines(this.b, M4(M3.I, c.s, c.r), { a: a * .8 });
  for (const n of NODES.sasiedztwo.kids) if (n.star) { const r = relOf(n), R = n.R / cam.vu; if (V.len(r) > 3e4 && R < .01) continue; n.col = n.col || bb(n.T); star(r, R, n.col, Math.max(sm(.03, .3, c.s) * (1 - sm(30, 400, c.s)), sm(.01, .1, R)) * (n.T > 5e3 ? 1.05 : .8), { i: n.T < 3600 ? .62 : n.T < 5000 ? .8 : 1.1, px: 11 + 7 * clamp(n.R / RSUN, .2, 1.8) }) } } });
scene({ n: 'betelgeza', lo: .004, hi: 30, draw(c) { star(c.r, c.s / 2, bb(3400), c.a, { i: .8, mg: 3 }) } });
/* pulsar: dwa snopy promieniowania wzdłuż osi magnetycznej, obrót zwolniony 60 razy */
const P_snop = prog('snop', BALLV, FSH + `uniform vec4 uC;uniform vec3 uX;uniform vec4 uA;void main(){vec3 ro=(-uF.xyz*DD-uC.xyz)/uC.w,rd=ray();float a=dot(rd,uX),b=dot(ro,rd),c=dot(ro,uX),q=1.-a*a;float t=max((a*c-b)/max(q,1e-3),0.),s=c+t*a;vec3 p=ro+rd*t-uX*s;float z=abs(s),w=.055+.16*z,f=exp(-dot(p,p)/(w*w))*ss(.12,.34,z)*exp(-z*.95)*ss(uMgE,uMgE*.5,z)/(.22+sqrt(max(q,0.)));o=vec4(uA.rgb*f*uA.a,0.);}`.replaceAll('uMgE', '3.4'));
scene({ n: 'gwiazda-neutronowa', lo: .004, hi: 30, pre: [P_snop], draw(c) {
  const f = SW.t * TAU * .5, i = 38 * RAD, x = V.norm(M3.mv(M3.rx(24 * RAD), [Math.sin(i) * Math.cos(f), Math.sin(i) * Math.sin(f), Math.cos(i)])); star(c.r, c.s * .5, [.62, .78, 1], c.a, { i: 1.2, mg: 3 });
  if (use(P_snop, { uC: [...c.r, c.s], uMg: 3.4, uX: x, uA: [.42, .62, 1, c.a * 1.5] })) { blend('add'); depth(0, 0); quad4() } } });
/* Gromada w Pannie: rój galaktyk wokół M87, M86 i M49 */
const PANNA = { need() { if (this.ok) return; const R = rng(87), P = [], C = [], S = [], c = [[0, 0, 0, .085, .5], [-.10, .06, .03, .06, .2], [.10, -.26, -.05, .06, .16], [0, 0, 0, .24, .14]]; this.g = [];
  for (let i = 0; i < 1500; i++) { let u = R(), k = 0; while (k < 3 && u > c[k][4]) u -= c[k++][4]; const q = c[k], p = [0, 1, 2].map(j => q[j] + gauss(R) * q[3]), w = R(); P.push(...p); C.push(255, 214 + 30 * w, 170 + 80 * w, 60 + 180 * R() ** 2); S.push(.5 + R() ** 7 * 3.2); if (i < 46) this.g.push([p, 3 + 7 * R() ** 2, V.mix([1, .82, .58], [.75, .85, 1], w * w), .25 + .5 * R()]) }
  this.b = pointBuf(new Float32Array(P), new Uint8Array(C), new Float32Array(S)); this.ok = 1 } };
scene({ n: 'gromada-panny', lo: .015, hi: 60, f1: 8, need: () => PANNA.need(), draw(c) { if (!PANNA.ok) return; points(PANNA.b, M4(M3.I, c.s, c.r), { a: c.a * .95, s: .0042, mx: 7 }); const q = sm(.15, .7, c.s); if (q > 0) { for (const [p, w, col, a] of PANNA.g) glow(V.add(c.r, V.mul(p, c.s)), col, a * c.a * q, w); glow(c.r, [1, .84, .60], c.a * q * .95, 24) } } });
/* gwiazdy Obłoków Magellana: poprzeczka, dysk i różowe obszary narodzin gwiazd */
const OBL = { need() { if (this.ok) return; const R = rng(23), P = [], C = [], S = []; for (let i = 0; i < 9000; i++) { const bar = R() < .42, h = R() < .03, a = TAU * R(), r = Math.min(.9, -Math.log(R()) * .17), p = bar ? [gauss(R) * .17, gauss(R) * .045 + .03, gauss(R) * .03] : [r * Math.cos(a) * 1.05 - .04, r * Math.sin(a) * .86, gauss(R) * .035]; if (h) { p[0] = -.22 + gauss(R) * .025; p[1] = .11 + gauss(R) * .025 } P.push(...p); const w = R(); h ? C.push(255, 110, 140, 200) : C.push(170 + 85 * w, 195 + 40 * w, 255 - 60 * w, 40 + 180 * R() ** 2); S.push(.5 + R() ** 8 * 2.6) } this.b = pointBuf(new Float32Array(P), new Uint8Array(C), new Float32Array(S)); this.ok = 1 } };
for (const n of ['oblok-magellana', 'maly-oblok']) scene({ n, key: n + '-gw', lo: .02, hi: 30, f1: 8, need: () => OBL.need(), draw(c) { if (OBL.ok) points(OBL.b, M4(gOf(c.node), c.s, c.r), { a: c.a * .8, s: .0034, mx: 7 }) } });
scene({ n: 'oort', lo: .04, hi: 700, f1: 40, need: () => OORT.need(), draw(c) { if (OORT.ok) points(OORT.b, M4(M3.I, c.s, c.r), { a: c.a * (.5 + .6 * SW.fx('oort')) * (1 - .85 * sm(20, 200, c.s)) * sm(.07, .7, c.s), s: .0042, mx: 8, tw: .3 }) } });
scene({ n: 'heliosfera', lo: .11, hi: 90, f1: 8, need: () => HEL.need(), draw(c) { if (!HEL.ok) return; const M = M4(HELR, c.s, c.r), q = 1 - sm(.85, 2.3, c.s) * (1 - .35 * sm(0, 1, SW.fx('heliopauza') + SW.fx('szok-koncowy') + SW.fx('wiatr-sloneczny'))), fxp = SW.fx('heliopauza'), fxs = SW.fx('szok-koncowy'), fw = SW.fx('wiatr-sloneczny'), fi = SW.fx('osrodek-miedzygwiazdowy');
  lines(HEL.i, M, { a: c.a * q * (.5 + fi), x: [2, .05, .3, 1.6] }); lines(HEL.w, M, { a: c.a * q * (.42 + fw * 1.2), x: [2.5, .25, .4, 1.5] });
  if (use(P_hel, { uM: M, uH: [1, 0], uA: [.36, .56, 1, c.a * q * (.62 + fxp * 1.5)] })) { blend('add'); depth(0, 0); gl.bindVertexArray(HEL.m.a); gl.drawElements(gl.TRIANGLES, HEL.m.n, HEL.m.it, 0); set(P_hel, { uH: [0, 0], uA: [1, .62, .34, c.a * q * (.34 + fxs * 1.6)] }); gl.drawElements(gl.TRIANGLES, HEL.m.n, HEL.m.it, 0) }
  for (const k of [1, 2]) { const p = V.add(c.r, V.mul(VOY[k].d, voyR(k) * AU / cam.vu)); const d = V.len(V.sub(p, cam.pos)); if (d < 60) { this.v = this.v || lineBuf([1].map(() => ({ p: Array.from({ length: 41 }, (_, i) => [0, 0, i / 40]), c: [1, 1, 1], a: t => .1 + .5 * t, w: 1.1 }))); lines(this.v, M4(M3.toZ(VOY[k].d), voyR(k) * AU / cam.vu, c.r), { a: c.a * q * .5, x: [18, .6, .15, 1] }); glow(p, [1, 1, 1], c.a * .42 * (1 - sm(1e-9, 1e-6, 13 / cam.vu)), 10) } } } });
const HELR = (() => { const x = NOSE, z = V.norm(V.sub([0, 0, 1], V.mul(x, x[2]))); return [...x, ...V.cross(z, x), ...z] })();
scene({ n: 'uklad-sloneczny', lo: .015, hi: 1e14, f1: 2, need: () => ORB.need(), draw(c) { if (!ORB.ok) return; const k = AU / cam.vu, M = M4(M3.I, k, c.r), a = c.a, q = 1 - sm(60, 900, c.s);
  points(ORB.kb, M, { a: a * q * (.42 + 1.1 * SW.fx('pas-kuipera')), s: .12, mx: 5 }); points(ORB.ab, M, { a: a * sm(.4, 5, c.s) * (1 - sm(300, 4e3, c.s)) * .55, s: .010, mx: 4 });
  const lone = SW.solo; for (const id in EL) { const inner = EL[id][0] < 2, w = inner ? sm(.8, 6, c.s) * (1 - sm(3e3, 3e4, c.s)) : 1 - sm(120, 1200, c.s); if (w > .01) lines(ORB.l[id], M, { a: a * w * .62 * (1 - .75 * lone) }) }
  /* rysujemy od najdalszych do najbliższych, żeby bliższa tarcza zasłaniała dalszą */
  const D = []; const add = (r, f) => D.push([V.len(V.sub(r, cam.pos)), f]);
  const rs = relOf(NODES.slonce); add(rs, () => star(rs, RSUN / cam.vu, [1, .83, .58], a, { i: 1.25, px: 26, g: 1.1 * (1 - .5 * sm(50, 5e4, c.s)) }));
  for (const id in PLAN) { const n = NODES[id], p = PLAN[id], r = relOf(n), d = V.len(V.sub(r, cam.pos)); const inner = EL[id][0] < 2, w = inner ? sm(1, 6, c.s) : 1, k2 = Math.max(w, sm(1, 5, p.R / cam.vu * cam.F / d)); if (d < 4e4) add(r, () => planet(r, p.R / cam.vu, spin(p), sunOf(n), p, a * k2)); else if (d < 1e12) add(r, () => glow(r, p.g || [1, 1, 1], a * .10, 8)) }
  if (cam.A[cam.A.length - 1] !== NODES.ziemia) { const rE = relOf(NODES['ziemia-ksiezyc']), px = REARTH / cam.vu * cam.F / V.len(V.sub(rE, cam.pos)); if (px < 6) add(rE, () => glow(rE, [.45, .70, 1], a * sm(1, 6, c.s) * (1 - sm(2, 6, px)) * .5, 13)) }
  D.sort((x, y) => y[0] - x[0]); for (const q of D) q[1]() } });
scene({ n: 'voyager', lo: .02, hi: 14, need: () => mesh('voyager'), draw: c => drawVoyager(c, 1) }); scene({ n: 'voyager-2', lo: .02, hi: 14, need: () => mesh('voyager'), draw: c => drawVoyager(c, 2) });
const P_voy = prog('voy', HEAD + `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aC;uniform mat4 uM;centroid out vec3 vN,vP;centroid out vec4 vC;void main(){vec4 w=uM*vec4(aP,1.);vP=w.xyz;vN=normalize(mat3(uM)*aN);vC=aC;gl_Position=uVP*w;}`, FSH + `centroid in vec3 vN,vP;centroid in vec4 vC;uniform vec3 uS;uniform float uA;void main(){vec3 v=normalize(-uF.xyz*DD-vP),n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 c=vC.rgb*vC.rgb;float g=vC.a;vec3 h=normalize(uS+v),r=reflect(-v,n);float d=max(dot(n,uS),0.),s=pw(max(dot(n,h),0.),mix(24.,70.,g)),f=pw(1.-max(dot(n,v),0.),4.);
vec3 env=vec3(.035,.045,.075)*(1.+r.z)+vec3(.55,.62,.8)*pw(max(dot(r,normalize(uU.xyz+uR.xyz*.6)),0.),9.)*.5;vec3 k=c*(d*1.5+.05+.10*max(dot(n,uU.xyz),0.))*(1.-.45*g)+mix(vec3(1.),c*1.8,g)*(s*mix(.5,2.6,g)+env*mix(.5,2.4,g)+f*.12);o=vec4(k*uA,uA);}`);
function drawVoyager(c, k) { const m = mesh('voyager'); if (!m.ok || !use(P_voy, { uM: M4(M3.mm(gOf(c.node), [1, 0, 0, 0, 0, 1, 0, -1, 0]), c.s * .5, c.r), uS: V.norm(V.add(V.mul(VOY[k].d, -1), V.mul(cam.r, .5))), uA: c.a })) return; blend('over'); depth(1, 1); gl.bindVertexArray(m.v.a); gl.drawElements(gl.TRIANGLES, m.v.n, m.v.it, 0) }
