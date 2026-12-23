// Spielautomat: Kopf mit Leuchtbild und Bestenliste, Kamerafahrt hinunter zum Pult, Roehrenbildschirm, Knueppel und Tasten, Menues.
// Die Spiele selbst: komet.js, mond.js. Wie ein weiteres Spiel dazukommt, steht in AUTOMAT.md.
import { Ton } from './ton.js';
const klemm = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), glatt = v => v * v * v * (v * (6 * v - 15) + 10), PARAM = new URLSearchParams(location.search);
// ---- Masse des Pults in Einheiten (1080 = Handyhoehe), Nullpunkt = Mitte des Bildschirms
const OEFFNUNG = [1476, 1004], RAND = 33, SEITE = 276, RAHMENBILD = [1590, 1120], WOELB = [.036, .046], MEHR = 24, BREIT_MAX = 1.6;
export const H = 720;                                                     // Bildschirm in Bildpunkten: Hoehe fest, Breite B je nach Handy 936 bis 1152
const sicher = (() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;visibility:hidden;padding:0 env(safe-area-inset-right) 0 env(safe-area-inset-left)'; document.body.append(d); const s = getComputedStyle(d); return () => [Math.max(+PARAM.get('rand') || 0, parseFloat(s.paddingLeft) || 0), parseFloat(s.paddingRight) || 0]; })();
const breite = () => { const [l, r] = sicher(), m = Math.min(innerHeight / 1080, (innerWidth - l - r) / 1920), w = klemm((innerWidth - l - r) / m - 2 * SEITE - 2 * RAND, OEFFNUNG[1] * 1.3, OEFFNUNG[1] * BREIT_MAX); return Math.round(H * w / OEFFNUNG[1] / 4) * 4; };
export const B = breite();
const OB = B / H * OEFFNUNG[1], DEHN = OB / OEFFNUNG[0];                    // Oeffnung in Einheiten; Rahmenbild wird auf diese Breite gezogen
export const GELB = '#ffd23c', WEISS = '#f4f6ff', TUERKIS = '#4fe0e6', ROSA = '#ff5a9d', GRUEN = '#63f08d', ROT = '#ff5546', BLASS = '#93a3cf';
const lager = { hole(k, sonst) { try { return JSON.parse(localStorage.getItem(k)) ?? sonst; } catch { return sonst; } }, setze(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* voll oder gesperrt: dann eben ohne */ } } };
const bild = u => new Promise((ja, nein) => { const b = new Image(); b.onload = () => ja(b); b.onerror = () => nein(new Error(u + ' fehlt')); b.src = u; });
export const punkte = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
// Tastatur nur fuer den Rechner: Pfeile lenken, Pfeil hoch ist zugleich die Taste c, Leertaste a, Umschalt b
const taste = e => ({ arrowleft: ['L'], arrowright: ['R'], arrowup: ['O', 'c'], arrowdown: ['U'], a: ['L'], d: ['R'], w: ['O', 'c'], s: ['U'], ' ': ['a'], control: ['a'], shift: ['b'], enter: ['s'], p: ['p'], escape: ['p'] })[e.key.toLowerCase()];
const lege = (el, x, y, w, h) => { el.style.cssText += `;left:${x}px;top:${y}px;width:${w}px;height:${h}px`; return el; };
const FAHRT = 1.7, KIPP = 75;

export class Automat {
  constructor(art, Spiel) {
    this.art = art; this.bau = Spiel; this.tasten = Spiel.tasten; this.quer = !!Spiel.knauf.quer; this.lager = lager; this.vibration = !navigator.userAgent.includes('ohneVibration');
    this.leinwand = document.createElement('canvas'); this.leinwand.width = B; this.leinwand.height = H; this.g = this.leinwand.getContext('2d', { alpha: false });
    this.ein = { x: 0, y: 0 }; this.neu = {}; this.gedrueckt = new Set(); this.finger = new Map(); this.zustand = 'laden'; this.zeit = 0; this.hell = 0; this.an = false; this.guete = 1; this.wahlen = lager.hole(art + 'Wahl', {}); this.ton = new Ton(this);
    const $ = s => document.querySelector(s); this.buehne = $('#buehne'); this.dreh = $('#automat'); this.pult = $('#pult'); this.kopf = $('#kopf'); this.pf = $('#pult .flaeche'); this.kf = $('#kopf .flaeche'); this.pd = $('#pult .dunkel'); this.kd = $('#kopf .dunkel');
  }
  async lade(namen) {
    const J = async n => (await fetch(`bilder/${n}.json`)).json(); [this.info, this.mass] = await Promise.all([J('bilder'), J('automat')]); this.bilder = {}; const { farbe } = this.bau.knauf, nimm = n => bild(`bilder/${n}.webp`), farben = [...new Set([...this.tasten.map(t => t.farbe), 'gelb'])];
    const [deck, rahmen, glas, aus, an, kn, ...rest] = await Promise.all([nimm('pult_' + this.art), nimm('rahmen'), nimm('glas'), nimm(`kopf_${this.art}_aus`), nimm(`kopf_${this.art}_an`), Promise.all([...Array(9)].map((_, i) => nimm(`knauf_${farbe}${i}`))), ...farben.flatMap(f => [0, 1].map(i => nimm(`taste_${f}_${i}`))), ...namen.map(async n => { this.bilder[n] = await nimm(n); }), document.fonts.load('40px Schirm')]);
    // Pult
    this.deck = deck; this.pf.append(lege(deck, -1500, -540, 3000, 1080)); this.roehre(glas); this.pf.append(lege(rahmen, -RAHMENBILD[0] / 2 * DEHN, -RAHMENBILD[1] / 2, RAHMENBILD[0] * DEHN, RAHMENBILD[1]));
    const s = document.createElement('canvas'); s.width = 22; s.height = 17; s.id = 'schein'; this.sg = s.getContext('2d'); lege(s, -RAHMENBILD[0] / 2 * DEHN, -RAHMENBILD[1] / 2, RAHMENBILD[0] * DEHN, RAHMENBILD[1]); s.style.cssText += ';opacity:.42;-webkit-mask:url(bilder/rahmen.webp) 0 0/100% 100%;mask:url(bilder/rahmen.webp) 0 0/100% 100%'; this.pf.append(s);
    this.kn = kn.map((b, i) => { b.className = i ? 'aus' : ''; this.pf.append(b); return b; }); this.ta = {}; const roh = {}; farben.forEach((f, i) => { roh[f] = rest.slice(2 * i, 2 * i + 2); });
    for (const t of [...this.tasten, { id: 'p', farbe: 'gelb', gr: .62, y: -430, name: 'PAUSE' }]) { const q = roh[t.farbe].map((b, i) => { const c = b.cloneNode(); c.className = i ? 'aus' : ''; this.pf.append(c); return c; }), l = document.createElement('div'); l.className = 'schild'; l.textContent = t.name; if (t.id === 'p') l.style.fontSize = '38px'; this.pf.append(l); this.ta[t.id] = { ...t, q, l }; }
    const l = document.createElement('div'); l.className = 'schild'; l.textContent = this.bau.knauf.name ?? 'LENKEN'; this.pf.append(l); this.kl = l;
    // Kopf: dunkel und mit allen Lampen gerechnet, dazwischen wird geblendet
    const M = this.mass, [bx, by, bx2] = M.bildfeld; this.kan = an; this.kf.append(lege(aus, -1500, -540, 3000, 1080), lege(an, -1500, -540, 3000, 1080)); an.style.opacity = 0;
    const li = document.createElement('canvas'), [x0, y0, x1, y1] = M.liste; li.width = 888; li.height = 1143; li.id = 'liste'; this.lc = li.getContext('2d'); this.kf.append(lege(li, x0 - 1500, y0 - 540, x1 - x0, y1 - y0)); this.li = li;
    const la = document.createElement('canvas'); la.width = 660; la.height = 445; la.id = 'lampen'; this.bc = la.getContext('2d'); this.kf.append(lege(la, 500 - 1500, 0 - 540, 1320, 890)); this.la = la;
    this.glut = M.knoepfe.map(([a, b, c, d]) => { const e = document.createElement('div'); e.className = 'glut'; lege(e, a - 1500, b - 540, c - a, d - b); e.style.cssText += ';border-radius:22px;opacity:0;background:radial-gradient(ellipse at 50% 45%,#fff9 0,#fff3 55%,#fff0 100%)'; this.kf.append(e); return e; });
    this.fertigBild = bx + by + bx2; this.passe(); addEventListener('resize', () => this.passe()); this.bedienung(); this.blick(0); this.buehne.style.visibility = 'visible'; document.getElementById('lade').remove();
  }
  passe() {
    const [l, r] = sicher(), w = innerWidth, h = innerHeight; this.w = w; this.h = h;
    // Kommen Systemleisten oder Handydrehung erst nach dem Laden, passt die Bildbreite nicht mehr: einmal neu laden, solange noch nichts laeuft
    if ((this.zustand === 'laden' || (this.zustand === 'kopf' && !this.beruehrt)) && Math.abs(breite() - B) > 24 && w > h) { let n = 0; try { n = +sessionStorage.neu || 0; sessionStorage.neu = n + 1; } catch { n = 9; } if (n < 3) { location.reload(); return; } }
    const fest = OB + 2 * RAND + 2 * SEITE, m = this.m = Math.min(h / 1080, (w - l - r) / fest), ps = SEITE + Math.max(0, (w - l - r) / m - fest) / 2, kante = OB / 2 + RAND, aus = Math.min(ps / 2, 205); this.mx = l + (ps + kante) * m; this.my = h / 2; this.pf.style.transform = `translate(${this.mx}px,${this.my}px) scale(${m})`;
    const deck = Math.max(1, (Math.max(this.mx, w - this.mx) / m + 60) / 1500, h / m / 1080); this.deck.style.transform = `scale(${deck})`;
    const x = this.kx = -kante - aus; this.ky = 95; for (const b of this.kn) lege(b, x - 253 * .97, this.ky - 253 * .97, 506 * .97, 506 * .97); this.kl.style.left = x + 'px'; this.kl.style.top = this.ky + 178 + 'px';
    for (const t of Object.values(this.ta)) { t.voll ??= t.gr; t.gr = Math.min(t.voll, (aus - 4) / 147); t.x = t.id === 'p' ? x : kante + aus; for (const b of t.q) lege(b, t.x - 187 * t.gr, t.y - 187 * t.gr, 374 * t.gr, 374 * t.gr); t.l.style.left = t.x + 'px'; t.l.style.top = t.y + 134 * t.gr + (t.id === 'p' ? 26 : 30) + 'px'; }
    this.km = Math.min(h / 1080, (w - l - r) / 1925); this.kmx = l + (w - l - r) / 2; this.kf.style.transform = `translate(${this.kmx}px,${h - 540 * this.km}px) scale(${this.km})`; this.kopf.style.background = this.pult.style.background = '#0a0a10';
    this.tiefe = 1.6 * h; this.buehne.style.perspective = this.tiefe + 'px'; if (this.f != null) this.blick(this.f); this.schaerfe();
  }
  schaerfe() { const c = this.schirm, d = Math.min(devicePixelRatio || 1, 3) * this.m, a = OB * d, s = Math.min(1, 1500 / a) * this.guete; c.width = Math.max(2, Math.round((OB + MEHR * DEHN) * d * s)); c.height = Math.max(2, Math.round((OEFFNUNG[1] + MEHR) * d * s)); this.gl?.viewport(0, 0, c.width, c.height); }
  // ---- Blick: f = 0 auf den Kopf, f = 1 auf das Pult. Beide stehen wie am echten Geraet im Winkel zueinander, die Kamera schwenkt um die Kante
  blick(f) {
    this.f = f; const h = this.h, P = this.tiefe, s0 = .955, z0 = P * (1 - 1 / s0), e = 1 - f, y = (h / 2 + .475 * h / s0) * e, z = z0 * e - .16 * P * 4 * f * e; this.dreh.style.transform = f === 1 ? 'none' : `translate3d(0,${y.toFixed(2)}px,${z.toFixed(2)}px) rotateX(${(KIPP * e).toFixed(3)}deg)`;
    this.dreh.style.willChange = f > 0 && f < 1 ? 'transform' : 'auto'; this.kopf.style.display = f === 1 ? 'none' : ''; this.pd.style.display = f === 1 ? 'none' : ''; this.pd.style.opacity = .62 * e; this.kd.style.opacity = .6 * f;
    this.kd.style.display = f ? '' : 'none'; this.pult.classList.toggle('ruht', f === 0);                    // spart Grafikspeicher: am Kopf ist vom Pult nur die Kante zu sehen
  }
  // ---- Roehrenbildschirm: Woelbung, Zeilen, Lochmaske, Nachleuchten, gewoelbtes Glas mit Spiegelung (in Blender gerechnet)
  roehre(glas) {
    const c = this.schirm = document.createElement('canvas'); c.id = 'schirm'; lege(c, -(OB + MEHR * DEHN) / 2, -(OEFFNUNG[1] + MEHR) / 2, OB + MEHR * DEHN, OEFFNUNG[1] + MEHR); this.pf.append(c); const g = this.gl = c.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!g) { this.flach = c.getContext('2d'); return; }
    const s = (t, q) => { const x = g.createShader(t); g.shaderSource(x, q); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); return x; }, p = this.prog = g.createProgram();
    g.attachShader(p, s(g.VERTEX_SHADER, '#version 300 es\nout vec2 u;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);u=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0,1);}'));
    g.attachShader(p, s(g.FRAGMENT_SHADER, `#version 300 es
precision highp float;in vec2 u;out vec4 f;uniform sampler2D t,glas;uniform float zeit,hell,hoch,stat;uniform vec2 mehr;
float zufall(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.3);}
void main(){vec2 c=(u*2.-1.)*mehr;vec2 w=c*(1.+vec2(${WOELB})*c.yx*c.yx)*1.008;vec2 q=w*.5+.5;vec2 r=abs(w)-(1.-.085);float ecke=length(max(r,0.))-.085;float da=1.-smoothstep(-.008,.002,ecke);
q.y=.5+(q.y-.5)*mix(60.,1.,smoothstep(0.,.35,hell));vec3 a=texture(t,q).rgb;float ca=.0006;a.r=mix(a.r,texture(t,q+vec2(ca,0)).r,.8);a.b=mix(a.b,texture(t,q-vec2(ca,0)).b,.8);
vec3 gl=textureLod(t,q,2.6).rgb*.30+textureLod(t,q,4.2).rgb*.26+textureLod(t,q,6.).rgb*.10;a=a*a*1.05+a*.12;a+=gl*gl*1.5;
float l=dot(a,vec3(.3,.6,.1));float z=.5+.5*cos(q.y*6.28318*240.);a*=mix(1.,z,.30*smoothstep(480.,680.,hoch)*(1.-.6*clamp(l,0.,1.)))*1.13;
float m=mod(gl_FragCoord.x,3.);vec3 lm=m<1.?vec3(1.07,.96,.96):m<2.?vec3(.96,1.07,.96):vec3(.96,.96,1.07);a*=mix(vec3(1),lm,hoch>560.?.8:.0);
vec3 matt=vec3(.0065,.0075,.0085);a+=matt*(1.+.6*gl);                                   // Leuchtschicht ist nie ganz schwarz
float korn=zufall(floor(gl_FragCoord.xy*.5)+floor(zeit*24.)*vec2(17.,31.));a+=(korn-.5)*(.004+.10*stat);
float band=smoothstep(.10,.0,abs(fract(q.y*.5-zeit*.045)-.5));a*=1.+.020*band+.010*sin(zeit*11.+q.y*5.);
float rand=dot(c*c,c*c);a*=1.-.20*rand;a=sqrt(clamp(a,0.,1.2));a*=da*smoothstep(0.,.8,hell)*(1.+.9*(1.-smoothstep(.3,1.,hell)));
vec3 sp=texture(glas,c*(1.+.34*dot(c,c))*.41+.5).rgb;float mitte=smoothstep(.15,1.1,length(c*vec2(.85,.95)));                    // Spiegelung: am Rand deutlich, in der Mitte zurueckhaltend
a+=sp*mix(1.,mix(.13,.66,mitte)*(1.-.45*clamp(sqrt(l),0.,1.)),hell);
f=vec4(a,1);}`)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p)); g.useProgram(p); const u = n => g.getUniformLocation(p, n); this.uz = u('zeit'); this.uh = u('hell'); this.ub = u('hoch'); this.us = u('stat'); g.uniform1i(u('t'), 0); g.uniform1i(u('glas'), 1); g.uniform2f(u('mehr'), 1 + MEHR / OEFFNUNG[0], 1 + MEHR / OEFFNUNG[1]);
    const flaeche = (n, filter) => { g.activeTexture(g.TEXTURE0 + n); g.bindTexture(g.TEXTURE_2D, g.createTexture()); for (const [k, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, filter], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v); };
    flaeche(1, g.LINEAR); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, glas); flaeche(0, g.LINEAR_MIPMAP_LINEAR); c.addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload(); });
  }
  zeige() {
    if (this.gl) { const g = this.gl; g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, this.leinwand); g.generateMipmap(g.TEXTURE_2D); g.uniform1f(this.uz, this.zeit % 100); g.uniform1f(this.uh, this.hell); g.uniform1f(this.ub, this.schirm.height); g.uniform1f(this.us, this.an ? klemm(1.25 * (1 - this.hell)) : 0); g.drawArrays(g.TRIANGLES, 0, 3); } else { this.flach.globalAlpha = 1; this.flach.fillRect(0, 0, 9999, 9999); this.flach.globalAlpha = this.hell; this.flach.drawImage(this.leinwand, 0, 0, this.schirm.width, this.schirm.height); }
    if (((this.bz = (this.bz ?? 0) + 1) & 3) === 0) { this.sg.globalAlpha = 1; if (this.hell < 1) { this.sg.fillStyle = '#000'; this.sg.fillRect(0, 0, 22, 17); } this.sg.globalAlpha = .5 * this.hell; this.sg.drawImage(this.leinwand, 0, 0, 22, 17); }         // Schein des Bildes auf den Rahmen
  }
  strom(an) { if (this.an === an) return; this.an = an; this.ton.roehre(an); }
  // ---- Bedienung: Knueppel links, Tasten rechts, Antippen auf Bildschirm und Kopf
  bedienung() {
    const ort = e => [(e.clientX - this.mx) / this.m, (e.clientY - this.my) / this.m];
    const setze = (id, x, y) => {
      const f = this.finger.get(id);
      if (f.art === 'k') { const dx = x - f.x0, dy = y - f.y0, l = Math.hypot(dx, dy); if (l > 130) { f.x0 += dx * (1 - 130 / l); f.y0 += dy * (1 - 130 / l); } f.v = this.quer && this.zustand === 'spiel' ? [Math.abs(dx) < 24 ? 0 : klemm(dx / 75, -1, 1), 0] : l < 30 ? [0, 0] : [dx / l, dy / l]; }
      else if (f.art === 't') { const d = this.tasten.map(q => this.ta[q.id]).map(t => [Math.hypot(x - t.x, y - t.y) - 134 * t.gr, t.id]).sort((a, b) => a[0] - b[0]); f.n = d.filter(([a], i) => i === 0 ? a < 140 : a < 62 && d[0][0] > -45).map(q => q[1]); }                  // Daumen zwischen zwei Tasten drueckt beide
    };
    addEventListener('pointerdown', e => {
      e.preventDefault(); this.beruehrt = true; this.ton.wecken(); const [x, y] = ort(e); let f = { art: '-' };
      if (this.zustand === 'kopf') { const kx = (e.clientX - this.kmx) / .955 / this.km + 1500 + (this.kmx - this.w / 2) * (1 - 1 / .955) / this.km * -1, ky = 540 + ((e.clientY - this.h * .02) / .955 - this.h + 540 * this.km) / this.km; this.kopfTipp(kx, ky); }
      else if (this.zustand === 'fahrt') f = { art: '-' };
      else if (Math.hypot(x - this.ta.p.x, y - this.ta.p.y) < 140) f = { art: 'p', n: ['p'] };
      else if (Math.abs(x) < OB / 2 && Math.abs(y) < OEFFNUNG[1] / 2 && this.zustand !== 'spiel') { const a = x / OB * 2, b = y / OEFFNUNG[1] * 2; this.getippt = [(a * (1 + WOELB[0] * b * b) + 1) / 2 * B, (b * (1 + WOELB[1] * a * a) + 1) / 2 * H]; this.ton.beruehrt(); }
      else if (x < 0) { const nah = Math.hypot(x - this.kx, y - this.ky) < 175; f = { art: 'k', x0: nah ? this.kx : x, y0: nah ? this.ky : y, v: [0, 0] }; } else f = { art: 't' };                            // neben dem Knueppel gegriffen: er folgt dem Daumen
      this.finger.set(e.pointerId, f); setze(e.pointerId, x, y); this.lies();
    }, { passive: false });
    addEventListener('pointermove', e => { if (this.finger.has(e.pointerId)) { setze(e.pointerId, ...ort(e)); this.lies(); } });
    const weg = e => { this.finger.delete(e.pointerId); this.lies(); }; addEventListener('pointerup', weg); addEventListener('pointercancel', weg); addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('keydown', e => { const k = taste(e); if (!k) return; e.preventDefault(); this.beruehrt = true; this.ton.wecken(); if (e.repeat) return; if (this.zustand === 'kopf') { if (k[0] === 's' || k[0] === 'a') this.kopfTipp(800, 960); return; } for (const q of k) this.gedrueckt.add(q); this.lies(); }); addEventListener('keyup', e => { const k = taste(e); if (k) { for (const q of k) this.gedrueckt.delete(q); this.lies(); } });
    const los = () => { this.gedrueckt.clear(); this.finger.clear(); this.lies(); }; addEventListener('blur', los); document.addEventListener('visibilitychange', () => { if (document.hidden) { los(); if (this.zustand === 'spiel') this.halt(true); } this.ton.halt(document.hidden); this.alt = null; });
  }
  lies() {
    let x = 0, y = 0; const ids = [...Object.keys(this.ta), 's'], e = {}, T = this.gedrueckt; for (const k of ids) e[k] = T.has(k); for (const f of this.finger.values()) { if (f.v) [x, y] = f.v; if (f.n) for (const n of f.n) e[n] = true; } x += T.has('R') - T.has('L'); if (!(this.quer && this.zustand === 'spiel')) y += T.has('U') - T.has('O');
    e.x = klemm(x, -1, 1); e.y = klemm(y, -1, 1); const v = this.ein; let r = 0; if (Math.hypot(e.x, e.y) > .3) r = 1 + (Math.round(Math.atan2(-e.y, e.x) / (Math.PI / 4)) + 8) % 8;   // 1 rechts, 3 oben, 5 links, 7 unten
    if (r !== (this.r ?? 0)) { this.kn[this.r ?? 0].className = 'aus'; this.kn[r].className = ''; this.ton.schalter(r ? 1 : .6, -.6); if (r) this.zucken(6); this.r = r; for (const [n, L] of [['li', [4, 5, 6]], ['re', [1, 2, 8]], ['ob', [2, 3, 4]], ['un', [6, 7, 8]]]) { const da = L.includes(r); if (da && !this['h' + n] && [1, 3, 5, 7].includes(r)) this.neu[n] = true; this['h' + n] = da && [1, 3, 5, 7].includes(r); } }
    for (const k of ids) if (!!e[k] !== !!v[k]) { const t = this.ta[k]; if (t) { t.q[0].className = e[k] ? 'aus' : ''; t.q[1].className = e[k] ? '' : 'aus'; this.ton.taste(e[k], k === 'p' ? -.6 : .6); } if (e[k]) { this.neu[k] = true; this.zucken(9); } } this.ein = e;
  }
  beschrifte(id, name) { const t = this.ta[id]; if (t && t.l.textContent !== name) t.l.textContent = name; }
  zucken(ms) { if (this.vibration && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(ms); }
  // ---- Schreiben und Zeichnen
  text(s, x, y, g = 40, f = WEISS, w = 'center', schatten = true) { const c = this.g; c.font = `${g}px Schirm`; c.textAlign = w; c.textBaseline = 'middle'; if (schatten) { c.fillStyle = '#000a'; c.fillText(s, x + g * .05, y + g * .06); } c.fillStyle = f; c.fillText(s, x, y); }
  figur(n, i, x, y, gr, dreh = 0, deck = 1) { const [w, h, z, sp] = this.info[n], c = this.g; i = ((i | 0) % z + z) % z; if (deck < 1) c.globalAlpha = Math.max(0, deck); if (dreh) { c.save(); c.translate(x, y); c.rotate(dreh); x = y = 0; } const hh = gr * h / w; c.drawImage(this.bilder[n], i % sp * w, (i / sp | 0) * h, w, h, x - gr / 2, y - hh / 2, gr, hh); if (dreh) c.restore(); if (deck < 1) c.globalAlpha = 1; }
  // ---- Ablauf: Kopf, Fahrt, Titel (Einstellungen), Spiel, Pause, Ende, Name, zurueck zum Kopf
  los() {
    this.liste = lager.hole(this.art + 'Liste', this.spiel.startliste); this.name = lager.hole('halleName', ''); for (const o of this.spiel.optionen) if (!(this.wahlen[o.id] in o.werte)) this.wahlen[o.id] = o.start; this.neuPlatz = -1; this.zuletzt = null;
    this.spiel.vorfuehren(); this.zustand = 'kopf'; this.kopfAn = 0; this.kopfLicht = 0; this.listeMalen(); if (navigator.userAgent.includes('SpielestubeApp')) this.ton.wecken(); this.zeige(); const b = t => { requestAnimationFrame(b); this.bildlauf(t); }; requestAnimationFrame(b);
  }
  bildlauf(t) {
    const roh = this.alt == null ? 0 : (t - this.alt) / 1000, dt = klemm(roh, 0, .06); this.alt = t; this.zeit += dt; const n = this.neu, tipp = this.getippt; this.neu = {}; this.getippt = null; this.g.globalAlpha = 1;
    this.hell = klemm(this.hell + (this.an ? dt / 1.1 : -dt / .4)); if (this.f < 1) this.kopfBild(dt);
    if (this.zustand === 'spiel') { this.bremse(roh); if (n.p) { this.spiel.male(this.g, 0); this.halt(true); } else { this.spiel.schritt(dt, this.ein, n); this.spiel.male(this.g, dt); if (this.spiel.vorbei) this.ende(); } }
    else if (this.zustand === 'pause') { this.spiel.male(this.g, 0); if (n.p) this.halt(false); else this.menue('PAUSE', ['Weiterspielen', 'Neues Spiel', 'Zum Titelbild', 'Hauptmenü'], n, tipp, i => [() => this.halt(false), () => this.start(), () => this.zumKopf(), () => this.verlassen()][i]()); }
    else if (this.zustand === 'titel') this.titelbild(dt, n, tipp);
    else if (this.zustand === 'ende') { this.warte -= dt; this.spiel.schritt(dt, { x: 0, y: 0 }, {}); this.spiel.male(this.g, dt); this.text('SPIEL ZU ENDE', B / 2, 300, 88, ROSA); this.text(`${punkte(this.spiel.punkte)} Punkte`, B / 2, 395, 56, GELB); if (this.warte < 0 || (this.warte < 2.4 && (n.a || n.s || tipp))) this.nachEnde(); }
    else if (this.zustand === 'name') this.eintragen(dt, n, tipp);
    else if (this.zustand === 'fahrt') this.fahre(dt);
    this.ton.bild(dt); if (this.zustand !== 'kopf') this.zeige();
  }
  // Schafft das Handy keine 45 Bilder je Sekunde, wird der Roehrenbildschirm grober gerechnet
  bremse(dt) { if (dt > .25) return; this.mt = (this.mt ?? 0) + dt; if ((this.mz = (this.mz ?? 0) + 1) < 100) return; const d = this.mt / this.mz; this.mt = this.mz = 0; if (d > .0225 && this.guete > .5) { this.guete = Math.max(.5, this.guete * .8); this.schaerfe(); } }
  fahrt(ziel, dann) { this.von = this.f; this.ziel = ziel; this.ft = 0; this.dann = dann; this.zustand = 'fahrt'; this.neu = {}; if (!ziel) this.strom(false); }
  fahre(dt) {
    this.ft = Math.min(1, this.ft + dt / FAHRT); this.blick(this.von + (this.ziel - this.von) * glatt(this.ft)); if (this.ziel && this.ft > .5) this.strom(true);
    if (this.ziel || this.hell > 0) { if (this.ziel) this.spiel.vorschritt(dt); this.spiel.male(this.g, dt, true); } if (this.ft >= 1) { this.blick(this.ziel); const d = this.dann; this.dann = null; d(); }
  }
  // ---- Kopf
  kopfTipp(x, y) {
    const i = this.mass.knoepfe.findIndex(([a, b, c, d]) => x > a - 16 && x < c + 16 && y > b - 26 && y < d + 40), bild = i < 0 && x > 560 && x < 1760 && y < 850; if (i < 0 && !bild) return; this.druck = [Math.max(0, i), .22]; this.ton.taste(true, 0); this.zucken(12);
    if (i === 2) setTimeout(() => this.verlassen(), 130); else if (i === 1) this.fahrt(1, () => this.titel()); else { this.neuPlatz = -1; this.zuletzt = null; this.fahrt(1, () => this.start()); }
  }
  zumKopf() { this.ton.stille(); this.spiel.vorfuehren(); this.listeMalen(); this.kopfAn = Math.max(this.kopfAn, 1.4); this.fahrt(0, () => { this.zustand = 'kopf'; this.strom(false); this.zeige(); }); }
  verlassen() { this.ton.stille(); if (window.Spielestube?.verlassen) window.Spielestube.verlassen(); else if (this.zustand !== 'kopf') this.zumKopf(); }          // im Browser gibt es kein Hauptmenue
  kopfBild(dt) {
    this.kopfAn += dt; const t = this.kopfAn; let l;                       // Leuchtstoffroehren zuenden erst nach ein paar Anlaeufen
    if (t < 1.3) { l = t < .35 ? 0 : t < .42 ? .55 : t < .60 ? .06 : t < .66 ? .75 : t < .84 ? .12 : t < .90 ? .9 : t < .97 ? .4 : .94; if (l > .5 && this.kopfLicht <= .5) this.ton.spiele('knacken', .05, 0, 1.2, this.ton.blech); } else l = .97 + .03 * Math.sin(this.zeit * 1.3) * Math.sin(this.zeit * 3.1);
    if (Math.abs(l - this.kopfLicht) > .004) { this.kopfLicht = l; this.kan.style.opacity = l.toFixed(3); this.li.style.opacity = l > .5 ? 1 : .12; }
    const [w, dauer] = this.druck ?? [-1, 0]; if (this.druck && (this.druck[1] -= dt) < 0) this.druck = null; this.glut.forEach((e, i) => { const o = i === w && dauer > 0 ? .85 : i === 0 ? .20 + .20 * Math.sin(this.zeit * 3.4) : 0; if (e.o !== o) { e.o = o; e.style.opacity = (o * l).toFixed(3); } });
    // Lauflicht: eine Birne nach der anderen, bei einem neuen Bestwert schneller; eine alte Birne flackert
    const jubel = this.neuPlatz >= 0, schritt = this.zeit * (jubel ? 9 : 3.2) | 0; if (schritt === this.lauf || !this.f && document.hidden) return; this.lauf = schritt; const c = this.bc, L = this.umlauf ??= this.birnenUmlauf(); c.clearRect(0, 0, 660, 445); if (l < .5) return; c.globalCompositeOperation = 'lighter';
    L.forEach(([x, y], i) => { const an = (i + 3 * L.length - schritt) % 4 === 0 || (jubel && schritt % 6 < 3); if (!an || (i === 9 && Math.random() < .6)) return; const u = (x - 500) / 2, v = y / 2, q = c.createRadialGradient(u, v, 0, u, v, 27); q.addColorStop(0, 'rgba(255,238,190,1)'); q.addColorStop(.16, 'rgba(255,205,120,.8)'); q.addColorStop(.42, 'rgba(255,150,50,.24)'); q.addColorStop(1, 'rgba(255,110,20,0)'); c.fillStyle = q; c.fillRect(u - 27, v - 27, 54, 54); });
  }
  birnenUmlauf() { const L = this.mass.birnen, oben = L.slice(0, 14), unten = L.slice(14, 28), li = L.slice(28, 36), re = L.slice(36); return [...oben, ...re, ...unten.slice().reverse(), ...li.slice().reverse()]; }
  listeMalen() {
    const c = this.lc, [f1, f2] = this.bau.farben ?? ['#ffe58a', '#ff9a2e'], leucht = (s, x, y, g, f, w) => { c.font = `${g}px Schirm`; c.textAlign = w; c.textBaseline = 'middle'; c.shadowColor = f; c.shadowBlur = 26; c.fillStyle = f; c.fillText(s, x, y); c.shadowBlur = 7; c.fillText(s, x, y); c.shadowBlur = 0; }; c.clearRect(0, 0, 888, 1143);
    this.liste.forEach(([a, p], i) => { const y = 294 + i * 158, neu = i === this.neuPlatz, f = neu ? '#7dffa4' : i ? f1 : f2; if (neu) { c.fillStyle = '#0c5a2a'; c.fillRect(40, y - 72, 808, 144); } leucht(i + 1 + '.', 118, y, 78, f, 'right'); leucht(a, 160, y, 96, f, 'left'); leucht(punkte(p), 838, y, 96, f, 'right'); });
    if (this.zuletzt != null) leucht(`Dein Spiel: ${punkte(this.zuletzt)}`, 444, 1070, 64, '#7dffa4', 'center');
  }
  // ---- Spielablauf
  titel() { this.zustand = 'titel'; this.wo = this.spiel.optionen.length; this.strom(true); this.spiel.vorfuehren(); this.ton.stille(); }
  start() { this.ton.stille(); this.neuPlatz = -1; this.zuletzt = null; this.wo = 0; this.strom(true); this.zustand = 'spiel'; this.spiel.beginne(this.wahlen); this.ton.musik(this.art[0] + '_start'); }
  halt(ja) { if (ja) { this.zustand = 'pause'; this.wo = 0; this.ton.stille(true); } else this.zustand = 'spiel'; }
  ende() { this.zustand = 'ende'; this.warte = 4.5; this.ton.stille(); this.ton.musik(this.art[0] + '_ende'); }
  rang(p) { const i = this.liste.findIndex(e => p > e[1]); return p <= 0 ? -1 : i < 0 ? (this.liste.length < 5 ? this.liste.length : -1) : i; }
  nachEnde() { this.erreicht = this.zuletzt = this.spiel.punkte; this.platz = this.rang(this.erreicht); if (this.platz < 0) return this.zumKopf(); this.zustand = 'name'; this.spiel.vorfuehren(); this.eingabe = this.name; this.wo = this.eingabe.length === 3 ? 27 : 0; this.ton.musik(this.art[0] + '_best'); }
  kasten(x, y, w, h, an) { const c = this.g; c.fillStyle = an ? '#2b3f8fe8' : '#0b1030d8'; c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, 16); else c.rect(x, y, w, h); c.fill(); c.lineWidth = an ? 5 : 3; c.strokeStyle = an ? GELB : '#4a5a9a'; c.stroke(); }
  schritte(n, L) { if (n.ob) { this.wo = (this.wo + L - 1) % L; this.ton.spiele('wahl', .5); } if (n.un) { this.wo = (this.wo + 1) % L; this.ton.spiele('wahl', .5); } }
  menue(kopf, zeilen, n, tipp, tu) {
    const c = this.g; c.fillStyle = '#040614d0'; c.fillRect(0, 0, B, H); const L = zeilen.length, h = 118, y0 = 158, x0 = B / 2 - 290; this.text(kopf, B / 2, 92, 84, GELB); this.schritte(n, L); let w = -1;
    zeilen.forEach((z, i) => { const y = y0 + i * (h + 13); if (tipp && Math.abs(tipp[0] - B / 2) < 310 && tipp[1] > y - 6 && tipp[1] < y + h + 6) w = this.wo = i; this.kasten(x0, y, 580, h, i === this.wo); this.text(z, B / 2, y + h / 2, 52, i === this.wo ? GELB : WEISS); }); if (n.a || n.s) w = this.wo; if (w >= 0) { this.ton.spiele('ok', .6); tu(w); }
  }
  // Einstellungen: Zeilen antippen oder mit dem Knueppel waehlen, darunter Titelbild, Start, Hauptmenue
  titelbild(dt, n, tipp) {
    this.spiel.vorschritt(dt); this.spiel.male(this.g, dt, true); const O = this.spiel.optionen, c = this.g, N = O.length, x0 = B / 2 - 400, h = Math.min(108, 380 / N - 12), y0 = 172 + (3 - Math.min(3, N)) * 50; c.fillStyle = '#04061480'; c.fillRect(0, 0, B, H); this.spiel.schriftzug(this, B / 2, 92);
    const dreh = (o, r) => { this.wahlen[o.id] = (this.wahlen[o.id] + r + o.werte.length) % o.werte.length; lager.setze(this.art + 'Wahl', this.wahlen); this.ton.spiele('wahl', .5); }; if (this.wo >= N) { if (n.ob) { this.wo = N - 1; this.ton.spiele('wahl', .5); } else if (n.li || n.re) { this.wo = N + (this.wo - N + (n.re ? 1 : 2)) % 3; this.ton.spiele('wahl', .5); } } else { if (n.li) dreh(O[this.wo], -1); if (n.re) dreh(O[this.wo], 1); if (n.un && this.wo === N - 1) { this.wo = N + 1; this.ton.spiele('wahl', .5); } else this.schritte(n, N); }
    O.forEach((o, i) => { const y = y0 + i * (h + 12); if (tipp && tipp[1] > y - 6 && tipp[1] < y + h + 6 && Math.abs(tipp[0] - B / 2) < 415) { this.wo = i; dreh(o, tipp[0] > B / 2 - 90 && tipp[0] < B / 2 + 50 ? -1 : 1); } });
    O.forEach((o, i) => { const y = y0 + i * (h + 12), an = i === this.wo; this.kasten(x0, y, 800, h, an); this.text(o.name, x0 + 32, y + h / 2, 42, an ? WEISS : BLASS, 'left'); this.pfeil(B / 2 - 20, y + h / 2, -1, an); this.text(o.werte[this.wahlen[o.id]], B / 2 + 175, y + h / 2, 48, GELB); this.pfeil(B / 2 + 370, y + h / 2, 1, an); });
    let w = -1; [['Titelbild', -400, 236, WEISS], ['START', -150, 286, GRUEN], ['Hauptmenü', 150, 250, WEISS]].forEach(([s, dx, b, f], i) => { const x = B / 2 + dx, y = 560, an = this.wo === N + i; if (tipp && tipp[0] > x - 7 && tipp[0] < x + b + 7 && tipp[1] > y - 8) w = i; this.kasten(x, y, b, 122, an); this.text(s, x + b / 2, y + 61, i === 1 ? 64 : 42, an && i !== 1 ? GELB : f); });
    if (n.s) w = 1; else if (n.a) w = this.wo >= N ? this.wo - N : 1; if (w >= 0) { this.ton.spiele('ok', .6); [() => this.zumKopf(), () => this.start(), () => this.verlassen()][w](); }
  }
  pfeil(x, y, r, an) { const c = this.g; c.fillStyle = an ? GELB : BLASS; c.beginPath(); c.moveTo(x + 15 * r, y); c.lineTo(x - 11 * r, y - 20); c.lineTo(x - 11 * r, y + 20); c.fill(); }
  eintragen(dt, n, tipp) {
    const c = this.g; this.spiel.vorschritt(dt); this.spiel.male(c, dt, true); c.fillStyle = '#040614c4'; c.fillRect(0, 0, B, H); this.text(`PLATZ ${this.platz + 1} MIT ${punkte(this.erreicht)} PUNKTEN`, B / 2, 62, 48, GELB); for (let i = 0; i < 3; i++) { const x = B / 2 + (i - 1) * 110; this.text(this.eingabe[i] ?? '_', x, 150, 92, this.eingabe[i] ? WEISS : this.zeit % .8 < .5 ? ROSA : BLASS); }
    const Z = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', w = 122, h = 112, x0 = (B - 7 * w) / 2, y0 = 222; const geh = d => { this.wo = (this.wo + d + 28) % 28; this.ton.spiele('wahl', .5); }; if (n.li) geh(-1); if (n.re) geh(1); if (n.ob) geh(-7); if (n.un) geh(7); let nimm = n.a ? this.wo : -1;
    for (let i = 0; i < 28; i++) { const x = x0 + i % 7 * w, y = y0 + (i / 7 | 0) * h; if (tipp && tipp[0] > x && tipp[0] < x + w && tipp[1] > y && tipp[1] < y + h) nimm = this.wo = i; const an = i === this.wo; this.kasten(x + 5, y + 5, w - 10, h - 10, an); if (i === 26) { this.pfeil(x + w / 2 - 12, y + h / 2, -1, true); c.fillRect(x + w / 2 - 6, y + h / 2 - 5, 34, 10); } else this.text(i < 26 ? Z[i] : 'OK', x + w / 2, y + h / 2, i === 27 ? 50 : 60, an ? GELB : i === 27 ? GRUEN : WEISS); }
    if (nimm < 0 && !n.s) return; this.ton.spiele('ok', .6);
    if (n.s || nimm === 27) this.eintrag(); else if (nimm === 26) this.eingabe = this.eingabe.slice(0, -1); else { if (this.eingabe.length > 2) this.eingabe = ''; this.eingabe += Z[nimm]; if (this.eingabe.length === 3) this.wo = 27; }
  }
  eintrag() { if (!this.eingabe) return; this.name = this.eingabe; lager.setze('halleName', this.name); this.liste.splice(this.platz, 0, [this.name, this.erreicht]); this.liste.length = Math.min(5, this.liste.length); lager.setze(this.art + 'Liste', this.liste); this.neuPlatz = this.platz; this.zuletzt = null; this.zumKopf(); }
}
// Zurueck-Taste des Handys: laufendes Spiel anhalten, Einstellungen und Namenseingabe fuehren zum Kopf, aus Pause und Kopf geht es hinaus
window.zurueck = () => { const a = window.automat, z = a?.zustand; if (z === 'spiel') a.halt(true); else if (z === 'titel' || z === 'ende') a.zumKopf(); else if (z === 'name') { a.eingabe = a.eingabe || a.name || 'AAA'; a.eintrag(); } else if (z !== 'fahrt') return false; return true; };
