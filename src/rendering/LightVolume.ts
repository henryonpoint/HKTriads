import * as THREE from 'three';
import { nextFrame } from '../core/util';
/** A static emitter. `dir` (unit) + `spread` make it one sided; without `dir` it is omnidirectional. */
export interface StaticLight { p: [number, number, number]; c: [number, number, number]; r: number; dir?: [number, number, number]; both?: boolean }
export interface Occluder { x0: number; y0: number; z0: number; x1: number; y1: number; z1: number }
/**
 * Every static emitter in the district (signs, lamps, shop interiors: hundreds of them) is baked at load time into a 3-D grid of
 * first-order spherical harmonics, with occlusion. Materials, characters, rain and fog all sample the same grid, so one cheap fetch
 * lights everything consistently. One texture per colour channel: (L0, L1x, L1y, L1z).
 */
export class LightVolume {
  readonly min = new THREE.Vector3(-28, -0.6, -80); readonly cell = new THREE.Vector3(1.15, 1.35, 1.15);
  readonly n = [74, 20, 140]; readonly size = new THREE.Vector3(); tex: THREE.Data3DTexture[] = []; lum: Float32Array; tint: Float32Array;
  /** parts for mixing daylight: everything at night, the open-air lamps alone, and a white sky of strength 1 */
  private all: Float32Array; private lamps: Float32Array; private sky: Float32Array; private night: { d: Uint16Array; lum: Float32Array; tint: Float32Array }[] = []; private job: { day: number; z: number } | null = null; day = 0;
  private solid: Uint8Array; private sn: number[]; private sc = 0.575; private sy = 0.675;
  constructor() { const [a, b, c] = this.n; this.size.set(a * this.cell.x, b * this.cell.y, c * this.cell.z); this.sn = [a * 2, b * 2, c * 2]; this.solid = new Uint8Array(a * b * c * 8); this.lum = new Float32Array(a * b * c); this.tint = new Float32Array(a * b * c * 3); }
  private mark(o: Occluder) {
    const [nx, ny, nz] = this.sn, { sc, sy, min } = this; const r = (v, m, s, n, up) => Math.max(0, Math.min(n, up ? Math.round((v - m) / s + 0.12) : Math.round((v - m) / s - 0.12)));
    let x0 = r(o.x0, min.x, sc, nx, 0), x1 = r(o.x1, min.x, sc, nx, 1), z0 = r(o.z0, min.z, sc, nz, 0), z1 = r(o.z1, min.z, sc, nz, 1), y0 = r(o.y0, min.y, sy, ny, 0), y1 = r(o.y1, min.y, sy, ny, 1);
    if (x1 <= x0) x1 = x0 + 1; if (z1 <= z0) z1 = z0 + 1; if (y1 <= y0) y1 = y0 + 1;
    for (let z = z0; z < Math.min(z1, nz); z++) for (let y = y0; y < Math.min(y1, ny); y++) this.solid.fill(1, x0 + nx * (y + ny * z), Math.min(x1, nx) + nx * (y + ny * z));
  }
  /** fraction of light that survives between two points (marched through the occupancy grid) */
  private visible(ax, ay, az, bx, by, bz) {
    const { min, sc, sy, sn, solid } = this; let x = (ax - min.x) / sc, y = (ay - min.y) / sy, z = (az - min.z) / sc; const dx = (bx - min.x) / sc - x, dy = (by - min.y) / sy - y, dz = (bz - min.z) / sc - z;
    const L = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)), k = Math.ceil(L * 1.1); if (k < 2) return 1; const ix = dx / k, iy = dy / k, iz = dz / k;
    for (let i = 1; i < k - 1; i++) { x += ix; y += iy; z += iz; if (solid[(x | 0) + sn[0] * ((y | 0) + sn[1] * (z | 0))]) return 0; } return 1;
  }
  async bake(lights: StaticLight[], occ: Occluder[], sky: [number, number, number], progress: (f: number) => void) {
    for (const o of occ) this.mark(o);
    const [nx, ny, nz] = this.n, N = nx * ny * nz, { min, cell } = this, sh = new Float32Array(N * 12), sol = new Uint8Array(N);
    for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { let c = 0; for (let k = 0; k < 8; k++) c += this.solid[x * 2 + (k & 1) + this.sn[0] * (y * 2 + ((k >> 1) & 1) + this.sn[1] * (z * 2 + (k >> 2)))]; sol[x + nx * (y + ny * z)] = c >= 6 ? 1 : 0; }
    const add = (i, wx, wy, wz, r, g, b) => { const j = i * 12; sh[j] += r * 0.25; sh[j + 1] += r * wx * 0.5; sh[j + 2] += r * wy * 0.5; sh[j + 3] += r * wz * 0.5; sh[j + 4] += g * 0.25; sh[j + 5] += g * wx * 0.5; sh[j + 6] += g * wy * 0.5; sh[j + 7] += g * wz * 0.5; sh[j + 8] += b * 0.25; sh[j + 9] += b * wx * 0.5; sh[j + 10] += b * wy * 0.5; sh[j + 11] += b * wz * 0.5; };
    let t0 = performance.now();
    // sky: seven rays through the upper hemisphere
    const rays = [[0, 1, 0]]; for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; rays.push([Math.cos(a) * 0.72, 0.69, Math.sin(a) * 0.72]); }
    for (let z = 0; z < nz; z++) {
      for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
        const i = x + nx * (y + ny * z); if (sol[i]) continue; const px = min.x + (x + 0.5) * cell.x, py = min.y + (y + 0.5) * cell.y, pz = min.z + (z + 0.5) * cell.z;
        for (const r of rays) { const top = min.y + this.size.y - 0.1, L = Math.min((top - py) / r[1], r[0] > 0 ? (min.x + this.size.x - 0.1 - px) / r[0] : r[0] < 0 ? (min.x + 0.1 - px) / r[0] : 1e9, r[2] > 0 ? (min.z + this.size.z - 0.1 - pz) / r[2] : r[2] < 0 ? (min.z + 0.1 - pz) / r[2] : 1e9); if (this.visible(px, py, pz, px + r[0] * L, py + r[1] * L, pz + r[2] * L)) add(i, r[0], r[1], r[2], sky[0] / 7, sky[1] / 7, sky[2] / 7); }
      }
      if (performance.now() - t0 > 40) { progress((z / nz) * 0.35); await nextFrame(); t0 = performance.now(); }
    }
    const skyOnly = new Float32Array(sh.length), street = new Float32Array(sh.length); for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) for (let k = 0; k < 4; k++) skyOnly[i * 12 + c * 4 + k] = sh[i * 12 + k] / sky[0];
    for (let li = 0; li < lights.length; li++) {
      const l = lights[li], [lx, ly, lz] = l.p, open = this.openAt(skyOnly, lx, ly, lz) > 0.045, lo = (v, m, c) => Math.max(0, Math.floor((v - l.r - m) / c)), hi = (v, m, c, n) => Math.min(n - 1, Math.ceil((v + l.r - m) / c));
      for (let z = lo(lz, min.z, cell.z); z <= hi(lz, min.z, cell.z, nz); z++) for (let y = lo(ly, min.y, cell.y); y <= hi(ly, min.y, cell.y, ny); y++) for (let x = lo(lx, min.x, cell.x); x <= hi(lx, min.x, cell.x, nx); x++) {
        const i = x + nx * (y + ny * z); if (sol[i]) continue; const px = min.x + (x + 0.5) * cell.x, py = min.y + (y + 0.5) * cell.y, pz = min.z + (z + 0.5) * cell.z; let dx = lx - px, dy = ly - py, dz = lz - pz; const d2 = dx * dx + dy * dy + dz * dz; if (d2 > l.r * l.r) continue;
        const d = Math.sqrt(d2) + 1e-4; dx /= d; dy /= d; dz /= d; let k = 1; if (l.dir) { k = -(dx * l.dir[0] + dy * l.dir[1] + dz * l.dir[2]); if (l.both) k = Math.abs(k); k = Math.max(0, k * 0.85 + 0.15); if (k <= 0) continue; }
        const w = 1 - (d2 * d2) / (l.r ** 4); k *= (w * w) / (d2 + 0.7); if (k < 1e-4 || !this.visible(px, py, pz, lx, ly, lz)) continue; add(i, dx, dy, dz, l.c[0] * k, l.c[1] * k, l.c[2] * k); if (open) { const j = i * 12; for (let c = 0; c < 3; c++) { const q = l.c[c] * k; street[j + c * 4] += q * 0.25; street[j + c * 4 + 1] += q * dx * 0.5; street[j + c * 4 + 2] += q * dy * 0.5; street[j + c * 4 + 3] += q * dz * 0.5; } }
      }
      if (performance.now() - t0 > 40) { progress(0.35 + (li / lights.length) * 0.6); await nextFrame(); t0 = performance.now(); }
    }
    const solid0 = sol.slice(); const finish = (sh: Float32Array, sol: Uint8Array, share: number) => {
    // one cheap bounce: a blurred, desaturated share of the light comes back from every direction
    const b = new Float32Array(N * 3); for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) b[i * 3 + c] = sh[i * 12 + c * 4];
    const blur = (st, n) => { const out = new Float32Array(b.length); for (let i = 0; i < N; i++) { if (sol[i]) continue; const q = ((i / st) | 0) % n; for (let c = 0; c < 3; c++) { let s = b[i * 3 + c] * 2, w = 2; for (const k of [-2, -1, 1, 2]) { if (q + k < 0 || q + k >= n) continue; const j = i + st * k; if (sol[j] || (Math.abs(k) == 2 && sol[i + st * (k / 2)])) continue; s += b[j * 3 + c]; w++; } out[i * 3 + c] = s / w; } } b.set(out); };
    for (let k = 0; k < 2; k++) { blur(1, nx); blur(nx, ny); blur(nx * ny, nz); }
    for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) sh[i * 12 + c * 4] += b[i * 3 + c] * share;
    // grow into solid cells so trilinear filtering never mixes black into a wall
    for (let pass = 0; pass < 2; pass++) { const s2 = sol.slice(); for (let z = 1; z < nz - 1; z++) for (let y = 0; y < ny; y++) for (let x = 1; x < nx - 1; x++) { const i = x + nx * (y + ny * z); if (!sol[i]) continue; let w = 0; for (const j of [i - 1, i + 1, i - nx * ny, i + nx * ny, y > 0 ? i - nx : -1, y < ny - 1 ? i + nx : -1]) if (j >= 0 && !sol[j]) { for (let c = 0; c < 12; c++) sh[i * 12 + c] += sh[j * 12 + c]; w++; } if (w) { for (let c = 0; c < 12; c++) sh[i * 12 + c] /= w; s2[i] = 0; } } sol.set(s2); } };
    finish(sh, sol, 0.42); await nextFrame(); finish(street, solid0.slice(), 0.42); await nextFrame(); finish(skyOnly, solid0.slice(), 0.75); this.all = sh; this.lamps = street; this.sky = skyOnly;
    for (let i = 0; i < N; i++) { const r = (this.tint[i * 3] = sh[i * 12]), g = (this.tint[i * 3 + 1] = sh[i * 12 + 4]), bb = (this.tint[i * 3 + 2] = sh[i * 12 + 8]); this.lum[i] = r * 0.3 + g * 0.59 + bb * 0.11; }
    for (let c = 0; c < 3; c++) { const d = new Uint16Array(N * 4); for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) d[i * 4 + k] = THREE.DataUtils.toHalfFloat(Math.max(-900, Math.min(900, sh[i * 12 + c * 4 + k]))); const t = new THREE.Data3DTexture(d, nx, ny, nz); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true; this.tex.push(t); this.night.push({ d: d.slice(), lum: this.lum.slice(), tint: this.tint.slice() }); }
    progress(1);
  }
  /** average light at a point (CPU side): drives eye adaptation, AI visibility and footstep acoustics */
  private openAt(s: Float32Array, x: number, y: number, z: number) { const [a, b, c] = this.n, i = Math.floor((x - this.min.x) / this.cell.x), j = Math.floor((y - this.min.y) / this.cell.y), k = Math.floor((z - this.min.z) / this.cell.z); let m = 0; for (let q = -1; q < 2; q++) for (let r = -1; r < 2; r++) { const u = i + q, v = k + r; if (u >= 0 && j >= 0 && v >= 0 && u < a && j < b && v < c) m = Math.max(m, s[(u + a * (j + b * v)) * 12]); } return m; }
  /** Overcast day, 0 (night, exactly as baked) to 1. The grid is mixed a few slices at a time and uploaded when it is whole. */
  setDay(day: number, now = false) { if (day == (this.job?.day ?? this.day)) return; this.job = { day, z: 0 }; if (now) while (this.job) this.mix(this.n[2]); }
  mix(slices = 7) {
    const J = this.job; if (!J) return; const [nx, ny, nz] = this.n, S = nx * ny; if (J.day == 0) { this.night.forEach((n, c) => { (this.tex[c].image.data as unknown as Uint16Array).set(n.d); this.tex[c].needsUpdate = true; }); this.lum.set(this.night[0].lum); this.tint.set(this.night[0].tint); this.day = 0; this.job = null; return; }
    const H = THREE.DataUtils.toHalfFloat, k = J.day, out = 1 - 0.94 * k, inn = 1 - 0.3 * k, W = [1.95 * k, 2.1 * k, 2.3 * k], z1 = Math.min(nz, J.z + slices), D = this.tex.map((t) => t.image.data as unknown as Uint16Array);
    for (let i = J.z * S; i < z1 * S; i++) { for (let c = 0; c < 3; c++) for (let q = 0; q < 4; q++) { const j = i * 12 + c * 4 + q, l = this.lamps[j], v = (this.all[j] - l) * inn + l * out + this.sky[j] * W[c]; D[c][i * 4 + q] = H(Math.max(-900, Math.min(900, v))); if (!q) this.tint[i * 3 + c] = v; } this.lum[i] = this.tint[i * 3] * 0.3 + this.tint[i * 3 + 1] * 0.59 + this.tint[i * 3 + 2] * 0.11; }
    J.z = z1; if (z1 >= nz) { for (const t of this.tex) t.needsUpdate = true; this.day = J.day; this.job = null; }
  }
  at(p: THREE.Vector3, out?: number[]) { const x = Math.floor((p.x - this.min.x) / this.cell.x), y = Math.floor((p.y - this.min.y) / this.cell.y), z = Math.floor((p.z - this.min.z) / this.cell.z), [a, b, c] = this.n; if (x < 0 || y < 0 || z < 0 || x >= a || y >= b || z >= c) return 0.05; const i = x + a * (y + b * z); if (out) for (let k = 0; k < 3; k++) out[k] = this.tint[i * 3 + k]; return this.lum[i]; }
}
