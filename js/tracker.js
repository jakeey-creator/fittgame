// ================================================================
//  TRACKER: verfolgt bis zu 4 Personen.
//  Allein: ein Ausschnitt folgt der Person. Das Modell sieht sie groß, und niemand im Hintergrund lenkt es ab.
//  Zu mehreren: ein schneller Durchgang verfolgt alle im ganzen Bild. Wen er nicht findet oder verliert,
//  übernimmt der Finder mit eigenem Ausschnitt; schon Gefundene sind dabei abgedeckt.
// ================================================================
const SIZE = 384;            // Kantenlänge des Ausschnitts für das Modell (es rechnet intern mit 256)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function measure(p, vw, vh){  // Maße in Video-Pixeln
  const m = (a, b) => ({ x: (p[a].x + p[b].x) / 2 * vw, y: (p[a].y + p[b].y) / 2 * vh }), s = m(11, 12), h = m(23, 24);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const q of p) if (q.v > .3){ x0 = Math.min(x0, q.x * vw); x1 = Math.max(x1, q.x * vw); y0 = Math.min(y0, q.y * vh); y1 = Math.max(y1, q.y * vh); }
  if (x1 < x0){ x0 = x1 = s.x; y0 = y1 = s.y; }
  return { hx: h.x, hy: h.y, T: Math.hypot(s.x - h.x, s.y - h.y), top: p[0].y * vh, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0, v: Math.min(p[11].v, p[12].v) };
}

export const Tracker = {
  model: null, name: 'full', tracks: [], ms: 0, runs: 0, onSlow: null, scanI: 0, tick: 0, busyTo: 0,
  group: null, groupN: 0,     // Modell für mehrere (Video-Modus, ganzes Bild); model = Finder (Einzelbild-Modus)
  setModel(m){ this.model = m; this.ms = 0; this.runs = 0; },
  setGroup(m){ this.group = m; this.groupN = 0; },
  reset(){ this.tracks = []; this.scanI = 0; this.busyTo = 0; },

  // Ein Kamerabild auswerten. Liefert Körper in Video-Koordinaten (0–1): im Spiel nur die neu berechneten, in der Lobby alle aktuellen.
  step(video, now, n, lobby){
    if (!this.model || now < this.busyTo) return null;
    const vw = video.videoWidth, vh = video.videoHeight; if (!vw) return null;
    this.tick++;
    const t0 = performance.now(), fresh = n > 1 ? this.multi(video, now, n, vw, vh) : this.solo(video, now, vw, vh);
    // Pause nach langsamen Durchläufen, damit das Spiel flüssig bleibt
    this.busyTo = now + (performance.now() - t0) * 1.4;
    if (this.runs > 30 && this.ms > 45 && this.onSlow){ const f = this.onSlow; this.onSlow = null; f(); }
    return lobby ? this.tracks.filter(t => now - t.ok < 600).map(t => t.p) : fresh;
  },

  solo(video, now, vw, vh){
    const t = this.tracks[0];
    if (t){ const p = this.run(video, this.follow(t, now, vw, vh), vw, vh); return this.accept(t, p, now, vw, vh) ? [p] : []; }
    const p = this.run(video, this.window(1, vw, vh), vw, vh); return this.add(p, now, vw, vh) ? [p] : [];
  },

  multi(video, now, n, vw, vh){
    const T = this.tracks, fresh = [];
    if (this.group){
      if (this.groupN !== n){ this.groupN = n; this.group.setOptions({ numPoses: n }); }
      const res = this.infer(() => this.group.detectForVideo(video, this.ts = Math.max((this.ts || 0) + 1, now)), n);
      const all = (res?.landmarks || []).map((L, i) => { const p = L.map(l => ({ x: l.x, y: l.y, v: l.visibility ?? 1 })); p.w = res.worldLandmarks?.[i]; return { p, m: measure(p, vw, vh) }; }).sort((a, b) => b.m.T - a.m.T);
      for (const { p, m } of all){
        const t = T.filter(t => t.ok < now).sort((a, b) => Math.hypot(a.m.hx - m.hx, a.m.hy - m.hy) - Math.hypot(b.m.hx - m.hx, b.m.hy - m.hy))[0];
        if (t && this.accept(t, p, now, vw, vh, false) || T.length < n && this.add(p, now, vw, vh)) fresh.push(p);
      }
    }
    // Finder: höchstens ein Körper pro Bild, wer am längsten kein Ergebnis hatte zuerst
    const t = T.filter(t => t.ok < now).sort((a, b) => (a.try || a.ok) - (b.try || b.ok))[0], look = T.length < n && (!t || this.tick % 2 === 0);
    if (look){ const p = this.run(video, this.window(n, vw, vh), vw, vh, T); if (this.add(p, now, vw, vh)) fresh.push(p); }
    else if (t){ t.try = now; const p = this.run(video, this.follow(t, now, vw, vh), vw, vh, T.filter(o => o !== t && Math.abs(o.m.hx - t.m.hx) > t.m.T * .9)); if (this.accept(t, p, now, vw, vh)) fresh.push(p); }
    return fresh;
  },

  // gehört das Ergebnis zu dieser Person?
  accept(t, p, now, vw, vh, count = true){
    const m = p && measure(p, vw, vh), d = (a, b) => Math.hypot(a.hx - b.hx, a.hy - b.hy);
    const ok = m && m.T > vh * .04 && d(m, t.m) < t.m.T * 1.8 && !this.tracks.some(o => o !== t && d(m, o.m) < Math.min(d(m, t.m), o.m.T * .5));
    if (!ok){ if (count && ++t.miss >= 4) this.tracks.splice(this.tracks.indexOf(t), 1); return false; }
    const dt = clamp((now - t.ok) / 1000, .01, .25);
    t.vx = clamp((m.hx - t.m.hx) / dt, -4 * m.T, 4 * m.T); t.vy = clamp((m.hy - t.m.hy) / dt, -4 * m.T, 4 * m.T);
    t.m = m; t.p = p; t.ok = now; t.miss = 0; return true;
  },
  // neue Person: groß genug (nicht nur jemand im Hintergrund) und noch nicht verfolgt
  add(p, now, vw, vh){
    const m = p && measure(p, vw, vh), big = Math.max(0, ...this.tracks.map(t => t.m.T));
    if (!m || m.v < .5 || m.T < Math.max(vh * .05, big * .4) || this.tracks.some(o => Math.hypot(o.m.hx - m.hx, o.m.hy - m.hy) < o.m.T * .6)) return false;
    this.tracks.push({ p, m, vx: 0, vy: 0, ok: now, miss: 0 }); return true;
  },

  follow(t, now, vw, vh){
    const m = t.m, dt = Math.min(.12, (now - t.ok) / 1000), s = clamp(Math.max(m.h * 1.4, m.w * 1.3, m.T * 4.6) * (1 + t.miss * .15), vh * .2, vh * 1.5);
    t.side = t.side ? Math.max(s, t.side + (s - t.side) * .2) : s;
    return { x: m.cx + t.vx * dt - t.side / 2, y: m.cy + t.vy * dt - t.side / 2, s: t.side };
  },
  window(n, vw, vh){
    const i = this.scanI++, sq = (cx, cy, s) => ({ x: cx * vw - s / 2, y: cy * vh - s / 2, s }), S = Math.min(vw, vh), L = Math.max(vw, vh);
    if (i % 3 === 0) return sq(.5, .5, L);
    const k = Math.max(2, n), slots = i % 3 === 1 ? [.5, ...Array.from({ length: k }, (_, j) => (j + .5) / k)] : Array.from({ length: k + 1 }, (_, j) => (j + .5) / (k + 1));
    const u = slots[Math.floor(i / 3) % slots.length];
    return vw >= vh ? sq(u, .5, S) : sq(.5, clamp(u, .3, .7), S);
  },

  // Ausschnitt zeichnen und die Rümpfe der anderen Spieler abdecken
  draw(g, video, box, hide, vw, vh){
    const k = SIZE / box.s, x0 = Math.max(0, box.x), y0 = Math.max(0, box.y), x1 = Math.min(vw, box.x + box.s), y1 = Math.min(vh, box.y + box.s);
    if (x1 - x0 < 20 || y1 - y0 < 20) return;
    g.drawImage(video, x0, y0, x1 - x0, y1 - y0, (x0 - box.x) * k, (y0 - box.y) * k, (x1 - x0) * k, (y1 - y0) * k);
    g.fillStyle = '#555';
    for (const { m } of hide) g.fillRect((m.hx - m.T * .4 - box.x) * k, (m.top - m.T * .45 - box.y) * k, m.T * .8 * k, (m.hy + m.T * .2 - m.top + m.T * .45) * k);
  },
  infer(f, n){
    const t = performance.now(); let r; try { r = f(); } catch (e) { if (!this.err) console.error(this.err = e); return null; }
    const d = (performance.now() - t) / (n > 1 ? n * .6 : 1); if (++this.runs > 4) this.ms = this.ms ? this.ms + (d - this.ms) * .08 : d;   // die ersten Läufe sind Aufwärmen
    return r;
  },
  run(video, box, vw, vh, hide = []){
    const c = this.cv ||= Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE }), g = this.g ||= c.getContext('2d', { alpha: false });
    g.fillStyle = '#000'; g.fillRect(0, 0, SIZE, SIZE); this.draw(g, video, box, hide, vw, vh);
    c.box = box; const r = this.infer(() => this.model.detect(c), 1), L = r?.landmarks?.[0]; if (!L) return null;
    const p = L.map(l => ({ x: (box.x + l.x * box.s) / vw, y: (box.y + l.y * box.s) / vh, v: l.visibility ?? 1 })); p.w = r.worldLandmarks?.[0];
    return p;
  }
};
