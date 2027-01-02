# HK Triad 香港九龍

A third-person open-world crime game that runs in the browser. Yip Chun-kit is nineteen, washes bowls on Cheung Lok Street, and does a friend a favour: carry one red envelope to a mahjong parlour.

![Cheung Lok Street](docs/screens/street.webp)

| | |
|---|---|
| ![Opening](docs/screens/dialogue.webp) | ![Night market](docs/screens/market.webp) |
| ![Mahjong parlour](docs/screens/parlour.webp) | ![Rooftops](docs/screens/rooftops.webp) |
| ![Gunfight](docs/screens/gunfight.webp) | ![Driving](docs/screens/driving.webp) |

Ah Man, Kwan, Auntie Ping and Sai Gau before and after the 0.1.2 models:

![The cast before and after](docs/screens/cast_before_after.webp)

Kit, the three thugs and Brother Shek before and after the 0.1.3 models:

![Kit and the crew before and after](docs/screens/crew_before_after.webp)

All pictures are frames from the running game at the High preset (`tools/dev/screens.js`).

## What is in it

- **One dense district:** a commercial street, night market, service lanes, noodle shop, cha chaan teng, mahjong parlour, Kit's flat, a rooftop route and a car park, all connected and entered without loading.
- **The harbour:** the Tsim Sha Tsui waterfront in the summer of 1996, with the Star Ferry, the Clock Tower, the Peninsula, Nathan Road, a tailor and dai pai dongs. Take the underground from Cheung Lok Street in free roam.
- **Chungking Mansions:** Nathan Road, the arcade, five floors, a staircase and the roof. Three jobs start here, among them **Stairs Only**: the lifts are dead, the boss is at the top, and you shoot your way up. Take the underground.
- **The island:** Aberdeen with its fish market, sampans, floating restaurant and hillside cemetery, Victoria Peak with the city below and the jungle path of Lugard Road, the beach at Repulse Bay, and Happy Valley, where you can bet on a horse race and watch it being run. Take the ferry from Tsim Sha Tsui, then the bus.
- **The Red Envelope:** the first mission, from the opening scene to an offer from Kwan. Dialogue choices, a brawl, a shootout, three ways out, seven checkpoints, failure and restart.
- **After it:** free roam with food, clothes, an arms dealer, a bed to save in, two repeatable jobs, turf to take, police attention and ranks.
- **Systems:** jog, walk, sprint, crouch, jump, vault, climb, cover, dodge, fist fights with combinations, guard, counter, grapple, things to pick up and swing (pipe, bottle, stool leg, chopper) and physical falls, four guns, cars and a scooter, left-hand traffic with signals, pedestrians with routines who panic and flee, gamepad support, and weather that drifts between rain and clear.

## Run it

Needs Node 22 and a desktop browser with WebGL 2.

```bash
npm ci
```

```bash
npm run dev
```

Then open http://localhost:5173.

## Controls

| Key | Action | Key | Action |
|---|---|---|---|
| W A S D | Move | Left mouse | Strike / fire (keep holding for a heavy kick) |
| Mouse | Look | Right mouse | Aim, or guard when unarmed (at the red glint: counter) |
| Shift | Sprint | R | Reload |
| Alt / Caps | Walk | 6–9, wheel | Choose weapon |
| Space | Jump, vault, climb | H | Holster |
| C | Crouch | G | Grapple: knee, then throw where you steer |
| X | Take or leave cover | V | Swap shoulder |
| Q | Dodge | F | Enter or leave a vehicle |
| E | Interact, talk, pick up | N | Horn |
| 0–5 | LEVEL: visual upgrades, live | T | Time: clock, day, night |
| Y | Weather: changes, dry, rain | Z | Slow time |
| Enter | Skip a scene | Esc | Pause |

## Build and deploy

```bash
npm run build
```

`dist/` uses relative paths only, so it works from any sub-folder. For GitHub Pages: set Settings > Pages > Source to **GitHub Actions**, then run *Deploy to GitHub Pages* from the Actions tab. It also runs on pushes to `main` and the development branch.

## Test

```bash
npm test
```

Builds the game, serves it from a sub-path, and plays it headless with a bot that uses the real input layer: the whole mission in one go, each leg of it on its own, free roam, save and continue, driving, police, and weapons. Any console error fails the run. It needs Playwright with Chromium (`npm i --no-save playwright && npx playwright install chromium`). Name a test to run just that one: `node tools/smoke.mjs drive`.

## Pictures of any LEVEL

```bash
npm run shots -- 0 1
```

Plays a recorded run (a sprint, pistol shots, one kill) in a headless browser, freezes it at three moments and saves each level to `shots/`. The same moment gives the same picture every time. Every upgrade is listed in `src/rendering/Level.ts`. After changing movement or combat, record the run again with `npm run shots -- --record`.

## Performance

| | Low | High |
|---|---|---|
| Draw calls, one dry street frame, LEVEL 4 (0.3.3: 487 to 557 on High) | 348 to 367 | 394 to 411 |
| The same at LEVEL 5, one sunny view | not measured | 514 |
| Time per frame at LEVEL 5 against 0.8.0, one wet street view at night | not measured | 24 % more |
| Triangles, the same frames | 1.4 to 1.8 M | 1.5 to 1.9 M |
| Time per frame against 0.3.3, twelve views in three places | not measured | 14 to 44 % less |
| Game logic per frame, median / 95th percentile | 0.9 / 4.9 ms | 1.0 / 5.5 ms |
| Pedestrians | 16 | 46 |

Measured in headless Chromium on a 4-core cloud machine without a GPU. **Frame rate on real graphics hardware has not been measured**, so the 60 FPS at 1080p target is unconfirmed. To check it: Graphics > Frame counter. If it is low, use the Medium or Low preset or the 30 FPS limit. By default the game also lowers its resolution, step by step, when it cannot hold the frame rate.

## Where things are

`src/core` loop and saves · `rendering` post-processing, light volume, materials, rain · `environment` the district · `characters` people, animation, player · `combat` · `ai` enemies, crowd, police, navigation · `vehicles` · `missions` · `audio` · `ui` · `input` · `persistence` · `physics`.

More: [ROADMAP](ROADMAP.md) with known issues, [ASSETS](ASSETS.md), [CREDITS](CREDITS.md), [CHANGELOG](CHANGELOG.md).
