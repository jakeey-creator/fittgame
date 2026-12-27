// ================================================================
//  3D-ENGINE: Welt, Licht, Schatten-Avatare, Ich-Kamera, Effekte
//  Der Spieler steht bei z = 0 und schaut nach -z. Einheit: Meter.
// ================================================================
import * as T from './vendor/three.module.min.js';
import { E, rand, clamp, lerp, pick } from './env.js';
import { Players, SKINS, pose3 } from './players.js';
export { T };

const TAU = Math.PI * 2, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const UP = V(0, 1, 0), tmpM = new T.Matrix4(), tmpQ = new T.Quaternion(), tmpV = V(), tmpW = V(), tmpS = V();
const noise = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

// ---------- Geometrien und Materialien (gemeinsam genutzt) ----------
export const geo = {
  ball: new T.SphereGeometry(1, 28, 20), low: new T.IcosahedronGeometry(1, 1), box: new T.BoxGeometry(1, 1, 1), cyl: new T.CylinderGeometry(1, 1, 1, 24), cone: new T.ConeGeometry(1, 1, 20),
  half: new T.SphereGeometry(1, 28, 14, 0, TAU, 0, Math.PI / 2), disc: new T.CircleGeometry(1, 36), plane: new T.PlaneGeometry(1, 1), ring: new T.TorusGeometry(1, .09, 12, 40), thin: new T.TorusGeometry(1, .035, 8, 48),
  cap: new T.CapsuleGeometry(1, 1, 6, 16), oct: new T.OctahedronGeometry(1), hill: new T.SphereGeometry(1, 24, 12, 0, TAU, 0, Math.PI / 2),
  fan: new T.CapsuleGeometry(1, 1, 2, 7), fanh: new T.SphereGeometry(1, 8, 6), leaf: new T.SphereGeometry(1, 8, 5), trunk: new T.CylinderGeometry(1, 1, 1, 7)
};
const mats = new Map();
export function mat(col, o = {}){
  const k = col + JSON.stringify(o); let m = mats.get(k); if (m) return m;
  if (o.basic) m = new T.MeshBasicMaterial({ color: col, transparent: o.a != null, opacity: o.a ?? 1, side: o.two ? 2 : 0, depthWrite: o.a == null, fog: o.fog !== false, blending: o.add ? T.AdditiveBlending : T.NormalBlending });
  else m = new T.MeshStandardMaterial({ color: col, roughness: o.r ?? .42, metalness: o.m ?? 0, emissive: o.e ? (o.e === true ? col : o.e) : 0, emissiveIntensity: o.ei ?? .8, flatShading: !!o.flat, transparent: o.a != null, opacity: o.a ?? 1, side: o.two ? 2 : 0 });
  mats.set(k, m); return m;
}
export function mesh(g, m, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, parent = G.root){
  const o = new T.Mesh(geo[g] || g, m?.isMaterial ? m : mat(m)); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = o.receiveShadow = true; parent?.add(o); return o;
}
export const group = (x = 0, y = 0, z = 0, parent = G.root) => { const g = new T.Group(); g.position.set(x, y, z); parent?.add(g); return g; };
export function tex(w, h, draw){ const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
export function sign(text, col = '#fff', bg = '#17123a', w = 2, h = .5){
  const t = tex(512, Math.round(512 * h / w), (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = col; c.font = `800 ${H * .62}px ${E.FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, W / 2, H * .55); });
  const m = new T.MeshBasicMaterial({ map: t }); m.userData.own = true; const o = new T.Mesh(geo.plane, m); o.scale.set(w, h, 1); return o;
}
let soccerTex;
export function soccer(r = .11, parent = G.root){
  soccerTex ||= tex(512, 256, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d1d28'; const f = (1 + Math.sqrt(5)) / 2;
    for (const [a, b, d] of [[0, 1, f], [0, -1, f], [0, 1, -f], [0, -1, -f], [1, f, 0], [-1, f, 0], [1, -f, 0], [-1, -f, 0], [f, 0, 1], [-f, 0, 1], [f, 0, -1], [-f, 0, -1]]){ const l = Math.hypot(a, b, d), la = Math.asin(b / l), u = (Math.atan2(d, a) / TAU + 1) % 1 * w, v = (.5 - la / Math.PI) * h, sx = Math.min(6, 1 / Math.cos(la)); for (const o of [-w, 0, w]){ c.beginPath(); c.ellipse(u + o, v, 27 * sx, 27, 0, 0, TAU); c.fill(); } } });
  mats.get('soccer') || mats.set('soccer', new T.MeshStandardMaterial({ map: soccerTex, roughness: .35 }));
  return mesh('ball', mats.get('soccer'), 0, 0, 0, r, r, r, parent);
}

// ---------- Schatten-Avatar: durchscheinende Silhouette mit leuchtendem Rand ----------
const VS = `varying vec3 vN; varying vec3 vP; void main(){ mat3 im = mat3(instanceMatrix); vec3 s2 = vec3(dot(im[0],im[0]), dot(im[1],im[1]), dot(im[2],im[2])); vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.); vN = normalize(normalMatrix * (im * (normal / s2))); vP = -mv.xyz; gl_Position = projectionMatrix * mv; }`;
const FS = `uniform vec3 col; uniform float alpha; uniform float glow; varying vec3 vN; varying vec3 vP; void main(){ float f = pow(1. - abs(dot(normalize(vN), normalize(vP))), 2.); vec3 c = mix(col * .3, col * 1.1 + .28, f); c = mix(c, vec3(1., .82, .25), glow * (.35 + f * .5)); gl_FragColor = vec4(c, alpha * (.32 + f * .68)); }`;
const LIMBS = [[11, 13, .062], [13, 15, .05], [12, 14, .062], [14, 16, .05], [23, 25, .085], [25, 27, .062], [24, 26, .085], [26, 28, .062], [11, 12, .06], [23, 24, .09], [11, 23, .06], [12, 24, .06]];
const KNOBS = [[0, .125], [11, .09], [12, .09], [13, .058], [14, .058], [15, .078], [16, .078], [25, .075], [26, .075], [27, .07], [28, .07], [23, .1], [24, .1]];
const BODY = [[.74, .205, .2, .125], [.42, .17, .19, .115], [.12, .175, .15, .12], [1.12, .06, .12, .06]];
class Ghost {
  constructor(skin){
    this.u = { col: { value: new T.Color(skin.col) }, alpha: { value: .8 }, glow: { value: 0 } }; this.g = new T.Group();
    const vis = new T.ShaderMaterial({ uniforms: this.u, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, depthFunc: T.LessEqualDepth });
    const pre = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: 'void main(){ gl_FragColor = vec4(1.); }', colorWrite: false });
    this.parts = [['cyl', LIMBS.length + 1], ['ball', KNOBS.length + 2 + BODY.length]].map(([g, n]) => { const a = new T.InstancedMesh(geo[g], pre, n), b = new T.InstancedMesh(geo[g], vis, n); a.renderOrder = 5; b.renderOrder = 6; a.castShadow = true; b.instanceMatrix = a.instanceMatrix; for (const m of [a, b]){ m.frustumCulled = false; this.g.add(m); } return a; });
  }
  update(J){
    const [c, b] = this.parts;
    const rod = (i, A, B, r, rz = r) => { tmpV.subVectors(B, A); const l = tmpV.length() || .001; tmpQ.setFromUnitVectors(UP, tmpV.multiplyScalar(1 / l)); c.setMatrixAt(i, tmpM.compose(tmpW.addVectors(A, B).multiplyScalar(.5), tmpQ, tmpS.set(r, l, rz))); };
    LIMBS.forEach(([p, q, r], i) => rod(i, J[p], J[q], r));
    const hip = V().addVectors(J[23], J[24]).multiplyScalar(.5), sh = V().addVectors(J[11], J[12]).multiplyScalar(.5); rod(LIMBS.length, hip, sh, .11, .09); tmpQ.setFromUnitVectors(UP, tmpV.subVectors(sh, hip).normalize()); BODY.forEach(([u, x, y, z], i) => b.setMatrixAt(KNOBS.length + 2 + i, tmpM.compose(tmpV.copy(hip).lerp(sh, u), tmpQ, tmpS.set(x, y, z))));
    tmpQ.identity(); KNOBS.forEach(([j, r], i) => b.setMatrixAt(i, tmpM.compose(j === 0 ? tmpV.copy(J[0]).add(tmpW.set(0, .05, .05)) : J[j], tmpQ, tmpS.set(r, j === 0 ? r * 1.15 : r, r))));
    [27, 28].forEach((j, i) => b.setMatrixAt(KNOBS.length + i, tmpM.compose(tmpV.copy(J[j]).add(tmpW.set(0, -.03, -.07)), tmpQ, tmpS.set(.055, .05, .13))));
    c.instanceMatrix.needsUpdate = b.instanceMatrix.needsUpdate = true;
  }
}

// ---------- Himmel, Deko ----------
function sky(top, mid, bot, fogN = 25, fogF = 90, fogCol = mid){
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new T.Color(top) }, b: { value: new T.Color(mid) }, c: { value: new T.Color(bot) } }, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 a, b, c; varying vec3 p; void main(){ float y = normalize(p).y; vec3 k = y > 0. ? mix(b, a, pow(min(1., y * 1.7), .7)) : mix(b, c, min(1., -y * 4.)); gl_FragColor = vec4(k, 1.);\n#include <colorspace_fragment>\n }' });
  m.userData.own = true; const o = new T.Mesh(geo.ball, m); o.scale.setScalar(180); o.renderOrder = -10; o.frustumCulled = false; G.root.add(o); G.scene.fog = new T.Fog(fogCol, fogN, fogF); return o;
}
function light(sun = '#fff2d9', si = 2.6, hemiA = '#cfe6ff', hemiB = '#7a8a55', hi = 1.15, pos = [5, 11, 6]){ G.sun.color.set(sun); G.sun.intensity = si * .92; G.sun.position.set(...pos); G.hemi.color.set(hemiA); G.hemi.groundColor.set(hemiB); G.hemi.intensity = hi * .85; }
export function floor(col, w = 200, d = 200, z = -60, o){ const f = mesh('plane', mat(col, { r: .95, ...o }), 0, 0, z, w, d, 1); f.rotation.x = -Math.PI / 2; f.castShadow = false; return f; }
function many(g, material, n, fn){ const m = new T.InstancedMesh(geo[g], material, n), d = new T.Object3D(); for (let i = 0; i < n; i++){ d.position.set(0, 0, 0); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); const c = fn(d, i); d.updateMatrix(); m.setMatrixAt(i, d.matrix); if (c) m.setColorAt(i, new T.Color(c)); } m.castShadow = false; G.root.add(m); return m; }
export function clouds(n = 9, y = 16, col = '#ffffff'){ return many('low', mat(col, { r: 1, flat: true, e: col, ei: .25 }), n * 4, (d, i) => { const k = Math.floor(i / 4), s = 2 + noise(k) * 2.4; d.position.set((noise(k * 3) - .5) * 100 + (i % 4 - 1.5) * s * .9, y + noise(k * 7) * 10 + (i % 2) * s * .25, -35 - noise(k * 5) * 45); d.scale.set(s, s * .62, s * .8); }); }
// mehrere Teile zu einer Geometrie mit Farben verschmelzen: eine Palme = ein Zeichenaufruf
export function merge(parts){ const P = [], N = [], C = [], d = new T.Object3D(), c = new T.Color(), nm = new T.Matrix3(); for (const [g, col, pos, scl, rot = [0, 0, 0]] of parts){ d.position.set(...pos); d.scale.set(...scl); d.rotation.set(...rot); d.updateMatrix(); const q = (geo[g].index ? geo[g].toNonIndexed() : geo[g].clone()).applyMatrix4(d.matrix); P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); c.set(col); for (let i = 0; i < q.attributes.position.count; i++) C.push(c.r, c.g, c.b); } const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); o.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return o; }
let palmG; const vcol = new T.MeshStandardMaterial({ vertexColors: true, roughness: .75 });
export function palm(x, z, s = 1){
  if (!palmG){ const l = []; for (let i = 0; i < 5; i++) l.push(['trunk', '#a9743f', [Math.sin(i * .4) * .25, i * .62 + .3, 0], [.13 - i * .012, .68, .13 - i * .012]]); for (let i = 0; i < 7; i++){ const a = i / 7 * TAU; l.push(['leaf', i % 2 ? '#2fae5a' : '#46c86b', [.3 + Math.cos(a) * .8, 3.08, Math.sin(a) * .8], [.95, .06, .24], [0, -a, -.38]]); } for (let i = 0; i < 3; i++) l.push(['fanh', '#7a4a24', [.3 + Math.cos(i * 2.1) * .15, 2.98, Math.sin(i * 2.1) * .15], [.11, .11, .11]]); palmG = merge(l); }
  const o = mesh(palmG, vcol, x, 0, z, s); o.rotation.y = x * 3; return o;
}
export function crowd(n, place){
  const cols = ['#ff4a5e', '#ffd500', '#1ea7ff', '#ffffff', '#35d07f', '#ff8a1e', '#b06bff'], b = many('fan', mat('#ffffff', { r: .8 }), n, (d, i) => { place(d, i); d.scale.set(.2, .24, .2); return cols[Math.floor(noise(i * 1.7) * 7)]; }), h = many('fanh', mat('#ffffff', { r: .7 }), n, (d, i) => { place(d, i); d.position.y += .5; d.scale.setScalar(.17); return ['#ffd9b8', '#c98d5f', '#8a5a3a', '#f2c39b'][i % 4]; });
  G.fans.push({ b, h, base: b.instanceMatrix.array.slice(), hb: h.instanceMatrix.array.slice(), n });
}
const stand = (z, rows, cols, w, y0 = 1.4) => crowd(rows * cols, (d, i) => { const r = Math.floor(i / cols), c = i % cols; d.position.set((c / (cols - 1) - .5) * w + (r % 2) * .3, y0 + r * .72, z - r * .9); });
export function mountains(col, snowCol, z = -80, n = 9, h = 26){ for (let i = 0; i < n; i++){ const x = (i / (n - 1) - .5) * 170, s = h * (.6 + noise(i + 3) * .7); mesh('cone', mat(col, { flat: true, r: 1 }), x, s / 2 - 2, z - noise(i) * 16, s * .95, s, s * .95).castShadow = false; if (snowCol) mesh('cone', mat(snowCol, { flat: true, r: 1 }), x, s - 2 - s * .16, z - noise(i) * 16, s * .315, s * .33, s * .315).castShadow = false; } }

export const Worlds = {
  island(){
    sky('#1c7be8', '#9fdcff', '#58c5e8', 40, 150); light(); const sea = floor('#19b4d8', 400, 300, -120, { r: .18, m: .1 }); sea.position.y = -.25; mesh('cyl', mat('#f4dfa6', { r: 1 }), 0, -.2, -3, 15, .4, 11); mesh('cyl', mat('#6fcf5d', { r: 1 }), 0, -.14, -1, 11, .32, 8).castShadow = false;
    for (const [x, z, s] of [[-6.5, -7, 1.2], [7.2, -6, 1.35], [-9, -3, 1.1], [9.6, -9, 1], [-12, -10, 1.2]]) palm(x, z, s); for (const [x, z, s] of [[-34, -62, 13], [30, -75, 18], [2, -100, 15]]){ mesh('hill', mat('#4fb85a', { flat: true, r: 1 }), x, -.6, z, s, s * .62, s * .8); mesh('hill', mat('#f0dca4', { r: 1 }), x, -.6, z, s * 1.25, s * .09, s); } clouds();
    for (let i = 0; i < 3; i++){ const b = group(-20 + i * 19, 0, -40 - i * 9); mesh('box', '#ffffff', 0, .5, 0, 3, .8, 1.2, b); const m = mesh('cone', ['#ff4a5e', '#ffd500', '#1ea7ff'][i], .2, 3, 0, 1.6, 4, .1, b); m.rotation.y = .4; G.tick.push(t => { b.position.y = Math.sin(t + i) * .15; b.rotation.z = Math.sin(t * .8 + i) * .04; }); }
  },
  stadium(grass = '#3fb54e'){
    sky('#0d1f66', '#4f7be8', '#2b4aa8', 40, 120); light('#fff', 2.7, '#dbe6ff', '#3f7a46', 1.2, [4, 12, 7]); floor(grass, 60, 60, -20); for (let i = 0; i < 8; i += 2){ const s = mesh('plane', mat('#ffffff', { basic: true, a: .06 }), 0, .01, -1 - i * 2.2, 40, 2.2, 1); s.rotation.x = -Math.PI / 2; s.castShadow = false; }
    mesh('box', '#e8ecff', 0, .5, -16.2, 44, 1, .3); for (let i = 0; i < 6; i++){ const s = sign(i % 2 ? '⚡ FITTGAME' : 'SCHNELLER · HÖHER', i % 2 ? '#ffd500' : '#fff', ['#ff2e63', '#3a2bd0', '#0d9b7a'][i % 3], 6.6, .85); s.position.set((i - 2.5) * 7, .5, -16); G.root.add(s); }
    for (let r = 0; r < 7; r++) mesh('box', '#4a55a8', 0, .7 + r * .72, -17.6 - r * .9, 46, .7, .9).castShadow = false; stand(-17.6, 7, 46, 42); for (const x of [-20, 20]){ mesh('cyl', '#c9d0ea', x, 6, -20, .25, 12, .25); mesh('box', mat('#ffffff', { e: true, ei: 1.5 }), x, 12.4, -19.8, 3.4, 1.5, .3); }
  },
  hall(){
    sky('#2b1650', '#7a3fb0', '#2b1650', 30, 90); light('#fff1df', 2.5, '#e8d8ff', '#a86a3a', 1.1, [3, 11, 7]); floor('#d99a55', 30, 40, -12, { r: .28 }); for (let i = -9; i < 10; i++){ const l = mesh('plane', mat('#8a5326', { basic: true, a: .35 }), i * 1.1, .006, -10, .03, 36, 1); l.rotation.x = -Math.PI / 2; } mesh('box', '#5b3a9a', 0, 5, -13.5, 32, 12, .4); for (let r = 0; r < 4; r++) mesh('box', '#7a55c0', 0, .4 + r * .7, -10.6 - r * .75, 26, .7, .8); stand(-10.6, 4, 34, 24, .95); for (let i = 0; i < 6; i++) mesh('box', mat(i % 2 ? '#ffd500' : '#ff6bd6', { e: true, ei: 1 }), (i - 2.5) * 4.6, 7.6, -13.2, 3.4, .28, .1);
  },
  dojo(){
    sky('#3a1466', '#ff7a5c', '#5a1f4a', 25, 85, '#e0705c'); light('#ffc48a', 2.9, '#ffb3c8', '#5a2a4a', 1.15, [-6, 7, 3]); floor('#6b3f2a', 14, 14, -4, { r: .5 }); for (let i = -6; i < 7; i++){ const l = mesh('plane', mat('#3a1f16', { basic: true, a: .5 }), i, .006, -4, .03, 14, 1); l.rotation.x = -Math.PI / 2; } const s = mesh('ball', mat('#ffe2a8', { basic: true, fog: false }), 0, 15, -95, 17); s.castShadow = false;
    mountains('#5b2a6e', null, -70, 9, 24); for (const x of [-3.6, 3.6]) mesh('cyl', '#d6314a', x, 2.6, -8.5, .24, 5.2, .24); mesh('box', '#d6314a', 0, 5.2, -8.5, 9.6, .34, .5); mesh('box', '#2b1330', 0, 5.6, -8.5, 10.8, .26, .7); mesh('box', '#d6314a', 0, 4.4, -8.5, 7.6, .24, .3);
    for (let i = 0; i < 16; i++){ const x = (i % 2 ? 1 : -1) * (5 + noise(i) * 5), z = -3 - noise(i * 3) * 9; for (let k = 0; k < 5; k++) mesh('cyl', k % 2 ? '#4f9d4a' : '#5fb558', x, .6 + k * 1.2, z, .09, 1.16, .09); } for (const x of [-4.6, 4.6]) { const l = mesh('ball', mat('#ff5a3c', { e: true, ei: 1.1 }), x, 3.6, -7, .42, .5, .42); G.tick.push(t => l.position.x = x + Math.sin(t * 1.2 + x) * .08); }
    many('plane', mat('#ffb7d5', { basic: true, two: true }), 60, (d, i) => { d.position.set((noise(i) - .5) * 16, noise(i * 2) * 7, -2 - noise(i * 3) * 9); d.rotation.set(i, i * 2, 0); d.scale.setScalar(.08); }).userData.petals = true;
  },
  space(){
    sky('#05031a', '#2a1060', '#0a0528', 60, 200, '#1a0c45'); light('#cfd8ff', 2.4, '#8a7bff', '#ff5aa8', 1, [-6, 9, 8]); many('box', mat('#ffffff', { basic: true, fog: false }), 420, (d, i) => { const a = noise(i) * TAU, b = noise(i * 2) * 1.5 - .3; d.position.set(Math.cos(a) * 120, b * 90, -Math.abs(Math.sin(a)) * 120 - 10); d.scale.setScalar(.12 + noise(i * 5) * .4); }); mesh('ball', '#ff9d5c', -34, 20, -95, 12); const r = mesh('ring', mat('#ffd9a0', { basic: true, a: .8, two: true }), -34, 20, -95, 19, 19, 1); r.rotation.set(1.2, .3, 0); mesh('ball', '#5ad1ff', 38, -6, -110, 16);
  },
  neon(){
    sky('#05010f', '#2a0a55', '#0a0420', 12, 60, '#1d0840'); light('#d9c8ff', 1.5, '#a58bff', '#ff3ea5', 1.1); floor('#0c0522', 60, 120, -40, { r: .15, m: .4 }); G.neon = []; for (let i = 0; i < 26; i++){ const m = new T.MeshBasicMaterial({ color: i % 2 ? '#ff2ea6' : '#22d3ff' }); m.userData.own = true; const f = new T.Group(); for (const [x, y, w, h] of [[-4, 3, .07, 6], [4, 3, .07, 6], [0, 6, 8, .07], [0, .02, 8, .04]]) mesh('box', m, x, y, 0, w, h, .07, f).castShadow = false; f.position.z = -2 - i * 2.4; G.root.add(f); G.neon.push(f); }
  },
  snow(){ sky('#2f7fe0', '#cfeaff', '#ffffff', 25, 95); light('#fff6e6', 2.5, '#dff0ff', '#b8cfe8', 1.3); floor('#f3f9ff', 200, 200, -60, { r: .9 }); mountains('#7f9fc9', '#ffffff', -85, 10, 34); clouds(6, 20); G.flakes = many('low', mat('#ffffff', { basic: true }), 130, (d, i) => { d.position.set((noise(i) - .5) * 14, noise(i * 2) * 7, 1.5 - noise(i * 3) * 14); d.scale.setScalar(.014 + noise(i) * .022); }); },
  jungle(){ sky('#1f8ad0', '#bdf0d0', '#2f8a5a', 16, 62, '#a8e0b8'); light('#ffeec2', 2.7, '#d6ffe0', '#3f6a30', 1.15); },
  sea(){ sky('#0a4a8a', '#1fa3c9', '#06365f', 5, 32, '#1583b0'); light('#c8f4ff', 2, '#9fe8ff', '#1a4a6a', 1.4); const f = floor('#d9c48a', 60, 40, -14, { r: 1 }); f.position.y = -.02; many('cone', mat('#ff6b8a', { flat: true }), 30, (d, i) => { d.position.set((noise(i) - .5) * 24, .4, -4 - noise(i * 2) * 14); d.scale.set(.3 + noise(i), 1 + noise(i * 3) * 1.6, .3 + noise(i)); return ['#ff6b8a', '#ffb13d', '#b06bff', '#35d07f'][i % 4]; }); }
};

// ---------- Engine ----------
export const G = {
  on: false, scene: null, camera: null, root: null, tick: [], fans: [], excite: 0, ts: 1, slow: 0, kick: 0, fovK: 0, t: 0, gh: [], cam: {}, follow: null, V,
  init(canvas){
    if (this.r) return; const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = .98; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; this.q = Math.min(devicePixelRatio || 1, 2);
    this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(60, 1, .05, 400); this.hemi = new T.HemisphereLight(); this.sun = new T.DirectionalLight(); this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024); Object.assign(this.sun.shadow.camera, { left: -7, right: 7, top: 6, bottom: -9, near: 1, far: 40 }); this.sun.shadow.bias = -.0008; this.sun.shadow.normalBias = .03; this.sun.target.position.set(0, 0, -4); this.scene.add(this.hemi, this.sun, this.sun.target);
    // weiche Studio-Spiegelungen für den glänzenden Spielzeug-Look
    const es = new T.Scene(); es.add(new T.Mesh(geo.ball, new T.MeshBasicMaterial({ color: '#8fa6cc', side: T.BackSide }))); es.children[0].scale.setScalar(20); for (const [x, y, z, s, c] of [[0, 12, 2, 6, '#ffffff'], [-9, 5, 6, 3.4, '#fff3d6'], [9, 3, -4, 3, '#d6e6ff'], [0, -14, 0, 9, '#6f7a68']]){ const b = new T.Mesh(geo.box, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(y > 0 ? 3 : 1) })); b.position.set(x, y, z); b.scale.set(s * 1.6, .5, s); es.add(b); } const pm = new T.PMREMGenerator(r); this.scene.environment = pm.fromScene(es, .04).texture; this.scene.environmentIntensity = .3; pm.dispose();
    this.pm = new T.InstancedMesh(geo.low, new T.MeshBasicMaterial(), 320); this.pm.frustumCulled = false; this.parts = Array.from({ length: 320 }, () => ({ l: 0, p: V(), v: V(), s: 0 })); this.pi = 0; for (let i = 0; i < 320; i++){ this.pm.setColorAt(i, new T.Color('#fff')); this.pm.setMatrixAt(i, tmpM.makeScale(0, 0, 0)); } this.scene.add(this.pm);
    this.size();
  },
  size(){ if (!this.r) return; this.r.setPixelRatio(this.q); this.r.setSize(E.W, E.H, false); this.camera.aspect = E.W / E.H; },
  // Spielwelt aufbauen
  enter(game){ this.game = game;
    this.leave(); this.on = true; this.root = new T.Group(); this.scene.add(this.root); this.cam = { y: 2.12, look: [0, 1.25, -5], w: 2.15, h: 2.15, par: 1, ...(game.cam || {}) }; this.cam.look = [...this.cam.look]; this.n = Players.n; this.space = game.space ?? (this.n > 2 ? 1.45 : 1.75); this.gain = game.gain ?? 1; this.ts = 1; this.slow = 0; this.t = 0; this.excite = .2; this.follow = null; this.tilt = 0; this.ez = []; this.camP = null; this.fin = false;
    this.gh = Players.active.map(p => { const g = new Ghost(p.skin); this.root.add(g.g); p.flow = 0; p.g = { ghost: g, J: {}, x: 0, sx: this.sx(p), vis: 1, off: V(), ph: .93 }; const w = pose3('rest'); for (const i in w) p.g.J[i] = V(w[i].x + p.g.sx, w[i].y + .93, w[i].z); return g; });
    (Worlds[game.world] || Worlds.island).call(Worlds, game.worldArg); game.build?.(); this.size(); this.step(0.016);
  },
  leave(){ if (!this.root) return; this.scene.remove(this.root); this.root.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.material?.userData?.own){ o.material.map?.dispose(); o.material.dispose(); } if (o.geometry?.userData?.own) o.geometry.dispose(); }); this.root = null; this.on = false; this.game = null; this.camP = this.camL = null; this.roll = 0; this.tick = []; this.fans = []; this.neon = this.flakes = null; this.parts.forEach((p, i) => { p.l = 0; this.pm.setMatrixAt(i, tmpM.makeScale(0, 0, 0)); }); this.pm.instanceMatrix.needsUpdate = true; },
  sx(p){ return (p.slot - (Players.n - 1) / 2) * this.space; },
  // echte Bewegung → Avatar: Gelenke in Weltkoordinaten, leicht vorausberechnet gegen Verzögerung
  step(dt){
    const k = 1 - Math.exp(-dt * 26);
    for (const p of Players.active){ const g = p.g; if (!g) continue; const seen = p.seen, w = seen ? p.w : pose3('rest'); g.vis = lerp(g.vis, seen ? 1 : .25, k * .4);
      const low = Math.min(w[27].y, w[28].y), ph = seen && p.legs ? clamp(-low, .35, 1.02) + .07 : .93; g.ph = lerp(g.ph, ph, k); const jump = seen ? clamp(p.rise, 0, 1) * .75 : 0, x = g.sx + (seen ? clamp(p.shift * .5 * this.gain, -2.2, 2.2) : 0); g.x = lerp(g.x, x, k);
      const drop = seen && !p.legs ? clamp(p.drop, 0, .8) * .5 : 0; g.jump = lerp(g.jump || 0, jump, k);
      for (const i in g.J){ const q = w[i], v = p.wv[i], ex = seen && (i == 15 || i == 16 || i == 27 || i == 28) ? Math.min(.025 + clamp(performance.now() / 1000 - p.lastT, 0, .045) * .7, .12 / (Math.hypot(v.x, v.y) + .01)) : 0, t = g.J[i]; tmpV.set(q.x + v.x * ex, q.y + v.y * ex, q.z); if (this.tilt){ const c = Math.cos(this.tilt), s = Math.sin(this.tilt), y = tmpV.y, z = tmpV.z; tmpV.y = y * c - z * s; tmpV.z = y * s + z * c; } t.x = lerp(t.x, tmpV.x + g.x + g.off.x, i < 23 && i > 12 ? k : k * .9); t.y = lerp(t.y, tmpV.y + g.ph + g.jump - drop + g.off.y, k); t.z = lerp(t.z, tmpV.z + g.off.z, k * .8); }
      g.ghost.u.alpha.value = g.vis * .92; p.flow = clamp(p.combo >= 5 || (Players.n === 1 && E.S.combo >= 5) ? (p.flow || 0) + dt * 3 : (p.flow || 0) - dt * 4, 0, 1); g.ghost.u.glow.value = p.flow * (.7 + Math.sin(this.t * 9) * .3); g.ghost.g.visible = !(this.follow && this.camP && this.camP.z < 1.7); g.ghost.update(g.J); }
  },
  frame(dt, game){
    if (!this.on) return; const real = dt; if (this.slow > 0){ this.slow -= dt; this.ts = lerp(this.ts, .22, .35); } else this.ts = lerp(this.ts, 1, .12); dt *= this.ts; this.t += dt;
    this.step(real); if (game) game.update(dt); for (const f of this.tick) f(this.t, dt);
    // Publikum
    this.excite = Math.max(.12, this.excite - real * .35); for (const f of this.fans){ const A = f.b.instanceMatrix.array, B = f.h.instanceMatrix.array; for (let i = 0; i < f.n; i++){ const o = Math.abs(Math.sin(this.t * (5 + i % 4) + i * 1.7)) * .5 * Math.min(1.2, this.excite); A[i * 16 + 13] = f.base[i * 16 + 13] + o; B[i * 16 + 13] = f.hb[i * 16 + 13] + o; } f.b.instanceMatrix.needsUpdate = f.h.instanceMatrix.needsUpdate = true; }
    if (this.flakes){ const A = this.flakes.instanceMatrix.array; for (let i = 0; i < A.length; i += 16){ A[i + 13] -= dt * .8; A[i + 14] += dt * (this.wind || 1); if (A[i + 13] < 0) A[i + 13] += 7; if (A[i + 14] > 2) A[i + 14] -= 14; } this.flakes.instanceMatrix.needsUpdate = true; }
    // Partikel
    this.parts.forEach((p, i) => { if (p.l <= 0) return; p.l -= dt; p.v.y -= dt * p.g; p.p.addScaledVector(p.v, dt); const s = p.s * clamp(p.l * 3, 0, 1); this.pm.setMatrixAt(i, tmpM.makeScale(s, s, s).setPosition(p.p)); }); this.pm.instanceMatrix.needsUpdate = true;
    this.view(real); this.r.render(this.scene, this.camera); this.adapt(real);
  },
  // Ich-Kamera: steht direkt hinter deinem Kopf und geht mit dir mit
  view(dt){
    const c = this.cam, a = E.W / E.H, cm = this.camera, n = Players.n, fov = a < 1 ? 74 : 58, th = Math.tan(fov * Math.PI / 360), d = c.d ?? Math.max(c.h / 2 / th, (c.w + this.space * (n - 1)) / 2 / th / a), ps = Players.active.filter(p => p.g);
    const hx = ps.reduce((s, p) => s + p.g.J[0].x - p.g.sx, 0) / ps.length, hy = ps.reduce((s, p) => s + p.g.J[0].y - 1.68, 0) / ps.length, par = c.par / Math.sqrt(n); let tx = hx * .8 * par, ty = c.y + clamp(hy, -.9, .6) * .55 * par, tz = d, lx = c.look[0] + hx * .35 * par, ly = c.look[1], lz = c.look[2];
    if (this.follow){ const f = this.follow; tx = f.pos.x; ty = f.pos.y; tz = f.pos.z; lx = f.look.x; ly = f.look.y; lz = f.look.z; }
    const k = this.camP ? 1 - Math.exp(-dt * (this.follow ? 5 : 9)) : 1; this.camP ||= V(tx, ty, tz); this.camL ||= V(lx, ly, lz); if (k === 1) this.camL.set(lx, ly, lz); this.camP.lerp(tmpV.set(tx, ty, tz), k); this.camL.lerp(tmpV.set(lx, ly, lz), k);
    this.kick = Math.max(0, this.kick - dt * 2.6); this.fovK = lerp(this.fovK, 0, 1 - Math.exp(-dt * 6)); const s = this.kick * this.kick * .22; cm.position.copy(this.camP).add(tmpV.set(rand(-s, s), rand(-s, s), rand(-s, s) * .5)); cm.lookAt(this.camL); cm.rotateZ(this.roll || 0); cm.fov = fov + this.fovK; cm.updateProjectionMatrix();
  },
  // wird es auf dem Gerät zu langsam, sinkt die Auflösung statt der Bildrate
  adapt(dt){ this.ft = lerp(this.ft ?? .016, dt, .03); this.ac = (this.ac || 0) + dt; if (this.ac < 3) return; this.ac = 0; if (this.ft > .03 && this.q > .8){ this.q *= .8; this.size(); } else if (this.ft > .036 && this.r.shadowMap.enabled && this.q <= .8){ this.sun.castShadow = false; } },
  // ---------- Spielgefühl ----------
  slowmo(s = .45){ this.slow = Math.max(this.slow, s); }, bump(k = .6){ this.kick = Math.min(1.4, this.kick + k); }, zoom(f = -8){ this.fovK += f; },
  puff(p, col, n = 14, sp = 3, size = .045, g = 6){ const c = new T.Color(); for (let i = 0; i < n; i++){ const q = this.parts[this.pi = (this.pi + 1) % 320]; q.l = rand(.4, .95); q.p.copy(p); q.v.set(rand(-1, 1), rand(-.5, 1.2), rand(-1, 1)).normalize().multiplyScalar(sp * rand(.4, 1)); q.s = size * rand(.6, 1.5); q.g = g; this.pm.setColorAt(this.pi, c.set(Array.isArray(col) ? pick(col) : col)); } this.pm.instanceColor.needsUpdate = true; },
  confetti(n = 70){ for (let i = 0; i < n; i++) this.puff(tmpW.set(rand(-3, 3), rand(3, 4.5), rand(-5, -1)), pick(['#ffd500', '#ff4a5e', '#1ea7ff', '#35d07f', '#ff6bd6']), 1, 1.4, .05, 1.6); },
  screen(v){ tmpW.copy(v).project(this.camera); return { x: (tmpW.x * .5 + .5) * E.W, y: (-tmpW.y * .5 + .5) * E.H }; },
  say(v, text, col, size = 36){ const s = this.screen(v); E.say(clamp(s.x, 40, E.W - 40), clamp(s.y, 110, E.H - 60), text, col, size * [1, 1, .85, .7, .6][Players.n]); },
  // Treffer / Fehler mit allem Drum und Dran
  hit(p, v, pts = 1, word, o = {}){
    const f = E.left <= 10 ? 2 : 1, hot = (Players.n === 1 ? E.S.combo : p.combo) >= 5 ? 1 : 0, s = this.screen(v); E.hit(p, s.x, s.y, (pts + hot) * f); this.puff(v, o.col || p.skin.col, o.n ?? 16, o.sp ?? 3.2);
    if (word) this.say(v, word, o.wc || (Players.n > 1 ? p.skin.col : undefined), o.size || (pts >= 3 ? 46 : 34)); this.excite = Math.min(1.3, this.excite + .18 + pts * .08); this.bump(o.bump ?? .22); if (pts >= 3){ E.Audio.cheer(.5); E.haptic('heavy'); } else E.haptic('light');
    if (o.photo || pts >= 4) E.moment(p, o.photo || word || 'Treffer', pts + (o.w || 0));
  },
  miss(p, v, word, minus = 0){ const s = this.screen(v); E.miss(p, s.x, s.y, null, minus); if (word) this.say(v, word, '#ff5468', 30); },
  big(word, col = '#ffd500'){ E.words.push({ text: word, x: E.W / 2, y: E.H * .3, life: 1.1, max: 1.1, rot: -.04, size: Math.min(E.W * 1.5 / word.length, 84), color: col }); },
  // ---------- Abfragen ----------
  hand(p, s){ return p.g.J[s === 'l' ? 15 : 16]; }, speed(p, j){ const v = p.wv[j]; return p.seen ? Math.hypot(v.x, v.y, v.z * .6) : 0; }, vel(p, j){ return p.wv[j]; }, sh(p){ return tmpS.addVectors(p.g.J[11], p.g.J[12]).multiplyScalar(.5).clone(); },
  // berührt ein Körperteil den Punkt? Tiefe zählt nur grob, weil eine einzelne Kamera sie ungenau misst
  touch(p, v, r, js = [15, 16], z = .75){ if (!p.seen) return 0; for (const j of js){ const q = p.g.J[j]; if (Math.hypot(q.x - v.x, q.y - v.y) < r && Math.abs(q.z - v.z) < z) return j; } return 0; },
  // Gegenstand in die Hand geben, in Verlängerung des Unterarms
  hold(o, p, s, lift = 0){ const w = p.g.J[s === 'l' ? 15 : 16], e = p.g.J[s === 'l' ? 13 : 14]; tmpV.subVectors(w, e); tmpV.z -= lift; tmpV.normalize(); o.position.copy(w); o.quaternion.setFromUnitVectors(UP, tmpV); o.visible = p.g.vis > .5; return tmpV; },
  // Handzeiger: von der Kamera durch die Hand in die Welt, auf Tiefe z
  aim(p, s, z = -8, gx = 3.6, gy = 2.6){ const h = p.w[s === 'l' ? 15 : 16], q = p.w[s === 'l' ? 11 : 12]; return V(p.g.sx * .6 + (h.x - q.x * .4) * gx * 1.6, 1.6 + (h.y - q.y * .75) * gy * 1.6, z); },
  arc(from, to, t, g = 9.8){ return V((to.x - from.x) / t, (to.y - from.y) / t + g * t / 2, (to.z - from.z) / t); },
  shot(w, h){ const o = document.createElement('canvas'); o.width = w; o.height = h; const c = this.r.domElement, k = Math.max(w / c.width, h / c.height); o.getContext('2d').drawImage(c, (w - c.width * k) / 2, (h - c.height * k) / 2, c.width * k, c.height * k); return o; }
};
// einfacher Ball mit Schwerkraft
export class Ball { constructor(o, x, y, z, r){ this.o = o; this.p = V(x, y, z); this.v = V(); this.r = r; this.g = 9.8; this.age = 0; } step(dt){ this.age += dt; this.v.y -= this.g * dt; this.p.addScaledVector(this.v, dt); this.o.position.copy(this.p); this.o.rotation.x -= this.v.length() * dt * 2; this.o.rotation.y += dt; } kill(){ this.o.parent?.remove(this.o); this.dead = true; } }
// Roboter-Gegner (Boxer, Torwart, Werfer …)
export function robot(col, x, y, z, s = 1, parent = G.root){
  const g = group(x, y, z, parent), d = '#2b2745', m = {}; m.g = g; m.body = mesh('cap', col, 0, 1.12, 0, .3, .32, .24, g); m.chest = mesh('ball', mat('#ffffff', { e: '#8fe8ff', ei: .9 }), 0, 1.22, .22, .1, .1, .05, g); m.head = group(0, 1.78, 0, g); mesh('box', '#f2f4ff', 0, 0, 0, .46, .38, .38, m.head); mesh('box', d, 0, .01, .185, .38, .24, .04, m.head); m.eyes = [-.09, .09].map(e => mesh('ball', mat('#5cf2ff', { basic: true }), e, .03, .21, .045, .06, .02, m.head)); mesh('cyl', '#c9cde6', 0, .27, 0, .02, .16, .02, m.head); mesh('ball', mat('#ff4a5e', { e: true }), 0, .37, 0, .05, .05, .05, m.head);
  m.hands = [-1, 1].map(k => mesh('ball', '#ffffff', k * .48, 1.15, .15, .13, .13, .13, g)); for (const k of [-1, 1]){ mesh('cyl', d, k * .14, .4, 0, .07, .7, .07, g); mesh('ball', col, k * .14, .08, .05, .13, .09, .19, g); } g.scale.setScalar(s); m.home = m.hands.map(h => h.position.clone()); return m;
}
