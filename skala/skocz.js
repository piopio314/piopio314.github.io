/* Skala Wszechświata: pole „Skocz do”. Szuka hasła, rozmiaru, podróży albo pary do porównania. Działa w całości w przeglądarce, bez serwera i bez API. */
'use strict';
(() => {
  const UI = SW.ui, { $, mk, go, find, norm, hlen, note, st, stem } = UI;
  const q = $('#q'), pod = $('#podp'); let sel = -1, opts = [];

  const UNIT = [[/^(km|kilometr\w*)$/, 1e3], [/^(m|metr\w*)$/, 1], [/^(cm|centymetr\w*)$/, 1e-2], [/^(mm|milimetr\w*)$/, 1e-3], [/^([uµμ]m|mikrometr\w*|mikron\w*)$/, 1e-6], [/^(nm|nanometr\w*)$/, 1e-9], [/^(pm|pikometr\w*)$/, 1e-12], [/^(fm|femtometr\w*)$/, 1e-15], [/^(am|attometr\w*)$/, 1e-18], [/^(au|j\.?a\.?|jednost\w+ astronomiczn\w+)$/, AU], [/^(ly|lat świetln\w*|lata świetln\w*|rok świetln\w*|roku świetln\w*|lat swietln\w*|lata swietln\w*|rok swietln\w*)$/, LY]];
  const SD = '⁰¹²³⁴⁵⁶⁷⁸⁹', unsup = s => s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, c => SD.indexOf(c)).replace(/[⁻−–]/g, '-'), MUL = s => !s ? 1 : /^tys/.test(s) ? 1e3 : /^(mln|mili?on)/.test(s) ? 1e6 : /^(mld|miliard)/.test(s) ? 1e9 : 1;
  /** wyciąga rozmiar z tekstu: "1,8 m", "10^-9 m", "2 × 10⁻³ m", "3 mln km" */
  function size(s) {
    if (LANG !== 'pl') {
      const m = s.toLowerCase().match(/(?:(\d+(?:[.,]\d+)?)|(?:(?:\d+(?:[.,]\d+)?)?\s*[x×·*]?\s*10\s*\^?\s*([-−–⁻]?[\d⁰¹²³⁴⁵⁶⁷⁸⁹]+)))\s*(thousand|million|billion|trillion|mil milions|mil|milions?|bilions?)?\s*(?:de |d')?\s*(km|cm|mm|[uµμ]m|nm|pm|fm|am|au|ua|ly|light[- ]?years?|anys?[- ]llum|(?:kilo|quilo|centi|milli|mil·li|mili|micro|nano)?m[eè]t(?:re|er)s?|m)(?![\p{L}\d])/u); if (!m) return null;
      const big = { thousand: 1e3, million: 1e6, billion: 1e9, trillion: 1e12, mil: 1e3, 'mil milions': 1e9, 'milió': 1e6, milion: 1e6, milions: 1e6, bilions: 1e12, bilion: 1e12 }, p = m[0].match(/^(\d+(?:[.,]\d+)?)?\s*[x×·*]?\s*10\s*\^?\s*([-−–⁻]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+|(?<=\^\s*)[-−–]?\d+)/), u = m[4].normalize('NFD').replace(/[\u0300-\u036f·]/g, '');
      const k = /^(ly|light|any)/.test(u) ? LY : /^(au|ua)$/.test(u) ? AU : /^(km|kilo|quilo)/.test(u) ? 1e3 : /^(cm|centi)/.test(u) ? 1e-2 : /^(mm|mil)/.test(u) ? 1e-3 : /^([uµμ]m|micro)/.test(u) ? 1e-6 : /^(nm|nano)/.test(u) ? 1e-9 : u === 'pm' ? 1e-12 : u === 'fm' ? 1e-15 : u === 'am' ? 1e-18 : 1;
      const v = (p ? (p[1] ? parseFloat(p[1].replace(',', '.')) : 1) * 10 ** +unsup(p[2]) : parseFloat(m[1].replace(',', '.'))) * (big[m[3]] || 1) * k; return v > 1e-36 && v < 1e28 ? { v, rest: (s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length)).trim() } : null
    }
    const m = s.toLowerCase().match(/(?:(\d+(?:[.,]\d+)?)(?:e([-+]?\d+))?)?\s*(tys\.?|tysi[ąa]c\w*|mln|milion\w*|mld|miliard\w*)?\s*(?:[x×·*]?\s*(?:10\s*\^\s*([-−–]?\d+)|10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)))?\s*(km|cm|mm|[uµμ]m|nm|pm|fm|am|au|ly|lata? [śs]wietln[a-z]*|rok(?:u)? [śs]wietln[a-z]*|kilometr[a-zó]*|centymetr[a-zó]*|milimetr[a-zó]*|mikrometr[a-zó]*|mikron[a-zó]*|nanometr[a-zó]*|metr[a-zó]*|m)(?![a-ząćęłńóśźż0-9])/); if (!m || !m[1] && !m[4] && !m[5]) return null;
    let v = m[1] ? parseFloat(m[1].replace(',', '.')) : 1; if (m[2]) v *= 10 ** +m[2]; v *= MUL(m[3]); if (m[4] || m[5]) v *= 10 ** +unsup(m[4] || m[5]); const u = UNIT.find(([r]) => r.test(m[6].replace(/ó/g, 'o').replace(/lata? /, 'lat ').replace(/roku? /, 'rok '))); if (!u || !(v > 0)) return null; v *= u[1]; return v > 1e-36 && v < 1e28 ? { v, rest: (s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length)).trim() } : null
  }
  const top = (s, min = .8) => { const r = find(s, 1)[0]; return r && r[0] >= min ? r[1].id : null }, sized = s => { const r = find(s, 4).find(r => r[1].z && r[0] > .58); return r ? r[1].id : null };
  function toScale(z) { const near = ENT.filter(x => x.z && !x.k).map(x => [Math.abs(Math.log10(x.z / z)), x]).sort((a, b) => a[0] - b[0])[0][1]; UI.flyTo(clamp(Math.log10(z * 1.32), EMIN, EMAX)); note(J(`Skala ${hlen(z)}. Najbliżej tego rozmiaru: ${near.n}, ${near.zt}`, `Scale ${hlen(z)}. Closest to this size: ${near.n}, ${near.zt}`, `Escala ${hlen(z)}. El més proper a aquesta mida: ${near.n}, ${near.zt}`)) }
  const random = () => { const L = ENT.filter(x => !st.seen.has(x.id)), P = L.length ? L : ENT; go(P[Math.floor(Math.random() * P.length)].id, { card: 1 }) };
  const HOP = [[/^(glebiej|nizej|mniejsze|przybliz|powieksz|w dol|nastepn[ey]|dalej|w glab)$/, 1], [/^(wyzej|wieksze|oddal|pomniejsz|w gore|poprzedni[ea]?)$/, -1]];
  /** zwraca funkcję do wykonania albo null, gdy nic nie pasuje */
  function intent(t) {
    const n = norm(t), W = n.split(' '); let m; if (!n) return null; if (LANG !== 'pl') return intentX(t, n, W);
    if (/^(wroc|cofnij|powrot|wstecz)$/.test(n)) return () => UI.back() || note(J('To jest początek, nie ma dokąd wracać.', 'This is the start, there is nowhere to go back to.', 'Això és l\'inici, no es pot tornar enrere.'));
    for (const [r, d] of HOP) if (r.test(n)) return () => UI.hop(d);
    if (/^(zaskocz|losuj|losow|wylosuj)/.test(n)) return random;
    if (/^(quiz|sprawdzian|test|sprawdz (mnie|sie))$/.test(n)) return UI.quiz;
    if (/^(atlas|lista|spis|hasla)$/.test(n)) return () => $('#b-atlas').click();
    if (/^(dzwiek|muzyka)$/.test(n)) return () => UI.sound();
    const trip = W.length > 1 && TOURS.find(x => { const q = norm(x.n), u = n.replace(/^(uruchom|wlacz|zacznij|start|chce|pokaz) /, ''); return u === q || u.length > 7 && q.startsWith(u) || stem(u) === stem(q) || u === 'z czego jestem' && q === 'z czego jestes' }); if (trip) return () => UI.tour(trip); if (/^(skala|sil[ay]|4 sily)$/.test(n)) return () => UI.tour(TOURS.find(x => /siły/.test(x.n) === (n !== 'skala') && /skala|siły/.test(x.n)));
    if (m = n.match(/^(?:co jest |jaka jest |jaki jest )?(najmniejsz|najwieksz)\w*(?: (?:rzecz\w*|obiekt\w*|co|na swiecie|w kosmosie|we wszechswiecie|na mapie|ze wszystkiego))*$/)) return () => go(m[1] === 'najmniejsz' ? 'planck' : 'wszechswiat', { card: 1 });
    if (/\b(podroz|podroze|wycieczk\w*|oprowadz\w*|zwiedzani\w*)\b/.test(n)) { const R = TOURS.map(x => [norm(x.n + ' ' + x.m).split(' ').filter(w => w.length > 3 && !/^(podroz|wycieczk|zwiedz)/.test(w) && W.some(v => v.length > 3 && stem(v) === stem(w))).length, x]).sort((a, b) => b[0] - a[0])[0]; return R[0] ? () => UI.tour(R[1]) : () => $('#b-podroze').click() }
    const S = size(t);
    if (/^(dodaj|postaw|wstaw|umiesc)\b/.test(n)) { const raw = (S ? S.rest : t).replace(/^\s*\S+\s*/, '').replace(/^(moj[aąe]? |swoj[aąe]? |własn[aąe] )/i, '').trim(), nm = /^rzecz$/i.test(raw) ? '' : raw; return S && nm ? () => UI.addThing({ n: nm[0].toUpperCase() + nm.slice(1), z: S.v }) : () => UI.openAdd({ n: nm, z: S && S.v }) }
    if (S && !S.rest.replace(/skocz\w*|lec\w*|leć\w*|pokaż|pokaz|skal\w*|przejd\w*|do|rozmiar\w*|wielko\w*/gi, '').trim()) return () => toScale(S.v);
    if (/^porownaj|\b(vs|kontra|versus)\b/.test(n)) { const I = n.replace(/^porownaj\b/, '').split(/\b(?:z|ze|i|do|oraz|a|vs|versus|kontra)\b/).map(s => s.trim()).filter(Boolean).map(sized).filter(Boolean); return I.length > 1 && I[0] !== I[1] ? () => UI.openCmp(I[0], I[1]) : I.length ? () => UI.openCmp(I[0]) : () => $('#b-porownaj').click() }
    if (/^(dlaczego|czemu|jak|po co|skad|kiedy|czy|ile|kto|jaki\w*)\b/.test(n) || W.length > 6) return null;
    const a = top(n, /^(skocz|lec|lecimy|lecmy|pokaz|zabierz|przejdz|idz|otworz|znajdz|zobacz)\b/.test(n) ? .5 : .8); return a ? () => go(a) : null
  }
  /* te same polecenia po angielsku i katalońsku */
  const CMD = LANG === 'pl' ? null : J(0, { back: /^(back|go back|undo|return)$/, down: /^(deeper|down|next|smaller|zoom in|further|in)$/, up: /^(up|bigger|larger|zoom out|previous|out)$/, rnd: /^(random|surprise)/, quiz: /^(quiz|test|test me)$/, atlas: /^(atlas|list|index)$/, snd: /^(sound|music)$/, trip: /\b(tour|tours|journey|journeys|trip)\b/, ext: /^(?:what is )?(?:the )?(smallest|largest|biggest)(?: (?:thing|object|of all|in the universe|in the world))*$/, small: 'smallest', add: /^(add|put|place)\b/, mine: /^(my|a|an|the) /i, own: /^thing$/i, cmp: /^compare\b|\b(vs|versus)\b/, cut: /^compare\b/, split: /\b(?:with|and|to|vs|versus|or)\b/, why: /^(why|how|when|whether|does|do|did|can|which)\b/, go: /^(go|fly|jump|show|take|find|open|see)\b/, size: /\b(go|fly|jump|show|take me|to|scale|size|zoom)\b/gi, forces: /^(?:the )?(?:4 |four )?forces$/ },
    { back: /^(torna|enrere|desfes)$/, down: /^(mes endins|endins|avall|seguent|mes petit|amplia|apropa)$/, up: /^(amunt|mes gran|enfora|allunya|anterior|redueix)$/, rnd: /^(atzar|a l atzar|sorpren)/, quiz: /^(quiz|test|prova|examen|posa m a prova)$/, atlas: /^(atles|llista|index)$/, snd: /^(so|musica)$/, trip: /\b(viatge|viatges|ruta|recorregut)\b/, ext: /^(?:que es |quin es )?(?:el |la |lo )?(?:cosa |objecte )?mes (petit|petita|gran|gros)(?: (?:que tot|de tot|de l univers|del mon))*$/, small: 'petit', add: /^(afegeix|posa)\b/, mine: /^(el meu|la meva|un|una|el|la) /i, own: /^cosa$/i, cmp: /^compara\b|\b(vs|versus)\b/, cut: /^compara\b/, split: /\b(?:amb|i|vs|versus|o)\b/, why: /^(per que|com|quan|quant|quants|quantes|pot)\b/, go: /^(ves|vola|salta|mostra|porta|busca|obre|mira)\b/, size: /\b(ves|vola|salta|mostra|fins|a|escala|mida)\b/gi, forces: /^(forces|4 forces)$/ });
  function intentX(t, n, W) {
    const C = CMD, S = size(t); let m;
    if (C.back.test(n)) return () => UI.back() || note(J('', 'This is the start, there is nowhere to go back to.', 'Això és l\'inici, no es pot tornar enrere.')); if (C.down.test(n)) return () => UI.hop(1); if (C.up.test(n)) return () => UI.hop(-1); if (C.rnd.test(n)) return random; if (C.quiz.test(n)) return UI.quiz; if (C.atlas.test(n)) return () => $('#b-atlas').click(); if (C.snd.test(n)) return () => UI.sound(); if (C.forces.test(n)) return () => UI.tour(TOURS.find(x => x.id === 'sily'));
    const trip = W.length > 1 && TOURS.find(x => { const q = norm(x.n); return n === q || n.length > 7 && q.startsWith(n) }); if (trip) return () => UI.tour(trip); if (m = n.match(C.ext)) return () => go(m[1].startsWith(C.small) ? 'planck' : 'wszechswiat', { card: 1 }); if (C.trip.test(n)) return () => $('#b-podroze').click();
    if (C.add.test(n)) { const raw = (S ? S.rest : t).replace(/^\s*\S+\s*/, '').replace(C.mine, '').trim(), nm = C.own.test(raw) ? '' : raw; return S && nm ? () => UI.addThing({ n: nm[0].toUpperCase() + nm.slice(1), z: S.v }) : () => UI.openAdd({ n: nm, z: S && S.v }) }
    if (S && !S.rest.replace(C.size, '').trim()) return () => toScale(S.v);
    if (C.cmp.test(n)) { const I = n.replace(C.cut, '').split(C.split).map(s => s.trim()).filter(Boolean).map(sized).filter(Boolean); return I.length > 1 && I[0] !== I[1] ? () => UI.openCmp(I[0], I[1]) : I.length ? () => UI.openCmp(I[0]) : () => $('#b-porownaj').click() }
    if (C.why.test(n) || W.length > 7) return null; const a = top(n, C.go.test(n) ? .5 : .8); return a ? () => go(a) : null
  }
  function run(t) {
    t = String(t || '').trim(); if (!t) return; const f = intent(t); if (f) { hide(); q.value = ''; f(); if (UI.small()) q.blur(); return }
    sug(); note(opts.length ? J('Nie ma dokładnie takiego miejsca. Wybierz coś z listy.', 'There is no exact match. Pick something from the list.', 'No hi ha cap lloc exactament així. Tria alguna cosa de la llista.') : J('Nie ma tu takiego miejsca. Wpisz nazwę albo rozmiar, albo zajrzyj do atlasu.', 'There is no such place here. Type a name or a size, or look in the atlas.', 'Aquí no hi ha aquest lloc. Escriu un nom o una mida, o mira l\'atles.'))
  }
  UI.run = run;

  /* ---------- podpowiedzi ---------- */
  const hide = () => { pod.hidden = true; opts = []; sel = -1; q.setAttribute('aria-expanded', 'false'); q.removeAttribute('aria-activedescendant') };
  const start = () => [...['wszechswiat', 'ziemia', 'czlowiek', 'atom'].filter(id => id !== st.id).map(id => ({ t: EI[id].n, s: EI[id].zt, f: () => go(id) })), { t: '1 mm', s: J('dowolny rozmiar', 'any size', 'qualsevol mida'), f: () => toScale(1e-3) }, { t: J('Losowe miejsce', 'Random place', 'Un lloc a l\'atzar'), s: J('jeszcze nieodkryte', 'not discovered yet', 'encara per descobrir'), f: random }, { t: J('Własna rzecz', 'Your own thing', 'Una cosa teva'), s: J('nazwa i rozmiar', 'name and size', 'nom i mida'), f: () => UI.openAdd() }];
  function sug() {
    const v = q.value.trim(); if (!v) opts = start(); else { const S = size(v); opts = find(v, 6).map(([, x]) => ({ t: x.n, s: x.zt || J('pojęcie', 'concept', 'concepte'), f: () => go(x.id) })); if (S && !S.rest) opts.unshift({ t: J(`Skala ${hlen(S.v)}`, `Scale ${hlen(S.v)}`, `Escala ${hlen(S.v)}`), s: J('rozmiar kadru', 'view size', 'mida de la imatge'), f: () => toScale(S.v) }) }
    sel = -1; pod.replaceChildren(...opts.map((o, i) => { const l = mk('li'); l.id = 'op-' + i; l.setAttribute('role', 'option'); l.setAttribute('aria-selected', 'false'); l.append(mk('b', '', o.t), mk('span', '', o.s)); l.addEventListener('click', () => pick(o)); return l })); pod.hidden = !opts.length; q.setAttribute('aria-expanded', String(!!opts.length)); q.removeAttribute('aria-activedescendant')
  }
  function pick(o) { hide(); q.value = ''; o.f(); if (UI.small()) q.blur() }
  const mark = i => { sel = i; [...pod.children].forEach((l, k) => l.setAttribute('aria-selected', String(k === i))); if (i >= 0) { q.setAttribute('aria-activedescendant', 'op-' + i); pod.children[i].scrollIntoView({ block: 'nearest' }) } else q.removeAttribute('aria-activedescendant') };
  pod.addEventListener('mousedown', e => e.preventDefault()); q.addEventListener('input', sug); q.addEventListener('focus', sug); q.addEventListener('click', () => { if (pod.hidden) sug() }); q.addEventListener('blur', () => setTimeout(hide, 140));
  q.addEventListener('keydown', e => { const n = opts.length; if (e.key === 'ArrowDown' && n) { e.preventDefault(); mark((sel + 1) % n) } else if (e.key === 'ArrowUp' && n) { e.preventDefault(); mark(sel <= 0 ? n - 1 : sel - 1) } else if (e.key === 'Escape' && !pod.hidden) { e.stopPropagation(); hide() } });
  $('#skocz').addEventListener('submit', e => { e.preventDefault(); if (sel >= 0 && opts[sel]) return pick(opts[sel]); if (!q.value.trim()) { q.focus(); sug(); return } run(q.value) });
  if (window.visualViewport) { const vv = visualViewport, f = () => document.body.style.setProperty('--kb', (vv.scale < 1.05 && document.activeElement === q ? Math.max(0, innerHeight - vv.height - vv.offsetTop) : 0).toFixed(0) + 'px'); vv.addEventListener('resize', f); q.addEventListener('blur', () => setTimeout(f, 60)) }
})();
