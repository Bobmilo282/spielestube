// Blätter für Gegner, Vorsprung, Trainer, Aufgabe des Tages, Erfolge, Entwicklung und Karriere. U aus dart.js, H = Bausteine aus seiten.js
import { summe, schnitt, sauber } from './profile.js';
import { LEUTE, STAERKE, STUFENWERT, FORMTEXT, NERVENTEXT, GRENZEN, spanne, ueblich, adaptiv, charakter, charakterWerte, ausgleich, werteText, rechneWerte } from './gegner.js';
import * as TR from './trainer.js';
import * as K from './karriere.js';
import * as T from './turnier.js';
const komma = (x, n = 1) => x.toFixed(n).replace('.', ','), datum = t => new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric', year: '2-digit' });

export function extras(U, H) {
  const { blatt, reihe, W, merke } = U, { kn, text, zeile, frage, eingabe } = H, sicher = () => { U.sichereProfile(); };
  function regler(t, name, von, bis, wert, einheit, f) {
    const e = document.createElement('div'); e.className = 'reihe regler'; e.innerHTML = `<span>${name}</span><input type="range" step="1" aria-label="${name}"><b></b>`; const i = e.querySelector('input'), b = e.querySelector('b'), setze = (a, z, w) => { i.min = a; i.max = z; i.value = w; b.textContent = i.value + einheit; return +i.value; };
    setze(von, bis, Math.round(wert)); i.oninput = () => { b.textContent = i.value + einheit; f(+i.value); }; t.insertBefore(e, kn(t)); return setze;
  }
  /** Regler für Average, Doppel, Dreifach, Tagesform, Nerven. w wird geändert */
  function werteseite(titel, w, knoepfe, ich = U.ich()) {
    const t = blatt(`<h1>${titel}</h1>`, knoepfe), k = kn(t), V = [...STAERKE, 'Wie ich'], bereich = () => { let [a, b] = spanne(w.t, w.d); return b > a ? [a, b] : [a, a + 1]; }; let setzeA, setzeD, setzeT, info;
    const zeige = () => { const [a, b] = bereich(); w.a = setzeA(a, b, Math.max(a, Math.min(b, w.a))); info.textContent = `Mit diesen Quoten ist ein Average von ${a} bis ${b} möglich.`; };
    let vor = STUFENWERT.findIndex(s => Math.abs(s - w.a) < 6); if (vor < 0) vor = 2; reihe(t, k, 'Vorlage', V, vor, i => { const q = i < 5 ? { a: STUFENWERT[i], ...ueblich(STUFENWERT[i]) } : adaptiv(ich.form, summe(ich)); w.a = Math.round(q.a); w.d = Math.round(q.d); w.t = Math.max(1, Math.round(q.t)); setzeD(...GRENZEN.d, w.d); setzeT(...GRENZEN.t, w.t); zeige(); });
    setzeD = regler(t, 'Doppelquote', ...GRENZEN.d, w.d, ' %', x => { w.d = x; zeige(); }); setzeT = regler(t, 'Dreifach-Quote', ...GRENZEN.t, w.t, ' %', x => { w.t = x; zeige(); }); setzeA = regler(t, 'Average', ...bereich(), w.a, '', x => { w.a = x; }); info = text(t, '', 'klein'); zeige();
    reihe(t, k, 'Tagesform', FORMTEXT, w.f ?? 1, i => { w.f = i; }); reihe(t, k, 'Nerven', NERVENTEXT, w.v ?? 1, i => { w.v = i; }); text(t, 'Die Tagesform wird vor jedem Match neu gelost. Die Nerven zählen beim Pfeil zum Sieg.', 'klein');
  }
  const eigeneWerte = zurueck => werteseite('Eigene Werte', W.werte, [['Fertig', () => { merke(); zurueck(); }, 'los'], ['Als Gegner speichern', () => eingabe('Name des Gegners', '', n => { neuerGegner(n, W.werte); zurueck(); }, () => eigeneWerte(zurueck))]]);
  function neuerGegner(n, w) { const c = { id: 'e' + Date.now().toString(36), n: sauber(n), a: w.a, d: w.d, t: w.t, f: w.f, v: w.v }; U.eigene().push(c); U.sichereEigene(); W.char = c.id; W.staerke = 7; merke(); return c; }
  /** Liste der Charaktere; wahl(id) nimmt einen */
  function charaktere(wahl, zurueck) {
    const wieder = () => charaktere(wahl, zurueck), t = blatt('<h1>Charaktere</h1>', [['Neuer Gegner', () => eingabe('Name des Gegners', '', n => { const c = neuerGegner(n, { a: 44, d: 14, t: 10, f: 1, v: 1 }); aendern(c, wieder); }, wieder)], ['Zurück', zurueck, 'los']]);
    const L = [...U.eigene(), ...[...LEUTE].sort((a, b) => a.a - b.a)]; for (const c of L) zeile(t, `<b>${c.n}</b><span>Average ${Math.round(c.a)}</span>`, () => einer(c, wahl, wieder));
  }
  const aendern = (c, zurueck) => werteseite(c.n, c, [['Fertig', () => { U.sichereEigene(); zurueck(); }, 'los']]);
  function einer(c, wahl, zurueck) {
    const selbst = c.d !== undefined, w = charakterWerte(c), r = rechneWerte(w), wieder = () => einer(c, wahl, zurueck), P = U.ich().gegen['cK' + c.id];
    const t = blatt(`<h1>${c.n}</h1>`, [['Auswählen', () => wahl(c.id), 'los'], ...(selbst ? [['Ändern', () => aendern(c, wieder)], ['Löschen', () => frage(`${c.n} löschen?`, 'Löschen', () => { const L = U.eigene(); L.splice(L.indexOf(c), 1); U.sichereEigene(); if (W.char === c.id) W.char = 'k1'; W.mehr = W.mehr.map(l => l === 'cK' + c.id ? 'c1' : l); merke(); zurueck(); }, wieder)]] : []), ['Zurück', zurueck]]);
    if (c.text) text(t, `<p style="text-align:center">${c.text}</p>`); text(t, `<table class="werte zwei"><tr><td>Average</td><td>${Math.round(r.a)}</td></tr><tr><td>Doppelquote</td><td>${Math.round(r.d)} %</td></tr><tr><td>Dreifach-Quote</td><td>${Math.round(r.t)} %</td></tr><tr><td>Tagesform</td><td>${FORMTEXT[w.f ?? 1]}</td></tr><tr><td>Nerven</td><td>${NERVENTEXT[w.v ?? 1]}</td></tr>${P ? `<tr><td>Deine Siege / Niederlagen</td><td>${P.siege} / ${P.niederlagen}</td></tr>` : ''}</table>`);
  }

  // ---- Vorsprung: je Person eigener Startwert und geschenkte Legs. Gilt nur, solange dieselben Leute gewählt sind
  function vorsprung(zurueck) {
    const L = U.leute(), N = U.namen(L), M = W.match, sig = L.join(), V = W.vorsprung?.l === sig ? W.vorsprung : W.vorsprung = { l: sig, ab: L.map(() => 0), legs: L.map(() => 0) }, S = []; for (let d = 0; M.start - d >= 101; d += 50) S.push(d); const LG = Array.from({ length: Math.min(M.legs, 6) }, (_, i) => i);
    const stark = L.map(U.koennen), t = blatt('<h1>Vorsprung</h1>', [['Fertig', () => { merke(); zurueck(); }, 'los'], ...(stark.every(a => a) ? [['Vorschlag', () => { const o = { ...T.spieloptionen(M), sets: 1, legs: 1, starts: undefined, vorab: undefined }, m = stark.reduce((a, b) => b.a > a.a ? b : a); V.ab = stark.map(w => w === m ? 0 : ausgleich(m, w, o, S)); V.legs.fill(0); merke(); vorsprung(zurueck); }]] : []), ['Ohne Vorsprung', () => { W.vorsprung = null; merke(); zurueck(); }]]), k = kn(t);
    L.forEach((_, i) => { reihe(t, k, N[i], S.map(d => M.start - d + ' Punkte'), Math.max(0, S.indexOf(V.ab[i])), j => { V.ab[i] = S[j]; }); if (M.legs > 1) reihe(t, k, 'Legs geschenkt', LG.map(n => n || 'Keine'), Math.min(V.legs[i], LG.length - 1), j => { V.legs[i] = j; }); });
    text(t, `Der Schwächere startet mit weniger Punkten oder führt schon${M.sets > 1 ? ' in jedem Set' : ''}. Matches mit Vorsprung zählen nicht für Rekorde.${stark.every(a => a) ? ' „Vorschlag“ sucht den Startwert, bei dem beide etwa gleich oft gewinnen.' : ''}`, 'klein');
  }

  // ---- Trainer
  const uebe = (p, b) => U.uebung(p, b);
  function trainer(p, zurueck) {
    const B = TR.befunde(p), t = blatt('<h1>Trainer</h1>', [['Zurück', zurueck, 'los']]), w = adaptiv(p.form, summe(p)), knopf = b => { const e = document.createElement('button'); e.className = 'gross2 voll'; e.textContent = b.knopf; e.onclick = () => { U.ton.wecken(); uebe(p, b); }; const d = document.createElement('div'); d.className = 'rat'; d.innerHTML = `<p>${b.text}</p>`; d.append(e); t.insertBefore(d, kn(t)); };
    if (B.length) { text(t, `${p.name}: ${werteText(w)}`, 'klein'); B.forEach(knopf); } else { text(t, 'Der Trainer braucht noch mehr Würfe von dir. Er merkt sich ab jetzt, worauf du zielst und was du triffst.', 'klein'); knopf({ text: 'Zum Einmessen eignet sich ein Doppel mit 30 Pfeilen.', knopf: 'Doppel 20 üben', art: 'zielen', opt: { z: 20, m: 2, pfeile: 30 } }); knopf({ text: 'Und einmal dasselbe auf die Dreifach-20.', knopf: 'Dreifach-20 üben', art: 'zielen', opt: { z: 20, m: 3, pfeile: 30 } }); }
    for (const [m, titel] of [[2, 'Doppel'], [3, 'Dreifach']]) { const Q = TR.quoten(p, m, 5).sort((a, b) => b.n - a.n).slice(0, 12).sort((a, b) => b.q - a.q); if (Q.length) text(t, `<h2>${titel}, worauf du zielst</h2><div class="balken">${Q.map(q => `<div><i>${TR.feldname(q.c).replace(/^Doppel |^Dreifach-/, '')}</i><u><s style="width:${Math.min(100, q.q / Math.max(...Q.map(x => x.q), 1) * 100)}%"></s></u><b>${Math.round(q.q)} %</b><em>${q.n}</em></div>`).join('')}</div><small>Rechts steht, wie viele Pfeile gezählt wurden.</small>`); }
  }

  // ---- Aufgabe des Tages
  function aufgabe(p, zurueck, gerade) {
    const A = TR.aufgabe(p); sicher(); const t = blatt('<h1>Aufgabe des Tages</h1>', [[A.fertig ? 'Noch einmal' : 'Los geht’s', () => U.uebung(p, { ...A.a, tag: A.tag }), 'los'], ['Zurück', zurueck]], true);
    text(t, `<p style="text-align:center"><b>${A.a.text}</b></p>`); text(t, gerade ?? (A.fertig ? 'Heute schon geschafft!' : 'Du kannst es so oft versuchen, wie du willst.'), A.fertig ? 'sieger' : 'klein'); text(t, `Serie: ${A.serie} ${A.serie === 1 ? 'Tag' : 'Tage'}${A.beste > A.serie ? `, beste ${A.beste}` : ''}`, 'klein');
  }

  function erfolge(p, zurueck) {
    const n = TR.ERFOLGE.filter(e => p.erfolge[e.id]).length, t = blatt('<h1>Erfolge</h1>', [['Zurück', zurueck, 'los']]); text(t, `${n} von ${TR.ERFOLGE.length} geschafft`, 'klein');
    text(t, `<div class="erfolge">${[...TR.ERFOLGE].sort((a, b) => !!p.erfolge[b.id] - !!p.erfolge[a.id]).map(e => `<div class="${p.erfolge[e.id] ? 'da' : ''}"><b>${e.n}</b><span>${e.text}</span>${p.erfolge[e.id] ? `<em>${datum(p.erfolge[e.id])}</em>` : ''}</div>`).join('')}</div>`);
  }

  // ---- Entwicklung: gleitende Werte über die Matches
  function kurve(P, einheit) {
    const B = 460, Hh = 170, l = 44, r = 14, o = 22, u = 24, Y = P.map(q => q[1]); let a = Math.min(...Y), b = Math.max(...Y); const luft = Math.max(1, (b - a) * .15); a = Math.max(0, a - luft); b += luft; const px = i => l + (B - l - r) * (P.length > 1 ? i / (P.length - 1) : .5), py = v => o + (Hh - o - u) * (1 - (v - a) / (b - a)), L = [a, (a + b) / 2, b], e = P[P.length - 1];
    return `<svg viewBox="0 0 ${B} ${Hh}" class="kurve" role="img">${L.map(v => `<path d="M${l} ${py(v)}H${B - r}" stroke="rgba(255,255,255,.16)"/><text x="${l - 7}" y="${py(v) + 5}" text-anchor="end">${Math.round(v)}</text>`).join('')}<path d="${P.map((q, i) => `${i ? 'L' : 'M'}${px(i).toFixed(1)} ${py(q[1]).toFixed(1)}`).join('')}" fill="none" stroke="#2fbf62" stroke-width="3.500" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${px(P.length - 1)}" cy="${py(e[1])}" r="6" fill="#ffe14a"/><text x="${px(P.length - 1)}" y="${Math.max(16, py(e[1]) - 12)}" text-anchor="end" class="jetzt">${komma(e[1])}${einheit}</text><text x="${l}" y="${Hh - 5}">${datum(P[0][0])}</text><text x="${B - r}" y="${Hh - 5}" text-anchor="end">${datum(e[0])}</text></svg>`;
  }
  function entwicklung(p, zurueck, wahl = 0) {
    const t = blatt('<h1>Entwicklung</h1>', [['Zurück', zurueck, 'los']]), F = p.form, N = [30, 100, 400][wahl], gleitend = (z, n, k, ab) => F.map((q, i) => { const L = F.slice(Math.max(0, i - 9), i + 1), a = L.reduce((s, x) => s + x[z], 0), b = L.reduce((s, x) => s + x[n], 0); return b >= ab ? [q[0], a / b * k] : null; }).slice(-N).filter(Boolean);
    if (F.length < 3) return text(t, `Die Kurven erscheinen nach drei Matches 501, 301 oder ähnlich. Bisher aufgezeichnet: ${F.length}.`, 'klein'); if (F.length > 30) reihe(t, kn(t), 'Zeitraum', ['Letzte 30', 'Letzte 100', 'Alle'], wahl, i => entwicklung(p, zurueck, i));
    for (const [n, z, ne, k, ab, e] of [['Average', 2, 1, 3, 1, ''], ['Doppelquote', 4, 3, 100, 8, ' %'], ['Dreifach-Quote', 6, 5, 100, 30, ' %']]) { const P = gleitend(z, ne, k, ab); if (P.length > 1) text(t, `<h2>${n}</h2>${kurve(P, e)}`); } text(t, 'Jeder Punkt fasst die letzten zehn Matches zusammen.', 'klein');
  }

  // ---- Karriere
  const wettbewerb = p => p.karriere?.tid && U.turniere().find(t => t.id === p.karriere.tid);
  function karriere(p = U.ich()) {
    let k = p.karriere; if (!k) { const t = blatt('<h1>Karriere</h1>', [['Karriere beginnen', () => { p.karriere = K.neueKarriere(); sicher(); karriere(p); }, 'los'], ['Zurück', U.menue]]); text(t, `<p>Du fängst in der Kneipenliga an und spielst dich bis zur Weltmeisterschaft hoch.</p><p>Jede Saison hat eine Liga mit sechs Leuten und danach einen Pokal. Die besten zwei der Liga steigen auf, der Letzte steigt ab. Wer auf der Profitour unter den besten 16 der Rangliste steht, spielt die WM.</p>`); return; }
    let t = wettbewerb(p); if (t && t.sieger !== null) { K.werteAus(k, t); const L = U.turniere(); L.splice(L.indexOf(t), 1); t = null; U.sichereTurniere(); H.ehre(p); sicher(); }
    const L = K.LIGEN[k.stufe], was = k.phase === 'liga' ? L.n : k.phase === 'pokal' ? L.pokal : 'Weltmeisterschaft', R = K.rangliste(k, p.name), i = R.findIndex(q => q.id === 'ich');
    const b = blatt(`<h1>${L.n}</h1>`, [[t ? `Weiter: ${was}` : `${was} beginnen`, () => { if (!t) { t = K.anlegen(k, p); U.turniere().push(t); sicher(); U.sichereTurniere(); } H.turnier(t); }, 'los'], ['Von vorn beginnen', () => frage('Karriere wirklich von vorn beginnen? Rangliste und Titel gehen verloren.', 'Von vorn', () => { const T2 = wettbewerb(p); if (T2) { const A = U.turniere(); A.splice(A.indexOf(T2), 1); U.sichereTurniere(); } p.karriere = { ...K.neueKarriere(), beste: k.beste, wm: k.wm }; sicher(); karriere(p); }, () => karriere(p)), 'mehr'], ['Zurück', U.menue, 'mehr']]);
    text(b, `${p.name}, Saison ${k.saison}`, 'klein'); if (k.bericht) text(b, k.bericht, 'bericht');
    const S = [...new Set([0, 1, 2, i - 1, i, i + 1].filter(x => x >= 0 && x < R.length))].sort((x, y) => x - y); text(b, `<h2>Rangliste</h2><table class="werte zwei tab">${S.map((x, j) => `${j && x > S[j - 1] + 1 ? '<tr><td>…</td><td></td></tr>' : ''}<tr class="${x === i ? 'ich' : ''}"><td>${x + 1}. ${R[x].n}</td><td>${R[x].p}</td></tr>`).join('')}</table>`);
    if (k.titel.length) text(b, `<h2>Titel</h2><table class="werte zwei">${[...k.titel].reverse().slice(0, 12).map(x => `<tr><td>${x}</td></tr>`).join('')}</table>`);
  }
  return { eigeneWerte, charaktere, vorsprung, trainer, aufgabe, erfolge, entwicklung, karriere, charakterName: id => charakter(id, U.eigene())?.n ?? '?' };
}
