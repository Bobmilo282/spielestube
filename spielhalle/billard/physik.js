// Kugelphysik fuer Billard und Snooker: Gleiten, Rollen, Effet, Kugelstoesse, Banden mit Taschenwangen, Taschen. Meter, Sekunden.
// Kugel: [x, y] auf dem Tuch (0..L, 0..W), v Geschwindigkeit, w Drehung (wx, wy, wz)
const G = 9.81, MU_G = .20, MU_R = .0115, MU_Z = .044, E_K = .95, E_B = .80, MU_B = .16, MU_KK = .045, SCHRITT = 1 / 400;
export class Tisch {
  constructor(m) {
    Object.assign(this, m); const { L, W } = m, a = m.ecke / Math.SQRT2, h = m.mitte / 2, T = .048, ew = 38 * Math.PI / 180, mw = 76 * Math.PI / 180, S = this.seg = [];
    const st = (px, py, qx, qy, ix, iy, wp, wq) => { const l = Math.hypot(qx - px, qy - py), ux = (qx - px) / l, uy = (qy - py) / l, lp = T / Math.sin(wp), lq = T / Math.sin(wq); S.push([px, py, qx, qy], [px, py, px + (-ux * Math.cos(wp) - ix * Math.sin(wp)) * lp, py + (-uy * Math.cos(wp) - iy * Math.sin(wp)) * lp], [qx, qy, qx + (ux * Math.cos(wq) - ix * Math.sin(wq)) * lq, qy + (uy * Math.cos(wq) - iy * Math.sin(wq)) * lq]); };
    st(a, 0, L / 2 - h, 0, 0, 1, ew, mw); st(L / 2 + h, 0, L - a, 0, 0, 1, mw, ew); st(a, W, L / 2 - h, W, 0, -1, ew, mw); st(L / 2 + h, W, L - a, W, 0, -1, mw, ew); st(0, a, 0, W - a, 1, 0, ew, ew); st(L, a, L, W - a, -1, 0, ew, ew);
    const { ce, cm, re, rm } = m; this.loch = [[-ce, -ce, re], [L / 2, -cm, rm], [L + ce, -ce, re], [-ce, W + ce, re], [L / 2, W + cm, rm], [L + ce, W + ce, re]];
    const e = a * .52, k = .010; this.ziel = [[e, e], [L / 2, k], [L - e, e], [e, W - e], [L / 2, W - k], [L - e, W - e]];                            // Zielpunkte fuers Lochen
  }
}
export const kugel = (n, x, y) => ({ n, x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, da: true, ruht: true });
export function stoss(k, winkel, v, hoch = 0, seit = 0, R = .0286) { const c = Math.cos(winkel), s = Math.sin(winkel); k.vx = c * v; k.vy = s * v; const w = 2.5 * v / R; k.wx = -s * w * hoch; k.wy = c * w * hoch; k.wz = w * seit; k.ruht = false; }
// rechnet dt Sekunden weiter; meldet Ereignisse ueber melde(art, a, b, staerke)
export class Lauf {
  constructor(tisch, kugeln, melde) { this.t = tisch; this.k = kugeln; this.melde = melde ?? (() => {}); this.rest = 0; }
  get ruhe() { for (const k of this.k) if (k.da && !k.ruht) return false; return true; }
  weiter(dt) { this.rest += dt; while (this.rest >= SCHRITT) { this.rest -= SCHRITT; this.takt(SCHRITT); } }
  bisRuhe(max = 14) { let t = 0; while (!this.ruhe && t < max) { this.takt(SCHRITT * 1.25); t += SCHRITT * 1.25; } return t; }
  takt(h) {
    const K = this.k, R = this.t.R; let vmax = 0; for (const k of K) if (k.da && !k.ruht) { this.reibung(k, h); const v = k.vx * k.vx + k.vy * k.vy; if (v > vmax) vmax = v; }
    const n = Math.max(1, Math.ceil(Math.sqrt(vmax) * h / (R * .22))), d = h / n; for (let i = 0; i < n; i++) { for (const k of K) if (k.da && !k.ruht) { k.x += k.vx * d; k.y += k.vy * d; } this.kugeln(); for (const k of K) if (k.da && !k.ruht) this.rand(k); }
  }
  reibung(k, h) {
    const R = this.t.R, ux = k.vx - R * k.wy, uy = k.vy + R * k.wx, u = Math.hypot(ux, uy), dv = MU_G * G * h;
    if (u > 3.5 * dv) { const nx = ux / u, ny = uy / u; k.vx -= dv * nx; k.vy -= dv * ny; const w = 2.5 / R * dv; k.wx -= w * ny; k.wy += w * nx; }
    else { k.vx -= ux * 2 / 7; k.vy -= uy * 2 / 7; const v = Math.hypot(k.vx, k.vy), b = MU_R * G * h; if (v <= b) { k.vx = k.vy = k.wx = k.wy = 0; if (Math.abs(k.wz) < .6) { k.wz = 0; k.ruht = true; } } else { const f = 1 - b / v; k.vx *= f; k.vy *= f; k.wx = -k.vy / R; k.wy = k.vx / R; } }
    const z = 2.5 * MU_Z * G / R * h * .5; k.wz = Math.abs(k.wz) <= z ? 0 : k.wz - Math.sign(k.wz) * z;
  }
  kugeln() {
    const K = this.k, D = 2 * this.t.R, R = this.t.R; for (let i = 0; i < K.length; i++) { const a = K[i]; if (!a.da) continue; for (let j = i + 1; j < K.length; j++) {
      const b = K[j]; if (!b.da || (a.ruht && b.ruht)) continue; let dx = b.x - a.x; if (dx > D || dx < -D) continue; let dy = b.y - a.y; if (dy > D || dy < -D) continue; const q = dx * dx + dy * dy; if (q >= D * D || q < 1e-12) continue;
      const l = Math.sqrt(q), nx = dx / l, ny = dy / l, vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny, ub = (D - l) / 2 + 1e-7; a.x -= nx * ub; a.y -= ny * ub; b.x += nx * ub; b.y += ny * ub; if (vn <= 0) continue;
      const J = (1 + (vn < .02 ? .5 : E_K)) / 2 * vn; a.vx -= J * nx; a.vy -= J * ny; b.vx += J * nx; b.vy += J * ny;
      // Mitnahme durch Drehung und schraegen Treffer (Throw)
      const tx = -ny, ty = nx, vt = (a.vx - b.vx) * tx + (a.vy - b.vy) * ty + R * (a.wz + b.wz), Jt = Math.max(-MU_KK * J, Math.min(MU_KK * J, vt / 7)); a.vx -= Jt * tx; a.vy -= Jt * ty; b.vx += Jt * tx; b.vy += Jt * ty; a.wz -= 2.5 * Jt / R; b.wz -= 2.5 * Jt / R; a.ruht = b.ruht = false; this.melde('kugel', a, b, vn);
    } }
  }
  rand(k) {
    const { L, W, R, seg, loch } = this.t; if (k.x > R && k.x < L - R && k.y > R && k.y < W - R) return;
    for (let i = 0; i < 6; i++) { const [x, y, r] = loch[i]; if ((k.x - x) ** 2 + (k.y - y) ** 2 < (r - .003) ** 2 || k.x < -.07 || k.y < -.07 || k.x > L + .07 || k.y > W + .07) { k.da = false; k.ruht = true; k.loch = i; k.tempo = Math.hypot(k.vx, k.vy); this.melde('loch', k, i, k.tempo); k.vx = k.vy = k.wx = k.wy = k.wz = 0; return; } }
    for (const [ax, ay, bx, by] of seg) {
      const ex = bx - ax, ey = by - ay, t = Math.max(0, Math.min(1, ((k.x - ax) * ex + (k.y - ay) * ey) / (ex * ex + ey * ey))), dx = k.x - ax - ex * t, dy = k.y - ay - ey * t, q = dx * dx + dy * dy; if (q >= R * R || q < 1e-12) continue; const l = Math.sqrt(q), nx = dx / l, ny = dy / l, vn = k.vx * nx + k.vy * ny; k.x += nx * (R - l); k.y += ny * (R - l); if (vn >= 0) continue;
      const e = E_B - Math.min(.14, -vn * .022), J = -(1 + e) * vn, tx = -ny, ty = nx, vt = k.vx * tx + k.vy * ty - R * k.wz, Jt = Math.max(-MU_B * J, Math.min(MU_B * J, vt * 2 / 7)); k.vx += J * nx - Jt * tx; k.vy += J * ny - Jt * ty; k.wz += 2.5 * Jt / R; k.wx *= .72; k.wy *= .72; this.melde('bande', k, null, -vn);
    }
  }
}
// Zielhilfe: erster Treffer der weissen Kugel in Richtung winkel. Liefert Auftreffpunkt, getroffene Kugel und beide Laufrichtungen
export function sehstrahl(t, K, w, winkel) {
  const c = Math.cos(winkel), s = Math.sin(winkel), D = 2 * t.R; let d = 9, tr = null; for (const k of K) { if (!k.da || k === w) continue; const dx = k.x - w.x, dy = k.y - w.y, l = dx * c + dy * s, q = dx * dx + dy * dy - l * l; if (l <= 0 || q >= D * D) continue; const x = l - Math.sqrt(D * D - q); if (x < d) { d = Math.max(0, x); tr = k; } }
  const R = t.R, bx = c > 0 ? (t.L - R - w.x) / c : c < 0 ? (R - w.x) / c : 9, by = s > 0 ? (t.W - R - w.y) / s : s < 0 ? (R - w.y) / s : 9, b = Math.max(0, Math.min(bx, by)); if (b < d) return { d: b, x: w.x + c * b, y: w.y + s * b, k: null, bande: bx < by ? 'x' : 'y' };
  const x = w.x + c * d, y = w.y + s * d, nx = (tr.x - x) / D, ny = (tr.y - y) / D, a = c * nx + s * ny; let ux = c - a * nx, uy = s - a * ny; const l = Math.hypot(ux, uy) || 1; return { d, x, y, k: tr, nx, ny, voll: a, ux: ux / l, uy: uy / l };
}

// Reichweite: Wie weit liegt die Hand (gut 20 cm hinter der Weissen) vom naechsten Tischrand, an dem man fuer diesen Stoss noch stehen kann (bis 70 Grad neben der Stosslinie)?
export const REICHWEITE = .80;
export function abstandZumSpieler(t, w, winkel) { const hx = w.x - Math.cos(winkel) * .22, hy = w.y - Math.sin(winkel) * .22; if (hx <= 0 || hy <= 0 || hx >= t.L || hy >= t.W) return 0; let m = 99; for (let g = -70; g <= 70; g += 5) { const a = winkel + Math.PI + g * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); m = Math.min(m, c > 1e-6 ? (t.L - hx) / c : c < -1e-6 ? -hx / c : 99, s > 1e-6 ? (t.W - hy) / s : s < -1e-6 ? -hy / s : 99); } return m; }
export const erreichbar = (t, w, winkel) => abstandZumSpieler(t, w, winkel) <= REICHWEITE;
// Weg von der Weissen gegen die Stossrichtung bis zur Bande
export const hinterWeisser = (t, w, winkel) => { const c = Math.cos(winkel), s = Math.sin(winkel); return Math.max(0, Math.min(c > 1e-6 ? w.x / c : c < -1e-6 ? (w.x - t.L) / c : 99, s > 1e-6 ? w.y / s : s < -1e-6 ? (w.y - t.W) / s : 99)); };
// Neigung des Queues: flach, aber ueber Bande, Oma und Kugeln hinweg, die hinter der Weissen im Weg liegen
export function neigung(t, K, w, winkel, spitze, oma = 0) {
  const c = Math.cos(winkel), s = Math.sin(winkel), R = t.R, hinten = hinterWeisser(t, w, winkel); let n = Math.max(.06, hinten < 1.4 ? Math.atan((.066 - spitze) / Math.max(.05, hinten + .03)) : 0); if (oma) n = Math.max(n, Math.atan((oma - spitze) / .2));
  for (const k of K) { if (!k.da || k === w) continue; const dx = w.x - k.x, dy = w.y - k.y, l = dx * c + dy * s, q = Math.abs(dx * s - dy * c); if (l < R || l > 1.5 || q > R + .012) continue; n = Math.max(n, Math.atan((R + Math.sqrt(Math.max(0, (R + .012) ** 2 - q * q)) - spitze) / Math.max(.03, l - R))); } return Math.min(.7, n);
}
// Oma: der Stock liegt schraeg neben dem Queue, moeglichst an der Seite, an der keine Kugel im Weg ist
export function omaSeite(t, K, w, winkel) {
  let b = .1, best = -1; for (const a of [.1, -.1, .2, -.2, .32, -.32, .45, -.45]) { const x = w.x - Math.cos(winkel) * .2, y = w.y - Math.sin(winkel) * .2, c = Math.cos(winkel + a), s = Math.sin(winkel + a); let m = 1; for (const k of K) { if (!k.da || k === w) continue; const l = Math.max(0, (x - k.x) * c + (y - k.y) * s); m = Math.min(m, Math.hypot(x - c * l - k.x, y - s * l - k.y)); } if (m > t.R + .03) return a; if (m > best) { best = m; b = a; } } return b;
}
