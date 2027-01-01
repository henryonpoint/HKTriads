import * as THREE from 'three';
import { Actor, loadClips } from '../../src/characters/Actor';
import { MOVE, POSE } from '../../src/characters/Poses';
(async () => {
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); document.body.append(r.domElement);
  const s = new THREE.Scene(); s.background = new THREE.Color(0x777777); s.add(new THREE.GridHelper(40, 80)); const clips = await loadClips();
  // plain material: the game material needs the light volume
  const plain = (a: Actor) => { const m = new THREE.MeshStandardMaterial({ map: (a.mat as any).map }); a.mesh.material = m; };
  s.add(new THREE.HemisphereLight(0xffffff, 0x666666, 2.4)); const d = new THREE.DirectionalLight(0xffffff, 2); d.position.set(2, 5, 4); s.add(d);
  const cam = new THREE.PerspectiveCamera(28, innerWidth / innerHeight, 0.1, 100); let list: Actor[] = [];
  (window as any).show = async (rows: any[], yaw = 0.5, perRow = 8) => { for (const a of list) a.dispose(); list = []; let i = 0;
    for (const c of rows) { const a = await Actor.make(c.id ?? 'kit'); plain(a); s.add(a.root); a.root.position.set((i % perRow - (Math.min(perRow, rows.length) - 1) / 2) * 1.25, 0, 0); a.root.position.y = -Math.floor(i / perRow) * 2.25; a.root.rotation.y = yaw; if (c.pose) a.setPose(c.pose, c.b); if (c.b) a.poseMix = c.mix ?? 0.5; if (c.stance) a.stance = c.stance; if (c.speed) a.speed = c.speed; if (c.dir) a.moveDir = c.dir; if (c.crouch) a.crouch = c.crouch; if (c.aim) a.aim = 1; if (c.pitch) a.aimPitch = c.pitch; if (c.two) a.twoHand = true; if (c.air) a.air = 1;
      if (c.clip) a.playClip(c.clip, 1, true); for (let k = 0; k < (c.n ?? 40); k++) a.update(1 / 60); if (c.move) { a.play(c.move); const t = c.t ?? MOVE[c.move].hit ?? 0.3; for (let k = 0; k < Math.round(t * 60); k++) a.update(1 / 60); } list.push(a); i++; }
    const n = Math.ceil(rows.length / perRow), w = Math.min(perRow, rows.length) * 1.25, h = n * 2.25; cam.position.set(0, 1 - ((n - 1) * 2.25) / 2, Math.max(h, w / cam.aspect) / (2 * Math.tan((14 * Math.PI) / 180)) + 0.6); cam.lookAt(0, cam.position.y, 0); r.render(s, cam); return clips; };
  (window as any).ready = 1;
})();
