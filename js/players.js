// ================================================================
//  SPIELER: Zuordnung der erkannten Körper zu bis zu 4 Spielern + abgeleitete Bewegungen
// ================================================================
import { E, clamp, lerp } from './env.js';

export const SKINS = [
  { name: 'Blitz', col: '#1ea7ff', dark: '#0a6cc4', ears: 'cat' },
  { name: 'Rubi',  col: '#ff4a5e', dark: '#c01f3a', ears: 'bear' },
  { name: 'Kiwi',  col: '#35d07f', dark: '#138a4d', ears: 'frog' },
  { name: 'Sunny', col: '#ffc21a', dark: '#c98500', ears: 'bunny' }
];
const JO = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
// Ruhehaltung in Rumpflängen relativ zur Hüftmitte (x nach rechts, y nach unten)
const REST = { 0: [0, -1.5], 11: [-.36, -1], 12: [.36, -1], 13: [-.52, -.5], 14: [.52, -.5], 15: [-.58, 0], 16: [.58, 0],
  23: [-.22, 0], 24: [.22, 0], 25: [-.25, .85], 26: [.25, .85], 27: [-.27, 1.7], 28: [.27, 1.7] };
export const POSE_ART = {
  rest: {},
  cheer: { 13: [-.7, -1.35], 15: [-.8, -1.95], 14: [.7, -1.35], 16: [.8, -1.95] },
  punch: { 13: [-.95, -1], 15: [-1.5, -1.05], 14: [.55, -.6], 16: [.3, -1.05] },
  slash: { 13: [-.75, -1.3], 15: [-1.25, -1.75], 14: [.8, -.7], 16: [1.3, -.45], 27: [-.6, 1.65], 28: [.6, 1.65] },
  kick:  { 26: [.75, .35], 28: [1.35, .25], 13: [-.75, -.75], 15: [-1.1, -1.1], 14: [.7, -.7], 16: [.95, -.3] },
  run:   { 25: [-.1, .35], 27: [-.35, .95], 13: [-.6, -.65], 15: [-.25, -1], 14: [.65, -.5], 16: [.85, -.1] },
  squat: { 0: [0, -1.4], 25: [-.65, .35], 26: [.65, .35], 27: [-.5, 1.05], 28: [.5, 1.05], 13: [-.7, -.8], 15: [-1.1, -.85], 14: [.7, -.8], 16: [1.1, -.85] },
  jack:  { 13: [-.75, -1.35], 15: [-.95, -1.95], 14: [.75, -1.35], 16: [.95, -1.95], 27: [-.85, 1.6], 28: [.85, 1.6], 25: [-.5, .8], 26: [.5, .8] },
  fly:   { 13: [-.85, -1.05], 15: [-1.4, -1.2], 14: [.85, -1.05], 16: [1.4, -1.2] },
  reach: { 14: [.6, -1.45], 16: [.75, -2.05], 13: [-.65, -.6], 15: [-.9, -.2] }
};
export function artPose(name){ const n = {}; for (const i of JO) n[i] = { x: 0, y: 0 }; const o = POSE_ART[name] || {};
  for (const i of JO){ const v = o[i] || REST[i]; n[i] = { x: v[0], y: v[1] }; } return n; }

// ---------- 3D-Haltung in Metern, relativ zur Hüftmitte (x rechts, y oben, z negativ = nach vorne in die Welt) ----------
const TORSO = 0.5;
export function pose3(name){ const n = artPose(name), o = {}; for (const i of JO) o[i] = { x: n[i].x * TORSO, y: -n[i].y * TORSO, z: 0 }; return o; }
function toMeters(world, b){
  const out = {};
  if (world){
    const m = (a, c) => ({ x: (world[a].x + world[c].x) / 2, y: (world[a].y + world[c].y) / 2, z: (world[a].z + world[c].z) / 2 }), h = m(23, 24), s = m(11, 12);
    const k = TORSO / clamp(Math.hypot(s.x - h.x, s.y - h.y, s.z - h.z), .15, .9);
    for (const i of JO) out[i] = { x: -(world[i].x - h.x) * k, y: -(world[i].y - h.y) * k, z: (world[i].z - h.z) * k * .85, v: b.P[i].v };
  } else for (const i of JO) out[i] = { x: (b.P[i].x - b.hp.x) / b.T * TORSO, y: -(b.P[i].y - b.hp.y) / b.T * TORSO, z: 0, v: b.P[i].v };
  return out;
}

// Links/rechts-Paare des Modells (bei Verwechslung werden sie zurückgetauscht)
const PAIR = [0, 4, 5, 6, 1, 2, 3, 8, 7, 10, 9]; for (let i = 11; i < 33; i++) PAIR[i] = i % 2 ? i + 1 : i - 1;
const flip = L => PAIR.map(i => L[i]);
// One-Euro-Filter: ruhig im Stand, bei schnellen Bewegungen fast ohne Verzögerung. min in Hz, beta je Tempo; unsichere Punkte werden stärker beruhigt.
export const euro = (min, beta, speed, vis, dt) => { const f = (min + beta * Math.max(0, speed - .5)) * clamp(vis * 1.5, .35, 1); return 1 / (1 + 1 / (2 * Math.PI * f * dt)); };

const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, v: Math.min(a.v, b.v) });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function makeBody(pts){
  const sh = mid(pts[11], pts[12]), hp = mid(pts[23], pts[24]);
  return {
    P: pts, sh, hp, T: Math.max(20, dist(sh, hp)), SW: Math.max(14, dist(pts[11], pts[12])),
    nose: pts[0], lw: pts[15], rw: pts[16], le: pts[13], re: pts[14],
    ls: pts[11], rs: pts[12], lh: pts[23], rh: pts[24], lk: pts[25], rk: pts[26], la: pts[27], ra: pts[28],
    core: sh.v > 0.5 && hp.v > 0.5,
    legs: pts[25].v > 0.4 && pts[26].v > 0.4,
    feet: pts[27].v > 0.4 && pts[28].v > 0.4
  };
}
const avg = (P, ids) => { const a = ids.map(i => P[i]).filter(p => p.v > 0.3); const b = a.length ? a : [P[ids[0]]];
  return { x: b.reduce((s, p) => s + p.x, 0) / b.length, y: b.reduce((s, p) => s + p.y, 0) / b.length }; };

export class Player {
  constructor(slot){ this.slot = slot; this.skin = SKINS[slot]; this.reset(); }
  reset(){
    this.body = null; this.prev = null; this.swaps = 0; this.lastT = 0; this.base = null; this.motion = 0; this.hist = { l: [], r: [], lf: [], rf: [] };
    this.v = { l: { x: 0, y: 0, s: 0 }, r: { x: 0, y: 0, s: 0 }, lf: { x: 0, y: 0, s: 0 }, rf: { x: 0, y: 0, s: 0 } };   // Tempo in Rumpflängen/s
    this.rise = 0; this.drop = 0; this.shift = 0; this.lean = 0;
    this.jumps = 0; this.air = false; this.ducked = false; this.flaps = 0; this.flapArm = false;
    this.steps = 0; this.kneeUp = [false, false]; this.stepT = [];
    this.w = pose3('rest'); this.wv = {}; for (const i of JO) this.wv[i] = { x: 0, y: 0, z: 0 }; this.g = null; this.legs = false;
    this.dn = artPose('rest'); this.ptr = { l: this.mkPtr(), r: this.mkPtr() };
    this.score = 0; this.combo = 0; this.party = 0;
  }
  mkPtr(){ return { x: E.W / 2 || 0, y: E.H || 0, vx: 0, vy: 0, sp: 0, trail: [], px: 0, py: 0 }; }
  get seen(){ return performance.now() / 1000 - this.lastT < 0.7 && !!this.body; }

  feed(raw){
    const now = performance.now() / 1000, dt = clamp(now - this.lastT, 0.01, 0.25);
    const fresh = !this.prev || now - this.lastT > 0.8;
    if (!fresh){   // Modell verwechselt kurz linke und rechte Seite: höchstens 4 Bilder lang korrigieren
      const c = [11, 12, 23, 24], same = c.reduce((s, i) => s + dist(raw[i], this.prev[i]), 0), sw = c.reduce((s, i) => s + dist(raw[PAIR[i]], this.prev[i]), 0);
      if (sw < same * .4 && this.swaps < 4){ const w = raw.w; raw = flip(raw); raw.w = w && flip(w); this.swaps++; } else this.swaps = 0;
    }
    const T0 = this.body?.T || 100;
    const pts = raw.map((p, i) => { if (fresh) return { ...p, s: 0 }; const q = this.prev[i], hand = i >= 15 && i <= 22, s = lerp(q.s || 0, dist(p, q) / T0 / dt, .7), k = euro(hand ? 2 : 1.4, hand ? 3 : 2.5, s, p.v, dt);
      return { x: lerp(q.x, p.x, k), y: lerp(q.y, p.y, k), v: p.v, s }; });
    const b = makeBody(pts);
    if (!fresh){
      const ids = [0, 15, 16, 23, 24, 25, 26, 27, 28];
      const sp = ids.reduce((a, i) => a + dist(pts[i], this.prev[i]), 0) / ids.length / b.T / dt;
      this.motion += (Math.min(sp, 6) - this.motion) * 0.12;
    }
    this.prev = pts; this.body = b; this.lastT = now; this.legs = b.legs;
    // echte 3D-Gelenke und ihre Geschwindigkeit (m/s); Tiefe ist unruhiger und wird stärker geglättet
    const w = toMeters(raw.w, b);
    for (const i of JO){ const o = this.w[i], q = w[i], v = this.wv[i]; if (fresh){ this.w[i] = q; v.x = v.y = v.z = 0; continue; }
      const sp = Math.hypot(q.x - o.x, q.y - o.y) / dt, k = euro(1.5, 7, sp, q.v, dt), nx = lerp(o.x, q.x, k), ny = lerp(o.y, q.y, k), nz = lerp(o.z, q.z, euro(1.2, 3, Math.abs(q.z - o.z) / dt, q.v, dt)), f = .6;
      v.x = lerp(v.x, (nx - o.x) / dt, f); v.y = lerp(v.y, (ny - o.y) / dt, f); v.z = lerp(v.z, (nz - o.z) / dt, f); o.x = nx; o.y = ny; o.z = nz; o.v = q.v; }
    // Geschwindigkeiten von Händen und Füßen relativ zum Körper
    for (const [k, ids] of [['l', [15, 17, 19]], ['r', [16, 18, 20]], ['lf', [27, 31]], ['rf', [28, 32]]]){
      const p = avg(pts, ids), h = this.hist[k]; if (fresh) h.length = 0;
      h.push({ x: (p.x - b.hp.x) / b.T, y: (p.y - b.hp.y) / b.T, t: now });
      while (h.length > 2 && now - h[0].t > 0.13) h.shift();
      const d = Math.max(0.03, now - h[0].t), a = h[0], z = h[h.length - 1], v = this.v[k];
      v.x = (z.x - a.x) / d; v.y = (z.y - a.y) / d; v.s = Math.hypot(v.x, v.y);
    }
    if (!this.base) return;
    const B = this.base;
    this.rise = (B.hipY - b.hp.y) / B.T; this.drop = (b.nose.y - B.noseY) / B.T;
    this.shift = (b.sh.x - B.x) / B.T; this.lean = (b.sh.x - b.hp.x) / b.T;
    if (!this.air && this.rise > 0.13){ this.air = true; this.jumps++; } else if (this.air && this.rise < 0.06) this.air = false;
    this.ducked = this.drop > 0.35;
    // Schritte (Knie hoch)
    [[b.lk, b.lh], [b.rk, b.rh]].forEach(([k, h], i) => {
      const up = k.v > 0.4 && k.y < h.y + B.thigh * (this.kneeUp[i] ? 0.72 : 0.6);
      if (up && !this.kneeUp[i]){ this.steps++; this.stepT.push(now); }
      this.kneeUp[i] = up;
    });
    // Flügelschlag: beide Arme schnell nach unten
    const vy = (this.v.l.y + this.v.r.y) / 2;
    if (this.flapArm && vy > 1.6){ this.flaps++; this.flapArm = false; } else if (vy < 0.3) this.flapArm = true;
    // Ruhehaltung langsam nachführen
    if (Math.abs(this.rise) < 0.09 && this.motion < 0.6){ const k = Math.min(1, dt * 0.4);
      B.hipY += (b.hp.y - B.hipY) * k; B.noseY += (b.nose.y - B.noseY) * k; B.T += (b.T - B.T) * k; }
  }
  calibrate(){
    const b = this.body; if (!b) return;
    this.base = { x: b.sh.x, hipY: b.hp.y, noseY: b.nose.y, T: b.T, thigh: Math.max(b.T * 0.5, ((b.lk.y - b.lh.y) + (b.rk.y - b.rh.y)) / 2) };
    this.air = this.ducked = false; this.rise = this.drop = this.shift = 0;
  }
  get cadence(){ const now = performance.now() / 1000; this.stepT = this.stepT.filter(t => now - t < 1.5); return this.stepT.length / 1.5; }

  // jede Bildschirm-Aktualisierung: weiche Figur und Handzeiger
  frame(dt, n){
    const k = Math.min(1, dt * 22), b = this.seen ? this.body : null;
    for (const i of JO){
      const q = b && b.P[i].v > 0.3 ? { x: (b.P[i].x - b.hp.x) / b.T, y: (b.P[i].y - b.hp.y) / b.T } : { x: REST[i][0], y: REST[i][1] };
      const d = this.dn[i]; d.x = lerp(d.x, clamp(q.x, -2.6, 2.6), k); d.y = lerp(d.y, clamp(q.y, -2.8, 2.4), k);
    }
    // Zeiger: Armreichweite → ganzer Bildschirm (bei mehreren Spielern um die eigene Zone herum)
    const cx = E.W * (this.slot + 0.5) / n, W = E.W, H = E.H;
    for (const [s, w, sd] of [['l', 15, 11], ['r', 16, 12]]){
      const p = this.ptr[s], vis = b && b.P[w].v > 0.3;
      p.on = !!vis;
      if (!vis) continue;
      const h = avg(b.P, w === 15 ? [15, 17, 19] : [16, 18, 20]);
      const tx = clamp(cx + (h.x - b.sh.x) / (1.5 * b.T) * W * 0.52, 0, W), ty = clamp(H * 0.52 + (h.y - b.sh.y) / (1.25 * b.T) * H * 0.48, 0, H);
      const ox = p.x, oy = p.y, q = Math.min(1, dt * 26);
      p.x = lerp(p.x, tx, q); p.y = lerp(p.y, ty, q); p.px = ox; p.py = oy;
      const f = Math.min(1, dt * 16); p.vx = lerp(p.vx, (p.x - ox) / dt, f); p.vy = lerp(p.vy, (p.y - oy) / dt, f); p.sp = Math.hypot(p.vx, p.vy) / Math.min(W, H);
      p.trail.push({ x: p.x, y: p.y }); if (p.trail.length > 12) p.trail.shift();
    }
  }
}

export const Players = {
  all: SKINS.map((_, i) => new Player(i)), n: 1,
  get active(){ return this.all.slice(0, this.n); },
  setCount(n){ this.n = clamp(n, 1, 4); this.all.forEach(p => p.reset()); },
  // doppelte Erkennungen derselben Person verwerfen, größte Personen zuerst
  clean(dets){
    const c = dets.map(pts => ({ pts, b: makeBody(pts) })).sort((a, z) => z.b.T - a.b.T);
    return c.filter((d, i) => !c.slice(0, i).some(o => Math.abs(o.b.hp.x - d.b.hp.x) < o.b.T * 0.45 && Math.abs(o.b.hp.y - d.b.hp.y) < o.b.T * 0.9));
  },
  // vor dem Spiel: Plätze von links nach rechts vergeben
  lobby(dets){
    const c = this.clean(dets).filter(d => d.b.core).slice(0, this.n).sort((a, z) => a.b.hp.x - z.b.hp.x);
    c.forEach((d, i) => this.all[i].feed(d.pts));
    return c.length;
  },
  // im Spiel: jede Erkennung dem nächstgelegenen Spieler zuordnen
  track(dets){
    const c = this.clean(dets), now = performance.now() / 1000, pairs = [];
    for (const p of this.active) for (const d of c){
      const lost = !p.body || now - p.lastT > 1.2;
      const cost = lost ? 5 + Math.abs(d.b.hp.x - (p.body?.hp.x ?? E.W / 2)) / d.b.T : Math.abs(d.b.hp.x - p.body.hp.x) / d.b.T;
      if (lost || cost < 1.8) pairs.push({ p, d, cost });
    }
    const usedP = new Set(), usedD = new Set();
    for (const { p, d } of pairs.sort((a, z) => a.cost - z.cost)){
      if (usedP.has(p) || usedD.has(d)) continue;
      usedP.add(p); usedD.add(d); p.feed(d.pts);
    }
  },
  frame(dt){ this.active.forEach(p => p.frame(dt, this.n)); }
};
