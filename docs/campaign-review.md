# The Indirect Method · Campaign review

## Rebalanced campaign

The campaign has eleven acts of five puzzles. Display numbers follow the order in [campaignLevels.ts](../src/levels/campaignLevels.ts). Saved completions use each puzzle's original ID, so a player who finished Catch the Wind at 21 sees it completed at 16. Challenge IDs 16–20 now display as 56–60. Master Inventor uses IDs 26–30, Ropes & Gravity uses IDs 31–35, Mechanical Mischief uses IDs 36–40, Power & Timing uses IDs 41–45, Sparks & Smoke uses IDs 46–50, Animal Antics uses IDs 51–55 and Clockwork Chaos uses IDs 56–60.

| Levels | Current order | What changes for the player |
| --- | --- | --- |
| 01–05 | First Roll, Domino Effect, Spring Fling, Seesaw Launch, Curved Descent | Learn rotation, aim at a marked target and combine a chute with a ramp. |
| 06–10 | Belt Drive, Up & Away, Magnetic Shift, Trapdoor Release, Counterweight | Connect a belt, steer with air and magnets, then connect a wire and a rope. |
| 11–15 | Laser Gate, Light Bounce, Chain Reaction, Magnetic Sort, The Grand Machine | Aim a powered fan, then steer a beam high, low and across. Combine a domino switch with a belt, separate two balls on the same path and finish with a spring, mirror and counterweight. |
| 16–20 | Catch the Wind, Missing Teeth, Snip & Spring, Perfect Timing, Full Circle | Drive a belt with a windmill, load a seesaw with a reversing conveyor and cut a moving rope. |
| 21–25 | Light Work, Pop Goes the Motor, Double Duty, Return Flight, The Works | Fill two baskets, relay a balloon between fans, share a breeze and time a return shot. |
| 26–30 | Light Touch, Wake-Up Call, Freight Lift, Point Taken, Under Tension | Lift one end of a beam, swing a bucket, thread a hoist and release a loaded line. |
| 31–35 | Third Time Up, Second Wind, Right Hook, Special Delivery, One-Two Punch | Bounce into scissors, blow a ball onto a mat, punch a pendulum and drive a wheel by impact. |
| 36–40 | First Light, Burn After Reading, Cross Fire, Hot Start, Catch the Draft | Power a laser, cut a moving rope and time a gust to deliver a balloon. |
| 41–45 | In Focus, Skywriter, Afterburn, Birthday Surprise, Smoke Signals | Turn light into heat, launch rockets and keep balloons safe. |
| 46–50 | Hide & Squeak, Gone Fishing, Room Service, Catapult, House Guests | Build landings, distract a cat and relay the first arrival to the second chase. |
| 51–55 | Wind It Back, Pull for Light, Sun Mill, Air Mail, Midnight Special | Reverse a launch, turn weight into light and power a motor from a beam. |

Acts 1 and 2 introduce the parts. In Act 3 the player connects more of the machine. In Light Bounce, two staggered walls break up the old straight shot. In The Grand Machine the player wires the switch to the laser and rigs the bucket to pull the bell. The sensor still controls the trapdoor. Preinstalled connections reserve their inputs (and preinstalled belt drivers reserve their hub so gear trains cannot be bypassed). Player-made links can still be replaced. A miniature on a target shows the load it needs.

In 10, 15, 23, 52, 54, 55 and challenges 57, 59 and 60 the player chooses how to route the counterweight rope. Tests try a direct line in each reference build, then reroute it through the chosen pulley and check that the machine works. The same check covers the hoists in 28 and 30.

Belt Drive and Magnetic Shift leave the final crossing to the player. Curved Descent blocks a one-plank bypass around the chute. Light Bounce holds the sensor for one second so the route is visible. Chain Reaction needs a leftward drive. Magnetic Sort requires both an open gate and a catch. In Return Flight the bucket must also have been cut free to score. From late Act 6 onward, trays also begin including an occasional red-herring part, rising to two decoys in each optional challenge.

Run `pnpm test` to check the tray, snap grid, initial drop and rotated pose for each reference build. Each puzzle must stay unsolved for 30 seconds untouched and win within 12 seconds with its reference build. The Grand Machine test also checks the switch, sensor, trapdoor and bucket.

In a separate placement sweep, Curved Descent went from 0 to 48 wins in 81 layouts with the chute placed first. Both early magnet puzzles now allow all nine nearby magnet placements with the other pieces fixed. Each sweep includes the reference position and offsets of one grid step on each axis at the same angle. These figures measure placement tolerance. First-time players still need to try the puzzles without knowing the solutions.

## Act 4 — Workshop Machines

The [five machine puzzles](../src/levels/machineLevels.ts) count toward campaign progress. The first three introduce windmills, gears and scissors. The last two focus on timing and combining mechanisms.

| Level | What to try |
|---|---|
| 16 Catch the Wind | Capture airflow, belt a windmill to the conveyor and link a curved chute to a ramp. |
| 17 Missing Teeth | Reverse the conveyor and place a seesaw so the steel ball launches the lighter one. |
| 18 Snip & Spring | Drop steel on the red handles to free the seesaw, then bounce the rolling ball over a wall. |
| 19 Perfect Timing | Place the blades across the hoist, time a balloon’s ascent so the falling bucket hits the seesaw, and build a backstop to catch the launched ball. |
| 20 Full Circle | Wire the switch to the fan, cut the bucket loose and send the terracotta ball back to the bell. |

The tests check that either gear can go in first on 17 and that four nearby balloon placements work on 19. On 20 the output belt must stay on the same roller while the machine waits for the switch and after the windmill starts.

## Act 5 — Master Inventor

The [five Master Inventor puzzles](../src/levels/masterLevels.ts) combine mechanisms introduced in earlier acts. Each reference solution uses every part in its tray. Other solutions still count.

| Level | Decision for the player |
| --- | --- |
| 21 Light Work | Aim the laser, connect the magnet and guide the balls into separate marked baskets. Both must stay filled together. |
| 22 Pop Goes the Motor | Use two fans to steer a balloon under the conveyor, then power the return trip. |
| 23 Double Duty | Use one fan to steer the terracotta ball and drive a reversing gear pair that loads a counterweight. |
| 24 Return Flight | Roll steel into the handles during the swing and angle a spring to bounce the bucket back into the ball on the shelf. |
| 25 The Works | Free the seesaw to start the domino row, wire the fan, complete the gear train and launch the returning ball under the shelf. |

The tests check each player connection independently, allow at least five nearby fan positions on Double Duty and verify that The Works can be assembled in reverse order.

## Act 6 — Ropes & Gravity

The [five rope puzzles](../src/levels/gravityLevels.ts) scale from three to five placed parts (`3–6` tray items, introducing the first spare decoy pieces in 29 and 30). Light Touch pairs balloon lift with a bridge and rebound. Wake-Up Call swings a player-hung pendulum bucket after a timed balloon pop. In Freight Lift the heavier steel load raises the lighter bucket across two pulleys before the player guides steel into the bell. Point Taken separates pushing a handle from touching a tip, and Under Tension rigs the free end of a tied seesaw while routing the released run across a spring. The tests exercise each reference connection and check the lift after the bell rings.

## Act 7 — Mechanical Mischief

The [five mischief puzzles](../src/levels/mischiefLevels.ts) test impact timing across `3–6` placed parts. In Third Time Up the player places the mat, blades and ramp so the third bounce cuts the rope and drops the bucket onto a wired switch. Second Wind opens a gate to cut a balloon tether into a bellows puff that rebounds terracotta onto the bell. Right Hook uses one bucket to trigger the glove that punches a player-hung pendulum into a wheel-driven conveyor. Special Delivery flies a domino off a shelf into a wheel and rebounds terracotta back over the belt. In One-Two Punch a bouncing steel ball pumps the bellows, pushes terracotta onto the glove to wake the wheel, and drives a five-gear train whose side gear pops the release balloon while reversing the conveyor.

The tests remove each reference piece and link in turn and verify that one-gear belt shortcuts cannot unlock or reverse One-Two Punch.

## Act 8 — Power & Timing

The [five power puzzles](../src/levels/powerLevels.ts) separate electricity from control across `4–5` required parts. First Light wakes a wheel-driven generator to fire a reflected laser into a gate sensor. Burn After Reading wakes a generator, pops a gate balloon, and burns a spark across a seesaw tether onto a spring. Cross Fire powers a fan whose breeze pushes a swinging bucket across player-placed scissors onto a wired switch. Hot Start powers both a gate laser and a conveyor motor from one generator while routing the released cargo down to the basket.

In Catch the Draft the player rigs both the wheel-generator power train and a two-second fuse (`width: 160`) so the fan catches a rising balloon at bell height. A quarter second earlier or later misses the bell; tests check both misses and verify every reference part and link.

## Act 9 — Sparks & Smoke

The [five sparks puzzles](../src/levels/sparksLevels.ts) require `4–6` parts (`5–7` in the tray) and track event objectives rather than bells or baskets. The tests check reverse placement orders, repeated runs, missing parts, missing connections and untouched boards.

| Level | Decision for the player |
|---|---|
| 41 In Focus | Switch on the flashlight by impact, turn its beam with two mirrors and focus heat on the wick for a full second. |
| 42 Skywriter | Bounce into the flashlight button, focus light onto a stretched fuse and steer the rocket out the top edge. |
| 43 Afterburn | Wake the generator, turn and focus the laser onto a stretched fuse, break two brick walls and light both candles in flight. |
| 44 Birthday Surprise | Tether two balloons clear of pins while waking a powered fan that keeps all three candles out for three seconds. |
| 45 Smoke Signals | Focus a beam to launch the wall-breaching rocket, drop steel onto the switch for the top-exit rocket and pop both balloons. |

## Act 10 — Animal Antics

The [five animal puzzles](../src/levels/animalLevels.ts) progress from `3` to `6` required parts (`3–7` in the tray), combining cat-and-mouse chases with switches, signals, rockets and optics.

| Level | Decision for the player |
| --- | --- |
| 46 Hide & Squeak | Choose where to place the cat and bridge a two-stage drop to the mouse hole. |
| 47 Gone Fishing | Lure the cat across a switch, wire the release and route steel into the basket. |
| 48 Room Service | Bridge the mouse chase to signal a release, then wake and reverse a gear-driven conveyor into the bell. |
| 49 Catapult | Distract the cat, breach the brick wall by rocket and wind a spring box to launch the mouse home. |
| 50 House Guests | Chain an upstairs chase into a generator-powered optical relay that opens the downstairs run. |

## Act 11 — Clockwork Chaos

The [five clockwork puzzles](../src/levels/clockworkLevels.ts) require `4–7` parts (`4–8` in the tray), culminating in a seven-part campaign finale in Midnight Special.

| Level | Decision for the player |
| --- | --- |
| 51 Wind It Back | Ramp rubber into the wheel, reverse the shaft with a gear and wind the box to throw steel left over the wall. |
| 52 Pull for Light | Ramp steel into a pulley hoist to light the bulb, bend its beam around a baffle with two mirrors and focus on the wick. |
| 53 Sun Mill | Route laser light around a screen to power the fan, catch its breeze to reverse the gear-driven conveyor and bridge the drop. |
| 54 Air Mail | Wind the box by windmill to toss steel into the bulb hoist, then turn and focus the bulb onto a stretched rocket fuse. |
| 55 Midnight Special | Hoist the bulb on, snake light around the screen to the solar panel, reverse the motor train to launch the mouse and distract the cat. |

The tests replay Acts 10, 11 and all five optional challenges with the tray pieces placed in reverse order under player-generated IDs, and verify grid-step neighbor slack around every placement.

## Optional challenges

The [five challenges](../src/levels/challengeLevels.ts) have their own progress count and are always available. They serve as expert synthesis boards (`6–8` required parts, `8–10` pieces in the crate including two decoys each, conceptual TIM-style hints, and unlocked plank, conveyor and fuse length adjustment).

| Level | Decision for the player |
| --- | --- |
| 56 Split-Second Exchange | Reverse the wind-driven belt and stretch a left return ramp while burning a right-hand seesaw tether into a spring rebound so both marked baskets stay filled together. |
| 57 Blackout Workshop | Bootstrap a cold board from falling steel into a wheel-generator laser, bend light around a baffle to a solar-powered conveyor, and stretch a ramp into the bell hoist. |
| 58 Fragile Cargo | Moor two balloons clear of pins while one breeze douses two candles and spins a windmill generator to fire a focused laser into a stretched rocket fuse. |
| 59 Cat Burglar | Stretch an upstairs chase bridge to release a bulb counterweight, snake light to a solar motor, and distract a second cat before the spring box launches the second mouse. |
| 60 The Indirect Masterpiece | Chain five workshop eras—distracted cat and mouse chase, wheel generator, wind-driven catapult, bulb counterweight hoist and focused rocket demolition—in one machine. |

A bell with a ball emblem needs a strike from that ball. A bucket emblem means the bell needs a pull on its rope. Unmarked bells accept wires, ropes and direct hits. The tests verify that every reference part and connection is indispensable, that unstretched tray lumber or fuses fail where resizing is required, and that pre-belted drivers cannot bypass gear trains.

## Original review before rebalancing

The remaining sections record the earlier layouts and numbering for comparison. The three proposed parts are now available in Workshop Machines and the sandbox.

**Recommendation.** Keep the 15-board campaign for the first release. Fix two interaction problems, revise the boards where players can miss the main idea, then try five optional challenges with the current parts. Prototype one new part after that.

## What the runs showed

- All 31 existing tests passed. Each of the 15 reference builds won within 12 simulated seconds. No untouched board won in a separate 30-second run.
- I completed every level in local Chromium using the tray, normal grid snapping, keyboard rotation and the game's own controls. **14 of 15 took just one placed part** in those runs. Level 6 also required a belt connection. Level 1 took two planks. These are demonstrated solutions, not a proof of minimum part counts.
- Only eight part types appear in the campaign trays. Planks, springs, steel balls, chutes, motors, fans, magnets and mirrors are the only parts players get to place. The reference builds ask the player to create just one connection across the campaign, the belt in Level 6. The game already supports many more decisions.
- This is a mechanics review. Human solve times, first-attempt success and how players interpret the hints still need playtesting. A short simulation can take considerable thought to set up.

## Board-by-board assessment

| Level | Assessment | Recommended change |
| --- | --- | --- |
| 01 First Roll | Slightly steep opener | Offer a faint first-ramp guide or a short rotation cue. Keep the two-plank version if new players can discover rotation quickly. |
| 02 Domino Effect | Good early payoff | Keep the forgiving bridge. The row makes one small intervention feel consequential. |
| 03 Spring Fling | Good introduction | Keep. All nine nearby pad positions at the reference angle worked. |
| 04 Seesaw Launch | Bypasses the lesson | A steel ball dropped above the bell wins in 0.32 s. Give the bell a visible hood with an opening below, or mark it for the terracotta ball and enforce that target visibly. Keep alternative launch methods valid. |
| 05 Curved Descent | Fiddly intended route, easy bypass | Re-space the shelf and chute. Verify an ordinary drop, rotate and play sequence. A lone plank currently solves it. Consider a fixed chute and let players design the approach and exit. |
| 06 Belt Drive | Appropriate as a tool lesson | Fix the missing action bar first. Keep placement generous, then ask for belt direction in a later puzzle. |
| 07 Chain Reaction | Busy without enough cause and effect | Make a domino land on a switch that starts the conveyor. Save the balloon and pin for a separate challenge. Replace the exact-angle hint with a cue about landing on the belt. |
| 08 Up & Away | Good change of pace | Keep the single fan. The overhang makes a clear prediction possible before pressing Play. |
| 09 Magnetic Shift | Sensitive to placement | Broaden the chute entrance or preview the magnet's reach. Keep the plank shortcut as a reward for experimentation. |
| 10 Counterweight | Good demonstration | Keep the visible pull and gate. In a follow-up let players connect a bucket to a gate themselves. |
| 11 Light Bounce | Strong puzzle with an elegant shortcut | Put it after the one-mirror puzzle. A single oblique reflection can clear the wall. Preserve that discovery. |
| 12 Trapdoor Release | Useful, easy for this late | Introduce the switch before the multi-stage boards. In a harder version leave the wire for the player to connect. |
| 13 Magnetic Sort | Repeats 09 and 12 | Start both balls on a shared route so the player can see the magnet separate them. Both magnet boards currently admit plank-only solutions. |
| 14 Laser Gate | Easier than 11 | Teach the one-reflection turn here first. Remove the spare mirror during onboarding. |
| 15 The Grand Machine | Strong idea, weak finale test | Shield the bell from an accidental falling hit. Verify the full chain as a reference solution. Keep direct strikes and clever wiring valid wherever the physical layout permits them. |

## Reproduction notes for the designer

These notes contain solutions. Coordinates use the game's 1280 × 720 board. The normal snap is 20 units.

- **05** — The reference plank overlaps the fixed shelf and returns to the tray. In a one-grid-step neighborhood around both reference positions at the same angles, 51 of 81 final layouts passed the overlap check and four won. With the chute placed first and the plank dropped horizontally before rotation, 26 layouts passed both placement checks and none won. I confirmed a nearby playable route in Chromium with the chute at (280, 360) and the plank at (400, 460), then rotated the plank to +15°.
- **06** — After three separate motor drops the Belt button was missing each time. Opening the hint made it appear. The contextual bar reads a drag ref during rendering. Pointer release clears the ref without necessarily scheduling a render. Make drag completion reactive and verify both tap and drag paths with no hint or keyboard shortcut.
- **07** — Removing the balloon and pin, or the steel ball and dominoes, independently left the reference win time at 2.77 s. The +15° hint fails at the reference position where +30° works. Some other +15° placements work.
- **09 and 13** — Moving just the magnet across a 3 × 3 patch centered on the reference position produced three wins in 09 and seven in 13. This measures local sensitivity at a fixed angle, not player success rates.
- **15** — The reference spring alone wins at 6.43 s. The steel ball strikes the bell without activating the switch, sensor or bucket. With the spring at −30° and the reference mirror, the complete chain wins at 3.22 s. The existing rope test already exercises this route. Make it the campaign reference and retain a separate test for creative wins. A switch wired directly to the bell is another viable shortcut.

## Original parts roadmap

The [original game's manual](https://gamegear.net/media/canonical/console/3do/manual/incredible-machine-the-usa__141592.pdf#page=14) describes windmills, gears and rope-cutting scissors. For this workshop, a small **windmill** is the strongest first addition. It could take airflow from the existing fan and drive a belt. A player could split the same airflow between moving a balloon and powering a conveyor.

Try **meshing gears** later if multiple boards give direction reversal a purpose beyond flipping a motor. Save **scissors** until the sandbox supports hanging loads or tethers that visibly go slack when cut. Require a few distinct puzzle ideas before adding a new tray item.
