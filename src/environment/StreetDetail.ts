import * as THREE from 'three';
import { U, leafMaterial, surfaceMaterial } from '../rendering/Materials';
import { at, level, onLevel } from '../rendering/Level';
import { Sculpt, withLods } from '../models/Sculpt';
import { MODELS, type Model } from '../models/Street';
import { leafPicture } from '../models/Leaves';
import type { Prop } from './Builder';
interface Stage { mesh: THREE.Mesh; geo: THREE.InstancedBufferGeometry; mat: Float32Array; tint: Float32Array; im: THREE.InstancedBufferAttribute; it: THREE.InstancedBufferAttribute; n: number }
interface Set { model: Model; items: Prop[]; c: Float32Array; stages: Stage[]; /** first LEVEL that shows it, and the first that does not */ from: number; until: number }
const BAND = 0.14, S = new THREE.Sphere(), M = new THREE.Matrix4(), F = new THREE.Frustum();
/** The modelled props of LEVEL 1. Every kind is drawn with three instanced meshes, one per detail stage; each object moves between them by distance, with a dithered fade. */
export class StreetDetail {
  root = new THREE.Group(); warming = false; private sets: Set[] = []; triangles = 0; count = 0;
  async build(props: Prop[], step: (f: number) => void) {
    const by = new Map<string, Prop[]>(); props.forEach((p) => { const v = MODELS[p.id].variants ?? 1, e = p.m.elements, k = Math.abs(Math.round(e[12] * 7.3 + e[14] * 13.7 + e[13] * 3.1)) % v, key = p.id + '|' + k; by.get(key)?.push(p) ?? by.set(key, [p]); });
    const one = surfaceMaterial(false, true), two = surfaceMaterial(false, true, true), glow = new THREE.ShaderMaterial({ uniforms: { uNight: U.uNight }, vertexShader: `attribute vec4 aInst; attribute mat4 aM; varying vec3 c; void main(){ c=aInst.rgb; gl_Position=projectionMatrix*viewMatrix*aM*vec4(position,1.); }`, fragmentShader: `uniform float uNight; varying vec3 c; void main(){ gl_FragColor=vec4(c*mix(.12,1.,uNight),1.); }` });
    const leaves = leafMaterial(leafPicture()); let i = 0, t = performance.now(); for (const [key, items] of by) { const [id, k] = key.split('|'), model = MODELS[id]; let base: THREE.BufferGeometry; if (model.lods) { const s = new Sculpt(); model.make(s, 0, +k); base = withLods(s.bake(true), model.lods); } else base = stagesOf(model, +k);
      const far = base.userData.lods as [number, number][], n = items.length, last = model.coarse && coarse(model, +k), stages = (last ? [far[0], far[1], last.userData.lods[0] as [number, number]] : far).map((r, l) => this.stage(l == 2 && last ? last : base, r, n, model.glow ? glow : model.two ? two : one, !!model.mirror)); const c = new Float32Array(n * 4); items.forEach((p, j) => { S.copy(base.boundingSphere).applyMatrix4(p.m); c.set([S.center.x, S.center.y, S.center.z, S.radius], j * 4); }); this.sets.push({ model, items, c, stages, from: 0, until: model.fine ? 4 : 9 }); if (model.fine) { const F = model.fine, add = (g: THREE.BufferGeometry, m: THREE.Material) => this.sets.push({ model, items, c, from: 4, until: 9, stages: (g.userData.lods as [number, number][]).map((r) => this.stage(g, r, n, m, !!model.mirror)) }); if (F.wood) add(stagesOf({ ...model, make: F.wood }, +k), two); add(joined([0, 1, 2].map((l) => F.leaves(l, +k, new Sculpt()))), leaves); } this.triangles += (far[0][1] / 3) * n; this.count += n; i++; if (performance.now() - t > 40) { step(i / by.size); await new Promise((r) => setTimeout(r)); t = performance.now(); } }
    this.root.name = 'street detail'; const show = () => { this.root.visible = at(1); }; onLevel(show); show(); return this;
  }
  /** the meshes of the middle stage: good enough for a shadow */ middle() { return this.sets.filter((s) => !s.from).map((s) => s.stages[1].mesh as THREE.Object3D); }
  private stage(base: THREE.BufferGeometry, r: [number, number], n: number, mat: THREE.Material, mirror: boolean): Stage {
    const geo = new THREE.InstancedBufferGeometry(); for (const k of Object.keys(base.attributes)) geo.setAttribute(k, base.attributes[k]); geo.setIndex(base.index); geo.setDrawRange(...r); geo.instanceCount = 0; const mm = new Float32Array(n * 16), tt = new Float32Array(n * 4), im = new THREE.InstancedBufferAttribute(mm, 16), it = new THREE.InstancedBufferAttribute(tt, 4); im.setUsage(THREE.DynamicDrawUsage); it.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aM', im); geo.setAttribute('aInst', it);
    const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.layers.set(mirror ? 0 : 1); this.root.add(mesh); return { mesh, geo, mat: mm, tint: tt, im, it, n: 0 };
  }
  /** sort every object into its detail stage. `all` puts everything in every stage once, so that nothing is uploaded during play */
  update(cam: THREE.PerspectiveCamera, all = this.warming) {
    if (!this.root.visible) return; F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const e = cam.matrixWorld.elements, x = e[12], y = e[13], z = e[14], zoom = Math.tan((cam.fov * Math.PI) / 360) / 0.52;
    const now = level(); for (const s of this.sets) { for (const g of s.stages) g.n = 0; if (!all && (now < s.from || now >= s.until)) { for (const g of s.stages) g.mesh.visible = false; continue; } const c = s.c, far = s.model.far, put = (g: Stage, j: number, f: number) => { const p = s.items[j], o = g.n++; g.mat.set(p.m.elements, o * 16); g.tint[o * 4] = p.c[0]; g.tint[o * 4 + 1] = p.c[1]; g.tint[o * 4 + 2] = p.c[2]; g.tint[o * 4 + 3] = f; };
      for (let j = 0; j < s.items.length; j++) { const q = j * 4; if (all) { for (const g of s.stages) put(g, j, 1); continue; } const R = c[q + 3]; S.center.set(c[q], c[q + 1], c[q + 2]); S.radius = R; if (!s.model.mirror && !F.intersectsSphere(S)) continue; const d = Math.max(0, Math.hypot(c[q] - x, c[q + 1] - y, c[q + 2] - z) - R * 0.5) * zoom; if (d > far[2]) continue;
        let k = d < far[0] ? 0 : d < far[1] ? 1 : 2; const edge = far[k], a = edge * (1 - BAND); if (d > a) { const f = (d - a) / (edge - a); if (k < 2) { put(s.stages[k], j, f > 0.999 ? -0.999 : -Math.max(f, 0.001)); put(s.stages[k + 1], j, Math.min(0.999, Math.max(f, 0.001))); } else put(s.stages[2], j, Math.max(0.001, 1 - f)); } else put(s.stages[k], j, 1); }
      for (const g of s.stages) { g.geo.instanceCount = g.n; g.mesh.visible = g.n > 0; if (!g.n) continue; g.im.clearUpdateRanges(); g.im.addUpdateRange(0, g.n * 16); g.im.needsUpdate = true; g.it.clearUpdateRanges(); g.it.addUpdateRange(0, g.n * 4); g.it.needsUpdate = true; } }
  }
}
const coarse = (m: Model, k: number) => { const s = new Sculpt(); m.coarse!(s, k); return withLods(s.bake(true), []); };
/** models that build each stage themselves: put the three meshes behind one another in one geometry */
function stagesOf(m: Model, k: number) { return joined([0, 1, 2].map((l) => { const s = new Sculpt(); m.make(s, l, k); return s.bake(true); })); }
function joined(gs: THREE.BufferGeometry[]) { const g = new THREE.BufferGeometry(); for (const n of Object.keys(gs[0].attributes)) { const size = gs[0].attributes[n].itemSize, a = new Float32Array(gs.reduce((q, x) => q + x.attributes[n].array.length, 0)); let o = 0; for (const x of gs) { a.set(x.attributes[n].array, o); o += x.attributes[n].array.length; } g.setAttribute(n, new THREE.BufferAttribute(a, size)); } const ix: number[] = [], lods: [number, number][] = []; let v = 0; for (const x of gs) { lods.push([ix.length, x.index.count]); for (const i of x.index.array) ix.push(i + v); v += x.attributes.position.count; } g.setIndex(v > 65535 ? new THREE.Uint32BufferAttribute(ix, 1) : new THREE.Uint16BufferAttribute(ix, 1)); g.computeBoundingSphere(); g.userData.lods = lods; return g; }
