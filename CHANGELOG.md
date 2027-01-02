# Changelog

## 0.9.1

How people move, and cars that stood in the road instead of on it. At every LEVEL.

- **Walking and running are rebuilt.** The old steps were bent into shape by eye. The new ones follow the average hip, knee and foot angles published in gait studies, for an easy walk, a brisk walk, a jog and a sprint. Feet stay where they land, knees give, and hips, shoulders and arms follow. A second layer that twisted the body on top of that is gone.
- **Kit sets off at a walk** and falls into a jog when he has some way to go. Before, he always jogged outdoors.
- **Not everybody walks alike.** Women, older people and heavy men have their own walk.
- **Crouching:** a proper low walk, a hand resting when he kneels, and no more arms straight up or out in front.
- **Jumping:** a running jump carries the stride on, and a standing one no longer holds the arms out like wings.
- **Mahjong players** who hear shots get down behind their chairs. They used to lie face down on the table.
- **Cars no longer sink.** The springs of heavier cars were capped too low to carry them, so a car you drove sank 25 to 30 cm into the road.

## 0.9.0

Six upgrades to how the picture is made, all at LEVEL 5. LEVELs 0 to 4 look as they did.

- **Textures:** joints, bricks and holes now have depth you can look into, worked out from the height that was already in the pictures. Fine relief far away makes a surface duller instead of glittering, and hollows no longer shine.
- **Light from pictures (HDR):** until now one picture, taken once in the middle of the map, was mirrored everywhere, so a room in Chungking Mansions reflected Nathan Road. Now the game photographs the place you are in, in full range, one side per frame, and fades it in. The reflection is fitted to the walls of the room. The pictures are taken inside the game, not downloaded.
- **Shade in corners (ambient occlusion):** measured by the horizon round every spot. Chairs, kerbs and crates stand on the ground, and the black smears along walls are gone.
- **Light in the air:** sunbeams between buildings, cones of light under lamps and in front of cars at night, brighter air when you look towards a lamp, and haze that drifts.
- **Depth of field:** a proper lens with blur in front of and behind the focus, oval lights, and focus that moves from one face to the next. New: the background softens while you aim.
- **Colour grading:** seven looks in place of one for the whole city: rain street, tube-lit rooms, kitchens, club, guesthouse, roof, day. They fade as you walk from place to place, and skin keeps its own colour. The red club has shape in it again, and the yellow cast indoors is gone. Graphics > Film look switches it off.
- On the Low preset only the textures, the light in the air and the grading are on.

Costs: about a quarter more time per frame at LEVEL 5 on a computer without a graphics card. Not measured on a real one.

## 0.8.0

Chungking Mansions, and a fight all the way up it.

**Chungking Mansions** (MTR from Cheung Lok Street or the harbour)

- Nathan Road outside, and a building you can walk from the arcade to the roof: ground-floor arcade of money changers, saris, watches, spices and curry counters; the messes on the first floor; a garment workshop on the second; Auntie Mei's guesthouse on the third, with a room to sleep and save in; the Double Nine club on the fourth; and the back of the big letters on the roof. Lifts and a real staircase join them.
- Everything in it is made in code. No new pictures or models from outside.

**Missions**

- **Stairs Only 行樓梯:** the lifts are dead and the Pineapple King is at the top. Shoot your way up, floor by floor: gates on the landings, milk tea and rounds on the half landings, a phone call in the guesthouse corridor, a talk over a tin of fruit, and the King on the roof in the rain with a rifle. Each floor is a checkpoint, so dying or closing the page starts you on that floor again.
- **Pineapple 菠蘿:** a suitcase in room 3-09, and a polite man who would like it back.
- **Room Service 送上門:** boxes of curry for the other floors, as often as you like.

**Fixed**

- Rubbish bags at LEVEL 5 were about four times too big everywhere in the city.
- An area with a sign its lettering sheet does not hold no longer stops the game from loading.

**Tests**

- New parts `area mansions` and `stairs only`, which plays the whole climb in three pieces.

## 0.7.0

Fighting, from the ground up, and a first scene with some mouth on it.

**Fighting**

- Kit answers at once: the first blow lands 0.15 s after the button, and the next one follows as soon as the last has landed. Five different runs of blows instead of one, each ending with the one that puts a man down.
- He closes the gap himself: a man 3.6 m away is reached and hit in about a third of a second.
- The guard comes up out of the start or the end of a blow. A thug's guard gives way when it has taken enough, and the thugs block less often.
- A red glint shows where a blow will come from. Raise the guard at that moment and Kit counters.
- Blows weigh more: longer stops, a kick of the lens, a deeper thud, blood from the mouth, and slow motion for heavy hits late in a long run. A counter in red shows the run.
- **Things to swing:** water pipe, beer bottle, stool leg and chopper. Pick them up with [E]. They wear out, and the bottle breaks. Some thugs bring their own, and drop it.
- Thugs take turns faster, come closer, and talk.
- The camera stays nearer, leans towards the men who matter, turns to the one being hit if the mouse is left alone, and no longer waits behind a post. No car prompts in the middle of a fight.

**Story**

- Chapter cards, a name card for Sai Gau, and a new conversation in Fuk Wing Lane about what is not in a pineapple bun.

**Tests**

- New part `fight hands`: reaction time, runs of blows, reach, breaking a guard, and all four weapons. The suite now runs as many browsers as the memory allows.

## 0.6.1

- The opening shot no longer overtakes the people in the street. It flew forward faster than they walk, so everybody with their back to you seemed to slide backwards. The camera now comes down like a crane.
- Flicker: neon signs no longer blink in and out of the wet road (the mirror picture had lost its depth precision), the reflection no longer pops in when the camera comes down, walls that shared one place no longer fight for the same pixels (some 300 m² in the main street alone), and the film grain is finer and runs at 24 pictures a second.
- On slower computers the sharpness no longer changes in the middle of a film shot, but waits for the next cut.
- Folded arms are now really folded: both forearms lie across the chest and can be seen.
- New test `opening`: nobody slides backwards, and the mirror in the road holds still.
- People in the street no longer walk right up to the camera behind the title.

## 0.6.0

The look of Hong Kong cinema, and vehicles that belong in it. All of it is made in code: no new pictures or models from outside.

**LEVEL 5**

- **Vehicles:** the double-decker is new: cream band and roof, aluminium window frames with sliding top panes, rivets, engine louvres, stacked lamps, an emergency exit upstairs, adverts and a route display at the back. Taxi, car, van and minibus have creased sides, straighter bonnets, slimmer bumpers, gutters, hinges and visible door gaps. Paint has a clear coat and glass mirrors the street.
- **Film look:** bottle green shadows, amber lamps, a red glow round bright lights, and grain; gentle by day, strong by night. Switch it off under *Film look (level 5)* in the settings.
- **People:** skin, hair, eyes and folds of cloth are shaded more like the real thing, and baseball caps have a proper peak.

It costs about 3 % more time per frame than LEVEL 5 in 0.5.0 with five vehicles in view, measured without a GPU and with the film look switched on.

**At every LEVEL**

- **Slow time:** press Z for about four and a half seconds of slow motion. It recovers in sixteen. At LEVEL 5 the crowd smears into steps of light round the one you follow.
- **A new title:** HK香港 TRIAD in printed red block letters.

**Fixed**

- Raindrops on paint and glass no longer break up into flickering squares a few metres away (LEVEL 5).

## 0.5.0

Realism by daylight. LEVEL 5 is filled and is the new default. Nothing here comes from new pictures or models from outside.

**LEVEL 5**

- **Daylight:** a strong sun against blue light from the sky, warm light thrown back by the ground, clean air, deeper colours and lit, heaped clouds. On dry days the sun now also reaches Cheung Lok Street.
- **Ground and walls:** paving varies slab by slab, concrete is poured in bays, walls have repainted patches, stains and damp. The waterfront is paved in bays with dark bands, and the museum is clad in slabs.
- **The city behind the streets:** windows sit in the wall and show their depth, with air conditioners, washing, balconies, drains and shops at the foot. Distant hills are wooded.
- **People:** passers-by wear stripes, checks, flowers, pinstripes, two-tone jackets and prints, in many colours and skin tones. Some have glasses, caps, straw hats or backpacks.
- **Things lying about:** crates, cartons, gas bottles, trolleys, mops, barrels, tyres, door shrines, planters, electricity meters, pipes, notices, leaves and paper. They never stand on a walking route or in a doorway.

It costs up to 11 % more time per frame than LEVEL 4, measured without a GPU, and about 130 more draw calls on Cheung Lok Street. Press 4 to go back.

**Fixed, at every LEVEL**

- The white gap under the closed shutters in Cheung Lok Street is gone.
- Police no longer fail to turn up when every way in is in view or far off.
- Traffic that blocks itself at a junction sorts itself out again.
- Broken surfaces on the boats, such as a black patch on the ferry, are gone.

## 0.4.0

Realism and performance. LEVEL 4 is filled and is the new default.

**Faster, at every LEVEL.** In the street, Harbour and Happy Valley a frame takes 14 to 44 % less time than in 0.3.3, measured without a GPU.

- The mirror picture for wet ground is drawn only when something in view can show it.
- Hidden surfaces are sorted out first, so only what you see is painted.
- Materials no longer read pictures they do not use.

**LEVEL 4**

- People, cars, umbrellas and weapons throw real sun shadows, on walls and on each other too. Not on the Low preset.
- Trees, palms and shrubs have full crowns of leaves that let light through and move in the breeze.
- Distant towers have bays, air conditioners, washing, access corridors or glass fronts, and lift rooms and tanks on their roofs.
- Overcast days have more contrast and less haze. Sunny backdrops are no longer bleached.
- Dry cloth no longer shines in its folds.

**Fixed, at every LEVEL**

- Sunny places had shadows on the ground of things people had carried away long ago.
- The fig growing out of the wall in Cheung Lok Street was drawn as the wrong tree.

## 0.3.3

27 new surface pictures, made by the project owner from `docs/TEXTURE_PROMPTS.md`.

- **City:** new façade tiles, mosaic, tea house floor, roller shutters, corrugated sheet, rock, rubber, chequer plate and planks. Bamboo scaffolding is real bamboo, the quays and the foot of the clock tower are granite blocks, and the ferry and the trams are riveted steel.
- **People, from LEVEL 3:** denim, jersey, knit, suit wool with a pinstripe, leather, trainer canvas and skin pores at their real size. The heavy thug wears a printed silk shirt.
- **Weapons, from LEVEL 3:** brushed blueing, grey phosphate, a chequered grip and oiled walnut.
- **Vehicles, from LEVEL 3:** pitted chrome, and vinyl seats, red in taxis and minibuses.
- Round posts and masts have their grain along them.
- The new pictures hang the right way up, so rust runs down and light falls on relief from the right side.
- Fixed: a patch of white speckles on Kit's back while aiming at LEVEL 3.
- All LEVELs share the city pictures, so LEVELs 0 to 2 change too.
- The picture of car paint is not used: it is almost blank.

## 0.3.2

- New pictures for the road, the pavement and the plaster of the tower walls. The pavement now has real slabs with dark joints, gum spots and chipped corners. Road and walls change only a little, because the game's own dirt and paint lie over them.
- All LEVELs share these pictures, so LEVELs 0 to 3 change slightly too.

## 0.3.1

Bodies, walking and rain. This applies at every LEVEL.

- **Fight poses rebuilt.** Every blow, guard, reaction and the throw were posed again on top of an animated boxing stance, and checked from several sides. Elbows stay down, the kicking shin lines up with the thigh, and the collarbone follows the arm.
- **Joints have limits.** Elbows, wrists, knees and necks stop where a person's do, standing or falling.
- **Falls buckle.** The knees give way and the back bends as a whole. Before, a falling man was stiff as a plank or folded at the belt.
- **Walking is no longer stiff.** Hips, shoulders, elbows and head move with every step, and no two passers-by swing alike.
- **Kit is quicker.** The normal pace outdoors is an easy jog. Alt or Caps walks, and Kit still walks indoors.
- **Nobody walks backwards.** People turn first, then walk where they face.
- **Rain no longer flickers.** Drops fade before they reach the lens, and ripples too fine for the screen are left out.
- Anyone who steps between the camera and Kit turns see-through, so a fight stays in view.
- The recorded street run was recorded again, because Kit's pace changed.
- Two new tests measure every joint through all moves, blows taken and falls.
- `docs/TEXTURE_PROMPTS.md`: 31 prompts for surface pictures of the city, people, weapons and vehicles.

## 0.3.0

**Fist fights, rebuilt.** This applies at every LEVEL, because it is how people move and not how they are drawn.

- **Blows start in the feet.** The hips turn first, the shoulder follows, and the other hand stays at the chin. Feet stand where they are put and step when the body moves on.
- **Blows arrive.** Fist, shin or sole is led to the chin, the ribs or the belly of the other man, and the step closes the distance he is really at.
- **The combination** is now jab, cross, body hook and uppercut, then jab, cross, hook and elbow. Holding gives a front kick, or a high roundhouse after two or more punches.
- **The grapple** takes hold of the man, puts a knee into him and throws him where you point the stick. The others wait while you have him.
- **People answer what hits them:** the head snaps back or round, the body folds, a guard is driven in.
- **Falls are physical.** A man who is knocked out falls the way he was hit, over whatever is there, and can be hurt by a wall. He gets up from his back or his face, whichever he lies on. Kit does too; dodge or jump gets Kit up sooner.
- **Their blows can be read:** a jab, a wide swing and a kick, each drawn back before it comes. A guard raised late still counters.
- The camera stands a little further back in a fight, and the last man to go down goes down slowly.
- Deaths by gunfire are as they were.
- Three new tests measure fights: how close each blow lands, how much a foot slides, twelve falls against walls, poles and kerbs, and three men against one.

## 0.2.1

- In the new places, people behind counters and in the stand duck when there is trouble. Before, they tried to run and got stuck. The street behaves as it did.
- The grand hotel at the harbour has clean walls, and its name is no longer hidden behind the canopy.
- Rain soaks into the sand at Repulse Bay instead of standing on it in mirrors.
- The area test now also takes a taxi and drives it in every place.

## 0.2.0

**Happy Valley: a race that is really run.** With this, free roam has six places: Cheung Lok Street, Tsim Sha Tsui, Aberdeen, Victoria Peak, Repulse Bay and Happy Valley.

- **The racecourse:** turf with a sand track and football pitches inside it, a board that shows odds and running order, floodlights, a stand full of people who throw their arms up in the home straight, a parade ring, and flats and hills all round.
- **Betting:** put HK$100 on one of three horses. Eight horses with jockeys then run a full lap. Each has its own form and pace, the odds follow the form, and the result is not fixed beforehand. The tote pays if yours wins.
- **Around it:** Wong Nai Chung Road with double-decker trams at the stop, shops under the flats, and the old graveyard that faces the track.
- **An Honest Horse:** an errand for a groom. Do it, and he tells you which horse ate well.
- Trams run to the harbour and the Peak, buses to Aberdeen, the Peak and Repulse Bay. The trams in the street stand still.
- The figures high up in the stand are simple ones, made to be seen from a distance.

## 0.1.9

**Three more parts of Hong Kong: Aberdeen, Victoria Peak and Repulse Bay.** The Star Ferry at Tsim Sha Tsui now takes you to the island in free roam, and buses run between the places there.

- **Aberdeen:** a fish market by the quay, trawlers and sampans in the typhoon shelter, a Tin Hau temple with incense coils, and a cemetery in six terraces up the hillside with jungle around it. A free sampan goes to the Sea Dragon Palace, a floating restaurant of our own invention, which you can walk through.
- **Victoria Peak:** the terrace over the whole city, with its lights at night and planes coming in to Kai Tak. The Peak Tower stands half built under bamboo scaffolding, as in the summer of 1996. There is the Lion Pavilion, the Peak Tram, the old café, and Lugard Road through the trees.
- **Repulse Bay:** a beach with waves that run up the sand, parasols, lifeguard towers and a shark net, between slopes of jungle. Tin Hau and Kwun Yam stand by the sea, and across the road is the white verandah under the apartment block with a hole for the dragon.
- **Things to do:** food and drink, incense for Tin Hau, a telescope, people to talk to, and an errand in each place: paper offerings for the Hungry Ghost Festival, a stolen camera, and a war over parasols.
- The errand at the Clock Tower no longer stalls if you walk up through the bus station.
- Buildings in the distance have window frames, ledges, stains and air conditioners. This also changes the far view at the harbour.
- Trees have more leaves.


## 0.1.8

**Hong Kong, summer 1996.** The game is now set about a year before the handover, and the city has a second part: the Tsim Sha Tsui waterfront.

- **The harbour:** the Star Ferry pier with double-ended ferries crossing, the bus terminus, the Clock Tower, palms and the promenade, with the island skyline of the time across the water.
- **Kowloon behind it:** the Peninsula with its fountain and green cars, Nathan Road with its neon and banyans, a tailor, and dai pai dongs in Hau Fook Lane.
- **Getting there:** in free roam, use the underground entrance on Cheung Lok Street. It also takes you back. The page loads the other part, and Continue carries on.
- **Things to do:** a jacket from Mr. Melwani, clams at the dai pai dong, and an errand for Kwan at the Clock Tower.
- **Tropical daylight:** the harbour has real sun with shadows, blue sky and cicadas by day. Cheung Lok Street keeps its overcast day.
- **The period:** signs and prices are from before 1997 at every LEVEL, and passers-by carry brick phones instead of smartphones. Prices are our own guesses.

Apart from those signs, Cheung Lok Street has not changed by a pixel at LEVEL 0 to 3.

## 0.1.7

**LEVEL 3: pictures on the surfaces.** The game now opens at LEVEL 3. LEVEL 0, 1 and 2 have not changed by a pixel.

- **Depth from the picture:** height, hollows and roughness are worked out of each photograph. Dark cracks are deep and rough, what stands up is rubbed smooth.
- **Real size:** 0.3 m of metal and 0.35 m of wood on weapons, 0.16 m of weave on clothes, centimetre stones in the asphalt. Curved things get the picture from three sides, so nothing stretches. Two shifted copies break up repeats without breaking tile joints.
- **New pictures (CC0, Poly Haven):** sand in the gutters, gravel under dug-up asphalt, moss at damp walls. Grass, rock and leaf litter are in place for the hills to come.
- **The tropics instead of snow:** black mildew on damp walls, sun-bleached paint, water beading and running on cold metal and tile.
- Surfaces seen at a slant are sharper.

## 0.1.6

**LEVEL 2: nothing is made of one material any more.** The game now opens at LEVEL 2. Keys 0 to 5 still switch live; LEVEL 0 has not changed by a pixel.

- **Walls and ground:** every surface has a base, wear and something lying on top, each with its own colour, roughness and height. Render flakes off concrete, paint chips to primer and then steel, rust runs where rain gets in. Silt and dust lie on the flat and not on walls; moss grows at damp feet and in cracks. The asphalt has dug-up patches with tar seams, cracks, oil and wheel lanes.
- **Vehicles, weapons and people:** road dirt low on car bodies, stone chips, water beads; worn edges and scratches on guns; dusty or wet trouser legs, wet shoulders.
- **Dry weather:** rain wets the street and it dries again, hollows last. Feet and tyres leave marks.
- **Daylight:** press **T** for day, night or the clock, and **Y** for dry, rain or changing weather. In free roam an hour passes each minute, and the bed sleeps until morning or evening.

**Fixes**

- **The lane after the first fight:** walking could not step up a kerb, so Fuk Wing Lane shut you in. Kerbs, stairs and doorsteps now work at any speed.
- **Flicker:** distant lit windows picked a new colour for every pixel and every frame. They are steady now, and so is the far skyline. Bright signs in puddles crawl less.
- **Fighting:** a punch starts on the press of the button instead of its release. A light hit no longer cancels a punch already on its way. Thugs wind up so that you can see a blow coming, and take turns. Guarding when you see it coming counters.

## 0.1.5

LEVEL 1 (press 1) now replaces the simple shapes you pass most with detailed models. LEVEL 0 has not changed by a pixel.

- **Guns:** rifle, SMG, shotgun and pistol with bevelled edges, slotted rails, screws, ribbed magazines, a folded stock and sights with real glass. The rifle has 25,631 triangles.
- **Vehicles:** taxi, sedan, van, light bus, double-decker and scooter with rounded bodies, door gaps, handles, mirrors, wipers, grilles, lamps, treaded tyres, seats and a steering wheel. Bus adverts are no longer squashed.
- **Street:** bins, railings, bags, crates, stools, tables, bowls, stalls with fruit, food and folded clothes, laundry, air conditioners, pipes, street lamps, traffic cones, plants, kerb stones, refuse containers, and a banyan growing out of a wall. 5,797 objects.
- Models get simpler with distance and fade between stages. Nothing new blocks a walkway.
- A street view on High draws about 7 more calls than LEVEL 0, and 2.0 million triangles instead of 1.2 million.
- `node tools/smoke.mjs --level=1` runs the tests at another level.

## 0.1.4

- **Walking and running:** new walk, brisk walk, run and sprint, built from how people really step: the heel lands, the foot rolls and pushes off, and the planted foot stays put. Kit now walks at walking pace instead of a fast jog.
- **Stuck people:** passers-by, story characters and enemies step around each other, sidestep when blocked, then look for a new way.
- **Camera:** it no longer jumps in when a lamp post or pole passes in front of it, and the up-and-down bob is gone.
- **Speed:** people further away use fewer triangles, everything is sent to the graphics card while loading, and the game lowers its resolution by itself when it cannot hold the frame rate (Graphics settings).
- **LEVEL 0 to 5** on keys 0 to 5: one number that all visual upgrades hang on. 0 is the look of 0.1.3. So far only level 1 adds something: hands and weapons draw back from walls. Levels 2 to 5 are still empty.
- Weapons moved from keys 1–5 to 6–9.
- The game runs in fixed steps of 1/60 s with seeded chance, so a recorded run plays back the same. `npm run shots` uses that to photograph any level.

## 0.1.3

- A new, original face for Kit, with swept-back hair and pushed-up sleeves.
- New models for Brother Shek and the three Tung Luen thugs. Shek no longer shares a body with a plain-clothes officer.
- The smoking pose no longer puts a hand over the face.

## 0.1.2

- New models for Ah Man, Kwan, Auntie Ping and Sai Gau, made the same way as Kit's.
- Thumbs no longer pinch, and lips part when people talk instead of stretching.
- Passers-by keep out of the lane during the stand-off with Sai Gau; an umbrella could cut through the shot.
- The place title no longer overlaps the first subtitle.

## 0.1.1

New model for Kit: a realistic face, hair, knitwear and denim, on the same skeleton and animations, with blinking and talking.

## 0.1.0

First playable version: the Cheung Lok Street district, The Red Envelope, and free roam.

Fixed while testing:
- The pistol in the parlour shootout disappeared after 90 seconds, which left the mission impossible to finish.
- Running out of bullets in the shootout left a stand-off; Kwan now passes Kit a magazine. The raiders also shoot less accurately.
- A gun with no bullets left stayed in hand. Kit now switches to a loaded one or puts it away to fight.
- Gunmen with an empty magazine ran from cover to cover for ever. Caught up close they now stop to reload.
- Retrying the escape could start with no bullets, every time. Kwan now makes sure Kit has at least two magazines.
- Parked scooters blocked the pavement on the way to the parlour.
- Quitting just after the mission ended saved it as complete without the payment.
- The café cook stood in the through-route to the market.
- Car bodies were drawn inside out.
- Dark stripes on surfaces seen at a shallow angle.
- Stairs could not be climbed.
