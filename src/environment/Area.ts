import type * as THREE from 'three';
import type { Builder } from './Builder';
import type { District } from './District';
import type { Backdrop } from './Backdrop';
import type { Director } from '../missions/Director';
import type { Game } from '../core/Game';
import type { World } from './World';
import { harbour } from './Harbour';
import { mansions } from './Mansions';
import { aberdeen } from './Aberdeen';
import { peak } from './Peak';
import { beach } from './Beach';
import { valley } from './Valley';
type XZ = [number, number];
/** A part of Hong Kong that is loaded on its own. Every part is built inside the same box as Cheung Lok Street (x -28 to 57, z -80 to 80), so light, rain and path finding need no changes. What an area leaves out, it shares with the street. */
export interface Area {
  id: string; name: [string, string]; build(b: Builder): District; backdrop(k: Backdrop): void; extra?(w: World): void;
  /** sheet of signs, if not the usual one */ signs?: string;
  /** where you arrive: x, y, z and the way you face */ spawn: [number, number, number, number];
  /** walking network of the crowd */ walk: { pts: XZ[]; links: XZ[] };
  /** lanes of the traffic, which of them each car starts on and how far along, and the crossings that stop it */ lanes: () => THREE.Vector3[][]; stops: { x: number; z: number; axis: 'x' | 'z' }[]; road(p: THREE.Vector3): boolean;
  /** clear sky by day, 0-1 */ sunny: number; /** LEVEL 5: 1 = paving laid in bays with dark bands */ pave?: number; /** how little the walls have suffered, 0-1 */ care: number; /** up to four stretches of road for the tyre marks: x0, z0, x1, z1, runs along x?, two lane centres, half width */ roads: number[][];
  /** does this walker have to wait for the lights before going on to (x, z)? */ wait(p: THREE.Vector3, x: number, z: number): boolean;
  ground(p: THREE.Vector3): number; where(p: THREE.Vector3): [string, string]; rooms: Record<string, [string, string]>; map: [number, number, number, number, string][]; police: XZ[]; release: [number, number, number, number];
  /** pictures behind the title: from, looking at, to, looking at, lens */ menu: [number[], number[], number[], number[], number][];
  /** how thick the air is over the far view, and whether windows too small to draw are gathered into points of light */ haze?: number; spark?: number;
  /** walkable ground above the street: height, x0, z0, x1, z1 */ floors?: [number, number, number, number, number][];
  /** for tools/tests/area.js: where to go next to change floors on the way to m */ step?(p: THREE.Vector3, m: THREE.Vector3): [number, number] | null;
  /** for tools/tests/area.js: what can be bought, who talks, who has the errand and what it is called in the save */ test: { buys: string[]; talks: string[]; errand?: [string, string] };
  /** people with a name who live here: id, model, name, colour of the clothes */ cast: [string, string, string, string][];
  update?(g: Game, dt: number): void; sound?(g: Game): void; roam(M: Director): Promise<void>; /** loudness of the traffic bed */ traffic: number;
}
export const AREAS: Record<string, Area> = { mansions, harbour, aberdeen, peak, beach, valley };
