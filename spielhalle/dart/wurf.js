// Wurfgefühl ohne Bild: Zittern der Hand, Auswertung des Schnippens, Mitlernen. Längen in mm, Tempo in Bildpunkten je ms, Winkel in Grad
import { glocke, MASS } from './regeln.js';
//  zittern: Schwanken des Ziels, winkel: mm je Grad, tempo: mm je Verdopplung des Tempos (ln), ring: Zielring auch beim Werfen
export const STUFEN = [
  { name: 'Leicht', zittern: 6, winkel: 2.8, tempo: 66, ring: true, abpraller: 0 },
  { name: 'Mittel', zittern: 10, winkel: 4.8, tempo: 118, ring: true, abpraller: 0 },
  { name: 'Schwer', zittern: 15, winkel: 6.6, tempo: 165, ring: true, abpraller: .25 },
  { name: 'Echt', zittern: 19, winkel: 8.4, tempo: 210, ring: false, abpraller: .35 },
];
const ph = Array.from({ length: 6 }, () => Math.random() * 6.3);
/** Lage der Hand um das Ziel. t in s, halten = wie lange der Pfeil schon in der Hand liegt */
export function zittern(t, stufe, halten = 0) {
  const s = STUFEN[stufe].zittern * (halten ? (1 + .35 * Math.exp(-halten / .35)) * (1 + Math.min(1.4, Math.max(0, halten - 4) * .22)) : 1), w = (a, b, c) => .62 * Math.sin(t * 2.6 + a) + .34 * Math.sin(t * 4.7 + b) + .14 * Math.sin(t * 8.9 + c);
  return [s * w(ph[0], ph[1], ph[2]), s * w(ph[3] + 1, ph[4], ph[5])];
}
/** Schnippen aus den letzten 90 ms: Tempo und Winkel (0 = senkrecht nach oben, + = rechts) */
export function schwung(P, jetzt) {
  const Q = P.filter(p => jetzt - p.t <= 90); if (Q.length < 2) return null; const n = Q.length, m = k => Q.reduce((a, p) => a + p[k], 0) / n, mt = m('t'), ma = m('a'), mb = m('b'); let q = 0, va = 0, vb = 0;
  for (const p of Q) { q += (p.t - mt) ** 2; va += (p.t - mt) * (p.a - ma); vb += (p.t - mt) * (p.b - mb); } if (q < 1) return null; va /= q; vb /= q; return { v: Math.hypot(va, vb), w: Math.atan2(va, -vb) * 180 / Math.PI, hoch: -vb };
}
export const NEU = { v: 1.6, w: 0, n: 0 };
/** Fehler des Wurfs gegen die eigene Gewohnheit; zielwinkel = Richtung vom Pfeil zum Ziel auf dem Bildschirm. Ändert g (Gewohnheit) */
export function auswerten(s, g, stufe, gewicht, zielwinkel) {
  const S = STUFEN[stufe], e0 = s.w, e1 = s.w - zielwinkel, e = Math.abs(e0 - g.w) < Math.abs(e1 - g.w) ? e0 : e1, l = Math.log(s.v / g.v), sanft = (x, m) => m * Math.tanh(x / m), f = gewicht / 22;
  const dw = g.n ? e - g.w : (e - g.w) * .4, dv = g.n ? l : 0, r = { dx: sanft(dw * S.winkel * f, 170), dy: sanft(dv * S.tempo / f, 230), dw, dv };
  const k = g.n < 1 ? 1 : g.n < 4 ? .4 : .14; g.v *= Math.exp(l * k); g.w += Math.max(-12, Math.min(12, e - g.w)) * (g.n < 4 ? .3 : .1); g.n++; return r;
}
/** Abstand zum nächsten Draht in mm */
export function drahtabstand(x, y) {
  const r = Math.hypot(x, y); if (r > MASS.doppelAus + 3) return 99; const d = Math.min(...[MASS.auge, MASS.bull, MASS.dreiIn, MASS.dreiAus, MASS.doppelIn, MASS.doppelAus].map(q => Math.abs(r - q)));
  if (r < MASS.bull) return d; const w = ((Math.atan2(x, y) * 180 / Math.PI + 369) % 18), a = Math.min(w, 18 - w) * Math.PI / 180; return Math.min(d, r * Math.sin(a));
}
export const streu = s => [glocke() * s, glocke() * s];
