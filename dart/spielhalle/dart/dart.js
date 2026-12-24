// Dart (Steeldart) auf der WM-Bühne. Regeln in regeln.js, Wurfgefühl in wurf.js, Pfeile in pfeil.js. Bilder aus Blender (bau/)
import * as THREE from '../lib/three.module.js';
import { SPIELE, CRICKET, treffer, feld, kurz, lang, computerwurf } from './regeln.js';
import { STUFEN, NEU, zittern, schwung, auswerten, drahtabstand, streu } from './wurf.js';
import { bauePfeil, WAHL, ICH, GEGNER } from './pfeil.js';
import { Klang } from './klang.js';
import { Saal } from './saal.js';
const $ = id => document.getElementById(id), klemm = (v, a, b) => Math.max(a, Math.min(b, v)), weich = t => t * t * (3 - 2 * t), PRUEFEN = /[?&]pruefen/.test(location.search);
const lager = { hole(k, s) { try { return JSON.parse(localStorage.getItem(k)) ?? s; } catch { return s; } }, setze(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ohne Speicher weiter */ } } };
const W = { spiel: 0, aus: 0, legs: 0, gegner: 1, staerke: 0, stufe: 1, hand: 0, raum: 0, brett: 0, ring: 0, ton: 0, saal: 0, rufer: 0, gesehen: 0, gewohnt: { ...NEU }, rekord: {}, ...lager.hole('dartWahl', {}) }; W.pfeil = { ...ICH, ...W.pfeil }; const merke = () => lager.setze('dartWahl', W);
const ART = [['501', 'x01', { start: 501 }], ['301', 'x01', { start: 301 }], ['701', 'x01', { start: 701 }], ['Cricket', 'cricket'], ['Rund um die Uhr', 'uhr'], ['Shanghai', 'shanghai'], ['Punktejagd', 'jagd'], ['Finish-Training', 'finish']];
const TEXT = ['Von 501 genau auf null.', 'Von 301 genau auf null, schneller vorbei.', 'Von 701 genau auf null, für Ausdauernde.', '20 bis 15 und Bull je dreimal treffen, dann Punkte sammeln.', 'Der Reihe nach 1 bis 20, dann Bull.', 'Sieben Runden: Es zählt nur die Zahl der Runde.', 'Zehn Aufnahmen, alles zählt.', 'Zehn Reste ausmachen, je drei Pfeile.'];
const STAERKE = ['Anfänger', 'Hobby', 'Verein', 'Liga', 'Profi'], BRETT = [['WM', 'wm'], ['Klassisch', 'klassisch'], ['Kneipe', 'kneipe'], ['Blau', 'blau'], ['Holz', 'holz'], ['Kontrast', 'kontrast']], RING = [['Grün', 'gruen'], ['Schwarz', 'schwarz'], ['Rot', 'rot'], ['Blau', 'blau']];
const ton = new Klang(); ton.schalter(!W.ton, !W.saal, !W.rufer);

// ------------------------------------------------------------ Bühne. Meter, Mitte = Bull, Brett bei z = 0, Boden bei y = -1,73, Abwurf bei z = 2,37
const OCHE = 2.37, BODEN = -1.73, R3 = new THREE.WebGLRenderer({ canvas: $('bild'), antialias: true, powerPreference: 'high-performance' }), szene = new THREE.Scene(), kam = new THREE.PerspectiveCamera(30, 1, .05, 40); R3.toneMapping = THREE.NoToneMapping; szene.background = new THREE.Color(0x030504);
const bilder = {}, textur = n => bilder[n] ??= new THREE.TextureLoader().loadAsync(`bilder/${n}.webp`).then(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, R3.capabilities.getMaxAnisotropy()); return t; });
const flaeche = (b, h, x, y, z, ordnung, frei) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshBasicMaterial({ transparent: !!frei, depthWrite: !frei })); m.position.set(x, y, z); m.renderOrder = ordnung; szene.add(m); return m; };
const wandH = 13 * 1985 / 4096, wand = flaeche(13, wandH, 0, BODEN + wandH / 2, -.004, 0), nah = flaeche(1.8, 1.8, 0, 0, -.003, 1), ringBild = flaeche(.70, .70, 0, 0, -.0015, 2, true);
const brett = new THREE.Mesh(new THREE.CircleGeometry(.2284, 96), new THREE.MeshBasicMaterial()); brett.renderOrder = 3; szene.add(brett); { const p = brett.geometry.attributes.position, u = brett.geometry.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / .46 + .5, p.getY(i) / .46 + .5); }
// Boden, Podest mit Abwurflinie und Leuchtkante
const buehne = new THREE.Group(); szene.add(buehne); const rand = new THREE.Mesh(new THREE.PlaneGeometry(16, 9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0a0c0b })); rand.position.set(0, BODEN - .004, 4.5);
const boden = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 5.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial()); boden.position.set(0, BODEN, 2.6);
const podest = new THREE.Mesh(new THREE.PlaneGeometry(1.52, OCHE).rotateX(-Math.PI / 2), boden.material); podest.position.set(0, BODEN + .045, OCHE / 2); { const u = podest.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, .5 + (u.getX(i) - .5) * 1.52 / 4.4, 1 - (1 - u.getY(i)) * OCHE / 5.2); }
const kante = new THREE.Mesh(new THREE.PlaneGeometry(1.52, .045), new THREE.MeshBasicMaterial({ color: 0xdcffe6 })); kante.position.set(0, BODEN + .0225, OCHE + .001); buehne.add(rand, boden, podest, kante);
async function einrichten() {
  const st = W.raum === 0, [a, b, c, d, e] = await Promise.all([textur(st ? 'weit' : 'kneipe_wand'), textur(st ? 'nah' : 'kneipe_wand'), textur('ring_' + RING[W.ring][1]), textur('brett_' + BRETT[W.brett][1]), textur('boden')]);
  for (const [m, t] of [[wand, a], [nah, b], [ringBild, c], [brett, d], [boden, e]]) { m.material.map = t; m.material.needsUpdate = true; } wand.visible = buehne.visible = st;
}
const saal = new Saal(szene, textur('zuschauer'));
// Licht und Spiegelung für die Pfeile
{ const s = new THREE.Scene(), m = (f, k, b, h, x, y, z) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(f).multiplyScalar(k), side: THREE.DoubleSide })); o.position.set(x, y, z); o.lookAt(0, 0, 0); s.add(o); }; s.background = new THREE.Color(0x10201a); m(0xffffff, 9, 2.4, .7, 0, 3, 1.4); m(0xc8ffe0, 3, .8, 2.6, -3, .6, .8); m(0xc8ffe0, 3, .8, 2.6, 3, .6, .8); m(0x2c8a50, 1.6, 6, 2, 0, -2.6, 0); m(0xffffff, 3.4, 4, 1.4, 0, 1.6, 4); const p = new THREE.PMREMGenerator(R3); szene.environment = p.fromScene(s, .02).texture; }
const licht = new THREE.DirectionalLight(0xfff6ea, 1.6); licht.position.set(-.3, 2, 1.8); szene.add(licht, new THREE.HemisphereLight(0xf0fff6, 0x1c4a30, .7));
// Zielring: weiß mit dunklem Rand, auf hellen und dunklen Feldern zu sehen
const ziel = new THREE.Group(); { const m = (a, b, f, o) => { const q = new THREE.Mesh(new THREE.RingGeometry(a, b, 48), new THREE.MeshBasicMaterial({ color: f, transparent: true, opacity: o, depthTest: false })); q.renderOrder = 20; ziel.add(q); }; m(.0098, .0142, 0x000000, .55); m(.0108, .0132, 0xffffff, 1); m(0, .0030, 0x000000, .6); m(0, .0021, 0xffe14a, 1); for (let i = 0; i < 4; i++) { const g = new THREE.PlaneGeometry(.006, .0018); g.translate(.0165, 0, 0); g.rotateZ(i * Math.PI / 2); const q = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false })); q.renderOrder = 21; ziel.add(q); } } ziel.position.z = .002; szene.add(ziel);

// ------------------------------------------------------------ Kamera: blickt immer gerade zur Wand, Ausschnitt wird verschoben
let B = 1, H = 1, ort = null, soll = null, fahrt = null; const rahmen = { feld: null, hand: null };
// d Abstand, h Höhe, p Bildpunkte je Meter auf dem Brett, (fx, fy) Punkt der Wand, der bei (sx, sy) erscheint
function ansicht() {
  const f = rahmen.feld;
  if (fern) { const quer = B > H; return { d: 7.2, h: .1, p: quer ? H / 5.2 : Math.max(B / 4.6, H / 8.2), fx: 0, fy: 0, sx: B / 2, sy: H * (quer ? .47 : .46) }; }
  if (zustand === 'menue' || zustand === 'einlauf') { const quer = B > H, st = W.raum === 0; if (st && !werkstatt) { const p = quer ? H / 5.6 : Math.max(B / 4.4, H / 8.6); return { d: 7.2, h: .1, p, fx: 0, fy: 0, sx: quer ? B * .27 : B / 2, sy: quer ? H * .52 : H * .33 }; } const p = quer ? H / .78 : B / .62; return { d: OCHE, h: 0, p, fx: 0, fy: 0, sx: quer ? B * .25 : B / 2, sy: quer ? H * .42 : Math.min(H * .22, B * .42) }; }
  const p0 = Math.min(f.width, f.height) / .47, z = zoom, a = zielort; return { d: OCHE, h: 0, p: p0 * z, fx: a[0] / 1000 * (1 - 1 / z), fy: a[1] / 1000 * (1 - 1 / z), sx: f.left + f.width / 2, sy: f.top + f.height / 2 };
}
function setzeKamera(dt) {
  soll = ansicht(); if (!ort) ort = { ...soll };
  if (fahrt) { fahrt.t += dt / fahrt.dauer; const k = weich(Math.min(1, fahrt.t)); for (const n in soll) ort[n] = n === 'p' ? Math.exp(Math.log(fahrt.von.p) * (1 - k) + Math.log(soll.p) * k) : fahrt.von[n] * (1 - k) + soll[n] * k; if (fahrt.t >= 1) { const f = fahrt.fertig; fahrt = null; f?.(); } }
  else { const k = 1 - Math.exp(-dt * 7); for (const n in soll) ort[n] += (soll[n] - ort[n]) * k; }
  const o = ort; kam.position.set(0, o.h, o.d); kam.fov = 2 * Math.atan(H / o.p / 2 / o.d) * 180 / Math.PI; kam.aspect = B / H; kam.near = o.d > 4 ? .4 : .05; ort.ox = B / 2 + o.fx * o.p - o.sx; ort.oy = H / 2 - (o.fy - o.h) * o.p - o.sy; kam.setViewOffset(B, H, ort.ox, ort.oy, B, H); kam.updateProjectionMatrix();
}
const fahre = (dauer, fertig) => { fahrt = { t: 0, dauer, von: { ...ort }, fertig }; };
const aufBrett = (sx, sy) => [((sx - B / 2 + ort.ox) / ort.p) * 1000, (ort.h - (sy - H / 2 + ort.oy) / ort.p) * 1000];
const aufSchirm = (x, y) => [B / 2 - ort.ox + x / 1000 * ort.p, H / 2 - ort.oy - (y / 1000 - ort.h) * ort.p];
const HANDWEIT = 1.22, inHand = (sx, sy, weit = HANDWEIT) => { const P = ort.p * ort.d / weit; return new THREE.Vector3((sx - B / 2 + ort.ox) / P, ort.h - (sy - H / 2 + ort.oy) / P, ort.d - weit); };
function groesse() { B = innerWidth; H = innerHeight; R3.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R3.setSize(B, H, false); tafelhoehe(); rahmen.feld = $('feld').getBoundingClientRect(); rahmen.hand = $('hand').getBoundingClientRect(); if (!fahrt) ort = null; }
function tafelhoehe() { const h = $('tv').offsetHeight || 120; document.documentElement.style.setProperty('--tvh', h + 'px'); rahmen.feld = $('feld').getBoundingClientRect(); rahmen.hand = $('hand').getBoundingClientRect(); }
addEventListener('resize', groesse);

// ------------------------------------------------------------ Zustand
let zustand = 'menue', werkstatt = false, spiel = null, zielort = [0, 0], zoom = 1, uhr = 0, handPfeil = null, stecken = [], griff = null, zielen = null, halten = 0, plan = [], dranTempo = 1, blitzt = 0, fehlversuche = 0, fern = false; const fliegen = [];
const UNRUHE = [1.8, 2.1, 2.1, 2.1]; // Schwanken bei „Ruhige Hand“
const nachher = (s, f) => plan.push({ s, f }), zuZweit = () => W.gegner === 2, computer = () => W.gegner === 1, amRechnen = () => computer() && spiel?.dran === 1, NAMEN = () => zuZweit() ? ['Spieler 1', 'Spieler 2'] : ['Du', 'Computer'], ruhig = () => W.hand === 1;
const vorn = new THREE.Vector3(0, 0, 1), richtung = (x, y, z) => new THREE.Quaternion().setFromUnitVectors(vorn, new THREE.Vector3(x, y, z).normalize()), GRIFFLAGE = richtung(.10, -.62, .78);
function neuerPfeil(s) { const p = bauePfeil(s ? GEGNER : W.pfeil); szene.add(p.g, p.schatten); return p; }
function entferne(p) { szene.remove(p.g, p.schatten); p.weg(); }
function handort() { const r = rahmen.hand; return [r.left + r.width / 2, r.top + r.height * (B > H ? .34 : .24)]; }
function inDieHand() { if (handPfeil) entferne(handPfeil); handPfeil = neuerPfeil(spiel.dran); handPfeil.auf = 0; handPfeil.versatz = [0, 0]; }

// ------------------------------------------------------------ Ablauf
function sage(t, s = 3) { const e = $('sage'); e.textContent = t; e.style.opacity = 1; clearTimeout(sage.u); if (s) sage.u = setTimeout(() => { e.style.opacity = 0; }, s * 1000); }
const stille = () => { $('sage').style.opacity = 0; };
function ansage(t, dauer = 1.2, toll = false) { const e = $('ansage'); e.textContent = t; e.className = ''; void e.offsetWidth; e.style.setProperty('--t', dauer + 's'); e.className = 'auf' + (toll ? ' toll' : '') + (t.length > 5 ? ' lang' : ''); }
function beginne() {
  const [, k, w] = ART[W.spiel]; spiel = new SPIELE[k](W.gegner ? 2 : 1, { ...w, doppel: W.aus === 0, legs: [1, 2, 3, 5][W.legs] }); if (k === 'x01' && spiel.n > 1) { W.anfang = 1 - (W.anfang ?? 1); spiel.anfang = W.anfang; spiel.neuesLeg(); } merke();
  aufraeumen(); $('menue').classList.add('weg'); $('spiel').classList.remove('weg'); werkstatt = false; tafel(); groesse(); ort ??= null; zustand = 'menue'; if (!ort) setzeKamera(0); zustand = 'einlauf'; ton.pegel(); feiert(.6, 2.2);
  zielort = feldpunkt(); if (W.raum === 0) { zustand = 'flug'; fahre(1.9, () => aufnahme()); sage(`${ART[W.spiel][0]}${spiel.n > 1 ? ' – ' + NAMEN()[spiel.dran] + (NAMEN()[spiel.dran] === 'Du' ? ' fängst an' : ' fängt an') : ''}`, 2); ton.ruf('los', .5); } else { zustand = 'flug'; aufnahme(); }
}
// Der Saal: Ton und Bild zusammen. staerke 0..1; weit = Kamera fährt zurück und zeigt die jubelnden Leute
function feiert(staerke, dauer, weit = false) { ton.publikum(staerke > .75 ? 'jubelgross' : staerke > .3 ? 'jubel' : 'applaus', .35 + .6 * staerke); if (W.saal || W.raum) return; saal.jubel(staerke, dauer); if (weit) nachher(.55, () => { fern = true; fahre(.8); }); }
function zurueckAnsBrett() { if (!fern) return 0; fern = false; fahre(.75); return .75; }
function aufraeumen() { fern = false; saal.leer(); for (const p of [...stecken, ...fliegen]) entferne(p); stecken = []; fliegen.length = 0; plan = []; if (handPfeil) entferne(handPfeil); handPfeil = null; griff = zielen = null; $('lehre').classList.add('weg'); stille(); }
const feldpunkt = () => { const t = spiel.ziel(); return feld(t.z, t.m); };
function aufnahme() { zustand = 'zielen'; zoom = 1; if (!spiel.pfeile.length) zielort = feldpunkt(); naechster(); }
function naechster() {
  zustand = 'zielen'; halten = 0; griff = zielen = null; inDieHand(); tafel(); ton.pegel(true);
  if (amRechnen()) { zielort = feldpunkt(); nachher(.75 / dranTempo, () => { if (zustand !== 'zielen') return; const [x, y] = computerwurf(spiel, W.staerke); wirf(x, y); }); return; }
  if (spiel.weg?.() || CRICKET.includes(0)) { const w = spiel.weg()[0]; zielort = feld(w.z, w.m); } else if (spiel.constructor !== SPIELE.x01) zielort = feldpunkt();
  if (!W.gesehen) lehre();
}
function lehre() { const e = $('lehre'), [x, y] = ruhig() ? [rahmen.feld.left + rahmen.feld.width / 2, rahmen.feld.top + rahmen.feld.height * .8] : handort(); e.style.left = x + 'px'; e.style.top = y - 6 + 'px'; e.classList.toggle('weg', ruhig()); sage(ruhig() ? 'Finger aufs Brett legen, zielen, loslassen' : 'Pfeil anfassen und nach oben schnippen', 0); }

/** Pfeil fliegt von der Hand nach (x, y) in mm */
function wirf(x, y, schnell = 1) {
  const p = handPfeil; handPfeil = null; zustand = 'flug'; griff = zielen = null; $('lehre').classList.add('weg'); stille(); ton.spiele('wurf', .5); const r = Math.hypot(x, y); let art = r <= 228 ? 'brett' : r <= 338 ? 'ring' : 'wand';
  // zwei Pfeile können nicht im selben Loch stecken
  if (art === 'brett') for (const q of stecken) if (q.mm) { const dx = x - q.mm[0], dy = y - q.mm[1], l = Math.hypot(dx, dy); if (l < 3.4) { const a = l > .1 ? Math.atan2(dy, dx) : Math.random() * 6.3; x = q.mm[0] + 3.4 * Math.cos(a); y = q.mm[1] + 3.4 * Math.sin(a); } }
  if (art === 'brett' && drahtabstand(x, y) < .7 && Math.random() < STUFEN[W.stufe].abpraller) art = 'draht';
  Object.assign(p, { mm: [x, y], art, t: 0, dauer: klemm(.40 / schnell, .30, .52), von: p.g.position.clone(), nach: new THREE.Vector3(x / 1000, y / 1000, art === 'wand' ? -.012 : -.011), q0: p.g.quaternion.clone(), q1: richtung((Math.random() - .5) * .16, .20 + Math.random() * .12, 1), bogen: .07 + .05 * Math.random() }); fliegen.push(p);
}
function gelandet(p) {
  const [x, y] = p.mm, t = p.art === 'brett' ? treffer(x, y) : { z: 0, m: 0, p: 0 }; p.zittert = 0;
  if (p.art === 'brett') ton.spiele('treffer', .85); else ton.spiele(p.art, .8);
  if (p.art === 'draht' || p.art === 'wand') { p.faellt = { vx: (Math.random() - .5) * .5, vy: .25, vz: p.art === 'draht' ? 1.1 : .55, vr: 3 + Math.random() * 5, gehoert: false }; } else stecken.push(p);
  const e = spiel.wurf(t), sum = spiel.summe; tafel(); blinke(t); const [sx, sy] = aufSchirm(x, y); void sx; void sy;
  if (p.art === 'draht') ansage('Abpraller', 1.1); else if (e.text === 'Shanghai!') ansage('Shanghai!', 2, true); else if (e.ueber) { ansage('Überworfen', 1.5); ton.publikum('oh', .8); ton.ruf('0', .7); } else if (!e.leg && !e.sieg) ansage(p.art === 'brett' && t.p ? (t.m === 3 || t.z === 25 || t.m === 2 ? kurz(t) : String(t.p)) : 'Daneben', .85);
  // Der Saal lebt mit: Raunen nach zwei Dreifachen, Stöhnen bei Fehlwürfen, Applaus für gute Pfeile
  if (!e.ueber && !e.leg && !e.sieg) { const n = spiel.pfeile.length, vorher = sum - t.p; if (n === 2 && sum >= 114) ton.publikum('spannung', .8); else if (n === 3 && vorher >= 114 && sum < 171) ton.publikum('oh', .85); else if (!t.p) ton.publikum('oh', p.art === 'brett' ? .35 : .55); else if (sum !== 180 && (t.p >= 50 || (t.m === 3 && t.z >= 17))) ton.publikum('applaus', .45); }
  if (!e.ende) { if (e.text && !e.ueber) sage(e.text, 1.6); nachher(amRechnen() ? .35 / dranTempo : .30, naechster); return; }
  zustand = 'wechsel'; zoom = 1; let warte = 1.1;
  if (e.sieg || e.leg) { const klein = spiel instanceof SPIELE.finish && !e.sieg; warte = klein ? 2.2 : 4.4; feiert(klein ? .7 : 1, klein ? 1.8 : 3.6, !klein); ton.ruf(e.sieg ? 'sieg' : 'leg', .25); if (e.sieg && !W.raum && !W.saal) nachher(.9, () => saal.konfetti()); blitzt = 3.2; ansage(e.sieg ? (spiel.sieger < 0 ? 'Unentschieden' : e.text || 'Gewonnen!') : e.text.replace(/^Leg für (\d)$/, (_, s) => +s === 0 && !zuZweit() ? 'Leg für dich' : 'Leg für ' + NAMEN()[s]), 2.1, spiel.sieger !== 1 || zuZweit()); }
  else if (!e.ueber && sum === 180) { warte = 4.6; feiert(1, 3.8, true); ton.ruf('180', .35); blitzt = 3.4; nachher(.45, () => ansage('180!', 3, true)); }
  else if (!e.ueber && ['x01', 'jagd'].includes(ART[W.spiel][1])) { warte = 1.75; nachher(.5, () => ansage(String(sum), 1.2, sum >= 100)); ton.ruf(String(sum), .45); if (sum >= 100) { warte = 2.1; feiert(sum >= 140 ? .7 : .45, 1.8); blitzt = sum >= 140 ? 1.2 : .7; } }
  nachher(warte, e.sieg ? ende : () => { const s = zurueckAnsBrett(); s ? nachher(s, abholen) : abholen(); });
}
function abholen() { ton.spiele('zieh', .5); ton.pegel(); for (const p of stecken) p.raus = 0; nachher(.42, () => { const vorher = spiel.dran; spiel.weiter(); tafel(); zielort = feldpunkt(); if (spiel.n > 1 && zuZweit() && spiel.dran !== vorher) sage(NAMEN()[spiel.dran] + ' ist dran', 1.6); nachher(.25, () => { const r = spiel.rest?.[spiel.dran]; if (spiel instanceof SPIELE.x01 && spiel.weg?.()) ton.ruf('r' + r, .05, .8); aufnahme(); }); }); }
function ende() {
  fern = false; fahre(1);
  zustand = 'ende'; const k = ART[W.spiel][0], s = spiel, zeilen = [], P = s.zahl, x01 = s instanceof SPIELE.x01; let neu = '';
  if (s.sieger === 0 && !zuZweit()) { const wert = x01 || s instanceof SPIELE.uhr || (s instanceof SPIELE.cricket && s.n === 1) ? -P[0].wuerfe : s.punkte ? s.punkte[0] : null, id = k + (x01 ? W.aus + '/' + W.legs : '') + (s.n > 1 ? 'c' : ''); if (wert !== null && (W.rekord[id] === undefined || wert > W.rekord[id])) { if (W.rekord[id] !== undefined) neu = 'Neuer Rekord!'; W.rekord[id] = wert; } } merke();
  const z = (n, f) => zeilen.push(`<tr><td>${n}</td>${P.map((q, i) => `<td>${f(q, i)}</td>`).join('')}</tr>`); if (x01 && s.ziel_legs > 1) z('Legs', (_, i) => s.legs[i]); if (s.punkte) z(s instanceof SPIELE.finish ? 'Geschafft' : 'Punkte', (_, i) => s.punkte[i]); z('Pfeile', q => q.wuerfe); if (x01 || s instanceof SPIELE.jagd) { z('Schnitt', (_, i) => s.schnitt(i).toFixed(1).replace('.', ',')); z('Beste Aufnahme', q => q.best); if (P.some(q => q.hundertachtzig)) z('180er', q => q.hundertachtzig); }
  const N = NAMEN(), titel = s.n === 1 ? 'Geschafft!' : s.sieger < 0 ? 'Unentschieden' : N[s.sieger] === 'Du' ? 'Du hast gewonnen!' : N[s.sieger] + ' hat gewonnen';
  blatt(`<h1>${titel}</h1>${neu ? `<small>${neu}</small>` : ''}<table class="werte">${s.n > 1 ? `<tr><th></th>${N.map(n => `<th>${n}</th>`).join('')}</tr>` : ''}${zeilen.join('')}</table>`, [['Noch einmal', beginne, 'los'], ['Anderes Spiel', menue], HEIM], true);
}

// ------------------------------------------------------------ Punktetafel wie im Fernsehen
const KREUZ = ['', '<svg viewBox="0 0 20 20" width="18" height="18" stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M4 16L16 4"/></svg>', '<svg viewBox="0 0 20 20" width="18" height="18" stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M4 16L16 4M4 4l12 12"/></svg>', '<svg viewBox="0 0 20 20" width="20" height="20" stroke="#ffe14a" fill="none" stroke-width="2.6" stroke-linecap="round"><circle cx="10" cy="10" r="8.300"/><path d="M5.500 14.500l9-9M5.500 5.500l9 9"/></svg>'];
function tafel() {
  const s = spiel, N = NAMEN(), cr = s instanceof SPIELE.cricket, x01 = s instanceof SPIELE.x01; let kopf = '', zeile; $('tv').className = cr ? 'eng' : ''; if (document.body.classList.contains('cr') !== cr) { document.body.classList.toggle('cr', cr); tafelhoehe(); }
  if (cr) { kopf = `<th>Cricket</th>${CRICKET.map(z => `<th>${z === 25 ? 'B' : z}</th>`).join('')}<th>${s.n > 1 ? 'Pkt.' : ''}</th>`; zeile = i => CRICKET.map(z => `<td class="${s.kreuze.every((_, j) => s.zu(j, z)) ? 'fertig' : ''}">${KREUZ[s.kreuze[i][z]]}</td>`).join('') + `<td class="gross">${s.tafel(i).gross}</td>`; }
  else if (x01) { const l = s.ziel_legs > 1; kopf = `<th>${l ? `Auf ${s.ziel_legs} Legs` : ART[W.spiel][0] + (s.doppel ? ', Doppel-Aus' : '')}</th>${l ? '<th>Legs</th>' : ''}<th class="${l ? 'kann' : ''}">Schnitt</th><th>Rest</th>`; zeile = i => (l ? `<td>${s.legs[i]}</td>` : '') + `<td class="${l ? 'kann' : ''}">${s.schnitt(i).toFixed(0)}</td><td class="gross">${s.rest[i]}</td>`; }
  else if (s instanceof SPIELE.finish) { kopf = `<th>Finish ${s.runde + 1} von ${s.runden}</th><th>Geschafft</th><th>Rest</th>`; zeile = i => `<td>${s.punkte[i]}</td><td class="gross">${i === s.dran ? s.rest : '–'}</td>`; }
  else if (s instanceof SPIELE.uhr) { kopf = '<th>Rund um die Uhr</th><th>Pfeile</th><th>Ziel</th>'; zeile = i => `<td>${s.zahl[i].wuerfe}</td><td class="gross">${s.tafel(i).gross}</td>`; }
  else { kopf = `<th>${ART[W.spiel][0]}, Runde ${Math.min(s.runde + 1, s.runden)} von ${s.runden}</th><th>Punkte</th>`; zeile = i => `<td class="gross">${s.punkte[i]}</td>`; }
  $('tv').innerHTML = `<table><tr>${kopf}</tr>${s.zahl.map((_, i) => `<tr class="${s.dran === i && s.n > 1 ? 'dran' : ''}"><td>${N[i]}</td>${zeile(i)}</tr>`).join('')}</table>`;
  $('wuerfe').innerHTML = [0, 1, 2].map(i => { const t = s.pfeile[i]; return `<b class="${t ? (t.m > 1 && t.p ? 'dr' : 'da') : ''}">${t ? kurz(t) : ''}</b>`; }).join('') + `<b class="su">${s.pfeile.length ? s.summe : ''}</b>`;
  const w = s.sieger === null && !amRechnen() && s.weg?.(), fest = s instanceof SPIELE.shanghai ? s.runde + 1 : null; $('weg').innerHTML = w ? '<span>Aus mit</span>' + w.map(t => `<em>${kurz(t)}</em>`).join('') : fest && s.sieger === null ? `<span>Ziel</span><em>${fest}</em>` : '';
}
// getroffenes Feld leuchtet kurz auf
const leuchte = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); leuchte.position.z = .0004; leuchte.renderOrder = 5; szene.add(leuchte);
function blinke(t) { if (!t.p) return; const [x, y] = feld(t.z, t.m === 1 ? 3 : t.m), a = Math.atan2(y, x), b = Math.PI / 20, r = Math.hypot(...spiel.pfeile.length ? (stecken.length ? stecken[stecken.length - 1].mm : [0, 0]) : [0, 0]); leuchte.geometry.dispose(); leuchte.geometry = t.z === 25 ? new THREE.RingGeometry(t.m === 2 ? 0 : .00635, t.m === 2 ? .00635 : .0159, 40) : new THREE.RingGeometry(...(t.m === 3 ? [.099, .107] : t.m === 2 ? [.162, .170] : r < 103 ? [.0159, .099] : [.107, .162]), 12, 1, a - b, 2 * b); leuchte.material.opacity = .75; }

// ------------------------------------------------------------ Bedienung
// Auf dem Brett schieben oder tippen = zielen. Pfeil anfassen, nach oben schnippen, loslassen = werfen
const nah2 = e => { const [x, y] = handort(); return Math.hypot(e.clientX - x, e.clientY - y) < 95 || (e.clientX > rahmen.hand.left && e.clientY > rahmen.hand.top); };
$('bild').addEventListener('pointerdown', e => {
  ton.wecken(); if (fern && zustand === 'wechsel') { for (const q of plan) q.s = 0; return; } if (amRechnen()) { dranTempo = 3; return; } if (zustand !== 'zielen' || griff || zielen || !handPfeil) return; try { $('bild').setPointerCapture(e.pointerId); } catch { /* Finger schon wieder weg */ } stille();
  if (!ruhig() && nah2(e)) { griff = { id: e.pointerId, x0: e.clientX, y0: e.clientY, P: [{ t: e.timeStamp, a: e.clientX, b: e.clientY }] }; halten = .001; return; }
  zielen = { id: e.pointerId, x: e.clientX, y: e.clientY, weg: 0, t: uhr }; if (ruhig()) { halten = .001; setzeRuhig(e); }
});
function setzeRuhig(e) { const [x, y] = aufBrett(e.clientX, e.clientY - 64); zielort = begrenze(x, y); zielen.ab = e.clientY > rahmen.hand.top + 60 && B < H; }
const begrenze = (x, y) => { const r = Math.hypot(x, y); return r > 200 ? [x / r * 200, y / r * 200] : [x, y]; };
$('bild').addEventListener('pointermove', e => {
  if (griff?.id === e.pointerId) { for (const q of e.getCoalescedEvents?.() ?? [e]) griff.P.push({ t: q.timeStamp, a: q.clientX, b: q.clientY }); if (griff.P.length > 60) griff.P.splice(0, 30); handPfeil.versatz = [e.clientX - griff.x0, e.clientY - griff.y0]; return; }
  if (zielen?.id !== e.pointerId) return; if (ruhig()) return setzeRuhig(e);
  const dx = e.clientX - zielen.x, dy = e.clientY - zielen.y; zielen.x = e.clientX; zielen.y = e.clientY; zielen.weg += Math.hypot(dx, dy); if (zielen.weg < 8) return; zoom = 1.55; const g = 1000 / ort.p * .62; zielort = begrenze(zielort[0] + dx * g, zielort[1] - dy * g);
});
for (const n of ['pointerup', 'pointercancel']) $('bild').addEventListener(n, e => {
  if (griff?.id === e.pointerId) {
    const g = griff; griff = null; const jetzt = e.timeStamp, s = n === 'pointerup' ? schwung([...g.P, { t: jetzt, a: e.clientX, b: e.clientY }], jetzt) : null; if (!s || s.hoch < .28 || Math.abs(s.w) > 65) { halten = 0; handPfeil.zurueck = true; if (n === 'pointerup' && ++fehlversuche) sage(s && s.v > .28 ? 'Nach oben schnippen' : 'Schneller schnippen und dabei loslassen', 2.6); return; }
    const [zx, zy] = aufSchirm(...zielort), zw = Math.atan2(zx - g.x0, g.y0 - zy) * 180 / Math.PI, f = auswerten(s, W.gewohnt, W.stufe, WAHL.gewicht[W.pfeil.gewicht], zw), z = zittern(uhr, W.stufe, halten), r = streu(1.6); fehlversuche = 0; W.gesehen = 1; merke();
    zuletzt = { ...f, z }; wirf(zielort[0] + z[0] + f.dx + r[0], zielort[1] + z[1] + f.dy + r[1], klemm(s.v / W.gewohnt.v, .8, 1.3)); if (Math.abs(f.dv) > .32) nachher(.55, () => sage(f.dv > 0 ? 'Etwas zu fest' : 'Etwas zu sacht', 1.5)); return;
  }
  if (zielen?.id !== e.pointerId) return; const z = zielen; zielen = null;
  if (ruhig()) { if (n !== 'pointerup' || z.ab) { halten = 0; return; } const w = zittern(uhr, W.stufe, halten), k = UNRUHE[W.stufe], r = streu([4, 6, 9, 12][W.stufe]); W.gesehen = 1; merke(); wirf(zielort[0] + w[0] * k + r[0], zielort[1] + w[1] * k + r[1]); return; }
  if (n === 'pointerup' && z.weg < 8) zielort = begrenze(...aufBrett(e.clientX, e.clientY)); zoom = 1.25;
});
let zuletzt = null; $('pause').addEventListener('click', () => { ton.wecken(); pause(); });

// ------------------------------------------------------------ Blätter
const PFEILE = ['<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>'], stube = () => { try { return window.Spielestube ?? window.parent.Spielestube; } catch { return null; } }, HEIM = ['Hauptmenü', () => stube()?.verlassen()]; // im Browser steckt Dart in einem Rahmen, die Stube liegt außen
function blatt(html, K, mitte = false) {
  $('menue').className = 'blatt' + (mitte ? ' mitte' : ''); const t = $('tafel'); t.innerHTML = html; const k = document.createElement('div'); k.className = 'knoepfe'; for (const [n, f, art] of K) { if (n === 'Hauptmenü' && !stube()) continue; const b = document.createElement('button'); b.className = 'gross2 ' + (art ?? ''); b.textContent = n; b.onclick = () => { ton.wecken(); f(); }; k.append(b); } t.append(k); t.scrollTop = 0; return t;
}
function reihe(t, vor, name, werte, i, f) { const r = document.createElement('div'); r.className = 'reihe'; r.innerHTML = `<span>${name}</span><button aria-label="${name} zurück">${PFEILE[0]}</button><b>${werte[i]}</b><button aria-label="${name} weiter">${PFEILE[1]}</button>`; const [a, b] = r.querySelectorAll('button'); const g = d => { ton.wecken(); i = (i + d + werte.length) % werte.length; r.querySelector('b').textContent = werte[i]; f(i); merke(); }; a.onclick = () => g(-1); b.onclick = r.querySelector('b').onclick = () => g(1); t.insertBefore(r, vor); }
function menue() {
  aufraeumen(); zustand = 'menue'; werkstatt = false; if (ort) fahre(1.1); $('spiel').classList.add('weg'); const t = blatt('<h1>Dart</h1>', [['Los geht’s', beginne, 'los'], ['Brett und Pfeile', anpassen], ['So geht’s', () => hilfe(menue)], HEIM]), k = t.querySelector('.knoepfe'), r = (...a) => reihe(t, k, ...a), x01 = ART[W.spiel][1] === 'x01';
  r('Spiel', ART.map(a => a[0]), W.spiel, i => { W.spiel = i; neu(); }); const s = document.createElement('small'); s.textContent = TEXT[W.spiel]; t.insertBefore(s, k); if (x01) { r('Letzter Pfeil', ['Doppel', 'Beliebig'], W.aus, i => W.aus = i); r('Gewinn bei', ['1 Leg', '2 Legs', '3 Legs', '5 Legs'], W.legs, i => W.legs = i); }
  r('Gegner', ['Allein', 'Computer', 'Zu zweit'], W.gegner, i => { W.gegner = i; neu(); }); if (computer()) r('Computer', STAERKE, W.staerke, i => W.staerke = i); r('Zielen', STUFEN.map(q => q.name), W.stufe, i => W.stufe = i); const neu = () => { const y = t.scrollTop; menue2(); $('tafel').scrollTop = y; };
}
const menue2 = () => { const f = fahrt; menue(); fahrt = f; };
let muster = null;
function anpassen() {
  werkstatt = true; zustand = 'menue'; fahre(.9); const t = blatt('<h1>Brett und Pfeile</h1>', [['Fertig', () => { merke(); weg(); menue(); }, 'los']]), k = t.querySelector('.knoepfe'), r = (...a) => reihe(t, k, ...a), P = W.pfeil, weg = () => { if (muster) entferne(muster); muster = null; }, neu = () => { weg(); muster = neuerPfeil(0); }; neu();
  r('Brett', BRETT.map(a => a[0]), W.brett, i => { W.brett = i; einrichten(); }); r('Schutzring', RING.map(a => a[0]), W.ring, i => { W.ring = i; einrichten(); }); r('Raum', ['WM-Bühne', 'Kneipe'], W.raum, i => { W.raum = i; einrichten(); });
  r('Flügel', WAHL.muster, P.muster, i => { P.muster = i; neu(); }); r('Flügelform', WAHL.form, P.form, i => { P.form = i; neu(); }); r('Griff', WAHL.griff, P.griff, i => { P.griff = i; neu(); }); r('Schaft', WAHL.schaft, P.schaft, i => { P.schaft = i; neu(); }); r('Schaftfarbe', WAHL.farbe, P.farbe, i => { P.farbe = i; neu(); });
  r('Gewicht', WAHL.gewicht.map(g => g + ' g'), P.gewicht, i => { P.gewicht = i; neu(); }); const s = document.createElement('small'); s.textContent = 'Leichte Pfeile verzeihen eine schiefe Richtung, schwere ein ungleiches Tempo.'; t.insertBefore(s, k);
  r('Werfen', ['Schnippen', 'Ruhige Hand'], W.hand, i => { W.hand = i; W.gesehen = 0; }); r('Klang', ['An', 'Aus'], W.ton, i => { W.ton = i; ton.schalter(!W.ton, !W.saal, !W.rufer); }); if (ton.hatRufer) r('Ansager', ['An', 'Aus'], W.rufer, i => { W.rufer = i; ton.schalter(!W.ton, !W.saal, !W.rufer); }); r('Publikum', ['An', 'Aus'], W.saal, i => { W.saal = i; ton.schalter(!W.ton, !W.saal, !W.rufer); });
}
function hilfe(zurueck) {
  blatt(ruhig() ? '<h1>So geht’s</h1><p><b>Zielen:</b> Finger aufs Brett legen. Das Ziel erscheint über dem Finger und schwankt ein wenig.</p><p><b>Werfen:</b> Im richtigen Moment loslassen.</p><p><b>Abbrechen:</b> Finger nach unten vom Brett ziehen.</p>'
    : '<h1>So geht’s</h1><p><b>Zielen:</b> Auf dem Brett schieben oder ein Feld antippen.</p><p><b>Werfen:</b> Pfeil anfassen, nach oben schnippen, loslassen.</p><p><b>Treffen:</b> Immer gleich schnippen. Zu fest landet zu hoch, zu sacht zu tief, schief daneben. Das Spiel lernt deinen Schwung mit.</p><p>Die Hand schwankt. Wer zu lange hält, zittert mehr.</p>', [['Verstanden', zurueck, 'los']], true);
}
function pause() { if (zustand === 'ende' || zustand === 'pause') return; const z = zustand; zustand = 'pause'; if (griff || zielen) { griff = zielen = null; halten = 0; } ton.halt(true); $('menue').classList.remove('weg'); const w = () => { $('menue').classList.add('weg'); zustand = z; ton.halt(false); }; const zeige = () => blatt('<h1>Pause</h1>', [['Weiter spielen', w, 'los'], ['So geht’s', () => hilfe(zeige)], ['Neu beginnen', () => { ton.halt(false); beginne(); }], ['Anderes Spiel', () => { ton.halt(false); menue(); }], HEIM], true); zeige(); }
window.zurueck = () => { if (!spiel || !['zielen', 'flug', 'wechsel'].includes(zustand)) return false; pause(); return true; }; // Zurück-Taste: erst Pause, dann Hauptmenü
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (spiel && ['zielen', 'flug', 'wechsel'].includes(zustand)) pause(); else ton.halt(true); } else if (zustand !== 'pause') ton.halt(false); });

// ------------------------------------------------------------ Bild für Bild
const dq = new THREE.Quaternion(), achse = new THREE.Vector3(1, 0, 0);
function schatten(p) { p.kopie.position.copy(p.g.position); p.kopie.quaternion.copy(p.g.quaternion); }
function schritt(dt) {
  if (zustand === 'pause') return; uhr += dt; if (halten) halten += dt;
  if (!fahrt || zustand !== 'flug') for (const q of plan.splice(0)) { q.s -= dt; if (q.s <= 0) q.f(); else plan.push(q); }
  setzeKamera(dt); if (!amRechnen()) dranTempo = 1;
  const z = zittern(uhr, W.stufe, halten), sp = zustand === 'zielen' && spiel && !amRechnen(), kk = ruhig() ? UNRUHE[W.stufe] : 1; ziel.visible = sp && !!handPfeil && !(griff && !STUFEN[W.stufe].ring) && (!ruhig() || !!zielen && !zielen.ab); if (ziel.visible) { ziel.position.set((zielort[0] + z[0] * kk) / 1000, (zielort[1] + z[1] * kk) / 1000, .002); ziel.scale.setScalar(1 / Math.sqrt(ort.p / (Math.min(rahmen.feld.width, rahmen.feld.height) / .47))); }
  if (handPfeil) { const p = handPfeil, [hx, hy] = handort(); p.auf = Math.min(1, p.auf + dt * 5); if (!griff && (p.versatz[0] || p.versatz[1])) { const k = Math.exp(-dt * 12); p.versatz = p.versatz.map(v => Math.abs(v) < .5 ? 0 : v * k); } const a = 1 - weich(p.auf), st = STUFEN[W.stufe].zittern; p.g.position.copy(inHand(hx + p.versatz[0] + z[0] / st * 2.5, hy + p.versatz[1] + a * 130 + z[1] / st * 2.5)); p.g.quaternion.copy(GRIFFLAGE); p.g.rotateZ(.3); }
  if (muster) { muster.g.visible = true; const q = B > H; muster.g.position.copy(inHand(q ? B * .10 : B * .16, q ? H * .80 : Math.min(H * .40, B * .80), .95)); muster.g.quaternion.copy(richtung(.92, -.10, .38)); muster.g.rotateZ(uhr * .7); }
  for (let i = fliegen.length - 1; i >= 0; i--) { const p = fliegen[i]; if (!p.faellt) { p.t += dt / p.dauer; const t = Math.min(1, p.t); p.g.position.lerpVectors(p.von, p.nach, t); p.g.position.y += p.bogen * 4 * t * (1 - t); p.g.quaternion.slerpQuaternions(p.q0, p.q1, weich(Math.min(1, t * 1.25))); p.schatten.visible = t > .55; schatten(p); if (p.t >= 1) { if (p.art === 'brett' || p.art === 'ring') fliegen.splice(i, 1); gelandet(p); } }
    else { const f = p.faellt; f.vy -= 9.8 * dt; p.g.position.x += f.vx * dt; p.g.position.y += f.vy * dt; p.g.position.z += f.vz * dt; p.g.rotateX(f.vr * dt); schatten(p); p.schatten.visible = p.g.position.z < .25 && p.g.position.y > -1; if (p.g.position.y < BODEN) { ton.spiele('boden', .5); fliegen.splice(i, 1); entferne(p); } } }
  for (let i = stecken.length - 1; i >= 0; i--) { const p = stecken[i]; if (p.zittert !== undefined && p.zittert < .6) { p.zittert += dt; const a = .085 * Math.exp(-p.zittert / .10) * Math.sin(p.zittert * 95); p.g.quaternion.copy(p.q1).multiply(dq.setFromAxisAngle(achse, a)); schatten(p); } if (p.raus !== undefined) { p.raus += dt / .4; p.g.position.z = -.011 + weich(Math.min(1, p.raus)) * 1.1; p.g.position.y -= dt * .9 * p.raus; schatten(p); p.schatten.visible = p.raus < .25; if (p.raus >= 1) { stecken.splice(i, 1); entferne(p); } } }
  if (leuchte.material.opacity > 0) leuchte.material.opacity = Math.max(0, leuchte.material.opacity - dt * 1.7);
  // Gewitter der Bühne: ruhiges Glimmen, beim Jubel zucken die Blitze
  saal.schritt(dt, W.raum === 0 && !W.saal && ort.d > 3.1, B > H ? .52 : 0);
  blitzt = Math.max(0, blitzt - dt); const h = 1 + .035 * Math.sin(uhr * 1.7) + (blitzt ? (Math.sin(uhr * 41) * Math.sin(uhr * 17) > .1 ? .55 : .1) * Math.min(1, blitzt) : 0); wand.material.color.setScalar(h); nah.material.color.setScalar(h); kante.material.color.setRGB(.72 * h, h, .80 * h);
}
let alt = performance.now(); function lauf(t) { const dt = Math.min(.05, Math.max(0, (t - alt) / 1000)); alt = t; schritt(dt); R3.render(szene, kam); requestAnimationFrame(lauf); }
if (PRUEFEN) window.dart = { W, schritt, bild: () => R3.render(szene, kam), wirf, get spiel() { return spiel; }, get zustand() { return zustand; }, saal, ton, get fern() { return fern; }, get zielort() { return zielort; }, set zielort(z) { zielort = z; }, get zuletzt() { return zuletzt; }, get stecken() { return stecken; }, get ort() { return ort; }, handort, aufSchirm, menue, beginne, anpassen, lang, tafel, einrichten };
await einrichten(); groesse(); menue(); fahrt = null; requestAnimationFrame(lauf);
