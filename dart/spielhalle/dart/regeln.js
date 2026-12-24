// Dartregeln ohne Bild und Ton. Maße in Millimetern, Mitte = Bull, y nach oben
export const REIHE = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
export const MASS = { auge: 6.35, bull: 15.9, dreiIn: 99, dreiAus: 107, doppelIn: 162, doppelAus: 170, brett: 228, ring: 340 };
const zufall = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

/** Punkt auf dem Brett -> Treffer { z: Zahl, m: Mal, p: Punkte } */
export function treffer(x, y) {
  const r = Math.hypot(x, y), M = MASS;
  if (r <= M.auge) return { z: 25, m: 2, p: 50 };
  if (r <= M.bull) return { z: 25, m: 1, p: 25 };
  if (r > M.doppelAus) return { z: 0, m: 0, p: 0 };
  const w = (Math.atan2(x, y) * 180 / Math.PI + 369) % 360, z = REIHE[Math.floor(w / 18) % 20];
  const m = r >= M.dreiIn && r <= M.dreiAus ? 3 : r >= M.doppelIn ? 2 : 1;
  return { z, m, p: z * m };
}
/** Mitte eines Feldes: feld(20, 3) = Dreifach-20. m = 1 zielt auf das große äußere Einfachfeld */
export function feld(z, m) {
  if (z === 25) return m === 2 ? [0, 0] : [0, 11];
  const a = REIHE.indexOf(z) * Math.PI / 10, r = m === 3 ? 103 : m === 2 ? 166 : 134;
  return [r * Math.sin(a), r * Math.cos(a)];
}
export const kurz = t => !t.p ? '0' : t.z === 25 ? (t.m === 2 ? 'Bull' : '25') : ['', '', 'D', 'T'][t.m] + t.z;
export const lang = t => !t.p ? 'Daneben' : t.z === 25 ? (t.m === 2 ? 'Bullseye' : 'Bull') : ['', '', 'Doppel-', 'Dreifach-'][t.m] + t.z;

// ---- Wege zum Aus ----
const LIEBLING = [20, 16, 18, 12, 10, 8, 14, 4, 6, 2, 19, 17, 13, 15, 11, 9, 7, 5, 3, 1, 25];
const ALLE = []; for (let z = 20; z >= 1; z--) ALLE.push({ z, m: 1, p: z, k: 1 }, { z, m: 3, p: 3 * z, k: 2 + (20 - z) * .04 }, { z, m: 2, p: 2 * z, k: 2.6 });
ALLE.push({ z: 25, m: 1, p: 25, k: 2.8 }, { z: 25, m: 2, p: 50, k: 3.2 });
const schluss = doppel => ALLE.filter(t => !doppel || t.m === 2).map(t => ({ ...t, k: doppel ? 2 + LIEBLING.indexOf(t.z) * .15 : t.k }));
const DOPPELT = schluss(true), EINFACH = schluss(false), merk = {};
/** kürzester und bequemster Weg, rest mit höchstens n Pfeilen zu beenden; sonst null */
export function weg(rest, n, doppel = true) {
  if (rest > 180 || rest < 1) return null;
  const s = rest + '/' + n + doppel; if (s in merk) return merk[s];
  const letzte = {}; for (const t of doppel ? DOPPELT : EINFACH) if (!letzte[t.p] || t.k < letzte[t.p].k) letzte[t.p] = t;
  let best = null, wert = 99; const pruefe = (w, k) => { if (k < wert) { wert = k; best = w; } };
  if (letzte[rest]) best = [letzte[rest]];
  if (!best && n > 1) for (const a of ALLE) { const e = letzte[rest - a.p]; if (e) pruefe([a, e], a.k + e.k); }
  if (!best && n > 2) for (const a of ALLE) for (const b of ALLE) { if (b.p > a.p) continue; const e = letzte[rest - a.p - b.p]; if (e) pruefe([a, b, e], a.k + b.k + e.k); }
  return merk[s] = best;
}

// ---- Gemeinsames ----
class Spiel {
  constructor(n, w = {}) { this.n = n; this.w = w; this.dran = 0; this.pfeile = []; this.sieger = null; this.zahl = Array.from({ length: n }, () => ({ wuerfe: 0, summe: 0, best: 0, hundertachtzig: 0 })); }
  get frei() { return 3 - this.pfeile.length; }
  get summe() { return this.pfeile.reduce((a, t) => a + t.p, 0); }
  /** ein Pfeil; liefert { ende: Aufnahme vorbei, text, art } */
  wurf(t) {
    const s = this.dran; this.pfeile.push(t); this.zahl[s].wuerfe++; const e = this.zaehle(t, s) ?? {};
    if (this.sieger !== null) e.sieg = true; e.ende = !!(e.sieg || e.leg || e.ueber || !this.frei);
    if (e.ende) { const p = e.ueber ? 0 : this.summe, z = this.zahl[s]; z.summe += p; z.best = Math.max(z.best, p); if (p === 180) z.hundertachtzig++; }
    return e;
  }
  weiter() { this.pfeile = []; this.dran = (this.dran + 1) % this.n; if (!this.dran) this.runde = (this.runde ?? 0) + 1; this.neueAufnahme?.(); }
  schnitt(s) { const z = this.zahl[s]; return z.wuerfe ? z.summe / z.wuerfe * 3 : 0; }
  /** höchster Wert gewinnt; -1 = unentschieden */
  hoechster(P) { const m = Math.max(...P); return P.filter(p => p === m).length > 1 ? -1 : P.indexOf(m); }
}

export class X01 extends Spiel {
  constructor(n, w) { super(n, w); this.start = w.start ?? 501; this.doppel = w.doppel ?? true; this.ziel_legs = w.legs ?? 1; this.legs = Array(n).fill(0); this.anfang = 0; this.neuesLeg(); }
  neuesLeg() { this.rest = Array(this.n).fill(this.start); this.dran = this.anfang; this.vorher = this.start; this.pfeile = []; }
  zaehle(t, s) {
    const r = this.rest[s] - t.p;
    if (r < 0 || (r === 0 && this.doppel && t.m !== 2) || (r === 1 && this.doppel)) { this.rest[s] = this.vorher; return { ueber: true, text: 'Überworfen' }; }
    this.rest[s] = r; if (r) return {};
    if (++this.legs[s] >= this.ziel_legs) this.sieger = s;
    return { leg: true, text: this.ziel_legs > 1 ? `Leg für ${s}` : '' };
  }
  weiter() { if (this.rest.some(r => r === 0)) { this.anfang = (this.anfang + 1) % this.n; this.neuesLeg(); } else { super.weiter(); this.vorher = this.rest[this.dran]; } }
  weg(s = this.dran) { return weg(this.rest[s], this.frei, this.doppel); }
  ziel() {
    const r = this.rest[this.dran], w = this.weg(); if (w) return w[0];
    if (this.frei === 1 && r < 100) for (const p of [40, 32, 36, 24, 16, 20, 8, 12, 4]) { const t = ALLE.find(a => a.m === 1 && a.p === r - p); if (t) return t; }
    for (const z of [20, 19, 18, 17]) if (r - 3 * z >= 2) return { z, m: 3 };
    return { z: Math.max(1, Math.min(20, r - 2)), m: 1 };
  }
  tafel(s) { return { gross: this.rest[s], klein: this.ziel_legs > 1 ? `Legs ${this.legs[s]}` : `Schnitt ${this.schnitt(s).toFixed(0)}` }; }
}

export const CRICKET = [20, 19, 18, 17, 16, 15, 25];
export class Cricket extends Spiel {
  constructor(n, w) { super(n, w); this.kreuze = Array.from({ length: n }, () => Object.fromEntries(CRICKET.map(z => [z, 0]))); this.punkte = Array(n).fill(0); }
  zu(s, z) { return this.kreuze[s][z] >= 3; }
  fertig(s) { return CRICKET.every(z => this.zu(s, z)); }
  zaehle(t, s) {
    if (!CRICKET.includes(t.z)) return {}; const k = this.kreuze[s]; let text = '';
    for (let i = 0; i < t.m; i++) if (k[t.z] < 3) { if (++k[t.z] === 3) text = (t.z === 25 ? 'Bull' : t.z) + ' ist zu'; } else if (this.n > 1 && !this.kreuze.every((_, j) => this.zu(j, t.z))) this.punkte[s] += t.z;
    if (this.fertig(s) && this.punkte.every(p => p <= this.punkte[s])) this.sieger = s;
    return { text };
  }
  ziel() {
    const s = this.dran, g = this.punkte.some((p, i) => i !== s && p > this.punkte[s]), offen = CRICKET.filter(z => !this.zu(s, z));
    const melken = CRICKET.filter(z => this.zu(s, z) && this.kreuze.some((_, i) => i !== s && !this.zu(i, z)));
    const z = g && melken.length ? melken[0] : offen[0] ?? melken[0] ?? 20; return { z, m: z === 25 ? 2 : 3 };
  }
  tafel(s) { return this.n > 1 ? { gross: this.punkte[s], klein: 'Punkte' } : { gross: CRICKET.filter(z => this.zu(s, z)).length + '/7', klein: `${this.zahl[s].wuerfe} Pfeile` }; }
}

/** Rund um die Uhr: 1 bis 20, dann Bull. Jedes Feld der Zahl zählt */
export class Uhr extends Spiel {
  constructor(n, w) { super(n, w); this.stand = Array(n).fill(1); }
  zaehle(t, s) {
    const soll = this.stand[s] > 20 ? 25 : this.stand[s]; if (t.z !== soll) return {};
    if (++this.stand[s] > 21) { this.sieger = s; return {}; }
    return { text: 'Weiter: ' + (this.stand[s] > 20 ? 'Bull' : this.stand[s]) };
  }
  ziel() { const z = this.stand[this.dran]; return z > 20 ? { z: 25, m: 1 } : { z, m: 1 }; }
  tafel(s) { return { gross: this.stand[s] > 20 ? 'Bull' : this.stand[s], klein: `${this.zahl[s].wuerfe} Pfeile` }; }
}

/** Shanghai: Runde 1 bis 7, nur die Rundenzahl zählt. Einfach + Doppel + Dreifach in einer Aufnahme gewinnt sofort */
export class Shanghai extends Spiel {
  constructor(n, w) { super(n, w); this.runde = 0; this.runden = 7; this.punkte = Array(n).fill(0); }
  zaehle(t, s) {
    if (t.z === this.runde + 1) this.punkte[s] += t.p;
    if ([1, 2, 3].every(m => this.pfeile.some(p => p.z === this.runde + 1 && p.m === m))) { this.sieger = s; return { text: 'Shanghai!' }; }
    if (!this.frei && s === this.n - 1 && this.runde === this.runden - 1) this.sieger = this.hoechster(this.punkte); return {};
  }
  ziel() { return { z: this.runde + 1, m: 3 }; }
  tafel(s) { return { gross: this.punkte[s], klein: `Runde ${this.runde + 1} von ${this.runden}` }; }
}

/** Punktejagd: zehn Aufnahmen, alles zählt */
export class Jagd extends Spiel {
  constructor(n, w) { super(n, w); this.runde = 0; this.runden = 10; this.punkte = Array(n).fill(0); }
  zaehle(t, s) { this.punkte[s] += t.p; if (!this.frei && s === this.n - 1 && this.runde === this.runden - 1) this.sieger = this.hoechster(this.punkte); return {}; }
  ziel() { return { z: 20, m: 3 }; }
  tafel(s) { return { gross: this.punkte[s], klein: `Runde ${this.runde + 1} von ${this.runden}` }; }
}

/** Finish-Training: zehn Reste, je eine Aufnahme, wird von leicht zu schwer. Zu zweit bekommen beide denselben Rest */
export class Finish extends Spiel {
  constructor(n, w) { super(n, w); this.runde = 0; this.runden = 10; this.punkte = Array(n).fill(0); this.aufgaben = Array.from({ length: 10 }, (_, i) => i < 3 ? 2 * zufall(2, 20) : i < 7 ? zufall(41, 80) : this.moeglich(81, 130)); this.rest = this.aufgaben[0]; }
  moeglich(a, b) { let r; do r = zufall(a, b); while (!weg(r, 3)); return r; }
  neueAufnahme() { this.rest = this.aufgaben[this.runde]; }
  zaehle(t, s) {
    const r = this.rest - t.p, letzter = s === this.n - 1 && this.runde === this.runden - 1; let e = {};
    if (r === 0 && t.m === 2) { this.punkte[s]++; this.rest = 0; e = { leg: true, text: 'Geschafft!' }; } else if (r < 2) e = { ueber: true, text: 'Überworfen' }; else this.rest = r;
    if (letzter && (e.leg || e.ueber || !this.frei)) this.sieger = this.hoechster(this.punkte); return e;
  }
  weg() { return weg(this.rest, this.frei); }
  ziel() { return this.weg()?.[0] ?? { z: 20, m: 1 }; }
  tafel(s) { return { gross: s === this.dran ? this.rest : '–', klein: `Geschafft ${this.punkte[s]}` }; }
}

export const SPIELE = { x01: X01, cricket: Cricket, uhr: Uhr, shanghai: Shanghai, jagd: Jagd, finish: Finish };

// ---- Computergegner: Streuung in mm (Standardabweichung je Richtung) ----
export const STREUUNG = [42, 27, 19, 13, 8.5];
export const glocke = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
/** wohin der Computer zielt: Schwache zielen auf Dreifach nur, wenn es sich lohnt */
export function computerwurf(spiel, stufe) {
  const t = spiel.ziel(), s = STREUUNG[stufe], [x, y] = feld(t.z, t.m); return [x + glocke() * s, y + glocke() * s];
}
