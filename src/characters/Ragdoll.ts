import * as THREE from 'three';
import { clamp } from '../core/util';
import type { Actor } from './Actor';
import type { Physics } from '../core/Physics';
const V = THREE.Vector3, Q = THREE.Quaternion, H = 1 / 120;
/** joints that are simulated. 0-1 hips, 2 waist, 3-4 shoulders, 5 neck, 6 crown, 7-8 elbows, 9-10 hands, 11-12 knees, 13-14 ankles */
const J = ['thighL', 'thighR', 'spine002', 'upper_armL', 'upper_armR', 'neck', 'head', 'forearmL', 'forearmR', 'handL', 'handR', 'shinL', 'shinR', 'footL', 'footR'];
const R = [0.115, 0.115, 0.1, 0.1, 0.1, 0.085, 0.09, 0.05, 0.05, 0.045, 0.045, 0.065, 0.065, 0.075, 0.075], M = [5, 5, 6, 5, 5, 4, 3.4, 1.6, 1.6, 1, 1, 3, 3, 1.6, 1.6];
/** what each joint hangs from: its speed is drawn towards that one, which is the tension left in the muscles */
const UP = [1, 0, 0, 5, 5, 2, 5, 3, 4, 7, 8, 0, 1, 11, 12];
/** [a, b, shortest, longest] as a share of the distance in the pose it falls from */
const LINK: [number, number, number, number][] = [[0, 1, 1, 1], [0, 2, 1, 1], [1, 2, 1, 1], [2, 3, 0.97, 1.03], [2, 4, 0.97, 1.03], [2, 5, 0.96, 1.02], [3, 4, 1, 1], [3, 5, 1, 1], [4, 5, 1, 1], [0, 5, 0.86, 1.05], [1, 5, 0.86, 1.05], [0, 3, 0.84, 1.1], [1, 4, 0.84, 1.1], [0, 4, 0.88, 1.12], [1, 3, 0.88, 1.12], [5, 6, 1, 1], [6, 3, 0.8, 1.2], [6, 4, 0.8, 1.2], [3, 7, 1, 1], [7, 9, 1, 1], [4, 8, 1, 1], [8, 10, 1, 1], [0, 11, 1, 1], [11, 13, 1, 1], [1, 12, 1, 1], [12, 14, 1, 1]];
/** things that must keep apart, in metres */
const APART: [number, number, number][] = [[11, 12, 0.13], [13, 14, 0.14], [11, 14, 0.12], [12, 13, 0.12], [9, 2, 0.2], [10, 2, 0.2], [7, 2, 0.2], [8, 2, 0.2], [9, 6, 0.17], [10, 6, 0.17], [6, 2, 0.34], [0, 13, 0.42], [1, 14, 0.42], [3, 9, 0.3], [4, 10, 0.3], [11, 5, 0.66], [12, 5, 0.66]];
/** how hard a blow lifts people off their feet, m/s */
export const LIFT = (react: string, push: number) => (react == 'rUp' ? 1.3 : 0.1 + push * 0.05);
const a = new V(), b = new V(), c = new V(), d = new V(), q = new Q(), r = new Q(), m = new THREE.Matrix4();
/** A body that has lost its footing. It starts from whatever pose it was in when it was hit, so no two falls look the same, and it meets the ground, kerbs and walls. */
export class Ragdoll {
  p: THREE.Vector3[]; private o: THREE.Vector3[]; private len: number[]; private acc = 0; t = 0; asleep = false; private local: THREE.Quaternion[]; private relHip: THREE.Quaternion; private relChest: THREE.Quaternion; private toHip = new V(); private floor: number[]; private s: number; private wallT = 0; speed = 0;
  onHit: (v: number, at: THREE.Vector3, wall: boolean) => void = () => 0;
  /** vel moves the whole body, blow is added where it was struck */
  constructor(private A: Actor, private ph: Physics, vel: THREE.Vector3, blow: THREE.Vector3, at: 'head' | 'torso' | 'legs' = 'torso', lift = 1.1) {
    if (Ragdoll.n++ % 2) this.bent.reverse(); A.root.updateMatrixWorld(true); this.s = A.s; this.p = J.map((n) => A.bone(n).getWorldPosition(new V())); this.p[6].add(a.set(0, 0.14 * A.s, 0).applyQuaternion(r.setFromUnitVectors(b.set(0, 1, 0), c.copy(this.p[6]).sub(this.p[5]).normalize())));
    this.len = LINK.map(([i, j]) => this.p[i].distanceTo(this.p[j])); { const D = (i: number, j: number) => this.p[i].distanceTo(this.p[j]), k = Math.max(1, (D(0, 2) + D(1, 2) + 2 * D(2, 5)) / (D(0, 5) + D(1, 5)) - 0.03); /* hit while bent over, he can still straighten */ this.straight = k; for (let i = 9; i < 15; i++) this.len[i] *= k; } this.local = A.bones.map((x) => x.quaternion.clone()); this.relHip = this.basis(0).invert().multiply(A.bone('hips').getWorldQuaternion(new Q())); this.relChest = this.basis(1).invert().multiply(A.bone('spine003').getWorldQuaternion(new Q())); this.toHip.copy(A.bone('hips').getWorldPosition(a)).sub(b.copy(this.p[0]).add(this.p[1]).multiplyScalar(0.5)).applyQuaternion(this.basis(0).invert());
    const top = this.p[6].y, low = top - 1.7 * A.s; this.o = this.p.map((p, i) => { const h = clamp((p.y - low) / (top - low)), k = at == 'head' ? h * h * 1.5 : at == 'legs' ? 1.5 - h * 1.5 : 0.25 + 1.1 * Math.exp(-(((h - 0.68) / 0.3) ** 2)); return p.clone().addScaledVector(vel, -H).addScaledVector(blow, -H * k).add(a.set(0, -H * lift * (i > 12 ? 1.25 : 1), 0)); }); const g0 = this.ph.ground(this.hips(), 0.1, 2.5); this.floor = this.p.map((p) => { const y = this.ph.ground(p, 0.04, 2.5); return y < p.y + 0.035 && y > -50 ? y : g0; }); this.apart = APART.map(([i, j, l]) => Math.min(l * A.s, this.p[i].distanceTo(this.p[j])));
  }
  private apart: number[]; private straight!: number;
  /** 0 pelvis, 1 chest: x to the person's left, y along the spine, z out of the front */
  private basis(k: number, out = new Q()) { const P = this.p; if (k) { a.copy(P[3]).sub(P[4]); b.copy(P[5]).sub(P[2]); } else { a.copy(P[0]).sub(P[1]); b.copy(P[2]).sub(c.copy(P[0]).add(P[1]).multiplyScalar(0.5)); } a.normalize(); b.addScaledVector(a, -b.dot(a)).normalize(); c.crossVectors(a, b); return out.setFromRotationMatrix(m.makeBasis(a, b, c)); }
  hips(o = new V()) { return o.copy(this.p[0]).add(this.p[1]).multiplyScalar(0.5); }
  /** lying on the back? */
  get faceUp() { return c.set(0, 0, 1).applyQuaternion(this.basis(1, q)).y > -0.05; }
  /** which way the head lies from the hips, on the ground plane */
  heading(o = new V()) { return o.copy(this.p[5]).sub(this.hips(d)).setY(0).normalize(); }
  private step() {
    const P = this.p, O = this.o, n = P.length, tone = Math.exp(-(this.t < 0.25 ? 9 : 4) * H); this.t += H; let sp = 0; const v = P.map((p, i) => new V().subVectors(p, O[i]));
    for (let i = 0; i < n; i++) { const w = v[UP[i]]; a.copy(v[i]).lerp(w, 1 - tone).multiplyScalar(0.9965); const fast = a.length() / H, top = this.t < 0.1 ? 14 : 8; if (fast > top) a.multiplyScalar(top / fast); if (a.y > 3.4 * H) a.y = 3.4 * H; /* nothing a fist does throws a man higher */ sp = Math.max(sp, a.length() / H); O[i].copy(P[i]); P[i].add(a); P[i].y -= 9.81 * H * H; } this.speed = sp;
    // what a body still does by itself: the knees give way, the chin comes to the chest, the hands go down to meet the ground
    if (this.t < 0.7 && !this.down) { const k = H * H, f = d.set(0, 0, 1).applyQuaternion(this.basis(0, q)).clone(), g = c.set(0, 0, 1).applyQuaternion(this.basis(1, r)).clone(), up = f.y > 0 ? 1 : 0.4; for (const i of [11, 12]) P[i].addScaledVector(f, 16 * k); for (const i of [0, 1]) { P[i].addScaledVector(f, -5 * k); P[i].y -= 5 * k; } P[6].addScaledVector(g, 9 * up * k); for (const i of [9, 10]) { P[i].y -= 7 * k; P[i].addScaledVector(g, 5 * k); } }
    const pull = (i: number, j: number, want: number) => { a.subVectors(P[j], P[i]); const l = a.length() || 1e-5, e = (l - want) / l, wi = 1 / M[i], wj = 1 / M[j], k = e / (wi + wj); P[i].addScaledVector(a, k * wi); P[j].addScaledVector(a, -k * wj); };
    for (let it = 0; it < 9; it++) {
      for (let k = 0; k < LINK.length; k++) { const [i, j, lo, hi] = LINK[k], L = this.len[k], l = P[i].distanceTo(P[j]); const lw = k > 8 && k < 15 ? (L * lo) / this.straight : L * lo; if (l < lw) pull(i, j, lw); else if (l > L * hi) pull(i, j, L * hi); }
      for (let i = 0; i < n; i++) this.was[i].copy(P[i]);
      for (let k = 0; k < APART.length; k++) { const [i, j] = APART[k]; const w = Math.min(APART[k][2] * this.s, this.apart[k] + this.t * 0.9); if (P[i].distanceTo(P[j]) < w) pull(i, j, w); }
      this.hinges(); this.waist(); for (let i = 0; i < n; i++) O[i].addScaledVector(a.subVectors(P[i], this.was[i]), 0.92); // a joint at its limit stops, it does not spring back
      for (let i = 0; i < n; i++) { const y = this.floor[i] + R[i] * this.s; if (P[i].y < y) { const hit = O[i].y - P[i].y; P[i].y = y; const f = i == 9 || i == 10 ? 0.35 : 0.22; if (!it) { O[i].x += (P[i].x - O[i].x) * f; O[i].z += (P[i].z - O[i].z) * f; O[i].y = y; if (hit / H > 1.9 && i < 7 && !this.down) { this.down = true; this.onHit(hit / H, P[i], false); } } } }
    }
  }
  private was = Array.from({ length: 15 }, () => new V()); /** how the legs come to rest, never both straight */ private bent = [0.02, 0.1]; private static n = 0;
  down = false; private bend0 = -1;
  /** a spine gives a little everywhere, it does not fold at the belt: about 35 degrees forward and 20 back or sideways */
  private waist() { const P = this.p, h = this.hips(new V()), f = d.set(0, 0, 1).applyQuaternion(this.basis(1, q)).clone(), u = a.subVectors(P[2], h).normalize().clone(), w = new V().subVectors(P[5], P[2]), L = w.length(); w.divideScalar(L); const ang = u.angleTo(w); if (this.bend0 < 0) this.bend0 = ang; const fwd = b.copy(w).sub(u).dot(f) > 0, lim = Math.max(fwd ? 0.6 : 0.35, this.bend0 - this.t * 2.5); if (ang <= lim) return;
    const to = u.lerp(w, lim / ang).normalize().multiplyScalar(L).add(P[2]), e = to.sub(P[5]).multiplyScalar(0.25); for (const i of [3, 4, 5, 6]) P[i].addScaledVector(e, 0.5); P[2].addScaledVector(e, -0.5); for (const i of [0, 1]) P[i].addScaledVector(e, 0.25); }
  /** knees and elbows bend one way only, and thighs do not fold backwards */
  private hinges() { const P = this.p; this.basis(0, q); const f = c.set(0, 0, 1).applyQuaternion(q).clone(); this.basis(1, r); const g = c.set(0, 0, 1).applyQuaternion(r).clone(), up = c.set(0, 1, 0).applyQuaternion(q).clone();
    for (let s = 0; s < 2; s++) { const hip = P[s], knee = P[11 + s], foot = P[13 + s]; a.subVectors(foot, hip); const t = clamp(b.subVectors(knee, hip).dot(a) / (a.lengthSq() || 1)), e = b.subVectors(knee, hip).addScaledVector(a, -t).dot(f); const e0 = this.down ? this.bent[s] * this.s : 0.012; if (e < e0) { const k = Math.min(0.01, (e0 - e) * 0.5); knee.addScaledVector(f, k); foot.addScaledVector(f, -k); } const back = b.subVectors(knee, hip).dot(f); if (back < -0.13) knee.addScaledVector(f, -0.13 - back); const side = b.subVectors(knee, hip).dot(up); const top = 0.14 * this.s; if (side > top) knee.addScaledVector(up, (top - side) * 0.5);
      const sh = P[3 + s], el = P[7 + s], ha = P[9 + s]; a.subVectors(ha, sh); const u = clamp(b.subVectors(el, sh).dot(a) / (a.lengthSq() || 1)), h = b.subVectors(el, sh).addScaledVector(a, -u).dot(g); if (h > -0.01) { el.addScaledVector(g, -(h + 0.01) * 0.5); ha.addScaledVector(g, (h + 0.01) * 0.5); } const bk = b.subVectors(el, sh).dot(g); if (bk < -0.16) el.addScaledVector(g, -0.16 - bk); /* an arm behind the back does not go up past the shoulder */ if (bk < -0.03) { const cu = a.subVectors(P[5], P[2]).normalize(), hi = b.subVectors(el, sh).dot(cu), m = 0.1 * this.s; if (hi > m) { el.addScaledVector(cu, (m - hi) * 0.6); ha.addScaledVector(cu, (m - hi) * 0.4); } } } }
  /** walls, cars and furniture, once per picture: from the middle of the body out to each part, and along the way each part went */
  private solid() { const P = this.p, h = this.hips(new V()).lerp(P[2], 0.6); for (let i = 0; i < P.length; i++) { const y = this.ph.ground(P[i], 0.22, 2.5); if (y < P[i].y + 0.215) this.floor[i] = y; /* else it is inside something solid, which pushes sideways */ const L = d.subVectors(P[i], h).length(); if (L < 0.05) continue; const w = this.ph.cast(h, d.clone().divideScalar(L), L + R[i] * this.s, 1 | 4 | 8); if (w && w.n.y < 0.6 && w.p.distanceToSquared(h) > 1e-4) { const vn = b.subVectors(P[i], this.o[i]).dot(w.n) / H; const gap = a.subVectors(P[i], w.p).dot(w.n) - R[i] * this.s; if (gap < 0) { P[i].addScaledVector(w.n, Math.min(-gap, 0.07)); this.o[i].copy(P[i]); if (vn < -2.2 && i < 7 && this.t - this.wallT > 0.4) { this.wallT = this.t; this.onHit(-vn, w.p, true); } } } }
    // the middle itself must not pass through a wall
    const now = this.hips(new V()); if (this.last) { const g = d.subVectors(now, this.last), L = g.length(); if (L > 0.01) { const w = this.ph.cast(this.last, g.clone().divideScalar(L), L + 0.1, 1 | 4 | 8); if (w && w.n.y < 0.6 && w.p.distanceToSquared(this.last) > 1e-4) { const back = w.n.clone().multiplyScalar(Math.max(0, 0.12 - a.subVectors(now, w.p).dot(w.n))), vn = g.dot(w.n) * 60; for (let i = 0; i < P.length; i++) { P[i].add(back); this.o[i].add(back); const k = a.subVectors(P[i], this.o[i]).dot(w.n); if (k < 0) this.o[i].addScaledVector(w.n, k * 1.1); } if (vn < -2.2 && this.t - this.wallT > 0.4) { this.wallT = this.t; this.onHit(-vn, w.p, true); } } } } this.last = this.hips(this.last ?? new V()); }
  private last: THREE.Vector3 | null = null;
  update(dt: number) { if (this.asleep) return; this.acc += Math.min(dt, 0.1); let n = 0; while (this.acc >= H) { this.acc -= H; if (n++ % 2 == 0) this.solid(); this.step(); } if (this.t > 1.6 && this.speed < 0.16) this.asleep = true; if (this.t > 6) this.asleep = true; }
  /** lay the skeleton over the joints */
  apply() {
    const A = this.A as any, P = this.p, B = (n: string) => A.bone(n) as THREE.Bone; A.bones.forEach((x: THREE.Bone, i: number) => x.quaternion.copy(this.local[i])); A.root.updateMatrixWorld(true); const hip = B('hips'), bq = this.basis(0, new Q());
    a.copy(this.toHip).applyQuaternion(bq).add(this.hips(b)); hip.parent.worldToLocal(a); hip.position.copy(a); hip.quaternion.copy(hip.parent.getWorldQuaternion(r).invert().multiply(bq).multiply(this.relHip)); hip.updateMatrixWorld(true);
    const want = this.basis(1, new Q()).multiply(this.relChest), turn = want.multiply(B('spine003').getWorldQuaternion(new Q()).invert()); for (const [n, k] of [['spine001', 1 / 3], ['spine002', 1 / 2], ['spine003', 1]] as const) { const now = n == 'spine001' ? turn : this.basis(1, new Q()).multiply(this.relChest).multiply(B('spine003').getWorldQuaternion(new Q()).invert()); if (now.w < 0) now.set(-now.x, -now.y, -now.z, -now.w); A.rotW(B(n), new Q().slerp(now, k)); }
    A.aimBone(B('neck'), B('head'), b.copy(P[5]).lerp(P[6], 0.45).clone()); for (const [u, l, e, i, j] of [['upper_armL', 'forearmL', 'handL', 7, 9], ['upper_armR', 'forearmR', 'handR', 8, 10], ['thighL', 'shinL', 'footL', 11, 13], ['thighR', 'shinR', 'footR', 12, 14]] as const) { A.aimBone(B(u), B(l), P[i].clone()); A.aimBone(B(l), B(e), P[j].clone()); }
    // feet go limp, and no toe or finger digs into the ground
    for (const [e, tip, i, s] of [['footL', 'toeL', 13, 0.12], ['footR', 'toeR', 14, 0.12], ['handL', 'f_middle03L', 9, 0.02], ['handR', 'f_middle03R', 10, 0.02]] as const) { const bone = B(e), t = B(tip); const o = bone.getWorldPosition(new V()), w = t.getWorldPosition(new V()), y = this.floor[i] + s * 0.3; if (w.y < y) A.aimBone(bone, t, w.setY(y + 0.02).clone()); void o; }
    A.curl('L', 0.55); A.curl('R', 0.5);
  }
}
