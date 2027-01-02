/** One number for how far the picture has been pushed: 0 is the look of version 0.1.3, 5 is everything. Every visual upgrade asks `at(n)`, or reads uLevel in a shader, so 0 always stays what it was. */
export const MAX_LEVEL = 5;
/** what each level adds on top of the one below. Keep this list in step with the code */
export const UPGRADES: { level: number; name: string }[] = [
  { level: 1, name: 'Hands and weapons draw back from walls instead of going into them' },
  { level: 1, name: 'Distant windows, their reflections and the skyline no longer sparkle when the view turns' },
  { level: 1, name: 'Modelled guns, vehicles and street objects in place of the simple shapes' },
  { level: 2, name: 'Layered materials: paint over primer over steel, render over concrete, with rust, silt, moss, dust and water lying on top by height' },
  { level: 2, name: 'Streets dry out after rain and dust settles; footprints and tyre marks press the top layer down' },
  { level: 3, name: 'Photographs on every surface at their real size, with height, occlusion and roughness worked out of the picture, from three sides on curved things' },
  { level: 3, name: 'Cloth, leather, skin, blued steel, walnut, chrome and vinyl from close-up pictures at their real size' },
  { level: 3, name: 'The tropics: mildew, sun-bleached paint, water beading on cold metal and tile. 16 samples along slanted surfaces' },
  { level: 4, name: 'People, vehicles and boats cast their true outline in the sun, on the ground, on walls and on each other' },
  { level: 4, name: 'Trees with twigs of drawn leaves that stir in the breeze and let the sun shine through' },
  { level: 4, name: 'Distant towers with bays, air conditioners, washing, corridors, curtain walls and roof tanks' },
  { level: 4, name: 'Clearer days: less milk in the air, deeper shade, the eye no longer over-opens in the shade' },
  { level: 5, name: 'Daylight with real contrast: a strong sun, blue sky light in the shade, warm light back from the ground, clean air and lit clouds' },
  { level: 5, name: 'Paving slab by slab, poured concrete in bays, repainted walls, stains and damp where water runs' },
  { level: 5, name: 'The city behind the streets: windows set into the wall, air conditioners, washing, balconies, shops at the foot, wooded hills' },
  { level: 5, name: 'Everybody in the street in clothes of their own, with glasses, hats and bags' },
  { level: 5, name: 'Things along the walls and on the squares: crates, gas bottles, trolleys, door shrines, planters, meters, notices, litter' },
  { level: 5, name: 'Vehicles: a double-decker of the nineties, creased bodywork, framed windows, and lacquer and glass that mirror the street' },
  { level: 5, name: 'Film look: bottle green shadows, amber lamps, a red glow round lights, grain; slow motion drawn in smeared steps' },
  { level: 5, name: 'Skin, hair, eyes and the folds of cloth shaded for what they are; baseball caps with a proper peak' },
  { level: 5, name: 'Relief you can look into: joints, bricks and holes in tiles have depth, and far surfaces no longer glitter' },
  { level: 5, name: 'Light from pictures: each place is photographed in full range where you stand, and shiny things mirror that room' },
  { level: 5, name: 'Shade where things meet, measured by the horizon round every spot and tinted by the walls' },
  { level: 5, name: 'Light in the air: sunbeams between buildings, cones under lamps and headlamps, drifting haze' },
  { level: 5, name: 'A film lens: backgrounds fall out of focus in close scenes and while aiming, with oval lights' },
  { level: 5, name: 'Colour grading by place: street, tube-lit rooms, kitchens, guesthouse, club, roof and daylight each have a look' },
];
export const uLevel = { value: 0 };
const heard: ((n: number) => void)[] = [];
export const level = () => uLevel.value;
export const at = (n: number) => uLevel.value >= n;
export function setLevel(n: number) { n = Math.max(0, Math.min(MAX_LEVEL, Math.round(Number(n)) || 0)); if (n == uLevel.value) return; uLevel.value = n; for (const f of heard) f(n); }
/** for upgrades that must build or free something when they switch */
export const onLevel = (f: (n: number) => void) => void heard.push(f);
