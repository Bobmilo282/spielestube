// Spielregeln ohne Bild und Ton: 8-Ball und Snooker. Beide haben dieselben Funktionen, damit Anzeige und Computergegner sie gleich benutzen.
import { kugel } from './physik.js';
const mischen = (a, z) => { for (let i = a.length - 1; i > 0; i--) { const j = z() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
function dreieck(R, x, y, reihen) { const P = [], d = 2 * R + .0002; for (let r = 0; r < reihen; r++) for (let i = 0; i <= r; i++) P.push([x + r * d * .8662, y + (i - r / 2) * d]); return P; }
const frei = (K, R, x, y, ausser) => K.every(k => !k.da || k === ausser || Math.hypot(k.x - x, k.y - y) > 2 * R + .0005);

/** 8-Ball: Volle 1–7, Halbe 9–15, Schwarz 8. Nummer 0 ist die Weisse. */
export class Acht {
  static name = '8-Ball';
  constructor(t, zufall = Math.random) {
    this.t = t; const { L, W, R } = t, P = dreieck(R, L * .75, W / 2, 5), n = mischen([1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15], zufall); n.splice(4, 0, 8);                 // die 8 in die Mitte, hinten je eine Volle und eine Halbe
    if ((n[10] < 8) === (n[14] < 8)) { const j = n.findIndex((k, i) => ![4, 10, 14].includes(i) && (k < 8) !== (n[10] < 8)); [n[14], n[j]] = [n[j], n[14]]; }
    this.k = [kugel(0, L / 4, W / 2), ...P.map(([x, y], i) => kugel(n[i], x, y))]; this.weiss = this.k[0]; this.dran = 0; this.gruppe = [null, null]; this.anstoss = true; this.hand = 'kopf'; this.sieger = null; this.text = '';
  }
  art(n) { return n === 8 ? 's' : n < 8 ? 'v' : 'h'; }
  rest(s) { return this.k.filter(k => k.da && k.n && this.art(k.n) === this.gruppe[s]).length; }
  ziele(s = this.dran) { const g = this.gruppe[s], L = this.k.filter(k => k.da && k.n && (g ? this.art(k.n) === g : k.n !== 8)); return L.length ? L : this.k.filter(k => k.da && k.n === 8); }
  erlaubt(x, y) { const { L, W, R } = this.t; return x >= R && y >= R && y <= W - R && x <= (this.hand === 'kopf' ? L / 4 : L - R) && frei(this.k, R, x, y, this.weiss); }
  // p: { erste: Kugel|null, gelocht: [Kugeln], bande: true, wenn nach dem ersten Treffer eine Kugel eine Bande beruehrt hat }
  werten(p) {
    const s = this.dran, g = 1 - s, ziel = this.zielVorher ?? this.ziele(), weissWeg = p.gelocht.includes(this.weiss), acht = p.gelocht.some(k => k.n === 8), L = p.gelocht.filter(k => k.n && k.n !== 8); let foul = ''; this.hand = null; this.text = '';
    if (weissWeg) foul = 'Die Weiße ist gefallen'; else if (!p.erste) foul = 'Keine Kugel getroffen'; else if (!this.anstoss && !ziel.includes(p.erste)) foul = 'Falsche Kugel zuerst getroffen'; else if (!p.gelocht.length && !p.bande && !this.anstoss) foul = 'Keine Kugel kam an die Bande';
    if (acht && this.anstoss) { this.zurueck(this.k.find(k => k.n === 8), this.t.L * .75, this.t.W / 2); this.text = 'Die 8 kommt zurück auf den Punkt'; }
    else if (acht) { const fertig = this.gruppe[s] && ziel.length === 1 && ziel[0].n === 8 && !foul && !L.some(k => this.art(k.n) === this.gruppe[s]); this.sieger = fertig ? s : g; this.text = fertig ? 'Die 8 ist versenkt' : foul ? foul + ' – mit der 8' : 'Die 8 fiel zu früh'; return this.fertig(false, fertig ? '' : 'x'); }
    if (weissWeg) { this.weiss.da = false; }
    let weiter = false; if (!foul) { if (!this.gruppe[s] && L.length && !this.anstoss) { const a = this.art(L[0].n); this.gruppe[s] = a; this.gruppe[g] = a === 'v' ? 'h' : 'v'; this.text = a === 'v' ? 'spielt die Vollen' : 'spielt die Halben'; weiter = true; } else weiter = L.some(k => !this.gruppe[s] || this.art(k.n) === this.gruppe[s]) || (acht && this.anstoss); }
    if (foul) this.hand = this.anstoss && weissWeg ? 'kopf' : 'frei'; const f = foul; this.anstoss = false; if (!weiter) this.dran = g; return this.fertig(weiter, f);
  }
  fertig(weiter, foul) { this.zielVorher = null; return { weiter, foul: foul === 'x' ? '' : foul, sieger: this.sieger, text: this.text }; }
  vorStoss() { this.zielVorher = this.ziele(); this.erinnern = null; }
  zurueck(k, x, y) { const { L, R } = this.t; let d = 0; while (!frei(this.k, R, x + d, y, k) && x + d < L - R) d += R * .25; if (x + d >= L - R) { d = 0; while (!frei(this.k, R, x + d, y, k)) d -= R * .25; } Object.assign(k, { x: x + d, y, da: true, ruht: true, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0 }); }
  wert() { return 1; }
}

/** Snooker: 1 = Rot (mehrere), 2 Gelb, 3 Gruen, 4 Braun, 5 Blau, 6 Pink, 7 Schwarz. k.n = Wert, 0 = Weisse. */
export class Snooker {
  static name = 'Snooker'; static FARBEN = ['', 'Rot', 'Gelb', 'Grün', 'Braun', 'Blau', 'Pink', 'Schwarz'];
  constructor(t, rote = 15) {
    this.t = t; const { L, W, R } = t, b = this.basis = L * .2065, d = this.dr = W * .1643; this.punkt = { 2: [b, W / 2 - d], 3: [b, W / 2 + d], 4: [b, W / 2], 5: [L / 2, W / 2], 6: [L * .75, W / 2], 7: [L * .909, W / 2] };
    this.k = [kugel(0, b - d * .45, W / 2 + d * .45), ...dreieck(R, L * .75 + 2 * R + .003, W / 2, rote === 15 ? 5 : rote === 10 ? 4 : 3).map(([x, y]) => kugel(1, x, y)), ...[2, 3, 4, 5, 6, 7].map(n => kugel(n, ...this.punkt[n]))];
    this.weiss = this.k[0]; this.dran = 0; this.punkte = [0, 0]; this.serie = 0; this.phase = 'rot'; this.hand = 'd'; this.sieger = null; this.anstoss = true; this.text = '';                          // Phase: rot, farbe, ende (Farben der Reihe nach)
  }
  get rote() { return this.k.filter(k => k.da && k.n === 1).length; }
  ziele() { const F = this.k.filter(k => k.da && k.n > 1); return this.phase === 'rot' ? this.k.filter(k => k.da && k.n === 1) : this.phase === 'farbe' ? F : F.filter(k => k.n === Math.min(...F.map(f => f.n))); }
  erlaubt(x, y) { const { W, R } = this.t; return x <= this.basis && Math.hypot(x - this.basis, y - W / 2) <= this.dr && frei(this.k, R, x, y, this.weiss); }
  vorStoss() { this.zielVorher = this.ziele(); }
  werten(p) {
    const s = this.dran, g = 1 - s, Z = this.zielVorher ?? this.ziele(), soll = this.phase === 'ende' ? Z[0]?.n : this.phase === 'rot' ? 1 : p.erste?.n ?? 0, weissWeg = p.gelocht.includes(this.weiss); let foul = '', wert = Math.max(4, soll || 0); this.hand = null; this.text = ''; const strafe = (t, n = 0) => { foul ||= t; wert = Math.max(wert, n); };
    if (!p.erste) strafe('Keine Kugel getroffen'); else if (!Z.includes(p.erste)) strafe('Falsche Kugel zuerst getroffen', p.erste.n); if (weissWeg) strafe('Die Weiße ist gefallen'); for (const k of p.gelocht) if (k.n && (this.phase === 'rot' ? k.n !== 1 : k.n !== soll)) strafe(Snooker.FARBEN[k.n] + ' fiel zu Unrecht', k.n);
    const G = foul ? [] : p.gelocht.filter(k => k.n), plus = G.reduce((a, k) => a + k.n, 0), farben = p.gelocht.filter(k => k.n > 1), letzteFarbe = this.phase === 'farbe';
    // Farben zuruecklegen, ausser im Endspiel richtig gelochte
    for (const k of farben.sort((a, b) => b.n - a.n)) if (this.phase !== 'ende' || foul) this.zurueck(k);
    this.anstoss = false;
    if (foul) { wert = Math.min(7, wert); this.punkte[g] += wert; this.serie = 0; this.text = `${wert} Punkte für den Gegner`; if (weissWeg) this.hand = 'd'; this.dran = g; } else if (plus) { this.punkte[s] += plus; this.serie += plus; } else { this.serie = 0; this.dran = g; }
    const weiter = !foul && plus > 0; if (this.phase === 'ende') { /* bleibt */ } else if (weiter && this.phase === 'rot') this.phase = 'farbe'; else this.phase = this.rote ? 'rot' : 'ende'; if (letzteFarbe && !weiter && !this.rote) this.phase = 'ende';
    const F = this.k.filter(k => k.da && k.n); if (this.phase === 'ende' && !F.length) { const [a, b] = this.punkte; if (a === b) { const k = this.k.find(k => k.n === 7); this.zurueck(k); this.hand = 'd'; this.dran = Math.random() < .5 ? 0 : 1; this.text = 'Gleichstand: Schwarz entscheidet'; return { weiter: false, foul, sieger: null, text: this.text, plus: 0 }; } this.sieger = a > b ? 0 : 1; }
    else if (this.phase === 'ende' && F.length === 1 && F[0].n === 7 && this.punkte[0] !== this.punkte[1] && (Math.abs(this.punkte[0] - this.punkte[1]) > 7 || foul)) this.sieger = this.punkte[0] > this.punkte[1] ? 0 : 1;
    this.zielVorher = null; return { weiter, foul, sieger: this.sieger, text: this.text, plus };
  }
  zurueck(k) { const { L, W, R } = this.t; let P = null; for (const n of [k.n, 7, 6, 5, 4, 3, 2]) if (frei(this.k, R, ...this.punkt[n], k)) { P = this.punkt[n]; break; } if (!P) { let [x, y] = this.punkt[k.n]; const x0 = x; while (!frei(this.k, R, x, y, k) && x < L - R) x += R * .1; if (x >= L - R) { x = x0; while (!frei(this.k, R, x, y, k) && x > R) x -= R * .1; } P = [x, y]; } Object.assign(k, { x: P[0], y: P[1], da: true, ruht: true, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0 }); }
  wert(k) { return k.n; }
}

/** Computergegner: sucht Stoesse, spielt sie in Gedanken durch und verzielt sich je nach Staerke. */
export class Gegner {
  // staerke 0..2: Streuung des Winkels (Grad), der Kraft, wie viele Stoesse durchgerechnet werden, wie schwierige Baelle versucht werden
  static STUFEN = [{ streu: 1.5, kraft: .16, proben: 10, mut: 48, plan: 0 }, { streu: .55, kraft: .08, proben: 22, mut: 62, plan: .5 }, { streu: .16, kraft: .035, proben: 46, mut: 74, plan: 1 }];
  constructor(spiel, stufe, { Lauf, stoss }) { this.s = spiel; this.f = Gegner.STUFEN[stufe]; this.Lauf = Lauf; this.stoss = stoss; }
  probe(winkel, v, hoch = 0) {
    const K = this.s.k.map(k => ({ ...k })), w = K[0], p = { erste: null, gelocht: [], bande: false }; const l = new this.Lauf(this.s.t, K, (a, x, y) => { if (a === 'kugel' && !p.erste && (x === w || y === w)) p.erste = this.s.k[K.indexOf(x === w ? y : x)]; else if (a === 'loch') p.gelocht.push(this.s.k[K.indexOf(x)]); else if (a === 'bande' && p.erste) p.bande = true; }); this.stoss(w, winkel, v, hoch, 0, this.s.t.R); l.bisRuhe(); p.K = K; return p;
  }
  freieBahn(ax, ay, bx, by, ohne) { const D = 2 * this.s.t.R, dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1; for (const k of this.s.k) { if (!k.da || ohne.includes(k)) continue; const t = ((k.x - ax) * dx + (k.y - ay) * dy) / l; if (t < 0 || t > l) continue; if (Math.abs((k.x - ax) * dy - (k.y - ay) * dx) / l < D * .985) return false; } return true; }
  moeglich(wx, wy, ziele = this.s.ziele()) {
    const t = this.s.t, D = 2 * t.R, A = []; for (const k of ziele) for (let i = 0; i < 6; i++) { const [tx, ty] = t.ziel[i], zx = tx - k.x, zy = ty - k.y, l = Math.hypot(zx, zy), ux = zx / l, uy = zy / l, gx = k.x - ux * D, gy = k.y - uy * D, dx = gx - wx, dy = gy - wy, d = Math.hypot(dx, dy) || 1e-6, c = (dx * ux + dy * uy) / d; if (c < .2) continue; const grad = Math.acos(Math.min(1, c)) * 57.3; if (i % 3 === 1 && Math.abs(uy) < .55) continue; if (gx < t.R * .9 || gy < t.R * .9 || gx > t.L - t.R * .9 || gy > t.W - t.R * .9) continue; if (!this.freieBahn(k.x, k.y, tx, ty, [k, this.s.weiss]) || !this.freieBahn(wx, wy, gx, gy, [k, this.s.weiss])) continue; A.push({ k, i, w: Math.atan2(dy, dx), d, l, grad, note: c * 1.4 - l * .32 - d * .22 - (i % 3 === 1 ? .12 : 0) }); } return A.sort((a, b) => b.note - a.note);
  }
  bewerte(p) {
    const s = this.s, Z = s.ziele(), weg = p.gelocht.includes(s.weiss); let n = 0; if (weg || !p.erste || !Z.includes(p.erste)) n -= 6; else if (!p.gelocht.length && !p.bande) n -= 2.5; const gut = p.gelocht.filter(k => Z.includes(k) && (s.phase !== 'farbe' || k === p.erste)); if (p.gelocht.some(k => k.n === 8) && s.gruppe && !Z.some(k => k.n === 8)) n -= 30; if (n >= 0 && gut.length) n += 3 + (s.phase ? gut.reduce((a, k) => a + k.n, 0) * .35 : gut.length * .3); if (s.phase && p.gelocht.some(k => k.n && !Z.includes(k))) n -= 6;
    // danach gute Lage fuer den naechsten Ball – oder schlechte fuer den Gegner
    if (this.f.plan && n > -1) { const w = p.K[0], alt = s.k; const naechste = s.k.filter((k, i) => i && p.K[i].da && (s.phase ? (s.phase === 'rot' && gut.length ? k.n > 1 : s.phase === 'farbe' && gut.length ? k.n === 1 : Z.includes(k)) : Z.includes(k))); let best = 0; s.k = alt.map((k, i) => (Object.assign({ ...p.K[i] }))); const Q = naechste.map(k => s.k[alt.indexOf(k)]); s.weissAlt = s.weiss; s.weiss = s.k[0]; const m = this.moeglich(w.x, w.y, Q); if (m.length) best = Math.max(0, m[0].note); s.k = alt; s.weiss = s.weissAlt; n += (gut.length ? 1 : -.8) * best * this.f.plan; } return n;
  }
  // Rechnung in kleinen Portionen, damit das Bild nicht stockt
  *denke(z = Math.random) {
    const s = this.s, t = s.t, f = this.f; if (s.hand) { const [x, y] = this.legen(z); s.weiss.x = x; s.weiss.y = y; s.weiss.da = true; yield; } if (s.anstoss) return this.anstoss(z); const w = s.weiss, L = this.moeglich(w.x, w.y).filter(m => m.grad < f.mut); let best = null, zahl = 0; const teste = (winkel, v, hoch, bonus) => { const p = this.probe(winkel, v, hoch), n = this.bewerte(p) + bonus; zahl++; if (!best || n > best.n) best = { winkel, v, hoch, n }; };
    for (const m of L.slice(0, 7)) for (const fak of f.plan ? [1, 1.45, .75] : [1.15]) { if (zahl >= f.proben) break; const v = Math.min(5.2, Math.max(.75, (1.05 * Math.sqrt(2 * .13 * (m.l + m.d * .6) + .5) / Math.max(.32, Math.cos(m.grad / 57.3))) * fak)); teste(m.w, v, 0, m.note * .8); if (f.plan === 1 && zahl < f.proben) teste(m.w, v * 1.1, z() < .5 ? .6 : -.7, m.note * .8 - .1); yield; }
    if (!best || best.n < 1.5) { for (let i = 0; i < f.proben + 14; i++) { const q = s.ziele()[z() * s.ziele().length | 0]; if (!q) break; const direkt = i % 3 < 2, a = Math.atan2(q.y - w.y, q.x - w.x) + (direkt ? (z() - .5) * 4 * t.R / Math.max(.1, Math.hypot(q.x - w.x, q.y - w.y)) : (z() - .5) * 6.28); teste(a, .7 + z() * 2.2, 0, -.2); if (i % 2) yield; } }
    const b = best ?? { winkel: z() * 6.28, v: 1.5, hoch: 0 }, g = () => Math.sqrt(-2 * Math.log(1 - z() * .999)) * Math.cos(6.283 * z()); return { winkel: b.winkel + Math.max(-2, Math.min(2, g())) * f.streu / 57.3, v: Math.max(.4, b.v * (1 + Math.max(-2, Math.min(2, g())) * f.kraft)), hoch: b.hoch };
  }
  anstoss(z) { const s = this.s, t = s.t, w = s.weiss; if (s.phase) { const r = s.k.filter(k => k.n === 1).slice(-1)[0], wy = r.y > t.W / 2 ? 1 : -1, zx = r.x, zy = r.y + wy * t.R * 1.55; return { winkel: Math.atan2(zy - w.y, zx - w.x) + (z() - .5) * this.f.streu / 57, v: 2.1 + z() * .3, hoch: 0 }; } return { winkel: Math.atan2(t.W / 2 - w.y, t.L * .75 - w.x) + (z() - .5) * .01 * (1 + this.f.streu), v: 6.6 + z() * .8, hoch: .1 }; }
  legen(z) { const s = this.s, t = s.t; if (s.anstoss && !s.phase) return [t.L / 4 - .02, t.W / 2 + (z() - .5) * .3]; if (s.anstoss) return [s.basis - .03, t.W / 2 + s.dr * .55 * (z() < .5 ? 1 : -1)]; let best = null; for (let i = 0; i < 120; i++) { const x = s.phase ? s.basis - z() * s.dr : t.R + z() * ((s.hand === 'kopf' ? t.L / 4 : t.L) - 2 * t.R), y = s.phase ? t.W / 2 + (z() * 2 - 1) * s.dr : t.R + z() * (t.W - 2 * t.R); if (!s.erlaubt(x, y)) continue; const m = this.moeglich(x, y)[0], n = m ? m.note : -9; if (!best || n > best[2]) best = [x, y, n]; } return best ?? [s.phase ? s.basis - .05 : t.L / 4, t.W / 2]; }
}
