// ================================================================
//  ARCADE-SPIELE 1–10
// ================================================================
import { E, rand, pick, clamp, lerp } from './env.js';
import * as A from './arcade.js';
const { hit, miss, add, say, emoji, text, disc, rr, ball, shadow, scene, place, avatar, cursors, sweep, eachHand, zone, solo, ps, unit, top, clipZone, dividers } = A;
const TAU = Math.PI * 2;
const std = () => [['Punkte', E.S.score], ['Treffer', E.S.hits], ['Max Combo', '×' + E.S.maxCombo]];
const per = fn => ps().map(fn);

export const GAMES_A = [
// ---------- OBST SAMURAI ----------
{
  id: 'slice', name: 'Obst Samurai', emoji: '🍉', cat: 'party', col: '#e0457b', dur: 60, met: 6, bpm: 128, players: 4, stars: [25, 45, 70],
  desc: 'Zerteile fliegendes Obst mit schnellen Handschlägen.', how: 'Hände schnell durch die Früchte ziehen. Bomben nicht treffen!', art: { scene: 'dojo', pose: 'slash', props: ['🍉', '🍍', '🍊', '💣'] },
  init(){ this.t = 0; this.o = []; this.halves = []; this.next = .6; E.setTitle(''); },
  throwOne(){
    const W = E.W, H = E.H, bomb = Math.random() < Math.min(.2, .06 + this.t * .003), r = clamp(Math.min(W, H) * .085, 30, 74), x = rand(.12, .88) * W, g = H * 1.05;
    const up = Math.sqrt(2 * g * H * rand(.52, .78));
    this.o.push({ e: bomb ? '💣' : pick(['🍉', '🍎', '🍊', '🍋', '🥝', '🍍', '🍑', '🥥']), bomb, x, y: H + r, vx: (W / 2 - x) * rand(.2, .7), vy: -up, g, r, rot: 0, sp: rand(-4, 4) });
  },
  update(dt){
    this.t += dt; this.next -= dt;
    if (this.next <= 0){ const n = 1 + Math.floor(rand(0, 1 + Math.min(3, this.t / 14 + ps().length * .5))); for (let i = 0; i < n; i++) this.throwOne(); this.next = rand(.8, 1.3) - Math.min(.35, this.t * .006); E.Audio.whoosh(); }
    for (const o of [...this.o, ...this.halves]){ o.x += o.vx * dt; o.y += o.vy * dt; o.vy += o.g * dt; o.rot += o.sp * dt; }
    for (const o of this.o) eachHand((p, q) => {
      if (q.sp < 1.1 || sweep(q, o.x, o.y) > o.r * 1.15) return;
      o.cut = true;
      if (o.bomb){ miss(p, o.x, o.y, 'BOOM!', 3); E.Audio.boom(); E.shake(.5); E.flash('255,120,0'); E.burst(o.x, o.y, '#ff8a1e', 30, 700); return true; }
      const a = Math.atan2(q.vy, q.vx); p.chain = this.t - (p.lastCut ?? -9) < .45 ? (p.chain || 1) + 1 : 1; p.lastCut = this.t;
      hit(p, o.x, o.y, 1); E.Audio.swipe(); E.burst(o.x, o.y, { '🍉': '#ff3b4e', '🍎': '#ff5151', '🍊': '#ff9a2b', '🍋': '#ffe14a', '🥝': '#8ed13f', '🍍': '#ffd24a', '🍑': '#ff9d7a', '🥥': '#fff' }[o.e], 16, 480);
      if (p.chain === 3){ hit(p, o.x, o.y - 40, 3, '3ER KOMBO!'); E.Audio.bonus(); }
      for (const d of [-1, 1]) this.halves.push({ e: o.e, half: d, a, x: o.x, y: o.y, vx: o.vx - Math.sin(a) * d * 160, vy: o.vy * .4 + Math.cos(a) * d * 160, g: o.g, r: o.r, rot: 0, sp: d * 3 });
      return true;
    });
    for (const o of this.o) if (!o.cut && !o.bomb && o.y > E.H + o.r * 2 && o.vy > 0){ o.cut = true; if (solo()) E.S.combo = 0; }
    this.o = this.o.filter(o => !o.cut && o.y < E.H + o.r * 3); this.halves = this.halves.filter(o => o.y < E.H + o.r * 2);
  },
  draw(){
    const c = E.ctx; scene('dojo', this.t);
    for (const h of this.halves){ c.save(); c.translate(h.x, h.y); c.rotate(h.a + h.rot * .3); c.beginPath(); c.rect(-h.r * 1.3, h.half > 0 ? 0 : -h.r * 1.3, h.r * 2.6, h.r * 1.3); c.clip(); c.rotate(-h.a); emoji(h.e, 0, 0, h.r * 1.8); c.restore(); }
    for (const o of this.o){ if (o.bomb) disc(o.x, o.y, o.r * 1.2, `rgba(255,60,60,${.25 + .15 * Math.sin(this.t * 14)})`); emoji(o.e, o.x, o.y, o.r * 1.8, o.rot); }
    cursors();
  }, stats: std
},
// ---------- MAULWURF ALARM ----------
{
  id: 'mole', name: 'Maulwurf Alarm', emoji: '🐹', cat: 'party', col: '#58c155', dur: 60, met: 5, bpm: 122, players: 4, stars: [22, 38, 55],
  desc: 'Klopf die frechen Hamster zurück ins Loch.', how: 'Hand auf den Hamster bewegen. Hasen verschonen, Kronen geben 3 Punkte.', art: { scene: 'meadow', pose: 'reach', props: ['🐹', '🐹', '🐰', '🔨'] },
  grid(){ const v = E.H > E.W, cols = v ? 3 : 4, rows = v ? 4 : 2, y0 = top() + E.H * (v ? .08 : .14), y1 = E.H * (v ? .88 : .84), out = [];
    for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) out.push({ x: E.W * (i + .5) / cols, y: lerp(y0, y1, (r + .75) / rows), r: Math.min(E.W / cols, (y1 - y0) / rows) * .36 }); return out; },
  init(){ this.t = 0; this.m = this.grid().map(() => ({ up: 0, st: 'off', wait: rand(.2, 2.4) })); E.setTitle(''); },
  update(dt){
    this.t += dt; const g = this.grid(), speed = 1 + this.t / 70, busy = this.m.filter(m => m.st !== 'off').length, max = 2 + ps().length + Math.floor(this.t / 20);
    if (this.m.length !== g.length) this.init();
    this.m.forEach((m, i) => {
      const h = g[i];
      if (m.st === 'off'){ m.wait -= dt; m.up = Math.max(0, m.up - dt * 7); if (m.wait <= 0 && busy < max){ const k = Math.random(); m.kind = k < .16 ? 'bunny' : k < .25 ? 'king' : 'mole'; m.st = 'up'; m.stay = (m.kind === 'king' ? .9 : 1.7) / speed; E.Audio.tick(); } else if (m.wait <= 0) m.wait = .3; return; }
      m.up = Math.min(1, m.up + dt * 6); m.stay -= dt;
      if (m.up > .5) eachHand((p, q) => {
        if (sweep(q, h.x, h.y - h.r * .5) > h.r * .85) return;
        m.st = 'off'; m.wait = rand(.6, 2); m.bonk = .3;
        if (m.kind === 'bunny') miss(p, h.x, h.y - h.r, 'NICHT DER HASE!', 2);
        else { hit(p, h.x, h.y - h.r, m.kind === 'king' ? 3 : 1, m.kind === 'king' ? 'KÖNIG! +3' : pick(['BONK!', 'KLONK!', 'ZACK!'])); E.Audio.punch(); }
        return true;
      });
      if (m.st === 'up' && m.stay <= 0){ m.st = 'off'; m.wait = rand(.5, 1.8); if (solo() && m.kind !== 'bunny') E.S.combo = 0; }
    });
  },
  draw(){
    const c = E.ctx; scene('meadow', this.t);
    this.grid().forEach((h, i) => { const m = this.m[i] || { up: 0 }, e = m.kind === 'bunny' ? '🐰' : '🐹';
      c.fillStyle = '#6b4423'; c.beginPath(); c.ellipse(h.x, h.y, h.r * 1.25, h.r * .42, 0, 0, TAU); c.fill(); c.fillStyle = '#3b2412'; c.beginPath(); c.ellipse(h.x, h.y, h.r * 1.05, h.r * .32, 0, 0, TAU); c.fill();
      c.save(); c.beginPath(); c.rect(h.x - h.r * 1.5, h.y - h.r * 3, h.r * 3, h.r * 3.05); c.ellipse(h.x, h.y, h.r * 1.05, h.r * .32, 0, 0, Math.PI); c.clip();
      if (m.up > .02){ const y = h.y + h.r * 1.1 - m.up * h.r * 1.6; emoji(e, h.x, y, h.r * 1.75, Math.sin(this.t * 9 + i) * .05); if (m.kind === 'king') emoji('👑', h.x, y - h.r * .95, h.r * .8); }
      c.restore(); c.strokeStyle = '#8a5a30'; c.lineWidth = h.r * .12; c.beginPath(); c.ellipse(h.x, h.y, h.r * 1.15, h.r * .38, 0, 0, Math.PI); c.stroke(); });
    cursors({ trail: false, r: 27 });
  }, stats: std
},
// ---------- TORWART TITAN ----------
{
  id: 'keeper', name: 'Torwart Titan', emoji: '🧤', cat: 'sport', col: '#3f6fd8', dur: 60, met: 6, bpm: 124, players: 4, stars: [14, 24, 34],
  desc: 'Halte jeden Schuss mit Händen, Füßen oder Körper.', how: 'Der Ring zeigt, wo der Ball hinkommt. Seitlich gehen, strecken, springen.', art: { scene: 'stadium', pose: 'jack', props: ['⚽', '⚽', '🥅'] },
  init(){ this.t = 0; this.st = per(() => ({ b: null, wait: 1.2 })); E.setTitle(''); },
  spot(p){ return place(p, { h: E.H * .5, foot: E.H * .92, gain: 1.3 }); },
  update(dt){
    this.t += dt;
    ps().forEach((p, i) => { const s = this.st[i], a = this.spot(p);
      if (!s.b){ s.wait -= dt; if (s.wait <= 0){ const j = p.dn; s.b = { t: 0, dur: clamp(1.7 - this.t * .011, 1, 1.7), tx: clamp(a.z.cx + rand(-1.5, 1.5) * a.s, a.z.x + a.s * .3, a.z.x + a.z.w - a.s * .3), ty: a.foot - rand(.3, 3.9) * a.s, bend: rand(-.8, .8) * a.s }; E.Audio.kick(); } return; }
      const b = s.b; b.t += dt / b.dur;
      if (b.done){ b.x += b.vx * dt; b.y += b.vy * dt; b.vy += E.H * 1.4 * dt; if ((b.done -= dt) <= 0){ s.b = null; s.wait = rand(.3, .8); } return; }
      if (b.t >= .93){
        const saved = [15, 16, 13, 14, 0, 27, 28, 25, 26].some(k => { const q = a.j(k); return Math.hypot(q.x - b.tx, q.y - b.ty) < a.s * (k === 15 || k === 16 ? .62 : .5); }) || (Math.abs(b.tx - a.x) < a.s * .5 && b.ty > a.hipY - a.s * 1.2 && b.ty < a.hipY + a.s * .3);
        if (saved){ hit(p, b.tx, b.ty, 1, pick(['GEHALTEN!', 'STARK!', 'PARADE!'])); E.Audio.punch(); b.done = .8; b.x = b.tx; b.y = b.ty; b.vx = (b.tx - a.x || rand(-1, 1)) * 5; b.vy = -E.H * .5; }
        else if (b.t >= 1.02){ miss(p, b.tx, b.ty, 'TOR!'); b.done = .6; b.goal = true; b.x = b.tx; b.y = b.ty; b.vx = 0; b.vy = 0; }
      } });
  },
  draw(){
    const c = E.ctx; scene('stadium', this.t);
    ps().forEach((p, i) => clipZone(p, z => { const a = this.spot(p), s = this.st[i], gw = Math.min(z.w * .94, a.s * 5), gy = a.foot - a.s * 4.4, x0 = z.cx - gw / 2;
      c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1.5; for (let k = 1; k < 14; k++){ c.beginPath(); c.moveTo(x0 + gw * k / 14, gy); c.lineTo(x0 + gw * k / 14, a.foot); c.stroke(); } for (let k = 1; k < 10; k++){ c.beginPath(); c.moveTo(x0, gy + (a.foot - gy) * k / 10); c.lineTo(x0 + gw, gy + (a.foot - gy) * k / 10); c.stroke(); }
      c.strokeStyle = '#fff'; c.lineWidth = a.s * .13; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, a.foot); c.lineTo(x0, gy); c.lineTo(x0 + gw, gy); c.lineTo(x0 + gw, a.foot); c.stroke();
      avatar(a); const b = s.b; if (!b) return; const R = a.s * .36;
      if (b.done){ emoji('⚽', b.x, b.y, R * 2, this.t * 6); return; }
      const k = Math.min(1, b.t) ** 1.7; c.strokeStyle = '#ffd500'; c.lineWidth = 4; c.setLineDash([8, 6]); c.beginPath(); c.arc(b.tx, b.ty, R * (2.6 - 1.5 * b.t), 0, TAU); c.stroke(); c.setLineDash([]);
      emoji('⚽', lerp(z.cx, b.tx, k) + Math.sin(k * Math.PI) * b.bend, lerp(E.H * .4, b.ty, k) - Math.sin(k * Math.PI) * a.s * .8, R * 2 * lerp(.18, 1, k), this.t * 9); }));
    dividers();
  }, stats: std
},
// ---------- KORB KÖNIGE ----------
{
  id: 'hoops', name: 'Korb Könige', emoji: '🏀', cat: 'sport', col: '#ff8a3d', dur: 60, met: 6, bpm: 126, players: 4, stars: [16, 28, 42],
  desc: 'Wirf Körbe, während der Ring hin und her fährt.', how: 'Hand schnell nach oben reißen = Wurf. Wirf, wenn der Korb über dir ist.', art: { scene: 'hall', pose: 'reach', props: ['🏀', '🏀', '🔥'] },
  init(){ this.t = 0; this.st = per((_, i) => ({ b: [], cd: 0, ph: i, row: 0 })); E.setTitle(''); },
  geo(p, s){ const a = place(p, { h: E.H * .4, foot: E.H * .95, gain: .9 }), amp = Math.max(0, a.z.w / 2 - a.s * .9); return { a, hx: a.z.cx + Math.sin(this.t * (.7 + this.t * .008) + s.ph) * amp, hy: Math.max(top() + a.s * 1.1, E.H * .28) }; },
  update(dt){
    this.t += dt;
    ps().forEach((p, i) => { const s = this.st[i], { a, hx, hy } = this.geo(p, s); s.cd -= dt;
      for (const k of ['l', 'r']){ const w = a.j(k === 'l' ? 15 : 16);
        if (s.cd <= 0 && p.v[k].y < -2.6 && p.dn[k === 'l' ? 15 : 16].y < -.75){ s.cd = .75; s.b.push({ x0: w.x, y0: w.y, dx: clamp(p.v[k].x * .16, -.7, .7) * a.s, t: 0 }); E.Audio.whoosh(); } }
      for (const b of s.b){ b.t += dt / .85; const u = b.t, tx = lerp(b.x0, a.x, .5) + b.dx;
        if (!b.res){ b.x = lerp(b.x0, tx, u); b.y = lerp(b.y0, hy, u) - Math.sin(Math.min(1, u) * Math.PI) * a.s * 1.7;
          if (u >= 1){ const d = Math.abs(b.x - hx), R = a.s * .75; b.res = d < R ? 'in' : 'out'; b.v = 0; b.vx = b.res === 'in' ? 0 : Math.sign(b.x - hx) * a.s * 2;
            if (b.res === 'in'){ s.row++; b.x = lerp(b.x, hx, .7); hit(p, hx, hy, d < R * .4 ? 3 : 2, d < R * .4 ? 'SWISH! +3' : 'KORB! +2'); E.Audio.bonus(); if (s.row === 3) say(hx, hy + a.s, 'ON FIRE!', '#ff8a1e', 40); } else { s.row = 0; miss(p, b.x, hy, 'DANEBEN'); } } }
        else { b.v += E.H * 1.5 * dt; b.y += b.v * dt; b.x += b.vx * dt; } }
      s.b = s.b.filter(b => b.y < E.H * 1.1 || b.t < 1); });
  },
  draw(){
    const c = E.ctx; scene('hall', this.t);
    ps().forEach((p, i) => clipZone(p, () => { const s = this.st[i], { a, hx, hy } = this.geo(p, s), R = a.s * .75;
      rr(hx - R * 1.3, hy - R * 1.75, R * 2.6, R * 1.7, 10); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 5; c.strokeStyle = '#d6314a'; c.stroke(); c.strokeRect(hx - R * .5, hy - R * 1.1, R, R * .75);
      c.strokeStyle = '#c8421f'; c.lineWidth = a.s * .12; c.beginPath(); c.ellipse(hx, hy, R, R * .26, 0, Math.PI, TAU); c.stroke();
      avatar(a, s.cd > .4 ? 'oh' : 'smile'); if (s.cd <= .25){ const u = p.dn[15].y < p.dn[16].y ? 15 : 16, w = a.j(u); emoji('🏀', w.x, w.y - a.s * .3, a.s * .75); }
      for (const b of s.b) emoji(s.row >= 3 ? '🔥' : '🏀', b.x, b.y, a.s * .75, b.t * 6);
      c.beginPath(); c.ellipse(hx, hy, R, R * .26, 0, 0, Math.PI); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; for (let k = -3; k <= 3; k++){ c.beginPath(); c.moveTo(hx + R * k / 3.3, hy + R * .15); c.lineTo(hx + R * k / 5.5, hy + R * 1.1); c.stroke(); } }));
    dividers();
  }, stats: std
},
// ---------- ELFER HELD ----------
{
  id: 'penalty', name: 'Elfer Held', emoji: '⚽', cat: 'sport', col: '#2a8f3d', dur: 60, met: 7, bpm: 126, players: 4, stars: [10, 18, 27],
  desc: 'Schieß am Torwart vorbei ins Netz.', how: 'Das Fadenkreuz wandert. Kick in die Luft, wenn es neben dem Torwart steht. Ecken zählen mehr.', art: { scene: 'stadium', pose: 'kick', props: ['⚽', '🎯', '🏆'] },
  init(){ this.t = 0; this.st = per((_, i) => ({ ph: i * 2, b: null, kx: 0 })); E.setTitle(''); },
  geo(p, s){ const z = zone(p), gw = Math.min(z.w * .9, E.H * .75), gh = Math.min(gw * .42, E.H * .3), gy = Math.max(top() + 14, E.H * .2); return { z, gw, gh, gx: z.cx - gw / 2, gy, ax: Math.sin(this.t * 1.5 + s.ph) * .44, ay: .5 + Math.sin(this.t * 2.3 + s.ph) * .32, a: place(p, { h: E.H * .34, foot: E.H * .95, gain: .4 }) }; },
  update(dt){
    this.t += dt;
    ps().forEach((p, i) => { const s = this.st[i], g = this.geo(p, s);
      if (!s.b){ s.kx = Math.sin(this.t * (1 + this.t * .008) + i) * .34; const k = Math.max(p.v.lf.s, p.v.rf.s); if (k > 2.1 && (s.rest = (s.rest || 0) - dt) <= 0){ s.b = { t: 0, x: g.ax, y: g.ay, dive: Math.random() < .55 ? g.ax * .8 : -g.ax, k0: s.kx }; E.Audio.kick(); } else s.rest = Math.max(0, (s.rest || 0) - dt); return; }
      const b = s.b; b.t += dt / .55; if (!b.res) s.kx = lerp(b.k0, clamp(b.dive, b.k0 - .24, b.k0 + .24), Math.min(1, b.t));
      if (b.t >= 1 && !b.res){ const px = g.z.cx + b.x * g.gw, py = g.gy + g.gh * b.y;
        if (Math.abs(b.x - s.kx) < .13){ b.res = 'save'; miss(p, px, py, 'GEHALTEN'); } else { const c = Math.abs(b.x) > .34; b.res = 'goal'; hit(p, px, py, c ? 3 : 2, c ? 'ECKE! +3' : 'TOR! +2'); E.Audio.bonus(); } }
      if (b.t > 2.2){ s.b = null; s.rest = .25; } });
  },
  draw(){
    const c = E.ctx; scene('stadium', this.t);
    ps().forEach((p, i) => clipZone(p, () => { const s = this.st[i], g = this.geo(p, s), b = s.b;
      c.fillStyle = 'rgba(10,30,60,.35)'; c.fillRect(g.gx, g.gy, g.gw, g.gh); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; for (let k = 1; k < 18; k++){ c.beginPath(); c.moveTo(g.gx + g.gw * k / 18, g.gy); c.lineTo(g.gx + g.gw * k / 18, g.gy + g.gh); c.stroke(); } for (let k = 1; k < 8; k++){ c.beginPath(); c.moveTo(g.gx, g.gy + g.gh * k / 8); c.lineTo(g.gx + g.gw, g.gy + g.gh * k / 8); c.stroke(); }
      c.strokeStyle = '#fff'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(g.gx, g.gy + g.gh); c.lineTo(g.gx, g.gy); c.lineTo(g.gx + g.gw, g.gy); c.lineTo(g.gx + g.gw, g.gy + g.gh); c.stroke();
      const ks = g.gh / 3.6, kx = g.z.cx + s.kx * g.gw; c.save(); c.translate(kx, g.gy + g.gh - ks * 1.6); if (b && !b.res) c.rotate((s.kx - b.k0) * 3); A.drawFigure(A.artPose(b ? 'cheer' : 'jack'), { col: '#b06bff', dark: '#6a2fb5', ears: 'bear' }, 0, 0, ks); c.restore();
      if (!b){ const x = g.z.cx + g.ax * g.gw, y = g.gy + g.gh * g.ay, r = g.gh * .15; c.strokeStyle = Math.abs(g.ax) > .34 ? '#ffd500' : '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, r, 0, TAU); c.moveTo(x - r * 1.5, y); c.lineTo(x + r * 1.5, y); c.moveTo(x, y - r * 1.5); c.lineTo(x, y + r * 1.5); c.stroke(); }
      avatar(g.a); const bs = { x: g.z.cx, y: g.a.foot - g.a.s * 1.1 };
      if (!b) emoji('⚽', bs.x + g.a.s * .9, g.a.foot, g.a.s * .7);
      else { const u = Math.min(1, b.t), tx = g.z.cx + b.x * g.gw, ty = g.gy + g.gh * b.y, drop = b.t > 1 ? Math.min(g.gh * (1 - b.y), (b.t - 1) * g.gh * 1.6) : 0; emoji('⚽', lerp(bs.x, tx, u), lerp(bs.y, ty, u) - Math.sin(u * Math.PI) * 30 + drop, g.a.s * lerp(.75, .4, u), this.t * 14); } }));
    dividers();
  }, stats: () => [['Punkte', E.S.score], ['Tore', E.S.hits], ['Gehalten', E.S.misses]]
},
// ---------- KEGEL KNALLER ----------
{
  id: 'bowling', name: 'Kegel Knaller', emoji: '🎳', cat: 'sport', col: '#8b5cff', dur: 75, met: 4, bpm: 116, players: 4, stars: [35, 60, 90],
  desc: 'Bowling für alle gleichzeitig, jeder auf seiner Bahn.', how: 'Der Pfeil pendelt. Arm schwungvoll nach vorne oben schwingen, wenn die Richtung stimmt.', art: { scene: 'candy', pose: 'slash', props: ['🎳', '🎳', '💥'] },
  pins(){ const a = []; for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) a.push({ x: (i - r / 2) * .24, z: .9 + r * .035, up: true, f: 0 }); return a; },
  init(){ this.t = 0; this.st = per((_, i) => ({ pins: this.pins(), b: null, n: 0, ph: i, cd: .8 })); E.setTitle(''); },
  geo(p){ const z = zone(p), a = place(p, { h: E.H * .32, foot: E.H * .97 }), y0 = E.H * .8, y1 = Math.max(top() + 50, E.H * .27), w0 = Math.min(z.w * .8, E.H * .5); return { z, a, P: (x, d) => { const k = 1 / (1 + d * 1.2), y = y1 + (y0 - y1) * (k - .455) / .545; return { x: z.cx + x * w0 / 2 * k, y, k }; } }; },
  update(dt){
    this.t += dt;
    ps().forEach((p, i) => { const s = this.st[i], b = s.b, g = this.geo(p); s.cd -= dt; for (const q of s.pins) if (!q.up) q.f = Math.min(1, q.f + dt * 4);
      if (!b){ s.aim = Math.sin(this.t * 1.7 + s.ph) * .62; if (s.cd <= 0 && Math.max(-p.v.l.y, -p.v.r.y) > 2.4){ s.b = { d: 0, x: s.aim * .25, tx: s.aim, n: 0 }; E.Audio.whoosh(); } return; }
      b.d += dt * .85; b.cx = lerp(b.x, b.tx, Math.min(1, b.d));
      for (const q of s.pins) if (q.up && b.d > q.z - .02 && Math.abs(q.x - b.cx) < .15) this.fall(s, q, b);
      if (b.d > 1.25){ s.n++; const left = s.pins.filter(q => q.up).length, pos = g.P(0, .9); if (b.n) hit(p, pos.x, pos.y, b.n, !left ? (s.n === 1 ? 'STRIKE! +5' : 'ABGERÄUMT! +2') : `${b.n} KEGEL`); else miss(p, pos.x, pos.y, 'RINNE!');
        if (!left){ add(p, s.n === 1 ? 5 : 2); E.Audio.bonus(); } if (!left || s.n >= 2){ s.pins = this.pins(); s.n = 0; } s.b = null; s.cd = .7; } });
  },
  fall(s, q, b){ q.up = false; b.n++; E.Audio.punch(); const dx = q.x - b.cx; for (const o of s.pins) if (o.up && o.z > q.z - .01 && Math.abs(o.x - (q.x + dx * .8)) < .17 && Math.random() < .8) this.fall(s, o, { cx: q.x, get n(){ return b.n; }, set n(v){ b.n = v; } }); },
  draw(){
    const c = E.ctx; scene('candy', this.t);
    ps().forEach((p, i) => clipZone(p, () => { const s = this.st[i], g = this.geo(p), A1 = g.P(-1, 0), B1 = g.P(1, 0), C1 = g.P(.78, 1.1), D1 = g.P(-.78, 1.1), gr = c.createLinearGradient(0, C1.y, 0, A1.y); gr.addColorStop(0, '#b87434'); gr.addColorStop(1, '#f2c078');
      c.fillStyle = '#3b1f6b'; c.beginPath(); c.moveTo(A1.x - 22, E.H); c.lineTo(B1.x + 22, E.H); c.lineTo(C1.x + 8, C1.y); c.lineTo(D1.x - 8, D1.y); c.fill();
      c.fillStyle = gr; c.beginPath(); c.moveTo(A1.x, E.H); c.lineTo(B1.x, E.H); c.lineTo(C1.x, C1.y); c.lineTo(D1.x, D1.y); c.fill(); c.strokeStyle = 'rgba(100,50,10,.25)'; c.lineWidth = 2; for (let k = -3; k <= 3; k++){ const a = g.P(k / 4, 0), d = g.P(k / 4 * .8, 1.1); c.beginPath(); c.moveTo(a.x, E.H); c.lineTo(d.x, d.y); c.stroke(); }
      for (const q of [...s.pins].sort((a, b) => b.z - a.z)){ const o = g.P(q.x, q.z), h = g.a.s * .85 * o.k * 2; c.save(); c.translate(o.x, o.y); c.rotate(q.f * 1.5 * Math.sign(q.x || 1)); c.globalAlpha = 1 - q.f * .75; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, -h * .32, h * .19, h * .34, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(0, -h * .8, h * .13, 0, TAU); c.fill(); c.fillRect(-h * .07, -h * .8, h * .14, h * .3); c.fillStyle = '#ff4a5e'; c.fillRect(-h * .1, -h * .66, h * .2, h * .06); c.restore(); }
      if (!s.b){ const a = g.P(s.aim * .25, .02), e = g.P(s.aim * .8, .62); c.strokeStyle = '#ffd500'; c.lineWidth = 6; c.setLineDash([12, 9]); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(e.x, e.y); c.stroke(); c.setLineDash([]); disc(e.x, e.y, 9, '#ffd500'); }
      else { const o = g.P(s.b.cx ?? s.b.x, s.b.d), r = g.a.s * .5 * o.k; if (s.b.d < 1.1){ shadow(o.x, o.y, r); ball(o.x, o.y - r, r, p.skin.col); } }
      avatar(g.a); }));
    dividers();
  }, stats: () => [['Punkte', E.S.score], ['Würfe', E.S.hits + E.S.misses], ['Rinne', E.S.misses]]
},
// ---------- SMASH TENNIS ----------
{
  id: 'tennis', name: 'Smash Tennis', emoji: '🎾', cat: 'sport', col: '#c6e03a', dur: 60, met: 7, bpm: 128, players: 4, stars: [14, 26, 38],
  desc: 'Return gegen die Ballmaschine, immer schneller.', how: 'Schwing die Hand auf der Seite, auf der der Ball kommt, genau wenn der Ring sich schließt.', art: { scene: 'stadium', pose: 'punch', props: ['🎾', '🎾', '🤖'] },
  init(){ this.t = 0; this.st = per(() => ({ b: null, w: 1.1, r: 0 })); E.setTitle(''); },
  geo(p){ return place(p, { h: E.H * .46, foot: E.H * .94, gain: .5 }); },
  update(dt){
    this.t += dt;
    ps().forEach((p, i) => { const s = this.st[i], a = this.geo(p); if (!s.b){ if ((s.w -= dt) <= 0){ s.b = { t: 0, d: clamp(1.45 - s.r * .035, .8, 1.45), side: Math.random() < .5 ? -1 : 1, y: rand(-1.15, -.25) }; E.Audio.punch(); } return; }
      const b = s.b; b.t += dt / b.d;
      if (b.ret){ if (b.t >= 1){ s.b = null; s.w = .12; } return; }
      const x = a.x + b.side * a.s * 1.15, y = a.hipY + b.y * a.s, v = b.side < 0 ? p.v.l : p.v.r;
      if (b.t > .74 && v.s > 1.7){ const perf = Math.abs(b.t - .98) < .11; s.r++; hit(p, x, y, perf ? 2 : 1, perf ? 'PERFEKT! +2' : 'RETURN!'); E.Audio.kick(); s.b = { ret: true, t: 0, d: .5, x, y, tx: rand(-.3, .3) }; }
      else if (b.t > 1.2){ miss(p, x, y, 'VERPASST'); s.r = 0; s.b = null; s.w = .5; } });
  },
  draw(){
    const c = E.ctx; scene('stadium', this.t);
    ps().forEach((p, i) => clipZone(p, z => { const s = this.st[i], a = this.geo(p), fy = E.H * .46;
      c.fillStyle = '#2f74c9'; c.beginPath(); c.moveTo(z.cx - z.w * .24, fy); c.lineTo(z.cx + z.w * .24, fy); c.lineTo(z.cx + z.w * .56, E.H); c.lineTo(z.cx - z.w * .56, E.H); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke();
      const ny = E.H * .6; c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(z.cx - z.w * .42, ny - E.H * .06, z.w * .84, E.H * .06); c.fillStyle = '#fff'; c.fillRect(z.cx - z.w * .42, ny - E.H * .065, z.w * .84, 6);
      emoji('🤖', z.cx, fy - a.s * .3, a.s * 1.1); avatar(a); for (const k of [15, 16]){ const w = a.j(k), e = a.j(k - 2), an = Math.atan2(w.y - e.y, w.x - e.x); c.save(); c.translate(w.x, w.y); c.rotate(an); c.fillStyle = '#7a4a24'; c.fillRect(0, -a.s * .05, a.s * .35, a.s * .1); c.fillStyle = 'rgba(255,255,255,.55)'; c.strokeStyle = p.skin.dark; c.lineWidth = a.s * .08; c.beginPath(); c.ellipse(a.s * .65, 0, a.s * .36, a.s * .27, 0, 0, TAU); c.fill(); c.stroke(); c.restore(); }
      const b = s.b; if (b?.ret) ball(lerp(b.x, z.cx + b.tx * z.w, b.t), lerp(b.y, fy, b.t) - Math.sin(b.t * Math.PI) * a.s, a.s * lerp(.25, .08, b.t), '#d8f03c');
      else if (b){ const x = a.x + b.side * a.s * 1.15, y = a.hipY + b.y * a.s, u = Math.min(1.2, b.t) ** 1.5; c.strokeStyle = b.t > .74 ? '#35d07f' : '#ffd500'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, a.s * Math.max(.3, 1.4 - b.t * 1.1), 0, TAU); c.stroke(); ball(lerp(z.cx, x, u), lerp(fy - a.s * .3, y, u) - Math.sin(Math.min(1, u) * Math.PI) * a.s * .7, a.s * lerp(.07, .25, Math.min(1, u)), '#d8f03c'); }
      if (s.r > 2) text(`Ballwechsel ${s.r}`, z.cx, Math.max(top() + 16, E.H * .2), 20 * unit(), '#ffd500'); }));
    dividers();
  }, stats: std
},
// ---------- BEAT BLITZ ----------
{
  id: 'beat', name: 'Beat Blitz', emoji: '🎵', cat: 'dance', col: '#d02c8f', dur: 75, met: 7, bpm: 120, players: 4, stars: [40, 70, 105],
  desc: 'Triff die leuchtenden Felder genau im Takt.', how: 'Hand zum Feld, sobald sich der Ring schließt. Auf den Beat gibt es 2 Punkte.', art: { scene: 'disco', pose: 'cheer', props: ['🎵', '🎶', '💜'] },
  PADS: [[-1.15, -1.55, '#1ea7ff'], [1.15, -1.55, '#ff4a5e'], [-1.4, -.45, '#35d07f'], [1.4, -.45, '#ffc21a']],
  init(){ this.t = 0; this.last = 1; this.st = per(() => ({ n: [], glow: [0, 0, 0, 0] })); this.prevPad = -1; E.setTitle(''); },
  geo(p){ return place(p, { h: E.H * .6, foot: E.H * .95, span: 3.75 }); },
  update(dt){
    this.t += dt; const beat = 60 / this.bpm, now = E.beatTime() ?? this.t; this.now = now; const step = this.t > 42 ? 1 : 2, ahead = Math.floor((now + 1.5) / beat);
    if (ahead >= this.last + step){ this.last = ahead; let k; do { k = Math.floor(rand(0, 4)); } while (k === this.prevPad); this.prevPad = k; const two = Math.random() < .2 ? k ^ 1 : -1; for (const s of this.st){ s.n.push({ k, at: ahead * beat }); if (two >= 0) s.n.push({ k: two, at: ahead * beat }); } }
    ps().forEach((p, i) => { const s = this.st[i], a = this.geo(p); s.glow = s.glow.map(g => Math.max(0, g - dt * 4));
      for (const n of s.n){ const [px, py] = this.PADS[n.k], d = now - n.at, x = a.x + px * a.s, y = a.hipY + py * a.s;
        const on = [15, 16].some(j => { const h = a.j(j); return Math.hypot(h.x - x, h.y - y) < a.s * .52; });
        if (!on && d > -.6) n.free = true;                                       // Hand muss das Feld neu treffen, nicht dort parken
        if (Math.abs(d) < .24 && on && (n.free || d > 0)){ n.done = true; s.glow[n.k] = 1; const perf = Math.abs(d) < .13; hit(p, x, y, perf ? 2 : 1, perf ? 'PERFEKT' : 'GUT'); E.Audio.rep(n.k * 2 + 1); }
        else if (d > .24){ n.done = true; if (solo()) E.S.combo = 0; p.combo = 0; } }
      s.n = s.n.filter(n => !n.done); });
  },
  draw(){
    const c = E.ctx; scene('disco', this.t); const puls = 1 - ((this.now || 0) / (60 / this.bpm) % 1);
    ps().forEach((p, i) => clipZone(p, () => { const s = this.st[i], a = this.geo(p); avatar(a);
      this.PADS.forEach(([px, py, col], k) => { const x = a.x + px * a.s, y = a.hipY + py * a.s, r = a.s * .4; disc(x, y, r * (1 + s.glow[k] * .35), col + (s.glow[k] > .1 ? 'ff' : '66')); c.strokeStyle = '#fff'; c.lineWidth = 3 + puls * 2; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); });
      for (const n of s.n){ const [px, py, col] = this.PADS[n.k], d = n.at - this.now; if (d > 1.3) continue; const r = a.s * (.4 + Math.max(0, d) * 1.1); c.globalAlpha = clamp(1.4 - d, 0, 1); c.strokeStyle = col; c.lineWidth = 7; c.beginPath(); c.arc(a.x + px * a.s, a.hipY + py * a.s, r, 0, TAU); c.stroke(); if (d < .5) disc(a.x + px * a.s, a.hipY + py * a.s, a.s * .28, '#fff'); c.globalAlpha = 1; } }));
    dividers();
  }, stats: std
},
// ---------- BALLON ALARM ----------
{
  id: 'balloons', name: 'Ballon Alarm', emoji: '🎈', cat: 'party', col: '#ff7ac6', dur: 60, met: 5, bpm: 118, players: 4, stars: [22, 40, 58],
  desc: 'Zerplatz nur die richtige Farbe.', how: 'Allein: Farbe steht oben und wechselt. Zusammen: jeder platzt seine eigene Farbe.', art: { scene: 'sky', pose: 'cheer', props: ['🎈', '🎈', '🎉'] },
  COL: [['BLAU', '#1ea7ff'], ['ROT', '#ff4a5e'], ['GRÜN', '#35d07f'], ['GELB', '#ffc21a']],
  init(){ this.t = 0; this.o = []; this.next = 0; this.want = 0; this.sw = 0; },
  update(dt){
    this.t += dt; this.next -= dt; const W = E.W, H = E.H;
    if (solo()){ if (Math.floor(this.t / 9) !== this.sw || this.t === dt){ this.sw = Math.floor(this.t / 9); this.want = (this.want + 1 + Math.floor(rand(0, 3))) % 4; E.Audio.round(); } E.setTitle(`Nur ${this.COL[this.want][0]}!`); }
    if (this.next <= 0){ this.next = solo() ? .55 : .7 / ps().length + .12; const r = clamp(Math.min(W, H) * .075, 28, 66), c = solo() ? (Math.random() < .5 ? this.want : Math.floor(rand(0, 4))) : Math.floor(rand(0, ps().length)); this.o.push({ c, r, x: rand(r, W - r), y: H + r * 1.5, v: H * rand(.16, .27) * (1 + this.t / 110), ph: rand(0, 6), gold: Math.random() < .06 }); }
    for (const o of this.o){ o.y -= o.v * dt; o.sx = o.x + Math.sin(this.t * 1.6 + o.ph) * o.r * .5;
      eachHand((p, q) => { if (o.y < top() * .8 || sweep(q, o.sx, o.y) > o.r * 1.05) return; o.pop = true; E.Audio.tick(); E.Audio.punch(); E.burst(o.sx, o.y, this.COL[o.c][1], 18, 420);
        const ok = o.gold || o.c === (solo() ? this.want : p.slot); ok ? hit(p, o.sx, o.y, o.gold ? 3 : 1, o.gold ? 'GOLD! +3' : pick(['PLOPP!', 'POP!'])) : miss(p, o.sx, o.y, 'FALSCHE FARBE', 1); return true; }); }
    this.o = this.o.filter(o => !o.pop && o.y > -o.r * 2);
  },
  draw(){
    const c = E.ctx; scene('sky', this.t);
    for (const o of this.o){ const x = o.sx ?? o.x, col = o.gold ? '#ffe27a' : this.COL[o.c][1]; c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, o.y + o.r); c.quadraticCurveTo(x + 8, o.y + o.r * 1.6, x - 4, o.y + o.r * 2.2); c.stroke(); c.save(); c.translate(x, o.y); c.scale(.88, 1.05); ball(0, 0, o.r, col); c.restore(); c.fillStyle = A.shade(col, -.2); c.beginPath(); c.moveTo(x, o.y + o.r); c.lineTo(x - 7, o.y + o.r * 1.2); c.lineTo(x + 7, o.y + o.r * 1.2); c.fill(); if (o.gold) emoji('⭐', x, o.y, o.r * .9); }
    cursors({ trail: false });
  }, stats: std
},
// ---------- EIER EXPRESS ----------
{
  id: 'catch', name: 'Eier Express', emoji: '🥚', cat: 'arcade', col: '#ffb13d', dur: 60, met: 5, bpm: 122, players: 4, stars: [22, 38, 55],
  desc: 'Fang die fallenden Eier im Korb.', how: 'Schritt nach links oder rechts, um den Korb zu bewegen. Steine meiden.', art: { scene: 'meadow', pose: 'fly', props: ['🥚', '🐔', '🧺'] },
  init(){ this.t = 0; this.st = per(() => ({ o: [], n: .5, hen: 0 })); E.setTitle(''); },
  geo(p){ const z = zone(p); const s = Math.min(E.H * .4 / 3.7, z.w / 4.4); return place(p, { h: E.H * .4, foot: E.H * .95, x: z.cx + clamp(p.shift / 1.15, -1, 1) * (z.w / 2 - s * .8) }); },
  update(dt){
    this.t += dt;
    ps().forEach((p, i) => { const s = this.st[i], a = this.geo(p), z = a.z; s.hx = z.cx + Math.sin(this.t * 1.1 + i + Math.sin(this.t * .5) * 2) * (z.w / 2 - a.s);
      if ((s.n -= dt) <= 0){ s.n = clamp(1 - this.t * .008, .5, 1); const k = Math.random(); s.o.push({ e: k < .18 ? '🪨' : k < .27 ? '🌟' : '🥚', x: s.hx, y: top() + a.s * 1.4, v: E.H * .1, rot: 0 }); E.Audio.tick(); }
      const bx = a.x, by = a.hipY - a.s * .55;
      for (const o of s.o){ o.v += E.H * (.3 + this.t * .004) * dt; o.y += o.v * dt; o.rot += dt * 3;
        if (o.y > by - a.s * .2 && o.y < by + a.s * .5 && Math.abs(o.x - bx) < a.s * .85){ o.x0 = true; o.e === '🪨' ? miss(p, o.x, by, 'AUTSCH!', 2) : hit(p, o.x, by, o.e === '🌟' ? 3 : 1, o.e === '🌟' ? 'SUPER! +3' : null); }
        else if (o.y > a.foot){ o.x0 = true; if (o.e !== '🪨'){ say(o.x, a.foot, 'PLATSCH', '#fff3a6', 24); if (solo()) E.S.combo = 0; } } }
      s.o = s.o.filter(o => !o.x0); });
  },
  draw(){
    const c = E.ctx; scene('meadow', this.t);
    ps().forEach((p, i) => clipZone(p, z => { const s = this.st[i], a = this.geo(p); c.strokeStyle = '#7a4a24'; c.lineWidth = 8; c.beginPath(); c.moveTo(z.x, top() + a.s * 1.05); c.lineTo(z.x + z.w, top() + a.s * 1.05); c.stroke(); emoji('🐔', s.hx ?? z.cx, top() + a.s * .5, a.s * 1.25);
      avatar(a); const by = a.hipY - a.s * .45; c.fillStyle = '#b5702f'; c.beginPath(); c.moveTo(a.x - a.s * .85, by); c.lineTo(a.x + a.s * .85, by); c.lineTo(a.x + a.s * .6, by + a.s * .6); c.lineTo(a.x - a.s * .6, by + a.s * .6); c.fill(); c.strokeStyle = '#7a4215'; c.lineWidth = 3; for (let k = 1; k < 4; k++){ c.beginPath(); c.moveTo(a.x - a.s * (.85 - k * .06), by + a.s * .15 * k); c.lineTo(a.x + a.s * (.85 - k * .06), by + a.s * .15 * k); c.stroke(); } c.fillStyle = '#d99046'; rr(a.x - a.s * .92, by - a.s * .08, a.s * 1.84, a.s * .16, 6); c.fill();
      for (const o of s.o) emoji(o.e, o.x, o.y, a.s * .72, o.e === '🥚' ? Math.sin(o.rot) * .4 : o.rot); }));
    dividers();
  }, stats: std
}
];
