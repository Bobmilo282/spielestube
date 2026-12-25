// Karriere: von der Kneipenliga bis zur WM. Ohne Bild. Eine Saison = Liga (sechs Leute, jeder gegen jeden), dann Pokal (acht Leute, K.-o.), auf der Profitour für die besten 16 danach die WM.
// K = { stufe, saison, phase: 'liga' | 'pokal' | 'wm' | 'fertig', tid, punkte, welt: { k0: Punkte, ... }, beste, wm, titel: [Text], bericht }
import { LEUTE, charakterWerte } from './gegner.js';
import * as T from './turnier.js';
const F = (o = {}) => ({ start: 501, sets: 1, legs: 3, aus: 0, an: 0, vor: 0, ...o });
export const LIGEN = [
  { n: 'Kneipenliga', format: F({ start: 301, legs: 2 }), pokal: 'Thekenpokal' }, { n: 'Kreisliga', format: F({ legs: 2 }), pokal: 'Kreispokal' }, { n: 'Regionalliga', format: F({ legs: 3 }), pokal: 'Regionalpokal' },
  { n: 'Bundesliga', format: F({ legs: 4 }), pokal: 'Deutscher Pokal' }, { n: 'Profitour', format: F({ legs: 5 }), pokal: 'Tourfinale' },
];
export const WMFORMAT = [F({ sets: 4, legs: 3, vor: 1 }), F({ sets: 3, legs: 3, vor: 1 }), F({ sets: 3, legs: 3, vor: 1 }), F({ sets: 2, legs: 3, vor: 1 })], WMPLATZ = 16;
const REIHENFOLGE = [...LEUTE].sort((a, b) => a.a - b.a), FENSTER = [[0, 9], [6, 15], [12, 21], [18, 27], [23, 32]];
/** übliche Punkte einer Saison nach Können */
const ertrag = a => 12 * Math.exp((a - 20) / 25), misch = (A, z) => { A = [...A]; for (let i = A.length - 1; i > 0; i--) { const j = Math.floor(z() * (i + 1)); [A[i], A[j]] = [A[j], A[i]]; } return A; };
/** was es auf einer Stufe zu gewinnen gibt */
const wert = s => ertrag(REIHENFOLGE[FENSTER[s][1] - 1].a), LIGA = [.7, .5, .36, .24, .14, .06], POKAL = [.5, .3, .16, .06], WM = [1.2, .8, .5, .3, .15];
export const neueKarriere = (zufall = Math.random) => ({ stufe: 0, saison: 1, phase: 'liga', tid: null, punkte: 0, welt: Object.fromEntries(LEUTE.map(c => [c.id, Math.round(ertrag(c.a) * 5 * (.85 + .3 * zufall()))])), beste: 0, wm: 0, titel: [], bericht: '' });
/** Rangliste: [{ id: 'ich' | k.., n, p }], Platz = Stelle + 1 */
export const rangliste = (K, name) => [{ id: 'ich', n: name, p: K.punkte }, ...LEUTE.map(c => ({ id: c.id, n: c.n, p: K.welt[c.id] ?? 0 }))].sort((a, b) => b.p - a.p || (a.id === 'ich' ? 1 : -1));
export const rang = K => rangliste(K, '').findIndex(q => q.id === 'ich') + 1;
/** Wettbewerb der jetzigen Phase anlegen */
export function anlegen(K, P, zufall = Math.random) {
  const L = LIGEN[K.stufe], gegner = K.phase === 'wm' ? rangliste(K, '').filter(q => q.id !== 'ich').slice(0, 15).map(q => LEUTE.find(c => c.id === q.id)) : misch(REIHENFOLGE.slice(...FENSTER[K.stufe]), zufall).slice(0, K.phase === 'liga' ? 5 : 7), ich = { l: 'p:' + P.id, n: P.name };
  const t = T.neuesTurnier({ name: K.phase === 'liga' ? L.n : K.phase === 'pokal' ? L.pokal : 'Weltmeisterschaft', art: K.phase === 'liga' ? 'liga' : 'ko', leute: [ich, ...gegner.map(c => ({ l: 'cK' + c.id, n: c.n, w: charakterWerte(c) }))], los: 1, formate: { vor: L.format, ko: K.phase === 'wm' ? WMFORMAT : [L.format] } }, zufall);
  t.karriere = P.id; K.tid = t.id; return t;
}
/** eigener Platz: Liga 1..6, K.-o. 1 = gewonnen, 2 = Finale, 3 = Halbfinale ... */
export function platz(t) { if (t.art === 'liga') return T.tabelle(t).findIndex(z => z.p === 0) + 1; if (t.sieger === 0) return 1; const r = t.ko.findIndex(R => R.some(m => m.erg && (m.a === 0 || m.b === 0) && (m.erg.s ? m.b : m.a) !== 0)); return r < 0 ? null : t.ko.length - r + 1; }
/** Wettbewerb ist entschieden: Punkte, Titel, Auf- und Abstieg. Liefert einen Bericht und schaltet weiter */
export function werteAus(K, t, zufall = Math.random) {
  const p = platz(t), L = LIGEN[K.stufe], B = [], tabelle = { liga: LIGA, pokal: POKAL, wm: WM }[K.phase], plus = Math.round(wert(K.stufe) * (tabelle[Math.min(p - 1, tabelle.length - 1)] ?? 0)), KO = ['Gewonnen!', 'Im Finale verloren.', 'Im Halbfinale ausgeschieden.', 'Im Viertelfinale ausgeschieden.', 'Im Achtelfinale ausgeschieden.'][p - 1]; K.punkte += plus;
  B.push(K.phase === 'liga' ? `${L.n}: Platz ${p} von 6.` : `${t.name}: ${KO}`); if (p === 1) K.titel.push(`${t.name}, Saison ${K.saison}`); B.push(`${plus} Punkte für die Rangliste.`);
  if (K.phase === 'liga') { K.ligaplatz = p; K.phase = 'pokal'; } else if (K.phase === 'pokal' && K.stufe === 4 && rang(K) <= WMPLATZ) { K.phase = 'wm'; B.push(`Platz ${rang(K)} der Rangliste: Du bist bei der WM dabei!`); } else { if (K.phase === 'wm' && p === 1) K.wm++; saisonende(K, B, zufall); }
  K.tid = null; K.bericht = B.join(' '); return K.bericht;
}
function saisonende(K, B, zufall) {
  if (K.ligaplatz <= 2 && K.stufe < 4) { K.stufe++; B.push(`Aufstieg in die ${LIGEN[K.stufe].n}!`); } else if (K.ligaplatz === 6 && K.stufe > 0) { K.stufe--; B.push(`Abstieg in die ${LIGEN[K.stufe].n}.`); } else if (K.stufe === 4 && K.phase === 'pokal') B.push(`Für die WM brauchst du Platz ${WMPLATZ} der Rangliste, du bist auf Platz ${rang(K)}.`);
  K.beste = Math.max(K.beste, K.stufe); K.saison++; K.phase = 'liga'; K.punkte = Math.round(K.punkte * .8); for (const c of LEUTE) K.welt[c.id] = Math.round((K.welt[c.id] ?? 0) * .8 + ertrag(c.a) * (.7 + .6 * zufall()));
}
