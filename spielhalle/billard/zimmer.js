// Was um den Tisch herum steht: Waende und Lampen (nur aus Augenhoehe zu sehen), dazu die Oma und die Verlaengerung fuers Queue
import * as THREE from '../lib/three.module.js';
const bildflaeche = (b, h, f) => { const c = document.createElement('canvas'); c.width = b; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
export function zimmer(szene, L, SN) {
  // Wand: unten Holztaefelung, oben dunkle Tapete, das Lampenlicht reicht nur bis auf halbe Hoehe
  const wand = bildflaeche(1024, 256, g => {
    g.fillStyle = '#241512'; g.fillRect(0, 0, 1024, 256); for (let x = 0; x < 1024; x += 32) { g.fillStyle = x / 32 % 2 ? '#291815' : '#211311'; g.fillRect(x, 0, 32, 140); } g.fillStyle = '#2c170c'; g.fillRect(0, 140, 1024, 116); for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '80,42,20' : '10,4,2'},${Math.random() * .22})`; g.fillRect(Math.random() * 1024, 142 + Math.random() * 100, 1 + Math.random() * 2, 12 + Math.random() * 60); }
    for (let x = 0; x < 1024; x += 128) { g.strokeStyle = '#140a05'; g.lineWidth = 4; g.strokeRect(x + 14, 160, 100, 74); g.strokeStyle = '#4a2a15'; g.lineWidth = 1.5; g.strokeRect(x + 17, 163, 94, 68); } g.fillStyle = '#4b2c17'; g.fillRect(0, 138, 1024, 5); g.fillStyle = '#120905'; g.fillRect(0, 143, 1024, 3); g.fillStyle = '#150b06'; g.fillRect(0, 244, 1024, 12);
    for (const [x, b, h] of [[150, 96, 62], [470, 70, 84], [800, 110, 66]]) { g.fillStyle = '#5a3c1c'; g.fillRect(x, 40, b, h); g.fillStyle = '#0d1512'; g.fillRect(x + 6, 46, b - 12, h - 12); const v = g.createLinearGradient(x, 46, x, 40 + h); v.addColorStop(0, '#2b3a35'); v.addColorStop(.55, '#38402c'); v.addColorStop(1, '#171d12'); g.fillStyle = v; g.fillRect(x + 8, 48, b - 16, h - 16); }
    const v = g.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, 'rgba(0,0,0,.72)'); v.addColorStop(.5, 'rgba(0,0,0,.12)'); v.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = v; g.fillRect(0, 0, 1024, 256);
  }), m = new THREE.MeshBasicMaterial({ map: wand }), H = 2.7, y = -.86 + H / 2;
  for (const [b, px, pz, r] of [[8, 0, -3, 0], [8, 0, 3, Math.PI], [6, -4, 0, Math.PI / 2], [6, 4, 0, -Math.PI / 2]]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(b, H), m); w.position.set(px, y, pz); w.rotation.y = r; szene.add(w); }
  const lampen = new THREE.Group(), hl = SN ? 1.15 : .95, schirm = new THREE.MeshBasicMaterial({ color: 0x14301f }), innen = new THREE.MeshBasicMaterial({ color: 0xffe9c4 }), stab = new THREE.MeshBasicMaterial({ color: 0x3a2a14 });
  for (const x of SN ? [-.4, -.2, 0, .2, .4] : [-.32, 0, .32]) { const a = new THREE.Mesh(new THREE.CylinderGeometry(.06, .25, .20, 32, 1, true), schirm), i = new THREE.Mesh(new THREE.CircleGeometry(.235, 32).rotateX(Math.PI / 2), innen), s = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .7, 6), stab); a.position.set(x * L, hl + .1, 0); i.position.set(x * L, hl + .02, 0); s.position.set(x * L, hl + .5, 0); lampen.add(a, i, s); }
  const stange = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, L * .9, 8).rotateZ(Math.PI / 2), stab); stange.position.set(0, hl + .3, 0); lampen.add(stange); szene.add(lampen); return { lampen, hoehe: hl };
}
// Oma: Messingkreuz auf dem Tuch, das Queue liegt in der oberen Gabel, dazu ein Stock bis zum Spieler
export class Oma {
  constructor(szene) {
    const messing = new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: .25, metalness: .9 }), holz = new THREE.MeshStandardMaterial({ color: 0x8a5a2c, roughness: .35 }); this.g = new THREE.Group(); this.kopf = new THREE.Group();
    // Kreuz 9 cm breit, 8 cm hoch, die Staebe kreuzen sich auf halber Hoehe
    for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.0042, .0042, Math.hypot(.09, .08), 10), messing); b.rotation.x = s * Math.atan2(.09, .08); b.position.y = .04; this.kopf.add(b); for (const o of [0, .08]) { const k = new THREE.Mesh(new THREE.SphereGeometry(.0062, 12, 8), messing); k.position.set(0, o || .004, s * .045); this.kopf.add(k); } }
    this.stock = new THREE.Mesh(new THREE.CylinderGeometry(.0105, .0125, 1, 14).rotateZ(-Math.PI / 2).translate(-.5, 0, 0), holz); this.huelse = new THREE.Mesh(new THREE.CylinderGeometry(.0135, .0135, .07, 14).rotateZ(-Math.PI / 2).translate(-.03, 0, 0), messing); this.arm = new THREE.Group(); this.arm.add(this.stock, this.huelse); this.g.add(this.kopf, this.arm); this.g.visible = false; szene.add(this.g);
  }
  // ort: Fusspunkt des Kreuzes, mitte: Hoehe der Queuemitte darueber, winkel: Stossrichtung, seite: Schraege des Stocks, bisRand: Weg bis zur Bande
  lege(ort, mitte, winkel, seite, bisRand) { const kreuz = Math.max(.02, mitte - .0099); this.g.visible = true; this.g.position.copy(ort); this.kopf.rotation.y = winkel; this.kopf.scale.y = kreuz / .04; const ab = kreuz * .62; this.arm.position.y = ab; this.stock.scale.x = bisRand + .35; this.arm.rotation.set(0, winkel + seite, bisRand < 2.6 ? -Math.atan(Math.max(0, .070 - ab) / Math.max(.05, bisRand)) : 0, 'YZX'); }
}
