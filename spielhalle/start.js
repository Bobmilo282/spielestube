import { Automat } from './automat.js';
const SPIELE = ['komet', 'mond', 'snake'], art = new URLSearchParams(location.search).get('spiel'), welch = SPIELE.includes(art) ? art : 'komet';      // weiteres Spiel: Kennung hier eintragen, siehe AUTOMAT.md
try { const { Spiel } = await import(`./${welch}.js`); const a = window.automat = new Automat(welch, Spiel); await a.lade(Spiel.bilder); a.spiel = window.spiel = new Spiel(a); await a.spiel.lade?.(); a.los(); } catch (e) { const l = document.getElementById('lade'); if (l) l.textContent = 'Der Automat startet nicht: ' + e.message; throw e; }
