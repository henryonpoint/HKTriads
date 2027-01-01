# Changelog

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
