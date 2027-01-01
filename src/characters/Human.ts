import * as THREE from 'three';
import { Actor } from './Actor';
import { clamp, damp, dampAngle, rnd } from '../core/util';
import type { Game } from '../core/Game';
export interface Hurt { dmg: number; dir: THREE.Vector3; kind: 'fist' | 'gun' | 'car' | 'fall'; part?: 'head' | 'torso' | 'legs'; push?: number; down?: boolean; by?: Human; stun?: number }
let UID = 1;
/** Anything with a body: shared health, knock-back, knock-down, death and ray hit-tests. */
export class Human {
  uid = UID++; pos = new THREE.Vector3(); vel = new THREE.Vector3(); yaw = 0; hp = 100; max = 100; dead = false; downT = 0; stun = 0; crouching = false; side: 'kit' | 'civ' | 'rival' | 'triad' | 'police' = 'civ'; blocking = false; lastHit = 0; name = ''; onHurt: (h: Hurt) => void; onDeath: () => void; ko = false;
  constructor(public g: Game, public a: Actor) { g.scene.add(a.root); a.onStep = () => this.step(); }
  get fwd() { return new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  eye(o = new THREE.Vector3()) { return o.set(this.pos.x, this.pos.y + (this.crouching ? 0.95 : 1.52) * this.a.s, this.pos.z); }
  chest(o = new THREE.Vector3()) { return o.set(this.pos.x, this.pos.y + (this.downT > 0 || this.dead ? 0.25 : this.crouching ? 0.7 : 1.2) * this.a.s, this.pos.z); }
  step() { const d = this.pos.distanceTo(this.g.audio.ear); if (d > 16) return; const s = this.a.speed, out = this.g.outdoors(this.pos); this.g.audio.sfx(this.g.surface(this.pos), this.pos, (0.1 + Math.min(s, 6) * 0.055) * (this.side == 'kit' ? 0.75 : 0.8), 1, 1.4); if (out && Math.random() < 0.4) this.g.audio.sfx('splash', this.pos, 0.03 + s * 0.012, 1.3, 1.3); if (out && s > 2.4) this.g.fx.splash(this.pos); }
  /** segment test against body capsule and head; returns distance and part */
  ray(o: THREE.Vector3, d: THREE.Vector3, max: number): { t: number; part: Hurt['part'] } | null {
    if (this.ko && this.dead) return null; const dx = this.pos.x - o.x, dz = this.pos.z - o.z, L = d.x * d.x + d.z * d.z, t = L > 1e-6 ? (dx * d.x + dz * d.z) / L : 0; if (t < -0.5 || t > max + 0.5) return null; const px = o.x + d.x * t - this.pos.x, pz = o.z + d.z * t - this.pos.z, r = Math.hypot(px, pz), y = o.y + d.y * t - this.pos.y; if (r > 0.34) return null;
    if (this.downT > 0 || this.dead) return y > 0 && y < 0.45 && r < 0.34 ? { t, part: 'torso' } : null; const h = (this.crouching ? 1.15 : 1.72) * this.a.s, hd = h - 0.13; if (y > h + 0.04 || y < 0) return null; const e = Math.hypot(r, y - hd); if (y > hd - 0.13) return e < 0.155 ? { t, part: 'head' } : null; return r < (y > h * 0.5 ? 0.27 : 0.21) ? { t, part: y > h * 0.5 ? 'torso' : 'legs' } : null; }
  hurt(h: Hurt) {
    if (this.dead) return; let d = h.dmg; if (h.part == 'head') d *= h.kind == 'gun' ? 2.8 : 1.2; if (h.part == 'legs') d *= 0.65; this.hp -= d; this.lastHit = this.g.t; this.a.hurt(h.dir, h.kind == 'gun' ? 0.7 : 0.55 + Math.min(h.dmg, 30) / 40); this.stun = Math.max(this.stun, h.stun ?? 0.25); this.vel.addScaledVector(h.dir, h.push ?? 0.5); this.a.mat.userData.hurt.value = clamp(1 - this.hp / this.max); this.onHurt?.(h); if (this.hp <= 0) this.die(h); else if (h.down && this.downT <= 0) this.knock(h); else if (Math.random() < 0.6) this.g.audio.sfx('gasp', this.pos, 0.3, this.a.id[0] == 'f' ? 1.35 : rnd(0.85, 1)); }
  knock(h: Hurt) { this.downT = 2.3; this.yaw = Math.atan2(-h.dir.x, -h.dir.z); this.a.move = null; this.a.playClip('Death01', 1.7, true, 0.12); this.g.audio.sfx('soft', this.pos, 0.6); }
  die(h: Hurt) { this.hp = 0; this.dead = true; this.ko = true; this.downT = 99; if (h.kind == 'gun' || h.kind == 'fist') this.yaw = Math.atan2(-h.dir.x, -h.dir.z); this.a.move = null; this.a.aim = 0; this.a.talking = 0; this.a.look = null; this.a.playClip('Death01', 1.35, true, 0.08); this.g.audio.sfx('scream', this.pos, 0.22, this.a.id[0] == 'f' ? 1.5 : 0.95); setTimeout(() => this.g.audio.sfx('soft', this.pos, 0.7), 500); this.onDeath?.(); }
  /** shared tail of every update: knock-down recovery and applying the transform */
  tickBody(dt: number) { this.stun = Math.max(0, this.stun - dt); if (!this.dead && this.downT > 0) { this.downT -= dt; if (this.downT < 0.75 && this.a.clip?.hold) { this.a.clip.hold = false; this.a.clip.rate = -1.6; this.a.clip.t = Math.min(this.a.clip.t, 0.98); } if (this.downT <= 0) this.a.clip = null; } this.a.root.position.copy(this.pos); this.a.root.rotation.y = this.yaw; }
  slide(dt: number) { if (this.vel.lengthSq() > 0.0004) { this.g.nav.move(this.pos, this.vel.x * dt, this.vel.z * dt); this.vel.multiplyScalar(Math.exp(-6 * dt)); } }
  face(p: THREE.Vector3, dt: number, k = 8) { this.yaw = dampAngle(this.yaw, Math.atan2(p.x - this.pos.x, p.z - this.pos.z), k, dt); }
  dist(h: { pos: THREE.Vector3 }) { return Math.hypot(h.pos.x - this.pos.x, h.pos.z - this.pos.z) + Math.abs(h.pos.y - this.pos.y) * 1.5; }
  dispose() { this.a.dispose(); }
}
/** follows a path on the nav grid */
export class Mover { path: THREE.Vector3[] = []; goal: THREE.Vector3 | null = null; private re = 0; stuck = 0; arrived = true; private cur = 0;
  constructor(private h: Human) {}
  go(p: THREE.Vector3) { if (this.goal && this.goal.distanceToSquared(p) < 0.35 && !this.arrived) return true; const r = this.h.g.nav.path(this.h.pos, p); this.goal = p.clone(); this.arrived = !r; this.path = r ?? []; this.stuck = 0; return !!r; }
  stop() { this.path = []; this.arrived = true; this.goal = null; }
  /** walks; returns current speed */
  tick(dt: number, speed: number, turn = 9, strafeAt?: THREE.Vector3) { const h = this.h; let v = 0; if (this.path.length && h.stun <= 0 && h.downT <= 0) { const t = this.path[0], dx = t.x - h.pos.x, dz = t.z - h.pos.z, d = Math.hypot(dx, dz); if (d < 0.3) { this.path.shift(); if (!this.path.length) this.arrived = true; } else { v = Math.min(speed, this.path.length == 1 ? Math.max(0.9, d * 3) : speed); this.cur = damp(this.cur, v, 7, dt); const dir = Math.atan2(dx, dz), ox = h.pos.x, oz = h.pos.z; h.g.nav.move(h.pos, (dx / d) * this.cur * dt, (dz / d) * this.cur * dt); if (Math.hypot(h.pos.x - ox, h.pos.z - oz) < this.cur * dt * 0.3) { this.stuck += dt; if (this.stuck > 0.7) { const g = this.goal; this.stop(); if (g) this.go(g); } } else this.stuck = 0; if (strafeAt) { h.face(strafeAt, dt); h.a.moveDir = Math.atan2(Math.sin(dir - h.yaw), Math.cos(dir - h.yaw)); } else { h.yaw = dampAngle(h.yaw, dir, turn, dt); h.a.moveDir = 0; } } } else this.cur = damp(this.cur, 0, 10, dt); h.a.speed = damp(h.a.speed, v ? this.cur : 0, 10, dt); return this.cur; }
}
