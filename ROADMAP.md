# Roadmap

| Phase | State |
|---|---|
| 1 Graphical benchmark street | Playable. Below the photoreal target, see *Known issues* |
| 2 Gameplay benchmark | Playable |
| 3 District | Playable: one street, market, lanes, five interiors, roofs, car park |
| 4 The Red Envelope | Playable from start to finish |
| 5 Sandbox | First version: two repeatable jobs, one turf, shops, police, ranks |
| 6 Expansion | Not started |

## Known issues

**Looks**
- The leads and the three thugs are generated models. Larger fights reuse the same three faces. Their hair is solid rather than stranded, fingers are soft in close-up, and faces only blink, talk, smile and frown.
- Everyone else is a parametric MakeHuman body, which shows next to the leads. They hold up at gameplay distance; in close-up, skin, hair and eyes fall short of a modern console game.
- Vehicles are modelled in code. Shapes and materials are simple next to scanned or artist-made cars.
- Fruit, fish balls and pots on the stalls are low in detail. Interiors are sparsely dressed.
- Several crowd models repeat with different colours and proportions.

- LEVEL 2 to 5 are empty. They are the place for the coming visual upgrades.
- The advert on the side of the bus is upside down.

**Play**
- Dialogue is subtitled, with no recorded voices. The crowd murmur is generic, not Cantonese.
- Police are plain-clothes CID only. No uniformed officers or patrol cars.
- Melee has no environmental finishers. Cars have no opening doors.
- Time stays at night; rain varies. No full day cycle.
- Streaming is not built. The district loads once (about 44 MB of assets).

**Not verified**
- Frame rate on a real GPU, and how long the mission takes a person (the brief asks for 10 to 15 minutes; the bot skips scenes and walks straight lines).
- Sound balance by ear, a physical gamepad, and browsers other than Chromium.

## Next

1. Measure on real hardware and tune the presets. Fill LEVEL 1 to 5: a richer street is the first aim.
2. Bring Uncle Fai, the gunman in the suit and the most common passers-by up to the standard of the leads.
3. Artist-quality taxi, minibus and bus.
4. Voices, then a second story mission.
5. Day cycle, then a second district with streaming.
