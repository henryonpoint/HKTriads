# Asset manifest

Licences and authors are in [CREDITS.md](CREDITS.md). Built files live in `public/assets`; each has a script that makes it again.

| Output | Script | Input |
|---|---|---|
| `chars/*.glb`, 14 people and the base clips | `tools/build_characters.sh <dir>`, cast in `tools/cast.py` | npm `ara3d-data@1.4.0`, `rigcheck@0.1.2` |
| `chars/{kit,man,kwan,ping,gau,shek,thug1,thug2,thug3}.glb`, the leads and the three thugs | `tools/build_hero.py <ara3d assets> <moves.glb> <id>` | `tools/source/<id>.glb`, generated with Higgsfield; finger weights from `ara3d-data` |
| `tex/0–31`, decals, particles, masks | `tools/build_textures.py <package dir>` | npm `com.mavrodiev.asset-library@1.4.0` |
| `tex/0`, `1`, `3` (asphalt, pavement, plaster) | `tools/build_surfaces.py`, after `build_textures.py` | pictures in `tools/source/surfaces`, generated with Higgsfield, 2.25 credits |
| `tex/32`, packaging sheet, 64 products | `tools/build_goods.mjs`, art in `tools/goods.html` | original |
| `signs/atlas.webp`, `src/environment/signs.json` | `tools/build_signs.mjs`, art in `tools/signs.html` | original |
| `audio/*.mp3` | `tools/build_audio.sh <dir>` | npm `game-sound-effects@0.2.6`, `com.mavrodiev.asset-library@1.4.0` |
| Buildings, props, vehicles, weapons | built in code at load (`src/environment`, `src/vehicles/Models.ts`, `src/combat/Weapons.ts`; detailed versions for LEVEL 1 in `src/models`) | original |

To get the inputs, run `npm pack <name>@<version>` and unpack each into its own folder. `<dir>` holds `ara3d-data/`, `rigcheck/`, `gse/` (the sound package) and `com.mavrodiev.asset-library/`, each with its `package/` folder. `build_textures.py` rewrites `layers.json`, so run `build_goods.mjs` after adding the `goods` layer back at the end of that list. The two `.mjs` scripts need the dev server running.

## Generated with Higgsfield

Kit, Ah Man, Kwan, Auntie Ping, Sai Gau, Brother Shek and the three Tung Luen thugs, 44 credits each. Kit was made twice, so 440 in all: reference image 1 (Seedream 5.5, text prompt only, no real person as reference), image to 3D 38 (Meshy 7), rigging 5. Checked in Blender and in the game before use. The rig has no fingers or face shapes; `tools/build_hero.py` adds them, and stores a skin mask in the alpha of the colour map.

## Tools that were not used, and why

- **Poly Haven, ambientCG, Mixamo:** not reachable from the build machine. Poly Haven and ambientCG textures came through an npm package that redistributes them.
- **Compression:** textures are WebP, not KTX2, and meshes are plain GLB, not Meshopt or Draco.
