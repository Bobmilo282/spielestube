// Spielstart als Ablauf der Maschine: Muenze laeuft durch den Pruefer, ihr Schalter laesst das Hauptrelais anziehen, danach stellt sich alles der Reihe nach zurueck.
// Hier steht nur, was wann geschieht. Anzeige und Ton bekommen je eine Sicht auf den Tisch, in der jedes Teil erst zu seiner Zeit umspringt; dadurch gehoeren Bild und Klang zusammen.
import { SCHALTER } from './klanglabor/klang.js';
const Z = (a, b) => a + (b - a) * Math.random();
export class Start {
  // tun: { spiel() setzt den Tisch zurueck, muenze(tempo), kasse(), relais(tempo), bank(), schluss(gekuerzt) }
  constructor(tun) { this.tun = tun; this.t = -1; this.netz = 1; this.kugel = null; }
  get laeuft() { return this.t >= 0; }
  // z = Stand davor. Mitten im Spiel neu begonnen: ohne Muenze, die Maschine stellt sich gleich zurueck
  los(z) {
    if (this.laeuft) return; const tempo = Z(.95, 1.06), schalter = SCHALTER / tempo, r = schalter + Z(.05, .09); this.alt = z; this.mitten = !z.vorbei; this.gestellt = false; this.getan = new Set(); this.kugel = null;
    this.T = { kasse: schalter, relais: r, rad: r + Z(.26, .36), kamera: r + .72, licht: r + Z(.95, 1.1), bank: r + Z(1.2, 1.35), schild: r + Z(1.42, 1.5), kugel: r + Z(1.68, 1.8) }; this.T.fertig = this.T.kugel + .6;
    this.reihe = [...Array(5)].map((_, i) => this.T.licht + i * .13 + Z(-.03, .03)); this.t = this.mitten ? r - .001 : 0; if (this.mitten) this.getan.add('kasse'); else this.tun.muenze(tempo);
  }
  // Der letzte Rest auf einmal: alles steht, die Kugel liegt bereit
  kuerzen() { if (!this.laeuft) return; if (!this.gestellt) { this.gestellt = true; this.tun.spiel(); } this.ende(true); }
  ende(gekuerzt) { this.t = -1; this.netz = 1; this.kugel = null; this.tun.schluss(gekuerzt); }
  schritt(dt) {
    if (!this.laeuft) return; this.t += dt; const t = this.t, T = this.T, dran = (n, f) => { if (t >= T[n] && !this.getan.has(n)) { this.getan.add(n); f(); } };
    dran('kasse', () => this.tun.kasse()); dran('relais', () => { this.gestellt = true; this.tun.spiel(); this.tun.relais(Z(.97, 1.04)); }); dran('bank', () => this.tun.bank());
    // Das Hauptrelais nimmt den Lampen den Strom, der Motor drueckt das Netz; danach kommt eine Lampengruppe nach der anderen zurueck
    this.netz = t < T.relais ? 1 : 1 - .42 * Math.exp(-(t - T.relais) / .12) - (t < T.kugel - .1 ? .035 * (1 + Math.sin(t * 53)) : 0); this.kugel = t >= T.kugel ? Math.max(0, Math.min(1, (t - T.kugel - .04) / .54)) : null; if (t >= T.fertig) this.ende(false);
  }
  lampe(i) { return !this.laeuft || this.t < this.T.relais || this.t >= this.reihe[i % 5] ? 1 : 0; }
  // z -> [Sicht fuer Anzeige und Kopfteil, Sicht fuer den Ton]
  sicht(z) {
    if (!this.laeuft || !this.gestellt) return [z, z]; const t = this.t, T = this.T, a = this.alt, rad = t < T.rad ? a : z, rollt = t >= T.kugel;
    const teile = { rang: rad.rang, loch: rad.loch, meteor: rad.meteor, raffke: rad.raffke, funkOben: (t < T.bank ? a : z).funkOben, schildOben: (t < T.schild ? a : z).schildOben, k: [], er: [], st: [], toene: [] };
    let k = []; if (rollt && z.k.length) { const [qx, qy] = z.k[0], u = this.kugel, w = u * (.35 + .65 * u); k = [[qx, qy + 130 * (1 - w), 0, 0, 0]]; }      // rollt von vorn vor die Abschussstange
    return [{ ...z, ...teile, k, vorbei: false, bereit: true, kugel: rollt ? z.kugel : 0, meldung: rollt ? 'Kugel ' + z.kugel : 'Kugel kommt' }, { ...z, ...teile, vorbei: !this.mitten, bereit: rollt, tilt: false, punkte: a.punkte, bilder: a.bilder, mission: null }];
  }
}
