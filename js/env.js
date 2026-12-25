// Gemeinsame Umgebung für die Arcade-Spiele (Canvas, Sounds, Effekte). Wird von index.html befüllt.
export const E = {};
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const hyp = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
