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

Acts 1 and 2 introduce the parts. In Act 3 the player connects more of the machine. In Light Bounce, two staggered walls break up the old straight shot. In The Grand Machine the player wires the switch to the laser and rigs the bucket to pull the bell. The sensor still controls the trapdoor. Preinstalled connections reserve their inputs. Player-made links can still be replaced. A miniature on a target shows the load it needs.

In 10, 15, 23, 52, 54, 55 and challenge 60 the player chooses how to route the counterweight rope. Tests try a direct line in each reference build, then reroute it through the chosen pulley and check that the machine works. The same check covers the hoists in 28 and 30.

Belt Drive and Magnetic Shift leave the final crossing to the player. Light Bounce holds the sensor for one second so the route is visible. Chain Reaction needs a leftward drive. Magnetic Sort and Two of a Kind require both an open gate and a catch. In Return Flight the bucket must also have been cut free to score.

Run `pnpm test` to check the tray, snap grid, initial drop and rotated pose for each reference build. Each puzzle must stay unsolved for 30 seconds untouched and win within 12 seconds with its reference build. The Grand Machine test also checks the switch, sensor, trapdoor and bucket.

In a separate placement sweep, Curved Descent went from 0 to 48 wins in 81 layouts with the chute placed first. Both early magnet puzzles now allow all nine nearby magnet placements with the other pieces fixed. Each sweep includes the reference position and offsets of one grid step on each axis at the same angle. These figures measure placement tolerance. First-time players still need to try the puzzles without knowing the solutions.

## Act 4 — Workshop Machines

The [five machine puzzles](../src/levels/machineLevels.ts) count toward campaign progress. The first three introduce windmills, gears and scissors. The last two focus on timing and combining mechanisms.

| Level | What to try |
|---|---|
| 16 Catch the Wind | Capture airflow, belt a windmill to the conveyor and link a curved chute to a ramp. |
| 17 Missing Teeth | Reverse the conveyor and place a seesaw so the steel ball launches the lighter one. |
| 18 Snip & Spring | Drop steel on the red handles to free the seesaw, then bounce the rolling ball over a wall. |
| 19 Perfect Timing | Time a balloon’s ascent so the falling bucket hits the seesaw. Build a backstop to catch the launched ball. |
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

The [five rope puzzles](../src/levels/gravityLevels.ts) start with a single balloon knot. In Freight Lift the two buckets carry loose balls. The heavier steel ball raises the lighter load when the player routes the rope over both pulleys in order. Point Taken separates pushing a handle from touching a tip. In Under Tension one end of the beam is tied down while the player rigs the other. The tests exercise each reference connection and check the lift after the bell rings.

## Act 7 — Mechanical Mischief

The [five new puzzles](../src/levels/mischiefLevels.ts) test the timing of a single impact and how it travels through a machine. In Third Time Up the reference solution cuts the rope after the third landing. The falling bucket hits a switch the player wires to a gate. In Right Hook one bucket triggers the glove that punches the other. Special Delivery uses a flying domino to start a belt. In One-Two Punch a bouncing steel ball presses the bellows from below. The puff pushes terracotta onto the glove button. Its punch wakes the wheel and the gear train carries the second steel ball left.

The tests remove each tray piece from each reference build in turn. They also check that connecting the wheel straight to the output gear sends the conveyor the wrong way. Other working solutions still count.

## Act 8 — Power & Timing

The [five puzzles](../src/levels/powerLevels.ts) separate electricity from control. First Light introduces the generator and its gold lead. In Burn After Reading a spark burns through the rope holding a seesaw. Cross Fire asks the player to cut a swinging bucket free and guide it onto a switch. In Hot Start one generator can run the gate’s laser and the conveyor motor together.

In Catch the Draft the wheel supplies electricity while the fuse controls the gust. The reference build uses a two-second delay. A quarter second earlier or later misses the bell. Tests check both misses and remove each player connection and piece in turn from all five builds.

## Act 9 — Sparks & Smoke

The [five puzzles](../src/levels/sparksLevels.ts) track the events that finish the machine. None requires a bell or basket. The tests check both placement orders, repeated runs, missing parts, missing connections and untouched boards.

| Level | Decision for the player |
|---|---|
| 41 In Focus | Find the turn and focal distance that light a wick for a full second. |
| 42 Skywriter | Press the flashlight button, ignite a fuse and send the rocket through the marked top edge. |
| 43 Afterburn | Break two walls on one flight and skim both wicks with the exhaust. |
| 44 Birthday Surprise | Protect two rising balloons while all three candles stay out for three seconds. |
| 45 Smoke Signals | Break a support to release steel and use the switch to launch the second rocket. Both balloons must pop. |

## Act 10 — Animal Antics

The [five animal puzzles](../src/levels/animalLevels.ts) teach the chase before adding switches, an arrival signal and a timed distraction.

| Level | Decision for the player |
| --- | --- |
| 46 Hide & Squeak | Choose which side of the mouse to put the cat on and bridge a two-stage drop. |
| 47 Gone Fishing | Draw the cat across a switch and catch steel below the gate. |
| 48 Room Service | Wire the first arrival to a release and reverse the conveyor to strike the bell. |
| 49 Catapult | Keep the cat busy while the mouse jumps to a higher landing. |
| 50 House Guests | Use the upstairs arrival and a reflected beam to start the downstairs chase. |

## Act 11 — Clockwork Chaos

The [five clockwork puzzles](../src/levels/clockworkLevels.ts) couple an intermittent launcher to light, rope and belt systems.

| Level | Decision for the player |
| --- | --- |
| 51 Wind It Back | Reverse the shaft and launch steel over the divider. |
| 52 Pull for Light | Load the bucket and focus the bulb on a wick for two seconds. |
| 53 Sun Mill | Reach a solar panel behind a screen and turn wind into a belt drive. |
| 54 Air Mail | Launch steel into a pail, then ignite a rocket and clear the roof. |
| 55 Midnight Special | Pull on the bulb, power a box through the solar panel and keep the cat occupied during the mouse’s flight. |

The tests replay both acts with the tray pieces placed in reverse order under new IDs. They also move each piece one grid step in each direction while holding the others fixed. At least six of the nine positions must work for each piece except the meshing gear, which has to stay on the gear train’s pitch circle.

## Optional challenges

The [five challenges](../src/levels/challengeLevels.ts) have their own progress count. They are always available. Finishing Midnight Special ends the main campaign.

| Level | Decision for the player |
| --- | --- |
| 56 Out of Reach | Steer a balloon past a shelf and wire the pin to a gate. |
| 57 Return Trip | Use terracotta to wake a reversed Gerbil Wheel and bridge the return path for steel. |
| 58 Last Domino | Fill the gap and position the last tile to tip under a cover onto the switch. |
| 59 Two of a Kind | Use airflow to separate rubber from steel, then send steel to the switch. |
| 60 The Long Way Home | Connect the bucket to a gate and launch the released ball at a sheltered bell. |

A bell with a ball emblem needs a strike from that ball. A bucket emblem means the bell needs a pull on its rope. Unmarked bells accept wires, ropes and direct hits. The tests cover this distinction along with the motor direction, balloon pop, domino placement and material sorting.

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
