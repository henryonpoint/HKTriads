import * as THREE from 'three';
import { Actor } from '../characters/Actor';
import { Enemy } from './Enemy';
import { clamp, rnd } from '../core/util';
import type { Game } from '../core/Game';
/** Plain-clothes CID response. Heat rises with witnessed crimes, falls once nobody has eyes on you. */
export class Police {
  heat = 0; level = 0; enabled = true; private spawnT = 0; unseen = 0; private busy = false; private arrest = 0; last = new THREE.Vector3(); private sirenT = 0;
  constructor(private g: Game) {}
  get cops() { return this.g.enemies.filter((e) => e.side == 'police'); }
  reset() { this.heat = this.level = 0; this.unseen = 0; this.arrest = 0; }
  report(n: number, p: THREE.Vector3) { if (!this.enabled || this.g.menuOn) return; const seen = this.g.crowd.peds.some((c) => c.on && !c.dead && c.pos.distanceTo(p) < 24) || this.cops.some((c) => !c.dead && c.pos.distanceTo(p) < 30); if (!seen) n *= 0.25; this.heat = clamp(this.heat + n, 0, 3.4); this.last.copy(p); this.unseen = 0; }
  private async spawn() { this.busy = true; const g = this.g, c = g.player.pos, L = [[-7, -60], [7, 60], [-7, 60], [7, -60], [37, -58], [37, 56], [-7, 20], [7, -14], [37, 0], [18, 40]].map(([x, z]) => new THREE.Vector3(x, 0.1, z)).filter((p) => { const d = p.distanceTo(c); return d > 20 && d < 75 && (d > 45 || !g.phys.clear(g.cam.position, p.clone().setY(1.5), 1)); }).sort((a, b) => a.distanceTo(c) - b.distanceTo(c)); const p = L[0]; if (p) for (let i = 0; i < 2; i++) { const a = await Actor.make(i ? 'suit2' : 'suit1', i ? '#8f9db5' : '#b9b3a6'); const e = new Enemy(g, a, { pos: p.clone().add(new THREE.Vector3(i * 0.9, 0, 0)), side: 'police', group: 'cid', gun: this.level > 1 ? 'pistol' : undefined, hp: 95, skill: 0.9 + this.level * 0.12, name: 'CID' }); e.drops = false; g.enemies.push(e); e.alert(this.last); e.known.copy(this.last); } this.busy = false; }
  update(dt: number) { const g = this.g, P = g.player; if (!this.enabled) { this.heat = 0; } const cops = this.cops.filter((c) => !c.dead); const see = cops.some((c) => c.state == 'fight' && g.t - c.seen < 1.5); this.unseen = see ? 0 : this.unseen + dt; const lv = Math.min(3, Math.ceil(this.heat - 0.45)); if (lv != this.level) { if (lv > this.level) { g.audio.sfx('siren', new THREE.Vector3(P.pos.x + 40, 3, P.pos.z + 40), 0.8, 1, 14); if (this.level == 0) g.ui.hint('Police are looking for you. Break line of sight and stay quiet.'); setTimeout(() => g.ui.hint(null), 5000); } this.level = Math.max(0, lv); for (const c of cops) if (this.level > 1 && !c.gun) c.skill = 1.2; if (!this.level) { for (const c of cops) { c.state = 'idle'; c.home.set(-7, 0.1, 60); } } } if (this.unseen > 9) this.heat = Math.max(0, this.heat - dt * 0.085); this.spawnT -= dt; if (this.level > 0 && !this.busy && this.spawnT < 0 && cops.length < this.level * 2 - 1) { this.spawnT = 14 - this.level * 3; this.spawn(); } if (!this.level) for (const c of cops) if (c.pos.distanceTo(P.pos) > 40) { g.enemies.splice(g.enemies.indexOf(c), 1); c.dispose(); }
    if (this.level > 0 && (this.sirenT -= dt) < 0) { this.sirenT = 11; g.audio.sfx('siren', new THREE.Vector3(P.pos.x + rnd(-60, 60), 3, P.pos.z + 50), 0.6, 1, 14); }
    // cornered and unarmed: arrest instead of a shoot-out
    const near = cops.filter((c) => c.dist(P) < 1.7 && !c.downT).length; if (near && P.st == 'free' && P.a.speed < 0.6 && !P.gun && !P.attack && this.level) { this.arrest += dt; if (this.arrest > 1.6) { this.reset(); g.dir.arrested(); } } else this.arrest = Math.max(0, this.arrest - dt); }
}
