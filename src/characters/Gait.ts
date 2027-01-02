import * as THREE from 'three';
import { clamp, lerp, smooth } from '../core/util';
import type { Actor, Clip } from './Actor';
import { LEGS, Legs, stride } from './Stride';
/** Walking and running, baked once into ordinary clips on Kit's skeleton, so everybody can use them for nothing. The legs follow measured gait (Stride.ts); here the trunk, the head and the arms join in.
 *  Phase 0 is the left heel landing. While a foot is down it moves back at exactly the speed of the body, so it cannot slide. Lengths are for a person 1.75 m tall. */
export interface Gait { v: number; run: boolean; legs: Legs; /** how long the steps are */ size: number; /** half the distance between the two tracks */ wide: number; /** swing of the arm back and forth in degrees, bend of the elbow, how far the arm hangs off the body */ back: number; fore: number; elbow: number; off: number; lean: number; /** turn and drop of the hips, turn of the shoulders against them, sideways shift in metres */ yaw: number; drop: number; chest: number; sway: number }
const W0 = { v: 1.3, run: false, legs: LEGS.WALK, size: 1, wide: 0.05, back: 21, fore: 11, elbow: 20, off: 7, lean: 2, yaw: 5, drop: 4.2, chest: 5, sway: 0.018 }, F0 = { ...W0, v: 1.9, legs: LEGS.QUICK, back: 27, fore: 18, elbow: 30, lean: 4, yaw: 7, drop: 4.8, chest: 7, sway: 0.014 };
export const GAITS: Record<string, Gait> = {
  Walk: W0, WalkFast: F0,
  Run: { v: 3.2, run: true, legs: LEGS.JOG, size: 1, wide: 0.045, back: 46, fore: 8, elbow: 84, off: 12, lean: 8, yaw: 7, drop: 5, chest: 12, sway: 0.008 },
  Sprint: { v: 5.9, run: true, legs: LEGS.SPRINT, size: 1, wide: 0.035, back: 58, fore: 30, elbow: 88, off: 11, lean: 14, yaw: 9, drop: 5, chest: 16, sway: 0.006 },
  Sneak: { ...W0, v: 1.7, legs: LEGS.LOW, wide: 0.085, back: 6, fore: 20, elbow: 58, off: 15, lean: 50, yaw: 5, drop: 3, chest: 6, sway: 0.02 },
  // other people: women as a group take narrower steps and move the hips more, the old shuffle and stoop, big men roll
  Walk_f: { ...W0, size: 0.96, wide: 0.032, back: 19, fore: 12, elbow: 24, off: 9, lean: 1, yaw: 7.5, drop: 6, sway: 0.016 }, WalkFast_f: { ...F0, size: 0.95, wide: 0.03, back: 24, fore: 17, elbow: 36, off: 10, lean: 3, yaw: 9, drop: 6.5 },
  Walk_o: { ...W0, size: 0.7, wide: 0.075, back: 11, fore: 8, elbow: 32, off: 9, lean: 10, yaw: 3, drop: 2.5, chest: 3, sway: 0.03 }, WalkFast_o: { ...F0, size: 0.72, wide: 0.07, back: 14, fore: 11, elbow: 40, off: 9, lean: 11, yaw: 4, drop: 3, chest: 4, sway: 0.026 },
  Walk_b: { ...W0, size: 0.97, wide: 0.085, back: 20, fore: 15, elbow: 24, off: 15, lean: 0, yaw: 5, drop: 3.6, chest: 9, sway: 0.034 }, WalkFast_b: { ...F0, size: 0.96, wide: 0.08, back: 25, fore: 20, elbow: 32, off: 15, lean: 2, yaw: 6, drop: 4, chest: 10, sway: 0.028 },
};
const V = THREE.Vector3, Q = THREE.Quaternion, R = Math.PI / 180, X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1), TAU = Math.PI * 2;
export function bakeGait(a: Actor, g: Gait, stand: Float32Array, idle: Clip, toHip: (h: THREE.Vector3) => [number, number, number], N = 49): Clip {
  const A = a as any, n = a.bones.length, c: Clip = { n: N, dur: 1, q: new Float32Array(N * n * 4), hip: new Float32Array(N * 3), speed: g.v, off: 0 }, s = a.s, H = a.bone('hips'), q = new Q(), w = (o: THREE.Object3D) => o.getWorldPosition(new V()), turn = (b: string, x: number, y: number, z: number) => A.rotW(a.bone(b), q.setFromEuler(new THREE.Euler(x * R, y * R, z * R, 'YXZ')).clone());
  // soles: the idle clip stands flat on both feet, so its feet are the reference
  a.bones.forEach((b, i) => b.quaternion.fromArray(idle.q, i * 4)); a.root.updateMatrixWorld(true); const sole = ['L', 'R'].map((S, i) => { const f = a.bone('foot' + S), d = w(a.bone('toe' + S)).sub(w(f)), yaw = Math.atan2(d.x, d.z), r = f.getWorldQuaternion(new Q()); return { q: new Q().setFromAxisAngle(Y, (i ? -1 : 1) * 6 * R - yaw).multiply(r), toe: a.bone('toe' + S).quaternion.clone() }; });
  const rest = H.position.clone(), up = A.standHip as number; a.bones.forEach((b, i) => b.quaternion.fromArray(stand, i * 4)); H.position.z = up; a.root.updateMatrixWorld(true);
  const th = w(a.bone('thighL')), kn = w(a.bone('shinL')), an = w(a.bone('footL')), G = stride(g.legs, th.distanceTo(kn) / s, kn.distanceTo(an) / s, g.v, g.size); c.dur = G.T;
  for (let f = 0; f < N; f++) {
    const p = (f / (N - 1)) % 1, sin = (x: number) => Math.sin(TAU * x), cos = (x: number) => Math.cos(TAU * x), run = g.run; a.bones.forEach((b, i) => b.quaternion.fromArray(stand, i * 4)); H.position.copy(rest); H.position.z = up; a.root.updateMatrixWorld(true);
    // the hips turn with the leading leg, drop on the side whose leg is in the air, and shift over the one that stands
    const list = -g.drop * sin(p + (run ? 0.06 : 0.04)) - (run ? 0 : 0.8 * sin(2 * p + 0.1)), nod = (run ? 1.6 : 1.1) * cos(2 * p - 0.04), yaw = g.yaw * cos(p + (run ? 0.02 : 0.01)), ch = g.chest * cos(p - 0.03);
    const at = w(H); at.y += G.hip(p) * s - th.y; at.x += g.sway * sin(p - (run ? 0 : 0.03)) * s; H.parent.worldToLocal(at); H.position.copy(at); H.updateMatrixWorld(true); turn('hips', g.lean * 0.4 + nod * 0.5, -yaw, -list);
    for (const [b, k] of [['spine001', 0.3], ['spine002', 0.35], ['spine003', 0.35]] as const) turn(b, (g.lean * 0.6 + nod) * k, (yaw + ch) * k, list * 1.3 * k);
    turn('neck', -g.lean * 0.5 - nod * 0.6, -ch * 0.5, -list * 0.14); turn('head', -g.lean * 0.42 - nod * 0.5, -ch * 0.45, -list * 0.14);
    for (let i = 0; i < 2; i++) { const S = 'LR'[i], m = i ? -1 : 1, ph = (p + i * 0.5) % 1, [ay, az] = G.ankle(ph), sole_ = G.sole(ph), foot = a.bone('foot' + S);
      a.ik('thigh' + S, 'shin' + S, 'foot' + S, new V(g.wide * m, ay, az + th.z / s).multiplyScalar(s), new V(0.09 * m, 0.1, 1)); const W = q.setFromAxisAngle(X, -sole_ * R).clone().multiply(sole[i].q); foot.quaternion.copy(foot.parent.getWorldQuaternion(new Q()).invert().multiply(W)); foot.updateMatrixWorld(true); const toe = a.bone('toe' + S); toe.quaternion.copy(sole[i].toe); toe.updateMatrixWorld(true); const d = G.duty, bend = Math.max(0, -sole_) * (ph < d ? 1 : 1 - smooth(d, d + 0.1, ph)); if (bend > 0.5) A.rotW(toe, q.setFromAxisAngle(X, -Math.min(bend, 50) * R).clone());
      // the arm hangs from the shoulder and answers the opposite leg; the elbow and the wrist follow a moment later
      const wave = (x: number) => -cos(ph - x), sw = wave(0.03), late = wave(run ? 0.05 : 0.09), fl = lerp(-g.back, g.fore, sw * 0.5 + 0.5) * R, eb = (run ? g.elbow * (1 + 0.16 * late) : g.elbow * (0.62 + 0.62 * (late * 0.5 + 0.5))) * R, ab = (g.off + (run ? 3 : 1.5) * -sw) * R, U = a.bone('upper_arm' + S), F = a.bone('forearm' + S), K = a.bone('hand' + S);
      turn('shoulder' + S, 0, m * (run ? -5 : -2.5) * sw, 0); A.aimBone(U, F, w(U).add(new V(Math.sin(ab) * m, -Math.cos(fl) * Math.cos(ab), Math.sin(fl)).normalize())); const in_ = (run ? 0.3 + 0.2 * sw : 0.1 + 0.06 * sw) * m, d2 = new V(Math.sin(ab) * m * 0.5 - in_, -Math.cos(fl + eb), Math.sin(fl + eb)).normalize(); A.aimBone(F, K, w(F).add(d2)); const wr = (run ? 0.1 : 0.22) * wave(0.16); A.orient(K, d2.clone().add(new V(-0.06 * m, 0.0, 0.02 - wr)), new V(-m, run ? 0.15 : 0, run ? 0 : -0.3), !i); a.curl(S, run ? 1 : 0.5); }
    a.bones.forEach((b, i) => b.quaternion.toArray(c.q, (f * n + i) * 4)); c.hip.set(toHip(H.position), f * 3);
  }
  H.position.copy(rest); return c;
}
