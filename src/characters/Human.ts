import { LIFT } from './Ragdoll';
import * as THREE from 'three';
import { casts } from '../rendering/Sun';
import { Actor } from './Actor';
import { clamp, damp, dampAngle, rnd, rand } from '../core/util';
import type { Game } from '../core/Game';
export interface Hurt { dmg: number; dir: THREE.Vector3; kind: 'fist' | 'gun' | 'car' | 'fall'; part?: 'head' | 'torso' | 'legs'; push?: number; down?: boolean; by?: Human; stun?: number; /** the way the body answers a blow, one of the r… moves */ react?: string }
let UID = 1; const UP = new THREE.Vector3(0, 1, 0), HIP = new THREE.Vector3(), DIR = new THREE.Vector3();
/** Anything with a body: shared health, knock-back, knock-down, death and ray hit-tests. */
export class Human {
  uid = UID++; pos = new THREE.Vector3(); vel = new THREE.Vector3(); yaw = 0; hp = 100; max = 100; dead = false; downT = 0; stun = 0; crouching = false; side: 'kit' | 'civ' | 'rival' | 'triad' | 'police' = 'civ'; blocking = false; /** how much a raised guard has already taken */ guard = 0; lastHit = 0; name = ''; onHurt: (h: Hurt) => void; onDeath: () => void; ko = false; /** in somebody's grip */ held: Human | null = null;
  constructor(public g: Game, public a: Actor) { g.scene.add(casts(a.root)); a.onStep = (side) => this.step(side); }
  get fwd() { return new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  eye(o = new THREE.Vector3()) { return o.set(this.pos.x, this.pos.y + (this.crouching ? 0.95 : 1.52) * this.a.s, this.pos.z); }
  chest(o = new THREE.Vector3()) { return o.set(this.pos.x, this.pos.y + (this.downT > 0 || this.dead ? 0.25 : this.crouching ? 0.7 : 1.2) * this.a.s, this.pos.z); }
  step(side: number) { if (this.pos.distanceTo(this.g.cam.position) < 22) this.g.tracks.foot(this.pos, this.yaw, side, this.a.s); const d = this.pos.distanceTo(this.g.audio.ear); if (d > 16) return; const s = this.a.speed, out = this.g.outdoors(this.pos); this.g.audio.sfx(this.g.surface(this.pos), this.pos, (0.1 + Math.min(s, 6) * 0.055) * (this.side == 'kit' ? 0.75 : 0.8), 1, 1.4); if (out && rand() < 0.4) this.g.audio.sfx('splash', this.pos, 0.03 + s * 0.012, 1.3, 1.3); if (out && s > 2.4) this.g.fx.splash(this.pos); }
  /** segment test against body capsule and head; returns distance and part */
  ray(o: THREE.Vector3, d: THREE.Vector3, max: number): { t: number; part: Hurt['part'] } | null {
    if (this.ko && this.dead) return null; const dx = this.pos.x - o.x, dz = this.pos.z - o.z, L = d.x * d.x + d.z * d.z, t = L > 1e-6 ? (dx * d.x + dz * d.z) / L : 0; if (t < -0.5 || t > max + 0.5) return null; const px = o.x + d.x * t - this.pos.x, pz = o.z + d.z * t - this.pos.z, r = Math.hypot(px, pz), y = o.y + d.y * t - this.pos.y; if (r > 0.34) return null;
    if (this.downT > 0 || this.dead) return y > 0 && y < 0.45 && r < 0.34 ? { t, part: 'torso' } : null; const h = (this.crouching ? 1.15 : 1.72) * this.a.s, hd = h - 0.13; if (y > h + 0.04 || y < 0) return null; const e = Math.hypot(r, y - hd); if (y > hd - 0.13) return e < 0.155 ? { t, part: 'head' } : null; return r < (y > h * 0.5 ? 0.27 : 0.21) ? { t, part: y > h * 0.5 ? 'torso' : 'legs' } : null; }
  hurt(h: Hurt) {
    if (this.dead) return; let d = h.dmg; if (h.part == 'head') d *= h.kind == 'gun' ? 2.8 : 1.2; if (h.part == 'legs') d *= 0.65; this.hp -= d; this.lastHit = this.g.t; const reel = h.kind == 'fist' && h.react; this.a.hurt(h.dir, h.kind == 'gun' ? 0.7 : reel ? 0.12 : 0.55 + Math.min(h.dmg, 30) / 40); if (reel && this.hp > 0 && !h.down && this.downT <= 0) { this.a.strike = null; this.a.play(h.react, this.held ? 1.1 : rnd(0.94, 1.08)); } this.stun = Math.max(this.stun, h.stun ?? 0.25); this.vel.addScaledVector(h.dir, h.push ?? 0.5); this.a.mat.userData.hurt.value = clamp(1 - this.hp / this.max); this.onHurt?.(h); if (this.hp <= 0) this.die(h); else if (h.down && this.downT <= 0) this.knock(h); else if (rand() < 0.6) this.g.audio.sfx('gasp', this.pos, 0.3, this.a.id[0] == 'f' ? 1.35 : rnd(0.85, 1)); }
  knock(h: Hurt) { this.held = null; this.downT = this.side == 'kit' ? 2.2 : rnd(2.3, 3.1); if (h.kind != 'gun') { this.topple(h); return; } this.yaw = Math.atan2(-h.dir.x, -h.dir.z); this.a.move = null; this.a.playClip('Death01', 1.7, true, 0.12); this.g.audio.sfx('soft', this.pos, 0.6); }
  die(h: Hurt) { this.hp = 0; this.dead = true; this.ko = true; this.downT = 99; this.held = null; if (h.kind == 'gun') this.yaw = Math.atan2(-h.dir.x, -h.dir.z); this.a.move = null; this.a.aim = 0; this.a.talking = 0; this.a.look = null; if (h.kind == 'gun') this.a.playClip('Death01', 1.35, true, 0.08); else if (!this.a.rag) this.topple(h); this.g.audio.sfx('scream', this.pos, 0.22, this.a.id[0] == 'f' ? 1.5 : 0.95); if (h.kind == 'gun') setTimeout(() => this.g.audio.sfx('soft', this.pos, 0.7), 500); this.onDeath?.(); }
  /** the legs go. The body falls the way it was sent, over whatever is there */
  private topple(h: Hurt) {
    const g = this.g, n = h.push ?? 1, r = h.react ?? '', car = h.kind == 'car', dir = h.dir.clone().setY(0).normalize(), side = new THREE.Vector3(dir.z, 0, -dir.x).multiplyScalar(r == 'rSideL' ? 0.5 : r == 'rSideR' ? -0.5 : rnd(-0.2, 0.2)); this.a.root.position.copy(this.pos); this.a.root.rotation.y = this.yaw; this.vel.set(0, 0, 0);
    const k = this.a.fall(g.phys, dir.clone().multiplyScalar(car ? Math.min(n * 0.7, 9) : 0.5 + n * 0.36), dir.clone().add(side).multiplyScalar(car ? 2 : 1.3 + n * 0.5), /^r(Face|Side|Up)/.test(r) ? 'head' : car ? 'legs' : 'torso', car ? 2.6 : LIFT(r, n));
    k.onHit = (v, at, wall) => { g.audio.sfx(wall ? 'crash' : 'soft', at, clamp(v / 6, 0.3, 0.9), wall ? 1.3 : 0.9); if (!wall) { g.audio.sfx('step_c', at, 0.5, 0.7); g.fx.puff(at, UP, [0.42, 0.4, 0.37], 0.7); } else { g.fx.puff(at, dir.clone().negate(), [0.6, 0.57, 0.52], 1); if (v > 3 && !this.dead && this.side != 'kit') { this.hp -= Math.min(12, v * 2); if (this.hp <= 0) this.die({ ...h, react: '' }); } } };
  }
  /** the spot on the body where a blow from over there arrives */
  mark(at: string, from: THREE.Vector3, o = new THREE.Vector3()) { const [b, up, out] = { face: ['head', 0.055, 0.1], jaw: ['head', 0.02, 0.075], chest: ['spine003', 0.02, 0.15], ribs: ['spine002', 0, 0.14], belly: ['spine001', 0.03, 0.13] }[at] as [string, number, number] ?? ['spine003', 0, 0.15]; this.a.bone(b).getWorldPosition(o); const x = from.x - o.x, z = from.z - o.z, l = Math.hypot(x, z) || 1, k = (out + (this.blocking && b == 'head' ? 0.17 : 0)) * this.a.s; o.x += (x / l) * k; o.z += (z / l) * k; o.y += up * this.a.s; return o; }
  /** while the body lies or falls somewhere, the person goes along */
  protected follow(x: number, z: number) { this.g.nav.move(this.pos, x, z); }
  private sprawl(dt: number) { const a = this.a, r = a.rag, h = r.hips(HIP); if (!a.root.visible && this.side != 'kit') return; const k = Math.min(1, dt * 7); this.follow((h.x - this.pos.x) * k, (h.z - this.pos.z) * k); if (this.dead) return; if (this.downT < 1.2) { const d = r.heading(DIR); if (r.faceUp) d.negate(); a.rise(); this.yaw = Math.atan2(d.x, d.z); if (this.side != 'kit') this.pos.y = this.g.groundY(this.pos); } }
  /** shared tail of every update: knock-down recovery and applying the transform */
  tickBody(dt: number) { this.stun = Math.max(0, this.stun - dt); if (this.a.rag && dt > 0) this.sprawl(dt); if (!this.dead && this.downT > 0) { this.downT -= dt; if (this.downT < 0.75 && this.a.clip?.hold) { this.a.clip.hold = false; this.a.clip.rate = -1.6; this.a.clip.t = Math.min(this.a.clip.t, 0.98); } if (this.downT <= 0) this.a.clip = null; } this.a.root.position.copy(this.pos); this.a.root.rotation.y = this.yaw; }
  slide(dt: number) { if (this.vel.lengthSq() > 0.0004) { this.g.nav.move(this.pos, this.vel.x * dt, this.vel.z * dt); this.vel.multiplyScalar(Math.exp(-6 * dt)); } }
  face(p: THREE.Vector3, dt: number, k = 8) { this.yaw = dampAngle(this.yaw, Math.atan2(p.x - this.pos.x, p.z - this.pos.z), k, dt); }
  dist(h: { pos: THREE.Vector3 }) { return Math.hypot(h.pos.x - this.pos.x, h.pos.z - this.pos.z) + Math.abs(h.pos.y - this.pos.y) * 1.5; }
  dispose() { this.a.dispose(); }
}
/** Follows a path on the nav grid, steps around people, and never stays stuck: without progress it sidesteps, then looks for a new way, then slips through whatever is pinning it. */
export class Mover { path: THREE.Vector3[] = []; goal: THREE.Vector3 | null = null; arrived = true; private cur = 0; private ax = 0; private az = 0; private win = 0; private tries = 0; private side = 1; private sideT = 0; private slip = 0; private pace = 1;
  constructor(private h: Human) {}
  go(p: THREE.Vector3) { if (this.goal && this.goal.distanceToSquared(p) < 0.35 && !this.arrived) return true; const r = this.h.g.nav.path(this.h.pos, p); this.goal = p.clone(); this.arrived = !r; this.path = r ?? []; this.mark(); return !!r; }
  stop() { this.path = []; this.arrived = true; this.goal = null; this.tries = 0; this.slip = 0; }
  private mark() { this.ax = this.h.pos.x; this.az = this.h.pos.z; this.win = 0; }
  /** walks; returns current speed */
  tick(dt: number, speed: number, turn = 9, strafeAt?: THREE.Vector3) {
    const h = this.h, g = h.g; let v = 0;
    if (this.path.length && h.stun <= 0 && h.downT <= 0) {
      const t = this.path[0], last = this.path.length == 1, dx = t.x - h.pos.x, dz = t.z - h.pos.z, d = Math.hypot(dx, dz); if (d < (last ? 0.3 : 0.42)) { this.path.shift(); if (!this.path.length) { this.arrived = true; this.tries = 0; } }
      else {
        v = Math.min(speed, last ? Math.max(0.9, d * 3) : speed); this.cur = damp(this.cur, v, 7, dt); const ux = dx / d, uz = dz / d; let mx = ux, mz = uz; this.slip -= dt; this.sideT -= dt;
        if (this.slip <= 0) { // give way: people ahead push the heading sideways, the more the nearer they are
          for (const o of g.humansNear(h.pos, 1.3)) { if (o == h || o.dead || (this.goal && Math.hypot(o.pos.x - this.goal.x, o.pos.z - this.goal.z) < 0.7)) continue; const ox = h.pos.x - o.pos.x, oz = h.pos.z - o.pos.z, l = Math.hypot(ox, oz) || 0.1; if (ox * ux + oz * uz > 0.35 * l) continue; const k = (1.3 - l) / l, s = Math.sign(ox * -uz + oz * ux || 1); mx += (ox * 0.5 - uz * l * s) * k; mz += (oz * 0.5 + ux * l * s) * k; }
          if (this.sideT > 0) { mx = ux * 0.25 - uz * this.side; mz = uz * 0.25 + ux * this.side; } }
        if (!strafeAt) { const f = mx * ux + mz * uz, w = Math.hypot(mx, mz) || 1; if (f < 0.3 * w) { /* giving way means going round, never backwards */ mx += ux * (0.3 * w - f); mz += uz * (0.3 * w - f); } }
        let l = Math.hypot(mx, mz) || 1, pace = 1; const dir = Math.atan2(mx, mz); let wx = mx / l, wz = mz / l; if (!strafeAt) { /* people turn first and walk where they face */ h.yaw = dampAngle(h.yaw, dir, turn, dt); const o = Math.atan2(Math.sin(dir - h.yaw), Math.cos(dir - h.yaw)), a = h.yaw + clamp(o, -0.45, 0.45); pace = clamp(1.25 - Math.abs(o) * 0.75, 0.12, 1); wx = Math.sin(a); wz = Math.cos(a); }
        const sx = wx * this.cur * pace * dt, sz = wz * this.cur * pace * dt; this.pace = pace; if (this.slip > 0) { h.pos.x += sx; h.pos.z += sz; } else g.nav.move(h.pos, sx, sz);
        if ((this.win += dt) > 0.7) { const went = Math.hypot(h.pos.x - this.ax, h.pos.z - this.az); if (went < this.cur * 0.7 * 0.3) { this.tries++; if (this.tries == 1) { this.side *= -1; this.sideT = 0.5; } else if (this.tries == 2) { const q = this.goal; if (q) { const r = g.nav.path(h.pos, q); if (r) this.path = r; } } else { this.slip = 0.9; this.tries = 0; } } else if (went > this.cur * 0.7 * 0.7 && this.sideT <= 0) this.tries = 0; this.mark(); }
        if (strafeAt) { h.face(strafeAt, dt); h.a.moveDir = Math.atan2(Math.sin(dir - h.yaw), Math.cos(dir - h.yaw)); } else h.a.moveDir = 0; } }
    else { this.cur = damp(this.cur, 0, 10, dt); this.mark(); }
    h.a.speed = damp(h.a.speed, v ? this.cur * this.pace : 0, 10, dt); return this.cur; }
}
