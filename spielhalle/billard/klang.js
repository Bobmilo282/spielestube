// Klang des Billardzimmers: nur Queue, Kugeln, Bande, Tasche und Rollen, dazu der Raumhall. Nichts Elektrisches, in Ruhe ist es ganz still.
const SR = 48000;
export class Klang {
  constructor(datei = 'klaenge.bin') { this.v = {}; this.zahl = {}; this.lauf = {}; this.lade(datei).catch(e => { this.fehler = e.message; }); }
  async lade(datei) {
    const b = await (await fetch(datei)).arrayBuffer(), n = new DataView(b).getUint32(0, true), K = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n, c = new OfflineAudioContext(1, 1, SR);
    for (const N of Object.keys(K)) { const [a, l, g, L] = K[N], d = (await c.decodeAudioData(b.slice(o + a, o + a + l))).getChannelData(0); let p = 0; this.v[N] = L.map(m => { const q = new AudioBuffer({ length: m, numberOfChannels: 1, sampleRate: SR }), z = q.getChannelData(0); for (let i = 0; i < m; i++) z[i] = d[p + i] * g; p += m; return q; }); }
    this.fertig = true; this.raum();
  }
  // Der Klang entsteht erst beim ersten Antippen, vorher erlaubt der Browser keinen
  wecken(c) {
    if (this.c) { if (this.c.state !== 'running' && !this.angehalten) this.c.resume(); return; } c = this.c = c ?? new AudioContext({ sampleRate: SR, latencyHint: 'interactive' }); const G = g => { const x = c.createGain(); x.gain.value = g; return x; };
    this.aus = G(.8); const k = c.createDynamicsCompressor(); k.threshold.value = -10; k.ratio.value = 5; k.attack.value = .003; k.release.value = .14; this.aus.connect(k); this.ende = k; this.stumm = G(/[?&]stumm/.test(location.search) ? 0 : 1); k.connect(this.stumm); this.stumm.connect(c.destination); this.hall = c.createConvolver(); this.hall.normalize = false; this.hall.connect(this.aus); const nass = G(.30); nass.connect(this.hall); this.ein = G(1); this.ein.connect(this.aus); this.ein.connect(nass); this.raum();
  }
  raum() { if (!this.c || !this.fertig || this.bereit) return; const [a, b] = this.v.hall, h = this.c.createBuffer(2, a.length, SR); h.copyToChannel(a.getChannelData(0), 0); h.copyToChannel(b.getChannelData(0), 1); this.hall.buffer = h; this.bereit = true; }
  spiele(n, g = 1, pan = 0, tempo = 1) {
    const V = this.v[n], c = this.c; if (!this.bereit || !V) return; let i = Math.random() * V.length | 0; if (V.length > 1 && i === this.zahl[n]) i = (i + 1) % V.length; this.zahl[n] = i; const q = c.createBufferSource(), v = c.createGain(), p = c.createStereoPanner(); q.buffer = V[i]; q.playbackRate.value = tempo; v.gain.value = g; p.pan.value = pan; q.connect(v).connect(p).connect(this.ein); q.start(); this.gespielt = (this.gespielt ?? 0) + 1;
  }
  // Rollgeraeusch: laeuft nur, solange Kugeln rollen, danach wird die Quelle ganz beendet
  schleife(n, g) {
    if (!this.bereit) return; let l = this.lauf[n]; const t = this.c.currentTime; if (!l) { if (g <= 0) return; const q = this.c.createBufferSource(), v = this.c.createGain(); q.buffer = this.v[n][0]; q.loop = true; v.gain.value = 0; q.connect(v).connect(this.ein); q.start(0, Math.random() * q.buffer.duration); l = this.lauf[n] = { q, v, alt: 0 }; }
    if (g <= 0) { l.v.gain.setTargetAtTime(0, t, .06); l.q.stop(t + .6); delete this.lauf[n]; } else if (l.alt !== g) { l.alt = g; l.v.gain.setTargetAtTime(g, t, .03); }
  }
  halt(ja) { this.angehalten = ja; if (this.c) ja ? this.c.suspend() : this.c.resume(); }
}
