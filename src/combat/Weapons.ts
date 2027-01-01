import * as THREE from 'three';
import { casts } from '../rendering/Sun';
import { litMaterial } from '../rendering/Materials';
import { fineGun, gunMats } from '../models/Guns';
import { level, onLevel } from '../rendering/Level';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export interface Gun { id: string; name: string; dmg: number; rpm: number; mag: number; auto: boolean; pellets: number; spread: number; recoil: number; range: number; snd: string; sndRate: number; two: boolean; price: number; reload: number; muzzle: [number, number, number] }
export const GUNS: Record<string, Gun> = {
  pistol: { id: 'pistol', name: 'Black Star 7.62', dmg: 36, rpm: 330, mag: 8, auto: false, pellets: 1, spread: 0.008, recoil: 1, range: 70, snd: 'gun', sndRate: 1, two: false, price: 0, reload: 1, muzzle: [0, 0.062, 0.2] },
  smg: { id: 'smg', name: 'Shum Shui 9mm', dmg: 19, rpm: 780, mag: 30, auto: true, pellets: 1, spread: 0.022, recoil: 0.55, range: 50, snd: 'gun', sndRate: 1.22, two: true, price: 2600, reload: 0.85, muzzle: [0, 0.075, 0.36] },
  shotgun: { id: 'shotgun', name: 'Dock Pump 12G', dmg: 15, rpm: 72, mag: 6, auto: false, pellets: 8, spread: 0.055, recoil: 2.4, range: 26, snd: 'gun', sndRate: 0.66, two: true, price: 3400, reload: 0.6, muzzle: [0, 0.07, 0.7] },
  rifle: { id: 'rifle', name: 'Type 56 carbine', dmg: 44, rpm: 560, mag: 30, auto: true, pellets: 1, spread: 0.014, recoil: 1.15, range: 120, snd: 'gun', sndRate: 0.84, two: true, price: 5200, reload: 0.75, muzzle: [0, 0.07, 0.66] },
};
const M: Record<string, THREE.MeshStandardMaterial> = {}; const mat = () => (M.metal ??= Object.assign(litMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.75 }, 'gun')));
const box = (w, h, d, x, y, z, c, rx = 0) => { const g = new THREE.BoxGeometry(w, h, d, 1, 1, 1); g.rotateX(rx); g.translate(x, y, z); return col(g, c); }, cyl = (r, l, x, y, z, c, n = 12) => { const g = new THREE.CylinderGeometry(r, r, l, n); g.rotateX(Math.PI / 2); g.translate(x, y, z); return col(g, c); };
const col = (g: THREE.BufferGeometry, c: number) => { const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const ST = 0x2b2c30, DK = 0x141416, WD = 0x4a2513, BR = 0x6f7178;
/** gun models: origin at the web of the hand, +z muzzle, +y up */
export function gunMesh(id: string): THREE.Group {
  const p: THREE.BufferGeometry[] = [], slide: THREE.BufferGeometry[] = []; if (id == 'pistol') { slide.push(box(0.026, 0.03, 0.19, 0, 0.062, 0.085, ST), box(0.022, 0.006, 0.188, 0, 0.08, 0.085, ST), cyl(0.0065, 0.012, 0, 0.064, 0.184, DK), box(0.004, 0.007, 0.008, 0, 0.0865, 0.17, DK), box(0.014, 0.008, 0.008, 0, 0.087, -0.002, DK)); for (let i = 0; i < 6; i++) slide.push(box(0.0275, 0.022, 0.003, 0, 0.062, 0.006 + i * 0.0065, DK)); p.push(box(0.022, 0.018, 0.15, 0, 0.038, 0.09, ST), box(0.025, 0.098, 0.044, 0, -0.012, 0.004, ST, 0.2), box(0.03, 0.082, 0.036, 0, -0.014, 0.004, WD, 0.2), box(0.027, 0.008, 0.048, 0, -0.063, -0.008, DK, 0.2), box(0.006, 0.004, 0.05, 0, 0.004, 0.055, ST), box(0.006, 0.03, 0.004, 0, 0.018, 0.08, ST), box(0.005, 0.02, 0.005, 0, 0.018, 0.05, DK, -0.2), box(0.008, 0.016, 0.012, 0, 0.068, -0.014, DK, -0.4)); }
  else if (id == 'smg') p.push(box(0.04, 0.058, 0.26, 0, 0.07, 0.08, ST), cyl(0.013, 0.16, 0, 0.075, 0.28, DK), cyl(0.02, 0.05, 0, 0.075, 0.24, ST), box(0.028, 0.1, 0.042, 0, -0.01, 0, DK, 0.16), box(0.022, 0.19, 0.032, 0, -0.06, 0.1, BR), box(0.012, 0.02, 0.18, 0, 0.08, -0.13, ST), box(0.02, 0.09, 0.014, 0, 0.055, -0.22, DK), box(0.006, 0.022, 0.006, 0, 0.11, 0.19, DK));
  else if (id == 'shotgun') p.push(cyl(0.013, 0.56, 0, 0.08, 0.42, ST), cyl(0.012, 0.44, 0, 0.05, 0.38, DK), cyl(0.023, 0.17, 0, 0.05, 0.36, WD, 10), box(0.036, 0.062, 0.2, 0, 0.065, 0.06, ST), box(0.03, 0.05, 0.16, 0, 0.03, -0.08, WD, 0.3), box(0.034, 0.1, 0.24, 0, -0.005, -0.25, WD, 0.16), box(0.036, 0.12, 0.016, 0, -0.022, -0.372, DK, 0.1));
  else p.push(box(0.036, 0.055, 0.28, 0, 0.065, 0.06, ST), cyl(0.0095, 0.36, 0, 0.07, 0.48, DK), cyl(0.008, 0.2, 0, 0.096, 0.33, ST), box(0.04, 0.045, 0.19, 0, 0.065, 0.3, WD), box(0.03, 0.1, 0.04, 0, -0.01, -0.01, WD, 0.24), box(0.032, 0.085, 0.27, 0, 0.03, -0.22, WD, 0.1), box(0.026, 0.11, 0.05, 0, -0.015, 0.12, ST, -0.2), box(0.026, 0.09, 0.048, 0, -0.1, 0.155, ST, -0.5), box(0.005, 0.045, 0.006, 0, 0.1, 0.62, DK), box(0.02, 0.014, 0.1, 0, 0.1, 0.03, ST));
  const g = new THREE.Group(), m = new THREE.Mesh(mergeGeometries(p), mat()); g.add(m); if (slide.length) { const s = new THREE.Mesh(mergeGeometries(slide), mat()); s.name = 'slide'; g.add(s); } const mz = new THREE.Object3D(); mz.position.set(...GUNS[id].muzzle); mz.name = 'muzzle'; g.add(mz); const f = fineGun(id); g.add(f.g); if (f.slide) g.getObjectByName('slide').add(f.slide); showGuns(); casts(g); return g; }
/** LEVEL 0 shows the simple guns, LEVEL 1 and up the detailed ones */
/** every gun once, both versions, for the loading screen to upload */
export const warmGuns = () => { const g = new THREE.Group(); Object.keys(GUNS).forEach((id, i) => { const o = gunMesh(id); o.position.x = i * 0.4; g.add(o); }); mat().visible = true; for (const m of gunMats()) m.visible = true; return g; };
export const showGuns = () => { const n = level() >= 1; mat().visible = !n; for (const m of gunMats()) m.visible = n; }; onLevel(showGuns);
/** put an object into the right (or left) hand: object +z = fingers, +y = thumb side */
export function grip(a: { bone(n: string): THREE.Bone }, o: THREE.Object3D, left = false, off = 0.075) { const b = a.bone(left ? 'handL' : 'handR'); const M4 = new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0)); o.quaternion.setFromRotationMatrix(M4); o.position.set(left ? 0.03 : -0.03, off, 0.012); b.add(casts(o)); }
