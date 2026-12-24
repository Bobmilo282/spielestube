// Dartpfeil aus Spitze, Griff, Schaft und Flügeln. Spitze im Ursprung, Pfeil zeigt nach -z, Flügel nach +z. Meter
import * as THREE from '../lib/three.module.js';
export const WAHL = {
  griff: ['Wolfram', 'Messing', 'Schwarz', 'Gold', 'Blau'],
  schaft: ['Kurz', 'Mittel', 'Lang'],
  farbe: ['Schwarz', 'Weiß', 'Rot', 'Grün', 'Blau', 'Silber'],
  form: ['Standard', 'Schmal', 'Birne', 'Drachen'],
  muster: ['Blitz', 'Schwarz-Rot-Gold', 'Karo', 'Streifen', 'Stern', 'Rot', 'Weiß', 'Gelb'],
  gewicht: [18, 20, 22, 24, 26],
};
export const ICH = { griff: 0, schaft: 1, farbe: 0, form: 0, muster: 0, gewicht: 2 }, GEGNER = { griff: 3, schaft: 1, farbe: 1, form: 0, muster: 2, gewicht: 2 };
const METALL = [[0x8f9499, .30], [0xc79a45, .28], [0x26282b, .38], [0xe0aa3a, .22], [0x2c5fae, .28]], FARBEN = [0x141516, 0xeeeeea, 0xc2202a, 0x138a4a, 0x1f55c0, 0xb9bdc2];
const LAENGE = [.030, .038, .046];

// Umriss eines Flügels: [Abstand von der Achse, Lage längs (0 vorn, 1 hinten)]
const FORM = [
  [[0, .0], [.005, .02], [.0195, .36], [.0205, .46], [.0205, .93], [.0190, 1], [0, 1]],
  [[0, .0], [.004, .04], [.0125, .42], [.0130, .52], [.0130, .95], [.0120, 1], [0, 1]],
  [[0, .0], [.006, .05], [.0150, .30], [.0185, .50], [.0185, .66], [.0140, .85], [.0060, .97], [0, 1]],
  [[0, .0], [.0195, .42], [.0200, .46], [0, 1]],
];
function bild(nr) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d'); g.scale(2, 2); const voll = f => { g.fillStyle = f; g.fillRect(0, 0, 128, 256); };
  if (nr === 0) {
    const v = g.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, '#0c5a30'); v.addColorStop(1, '#04281a'); voll(v); g.fillStyle = '#ffe14a'; g.shadowColor = '#fff6c0'; g.shadowBlur = 14;
    g.beginPath(); for (const [a, b] of [[84, 24], [34, 138], [66, 138], [40, 236], [112, 108], [76, 108], [106, 24]]) g.lineTo(a, b); g.fill();
  } else if (nr === 1) { ['#111', '#c8102e', '#ffcc00'].forEach((f, i) => { g.fillStyle = f; g.fillRect(0, i * 86, 128, 86); }); }
  else if (nr === 2) { voll('#f4f4f0'); g.fillStyle = '#1b4fb5'; for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) g.fillRect(i * 32, j * 32, 32, 32); }
  else if (nr === 3) { voll('#f4f4f0'); g.fillStyle = '#d0202c'; for (let j = -4; j < 9; j++) { g.beginPath(); g.moveTo(0, j * 52 + 60); g.lineTo(128, j * 52); g.lineTo(128, j * 52 + 26); g.lineTo(0, j * 52 + 86); g.fill(); } }
  else if (nr === 4) { voll('#1c2f7a'); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 20 : 48, a = i * Math.PI / 5 - Math.PI / 2; g.lineTo(66 + r * Math.cos(a), 146 + r * Math.sin(a)); } g.fill(); }
  else voll(['#c81d28', '#f2f2ee', '#f5c211'][nr - 5]);
  // Glanz, dunkler Knick an der Achse, heller Rand: wie eine bedruckte Folie
  g.shadowBlur = 0; let v = g.createLinearGradient(0, 0, 128, 90); v.addColorStop(0, 'rgba(255,255,255,0)'); v.addColorStop(.45, 'rgba(255,255,255,.34)'); v.addColorStop(.6, 'rgba(255,255,255,.05)'); v.addColorStop(1, 'rgba(0,0,0,.18)'); g.fillStyle = v; g.fillRect(0, 0, 128, 256);
  v = g.createLinearGradient(0, 0, 22, 0); v.addColorStop(0, 'rgba(0,0,0,.65)'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, 0, 22, 256); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3; g.strokeRect(-6, 14, 129, 238);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function drehteil(P, m, seg = 32) { const g = new THREE.LatheGeometry(P.map(([r, z]) => new THREE.Vector2(r, z)), seg); g.rotateX(Math.PI / 2); return new THREE.Mesh(g, m); }

/** Pfeil bauen; liefert { g: Gruppe, schatten: Gruppe, laenge } */
export function bauePfeil(w) {
  const g = new THREE.Group(), [mf, mr] = METALL[w.griff], stahl = new THREE.MeshStandardMaterial({ color: 0xc9cdd1, metalness: 1, roughness: .22 }), metall = new THREE.MeshStandardMaterial({ color: mf, metalness: 1, roughness: mr }), rille = new THREE.MeshStandardMaterial({ color: new THREE.Color(mf).multiplyScalar(.42), metalness: 1, roughness: .55 });
  const schaft = new THREE.MeshStandardMaterial({ color: FARBEN[w.farbe], metalness: w.farbe === 5 ? 1 : .05, roughness: w.farbe === 5 ? .3 : .42 });
  g.add(drehteil([[0, 0], [.0006, .004], [.0011, .012], [.00115, .034]], stahl, 12));
  // Griff: schwerer = dicker, mit gefrästen Rillen
  const d = .0029 + (WAHL.gewicht[w.gewicht] - 18) * .00009, a = .034, L = .050, P = [[.0012, a], [d * .74, a + .0022], [d, a + .007]]; g.add(drehteil([...P, [d, a + .012]], metall));
  const R = []; for (let i = 0; i < 15; i++) { const z = a + .012 + i * .0019; R.push([d, z], [d, z + .0010], [d * .86, z + .0012], [d * .86, z + .0017]); } g.add(drehteil(R, w.griff === 2 ? metall : rille)); for (let i = 0; i < 15; i++) { const z = a + .012 + i * .0019; g.add(drehteil([[d * 1.004, z], [d * 1.004, z + .0010]], metall, 16)); }
  g.add(drehteil([[d, a + .0405], [d, a + L - .003], [d * .80, a + L], [.0022, a + L]], metall));
  const s0 = a + L, S = LAENGE[w.schaft]; g.add(drehteil([[.0021, s0], [.0026, s0 + .002], [.0026, s0 + .006], [.0019, s0 + .010], [.0021, s0 + S * .6], [.0026, s0 + S - .006], [.0026, s0 + S + .010], [.0014, s0 + S + .013], [0, s0 + S + .013]], schaft, 14));
  const f0 = s0 + S, F = .040, form = new THREE.Shape(FORM[w.form].map(([r, l]) => new THREE.Vector2(r, l * F))), G = new THREE.ShapeGeometry(form), p = G.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[2 * i] = p.getX(i) / .021; uv[2 * i + 1] = 1 - p.getY(i) / F; } G.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); G.rotateX(Math.PI / 2);
  const fm = new THREE.MeshStandardMaterial({ map: bild(w.muster), side: THREE.DoubleSide, roughness: .32, metalness: 0, emissive: 0xffffff, emissiveIntensity: .34 }); fm.emissiveMap = fm.map;
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(G, fm); m.position.z = f0; m.rotation.z = i * Math.PI / 2 + Math.PI / 4; g.add(m); }
  // Schatten: derselbe Pfeil flach auf das Brett gedrückt; gleiche Tiefe überall, darum keine doppelten Stellen
  const sm = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .36, side: THREE.DoubleSide, depthFunc: THREE.LessDepth }), schatten = new THREE.Group(); schatten.matrixAutoUpdate = false; schatten.matrix.set(1, 0, .16, 0, 0, 1, -.62, 0, 0, 0, 0, .0009, 0, 0, 0, 1);
  const kopie = new THREE.Group(); for (const m of g.children) { const q = new THREE.Mesh(m.geometry, sm); q.position.copy(m.position); q.rotation.copy(m.rotation); kopie.add(q); } schatten.add(kopie); schatten.visible = false;
  return { g, schatten, kopie, stoffe: [stahl, metall, rille, schaft, fm, sm], laenge: f0 + F, weg() { for (const m of [...g.children, ...kopie.children]) m.geometry.dispose(); fm.map.dispose(); for (const m of this.stoffe) m.dispose(); } };
}
