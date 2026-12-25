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
const schluss = art => ALLE.filter(t => art === 'einfach' || t.m === 2 || (art === 'master' && t.m === 3)).map(t => ({ ...t, k: art === 'einfach' ? t.k : t.m === 2 ? 2 + LIEBLING.indexOf(t.z) * .15 : t.k + 1 }));
const SCHLUSS = { doppel: schluss('doppel'), einfach: schluss('einfach'), master: schluss('master') }, merk = {};
/** kürzester und bequemster Weg, rest mit höchstens n Pfeilen zu beenden; sonst null. aus: 'doppel' (true), 'einfach' (false) oder 'master' (Doppel oder Dreifach) */
export function weg(rest, n, aus = 'doppel') {
  aus = aus === true ? 'doppel' : aus === false ? 'einfach' : aus;
  if (rest > 180 || rest < 1) return null;
  const s = rest + '/' + n + aus; if (s in merk) return merk[s];
  const letzte = {}; for (const t of SCHLUSS[aus]) if (!letzte[t.p] || t.k < letzte[t.p].k) letzte[t.p] = t;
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
    if (this.sieger !== null) e.sieg = true; e.ende = !!(e.sieg || e.leg || e.ueber || e.schluss || !this.frei);
    if (e.ende) { const p = e.ueber ? 0 : this.summe, z = this.zahl[s]; z.summe += p; z.best = Math.max(z.best, p); if (p === 180) z.hundertachtzig++; }
    return e;
  }
  weiter() { this.pfeile = []; this.dran = (this.dran + 1) % this.n; if (!this.dran) this.runde = (this.runde ?? 0) + 1; this.neueAufnahme?.(); }
  schnitt(s) { const z = this.zahl[s]; return z.wuerfe ? z.summe / z.wuerfe * 3 : 0; }
  /** höchster Wert gewinnt; -1 = unentschieden */
  hoechster(P) { const m = Math.max(...P); return P.filter(p => p === m).length > 1 ? -1 : P.indexOf(m); }
  /** letzter Pfeil der letzten Runde? */
  letzter(s) { return !this.frei && s === this.n - 1 && this.runde === this.runden - 1; }
  /** Ergebnis für Rekorde, größer ist besser; null = zählt nicht */
  wert(s) { return this.punkte ? this.punkte[s] : null; }
  /** Felder zum Hervorheben: hell = Ziel, dunkel = gesperrt. m = 0 ganze Zahl, z = 0 ganzer Ring */
  marken() { return { hell: [], dunkel: [] }; }
}

/** wohin bei Rest r: Weg zum Aus, sonst ein schönes Doppel stellen, sonst punkten */
function restziel(r, frei, w) {
  if (w) return w[0];
  if (frei === 1 && r < 100) for (const p of [40, 32, 36, 24, 16, 20, 8, 12, 4]) { const t = ALLE.find(a => a.m === 1 && a.p === r - p); if (t) return t; }
  for (const z of [20, 19, 18, 17]) if (r - 3 * z >= 2) return { z, m: 3 };
  return { z: Math.max(1, Math.min(20, r - 2)), m: 1 };
}
/** 301/501/... mit Legs und Sets. legs = Legs zum Set (ohne Sets: zum Sieg), sets = Sets zum Sieg.
 *  vorsprung: im letzten Set (ohne Sets: im ganzen Spiel) zwei Legs Abstand, drei Legs über dem Ziel entscheidet eines (WM: 5:5, dann 6:5) */
export class X01 extends Spiel {
  constructor(n, w) {
    super(n, w); this.start = w.start ?? 501; this.aus = w.aus ?? (w.doppel ?? true ? 'doppel' : 'einfach'); this.doppel = this.aus !== 'einfach'; this.doppelAn = !!w.doppelAn;
    this.ziel_legs = w.legs ?? 1; this.ziel_sets = w.sets ?? 1; this.vorsprung = !!w.vorsprung && n > 1;
    // Vorsprung: eigener Startwert und geschenkte Legs (je Set) pro Person
    this.starts = Array.from({ length: n }, (_, i) => w.starts?.[i] ?? this.start); this.vorab = Array.from({ length: n }, (_, i) => Math.min(w.vorab?.[i] ?? 0, this.ziel_legs - 1));
    this.legs = [...this.vorab]; this.sets = Array(n).fill(0); this.legsGesamt = Array(n).fill(0); this.satzAnfang = (w.anfang ?? 0) % n; this.legsImSatz = 0; this.satzVorbei = false; this.neuesLeg();
  }
  neuesLeg() {
    if (this.satzVorbei) { this.satzVorbei = false; this.legs = [...this.vorab]; this.legsImSatz = 0; this.satzAnfang = (this.satzAnfang + 1) % this.n; }
    this.anfang = (this.satzAnfang + this.legsImSatz) % this.n; this.rest = [...this.starts]; this.imLeg = Array(this.n).fill(0); this.drin = Array(this.n).fill(!this.doppelAn); this.warDrin = !this.doppelAn; this.dran = this.anfang; this.vorher = this.rest[this.dran]; this.pfeile = []; this.gezaehlt = 0;
  }
  get summe() { return this.pfeile.length ? this.gezaehlt : 0; }
  /** letzter möglicher Set (oder ein Spiel nur mit Legs)? */
  letzterSatz() { return this.ziel_sets === 1 || this.sets.every(q => q === this.ziel_sets - 1); }
  /** reicht s ein weiteres Leg zum Set? */
  legReicht(s) {
    const l = this.legs[s] + 1, L = this.ziel_legs; if (!this.vorsprung || !this.letzterSatz()) return l >= L;
    return (l >= L && l - Math.max(...this.legs.filter((_, i) => i !== s)) >= 2) || l >= L + 3;
  }
  /** gewinnt s mit diesem Leg das ganze Spiel? */
  legIstSieg(s = this.dran) { return this.legReicht(s) && this.sets[s] + 1 >= this.ziel_sets; }
  zaehle(t, s) {
    if (this.pfeile.length === 1) this.gezaehlt = 0; this.imLeg[s]++;
    if (!this.drin[s]) { if (t.m !== 2) return {}; this.drin[s] = true; }
    const r = this.rest[s] - t.p, gut = this.aus === 'einfach' || t.m === 2 || (this.aus === 'master' && t.m === 3);
    if (r < 0 || (r === 0 && !gut) || (r === 1 && this.doppel)) { this.rest[s] = this.vorher; this.drin[s] = this.warDrin; return { ueber: true, text: 'Überworfen' }; }
    this.gezaehlt += t.p; this.rest[s] = r; if (r) return {};
    const satz = this.legReicht(s); this.legs[s]++; this.legsGesamt[s]++; this.legsImSatz++;
    if (satz) { this.satzVorbei = true; if (++this.sets[s] >= this.ziel_sets) this.sieger = s; }
    return { leg: true, satz: satz && this.ziel_sets > 1, text: satz && this.ziel_sets > 1 ? `Set für ${s}` : this.ziel_legs > 1 || this.ziel_sets > 1 ? `Leg für ${s}` : '' };
  }
  weiter() { if (this.rest.some(r => r === 0)) this.neuesLeg(); else { super.weiter(); this.vorher = this.rest[this.dran]; this.warDrin = this.drin[this.dran]; } }
  weg(s = this.dran) { return this.drin[s] ? weg(this.rest[s], this.frei, this.aus) : null; }
  ziel() {
    if (!this.drin[this.dran]) return { z: 20, m: 2 };
    return restziel(this.rest[this.dran], this.frei, this.weg());
  }
  wert(s) { return this.sieger === s ? -this.zahl[s].wuerfe : null; }
  tafel(s) { return { gross: this.rest[s], klein: this.ziel_legs > 1 ? `Legs ${this.legs[s]}` : `Schnitt ${this.schnitt(s).toFixed(0)}` }; }
}

export const CRICKET = [20, 19, 18, 17, 16, 15, 25];
/** cut: Punkte bekommen die Gegner, wenig gewinnt. tactics: dazu Doppel (D) und Dreifache (T) als eigene Ziele; ein Treffer zählt erst für seine Zahl, wenn dort noch etwas offen ist */
export class Cricket extends Spiel {
  constructor(n, w) { super(n, w); this.cut = !!w.cut && n > 1; this.tactics = !!w.tactics; this.felder = this.tactics ? [...CRICKET, 'D', 'T'] : CRICKET; this.kreuze = Array.from({ length: n }, () => Object.fromEntries(this.felder.map(z => [z, 0]))); this.punkte = Array(n).fill(0); }
  zu(s, z) { return this.kreuze[s][z] >= 3; }
  alleZu(z) { return this.kreuze.every((_, j) => this.zu(j, z)); }
  fertig(s) { return this.felder.every(z => this.zu(s, z)); }
  vorn(s) { return this.punkte.every(p => this.cut ? p >= this.punkte[s] : p <= this.punkte[s]); }
  /** [Ziel, Zeichen, Punkte je weiterem Zeichen] */
  teil(t) { if (CRICKET.includes(t.z) && (!this.tactics || !this.alleZu(t.z))) return [t.z, t.m, t.z]; return this.tactics && t.m > 1 ? [t.m === 2 ? 'D' : 'T', 1, t.p] : null; }
  zaehle(t, s) {
    const q = this.teil(t); if (!q) return {}; const [z, m, p] = q, k = this.kreuze[s]; let text = '';
    for (let i = 0; i < m; i++) if (k[z] < 3) { if (++k[z] === 3) text = ({ 25: 'Bull', D: 'Doppel', T: 'Dreifach' }[z] ?? z) + ' ist zu'; } else if (this.n > 1 && !this.alleZu(z)) { if (this.cut) this.punkte.forEach((_, j) => { if (!this.zu(j, z)) this.punkte[j] += p; }); else this.punkte[s] += p; }
    if (this.fertig(s) && this.vorn(s)) this.sieger = s; else if (this.punkte.every((_, j) => this.fertig(j))) this.sieger = this.punkte.findIndex((_, j) => this.vorn(j));
    return { text };
  }
  ziel() {
    const s = this.dran, g = !this.vorn(s), offen = this.felder.filter(z => !this.zu(s, z)), melken = this.felder.filter(z => this.zu(s, z) && !this.alleZu(z));
    const z = g && melken.length ? melken[0] : offen[0] ?? melken[0] ?? 20; return z === 'D' ? { z: 14, m: 2 } : z === 'T' ? { z: 14, m: 3 } : { z, m: z === 25 ? 2 : 3 };
  }
  wert(s) { return this.n === 1 ? -this.zahl[s].wuerfe : null; }
  tafel(s) { return this.n > 1 ? { gross: this.punkte[s], klein: 'Punkte' } : { gross: this.felder.filter(z => this.zu(s, z)).length + '/' + this.felder.length, klein: `${this.zahl[s].wuerfe} Pfeile` }; }
}

/** Rund um die Uhr: 1 bis 20, dann Bull. ring: 0 = jedes Feld der Zahl zählt, 2 = nur Doppel (am Ende das rote Bull), 3 = nur Dreifach (am Ende Bull) */
export class Uhr extends Spiel {
  constructor(n, w) { super(n, w); this.ring = w.ring ?? 0; this.stand = Array(n).fill(1); }
  zaehle(t, s) {
    const soll = this.stand[s] > 20 ? 25 : this.stand[s]; if (t.z !== soll || (this.ring === 2 && t.m !== 2) || (this.ring === 3 && soll < 25 && t.m !== 3)) return {};
    if (++this.stand[s] > 21) { this.sieger = s; return {}; }
    return { text: 'Weiter: ' + (this.stand[s] > 20 ? 'Bull' : this.stand[s]) };
  }
  ziel() { const z = this.stand[this.dran]; return z > 20 ? { z: 25, m: this.ring === 2 ? 2 : 1 } : { z, m: this.ring || 1 }; }
  marken() { const z = this.stand[this.dran]; return { hell: [z > 20 ? { z: 25, m: this.ring === 2 ? 2 : 0 } : { z, m: this.ring }], dunkel: [] }; }
  wert(s) { return this.sieger === s ? -this.zahl[s].wuerfe : null; }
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
  marken() { return { hell: [{ z: this.runde + 1, m: 0 }], dunkel: [] }; }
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
  constructor(n, w) { super(n, w); this.runde = 0; this.runden = 10; this.punkte = Array(n).fill(0); this.aufgaben = w.aufgaben ?? Array.from({ length: 10 }, (_, i) => w.bereich ? this.moeglich(...w.bereich) : i < 3 ? 2 * zufall(2, 20) : i < 7 ? zufall(41, 80) : this.moeglich(81, 130)); this.rest = this.aufgaben[0]; }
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

// ---- Weitere Spielarten. Quellen und eigene Festlegungen: KONZEPT-MODI-UND-PROFILE.md ----
/** n verschiedene Zahlen von 1 bis 20 */
const ziehe = n => { const A = Array.from({ length: 20 }, (_, i) => i + 1); for (let i = 19; i > 0; i--) { const j = zufall(0, i); [A[i], A[j]] = [A[j], A[i]]; } return A.slice(0, n); };
/** nächste Person, die noch mitspielt */
function weiterMit(s, dabei) { s.pfeile = []; do { s.dran = (s.dran + 1) % s.n; if (!s.dran) s.runde++; } while (!dabei(s.dran)); }

/** Killer: erst das eigene Doppel, dann mit fremden Doppeln Leben nehmen. ganz: jedes Feld der Zahl zählt */
export class Killer extends Spiel {
  constructor(n, w) { super(n, w); this.runde = 0; this.ganz = !!w.ganz; this.zahlen = w.zahlen ?? ziehe(n); this.leben = Array(n).fill(w.leben ?? 3); this.killer = Array(n).fill(false); }
  zaehle(t, s) {
    if (!(this.ganz ? t.p : t.m === 2)) return {}; const i = this.zahlen.indexOf(t.z); if (i < 0) return {};
    if (!this.killer[s]) { if (i !== s) return {}; this.killer[s] = true; return { text: 'Killer!' }; }
    if (i === s || !this.leben[i]) return {}; this.leben[i]--; if (this.leben.filter(l => l).length === 1) this.sieger = s; return { text: this.leben[i] ? `{${i}} verliert ein Leben` : `{${i}} ist raus` };
  }
  weiter() { weiterMit(this, i => this.leben[i]); }
  gegner() { return this.leben.map((l, i) => i).filter(i => i !== this.dran && this.leben[i]); }
  ziel() { const s = this.dran, m = this.ganz ? 1 : 2; if (!this.killer[s]) return { z: this.zahlen[s], m }; const G = this.gegner().sort((a, b) => this.killer[b] - this.killer[a] || this.leben[b] - this.leben[a]); return { z: this.zahlen[G[0]], m }; }
  marken() { const m = this.ganz ? 0 : 2, s = this.dran; return { hell: (this.killer[s] ? this.gegner() : [s]).map(i => ({ z: this.zahlen[i], m })), dunkel: [] }; }
  wert() { return null; }
}

/** Halbieren: neun Ziele, Start 40. Kein Treffer in der Aufnahme halbiert die Punkte (aufgerundet) */
export class Halbieren extends Spiel {
  constructor(n, w) { super(n, w); this.ziele = [15, 16, 'D', 17, 18, 'T', 19, 20, 25]; this.runde = 0; this.runden = 9; this.punkte = Array(n).fill(40); }
  passt(t) { const z = this.ziele[this.runde]; return z === 'D' ? t.m === 2 : z === 'T' ? t.m === 3 : t.z === z; }
  zaehle(t, s) { const e = {}; if (this.passt(t)) this.punkte[s] += t.p; if (!this.frei && !this.pfeile.some(p => this.passt(p))) { this.punkte[s] = Math.ceil(this.punkte[s] / 2); e.text = 'Halbiert'; e.schlecht = true; } if (this.letzter(s)) this.sieger = this.hoechster(this.punkte); return e; }
  ziel() { const z = this.ziele[this.runde]; return z === 'D' ? { z: 20, m: 2 } : z === 'T' ? { z: 20, m: 3 } : { z, m: z === 25 ? 1 : 3 }; }
  marken() { const z = this.ziele[this.runde]; return { hell: [z === 'D' ? { z: 0, m: 2 } : z === 'T' ? { z: 0, m: 3 } : { z, m: 0 }], dunkel: [] }; }
}

/** Der Reihe nach je drei Pfeile auf eine Zahl, Einfach/Doppel/Dreifach = 1/2/3. Baseball: 9 Runden, Einfachfelder: 20 */
export class Reihum extends Spiel {
  constructor(n, w) { super(n, w); this.runde = 0; this.runden = w.runden ?? 9; this.punkte = Array(n).fill(0); }
  zaehle(t, s) { if (t.z === this.runde + 1) this.punkte[s] += t.m; if (this.letzter(s)) this.sieger = this.hoechster(this.punkte); return {}; }
  ziel() { return { z: this.runde + 1, m: 3 }; }
  marken() { return { hell: [{ z: this.runde + 1, m: 0 }], dunkel: [] }; }
}
export class Einfach extends Reihum { constructor(n, w) { super(n, { ...w, runden: 20 }); } ziel() { return { z: this.runde + 1, m: 1 }; } }

/** Golf: Doppel 1, Dreifach 2, Einfach 3, nichts 5 Schläge. Der beste Pfeil zählt, wenige Schläge gewinnen */
export class Golf extends Spiel {
  constructor(n, w) { super(n, w); this.runde = 0; this.runden = w.runden ?? 9; this.punkte = Array(n).fill(0); this.best = 5; }
  neueAufnahme() { this.best = 5; }
  zaehle(t, s) {
    if (t.z === this.runde + 1) this.best = Math.min(this.best, [5, 3, 1, 2][t.m]); if (this.best > 1 && this.frei) return {};
    this.punkte[s] += this.best; if (s === this.n - 1 && this.runde === this.runden - 1) this.sieger = this.hoechster(this.punkte.map(p => -p)); return { schluss: true, text: this.best === 1 ? 'Ein Schlag!' : `${this.best} Schläge` };
  }
  ziel() { return { z: this.runde + 1, m: 2 }; }
  marken() { return { hell: [{ z: this.runde + 1, m: 0 }], dunkel: [] }; }
  wert(s) { return -this.punkte[s]; }
}

/** Fußball: mit Bull den Ball holen, dann ist jedes Doppel ein Tor, bis jemand anderes Bull trifft */
export class Fussball extends Spiel {
  constructor(n, w) { super(n, w); this.tore = w.tore ?? 10; this.ball = -1; this.punkte = Array(n).fill(0); }
  zaehle(t, s) { if (this.ball !== s) { if (t.z !== 25) return {}; this.ball = s; return { text: 'Ball erobert' }; } if (t.m !== 2 || t.z === 25) return {}; if (++this.punkte[s] >= this.tore) this.sieger = s; return { text: 'Tor!' }; }
  ziel() { return this.ball === this.dran ? { z: 20, m: 2 } : { z: 25, m: 1 }; }
  marken() { return { hell: [this.ball === this.dran ? { z: 0, m: 2 } : { z: 25, m: 0 }], dunkel: [] }; }
  wert() { return null; }
}

/** Fünfer: Summe der Aufnahme durch 5 teilbar und letzter Pfeil im Brett: Summe / 5 Punkte. Zuerst 51 gewinnt */
export class Fuenfer extends Spiel {
  constructor(n, w) { super(n, w); this.bis = w.bis ?? 51; this.punkte = Array(n).fill(0); }
  zaehle(t, s) { if (this.frei) return {}; const q = this.summe; if (!t.p || q % 5) return { text: 'Nicht durch 5 teilbar' }; this.punkte[s] += q / 5; if (this.punkte[s] >= this.bis) this.sieger = s; return { text: `${q / 5} Punkte` }; }
  ziel() { const r = (5 - this.summe % 5) % 5; return { z: this.frei > 1 || !r ? 20 : 15 + r, m: 1 }; }
  wert(s) { return this.sieger === s ? -this.zahl[s].wuerfe : null; }
}

/** Scram: eine Person schließt Zahlen, die andere punktet auf den offenen. Sind alle 20 zu, wird getauscht */
export class Scram extends Spiel {
  constructor(n, w) { super(2, w); this.runde = 0; this.halb = 0; this.zu = new Set(); this.punkte = [0, 0]; this.tausch = false; }
  zaehle(t, s) {
    if (t.z < 1 || t.z > 20 || this.zu.has(t.z)) return {}; if (s !== this.halb) { this.punkte[s] += t.p; return {}; }
    this.zu.add(t.z); if (this.zu.size < 20) return { text: t.z + ' ist zu' }; if (this.halb) { this.sieger = this.hoechster(this.punkte); return {}; } this.tausch = true; return { schluss: true, text: 'Rollentausch' };
  }
  weiter() { this.pfeile = []; if (this.tausch) { this.tausch = false; this.halb = 1; this.zu.clear(); this.dran = 1; } else this.dran = 1 - this.dran; this.runde++; }
  ziel() { let z = 20; while (this.zu.has(z)) z--; return { z: Math.max(1, z), m: this.dran === this.halb ? 1 : 3 }; }
  marken() { return { hell: [], dunkel: [...this.zu].map(z => ({ z, m: 0 })) }; }
}

/** Rauswerfen: genau auf 301 hoch. Wer den Stand einer anderen Person genau trifft, setzt sie auf 0 */
export class Rauswerfen extends Spiel {
  constructor(n, w) { super(n, w); this.bis = w.bis ?? 301; this.punkte = Array(n).fill(0); this.vorher = 0; }
  zaehle(t, s) {
    const q = this.punkte[s] + t.p; if (q > this.bis) { this.punkte[s] = this.vorher; return { ueber: true, text: 'Überworfen' }; } this.punkte[s] = q; if (q === this.bis) { this.sieger = s; return {}; }
    if (!t.p) return {}; const G = this.punkte.map((p, i) => i).filter(i => i !== s && this.punkte[i] === q); for (const i of G) this.punkte[i] = 0; return G.length ? { text: `{${G[0]}} fliegt auf 0` } : {};
  }
  weiter() { super.weiter(); this.vorher = this.punkte[this.dran]; }
  ziel() { const s = this.dran, q = this.punkte[s], w = weg(this.bis - q, this.frei, 'einfach'); if (w) return w[0]; for (const [i, p] of this.punkte.entries()) if (i !== s && p > q) { const t = ALLE.find(a => a.p === p - q && a.m === 1) ?? ALLE.find(a => a.p === p - q); if (t) return t; } return { z: 20, m: 3 }; }
  wert(s) { return this.sieger === s ? -this.zahl[s].wuerfe : null; }
}

// ---- Training ----
/** Freies Training ohne Ende; beenden() schließt ab */
export class Frei extends Spiel { constructor(n, w) { super(1, w); this.runde = 0; this.behaeltZiel = true; } zaehle() { return {}; } beenden() { const z = this.zahl[0]; if (this.pfeile.length && this.frei) { z.summe += this.summe; z.best = Math.max(z.best, this.summe); } this.sieger = 0; } ziel() { return { z: 20, m: 3 }; } wert() { return null; } }

/** Zieltraining: ein Feld, feste Zahl an Pfeilen, Treffer zählen. m = 0: jedes Feld der Zahl */
export class Zielen extends Spiel {
  constructor(n, w) { super(n, w); this.runde = 0; this.runden = (w.pfeile ?? 30) / 3; this.z = w.z ?? 20; this.m = this.z === 25 && w.m !== 2 ? 0 : w.m ?? 3; this.punkte = Array(n).fill(0); }
  zaehle(t, s) { const da = t.z === this.z && (!this.m || t.m === this.m); if (da) this.punkte[s]++; if (this.letzter(s)) this.sieger = this.hoechster(this.punkte); return da ? { text: 'Treffer' } : {}; }
  ziel() { return { z: this.z, m: this.m || 1 }; }
  marken() { return { hell: [{ z: this.z, m: this.m }], dunkel: [] }; }
}

/** Bob's 27: Doppel 1 bis 20, dann rotes Bull. Treffer zählen dazu, drei Fehler ziehen einmal ab; bei 0 oder weniger ist Schluss */
export class Bob extends Spiel {
  constructor(n, w) { super(n, w); this.runde = 0; this.runden = 21; this.punkte = Array(n).fill(27); this.raus = Array(n).fill(false); }
  feld() { return this.runde < 20 ? { z: this.runde + 1, m: 2 } : { z: 25, m: 2 }; }
  zaehle(t, s) {
    const f = this.feld(), p = f.z * 2, da = q => q.z === f.z && q.m === 2; if (da(t)) this.punkte[s] += p; if (this.frei) return {}; const e = {};
    if (!this.pfeile.some(da)) { this.punkte[s] -= p; e.schlecht = true; if (this.punkte[s] <= 0) { this.raus[s] = true; e.text = 'Ausgeschieden'; } }
    if (this.raus.every(r => r) || (this.runde === 20 && !this.raus.some((r, i) => i > s && !r))) { this.verloren = this.n === 1 && this.raus[0]; this.sieger = this.hoechster(this.punkte); } return e;
  }
  weiter() { weiterMit(this, i => !this.raus[i]); }
  ziel() { return this.feld(); }
  marken() { return { hell: [this.feld()], dunkel: [] }; }
  wert(s) { return this.raus[s] ? null : this.punkte[s]; }
}

/** 121: neun Pfeile je Versuch, Ende mit Doppel. Geschafft: Ziel + 1, jede fünfte Stufe ist sicher; verpasst: zurück zur sicheren Stufe. Zehn Versuche */
export class Hoch121 extends Spiel {
  constructor(n, w) { super(n, w); this.runde = 0; const f = v => Array(n).fill(v); this.stufe = f(121); this.sicher = f(121); this.rest = f(121); this.auf = f(0); this.versuch = f(0); this.punkte = f(0); this.vorher = 121; }
  zaehle(t, s) {
    const r = this.rest[s] - t.p; let e = {}; if (r === 0 && t.m === 2) { this.rest[s] = 0; this.punkte[s] = Math.max(this.punkte[s], this.stufe[s]); this.versuch[s]++; e = { leg: true, text: 'Geschafft!' }; } else if (r < 2) { this.rest[s] = this.vorher; e = { ueber: true, text: 'Überworfen' }; } else this.rest[s] = r;
    if (!e.leg && (e.ueber || !this.frei) && ++this.auf[s] === 3) { this.versuch[s]++; e.text = 'Verpasst'; e.schlecht = true; } if ((e.leg || e.ueber || !this.frei) && this.versuch.every(v => v >= 10)) this.sieger = this.hoechster(this.punkte); return e;
  }
  weiter() {
    const s = this.dran; if (!this.rest[s]) { if ((++this.stufe[s] - 121) % 5 === 0) this.sicher[s] = this.stufe[s]; this.auf[s] = 0; this.rest[s] = this.stufe[s]; } else if (this.auf[s] === 3) { this.stufe[s] = this.sicher[s]; this.auf[s] = 0; this.rest[s] = this.stufe[s]; }
    weiterMit(this, i => this.versuch[i] < 10); this.vorher = this.rest[this.dran];
  }
  weg() { return weg(this.rest[this.dran], this.frei); }
  ziel() { return restziel(this.rest[this.dran], this.frei, this.weg()); }
}

/** Wurf aufs Bull: ein Pfeil je Person, am nächsten beginnt. t.d = Abstand zur Mitte in mm */
export class Ausbullen extends Spiel { constructor(n, w) { super(n, w); this.d = []; } zaehle(t, s) { this.d[s] = t.d ?? 999; if (s === this.n - 1) this.sieger = this.d.indexOf(Math.min(...this.d)); return { schluss: true }; } ziel() { return { z: 25, m: 2 }; } marken() { return { hell: [{ z: 25, m: 0 }], dunkel: [] }; } wert() { return null; } }

export const SPIELE = { x01: X01, cricket: Cricket, uhr: Uhr, shanghai: Shanghai, jagd: Jagd, finish: Finish, killer: Killer, halb: Halbieren, baseball: Reihum, golf: Golf, fussball: Fussball, fuenfer: Fuenfer, scram: Scram, rauswerfen: Rauswerfen, frei: Frei, zielen: Zielen, bob: Bob, hoch121: Hoch121, einfach: Einfach };
/** wie viele Personen mindestens und höchstens */
export const PERSONEN = { killer: [2, 8], fussball: [2, 8], rauswerfen: [2, 8], scram: [2, 2], frei: [1, 1] };
/** Zufall vorab festlegen, damit sich ein Spiel aus seinen Pfeilen genau nachspielen lässt */
export function lose(art, n, w) { if (art === 'killer') return { ...w, zahlen: ziehe(n) }; if (art === 'finish') return { ...w, aufgaben: new Finish(n, w).aufgaben }; return w; }

// ---- Computergegner: Streuung in mm (Standardabweichung je Richtung) ----
export const STREUUNG = [42, 27, 19, 13, 8.5];
export const glocke = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
/** wohin der Computer zielt: Schwache zielen auf Dreifach nur, wenn es sich lohnt */
export function computerwurf(spiel, stufe) {
  const t = spiel.ziel(), s = STREUUNG[stufe], [x, y] = feld(t.z, t.m); return [x + glocke() * s, y + glocke() * s];
}
