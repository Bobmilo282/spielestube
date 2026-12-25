// Der Saal: Zuschauer vor der Bühne, wandernde Scheinwerfer, Konfetti, Blitzlichter. Bilder aus Blender (bau/zuschauer.py)
import * as THREE from '../lib/three.module.js';
const SPALTEN = 8, HOCH = 3, BR = .90, HO = 1.35, KONFETTI = 150, z01 = Math.random;
// Reihen: Lage z, Kopfhöhe, Abstand der Leute, Helligkeit; vorn (nahe der Kamera) steht dunkler
const REIHEN = [[3.55, -1.52, .60, .95], [4.45, -1.33, .60, .80], [5.35, -1.13, .56, .60]];
export class Saal {
  constructor(szene, bild) {
    this.g = new THREE.Group(); szene.add(this.g); this.leute = []; this.laune = 0; this.uhr = 0; this.zeit = 0; this.staub = [];
    const G = []; for (let h = 0; h < HOCH; h++) for (let s = 0; s < SPALTEN; s++) { const p = new THREE.PlaneGeometry(BR, HO), u = p.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, (s + u.getX(i)) / SPALTEN, 1 - (h + 1 - u.getY(i)) / HOCH); G.push(p); } this.G = G;
    // Dunkelheit des Saals hinter jeder Reihe, damit der Teppich nicht durchscheint
    const dc = document.createElement('canvas'); dc.width = 4; dc.height = 128; { const q = dc.getContext('2d'), v = q.createLinearGradient(0, 0, 0, 128); v.addColorStop(0, 'rgba(2,8,5,0)'); v.addColorStop(.17, 'rgba(2,8,5,.88)'); v.addColorStop(.3, 'rgba(2,7,4,1)'); q.fillStyle = v; q.fillRect(0, 0, 4, 128); } const dunkel = new THREE.CanvasTexture(dc); this.nacht = [];
    let nr = 0; REIHEN.forEach(([z, y, ab, hell], r) => {
      const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, depthTest: false, color: new THREE.Color(hell, hell, hell) }); bild.then(t => { m.map = t; m.needsUpdate = true; });
      const dk = new THREE.Mesh(new THREE.PlaneGeometry(11, 3), new THREE.MeshBasicMaterial({ map: dunkel, transparent: true, depthWrite: false, depthTest: false })); dk.renderOrder = 29.5 + r; this.g.add(dk); this.nacht.push({ o: dk, y: y - 1.72, z: z - .02 });
      const n = [15, 11, 9][r]; for (let i = 0; i < n; i++) { const o = new THREE.Mesh(G[0], m), art = (nr * 5 + r * 3) % SPALTEN; nr++; o.renderOrder = 30 + r; this.g.add(o); this.leute.push({ o, art, ort: (i - (n - 1) / 2) * ab + (z01() - .5) * .14 + (r % 2) * ab / 2, y: y + (z01() - .5) * .10, z, ph: z01() * 6.3, takt: 7.5 + z01() * 3, mut: z01(), gr: .94 + z01() * .12, h: -1 }); }
    });
    // Lichtkegel der Traverse: weiche, durchscheinende Fächer
    const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'), d = g.createImageData(64, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 64; x++) { const a = 1 - y / 255, q = Math.abs(x - 31.5) / 31.5, i = (y * 64 + x) * 4, v = Math.pow(a, 1.5) * Math.pow(Math.max(0, 1 - q * q), 2) * 255; d.data[i] = v * .72; d.data[i + 1] = v; d.data[i + 2] = v * .80; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c);
    this.kegel = [-5.6, -4.2, -2.8, -1.4, 1.4, 2.8, 4.2, 5.6].map((lage, i) => { const p = new THREE.PlaneGeometry(1, 6.4, 1, 12); p.translate(0, -3.2, 0); const a = p.attributes.position; for (let k = 0; k < a.count; k++) a.setX(k, a.getX(k) * (.14 - a.getY(k) / 6.4 * 1.7)); const o = new THREE.Mesh(p, new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, opacity: .2 })); o.position.set(lage, 3.70, .95); o.renderOrder = 12; this.g.add(o); return { o, i }; });
    // Konfetti und Blitzlichter
    const F = [0xffe14a, 0x35e07a, 0xffffff, 0xd8121f, 0xffb020]; this.zettel = new THREE.InstancedMesh(new THREE.PlaneGeometry(.045, .028), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), KONFETTI); F.forEach((f, i) => { for (let k = i; k < KONFETTI; k += F.length) this.zettel.setColorAt(k, new THREE.Color(f)); }); this.zettel.count = 0; this.zettel.frustumCulled = false; this.zettel.renderOrder = 40; this.g.add(this.zettel);
    const b = document.createElement('canvas'); b.width = b.height = 64; const q = b.getContext('2d'), v = q.createRadialGradient(32, 32, 0, 32, 32, 32); v.addColorStop(0, '#fff'); v.addColorStop(.18, 'rgba(235,255,242,.85)'); v.addColorStop(1, 'rgba(120,255,180,0)'); q.fillStyle = v; q.fillRect(0, 0, 64, 64); const bt = new THREE.CanvasTexture(b);
    this.blitze = Array.from({ length: 6 }, () => { const o = new THREE.Mesh(new THREE.PlaneGeometry(.55, .55), new THREE.MeshBasicMaterial({ map: bt, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, opacity: 0 })); o.renderOrder = 41; this.g.add(o); return o; });
  }
  /** staerke 0..1, Dauer in Sekunden */
  jubel(staerke, dauer) { this.laune = Math.max(this.laune, staerke); this.zeit = Math.max(this.zeit, dauer); }
  konfetti() { this.staub = Array.from({ length: KONFETTI }, () => ({ quer: (z01() - .5) * 6, y: 3.2 + z01() * 2.6, z: 1.4 + z01() * 3.6, v: .75 + z01() * .7, a: z01() * 6, b: z01() * 6, w: 2 + z01() * 5 })); }
  leer() { this.staub = []; this.zettel.count = 0; this.laune = this.zeit = 0; }
  schritt(dt, sicht, hoeher) {
    this.g.visible = sicht; this.uhr += dt; this.zeit = Math.max(0, this.zeit - dt); if (!this.zeit) this.laune = Math.max(0, this.laune - dt * .9); if (!sicht) return; const u = this.uhr, L = this.laune;
    for (const q of this.nacht) q.o.position.set(0, q.y + hoeher + .42, q.z);
    for (const p of this.leute) {
      const an = L > .15 && p.mut < L * 1.15, h = an ? (p.mut < .38 ? 2 : 1) : 0; if (h !== p.h) { p.h = h; p.o.geometry = this.G[h * SPALTEN + p.art]; }
      const s = Math.sin(u * p.takt + p.ph); p.o.position.set(p.ort + Math.sin(u * .6 + p.ph) * .012 + (an ? Math.sin(u * p.takt * .5 + p.ph) * .03 : 0), p.y + hoeher - .225 + (an ? Math.abs(s) * .11 * L : Math.sin(u * 1.1 + p.ph) * .006), p.z); p.o.scale.setScalar(p.gr); p.o.rotation.z = an ? s * .035 : 0;
    }
    for (const { o, i } of this.kegel) { const w = L > .2 ? 1 : .32; o.rotation.z = -Math.sign(o.position.x) * .22 + Math.sin(u * (.35 + 1.5 * L) + i * 1.3) * (.16 + .26 * L); o.material.opacity = (.13 + .20 * L) * (.8 + .2 * Math.sin(u * 2 + i)) * (w + .68); }
    for (const b of this.blitze) { b.material.opacity = Math.max(0, b.material.opacity - dt * 9); if (L > .5 && b.material.opacity <= 0 && z01() < dt * 2.4) { const r = REIHEN[z01() * 3 | 0]; b.position.set((z01() - .5) * 3.6, r[1] + hoeher + .15 + z01() * .3, r[0] + .02); b.material.opacity = .95; } }
    if (this.staub.length) { const m = Saal.m ??= new THREE.Object3D(); let n = 0; for (const s of this.staub) { s.y -= s.v * dt; s.a += s.w * dt; s.b += s.w * .7 * dt; if (s.y < -2.4) continue; m.position.set(s.quer + Math.sin(s.a * .5) * .10, s.y, s.z); m.rotation.set(s.a, s.b, 0); m.updateMatrix(); this.zettel.setMatrixAt(n++, m.matrix); } this.zettel.count = n; this.zettel.instanceMatrix.needsUpdate = true; if (!n) this.staub = []; }
  }
}
