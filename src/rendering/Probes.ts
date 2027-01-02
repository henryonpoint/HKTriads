import * as THREE from 'three';
import { U } from './Materials';
/** what the capture needs from the game: where walls are, how bright a place is, and a way to clear the set */
export interface Site { /** metres to the next wall, or null */ wall(p: THREE.Vector3, d: THREE.Vector3, max: number): number | null; lum(p: THREE.Vector3): number; /** people, cars and rain off the set, and back */ clear(on: boolean): void }
const SIZE = 256, AX = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];
/**
 * LEVEL 5: light from pictures. Where the player stands, the place is photographed in every direction with its full range of brightness,
 * one side per picture drawn, filtered for every roughness, and faded in over the one before. Glass, lacquer, tiles and wet steel then
 * mirror the room they are in, at any hour, and a box measured to the walls puts the lamps in the reflection where the lamps are.
 */
export class Probes {
  private cam: THREE.CubeCamera; private raw: THREE.WebGLCubeRenderTarget; private pm: THREE.PMREMGenerator; private slot: (THREE.WebGLRenderTarget | null)[] = [null, null];
  /** which of the two is shown; -1 is the one picture of the whole area */ private cur = -1; face = -1; private fade = 0; private at = new THREE.Vector3(); private room = ''; private day = -1; private rest = 0; private next = { p: new THREE.Vector3(), room: '', day: 0 }; taken = 0;
  constructor(private gl: THREE.WebGLRenderer, private scene: THREE.Scene, private site: Site) {}
  private make() {
    this.raw = new THREE.WebGLCubeRenderTarget(SIZE, { type: THREE.HalfFloatType, generateMipmaps: false }); this.cam = new THREE.CubeCamera(0.15, 300, this.raw); this.cam.coordinateSystem = this.gl.coordinateSystem; this.cam.updateCoordinateSystem(); for (const c of this.cam.children) { c.layers.set(0); c.layers.enable(1); c.layers.enable(2); } this.pm = new THREE.PMREMGenerator(this.gl);
  }
  get on() { return this.cur >= 0; }
  /** back to the one picture. The caller puts it into the scene again */
  off() { if (this.cur < 0 && this.face < 0) return false; this.cur = this.face = -1; this.fade = 0; U.uEnvK.value = 0; U.uPbOn.value = 0; for (const b of [U.uPbA.value, U.uPbB.value]) b[2].set(-1, -1, -1); return true; }
  /** how far the walls are: the middle of five looks in each direction, so that a chair does not count as a wall */
  private measure(p: THREE.Vector3, b: THREE.Vector3[]) {
    b[0].copy(p); const o = new THREE.Vector3(), d = new THREE.Vector3(); let open = 0; for (let a = 0; a < 3; a++) for (const s of [-1, 1]) { const L: number[] = []; d.copy(AX[a]).multiplyScalar(s); for (let i = 0; i < 5; i++) { o.copy(p); if (i) o.addScaledVector(AX[(a + 1 + (i & 1)) % 3], i < 3 ? 0.35 : -0.35); L.push(this.site.wall(o, d, 40) ?? 40); } const m = L.sort((x, y) => x - y)[2]; if (m >= 40) open++; b[s < 0 ? 1 : 2].setComponent(a, p.getComponent(a) + s * (m + 0.02)); } /* the floor is as good as flat: exact */ if (open > 3) b[2].copy(b[1]).subScalar(1);
  }
  /** once per picture. `p`: eye height of whoever the picture is about; `fast`: seconds to leave between two */
  tick(p: THREE.Vector3, room: string, day: number, dt: number, wait = 1) {
    this.rest -= dt;
    if (this.face >= 0) { // one side at a time
      if (this.face < 6) { const g = this.gl, t = g.getRenderTarget(), r = U.uReflOn.value, K = this.cam; U.uReflOn.value = 0; this.site.clear(true); g.setRenderTarget(this.raw, this.face); g.clear(); g.render(this.scene, K.children[this.face] as THREE.PerspectiveCamera); this.site.clear(false); g.setRenderTarget(t); U.uReflOn.value = r; this.face++; return; }
      const to = this.cur == 0 ? 1 : 0, t = this.gl.getRenderTarget(); this.slot[to] = this.pm.fromCubemap(this.raw.texture, this.slot[to] as any) as any; this.gl.setRenderTarget(t); U.uEnvB.value = this.slot[to].texture; this.measure(this.next.p, U.uPbB.value); U.uPbL.value.y = this.site.lum(this.next.p); if (this.cur < 0) U.uPbL.value.x = -1; U.uPbOn.value = 1; this.face = -1; this.fade = 0.0001; this.taken++; return;
    }
    if (this.fade > 0) { this.fade = Math.min(1, this.fade + Math.min(dt, 0.05) / 0.7); U.uEnvK.value = this.fade * this.fade * (3 - 2 * this.fade); if (this.fade < 1) return; this.cur = this.cur == 0 ? 1 : 0; this.scene.environment = this.slot[this.cur].texture; U.uPbA.value.forEach((v, i) => v.copy(U.uPbB.value[i])); U.uPbL.value.x = U.uPbL.value.y; U.uEnvK.value = 0; this.fade = 0; this.at.copy(this.next.p); this.room = this.next.room; this.day = this.next.day; this.rest = wait; return; }
    if (this.cur >= 0 && (this.rest > 0 || (room == this.room && Math.abs(day - this.day) < 0.15 && p.distanceToSquared(this.at) < (room ? 25 : 64) && Math.abs(p.y - this.at.y) < 1.6))) return;
    if (!this.cam) this.make(); this.next.p.copy(p); this.next.room = room; this.next.day = day; this.cam.position.copy(p); this.cam.updateMatrixWorld(true); this.face = 0;
  }
}
