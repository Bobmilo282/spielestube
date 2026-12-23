// Kometenjagd. Spielregeln nach dem Vorbild „Comet Busters!“ (HAMCO Software, 1994), Bilder, Klaenge und Programm neu gemacht.
// Rechnet wie das Vorbild in festen Schritten von 42 ms auf einem Feld von 480 Punkten Hoehe (Vorbild 640 x 480, hier je nach Handy bis 768 breit); dazwischen wird das Bild weich uebergeblendet.
import { B, H, GELB, WEISS, TUERKIS, ROSA, GRUEN, ROT, BLASS, punkte } from './automat.js';
const HO = 480, F = 1.5, BR = B / F, SCHRITT = .042, U = 93.75, klemm = (v, a, b) => Math.max(a, Math.min(b, v)), Z = (a, b) => a + (b - a) * Math.random(), W = n => Math.random() * n | 0;
const SORTEN = ['gold', 'loch', 'erde', 'ball', 'stachel', 'auge', 'eis', 'kuerbis'], RAD = [30, 15, 7.5], TAU = Math.PI * 2;
// kuerzester Weg auf dem Feld, das an den Raendern zusammenhaengt
const weg = (d, l) => d > l / 2 ? d - l : d < -l / 2 ? d + l : d;
export class Spiel {
  static bilder = ['gold', 'loch', 'erde', 'ball0', 'ball1', 'ball2', 'stachel', 'auge', 'eis', 'kuerbis', 'smiley', 'schiff', 'tasse', 'knall', 'nebel'];
  optionen = [{ id: 'stufe', name: 'Stufe', werte: ['Leicht', 'Mittel', 'Schwer'], start: 0 }, { id: 'tempo', name: 'Tempo', werte: ['Langsam', 'Mittel', 'Original'], start: 1 }, { id: 'extra', name: 'Blaue Taste', werte: ['Schild', 'Störfeld', 'Sprung'], start: 0 }];
  startliste = [['ROB', 20000], ['MIA', 12000], ['KAI', 8000], ['IDA', 5000], ['JAN', 2500]];
  static knauf = { farbe: 'rot', quer: true };                              // Knueppel dreht nur, Schub liegt auf einer eigenen Taste
  static tasten = [{ id: 'b', farbe: 'blau', gr: .86, y: -392, name: 'SCHILD' }, { id: 'c', farbe: 'gelb', gr: 1, y: -50, name: 'SCHUB' }, { id: 'a', farbe: 'rot', gr: 1.04, y: 317, name: 'FEUER' }];
  static farben = ['#ffe58a', '#ff9a2e'];
  constructor(a) { this.a = a; this.stern = [...Array(46)].map(() => [Math.random() * B, Math.random() * H, Math.random() * TAU, Z(.6, 1.6)]); }
  vorfuehren() { this.beginne({ stufe: 0, tempo: 1, extra: this.a.wahlen.extra ?? 0 }); this.selbst = true; }
  beginne(w) { this.D = w.stufe + 1; this.tempo = [.6, .8, 1][w.tempo]; this.extra = ['schild', 'feld', 'sprung'][w.extra]; this.level = 0; this.punkte = 0; this.leben = 5; this.vorbei = false; this.selbst = false; this.rest = 0; this.naechste = 10000; this.tick = 0; this.knalle = []; this.funken = []; this.zettel = []; this.schuesse = []; this.kometen = []; this.smileys = []; this.schiff = null; this.tasse = null; this.zeit = 0; this.ladung = 1; this.boni = {}; this.bonus = []; this.sorte = 'gold'; this.tasse = this.tasseSchuss = null; this.warteSchiff = 30; this.neuesLevel(); this.a.beschrifte('b', ['SCHILD', 'STÖRFELD', 'SPRUNG'][w.extra]); }
  // Smileys und Untertasse bleiben beim Levelwechsel da, wie im Vorbild; neue Kometen kommen nach 70 Schritten
  neuesLevel() { this.level++; this.phase = 'neu'; this.uhr = 70; this.tasseTakt = 200 + 1250 / (this.level + 3) | 0; this.tasseUhr = this.tasseTakt; if (!this.schiff) this.warteSchiff ??= 30; }
  kometenRein() {
    const L = this.level, D = this.D; this.anzahl = (L + 2 + D) * 214 >> 8; this.vmax = (L + 3 * D) * 30000 / 640 / U; this.sorte = SORTEN[(L - 1) % 8]; this.schluepfer = 3 * this.anzahl; this.nester = this.schluepfer / (25 - 6 * D) | 0; this.kometen = []; this.boni = { smiley: this.nester > 0, treffer: true, tasse: true }; this.phase = 'spiel'; this.bonus = [];
    for (let i = 0; i < this.anzahl; i++) { const r = Math.random() < .5; this.kometen.push(this.komet(0, r ? 0 : Math.random() * BR, r ? Math.random() * HO : 0, (Math.random() < .5 ? -1 : 1) * this.vmax * Z(.55, 1), (Math.random() < .5 ? -1 : 1) * this.vmax * Z(.55, 1))); }
  }
  komet(g, x, y, vx, vy) { return { art: 'k', g, x, y, ax: x, ay: y, vx, vy, m: 80 >> g, r: RAD[g], b: Math.random() * 32, d: (Math.random() < .5 ? -1 : 1) * Z(.25, .75) * (1 + g * .5), w: Math.random() * TAU, dw: Z(-.03, .03) }; }
  neuesSchiff() { this.schiff = { art: 's', x: BR / 2, y: HO / 2, ax: BR / 2, ay: HO / 2, vx: 0, vy: 0, w: 0, aw: 0, dreh: 0, m: 20, r: 13, sicher: 30, energie: 81, an: false, weg: 0 }; this.ladung = 1; this.klang('neuschiff', .7); }
  klang(n, g = 1, x = BR / 2, t = 1) { if (!this.selbst) return this.a.ton.spiele(n, g, (x / BR - .5) * .7, t); }
  vorschritt(dt) { this.schritt(dt, this.steuermann(), {}); if (this.vorbei || this.level > 3) this.vorfuehren(); }
  // Vorfuehrung: dreht sich zum naechsten Ziel, schiesst, gibt manchmal Schub
  steuermann() {
    const s = this.schiff; if (!s) return { x: 0, y: 0 }; let z = null, n = 1e9; for (const o of [...this.kometen, ...this.smileys, ...(this.tasse ? [this.tasse] : [])]) { const d = Math.hypot(weg(o.x - s.x, BR), weg(o.y - s.y, HO)) - o.r; if (d < n) { n = d; z = o; } } if (!z) return { x: 0, y: 0 };
    const t = n / 10, w = Math.atan2(weg(z.x + z.vx * t - s.x, BR), -weg(z.y + z.vy * t - s.y, HO)); let d = ((w - s.w) % TAU + TAU * 1.5) % TAU - Math.PI; return { x: Math.abs(d) < .1 ? 0 : Math.sign(d), y: 0, a: Math.abs(d) < .22 && this.tick % 6 < 3, b: n < 26 && this.extra === 'schild', c: Math.abs(d) < .3 && n > 130 && this.tick % 40 < 5 };
  }
  schritt(dt, ein, neu) {
    this.zeit += dt; if (neu.a) this.feuerneu = true; if (neu.b) this.bneu = true; this.rest += dt * this.tempo; let n = 0; while (this.rest >= SCHRITT && n++ < 5) { this.rest -= SCHRITT; this.takt(ein); this.feuerneu = this.bneu = false; } if (n > 5) this.rest = 0;
    const T = this.a.ton, s = this.schiff; if (!this.selbst) { T.schleife('triebwerk', s?.schub ? .42 : 0); T.schleife('schild', s?.an && this.extra === 'schild' ? .4 : 0); T.schleife('stoerfeld', s?.an && this.extra === 'feld' ? .4 : 0); }
    const k = dt * this.tempo; for (const f of this.funken) { f.t += k; f.x += f.vx * k; f.y += f.vy * k; } this.funken = this.funken.filter(f => f.t < f.l); for (const q of this.knalle) q.t += k; this.knalle = this.knalle.filter(q => q.t < q.l); for (const q of this.zettel) q.t += dt; this.zettel = this.zettel.filter(q => q.t < q.l);
  }
  // ---- ein Schritt des Spiels (42 ms)
  takt(ein) {
    this.tick++; const s = this.schiff, bewegt = [...this.kometen, ...this.smileys, ...this.schuesse]; if (s) bewegt.push(s); if (this.tasse) bewegt.push(this.tasse); if (this.tasseSchuss) bewegt.push(this.tasseSchuss); for (const o of bewegt) { o.ax = o.x; o.ay = o.y; }
    if (s) this.steuere(s, ein); else if (this.leben > 0 && --this.warteSchiff <= 0 && this.sicher(BR / 2, HO / 2)) this.neuesSchiff();
    for (const q of this.smileys) this.smiley(q); this.untertasse();
    for (const o of bewegt) { o.x += o.vx; o.y += o.vy; if (o.art !== 't') { if (o.x < 0) { o.x += BR; o.ax += BR; } else if (o.x >= BR) { o.x -= BR; o.ax -= BR; } } if (o.y < 0) { o.y += HO; o.ay += HO; } else if (o.y >= HO) { o.y -= HO; o.ay -= HO; } } for (const k of this.kometen) { k.b += k.d; k.w += k.dw; }
    for (const p of this.schuesse) p.l--; const da = this.schuesse.length; this.schuesse = this.schuesse.filter(p => p.l > 0); if (this.schuesse.length < da) this.boni.treffer = false; if (this.tasseSchuss && --this.tasseSchuss.l <= 0) this.tasseSchuss = null;
    this.treffer(); if (this.phase === 'neu') { if (--this.uhr <= 0) this.kometenRein(); } else if (!this.kometen.length) this.neuesLevel();
    if (this.leben <= 0 && !this.schiff && --this.endeUhr <= 0) this.vorbei = true;
  }
  sicher(x, y) { return [...this.kometen, ...this.smileys, ...(this.tasse ? [this.tasse] : []), ...(this.tasseSchuss ? [this.tasseSchuss] : [])].every(o => (Math.abs(weg(o.x - x, BR)) + Math.abs(weg(o.y - y, HO))) / 2 >= 50 + 6 * (Math.abs(o.vx) + Math.abs(o.vy)) / 2); }
  steuere(s, ein) {
    s.schub = false; if (s.sicher > 0) s.sicher--; if (this.ladung < 1) this.ladung = Math.min(1, this.ladung + 1 / 150);
    if (s.weg > 0) { if (--s.weg === 36) { s.x = s.ax = -999; } if (s.weg < 36) { s.vx = s.vy = 0; if (s.weg === 0) { let x, y, i = 0; do { x = Z(60, BR - 60); y = Z(60, HO - 60); } while (!this.sicher(x, y) && i++ < 60); s.x = s.ax = x; s.y = s.ay = y; s.sicher = 12; this.klang('sprung', .7, x, 1.25); this.blitz(x, y); } else { s.x = s.ax = 0; s.y = s.ay = 0; } } return; }
    s.aw = s.w; const dreh = Math.abs(ein.x) > .38 ? Math.sign(ein.x) : 0; s.w += dreh * 24 / 1024 * TAU + s.dreh; s.dreh *= .86; if (Math.abs(s.dreh) < .004) s.dreh = 0;
    const kann = !(s.an && this.extra === 'schild'); if (ein.c && kann) { s.schub = true; s.vx += Math.sin(s.w) * 88 / U; s.vy -= Math.cos(s.w) * 88 / U; this.flamme(s); }
    const v = Math.hypot(s.vx, s.vy) * U, k = 25668 / ((s.an && this.extra === 'feld' ? v * 16 : v) / 2 + 25668); s.vx *= k; s.vy *= k; if (v < 4 && !s.schub) s.vx = s.vy = 0;
    if (this.extra === 'sprung') { if (this.bneu && this.ladung >= 1) { this.ladung = 0; s.weg = 44; this.klang('sprung', .7, s.x); this.blitz(s.x, s.y); } }
    else { s.an = !!ein.b && s.energie > 0; if (s.an) s.energie--; else if (this.tick % 32 === 0 && s.energie < 81) s.energie++; if (s.an && this.extra === 'feld') this.stosse(s); }
    if ((this.feuerneu || (ein.a && this.tick % 5 === 0)) && kann && this.schuesse.length < 4) { const a = Math.sin(s.w), b = -Math.cos(s.w); this.schuesse.push({ art: 'p', x: s.x + a * 18, y: s.y + b * 18, ax: s.x + a * 18, ay: s.y + b * 18, vx: a * 936 / U + s.vx / 2, vy: b * 936 / U + s.vy / 2, l: 20, m: 10, r: 2.5 }); this.klang('schuss', .42, s.x, Z(.98, 1.02)); }
  }
  stosse(s) { for (const o of [...this.kometen, ...this.smileys, ...(this.tasse ? [this.tasse] : [])]) { const dx = weg(o.x - s.x, BR), dy = weg(o.y - s.y, HO), d = Math.hypot(dx, dy); if (d < 190 && d > 1) { const k = 12288 / 65536 / Math.max(8, d) * 20 / o.m * 14; o.vx = klemm(o.vx + dx * k * .1, -9, 9); o.vy = klemm(o.vy + dy * k * .1, -9, 9); } } }
  smiley(q) {
    let zx = 0, zy = 0, da = false; const Q = U, D = o => [weg(o.x - q.x, BR) * Q, weg(o.y - q.y, HO) * Q]; for (const o of [this.schiff, this.tasse]) if (o && !(o.weg > 0)) { const [dx, dy] = D(o), d = Math.sqrt((dx / 2) ** 2 + (dy / 2) ** 2) / 16 + 8; zx += dx / d; zy += dy / d; da = true; }
    for (const o of [...this.kometen, ...this.smileys]) if (o !== q) { const [dx, dy] = D(o); let d = ((dx / 2) ** 2 + (dy / 2) ** 2) / 31250 + 4; if (o.art === 'k') d /= 1 << (2 - o.g); if (d <= 20) { zx -= dx / Math.max(1, d); zy -= dy / Math.max(1, d); } }
    if (!da) { zx += Z(-20, 20); zy += Z(-20, 20); } q.vx = klemm((q.vx + zx / U) * 15 / 16, -7, 7); q.vy = klemm((q.vy + zy / U) * 15 / 16, -7, 7);
  }
  untertasse() {
    const t = this.tasse, D = this.D; if (--this.tasseUhr <= 0) { this.tasseUhr = this.tasseTakt; if (!t) { const r = Math.random() < .5; this.tasse = { art: 't', x: r ? BR + 18 : -18, y: Z(HO * .25, HO * .75), vx: (r ? -1 : 1) * (D + 2) * 156 / U, vy: 0, r: 14, m: 20, uhr: 0, ax: r ? BR + 18 : -18, ay: 0, neu: true }; this.tasse.ay = this.tasse.y; } } if (!t) return;
    if (++t.uhr % (42 - 8 * D) === 0) t.vy = t.vy ? 0 : (Math.random() < .5 ? -1 : 1) * (250 + 128 * D) / U; if (t.x < -24 || t.x > BR + 24) { this.tasse = null; return; }
    if (!this.tasseSchuss && t.uhr > 14 && t.x > 10 && t.x < BR - 10) { const w = Math.random() * TAU, a = Math.sin(w), b = Math.cos(w); this.tasseSchuss = { art: 'q', x: t.x + a * 18, y: t.y + b * 18, ax: t.x + a * 18, ay: t.y + b * 18, vx: a * 1094 / U, vy: b * 1094 / U, l: 20, r: 3, m: 10 }; this.klang('tassenschuss', .4, t.x); }
  }
  // ---- Zusammenstoesse
  nah(a, b, r = a.r + b.r) { const dx = weg(b.x - a.x, BR), dy = weg(b.y - a.y, HO); if (dx * dx + dy * dy < r * r) return true; if (a.art !== 'p' && a.art !== 'q') return false; const mx = weg(b.x - (a.x + a.ax) / 2, BR), my = weg(b.y - (a.y + a.ay) / 2, HO); return mx * mx + my * my < r * r; }
  treffer() {
    const s = this.schiff; for (const p of this.schuesse) {
      if (p.l <= 0) continue; const k = this.kometen.find(k => this.nah(p, k, k.r + 2)); if (k) { p.l = 0; this.zerbrich(k, p); this.gib([20, 50, 100][k.g], k); if (!this.kometen.length) { if (this.boni.smiley) this.zusatz('Kein Smiley getroffen', 500); if (this.boni.treffer) this.zusatz('Kein Fehlschuss', 5000); } continue; }
      const q = this.smileys.find(q => this.nah(p, q, q.r + 4)); if (q) { p.l = 0; this.smileys.splice(this.smileys.indexOf(q), 1); this.boni.smiley = false; this.gib(150, q); this.knallAn(q.x, q.y, 34); this.klang('plopp', .7, q.x); continue; } if (this.tasse && this.nah(p, this.tasse, this.tasse.r + 3)) { p.l = 0; const zuerst = this.boni.tasse; this.gib(250, this.tasse); this.tasseWeg(); if (zuerst) this.zusatz('Untertasse zuerst', 1000); }
    } this.schuesse = this.schuesse.filter(p => p.l > 0);
    if (this.tasseSchuss) { const k = this.kometen.find(k => this.nah(this.tasseSchuss, k, k.r + 2)); if (k) { this.zerbrich(k, this.tasseSchuss); this.tasseSchuss = null; } }
    if (!s || s.weg > 0) return; const schild = s.an && this.extra === 'schild';
    for (const o of [...this.kometen, ...this.smileys, ...(this.tasse ? [this.tasse] : []), ...(this.tasseSchuss ? [this.tasseSchuss] : [])]) {
      if (!this.nah(o.art === 'q' ? o : s, o.art === 'q' ? s : o, s.r + o.r - 2 + (schild ? 6 : 0)) || s.sicher > 0) continue;
      if (schild) { this.pralle(s, o); s.energie = Math.max(0, s.energie - Math.ceil(o.m * .18)); if (o === this.tasseSchuss) this.tasseSchuss = null; continue; }
      if (o.art === 'k') this.zerbrich(o, s); else if (o === this.tasse) this.tasseWeg(); else if (o === this.tasseSchuss) this.tasseSchuss = null; else { this.smileys.splice(this.smileys.indexOf(o), 1); this.knallAn(o.x, o.y, 34); } this.schiffWeg(); return;
    }
  }
  pralle(a, b) { let nx = weg(b.x - a.x, BR), ny = weg(b.y - a.y, HO); const d = Math.hypot(nx, ny) || 1; nx /= d; ny /= d; const v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (v <= 0) return; const j = 2 * v / (1 / a.m + 1 / b.m); a.vx -= j / a.m * nx; a.vy -= j / a.m * ny; b.vx += j / b.m * nx; b.vy += j / b.m * ny; a.dreh = Z(-1, 1) * .16; this.klang('schildprall', .5, a.x, Z(.95, 1.05)); this.funke(a.x + nx * a.r, a.y + ny * a.r, 8, '#9fe8ff', 130); }
  zusatz(t, p) { p *= this.level * this.D; this.bonus.push([t, p]); this.bonusBis = this.zeit + 4; this.klang('bonus', .7); this.gib(p); }
  gib(p, o) { this.punkte += p; this.boni.tasse = false; if (o) this.zettel.push({ x: o.x, y: o.y, s: String(p), t: 0, l: .9, g: 26 }); while (this.punkte >= this.naechste) { this.naechste += 10000; this.leben++; this.klang('extraleben', .7); this.zettel.push({ x: BR / 2, y: 110, s: 'EXTRASCHIFF!', t: 0, l: 2.5, g: 52, f: GRUEN }); } }
  zerbrich(k, durch) {
    this.kometen.splice(this.kometen.indexOf(k), 1); this.klang(['bruchgross', 'bruchmittel', 'bruchklein'][k.g], .62, k.x, Z(.96, 1.04)); this.knallAn(k.x, k.y, [96, 58, 32][k.g]); this.funke(k.x, k.y, [16, 10, 6][k.g], { gold: '#e8c25a', loch: '#a9adb8', erde: '#6fb7ff', ball: '#ffffff', stachel: '#c08cff', auge: '#ffd6d6', eis: '#cfeaff', kuerbis: '#ff9a3c' }[this.sorte], 150); if (k.g > 1) return;
    for (let i = 0; i < 2; i++) { const w = Math.random() * TAU, v = (Math.random() * 2 * this.vmax + this.vmax / 2) / 2, o = 16 >> k.g; this.kometen.push(this.komet(k.g + 1, k.x + Math.sin(w) * o, k.y + Math.cos(w) * o, k.vx + Math.sin(w) * v, k.vy + Math.cos(w) * v)); }
    if (this.nester > 0 && Math.random() < this.nester / Math.max(1, this.schluepfer)) { this.nester--; const n = 4 + W(4); this.klang('schluepfen', .7, k.x); for (let i = 0; i < n; i++) { const w = i / n * TAU + Math.random(), x = k.x + Math.sin(w) * 14, y = k.y + Math.cos(w) * 14; this.smileys.push({ art: 'm', x, y, ax: x, ay: y, vx: Math.sin(w) * 4, vy: Math.cos(w) * 4, r: 7, m: 10, b: W(16) }); } } this.schluepfer--;
  }
  tasseWeg() { const t = this.tasse; this.tasse = null; this.knallAn(t.x, t.y, 80); this.funke(t.x, t.y, 16, '#a8f0c0', 170); this.klang('bruchmittel', .6, t.x); this.klang('bruchgross', .6, t.x); }
  schiffWeg() { const s = this.schiff; this.schiff = null; this.leben--; this.warteSchiff = 50; this.endeUhr = 70; this.knallAn(s.x, s.y, 120); this.funke(s.x, s.y, 30, '#ffd07a', 210); this.klang('schiffweg', .9, s.x); if (!this.selbst) this.a.zucken(160); }
  knallAn(x, y, g) { this.knalle.push({ x, y, g, t: 0, l: .62, w: Math.random() * TAU }); }
  blitz(x, y) { this.funke(x, y, 22, '#a8d8ff', 190); }
  funke(x, y, n, f, v) { for (let i = 0; i < n && this.funken.length < 220; i++) { const w = Math.random() * TAU, u = v * Z(.2, 1); this.funken.push({ x, y, vx: Math.sin(w) * u, vy: Math.cos(w) * u, t: 0, l: Z(.35, .95), f, g: Z(1, 2.6) }); } }
  flamme(s) { for (let i = 0; i < 2; i++) { const w = s.w + Z(-.25, .25), v = Z(90, 170); this.funken.push({ x: s.x - Math.sin(s.w) * 15, y: s.y + Math.cos(s.w) * 15, vx: -Math.sin(w) * v + s.vx / SCHRITT, vy: Math.cos(w) * v + s.vy / SCHRITT, t: 0, l: Z(.12, .3), f: i ? '#ffb347' : '#ff7a2a', g: Z(1.4, 2.8) }); } }
  // ---- Bild
  male(g, dt, vor) {
    const a = this.a, t = klemm(this.rest / SCHRITT, 0, 1); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(a.bilder.nebel, (1200 - B) / 2, 0, B, H, 0, 0, B, H); for (const [x, y, p, r] of this.stern) { g.globalAlpha = .35 + .35 * Math.sin(this.zeit * 1.7 + p); g.fillStyle = '#dfe8ff'; g.fillRect(x, y, r, r); } g.globalAlpha = 1;
    // zwischen zwei Schritten weich, am Rand doppelt gezeichnet
    const ort = o => [(o.ax + (o.x - o.ax) * t) * F, (o.ay + (o.y - o.ay) * t) * F], rund = (o, r, f) => { const [x, y] = ort(o); f(x, y); const ux = x < r ? B : x > B - r ? -B : 0, uy = y < r ? H : y > H - r ? -H : 0; if (ux && o.art !== 't') f(x + ux, y); if (uy) f(x, y + uy); if (ux && uy && o.art !== 't') f(x + ux, y + uy); };
    for (const k of this.kometen) { const n = this.sorte === 'ball' ? 'ball' + k.g : this.sorte, gr = k.r * 2 * F * (this.sorte === 'stachel' ? 1.3 : 1.16), aufrecht = this.sorte === 'kuerbis' || this.sorte === 'auge'; rund(k, gr / 2, (x, y) => a.figur(n, k.b, x, y, gr, aufrecht ? 0 : k.w)); }
    for (const q of this.smileys) rund(q, 16, (x, y) => a.figur('smiley', this.zeit * 12 + q.b, x, y, 28)); if (this.tasse) rund(this.tasse, 34, (x, y) => a.figur('tasse', this.zeit * 14, x, y, 62));
    g.globalCompositeOperation = 'lighter'; for (const [L, f1, f2] of [[this.schuesse, '#ffe9a8', '#ff9a2e'], [this.tasseSchuss ? [this.tasseSchuss] : [], '#d8ffe0', '#3cf08a']]) for (const p of L) rund(p, 8, (x, y) => { g.fillStyle = f2; g.globalAlpha = .35; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = f1; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); });
    for (const f of this.funken) { g.globalAlpha = 1 - f.t / f.l; g.fillStyle = f.f; const r = f.g * F; g.fillRect(f.x * F - r / 2, f.y * F - r / 2, r, r); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    const s = this.schiff; if (s && !(s.weg > 0 && s.weg < 36)) { let w = s.aw + (s.w - s.aw) * t; const gr = 56 * (s.weg ? klemm((s.weg - 36) / 8, .1, 1) : 1); if (!(s.sicher > 0 && this.tick % 4 < 1)) rund(s, 26, (x, y) => a.figur('schiff', Math.round(w / TAU * 64), x, y, gr));
      if (s.sicher > 0) rund(s, 30, (x, y) => { g.strokeStyle = '#bfe4ff'; g.globalAlpha = .4 + .3 * Math.sin(this.zeit * 20); g.lineWidth = 3; g.beginPath(); g.arc(x, y, 31 + 5 * Math.sin(this.zeit * 14), 0, 7); g.stroke(); g.globalAlpha = 1; });
      if (s.an && !(s.energie < 20 && this.tick % 4 < 2)) rund(s, 44, (x, y) => { const feld = this.extra === 'feld', r = feld ? 40 + this.zeit * 90 % 50 : 33, v = g.createRadialGradient(x, y, r * .55, x, y, r); v.addColorStop(0, feld ? 'rgba(255,90,157,0)' : 'rgba(80,200,255,.04)'); v.addColorStop(.86, feld ? 'rgba(255,110,170,.35)' : 'rgba(110,215,255,.5)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = v; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; }); }
    g.globalCompositeOperation = 'lighter'; for (const q of this.knalle) a.figur('knall', q.t / q.l * 20, q.x * F, q.y * F, q.g * F * 1.25, q.w, .95); g.globalCompositeOperation = 'source-over';
    if (vor) return; for (const q of this.zettel) { g.globalAlpha = klemm((q.l - q.t) * 2.5, 0, 1); a.text(q.s, klemm(q.x * F, 60, B - 60), q.y * F - q.t * 34, q.g, q.f ?? GELB); g.globalAlpha = 1; } this.anzeige(g, a);
  }
  anzeige(g, a) {
    a.text(punkte(this.punkte), 48, 54, 50, WEISS, 'left'); a.text('LEVEL ' + this.level, B / 2, 46, 28, TUERKIS); const n = Math.max(0, this.leben - (this.schiff ? 1 : 0)); for (let i = 0; i < Math.min(5, n); i++) a.figur('schiff', 0, B - 68 - i * 40, 52, 40); if (n > 5) a.text('+' + (n - 5), B - 76 - 5 * 40, 54, 30, WEISS, 'right');
    const v = this.extra === 'sprung' ? this.ladung : (this.schiff?.energie ?? 81) / 81, w = 230, x = B / 2 - w / 2 + 62; a.text({ schild: 'SCHILD', feld: 'STÖRFELD', sprung: 'SPRUNG' }[this.extra], x - 14, H - 42, 25, BLASS, 'right'); g.fillStyle = '#0b1030cc'; g.fillRect(x, H - 56, w, 26); g.fillStyle = v < .25 ? ROT : v < 1 && this.extra === 'sprung' ? BLASS : TUERKIS; g.fillRect(x + 3, H - 53, (w - 6) * v, 20); g.strokeStyle = BLASS; g.lineWidth = 3; g.strokeRect(x, H - 56, w, 26);
    if (this.phase === 'neu') { a.text('LEVEL ' + this.level, B / 2, 190, 96, GELB); if (this.level === 1) a.text('Knüppel dreht das Schiff, SCHUB gibt Gas', B / 2, 520, 40, WEISS); }
    if (this.bonus.length && this.zeit < this.bonusBis) this.bonus.forEach(([t, p], i) => { a.text(t, 170, 500 + i * 54, 38, WEISS, 'left'); a.text('+' + punkte(p), B - 170, 500 + i * 54, 44, GELB, 'right'); });
  }
  schriftzug(a, x, y) { const c = a.g; c.font = '112px Schirm'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 16; c.strokeStyle = '#3a0c1e'; c.strokeText('KOMETENJAGD', x, y); const v = c.createLinearGradient(0, y - 45, 0, y + 45); v.addColorStop(0, '#fff3b0'); v.addColorStop(.5, '#ffb52e'); v.addColorStop(.54, '#e8482a'); v.addColorStop(1, '#ffd27a'); c.fillStyle = v; c.fillText('KOMETENJAGD', x, y); }
}
