// Snake. Regeln aus der bisherigen Fassung der App (spielestube/lib/action/snake.dart): ein Punkt je Frucht, hoechstens zwei Richtungen im Voraus, fuenf Tempostufen, Waende an oder aus.
// Feld 12 Zeilen hoch, je nach Handy 17 bis 21 Spalten breit. Die Schlange gleitet, gerechnet wird Feld fuer Feld. Bilder aus bau/snake_figuren.py
import { B, H, GELB, WEISS, TUERKIS, ROSA, GRUEN, BLASS, punkte } from './automat.js';
const G = 50, NY = 12, NX = Math.floor((B - 60) / G), OX = (B - NX * G) / 2, OY = 95, DICK = 22, PI = Math.PI, klemm = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), Z = (a, b) => a + (b - a) * Math.random();
const TAKT = [.45, .33, .24, .17, .12], RI = { ob: [0, -1], un: [0, 1], li: [-1, 0], re: [1, 0] }, GEGEN = { ob: 'un', un: 'ob', li: 're', re: 'li' }, PFEIL = { arrowleft: 'li', arrowright: 're', arrowup: 'ob', arrowdown: 'un', a: 'li', d: 're', w: 'ob', s: 'un' };
const EILE = 1.8, NACHSICHT = .12, PX = 100, DICHTE = 6;                      // steht eine Wendung an, laeuft das angefangene Feld schneller zu Ende; vor einem Aufprall bleibt ein Augenblick zum Lenken
const nr = (x, y) => y * NX + x, weg = (a, b, n) => { const d = a - b; return d > n / 2 ? d - n : d < -n / 2 ? d + n : d; }, mitte = i => [(i % NX + .5) * G, ((i / NX | 0) + .5) * G];
export class Spiel {
  static bilder = ['snake_kopf', 'snake_haut', 'snake_obst', 'snake_boden', 'snake_mauer_h', 'snake_mauer_v'];
  static knauf = { farbe: 'gruen' };
  static tasten = [{ id: 'b', farbe: 'gelb', gr: 1, y: -250, name: 'LANGSAM' }, { id: 'a', farbe: 'rot', gr: 1.15, y: 180, name: 'OK' }];
  static farben = ['#d9ff9a', '#7dff5a'];
  optionen = [{ id: 'tempo', name: 'Tempo', werte: ['1 langsam', '2', '3', '4', '5 schnell'], start: 0 }, { id: 'waende', name: 'Wände', werte: ['An', 'Aus'], start: 0 }];
  startliste = [['UTE', 40], ['BEN', 30], ['EVA', 20], ['TIM', 12], ['JAN', 6]];
  constructor(a) { this.a = a; this.zeit = 0; this.neig = 0; this.lenkung(); }
  // ---- Lenken: jede Bewegung wird sofort beim Ereignis verarbeitet, nicht erst beim naechsten Bild. So geht auch auf langsamen Handys keine von zwei schnellen Eingaben verloren
  lenkung() {
    const a = this.a, spielt = () => a.zustand === 'spiel' && !this.selbst; this.wisch = new Map(); this.achse = null; this.knr = null;
    // Knueppel: schraeg gehalten zaehlt die staerkere Achse, mit etwas Spiel gegen Zittern
    const lies = () => {
      const { x, y } = a.ein, ax = Math.abs(x), ay = Math.abs(y); if (Math.max(ax, ay) < .3) { this.achse = this.knr = null; return; }
      const quer = this.achse === 'x' ? ay < ax * 1.2 : this.achse === 'y' ? ax > ay * 1.2 : ax >= ay; this.achse = quer ? 'x' : 'y'; const r = quer ? (x < 0 ? 'li' : 're') : y < 0 ? 'ob' : 'un'; if (r !== this.knr) { this.knr = r; if (spielt()) this.lenke(r); }
    };
    // Wischen auf dem Bildschirm: laeuft vor der Bedienung des Automaten, damit die rechte Haelfte keine Taste ausloest
    addEventListener('pointerdown', e => {
      if (!spielt()) return; const r = a.schirm.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      e.preventDefault(); e.stopPropagation(); a.ton.wecken(); this.wisch.set(e.pointerId, { x: e.clientX, y: e.clientY, n: 0 });
    }, { capture: true, passive: false });
    addEventListener('pointermove', e => {
      const f = this.wisch.get(e.pointerId); if (!f) return; e.stopPropagation(); if (!spielt()) return; const weit = klemm(innerHeight * .05, 14, 30), L = e.getCoalescedEvents?.() ?? [];
      for (const p of L.length ? L : [e]) {                                   // ohne abzusetzen weiterwischen geht auch, braucht dann einen deutlicheren Weg
        const dx = p.clientX - f.x, dy = p.clientY - f.y, ax = Math.abs(dx), ay = Math.abs(dy); if (Math.max(ax, ay) < weit * (f.n ? 1.5 : 1)) continue;
        const r = ax > ay ? (dx < 0 ? 'li' : 're') : dy < 0 ? 'ob' : 'un'; if (f.n && r !== f.r && Math.min(ax, ay) > Math.max(ax, ay) * .7) continue; f.x = p.clientX; f.y = p.clientY; if (r !== f.r) { f.r = r; f.n++; this.lenke(r, true); }
      }
    }, { capture: true });
    const los = e => { if (this.wisch.delete(e.pointerId)) e.stopPropagation(); }; addEventListener('pointerup', los, { capture: true }); addEventListener('pointercancel', los, { capture: true });
    for (const n of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'keyup', 'blur']) addEventListener(n, lies);
    addEventListener('keydown', e => { const r = PFEIL[e.key.toLowerCase()]; if (!r || e.repeat) return; this.achse = RI[r][0] ? 'x' : 'y'; this.knr = r; if (spielt()) this.lenke(r); });
  }
  lenke(r, gewischt) {
    if (this.tot || this.fertig || this.vorbei) return; if (gewischt) { this.klang('s_wisch', .16); this.a.zucken(6); }
    if (this.wartet) { if (r === 'li') { this.leib.reverse(); this.ende = this.leib[2] + 1; this.ri = 'li'; } else if (r !== 're') this.wunsch = [r]; this.los(); return; }
    this.pause = 0; const letzte = this.wunsch.length ? this.wunsch[this.wunsch.length - 1] : this.ri; if (r === letzte || r === GEGEN[letzte] || this.wunsch.length > 1) return; this.wunsch.push(r);
  }
  los() { this.wartet = false; this.pause = 0; this.a.beschrifte('a', 'SCHNELL'); }
  // ---- Ablauf
  vorfuehren() { this.beginne({ tempo: 2, waende: 0 }); this.selbst = true; this.los(); this.a.beschrifte('a', 'OK'); }
  beginne(w) {
    const x = NX >> 1, y = NY >> 1; this.stufe = w.tempo; this.waende = w.waende === 0; this.selbst = false; this.leib = [nr(x, y), nr(x - 1, y), nr(x - 2, y)]; this.ende = nr(x - 3, y); this.ri = 're'; this.wunsch = []; this.t = 1; this.wartet = true; this.pause = 0; this.tot = this.fertig = this.vorbei = false; this.tz = 0;
    this.beulen = []; this.funken = []; this.zettel = []; this.gnade = 0; this.anzeigeTempo = 0; this.obstNr = -1; this.maul = null; this.angehalten = false; this.knr = null; this.neig = 0; this.wisch.clear(); this.neuesFutter(); this.futter = nr(x + 5, y); this.a.beschrifte('a', 'START');      // das erste Obst liegt frei sichtbar vor der Schlange
  }
  get punkte() { return this.leib.length - 3 - (this.maul ? 1 : 0); }
  neuesFutter() { const voll = new Set(this.leib), frei = []; for (let i = 0; i < NX * NY; i++) if (!voll.has(i)) frei.push(i); this.futter = frei.length ? frei[Math.random() * frei.length | 0] : -1; this.obstNr = (this.obstNr + 1 + (Math.random() * 3 | 0)) % 4; this.futterT = 0; }
  klang(n, g = 1, x = 0, t = 1) { if (!this.selbst) this.a.ton.spiele(n, g, x, t); }
  // Naechstes Feld in dieser Richtung, -1 = Mauer oder eigener Leib. Das Schwanzende rueckt weiter und zaehlt nicht
  ziel(r) { let x = this.leib[0] % NX + RI[r][0], y = (this.leib[0] / NX | 0) + RI[r][1]; if (x < 0 || y < 0 || x >= NX || y >= NY) { if (this.waende) return -1; x = (x + NX) % NX; y = (y + NY) % NY; } const n = nr(x, y), i = this.leib.indexOf(n); return i >= 0 && i < this.leib.length - 1 ? -1 : n; }
  vorschritt(dt) { this.schritt(dt, { x: 0, y: 0 }, {}); if (this.vorbei || this.leib.length > 34) this.vorfuehren(); }
  // Vorfuehrung: kuerzester Weg zum Futter, sonst dorthin, wo am meisten Platz ist
  steuermann() {
    const voll = new Set(this.leib.slice(0, -1)), nachbar = i => Object.keys(RI).map(r => { const x = i % NX + RI[r][0], y = (i / NX | 0) + RI[r][1]; return x < 0 || y < 0 || x >= NX || y >= NY || voll.has(nr(x, y)) ? null : [r, nr(x, y)]; }).filter(Boolean), S = [this.leib[0]], von = new Map([[this.leib[0], null]]);
    for (let k = 0; k < S.length; k++) { if (S[k] === this.futter) { let i = S[k]; while (von.get(i)[0] !== this.leib[0]) i = von.get(i)[0]; return von.get(i)[1]; } for (const [r, n] of nachbar(S[k])) if (!von.has(n)) { von.set(n, [S[k], r]); S.push(n); } }
    let best = null, gr = -1; for (const [r, n] of nachbar(this.leib[0])) { const M = new Set([n]); for (const i of M) for (const [, m] of nachbar(i)) M.add(m); if (M.size > gr) { gr = M.size; best = r; } } return best;
  }
  schritt(dt, ein, neu) {
    this.zeit += dt; this.futterT += dt; this.anzeigeTempo -= dt; for (const f of this.funken) { f.t += dt; f.vy += 420 * dt; f.x += f.vx * dt; f.y += f.vy * dt; } this.funken = this.funken.filter(f => f.t < f.l); for (const q of this.zettel) q.t += dt; this.zettel = this.zettel.filter(q => q.t < q.l);
    if (this.tot || this.fertig) { this.tz += dt; if (this.fertig && Math.random() < dt * 14) this.spritz(Z(0, NX * G), Z(0, NY * G), ['#ffd23c', '#ff5546', '#63f08d', '#4fe0e6'][Math.random() * 4 | 0], 8); if (this.tz > (this.fertig ? 3.2 : 1.7)) this.vorbei = true; return; }
    if (this.angehalten) { this.angehalten = false; this.a.beschrifte('a', this.wartet ? 'START' : 'SCHNELL'); if (!this.wartet) this.pause = 2.4; }      // nach der Pause erst wieder zurechtfinden
    if (this.wartet) { if (neu.a) { this.los(); this.klang('ok', .4); } return; }
    if (neu.a) this.tempo(1); if (neu.b) this.tempo(-1); if (this.pause > 0) { this.pause -= dt; return; }
    if (this.knr && !this.selbst && !this.wunsch.length && this.knr !== this.ri) this.lenke(this.knr);      // der Knueppel wird noch gehalten: die Richtung gilt weiter
    this.t += dt / TAKT[this.stufe] * (this.wunsch.length && this.t < 1 ? EILE : 1); if (this.maul && this.t > .6) this.friss(); if (this.t >= 1 && !this.fertig) this.feldWeiter(dt);
  }
  tempo(d) { const s = klemm(this.stufe + d, 0, 4); this.anzeigeTempo = 1.6; if (s === this.stufe) return; this.stufe = s; this.a.wahlen.tempo = s; this.a.lager.setze(this.a.art + 'Wahl', this.a.wahlen); this.klang('wahl', .5); }
  // Ein Feld weiter. Der Kopf steht hier genau in der Mitte seines Feldes
  feldWeiter(dt) {
    if (this.selbst) { const r = this.steuermann(); if (r && r !== this.ri) this.wunsch = [r]; }
    const r = this.wunsch.length ? this.wunsch[0] : this.ri, n = this.ziel(r);
    if (n < 0) { this.t = 1; if ((this.gnade += dt) < NACHSICHT && !this.selbst && !this.wunsch.length) return; this.ri = r; this.wunsch = []; this.aus(); return; }
    this.gnade = 0; this.wunsch.shift(); this.ri = r; const frisst = n === this.futter; this.leib.unshift(n); for (const b of this.beulen) b.d++; this.beulen = this.beulen.filter(b => b.d < this.leib.length); this.t = Math.min(this.t - 1, .5);
    if (frisst) { this.ende = -1; this.maul = { n, nr: this.obstNr }; this.neuesFutter(); } else this.ende = this.leib.pop();
  }
  // Der Kopf ist beim Obst angekommen
  friss() {
    const { n, nr: o } = this.maul, [x, y] = mitte(n); this.maul = null; this.futterT = 0; this.beulen.push({ d: 0 }); this.klang('s_biss' + (1 + (Math.random() * 3 | 0)), .7, (x / NX / G - .5) * .7, Z(.95, 1.06)); if (!this.selbst) this.a.zucken(18); this.spritz(x, y, ['#ff6a55', '#ffb24a', '#ff5a78', '#f3ee6a'][o], 12); this.zettel.push({ x, y, t: 0, l: .9 });
    if (this.futter < 0) { this.fertig = true; this.tz = 0; this.klang('s_best', .6); }
  }
  spritz(x, y, f, n) { for (let i = 0; i < n; i++) { const w = Z(0, 2 * PI), v = Z(50, 190); this.funken.push({ x, y, vx: Math.cos(w) * v, vy: Math.sin(w) * v - 80, t: 0, l: Z(.3, .7), f, g: Z(3, 7) }); } }
  aus() { this.tot = true; this.tz = 0; this.klang('s_anstoss', .9); if (!this.selbst) this.a.zucken(180); const [x, y] = mitte(this.leib[0]); this.spritz(x + RI[this.ri][0] * 24, y + RI[this.ri][1] * 24, '#ffe9a8', 14); }
  // ---- Bild
  // Mittellinie der Schlange vom Kopf zum Schwanz in Feldern, an offenen Raendern ohne Sprung weitergezaehlt
  linie() { const L = this.ende >= 0 ? [...this.leib, this.ende] : this.leib; let x = L[0] % NX, y = L[0] / NX | 0; const P = [[x, y]]; for (let i = 1; i < L.length; i++) { x += weg(L[i] % NX, L[i - 1] % NX, NX); y += weg(L[i] / NX | 0, L[i - 1] / NX | 0, NY); P.push([x, y]); } return P; }
  male(g, dt, vor) {
    const a = this.a, b = a.bilder, BR = NX * G, HO = NY * G; if (a.zustand === 'pause' && !this.angehalten) { this.angehalten = true; a.beschrifte('a', 'OK'); } g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#04100b'; g.fillRect(0, 0, B, H);
    const w = this.tot && this.tz < .35 ? (1 - this.tz / .35) * 7 : 0; g.save(); g.translate(OX + w * Math.sin(this.tz * 90), OY + w * Math.cos(this.tz * 77)); g.drawImage(b.snake_boden, 0, 0, NX * PX, NY * PX, 0, 0, BR, HO);
    g.save(); g.beginPath(); g.rect(0, 0, BR, HO); g.clip(); this.obst(g); this.schlange(g); g.restore(); this.rand(g, b, BR, HO);
    for (const f of this.funken) { g.globalAlpha = 1 - f.t / f.l; g.fillStyle = f.f; g.beginPath(); g.arc(f.x, f.y, f.g, 0, 7); g.fill(); } g.globalAlpha = 1; if (!vor) for (const q of this.zettel) { g.globalAlpha = klemm((q.l - q.t) * 3); a.text('+1', klemm(q.x, 40, BR - 40), q.y < 100 ? q.y + 62 + q.t * 40 : q.y - 62 - q.t * 40, 50, GELB); g.globalAlpha = 1; } g.restore();
    if (!vor) this.anzeige(g, a);
  }
  rand(g, b, BR, HO) {
    if (this.waende) { const h = b.snake_mauer_h, v = b.snake_mauer_v, d = DICK, D = d * 2; g.drawImage(v, 0, 0, D, HO * 2, -d, 0, d, HO); g.drawImage(v, D, 0, D, HO * 2, BR, 0, d, HO); g.drawImage(h, 0, 0, (BR + D) * 2, D, -d, -d, BR + D, d); g.drawImage(h, 0, D, (BR + D) * 2, D, -d, HO, BR + D, d); return; }
    g.strokeStyle = TUERKIS; g.lineWidth = 5; g.setLineDash([G * .5, G * .5]); g.lineDashOffset = -this.zeit * 14; g.globalAlpha = .85; g.strokeRect(-3, -3, BR + 6, HO + 6); g.setLineDash([]); g.globalAlpha = 1;      // offener Rand: laufende Striche statt Mauer
  }
  obst(g) {
    const n = this.maul ? this.maul.n : this.futter; if (n < 0) return; const o = this.maul ? this.maul.nr : this.obstNr, [x, y] = mitte(n), k = this.maul ? 1 : klemm(this.futterT / .25), pu = .5 + .5 * Math.sin(this.zeit * 3.6), gr = G * (o === 2 ? 1.62 : 1.36) * k * (1.7 - .7 * k) * (1 + .05 * pu), r = G * (.86 + .14 * pu), v = g.createRadialGradient(x, y, G * .2, x, y, r); v.addColorStop(0, 'rgba(255,240,170,.55)'); v.addColorStop(1, 'rgba(255,230,140,0)'); g.fillStyle = v; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    g.drawImage(this.a.bilder.snake_obst, o * 160, 0, 160, 160, x - gr / 2, y - gr / 2, gr, gr);
  }
  schlange(g) {
    // s = Abstand vom Kopf in Feldern, L = Laenge. Die Linie beginnt am Zielfeld, der Kopf ist noch (1 - t) davon weg
    const P = this.linie(), n = P.length - 1, t = klemm(this.t), L = this.ende >= 0 ? n - 1 : n - 1 + t, b = this.a.bilder, BR = NX * G, HO = NY * G;
    const roh = s => { const u = klemm(s + 1 - t, 0, n), i = Math.min(n - 1, u | 0), f = u - i; return [P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f]; };
    const ort = s => { const w = Math.max(0, Math.min(.32, s, L - s)), a = roh(s - w), c = roh(s), e = roh(s + w); return [((a[0] + 2 * c[0] + e[0]) / 4 + .5) * G, ((a[1] + 2 * c[1] + e[1]) / 4 + .5) * G]; };
    // Gerade Strecken in ganzen Feldern, Kurven, Beulen und die Schwanzspitze in schmalen Scheiben. Q: Ort, Abstand, Breite der Scheibe, Richtung (nur bei geraden Stuecken)
    const Q = [[...ort(0), 0, 2.3 / DICHTE]], gerade = s => { const u = s + 1 - t, i0 = Math.max(0, Math.floor(u - .36)), i1 = Math.ceil(u + 1.36); if (s + 1 > L - 2.4 || i1 > n || this.beulen.some(e => Math.abs(s + .5 - e.d - t + 1) < 1.9)) return false; const dx = P[i0][0] - P[i0 + 1][0], dy = P[i0][1] - P[i0 + 1][1]; for (let i = i0 + 1; i < i1; i++) if (P[i][0] - P[i + 1][0] !== dx || P[i][1] - P[i + 1][1] !== dy) return false; return [Math.atan2(dy, dx)]; };
    for (let s = 1 / DICHTE; s < L - .02;) { const w = gerade(s); if (w) { Q.push([...ort(s + .5), s + .5, 1.12, w[0]]); s += 1; } else { const eng = s > L - 2.4; Q.push([...ort(s), s, (eng ? .92 : 2.3) / DICHTE]); s += 1 / (eng ? DICHTE * 2.5 : DICHTE); } } Q.push([...ort(L), L, .92 / DICHTE]); const N = Q.length - 1;
    // Kopien fuer den offenen Rand
    const V = this.waende ? [[0, 0]] : []; if (!this.waende) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of Q) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } for (let i = Math.floor(-x1 / BR); i <= 1 - Math.floor(x0 / BR); i++) for (let j = Math.floor(-y1 / HO); j <= 1 - Math.floor(y0 / HO); j++) if (x1 + i * BR > -G && x0 + i * BR < BR + G && y1 + j * HO > -G && y0 + j * HO < HO + G) V.push([i * BR, j * HO]); }
    const da = (x, y) => x > -G && x < BR + G && y > -G && y < HO + G, m = g.getTransform();
    for (const [vx, vy] of V) { g.save(); g.translate(vx + 5, vy + 8); g.strokeStyle = 'rgba(0,0,0,.42)'; g.lineWidth = G * .7; g.lineCap = g.lineJoin = 'round'; g.beginPath(); Q.forEach(([x, y, s], i) => { if (!i) g.moveTo(x, y); else if (s < L - .7) g.lineTo(x, y); }); g.stroke(); g.restore(); }
    // Leib: schmale Scheiben der gerechneten Schuppenhaut, vom Schwanz zum Kopf uebereinandergelegt; hinten laeuft er spitz zu, Geschlucktes wandert als Beule mit
    for (let i = N; i >= 0; i--) {
      const [x, y, s, br, fest] = Q[i], q = Q[Math.max(0, i - 1)], z = Q[Math.min(N, i + 1)], w = fest ?? Math.atan2(q[1] - z[1], q[0] - z[0]), c = Math.cos(w), d = Math.sin(w); let r = .16 + .84 * Math.sin(klemm((L - s) / 2.4) * PI / 2); const qb = br * PX; for (const e of this.beulen) { const k = s - e.d - t + 1; r += .24 * Math.exp(-k * k * 3.2) * Math.min(1, L - s); }
      const h = G * r, sx = 3 * PX - s % 1 * PX - qb / 2; for (const [vx, vy] of V) if (da(x + vx, y + vy)) { g.setTransform(m.a * c, m.a * d, -m.a * d, m.a * c, m.e + (x + vx) * m.a, m.f + (y + vy) * m.a); g.drawImage(b.snake_haut, sx, 0, qb, PX, -br * G / 2, -h / 2, br * G, h); }
    }
    // Kopf: neigt sich schon, sobald gelenkt wird
    const [hx, hy] = Q[0], q = ort(Math.min(.5, L)); let w = Math.atan2(hy - q[1], hx - q[0]), neig = 0; const wu = this.wunsch[0]; if (wu) { const z = Math.atan2(RI[wu][1], RI[wu][0]); neig = klemm(Math.atan2(Math.sin(z - w), Math.cos(z - w)), -.6, .6); } this.neig += (neig - this.neig) * .5; w += this.neig;
    const fn = this.maul ? this.maul.n : this.futter, nah = fn < 0 ? 9 : Math.hypot(hx - mitte(fn)[0], hy - mitte(fn)[1]) / G, gr = G * 1.98 * (1 + .13 * klemm(2 - nah)), zunge = !this.tot && (this.zeit % 2.3 < .5 || (nah < 2.2 && nah > .8));
    for (const [vx, vy] of V) if (da(hx + vx, hy + vy)) {
      g.setTransform(m); g.translate(hx + vx, hy + vy); g.rotate(w); if (zunge) { const l = G * (.80 + .22 * Math.abs(Math.sin(this.zeit * 13))), k = Math.sin(this.zeit * 21) * 3; g.strokeStyle = '#ff3b4a'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(G * .4, 0); g.lineTo(l, k); g.lineTo(l + 10, k - 7); g.moveTo(l, k); g.lineTo(l + 10, k + 7); g.stroke(); }
      g.drawImage(b.snake_kopf, this.tot ? 200 : 0, 0, 200, 200, -gr / 2, -gr / 2, gr, gr);
    }
    g.setTransform(m); if (this.tot) for (let i = 0; i < 5; i++) { const u = this.tz * 3.4 + i * PI * .4; this.stern(g, hx + Math.cos(u) * 40, hy - 12 + Math.sin(u) * 20, 10); }
  }
  stern(g, x, y, r) { g.fillStyle = GELB; g.beginPath(); for (let i = 0; i < 10; i++) { const w = i * PI / 5 - PI / 2, q = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(w) * q, y + Math.sin(w) * q); } g.fill(); }
  anzeige(g, a) {
    const y = 42, x = 62, auf = this.anzeigeTempo > 0; a.text('PUNKTE', x, y + 2, 28, BLASS, 'left'); a.text(punkte(this.punkte), x + 122, y, 54, WEISS, 'left'); a.text('TEMPO', B / 2 - 92, y + 2, 28, auf ? GELB : BLASS); for (let i = 0; i < 5; i++) { const h = 14 + i * 5; g.fillStyle = i <= this.stufe ? (auf ? GELB : GRUEN) : '#23402f'; g.fillRect(B / 2 - 26 + i * 24, y + 17 - h, 17, h); }
    const re = Math.max(a.liste?.[0]?.[1] ?? 0, this.punkte), s = punkte(re); a.text(s, B - x, y, 54, this.punkte && this.punkte >= re ? GELB : WEISS, 'right'); g.font = '54px Schirm'; a.text('REKORD', B - x - g.measureText(s).width - 16, y + 2, 28, BLASS, 'right');
    if (this.wartet) {
      const u = B / 2 - 400, v = 462; a.text('FRISS DAS OBST!', B / 2, 210, 78, GELB); g.fillStyle = '#03100ae0'; g.beginPath(); if (g.roundRect) g.roundRect(u, v, 800, 200, 18); else g.rect(u, v, 800, 200); g.fill(); g.strokeStyle = GRUEN; g.lineWidth = 3; g.stroke();
      a.text('Lenke mit dem Knüppel', B / 2, v + 48, 44, WEISS); a.text('oder wische auf dem Bild', B / 2, v + 100, 44, WEISS); a.text(this.waende ? 'Vorsicht vor Mauer und eigenem Schwanz' : 'Ohne Wände: drüben kommst du wieder heraus', B / 2, v + 156, 34, TUERKIS);
    } else if (this.pause > 0) { a.text('GLEICH GEHT ES WEITER', B / 2, 200, 60, GELB); a.text(String(Math.ceil(this.pause / .8)), B / 2, 290, 100, WEISS); }
    if (this.fertig) { if (!this.vorbei) a.text('ALLES GEFRESSEN!', B / 2, 330, 90, GELB); } else if (this.tot && this.tz > .5 && !this.vorbei) a.text('AUTSCH!', B / 2, 200, 96, ROSA);
  }
  schriftzug(a, x, y) { const c = a.g; c.font = '120px Schirm'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 16; c.strokeStyle = '#07361a'; c.strokeText('SNAKE', x, y); const v = c.createLinearGradient(0, y - 48, 0, y + 48); v.addColorStop(0, '#f6ffb0'); v.addColorStop(.5, '#8df04a'); v.addColorStop(.54, '#1f9a3e'); v.addColorStop(1, '#c8ff7a'); c.fillStyle = v; c.fillText('SNAKE', x, y); }
}
