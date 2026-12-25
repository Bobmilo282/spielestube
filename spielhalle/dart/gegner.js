// Computergegner mit getrennten Werten. Werte: { a: Average, d: Doppelquote %, t: Dreifach-Quote %, f: Tagesform 0..2, v: Nerven 0..2 }
// Modell: Fehler beim Zielen auf Dreifach getrennt in Richtung zur Mitte (sr) und quer dazu (st). Ihr Verhältnis k ändert den Average, ohne die Dreifach-Quote zu ändern.
// Tabellen aus bau/gegnertabelle.mjs, damit auf dem Handy nichts simuliert werden muss
import { feld, glocke, computerwurf, X01, treffer } from './regeln.js';
import { GT, GD, GK, SIGMA_T, SIGMA_D, AVG, ISO } from './gegnertabelle.js';
const klemm = (v, a, b) => Math.max(a, Math.min(b, v));
export const GRENZEN = { d: [2, 70], t: [1, 60] }, FORMTEXT = ['Gleichmäßig', 'Normal', 'Schwankend'], NERVENTEXT = ['Eiskalt', 'Normal', 'Nervös'], TAGESFORM = [0, .07, .16], NERVEN = [.9, 1.05, 1.45];
/** Lage von x in der Stützliste G: [Index, Anteil], bei log auf logarithmischer Achse */
function lage(G, x, log) { x = klemm(x, G[0], G[G.length - 1]); let i = 0; while (i < G.length - 2 && x > G[i + 1]) i++; const f = log ? Math.log : q => q; return [i, (f(x) - f(G[i])) / (f(G[i + 1]) - f(G[i]))]; }
const misch = (a, b, u) => a + (b - a) * u;
/** Average zu Dreifach-Quote, Doppelquote und Verhältnis k */
export function average(t, d, k) { const [i, u] = lage(GT, t, 1), [j, v] = lage(GD, d, 1), [l, w] = lage(GK, k), A = (p, q) => misch(AVG[p][q][l], AVG[p][q][l + 1], w); return misch(misch(A(i, j), A(i, j + 1), v), misch(A(i + 1, j), A(i + 1, j + 1), v), u); }
/** kleinster und größter Average, der zu den Quoten passt */
export const spanne = (t, d) => [Math.ceil(average(t, d, GK[0])), Math.floor(average(t, d, GK[GK.length - 1]))];
const suche = (f, a, b, z) => { for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (f(m) < z) a = m; else b = m; } return (a + b) / 2; };
/** übliche Quoten zu einem Average (gleichmäßige Streuung wie bei den fünf Stufen): { d, t } */
export function ueblich(a) { const G = ISO.map(q => q[1]), [i, u] = lage(G, a); return { t: misch(ISO[i][2], ISO[i + 1][2], u), d: misch(ISO[i][3], ISO[i + 1][3], u) }; }
export const AVERAGE = [Math.ceil(ISO[0][1]), Math.floor(ISO[ISO.length - 1][1])];
/** Werte in Streuung umrechnen. Passt der Average nicht zu den Quoten, wird die Dreifach-Quote so weit wie nötig verschoben */
export function rechneWerte(w) {
  let t = klemm(w.t, ...GRENZEN.t), d = klemm(w.d, ...GRENZEN.d), k; const K = [GK[0], GK[GK.length - 1]];
  if (w.a <= average(t, d, K[0])) { k = K[0]; t = suche(x => average(x, d, k), GRENZEN.t[0], t, w.a); } else if (w.a >= average(t, d, K[1])) { k = K[1]; t = suche(x => average(x, d, k), t, GRENZEN.t[1], w.a); } else k = suche(x => average(t, d, x), ...K, w.a);
  const [i, u] = lage(GT, t, 1), [l, v] = lage(GK, k), S = p => misch(Math.log(SIGMA_T[p][l]), Math.log(SIGMA_T[p][l + 1]), v), s = Math.exp(misch(S(i), S(i + 1), u)), [j, z] = lage(GD, d, 1);
  return { a: average(t, d, k), t, d, st: s * Math.exp(-k), sr: s * Math.exp(k), s, sd: Math.exp(misch(Math.log(SIGMA_D[j]), Math.log(SIGMA_D[j + 1]), z)) };
}
/** ein Pfeil. b = fertiger Gegner aus baue() */
export function wurfVon(spiel, b) {
  const z = spiel.ziel(), [x, y] = feld(z.z, z.m), r = Math.hypot(x, y), sieg = z.m === 2 && spiel.legIstSieg?.() && spiel.weg?.()?.length === 1, f = (b.tag ?? 1) * (sieg ? NERVEN[b.v ?? 1] : 1);
  if (z.m === 2 && z.z < 25 || r < 20) { const s = (z.z === 25 ? b.s : b.sd) * f; return [x + glocke() * s, y + glocke() * s]; }
  const e = glocke() * b.sr * f, q = glocke() * b.st * f; return [x + (x * e - y * q) / r, y + (y * e + x * q) / r];
}
/** b = Stufe 0..4 oder fertiger Gegner */
export const computer = (spiel, b) => typeof b === 'number' ? computerwurf(spiel, b) : wurfVon(spiel, b);
/** Gegner für ein Match fertig machen: Streuung ausrechnen, Tagesform auslosen. Bleibt bis zum Ende so */
export const baue = (w, n) => ({ ...rechneWerte(w), f: w.f ?? 1, v: w.v ?? 1, tag: Math.exp(glocke() * TAGESFORM[w.f ?? 1]), ...(n ? { n } : {}) });

// ---- Charaktere: natürlicher Average, Neigung bei Doppeln und Dreifachen (1 = üblich), Tagesform, Nerven. Alles erfunden
const C = [
  ['Hannes Hammer', 66, .8, 1.3, 2, 1, 'Wirft hart, trifft viel und vergisst das Ende.'], ['Doppel-Dieter', 47, 1.9, .8, 0, 0, 'Trifft fast jedes Doppel, punktet eher gemütlich.'], ['Berta Bull', 58, 1, 1, 1, 0, 'Lässt sich von niemandem aus der Ruhe bringen.'], ['Triple-Trude', 71, .5, 1.35, 1, 2, 'Punktet stark und verzweifelt am Doppel.'],
  ['Klaus Kante', 36, 1.2, .9, 0, 1, 'Nicht schnell, aber immer da.'], ['Pfeil-Paula', 62, 1.1, 1.1, 1, 1, 'Kann von allem etwas.'], ['Willi Wurf', 24, .9, 1, 2, 1, 'Heute so, morgen so.'], ['Gerda Gerade', 41, 1.1, .8, 0, 0, 'Wirft jeden Pfeil gleich.'],
  ['Bernd Board', 33, 1, 1.1, 1, 1, 'Übt jeden Abend im Keller.'], ['Lotte Leg', 53, 1.3, .9, 1, 0, 'Holt sich die knappen Legs.'], ['Finn Finish', 70, 1.55, .85, 1, 0, 'Wenn er ans Doppel kommt, ist es vorbei.'], ['Rita Ring', 28, 1.2, .8, 1, 1, 'Trifft das Brett und freut sich.'],
  ['Otto Oche', 45, .9, 1.1, 1, 1, 'Steht schon um fünf an der Linie.'], ['Susi Segment', 50, 1, 1.1, 0, 1, 'Sauber sortiert, selten überraschend.'], ['Karl Kreide', 21, 1.3, .8, 1, 1, 'Rechnet besser, als er wirft.'], ['Moni Matchdart', 78, 1.35, .95, 1, 0, 'Der letzte Pfeil gehört ihr.'],
  ['Rudi Risiko', 56, .7, 1.4, 2, 2, 'Alles oder nichts.'], ['Ella Einwurf', 30, 1, 1, 2, 2, 'Fängt stark an und wird dann nervös.'], ['Hugo Heber', 26, .8, 1.2, 1, 1, 'Hebt erst das Glas, dann den Arm.'], ['Fritzi Flight', 64, 1, 1.15, 2, 1, 'An guten Tagen kaum zu schlagen.'],
  ['Bodo Barrel', 39, 1, 1.2, 1, 2, 'Schwere Pfeile, schwache Nerven.'], ['Dora Draht', 43, .8, 1, 1, 2, 'Trifft erstaunlich oft den Draht.'], ['Kalle Kneipe', 23, 1.1, 1, 2, 0, 'Seit dreißig Jahren am selben Automaten.'], ['Uschi Uhr', 60, 1.2, .9, 0, 0, 'Pünktlich, ruhig, zuverlässig.'],
  ['Heinz Hundert', 82, .85, 1.15, 0, 1, 'Eine Aufnahme unter 100 ärgert ihn.'], ['Vera Volltreffer', 87, 1.1, 1.05, 1, 1, 'Titelfavoritin in jedem Turnier.'], ['Sigi Sisal', 35, .8, 1.1, 1, 1, 'Kennt jedes Loch im Brett.'], ['Anni Anwurf', 68, 1, 1, 1, 1, 'Gewinnt gern jeden Anwurf.'],
  ['Max Madhouse', 72, 1.2, 1.1, 2, 1, 'Endet am liebsten auf Doppel 1.'], ['Greta Grip', 76, 1, 1.05, 0, 0, 'Fester Griff, fester Wille.'], ['Schorsch Schaft', 48, 1, 1, 1, 1, 'Spielt für die ganze Straße.'], ['Jule Jubel', 91, 1.15, 1.1, 1, 0, 'Der Saal steht, sobald sie wirft.'],
];
export const LEUTE = C.map(([n, a, dd, tt, f, v, text], i) => ({ id: 'k' + i, n, a, dd, tt, f, v, text }));
/** Werte eines Charakters; a gibt eine andere Stärke bei gleichen Neigungen vor */
export function charakterWerte(c, a = c.a) { if (c.d !== undefined) return c; const u = ueblich(a); return { a, d: klemm(u.d * c.dd, ...GRENZEN.d), t: klemm(u.t * c.tt, ...GRENZEN.t), f: c.f, v: c.v }; }
export const STUFENWERT = [21, 31, 44, 62, 82];
export const werteText = w => `Average ${Math.round(w.a)}, Doppel ${Math.round(w.d)} %, Dreifach ${Math.round(w.t)} %`;

// ---- Adaptiv: die gemessenen Werte einer Person. z = Summe über alles (summe(profil)), F = Liste der letzten Matches (profil.form)
export const ADAPTIV = ['Etwas schwächer', 'Genau wie ich', 'Etwas stärker'], FENSTER = 10;
export function adaptiv(F = [], z = null, art = 1) {
  const L = F.slice(-FENSTER), sum = i => L.reduce((a, q) => a + q[i], 0), n = sum(1); let a, basis;
  if (L.length >= 3 && n >= 60) { a = sum(2) / n * 3; basis = `deine letzten ${L.length} Matches`; } else if (z?.wuerfe >= 30) { a = z.punkte / z.wuerfe * 3; basis = 'alle deine Matches'; } else { a = STUFENWERT[1]; basis = null; }
  // Quoten aus wenigen Pfeilen schwanken stark: erst mit dem Üblichen, dann mit den Gesamtwerten verrechnen
  a = klemm(a, ...AVERAGE); const u = ueblich(a), glatt = (treffer, von, basis, gewicht) => (treffer + basis / 100 * gewicht) / (von + gewicht) * 100, letzte = L.length >= 3, d = glatt(letzte ? sum(4) : 0, letzte ? sum(3) : 0, glatt(z?.dt ?? 0, z?.dv ?? 0, u.d, 30), 60), t = glatt(letzte ? sum(6) : 0, letzte ? sum(5) : 0, glatt(z?.tt ?? 0, z?.tv ?? 0, u.t, 60), 100);
  const k = [.87, 1, 1.13][art], q = [.85, 1, 1.15][art]; return { a: klemm(a * k, ...AVERAGE), d: klemm(d * q, ...GRENZEN.d), t: klemm(t * q, ...GRENZEN.t), f: 1, v: 1, basis, gemessen: (z?.tv ?? 0) >= 60 };
}

// ---- Kennungen in der Mitschrift: c0..c4 Stufe, cE eigene Werte, cA0..2 adaptiv, cK<id> Charakter, cK<id>@<Stufe> Charakter in vorgegebener Stärke, cG Geist
export const STAERKE = ['Anfänger', 'Hobby', 'Verein', 'Liga', 'Profi'];
export const charakter = (id, eigene = []) => LEUTE.find(c => c.id === id) ?? eigene.find(c => c.id === id);
export function gegnername(l, eigene) { const a = l[1]; if (a === 'E') return 'Eigene Werte'; if (a === 'A') return 'Adaptiv, ' + ADAPTIV[l[2] ?? 1].toLowerCase(); if (a === 'G') return 'Dein Geist'; if (a === 'K') { const [id, st] = l.slice(2).split('@'), n = charakter(id, eigene)?.n ?? 'Gelöschter Gegner'; return st ? `${n} (${STAERKE[st]})` : n; } return 'Computer, ' + STAERKE[a]; }
/** Werte eines Computergegners; q = { form, z, eigene, werte, w: im Turnier festgehaltene Werte } */
export function werteVon(l, q) {
  if (q.w) return q.w; if (l[1] === 'E') return q.werte; if (l[1] === 'A' || l[1] === 'G') return adaptiv(q.form, q.z, l[1] === 'A' ? +(l[2] ?? 1) : 1);
  if (l[1] === 'K') { const [id, st] = l.slice(2).split('@'), c = charakter(id, q.eigene); return c ? charakterWerte(c, st ? STUFENWERT[st] : c.a) : { a: 31, d: 8, t: 5, f: 1, v: 1 }; } return null;
}
export const gegnerVon = (l, q) => { const w = werteVon(l, q); return w ? baue(w) : +l[1]; };

export const stufenwerte = i => ({ a: STUFENWERT[i], ...ueblich(STUFENWERT[i]), f: 1, v: 1 });
/** wie viele Punkte weniger der Schwächere braucht: rechnet einzelne Legs aus und sucht in S (aufsteigend) den ausgeglichenen Wert */
export function ausgleich(stark, schwach, opt, S, spiele = 500) {
  const b = [stark, schwach].map(w => baue({ ...w, f: 0, v: 1 })), quote = d => { let n = 0; for (let i = 0; i < spiele; i++) { const um = i % 2, B = um ? [b[1], b[0]] : b, st = um ? [opt.start - d, opt.start] : [opt.start, opt.start - d], s = new X01(2, { ...opt, starts: st }); let w = 0; while (s.sieger === null && w++ < 900) { const e = s.wurf(treffer(...computer(s, B[s.dran]))); if (e.ende && s.sieger === null) s.weiter(); } if (s.sieger === um) n++; } return n / spiele; };
  let u = 0, o = S.length - 1; while (u < o) { const m = (u + o) >> 1; if (quote(S[m]) > .5) u = m + 1; else o = m; } if (u > 0 && Math.abs(quote(S[u - 1]) - .5) < Math.abs(quote(S[u]) - .5)) u--; return S[u];
}
