// Klänge des Dartspiels, alle selbst gerechnet (bau/klang.py)
const NAMEN = { treffer: 4, draht: 2, wurf: 2, ring: 0, wand: 0, boden: 0, zieh: 0, jubel: 2, jubelgross: 0, applaus: 2, oh: 2, spannung: 0, saal: 0 };
// Ansager: klang/ansager/<Wort>.ogg, wird erst beim Rufen geladen. liste.json nennt die vorhandenen Wörter
export class Klang {
  constructor() { this.v = {}; this.an = true; this.saalAn = this.ruferAn = true; this.worte = {}; this.hatRufer = false; fetch('klang/ansager/liste.json').then(r => r.json()).then(l => { for (const w of l) this.worte[w] = null; this.hatRufer = l.length > 0; }).catch(() => {}); const c = new OfflineAudioContext(1, 1, 44100); for (const n in NAMEN) for (let i = 0; i < Math.max(1, NAMEN[n]); i++) fetch(`klang/${n}${NAMEN[n] ? i + 1 : ''}.ogg`).then(r => r.arrayBuffer()).then(b => c.decodeAudioData(b)).then(b => { (this.v[n] ??= []).push(b); if (n === 'saal') this.saal(); }).catch(() => {}); }
  wecken() { if (!this.c) { this.c = new AudioContext(); this.aus = this.c.createGain(); this.aus.gain.value = /[?&]stumm/.test(location.search) || !this.an ? 0 : .9; const k = this.c.createDynamicsCompressor(); k.threshold.value = -9; k.ratio.value = 5; this.aus.connect(k); k.connect(this.c.destination); this.saal(); } else if (this.c.state !== 'running') this.c.resume(); }
  spiele(n, g = 1, tempo = 1) { const V = this.v[n]; if (!this.c || !V?.length) return; const q = this.c.createBufferSource(), v = this.c.createGain(); q.buffer = V[Math.random() * V.length | 0]; q.playbackRate.value = tempo * (.97 + Math.random() * .06); v.gain.value = g; q.connect(v).connect(this.aus); q.start(); }
  saal() { if (!this.c || !this.v.saal || this.raum) return; const q = this.c.createBufferSource(); this.raum = this.c.createGain(); q.buffer = this.v.saal[0]; q.loop = true; this.raum.gain.value = 0; q.connect(this.raum).connect(this.aus); q.start(); this.pegel(); }
  /** Ansager ruft nach s Sekunden; der Saal wird dabei kurz leiser */
  ruf(wort, s = 0, g = 1) {
    if (!this.c || !this.ruferAn || !(wort in this.worte)) return; const wann = this.c.currentTime + s;
    (this.worte[wort] ??= fetch(`klang/ansager/${wort}.ogg`).then(r => r.arrayBuffer()).then(b => this.c.decodeAudioData(b))).then(b => { const q = this.c.createBufferSource(), v = this.c.createGain(); q.buffer = b; v.gain.value = g; q.connect(v).connect(this.aus); this.spricht?.stop(); this.spricht = q; q.onended = () => { if (this.spricht === q) this.spricht = null; }; q.start(Math.max(this.c.currentTime, wann)); }).catch(() => { delete this.worte[wort]; });
  }
  /** Raunen: beim Zielen leiser, sonst lauter */
  pegel(still = false) { this.raum?.gain.setTargetAtTime(this.saalAn ? (still ? .06 : .17) : 0, this.c.currentTime, .5); }
  publikum(n, g) { if (this.saalAn) this.spiele(n, g); }
  schalter(an, saal, rufer = true) { this.an = an; this.saalAn = saal; this.ruferAn = rufer; if (this.aus) this.aus.gain.value = an && !/[?&]stumm/.test(location.search) ? .9 : 0; if (this.c) this.pegel(); }
  halt(ja) { if (this.c) ja ? this.c.suspend() : this.c.resume(); }
}
