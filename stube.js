// Toene und Spielfenster der Browserfassung. Muss vor Flutter geladen werden (Zurueck-Taste).
(() => {
  let ctx; const puffer = {}, bytes = {};
  const wecken = () => { ctx ??= new AudioContext(); if (ctx.state !== 'running') ctx.resume(); };
  for (const e of ['pointerup', 'keydown']) addEventListener(e, wecken, true);
  const holen = n => bytes[n] ??= fetch('assets/assets/klaenge/' + n).then(r => { if (!r.ok) throw Error(n); return r.arrayBuffer(); });
  window.stubeTon = (was, j) => {
    const w = JSON.parse(j), n = w.name;
    if (was === 'laden') { holen(n).catch(e => console.warn('Klang fehlt', e.message)); return; }
    if (!ctx || ctx.state !== 'running') return;
    (puffer[n] ??= holen(n).then(b => ctx.decodeAudioData(b.slice(0)))).then(b => {
      const q = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner();
      q.buffer = b; q.playbackRate.value = Math.min(2, Math.max(.5, w.tempo)); g.gain.value = w.laut; p.pan.value = 1 - 2 * w.links;
      q.connect(g).connect(p).connect(ctx.destination); q.start();
    }).catch(e => console.warn('Klang', n, e.message));
  };

  // Handy-Browser drehen nur im Vollbild: beim ersten Tippen einschalten, gewuenschte Lage merken und dann setzen
  const HANDY = matchMedia('(pointer:coarse)').matches, lage = screen.orientation, echt = lage?.lock?.bind(lage);
  let wunsch = 'portrait-primary';
  const drehe = w => { wunsch = w; pruefe(); if (echt && document.fullscreenElement) return echt(w).catch(() => {}); return Promise.resolve(); };
  // Spiel braucht Querformat, das Handy steht aber hochkant (nach der Zurueck-Taste): grosser Hinweis zum Antippen
  let schild;
  function pruefe() {
    const noetig = HANDY && wunsch.startsWith('landscape') && innerHeight > innerWidth && !document.fullscreenElement;
    if (!noetig) { schild?.remove(); schild = null; return; }
    if (schild || !document.body) return;
    schild = document.createElement('div');
    schild.style.cssText = 'position:fixed;inset:0;z-index:100;display:flex;align-items:center;justify-content:center;text-align:center;background:#008080;color:#fff;font:700 30px/1.4 Roboto,sans-serif;padding:24px';
    schild.innerHTML = '<div>Hier tippen,<br>dann geht das Spiel<br>im Querformat weiter</div>';
    document.body.append(schild);
  }
  addEventListener('resize', pruefe);
  if (HANDY && echt) {
    lage.lock = drehe;
    const voll = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {}); };
    addEventListener('pointerup', voll, true); addEventListener('click', voll, true);
    document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement) drehe(wunsch); setTimeout(pruefe, 700); });
  }

  let rahmen = null, vorher;
  // Das Hauptmenue dahinter ausblenden, es kostet sonst Grafikspeicher
  const menue = an => { for (const e of document.querySelectorAll('flutter-view')) e.style.visibility = an ? '' : 'hidden'; };
  const zu = () => {
    if (!rahmen) return;
    rahmen.remove(); rahmen = null;
    drehe(vorher);
  };
  window.stubeFenster = (was, j) => {
    if (rahmen) return;
    const w = JSON.parse(j), flipper = was === 'flipper', frei = flipper || was === 'dart' || was === 'highspeed'; // Dart und Flipper auch hochkant
    rahmen = document.createElement('iframe');
    rahmen.title = w.name || 'Sternenwacht';
    rahmen.allow = 'fullscreen; autoplay; accelerometer; gyroscope';
    rahmen.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:99;background:#05060c';
    // Knopf „Hauptmenü“ in den Spielen
    window.Spielestube = { verlassen: () => history.back() };
    rahmen.addEventListener('load', () => { rahmen.contentWindow.Spielestube = window.Spielestube; rahmen.contentWindow.focus(); });
    const huelle = rahmen; huelle.remove = () => { decke.remove(); menue(true); Element.prototype.remove.call(huelle); };
    const decke = document.createElement('div'); decke.style.cssText = 'position:fixed;inset:0;z-index:98;background:#05060c'; document.body.append(decke);
    history.pushState({ spiel: 1 }, '');
    vorher = wunsch; drehe(frei ? 'any' : 'landscape');
    // Die Spiele messen den Bildschirm nur beim Laden: warten, bis er fertig gedreht ist
    const r = rahmen; let mass = '', ruhig = 0;
    const warten = () => {
      if (rahmen !== r) return;
      const m = innerWidth + 'x' + innerHeight; ruhig = m === mass ? ruhig + 1 : 0; mass = m;
      if (ruhig < (HANDY ? 6 : 1) || (HANDY && echt && !frei && innerHeight > innerWidth)) return setTimeout(warten, 100);
      r.src = flipper ? 'sternenwacht/index.html' : was === 'dart' ? 'spielhalle/dart/index.html' : was === 'highspeed' ? 'highspeed/index.html' : 'spielhalle/' + w.seite;
      document.body.append(r); menue(false);
    };
    warten();
  };
  // Zurueck-Taste: vom Spiel ins Hauptmenue. Vor Flutter abfangen, sonst schliesst es seine eigene Seite.
  addEventListener('popstate', e => {
    if (!rahmen) return;
    e.stopImmediatePropagation();
    zu();
  }, true);
})();
