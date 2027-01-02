import { at, onLevel } from '../rendering/Level';
import R from '@dimforge/rapier3d-compat';
import { rand } from '../core/util';
import * as THREE from 'three';
import type { Collider } from '../environment/Builder';
export const RAPIER = R;
export const G_STATIC = 0x0001, G_PLAYER = 0x0002, G_DYN = 0x0004, G_CAR = 0x0008; const grp = (m: number, f: number) => ((m << 16) | f) >>> 0;
export interface Hit { p: THREE.Vector3; n: THREE.Vector3; d: number; mat: string; col: R.Collider }
export class Physics {
  w: R.World; mats = new Map<number, string>(); ray = new R.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }); debris: { b: R.RigidBody; m: THREE.Object3D; life: number }[] = [];
  static async init() { await R.init(); return new Physics(); }
  constructor() { this.w = new R.World({ x: 0, y: -18, z: 0 }); }
  /** something solid that can be taken away again; the answer does that */
  gate(c: [number, number, number], h: [number, number, number]) { const o = this.w.createCollider(R.ColliderDesc.cuboid(...h).setTranslation(...c).setCollisionGroups(grp(G_STATIC, 0xffff))); this.mats.set(o.handle, 'metal'); let on = true; return () => { if (on) { on = false; this.w.removeCollider(o, true); } }; }
  addStatic(cols: Collider[]) { for (const c of cols) { if (c.ghost) continue; const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(c.rx ?? 0, c.yaw, c.rz ?? 0, 'YXZ')); const d = R.ColliderDesc.cuboid(Math.max(0.01, c.h[0]), Math.max(0.01, c.h[1]), Math.max(0.01, c.h[2])).setTranslation(...c.c).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }).setFriction(0.9).setCollisionGroups(grp(G_STATIC, 0xffff)); const o = this.w.createCollider(d); this.mats.set(o.handle, c.mat); if (c.from) { const on = () => o.setEnabled(at(c.from)); onLevel(on); on(); } } this.w.step(); }
  capsule(r: number, h: number) { const b = this.w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased()), c = this.w.createCollider(R.ColliderDesc.capsule(h / 2 - r, r).setCollisionGroups(grp(G_PLAYER, G_STATIC | G_DYN | G_CAR)), b); return { b, c }; }
  kcc() { const k = this.w.createCharacterController(0.02); k.enableAutostep(0.38, 0.12, false); k.enableSnapToGround(0.35); k.setMaxSlopeClimbAngle(0.9); k.setApplyImpulsesToDynamicBodies(true); k.setCharacterMass(70); return k; }
  groups = grp; private v(a: THREE.Vector3, o: any) { o.x = a.x; o.y = a.y; o.z = a.z; }
  cast(o: THREE.Vector3, d: THREE.Vector3, max: number, mask = G_STATIC | G_CAR | G_DYN, skip?: R.RigidBody): Hit | null { this.v(o, this.ray.origin); this.v(d, this.ray.dir); const h = this.w.castRayAndGetNormal(this.ray, max, true, undefined, grp(0xffff, mask), undefined, skip); if (!h) return null; return { p: o.clone().addScaledVector(d, h.timeOfImpact), n: new THREE.Vector3(h.normal.x, h.normal.y, h.normal.z), d: h.timeOfImpact, mat: this.mats.get(h.collider.handle) ?? 'metal', col: h.collider }; }
  clear(a: THREE.Vector3, b: THREE.Vector3, mask = G_STATIC | G_CAR) { const d = b.clone().sub(a), L = d.length(); if (L < 0.01) return true; this.v(a, this.ray.origin); this.v(d.divideScalar(L), this.ray.dir); return !this.w.castRay(this.ray, L - 0.05, true, undefined, grp(0xffff, mask)); }
  sphere(o: THREE.Vector3, d: THREE.Vector3, r: number, max: number, mask = G_STATIC) { const h = this.w.castShape(o, { x: 0, y: 0, z: 0, w: 1 }, d, new R.Ball(r), 0, max, true, undefined, grp(0xffff, mask)); return h ? h.time_of_impact : max; }
  /** is there something solid at this point? */
  touch(p: THREE.Vector3, r: number, mask = G_STATIC) { return !!this.w.intersectionWithShape(p, { x: 0, y: 0, z: 0, w: 1 }, new R.Ball(r), undefined, grp(0xffff, mask)); }
  ground(p: THREE.Vector3, up = 1, down = 3) { this.ray.origin.x = p.x; this.ray.origin.y = p.y + up; this.ray.origin.z = p.z; this.ray.dir.x = 0; this.ray.dir.y = -1; this.ray.dir.z = 0; const h = this.w.castRay(this.ray, up + down, true, undefined, grp(0xffff, G_STATIC)); return h ? p.y + up - h.timeOfImpact : -99; }
  /** small physical prop (casings, glass, tiles) */
  spawn(m: THREE.Object3D, half: [number, number, number], v: THREE.Vector3, life = 6) { if (this.debris.length > 70) { const o = this.debris.shift(); o.m.removeFromParent(); this.w.removeRigidBody(o.b); } const b = this.w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(m.position.x, m.position.y, m.position.z).setLinvel(v.x, v.y, v.z).setAngvel({ x: rand() * 30 - 15, y: rand() * 30 - 15, z: rand() * 30 - 15 }).setCcdEnabled(half[0] < 0.02)); this.w.createCollider(R.ColliderDesc.cuboid(...half).setRestitution(0.35).setDensity(300).setCollisionGroups(grp(G_DYN, G_STATIC | G_DYN)), b); this.debris.push({ b, m, life }); }
  step(dt: number) { this.w.timestep = dt; this.w.step(); for (let i = this.debris.length; i--; ) { const d = this.debris[i], t = d.b.translation(), q = d.b.rotation(); d.m.position.set(t.x, t.y, t.z); d.m.quaternion.set(q.x, q.y, q.z, q.w); if ((d.life -= dt) < 0) { d.m.removeFromParent(); this.w.removeRigidBody(d.b); this.debris.splice(i, 1); } } }
}
