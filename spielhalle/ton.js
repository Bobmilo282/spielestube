// Laute der Elektrik (Trafo, Lampen, Luefter), Wackelkontakt, Bildroehre. ZIMMER: alte Werte fuer das Billardzimmer (leise = true), dort daempft .35 zusaetzlich
const PEGEL = { trafo: .0095, roehre: .050, luefter: .0095, kontakt: .018, bildan: .19, bildaus: .08, statik: .034 }, ZIMMER = { trafo: .030, roehre: .16, luefter: 0, kontakt: .045 };
// Ton des Automaten: Spielklaenge aus dem Lautsprecher im Holzkasten, Schalter von Knueppel und Tasten, Trafo, Roehre und Wackelkontakte wie beim Flipper
const SR = 48000, Z = (a, b) => a + (b - a) * Math.random();
export class Ton {
  constructor(a, datei = 'klaenge.bin') { this.a = a; this.datei = datei; this.v = {}; this.zahl = {}; this.lauf = {}; this.lade().catch(e => { this.fehler = e.message; }); }
  async lade() {
    const b = await (await fetch(this.datei)).arrayBuffer(), n = new DataView(b).getUint32(0, true), K = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n, c = new OfflineAudioContext(1, 1, SR), N = Object.keys(K);
    await Promise.all([0, 1, 2].map(async w => { for (let i = w; i < N.length; i += 3) { const [a, l, g, L] = K[N[i]], d = (await c.decodeAudioData(b.slice(o + a, o + a + l))).getChannelData(0); let p = 0; this.v[N[i]] = L.map(m => { const q = new AudioBuffer({ length: m, numberOfChannels: 1, sampleRate: SR }), z = q.getChannelData(0); for (let k = 0; k < m; k++) z[k] = d[p + k] * g; p += m; return q; }); } })); this.fertig = true; this.raum();
  }
  wecken() {
    if (this.c) { if (this.c.state !== 'running' && !this.angehalten) this.c.resume(); return; } const c = this.c = new AudioContext({ sampleRate: SR, latencyHint: 'interactive' }), F = (t, f, g = 0, q = .7) => { const b = c.createBiquadFilter(); b.type = t; b.frequency.value = f; b.gain.value = g; b.Q.value = q; return b; }, G = g => { const x = c.createGain(); x.gain.value = g; return x; };
    this.aus = G(/[?&]stumm/.test(location.search) ? 0 : .8); const k = c.createDynamicsCompressor(); k.threshold.value = -10; k.ratio.value = 5; k.attack.value = .003; k.release.value = .14; this.aus.connect(k); k.connect(c.destination); this.hall = c.createConvolver(); this.hall.normalize = false; this.hall.connect(this.aus); this.nass = G(.30); this.nass.connect(this.hall);
    // Lautsprecher: 16-cm-Pappe im geschlossenen Holzkasten unter der Platte
    this.box = G(.62); const kette = [F('highpass', 85, 0, .9), F('peaking', 165, 4.5, 1.3), F('peaking', 430, -2.5, 1), F('peaking', 2600, 3, 1.1), F('lowpass', 7600, 0, .8)]; kette.reduce((p, q) => p.connect(q), this.box).connect(this.aus); kette[kette.length - 1].connect(this.nass); this.blech = G(1); this.blech.connect(this.aus); this.blech.connect(this.nass); this.lied = G(.5); this.lied.connect(this.box); this.raum();
  }
  raum() {
    if (!this.c || !this.fertig || this.strom) return; const [a, b] = this.v.hall, h = this.c.createBuffer(2, a.length, SR), t = this.c.currentTime; h.copyToChannel(a.getChannelData(0), 0); h.copyToChannel(b.getChannelData(0), 1); this.hall.buffer = h; this.netz = this.c.createGain(); this.netz.gain.value = 0; this.netz.connect(this.blech); this.netz.gain.setTargetAtTime(1, t + .1, .4);
    this.strom = { trafo: this.dauer('trafo', PEGEL.trafo, this.netz), roehre: this.dauer('netzlampen', PEGEL.roehre, this.netz), luefter: this.dauer('stellmotor', PEGEL.luefter, this.netz, .62) }; this.kontakt = PEGEL.kontakt; if (this.bildAn) this.roehre(true); this.spiele('relais', .5, 0, 1, this.blech); this.dran = t + Z(4, 10); this.laune = 0;
  }
  dauer(n, g, ziel, tempo = 1) { const q = this.c.createBufferSource(), v = this.c.createGain(), f = this.c.createBiquadFilter(); f.type = 'highshelf'; f.frequency.value = 900; q.buffer = this.v[n][0]; q.loop = true; q.playbackRate.value = tempo; v.gain.value = g; q.connect(f).connect(v).connect(ziel); q.start(0, Math.random() * q.buffer.duration); return { q, v, f, g, tempo }; }
  spiele(n, g = 1, pan = 0, tempo = 1, ziel) {
    const V = this.v[n], c = this.c; if (!c || !V || !this.strom) return null; let i = Math.random() * V.length | 0; if (V.length > 1 && i === this.zahl[n]) i = (i + 1) % V.length; this.zahl[n] = i; const q = c.createBufferSource(), v = c.createGain(), p = c.createStereoPanner(); q.buffer = V[i]; q.playbackRate.value = tempo; v.gain.value = g; p.pan.value = pan; q.connect(v).connect(p).connect(ziel ?? this.box); q.start(); this.gespielt = (this.gespielt ?? 0) + 1; return { q, v };
  }
  // Schleife (Triebwerk, Schild) weich an und aus
  schleife(n, g, tempo = 1) { if (!this.strom) return; let l = this.lauf[n]; if (!l) { if (g <= 0) return; l = this.lauf[n] = this.dauer(n, 0, this.box); l.alt = 0; } if (l.alt !== g) { l.alt = g; l.v.gain.setTargetAtTime(g, this.c.currentTime, g ? .025 : .06); } if (Math.abs(l.tempo - tempo) > .004) { l.tempo = tempo; l.q.playbackRate.setTargetAtTime(tempo, this.c.currentTime, .05); } }
  musik(n) { if (this.l) this.l.v.gain.setTargetAtTime(0, this.c.currentTime, .05); this.l = this.spiele(n, 1, 0, 1, this.lied); }
  stille(pause) { for (const n in this.lauf) this.schleife(n, 0); if (this.l && !pause) { this.l.v.gain.setTargetAtTime(0, this.c.currentTime, .05); this.l = null; } }
  // Bildroehre: beim Einschalten laedt sich die Scheibe auf, danach knistert die Statik kaum hoerbar weiter
  roehre(an) {
    this.bildAn = an; if (!this.strom || !this.v.statik) return; const t = this.c.currentTime; this.spiele(an ? 'bildan' : 'bildaus', an ? PEGEL.bildan : PEGEL.bildaus, 0, Z(.96, 1.04), this.blech); this.statik ??= this.dauer('statik', 0, this.blech);
    const g = this.statik.v.gain; g.cancelScheduledValues(t); g.setTargetAtTime(an ? PEGEL.statik * 2.6 : 0, t, .12); if (an) g.setTargetAtTime(PEGEL.statik, t + .8, 1.6);
  }
  beruehrt() { this.spiele('knistern', PEGEL.kontakt * 1.4, 0, Z(1.1, 1.5), this.blech); }                          // Finger auf der geladenen Scheibe
  schalter(g, pan) { this.spiele('klick', .22 * g * Z(.7, 1.1), pan, Z(1.05, 1.3), this.blech); }
  taste(an, pan) { this.spiele('klick', (an ? .34 : .18) * Z(.8, 1.1), pan, an ? Z(.82, .95) : Z(1.1, 1.25), this.blech); }
  halt(ja) { this.angehalten = ja; if (this.c) ja ? this.c.suspend() : this.c.resume(); }
  bild() {
    if (!this.strom) { this.raum(); return; } const t = this.c.currentTime, s = this.strom; if (this.leise) { this.leise = false; this.netz.gain.setTargetAtTime(.35, t, .3); for (const n in s) { s[n].g = ZIMMER[n]; s[n].v.gain.value = ZIMMER[n]; } this.kontakt = ZIMMER.kontakt; }              // Billardzimmer: nur leises Lampensummen
    if (t > this.laune) { this.laune = t + Z(.3, 1.8); const k = Object.values(s)[Math.random() * 3 | 0]; k.v.gain.setTargetAtTime(k.g * Z(.65, 1.4), t, Z(.1, .7)); k.f.gain.setTargetAtTime(Z(-5, 4), t, Z(.1, .7)); if (k === s.luefter) k.q.playbackRate.setTargetAtTime(k.tempo * Z(.975, 1.02), t, .6); }
    if (t > this.dran) { this.dran = t + (this.kontakt < .03 ? Z(14, 45) : Z(7, 26)); const einmal = () => this.spiele(Math.random() < .55 ? 'knistern' : 'knacken', this.kontakt * Z(.4, 1.1), Z(-.5, .5), Z(.88, 1.14), this.netz); einmal(); if (Math.random() < .3) setTimeout(einmal, Z(120, 700)); }
  }
}
