// Kamera fuer Billard: jede Sicht ist ein Punkt auf einer Kugel um einen Blickpunkt (Richtung az, Hoehe el, Abstand d). So faehrt sie um den Tisch herum statt durch ihn hindurch.
import * as THREE from '../lib/three.module.js';
const GRAD = Math.PI / 180, klemm = (v, a, b) => Math.max(a, Math.min(b, v)), dreh = d => { d %= 2 * Math.PI; return d > Math.PI ? d - 2 * Math.PI : d < -Math.PI ? d + 2 * Math.PI : d; };
export class Kamera {
  // welt(x, y, z): Tischpunkt -> Punkt im Raum; rand(): freie Raender des Bildes in Pixeln [links, rechts]
  constructor(kam, welt, rand) { this.kam = kam; this.welt = welt; this.rand = rand; this.b = null; this.art = ''; this.tempo = 3; }
  achsen(az, el) { const C = Math.cos(el), S = Math.sin(el), c = Math.cos(az), s = Math.sin(az); return { vor: new THREE.Vector3(C * c, -S, -C * s), rechts: new THREE.Vector3(s, 0, c), hoch: new THREE.Vector3(S * c, C, -S * s), boden: new THREE.Vector3(c, 0, -s) }; }
  versatz(ob = 0, un = 0) { const [li, re] = this.rand(); return { vx: (li - re) / 2 / innerWidth, vy: (ob - un) / 2 / innerHeight }; }
  // Abstand und Blickpunkt so, dass der Kasten [x0, y0, x1, y1] genau zwischen die Bedienung passt
  fassen(az, elGrad, f, [x0, y0, x1, y1], ob, un) {
    const el = elGrad * GRAD, A = this.achsen(az, el), w = innerWidth, h = innerHeight, [li, re] = this.rand(), tf = Math.tan(f * GRAD / 2), hx = tf * w / h * (w - li - re) / w, hy = tf * (h - ob - un) / h, P = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => this.welt(x, y, .05)), t = this.welt((x0 + x1) / 2, (y0 + y1) / 2, 0), q = new THREE.Vector3(); let d = 3;
    for (let i = 0; i < 14; i++) { let l = 9, r = -9, u = 9, o = -9; for (const p of P) { q.copy(p).sub(t); const z = Math.max(.1, q.dot(A.vor) + d), sx = q.dot(A.rechts) / z, sy = q.dot(A.hoch) / z; l = Math.min(l, sx); r = Math.max(r, sx); u = Math.min(u, sy); o = Math.max(o, sy); } t.addScaledVector(A.rechts, (l + r) / 2 * d * .9).addScaledVector(A.boden, (u + o) / 2 * d * .9 / Math.max(.45, Math.sin(el))); d = klemm(d * Math.max((r - l) / 2 / hx, (o - u) / 2 / hy) ** .9, .5, 14); }
    return { t, az, el, d, f, ...this.versatz(ob, un) };
  }
  // art: Name der Sicht (bei Wechsel sanft anfahren), schnell: wie dicht die Kamera danach folgt
  setze(dt, z, art, schnell) {
    if (!this.b) { this.b = { ...z, t: z.t.clone() }; this.art = art; } else {
      if (art !== this.art) { this.art = art; this.tempo = Math.min(1.4, schnell); } this.tempo = Math.min(schnell, this.tempo + dt * (3 + this.tempo * 2)); const k = 1 - Math.exp(-dt * this.tempo), b = this.b; b.t.lerp(z.t, k); b.az += dreh(z.az - b.az) * k; for (const n of ['el', 'd', 'f', 'vx', 'vy']) b[n] += (z[n] - b[n]) * k;
    }
    const b = this.b, K = this.kam, A = this.achsen(b.az, b.el); K.position.copy(b.t).addScaledVector(A.vor, -b.d); K.up.copy(A.hoch); K.lookAt(b.t); K.fov = b.f; K.aspect = innerWidth / innerHeight; K.setViewOffset(innerWidth, innerHeight, -b.vx * innerWidth, -b.vy * innerHeight, innerWidth, innerHeight); K.updateProjectionMatrix(); K.updateMatrixWorld();
  }
  // Tischpunkt -> Bildschirm
  schirm(p) { const v = p.clone().project(this.kam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }
}
