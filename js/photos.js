// ================================================================
//  BESTE MOMENTE: Kamera-Schnappschüsse mitten im Spiel, Siegerfoto, Album
//  Alles bleibt auf dem Gerät (IndexedDB), nichts wird hochgeladen.
// ================================================================
const FONT = '"Baloo 2", system-ui, sans-serif', MAX = 60;
let dbp;
const db = () => dbp ||= new Promise((ok, no) => { const r = indexedDB.open('fittgame', 1); r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = async (mode, fn) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('photos', mode), q = fn(t.objectStore('photos')); t.oncomplete = () => ok(q?.result); t.onerror = () => no(t.error); }); };

export const Photos = {
  on: true, run: [], pend: null, last: 0, lastW: 0, env: null, urls: new Map(),
  reset(){ this.run = []; this.pend = null; this.last = 0; this.lastW = 0; },
  // Moment vormerken; ausgelöst wird direkt nach dem nächsten Bild, damit Spiel und Kamera zusammenpassen
  mark(p, label, weight){ const now = performance.now(); if (!this.on || this.busy) return; const gap = now - this.last; if (gap < 2600 && !(gap > 700 && weight > this.lastW + 2)) return; if (this.pend && this.pend.weight >= weight) return; this.pend = { p, label, weight, at: this.pend?.at || now + 70 }; },
  tick(){ if (this.pend && performance.now() >= this.pend.at){ const m = this.pend; this.pend = null; this.snap(m); } },
  snap({ p, label, weight, all }){
    const E = this.env; if (!E.ready()) return null; this.last = performance.now(); this.lastW = weight;
    const wide = E.n() > 1, w = wide ? 1280 : 900, h = wide ? 1000 : 1080, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), pw = w - 72, ph = h - 280, b = !all && E.n() === 1 && p?.body, v = E.rect(), col = p?.skin.col || '#ffd500';
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = col; x.fillRect(0, h - 16, w, 16);
    // Ausschnitt in Bildschirmkoordinaten: allein nah dran, zu mehreren alle im Bild
    let ch = b ? Math.min(b.T * 5.3, v.h) : Math.min(v.h, v.w * ph / pw), cw = ch * pw / ph; if (cw > v.w){ cw = v.w; ch = cw * ph / pw; }
    const cx = b ? b.hp.x : v.dx + v.w / 2, cy = b ? b.hp.y - b.T * .35 : v.dy + v.h / 2, X = Math.max(v.dx, Math.min(v.dx + v.w - cw, cx - cw / 2)), Y = Math.max(v.dy, Math.min(v.dy + v.h - ch, cy - ch / 2)), k = pw / cw;
    x.save(); x.beginPath(); x.rect(36, 36, pw, ph); x.clip(); x.translate(36, 36); x.scale(k, k); x.translate(-X, -Y); E.drawVideo(x); x.restore();
    const g = x.createLinearGradient(0, 36 + ph * .6, 0, 36 + ph); g.addColorStop(0, 'rgba(20,8,50,0)'); g.addColorStop(1, 'rgba(20,8,50,.6)'); x.fillStyle = g; x.fillRect(36, 36, pw, ph);
    const s = E.shot?.(330, 220); if (s){ x.save(); x.translate(w - 218, h - 250); x.rotate(.06); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 22; x.fillStyle = '#fff'; x.fillRect(-177, -122, 354, 244); x.shadowBlur = 0; x.drawImage(s, -165, -110); x.restore(); }
    x.save(); x.translate(64, h - 268); x.rotate(-.035); let fs = 92; x.font = `800 ${fs}px ${FONT}`; const room = w - (s ? 380 : 140), tw = x.measureText(label).width; if (tw > room) fs *= room / tw; x.font = `800 ${fs}px ${FONT}`; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = fs * .2; x.strokeStyle = '#2b1160'; x.strokeText(label, 0, 0); x.fillStyle = '#ffd500'; x.fillText(label, 0, 0); x.restore();
    x.fillStyle = '#241a4a'; x.font = `800 44px ${FONT}`; x.textBaseline = 'middle'; x.fillText(`⚡ ${E.game() || 'FITTGAME'}`, 40, h - 150 + 50); x.fillStyle = '#8a82a8'; x.font = `700 30px ${FONT}`; x.fillText(`FITTGAME · ${new Date().toLocaleDateString('de-DE')}${E.n() > 1 && p && !all ? ' · ' + p.skin.name : ''}`, 40, h - 52);
    const ph0 = { id: Date.now() + Math.random(), date: Date.now(), label, game: E.game(), weight, blob: null, url: c.toDataURL('image/jpeg', .5) }; ph0.done = new Promise(r => c.toBlob(q => { if (q){ ph0.blob = q; ph0.url = URL.createObjectURL(q); } r(); }, 'image/jpeg', .9));
    this.run.push(ph0); if (this.run.length > 9){ const low = this.run.reduce((a, q) => q.weight < a.weight ? q : a); this.run.splice(this.run.indexOf(low), 1); } E.onSnap?.(ph0); return ph0;
  },
  async keep(){ const all = [...this.run]; await Promise.all(all.map(p => p.done)); try { for (const p of all) if (p.blob) await tx('readwrite', s => s.put({ id: p.id, date: p.date, label: p.label, game: p.game, blob: p.blob })); const l = await this.list(); for (const o of l.slice(MAX)) await this.remove(o.id); } catch (e){ console.warn('Album', e); } },
  async list(){ try { return (await tx('readonly', s => s.getAll())).sort((a, b) => b.date - a.date); } catch { return []; } },
  url(p){ if (!this.urls.has(p.id)) this.urls.set(p.id, URL.createObjectURL(p.blob)); return this.urls.get(p.id); },
  remove(id){ return tx('readwrite', s => s.delete(id)); }, clear(){ return tx('readwrite', s => s.clear()); },
  async share(p){ const f = new File([p.blob], `fittgame-${new Date(p.date).toISOString().slice(0, 10)}.jpg`, { type: 'image/jpeg' }); if (navigator.canShare?.({ files: [f] })){ try { await navigator.share({ files: [f] }); } catch {} return; } const a = document.createElement('a'); a.href = URL.createObjectURL(p.blob); a.download = f.name; a.click(); }
};
