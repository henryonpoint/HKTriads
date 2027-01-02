import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../rendering/Materials';
import { casts } from '../rendering/Sun';
/** What lies around in a Kowloon back street and fits a hand: picked up, swung a few times, and gone. +y runs from the fist to the far end. */
export interface Tool { id: string; name: string; /** blows before it gives up */ hits: number; dmg: number; reach: number; snd: string; blade: boolean; /** what is left when it breaks */ end: 'glass' | 'plank' | 'metal' }
export const TOOLS: Record<string, Tool> = {
  chopper: { id: 'chopper', name: 'Chopper 西瓜刀', hits: 9, dmg: 1.9, reach: 0.25, snd: 'metal', blade: true, end: 'metal' },
  pipe: { id: 'pipe', name: 'Water pipe 水喉通', hits: 12, dmg: 1.6, reach: 0.3, snd: 'clang', blade: false, end: 'metal' },
  bottle: { id: 'bottle', name: 'Beer bottle 啤酒樽', hits: 2, dmg: 1.7, reach: 0.12, snd: 'glass', blade: false, end: 'glass' },
  plank: { id: 'plank', name: 'Stool leg 櫈腳', hits: 5, dmg: 1.5, reach: 0.25, snd: 'plank', blade: false, end: 'plank' },
};
let mat: THREE.Material; const paint = (g: THREE.BufferGeometry, c: number) => { const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
const turn = (p: [number, number][], c: number, n = 14) => paint(new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(q[0], q[1])), n), c), rod = (r0: number, r1: number, y0: number, y1: number, c: number, n = 12) => paint(new THREE.CylinderGeometry(r1, r0, y1 - y0, n).translate(0, (y0 + y1) / 2, 0), c);
export function toolMesh(id: string): THREE.Mesh {
  const p: THREE.BufferGeometry[] = [];
  if (id == 'chopper') { const s = new THREE.Shape(); s.moveTo(-0.014, 0.065); s.lineTo(-0.02, 0.33); s.quadraticCurveTo(-0.016, 0.385, 0.014, 0.4); s.quadraticCurveTo(0.036, 0.36, 0.034, 0.3); s.lineTo(0.022, 0.065); p.push(paint(new THREE.ExtrudeGeometry(s, { depth: 0.0026, bevelEnabled: true, bevelThickness: 0.0009, bevelSize: 0.0016, bevelSegments: 1, curveSegments: 6 }).translate(0, 0, -0.0013).rotateY(-Math.PI / 2), 0xb4b8bc), rod(0.0135, 0.0125, -0.065, 0.06, 0x3a1f12, 10), rod(0.016, 0.016, 0.056, 0.07, 0x55585c, 10)); }
  else if (id == 'pipe') p.push(rod(0.0135, 0.0135, -0.1, 0.5, 0x7d7a74), rod(0.02, 0.02, 0.47, 0.525, 0x6a5a48, 8), rod(0.0175, 0.0175, 0.455, 0.47, 0x8a8880, 8));
  else if (id == 'bottle') p.push(turn([[0, 0.235], [0.03, 0.234], [0.034, 0.226], [0.034, 0.1], [0.03, 0.075], [0.016, 0.04], [0.0135, -0.03], [0.0155, -0.034], [0.0155, -0.045], [0.011, -0.047]], 0x143f22, 18), turn([[0.0345, 0.205], [0.0345, 0.125]], 0xcabf9a, 18));
  else p.push(rod(0.014, 0.022, -0.1, 0.42, 0x8f2a1e, 8), rod(0.01, 0.01, 0.4, 0.45, 0xb08a58, 6));
  mat ??= litMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.45, side: THREE.DoubleSide }, 'tool'); const m = new THREE.Mesh(mergeGeometries(p), mat as THREE.MeshStandardMaterial); m.name = 'tool'; return casts(m) as THREE.Mesh; }
