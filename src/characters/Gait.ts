import * as THREE from 'three';
import { clamp, lerp, smooth } from '../core/util';
import type { Actor, Clip } from './Actor';
/** Walking and running cycles built from gait-lab curves instead of a canned clip. Baked once into ordinary clips on Kit's skeleton, so everybody can use them for nothing.
 *  Phase 0 is the left heel landing. While a foot is down it moves back at exactly the speed of the body, so it cannot slide. Lengths are for a person 1.75 m tall. */
export interface Gait { v: number; run: boolean; T: number; duty: number; ahead: number; lift: number; arm: number; elbow: number; lean: number }
export const GAITS: Record<string, Gait> = {
  Walk: { v: 1.25, run: false, T: 1.1, duty: 0.63, ahead: 0.31, lift: 0.045, arm: 15, elbow: 16, lean: 1.5 },
  WalkFast: { v: 1.9, run: false, T: 0.92, duty: 0.6, ahead: 0.36, lift: 0.055, arm: 23, elbow: 22, lean: 4 },
  Run: { v: 3.1, run: true, T: 0.74, duty: 0.4, ahead: 0.27, lift: 0.3, arm: 27, elbow: 82, lean: 7 },
  Sprint: { v: 5.8, run: true, T: 0.62, duty: 0.3, ahead: 0.33, lift: 0.46, arm: 46, elbow: 90, lean: 19 },
};
const V = THREE.Vector3, Q = THREE.Quaternion, R = Math.PI / 180, X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1), TAU = Math.PI * 2, ANK = 0.085, HEEL = 0.05, BALL = 0.125;
const herm = (a: number, b: number, m: number, n: number, t: number) => { const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * m + (3 * t2 - 2 * t3) * b + (t3 - t2) * n; };
/** pitch of the sole in degrees, toes up positive */
function pitch(g: Gait, p: number) { const d = g.duty, hs = g.run ? 7 : 19, to = g.run ? -58 : -56, flat = g.run ? 0.05 : 0.09, off = g.run ? d * 0.42 : 0.33; if (p < d) return p < flat ? hs * (1 - smooth(0, flat, p)) : p < off ? 0 : to * Math.pow((p - off) / (d - off), 1.7); const u = (p - d) / (1 - d); return u < 0.14 ? lerp(to, to * 1.12, smooth(0, 0.14, u)) : lerp(to * 1.12, hs, smooth(0.14, g.run ? 0.9 : 0.78, u)); }
/** ankle in the frame of the body: [height, forward] */
function ankle(g: Gait, p: number): [number, number] {
  const L = g.v * g.T, down = (q: number): [number, number] => { const th = pitch(g, q) * R, c = Math.cos(th), s = Math.sin(th), z = g.ahead - L * q, e = th > 0 ? -HEEL : BALL; return [ANK * c - e * s, z + e - e * c - ANK * s]; };
  if (p <= g.duty) return down(p); const u = (p - g.duty) / (1 - g.duty), a = down(g.duty), b = down(0), k = L * (1 - g.duty);
  const z = herm(a[1], b[1], -k * (g.run ? 0.55 : 0.75), -k * (g.run ? 0.5 : 0.35), u), w = g.run ? Math.sin(Math.PI * Math.pow(u, 0.8)) ** 1.35 : Math.sin(Math.PI * u) ** 2; return [lerp(a[0], b[0], smooth(0, 1, u)) + g.lift * w, z];
}
export function bakeGait(a: Actor, g: Gait, stand: Float32Array, idle: Clip, toHip: (h: THREE.Vector3) => [number, number, number], N = 49): Clip {
  const A = a as any, n = a.bones.length, c: Clip = { n: N, dur: g.T, q: new Float32Array(N * n * 4), hip: new Float32Array(N * 3), speed: g.v, off: 0 }, s = a.s, H = a.bone('hips'), q = new Q(), w = (o: THREE.Object3D) => o.getWorldPosition(new V()), turn = (b: string, x: number, y: number, z: number) => A.rotW(a.bone(b), q.setFromEuler(new THREE.Euler(x * R, y * R, z * R, 'YXZ')).clone());
  // soles: the idle clip stands flat on both feet, so its feet are the reference
  a.bones.forEach((b, i) => b.quaternion.fromArray(idle.q, i * 4)); a.root.updateMatrixWorld(true); const sole = ['L', 'R'].map((S, i) => { const f = a.bone('foot' + S), d = w(a.bone('toe' + S)).sub(w(f)), yaw = Math.atan2(d.x, d.z), r = f.getWorldQuaternion(new Q()); return { q: new Q().setFromAxisAngle(Y, (i ? -1 : 1) * 6 * R - yaw).multiply(r), toe: a.bone('toe' + S).quaternion.clone() }; });
  const rest = H.position.clone(), up = A.standHip as number;
  for (let f = 0; f < N; f++) {
    const p = (f / (N - 1)) % 1, cs = Math.cos(TAU * p), sn = Math.sin(TAU * p), run = g.run, fast = clamp((g.v - 1.2) / 0.8); a.bones.forEach((b, i) => b.quaternion.fromArray(stand, i * 4)); H.position.copy(rest); H.position.z = up; a.root.updateMatrixWorld(true);
    // pelvis: highest over the standing leg when walking, highest in flight when running; it turns with the leading leg and dips on the free side
    const at = w(H), y = run ? -0.055 - (g.v > 4 ? 0.02 : 0) - 0.032 * Math.cos(2 * TAU * (p - g.duty * 0.5)) : -lerp(0.026, 0.04, fast) - lerp(0.014, 0.02, fast) * Math.cos(2 * TAU * (p - 0.045)), yaw = run ? 7 : lerp(4, 6.5, fast), list = run ? 3.5 : 3.2, chest = run ? (g.v > 4 ? 15 : 11) : lerp(4.5, 7, fast);
    at.y += y * s; at.x += (run ? 0.008 : 0.019) * Math.sin(TAU * (p - 0.02)) * s; H.parent.worldToLocal(at); H.position.copy(at); H.updateMatrixWorld(true); turn('hips', g.lean * 0.35, -yaw * cs, list * Math.sin(TAU * (p + 0.06)));
    for (const [b, k] of [['spine001', 0.35], ['spine002', 0.35], ['spine003', 0.3]] as const) turn(b, g.lean * 0.65 * k, (yaw + chest) * cs * k, -list * 1.25 * Math.sin(TAU * (p + 0.06)) * k);
    turn('neck', -g.lean * 0.45, -chest * 0.5 * cs, 0); turn('head', -g.lean * 0.5, -chest * 0.45 * cs, 0);
    for (let i = 0; i < 2; i++) { const S = 'LR'[i], m = i ? -1 : 1, ph = (p + i * 0.5) % 1, [ay, az] = ankle(g, ph), th = pitch(g, ph), foot = a.bone('foot' + S), x = (run ? (g.v > 4 ? 0.035 : 0.05) : 0.068) * m;
      a.ik('thigh' + S, 'shin' + S, 'foot' + S, new V(x, ay, az).multiplyScalar(s), new V(0.1 * m, 0.15, 1)); const W = q.setFromAxisAngle(X, -th * R).clone().multiply(sole[i].q); foot.quaternion.copy(foot.parent.getWorldQuaternion(new Q()).invert().multiply(W)); foot.updateMatrixWorld(true); const toe = a.bone('toe' + S); toe.quaternion.copy(sole[i].toe); toe.updateMatrixWorld(true); const bend = ph < g.duty ? Math.max(0, -th) : Math.max(0, -th) * (1 - smooth(g.duty, g.duty + 0.1, ph)); if (bend > 0.5) A.rotW(toe, q.setFromAxisAngle(X, -Math.min(bend, 50) * R).clone());
      // the arm answers the opposite leg
      const sw = -Math.cos(TAU * (ph - (run ? 0 : 0.03))), fl = ((run ? -13 : -5) + g.arm * sw) * R, eb = g.elbow * (run ? 1 + 0.14 * sw : 0.8 + 0.45 * (sw * 0.5 + 0.5)) * R, ab = (run ? 13 : 7.5) * R, U = a.bone('upper_arm' + S), F = a.bone('forearm' + S), K = a.bone('hand' + S); const u = new V(Math.sin(ab) * m, -Math.cos(fl) * Math.cos(ab), Math.sin(fl)).normalize(); A.aimBone(U, F, w(U).add(u)); const in_ = (run ? 0.2 + 0.16 * sw : 0.05 + 0.05 * sw) * m, d = new V(Math.sin(ab) * m * 0.45 - in_, -Math.cos(fl + eb), Math.sin(fl + eb)).normalize(); A.aimBone(F, K, w(F).add(d)); A.orient(K, d.clone().add(new V(-0.06 * m, 0, 0.02)), new V(-m, run ? 0.15 : 0, run ? 0 : -0.28), !i); a.curl(S, run ? 1 : 0.5); }
    a.bones.forEach((b, i) => b.quaternion.toArray(c.q, (f * n + i) * 4)); c.hip.set(toHip(H.position), f * 3); void Z; void sn;
  }
  H.position.copy(rest); return c;
}
