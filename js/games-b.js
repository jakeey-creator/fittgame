// ================================================================
//  ARCADE-SPIELE 11–20
// ================================================================
import { E, rand, pick, clamp, lerp } from './env.js';
import * as A from './arcade.js';
const { hit, miss, add, say, emoji, text, disc, rr, ball, shadow, scene, place, avatar, cursors, sweep, eachHand, zone, solo, ps, unit, top, clipZone, dividers } = A;
const TAU = Math.PI * 2;
const std = () => [['Punkte', E.S.score], ['Treffer', E.S.hits], ['Max Combo', '×' + E.S.maxCombo]];
const per = fn => ps().map(fn);

export const GAMES_B = [
// ---------- SKI SLALOM ----------
{
  id: 'ski', name: 'Ski Slalom', emoji: '⛷️', cat: 'sport', col: '#5ea9f0', dur: 60, met: 6, bpm: 130, players: 4, stars: [16, 28, 40],
  desc: 'Durch die Tore carven, Bäumen ausweichen.', how: 'Lehn dich oder geh nach links und rechts. In die Hocke gehen macht schneller.', art: { scene: 'snow', pose: 'squat', props: ['🚩', '🌲', '⛷️'] },
  init(){ this.t = 0; this.st = per(() => ({ x: 0, d: 0, next: 6, o: [], sp: 0, hurt: 0, last: 0 })); E.setTitle(''); },
  geo(p){ const z = zone(p), hy = E.H * .38, by = E.H * .86; return { z, s: Math.min(E.H * .3 / 3.7, z.w / 4.5), P: (x, d) => { const k = 1 / (1 + Math.max(-.6, d) * .28); return { x: z.cx + x * z.w * .42 * k, y: hy + (by - hy) * k, k }; } }; },
  update(dt){
    this.t += dt;
    ps().forEach((p, i) => { const s = this.st[i]; s.hurt = Math.max(0, s.hurt - dt); s.x = lerp(s.x, clamp(p.shift * .8 + p.lean * 1.3, -.86, .86), Math.min(1, dt * 7)); s.tuck = p.drop > .25;
      s.sp = lerp(s.sp, (s.hurt ? 3 : 8.5 + this.t * .05) * (s.tuck ? 1.35 : 1), Math.min(1, dt * 3)); s.d += s.sp * dt;
      while (s.next < s.d + 40){ const tree = Math.random() < .28; const x = tree ? rand(-.9, .9) : clamp(s.last + pick([-1, 1]) * rand(.35, .9), -.72, .72); if (!tree) s.last = x; s.o.push({ at: s.next, x, tree, blue: s.o.length % 2 }); s.next += tree ? 4 : 7.5; }
      for (const o of s.o) if (!o.ok && o.at < s.d){ o.ok = true; const e = this.geo(p).P(o.x, 0);
        if (o.tree){ if (Math.abs(o.x - s.x) < .17){ s.hurt = .8; miss(p, e.x, e.y - 60, 'BAUM!', 1); E.Audio.crash(); E.shake(.25); } }
        else if (Math.abs(o.x - s.x) < .3) hit(p, e.x, e.y - 80, s.tuck ? 2 : 1, s.tuck ? 'TURBO! +2' : 'TOR!'); else { if (solo()) E.S.combo = 0; say(e.x, e.y - 80, 'VORBEI', '#9ab', 24); } }
      s.o = s.o.filter(o => o.at > s.d - 2); });
  },
  draw(){
    const c = E.ctx; scene('snow', this.t);
    ps().forEach((p, i) => clipZone(p, z => { const s = this.st[i], g = this.geo(p);
      c.strokeStyle = 'rgba(120,170,220,.35)'; c.lineWidth = 3; for (let k = 0; k < 14; k++){ const d = k * 3 - s.d % 3, a = g.P(-1.25, d), b = g.P(1.25, d); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
      const me = () => { const e = g.P(s.x, 0), hip = e.y - g.s * (s.tuck ? 1.15 : 1.75); shadow(e.x, e.y, g.s, .15); c.save(); c.translate(e.x, e.y); c.rotate(clamp(p.lean, -.5, .5) * .4); for (const d of [-.28, .28]){ c.strokeStyle = '#ff4a5e'; c.lineWidth = g.s * .13; c.lineCap = 'round'; c.beginPath(); c.moveTo(d * g.s - g.s * .1, g.s * .25); c.lineTo(d * g.s + g.s * .1, -g.s * .5); c.stroke(); } c.restore(); if (!(s.hurt > 0 && Math.floor(this.t * 14) % 2)) A.drawFigure(p.dn, p.skin, e.x, hip, g.s, c, s.hurt ? 'oh' : 'smile'); };
      let drawn = false; for (const o of [...s.o].sort((a, b) => b.at - a.at)){ const d = o.at - s.d; if (d < 0 && !drawn){ me(); drawn = true; } const e = g.P(o.x, d), h = g.s * 2.6 * e.k; if (d < -1.2) continue;
        if (o.tree) emoji('🌲', e.x, e.y - h * .45, h * 1.25); else for (const q of [-.3, .3]){ const f = g.P(o.x + q, d), col = o.blue ? '#1e6bff' : '#ff3348'; c.strokeStyle = col; c.lineWidth = Math.max(2, h * .05); c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x, f.y - h * .9); c.stroke(); c.fillStyle = col; c.beginPath(); c.moveTo(f.x, f.y - h * .9); c.lineTo(f.x - Math.sign(q) * h * .42, f.y - h * .72); c.lineTo(f.x, f.y - h * .54); c.fill(); } }
      if (!drawn) me(); text(`${Math.round(s.sp * 7)} km/h`, z.cx, E.H - 46 * unit(), 18 * unit(), s.tuck ? '#ffd500' : '#fff'); }));
    dividers();
  }, stats: () => [['Punkte', E.S.score], ['Tore', E.S.hits], ['Bäume', E.S.misses]]
},
// ---------- FLATTER FLUG ----------
{
  id: 'flap', name: 'Flatter Flug', emoji: '🐥', cat: 'arcade', col: '#5a6bff', dur: 60, met: 7, bpm: 124, players: 4, stars: [18, 32, 48],
  desc: 'Schlag mit den Armen und flieg durch die Lücken.', how: 'Beide Arme nach unten schlagen = Auftrieb. Ruhig halten = sinken.', art: { scene: 'sky', pose: 'fly', props: ['🐥', '🪙', '☁️'] },
  init(){ this.t = 0; this.d = 0; this.o = []; this.next = E.W * 1.1; this.last = .5; this.st = per((p) => ({ y: .45, v: 0, f: p.flaps, hurt: 0, wing: 0 })); E.setTitle(''); },
  gap(){ return clamp(.44 - this.t * .0012, .36, .44); },
  update(dt){
    this.t += dt; const W = E.W, H = E.H, sp = Math.min(W, H) * (.42 + this.t * .002); this.d += sp * dt; this.floor = .93; this.ceil = top() / H;
    while (this.next < this.d + W * 1.3){ this.last = clamp(this.last + rand(-.2, .2), .36, .7); this.o.push({ x: this.next, m: this.last, gap: this.gap(), done: [] }); for (let k = 1; k < 4; k++) this.o.push({ x: this.next + k * Math.min(W, H) * .21, coin: true, m: this.last + Math.sin(k) * .06, done: [] }); this.next += Math.min(W, H) * .92; }
    ps().forEach((p, i) => { const s = this.st[i], bx = this.bx(i), r = this.r(); s.hurt = Math.max(0, s.hurt - dt); s.wing = Math.max(0, s.wing - dt * 3);
      if (p.flaps !== s.f){ s.f = p.flaps; s.v = -.62; s.wing = 1; E.Audio.whoosh(); }
      s.v = Math.min(.42, s.v + .78 * dt); s.y = clamp(s.y + s.v * dt, this.ceil + .04, this.floor - .03); if (s.y >= this.floor - .031) s.v = Math.min(0, s.v);
      for (const o of this.o){ if (o.done[i]) continue; const x = o.x - this.d, y = s.y * H;
        if (o.coin){ if (Math.hypot(x - bx, o.m * H - y) < r * 1.7){ o.done[i] = true; hit(p, bx, y, 1); E.Audio.bonus(); } else if (x < bx - r * 3) o.done[i] = true; }
        else if (Math.abs(x - bx) < r * 1.5 && !s.hurt && Math.abs(s.y - o.m) > o.gap / 2 - r / H * .7){ s.hurt = 1.1; o.done[i] = true; miss(p, bx, y, 'RUMMS!', 1); E.Audio.crash(); s.y = o.m; s.v = 0; }
        else if (x < bx - r * 2){ o.done[i] = true; if (!s.hurt) hit(p, bx, y, 2, 'DURCH! +2'); } } });
    this.o = this.o.filter(o => o.x > this.d - 160);
  },
  r(){ return clamp(Math.min(E.W, E.H) * .06, 22, 50); }, bx(i){ return E.W * (.24 + i * .09); },
  draw(){
    const c = E.ctx, W = E.W, H = E.H; scene('sky', this.t); const fy = H * (this.floor || .93); c.fillStyle = '#58c155'; c.fillRect(0, fy, W, H); c.fillStyle = '#3fa947'; for (let x = -(this.d % 40); x < W; x += 40) c.fillRect(x, fy, 20, 9);
    for (const o of this.o){ const x = o.x - this.d; if (o.coin){ if (!o.done.some(Boolean)) emoji('🪙', x, o.m * H, this.r() * 1.3); continue; } const w = this.r() * 1.9, a = (o.m - o.gap / 2) * H, b = (o.m + o.gap / 2) * H, g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, '#c86bff'); g.addColorStop(.4, '#f0b8ff'); g.addColorStop(1, '#7a35c9'); c.fillStyle = g; rr(x - w / 2, -30, w, a + 30, 14); c.fill(); rr(x - w / 2, b, w, fy - b, 14); c.fill(); rr(x - w * .62, a - 24, w * 1.24, 24, 9); c.fill(); rr(x - w * .62, b, w * 1.24, 24, 9); c.fill(); }
    ps().forEach((p, i) => { const s = this.st[i], x = this.bx(i), y = s.y * H, r = this.r(); if (s.hurt && Math.floor(this.t * 14) % 2) return; c.save(); c.translate(x, y); c.rotate(clamp(s.v, -.4, .4) * .9); ball(0, 0, r, p.skin.col); disc(r * .35, -r * .25, r * .3, '#fff'); disc(r * .45, -r * .25, r * .15, '#1b1330'); c.fillStyle = '#ff9a2b'; c.beginPath(); c.moveTo(r * .85, -r * .1); c.lineTo(r * 1.5, r * .1); c.lineTo(r * .85, r * .35); c.fill(); c.fillStyle = p.skin.dark; c.beginPath(); c.ellipse(-r * .35, r * .1 - s.wing * r * .3, r * .62, r * .34, -.5 + s.wing * 1.3 + p.dn[15].y * .25, 0, TAU); c.fill(); c.restore(); });
    if (this.t < 5) text('Arme schlagen!', W / 2, H * .84, 24 * unit(), '#fff');
  }, stats: std
},
// ---------- DSCHUNGEL RUN ----------
{
  id: 'jungle', name: 'Dschungel Run', emoji: '🌴', cat: 'arcade', col: '#0e9a6f', dur: 75, met: 8, bpm: 138, players: 4, stars: [28, 48, 70],
  desc: 'Lauf durch den Dschungel: springen, ducken, Spur wechseln.', how: 'Schritt zur Seite wechselt die Spur. Baumstamm: springen. Ast: ducken. Fels: ausweichen.', art: { scene: 'jungle', pose: 'run', props: ['🪨', '🪙', '🐒'] },
  init(){ this.t = 0; this.st = per(() => ({ d: 0, next: 12, o: [], lane: 0, x: 0, hurt: 0, j: 0, jt: -1 })); E.setTitle(''); },
  geo(p){ const z = zone(p), hy = E.H * .4, by = E.H * .88; return { z, s: Math.min(E.H * .3 / 3.7, z.w / 5), P: (x, d) => { const k = 1 / (1 + Math.max(-.5, d) * .22); return { x: z.cx + x * z.w * .29 * k, y: hy + (by - hy) * k, k }; } }; },
  update(dt){
    this.t += dt;
    ps().forEach((p, i) => { const s = this.st[i], g = this.geo(p); s.hurt = Math.max(0, s.hurt - dt); s.d += (s.hurt ? 5 : 9 + this.t * .06) * dt;
      const th = s.lane ? .28 : .42; s.lane = p.shift < -th ? -1 : p.shift > th ? 1 : 0; s.x = lerp(s.x, s.lane, Math.min(1, dt * 12)); if (p.jumps !== s.j){ s.j = p.jumps; s.jt = this.t; }
      while (s.next < s.d + 50){ const k = pick(['log', 'branch', 'rock', 'rock', 'coins']); if (k === 'rock'){ const free = pick([-1, 0, 1]); for (const l of [-1, 0, 1]) if (l !== free) s.o.push({ k, at: s.next, l }); for (let q = 0; q < 3; q++) s.o.push({ k: 'coin', at: s.next - 1 + q, l: free }); } else if (k === 'coins'){ const l = pick([-1, 0, 1]); for (let q = 0; q < 5; q++) s.o.push({ k: 'coin', at: s.next + q * 1.2, l }); } else s.o.push({ k, at: s.next, l: 0 }); s.next += clamp(17 - this.t * .06, 12, 17); }
      const jump = p.air || this.t - s.jt < .55;
      for (const o of s.o) if (!o.ok && o.at < s.d + .3){ const e = g.P(o.l, 0), mine = Math.abs(o.l - s.x) < .5;
        if (o.k === 'coin'){ if (mine){ o.ok = o.got = true; hit(p, e.x, e.y - g.s * 1.5, 1); E.Audio.rep(s.o.indexOf(o)); } else if (o.at < s.d - .3) o.ok = true; continue; }
        const safe = o.k === 'log' ? jump : o.k === 'branch' ? p.ducked : !mine; if (!safe && o.at > s.d - .35 && o.k !== 'rock') continue;   // kurzes Zeitfenster
        o.ok = true; if (o.k === 'rock' && !mine) continue;
        if (safe) hit(p, g.P(s.x, 0).x, e.y - g.s * 3, 2, o.k === 'log' ? 'SPRUNG! +2' : 'GEDUCKT! +2'); else if (!s.hurt){ s.hurt = 1; miss(p, g.P(s.x, 0).x, e.y - g.s * 3, 'AUTSCH!', 1); E.Audio.crash(); E.shake(.25); } }
      s.o = s.o.filter(o => o.at > s.d - 2); });
  },
  draw(){
    const c = E.ctx; scene('jungle', this.t);
    ps().forEach((p, i) => clipZone(p, z => { const s = this.st[i], g = this.geo(p), a = g.P(-1.7, 30), b = g.P(1.7, 30); c.fillStyle = '#e0b069'; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(g.P(1.7, -.5).x, E.H); c.lineTo(g.P(-1.7, -.5).x, E.H); c.fill();
      c.fillStyle = 'rgba(120,70,25,.16)'; for (let k = 0; k < 16; k += 1){ const d0 = k * 4 - s.d % 4, q = g.P(-1.7, d0), r = g.P(1.7, d0), u = g.P(1.7, d0 + 1.6), v = g.P(-1.7, d0 + 1.6); c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(r.x, r.y); c.lineTo(u.x, u.y); c.lineTo(v.x, v.y); c.fill(); }
      for (let k = 9; k >= 0; k--){ const d = k * 5 - s.d % 5; for (const q of [-2.5, 2.5]){ const e = g.P(q, d); emoji('🌴', e.x, e.y - g.s * 2 * e.k, g.s * 5 * e.k); } }
      const me = () => { const e = g.P(s.x, 0), up = clamp(1 - (this.t - s.jt) / .55, 0, 1), lift = Math.max(Math.sin(up * Math.PI) * 1.1, p.air ? .5 : 0) * g.s; shadow(e.x, e.y, g.s * .8); if (!(s.hurt && Math.floor(this.t * 14) % 2)) A.drawFigure(p.dn, p.skin, e.x, e.y - g.s * (p.ducked ? 1.25 : 1.75) - lift, g.s, c, s.hurt ? 'oh' : 'smile'); };
      let drawn = false; for (const o of [...s.o].sort((m, n) => n.at - m.at)){ const d = o.at - s.d; if (d < 0 && !drawn){ me(); drawn = true; } if (d < -1 || o.got) continue; const e = g.P(o.l, d), u = g.s * e.k;
        if (o.k === 'coin') emoji('🪙', e.x, e.y - u * .8, u * .8); else if (o.k === 'rock') emoji('🪨', e.x, e.y - u * .7, u * 2.1);
        else if (o.k === 'log'){ const l = g.P(-1.6, d), r = g.P(1.6, d); c.lineCap = 'round'; c.strokeStyle = '#7a4a24'; c.lineWidth = u * .75; c.beginPath(); c.moveTo(l.x, l.y - u * .35); c.lineTo(r.x, r.y - u * .35); c.stroke(); disc(l.x, l.y - u * .35, u * .36, '#e2b072'); text('▲', e.x, e.y - u * .35, u * .6, '#ffd500'); }
        else { const l = g.P(-1.8, d), r = g.P(1.8, d), y = e.y - u * 2.75; c.strokeStyle = '#5b3a1c'; c.lineWidth = u * .45; c.lineCap = 'round'; c.beginPath(); c.moveTo(l.x, y - u * .2); c.quadraticCurveTo(e.x, y + u * .3, r.x, y - u * .2); c.stroke(); for (let k = -3; k <= 3; k++){ c.fillStyle = k % 2 ? '#2fae5a' : '#1f8a48'; c.beginPath(); c.ellipse(e.x + k * u * .85, y + u * .35, u * .42, u * .6, k * .1, 0, TAU); c.fill(); } text('▼', e.x, y + u * .2, u * .6, '#ffd500'); } }
      if (!drawn) me(); }));
    dividers();
  }, stats: () => [['Punkte', E.S.score], ['Meter', Math.round(E.game.st[0].d)], ['Unfälle', E.S.misses]]
},
// ---------- ASTRO ABWEHR ----------
{
  id: 'astro', name: 'Astro Abwehr', emoji: '🚀', cat: 'arcade', col: '#6a2fd0', dur: 60, met: 5, bpm: 130, players: 4, stars: [22, 38, 56],
  desc: 'Halte die Asteroiden mit deinen Laserhänden auf.', how: 'Fadenkreuz auf den Asteroiden halten, der Laser schießt von selbst. Große brauchen länger.', art: { scene: 'space', pose: 'punch', props: ['☄️', '🛸', '🚀'] },
  init(){ this.t = 0; this.o = []; this.n = .5; E.setTitle(''); },
  update(dt){
    this.t += dt; const W = E.W, H = E.H;
    if ((this.n -= dt) <= 0){ this.n = clamp(1.05 - this.t * .008, .5, 1.05) / Math.sqrt(ps().length); const k = Math.random(), kind = k < .1 ? 'ufo' : k < .32 ? 'big' : 'small', a = rand(0, TAU); this.o.push({ kind, x: rand(.12, .88) * W, y: rand(top() / H + .08, .8) * H, a, z: 0, d: kind === 'ufo' ? 3 : kind === 'big' ? 4.6 : 3.4, hp: kind === 'big' ? .75 : .22, rot: rand(0, 6) }); }
    for (const o of this.o){ o.z += dt / o.d; o.hot = Math.max(0, (o.hot || 0) - dt * 4); if (o.kind === 'ufo') o.x += Math.sin(this.t * 3 + o.a) * W * .3 * dt; const r = this.rad(o);
      eachHand((p, q) => { if (Math.hypot(q.x - o.x, q.y - o.y) > r + 24) return; o.hp -= dt; o.hot = 1; q.fire = this.t; q.tx = o.x; q.ty = o.y; if (o.hp <= 0 && !o.dead){ o.dead = true; hit(p, o.x, o.y, o.kind === 'small' ? 1 : 3, o.kind === 'ufo' ? 'UFO! +3' : o.kind === 'big' ? 'BUMM! +3' : null); E.Audio.punch(); E.rings.push({ x: o.x, y: o.y, life: .5, max: .5, r0: r * .5, r1: r * 2, sparks: true }); E.burst(o.x, o.y, '#ff9a2b', 18, 420); return true; } });
      if (o.z >= 1 && !o.dead){ o.dead = true; E.shake(.3); E.flash('255,60,90'); if (solo()) miss(ps()[0], o.x, o.y, 'EINSCHLAG!', 1); else { E.Audio.crash(); say(o.x, o.y, 'EINSCHLAG!', '#ff5468'); } } }
    this.o = this.o.filter(o => !o.dead);
    if (Math.floor(this.t * 9) !== Math.floor((this.t - dt) * 9) && ps().some(p => ['l', 'r'].some(k => this.t - (p.ptr[k].fire ?? -9) < .05))) E.Audio.tick();
  },
  rad(o){ return Math.min(E.W, E.H) * (o.kind === 'big' ? .15 : .085) * (.3 + o.z * .9); },
  draw(){
    const c = E.ctx; scene('space', this.t);
    for (const o of [...this.o].sort((a, b) => a.z - b.z)){ const r = this.rad(o); if (o.z > .7) disc(o.x, o.y, r * 1.35, `rgba(255,50,70,${.25 + .2 * Math.sin(this.t * 16)})`); if (o.kind === 'ufo') emoji('🛸', o.x, o.y, r * 2.4); else { c.save(); c.translate(o.x, o.y); c.rotate(this.t * .7 + o.rot); ball(0, 0, r, o.kind === 'big' ? '#a8683f' : '#8f8aa8'); for (const [a, b, q] of [[.3, .2, .22], [-.4, .3, .16], [-.1, -.45, .2]]) disc(a * r, b * r, q * r, 'rgba(0,0,0,.25)'); c.restore(); } if (o.hot) disc(o.x, o.y, r, `rgba(255,240,150,${o.hot * .5})`); }
    for (const p of ps()) for (const k of ['l', 'r']){ const q = p.ptr[k]; if (!q.on || !p.seen) continue; const z = zone(p), x0 = z.cx + (k === 'l' ? -1 : 1) * z.w * .4;
      if (this.t - (q.fire ?? -9) < .08){ for (const [w, col] of [[11, p.skin.col], [4, '#fff']]){ c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, E.H); c.lineTo(q.tx, q.ty); c.stroke(); } }
      const r = 27 * unit(); c.strokeStyle = '#fff'; c.lineWidth = 6; c.beginPath(); c.arc(q.x, q.y, r, 0, TAU); c.stroke(); c.strokeStyle = p.skin.col; c.lineWidth = 3.5; c.beginPath(); c.arc(q.x, q.y, r, 0, TAU); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){ c.moveTo(q.x + a * r * .5, q.y + b * r * .5); c.lineTo(q.x + a * r * 1.4, q.y + b * r * 1.4); } c.stroke(); disc(q.x, q.y, 4, p.skin.col); }
  }, stats: std
},
// ---------- STOPPTANZ ----------
{
  id: 'freeze', name: 'Stopptanz', emoji: '🕺', cat: 'dance', col: '#ff4fa3', dur: 75, met: 6, bpm: 124, players: 4, stars: [22, 38, 55],
  desc: 'Tanz wild, solange Musik läuft. Bei STOPP einfrieren!', how: 'Viel Bewegung = viele Punkte. Wer sich bei STOPP bewegt, verliert Punkte.', art: { scene: 'disco', pose: 'jack', props: ['🪩', '🛑', '🎶'] },
  init(){ this.t = 0; this.dance = true; this.left = 7; this.st = per(() => ({ e: 0, out: 0, still: true })); E.setTitle('TANZEN!'); },
  update(dt){
    this.t += dt; this.left -= dt; this.age = (this.age || 0) + dt;
    if (this.left <= 0){ this.dance = !this.dance; this.age = 0; this.left = this.dance ? rand(4.5, 8) : 3.2; if (this.dance){ ps().forEach((p, i) => { if (this.st[i].still && p.seen){ hit(p, zone(p).cx, E.H * .35, 4, 'EISKALT! +4'); } }); E.Music.start(this.bpm); E.setTitle('TANZEN!'); } else { E.Music.stop(); E.Audio.crash(); E.setTitle('STOPP!'); this.st.forEach(s => s.still = true); } }
    ps().forEach((p, i) => { const s = this.st[i]; s.out = Math.max(0, s.out - dt);
      if (this.dance){ s.e += clamp(p.motion, 0, 2.2) * dt; if (s.e > 1.1){ s.e = 0; hit(p, zone(p).cx + rand(-60, 60), E.H * .4, 1); } }
      else if (this.age > .8 && p.motion > .42 && s.still && p.seen){ s.still = false; s.out = 1.4; miss(p, zone(p).cx, E.H * .35, 'ERWISCHT!', 3); E.flash('255,60,90'); } });
  },
  draw(){
    const c = E.ctx; scene('disco', this.dance ? this.t : 0); if (!this.dance){ c.fillStyle = 'rgba(20,60,140,.45)'; c.fillRect(0, 0, E.W, E.H); }
    emoji(this.dance ? '🪩' : '🛑', E.W / 2, top() + 30 * unit(), 74 * unit(), this.dance ? Math.sin(this.t * 3) * .15 : 0);
    ps().forEach((p, i) => { const s = this.st[i], a = place(p, { h: E.H * .52, foot: E.H * .94, gain: .5 }); avatar(a, s.out ? 'oh' : 'smile'); if (!this.dance && s.still){ rr(a.x - a.s * 1.25, a.foot - a.s * 3.9, a.s * 2.5, a.s * 4.05, 16); c.fillStyle = 'rgba(170,225,255,.35)'; c.fill(); c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.8)'; c.stroke(); }
      const w = Math.min(zone(p).w * .5, 180), m = clamp(p.motion / 2, 0, 1); rr(a.x - w / 2, E.H * .955, w, 12, 6); c.fillStyle = 'rgba(0,0,0,.4)'; c.fill(); rr(a.x - w / 2, E.H * .955, Math.max(12, w * m), 12, 6); c.fillStyle = this.dance ? '#35d07f' : m > .2 ? '#ff4a5e' : '#8fd8ff'; c.fill(); });
  }, stats: std
},
// ---------- ECHO MEMORY ----------
{
  id: 'echo', name: 'Echo Memory', emoji: '🧠', cat: 'dance', col: '#8b5cff', dur: 75, met: 3, bpm: 104, players: 4, stars: [14, 26, 40],
  desc: 'Merk dir die Reihenfolge und tippe sie nach.', how: 'Erst zuschauen, dann die Felder in derselben Reihenfolge berühren. Danach die Hände zurück zum Körper.', art: { scene: 'candy', pose: 'cheer', props: ['🧠', '🔵', '🔴'] },
  PADS: [[-1.2, -1.5, '#1ea7ff'], [1.2, -1.5, '#ff4a5e'], [-1.4, -.35, '#35d07f'], [1.4, -.35, '#ffc21a']],
  init(){ this.t = 0; this.seq = [pick([0, 1, 2, 3]), pick([0, 1, 2, 3])]; this.st = per(() => ({ i: 0, glow: [0, 0, 0, 0], on: [], fin: 0 })); this.show(); },
  show(){ this.mode = 'show'; this.c = -.7; E.setTitle('Schau zu'); this.st.forEach(s => { s.i = 0; s.fin = 0; s.on = []; }); },
  geo(p){ return place(p, { h: E.H * .56, foot: E.H * .95, span: 3.75 }); },
  update(dt){
    this.t += dt; this.st.forEach(s => s.glow = s.glow.map(g => Math.max(0, g - dt * 2.8)));
    if (this.mode === 'show'){ const o = Math.floor(this.c / .62); this.c += dt; const n = Math.floor(this.c / .62); if (n !== o && n >= 0 && n < this.seq.length){ this.st.forEach(s => s.glow[this.seq[n]] = 1); E.Audio.rep(this.seq[n] * 2); } if (this.c > this.seq.length * .62 + .25){ this.mode = 'play'; this.left = this.seq.length * 1.5 + 2.5; E.setTitle('Jetzt du!'); E.Audio.round(); } return; }
    if (this.mode === 'wait'){ if ((this.c -= dt) <= 0) this.show(); return; }
    this.left -= dt;
    ps().forEach((p, i) => { const s = this.st[i], a = this.geo(p); if (s.fin) return;
      this.PADS.forEach(([px, py], k) => { const x = a.x + px * a.s, y = a.hipY + py * a.s, dist = Math.min(...[15, 16].map(j => { const h = a.j(j); return Math.hypot(h.x - x, h.y - y); })), on = dist < a.s * (s.on[k] ? .72 : .48);
        if (on && !s.on[k] && !s.fin && this.t - (s.lt || 0) > .22){ s.lt = this.t; s.glow[k] = 1; if (k === this.seq[s.i]){ s.i++; E.Audio.rep(k * 2); if (s.i === this.seq.length){ s.fin = 1; hit(p, a.x, a.hipY - a.s * 2.4, this.seq.length, `RICHTIG! +${this.seq.length}`); E.Audio.bonus(); } } else { s.fin = -1; miss(p, a.x, a.hipY - a.s * 2.4, 'FALSCH'); } } s.on[k] = on; }); });
    if (this.st.every(s => s.fin) || this.left <= 0){ const ok = this.st.some(s => s.fin > 0); this.seq = ok ? [...this.seq, pick([0, 1, 2, 3])] : Array.from({ length: Math.max(2, this.seq.length - 1) }, () => pick([0, 1, 2, 3])); this.mode = 'wait'; this.c = 1; }
  },
  draw(){
    const c = E.ctx; scene('candy', this.t);
    ps().forEach((p, i) => clipZone(p, z => { const s = this.st[i], a = this.geo(p); avatar(a, s.fin < 0 ? 'oh' : 'smile'); this.PADS.forEach(([px, py, col], k) => { const x = a.x + px * a.s, y = a.hipY + py * a.s, r = a.s * .43 * (1 + s.glow[k] * .3); disc(x, y + a.s * .06, r, 'rgba(0,0,0,.25)'); disc(x, y, r, s.glow[k] > .15 ? '#fff' : col); if (s.glow[k] > .15) disc(x, y, r * .8, col); else disc(x - r * .3, y - r * .35, r * .22, 'rgba(255,255,255,.55)'); });
      const n = this.seq.length, w = Math.min(24, z.w * .8 / n); for (let k = 0; k < n; k++) disc(z.cx + (k - (n - 1) / 2) * w, E.H - 58 * unit(), w * .32, k < s.i ? '#35d07f' : 'rgba(255,255,255,.4)'); if (s.fin) emoji(s.fin > 0 ? '✅' : '❌', a.x, a.hipY - a.s * .5, a.s * .9); }));
    dividers();
  }, stats: () => [['Punkte', E.S.score], ['Längste Folge', E.game.seq.length - 1], ['Fehler', E.S.misses]]
},
// ---------- FARBRAUSCH ----------
{
  id: 'paint', name: 'Farbrausch', emoji: '🎨', cat: 'party', col: '#ff6b4a', dur: 60, met: 6, bpm: 126, players: 4, stars: [120, 220, 330],
  desc: 'Mal die Leinwand voll. Zusammen: Wer hat am Ende die größte Fläche?', how: 'Mit beiden Händen über den Bildschirm wischen. Du kannst fremde Farbe übermalen.', art: { scene: 'candy', pose: 'slash', props: ['🎨', '🖌️', '💦'] },
  init(){ this.t = 0; this.key = ''; this.setup(); this.round = 0; E.setTitle(''); },
  setup(){ const W = E.W, y0 = top(), H = E.H - y0 - 20; this.cs = Math.sqrt(W * H / 420); this.cols = Math.ceil(W / this.cs); this.rows = Math.ceil(H / this.cs); this.y0 = y0; this.g = new Int8Array(this.cols * this.rows).fill(-1); this.cv = document.createElement('canvas'); this.cv.width = W; this.cv.height = E.H; this.key = W + 'x' + E.H; this.hue = Math.random() * 360; },
  update(dt){
    this.t += dt; if (this.key !== E.W + 'x' + E.H) this.setup(); const x = this.cv.getContext('2d'), R = this.cs * (solo() ? 1.35 : 1.7); let neu = 0;
    eachHand((p, q) => { if (Math.hypot(q.x - q.px, q.y - q.py) < 1.5) return; const col = solo() ? `hsl(${(this.hue + this.t * 40) % 360},90%,60%)` : p.skin.col; x.strokeStyle = col; x.lineWidth = R * 2; x.lineCap = 'round'; x.beginPath(); x.moveTo(q.px, q.py); x.lineTo(q.x, q.y); x.stroke(); if (Math.random() < .25){ x.fillStyle = col; x.beginPath(); x.arc(q.x + rand(-2, 2) * R, q.y + rand(-2, 2) * R, rand(2, R * .3), 0, TAU); x.fill(); }
      const c0 = Math.floor((q.x - R) / this.cs), c1 = Math.floor((q.x + R) / this.cs), r0 = Math.floor((q.y - this.y0 - R) / this.cs), r1 = Math.floor((q.y - this.y0 + R) / this.cs);
      for (let r = Math.max(0, r0); r <= Math.min(this.rows - 1, r1); r++) for (let c = Math.max(0, c0); c <= Math.min(this.cols - 1, c1); c++) if (Math.hypot((c + .5) * this.cs - q.x, this.y0 + (r + .5) * this.cs - q.y) < R){ const k = r * this.cols + c; if (this.g[k] !== p.slot){ if (this.g[k] < 0) neu++; this.g[k] = p.slot; } } });
    const total = this.g.length; this.fill = this.g.reduce((a, v) => a + (v >= 0), 0) / total;
    if (solo()){ this.acc = (this.acc || 0) + neu; if (this.acc >= 4){ add(ps()[0], Math.floor(this.acc / 4)); E.S.hits++; this.acc %= 4; if (Math.random() < .3) E.Audio.tick(); } if (this.fill > .93){ this.round++; hit(ps()[0], E.W / 2, E.H / 2, 20, 'LEINWAND VOLL! +20'); E.Audio.bonus(); this.setup(); } }
    else { ps().forEach(p => { p.score = Math.round(this.g.reduce((a, v) => a + (v === p.slot), 0) / total * 100); }); E.S.score = Math.max(...ps().map(p => p.score)); }
  },
  draw(){
    const c = E.ctx; A.fillV(['#fffaf0', '#ffe9d1'], 0, 0, E.W, E.H); c.drawImage(this.cv, 0, 0, E.W, E.H); A.fillV(['rgba(40,20,70,.75)', 'rgba(40,20,70,.55)'], 0, 0, E.W, this.y0 - 6);
    if (solo()) text(`${Math.round((this.fill || 0) * 100)} %`, E.W / 2, E.H * .5, 90 * unit(), 'rgba(255,255,255,.55)');
    cursors({ trail: false, r: 26 });
  }, stats: () => solo() ? [['Punkte', E.S.score], ['Leinwände', E.game.round], ['Gefüllt', Math.round(E.game.fill * 100) + ' %']] : [['Fläche', E.S.score + ' %']]
},
// ---------- SPRINT DUELL ----------
{
  id: 'race', name: 'Sprint Duell', emoji: '🏁', cat: 'sport', col: '#ff4a5e', dur: 60, met: 9, bpm: 142, players: 4, stars: [30, 50, 72],
  desc: 'Wettrennen auf der Stelle, mit Hürden.', how: 'Knie hoch und schnell laufen. Bei Hürden springen. Allein rennst du gegen drei Bots.', art: { scene: 'stadium', pose: 'run', props: ['🏁', '🚧', '🥇'] }, needs: 'legs',
  init(){ this.t = 0; const bots = solo() ? [1, 2, 3].map(i => ({ bot: true, skin: A.SKINS[i], n: A.artPose('run'), base: 3.4 + i * .75 })) : []; this.r = [...ps().map(p => ({ p, skin: p.skin })), ...bots].map(r => ({ ...r, d: 0, v: 0, j: r.p?.jumps ?? 0, jt: -9, hurt: 0, h: 1 })); E.setTitle(''); this.rank = 0; },
  update(dt){
    this.t += dt;
    for (const r of this.r){ r.hurt = Math.max(0, r.hurt - dt); let want; if (r.bot) want = r.base + Math.sin(this.t * .7 + r.base * 3) * 1.1; else { want = r.p.cadence * 1.75; if (r.p.jumps !== r.j){ r.j = r.p.jumps; r.jt = this.t; } }
      r.v = lerp(r.v, r.hurt ? want * .35 : want, Math.min(1, dt * 3)); r.d += r.v * dt; const next = r.h * 25;
      if (r.bot && next - r.d < 1.2) r.jt = this.t;
      if (r.d > next){ r.h++; if (r.bot) continue; const ok = this.t - r.jt < .8 || r.p.air, y = this.laneY(this.r.indexOf(r)); if (ok) hit(r.p, this.sx(r), y - 70, 3, 'HÜRDE! +3'); else { r.hurt = .7; miss(r.p, this.sx(r), y - 70, 'GESTOLPERT'); } }
      if (!r.bot){ const m = Math.floor(r.d / 5); if (m > (r.m || 0)){ add(r.p, m - (r.m || 0)); r.m = m; E.S.hits++; } } }
    this.cam = lerp(this.cam || 0, Math.max(...this.r.filter(r => !r.bot).map(r => r.d)), Math.min(1, dt * 4));
    this.rank = 1 + this.r.filter(r => r.d > this.r[0].d).length;
  },
  laneY(i){ const y0 = E.H * .5, h = E.H * .44; return y0 + h * (i + .85) / this.r.length; }, px(){ return Math.min(E.W, E.H * 1.4) / 15; }, sx(r){ return E.W * .36 + (r.d - (this.cam || 0)) * this.px(); },
  draw(){
    const c = E.ctx; scene('stadium', this.t); const n = this.r.length, y0 = E.H * .5, h = E.H * .44, px = this.px(), cam = this.cam || 0; c.fillStyle = '#c9512e'; c.fillRect(0, y0, E.W, h);
    c.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i <= n; i++) c.fillRect(0, y0 + h * i / n - 1.5, E.W, 3); for (let m = Math.floor((cam - 8) / 5) * 5; m < cam + 20; m += 5){ if (m < 0) continue; const x = E.W * .36 + (m - cam) * px; c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x, y0, 2, h); if (m % 25 === 0 && m) text(`${m} m`, x, y0 - 16, 16 * unit()); }
    this.r.forEach((r, i) => { const y = this.laneY(i), s = Math.min(h / n / 2.3, h / 7.5, E.W / 13), x = this.sx(r); const q = r.h * 25, hx = E.W * .36 + (q - cam) * px; c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.moveTo(hx, y); c.lineTo(hx, y - s * 1.1); c.moveTo(hx - s * .35, y - s * 1.1); c.lineTo(hx + s * .35, y - s * 1.1); c.stroke(); c.fillStyle = '#ffd500'; c.fillRect(hx - s * .45, y - s * 1.25, s * .9, s * .3);
      if (r.bot){ const a = r.d * 2.4; for (const [k, f, d] of [[25, 27, 0], [26, 28, Math.PI]]){ r.n[k].y = .8 - Math.max(0, Math.sin(a + d)) * .45; r.n[f].y = 1.65 - Math.max(0, Math.sin(a + d)) * .75; } }
      if (x < -s || x > E.W + s){ text(x < 0 ? '◀' : '▶', x < 0 ? 18 : E.W - 18, y - s, 22, r.skin.col); return; } const up = clamp(1 - (this.t - r.jt) / .6, 0, 1); shadow(x, y, s * .8); A.drawFigure(r.p ? r.p.dn : r.n, r.skin, x, y - s * 1.75 - Math.sin(up * Math.PI) * s * 1.2, s, c, r.hurt ? 'oh' : 'smile'); });
    if (solo()) text(`Platz ${this.rank} · ${Math.floor(this.r[0].d)} m`, E.W / 2, E.H * .43, 24 * unit(), this.rank === 1 ? '#ffd500' : '#fff');
  }, stats: () => [['Meter', Math.floor(E.game.r[0].d)], ...(solo() ? [['Platz', E.game.rank]] : []), ['Stolperer', E.S.misses]]
},
// ---------- AIR HOCKEY ----------
{
  id: 'hockey', name: 'Air Hockey', emoji: '🏒', cat: 'party', col: '#12b5c9', dur: 75, met: 5, bpm: 128, players: 2, stars: [12, 24, 36],
  desc: 'Schnelles Duell am Lufttisch, gegen den Bot oder zu zweit.', how: 'Deine höhere Hand steuert den Schläger. Tor = 5 Punkte, jeder Schlag zählt mit.', art: { scene: 'space', pose: 'reach', props: ['🏒', '🔴', '🥅'] },
  // Tischkoordinaten: v = 0 (Spieler 1) … 1 (Gegner), u = quer
  init(){ this.t = 0; this.vert = solo() && E.H > E.W; this.goals = [0, 0]; this.m = [{ u: .5, v: .15 }, { u: .5, v: .85 }].map(m => ({ ...m, pu: m.u, pv: m.v, vu: 0, vv: 0 })); this.puck = { u: .5, v: .5, vu: .2, vv: -.35 }; this.wait = 1; E.setTitle(''); },
  R(){ const m = 14, y = top(), w = E.W - m * 2, h = E.H - y - 64; return this.vert ? { x: m, y, w, h, L: h, B: w } : { x: m, y, w, h: Math.min(h, w * .62), L: w, B: Math.min(h, w * .62) }; },
  P(u, v){ const r = this.R(); return this.vert ? { x: r.x + u * r.w, y: r.y + (1 - v) * r.h } : { x: r.x + v * r.w, y: r.y + u * r.h }; },
  update(dt){
    this.t += dt; const r = this.R(), k = r.B / r.L, mr = .1, pr = .06;    // Radien in Breiten; v skaliert mit k
    const mv = (m, u, v, sp) => { m.u = lerp(m.u, u, sp); m.v = lerp(m.v, v, sp); m.vu = clamp((m.u - m.pu) / dt, -3, 3); m.vv = clamp((m.v - m.pv) / dt, -3, 3); m.pu = m.u; m.pv = m.v; };
    ps().forEach((p, i) => { const b = p.body; if (!p.seen || !b) return mv(this.m[i], this.m[i].u, this.m[i].v, 1); const h = b.lw.y < b.rw.y ? b.lw : b.rw, nx = clamp((h.x - b.sh.x) / (1.3 * b.T), -1, 1), ny = clamp((h.y - b.sh.y) / (1.1 * b.T), -1, 1); let u, v; if (this.vert){ u = .5 + nx * .5; v = .24 - ny * .24; } else { u = .5 + ny * .5; v = i ? .76 + nx * .24 : .24 + nx * .24; } mv(this.m[i], clamp(u, mr, 1 - mr), clamp(v, .06, .94), Math.min(1, dt * 20)); });
    const q = this.puck; if (solo()){ const m = this.m[1], sk = 1.6 + this.t * .012, att = q.v > .52 && q.vv < .5; mv(m, clamp(att ? q.u : .5 + (q.u - .5) * .6, mr, 1 - mr), att && q.v < m.v ? Math.max(.6, q.v + .03) : .87, Math.min(1, dt * sk * 1.6)); }
    if ((this.wait -= dt) > 0) return;
    q.u += q.vu * dt; q.v += q.vv * dt * k; if (q.u < pr || q.u > 1 - pr){ q.u = clamp(q.u, pr, 1 - pr); q.vu *= -.95; E.Audio.tick(); }
    const goal = Math.abs(q.u - .5) < .2; for (const end of [0, 1]) if (end ? q.v > 1 - pr * k : q.v < pr * k){ if (goal){ const w = 1 - end; this.goals[w]++; const pos = this.P(.5, end); if (w < ps().length) hit(ps()[w], pos.x, pos.y, 5, 'TOR! +5'); else miss(ps()[0], pos.x, pos.y, 'GEGENTOR'); E.Audio.bonus(); E.shake(.3); Object.assign(q, { u: .5, v: .5, vu: rand(-.3, .3), vv: end ? .35 : -.35 }); this.wait = 1; return; } q.v = end ? 1 - pr * k : pr * k; q.vv *= -.95; E.Audio.tick(); }
    this.m.forEach((m, i) => { const du = q.u - m.u, dv = (q.v - m.v) / k, d = Math.hypot(du, dv) || .001, min = mr + pr; if (d >= min) return; const nu = du / d, nv = dv / d; q.u = m.u + nu * min; q.v = m.v + nv * min * k; const rel = (q.vu - m.vu) * nu + (q.vv - m.vv / k) * nv; if (rel < 0){ q.vu -= 1.85 * rel * nu; q.vv -= 1.85 * rel * nv; } const sp = Math.hypot(q.vu, q.vv), lim = 2.1; if (sp > lim){ q.vu *= lim / sp; q.vv *= lim / sp; } if (sp < .6){ q.vu += nu * .5; q.vv += nv * .5; } if (this.t - (m.lh || 0) > .25){ m.lh = this.t; E.Audio.punch(); const e = this.P(q.u, q.v); E.burst(e.x, e.y, '#fff', 6, 260); if (ps()[i]) add(ps()[i], 1), E.S.hits++; } });
    q.vu *= 1 - .1 * dt; q.vv *= 1 - .1 * dt; if (Math.abs(q.vv) < .12) q.vv += (q.vv < 0 ? -1 : 1) * .3 * dt;
  },
  draw(){
    const c = E.ctx, r = this.R(); scene('space', this.t); rr(r.x - 6, r.y - 6, r.w + 12, r.h + 12, 34); c.fillStyle = '#0e2b52'; c.fill(); rr(r.x, r.y, r.w, r.h, 28); const g = c.createLinearGradient(0, r.y, 0, r.y + r.h); g.addColorStop(0, '#e9fbff'); g.addColorStop(1, '#bfeaf5'); c.fillStyle = g; c.fill(); c.strokeStyle = '#1ea7ff'; c.lineWidth = 7; c.stroke();
    const a = this.P(0, .5), b = this.P(1, .5), m = this.P(.5, .5), k = r.B; c.strokeStyle = 'rgba(255,74,94,.7)'; c.lineWidth = 5; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.moveTo(m.x + k * .16, m.y); c.arc(m.x, m.y, k * .16, 0, TAU); c.stroke();
    for (const v of [0, 1]){ const p = this.P(.3, v), q = this.P(.7, v); c.strokeStyle = v ? (solo() ? '#ff4a5e' : ps()[1].skin.col) : ps()[0].skin.col; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke(); }
    text(this.goals.join(' : '), m.x, m.y, k * .13, 'rgba(255,255,255,.95)'); const q = this.P(this.puck.u, this.puck.v); shadow(q.x + 3, q.y + 6, k * .06); disc(q.x, q.y, k * .06, '#2b2140'); disc(q.x, q.y, k * .042, '#ff4a5e');
    this.m.forEach((s, i) => { const e = this.P(s.u, s.v), col = i ? (solo() ? '#ff4a5e' : ps()[1].skin.col) : ps()[0].skin.col; shadow(e.x + 3, e.y + 8, k * .1); disc(e.x, e.y, k * .1, A.shade(col, -.3)); disc(e.x, e.y, k * .085, col); ball(e.x, e.y - k * .015, k * .045, col); if (i && solo()) emoji('🤖', e.x, e.y - k * .015, k * .08); });
  }, stats: () => [['Tore', E.game.goals.join(' : ')], ['Schläge', E.S.hits], ['Punkte', E.S.score]]
},
// ---------- BALLON BALLETT ----------
{
  id: 'keepy', name: 'Ballon Ballett', emoji: '🏐', cat: 'party', col: '#35c0a0', dur: 60, met: 6, bpm: 120, players: 4, stars: [25, 45, 65],
  desc: 'Halte die Ballons in der Luft, egal womit.', how: 'Mit Händen, Kopf, Knien oder Füßen nach oben stupsen. Es werden immer mehr!', art: { scene: 'sky', pose: 'reach', props: ['🏐', '🎈', '✨'] },
  init(){ this.t = 0; this.st = per(p => { const g = this.geo(p); return { b: [this.mk(g)], n: 1 }; }); E.setTitle(''); },
  mk(g){ return { x: g.z.cx + rand(-.5, .5) * g.s, y: top() + g.s, vx: rand(-.3, .3) * g.s, vy: 0, cd: 0, col: pick(['#ff4a5e', '#ffd500', '#1ea7ff', '#ff7ac6', '#35d07f']) }; },
  geo(p){ return place(p, { h: E.H * .5, foot: E.H * .94, gain: 1.4 }); },
  update(dt){
    this.t += dt; const want = 1 + Math.floor(this.t / 18);
    ps().forEach((p, i) => { const s = this.st[i], a = this.geo(p), R = a.s * .5; while (s.b.length < want) s.b.push(this.mk(a));
      s.pj = s.pj || {}; const J = [15, 16, 0, 25, 26, 27, 28, 13, 14].map(k => { const q = a.j(k), o = s.pj[k] || q; s.pj[k] = q; return { ...q, vx: clamp((q.x - o.x) / dt, -900, 900), vy: clamp((q.y - o.y) / dt, -900, 900) }; });
      for (const b of s.b){ b.cd -= dt; b.vy += a.s * 2.1 * dt; b.vx *= 1 - .6 * dt; b.vy = Math.min(b.vy, a.s * 2.6); b.x += b.vx * dt; b.y += b.vy * dt; if (b.x < a.z.x + R || b.x > a.z.x + a.z.w - R){ b.x = clamp(b.x, a.z.x + R, a.z.x + a.z.w - R); b.vx *= -.8; } if (b.y < top() + R){ b.y = top() + R; b.vy = Math.abs(b.vy) * .4; }
        if (b.cd <= 0) for (const q of J){ const dx = b.x - q.x, dy = b.y - q.y, d = Math.hypot(dx, dy) || 1; if (d > R + a.s * .22) continue; b.cd = .32; b.vx = dx / d * a.s * 1.3 + q.vx * .25; b.vy = -a.s * 2.5 + Math.min(0, q.vy) * .35; hit(p, b.x, b.y, 1); E.Audio.tick(); break; }
        if (b.y > a.foot){ miss(p, b.x, a.foot, 'BODEN!', 1); E.burst(b.x, a.foot, b.col, 16, 360); Object.assign(b, this.mk(a)); } } });
  },
  draw(){
    scene('sky', this.t); A.fillV(['#7fd66a', '#3fa947'], 0, E.H * .9, E.W, E.H * .1);
    ps().forEach((p, i) => clipZone(p, () => { const s = this.st[i], a = this.geo(p); avatar(a); for (const b of s.b){ shadow(b.x, a.foot + 4, a.s * .4, .15); ball(b.x, b.y, a.s * .5, b.col); } }));
    dividers();
  }, stats: std
}
];
