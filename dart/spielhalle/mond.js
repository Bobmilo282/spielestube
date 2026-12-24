// Mondlandung. Welt 1000 x 750 Einheiten, y nach unten, laeuft seitlich rund; Landschaften aus Blender (bilder/land.json + land01..12)
import { B, H, GELB, WEISS, TUERKIS, ROSA, GRUEN, ROT, BLASS, punkte } from './automat.js';
const GR = 52, FUSS_X = 20, FUSS_Y = 15.4, F = .96, R = Math.PI / 180, klemm = (v, a, b) => Math.max(a, Math.min(b, v)), Z = (a, b) => a + (b - a) * Math.random();
const STUFE = [{ g: 7, fall: 32, seite: 22, neig: 14 }, { g: 10, fall: 24, seite: 16, neig: 10 }, { g: 13, fall: 17, seite: 11, neig: 7 }];
const FARBE = { 2: '#ffb648', 3: GRUEN, 5: '#ff6a5c' };
export class Spiel {
  static bilder = ['faehre', 'knall', 'mondhimmel', 'berge', 'erdkugel', ...[...Array(12)].map((_, i) => 'land' + String(i + 1).padStart(2, '0'))];
  optionen = [{ id: 'stufe', name: 'Stufe', werte: ['Leicht', 'Mittel', 'Schwer'], start: 0 }, { id: 'hilfe', name: 'Aufrichten', werte: ['Von allein', 'Selbst'], start: 0 }];
  startliste = [['LUA', 1500], ['ADA', 1100], ['MAX', 800], ['EVA', 500], ['TIM', 250]];
  static knauf = { farbe: 'orange', quer: true };
  static tasten = [{ id: 'a', farbe: 'orange', gr: 1.22, y: 170, name: 'SCHUB' }];
  static farben = ['#ffffff', '#9db8ff'];
  constructor(a) { this.a = a; this.teile = []; }
  async lade() {
    this.land = await (await fetch('bilder/land.json')).json(); const c = this.fern = document.createElement('canvas'); c.width = 1200; c.height = 720; const g = c.getContext('2d'); g.drawImage(this.a.bilder.berge, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(8,10,22,.52)'; g.fillRect(0, 0, 1200, 720);
  }
  vorfuehren() { this.beginne({ stufe: 0, hilfe: 0 }); this.selbst = true; this.level = 1 + (Math.random() * 12 | 0); this.runde(); }
  beginne(w) { this.s = STUFE[w.stufe]; this.hilfe = w.hilfe === 0; this.level = 1; this.punkte = 0; this.faehren = 3; this.vorbei = false; this.selbst = false; this.extra = 1000; this.runde(); }
  runde() {
    this.nr = (this.level - 1) % 12; this.L = this.land[this.nr]; this.x = Z(150, 850); this.y = 70; this.vx = Z(-15, 15); this.vy = 0; this.w = 0; this.sprit = 1000; this.zust = 'fliegt'; this.t = 0; this.teile = []; this.schub = false; this.zoom = 1; this.cx = 500; this.cy = 375; this.alarm = 0; this.duese = 0; this.meldung = null; this.ziel = this.L.plaetze[Math.random() * 3 | 0]; this.start = 1.6;
  }
  boden(x) { const G = this.L.gelaende, u = klemm((x % 1000 + 1000) % 1000 / 10, 0, 99.999), i = u | 0; return G[i] + (G[i + 1] - G[i]) * (u - i); }
  punktAn(px, py) { const c = Math.cos(this.w * R), s = Math.sin(this.w * R); return [this.x + px * c - py * s, this.y + px * s + py * c]; }
  get hoehe() { return this.boden(this.x) - this.y - FUSS_Y; }
  vorschritt(dt) { this.schritt(dt, this.steuermann(), {}); if (this.vorbei) this.vorfuehren(); }
  // Vorfuehrung: einfacher Steuermann
  steuermann() {
    const m = (this.ziel[0] + this.ziel[1]) / 2, d = m - this.x, svx = klemm(d * .13, -24, 24), sw = klemm((svx - this.vx) * 2.2, -24, 24), nah = Math.abs(d) < (this.ziel[1] - this.ziel[0]) / 2 - 14, h = this.ziel[2] - this.y - FUSS_Y, svy = nah ? klemm(h * .13 + 5, 5, 26) : klemm((h - 130) * .15, -10, 24), rest = (h < 22 && nah ? 0 : sw) - this.w;
    return { x: Math.abs(rest) < 2.5 ? (this.hilfe && Math.abs(this.w) > 3 ? Math.sign(this.w) * .001 : 0) : Math.sign(rest) * Math.min(1, Math.abs(rest) / 8), y: 0, a: this.vy > svy };
  }
  schritt(dt, ein, neu) {
    this.zeit = (this.zeit ?? 0) + dt; this.t += dt; if (this.start > 0) { this.start -= dt; ein = { x: 0, a: false }; } const T = this.a.ton, laut = !this.selbst;
    if (this.zust === 'fliegt') {
      const n = Math.ceil(dt / .012) || 1, h = dt / n; for (let i = 0; i < n && this.zust === 'fliegt'; i++) this.fliege(h, ein);
      if (laut) { T.schleife('mondschub', this.schub ? .85 : 0, this.schub ? .96 + .08 * Math.sin(this.zeit * 3.1) : 1); if (Math.abs(ein.x) > .3 && (this.duese -= dt) < 0) { T.spiele('duese', .16, Math.sign(-ein.x) * .3, Z(.94, 1.06)); this.duese = .17; } if (this.sprit < 200 && this.sprit > 0 && (this.alarm -= dt) < 0) { T.spiele('alarm', .28); this.alarm = 1.5; } }
    } else if (this.t > (this.zust === 'gelandet' ? 4 : 3.4) || (this.t > 1.2 && neu.a)) {
      if (this.zust === 'gelandet') { this.level++; this.runde(); } else if (--this.faehren > 0 && !this.selbst) this.runde(); else if (!this.vorbei) this.vorbei = true;
    }
    if (this.zust !== 'fliegt' && laut) T.schleife('mondschub', 0);
    // Kamera: weit weg das ganze Feld, in Bodennaehe doppelt so gross
    const h = this.hoehe, zz = this.zust === 'zerschellt' ? this.zoom : 1 + klemm((230 - h) / 130, 0, 1), k = 1 - Math.exp(-dt * 1.9); this.zoom += (zz - this.zoom) * k; const hx = B / 2 / F / this.zoom, hy = 375 / this.zoom, ue = Math.min(120, (this.zoom - 1) * 120), lo = Math.min(500, hx - ue), hi = Math.max(500, 1000 + ue - hx), zx = klemm(this.x, lo, hi), zy = klemm(this.y + 25, hy, 750 - hy), kk = 1 - Math.exp(-dt * 5); this.cx = klemm(this.cx + (zx - this.cx) * kk, lo, hi); this.cy = klemm(this.cy + (zy - this.cy) * kk, hy, 750 - hy);
    for (const q of this.teile) { q.t += dt; q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.art === 'truemmer') { q.w += q.d * dt; const b = this.boden(q.x); if (q.y > b) { q.y = b; q.vy *= -.35; q.vx *= .6; q.d *= .5; } } else q.vx *= Math.exp(-dt * 1.5); } this.teile = this.teile.filter(q => q.t < q.l);
  }
  fliege(h, ein) {
    const s = this.s; if (Math.abs(ein.x) > .3) this.w += Math.sign(ein.x) * 95 * Math.min(1, Math.abs(ein.x)) * h; else if (this.hilfe) this.w -= Math.sign(this.w) * Math.min(Math.abs(this.w), 80 * h); this.w = klemm(this.w, -90, 90);
    this.schub = !!ein.a && this.sprit > 0; if (this.schub) { const k = s.g * 2.3 * h; this.vx += Math.sin(this.w * R) * k; this.vy -= Math.cos(this.w * R) * k; this.sprit = Math.max(0, this.sprit - 60 * h); }
    this.vy += s.g * h; this.x = (this.x + this.vx * h + 1000) % 1000; this.y += this.vy * h; if (this.y < 24) { this.y = 24; this.vy = Math.max(0, this.vy); }
    const b = this.hoehe; if (this.schub && b < 85 && Math.random() < h * 90 * (1 - b / 85)) { const r = Math.random() < .5 ? -1 : 1, x = this.x - Math.tan(klemm(this.w, -40, 40) * R) * b; this.teile.push({ art: 'staub', x: x + r * 4, y: this.boden(x) - 1, vx: r * Z(25, 90) * (1.2 - b / 85), vy: Z(-14, -2), g: 5, t: 0, l: Z(.8, 1.9), r: Z(3, 9) }); }
    const l = this.punktAn(-FUSS_X, FUSS_Y), r = this.punktAn(FUSS_X, FUSS_Y), o = this.punktAn(0, -14); if ([l, r, o, [this.x, this.y + 8]].some(p => p[1] >= this.boden(p[0]))) this.beruehrt(l, r);
  }
  beruehrt(l, r) {
    const s = this.s, P = this.L.plaetze.find(p => l[0] >= p[0] - 3 && r[0] <= p[1] + 3 && Math.abs(Math.max(l[1], r[1]) - p[2]) < 6), G = []; if (!P) G.push('Landeplatz verfehlt'); if (this.vy > s.fall) G.push('zu schnell gefallen'); if (Math.abs(this.vx) > s.seite) G.push('zu schnell zur Seite'); if (Math.abs(this.w) > s.neig) G.push('zu schief'); const T = this.a.ton, laut = !this.selbst; this.schub = false; this.t = 0;
    if (!G.length) {
      this.zust = 'gelandet'; this.w = 0; this.y = P[2] - FUSS_Y; const sprit = Math.round(this.sprit / 10), plus = 50 * P[3] + sprit; this.punkte += plus; this.meldung = ['GELANDET!', `Platz ×${P[3]}: ${50 * P[3]}   Treibstoff: ${sprit}`, GRUEN]; if (laut) { T.spiele('aufsetzen', .8); T.musik('m_gelandet'); this.a.zucken(25); if (this.punkte >= this.extra) { this.extra += 1000; this.faehren++; this.meldung[1] += '   + 1 Fähre'; } }
      for (let i = 0; i < 26; i++) { const d = i % 2 ? 1 : -1; this.teile.push({ art: 'staub', x: this.x + d * Z(8, 24), y: P[2], vx: d * Z(15, 70), vy: Z(-10, 0), g: 4, t: 0, l: Z(.7, 1.8), r: Z(3, 8) }); }
    } else {
      this.zust = 'zerschellt'; this.meldung = ['BRUCHLANDUNG', G.join(', '), ROT]; if (laut) { T.spiele('absturz', 1); this.a.zucken(180); } this.knall = [this.x, this.y]; for (let i = 0; i < 34; i++) { const w = Z(-Math.PI, 0), v = Z(25, 150); this.teile.push({ art: 'truemmer', x: this.x, y: this.y - 4, vx: Math.cos(w) * v + this.vx * .4, vy: Math.sin(w) * v, g: this.s.g * 5, w: Z(0, 6), d: Z(-9, 9), t: 0, l: Z(2, 3.8), r: Z(1.5, 6), f: ['#c9a34a', '#d8d8dc', '#77787f', '#4b4c55'][i % 4] }); }
      for (let i = 0; i < 30; i++) this.teile.push({ art: 'staub', x: this.x, y: this.y + 10, vx: Z(-70, 70), vy: Z(-50, -5), g: 9, t: 0, l: Z(1.2, 3), r: Z(6, 16) });
    }
    this.vx = this.vy = 0;
  }
  // ---- Bild
  // Tiefe Plaetze: Tafel ueber dem Platz, sonst verdeckt sie die Anzeigeleiste.
  // Dunkle Tafel mit farbigem Rand: auf hellem Mondboden war die Schrift allein kaum zu lesen
  tafel(g, a, s, x, y, gr, f) { const b = gr * 1.55, h = gr * 1.12; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = f; g.fillStyle = '#0b0d14'; g.beginPath(); g.rect(x - b / 2, y - h / 2, b, h); g.stroke(); g.fill(); a.text(s, x, y + gr * .03, gr, f, 'center', false); }
  male(g, dt, vor) {
    const a = this.a, z = this.zoom, m = F * z, X = x => (x - this.cx) * m + B / 2, Y = y => (y - this.cy) * m + H / 2, bild = a.bilder; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bild.mondhimmel, (1200 - B) / 2, 0, B, H, 0, 0, B, H);
    // Das Land laeuft rund: was am einen Rand liegt, ist hinter dem anderen noch einmal zu sehen (Bild -120..1120)
    const V = [0]; if (this.cx - B / 2 / m < 60) V.push(-1000); if (this.cx + B / 2 / m > 940) V.push(1000); const e = 118; g.drawImage(bild.erdkugel, B / 2 + 175 - (this.cx - 500) * .03, 128 - (this.cy - 375) * .05, e, e);
    const fz = (1 + (z - 1) * .28) * .9 * B / 960, fw = 1200 * fz; g.drawImage(this.fern, B / 2 - fw / 2 - (this.cx - 500) * .13, 398 - (this.cy - 375) * .5 - 356 * fz, fw, 720 * fz);
    const L = bild[Spiel.bilder[5 + this.nr]]; g.drawImage(L, X(-120), Y(this.L.oben), 1240 * m, (750 - this.L.oben) * m);
    for (const v of V) for (const p of this.L.plaetze) { const x = X((p[0] + p[1]) / 2 + v), y = Y(p[2]), pu = .55 + .45 * Math.sin((this.zeit ?? 0) * 4 + p[3]); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .25 + .35 * pu; g.fillStyle = FARBE[p[3]]; for (const q of [p[0], p[1]]) { g.beginPath(); g.arc(X(q + v) + (q === p[0] ? 2 : -2) * m, Y(p[2] - 7), 5 * z, 0, 7); g.fill(); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; if (!vor) { const gr = 32 + 6 * z, u = y + 34 * z ** .5 + 10, tief = u + gr * .6 > 618; if (tief) g.globalAlpha = klemm((Math.hypot(this.x - (p[0] + p[1]) / 2, this.y - p[2]) - 60) / 60, 0, 1); this.tafel(g, a, '×' + p[3], x, tief ? y - 34 * z ** .5 - 10 : u, gr, FARBE[p[3]]); g.globalAlpha = 1; } }
    for (const v of V) for (const q of this.teile) if (q.art === 'staub') { const u = q.t / q.l, r = q.r * (1 + u * 2.2) * m; g.globalAlpha = .28 * (1 - u); g.fillStyle = '#b9b3a6'; g.beginPath(); g.arc(X(q.x + v), Y(q.y), r, 0, 7); g.fill(); } g.globalAlpha = 1;
    if (this.zust !== 'zerschellt') {
      for (const v of V) { if (this.schub) this.flamme(g, x => X(x + v), Y, m); a.figur('faehre', Math.round((klemm(this.w, -90, 90) + 90) / 1.5), X(this.x + v), Y(this.y) - GR * m * (1.4 - .4 * (z - 1) - 1) * .3, GR * m * (1.4 - .4 * (z - 1))); }      // von weitem etwas groesser gezeichnet
    } else { const i = this.t / 1.3 * 20; for (const v of V) for (const q of this.teile) if (q.art === 'truemmer') { g.save(); g.translate(X(q.x + v), Y(q.y)); g.rotate(q.w); g.globalAlpha = klemm((q.l - q.t) * 2, 0, 1); g.fillStyle = q.f; g.fillRect(-q.r * m / 2, -q.r * m / 4, q.r * m, q.r * m / 2); g.restore(); } if (i < 20) { g.globalCompositeOperation = 'lighter'; const gr = 150 * m; for (const v of V) a.figur('knall', i, X(this.knall[0] + v), Y(this.knall[1]) - 8 * m, gr); g.globalCompositeOperation = 'source-over'; } }
    if (!vor) this.anzeige(g, a);
  }
  flamme(g, X, Y, m) {
    const [x, y] = this.punktAn(0, 9), l = Z(24, 34) * m; g.save(); g.translate(X(x), Y(y)); g.rotate(this.w * R); g.globalCompositeOperation = 'lighter'; for (const [b, k, f] of [[8, 1, '#ff6a1e'], [5.4, .72, '#ffc04a'], [2.8, .45, '#e8f2ff']]) { const v = g.createLinearGradient(0, 0, 0, l * k); v.addColorStop(0, f); v.addColorStop(1, f + '00'); g.fillStyle = v; g.beginPath(); g.moveTo(-b * m * .35, 0); g.quadraticCurveTo(-b * m, l * k * .35, 0, l * k); g.quadraticCurveTo(b * m, l * k * .35, b * m * .35, 0); g.fill(); } g.restore();
    const h = this.hoehe; if (h < 110) { const bx = X(this.x - Math.tan(klemm(this.w, -40, 40) * R) * h), by = Y(this.boden(this.x)), r = 60 * m, v = g.createRadialGradient(bx, by, 0, bx, by, r); v.addColorStop(0, `rgba(255,170,80,${.42 * (1 - h / 110)})`); v.addColorStop(1, 'rgba(255,120,40,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = v; g.fillRect(bx - r, by - r, 2 * r, 2 * r); g.globalCompositeOperation = 'source-over'; }
  }
  anzeige(g, a) {
    const s = this.s; a.text('PUNKTE', 48, 40, 24, BLASS, 'left'); a.text(punkte(this.punkte), 48, 76, 48, WEISS, 'left'); a.text('LEVEL ' + this.level, B / 2, 40, 28, TUERKIS); for (let i = 0; i < Math.min(6, this.faehren); i++) a.figur('faehre', 60, B / 2 + (i - (Math.min(6, this.faehren) - 1) / 2) * 44, 80, 44);
    a.text('TREIBSTOFF', B - 48, 40, 24, BLASS, 'right'); const v = this.sprit / 1000, leer = v < .2; g.fillStyle = '#0b1030cc'; g.fillRect(B - 268, 60, 220, 30); g.fillStyle = leer ? (this.zeit % .5 < .3 ? ROT : '#7a2a26') : v < .4 ? GELB : GRUEN; g.fillRect(B - 265, 63, 214 * v, 24); g.strokeStyle = BLASS; g.lineWidth = 3; g.strokeRect(B - 268, 60, 220, 30);
    if (this.zust === 'fliegt') { const W = [['HÖHE', Math.max(0, Math.round(this.hoehe)), true], ['FALLEN', Math.max(0, Math.round(this.vy)), this.vy <= s.fall], ['SEITLICH', Math.round(Math.abs(this.vx)), Math.abs(this.vx) <= s.seite], ['NEIGUNG', Math.round(Math.abs(this.w)) + '°', Math.abs(this.w) <= s.neig]]; W.forEach(([n, w, gut], i) => { const x = B / 2 + (i - 1.5) * 212; g.fillStyle = '#080c22b0'; g.fillRect(x - 94, H - 92, 188, 62); a.text(n, x - 84, H - 61, 23, BLASS, 'left', false); a.text(String(w), x + 86, H - 60, 40, i === 0 ? WEISS : gut ? GRUEN : ROT, 'right', false); }); }
    if (this.start > 0 && this.level > 0 && this.zust === 'fliegt') { a.text('LEVEL ' + this.level, B / 2, 300, 84, GELB); a.text('Lande weich auf einem der drei Plätze', B / 2, 372, 36, WEISS); }
    if (this.meldung && this.t > .35 && !this.vorbei) { g.fillStyle = '#04061499'; g.fillRect(0, 470, B, 170); a.text(this.meldung[0], B / 2, 524, 76, this.meldung[2]); a.text(this.meldung[1], B / 2, 596, 36, WEISS); }
  }
  schriftzug(a, x, y) { const c = a.g; c.font = '112px Schirm'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 16; c.strokeStyle = '#101a4a'; c.strokeText('MONDLANDUNG', x, y); const v = c.createLinearGradient(0, y - 45, 0, y + 45); v.addColorStop(0, '#ffffff'); v.addColorStop(.48, '#b9c6ff'); v.addColorStop(.52, '#6f7fd0'); v.addColorStop(1, '#e9ecff'); c.fillStyle = v; c.fillText('MONDLANDUNG', x, y); }
}
