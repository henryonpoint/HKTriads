import * as THREE from 'three';
import { clamp, smooth } from '../core/util';
type C3 = [number, number, number];
/** lo, hi: what shadows and lamps are multiplied with; a to b: where one turns into the other; lift: added to the blacks; sat, con: colour and contrast; red: how much a pure red may burn; skin: how firmly faces keep their own colour */
interface Look { lo: C3; hi: C3; a: number; b: number; lift: C3; sat: number; con: number; red: number; skin: number }
/** one film stock per kind of place */
const LOOKS: Record<string, Look> = {
  none: { lo: [1, 1, 1], hi: [1, 1, 1], a: 0, b: 1, lift: [0, 0, 0], sat: 1, con: 0, red: 0, skin: 0 },
  /** rain and neon: bottle green shadows, amber lamps */ street: { lo: [0.74, 1.0, 1.1], hi: [1.05, 1.0, 0.93], a: 0.03, b: 0.58, lift: [-0.003, 0.006, 0.014], sat: 1.12, con: 0.3, red: 0.7, skin: 0.55 },
  /** tube light on tiles: green where it is dim, clean white where it is bright */ tube: { lo: [0.74, 1.0, 1.03], hi: [1.0, 1.015, 1.0], a: 0.02, b: 0.5, lift: [-0.003, 0.007, 0.01], sat: 1.04, con: 0.34, red: 0.6, skin: 0.7 },
  /** bulbs over a bowl of noodles: brown shade, honey light */ amber: { lo: [0.9, 0.95, 0.98], hi: [1.06, 1.0, 0.89], a: 0.04, b: 0.6, lift: [0.004, 0.003, 0.004], sat: 1.1, con: 0.26, red: 0.6, skin: 0.55 },
  /** red lacquer and gold: teal in the shade, and a red that keeps its shape */ velvet: { lo: [0.72, 1, 1.12], hi: [1.04, 1.0, 0.88], a: 0.02, b: 0.5, lift: [-0.004, 0.006, 0.014], sat: 0.96, con: 0.3, red: -0.6, skin: 0.75 },
  /** pink paint by the hour: rose light over green shade */ rose: { lo: [0.72, 1.0, 1.02], hi: [1.09, 0.97, 0.95], a: 0.03, b: 0.5, lift: [0, 0.008, 0.012], sat: 1.08, con: 0.28, red: 0.3, skin: 0.6 },
  /** high up and open: steel blue with lamps far away */ roof: { lo: [0.7, 0.95, 1.2], hi: [1.06, 1.0, 0.92], a: 0.04, b: 0.55, lift: [-0.003, 0.003, 0.02], sat: 1.1, con: 0.24, red: 0.4, skin: 0.6 },
  /** sun on concrete: cool shade, warm stone, nothing green about it */ day: { lo: [0.97, 1.0, 1.03], hi: [1.035, 1.005, 0.95], a: 0.06, b: 0.7, lift: [0, 0.002, 0.006], sat: 1.06, con: 0.12, red: 0.2, skin: 0.5 },
};
const ROOM: Record<string, string> = { noodle: 'amber', cafe: 'amber', parlour: 'amber', flat: 'amber', tailor: 'amber', palace: 'velvet', temple: 'velvet', verandah: 'amber', mess: 'tube', works: 'tube', arcade: 'tube', stairs: 'tube', guest: 'rose', club: 'velvet' };
const N = 32, lum = (r: number, g: number, b: number) => r * 0.2126 + g * 0.7152 + b * 0.0722, mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** the whole grade of one look, written into a cube of 32 x 32 x 32 colours that the last pass only has to look up */
function cube(L: Look) {
  const d = new Uint8Array(N * N * N * 4); let o = 0;
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const c: C3 = [x / (N - 1), y / (N - 1), z / (N - 1)], l = lum(...c), t = smooth(L.a, L.b, l), dark = 1 - smooth(0, 0.3, l), mx = Math.max(...c), mn = Math.min(...c), rd = smooth(0.5, 0.85, (c[0] - Math.max(c[1], c[2])) / Math.max(c[0], 0.02));
    let q = c.map((v, i) => v * mix(L.lo[i], L.hi[i], t)) as C3; if (L.red > 0) { const r = [1.12, 0.9, 0.88]; q = q.map((v, i) => mix(v, c[i] * r[i], rd * L.red)) as C3; } else if (L.red < 0) { /* big red surfaces: darker and a little towards brick, so that folds and grain stay visible */ const r = [0.8, 1.15, 1.05]; q = q.map((v, i) => mix(v, c[i] * r[i] + (i ? 0.02 * c[0] : 0), rd * -L.red)) as C3; }
    q = q.map((v, i) => v + L.lift[i] * dark) as C3; const y1 = lum(...q); q = q.map((v) => { v = clamp(mix(y1, v, L.sat)); return mix(v, v * v * (3 - 2 * v), L.con); }) as C3;
    /* faces: an orange of medium strength and medium brightness keeps its hue, and only takes the new brightness */ const ch = mx - mn, hue = ch > 1e-4 && mx == c[0] ? (c[1] - c[2]) / ch : -9, sk = L.skin * smooth(0.02, 0.22, hue) * (1 - smooth(0.62, 0.85, hue)) * smooth(0.12, 0.25, ch / Math.max(mx, 0.01)) * (1 - smooth(0.58, 0.8, ch / Math.max(mx, 0.01))) * smooth(0.08, 0.2, l) * (1 - smooth(0.8, 0.95, l)); if (sk > 0) { const y2 = lum(...q), w = [1.015, 1, 0.975]; q = q.map((v, i) => mix(v, (c[i] * w[i] * y2) / Math.max(l, 0.01), sk)) as C3; }
    for (let i = 0; i < 3; i++) d[o++] = Math.round(clamp(q[i]) * 255); d[o++] = 255;
  }
  const t = new THREE.Data3DTexture(d, N, N, N); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
/** LEVEL 5: colour grading with look-up tables. Every kind of place has a look; walking from one into another fades over, a cut in a film scene switches */
export class Grade {
  a = { value: null as THREE.Data3DTexture }; b = { value: null as THREE.Data3DTexture }; k = { value: 0 }; on = { value: 0 }; name = 'street'; private to = ''; private done = new Map<string, THREE.Data3DTexture>();
  private get(n: string) { let t = this.done.get(n); if (!t) this.done.set(n, (t = cube(LOOKS[n]))); return t; }
  /** which look belongs to a place. `high`: on a roof */
  static pick(room: string | null, day: number, high: boolean) { /* places that are open to the street take the daylight */ const open = !room || room == 'alley' || (day > 0.5 && /^(pier|verandah|cafe|noodle|market|tailor)$/.test(room)); return !open ? ROOM[room] ?? 'tube' : day > 0.5 ? 'day' : high ? 'roof' : 'street'; }
  tick(want: string, dt: number, cut: boolean) {
    if (!this.a.value) { this.a.value = this.b.value = this.get((this.name = want)); } if (this.to) { this.k.value = Math.min(1, this.k.value + dt / 1.1); if (this.k.value < 1 && !cut) return; this.a.value = this.b.value; this.name = this.to; this.to = ''; this.k.value = 0; }
    if (want == this.name) return; if (cut) { this.a.value = this.get((this.name = want)); return; } this.b.value = this.get((this.to = want)); this.k.value = 0;
  }
}
