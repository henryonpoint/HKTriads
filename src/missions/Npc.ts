import * as THREE from 'three';
import { Human, Mover } from '../characters/Human';
import { Actor } from '../characters/Actor';
import type { Game } from '../core/Game';
/** Story character: posed, walks where told, turns to whoever it is talking to. */
export class Npc extends Human { mv = new Mover(this); speed = 1.35; faceAt: (() => THREE.Vector3) | null = null; idlePose = 'stand'; gesture = 0; private g1 = 0; shown = true;
  constructor(g: Game, a: Actor, name: string, side: Human['side'] = 'triad') { super(g, a); this.name = name; this.side = side; this.hp = this.max = 400; }
  at(p: THREE.Vector3 | [number, number, number], yaw = 0, pose = 'stand') { Array.isArray(p) ? this.pos.set(...p) : this.pos.copy(p); this.yaw = yaw; this.idlePose = pose; this.mv.stop(); this.a.setPose(pose); this.dead = this.ko = false; this.downT = 0; this.a.clip = null; this.a.clipW = 0; this.hp = this.max; this.show(true); this.a.speed = 0; this.faceAt = null; this.tickBody(0); return this; }
  show(v: boolean) { this.shown = v; this.a.root.visible = v; if (!v) this.pos.y = -40; return this; }
  say(d: number) { this.a.talking = d; this.gesture = d; }
  tick(dt: number) { if (!this.shown) return; if (this.dead || this.downT > 0) { this.a.speed = 0; this.tickBody(dt); return; } this.mv.tick(dt, this.speed); if (this.mv.path.length) { this.pos.y += (this.g.groundY(this.pos) - this.pos.y) * Math.min(1, dt * 12); this.a.setPose(null); } else { if (this.faceAt && !['sit', 'eat1', 'mj1'].includes(this.idlePose)) this.face(this.faceAt(), dt, 5); if (this.gesture > 0) { this.gesture -= dt; this.g1 += dt; if (this.idlePose == 'stand' || this.idlePose == 'hips' || this.idlePose == 'fold') { this.a.setPose('talk1', Math.sin(this.g1 * 0.9) > 0 ? 'talk2' : 'stand'); this.a.poseMix = 0.5 + 0.5 * Math.sin(this.g1 * 1.7); } } else this.a.setPose(this.idlePose); } this.a.look = this.faceAt ? this.faceAt() : null; this.slide(dt); this.tickBody(dt); } }
