// ================================================================
//  ARCADE-BAUKASTEN: Spielwelten, Figuren, Handzeiger, Punkte
// ================================================================
import { E, clamp, lerp } from './env.js';
import { Players, artPose, SKINS } from './players.js';

const TAU = Math.PI * 2;
export const ps = () => Players.active;
export const solo = () => Players.n === 1;
export const unit = () => Math.min(E.W, E.H) / 390;
export const top = () => E.H > E.W ? 118 : 84;               // Platz für die Punkteanzeige

// eigener Bildschirmstreifen je Spieler
export function zone(p){ const w = E.W / Players.n; return { x: w * p.slot, w, cx: w * (p.slot + 0.5) }; }

// ---------- Punkte ----------
export function add(p, pts){                                    // stille Punkte
  if (solo()){ E.S.score += pts * E.S.mult; p.score += pts * E.S.mult; }
  else { p.score = Math.max(0, p.score + pts); E.S.score = Math.max(...ps().map(q => q.score)); }
}
export function hit(p, x, y, pts = 1, word){
  if (E.game?.build) word = null;
  if (solo()){ E.good(x, y, pts); p.score += pts * E.S.mult; }
  else { add(p, pts); p.combo++; E.S.hits++; E.Audio.hit(Math.min(p.combo, 12)); }
  if (word) say(x, y, word, solo() ? null : p.skin.col);
  if (!E.game?.build) E.burst(x, y, p.skin.col, 10, 320);
}
export function miss(p, x, y, word, minus = 0){
  if (solo()){ E.bad(); E.S.score = Math.max(0, E.S.score - minus); p.score = Math.max(0, p.score - minus); }
  else { p.combo = 0; add(p, -minus); E.Audio.miss(); }
  if (word) say(x, y, word, '#ff5468');
}
export function say(x, y, text, color, size = 34){
  size = Math.min(size * clamp(unit(), .8, 1.6), E.W * 1.6 / text.length); const half = Math.min(E.W / 2, text.length * size * .31);
  E.words.push({ text, x: clamp(x, half, E.W - half), y: Math.max(y, 70), life: 0.75, max: 0.75, rot: (Math.random() - .5) * .2, size, color });
}

// ---------- Zeichnen ----------
export function emoji(e, x, y, size, rot = 0, c = E.ctx){
  c.save(); c.translate(x, y); if (rot) c.rotate(rot);
  c.font = `${Math.max(4, Math.round(size))}px "Apple Color Emoji","Noto Color Emoji","Segoe UI Emoji",sans-serif`;
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000'; c.fillText(e, 0, size * .06); c.restore();
}
export function text(t, x, y, size, col = '#fff', c = E.ctx){
  c.font = `800 ${Math.round(size)}px ${E.FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.lineWidth = Math.max(3, size / 6); c.strokeStyle = 'rgba(20,14,50,.75)'; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y);
}
export function rr(x, y, w, h, r, c = E.ctx){ r = Math.max(0, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
export function disc(x, y, r, col, c = E.ctx){ c.fillStyle = col; c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fill(); }
export function shadow(x, y, w, a = .22, c = E.ctx){ c.fillStyle = `rgba(0,0,0,${a})`; c.beginPath(); c.ellipse(x, y, w, w * .22, 0, 0, TAU); c.fill(); }
export function ball(x, y, r, col, c = E.ctx){                   // glänzende 3D-Kugel
  const g = c.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, Math.max(1, r)); g.addColorStop(0, '#fff'); g.addColorStop(.3, col); g.addColorStop(1, shade(col, -.35));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fill();
}
export function shade(hex, k){ const n = parseInt(hex.slice(1), 16), f = v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k);
  return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; }
export function fillV(stops, x, y, w, h, c = E.ctx){ const g = c.createLinearGradient(0, y, 0, y + h); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); c.fillStyle = g; c.fillRect(x, y, w, h); }

// Spielwelten. w/h/c erlauben auch das Zeichnen der Vorschaubilder.
export const Scene = {
  meadow(t, w, h, c){
    fillV(['#45b8ff', '#b5ecff'], 0, 0, w, h, c); disc(w * .84, h * .16, h * .07, '#fff3a6', c);
    c.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 4; i++){ const x = ((i * .31 + t * .012 * (1 + i % 2)) % 1.3 - .15) * w, y = h * (.1 + .09 * (i % 3)), s = h * .035; for (const [a, b, r] of [[0, 0, 1], [1.1, .2, .8], [-1.1, .25, .75], [.3, -.5, .8]]){ c.beginPath(); c.arc(x + a * s, y + b * s, s * r, 0, TAU); c.fill(); } }
    for (const [y, col, k] of [[.5, '#7fd66a', .9], [.6, '#58c155', 1.4], [.72, '#3fa947', 2.1]]){ c.fillStyle = col; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= 20; x++) c.lineTo(x / 20 * w, h * y + Math.sin(x * k * .55 + y * 9) * h * .025); c.lineTo(w, h); c.fill(); }
  },
  space(t, w, h, c){
    fillV(['#0b0730', '#3b1470', '#8a2a8f'], 0, 0, w, h, c);
    for (let i = 0; i < 70; i++){ const x = (i * 137.5 % 1000) / 1000 * w, y = ((i * 71.3 % 1000) / 1000 + t * .01 * (i % 3 + 1)) % 1 * h; c.fillStyle = `rgba(255,255,255,${.35 + .5 * Math.abs(Math.sin(t * 1.5 + i))})`; c.fillRect(x, y, i % 7 ? 2 : 3, i % 7 ? 2 : 3); }
    ball(w * .16, h * .22, h * .07, '#ff9d5c', c);
  },
  stadium(t, w, h, c){
    fillV(['#142a6b', '#3f6fd8'], 0, 0, w, h * .42, c);
    const cols = ['#ff5468', '#ffd500', '#1ea7ff', '#fff', '#35d07f'];
    for (let r = 0; r < 5; r++) for (let i = 0; i < 26; i++){ c.fillStyle = cols[(i * 7 + r * 3) % 5] + 'aa'; c.beginPath(); c.arc((i + (r % 2) * .5) / 25 * w, h * (.2 + r * .035) + Math.abs(Math.sin(t * 5 + i + r * 2)) * -h * .006, Math.min(h * .011, w * .013), 0, TAU); c.fill(); }
    fillV(['#3cb54a', '#2a8f3d'], 0, h * .4, w, h * .6, c);
    c.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 8; i += 2){ const a = i / 8, b = (i + 1) / 8; c.beginPath(); c.moveTo(w * (.5 + (a - .5) * .6), h * .4); c.lineTo(w * (.5 + (b - .5) * .6), h * .4); c.lineTo(w * (.5 + (b - .5) * 2), h); c.lineTo(w * (.5 + (a - .5) * 2), h); c.fill(); }
  },
  hall(t, w, h, c){
    fillV(['#ff8a3d', '#ffc06b'], 0, 0, w, h * .72, c); c.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 6; i++) c.fillRect(i * w / 6 + w * .02, h * .1, w * .12, h * .3);
    fillV(['#d98a45', '#a85c28'], 0, h * .72, w, h * .28, c); c.strokeStyle = 'rgba(80,35,10,.25)'; c.lineWidth = 2; for (let i = 0; i <= 12; i++){ c.beginPath(); c.moveTo(w * (.5 + (i / 12 - .5) * 1), h * .72); c.lineTo(w * (.5 + (i / 12 - .5) * 1.9), h); c.stroke(); }
  },
  dojo(t, w, h, c){
    fillV(['#5a1f8a', '#e0457b', '#ffb35c'], 0, 0, w, h, c); disc(w * .5, h * .38, h * .2, 'rgba(255,240,190,.5)', c);
    c.fillStyle = 'rgba(50,10,70,.55)'; for (const [x, s] of [[.12, 1], [.88, 1.15]]){ c.fillRect(w * x - 5, h * .55, 10, h * .45); for (let i = 0; i < 3; i++){ c.beginPath(); c.ellipse(w * x, h * (.55 + i * .09), h * .1 * s * (1 - i * .15), h * .035, 0, 0, TAU); c.fill(); } }
    c.fillStyle = 'rgba(40,8,60,.6)'; c.fillRect(0, h * .9, w, h * .1);
  },
  disco(t, w, h, c){
    fillV(['#1a0b4a', '#5b1a9a', '#d02c8f'], 0, 0, w, h, c);
    for (let i = 0; i < 5; i++){ const a = Math.sin(t * 1.3 + i * 1.7) * .5; c.fillStyle = ['#ff4a5e', '#ffd500', '#35d07f', '#1ea7ff', '#ff6bd6'][i] + '2e'; const x = w * (i + .5) / 5; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + (a - .16) * h, h); c.lineTo(x + (a + .16) * h, h); c.fill(); }
    const n = 8, cw = w / n; for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++){ c.fillStyle = `hsla(${(i * 40 + r * 70 + Math.floor(t * 2) * 60) % 360},90%,60%,.4)`; c.fillRect(i * cw + 2, h * (.8 + r * .07), cw - 4, h * .066); }
  },
  snow(t, w, h, c){
    fillV(['#5ea9f0', '#d8f1ff'], 0, 0, w, h * .45, c); c.fillStyle = '#8fb4dc'; c.beginPath(); c.moveTo(0, h * .4); for (const [x, y] of [[.15, .2], [.3, .36], [.48, .14], [.66, .34], [.85, .18], [1, .4]]) c.lineTo(w * x, h * y); c.fill();
    fillV(['#eaf6ff', '#ffffff'], 0, h * .38, w, h * .62, c);
  },
  jungle(t, w, h, c){
    fillV(['#0e7a5f', '#7ad06a', '#f2e68a'], 0, 0, w, h * .5, c); fillV(['#c99552', '#8a5a2b'], 0, h * .45, w, h * .55, c);
    c.fillStyle = '#0c5c46'; for (let i = 0; i < 9; i++){ c.beginPath(); c.ellipse(w * i / 8, h * .4 + (i % 2) * h * .03, w * .1, h * .11, 0, 0, TAU); c.fill(); }
  },
  sky(t, w, h, c){
    fillV(['#5a6bff', '#9ad0ff', '#ffe3c2'], 0, 0, w, h, c); c.fillStyle = 'rgba(255,255,255,.7)';
    for (let i = 0; i < 6; i++){ const x = (1.2 - ((i * .23 + t * .04 * (1 + i % 3)) % 1.4)) * w, y = h * (.15 + i * .13), s = h * .03 * (1 + i % 3 * .4); for (const [a, b, r] of [[0, 0, 1], [1.2, .2, .8], [-1.2, .2, .7]]){ c.beginPath(); c.arc(x + a * s, y + b * s, s * r, 0, TAU); c.fill(); } }
  },
  candy(t, w, h, c){ fillV(['#8b5cff', '#ff7ac6', '#ffd38a'], 0, 0, w, h, c); c.fillStyle = 'rgba(255,255,255,.1)'; for (let i = 0; i < 14; i++) { c.beginPath(); c.arc((i * .37 % 1) * w, (i * .23 % 1) * h, h * (.03 + i % 4 * .02), 0, TAU); c.fill(); } },
  gym(t, w, h, c){ fillV(['#241a3d', '#120d20'], 0, 0, w, h, c); const g = c.createRadialGradient(w / 2, h * .45, 0, w / 2, h * .45, h * .8); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
};
export const scene = (name, t) => Scene[name](t, E.W, E.H, E.ctx);

// ---------- Figur ----------
// n: Gelenke in Rumpflängen relativ zur Hüfte; (x, hipY) Hüfte am Bildschirm; s = Rumpflänge in Pixeln
export function drawFigure(n, skin, x, hipY, s, c = E.ctx, face = 'smile'){
  const j = i => [x + n[i].x * s, hipY + n[i].y * s];
  const limb = (ids, w, col) => { c.strokeStyle = col; c.lineWidth = w * s; c.lineCap = c.lineJoin = 'round'; c.beginPath(); ids.forEach((i, k) => k ? c.lineTo(...j(i)) : c.moveTo(...j(i))); c.stroke(); };
  limb([23, 25, 27], .3, skin.dark); limb([24, 26, 28], .3, skin.dark);
  for (const i of [27, 28]){ const [a, b] = j(i); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(a, b + s * .06, s * .24, s * .15, 0, 0, TAU); c.fill(); }
  limb([11, 13, 15], .26, skin.dark);  limb([12, 14, 16], .26, skin.dark);
  // Rumpf
  c.strokeStyle = skin.col; c.fillStyle = skin.col; c.lineWidth = s * .42; c.lineJoin = 'round'; c.beginPath(); [11, 12, 24, 23].forEach((i, k) => k ? c.lineTo(...j(i)) : c.moveTo(...j(i))); c.closePath(); c.stroke(); c.fill();
  const mx = x + (n[11].x + n[12].x) / 2 * s, my = hipY + (n[11].y + n[12].y) / 2 * s;
  c.save(); c.translate(mx, my + s * .45); c.scale(s * .026, s * .026); c.translate(-12, -12); c.fillStyle = '#fff'; c.fill(BOLT); c.restore();
  for (const i of [15, 16]) disc(...j(i), s * .2, '#fff', c);
  // Kopf mit Ohren und Gesicht
  const hx = x + n[0].x * s, hy = hipY + n[0].y * s - s * .12, r = s * .46;
  const ear = (dx, dy, rx, ry, rot, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(hx + dx * r, hy + dy * r, rx * r, ry * r, rot, 0, TAU); c.fill(); };
  for (const d of [-1, 1]){
    if (skin.ears === 'cat'){ c.fillStyle = skin.col; c.beginPath(); c.moveTo(hx + d * r * .15, hy - r * .85); c.lineTo(hx + d * r * .85, hy - r * 1.45); c.lineTo(hx + d * r * .98, hy - r * .3); c.fill(); }
    if (skin.ears === 'bear'){ ear(d * .75, -.75, .36, .36, 0, skin.col); ear(d * .75, -.75, .18, .18, 0, '#ffd9de'); }
    if (skin.ears === 'frog'){ ear(d * .5, -.85, .34, .34, 0, skin.col); }
    if (skin.ears === 'bunny'){ ear(d * .4, -1.35, .2, .62, d * .18, skin.col); ear(d * .4, -1.35, .09, .42, d * .18, '#fff3c4'); }
  }
  disc(hx, hy, r, skin.col, c); disc(hx, hy + r * .3, r * .55, 'rgba(255,255,255,.28)', c);
  const ey = skin.ears === 'frog' ? -.55 : -.08;
  for (const d of [-1, 1]){ disc(hx + d * r * .36, hy + ey * r, r * .2, '#fff', c); disc(hx + d * r * .36, hy + ey * r, r * .11, '#1b1330', c); }
  c.strokeStyle = '#1b1330'; c.lineWidth = r * .09; c.lineCap = 'round'; c.beginPath();
  if (face === 'oh') c.arc(hx, hy + r * .42, r * .14, 0, TAU); else c.arc(hx, hy + r * .2, r * .32, .25, Math.PI - .25); c.stroke();
}
const BOLT = new Path2D('M13.5 1.5 4 13.6h6.4L8.9 22.5 20 9.9h-6.6z');

// Figur eines Spielers in der Spielwelt. Gibt Gelenkpositionen am Bildschirm zurück.
export function place(p, { h = E.H * .5, foot = E.H * .93, gain = 0, span = 3.3, x } = {}){
  const z = zone(p), s = Math.min(h / 3.7, z.w / span), half = Math.max(0, z.w / 2 - s * .7);
  const cx = x ?? z.cx + clamp(p.shift * gain * s, -half, half);
  const hipY = foot - s * 1.75 - clamp(p.rise, -.9, .6) * s;
  return { p, s, x: cx, foot, hipY, z, j: i => ({ x: cx + p.dn[i].x * s, y: hipY + p.dn[i].y * s }) };
}
export function avatar(a, face){ shadow(a.x, a.foot, a.s * .8); drawFigure(a.p.dn, a.p.skin, a.x, a.hipY, a.s, E.ctx, a.p.seen ? face : 'oh');
  if (!a.p.seen) text('Komm ins Bild!', a.x, a.hipY - a.s * 2.4, 15 * clamp(unit(), 1, 1.5)); }

// Handzeiger mit Schweif
export function cursors({ trail = true, r = 24 } = {}){
  const c = E.ctx, R = r * clamp(unit(), .85, 1.6);
  for (const p of ps()) for (const s of ['l', 'r']){ const q = p.ptr[s]; if (!q.on || !p.seen) continue;
    if (trail && q.trail.length > 2){ for (let i = 1; i < q.trail.length; i++){ c.strokeStyle = p.skin.col; c.globalAlpha = i / q.trail.length * .7; c.lineWidth = R * .9 * i / q.trail.length; c.lineCap = 'round'; c.beginPath(); c.moveTo(q.trail[i - 1].x, q.trail[i - 1].y); c.lineTo(q.trail[i].x, q.trail[i].y); c.stroke(); } c.globalAlpha = 1; }
    disc(q.x, q.y, R * 1.12, '#fff'); disc(q.x, q.y, R, p.skin.col); E.iconHand(q.x, q.y, R * 1.25, '#fff'); }
}
// kürzester Abstand eines Punktes zur letzten Zeigerbewegung (schnelle Hände überspringen nichts)
export function sweep(q, x, y){ const dx = q.x - q.px, dy = q.y - q.py, l = dx * dx + dy * dy, t = l ? clamp(((x - q.px) * dx + (y - q.py) * dy) / l, 0, 1) : 0; return Math.hypot(q.px + dx * t - x, q.py + dy * t - y); }
export function eachHand(fn){ for (const p of ps()) if (p.seen) for (const s of ['l', 'r']) if (p.ptr[s].on) if (fn(p, p.ptr[s], s)) return true; return false; }
export function dividers(){ if (solo()) return; const c = E.ctx; c.fillStyle = 'rgba(255,255,255,.45)'; for (let i = 1; i < Players.n; i++) c.fillRect(E.W * i / Players.n - 2, 0, 4, E.H); }
export function clipZone(p, fn){ const z = zone(p), c = E.ctx; c.save(); c.beginPath(); c.rect(z.x, 0, z.w, E.H); c.clip(); fn(z); c.restore(); }
export { artPose, SKINS, Players, lerp, clamp };
