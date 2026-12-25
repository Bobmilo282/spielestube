// Blätter für Profile, Statistik, Turnier und Liga. U kommt aus dart.js: gemeinsame Bausteine und Daten
import { FARBEN, neuesProfil, sauber, summe, schnitt, schnitt9, sicherung, ausSicherung, istComputer, istProfil, profilId } from './profile.js';
import * as T from './turnier.js';
import { REIHE } from './regeln.js';
import { gegnername, LEUTE } from './gegner.js';
import { extras } from './extras.js';
import { neueErfolge } from './trainer.js';
const FARBNAMEN = ['Grün', 'Rot', 'Blau', 'Gelb', 'Lila', 'Orange', 'Türkis', 'Rosa'], komma = (x, n = 1) => x.toFixed(n).replace('.', ','), datum = t => new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric', year: '2-digit' });
export const punkt = f => `<i class="punkt" style="background:${FARBEN[f] ?? FARBEN[0]}"></i>`;

/** Trefferbild: schlichtes Brett mit allen Pfeilen. P = [[x, y], ...] in mm */
export function wurfbild(c, P) {
  const S = 600, g = c.getContext('2d'), k = S / 2 / 190, ring = (a, b, r0, r1, f) => { g.beginPath(); g.arc(0, 0, r1 * k, a, b); g.arc(0, 0, r0 * k, b, a, true); g.fillStyle = f; g.fill(); }; c.width = c.height = S; g.translate(S / 2, S / 2); g.beginPath(); g.arc(0, 0, S / 2, 0, 7); g.fillStyle = '#0b0e0d'; g.fill();
  REIHE.forEach((z, i) => { const m = i * Math.PI / 10 - Math.PI / 2, a = m - Math.PI / 20, b = m + Math.PI / 20, d = i % 2 === 0; ring(a, b, 15.9, 162, d ? '#1c2220' : '#6f746a'); ring(a, b, 99, 107, d ? '#7c2523' : '#1f6137'); ring(a, b, 162, 170, d ? '#7c2523' : '#1f6137'); g.fillStyle = '#e8efe9'; g.font = '700 26px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(z, Math.cos(m) * 180 * k, Math.sin(m) * 180 * k); });
  ring(0, 7, 6.35, 15.9, '#1f6137'); ring(0, 7, 0, 6.35, '#7c2523'); const viel = P.length > 150; g.fillStyle = viel ? 'rgba(255,225,74,.55)' : 'rgba(255,225,74,.9)'; g.strokeStyle = 'rgba(0,0,0,.6)'; for (const [x, y] of P) { if (Math.hypot(x, y) > 186) continue; g.beginPath(); g.arc(x * k, -y * k, viel ? 5 : 7, 0, 7); g.fill(); g.stroke(); }
}
/** Rekord-Schlüssel lesbar machen */
export function lesbar(id) {
  const c = id.endsWith('c'), k = c ? id.slice(0, -1) : id, mit = c ? ', mit Gegnern' : ''; let m = k.match(/^(\d+)([01])\/([0-3])$/); if (m) return `${m[1]}, ${[1, 2, 3, 5][m[3]]} Leg${+m[3] ? 's' : ''}${m[2] === '1' ? ', einfaches Ende' : ''}${mit}`;
  m = k.match(/^(\d+)s(\d+)\/(\d+)\/(\d)\/(\d)\/(\d)$/); if (m) return `${m[1]}, ${+m[2] > 1 ? m[2] + ' Sets zu ' : ''}${m[3]} Leg${+m[3] > 1 ? 's' : ''}${m[4] === '1' ? ', einfaches Ende' : m[4] === '2' ? ', Doppel oder Dreifach' : ''}${m[5] === '1' ? ', Doppel zum Anfang' : ''}${mit}`;
  const [n, x = ''] = k.split('/'); let t = x.replace(/bereich(\d+),(\d+)/, 'Rest $1 bis $2').replace(/^m([123]),(pfeile\d+),z(\d+)$/, (_, a, b, z) => b + ',' + (z === '25' ? (a === '2' ? 'rotes Bull' : 'Bull') : ['', 'Einfach-', 'Doppel-', 'Dreifach-'][a] + z)).replace(/^(pfeile\d+),z(\d+)$/, (_, b, z) => b + ',' + (z === '25' ? 'Bull' : 'Zahl ' + z)).replace(/pfeile(\d+)/, '$1 Pfeile').replace('ring2', 'nur Doppel').replace('ring3', 'nur Dreifach').replace('tactics1', 'Tactics').replace('cut1', 'Cut-Throat').replace(/runden(\d+)/, '$1 Löcher').replace(/bis\d+|leben\d+|ganz1|tore\d+/g, '');
  return (n === 'Rund um die Uhr' && x === 'ring2' ? 'Doppeltraining' : n + (t ? ', ' + t.split(',').filter(Boolean).join(', ') : '')) + mit;
}
export const wertText = (id, w) => id.startsWith('Golf') ? `${-w} Schläge` : w < 0 ? `${-w} Pfeile` : String(w);

export function seiten(U) {
  const { blatt, reihe, W, merke } = U, kn = t => t.querySelector('.knoepfe'), text = (t, h, klasse = '') => { const e = document.createElement('div'); e.className = klasse; e.innerHTML = h; t.insertBefore(e, kn(t)); return e; }, zeile = (t, h, f) => { const b = document.createElement('button'); b.className = 'zeile'; b.innerHTML = h; b.onclick = () => { U.ton.wecken(); f(); }; t.insertBefore(b, kn(t)); return b; };
  const frage = (h, ja, f, nein) => blatt(`<h1>${h}</h1>`, [[ja, f], ['Abbrechen', nein, 'los']], true), meldung = (h, f) => blatt(`<p style="text-align:center">${h}</p>`, [['Gut', f, 'los']], true);
  function eingabe(titel, wert, fertig, zurueck) {
    const t = blatt(`<h1>${titel}</h1><input id="name" maxlength="14" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done">`, [['Fertig', () => ok(), 'los'], ['Abbrechen', zurueck]], true); U.$('menue').classList.add('oben'); const e = t.querySelector('#name'), ok = () => { const n = sauber(e.value); if (!n) return e.focus(); e.blur(); fertig(n); }; e.value = wert; e.onkeydown = q => { if (q.key === 'Enter') ok(); }; e.focus();
  }

  // ---- Profile
  function profile() {
    const L = U.profile(), t = blatt('<h1>Profile</h1>', [['Neues Profil', () => eingabe('Name', '', n => { const p = neuesProfil(n, L.length % FARBEN.length, { pfeil: { ...U.ICH, farbe: L.length % 5, muster: L.length % 5 } }); L.push(p); U.sichereProfile(); profil(p); }, profile)], ['Fertig', U.menue, 'los'], ['Sichern', sichern], ['Laden', laden]]);
    for (const p of L) { const z = summe(p); zeile(t, `${punkt(p.farbe)}<b>${p.name}</b><span>${z.spiele ? 'Schnitt ' + komma(schnitt(z)) : 'noch kein Match'}</span>`, () => profil(p)); } text(t, 'Namen und Statistiken liegen nur auf diesem Gerät. „Sichern“ speichert sie als Datei.', 'klein');
  }
  function profil(p) {
    const L = U.profile(), t = blatt(`<h1>${punkt(p.farbe)}${p.name}</h1>`, [['Statistik', () => statistik(p), 'los'], ['Trainer', () => X.trainer(p, () => profil(p))], ['Entwicklung', () => X.entwicklung(p, () => profil(p))], ['Erfolge', () => X.erfolge(p, () => profil(p))], ['Umbenennen', () => eingabe('Name', p.name, n => { p.name = n; U.sichereProfile(); profil(p); }, () => profil(p))], ['Pfeile', () => U.anpassen(p, () => profil(p))], ...(L.length > 1 ? [['Löschen', () => frage(`${p.name} mit allen Statistiken löschen?`, 'Löschen', () => { L.splice(L.indexOf(p), 1); if (W.ich === p.id) W.ich = L[0].id; if (W.geg === 'p:' + p.id) W.geg = 'computer'; W.mehr = (W.mehr ?? []).filter(l => l !== 'p:' + p.id); merke(); U.sichereProfile(); const Q = U.turniere(), j = Q.findIndex(q => q.karriere === p.id); if (j >= 0) { Q.splice(j, 1); U.sichereTurniere(); } profile(); }, () => profil(p))]] : []), ['Zurück', profile]]), k = kn(t);
    reihe(t, k, 'Farbe', FARBNAMEN, p.farbe, i => { p.farbe = i; U.sichereProfile(); t.querySelector('h1 i').style.background = FARBEN[i]; }); reihe(t, k, 'Zielen', U.STUFEN.map(s => s.name), p.stufe, i => { p.stufe = i; U.sichereProfile(); }); reihe(t, k, 'Werfen', ['Schnippen', 'Ruhige Hand'], p.hand, i => { p.hand = i; p.gesehen = 0; U.sichereProfile(); });
  }
  const name = l => istProfil(l) ? U.profile().find(p => p.id === profilId(l))?.name ?? 'Gelöschtes Profil' : l === 'g' ? 'Gast' : gegnername(l, U.eigene());
  function statistik(p, korb = 0) {
    const t = blatt(`<h1>${punkt(p.farbe)}${p.name}</h1>`, [['Fertig', () => profil(p), 'los']]), k = kn(t), z = summe(p, [undefined, ['mensch'], ['computer'], ['allein']][korb]), T2 = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`;
    reihe(t, k, 'Matches', ['Alle', 'Gegen Menschen', 'Gegen Computer', 'Allein'], korb, i => statistik(p, i));
    if (!z.spiele) text(t, 'Hier gibt es noch kein beendetes Match.', 'klein'); else {
      const kurz = z.kurz[501] ?? Object.values(z.kurz)[0], ks = z.kurz[501] ? 501 : Object.keys(z.kurz)[0];
      text(t, `<table class="werte zwei">${korb !== 3 ? T2('Gewonnen / verloren', `${z.siege} / ${z.niederlagen}`) : T2('Gespielt', z.spiele)}${T2('Schnitt', komma(schnitt(z)))}${T2('Erste neun Pfeile', komma(schnitt9(z)))}${T2('Bestes Match', z.bestSchnitt ? komma(z.bestSchnitt) : '–')}${T2('Doppelquote', z.dv ? `${komma(z.dt / z.dv * 100)} % (${z.dt} von ${z.dv})` : '–')}${T2('Höchstes Finish', z.finish || '–')}${T2('Kürzestes Leg', kurz ? `${kurz} Pfeile (${ks})` : '–')}${T2('180er', z.b180)}${T2('140 bis 179', z.b140)}${T2('100 bis 139', z.b100)}${T2('60 bis 99', z.b60)}${korb !== 3 ? T2('Sets', `${z.sets} : ${z.setsG}`) + T2('Legs', `${z.legs} : ${z.legsG}`) : ''}${korb === 0 && p.titel ? T2('Turniere und Ligen gewonnen', p.titel) : ''}</table>`);
    }
    if (korb) return; if (p.wuerfe.length) { const e = text(t, `<h2>Trefferbild</h2><canvas class="wurfbild"></canvas><small>Die letzten ${p.wuerfe.length} Pfeile aus allen Spielen</small>`); wurfbild(e.querySelector('canvas'), p.wuerfe); }
    const G = Object.entries(p.gegen).sort((a, b) => b[1].siege + b[1].niederlagen - a[1].siege - a[1].niederlagen); if (G.length) text(t, `<h2>Gegner</h2><table class="werte zwei"><tr><th></th><th>Siege</th><th>Niederl.</th><th>Legs</th></tr>${G.map(([l, g]) => `<tr><td>${name(l)}</td><td>${g.siege}</td><td>${g.niederlagen}</td><td>${g.legs + g.legsG ? g.legs + ':' + g.legsG : '–'}</td></tr>`).join('')}</table>`);
    const R = Object.entries(p.rekord); if (R.length) text(t, `<h2>Rekorde</h2><table class="werte zwei">${R.map(([id, w]) => T2(lesbar(id), wertText(id, w))).join('')}</table>`);
  }

  // ---- Sichern und Laden: in der App über Android, im Browser als gewöhnliche Datei
  function sichern() {
    const s = sicherung({ profile: U.profile(), turniere: U.turniere(), eigene: U.eigene() }), n = `Dart-Sicherung ${new Date().toISOString().slice(0, 10)}.json`; window.dartGesichert = ok => meldung(ok ? 'Die Sicherung ist gespeichert.' : 'Es wurde nichts gespeichert.', profile);
    if (window.DartDatei) return window.DartDatei.sichern(n, s); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], { type: 'application/json' })); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
  }
  function laden() {
    window.dartGeladen = s => { let d; try { d = ausSicherung(s); } catch (f) { return meldung(f.message, profile); } frage(`Sicherung mit ${d.profile.length} ${d.profile.length > 1 ? 'Profilen' : 'Profil'} laden? Alle jetzigen Profile und Turniere werden ersetzt.`, 'Ersetzen', () => { U.ersetze(d.profile, d.turniere, d.eigene); profile(); }, profile); };
    if (window.DartDatei) return window.DartDatei.laden(); const e = document.createElement('input'); e.type = 'file'; e.accept = '.json,application/json'; e.onchange = () => e.files[0]?.text().then(window.dartGeladen); e.click();
  }

  // ---- Turnier und Liga
  const FORM = [['ko', 'K.-o.-Turnier'], ['gruppen', 'Gruppen, dann K.-o.'], ['liga', 'Liga']], N = { form: 0, plaetze: 8, dabei: null, staerke: 5, fuell: 0, los: 0, rueck: 0, endspiele: 0, gruppen: 0, f: 0, fv: 0, je: [] };
  const WM = [5, 4, 3, 2, 1], bereit = t => T.offene(t), mensch = l => !istComputer(l), beide = (t, m) => [m.a, m.b].map(i => t.leute[i]), ganz = t => t.sieger !== null ? `Gewonnen: ${t.leute[t.sieger].n}` : bereit(t)[0]?.text ?? '';
  function turniere() {
    const L = U.turniere(), t = blatt('<h1>Turnier und Liga</h1>', [['Neu anlegen', () => { N.dabei = null; anlegen(); }, 'los'], ['Zurück', U.menue]]); for (const q of [...L].reverse()) if (!q.karriere) zeile(t, `<b>${q.name}</b><span>${ganz(q)}</span>`, () => turnier(q)); if (L.every(q => q.karriere)) text(t, 'Turniere und Ligen bleiben gespeichert. Du kannst sie über Tage weiterspielen.', 'klein');
  }
  function anlegen() {
    const P = U.profile(); N.dabei ??= new Set([W.ich]); const art = FORM[N.form][0], von = art === 'gruppen' ? 6 : 2, bis = art === 'liga' ? 16 : 32; N.plaetze = Math.max(von, Math.min(bis, N.plaetze)); const G = [2, 4, 8].filter(g => N.plaetze / g >= 3); N.gruppen = Math.min(N.gruppen, G.length - 1); const y = U.$('tafel').scrollTop;
    const t = blatt('<h1>Neu anlegen</h1>', [['Starten', starten, 'los'], ['Zurück', turniere]]), k = kn(t), r = (n, w, i, f) => reihe(t, k, n, w, i, j => { f(j); anlegen(); }), namen = U.VORLAGEN.map(v => v[0]), komputer = Math.max(0, N.plaetze - N.dabei.size);
    r('Form', FORM.map(f => f[1]), N.form, i => N.form = i); r('Plätze', Array.from({ length: bis - von + 1 }, (_, i) => i + von), N.plaetze - von, i => N.plaetze = i + von);
    for (const p of P) r(punkt(p.farbe) + p.name, ['Dabei', 'Nicht dabei'], N.dabei.has(p.id) ? 0 : 1, i => i ? N.dabei.delete(p.id) : N.dabei.add(p.id));
    if (komputer && art === 'ko') r('Freie Plätze', ['Computer', 'Freilose'], N.fuell, i => N.fuell = i); if (komputer && !(art === 'ko' && N.fuell)) r('Computer', [...U.STAERKE, 'Gemischt', 'Charaktere', 'Adaptiv', 'Eigene Werte'], N.staerke, i => N.staerke = i);
    if (art === 'gruppen') r('Gruppen', G, N.gruppen, i => N.gruppen = i); r('Paarungen', ['Auslosen', 'Setzen'], N.los, i => N.los = i); if (art !== 'ko') { r(art === 'liga' ? 'Ligaspiel' : 'Gruppenspiel', namen, N.fv, i => N.fv = i); r('Rückspiele', ['Nein', 'Ja'], N.rueck, i => N.rueck = i); }
    if (art === 'liga' && N.plaetze > 3) r('Endspiele', ['Nein', 'Beste vier'], N.endspiele, i => N.endspiele = i);
    if (art !== 'liga' || (N.endspiele && N.plaetze > 3)) { r(art === 'ko' ? 'Format' : 'Endrunde', ['Wie bei der WM', ...namen, 'Je Runde'], N.f, i => N.f = i); if (N.f === namen.length + 1) { const n = art === 'ko' ? Math.ceil(Math.log2(N.plaetze)) : art === 'liga' ? 2 : Math.log2(G[N.gruppen]) + 1; for (let i = n - 1; i >= 0; i--) { N.je[i] ??= WM[i]; r(T.RUNDE(i), namen, N.je[i], j => N.je[i] = j); } } }
    if (N.los) text(t, 'Gesetzt wird in der Reihenfolge der Profile, danach die Computer von stark nach schwach.', 'klein'); U.$('tafel').scrollTop = y;
  }
  function starten() {
    const P = U.profile().filter(p => N.dabei.has(p.id)), art = FORM[N.form][0], namen = U.VORLAGEN, leer = art === 'ko' && N.fuell; if (P.length > N.plaetze) return meldung(`Es sind ${P.length} Profile dabei, aber nur ${N.plaetze} Plätze da.`, anlegen); if (leer && P.length < 2) return meldung('Mit Freilosen müssen mindestens zwei Profile dabei sein.', anlegen);
    const frei = leer ? 0 : N.plaetze - P.length, C = [...LEUTE].sort(() => Math.random() - .5).slice(0, frei).map(c => ({ l: N.staerke < 6 ? `cK${c.id}@${N.staerke < 5 ? N.staerke : Math.floor(Math.random() * 5)}` : N.staerke === 6 ? 'cK' + c.id : N.staerke === 7 ? 'cA1' : 'cE', n: c.n, ...(N.staerke === 8 ? { w: { ...W.werte } } : {}) })).sort((a, b) => U.werte(b).a - U.werte(a).a), v = i => ({ ...namen[i][1] }), nr = U.turniere().filter(q => (q.art === 'liga') === (art === 'liga')).length + 1;
    const ko = N.f === 0 ? WM.map(v) : N.f <= namen.length ? [v(N.f - 1)] : Array.from({ length: 5 }, (_, i) => v(N.je[i] ?? WM[i])), t = T.neuesTurnier({ name: `${art === 'liga' ? 'Liga' : 'Turnier'} ${nr}`, art, leute: [...P.map(p => ({ l: 'p:' + p.id, n: p.name })), ...C], los: !N.los, gruppen: [2, 4, 8][N.gruppen], rueck: N.rueck, endspiele: N.endspiele, formate: { vor: v(N.fv), ko } });
    U.turniere().push(t); U.sichereTurniere(); turnier(t);
  }
  /** neue Erfolge vermerken */
  function ehre(p) { const E = neueErfolge(p); U.sichereProfile(); return E; }
  /** nach jedem eingetragenen Ergebnis: Sieg im Profil vermerken, speichern */
  function eingetragen(t) { if (t.karriere) rechneStill(t); if (t.sieger !== null && !t.geehrt) { t.geehrt = 1; const p = U.profile().find(q => 'p:' + q.id === t.leute[t.sieger].l); if (p) { p.titel++; ehre(p); } } U.sichereTurniere(); }
  function rechnen(t) { rechneStill(t); eingetragen(t); turnier(t); }
  function rechneStill(t) { let O; do { O = bereit(t).filter(q => beide(t, q.m).every(x => istComputer(x.l))); for (const q of O) { const [a, b] = beide(t, q.m); T.trage(t, q.wo, T.rechne(q.format, U.bot(a), U.bot(b))); } } while (O.length && !bereit(t).some(q => beide(t, q.m).some(x => mensch(x.l)))); }
  const starte = (t, q) => { const P = beide(t, q.m), fehlt = P.find(x => istProfil(x.l) && !U.profile().some(p => 'p:' + p.id === x.l)); if (fehlt) return meldung(`Das Profil ${fehlt.n} gibt es nicht mehr. ${fehlt.n} gibt das Spiel ab.`, () => { const s = P[0] === fehlt ? 1 : 0; T.trage(t, q.wo, { s, frei: true, sets: [0, 0], legs: [0, 0] }); eingetragen(t); turnier(t); }); U.starteMatch(q.format, P.map(x => x.l), P.map(x => x.n), { id: t.id, wo: q.wo, text: q.text }, P.map(x => x.w)); };
  const heim = t => X.karriere(U.profile().find(p => p.id === t.karriere));
  const erg = m => !m.erg ? ['', ''] : m.erg.frei ? ['', ''] : m.erg.sets[0] + m.erg.sets[1] > 1 ? m.erg.sets : m.erg.legs;
  function turnier(t) {
    const O = bereit(t), M = O.filter(q => beide(t, q.m).some(x => mensch(x.l))), C = O.filter(q => !M.includes(q)), n = i => i === null ? '…' : i < 0 ? 'Freilos' : t.leute[i].n, ich = i => i >= 0 && i !== null && mensch(t.leute[i].l) ? 'ich' : '';
    const K = []; if (t.offen) K.push(['Weiterspielen', () => U.fortsetzen(t.offen), 'los']); else if (M.length) K.push([`${n(M[0].m.a)} gegen ${n(M[0].m.b)}`, () => starte(t, M[0]), 'los']); if (C.length && !t.offen) K.push([M.length ? 'Computer ausrechnen' : 'Weiter ausrechnen', () => rechnen(t), M.length ? '' : 'los']);
    if (t.karriere && t.sieger !== null) K.push(['Weiter', () => heim(t), 'los']);
    const b = blatt(`<h1>${t.name}</h1>`, t.karriere ? [...K, ['Zurück', () => heim(t), 'mehr']] : [...K, ['Umbenennen', () => eingabe('Name', t.name, x => { t.name = x; U.sichereTurniere(); turnier(t); }, () => turnier(t)), 'mehr'], ['Löschen', () => frage(`${t.name} löschen?`, 'Löschen', () => { const L = U.turniere(); L.splice(L.indexOf(t), 1); U.sichereTurniere(); turniere(); }, () => turnier(t)), 'mehr'], ['Zurück', turniere, 'mehr']]);
    if (t.sieger !== null) text(b, t.leute[t.sieger].n === 'Du' ? 'Du gewinnst!' : `${t.leute[t.sieger].n} gewinnt`, 'sieger'); else if (O.length) { text(b, `<h2>${O[0].text.replace(/^Gruppe ., /, '')}</h2>`); if (!t.offen) for (const q of O) zeile(b, `<b class="gl ${ich(q.m.a)}">${n(q.m.a)}</b><span>gegen</span><b class="gl ${ich(q.m.b)}">${n(q.m.b)}</b><em>${M.includes(q) ? 'Spielen' : 'Ansehen'}</em>`, () => starte(t, q)); }
    if (t.ko.length) { const e = text(b, `<h2>${t.art === 'ko' ? 'Turnierbaum' : 'Endrunde'}</h2><div class="baum">${t.ko.map((R, r) => `<div><h3>${T.RUNDE(t.ko.length - 1 - r)}</h3>${R.map(m => { const w = erg(m); return `<p>${[m.a, m.b].map((p, i) => `<span class="${ich(p)} ${m.erg ? m.erg.s === i ? 'sieg' : 'raus' : ''}">${n(p)}<b>${w[i]}</b></span>`).join('')}</p>`; }).join('')}</div>`).join('')}</div>`), d = e.querySelector('.baum'), r = t.ko.findIndex(R => R.some(m => !m.erg)); if (r) d.scrollLeft = r < 0 ? 9999 : (d.children[r].offsetLeft - d.offsetLeft); }
    for (let g = 0; g < (t.vor.length ? t.gruppen : 0); g++) text(b, `<h2>${t.gruppen > 1 ? 'Gruppe ' + 'ABCDEFGH'[g] : 'Tabelle'}</h2><table class="werte zwei tab"><tr><th></th><th>Sp.</th><th>S</th><th>Legs</th><th>Pkt.</th></tr>${T.tabelle(t, g).map((z, i) => `<tr class="${ich(z.p)}${t.endspiele && i === (t.art === 'liga' ? 3 : 1) ? ' strich' : ''}"><td>${i + 1}. ${n(z.p)}</td><td>${z.spiele}</td><td>${z.siege}</td><td>${z.legs}:${z.legsG}</td><td>${z.punkte}</td></tr>`).join('')}</table>`);
    const F = t.vor.filter(m => m.erg); if (F.length) text(b, `<h2>Ergebnisse</h2><table class="werte zwei">${F.reverse().map(m => { const w = erg(m); return `<tr><td>${n(m.a)} – ${n(m.b)}</td><td>${m.erg.frei ? 'kampflos' : w[0] + ':' + w[1]}</td></tr>`; }).join('')}</table>`); text(b, `Angelegt am ${datum(t.am)}`, 'klein');
  }
  const X = extras(U, { kn, text, zeile, frage, eingabe, turnier, ehre });
  return { profile, profil, statistik, turniere, turnier, eingetragen, meldung, ehre, ...X };
}
