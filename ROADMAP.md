# Roadmap

| Phase | State |
|---|---|
| 1 Graphical benchmark street | Playable. Below the photoreal target, see *Known issues* |
| 2 Gameplay benchmark | Playable |
| 3 District | Playable: one street, market, lanes, five interiors, roofs, car park |
| 4 The Red Envelope | Playable from start to finish |
| 5 Sandbox | First version: two repeatable jobs, one turf, shops, police, ranks |
| 6 Expansion | Started: the harbour, the island and Chungking Mansions, with its own missions |

## Known issues

**Looks**
- The leads and the three thugs are generated models. Larger fights reuse the same three faces. Their hair is solid rather than stranded, fingers are soft in close-up, and faces only blink, talk, smile and frown.
- Everyone else is a parametric MakeHuman body, which shows next to the leads. They hold up at gameplay distance; in close-up, skin, hair and eyes fall short of a modern console game.
- Vehicles are modelled in code. LEVEL 1 gives them real shapes; LEVEL 5 adds creases, a clear coat and a new bus. They are still plainer than scanned or artist-made cars: no dents, no cabin detail up close. They mirror a picture of the street taken without people or traffic in it.
- Fruit, fish balls and pots on the stalls are low in detail at LEVEL 0. Interiors are sparsely dressed.
- Several crowd models repeat with different colours and proportions.

- At LEVEL 5 the clutter is placed by rule, not by an artist, and the clothes are drawn on bodies of eleven shapes: no loose skirts, open jackets or creases that follow the movement.
- The shadow that trees throw is fixed at load, so it does not follow the breeze. Street lamps light people but throw no shadow of them.
- At LEVEL 0 the advert on the side of the bus is squashed until it cannot be read. LEVEL 1 fixes it.

- Chungking Mansions is known for the many South Asian and African people who live and work there. The crowd models all look East Asian, so the building is missing most of its real faces.

- Sunbeams follow the buildings only, not people or cars, and the cones under lamps are not broken by what stands in them. Reflections of a place are up to 8 m out of date while you walk.

**Play**
- Dialogue is subtitled, with no recorded voices. The crowd murmur is generic, not Cantonese.
- Police are plain-clothes CID only. No uniformed officers or patrol cars.
- Fights are posed by hand and by physics, without motion capture, and have no finishers that use the surroundings. People who are shot still fall with one recorded animation. Cars have no opening doors.
- There is day, night and weather, but no sunrise or sunset. Cheung Lok Street has direct sun only at LEVEL 5; below that it is overcast by day. The street life does not follow the clock.
- Streaming is not built. Each part of the city loads on its own, with a page load between them.

**Not verified**
- Frame rate on a real GPU, and how long the mission takes a person (the brief asks for 10 to 15 minutes; the bot skips scenes and walks straight lines).
- Sound balance by ear, a physical gamepad, and browsers other than Chromium.

## Next

1. Measure on real hardware and tune the presets. Still simple at LEVEL 1: window cages, awnings, shop shelves and the buildings themselves.
2. Bring Uncle Fai, the gunman in the suit and the most common passers-by up to the standard of the leads.
3. Artist-quality taxi, minibus and bus.
4. Voices, then a second story mission.
5. Hong Kong before the handover: seven places are in. Next: an underground station and train to ride, trams and ferries that move, the story carried into the new places, then streaming between them.
