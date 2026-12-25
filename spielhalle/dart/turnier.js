// Turniere und Ligen ohne Bild. t = { id, name, art: 'ko' | 'gruppen' | 'liga', leute: [{ l, n }], formate, vor: Vorrunde/Spieltage, ko: Runden, sieger, offen }
// Begegnung: { a, b: Plätze in leute (null = noch offen, -1 = Freilos), g: Gruppe, tag, erg: { s: 0 | 1, sets, legs, frei } }
import { X01, treffer, computerwurf } from './regeln.js';
export const NAMEN = ['Hannes Hammer', 'Doppel-Dieter', 'Berta Bull', 'Triple-Trude', 'Klaus Kante', 'Pfeil-Paula', 'Willi Wurf', 'Gerda Gerade', 'Bernd Board', 'Lotte Leg', 'Finn Finish', 'Rita Ring', 'Otto Oche', 'Susi Segment', 'Karl Kreide', 'Moni Matchdart', 'Rudi Risiko', 'Ella Einwurf', 'Hugo Heber', 'Fritzi Flight', 'Bodo Barrel', 'Dora Draht', 'Kalle Kneipe', 'Uschi Uhr', 'Heinz Hundert', 'Vera Volltreffer', 'Sigi Sisal', 'Anni Anwurf', 'Max Madhouse', 'Greta Grip', 'Schorsch Schaft', 'Jule Jubel'];
const misch = (A, z) => { A = [...A]; for (let i = A.length - 1; i > 0; i--) { const j = Math.floor(z() * (i + 1)); [A[i], A[j]] = [A[j], A[i]]; } return A; };
/** Setzliste: 1 gegen den Letzten, 1 und 2 treffen sich erst im Finale */
export function setzung(n) { let P = [0]; while (P.length < n) { const m = P.length * 2; P = P.flatMap(p => [p, m - 1 - p]); } return P; }
export const RUNDE = rest => ['Finale', 'Halbfinale', 'Viertelfinale', 'Achtelfinale', 'Runde der 32'][rest] ?? 'Runde';
/** baut den K.-o.-Baum aus Plätzen in Setzreihenfolge, fehlende Plätze sind Freilose */
export function baum(plaetze) {
  let n = 2; while (n < plaetze.length) n *= 2; const S = setzung(n).map(i => plaetze[i] ?? -1), K = [[]]; for (let i = 0; i < n; i += 2) K[0].push({ a: S[i], b: S[i + 1], erg: null });
  while (K[K.length - 1].length > 1) K.push(Array.from({ length: K[K.length - 1].length / 2 }, () => ({ a: null, b: null, erg: null })));
  return K;
}
const gewinner = m => m.erg.s ? m.b : m.a;
function nachruecken(t) {
  for (let r = 0; r < t.ko.length; r++) t.ko[r].forEach((m, i) => { if (!m.erg && m.a !== null && m.b !== null && (m.a === -1 || m.b === -1)) m.erg = { s: m.a === -1 ? 1 : 0, frei: true, sets: [0, 0], legs: [0, 0] }; if (!m.erg) return; const w = gewinner(m), z = t.ko[r + 1]?.[i >> 1]; if (z) z[i % 2 ? 'b' : 'a'] = w; else t.sieger = w; });
}
/** jeder gegen jeden, Spieltage nach dem Kreisverfahren */
export function spieltage(P, doppelt) {
  const A = P.length % 2 ? [...P, -1] : [...P], n = A.length, M = []; for (let r = 0; r < n - 1; r++) { for (let i = 0; i < n / 2; i++) { let a = A[i], b = A[n - 1 - i]; if (a === -1 || b === -1) continue; if ((r + i) % 2) [a, b] = [b, a]; M.push({ a, b, tag: r + 1, erg: null }); } A.splice(1, 0, A.pop()); }
  return doppelt ? [...M, ...M.map(m => ({ ...m, a: m.b, b: m.a, tag: m.tag + n - 1 }))] : M;
}
/** o: { name, art, leute, los, gruppen, rueck, endspiele, formate }. formate.vor = Format der Vorrunde, formate.ko(rest) kommt als Liste: [Finale, Halbfinale, ...] */
export function neuesTurnier(o, zufall = Math.random) {
  const t = { id: Date.now().toString(36) + Math.floor(zufall() * 1e6).toString(36), name: o.name, art: o.art, leute: o.leute, formate: o.formate, rueck: !!o.rueck, endspiele: o.art === 'gruppen' || !!o.endspiele && o.leute.length >= 4, gruppen: o.art === 'gruppen' ? o.gruppen : 1, vor: [], ko: [], sieger: null, offen: null, am: Date.now() };
  const P = o.leute.map((_, i) => i), R = o.los ? misch(P, zufall) : P; if (o.art === 'ko') { t.ko = baum(R); nachruecken(t); return t; }
  for (let g = 0; g < t.gruppen; g++) t.vor.push(...spieltage(o.art === 'liga' ? R : R.filter((_, i) => { const z = Math.floor(i / t.gruppen), k = i % t.gruppen; return (z % 2 ? t.gruppen - 1 - k : k) === g; }), t.rueck).map(m => ({ ...m, g })));
  t.vor.sort((a, b) => a.tag - b.tag || a.g - b.g); return t;
}
/** Tabelle: 2 Punkte je Sieg, dann Leg-Unterschied, dann gewonnene Legs, dann direkter Vergleich */
export function tabelle(t, g = 0) {
  const Z = {}, M = t.vor.filter(m => m.g === g); for (const m of M) for (const p of [m.a, m.b]) Z[p] ??= { p, spiele: 0, siege: 0, legs: 0, legsG: 0, punkte: 0 };
  for (const m of M) if (m.erg) [m.a, m.b].forEach((p, i) => { const z = Z[p]; z.spiele++; z.legs += m.erg.legs[i]; z.legsG += m.erg.legs[1 - i]; if (m.erg.s === i) { z.siege++; z.punkte += 2; } });
  const direkt = (a, b) => M.reduce((s, m) => !m.erg || !(m.a === a.p && m.b === b.p || m.a === b.p && m.b === a.p) ? s : s + (gewinner(m) === b.p ? 1 : -1), 0);
  return Object.values(Z).sort((a, b) => b.punkte - a.punkte || (b.legs - b.legsG) - (a.legs - a.legsG) || b.legs - a.legs || direkt(a, b) || a.p - b.p);
}
/** alle Begegnungen, die jetzt gespielt werden können: { m, wo: [Art, Runde, Nummer], text, format } */
export function offene(t) {
  if (t.sieger !== null) return []; const vor = t.vor.map((m, i) => ({ m, wo: ['vor', 0, i], text: (t.gruppen > 1 ? `Gruppe ${'ABCDEFGH'[m.g]}, ` : '') + `Spieltag ${m.tag}`, format: t.formate.vor })).filter(q => !q.m.erg); if (vor.length) { const tag = Math.min(...vor.map(q => q.m.tag)); return vor.filter(q => q.m.tag === tag); }
  for (let r = 0; r < t.ko.length; r++) { const rest = t.ko.length - 1 - r, L = t.ko[r].map((m, i) => ({ m, wo: ['ko', r, i], text: RUNDE(rest), format: format(t, rest) })).filter(q => !q.m.erg && q.m.a !== null && q.m.b !== null); if (L.length) return L; } return [];
}
export const format = (t, rest) => t.formate.ko[Math.min(rest, t.formate.ko.length - 1)];
export const begegnung = (t, wo) => wo[0] === 'vor' ? t.vor[wo[2]] : t.ko[wo[1]][wo[2]];
/** trägt ein Ergebnis ein und stellt fest, wie es weitergeht */
export function trage(t, wo, erg) {
  const m = begegnung(t, wo); if (m.erg) return; m.erg = erg; if (wo[0] === 'vor' && t.vor.every(q => q.erg)) {
    if (!t.endspiele) t.sieger = tabelle(t)[0].p; else if (t.art === 'liga') t.ko = baum(tabelle(t).slice(0, 4).map(z => z.p));
    else { const T = Array.from({ length: t.gruppen }, (_, g) => tabelle(t, g)), K = []; for (let g = 0; g < t.gruppen; g += 2) K.push([T[g][0].p, T[g + 1][1].p]); for (let g = 0; g < t.gruppen; g += 2) K.push([T[g + 1][0].p, T[g][1].p]); t.ko = baum(Array.from({ length: K.length * 2 }, (_, i) => i)); t.ko[0] = K.map(([a, b]) => ({ a, b, erg: null })); }
  }
  nachruecken(t);
}
export const spieloptionen = f => ({ start: f.start, sets: f.sets, legs: f.legs, aus: ['doppel', 'einfach', 'master'][f.aus], doppelAn: f.an, vorsprung: f.vor });
export const ergebnis = s => ({ s: s.sieger, sets: [...s.sets], legs: [...s.legsGesamt] });
/** Computer gegen Computer sofort ausrechnen */
export function rechne(f, a, b) { const s = new X01(2, { ...spieloptionen(f), anfang: Math.random() < .5 ? 0 : 1 }), S = [a, b]; for (let i = 0; s.sieger === null && i < 400000; i++) { const e = s.wurf(treffer(...computerwurf(s, S[s.dran]))); if (e.ende && !e.sieg) s.weiter(); } if (s.sieger === null) s.sieger = 0; return ergebnis(s); }
