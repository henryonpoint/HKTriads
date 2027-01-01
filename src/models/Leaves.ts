import * as THREE from 'three';
import { noise, type P3 } from './Sculpt';
import { Rng } from '../core/util';
/** LEVEL 4 foliage: twigs full of drawn leaves on bent cards, cut out of one picture, instead of single flat leaves. Everything is drawn here, nothing is loaded. */
const PI = Math.PI, CELL = 512; let pic: THREE.DataTexture;
type G2 = CanvasRenderingContext2D;
function blade(g: G2, x: number, y: number, a: number, len: number, wid: number, c: [number, number, number], lit: number) {
  const col = (k: number) => `rgb(${c.map((v) => Math.min(255, Math.round(v * k))).join(',')})`; g.save(); g.translate(x, y); g.rotate(a);
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(len * 0.25, s * wid * 0.75, len * 0.65, s * wid * 0.6, len, 0); g.closePath(); g.fillStyle = col(lit * (s < 0 ? 1.12 : 0.84)); g.fill(); }
  if (wid > 5) { g.strokeStyle = col(lit * 1.5); g.lineWidth = Math.max(0.8, wid * 0.06); g.beginPath(); g.moveTo(0, 0); g.lineTo(len * 0.93, 0); g.stroke(); } g.restore();
}
/** four pictures: small dark leaves of a fig, broad jungle leaves, garden shrub, one feather of a palm (stem at the top edge) */
export function leafPicture() {
  if (pic) return pic; const cv = document.createElement('canvas'); cv.width = cv.height = CELL * 2; const g = cv.getContext('2d', { willReadFrequently: true }), r = new Rng(4711);
  const twig = (ox: number, oy: number, n: number, len: number, wid: number, c: [number, number, number]) => { g.save(); g.beginPath(); g.rect(ox + 4, oy + 4, CELL - 8, CELL - 8); g.clip(); const T: [number, number, number][] = []; for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI + r.f(-0.3, 0.3), L = r.f(120, 200); let x = ox + CELL / 2 + r.f(-30, 30), y = oy + CELL / 2 + r.f(-30, 30), b = a; g.strokeStyle = '#4a3c28'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(x, y); for (let q = 0; q < 7; q++) { b += r.f(-0.25, 0.25); x += (Math.cos(b) * L) / 7; y += (Math.sin(b) * L) / 7; g.lineTo(x, y); T.push([x, y, b]); } g.stroke(); }
    for (let i = 0; i < n; i++) { const k = i / n, [x, y, b] = r.pick(T), old = r.chance(0.05), v = r.f(0.85, 1.15); blade(g, x + r.f(-12, 12), y + r.f(-12, 12), b + r.f(-1.3, 1.3), len * r.f(0.7, 1.15), wid * r.f(0.8, 1.15), old ? [170, 150, 60] : [c[0] * v, c[1] * v, c[2]], 0.5 + 0.62 * k); } g.restore(); };
  twig(0, 0, 330, 46, 21, [92, 122, 52]); twig(CELL, 0, 150, 84, 34, [104, 138, 58]); twig(0, CELL, 210, 60, 30, [112, 150, 62]);
  { const ox = CELL * 1.5, oy = CELL + 6, H = CELL - 14; for (let i = 0; i < 50; i++) { const t = i / 50, L = 236 * Math.sin(PI * Math.min(1, t * 0.86 + 0.13)) ** 0.7; for (const s of [-1, 1]) { const a = PI / 2 - s * (1.18 - t * 0.72) + r.f(-0.05, 0.05), v = r.f(0.85, 1.1); blade(g, ox, oy + t * H * 0.93, a, L * r.f(0.86, 1.02), 8.5, [96 * v, 124 * v, 54], 0.72 + 0.35 * r.f(0, 1)); } } g.fillStyle = '#8d9a4e'; g.beginPath(); g.moveTo(ox - 5, oy); g.lineTo(ox + 5, oy); g.lineTo(ox + 0.8, oy + H); g.lineTo(ox - 0.8, oy + H); g.fill(); }
  const S = CELL * 2, d = new Uint8Array(g.getImageData(0, 0, S, S).data.buffer); for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 20) { d[i] = 78; d[i + 1] = 102; d[i + 2] = 44; }
  pic = new THREE.DataTexture(d, S, S); pic.colorSpace = THREE.SRGBColorSpace; pic.generateMipmaps = true; pic.minFilter = THREE.LinearMipmapLinearFilter; pic.magFilter = THREE.LinearFilter; pic.anisotropy = 4; pic.needsUpdate = true; return pic;
}
class Cards {
  p: number[] = []; n: number[] = []; u: number[] = []; t: number[] = []; i: number[] = []; constructor(private cell: number) {}
  v(p: THREE.Vector3, n: THREE.Vector3, x: number, y: number, c: P3, ao: number) { const e = 0.008; this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(((this.cell & 1) + e + x * (1 - 2 * e)) / 2, ((this.cell >> 1) + e + y * (1 - 2 * e)) / 2); this.t.push(...c, ao); return this.p.length / 3 - 1; }
  bake() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('aTint', new THREE.Float32BufferAttribute(this.t, 4)); g.setIndex(this.i); return g; }
}
const V = THREE.Vector3;
/** twigs all over and inside a lumpy ball. Their normals point out of the ball, so that the crown is lit as one body and not as a heap of cards */
function ball(k: Cards, r: Rng, c: P3, R: number, n: number, size: number, flat: number) {
  const C = new V(...c); for (let i = 0; i < n; i++) { const u = 1 - (2 * (i + 0.5)) / n, y = u * 0.92 + 0.08, a = i * 2.39996 + r.f(-0.3, 0.3), q = Math.sqrt(Math.max(0, 1 - y * y)), deep = i % 3 == 0 ? 0.55 : r.f(0.8, 1), L = R * deep * (0.84 + 0.3 * noise(Math.cos(a) * 2 + c[0], y * 2, Math.sin(a) * 2 + c[2])), o = new V(Math.cos(a) * q, y, Math.sin(a) * q), P = new V(o.x * L, o.y * L * flat, o.z * L).add(C);
    const f = o.clone().add(new V(r.f(-0.8, 0.8), r.f(-0.5, 0.9), r.f(-0.8, 0.8))).normalize(), x = new V(r.f(-1, 1), r.f(-0.3, 0.3), r.f(-1, 1)).cross(f).normalize(), w = f.clone().cross(x), s = size * r.f(0.8, 1.2) * 0.5, ao = (deep < 0.6 ? 0.34 : 0.62 + 0.3 * deep) * (0.72 + 0.28 * y), tone = r.f(0.84, 1.16), tint: P3 = [tone * r.f(0.92, 1.1), tone, tone * r.f(0.85, 1.05)], ix: number[] = [];
    for (const [X, Y] of [[-1, -1], [0, -1], [1, -1], [-1, 1], [0, 1], [1, 1]]) { const p = P.clone().addScaledVector(x, X * s).addScaledVector(w, Y * s).addScaledVector(f, X ? -0.22 * s : 0.12 * s), m = p.clone().sub(C); m.y = m.y / flat + R * 0.15; m.normalize().addScaledVector(f, 0.35).normalize(); ix.push(k.v(p, m, X * 0.5 + 0.5, Y * 0.5 + 0.5, tint, ao)); }
    const [A, B, D, E, F, H] = ix; k.i.push(A, B, F, A, F, E, B, D, H, B, H, F); }
}
/** a feather along a curve: two halves that hang from the stem like a roof */
function frond(k: Cards, at: (t: number) => P3, yaw: number, half: number, seg: number, c: P3, hang: number) { const sx = Math.cos(yaw), sz = -Math.sin(yaw); let b: number[] = []; for (let j = 0; j <= seg; j++) { const t = j / seg, p = new V(...at(t)), row: number[] = []; for (const X of [-1, 0, 1]) { const q = p.clone().add(new V(sx * X * half, X ? -half * hang * (0.55 + 0.6 * t) : 0, sz * X * half)), n = new V(sx * X * 0.45 + Math.sin(yaw) * 0.3 * t, 1, sz * X * 0.45 + Math.cos(yaw) * 0.3 * t).normalize(); row.push(k.v(q, n, X * 0.5 + 0.5, t, c, (0.6 + 0.4 * Math.min(1, t * 2.2)) * (X ? 1 : 0.85))); } if (b.length) for (const s of [0, 1]) k.i.push(b[s], b[s + 1], row[s + 1], b[s], row[s + 1], row[s]); b = row; } }
/** the crowns of the trees in Trees.ts for detail stage `l` and variant `k`; same dice, so they sit on the same branches and throw much the same shadow */
export const CROWNS: Record<string, (l: number, k: number, blobs: [P3, number][], fronds: { at: (t: number) => P3; yaw: number; old: boolean }[]) => THREE.BufferGeometry> = {
  palm: (l, _k, _b, F) => { const c = new Cards(3); F.forEach((f, i) => frond(c, f.at, f.yaw, 0.74, [12, 7, 4][l], f.old ? [1.9, 1.25, 0.9] : [0.9 + (i % 4) * 0.07, 1, 0.9], 0.55)); return c.bake(); },
  banyan: (l, k, B) => { const c = new Cards(0), r = new Rng(3100 + k); for (const [p, R] of B) ball(c, r, p, R * 1.06, [84, 46, 20][l], [0.95, 1.25, 1.95][l], 0.62); return c.bake(); },
  jungle: (l, k, B) => { const c = new Cards(1), r = new Rng(3200 + k); for (const [p, R] of B) ball(c, r, p, R * 1.05, [60, 32, 13][l], [1.15, 1.5, 2.3][l], 0.75); return c.bake(); },
  bush: (l, k, B) => { const r = new Rng(3300 + k); if (k == 2) { const c = new Cards(3), n = [17, 13, 9][l]; for (let i = 0; i < n; i++) { const a = i * 2.4, up = r.f(0.7, 1.35), L = r.f(0.8, 1.35), v = r.f(0.85, 1.25); frond(c, (t) => { const f = L * t * Math.cos(up) * (1 + 0.5 * t), h = L * (Math.sin(up) * t - 0.62 * t * t); return [Math.sin(a) * (0.05 + f), 0.08 + h, Math.cos(a) * (0.05 + f)]; }, a, 0.2, [6, 4, 3][l], [v, v, v * 0.9], 0.3); } return c.bake(); } const c = new Cards(2); for (const [p, R] of B) ball(c, r, p, R * 1.05, [46, 26, 12][l], [0.62, 0.8, 1.15][l], 0.75); return c.bake(); },
};
