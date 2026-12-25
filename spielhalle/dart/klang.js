// Klänge des Dartspiels, selbst gerechnet (bau/klang.py, Publikum bau/publikum.py)
const NAMEN = { treffer: 4, draht: 2, wurf: 2, ring: 0, wand: 0, boden: 0, zieh: 0, jubel: 2, jubelgross: 0, jubel180: 0, applaus: 2, spannung: 3, raunen: 3, stoehn: 3, gemurmel: 0 };
// Ansager: klang/ansager/<Wort>.ogg, wird erst beim Rufen geladen. liste.json nennt die vorhandenen Wörter
export class Klang {
  constructor() { this.v = {}; this.letzt = {}; this.leise = 0; this.an = true; this.saalAn = this.ruferAn = true; this.worte = {}; this.hatRufer = false; fetch('klang/ansager/liste.json').then(r => r.json()).then(l => { for (const w of l) this.worte[w] = null; this.hatRufer = l.length > 0; }).catch(() => {}); const c = new OfflineAudioContext(1, 1, 44100); for (const n in NAMEN) for (let i = 0; i < Math.max(1, NAMEN[n]); i++) fetch(`klang/${n}${NAMEN[n] ? i + 1 : ''}.ogg`).then(r => r.arrayBuffer()).then(b => c.decodeAudioData(b)).then(b => { (this.v[n] ??= []).push(b); }).catch(() => {}); }
  wecken() { if (!this.c) { this.c = new AudioContext(); this.aus = this.c.createGain(); this.aus.gain.value = /[?&]stumm/.test(location.search) || !this.an ? 0 : .9; const k = this.c.createDynamicsCompressor(); k.threshold.value = -9; k.ratio.value = 5; this.menge = this.c.createGain(); this.menge.connect(this.aus); this.aus.connect(k); k.connect(this.c.destination); } else if (this.c.state !== 'running') this.c.resume(); this.pegel(); }
  spiele(n, g = 1, tempo = 1, ziel = this.aus) { const V = this.v[n]; if (!this.c || !V?.length) return; const q = this.c.createBufferSource(), v = this.c.createGain(); let i = Math.random() * V.length | 0; if (V.length > 1 && i === this.letzt[n]) i = (i + 1) % V.length; this.letzt[n] = i; q.buffer = V[i]; // nie zweimal dieselbe Fassung
    q.playbackRate.value = tempo * (.97 + Math.random() * .06); v.gain.value = g; q.connect(v).connect(ziel); q.start(); }
  /** Ansager ruft nach s Sekunden; der Saal wird dabei kurz leiser */
  ruf(wort, s = 0, g = 1, saal = .38) {
    if (!this.c || !this.ruferAn || !(wort in this.worte)) return; const wann = this.c.currentTime + s;
    (this.worte[wort] ??= fetch(`klang/ansager/${wort}.ogg`).then(r => r.arrayBuffer()).then(b => this.c.decodeAudioData(b))).then(b => { const q = this.c.createBufferSource(), v = this.c.createGain(); q.buffer = b; v.gain.value = g; q.connect(v).connect(this.aus); this.spricht?.stop(); this.spricht = q; q.onended = () => { if (this.spricht === q) this.spricht = null; }; const los = Math.max(this.c.currentTime, wann), m = this.menge.gain; q.start(los); m.cancelScheduledValues(0); m.setTargetAtTime(saal, Math.max(0, los - .08), .05); m.setTargetAtTime(1, los + b.duration - .1, .18); }).catch(() => { delete this.worte[wort]; });
  }
  /** Gemurmel im Saal als Schleife, v = Lautstärke 0..1; ohne Angabe bleibt sie, wie sie war */
  pegel(v = this.leise) {
    this.leise = v; if (!this.c) return; const b = this.v.gemurmel?.[0];
    if (!this.saalLauf && b) { const q = this.c.createBufferSource(); q.buffer = b; q.loop = true; this.saalLauf = this.c.createGain(); this.saalLauf.gain.value = 0; q.connect(this.saalLauf).connect(this.menge); q.start(); }
    if (this.saalLauf) { const g = this.saalLauf.gain; g.cancelScheduledValues(0); g.setTargetAtTime(this.saalAn ? v : 0, this.c.currentTime, .45); }
  }
  publikum(n, g) { if (this.saalAn) this.spiele(n, g, 1, this.menge); }
  schalter(an, saal, rufer = true) { this.an = an; this.saalAn = saal; this.ruferAn = rufer; if (this.aus) this.aus.gain.value = an && !/[?&]stumm/.test(location.search) ? .9 : 0; this.pegel(); }
  halt(ja) { if (this.c) ja ? this.c.suspend() : this.c.resume(); }
}
