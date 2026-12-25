// Dart (Steeldart) auf der WM-Bühne. Regeln in regeln.js, Wurfgefühl in wurf.js, Pfeile in pfeil.js. Bilder aus Blender (bau/)
import * as THREE from '../lib/three.module.js';
import { SPIELE, PERSONEN, Ausbullen, lose, treffer, feld, kurz, lang } from './regeln.js';
import { STAERKE, ADAPTIV, computer, gegnerVon, werteVon, werteText, stufenwerte, charakter, charakterWerte } from './gegner.js';
import { pruefeAufgabe, aufgabe } from './trainer.js';
import { STUFEN, NEU, zittern, schwung, auswerten, drahtabstand, streu } from './wurf.js';
import { bauePfeil, WAHL, ICH, GEGNER } from './pfeil.js';
import { Klang } from './klang.js';
import { Saal } from './saal.js';
import { FARBEN, neuesProfil, vollstaendig, geistart, summe, nachspielen, einbuchen, istComputer, istProfil, profilId } from './profile.js';
import * as T from './turnier.js';
import { seiten, wurfbild, wertText } from './seiten.js';
const $ = id => document.getElementById(id), klemm = (v, a, b) => Math.max(a, Math.min(b, v)), weich = t => t * t * (3 - 2 * t), PRUEFEN = /[?&]pruefen/.test(location.search);
const lager = { hole(k, s) { try { return JSON.parse(localStorage.getItem(k)) ?? s; } catch { return s; } }, setze(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ohne Speicher weiter */ } } };
const W = { spiel: 0, aus: 0, legs: 0, gegner: 1, staerke: 0, raum: 0, brett: 0, ring: 0, ton: 0, saal: 0, rufer: 0, opt: {}, mehr: [], wer: 0, ...lager.hole('dartWahl', {}) };
if (!W.match) { W.match = { start: [501, 301, 701][W.spiel] ?? 501, sets: 3, legs: 3, aus: W.aus, an: 0, vor: 1 }; W.spiel = Math.max(0, W.spiel - 2); } // Auswahl aus der Zeit vor den Sets übernehmen
W.art ??= ['x01', 'cricket', 'uhr', 'shanghai', 'jagd', 'finish'][W.spiel] ?? 'x01'; W.geg ??= ['allein', 'computer', 'g'][W.gegner] ?? 'computer';
W.werte ??= { a: 45, d: 15, t: 10, f: 1, v: 1 }; W.anpass ??= 1; W.char ??= 'k1'; W.vorsprung ??= null; W.zeitlupe ??= 0;
const merke = () => lager.setze('dartWahl', W);
// Profile. Beim ersten Start wandern Wurfgefühl, Pfeile und Rekorde aus der alten Auswahl in das Profil „Du“
let profile = lager.hole('dartProfile', []), turniere = lager.hole('dartTurniere', []); const sichereProfile = () => lager.setze('dartProfile', profile), sichereTurniere = () => lager.setze('dartTurniere', turniere); let eigene = lager.hole('dartGegner', []); const sichereEigene = () => lager.setze('dartGegner', eigene);
if (!profile.length) { profile = [neuesProfil('Du', 0, { stufe: W.stufe ?? 1, hand: W.hand ?? 0, gesehen: W.gesehen ?? 0, gewohnt: { ...NEU, ...W.gewohnt }, rekord: W.rekord ?? {}, pfeil: { ...ICH, ...W.pfeil } })]; for (const k of ['stufe', 'hand', 'gesehen', 'gewohnt', 'rekord', 'pfeil']) delete W[k]; sichereProfile(); }
for (const p of profile) { vollstaendig(p); p.pfeil = { ...ICH, ...p.pfeil }; } if (!profile.some(p => p.id === W.ich)) W.ich = profile[0].id; merke();
const ich = () => profile.find(p => p.id === W.ich) ?? profile[0];
// Auswahl: [Name, Text, Einstellungen]. Einstellung: [Name, Beschriftungen, Werte für die Regeln]
const zahl20 = Array.from({ length: 20 }, (_, i) => 20 - i), WAHLEN = {
  x01: ['Match', ''],
  cricket: ['Cricket', ['20 bis 15 und Bull je dreimal treffen, dann Punkte sammeln.', 'Wie Cricket, aber Punkte bekommen die Gegner. Wenig gewinnt.', 'Wie Cricket, dazu Doppel und Dreifache als eigene Ziele.'], [['Regeln', ['Normal', 'Cut-Throat', 'Tactics'], [{}, { cut: 1 }, { tactics: 1 }]]]],
  uhr: ['Rund um die Uhr', 'Der Reihe nach 1 bis 20, dann Bull.', [['Felder', ['Jedes Feld', 'Nur Doppel', 'Nur Dreifach'], [{}, { ring: 2 }, { ring: 3 }]]]],
  shanghai: ['Shanghai', 'Sieben Runden: Es zählt nur die Zahl der Runde.'],
  killer: ['Killer', 'Erst das eigene Feld treffen, dann den anderen Leben nehmen.', [['Treffer', ['Nur Doppel', 'Ganze Zahl'], [{}, { ganz: 1 }]], ['Leben', ['3', '5', '1'], [{}, { leben: 5 }, { leben: 1 }]]]],
  halb: ['Halbieren', 'Neun Ziele. Wer keines trifft, verliert die Hälfte der Punkte.'],
  baseball: ['Baseball', 'Neun Runden: Nur die Zahl der Runde bringt 1 bis 3 Punkte.'],
  golf: ['Golf', 'Doppel 1, Dreifach 2, Einfach 3, nichts 5 Schläge. Der beste Pfeil zählt.', [['Löcher', ['9', '18'], [{}, { runden: 18 }]]]],
  fussball: ['Fußball', 'Mit Bull den Ball holen, dann ist jedes Doppel ein Tor.', [['Tore zum Sieg', ['10', '5', '3'], [{}, { tore: 5 }, { tore: 3 }]]]],
  fuenfer: ['Fünfer', 'Die Summe muss durch 5 teilbar sein, der letzte Pfeil muss treffen. Zuerst 51 gewinnt.'],
  scram: ['Scram', 'Die einen schließen Zahlen, die anderen punkten. Dann wird getauscht.'],
  rauswerfen: ['Rauswerfen', 'Genau auf 301. Wer deinen Stand genau trifft, setzt dich auf 0.'],
  frei: ['Freies Training', 'Werfen ohne Ende, mit Trefferbild. Beenden über die Pause.'],
  zielen: ['Zieltraining', 'Ein Feld, feste Zahl an Pfeilen. Wie viele treffen?', [['Zahl', [...zahl20, 'Bull'], [...zahl20, 25].map(z => ({ z }))], ['Feld', ['Dreifach', 'Doppel', 'Einfach', 'Ganze Zahl'], [{ m: 3 }, { m: 2 }, { m: 1 }, { m: 0 }]], ['Pfeile', ['30', '60', '99'], [{ pfeile: 30 }, { pfeile: 60 }, { pfeile: 99 }]]]],
  bob: ['Bob’s 27', 'Start 27. Doppel 1 bis 20 und Bull: Treffer dazu, drei Fehler abziehen.'],
  doppel: ['Doppeltraining', 'Auf jedem Doppel bleiben, bis es sitzt.', [], 'uhr', { ring: 2 }],
  hoch121: ['121', 'Neun Pfeile je Versuch. Geschafft: eins höher. Verpasst: zurück zur sicheren Stufe.'],
  jagd: ['Punktejagd', 'Zehn Aufnahmen, alles zählt.'],
  finish: ['Finish-Training', 'Zehn Reste ausmachen, je drei Pfeile.', [['Reste', ['Leicht bis schwer', '2 bis 40', '41 bis 80', '81 bis 120', '121 bis 170'], [{}, { bereich: [2, 40] }, { bereich: [41, 80] }, { bereich: [81, 120] }, { bereich: [121, 170] }]]]],
  einfach: ['Einfachfelder', 'Der Reihe nach 1 bis 20, je drei Pfeile. Doppel zählt 2, Dreifach 3.'],
}, GRUPPEN = [['Match', ['x01']], ['Spielarten', ['cricket', 'uhr', 'shanghai', 'killer', 'halb', 'baseball', 'golf', 'fussball', 'fuenfer', 'scram', 'rauswerfen']], ['Training', ['frei', 'zielen', 'bob', 'doppel', 'hoch121', 'jagd', 'finish', 'einfach']]];
if (!WAHLEN[W.art]) W.art = 'x01'; const REGELN = k => WAHLEN[k][3] ?? k, ARTNAME = Object.fromEntries(Object.keys(WAHLEN).filter(k => !WAHLEN[k][3]).map(k => [k, WAHLEN[k][0]])), wahl = (k, j) => { const w = WAHLEN[k][2][j]; return Math.min(W.opt[k]?.[j] ?? 0, w[1].length - 1); }, optionen = k => Object.assign({}, WAHLEN[k][4], ...(WAHLEN[k][2] ?? []).map((w, j) => w[2][wahl(k, j)]));
const PUNKTE = [101, 170, 301, 501, 701, 1001], AUSTEXT = ['Doppel', 'Beliebig', 'Doppel oder Dreifach'];
// Vorlagen: Quellen in KONZEPT-MODI-UND-PROFILE.md
const VORLAGEN = [['Kurz', { sets: 1, legs: 2 }], ['WM, Runde 1 und 2', { sets: 3, legs: 3, vor: 1 }], ['WM, Runde 3 und 4', { sets: 4, legs: 3, vor: 1 }], ['WM-Viertelfinale', { sets: 5, legs: 3, vor: 1 }], ['WM-Halbfinale', { sets: 6, legs: 3, vor: 1 }], ['WM-Finale', { sets: 7, legs: 3, vor: 1 }], ['Grand Prix', { sets: 3, legs: 3, an: 1 }], ['Masters', { sets: 3, legs: 2 }], ['Ligaabend', { sets: 1, legs: 6 }], ['Matchplay', { sets: 1, legs: 10, vor: 1 }]].map(([n, v]) => [n, { start: 501, aus: 0, an: 0, vor: 0, ...v }]);
const vorlage = () => VORLAGEN.findIndex(([, v]) => Object.keys(v).every(k => v[k] === W.match[k])), spielname = () => P?.art === 'x01' ? String(P.opt.start) : WAHLEN[P?.key]?.[0] ?? '';
const zahlwort = (n, t) => `${n} ${t}${n > 1 ? 's' : ''}`;
const BRETT = [['WM', 'wm'], ['Klassisch', 'klassisch'], ['Kneipe', 'kneipe'], ['Blau', 'blau'], ['Holz', 'holz'], ['Kontrast', 'kontrast']], RING = [['Grün', 'gruen'], ['Schwarz', 'schwarz'], ['Rot', 'rot'], ['Blau', 'blau']];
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
// seit Standplatz neben der Mitte, d Abstand, h Höhe, p Bildpunkte je Meter auf dem Brett, (fx, fy) Punkt der Wand, der bei (sx, sy) erscheint
function ansicht() {
  const f = rahmen.feld;
  if (fern) { const quer = B > H; return { d: 7.2, h: .1, p: quer ? H / 5.2 : Math.max(B / 4.6, H / 8.2), seit: 0, fx: 0, fy: 0, sx: B / 2, sy: H * (quer ? .47 : .46) }; }
  if (zustand === 'menue' || zustand === 'einlauf') { const quer = B > H, st = W.raum === 0; if (st && !werkstatt) { const p = quer ? H / 5.6 : Math.max(B / 4.4, H / 8.6); return { d: 7.2, h: .1, p, seit: 0, fx: 0, fy: 0, sx: quer ? B * .27 : B / 2, sy: quer ? H * .52 : H * .33 }; } const p = quer ? H / .78 : B / .62; return { d: OCHE, h: 0, p, seit: 0, fx: 0, fy: 0, sx: quer ? B * .25 : B / 2, sy: quer ? H * .42 : Math.min(H * .22, B * .42) }; }
  const p0 = Math.min(f.width, f.height) / .47, z = zoom, a = zielort, seit = platz() / 1000; return { seit, d: OCHE, h: 0, p: p0 * z, fx: seit + (a[0] / 1000 - seit) * (1 - 1 / z), fy: a[1] / 1000 * (1 - 1 / z), sx: f.left + f.width / 2, sy: f.top + f.height / 2 };
}
function setzeKamera(dt) {
  soll = ansicht(); if (!ort) ort = { ...soll };
  if (fahrt) { fahrt.t += dt / fahrt.dauer; const k = weich(Math.min(1, fahrt.t)); for (const n in soll) ort[n] = n === 'p' ? Math.exp(Math.log(fahrt.von.p) * (1 - k) + Math.log(soll.p) * k) : fahrt.von[n] * (1 - k) + soll[n] * k; if (fahrt.t >= 1) { const f = fahrt.fertig; fahrt = null; f?.(); } }
  else { const k = 1 - Math.exp(-dt * 7); for (const n in soll) ort[n] += (soll[n] - ort[n]) * k; }
  const o = ort; kam.quaternion.identity(); kam.position.set(o.seit, o.h, o.d); kam.fov = 2 * Math.atan(H / o.p / 2 / o.d) * 180 / Math.PI; kam.aspect = B / H; kam.near = o.d > 4 ? .4 : .05; ort.ox = B / 2 + (o.fx - o.seit) * o.p - o.sx; ort.oy = H / 2 - (o.fy - o.h) * o.p - o.sy; kam.setViewOffset(B, H, ort.ox, ort.oy, B, H); kam.updateProjectionMatrix();
}
const fahre = (dauer, fertig) => { fahrt = { t: 0, dauer, von: { ...ort }, fertig }; };
const aufBrett = (sx, sy) => [((sx - B / 2 + ort.ox) / ort.p + ort.seit) * 1000, (ort.h - (sy - H / 2 + ort.oy) / ort.p) * 1000];
const aufSchirm = (x, y) => [B / 2 - ort.ox + (x / 1000 - ort.seit) * ort.p, H / 2 - ort.oy - (y / 1000 - ort.h) * ort.p];
const HANDWEIT = 1.22, inHand = (sx, sy, weit = HANDWEIT) => { const P = ort.p * ort.d / weit; return new THREE.Vector3(ort.seit + (sx - B / 2 + ort.ox) / P, ort.h - (sy - H / 2 + ort.oy) / P, ort.d - weit); };
function groesse() { B = innerWidth; H = innerHeight; R3.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R3.setSize(B, H, false); tafelhoehe(); rahmen.feld = $('feld').getBoundingClientRect(); rahmen.hand = $('hand').getBoundingClientRect(); if (!fahrt) ort = null; }
function tafelhoehe() { const h = $('tv').offsetHeight || 120; tafelhoehe.h = h; document.documentElement.style.setProperty('--tvh', h + 'px'); rahmen.feld = $('feld').getBoundingClientRect(); rahmen.hand = $('hand').getBoundingClientRect(); }
addEventListener('resize', groesse);

// ------------------------------------------------------------ Zustand
let zustand = 'menue', werkstatt = false, spiel = null, P = null, gaeste = [], seite = null, zielort = [0, 0], zoom = 1, uhr = 0, handPfeil = null, stecken = [], griff = null, zielen = null, halten = 0, plan = [], dranTempo = 1, blitzt = 0, fehlversuche = 0, fern = false, gespannt = false, reagiert = false, lupe = null; const fliegen = [];
// Standplatz an der Abwurflinie in mm neben der Mitte, je Person. Sicht und Hand gehen mit, ein gerader Wurf trifft also, was vor einem liegt. Beim Computer bleibt die Sicht stehen
const SEITE = 180; let stand = [], zielVon = [], platzJetzt = 0;
function platz() { if (spiel && P && !amRechnen()) platzJetzt = ruhig() ? 0 : stand[spiel.dran] ?? 0; return platzJetzt; }
/** wohin die Markierung springt; bei „Bleibt stehen“ dorthin, wo die Person zuletzt hingezielt hat */
function zielPunkt() { return !amRechnen() && akt().zielfest && !P.bull ? zielVon[spiel.dran] ??= feldpunkt() : feldpunkt(); }
const UNRUHE = [1.8, 2.1, 2.1, 2.1]; // Schwanken bei „Ruhige Hand“
// P = laufende Partie: { key, art, opt, leute, namen, w: Mitschrift, turnier }
const nachher = (s, f) => plan.push({ s, f }), L = () => P?.leute ?? [], istC = i => istComputer(L()[i] ?? 'g'), amRechnen = () => !!spiel && !!P && istC(spiel.dran), menschen = () => L().filter(l => !istComputer(l)).length, NAMEN = () => P.namen;
/** Einstellungen der Person, die gerade wirft: Profil, Gast oder (im Menü und beim Computer) das gewählte Profil */
function akt() { const l = spiel && P && zustand !== 'menue' ? L()[spiel.dran] : null; if (l === 'g') return gaeste[spiel.dran] ??= { stufe: ich().stufe, hand: ich().hand, gesehen: 1, gewohnt: { ...NEU }, pfeil: { ...ICH, farbe: 2, muster: 1 } }; return l && istProfil(l) && profile.find(p => p.id === profilId(l)) || ich(); }
const ruhig = () => akt().hand === 1, verb = (i, du, sie) => NAMEN()[i] === 'Du' ? 'Du ' + du : NAMEN()[i] + ' ' + sie, einsetzen = s => s.replace(/\{(\d)\}/g, (_, i) => NAMEN()[i]).replace(/^Du (verliert|ist|fliegt)/, (_, v) => 'Du ' + { verliert: 'verlierst', ist: 'bist', fliegt: 'fliegst' }[v]);
function namen(l) { const roh = l.map(q => istProfil(q) ? profile.find(p => p.id === profilId(q))?.name ?? '?' : q === 'g' ? 'Gast' : q === 'cG' ? 'Geist' : q[1] === 'K' ? charakter(q.slice(2).split('@')[0], eigene)?.n ?? 'Computer' : l.length > 4 ? 'Comp.' : 'Computer'), z = {}; return roh.map(n => { z[n] = (z[n] ?? 0) + 1; return roh.filter(q => q === n).length > 1 ? `${n} ${z[n]}` : n; }); }
// Computergegner: gewählte Kennung, gemessene Werte der Person, fertiger Gegner
const geistVon = (p, start = W.match.start) => p.geist?.[geistart({ start, aus: ['doppel', 'einfach', 'master'][W.match.aus], doppelAn: W.match.an })];
const computerId = () => W.staerke < 5 ? 'c' + W.staerke : W.staerke === 6 ? 'cE' : W.staerke === 7 ? 'cK' + W.char : W.staerke === 8 && W.art === 'x01' && geistVon(ich()) ? 'cG' : 'cA' + (W.staerke === 5 ? W.anpass : 1);
const quelle = (l = [], w) => { const q = l.find(istProfil), p = q && profile.find(x => x.id === profilId(q)) || ich(); return { form: p.form, z: summe(p), eigene, werte: W.werte, w }; };
/** Können einer Person für den Vorschlag beim Vorsprung; null = noch unbekannt */
function koennen(l) { if (istProfil(l)) { const w = werteVon('cA1', quelle([l])); return w.basis ? w : null; } return l === 'g' ? null : werteVon(l, quelle(leute())) ?? stufenwerte(+l[1]); }
function baueGegner(p, W2 = []) {
  return p.leute.map((l, i) => { if (!istComputer(l)) return null; const b = gegnerVon(l, quelle(p.leute, W2[i])); if (l !== 'cG') return b; const o = p.leute.find(istProfil), q = o && profile.find(x => x.id === profilId(o)), g = q?.geist?.[geistart({ ...p.opt, start: p.opt.starts?.[i] ?? p.opt.start })]; return g ? { ...b, legs: g.legs } : b; });
}
/** wer nach der Auswahl im Menü mitspielt */
function leute() { const [a, b] = PERSONEN[REGELN(W.art)] ?? [1, 8], eins = 'p:' + ich().id, c = computerId(); let l = W.geg === 'mehrere' ? [eins, ...W.mehr] : W.geg === 'allein' ? [eins] : [eins, W.geg === 'computer' ? c : W.geg]; l = l.filter((q, i) => !istProfil(q) || (profile.some(p => p.id === profilId(q)) && l.indexOf(q) === i)).slice(0, b); while (l.length < a) l.push(c); return l; }
const vorn = new THREE.Vector3(0, 0, 1), richtung = (x, y, z) => new THREE.Quaternion().setFromUnitVectors(vorn, new THREE.Vector3(x, y, z).normalize()), GRIFFLAGE = richtung(.10, -.62, .78);
function neuerPfeil(s) { const p = bauePfeil(s ? GEGNER : akt().pfeil); szene.add(p.g, p.schatten); return p; }
function entferne(p) { szene.remove(p.g, p.schatten); p.weg(); }
function handort() { const r = rahmen.hand; return [r.left + r.width / 2, r.top + r.height * (B > H ? .34 : .24)]; }
function inDieHand() { if (handPfeil) entferne(handPfeil); handPfeil = neuerPfeil(amRechnen()); handPfeil.auf = 0; handPfeil.versatz = [0, 0]; }

// ------------------------------------------------------------ Ablauf
function sage(t, s = 3) { const e = $('sage'); e.textContent = t; e.style.opacity = 1; clearTimeout(sage.u); if (s) sage.u = setTimeout(() => { e.style.opacity = 0; }, s * 1000); }
const stille = () => { $('sage').style.opacity = 0; };
function ansage(t, dauer = 1.2, toll = false) { const e = $('ansage'); e.textContent = t; e.className = ''; void e.offsetWidth; e.style.setProperty('--t', dauer + 's'); e.className = 'auf' + (toll ? ' toll' : '') + (t.length > 5 ? ' lang' : ''); }
/** Vorsprung gilt nur für genau die Leute, für die er eingestellt wurde */
function mitVorsprung(o, l) { const V = W.vorsprung; if (!V || V.l !== l.join() || l.length < 2) return o; if (V.ab.some(d => d)) o.starts = V.ab.map(d => Math.max(101, o.start - d)); if (V.legs.some(d => d)) o.vorab = V.legs.map(d => Math.min(d, o.legs - 1)); return o; }
/** Übung vom Trainer oder Aufgabe des Tages */
function uebung(p, b) { W.ich = p.id; starte({ key: b.key ?? b.art, art: b.art, opt: lose(b.art, 1, { ...b.opt }), leute: ['p:' + p.id], namen: [p.name], w: [], ...(b.tag ? { tag: b.tag } : { trainer: 1 }) }); }
function beginne() { const k = W.art, art = REGELN(k), l = leute(); starte({ key: k, art, opt: lose(art, l.length, art === 'x01' ? mitVorsprung(T.spieloptionen(W.match), l) : optionen(k)), leute: l, namen: namen(l), w: [] }); }
function starteMatch(f, l, n, turnier, w) { const p = { key: 'x01', art: 'x01', opt: T.spieloptionen(f), leute: l, namen: n, w: [], turnier }; p.bots = baueGegner(p, w); starte(p); }
const nochmal = () => { const { key, art, opt, leute: l, namen: n, tag, trainer } = P, o = { ...opt }; delete o.anfang; delete o.zahlen; delete o.aufgaben; starte({ key, art, opt: lose(art, l.length, o), leute: l, namen: n, w: [], tag, trainer }); };
/** beginnt eine Partie oder setzt eine angefangene fort (Mitschrift nicht leer) */
function starte(p) {
  aufraeumen(); stand = []; zielVon = []; platzJetzt = 0; P = p; P.bots ??= baueGegner(p); gaeste = []; const n = p.leute.length; if (p.art === 'x01' && n > 1 && p.opt.anfang === undefined) { if (W.wer === 2) P.bull = true; else p.opt.anfang = W.anfang = W.wer ? Math.floor(Math.random() * n) : ((W.anfang ?? -1) + 1) % n; }
  let alt = []; if (P.bull) spiel = new Ausbullen(n, {}); else { const r = nachspielen(p); spiel = r.spiel; if (r.fertig) spiel.weiter(); alt = spiel.pfeile; } merke(); merkeOffen();
  $('menue').classList.add('weg'); $('spiel').classList.remove('weg'); werkstatt = false; tafel(); groesse(); ort ??= null; zustand = 'menue'; if (!ort) setzeKamera(0); zustand = 'einlauf'; ton.pegel(.7); feiert(.5, 2.2);
  for (const t of alt) if (t.x !== undefined && Math.hypot(t.x, t.y) <= 338) { const q = neuerPfeil(amRechnen()); q.mm = [t.x, t.y]; q.art = 'brett'; q.q1 = richtung((Math.random() - .5) * .16, .2 + Math.random() * .12, 1); q.g.position.set(t.x / 1000, t.y / 1000, -.011); q.g.quaternion.copy(q.q1); schatten(q); stecken.push(q); }
  zielort = zielPunkt(); zustand = 'flug'; const los = () => aufnahme(); if (W.raum === 0) { fahre(1.9, los); sage(P.bull ? 'Wurf aufs Bull: Wer am nächsten ist, fängt an' : `${spielname()}${spiel.n > 1 ? ' – ' + (p.w.length ? verb(spiel.dran, 'bist dran', 'ist dran') : verb(spiel.dran, 'fängst an', 'fängt an')) : ''}`, P.bull ? 3 : 2); if (!P.bull && !p.w.length) ton.ruf('los', .5); } else los();
}
const turnierVon = p => p.turnier && turniere.find(t => t.id === p.turnier.id);
/** angefangene Partie merken: freie Spiele an einem Platz, Turnierspiele beim Turnier */
function merkeOffen(weg = false) { const v = weg ? null : P; if (P.turnier) { const t = turnierVon(P); if (t) { t.offen = v; sichereTurniere(); } } else lager.setze('dartOffen', v); }
// Der Saal: Ton und Bild zusammen. staerke 0..1; weit = Kamera fährt zurück und zeigt die jubelnden Leute
function feiert(staerke, dauer, weit = false) { ton.publikum(staerke >= 1 ? 'jubel180' : staerke > .75 ? 'jubelgross' : staerke > .6 ? 'jubel' : 'applaus', .35 + .6 * staerke); if (W.saal || W.raum) return; saal.jubel(staerke, dauer); if (weit) nachher(.55, () => { fern = true; fahre(.8); }); }
function zurueckAnsBrett() { if (!fern) return 0; fern = false; fahre(.75); return .75; }
function aufraeumen() { fern = false; lupe = null; gespannt = reagiert = false; ton.pegel(0); marken.key = null; marken.clear(); saal.leer(); for (const p of [...stecken, ...fliegen]) entferne(p); stecken = []; fliegen.length = 0; plan = []; if (handPfeil) entferne(handPfeil); handPfeil = null; griff = zielen = null; $('lehre').classList.add('weg'); stille(); }
const feldpunkt = () => { const t = spiel.ziel(); return feld(t.z, t.m); };
function aufnahme() { zustand = 'zielen'; zoom = 1; if (!spiel.pfeile.length) { if (!spiel.behaeltZiel) zielort = zielPunkt(); gespannt = reagiert = false; } naechster(); }
function naechster() {
  zustand = 'zielen'; halten = 0; griff = zielen = null; inDieHand(); tafel(); ton.pegel(amRechnen() ? .25 : 0); spannung();
  if (amRechnen()) { zielort = feldpunkt(); nachher(.75 / dranTempo, () => { if (zustand !== 'zielen') return; rechnerWirft(); }); return; }
  if (akt().zielfest && !P.bull) zielort = spiel.behaeltZiel ? zielort : zielPunkt(); else if (spiel.weg?.()) { const w = spiel.weg()[0]; zielort = feld(w.z, w.m); } else if (!(spiel instanceof SPIELE.x01) && !spiel.behaeltZiel) zielort = feldpunkt();
  if (!akt().gesehen) lehre();
}
/** Wurf des Computers. Der Geist wirft die aufgezeichneten Pfeile; sind sie zu Ende, spielt er in deiner Stärke weiter */
function rechnerWirft() {
  const i = spiel.dran, b = P.bots?.[i] ?? +L()[i][1]; if (b.legs && !P.bull && spiel instanceof SPIELE.x01) { const q = b.legs[spiel.legsGesamt.reduce((a, c) => a + c, 0) % b.legs.length]?.[spiel.imLeg[i]]; if (q) { const m = q[0] % 10; return wirf(q[1] ?? 0, q[2] ?? 107, 1, { z: (q[0] - m) / 10, m, draht: q.length < 3 }); } }
  const [x, y] = computer(spiel, b); wirf(x, y);
}
/** Pfeil, der das Leg beenden kann; sieg = er würde das ganze Spiel gewinnen */
function chance() { const w = spiel instanceof SPIELE.x01 && spiel.weg(); return w?.length === 1 ? { feld: feld(w[0].z, w[0].m), sieg: spiel.legIstSieg() } : null; }
// Spannung im Saal: nach zwei Dreifach-20 oder vor dem Pfeil zum Sieg, höchstens einmal je Aufnahme
function spannung() { const P = spiel.pfeile; if (gespannt || !(P.length === 2 && P.every(t => t.z === 20 && t.m === 3) || chance()?.sieg)) return; gespannt = true; ton.publikum('spannung', .7); }
/** eine Reaktion je Aufnahme */
function saalRuft(n, g) { if (reagiert) return; reagiert = true; ton.publikum(n, g); }
function lehre() { const e = $('lehre'), [x, y] = ruhig() ? [rahmen.feld.left + rahmen.feld.width / 2, rahmen.feld.top + rahmen.feld.height * .8] : handort(); e.style.left = x + 'px'; e.style.top = y - 6 + 'px'; e.classList.toggle('weg', ruhig()); sage(ruhig() ? 'Finger aufs Brett legen, zielen, loslassen' : 'Pfeil anfassen und nach oben schnippen', 0); }

/** Pfeil fliegt von der Hand nach (x, y) in mm */
function wirf(x, y, schnell = 1, fest = null) {
  const p = handPfeil, an = amRechnen() ? null : treffer(...zielort); p.fest = fest; p.worauf = an && an.m > 1 ? an.z * 10 + an.m : 0; if (an && !P.bull) zielVon[spiel.dran] = [...zielort]; handPfeil = null; zustand = 'flug'; griff = zielen = null; $('lehre').classList.add('weg'); stille(); ton.spiele('wurf', .5); const r = Math.hypot(x, y); let art = r <= 228 ? 'brett' : r <= 338 ? 'ring' : 'wand';
  // zwei Pfeile können nicht im selben Loch stecken
  if (art === 'brett' && !fest) for (const q of stecken) if (q.mm) { const dx = x - q.mm[0], dy = y - q.mm[1], l = Math.hypot(dx, dy); if (l < 3.4) { const a = l > .1 ? Math.atan2(dy, dx) : Math.random() * 6.3; x = q.mm[0] + 3.4 * Math.cos(a); y = q.mm[1] + 3.4 * Math.sin(a); } }
  if (fest ? fest.draht : art === 'brett' && drahtabstand(x, y) < .7 && Math.random() < STUFEN[akt().stufe].abpraller) art = 'draht';
  Object.assign(p, { mm: [x, y], art, t: 0, dauer: klemm(.40 / schnell, .30, .52), von: p.g.position.clone(), nach: new THREE.Vector3(x / 1000, y / 1000, art === 'wand' ? -.012 : -.011), q0: p.g.quaternion.clone(), q1: richtung((Math.random() - .5) * .16, .20 + Math.random() * .12, 1), bogen: .07 + .05 * Math.random() }); fliegen.push(p);
}
function gelandet(p) {
  const [x, y] = p.mm, t = p.fest && !p.fest.draht ? { z: p.fest.z, m: p.fest.m, p: p.fest.z * p.fest.m } : p.art === 'brett' ? treffer(x, y) : { z: 0, m: 0, p: 0 }; p.zittert = 0;
  if (p.art === 'brett') ton.spiele('treffer', .85); else ton.spiele(p.art, .8);
  if (p.art === 'draht' || p.art === 'wand') { p.faellt = { vx: (Math.random() - .5) * .5, vy: .25, vz: p.art === 'draht' ? 1.1 : .55, vr: 3 + Math.random() * 5, gehoert: false }; } else stecken.push(p);
  t.d = Math.hypot(x, y); const ch = chance(), wer = spiel.dran; if (!P.bull) { const q = p.art === 'brett' ? [t.z, t.m, Math.round(x), Math.round(y)] : p.art === 'draht' ? [0, 0] : [0, 0, Math.round(x), Math.round(y)]; if (p.worauf) { if (q.length < 3) q.push(null, null); q.push(p.worauf); } P.w.push(q); } const e = spiel.wurf(t), sum = spiel.summe; if (e.text) e.text = einsetzen(e.text); tafel(); blinke(t); if (P.bull) return nachBull(t, wer, e); merkeOffen();
  if (p.art === 'draht') ansage('Abpraller', 1.1); else if (e.text === 'Shanghai!') ansage('Shanghai!', 2, true); else if (e.ueber) { ansage('Überworfen', 1.5); saalRuft('stoehn', .8); ton.ruf('0', .7); } else if (!e.leg && !e.sieg) ansage(p.art === 'brett' && t.p ? (t.m === 3 || t.z === 25 || t.m === 2 ? kurz(t) : String(t.p)) : 'Daneben', .85);
  // Der Saal lebt mit, aber nur in den großen Momenten; gewöhnliche Fehlwürfe bleiben still
  if (!e.ueber && !e.leg && !e.sieg) {
    if (e.ende && ch?.sieg) saalRuft('stoehn', .9); else if (e.ende && ch && Math.hypot(x - ch.feld[0], y - ch.feld[1]) < 25) saalRuft('raunen', .8);
    else if (e.ende && sum - t.p === 120 && spiel.pfeile[0].m === 3 && sum < 171) saalRuft('stoehn', .8); else if (t.p === 50) saalRuft('applaus', .4);
  }
  if (e.text && !e.ueber && !e.leg && !e.sieg) { if (e.ende) nachher(.5, () => ansage(e.text, 1.4)); else sage(e.text, 1.6); } if (e.schlecht && !e.sieg) saalRuft('raunen', .6);
  if (!e.ende) { nachher(amRechnen() ? .35 / dranTempo : .30, naechster); return; }
  zustand = 'wechsel'; zoom = 1; ton.pegel(.7); let warte = 1.1;
  if (e.sieg && spiel.verloren) { warte = 2.4; ton.publikum('stoehn', .9); ansage('Ausgeschieden', 2); }
  else if (e.sieg || e.leg) { const klein = ['finish', 'hoch121'].includes(P.art) && !e.sieg; warte = klein ? 2.2 : 4.4; const zl = e.sieg && spiel.sieger >= 0 && P.art === 'x01' && !W.zeitlupe && p.art === 'brett'; feiert(klein ? .7 : e.sieg ? 1 : .85, klein ? 1.8 : 3.6, !klein && !zl); if (zl) { warte += LUPE + 1; nachher(1.3, () => { lupe = { p, t: 0 }; ansage(''); ton.spiele('wurf', .35); }); nachher(1.3 + LUPE, () => { lupe = null; if (!W.raum && !W.saal) { fern = true; fahre(.8); saal.jubel(1, 2.6); } }); } ton.ruf(e.sieg ? 'sieg' : e.satz && 'satz' in ton.worte ? 'satz' : 'leg', .25, 1, .42); if (e.sieg && !W.raum && !W.saal) nachher(.9, () => saal.konfetti()); blitzt = 3.2; ansage(e.sieg ? (spiel.sieger < 0 ? 'Unentschieden' : spiel instanceof SPIELE.x01 ? 'Gewonnen!' : e.text || 'Gewonnen!') : e.text.replace(/^(Leg|Set) für (\d)$/, (_, a, s) => a + ' für ' + (NAMEN()[s] === 'Du' ? 'dich' : NAMEN()[s])), 2.1, spiel.sieger < 0 || !istC(wer)); }
  else if (!e.ueber && sum === 180) { warte = 4.6; feiert(1, 3.8, true); ton.ruf('180', .35, 1, .42); blitzt = 3.4; nachher(.45, () => ansage('180!', 3, true)); }
  else if (!e.ueber && ['x01', 'jagd', 'frei'].includes(P.art)) { warte = 1.75; nachher(.5, () => ansage(String(sum), 1.2, sum >= 100)); ton.ruf(String(sum), .45); if (sum >= 100) { warte = 2.1; feiert(sum >= 140 ? .7 : .45, 1.8); blitzt = sum >= 140 ? 1.2 : .7; } }
  nachher(warte, e.sieg ? ende : () => { const s = zurueckAnsBrett(); s ? nachher(s, abholen) : abholen(); });
}
// Wurf aufs Bull: danach beginnt das Match
function nachBull(t, wer, e) { zustand = 'wechsel'; ansage(t.z === 25 ? 'Bull' : Math.round(t.d) + ' mm', 1.2); if (!e.sieg) return nachher(1.2, abholen); const s = spiel.sieger; sage(verb(s, 'fängst an', 'fängt an'), 2.4); nachher(2.2, () => { const p = { ...P, w: [], opt: { ...P.opt, anfang: s } }; delete p.bull; starte(p); }); }
function abholen() { ton.spiele('zieh', .5); for (const p of stecken) p.raus = 0; nachher(.42, () => { const vorher = spiel.dran, neu = spiel instanceof SPIELE.x01 && spiel.rest.some(r => !r); spiel.weiter(); tafel(); zielort = zielPunkt(); if (neu && spiel.n > 1) sage(`${spiel.ziel_sets > 1 ? 'Sets ' + spiel.sets.join(':') + ', ' : ''}Legs ${spiel.legs.join(':')} – ${verb(spiel.dran, 'fängst an', 'fängt an')}`, 2.4); else if (spiel.n > 1 && (menschen() > 1 || spiel.n > 2) && spiel.dran !== vorher) sage(verb(spiel.dran, 'bist dran', 'ist dran'), 1.6); nachher(.25, () => { const r = spiel.rest?.[spiel.dran]; if (spiel instanceof SPIELE.x01 && spiel.weg?.()) ton.ruf('r' + r, .05, .8); aufnahme(); }); }); }
function ende() {
  fern = false; lupe = null; fahre(1); zustand = 'ende'; ton.pegel(.5); const s = spiel, Z = s.zahl, x01 = P.art === 'x01', komma = x => x.toFixed(1).replace('.', ','), R = einbuchen(P, profile, ARTNAME), N = NAMEN(), t0 = turnierVon(P); const getan = P.tag && s.punkte ? pruefeAufgabe(ich(), P.tag, s.punkte[0]) : null; sichereProfile(); merke(); merkeOffen(true);
  if (t0) { T.trage(t0, P.turnier.wo, T.ergebnis(s)); seite.eingetragen(t0); }
  const M = [], z = (n, f) => M.push([n, Z.map((q, i) => f(q, i))]); if (x01 && s.ziel_sets > 1) z('Sets', (_, i) => s.sets[i]); if (x01 && (s.ziel_legs > 1 || s.ziel_sets > 1)) z('Legs', (_, i) => s.legsGesamt[i]); if (s.punkte) z({ finish: 'Geschafft', golf: 'Schläge', fussball: 'Tore', zielen: 'Treffer', hoch121: 'Höchstes Ziel' }[P.art] ?? 'Punkte', (_, i) => s.punkte[i] || (P.art === 'hoch121' ? '–' : 0)); if (P.art === 'killer') z('Leben', (_, i) => s.leben[i]); if (P.art === 'zielen') z('Quote', (q, i) => Math.round(s.punkte[i] / q.wuerfe * 100) + ' %');
  z('Pfeile', q => q.wuerfe); if (['x01', 'jagd', 'frei'].includes(P.art)) { z('Schnitt', (_, i) => komma(s.schnitt(i))); z('Beste Aufnahme', q => q.best); if (Z.some(q => q.hundertachtzig)) z('180er', q => q.hundertachtzig); }
  const tab = s.n > 3 ? `<table class="werte viele"><tr><th></th>${M.slice(0, 4).map(m => `<th>${m[0]}</th>`).join('')}</tr>${N.map((n, i) => `<tr><td>${n}</td>${M.slice(0, 4).map(m => `<td>${m[1][i]}</td>`).join('')}</tr>`).join('')}</table>` : `<table class="werte">${s.n > 1 ? `<tr><th></th>${N.map(n => `<th>${n}</th>`).join('')}</tr>` : ''}${M.map(m => `<tr><td>${m[0]}</td>${m[1].map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}</table>`;
  const titel = s.n === 1 ? (s.verloren ? 'Ausgeschieden' : 'Geschafft!') : s.sieger < 0 ? 'Unentschieden' : verb(s.sieger, 'hast gewonnen!', 'hat gewonnen'), neu = R.map((r, i) => r?.neu ? (N[i] === 'Du' || s.n === 1 ? 'Neuer Rekord!' : `Neuer Rekord für ${N[i]}!`) : '').filter(Boolean).join(' '), v = s.n === 1 && !x01 && R[0]?.verlauf?.length ? `<small>Letzte Male: ${R[0].verlauf.slice(-5).map(q => wertText(ARTNAME[P.art], q[1])).join(' · ')}</small>` : '';
  const E = L().map((l, i) => { const p = istProfil(l) && profile.find(q => q.id === profilId(l)); return p ? seite.ehre(p).map(e => `Erfolg${s.n > 1 && N[i] !== 'Du' ? ' für ' + N[i] : ''}: ${e.n}`) : []; }).flat(); if (getan !== null) return seite.aufgabe(ich(), menue, getan ? `Geschafft! ${s.punkte[0]} von ${ich().tag.a.ziel}.` : `${s.punkte[0]} von ${ich().tag.a.ziel}. Versuch es noch einmal!`);
  const t = blatt(`<h1>${titel}</h1>${neu ? `<small class="rekord">${neu}</small>` : ''}${E.map(e => `<small class="rekord">${e}</small>`).join('')}${tab}${v}${P.art === 'frei' && P.w.length ? '<canvas class="wurfbild"></canvas>' : ''}`, t0 ? [[t0.karriere ? 'Weiter in der Karriere' : 'Weiter im ' + (t0.art === 'liga' ? 'Spielplan' : 'Turnier'), () => { zurueckInsMenue(); seite.turnier(t0); }, 'los'], HEIM] : [['Noch einmal', nochmal, 'los'], P.trainer ? ['Trainer', () => { const p = ich(); zurueckInsMenue(); seite.trainer(p, menue); }] : ['Anderes Spiel', menue], HEIM], true); const c = t.querySelector('canvas'); if (c) wurfbild(c, P.w.filter(w => w[2] != null).map(w => [w[2], w[3]]));
}

// ------------------------------------------------------------ Punktetafel wie im Fernsehen
const KREUZ = ['', '<svg viewBox="0 0 20 20" width="18" height="18" stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M4 16L16 4"/></svg>', '<svg viewBox="0 0 20 20" width="18" height="18" stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M4 16L16 4M4 4l12 12"/></svg>', '<svg viewBox="0 0 20 20" width="20" height="20" stroke="#ffe14a" fill="none" stroke-width="2.6" stroke-linecap="round"><circle cx="10" cy="10" r="8.300"/><path d="M5.500 14.500l9-9M5.500 5.500l9 9"/></svg>'];
/** Kopf und Spalten der Tafel: [Überschrift, Wert je Person, Klasse]; die letzte Spalte ist die große */
function spalten() {
  const s = spiel, r = `Runde ${Math.min(s.runde + 1, s.runden)} von ${s.runden}`, pkt = ['Punkte', i => s.punkte[i]], n = spielname(), ziele = z => z === 'D' ? 'Doppel' : z === 'T' ? 'Dreifach' : z === 25 ? 'Bull' : z; if (P.bull) return ['Wurf aufs Bull', [['Abstand', i => s.d[i] === undefined ? '–' : Math.round(s.d[i])]]];
  switch (P.art) {
    case 'x01': { const l = s.ziel_legs > 1; return s.ziel_sets > 1 ? [`Auf ${s.ziel_sets} Sets`, [['Sets', i => s.sets[i]], ['Legs', i => s.legs[i]], ['Rest', i => s.rest[i]]]] : [l ? `Auf ${s.ziel_legs} Legs` : n + (s.aus === 'doppel' ? ', Doppel-Aus' : ''), [...(l ? [['Legs', i => s.legs[i]]] : []), ['Schnitt', i => s.schnitt(i).toFixed(0), l ? 'kann' : ''], ['Rest', i => s.rest[i]]]]; }
    case 'finish': return [`Finish ${s.runde + 1} von ${s.runden}`, [['Geschafft', i => s.punkte[i]], ['Rest', i => i === s.dran ? s.rest : '–']]];
    case 'uhr': return [n, [['Pfeile', i => s.zahl[i].wuerfe], ['Ziel', i => s.stand[i] > 21 ? '✓' : s.tafel(i).gross]]];
    case 'killer': return ['Killer', [['Zahl', i => s.zahlen[i]], ['Killer', i => s.killer[i] ? 'ja' : '–'], ['Leben', i => s.leben[i]]]];
    case 'halb': return [`Halbieren, Ziel ${ziele(s.ziele[s.runde] ?? 25)}`, [pkt]];
    case 'golf': return [`Loch ${Math.min(s.runde + 1, s.runden)} von ${s.runden}`, [['Schläge', i => s.punkte[i]]]];
    case 'fussball': return [`Fußball bis ${s.tore}`, [['Ball', i => s.ball === i ? '●' : ''], ['Tore', i => s.punkte[i]]]];
    case 'fuenfer': case 'rauswerfen': return [`${n} bis ${s.bis}`, [pkt]];
    case 'scram': return [`Scram, noch ${20 - s.zu.size} offen`, [['Aufgabe', i => s.halb === i ? 'schließt' : 'punktet'], pkt]];
    case 'frei': return [n, [['Pfeile', i => s.zahl[i].wuerfe], ['Schnitt', i => s.schnitt(i).toFixed(0)]]];
    case 'zielen': return [`Aufnahme ${Math.min(s.runde + 1, s.runden)} von ${s.runden}`, [['Quote', i => s.zahl[i].wuerfe ? Math.round(s.punkte[i] / s.zahl[i].wuerfe * 100) + ' %' : '–'], ['Treffer', i => s.punkte[i]]]];
    case 'bob': return [`Bob’s 27, ${s.runde < 20 ? 'Doppel ' + (s.runde + 1) : 'Bull'}`, [['Punkte', i => s.raus[i] ? 'raus' : s.punkte[i]]]];
    case 'hoch121': return [`Versuch ${Math.min(10, s.versuch[s.dran] + 1)} von 10`, [['Pfeile', i => 9 - 3 * s.auf[i] - (i === s.dran ? s.pfeile.length % 3 : 0)], ['Rest', i => s.rest[i]]]];
    default: return [`${n}, ${r}`, [pkt]];
  }
}
const farbe = i => { const p = istProfil(L()[i]) && profile.find(q => q.id === profilId(L()[i])); return p && spiel.n > 1 ? `box-shadow:inset 6px 0 ${FARBEN[p.farbe]}` : ''; };
function tafel() {
  const s = spiel, N = NAMEN(), cr = P.art === 'cricket' && !P.bull, dran = i => s.dran === i && s.n > 1 ? 'dran' : '', eng = cr && s.n < 5; $('tv').className = eng ? 'eng' + (s.tactics ? ' mehr' : '') : s.n > 2 ? 'klein' : ''; if (document.body.classList.contains('cr') !== eng) document.body.classList.toggle('cr', eng);
  if (eng) $('tv').innerHTML = `<table><tr><th>Cricket</th>${s.felder.map(z => `<th>${z === 25 ? 'B' : z}</th>`).join('')}<th>${s.n > 1 ? 'Pkt.' : ''}</th></tr>${s.zahl.map((_, i) => `<tr class="${dran(i)}"><td style="${farbe(i)}">${N[i]}</td>${s.felder.map(z => `<td class="${s.alleZu(z) ? 'fertig' : ''}">${KREUZ[s.kreuze[i][z]]}</td>`).join('')}<td class="gross">${s.tafel(i).gross}</td></tr>`).join('')}</table>`;
  else {
    const [kopf, S] = cr ? ['Cricket', [['', i => s.felder.filter(z => s.zu(i, z)).length + '/' + s.felder.length], ['Punkte', i => s.punkte[i]]]] : spalten(), g = S[S.length - 1];
    if (s.n > 4) $('tv').innerHTML = `<div class="paare"><u>${kopf}${S.length > 1 ? `<span>${N[s.dran]}: ${S.slice(0, -1).filter(q => q[0] !== 'Schnitt').map(q => q[0] + ' ' + q[1](s.dran)).join(', ')}</span>` : ''}</u>${N.map((n, i) => `<div class="${dran(i)} ${s.leben && !s.leben[i] || s.raus?.[i] ? 'aus' : ''}" style="${farbe(i)}"><i>${n}</i><b>${g[1](i)}</b></div>`).join('')}</div>` + (cr ? `<div class="kr">${s.felder.map(z => `<span class="${s.alleZu(z) ? 'fertig' : ''}">${z === 25 ? 'B' : z}<i>${KREUZ[s.kreuze[s.dran][z]]}</i></span>`).join('')}</div>` : '');
    else $('tv').innerHTML = `<table><tr><th>${kopf}</th>${S.map(q => `<th class="${q[2] ?? ''}">${q[0]}</th>`).join('')}</tr>${s.zahl.map((_, i) => `<tr class="${dran(i)}"><td style="${farbe(i)}">${N[i]}</td>${S.map((q, j) => `<td class="${j === S.length - 1 ? 'gross' : q[2] ?? ''}">${q[1](i)}</td>`).join('')}</tr>`).join('')}</table>`;
  }
  if (Math.abs(tafelhoehe.h - $('tv').offsetHeight) > 1) tafelhoehe();
  $('wuerfe').innerHTML = [0, 1, 2].map(i => { const t = s.pfeile[i]; return `<b class="${t ? (t.m > 1 && t.p ? 'dr' : 'da') : ''}">${t ? kurz(t) : ''}</b>`; }).join('') + `<b class="su">${s.pfeile.length ? s.summe : ''}</b>`;
  const lauf = s.sieger === null, ma = lauf ? s.marken() : { hell: [], dunkel: [] }, w = lauf && !amRechnen() && s.weg?.(), rein = P.art === 'x01' && !P.bull && !s.drin[s.dran] && !amRechnen(), mt = ({ z, m }) => !z ? (m === 2 ? 'Jedes Doppel' : 'Jede Dreifach') : z === 25 ? (m === 2 ? 'Rotes Bull' : 'Bull') : ['', '', 'D', 'T'][m] + z;
  $('weg').innerHTML = rein ? '<span>Erst ein Doppel treffen</span>' : w ? '<span>Aus mit</span>' + w.map(t => `<em>${kurz(t)}</em>`).join('') : ma.hell.length ? '<span>Ziel</span>' + (ma.hell.length > 3 ? '<em>gelbe Felder</em>' : ma.hell.map(q => `<em>${mt(q)}</em>`).join('')) : ''; zeigeMarken(ma);
}
// Felder hervorheben: Ziel heller, gesperrte Felder dunkel
const feldform = (z, m) => { const a = z && z < 25 ? Math.atan2(...feld(z, 3).reverse()) : 0, b = Math.PI / 20, [r0, r1] = z === 25 ? [m === 1 ? .00635 : 0, m === 2 ? .00635 : .0159] : m === 3 ? [.099, .107] : m === 2 ? [.162, .170] : [.0159, .170]; return z && z < 25 ? new THREE.RingGeometry(r0, r1, 12, 1, a - b, 2 * b) : new THREE.RingGeometry(r0, r1, 64); };
const marken = new THREE.Group(), HELL = new THREE.MeshBasicMaterial({ color: 0xffe14a, transparent: true, opacity: .25, depthWrite: false }), DUNKEL = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .66, depthWrite: false }); marken.position.z = .0003; szene.add(marken);
function zeigeMarken(ma) { const k = JSON.stringify(ma); if (k === marken.key) return; marken.key = k; for (const m of marken.children) m.geometry.dispose(); marken.clear(); for (const [A, st] of [[ma.hell, HELL], [ma.dunkel, DUNKEL]]) for (const q of A) { const m = new THREE.Mesh(feldform(q.z, q.m), st); m.renderOrder = 4; marken.add(m); } }
// getroffenes Feld leuchtet kurz auf
const leuchte = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); leuchte.position.z = .0004; leuchte.renderOrder = 5; szene.add(leuchte);
function blinke(t) { if (!t.p) return; const [x, y] = feld(t.z, t.m === 1 ? 3 : t.m), a = Math.atan2(y, x), b = Math.PI / 20, r = Math.hypot(...spiel.pfeile.length ? (stecken.length ? stecken[stecken.length - 1].mm : [0, 0]) : [0, 0]); leuchte.geometry.dispose(); leuchte.geometry = t.z === 25 ? new THREE.RingGeometry(t.m === 2 ? 0 : .00635, t.m === 2 ? .00635 : .0159, 40) : new THREE.RingGeometry(...(t.m === 3 ? [.099, .107] : t.m === 2 ? [.162, .170] : r < 103 ? [.0159, .099] : [.107, .162]), 12, 1, a - b, 2 * b); leuchte.material.opacity = .75; }

// ------------------------------------------------------------ Bedienung
// Auf dem Brett schieben oder tippen = zielen. Pfeil anfassen, nach oben schnippen, loslassen = werfen
const nah2 = e => { const [x, y] = handort(); return Math.hypot(e.clientX - x, e.clientY - y) < 95 || (e.clientX > rahmen.hand.left && e.clientY > rahmen.hand.top); };
$('bild').addEventListener('pointerdown', e => {
  ton.wecken(); if ((fern || lupe) && zustand === 'wechsel') { for (const q of plan) q.s = 0; return; } if (amRechnen()) { dranTempo = 3; return; } if (zustand !== 'zielen' || griff || zielen || !handPfeil) return; try { $('bild').setPointerCapture(e.pointerId); } catch { /* Finger schon wieder weg */ } stille();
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
    const A = akt(), [zx, zy] = aufSchirm(...zielort), zw = Math.atan2(zx - g.x0, g.y0 - zy) * 180 / Math.PI, f = auswerten(s, A.gewohnt, A.stufe, WAHL.gewicht[A.pfeil.gewicht], zw), z = zittern(uhr, A.stufe, halten), r = streu(1.6); fehlversuche = 0; A.gesehen = 1; sichereProfile();
    zuletzt = { ...f, z }; wirf(zielort[0] + z[0] + f.dx + r[0], zielort[1] + z[1] + f.dy + r[1], klemm(s.v / A.gewohnt.v, .8, 1.3)); if (Math.abs(f.dv) > .32) nachher(.55, () => sage(f.dv > 0 ? 'Etwas zu fest' : 'Etwas zu sacht', 1.5)); return;
  }
  if (zielen?.id !== e.pointerId) return; const z = zielen; zielen = null;
  if (ruhig()) { if (n !== 'pointerup' || z.ab) { halten = 0; return; } const A = akt(), w = zittern(uhr, A.stufe, halten), k = UNRUHE[A.stufe], r = streu([4, 6, 9, 12][A.stufe]); A.gesehen = 1; sichereProfile(); wirf(zielort[0] + w[0] * k + r[0], zielort[1] + w[1] * k + r[1]); return; }
  if (n === 'pointerup' && z.weg < 8) zielort = begrenze(...aufBrett(e.clientX, e.clientY)); zoom = 1.25;
});
// Regler an der Abwurflinie: ziehen oder tippen, rastet in der Mitte ein
function zeigeStand() { const an = !!spiel && !!P && !amRechnen() && !ruhig() && ['zielen', 'flug', 'wechsel'].includes(zustand) && !fern && !lupe, e = $('stand'); if (an !== zeigeStand.an) { zeigeStand.an = an; e.classList.toggle('weg', !an); $('sage').classList.toggle('hoch', an); } if (an) { const v = Math.round(platz()); if (v !== zeigeStand.v) { zeigeStand.v = v; e.style.setProperty('--v', (v + SEITE) / (2 * SEITE)); e.setAttribute('aria-valuenow', v); } } }
const stelleMich = e => { const r = $('linie').getBoundingClientRect(), v = klemm((e.clientX - r.left) / r.width * 2 - 1, -1, 1) * SEITE; stand[spiel.dran] = Math.abs(v) < 9 ? 0 : v; };
$('stand').addEventListener('pointerdown', e => { if (griff || zielen || amRechnen()) return; ton.wecken(); $('stand').zieht = e.pointerId; try { $('stand').setPointerCapture(e.pointerId); } catch { /* Finger schon wieder weg */ } stelleMich(e); });
$('stand').addEventListener('pointermove', e => { if ($('stand').zieht === e.pointerId && !amRechnen()) stelleMich(e); });
for (const n of ['pointerup', 'pointercancel']) $('stand').addEventListener(n, () => { $('stand').zieht = null; });
let zuletzt = null; $('pause').addEventListener('click', () => { ton.wecken(); pause(); });

// ------------------------------------------------------------ Blätter
const PFEILE = ['<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>'], stube = () => { try { return window.Spielestube ?? window.parent.Spielestube; } catch { return null; } }, HEIM = ['Hauptmenü', () => stube()?.verlassen()]; // im Browser steckt Dart in einem Rahmen, die Stube liegt außen
function blatt(html, K, mitte = false) {
  $('menue').className = 'blatt' + (mitte ? ' mitte' : ''); const t = $('tafel'); t.innerHTML = html; const k = document.createElement('div'), mehr = document.createElement('div'); k.className = 'knoepfe'; mehr.className = 'knoepfe mehr'; for (const [n, f, art] of K) { if (n === 'Hauptmenü' && !stube()) continue; const b = document.createElement('button'); b.className = 'gross2 ' + (art === 'mehr' ? '' : art ?? ''); b.textContent = n; b.onclick = () => { ton.wecken(); f(); }; (art === 'mehr' ? mehr : k).append(b); } t.append(k); if (mehr.children.length) { k.classList.add('davor'); t.append(mehr); } t.scrollTop = 0; return t;
}
function reihe(t, vor, name, werte, i, f) { const r = document.createElement('div'); r.className = 'reihe'; const ohne = name.replace(/<[^>]*>/g, ''); r.innerHTML = `<span>${name}</span><button aria-label="${ohne} zurück">${PFEILE[0]}</button><b>${werte[i]}</b><button aria-label="${ohne} weiter">${PFEILE[1]}</button>`; const [a, b] = r.querySelectorAll('button'); const g = d => { ton.wecken(); i = (i + d + werte.length) % werte.length; r.querySelector('b').innerHTML = werte[i]; f(i); merke(); }; a.onclick = () => g(-1); b.onclick = r.querySelector('b').onclick = () => g(1); t.insertBefore(r, vor); }
const zurueckInsMenue = () => { aufraeumen(); $('ansage').className = ''; zustand = 'menue'; werkstatt = false; P = null; if (ort) fahre(1.1); $('spiel').classList.add('weg'); };
function menue() {
  zurueckInsMenue(); const k = W.art, x01 = k === 'x01', offen = lager.hole('dartOffen', null), gilt = offen?.w?.length && offen.leute?.every(l => !istProfil(l) || profile.some(p => p.id === profilId(l)));
  const t = blatt('<h1>Dart</h1>', [['Los geht’s', beginne, 'los'], ...(gilt ? [[`Weiterspielen: ${offen.art === 'x01' ? offen.opt.start : WAHLEN[offen.key][0]}`, () => fortsetzen(offen), 'voll']] : []), ['Karriere', () => seite.karriere(), 'mehr'], ['Turnier und Liga', () => seite.turniere(), 'mehr'], [aufgabe(ich()).fertig ? 'Heute geschafft ✓' : 'Aufgabe des Tages', () => seite.aufgabe(ich(), menue2), 'mehr'], ['Trainer', () => seite.trainer(ich(), menue2), 'mehr'], ['Profile und Statistik', () => seite.profile(), 'mehr'], ...(x01 ? [['Regeln', regeln, 'mehr']] : []), ['Brett und Pfeile', () => anpassen(ich(), menue), 'mehr'], ['So geht’s', () => hilfe(menue), 'mehr'], ...(stube() ? [['Hauptmenü', HEIM[1], 'mehr']] : [])]), kn = t.querySelector('.knoepfe'), neu = () => { const y = t.scrollTop; menue2(); $('tafel').scrollTop = y; }, r = (n, w, i, f, still) => reihe(t, kn, n, w, i, j => { f(j); if (!still) neu(); });
  const gr = GRUPPEN.findIndex(g => g[1].includes(k)), M = W.match, klein = q => { const s = document.createElement('small'); s.textContent = q; t.insertBefore(s, kn); };
  r('Art', GRUPPEN.map(g => g[0]), gr, i => { W['art' + gr] = k; W.art = W['art' + i] ?? GRUPPEN[i][1][0]; });
  if (!x01) { const G = GRUPPEN[gr][1], [, txt, O = []] = WAHLEN[k]; r(gr === 2 ? 'Übung' : 'Spiel', G.map(i => WAHLEN[i][0]), G.indexOf(k), i => { W.art = G[i]; }); klein(Array.isArray(txt) ? txt[wahl(k, 0)] : txt); O.forEach((o, j) => r(o[0], o[1], wahl(k, j), i => { (W.opt[k] ??= [])[j] = i; })); }
  else {
    const v = vorlage(), namen = VORLAGEN.map(q => q[0]), zahlen = n => Array.from({ length: n }, (_, i) => i + 1), S = M.sets > 1;
    r('Format', v < 0 ? [...namen, 'Eigenes'] : namen, v < 0 ? namen.length : v, i => { if (VORLAGEN[i]) Object.assign(M, VORLAGEN[i][1]); });
    r('Sets zum Sieg', zahlen(7).map(n => n > 1 ? zahlwort(n, 'Set') : 'Ohne Sets'), M.sets - 1, i => { M.sets = i + 1; if (i) M.legs = Math.min(M.legs, 11); });
    r(S ? 'Legs pro Set' : 'Legs zum Sieg', zahlen(S ? 11 : 18).map(n => zahlwort(n, 'Leg')), M.legs - 1, i => { M.legs = i + 1; });
    r('Punkte', PUNKTE, PUNKTE.indexOf(M.start), i => { M.start = PUNKTE[i]; });
  }
  const [von, bis] = PERSONEN[REGELN(k)] ?? [1, 8]; if (profile.length > 1) r('Spielt', profile.map(p => p.name), profile.indexOf(ich()), i => { W.ich = profile[i].id; if (W.geg === 'p:' + W.ich) W.geg = 'computer'; W.mehr = W.mehr.filter(l => l !== 'p:' + W.ich); });
  if (bis > 1) { const G = [...(von < 2 ? [['allein', 'Allein']] : []), ['computer', 'Computer'], ...profile.filter(p => p !== ich()).map(p => ['p:' + p.id, p.name]), ['g', 'Gast'], ...(bis > 2 ? [['mehrere', 'Mehrere']] : [])]; let i = G.findIndex(g => g[0] === W.geg); if (i < 0) i = G.findIndex(g => g[0] === 'computer');
    r('Gegner', G.map(g => g[1]), i, j => { W.geg = G[j][0]; if (W.geg === 'mehrere' && !W.mehr.length) W.mehr = ['g', computerId()]; }); const g = G[i][0]; if (W.geg !== g) W.geg = g;
    if (g === 'computer') { const C = [...STAERKE, 'Adaptiv', 'Eigene Werte', 'Charakter', ...(x01 ? ['Dein Geist'] : [])], j = Math.min(W.staerke, C.length - 1); if (j !== W.staerke) W.staerke = 5; r('Computer', C, W.staerke, i => { W.staerke = i; }); computerZeile(t, kn, r, klein, neu); } if (g === 'mehrere') { const b = document.createElement('button'); b.className = 'zeile'; b.innerHTML = `<b>${namen(leute()).join(', ')}</b><em>Ändern</em>`; b.onclick = wer; t.insertBefore(b, kn); } }
  if (x01) { const l = leute(), o = mitVorsprung(T.spieloptionen(M), l); if (o.starts || o.vorab) klein('Vorsprung: ' + namen(l).map((n, i) => [o.starts && o.starts[i] < o.start ? o.starts[i] + ' Punkte' : '', o.vorab?.[i] ? zahlwort(o.vorab[i], 'Leg') : ''].filter(Boolean).join(' und ')).map((q, i) => q && `${namen(l)[i]} ${q}`).filter(Boolean).join(', ')); }
  r('Zielen', STUFEN.map(q => q.name), ich().stufe, i => { ich().stufe = i; sichereProfile(); }, true);
}
/** was zum gewählten Computergegner noch einzustellen ist */
function computerZeile(t, kn, r, klein, neu) {
  const knopf = (h, f) => { const b = document.createElement('button'); b.className = 'zeile'; b.innerHTML = h + '<em>Ändern</em>'; b.onclick = () => { ton.wecken(); f(); }; t.insertBefore(b, kn); }, w = werteVon(computerId(), quelle());
  if (W.staerke === 5) { r('Stärke', ADAPTIV, W.anpass, i => { W.anpass = i; }); klein(`${werteText(w)}. ${w.basis ? 'Grundlage: ' + w.basis : 'Noch keine Matches gemessen, darum Hobby'}.`); }
  else if (W.staerke === 6) knopf(`<b>${werteText(W.werte)}</b>`, () => seite.eigeneWerte(menue2));
  else if (W.staerke === 7) { const c = charakter(W.char, eigene) ?? charakter('k1'); knopf(`<b>${c.n}</b><span>Average ${Math.round(c.a)}</span>`, () => seite.charaktere(id => { W.char = id; merke(); menue2(); }, menue2)); }
  else if (W.staerke === 8) { const g = geistVon(ich()); klein(g ? `Dein bestes Match, Pfeil für Pfeil: Schnitt ${g.schnitt.toFixed(1).replace('.', ',')}, vom ${new Date(g.am).toLocaleDateString('de-DE')}.` : `Für ${W.match.start} ist noch kein Match von dir aufgezeichnet. Bis dahin spielt der adaptive Gegner.`); }
}
const menue2 = () => { const f = fahrt; menue(); fahrt = f; }; // Menü neu zeichnen ohne neue Kamerafahrt
const fortsetzen = p => starte(JSON.parse(JSON.stringify(p)));
/** bis zu acht Personen zusammenstellen */
function wer() {
  const t = blatt('<h1>Wer spielt mit?</h1>', [['Fertig', menue2, 'los']]), k = t.querySelector('.knoepfe'), andere = i => profile.filter(p => p !== ich() && !W.mehr.some((l, j) => j !== i && l === 'p:' + p.id)); const s = document.createElement('small'); s.textContent = `${ich().name} beginnt die Liste, bis zu sieben weitere sind möglich.`; t.insertBefore(s, k);
  for (let i = 0; i <= Math.min(6, W.mehr.length); i++) { const G = [['', '–'], ...andere(i).map(p => ['p:' + p.id, p.name]), ['g', 'Gast'], ...STAERKE.map((n, j) => ['c' + j, 'Computer, ' + n]), ['cA1', 'Computer, adaptiv'], ['cE', 'Computer, eigene Werte'], ['cK' + (W.mehr[i]?.startsWith('cK') ? W.mehr[i].slice(2) : W.char), charakter(W.mehr[i]?.startsWith('cK') ? W.mehr[i].slice(2) : W.char, eigene)?.n ?? 'Charakter']]; reihe(t, k, `Platz ${i + 2}`, G.map(g => g[1]), Math.max(0, G.findIndex(g => g[0] === (W.mehr[i] ?? ''))), j => { if (G[j][0]) W.mehr[i] = G[j][0]; else W.mehr.splice(i, 1); merke(); const y = t.scrollTop; wer(); $('tafel').scrollTop = y; }); if (W.mehr[i]?.startsWith('cK')) { const b = document.createElement('button'); b.className = 'zeile'; b.innerHTML = '<span>Charakter</span><b></b><em>Ändern</em>'; b.onclick = () => seite.charaktere(id => { W.mehr[i] = 'cK' + id; merke(); wer(); }, wer); t.insertBefore(b, k); } }
}
function regeln() {
  const t = blatt('<h1>Regeln für das Match</h1>', [['Fertig', () => { merke(); menue2(); }, 'los'], ...(leute().length > 1 ? [['Vorsprung', () => seite.vorsprung(regeln)]] : [])]), k = t.querySelector('.knoepfe'), M = W.match, r = (...a) => reihe(t, k, ...a);
  r('Anfang', ['Frei', 'Nur mit Doppel'], M.an, i => M.an = i); r('Letzter Pfeil', AUSTEXT, M.aus, i => M.aus = i); r('Entscheidung', ['Normal', 'Zwei Legs Vorsprung'], M.vor, i => M.vor = i); r('Wer beginnt', ['Im Wechsel', 'Los', 'Wurf aufs Bull'], W.wer, i => W.wer = i);
  const s = document.createElement('small'); s.textContent = `Zwei Legs Vorsprung gilt ${M.sets > 1 ? 'im letzten Set' : 'im ganzen Spiel'}. Steht es ${M.legs + 2}:${M.legs + 2}, entscheidet ein Leg.`; t.insertBefore(s, k);
}
let muster = null;
/** p: Profil, dessen Pfeile gestaltet werden */
function anpassen(p, zurueck) {
  werkstatt = true; zustand = 'menue'; fahre(.9); const t = blatt('<h1>Brett und Pfeile</h1>', [['Fertig', () => { merke(); sichereProfile(); weg(); werkstatt = false; fahre(.9); zurueck(); }, 'los']]), k = t.querySelector('.knoepfe'), r = (...a) => reihe(t, k, ...a), F = p.pfeil, weg = () => { if (muster) entferne(muster); muster = null; }, neu = () => { weg(); muster = bauePfeil(F); szene.add(muster.g, muster.schatten); }; neu();
  r('Brett', BRETT.map(a => a[0]), W.brett, i => { W.brett = i; einrichten(); }); r('Schutzring', RING.map(a => a[0]), W.ring, i => { W.ring = i; einrichten(); }); r('Raum', ['WM-Bühne', 'Kneipe'], W.raum, i => { W.raum = i; einrichten(); });
  r('Flügel', WAHL.muster, F.muster, i => { F.muster = i; neu(); }); r('Flügelform', WAHL.form, F.form, i => { F.form = i; neu(); }); r('Griff', WAHL.griff, F.griff, i => { F.griff = i; neu(); }); r('Schaft', WAHL.schaft, F.schaft, i => { F.schaft = i; neu(); }); r('Schaftfarbe', WAHL.farbe, F.farbe, i => { F.farbe = i; neu(); });
  r('Gewicht', WAHL.gewicht.map(g => g + ' g'), F.gewicht, i => { F.gewicht = i; neu(); }); const s = document.createElement('small'); s.textContent = 'Leichte Pfeile verzeihen eine schiefe Richtung, schwere ein ungleiches Tempo.'; t.insertBefore(s, k);
  r('Werfen', ['Schnippen', 'Ruhige Hand'], p.hand, i => { p.hand = i; p.gesehen = 0; }); r('Zielmarkierung', ['Springt mit', 'Bleibt stehen'], p.zielfest, i => { p.zielfest = i; }); r('Klang', ['An', 'Aus'], W.ton, i => { W.ton = i; ton.schalter(!W.ton, !W.saal, !W.rufer); }); if (ton.hatRufer) r('Ansager', ['An', 'Aus'], W.rufer, i => { W.rufer = i; ton.schalter(!W.ton, !W.saal, !W.rufer); }); r('Zeitlupe', ['An', 'Aus'], W.zeitlupe, i => { W.zeitlupe = i; }); r('Publikum', ['An', 'Aus'], W.saal, i => { W.saal = i; ton.schalter(!W.ton, !W.saal, !W.rufer); });
}
function hilfe(zurueck) {
  blatt(ruhig() ? '<h1>So geht’s</h1><p><b>Zielen:</b> Finger aufs Brett legen. Das Ziel erscheint über dem Finger und schwankt ein wenig.</p><p><b>Werfen:</b> Im richtigen Moment loslassen.</p><p><b>Abbrechen:</b> Finger nach unten vom Brett ziehen.</p>'
    : '<h1>So geht’s</h1><p><b>Zielen:</b> Auf dem Brett schieben oder ein Feld antippen.</p><p><b>Werfen:</b> Pfeil anfassen, nach oben schnippen, loslassen.</p><p><b>Stehen:</b> Unten den Regler schieben. Stehst du genau vor dem Feld, wirfst du geradeaus.</p><p><b>Treffen:</b> Immer gleich schnippen. Zu fest landet zu hoch, zu sacht zu tief, schief daneben. Das Spiel lernt deinen Schwung mit.</p><p>Die Hand schwankt. Wer zu lange hält, zittert mehr.</p>', [['Verstanden', zurueck, 'los']], true);
}
function pause() { if (zustand === 'ende' || zustand === 'pause') return; const z = zustand; zustand = 'pause'; if (griff || zielen) { griff = zielen = null; halten = 0; } ton.halt(true); $('menue').classList.remove('weg'); const w = () => { $('menue').classList.add('weg'); zustand = z; ton.halt(false); }; const zeige = () => blatt('<h1>Pause</h1>', [['Weiter spielen', w, 'los'], [`Zielmarkierung: ${akt().zielfest ? 'bleibt stehen' : 'springt mit'}`, () => { const A = akt(); A.zielfest = A.zielfest ? 0 : 1; sichereProfile(); zeige(); }], ['So geht’s', () => hilfe(zeige)], ...(spiel.beenden ? [['Training beenden', () => { $('menue').classList.add('weg'); ton.halt(false); if (!P.w.length) return menue(); aufraeumen(); spiel.beenden(); P.beendet = 1; ende(); }]] : []), ...(P.turnier ? [['Zum Turnier', () => { const q = turnierVon(P); ton.halt(false); zurueckInsMenue(); q ? seite.turnier(q) : menue(); }]] : [['Neu beginnen', () => { ton.halt(false); nochmal(); }], ['Anderes Spiel', () => { ton.halt(false); menue(); }]]), HEIM], true); zeige(); }
window.zurueck = () => { if (!spiel || !['zielen', 'flug', 'wechsel'].includes(zustand)) return false; pause(); return true; }; // Zurück-Taste: erst Pause, dann Hauptmenü
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (spiel && ['zielen', 'flug', 'wechsel'].includes(zustand)) pause(); else ton.halt(true); } else if (zustand !== 'pause') ton.halt(false); });

// ------------------------------------------------------------ Bild für Bild
const dq = new THREE.Quaternion(), achse = new THREE.Vector3(1, 0, 0);
function schatten(p) { p.kopie.position.copy(p.g.position); p.kopie.quaternion.copy(p.g.quaternion); }
// Zeitlupe des entscheidenden Pfeils, von der Seite. Antippen kürzt ab
const LUPE = 3.4, blick = new THREE.Vector3();
function zeitlupe(dt) {
  const p = lupe.p, z = p.nach, war = lupe.t; lupe.t += dt; const u = Math.min(1, lupe.t / 2.1), t = 1 - (1 - u) * (1 - .35 * u); p.g.position.lerpVectors(p.von, z, t); p.g.position.y += p.bogen * 4 * t * (1 - t); p.g.quaternion.slerpQuaternions(p.q0, p.q1, weich(Math.min(1, t * 1.25))); p.schatten.visible = t > .55; schatten(p);
  if (war < 2.1 && lupe.t >= 2.1) { p.zittert = 0; ton.spiele('treffer', .8); } const s = z.x > .05 ? -1 : 1, k = weich(Math.min(1, lupe.t / 2.6)); kam.clearViewOffset(); kam.near = .02; kam.fov = B > H ? 34 : 50; kam.aspect = B / H; const f = p.g.position; kam.position.set(f.x + s * (.56 - .16 * k), f.y + .05 + .04 * k, f.z + .28 + .10 * k); blick.copy(f); blick.z += .075 * (1 - .5 * k); kam.lookAt(blick); kam.updateProjectionMatrix();
}
function schritt(dt) {
  if (zustand === 'pause') return; uhr += dt; if (halten) halten += dt;
  if (!fahrt || zustand !== 'flug') for (const q of plan.splice(0)) { q.s -= dt; if (q.s <= 0) q.f(); else plan.push(q); }
  setzeKamera(dt); zeigeStand(); if (lupe) zeitlupe(dt); if (!amRechnen()) dranTempo = 1;
  const STU = akt().stufe, z = zittern(uhr, STU, halten), sp = zustand === 'zielen' && spiel && !amRechnen(), kk = ruhig() ? UNRUHE[STU] : 1; ziel.visible = sp && !!handPfeil && !(griff && !STUFEN[STU].ring) && (!ruhig() || !!zielen && !zielen.ab); if (ziel.visible) { ziel.position.set((zielort[0] + z[0] * kk) / 1000, (zielort[1] + z[1] * kk) / 1000, .002); ziel.scale.setScalar(1 / Math.sqrt(ort.p / (Math.min(rahmen.feld.width, rahmen.feld.height) / .47))); }
  if (handPfeil) { const p = handPfeil, [hx, hy] = handort(); p.auf = Math.min(1, p.auf + dt * 5); if (!griff && (p.versatz[0] || p.versatz[1])) { const k = Math.exp(-dt * 12); p.versatz = p.versatz.map(v => Math.abs(v) < .5 ? 0 : v * k); } const a = 1 - weich(p.auf), st = STUFEN[STU].zittern; p.g.position.copy(inHand(hx + p.versatz[0] + z[0] / st * 2.5, hy + p.versatz[1] + a * 130 + z[1] / st * 2.5)); p.g.quaternion.copy(GRIFFLAGE); p.g.rotateZ(.3); }
  if (muster) { muster.g.visible = true; const q = B > H; muster.g.position.copy(inHand(q ? B * .10 : B * .16, q ? H * .80 : Math.min(H * .40, B * .80), .95)); muster.g.quaternion.copy(richtung(.92, -.10, .38)); muster.g.rotateZ(uhr * .7); }
  for (let i = fliegen.length - 1; i >= 0; i--) { const p = fliegen[i]; if (!p.faellt) { p.t += dt / p.dauer; const t = Math.min(1, p.t); p.g.position.lerpVectors(p.von, p.nach, t); p.g.position.y += p.bogen * 4 * t * (1 - t); p.g.quaternion.slerpQuaternions(p.q0, p.q1, weich(Math.min(1, t * 1.25))); p.schatten.visible = t > .55; schatten(p); if (p.t >= 1) { if (p.art === 'brett' || p.art === 'ring') fliegen.splice(i, 1); gelandet(p); } }
    else { const f = p.faellt; f.vy -= 9.8 * dt; p.g.position.x += f.vx * dt; p.g.position.y += f.vy * dt; p.g.position.z += f.vz * dt; p.g.rotateX(f.vr * dt); schatten(p); p.schatten.visible = p.g.position.z < .25 && p.g.position.y > -1; if (p.g.position.y < BODEN) { ton.spiele('boden', .5); fliegen.splice(i, 1); entferne(p); } } }
  for (let i = stecken.length - 1; i >= 0; i--) { const p = stecken[i]; if (p.zittert !== undefined && p.zittert < .6) { p.zittert += dt; const a = .085 * Math.exp(-p.zittert / .10) * Math.sin(p.zittert * 95); p.g.quaternion.copy(p.q1).multiply(dq.setFromAxisAngle(achse, a)); schatten(p); } if (p.raus !== undefined) { p.raus += dt / .4; p.g.position.z = -.011 + weich(Math.min(1, p.raus)) * 1.1; p.g.position.y -= dt * .9 * p.raus; schatten(p); p.schatten.visible = p.raus < .25; if (p.raus >= 1) { stecken.splice(i, 1); entferne(p); } } }
  if (leuchte.material.opacity > 0) leuchte.material.opacity = Math.max(0, leuchte.material.opacity - dt * 1.7);
  HELL.opacity = .24 + .10 * Math.sin(uhr * 3.2);
  // Gewitter der Bühne: ruhiges Glimmen, beim Jubel zucken die Blitze
  saal.schritt(dt, W.raum === 0 && !W.saal && ort.d > 3.1, B > H ? .52 : 0);
  blitzt = Math.max(0, blitzt - dt); const h = 1 + .035 * Math.sin(uhr * 1.7) + (blitzt ? (Math.sin(uhr * 41) * Math.sin(uhr * 17) > .1 ? .55 : .1) * Math.min(1, blitzt) : 0); wand.material.color.setScalar(h); nah.material.color.setScalar(h); kante.material.color.setRGB(.72 * h, h, .80 * h);
}
let alt = performance.now(); function lauf(t) { const dt = Math.min(.05, Math.max(0, (t - alt) / 1000)); alt = t; schritt(dt); R3.render(szene, kam); requestAnimationFrame(lauf); }
if (PRUEFEN) window.dart = { W, schritt, bild: () => R3.render(szene, kam), wirf, get spiel() { return spiel; }, get zustand() { return zustand; }, saal, ton, get fern() { return fern; }, get zielort() { return zielort; }, set zielort(z) { zielort = z; }, get zuletzt() { return zuletzt; }, get stecken() { return stecken; }, get lupe() { return lupe; }, get eigene() { return eigene; }, computerId, leute, get stand() { return stand; }, get ort() { return ort; }, handort, aufSchirm, menue, beginne, anpassen, lang, tafel, einrichten, starte, fortsetzen, get P() { return P; }, get profile() { return profile; }, get turniere() { return turniere; }, get seite() { return seite; } };
seite = seiten({ $, blatt, reihe, W, merke, ton, ICH, STUFEN, STAERKE, VORLAGEN, menue: () => menue2(), anpassen, starteMatch, uebung, ich, leute, namen, koennen, eigene: () => eigene, sichereEigene, werte: x => werteVon(x.l, quelle([], x.w)), bot: x => gegnerVon(x.l, quelle([], x.w)), fortsetzen, profile: () => profile, turniere: () => turniere, sichereProfile, sichereTurniere, ersetze(p, t, e = []) { profile = p; turniere = t; eigene = e; sichereEigene(); W.vorsprung = null; W.char = 'k1'; for (const q of profile) q.pfeil = { ...ICH, ...q.pfeil }; W.ich = profile[0].id; W.geg = 'computer'; W.mehr = []; merke(); lager.setze('dartOffen', null); sichereProfile(); sichereTurniere(); } });
await einrichten(); groesse(); menue(); fahrt = null; requestAnimationFrame(lauf);
