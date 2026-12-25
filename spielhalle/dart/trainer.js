// Trainer, Aufgabe des Tages, Erfolge. Ohne Bild; P = Profil
import { summe } from './profile.js';
import { adaptiv, ueblich } from './gegner.js';
const FN = c => { const m = c % 10, z = (c - m) / 10; return z === 25 ? (m === 2 ? 'rotes Bull' : 'Bull') : ['', 'Einfach-', 'Doppel ', 'Dreifach-'][m] + z; }, pz = x => Math.round(x) + ' %';
export const feldname = FN;
/** Quoten je anvisiertem Feld: [{ c, n, q }], m = 2 Doppel oder 3 Dreifach */
export const quoten = (P, m, ab = 1) => Object.entries(P.feld ?? {}).map(([c, [n, t]]) => ({ c: +c, n: Math.round(n), q: t / n * 100 })).filter(f => f.c % 10 === m && f.n >= ab);
const ziele = (c, pfeile = 30) => ({ art: 'zielen', opt: { z: (c - c % 10) / 10, m: c % 10, pfeile } });
/** höchstens drei Hinweise: { text, knopf, art, opt }. Leer = zu wenig gemessen */
export function befunde(P) {
  const w = adaptiv(P.form, summe(P)), u = ueblich(w.a), R = [], D = quoten(P, 2, 15).sort((a, b) => a.q - b.q), T = quoten(P, 3, 25).sort((a, b) => a.q - b.q), z = summe(P);
  if (D.length > 1 && D[D.length - 1].q - D[0].q >= 6) { const a = D[0], b = D[D.length - 1]; R.push({ g: 3, text: `Auf ${FN(a.c)} triffst du ${pz(a.q)}, auf ${FN(b.c)} ${pz(b.q)}.`, knopf: `${FN(a.c)} üben`, ...ziele(a.c) }); }
  if (z.dv >= 30 && w.d < u.d * .8) R.push({ g: 2 + (1 - w.d / u.d) * 3, text: `Deine Doppelquote ist ${pz(w.d)}. Zu deinem Average passen etwa ${pz(u.d)}. Hier verlierst du die meisten Legs.`, knopf: 'Doppeltraining', art: 'uhr', opt: { ring: 2 }, key: 'doppel' });
  if (w.gemessen && w.t < u.t * .8) R.push({ g: 2 + (1 - w.t / u.t) * 2, text: `Beim Zielen auf Dreifach triffst du ${pz(w.t)}. Zu deinem Average passen etwa ${pz(u.t)}. Mehr Dreifache bringen dir am schnellsten Punkte.`, knopf: 'Dreifach-20 üben', ...ziele(203) });
  if (T.length > 1 && T[T.length - 1].q - T[0].q >= 5) { const a = T[0], b = T[T.length - 1]; R.push({ g: 1.5, text: `Auf ${FN(a.c)} triffst du ${pz(a.q)}, auf ${FN(b.c)} ${pz(b.q)}.`, knopf: `${FN(a.c)} üben`, ...ziele(a.c) }); }
  if (!R.length && z.wuerfe >= 60) R.push({ g: 1, text: 'Average, Doppel und Dreifache passen gut zusammen. Am meisten bringt dir jetzt mehr Punktekraft.', knopf: 'Punktejagd', art: 'jagd', opt: {} });
  return R.sort((a, b) => b.g - a.g).slice(0, 3);
}

// ---- Aufgabe des Tages: für alle Tage aus Datum und Profil bestimmt, Ziel nach dem eigenen Können
export const heute = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const gestern = t => { const [j, m, d] = t.split('-').map(Number); return heute(new Date(j, m - 1, d - 1, 12)); }, streuwert = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ h >>> 15) >>> 0; };
export function neueAufgabe(P, tag) {
  const w = adaptiv(P.form, summe(P)), h = streuwert(P.id + tag), W = h >>> 8, aus = (A, i = W) => A[i % A.length];
  switch (h % 5) {
    case 0: case 1: { const c = aus([202, 162, 182, 122, 102, 82, 142, 42]), n = Math.max(1, Math.round(30 * w.d / 100 * .95)); return { ...ziele(c), ziel: n, text: `Triff ${n}-mal ${FN(c)} mit 30 Pfeilen.` }; }
    case 2: { const c = aus([203, 193, 183]), n = Math.max(1, Math.round(30 * w.t / 100 * .95)); return { ...ziele(c), ziel: n, text: `Triff ${n}-mal ${FN(c)} mit 30 Pfeilen.` }; }
    case 3: { const n = Math.round(w.a * .98) * 10; return { art: 'jagd', opt: {}, ziel: n, text: `Wirf ${n} Punkte in zehn Aufnahmen.` }; }
    default: { const n = Math.max(1, Math.min(9, Math.round(10 * (1 - (1 - w.d / 100) ** 2.3) * .95))); return { art: 'finish', opt: { bereich: [2, 40] }, ziel: n, text: `Mach ${n} von 10 Resten zwischen 2 und 40 aus.` }; }
  }
}
/** heutige Aufgabe; legt sie beim ersten Blick des Tages fest. { tag, a, fertig, serie, beste, letzter } */
export function aufgabe(P, tag = heute()) { const t = P.tag; if (t?.tag === tag) return t; const haelt = t?.letzter === gestern(tag); return P.tag = { tag, a: neueAufgabe(P, tag), fertig: 0, serie: haelt ? t.serie : 0, beste: t?.beste ?? 0, letzter: t?.letzter ?? null }; }
/** nach der Übung: geschafft? Wiederholen ist am selben Tag erlaubt */
export function pruefeAufgabe(P, tag, punkte) { const t = P.tag; if (!t || t.tag !== tag || punkte < t.a.ziel) return false; if (!t.fertig) { t.fertig = 1; t.serie++; t.beste = Math.max(t.beste, t.serie); t.letzter = tag; } return true; }

// ---- Erfolge: Bedingungen lesen nur das Profil, darum zählen auch frühere Leistungen
const sieg = (P, l) => P.gegen?.[l]?.siege > 0, wmBestes = P => P.karriere?.beste ?? 0;
export const ERFOLGE = [
  ['sieg', 'Erster Sieg', 'Gewinne ein Spiel gegen jemanden.', P => Object.values(P.gegen).some(g => g.siege) || P.besteSerie > 0], ['hundert', 'Dreistellig', 'Wirf 100 oder mehr in einer Aufnahme.', P => { const z = summe(P); return z.b100 + z.b140 + z.b180 > 0; }],
  ['s180', 'One hundred and eighty', 'Wirf eine 180.', P => summe(P).b180 > 0], ['zehn180', 'Zehnmal 180', 'Wirf zehn 180er.', P => summe(P).b180 >= 10],
  ['fin100', 'Großes Finish', 'Mach 100 oder mehr aus.', P => summe(P).finish >= 100], ['fin150', 'Riesiges Finish', 'Mach 150 oder mehr aus.', P => summe(P).finish >= 150],
  ['schnitt40', 'Vereinsniveau', 'Schaffe ein Match mit Schnitt 40.', P => summe(P).bestSchnitt >= 40], ['schnitt60', 'Liganiveau', 'Schaffe ein Match mit Schnitt 60.', P => summe(P).bestSchnitt >= 60], ['schnitt80', 'Profiniveau', 'Schaffe ein Match mit Schnitt 80.', P => summe(P).bestSchnitt >= 80],
  ['kurz18', 'Kurzer Prozess', 'Gewinne ein Leg 501 mit höchstens 18 Pfeilen.', P => summe(P).kurz[501] <= 18], ['serie3', 'Drei in Folge', 'Gewinne drei Spiele hintereinander.', P => P.besteSerie >= 3], ['serie10', 'Zehn in Folge', 'Gewinne zehn Spiele hintereinander.', P => P.besteSerie >= 10],
  ['lang', 'Langer Atem', 'Gewinne ein Match auf drei oder mehr Sets.', P => P.gross > 0], ['ich', 'Über dich hinaus', 'Schlage den adaptiven Gegner auf „etwas stärker“.', P => sieg(P, 'cA2')], ['geist', 'Geist vertrieben', 'Schlage deinen Geist.', P => sieg(P, 'cG')],
  ['pokal', 'Pokal im Schrank', 'Gewinne ein Turnier oder eine Liga.', P => P.titel > 0], ['woche', 'Eine ganze Woche', 'Löse die Aufgabe des Tages an sieben Tagen hintereinander.', P => P.tag?.beste >= 7],
  ['aufstieg', 'Aufsteiger', 'Steige in der Karriere auf.', P => wmBestes(P) >= 1], ['profi', 'Auf der Tour', 'Erreiche in der Karriere die Profitour.', P => wmBestes(P) >= 4], ['wm', 'Weltmeister', 'Gewinne in der Karriere die WM.', P => P.karriere?.wm > 0],
].map(([id, n, text, ok]) => ({ id, n, text, ok }));
/** trägt neue Erfolge ein und liefert sie */
export function neueErfolge(P, jetzt = Date.now()) { return ERFOLGE.filter(e => !P.erfolge[e.id] && e.ok(P)).map(e => { P.erfolge[e.id] = jetzt; return e; }); }
