import * as THREE from 'three';
export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** frame-rate independent approach */
export const damp = (a: number, b: number, k: number, dt: number) => lerp(a, b, 1 - Math.exp(-k * dt));
export const wrap = (a: number) => { a = (a + Math.PI) % (Math.PI * 2); return a < 0 ? a + Math.PI : a - Math.PI; };
export const dampAngle = (a: number, b: number, k: number, dt: number) => a + wrap(b - a) * (1 - Math.exp(-k * dt));
export const turnTo = (a: number, b: number, max: number) => a + clamp(wrap(b - a), -max, max);
export class Rng { constructor(public s = 1) {} next() { let t = (this.s += 0x6d2b79f5); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; } f(a = 0, b = 1) { return a + (b - a) * this.next(); } i(n: number) { return (this.next() * n) | 0; } pick<T>(a: readonly T[]): T { return a[this.i(a.length)]; } chance(p: number) { return this.next() < p; } }
/** every dice roll comes from here, so the same seed and the same input give the same run. Sound has its own stream: whether audio is allowed to play must not change the picture */
export const dice = new Rng(1997), soundDice = new Rng(852);
export const rand = () => dice.next(), rnd = (a = 0, b = 1) => dice.f(a, b), pick = <T>(a: readonly T[]): T => dice.pick(a);
export const sRand = () => soundDice.next(), sRnd = (a = 0, b = 1) => soundDice.f(a, b), sPick = <T>(a: readonly T[]): T => soundDice.pick(a);
export const reseed = (n = 1997) => { dice.s = n; soundDice.s = n ^ 852; };
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** sRGB hex -> linear rgb triple */
export const lin = (hex: number | string): [number, number, number] => { const c = new THREE.Color(hex as any); return [c.r, c.g, c.b]; };
export const asset = (p: string) => `${import.meta.env.BASE_URL}assets/${p}`;
export const nextFrame = () => new Promise<void>((r) => setTimeout(r, 0));
