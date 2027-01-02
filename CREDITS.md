# Credits and licences

Everything that ships in this repository is either original work made for HK Triad or listed here. Licences were read from the files inside each source package. The original web pages for Poly Haven and ambientCG could not be opened from the build machine, so those rows rest on the package's own notices.

## Needs attribution

| Files | Author | Licence |
|---|---|---|
| `public/assets/tex/decal_*.webp` (crack, stain, manhole, leak), `fx_*.webp` (puff, rain-splash, spark, soft-dot), and the grime detail mixed into the puddle and mask textures. Resized and converted to WebP. | Petar A. Mavrodiev, from the npm package `com.mavrodiev.asset-library` 1.4.0 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

The same credit is shipped with the game in `credits.txt`, linked from the Controls page.

## Characters

| What | Source | Licence |
|---|---|---|
| Base body, morphs, skins, eyes, brows, lashes, hair, clothes, shoes | MakeHuman (Data Collection AB, Joel Palmius, Jonas Hauquier) and community packs by Margaret Toigo, Elvaerwyn, culturalibre, RehmanPolanski, aethelraed, mindfront and wdg, through the npm package `ara3d-data` 1.4.0 | CC0 1.0 |
| Base locomotion and action clips (`ual_moves.glb`) | Quaternius, Universal Animation Library, through the demo files of the npm package `rigcheck` 0.1.2 | CC0 1.0 |
| Walk, jog, sprint and crouched walk (`Gait.ts`, `Stride.ts`) | Made in code for this project. The curves are typed in by hand from the average joint angles that gait studies publish; no recorded motion is included | This project |

The bodies, faces, hair and clothes of Kit, Ah Man, Kwan, Auntie Ping, Sai Gau, Brother Shek and the three Tung Luen thugs are original characters generated for this project with Higgsfield (Seedream 5.5 image, Meshy 7 mesh and rig) from text descriptions. Use follows the Higgsfield terms of the account that made it. Finger weights and the skeleton come from the CC0 sources above.

The rest of the cast, their proportions, colours and wardrobe are assembled by `tools/cast.py`. Combat, scene and seated poses are original (`src/characters/Poses.ts`). The motion capture clips in `ara3d-data` are not used.

## Surface textures

| Layer | Library | Source | Licence |
|---|---|---|---|
| asphalt | Higgsfield (Nano Banana) | generated for this project from the prompt in docs/TEXTURE_PROMPTS.md; no reference picture | generated, used under the Higgsfield terms of the account |
| pavement | Higgsfield (Nano Banana) | generated for this project from the prompt in docs/TEXTURE_PROMPTS.md; no reference picture | generated, used under the Higgsfield terms of the account |
| slate | Poly Haven | https://polyhaven.com/a/large_floor_tiles_02 | CC0 1.0 |
| plaster | Higgsfield (Nano Banana) | generated for this project from the prompt in docs/TEXTURE_PROMPTS.md; no reference picture | generated, used under the Higgsfield terms of the account |
| panel | ambientCG | https://ambientcg.com/view?id=Concrete008 | CC0 1.0 |
| streaked | ambientCG | https://ambientcg.com/view?id=Concrete028 | CC0 1.0 |
| concrete | ambientCG | https://ambientcg.com/view?id=Concrete034 | CC0 1.0 |
| paint | ambientCG | https://ambientcg.com/view?id=PaintedPlaster004 | CC0 1.0 |
| brick | ambientCG | https://ambientcg.com/view?id=Bricks051 | CC0 1.0 |
| metal | ambientCG | https://ambientcg.com/view?id=Metal041A | CC0 1.0 |
| brushed | ambientCG | https://ambientcg.com/view?id=Metal009 | CC0 1.0 |
| wood | ambientCG | https://ambientcg.com/view?id=Wood048 | CC0 1.0 |
| parquet | Poly Haven | https://polyhaven.com/a/rectangular_parquet | CC0 1.0 |
| terracotta | Poly Haven | https://polyhaven.com/a/floor_tiles_08 | CC0 1.0 |
| lino | Poly Haven | https://polyhaven.com/a/old_linoleum_flooring_01 | CC0 1.0 |
| marble | ambientCG | https://ambientcg.com/view?id=Marble012 | CC0 1.0 |
| ceiling | ambientCG | https://ambientcg.com/view?id=OfficeCeiling001 | CC0 1.0 |
| fabric | ambientCG | https://ambientcg.com/view?id=Fabric031 | CC0 1.0 |
| plastic | ambientCG | https://ambientcg.com/view?id=Plastic010 | CC0 1.0 |
| sand | Poly Haven | https://polyhaven.com/a/coast_sand_01 | CC0 1.0 |
| gravel | Poly Haven (Amal Kumar) | https://polyhaven.com/a/rocky_trail | CC0 1.0 |
| moss | Poly Haven (Rob Tuytel) | https://polyhaven.com/a/mossy_rock | CC0 1.0 |
| grass | Poly Haven | https://polyhaven.com/a/leafy_grass | CC0 1.0 |
| litter | Poly Haven | https://polyhaven.com/a/brown_mud_leaves_01 | CC0 1.0 |

These were generated for this project by its owner with Google Nano Banana Pro, from the prompts in docs/TEXTURE_PROMPTS.md: facadetile, mosaic, penny, shutter, corrugated, bamboo, rivet (tram and ferry paint), quay, rock, rubber, diamond, oldwood, skin, denim, jersey, knit, wool, leather, silk, trainer, bluing, phosphate, grip, walnut, shoe (glove leather), chrome, vinyl. They are used under the terms of the owner's Google account.

Rust, peeling paint, glaze, canvas, cardboard and the product packaging sheet are original.

## Sound

| Sound | Author | Source | Licence |
|---|---|---|---|
| Bed-Drone-Deep-Loop | Fission9 | https://freesound.org/people/Fission9/sounds/567220/ | CC0 1.0 |
| Bed-Room-Tone | Sheyvan | https://freesound.org/people/Sheyvan/sounds/570015/ | CC0 1.0 |
| Bell-Tibetan-Bowl | dersinnsspace | https://freesound.org/people/dersinnsspace/sounds/421829/ | CC0 1.0 |
| Boom-Low-Distant | NenadSimic | https://freesound.org/people/NenadSimic/sounds/149966/ | CC0 1.0 |
| Detail-Drip | Legnalegna55 | https://freesound.org/people/Legnalegna55/sounds/543649/ | CC0 1.0 |
| Detail-Neon-Hum | ftpalad | https://freesound.org/people/ftpalad/sounds/119910/ | CC0 1.0 |
| Detail-Tube-Buzz | Nox_Sound | https://freesound.org/people/Nox_Sound/sounds/553075/ | CC0 1.0 |
| Door-Metal-Slam | Lunardrive | https://freesound.org/people/Lunardrive/sounds/48980/ | CC0 1.0 |
| Door-Wood-Open-Close | amholma | https://freesound.org/people/amholma/sounds/344360/ | CC0 1.0 |
| Glass-Break-Bottle | dasebr | https://freesound.org/people/dasebr/sounds/212698/ | CC0 1.0 |
| Mid-Rain-On-Canopy | soundrecorder7 | https://freesound.org/people/soundrecorder7/sounds/167034/ | CC0 1.0 |
| Mid-Rain-Steady-Close | loopbasedmusic | https://freesound.org/people/loopbasedmusic/sounds/157487/ | CC0 1.0 |
| Mid-Ventilation-Hum | moai15 | https://freesound.org/people/moai15/sounds/336387/ | CC0 1.0 |
| Riser-Cymbal-Swell | rubberduckie | https://freesound.org/people/rubberduckie/sounds/219836/ | CC0 1.0 |
| Spark-Zap-Short | elliott.klein | https://freesound.org/people/elliott.klein/sounds/189630/ | CC0 1.0 |
| Thunder-Distant-Rumble | Kragnour | https://freesound.org/people/Kragnour/sounds/473864/ | CC0 1.0 |
| Thunder-Mid-Crack-Rumble | Fission9 | https://freesound.org/people/Fission9/sounds/534023/ | CC0 1.0 |
| Whoosh-Stick | Dalesome | https://freesound.org/people/Dalesome/sounds/352719/ | CC0 1.0 |
| Wood-Crack | utsuru | https://freesound.org/people/utsuru/sounds/183450/ | CC0 1.0 |

All other recordings (gunshots, reloads, casings, footsteps, impacts, crowd, kitchen, traffic, car, siren and voice efforts) come from the npm package `game-sound-effects` 0.2.6, whose sounds are CC0 1.0: by [Kenney](https://kenney.nl), and by authors on [OpenGameArt](https://opengameart.org) and [Freesound](https://freesound.org) (FSD50K subset).

The water, cicadas, ship's horn and hoofbeats are our own, synthesised by `tools/build_area_audio.py`.

The music is original and synthesised in the browser (`src/audio/Music.ts`).

## Fonts

Noto Sans TC and Noto Serif TC, © The Noto Project Authors, [SIL Open Font License 1.1](https://openfontlicense.org), through `@fontsource`.

Dela Gothic One, © The Dela Gothic Project Authors, SIL Open Font License 1.1, in the title, as outlines in `src/ui/logo.svg`.

## Code libraries

three.js (MIT), meshoptimizer's simplifier, which comes with three.js (MIT), Rapier (`@dimforge/rapier3d-compat`, Apache 2.0). Build only: Vite (MIT), TypeScript (Apache 2.0).

## Original

Story, characters, dialogue, signs, shop names, packaging, vehicles, weapons, trees, buildings, interiors, interface and code. The gangs, people and businesses are fictional. Product names are invented; the weapons are original models of generic period types.
