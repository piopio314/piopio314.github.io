/* Skala Wszechświata: wybór języka. J(polski, angielski, kataloński) zwraca wersję w języku strony. */
'use strict';
const I18N = {}, LANGS = { pl: 'Polski', en: 'English', ca: 'Català' };
const LANG = (() => { let s = null; try { s = JSON.parse(localStorage.getItem('skala.jezyk')) } catch { } if (LANGS[s]) return s; for (const l of navigator.languages || [navigator.language || '']) { const k = String(l).slice(0, 2).toLowerCase(); if (LANGS[k]) return k } return 'en' })();
const J = (pl, en, ca) => LANG === 'en' ? en : LANG === 'ca' ? ca : pl;
document.documentElement.lang = LANG;

/** podmienia treść haseł, podróży i quizu; wywoływane po wczytaniu tresc.js */
function zastosujJezyk() {
  document.title = J('Skala Wszechświata', 'The Scale of the Universe', 'L\'escala de l\'Univers'); const d = I18N[LANG]; if (!d) return;
  for (const id in d.E) { const x = EI[id], [n, zt, t, f, w] = d.E[id]; if (!x) { console.warn('nieznane hasło', id); continue } Object.assign(x, { n, t, f, w }); if (zt) x.zt = zt }
  for (const k in STARS) { const s = d.S[STARS[k][0]]; if (s) STARS[k] = [STARS[k][0], s[1], s[2], s[0]] }
  Object.assign(LEAD, d.L); for (const id in d.C) if (SRC[id]) SRC[id] = [d.R[SRC[id][0]] || SRC[id][0], d.C[id]];
  THINGS.splice(0, THINGS.length, ...d.T); for (const t of TOURS) { const [n, m, s] = d.P[t.id]; t.n = n; t.m = m; t.s.forEach((q, i) => { q[1] = s[i] }) }
  QUIZ.forEach((q, i) => { [q.q, q.a, q.w] = d.Q[i] }); for (const k in ALIAS) ALIAS[k] = ''; Object.assign(ALIAS, d.A);
}

/* teksty wpisane na stałe w stronie: [element, atrybut albo '' dla treści, angielski, kataloński] */
const HTM = [['#znak', 'aria-label', 'The Scale of the Universe, back to the start', 'L\'escala de l\'Univers, torna a l\'inici'], ['#narz', 'aria-label', 'Tools', 'Eines'], ['#etykiety', 'aria-label', 'Places visible in the view', 'Llocs visibles a la imatge'], ['#b-podroze span', '', 'Journeys', 'Viatges'], ['#b-atlas span', '', 'Atlas', 'Atles'], ['#b-porownaj span', '', 'Compare', 'Compara'], ['#b-lektor span', '', 'Narrator', 'Narrador'], ['#b-dzwiek', 'aria-label', 'Sound', 'So'], ['#b-dzwiek', 'title', 'Sound', 'So'], ['#b-jezyk', 'aria-label', 'Language', 'Llengua'], ['#wiecej', '', 'More', 'Més'], ['#z-glos span', '', 'Fly with the narrator', 'Vola amb el narrador'], ['#w-wstecz', 'aria-label', 'Previous stop', 'Parada anterior'], ['#w-graj span', '', 'Pause', 'Atura'], ['#w-dalej span', '', 'Next', 'Següent'], ['#w-koniec', 'aria-label', 'End the journey', 'Acaba el viatge'], ['#w-koniec', 'title', 'End the journey', 'Acaba el viatge'], ['#p-zamknij', 'aria-label', 'Close', 'Tanca'], ['#p-zamknij', 'title', 'Close', 'Tanca'], ['.zamknij', 'aria-label', 'Close', 'Tanca'], ['#podp', 'aria-label', 'Suggestions', 'Suggeriments'], ['#q', 'placeholder', 'Jump to…', 'Ves a…'], ['#q', 'aria-label', 'Jump to a place or a size', 'Ves a un lloc o a una mida'], ['#q-ok', 'aria-label', 'Jump', 'Ves-hi'], ['#skala', 'aria-label', 'Scale slider', 'Control de l\'escala'], ['#lapa', 'aria-label', 'Scale', 'Escala'], ['#t-atlas', '', 'Atlas', 'Atles'], ['#a-q', 'placeholder', 'Search the atlas', 'Cerca a l\'atles'], ['#a-q', 'aria-label', 'Search the atlas', 'Cerca a l\'atles'], ['#a-f', 'aria-label', 'Type of entry', 'Tipus d\'entrada'], ['#t-podroze', '', 'Journeys', 'Viatges'], ['#t-porownaj', '', 'Compare', 'Compara'], ['#t-dodaj', '', 'Your thing on the scale', 'La teva cosa a l\'escala']];
if (LANG !== 'pl') for (const [s, a, en, ca] of HTM) document.querySelectorAll(s).forEach(e => { if (a) e.setAttribute(a, J('', en, ca)); else e.textContent = J('', en, ca) });
{ const b = document.querySelector('#b-jezyk'); b.previousElementSibling.textContent = LANG.toUpperCase(); for (const k in LANGS) { const o = document.createElement('option'); o.value = k; o.textContent = LANGS[k]; o.lang = k; o.selected = k === LANG; b.append(o) } b.addEventListener('change', () => { try { localStorage.setItem('skala.jezyk', JSON.stringify(b.value)) } catch { } location.reload() }) }
