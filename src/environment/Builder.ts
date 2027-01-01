import * as THREE from 'three';
import SIGNS from './signs.json';
import { LAYER } from '../rendering/Materials';
import type { StaticLight, Occluder } from '../rendering/LightVolume';
import { Rng, lin } from '../core/util';
export type Tint = [number, number, number]; export type Kind = 'surf' | 'small' | 'ground' | 'sign' | 'win';
export interface Collider { c: [number, number, number]; h: [number, number, number]; yaw: number; mat: string; cover?: boolean; rx?: number; rz?: number; ghost?: boolean }
interface Buf { pos: number[]; nor: number[]; uv: number[]; a: number[]; b: number[]; idx: number[] }
export interface BoxOpt { lay?: string; tint?: Tint; wet?: number; skip?: string; kind?: 'surf' | 'small' | 'ground'; solid?: boolean | string; occ?: boolean; top?: string; cover?: boolean; uvw?: boolean }
const S: Record<string, number[]> = SIGNS as any; export const signSize = (id: string) => [S[id][4], S[id][5]];
/** Accumulates static geometry into per-chunk merged meshes, and records colliders, light occluders and static lights on the way. */
export class Builder {
  bufs = new Map<string, Buf>(); cols: Collider[] = []; occ: Occluder[] = []; lights: StaticLight[] = []; rng = new Rng(1977); emitters: { p: THREE.Vector3; kind: string }[] = []; steam: THREE.Vector3[] = []; drips: THREE.Vector3[] = []; quads = 0;
  private m = new THREE.Matrix4(); private st: THREE.Matrix4[] = []; private yaw = 0; private ys: number[] = [];
  /** run `f` in a local frame: origin (x,y,z), turned by yaw (0 = local +z faces world +z) */
  at(x: number, y: number, z: number, yaw: number, f: () => void) { this.st.push(this.m.clone()); this.ys.push(this.yaw); this.m.multiply(new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z)); this.yaw += yaw; f(); this.m.copy(this.st.pop()); this.yaw = this.ys.pop(); }
  w(x: number, y: number, z: number) { return new THREE.Vector3(x, y, z).applyMatrix4(this.m); }
  private buf(k: Kind, p: THREE.Vector3): Buf { const key = `${k}|${p.x < -8 ? 0 : p.x < 9 ? 1 : p.x < 31 ? 2 : 3}|${Math.floor((p.z + 80) / 27)}`; let b = this.bufs.get(key); if (!b) this.bufs.set(key, (b = { pos: [], nor: [], uv: [], a: [], b: [], idx: [] })); return b; }
  quad(k: Kind, P: THREE.Vector3[], uv: number[], a: number[], lay = 0) {
    const b = this.buf(k, P[0]), n = P[1].clone().sub(P[0]).cross(P[3].clone().sub(P[0])).normalize(), i = b.pos.length / 3; this.quads++;
    for (let j = 0; j < 4; j++) { b.pos.push(P[j].x, P[j].y, P[j].z); b.nor.push(n.x, n.y, n.z); b.uv.push(uv[j * 2], uv[j * 2 + 1]); b.a.push(...(a.length == 16 ? a.slice(j * 4, j * 4 + 4) : a)); b.b.push(lay); } b.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  /** textured quad in local space, corners counter-clockwise seen from the front; UVs in metres */
  q(a: number[], b: number[], c: number[], d: number[], o: BoxOpt = {}) { const P = [a, b, c, d].map((p) => this.w(p[0], p[1], p[2])), w = P[0].distanceTo(P[1]), h = P[0].distanceTo(P[3]), t = o.tint ?? [1, 1, 1], u = (P[0].x + P[0].z) * 0.713, v = P[0].y; this.quad(o.kind ?? 'surf', P, [u, v, u + w, v, u + w, v + h, u, v + h], [...t, o.wet ?? 1], LAYER[o.lay ?? 'concrete']); }
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, o: BoxOpt = {}) {
    const s = o.skip ?? '', t = o.top ? { ...o, lay: o.top } : o;
    if (!s.includes('f')) this.q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], o); if (!s.includes('b')) this.q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], o);
    if (!s.includes('r')) this.q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], o); if (!s.includes('l')) this.q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], o);
    if (!s.includes('t')) this.q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], t); if (!s.includes('d')) this.q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], o);
    if (o.solid) this.solid(x0, y0, z0, x1, y1, z1, typeof o.solid == 'string' ? o.solid : 'concrete', o.occ ?? true, o.cover);
  }
  cyl(x: number, y0: number, z: number, r: number, h: number, o: BoxOpt = {}, n = 8, r2 = r, cap = true) { for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832; this.q([x + Math.sin(a) * r, y0, z + Math.cos(a) * r], [x + Math.sin(b) * r, y0, z + Math.cos(b) * r], [x + Math.sin(b) * r2, y0 + h, z + Math.cos(b) * r2], [x + Math.sin(a) * r2, y0 + h, z + Math.cos(a) * r2], o); if (cap) this.q([x, y0 + h, z], [x + Math.sin(a) * r2, y0 + h, z + Math.cos(a) * r2], [x + Math.sin(b) * r2, y0 + h, z + Math.cos(b) * r2], [x, y0 + h, z], o); } }
  /** straight tube between two points */
  tube(a: number[], b: number[], r: number, o: BoxOpt = {}, n = 5) { const A = new THREE.Vector3(...(a as [number, number, number])), B = new THREE.Vector3(...(b as [number, number, number])), d = B.clone().sub(A).normalize(), u = new THREE.Vector3(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize(), v = d.clone().cross(u); const P = (p, i) => { const t = (i / n) * 6.2832; return p.clone().addScaledVector(u, Math.cos(t) * r).addScaledVector(v, Math.sin(t) * r).toArray(); }; for (let i = 0; i < n; i++) this.q(P(A, i), P(A, i + 1), P(B, i + 1), P(B, i), o); }
  wire(a: number[], b: number[], sag: number, r = 0.012) { let p = a; for (let i = 1; i <= 6; i++) { const t = i / 6, c = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; this.tube(p, c, r, { lay: 'rubber', tint: [0.25, 0.25, 0.25], kind: 'small' }, 3); p = c; } }
  solid(x0, y0, z0, x1, y1, z1, mat = 'concrete', occ = true, cover = false) { const c = this.w((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), h: [number, number, number] = [Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, Math.abs(z1 - z0) / 2]; this.cols.push({ c: [c.x, c.y, c.z], h, yaw: this.yaw, mat, cover }); if (occ && h[1] > 0.3) { const s = Math.abs(Math.sin(this.yaw)), k = Math.abs(Math.cos(this.yaw)), ex = h[0] * k + h[2] * s, ez = h[0] * s + h[2] * k; this.occ.push({ x0: c.x - ex, x1: c.x + ex, y0: c.y - h[1], y1: c.y + h[1], z0: c.z - ez, z1: c.z + ez }); } }
  light(x, y, z, hex: number | string, power: number, r: number, dir?: [number, number, number], both = false) { const p = this.w(x, y, z), c0 = lin(hex), l = c0[0] * 0.3 + c0[1] * 0.59 + c0[2] * 0.11, c = c0.map((v) => v * 0.66 + l * 0.34), d = dir && new THREE.Vector3(...dir).transformDirection(this.m); this.lights.push({ p: [p.x, p.y, p.z], c: [c[0] * power, c[1] * power, c[2] * power], r, dir: d && [d.x, d.y, d.z], both }); }
  /** emissive plain panel (tubes, bulbs, diffusers): uses the white cell of the sign atlas through a plain tint */
  glow(x0, y0, z0, x1, y1, z1, hex: number | string, em: number) { const c = lin(hex); const o = (a, b, cc, d) => { const P = [a, b, cc, d].map((p) => this.w(p[0], p[1], p[2])), r = S.st1, u = r[0] + r[2] * 0.02, v = 1 - (r[1] + r[3] * 0.08); this.quad('sign', P, [u, v, u, v, u, v, u, v], [em, c[0], c[1], c[2]]); }; o([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); o([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]); o([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); o([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]); o([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]); o([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); }
  /** sign face centred at local x,y facing local +z. em<0 = failing tube */
  face(id: string, x: number, y: number, z: number, w: number, h: number, em: number, flip = false) { const r = S[id], u0 = r[0], u1 = r[0] + r[2], v0 = 1 - r[1] - r[3], v1 = 1 - r[1], s = flip ? -1 : 1; const P = [[-w / 2 * s, -h / 2], [w / 2 * s, -h / 2], [w / 2 * s, h / 2], [-w / 2 * s, h / 2]].map((p) => this.w(x + p[0], y + p[1], z)); this.quad('sign', P, [u0, v0, u1, v0, u1, v1, u0, v1], [em, 1, 1, 1]); }
  win(x0, y0, z, x1, y1, lit: number, seed = this.rng.next()) { const P = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map((p) => this.w(p[0], p[1], z)); this.quad('win', P, [0, 0, 1, 0, 1, 1, 0, 1], [seed, lit, x1 - x0, y1 - y0]); }
  build(mats: Record<Kind, THREE.Material>, scene: THREE.Object3D) {
    for (const [key, b] of this.bufs) { const k = key.split('|')[0] as Kind, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b.nor.map((v) => Math.round(v * 127))), 3, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      if (k == 'win') g.setAttribute('aWin', new THREE.Float32BufferAttribute(b.a, 4)); else if (k == 'sign') { const n = b.a.length / 4, e = new Float32Array(n), c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { e[i] = b.a[i * 4]; c.set(b.a.slice(i * 4 + 1, i * 4 + 4), i * 3); } g.setAttribute('aEm', new THREE.BufferAttribute(e, 1)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); } else { g.setAttribute('aTint', new THREE.Float32BufferAttribute(b.a, 4)); g.setAttribute('aLay', new THREE.Float32BufferAttribute(b.b, 1)); }
      g.setIndex(b.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(b.idx, 1) : new THREE.Uint16BufferAttribute(b.idx, 1)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mats[k]); m.matrixAutoUpdate = false; m.layers.set(k == 'small' ? 1 : k == 'ground' ? 2 : 0); m.name = key; if (k == 'ground') m.renderOrder = 1; scene.add(m); }
    this.bufs.clear();
  }
}
