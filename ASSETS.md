# Asset manifest

Licences and authors are in [CREDITS.md](CREDITS.md). Built files live in `public/assets`; each has a script that makes it again.

| Output | Script | Input |
|---|---|---|
| `chars/*.glb`, 22 people and the base clips | `tools/build_characters.sh <dir>`, cast in `tools/cast.py` | npm `ara3d-data@1.4.0`, `rigcheck@0.1.2` |
| `tex/0–31`, decals, particles, masks | `tools/build_textures.py <package dir>` | npm `com.mavrodiev.asset-library@1.4.0` |
| `tex/32`, packaging sheet, 64 products | `tools/build_goods.mjs`, art in `tools/goods.html` | original |
| `signs/atlas.webp`, `src/environment/signs.json` | `tools/build_signs.mjs`, art in `tools/signs.html` | original |
| `audio/*.mp3` | `tools/build_audio.sh <dir>` | npm `game-sound-effects@0.2.6`, `com.mavrodiev.asset-library@1.4.0` |
| Buildings, props, vehicles, weapons | built in code at load (`src/environment`, `src/vehicles/Models.ts`, `src/combat/Weapons.ts`) | original |

To get the inputs, run `npm pack <name>@<version>` and unpack each into its own folder. `<dir>` holds `ara3d-data/`, `rigcheck/`, `gse/` (the sound package) and `com.mavrodiev.asset-library/`, each with its `package/` folder. `build_textures.py` rewrites `layers.json`, so run `build_goods.mjs` after adding the `goods` layer back at the end of that list. The two `.mjs` scripts need the dev server running.

## Tools that were not used, and why

- **Higgsfield:** connected, nothing generated and no credits spent. Quoted costs were 1 credit an image, 38 for image to 3D, 5 for rigging. The build machine's network also refuses its download host.
- **Blender, Poly Haven, ambientCG, Mixamo:** not reachable from the build machine. Poly Haven and ambientCG textures came through an npm package that redistributes them.
- **Compression:** textures are WebP, not KTX2, and meshes are plain GLB, not Meshopt or Draco.
