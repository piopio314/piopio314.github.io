/* Skala Wszechświata: lektor. Odtwarza gotowe nagrania z folderu glos (paczki po kilka sąsiednich miejsc), a tekst pod nazwą miejsca pojawia się razem z mową. Bez API. */
'use strict';
(() => {
  const UI = SW.ui, { $, mk, st, plain, store, measure } = UI, b = $('#b-lektor'), lead = $('#lead'), au = new Audio(); au.preload = 'auto';
  let zdn = null, DB = null, on = false, now = null, spans = [], at = '', since = 0, k = 0, done = new Set();
  /* klucz nagrania: wyspa ma cztery wersje, bo strona sama wybiera tę, na którą świeci Słońce */
  const key = id => id === 'wyspa' ? 'wyspa-' + ISL.id : id, BAZA = `glos/${LANG}/`;
  const packs = new Map(), urls = new Map(); let CISZA = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';
  const pack = i => { if (!packs.has(i)) packs.set(i, fetch(`${BAZA}${String(i).padStart(2, '0')}.mp3?${DB.wersja}`).then(r => { if (!r.ok) throw Error('brak paczki ' + i); return r.arrayBuffer() }).catch(e => { packs.delete(i); throw e })); return packs.get(i) };
  const url = async q => { if (!urls.has(q)) { const [i, o, n] = DB.n[q].p, b = await pack(i); urls.set(q, URL.createObjectURL(new Blob([b.slice(o, o + n)], { type: 'audio/mpeg' }))) } return urls.get(q) };

  /* ---------- tekst w rytmie mowy ---------- */
  function text(q) { const r = DB.n[q], W = r.t.split(' '); lead.replaceChildren(); /* zdania są osobno, bo w trybie filmowym na telefonie widać tylko to, które właśnie pada */ let z = null, n = 0; spans = W.map((w, i) => { if (!z || n > 5 && /[.!?:]$/.test(W[i - 1])) { z = mk('span', 'zd'); lead.append(z); n = 0 } n++; const s = mk('span', 'sl', w); z.append(s, ' '); return s }); zdn = spans[0].parentNode; zdn.classList.add('teraz'); k = 0; lead.classList.add('mowi'); $('#zywo').hidden = true; measure() }
  function plainLead() { if (!lead.classList.contains('mowi')) return; lead.classList.remove('mowi'); spans = []; const x = EI[st.id]; if (!st.tour && x) lead.textContent = plain(UI.lead(x)); measure() }
  function rhythm() { if (!now || !spans.length || au.src !== urls.get(now.q)) return; const c = DB.n[now.q].c, t = au.currentTime + .06; while (k < spans.length && c[k] <= t) { const z = spans[k].parentNode; if (z !== zdn) { zdn.classList.remove('teraz'); z.classList.add('teraz'); zdn = z } spans[k++].classList.add('juz') } }

  /* obwiednia głosu: światło w kadrze lekko oddycha razem z lektorem */
  const envs = new Map(); let ox = null;
  async function envelope(q) { if (envs.has(q)) return; envs.set(q, null); try { const [i, o, n] = DB.n[q].p, b = (await pack(i)).slice(o, o + n); ox = ox || new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 22050); const d = (await ox.decodeAudioData(b)).getChannelData(0), w = 441, E = new Float32Array(Math.ceil(d.length / w)); let m = .01; for (let k = 0; k < E.length; k++) { let s = 0; for (let j = k * w; j < Math.min(d.length, k * w + w); j += 3) s += d[j] * d[j]; E[k] = Math.sqrt(s / (w / 3)); m = Math.max(m, E[k]) } envs.set(q, E.map(v => v / m)) } catch { } }
  SW.hooks.push(dt => { const E = now && envs.get(now.q), v = E && !au.paused ? E[Math.floor(au.currentTime * 50)] || 0 : 0; SW.voice += (v - SW.voice) * (1 - Math.exp(-dt * (v > SW.voice ? 14 : 5))); if (SW.voice < .003) SW.voice = 0 });

  /* ---------- odtwarzanie ---------- */
  let fade = 0; function hush(keep) { if (now) { const p = now; now = null; UI.duck && UI.duck(1); clearInterval(fade); const v0 = au.volume; let i = 0; fade = setInterval(() => { au.volume = Math.max(0, v0 * (1 - ++i / 8)); if (i >= 8) { clearInterval(fade); if (!now) au.pause() } }, 30); p.stop && p.stop() } if (!keep) plainLead() }
  function play(q, end) {
    if (!DB || !DB.n[q]) return false; hush(1); clearInterval(fade); now = { q, end }; const me = now; text(q); envelope(q);
    url(q).then(u => { if (now !== me) return; au.src = u; au.volume = 1; UI.duck && UI.duck(0); return st.tour && !st.tour.on ? 0 : au.play() }).catch(e => { if (now !== me) return; hush(); if (e && e.name === 'NotAllowedError') { set(false); invite() } else end && end() }); return true
  }
  au.addEventListener('ended', () => { const p = now; now = null; UI.duck && UI.duck(1); spans.forEach(s => s.classList.add('juz')); p && p.end && p.end(); ahead() });
  au.addEventListener('error', () => { const p = now; if (!p) return; now = null; UI.duck && UI.duck(1); plainLead(); p.end && p.end() });
  /* następny przystanek wczytuje się wcześniej, żeby głos nie czekał na sieć */
  function ahead() { const L = st.p.st, i = L.findIndex(s => s.id === st.id), n = L[i + 1]; if (!n) return; const q = key(n.id); if (DB.n[q]) pack(DB.n[q].p[0]).catch(() => { }) }

  /* ---------- kiedy mówić ---------- */
  function set(v, first) {
    on = v; b.setAttribute('aria-pressed', String(on)); b.title = on ? J('Wyłącz lektora', 'Turn the narrator off', 'Apaga el narrador') : J('Włącz lektora', 'Turn the narrator on', 'Engega el narrador'); store.set('lektor', on ? 1 : 0); $('#zaproszenie').hidden = true; measure();
    if (!on) return hush(); if (first) { /* telefony pozwalają na dźwięk dopiero po dotknięciu: odblokuj odtwarzacz od razu */ au.src = CISZA; au.play().catch(() => { }) } if (first && UI.sound && !UI.soundOn()) UI.sound(true); done.clear(); at = ''; if (st.tour) UI.onStep(st.tour, st.tour.i)
  }
  SW.hooks.push(() => {
    if (!DB || !on) return; rhythm(); if (st.tour) return; const t = performance.now();
    if (st.id !== at) { at = st.id; since = t; if (now) hush(1); lead.classList.remove('mowi'); spans = []; return }
    if (now || done.has(at)) return; if (st.fly || (st.v || 0) > .5 || SW.birth < 1 || UI.DL.some(d => d.open)) { since = t; return } if (t - since > 420) { done.add(at); play(key(at)) }
  });
  UI.onStep = (T, i) => { T.voice = null; if (!on || !DB) return; const q = `podroz-${T.t.id}-${i + 1}`; if (!DB.n[q]) return; T.voice = 1; play(q, () => { if (st.tour === T && T.i === i) T.voice = 2 }) };
  UI.onPlay = v => { if (!now || !st.tour) return; v ? au.play().catch(() => { }) : au.pause() };
  UI.onTourEnd = () => { hush(); at = st.id; done.add(at) };
  document.addEventListener('visibilitychange', () => { if (!now) return; document.hidden ? au.pause() : st.tour && !st.tour.on || au.play().catch(() => { }) });

  /* ---------- zaproszenie przy pierwszej wizycie ---------- */
  function invite() { if (!DB || on || st.tour) return; $('#zaproszenie').hidden = false; measure() }
  b.addEventListener('click', () => set(!on, true)); $('#z-glos').addEventListener('click', () => { set(true, true); if (st.id === 'wszechswiat') at = '' });
  UI.nudged = () => { if (!$('#zaproszenie').hidden) { $('#zaproszenie').hidden = true; measure() } };
  UI.lektor = { play, au, hush, key, state: () => ({ on, now: now && now.q, at, k, n: spans.length, heard: [...done] }), set };
  fetch(BAZA + 'spis.json').then(r => r.ok ? r.json() : null).then(d => { if (!d) return; DB = d; b.hidden = false; pack(1).catch(() => { }); const w = () => document.body.classList.contains('wstep') ? setTimeout(w, 200) : invite(); w(); measure() }).catch(() => { })
})();
