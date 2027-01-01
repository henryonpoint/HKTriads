import * as THREE from 'three';
import { Actor, loadClips } from '../../src/characters/Actor';
import { MOVE, POSE } from '../../src/characters/Poses';
import { LIFT } from '../../src/characters/Ragdoll';
(async () => {
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); document.body.append(r.domElement);
  const s = new THREE.Scene(); s.background = new THREE.Color(0x777777); s.add(new THREE.GridHelper(40, 80)); const clips = await loadClips();
  // plain material: the game material needs the light volume
  const plain = (a: Actor) => { const m = new THREE.MeshStandardMaterial({ map: (a.mat as any).map }); a.mesh.material = m; };
  s.add(new THREE.HemisphereLight(0xffffff, 0x666666, 2.4)); const d = new THREE.DirectionalLight(0xffffff, 2); d.position.set(2, 5, 4); s.add(d);
  const cam = new THREE.PerspectiveCamera(28, innerWidth / innerHeight, 0.1, 100); let list: Actor[] = [];
  (window as any).show = async (rows: any[], yaw = 0.5, perRow = 8) => { for (const a of list) a.dispose(); list = []; let i = 0;
    for (const c of rows) { const a = await Actor.make(c.id ?? 'kit'); plain(a); s.add(a.root); a.root.position.set((i % perRow - (Math.min(perRow, rows.length) - 1) / 2) * 1.25, 0, 0); a.root.position.y = -Math.floor(i / perRow) * 2.25; a.root.rotation.y = c.yaw ?? yaw; if (c.pose) a.setPose(c.pose, c.b); if (c.b) a.poseMix = c.mix ?? 0.5; if (c.stance) a.stance = c.stance; if (c.speed) a.speed = c.speed; if (c.dir) a.moveDir = c.dir; if (c.crouch) a.crouch = c.crouch; if (c.aim) a.aim = 1; if (c.pitch) a.aimPitch = c.pitch; if (c.two) a.twoHand = true; if (c.air) a.air = 1;
      if (c.clip) { a.playClip(c.clip, c.hold !== undefined ? 0.0001 : 1, true, c.hold ?? 0); } for (let k = 0; k < (c.n ?? 40); k++) a.update(1 / 60); if (c.move) { a.play(c.move); const t = c.t ?? MOVE[c.move].hit ?? 0.3; for (let k = 0; k < Math.round(t * 60); k++) a.update(1 / 60); } 
      // a knock-down on flat ground, seen `ft` seconds in: same numbers as Human.topple
      if (c.fall) { const y = a.root.position.y, n = c.push ?? 3, R = c.fall, ph: any = { ground: () => y, cast: () => null }, f = new THREE.Vector3(0, 0, -1).applyQuaternion(a.root.quaternion), sd = new THREE.Vector3(f.z, 0, -f.x).multiplyScalar(R == 'rSideL' ? 0.5 : R == 'rSideR' ? -0.5 : 0.05), at = a.root.position.clone(); a.fall(ph, f.clone().multiplyScalar(0.5 + n * 0.36), f.clone().add(sd).multiplyScalar(1.3 + n * 0.5), /^r(Face|Side|Up)/.test(R) ? 'head' : 'torso', c.lift ?? LIFT(R, n)); for (let k = 0; k < Math.round(c.ft * 60); k++) a.update(1 / 60); const h = a.rag!.hips(); a.root.position.x -= h.x - at.x; a.root.position.z -= h.z - at.z; }
      a.root.updateMatrixWorld(true); list.push(a); i++; }
    const n = Math.ceil(rows.length / perRow), w = Math.min(perRow, rows.length) * 1.25, h = n * 2.25; cam.position.set(0, 1 - ((n - 1) * 2.25) / 2, Math.max(h, w / cam.aspect) / (2 * Math.tan((14 * Math.PI) / 180)) + 0.6); cam.lookAt(0, cam.position.y, 0); r.render(s, cam); return clips; };
  /** joints of the bodies on show, in their own body space */
  (window as any).joints = (names: string[]) => list.map((a) => Object.fromEntries(names.map((n) => [n, a.root.worldToLocal(a.bone(n).getWorldPosition(new THREE.Vector3())).divideScalar(a.s).toArray().map((v) => +v.toFixed(3))])));
  (window as any).ready = 1;
})();
