// Profile und Statistik, ohne Bild. Ein Spiel wird als Liste seiner Pfeile gespeichert (Mitschrift); Statistik und Fortsetzen spielen sie nach.
// Mitschrift: { art, opt, leute, w: [[Zahl, Mal, x, y], ...] }. leute: 'p:<id>' Profil, 'g' Gast, 'c0'..'c4' Computer mit Stärke
import { SPIELE } from './regeln.js';
export const FARBEN = ['#2fbf62', '#e23b3b', '#2f86e0', '#ffd23c', '#a45ee5', '#ff8a2a', '#2cc7c7', '#f06fb0'], KOERBE = ['mensch', 'computer', 'allein'];
const NULL = () => ({ spiele: 0, siege: 0, niederlagen: 0, sets: 0, setsG: 0, legs: 0, legsG: 0, wuerfe: 0, punkte: 0, w9: 0, p9: 0, dv: 0, dt: 0, finish: 0, kurz: {}, b60: 0, b100: 0, b140: 0, b180: 0, best: 0, bestSchnitt: 0, tv: 0, tt: 0 });
/** Namen landen in HTML: Sonderzeichen raus */
export const sauber = (s, n = 14) => String(s ?? '').replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
export function neuesProfil(name, farbe = 0, vorgabe = {}) { return { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: sauber(name) || 'Neu', farbe, stufe: 1, hand: 0, zielfest: 0, gesehen: 0, gewohnt: { v: 1.6, w: 0, n: 0 }, rekord: {}, x01: { mensch: NULL(), computer: NULL(), allein: NULL() }, spiele: {}, gegen: {}, wuerfe: [], verlauf: {}, titel: 0, form: [], feld: {}, geist: {}, erfolge: {}, serie: 0, besteSerie: 0, gross: 0, tag: null, karriere: null, ...vorgabe }; }
/** ergänzt Profile aus älteren Fassungen */
export function vollstaendig(p) { const N = neuesProfil('x'); for (const k in N) if (p[k] === undefined) p[k] = N[k]; for (const k of KOERBE) p.x01[k] = { ...NULL(), ...p.x01[k] }; return p; }
export const istComputer = l => l[0] === 'c', istProfil = l => l[0] === 'p', profilId = l => l.slice(2);

/** spielt eine Mitschrift nach. vor(spiel, s, t) vor jedem Pfeil, nach(spiel, s, t, e) danach. offen: true lässt eine angefangene Aufnahme stehen */
export function nachspielen(g, vor, nach) {
  const s = new SPIELE[g.art](g.leute.length, g.opt); let fertig = false;
  for (const [z, m, a, b, ziel] of g.w) { if (fertig) { s.weiter(); fertig = false; } const x = a ?? undefined, y = b ?? undefined, t = { z, m, p: z * m, x, y, ziel }, wer = s.dran; vor?.(s, wer, t); const e = s.wurf(t); nach?.(s, wer, t, e); fertig = e.ende && s.sieger === null; }
  if (g.beendet) s.beenden?.(); return { spiel: s, fertig };
}
/** Zahlen eines Spiels je Person: { sieger, spiel, je: [{...}] } */
export function auswertung(g) {
  const X = g.art === 'x01', je = g.leute.map(() => ({ ...NULL(), kurz: {}, wurfbild: [], feld: {}, legliste: [] })), imLeg = g.leute.map(() => 0); let start = 0;
  const { spiel } = nachspielen(g, (s, i, t) => {
    if (t.x !== undefined) je[i].wurfbild.push([t.x, t.y]); if (t.ziel) { const m = t.ziel % 10, z = (t.ziel - m) / 10, F = je[i].feld[t.ziel] ??= [0, 0], h = t.z === z && t.m === m ? 1 : 0; F[0]++; F[1] += h; if (X && m === 3) { je[i].tv++; je[i].tt += h; } }
    if (!X) return; const nr = s.legsGesamt.reduce((a, b) => a + b, 0); (je[i].legliste[nr] ??= []).push(t.x === undefined ? [t.z * 10 + t.m] : [t.z * 10 + t.m, t.x, t.y]); if (!s.pfeile.length) start = s.rest[i]; const r = s.rest[i];
    if (s.aus === 'doppel' && s.drin[i] && (r === 50 || (r <= 40 && r % 2 === 0))) je[i].dv++;
  }, (s, i, t, e) => {
    if (!X) return; const q = je[i]; if (e.leg && s.aus === 'doppel') q.dt++; if (!e.ende) return;
    const p = e.ueber ? 0 : s.summe, n = s.pfeile.length; if (imLeg[i] < 9) { q.w9 += n; q.p9 += p; } imLeg[i] += n;
    if (p === 180) q.b180++; else if (p >= 140) q.b140++; else if (p >= 100) q.b100++; else if (p >= 60) q.b60++;
    if (e.leg) { q.finish = Math.max(q.finish, start); q.kurz[s.starts[i]] = Math.min(q.kurz[s.starts[i]] ?? 9999, imLeg[i]); imLeg.fill(0); }
  });
  je.forEach((q, i) => { const z = spiel.zahl[i]; q.wuerfe = z.wuerfe; q.punkte = z.summe; q.best = z.best; q.spiele = 1; if (X && z.wuerfe >= 9) q.bestSchnitt = spiel.schnitt(i); if (X) { q.sets = spiel.sets[i]; q.legs = spiel.legsGesamt[i]; q.setsG = spiel.sets.reduce((a, b) => a + b, 0) - q.sets; q.legsG = spiel.legsGesamt.reduce((a, b) => a + b, 0) - q.legs; } });
  return { sieger: spiel.sieger, spiel, je };
}
function dazu(a, b) { for (const k in b) if (['wurfbild', 'feld', 'legliste'].includes(k)) continue; else if (k === 'kurz') for (const s in b.kurz) a.kurz[s] = Math.min(a.kurz[s] ?? 9999, b.kurz[s]); else if (['finish', 'best', 'bestSchnitt'].includes(k)) a[k] = Math.max(a[k] ?? 0, b[k]); else a[k] = (a[k] ?? 0) + b[k]; return a; }
/** Schlüssel für Rekorde und Verlauf. Die Form der alten Rekorde bleibt gültig */
export function schluessel(g, namen) {
  const o = g.opt, legs = [1, 2, 3, 5].indexOf(o.legs), n = g.leute.length > 1 ? 'c' : '', aus = ['doppel', 'einfach', 'master'].indexOf(o.aus);
  if (g.art === 'x01') return o.start + (o.sets === 1 && !o.doppelAn && !o.vorsprung && aus < 2 && legs >= 0 ? aus + '/' + legs : `s${o.sets}/${o.legs}/${aus}/${+!!o.doppelAn}/${+!!o.vorsprung}`) + n;
  const extra = Object.keys(o).filter(k => !['zahlen', 'aufgaben', 'anfang'].includes(k) && o[k]).sort().map(k => k + o[k]).join(','); return namen[g.art] + (extra ? '/' + extra : '') + n;
}
/** bucht ein beendetes Spiel in alle beteiligten Profile. Liefert je Person { neu: neuer Rekord, vorher, verlauf } */
export function einbuchen(g, liste, namen, jetzt = Date.now()) {
  const a = auswertung(g), id = schluessel(g, namen); return g.leute.map((l, i) => {
    const P = istProfil(l) && liste.find(p => p.id === profilId(l)); if (!P) return null; const q = a.je[i], andere = g.leute.filter((_, j) => j !== i), korb = !andere.length ? 'allein' : andere.some(k => !istComputer(k)) ? 'mensch' : 'computer', sieg = a.sieger === i, r = {};
    if (andere.length) { if (sieg) q.siege = 1; else if (a.sieger >= 0) q.niederlagen = 1; P.serie = sieg ? (P.serie ?? 0) + 1 : a.sieger >= 0 ? 0 : P.serie ?? 0; P.besteSerie = Math.max(P.besteSerie ?? 0, P.serie); if (sieg && g.art === 'x01' && a.spiel.ziel_sets >= 3) P.gross = (P.gross ?? 0) + 1; }
    for (const k in q.feld) { const F = (P.feld ??= {})[k] ??= [0, 0]; F[0] += q.feld[k][0]; F[1] += q.feld[k][1]; if (F[0] > 400) { F[0] /= 2; F[1] /= 2; } } // Altes verblasst
    if (g.art === 'x01') { dazu(P.x01[korb], q); if (q.wuerfe >= 6) P.form = [...P.form ?? [], [jetzt, q.wuerfe, q.punkte, q.dv, q.dt, q.tv, q.tt]].slice(-400); merkeGeist(P, a, q, i, jetzt); }
    const S = P.spiele[g.art] ??= { spiele: 0, siege: 0, niederlagen: 0 }; S.spiele++; S.siege += q.siege; S.niederlagen += q.niederlagen;
    if (andere.length === 1) { const G = P.gegen[andere[0]] ??= { siege: 0, niederlagen: 0, remis: 0, legs: 0, legsG: 0 }; G.siege += q.siege; G.niederlagen += q.niederlagen; G.remis += +(a.sieger < 0); G.legs += q.legs; G.legsG += q.legsG; }
    P.wuerfe = [...P.wuerfe, ...q.wurfbild].slice(-600);
    const w = g.opt.starts || g.opt.vorab ? null : a.spiel.wert(i); if (w !== null) { r.vorher = P.rekord[id]; r.neu = r.vorher !== undefined && w > r.vorher; if (r.vorher === undefined || w > r.vorher) P.rekord[id] = w; r.verlauf = [...P.verlauf[id] ?? []]; P.verlauf[id] = [...r.verlauf, [jetzt, w]].slice(-20); r.wert = w; }
    return r;
  });
}
export const geistart = o => `${o.start ?? 501}/${o.aus ?? 'doppel'}/${+!!o.doppelAn}`;
/** bestes Match je Regelwerk, Pfeil für Pfeil, für den Geist */
function merkeGeist(P, a, q, i, jetzt) { const s = a.spiel, k = geistart({ start: s.starts[i], aus: s.aus, doppelAn: s.doppelAn }), w = s.schnitt(i), G = P.geist ??= {}; if (q.wuerfe < 9 || !q.legliste.length || w <= (G[k]?.schnitt ?? 0)) return; G[k] = { am: jetzt, schnitt: w, legs: Array.from(q.legliste, l => l ?? []).slice(0, 15) }; }
/** Summe über die gewählten Körbe */
export const summe = (P, koerbe = KOERBE) => koerbe.reduce((a, k) => dazu(a, P.x01[k]), NULL());
export const schnitt = z => z.wuerfe ? z.punkte / z.wuerfe * 3 : 0, schnitt9 = z => z.w9 ? z.p9 / z.w9 * 3 : 0;

// ---- Sicherung als Datei ----
export const sicherung = daten => JSON.stringify({ was: 'Dart-Sicherung', v: 1, am: new Date().toISOString(), ...daten });
/** prüft eine Sicherung; liefert { profile, turniere } oder wirft einen Fehler mit lesbarem Text */
export function ausSicherung(text) {
  let d; try { d = JSON.parse(String(text).replace(/[<>&]/g, '')); } catch { throw new Error('Das ist keine Dart-Sicherung.'); }
  if (d?.was !== 'Dart-Sicherung' || !Array.isArray(d.profile) || !d.profile.length) throw new Error('Das ist keine Dart-Sicherung.'); if (d.v > 1) throw new Error('Die Sicherung stammt aus einer neueren Fassung.');
  const N = neuesProfil('x'); for (const p of d.profile) { if (typeof p?.id !== 'string' || !/^[a-z0-9]+$/.test(p.id)) throw new Error('Die Sicherung ist beschädigt.'); for (const k in N) if (p[k] === undefined || typeof p[k] !== typeof N[k] || Array.isArray(p[k]) !== Array.isArray(N[k])) p[k] = k === 'name' ? 'Neu' : N[k]; for (const k of KOERBE) p.x01[k] = { ...NULL(), ...p.x01[k] }; p.name = sauber(p.name) || 'Neu'; }
  return { profile: d.profile, eigene: Array.isArray(d.eigene) ? d.eigene.filter(c => c && /^e[a-z0-9]+$/.test(c.id) && ['a', 'd', 't', 'f', 'v'].every(k => Number.isFinite(c[k]))).map(c => ({ ...c, n: sauber(c.n) || 'Gegner' })) : [], turniere: Array.isArray(d.turniere) ? d.turniere.filter(t => t && Array.isArray(t.leute) && Array.isArray(t.ko) && Array.isArray(t.vor)) : [] };
}
